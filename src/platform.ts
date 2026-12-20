import { isTightTimingConstraint, VALID_ACHIEVEMENT_IDS } from './achievements';
import {
  APPRENTICES,
  APPRENTICE_TASK_ORDER,
  GUILD_UPGRADES,
  LIGHTING_PRESETS,
  RIVALRY_CONTESTS,
  WORKSHOP_SPACES,
} from './apprentices';
import { TOTAL_LEVELS } from './tracks';
import {
  METEOR_ESSENCE_ORDER,
  VALID_ENCHANTMENT_IDS,
} from './enchanting';
import {
  buildGuestbookEntry,
  FORGING_TOOLS,
  getVisitorConfig,
  RARE_BLUEPRINTS,
  TRAVELING_VISITORS,
} from './visitors';
import {
  getUtf16ByteLength,
  SAVE_HARD_LIMIT_BYTES,
  ytPlayables,
} from './ytPlayables';
import type {
  AchievementId,
  ApprenticeId,
  ApprenticeRole,
  ApprenticeTask,
  BladeRank,
  ForgedBladeRecord,
  ForgingToolId,
  GuestbookEntry,
  GuildUpgradeId,
  LeaderboardEntry,
  LightingPresetId,
  MetalId,
  MeteorEssenceId,
  MythicEnchantmentId,
  RareBlueprintId,
  RivalryContestId,
  RuneEngravingData,
  SaveData,
  TournamentTrophyRecord,
  TrophyStats,
  VisitorId,
  WorkshopSpaceId,
} from './types';

const STORAGE_KEY = 'forge_symphony_save_v1';

const RANK_ORDER: Record<BladeRank, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  SHATTERED: 1,
};

const VALID_APPRENTICE_IDS = new Set<ApprenticeId>(APPRENTICES.map((a) => a.id));
const VALID_TASKS = new Set<ApprenticeTask>(APPRENTICE_TASK_ORDER);
const VALID_RIVALRY_IDS = new Set<RivalryContestId>(RIVALRY_CONTESTS.map((r) => r.id));
const VALID_VISITOR_IDS = new Set<VisitorId>(TRAVELING_VISITORS.map((v) => v.id));
const VALID_GUILD_UPGRADES = new Set<GuildUpgradeId>(GUILD_UPGRADES.map((u) => u.id));
const VALID_BLUEPRINT_IDS = new Set<RareBlueprintId>(RARE_BLUEPRINTS.map((b) => b.id));
const VALID_TOOL_IDS = new Set<ForgingToolId>(FORGING_TOOLS.map((t) => t.id));

const DEFAULT_TROPHY_STATS: TrophyStats = {
  totalBladesForged: 0,
  totalPerfectHits: 0,
  bestPerfectStreak: 0,
  legendaryBladesCrafted: 0,
  tightTimingLegendaries: 0,
};

const DEFAULT_ESSENCES: Record<MeteorEssenceId, number> = {
  starfire: 0,
  frostveil: 0,
  stormcore: 0,
  voidshadow: 0,
};

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 9,
  blades: [],
  leaderboard: [],
  totalAccuracyScore: 0,
  bestRankByMetal: {},
  unlockedLevel: 1,
  bestRankByLevel: {},
  completedContracts: [],
  completedRivalries: [],
  completedVisitorRaces: [],
  earnedTitles: ['Apprentice Smith'],
  activeTitle: 'Apprentice Smith',
  muted: false,
  gold: 350,
  hiredApprentices: [],
  assignedBellows: null,
  assignedQuench: null,
  apprenticeTasks: {},
  guildUpgrades: [],
  unlockedAchievements: {},
  trophyStats: structuredClone(DEFAULT_TROPHY_STATS),
  workshopSpace: 'stone_hall',
  lightingPreset: 'midnight',
  celestialOreCount: 0,
  meteorEssences: { ...DEFAULT_ESSENCES },
  heirloomMounts: [null, null, null, null],
  tournamentTrophies: [],
  tournamentWins: 0,
  guestbookEntries: [],
  unlockedBlueprints: [],
  unlockedTools: [],
  equippedTool: null,
};

const memoryFallback = new Map<string, string>();

function readFallback(key: string): unknown | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    const mem = memoryFallback.get(key);
    return mem ? JSON.parse(mem) : null;
  }
}

function writeFallback(key: string, value: unknown): void {
  const json = JSON.stringify(value);
  try {
    window.localStorage.setItem(key, json);
  } catch {
    memoryFallback.set(key, json);
  }
}

function sanitizeEngraving(raw: unknown): RuneEngravingData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<RuneEngravingData>;
  if (typeof r.style !== 'string' || !Array.isArray(r.strokes)) return undefined;
  const strokes: Array<Array<[number, number]>> = [];
  for (const s of r.strokes.slice(0, 64)) {
    if (!Array.isArray(s)) continue;
    const pts: Array<[number, number]> = [];
    for (const pt of s.slice(0, 48)) {
      if (Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
        pts.push([
          Math.round(Math.max(0, Math.min(1, pt[0])) * 1000) / 1000,
          Math.round(Math.max(0, Math.min(1, pt[1])) * 1000) / 1000,
        ]);
      }
    }
    if (pts.length > 0) strokes.push(pts);
  }
  return {
    style: r.style as RuneEngravingData['style'],
    preset: (typeof r.preset === 'string' ? r.preset : 'custom') as RuneEngravingData['preset'],
    strokes,
  };
}

function sanitizeSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw as Partial<SaveData>;
  const blades = Array.isArray(obj.blades)
    ? obj.blades
        .filter((b) => b && typeof b === 'object' && typeof b.metalId === 'string')
        .slice(0, 32)
        .map((b) => ({
          ...b,
          engraving: sanitizeEngraving(b.engraving),
        }))
    : [];
  const leaderboard = Array.isArray(obj.leaderboard)
    ? obj.leaderboard
        .filter((e) => e && typeof e === 'object' && Number.isFinite(e.score))
        .slice(0, 20)
    : [];
  const totalAccuracyScore = Number.isFinite(obj.totalAccuracyScore)
    ? Number(obj.totalAccuracyScore)
    : 0;
  const bestRankByMetal =
    obj.bestRankByMetal && typeof obj.bestRankByMetal === 'object'
      ? { ...obj.bestRankByMetal }
      : {};
  const unlockedLevel = Number.isFinite(obj.unlockedLevel)
    ? Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(Number(obj.unlockedLevel))))
    : 1;
  const bestRankByLevel: Record<number, BladeRank> = {};
  if (obj.bestRankByLevel && typeof obj.bestRankByLevel === 'object') {
    for (const [k, v] of Object.entries(obj.bestRankByLevel)) {
      const lv = Number(k);
      if (Number.isInteger(lv) && lv >= 1 && lv <= TOTAL_LEVELS && typeof v === 'string') {
        bestRankByLevel[lv] = v as BladeRank;
      }
    }
  }
  const completedContracts = Array.isArray(obj.completedContracts)
    ? obj.completedContracts.filter((c): c is string => typeof c === 'string')
    : [];
  const completedRivalries = Array.isArray(obj.completedRivalries)
    ? Array.from(
        new Set(
          obj.completedRivalries.filter((r): r is RivalryContestId =>
            VALID_RIVALRY_IDS.has(r as RivalryContestId)
          )
        )
      )
    : [];
  const completedVisitorRaces = Array.isArray(obj.completedVisitorRaces)
    ? Array.from(
        new Set(
          obj.completedVisitorRaces.filter((v): v is VisitorId =>
            VALID_VISITOR_IDS.has(v as VisitorId)
          )
        )
      )
    : [];
  const earnedTitles = Array.isArray(obj.earnedTitles)
    ? Array.from(
        new Set([
          'Apprentice Smith',
          ...obj.earnedTitles.filter((t): t is string => typeof t === 'string'),
        ])
      )
    : ['Apprentice Smith'];
  const activeTitle =
    typeof obj.activeTitle === 'string' && earnedTitles.includes(obj.activeTitle)
      ? obj.activeTitle
      : earnedTitles[earnedTitles.length - 1] || 'Apprentice Smith';

  // Gold with retroactive welcome grant for returning v2 saves
  const gold = Number.isFinite(obj.gold)
    ? Math.max(0, Math.floor(Number(obj.gold)))
    : Math.max(350, 350 + (unlockedLevel - 1) * 120 + completedContracts.length * 300);

  const hiredApprentices = Array.isArray(obj.hiredApprentices)
    ? Array.from(
        new Set(
          obj.hiredApprentices.filter((id): id is ApprenticeId =>
            VALID_APPRENTICE_IDS.has(id as ApprenticeId)
          )
        )
      )
    : [];

  const apprenticeTasks: Partial<Record<ApprenticeId, ApprenticeTask>> = {};
  if (obj.apprenticeTasks && typeof obj.apprenticeTasks === 'object') {
    for (const id of hiredApprentices) {
      const rawTask = (obj.apprenticeTasks as Record<string, unknown>)[id];
      if (typeof rawTask === 'string' && VALID_TASKS.has(rawTask as ApprenticeTask)) {
        apprenticeTasks[id] = rawTask as ApprenticeTask;
      }
    }
  }
  // Backward-compatible migration from legacy assignedBellows / assignedQuench
  if (
    obj.assignedBellows &&
    hiredApprentices.includes(obj.assignedBellows) &&
    !apprenticeTasks[obj.assignedBellows]
  ) {
    apprenticeTasks[obj.assignedBellows] = 'bellows';
  }
  if (
    obj.assignedQuench &&
    hiredApprentices.includes(obj.assignedQuench) &&
    !apprenticeTasks[obj.assignedQuench]
  ) {
    apprenticeTasks[obj.assignedQuench] = 'quench';
  }
  for (const id of hiredApprentices) {
    if (!apprenticeTasks[id]) {
      apprenticeTasks[id] = 'rest';
    }
  }

  const assignedBellows =
    hiredApprentices.find((id) => apprenticeTasks[id] === 'bellows') ?? null;
  const assignedQuench =
    hiredApprentices.find((id) => apprenticeTasks[id] === 'quench') ?? null;

  const workshopSpace: WorkshopSpaceId =
    obj.workshopSpace && obj.workshopSpace in WORKSHOP_SPACES
      ? obj.workshopSpace
      : 'stone_hall';

  const lightingPreset: LightingPresetId =
    obj.lightingPreset && obj.lightingPreset in LIGHTING_PRESETS
      ? obj.lightingPreset
      : 'midnight';

  const guildUpgrades = Array.isArray(obj.guildUpgrades)
    ? Array.from(
        new Set(
          obj.guildUpgrades.filter((id): id is GuildUpgradeId =>
            VALID_GUILD_UPGRADES.has(id as GuildUpgradeId)
          )
        )
      )
    : [];

  const unlockedAchievements: Partial<Record<AchievementId, number>> = {};
  if (obj.unlockedAchievements && typeof obj.unlockedAchievements === 'object') {
    for (const [k, v] of Object.entries(obj.unlockedAchievements)) {
      if (VALID_ACHIEVEMENT_IDS.has(k as AchievementId) && Number.isFinite(v)) {
        unlockedAchievements[k as AchievementId] = Number(v);
      }
    }
  }

  const rawStats =
    obj.trophyStats && typeof obj.trophyStats === 'object'
      ? (obj.trophyStats as Partial<TrophyStats>)
      : {};
  const inferredLeg = blades.filter((b) => b.isLegendary).length;
  const inferredTightLeg = blades.filter(
    (b) => b.isLegendary && isTightTimingConstraint(b.bpm ?? 0, b.windowScale)
  ).length;
  const trophyStats: TrophyStats = {
    totalBladesForged: Number.isFinite(rawStats.totalBladesForged)
      ? Math.max(blades.length, Math.floor(Number(rawStats.totalBladesForged)))
      : blades.length,
    totalPerfectHits: Number.isFinite(rawStats.totalPerfectHits)
      ? Math.max(0, Math.floor(Number(rawStats.totalPerfectHits)))
      : 0,
    bestPerfectStreak: Number.isFinite(rawStats.bestPerfectStreak)
      ? Math.max(0, Math.floor(Number(rawStats.bestPerfectStreak)))
      : 0,
    legendaryBladesCrafted: Number.isFinite(rawStats.legendaryBladesCrafted)
      ? Math.max(inferredLeg, Math.floor(Number(rawStats.legendaryBladesCrafted)))
      : inferredLeg,
    tightTimingLegendaries: Number.isFinite(rawStats.tightTimingLegendaries)
      ? Math.max(inferredTightLeg, Math.floor(Number(rawStats.tightTimingLegendaries)))
      : inferredTightLeg,
  };

  const celestialOreCount = Number.isFinite(obj.celestialOreCount)
    ? Math.max(0, Math.floor(Number(obj.celestialOreCount)))
    : 0;

  const meteorEssences: Record<MeteorEssenceId, number> = { ...DEFAULT_ESSENCES };
  if (obj.meteorEssences && typeof obj.meteorEssences === 'object') {
    for (const eid of METEOR_ESSENCE_ORDER) {
      const val = (obj.meteorEssences as Record<string, unknown>)[eid];
      if (Number.isFinite(val)) {
        meteorEssences[eid] = Math.max(0, Math.floor(Number(val)));
      }
    }
  }

  const validBladeIds = new Set(blades.map((b) => b.id));
  const heirloomMounts: Array<string | null> = [null, null, null, null];
  if (Array.isArray(obj.heirloomMounts)) {
    for (let i = 0; i < 4; i++) {
      const bid = obj.heirloomMounts[i];
      if (typeof bid === 'string' && validBladeIds.has(bid)) {
        heirloomMounts[i] = bid;
      }
    }
  }

  const tournamentTrophies: TournamentTrophyRecord[] = Array.isArray(obj.tournamentTrophies)
    ? obj.tournamentTrophies
        .filter(
          (t) =>
            t &&
            typeof t === 'object' &&
            typeof t.name === 'string' &&
            Number.isFinite(t.year)
        )
        .slice(0, 12)
    : [];
  const tournamentWins = Number.isFinite(obj.tournamentWins)
    ? Math.max(tournamentTrophies.length, Math.floor(Number(obj.tournamentWins)))
    : tournamentTrophies.length;

  const guestbookByVisitor = new Map<VisitorId, GuestbookEntry>();
  if (Array.isArray(obj.guestbookEntries)) {
    for (const rawEntry of obj.guestbookEntries) {
      if (
        rawEntry &&
        typeof rawEntry === 'object' &&
        VALID_VISITOR_IDS.has(rawEntry.visitorId as VisitorId)
      ) {
        guestbookByVisitor.set(rawEntry.visitorId as VisitorId, {
          ...rawEntry,
          signedAt: Number.isFinite(rawEntry.signedAt) ? Number(rawEntry.signedAt) : Date.now(),
        });
      }
    }
  }
  const unlockedBlueprintsSet = new Set<RareBlueprintId>(
    Array.isArray(obj.unlockedBlueprints)
      ? obj.unlockedBlueprints.filter((id): id is RareBlueprintId =>
          VALID_BLUEPRINT_IDS.has(id as RareBlueprintId)
        )
      : []
  );
  const unlockedToolsSet = new Set<ForgingToolId>(
    Array.isArray(obj.unlockedTools)
      ? obj.unlockedTools.filter((id): id is ForgingToolId =>
          VALID_TOOL_IDS.has(id as ForgingToolId)
        )
      : []
  );

  // Backward-compatible hydration: any already-won visitor race populates guestbook, blueprint & tool
  for (const vid of completedVisitorRaces) {
    const vCfg = getVisitorConfig(vid);
    if (!vCfg) continue;
    if (!guestbookByVisitor.has(vid)) {
      guestbookByVisitor.set(vid, buildGuestbookEntry(vCfg));
    }
    unlockedBlueprintsSet.add(vCfg.blueprintId);
    unlockedToolsSet.add(vCfg.toolId);
  }

  const guestbookEntries = Array.from(guestbookByVisitor.values());
  const unlockedBlueprints = Array.from(unlockedBlueprintsSet);
  const unlockedTools = Array.from(unlockedToolsSet);
  const equippedTool: ForgingToolId | null =
    obj.equippedTool && unlockedToolsSet.has(obj.equippedTool)
      ? obj.equippedTool
      : unlockedTools[0] ?? null;

  return {
    schemaVersion: 9,
    blades,
    leaderboard,
    totalAccuracyScore,
    bestRankByMetal,
    unlockedLevel,
    bestRankByLevel,
    completedContracts,
    completedRivalries,
    completedVisitorRaces,
    earnedTitles,
    activeTitle,
    muted: Boolean(obj.muted),
    gold,
    hiredApprentices,
    assignedBellows,
    assignedQuench,
    apprenticeTasks,
    guildUpgrades,
    unlockedAchievements,
    trophyStats,
    workshopSpace,
    lightingPreset,
    celestialOreCount,
    meteorEssences,
    heirloomMounts,
    tournamentTrophies,
    tournamentWins,
    guestbookEntries,
    unlockedBlueprints,
    unlockedTools,
    equippedTool,
  };
}

export class PlatformStorage {
  private data: SaveData = structuredClone(DEFAULT_SAVE);
  private unsubAutoSave: (() => void) | null = null;
  private cloudLoadCompleted = false;
  private saveTimer: number | null = null;
  private saveDirty = false;
  private saveInFlight: Promise<void> | null = null;
  private pendingFlush = false;

  getSave(): SaveData {
    return this.data;
  }

  private serializeWithinLimit(): string {
    const working = structuredClone(this.data);
    let json = JSON.stringify(working);
    if (getUtf16ByteLength(json) <= SAVE_HARD_LIMIT_BYTES) {
      return json;
    }
    // Compact optional heavy fields progressively if save ever nears 3 MiB UTF-16
    ytPlayables.logWarning();
    for (const b of working.blades) {
      if (b.engraving) {
        b.engraving.strokes = b.engraving.strokes.slice(0, 16).map((s) => s.slice(0, 20));
      }
    }
    json = JSON.stringify(working);
    while (getUtf16ByteLength(json) > SAVE_HARD_LIMIT_BYTES && working.blades.length > 4) {
      working.blades.pop();
      json = JSON.stringify(working);
    }
    return json;
  }

  async hydrate(): Promise<SaveData> {
    if (ytPlayables.inPlayablesEnv) {
      const res = await ytPlayables.loadData();
      if (res.ok) {
        this.cloudLoadCompleted = true;
        if (res.data) {
          try {
            const parsed = JSON.parse(res.data);
            this.data = sanitizeSave(parsed);
          } catch {
            ytPlayables.logWarning();
            this.data = structuredClone(DEFAULT_SAVE);
          }
        }
      } else {
        // CRITICAL: Never overwrite cloud save when initial loadData() failed.
        this.cloudLoadCompleted = false;
        this.data = structuredClone(DEFAULT_SAVE);
      }
      return this.data;
    }

    const pfStorage = window.pillowfort?.storage;
    try {
      if (pfStorage) {
        const loaded = await Promise.race([
          pfStorage.get<SaveData>(STORAGE_KEY, null as unknown as SaveData),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
        ]);
        if (loaded) {
          this.data = sanitizeSave(loaded);
        }
        if (pfStorage.onAutoSave && !this.unsubAutoSave) {
          this.unsubAutoSave = pfStorage.onAutoSave(
            () => ({ [STORAGE_KEY]: this.data }),
            { intervalMs: 15000 }
          );
        }
      } else {
        const loaded = readFallback(STORAGE_KEY);
        if (loaded) {
          this.data = sanitizeSave(loaded);
        }
      }
    } catch {
      // Keep default save on any storage error
    }
    return this.data;
  }

  async persist(): Promise<void> {
    this.saveDirty = true;
    if (ytPlayables.inPlayablesEnv) {
      if (!this.cloudLoadCompleted) {
        return;
      }
      if (this.saveTimer !== null) return;
      this.saveTimer = window.setTimeout(() => {
        this.saveTimer = null;
        void this.flushSave();
      }, 320);
      return;
    }

    await this.flushSave();
  }

  async flushSave(): Promise<void> {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (this.saveInFlight) {
      this.pendingFlush = true;
      await this.saveInFlight;
      return;
    }
    if (!this.saveDirty) return;

    this.saveDirty = false;
    const execute = async (): Promise<void> => {
      if (ytPlayables.inPlayablesEnv) {
        if (!this.cloudLoadCompleted) return;
        const json = this.serializeWithinLimit();
        await ytPlayables.saveData(json);
        return;
      }

      const pfStorage = window.pillowfort?.storage;
      try {
        if (pfStorage) {
          await pfStorage.set(STORAGE_KEY, this.data);
        } else {
          writeFallback(STORAGE_KEY, this.data);
        }
      } catch {
        // Non-fatal
      }
    };

    const run = execute();
    this.saveInFlight = run;
    try {
      await run;
    } finally {
      this.saveInFlight = null;
      if (this.pendingFlush || this.saveDirty) {
        this.pendingFlush = false;
        void this.flushSave();
      }
    }
  }

  setMuted(muted: boolean): void {
    this.data.muted = muted;
    void this.persist();
  }

  setWorkshopSpace(space: WorkshopSpaceId): void {
    if (space in WORKSHOP_SPACES) {
      this.data.workshopSpace = space;
      void this.persist();
    }
  }

  setLightingPreset(preset: LightingPresetId): void {
    if (preset in LIGHTING_PRESETS) {
      this.data.lightingPreset = preset;
      void this.persist();
    }
  }

  setActiveTitle(title: string): void {
    if (this.data.earnedTitles.includes(title)) {
      this.data.activeTitle = title;
      void this.persist();
    }
  }

  addGold(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.data.gold += Math.round(amount);
    void this.persist();
  }

  private syncLegacyStationSlots(): void {
    this.data.assignedBellows =
      this.data.hiredApprentices.find((id) => this.data.apprenticeTasks[id] === 'bellows') ?? null;
    this.data.assignedQuench =
      this.data.hiredApprentices.find((id) => this.data.apprenticeTasks[id] === 'quench') ?? null;
  }

  hireApprentice(id: ApprenticeId, cost: number, role: ApprenticeRole): boolean {
    if (this.data.hiredApprentices.includes(id)) return true;
    if (this.data.gold < cost) return false;
    this.data.gold -= cost;
    this.data.hiredApprentices.push(id);
    // Auto-assign to specialty task upon hiring for instant gratification
    this.data.apprenticeTasks[id] = role === 'bellows' ? 'bellows' : 'quench';
    this.syncLegacyStationSlots();
    void this.persist();
    return true;
  }

  assignApprentice(id: ApprenticeId | null, role: ApprenticeRole): void {
    if (id === null) {
      for (const hid of this.data.hiredApprentices) {
        if (this.data.apprenticeTasks[hid] === role) {
          this.data.apprenticeTasks[hid] = 'rest';
        }
      }
    } else if (this.data.hiredApprentices.includes(id)) {
      this.data.apprenticeTasks[id] = role;
    }
    this.syncLegacyStationSlots();
    void this.persist();
  }

  assignApprenticeTask(id: ApprenticeId, task: ApprenticeTask): void {
    if (!this.data.hiredApprentices.includes(id)) return;
    if (!VALID_TASKS.has(task)) return;
    this.data.apprenticeTasks[id] = task;
    this.syncLegacyStationSlots();
    void this.persist();
  }

  purchaseGuildUpgrade(id: GuildUpgradeId, cost: number, requires?: GuildUpgradeId): boolean {
    if (!VALID_GUILD_UPGRADES.has(id)) return false;
    if (this.data.guildUpgrades.includes(id)) return true;
    if (requires && !this.data.guildUpgrades.includes(requires)) return false;
    if (this.data.gold < cost) return false;
    this.data.gold -= cost;
    this.data.guildUpgrades.push(id);
    void this.persist();
    return true;
  }

  recordRivalryWin(contestId: RivalryContestId, rewardTitle: string): boolean {
    const isNew = !this.data.completedRivalries.includes(contestId);
    if (isNew) {
      this.data.completedRivalries.push(contestId);
    }
    if (!this.data.earnedTitles.includes(rewardTitle)) {
      this.data.earnedTitles.push(rewardTitle);
    }
    this.data.activeTitle = rewardTitle;
    void this.persist();
    return isNew;
  }

  addCelestialOre(amount = 2): number {
    if (!Number.isFinite(amount) || amount <= 0) return this.data.celestialOreCount;
    this.data.celestialOreCount += Math.floor(amount);
    void this.persist();
    return this.data.celestialOreCount;
  }

  consumeCelestialOre(amount = 1): boolean {
    if (this.data.celestialOreCount < amount) return false;
    this.data.celestialOreCount -= amount;
    void this.persist();
    return true;
  }

  addMeteorEssence(essenceId: MeteorEssenceId, amount = 1): number {
    if (!Number.isFinite(amount) || amount <= 0) {
      return this.data.meteorEssences[essenceId] || 0;
    }
    this.data.meteorEssences[essenceId] =
      (this.data.meteorEssences[essenceId] || 0) + Math.floor(amount);
    void this.persist();
    return this.data.meteorEssences[essenceId];
  }

  consumeMeteorEssence(essenceId: MeteorEssenceId, amount: number): boolean {
    const cur = this.data.meteorEssences[essenceId] || 0;
    if (cur < amount) return false;
    this.data.meteorEssences[essenceId] = cur - amount;
    void this.persist();
    return true;
  }

  setBladeEnchantment(bladeId: string, enchantment: MythicEnchantmentId): boolean {
    if (!VALID_ENCHANTMENT_IDS.has(enchantment)) return false;
    const found = this.data.blades.find((b) => b.id === bladeId);
    if (!found) return false;
    found.enchantment = enchantment;
    void this.persist();
    return true;
  }

  setHeirloomMount(pillarIndex: number, bladeId: string | null): boolean {
    if (pillarIndex < 0 || pillarIndex >= 4) return false;
    if (bladeId !== null) {
      const exists = this.data.blades.some((b) => b.id === bladeId);
      if (!exists) return false;
      // Avoid duplicate mount of the same blade on two pillars
      for (let i = 0; i < 4; i++) {
        if (this.data.heirloomMounts[i] === bladeId) {
          this.data.heirloomMounts[i] = null;
        }
      }
    }
    this.data.heirloomMounts[pillarIndex] = bladeId;
    void this.persist();
    return true;
  }

  autoMountHeirloomIfOpen(bladeId: string): number {
    if (this.data.heirloomMounts.includes(bladeId)) {
      return this.data.heirloomMounts.indexOf(bladeId);
    }
    const openIdx = this.data.heirloomMounts.findIndex((id) => id === null);
    if (openIdx >= 0) {
      this.data.heirloomMounts[openIdx] = bladeId;
      void this.persist();
      return openIdx;
    }
    return -1;
  }

  recordTournamentWin(trophy: TournamentTrophyRecord, rewardTitle = 'Realm Grand Master'): void {
    this.data.tournamentWins += 1;
    this.data.tournamentTrophies.unshift(trophy);
    if (this.data.tournamentTrophies.length > 12) {
      this.data.tournamentTrophies.length = 12;
    }
    if (!this.data.earnedTitles.includes(rewardTitle)) {
      this.data.earnedTitles.push(rewardTitle);
    }
    this.data.activeTitle = rewardTitle;
    void this.persist();
  }

  equipForgingTool(toolId: ForgingToolId | null): boolean {
    if (toolId === null) {
      this.data.equippedTool = null;
      void this.persist();
      return true;
    }
    if (!this.data.unlockedTools.includes(toolId)) return false;
    this.data.equippedTool = toolId;
    void this.persist();
    return true;
  }

  recordVisitorRaceWin(
    visitorId: VisitorId,
    rewardTitle: string
  ): {
    isNew: boolean;
    signedGuestbook: boolean;
    unlockedBlueprintId?: RareBlueprintId;
    unlockedToolId?: ForgingToolId;
  } {
    const isNew = !this.data.completedVisitorRaces.includes(visitorId);
    if (isNew) {
      this.data.completedVisitorRaces.push(visitorId);
    }
    if (!this.data.earnedTitles.includes(rewardTitle)) {
      this.data.earnedTitles.push(rewardTitle);
    }
    this.data.activeTitle = rewardTitle;

    let signedGuestbook = false;
    let unlockedBlueprintId: RareBlueprintId | undefined;
    let unlockedToolId: ForgingToolId | undefined;

    const visitorCfg = getVisitorConfig(visitorId);
    if (visitorCfg) {
      const existingIdx = this.data.guestbookEntries.findIndex((e) => e.visitorId === visitorId);
      if (existingIdx < 0) {
        this.data.guestbookEntries.unshift(buildGuestbookEntry(visitorCfg));
        signedGuestbook = true;
      }
      if (!this.data.unlockedBlueprints.includes(visitorCfg.blueprintId)) {
        this.data.unlockedBlueprints.push(visitorCfg.blueprintId);
        unlockedBlueprintId = visitorCfg.blueprintId;
      }
      if (!this.data.unlockedTools.includes(visitorCfg.toolId)) {
        this.data.unlockedTools.push(visitorCfg.toolId);
        unlockedToolId = visitorCfg.toolId;
        if (!this.data.equippedTool) {
          this.data.equippedTool = visitorCfg.toolId;
        }
      }
    }

    void this.persist();
    return { isNew, signedGuestbook, unlockedBlueprintId, unlockedToolId };
  }

  updateBladeEngraving(bladeId: string, engraving: RuneEngravingData | undefined): boolean {
    const found = this.data.blades.find((b) => b.id === bladeId);
    if (!found) return false;
    found.engraving = engraving ? sanitizeEngraving(engraving) : undefined;
    void this.persist();
    return true;
  }

  recordLevelClear(levelNumber: number, rank: BladeRank): number | undefined {
    const prev = this.data.bestRankByLevel[levelNumber];
    if (!prev || RANK_ORDER[rank] > RANK_ORDER[prev]) {
      this.data.bestRankByLevel[levelNumber] = rank;
    }

    let unlockedNext: number | undefined;
    if (levelNumber >= this.data.unlockedLevel && levelNumber < TOTAL_LEVELS) {
      this.data.unlockedLevel = levelNumber + 1;
      unlockedNext = this.data.unlockedLevel;
    }

    // Milestone smith titles
    if (this.data.unlockedLevel >= 10 && !this.data.earnedTitles.includes('Journeyman Smith')) {
      this.data.earnedTitles.push('Journeyman Smith');
    }
    if (this.data.unlockedLevel >= 28 && !this.data.earnedTitles.includes('Exotic Forgemaster')) {
      this.data.earnedTitles.push('Exotic Forgemaster');
    }
    if (levelNumber >= TOTAL_LEVELS && !this.data.earnedTitles.includes('Eternal Forge Virtuoso')) {
      this.data.earnedTitles.push('Eternal Forge Virtuoso');
      this.data.activeTitle = 'Eternal Forge Virtuoso';
    }

    void this.persist();
    return unlockedNext;
  }

  recordContractComplete(contractId: string, rewardTitle: string): boolean {
    const isNew = !this.data.completedContracts.includes(contractId);
    if (isNew) {
      this.data.completedContracts.push(contractId);
    }
    if (!this.data.earnedTitles.includes(rewardTitle)) {
      this.data.earnedTitles.push(rewardTitle);
    }
    this.data.activeTitle = rewardTitle;
    void this.persist();
    return isNew;
  }

  unlockAchievement(id: AchievementId, rewardGold = 0): boolean {
    if (!VALID_ACHIEVEMENT_IDS.has(id)) return false;
    if (this.data.unlockedAchievements[id]) return false;
    this.data.unlockedAchievements[id] = Date.now();
    if (Number.isFinite(rewardGold) && rewardGold > 0) {
      this.data.gold += Math.round(rewardGold);
    }
    void this.persist();
    return true;
  }

  recordPerfectHit(currentPerfectStreak: number): void {
    this.data.trophyStats.totalPerfectHits++;
    if (currentPerfectStreak > this.data.trophyStats.bestPerfectStreak) {
      this.data.trophyStats.bestPerfectStreak = currentPerfectStreak;
    }
  }

  recordForgedBlade(blade: ForgedBladeRecord, metalName: string): SaveData {
    this.data.blades.unshift(blade);
    if (this.data.blades.length > 32) {
      this.data.blades.length = 32;
    }

    this.data.trophyStats.totalBladesForged++;
    if (blade.isLegendary) {
      this.data.trophyStats.legendaryBladesCrafted++;
      if (isTightTimingConstraint(blade.bpm ?? 0, blade.windowScale)) {
        this.data.trophyStats.tightTimingLegendaries++;
      }
    }

    const prev = this.data.bestRankByMetal[blade.metalId];
    if (!prev || RANK_ORDER[blade.rank] > RANK_ORDER[prev]) {
      this.data.bestRankByMetal[blade.metalId] = blade.rank;
    }

    const accuracyScoreGain = Math.round(blade.score * (blade.accuracy / 100));
    this.data.totalAccuracyScore += accuracyScoreGain;

    const entry: LeaderboardEntry = {
      id: blade.id,
      metalId: blade.metalId,
      metalName,
      rank: blade.rank,
      score: blade.score,
      accuracy: blade.accuracy,
      quality: blade.quality,
      maxCombo: blade.maxCombo,
      timestamp: blade.timestamp,
    };
    this.data.leaderboard.push(entry);
    this.data.leaderboard.sort((a, b) => b.score - a.score);
    if (this.data.leaderboard.length > 12) {
      this.data.leaderboard.length = 12;
    }

    void this.persist();
    return this.data;
  }

  getBestRank(metalId: MetalId): BladeRank | undefined {
    return this.data.bestRankByMetal[metalId];
  }

  dispose(): void {
    if (this.saveTimer !== null) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    if (this.unsubAutoSave) {
      this.unsubAutoSave();
      this.unsubAutoSave = null;
    }
  }
}
