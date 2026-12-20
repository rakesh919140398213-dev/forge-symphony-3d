/**
 * YouTube Playables SDK v1 wrapper.
 * Safely guards all calls against missing globals or non-Playables environments,
 * respects rate limits, enforces UTF-16 & 3 MiB save constraints, and never
 * overrides the global `ytgame` namespace.
 */

export const SAVE_HARD_LIMIT_BYTES = 3 * 1024 * 1024; // 3 MiB UTF-16 hard limit
export const SAVE_RECOMMENDED_LIMIT_BYTES = 500 * 1024; // 500 KiB recommended target
export const INTERSTITIAL_COOLDOWN_MS = 90_000;

export const REWARD_IDS = {
  BONUS_GOLD_200: 'forge-gold-bonus-200',
  CELESTIAL_ORE_2: 'forge-celestial-ore-2',
  SUMMARY_DOUBLE_GOLD: 'forge-summary-double-gold',
} as const;

export type RewardId = (typeof REWARD_IDS)[keyof typeof REWARD_IDS];

export interface LoadDataResult {
  ok: boolean;
  data: string | null;
  error?: unknown;
}

export interface RewardedAdResult {
  earned: boolean;
  unavailable: boolean;
  error?: unknown;
}

function getYtGame(): typeof ytgame | undefined {
  return typeof globalThis !== 'undefined' && typeof ytgame !== 'undefined'
    ? ytgame
    : undefined;
}

function isWellFormedUtf16(value: string): boolean {
  const maybeFn = (value as { isWellFormed?: () => boolean }).isWellFormed;
  if (typeof maybeFn === 'function') {
    return maybeFn.call(value);
  }
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

export function ensureWellFormedUtf16(value: string): string {
  if (isWellFormedUtf16(value)) return value;
  const maybeToWellFormed = (value as { toWellFormed?: () => string }).toWellFormed;
  if (typeof maybeToWellFormed === 'function') {
    return maybeToWellFormed.call(value);
  }
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += value[i] + value[i + 1];
        i++;
      } else {
        out += '\ufffd';
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      out += '\ufffd';
    } else {
      out += value[i];
    }
  }
  return out;
}

export function getUtf16ByteLength(value: string): number {
  return value.length * 2;
}

export class YouTubePlayablesClient {
  private firstFrameSent = false;
  private gameReadySent = false;
  private errorHandlersInstalled = false;
  private lastHealthErrorMs = 0;
  private lastHealthWarningMs = 0;
  private healthErrorCount = 0;
  private healthWarningCount = 0;
  private lastSentBestScore = 0;
  private lastInterstitialAttemptMs = 0;
  private adInFlight = false;
  private pauseForAd: (() => void) | null = null;
  private resumeFromAd: (() => void) | null = null;
  private tracksCompletedSinceAd = 0;

  /** True when the official YouTube Playables SDK is loaded and running inside Playables. */
  get inPlayablesEnv(): boolean {
    const sdk = getYtGame();
    return Boolean(sdk && sdk.IN_PLAYABLES_ENV);
  }

  /** Returns the loaded SDK version string, or empty string when absent. */
  getSdkVersion(): string {
    const sdk = getYtGame();
    return sdk && typeof sdk.SDK_VERSION === 'string' ? sdk.SDK_VERSION : '';
  }

  /** True when rewarded ads can be requested in the current environment. */
  get canShowAds(): boolean {
    const sdk = getYtGame();
    return Boolean(
      this.inPlayablesEnv &&
        sdk?.ads &&
        typeof sdk.ads.requestRewardedAd === 'function'
    );
  }

  /** True while an interstitial or rewarded ad request is currently active. */
  get isAdInFlight(): boolean {
    return this.adInFlight;
  }

  setAdLifecycleCallbacks(onPause: () => void, onResume: () => void): void {
    this.pauseForAd = onPause;
    this.resumeFromAd = onResume;
  }

  noteTrackFinished(): void {
    this.tracksCompletedSinceAd += 1;
  }

  installGlobalErrorHandlers(): void {
    if (this.errorHandlersInstalled) return;
    this.errorHandlersInstalled = true;

    window.addEventListener('error', () => {
      this.logError();
    });
    window.addEventListener('unhandledrejection', () => {
      this.logError();
    });
  }

  /** Notifies YouTube that the first visual frame (e.g., loading screen) is being shown. */
  firstFrameReady(): void {
    if (this.firstFrameSent) return;
    this.firstFrameSent = true;
    const sdk = getYtGame();
    if (!sdk?.game || typeof sdk.game.firstFrameReady !== 'function') return;
    try {
      sdk.game.firstFrameReady();
    } catch {
      // Best-effort lifecycle call
    }
  }

  /**
   * Notifies YouTube that the game is fully loaded and ready for user interaction.
   * Must only be called after loading screens are hidden and firstFrameReady() was sent.
   */
  gameReady(): void {
    if (this.gameReadySent) return;
    if (!this.firstFrameSent) {
      this.firstFrameReady();
    }
    this.gameReadySent = true;
    const sdk = getYtGame();
    if (!sdk?.game || typeof sdk.game.gameReady !== 'function') return;
    try {
      sdk.game.gameReady();
    } catch {
      // Best-effort lifecycle call
    }
  }

  /** Queries YouTube's current audio setting. Returns true when outside Playables. */
  isAudioEnabled(): boolean {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.system || typeof sdk.system.isAudioEnabled !== 'function') {
      return true;
    }
    try {
      const val = sdk.system.isAudioEnabled();
      return typeof val === 'boolean' ? val : true;
    } catch {
      return true;
    }
  }

  onAudioEnabledChange(callback: (isAudioEnabled: boolean) => void): () => void {
    const sdk = getYtGame();
    if (!sdk?.system || typeof sdk.system.onAudioEnabledChange !== 'function') {
      return () => {};
    }
    try {
      const unsub = sdk.system.onAudioEnabledChange((enabled) => {
        callback(Boolean(enabled));
      });
      return typeof unsub === 'function' ? unsub : () => {};
    } catch {
      return () => {};
    }
  }

  onPause(callback: () => void): () => void {
    const sdk = getYtGame();
    if (!sdk?.system || typeof sdk.system.onPause !== 'function') {
      return () => {};
    }
    try {
      const unsub = sdk.system.onPause(callback);
      return typeof unsub === 'function' ? unsub : () => {};
    } catch {
      return () => {};
    }
  }

  onResume(callback: () => void): () => void {
    const sdk = getYtGame();
    if (!sdk?.system || typeof sdk.system.onResume !== 'function') {
      return () => {};
    }
    try {
      const unsub = sdk.system.onResume(callback);
      return typeof unsub === 'function' ? unsub : () => {};
    } catch {
      return () => {};
    }
  }

  /**
   * Retrieves the user's YouTube BCP-47 language tag.
   * Never falls back to navigator.language and never persists to cloud save.
   */
  async getLanguage(): Promise<string> {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.system || typeof sdk.system.getLanguage !== 'function') {
      return 'en';
    }
    try {
      const tag = await sdk.system.getLanguage();
      if (typeof tag === 'string' && tag.trim().length > 0) {
        return tag.trim();
      }
      return 'en';
    } catch {
      this.logWarning();
      return 'en';
    }
  }

  /**
   * Loads serialized cloud save data from YouTube Playables.
   * Callers MUST verify `result.ok === true` before ever writing back with `saveData`.
   */
  async loadData(): Promise<LoadDataResult> {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.game || typeof sdk.game.loadData !== 'function') {
      return { ok: false, data: null };
    }
    try {
      const raw = await sdk.game.loadData();
      if (typeof raw === 'string') {
        return { ok: true, data: raw.length > 0 ? raw : null };
      }
      return { ok: true, data: null };
    } catch (error) {
      this.logError();
      return { ok: false, data: null, error };
    }
  }

  /**
   * Saves a well-formed UTF-16 string (< 3 MiB) to YouTube Playables cloud storage.
   */
  async saveData(raw: string): Promise<boolean> {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.game || typeof sdk.game.saveData !== 'function') {
      return false;
    }
    const data = ensureWellFormedUtf16(raw);
    const byteLen = getUtf16ByteLength(data);
    if (byteLen > SAVE_HARD_LIMIT_BYTES) {
      this.logError();
      return false;
    }
    if (byteLen > SAVE_RECOMMENDED_LIMIT_BYTES) {
      this.logWarning();
    }
    try {
      await sdk.game.saveData(data);
      return true;
    } catch {
      this.logError();
      return false;
    }
  }

  /**
   * Sends the player's single-dimension integer score (Total Accuracy Score) to YouTube.
   * Clamped to [0, Number.MAX_SAFE_INTEGER] and deduplicated against the last sent value.
   */
  async sendScore(value: number, force = false): Promise<boolean> {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.engagement || typeof sdk.engagement.sendScore !== 'function') {
      return false;
    }
    if (!Number.isFinite(value)) return false;
    const safeInt = Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(value)));
    if (safeInt <= 0) return false;
    if (!force && safeInt <= this.lastSentBestScore) {
      return false;
    }
    try {
      await sdk.engagement.sendScore({ value: safeInt });
      if (safeInt > this.lastSentBestScore) {
        this.lastSentBestScore = safeInt;
      }
      return true;
    } catch {
      this.logWarning();
      return false;
    }
  }

  /**
   * Requests YouTube to open a YouTube video or another Playable.
   * Only invoke with a real, verified content ID.
   */
  async openYTContent(id: string, kind: 'VIDEO' | 'PLAYABLE' = 'VIDEO'): Promise<boolean> {
    const sdk = getYtGame();
    const trimmed = id.trim();
    if (!trimmed) return false;
    if (!this.inPlayablesEnv || !sdk?.engagement || typeof sdk.engagement.openYTContent !== 'function') {
      return false;
    }
    try {
      const ctEnum = (
        sdk.engagement as unknown as {
          ContentType?: { VIDEO?: number; PLAYABLE?: number };
        }
      ).ContentType;
      const contentType = (
        kind === 'PLAYABLE' ? (ctEnum?.PLAYABLE ?? 1) : (ctEnum?.VIDEO ?? 0)
      ) as ytgame.engagement.ContentType;
      await sdk.engagement.openYTContent({
        id: trimmed,
        contentType,
      });
      return true;
    } catch {
      this.logWarning();
      return false;
    }
  }

  /**
   * Requests an interstitial ad at a natural gameplay breakpoint (e.g., leaving summary).
   * Enforces cooldown and never throws or rewards players.
   */
  async requestInterstitialAd(ignoreCooldown = false): Promise<boolean> {
    const sdk = getYtGame();
    if (
      !this.inPlayablesEnv ||
      !sdk?.ads ||
      typeof sdk.ads.requestInterstitialAd !== 'function' ||
      this.adInFlight
    ) {
      return false;
    }
    const now = Date.now();
    if (!ignoreCooldown) {
      if (this.tracksCompletedSinceAd < 1) return false;
      if (
        this.lastInterstitialAttemptMs > 0 &&
        now - this.lastInterstitialAttemptMs < INTERSTITIAL_COOLDOWN_MS
      ) {
        return false;
      }
    }

    this.adInFlight = true;
    this.lastInterstitialAttemptMs = now;
    this.pauseForAd?.();
    try {
      await sdk.ads.requestInterstitialAd();
      return true;
    } catch {
      this.logWarning();
      return false;
    } finally {
      this.adInFlight = false;
      this.resumeFromAd?.();
    }
  }

  /**
   * Requests a rewarded ad for a unique, non-PII hard-coded reward ID.
   */
  async requestRewardedAd(rewardId: RewardId): Promise<RewardedAdResult> {
    const sdk = getYtGame();
    if (
      !rewardId ||
      !this.inPlayablesEnv ||
      !sdk?.ads ||
      typeof sdk.ads.requestRewardedAd !== 'function'
    ) {
      return { earned: false, unavailable: true };
    }
    if (this.adInFlight) {
      return { earned: false, unavailable: true };
    }

    this.adInFlight = true;
    this.pauseForAd?.();
    try {
      const earned = await sdk.ads.requestRewardedAd(rewardId);
      return { earned: Boolean(earned), unavailable: false };
    } catch (error) {
      this.logWarning();
      return { earned: false, unavailable: true, error };
    } finally {
      this.adInFlight = false;
      this.resumeFromAd?.();
    }
  }

  /** Best-effort rate-limited error logging to YouTube Playables health telemetry. */
  logError(): void {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.health || typeof sdk.health.logError !== 'function') return;
    const now = Date.now();
    if (now - this.lastHealthErrorMs < 2000 || this.healthErrorCount >= 25) return;
    this.lastHealthErrorMs = now;
    this.healthErrorCount += 1;
    try {
      sdk.health.logError();
    } catch {
      // Never throw from health logging
    }
  }

  /** Best-effort rate-limited warning logging to YouTube Playables health telemetry. */
  logWarning(): void {
    const sdk = getYtGame();
    if (!this.inPlayablesEnv || !sdk?.health || typeof sdk.health.logWarning !== 'function') return;
    const now = Date.now();
    if (now - this.lastHealthWarningMs < 2000 || this.healthWarningCount >= 40) return;
    this.lastHealthWarningMs = now;
    this.healthWarningCount += 1;
    try {
      sdk.health.logWarning();
    } catch {
      // Never throw from health logging
    }
  }
}

export const ytPlayables = new YouTubePlayablesClient();
