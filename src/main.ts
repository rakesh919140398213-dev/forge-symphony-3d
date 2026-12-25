import * as THREE from 'three';
import { evaluateNewAchievements } from './achievements';
import {
  computeGuildUpgradeBonuses,
  computeWorkshopTaskBonuses,
  getApprenticeConfig,
  getGuildUpgradeConfig,
  getRivalryContest,
  getTitlePerk,
  LIGHTING_PRESET_ORDER,
  pickApprenticeCheers,
  WORKSHOP_SPACE_ORDER,
  type CheerContext,
} from './apprentices';
import { ForgeAudioEngine } from './audio';
import {
  computeEnchantmentWorkshopBoosts,
  getEnchantmentConfig,
  getEssenceConfig,
  METEOR_ESSENCE_ORDER,
} from './enchanting';
import { ForgeScene } from './forgeScene';
import { PlatformStorage } from './platform';
import { buildPresetStrokes } from './runeSystem';
import {
  advanceTournamentBracket,
  buildTournamentTrophy,
  createInitialTournamentBracket,
  createTournamentStageSession,
  getTournamentStageConfig,
} from './tournament';
import {
  ENGAGE_GOOD_WINDOW,
  ENGAGE_PERFECT_WINDOW,
  GOOD_WINDOW,
  METAL_ORDER,
  METALS,
  PERFECT_WINDOW,
  TOTAL_LEVELS,
  createContractSession,
  createFreeForgeSession,
  createLevelSession,
  createRivalrySession,
  generateTrackNotes,
  getContractConfig,
} from './tracks';
import { ForgeUI } from './ui';
import { applyStaticTranslations, setLocaleFromLanguageTag, t } from './i18n';
import { REWARD_IDS, ytPlayables } from './ytPlayables';
import {
  TRAVELING_VISITORS,
  createBlueprintSession,
  createVisitorRaceSession,
  getBlueprintConfig,
  getForgingToolConfig,
  getVisitorConfig,
} from './visitors';
import type {
  AchievementConfig,
  AchievementId,
  ActionType,
  ActiveSessionConfig,
  ApprenticeId,
  ApprenticeRole,
  ApprenticeTask,
  BladeRank,
  CelestialSpiritBuffType,
  CelestialSpiritRuntimeState,
  ForgeSpiritBuffType,
  ForgeSpiritRuntimeState,
  ForgedBladeRecord,
  ForgingToolId,
  GameScreen,
  GameStateSnapshot,
  GuildUpgradeId,
  Judgment,
  LightingPresetId,
  MetalId,
  MeteorShowerState,
  MythicEnchantmentId,
  NoteEvent,
  QuenchGaugeState,
  QuenchOutcome,
  RareBlueprintId,
  RivalryContestId,
  RivalryRuntimeState,
  RuneEngravingData,
  RunePresetId,
  RuneStyleId,
  TournamentRuntimeState,
  TrackSummary,
  VisitorId,
  WorkshopSpaceId,
} from './types';

const COLD_FRACTURE_HEAT = 18;
const QUENCH_TEMP_MIN_C = 350;
const QUENCH_TEMP_MAX_C = 1050;

class ForgeSymphonyGame {
  private canvas: HTMLCanvasElement;
  private forgeScene: ForgeScene;
  private audio: ForgeAudioEngine;
  private storage: PlatformStorage;
  private ui: ForgeUI;
  private timer = new THREE.Timer();

  // Game state
  private screen: GameScreen = 'title';
  private activeSession: ActiveSessionConfig = createLevelSession(1);
  private paused = false;
  private platformPaused = false;
  private adPaused = false;
  private platformAudioEnabled = true;
  private lastSummaryGoldEarned = 0;
  private doubleGoldClaimed = false;
  private loopRunning = false;
  private unsubAudioChange: (() => void) | null = null;
  private unsubPause: (() => void) | null = null;
  private unsubResume: (() => void) | null = null;
  private inspectedBladeIndex: number | null = null;
  private inspectedGalleryPillar: number | null = null;

  // Rune Engraving Station state
  private engravingBladeId: string | null = null;
  private engravingReturnScreen: 'wall' | 'gameover' = 'wall';
  private engravingDraft: RuneEngravingData = {
    style: 'ember',
    preset: 'custom',
    strokes: [],
  };
  private engravingStrokeActive = false;

  // Mythic Rune Enchanting Station state
  private enchantingBladeId: string | null = null;
  private previewEnchantId: MythicEnchantmentId | null = null;

  // Annual Grand Master Smith Tournament state
  private tournamentState: TournamentRuntimeState | null = null;

  // Active track state
  private notes: NoteEvent[] = [];
  private songTime = 0;
  private songDuration = 30;
  private quality = 78;
  private heat = 100;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private perfectStreak = 0;
  private perfects = 0;
  private goods = 0;
  private misses = 0;
  private shattered = false;
  private shatterReason = '';
  private shatterDelay = 0;
  private wasSurging = false;

  // Apprentice runtime assist state
  private bellowsPulseCooldown = 0;
  private oreSortPulseCooldown = 0;
  private overheatCoolCooldown = 0;
  private quenchAutoSavesRemaining = 0;

  // Quench Temperature Gauge & Thermal Sweet Spot state
  private quenchGauge: QuenchGaugeState = {
    visible: false,
    active: false,
    tempNormalized: 0.88,
    tempCelsius: 966,
    sweetMin: 0.44,
    sweetMax: 0.68,
    inSweetSpot: false,
    approachingSweetSpot: false,
    lastOutcome: null,
  };
  private perfectQuenches = 0;
  private sessionDurabilityBonus = 0;
  private quenchPreviewTimer = 0;
  private quenchOutcomeFlashTimer = 0;
  private wasInQuenchSweetSpot = false;

  // Midnight Meteor Shower & Celestial Ore + Meteor Essence state
  private meteorShowerState: MeteorShowerState = {
    active: false,
    timeRemaining: 0,
    shardAvailable: false,
    oreCount: 0,
    featuredEssence: 'starfire',
  };
  private meteorEssenceRotationIdx = 0;
  private meteorNextTimer = 22.0;

  // Rivalry Contest & Traveling Visitor runtime state
  private rivalryState: RivalryRuntimeState | null = null;
  private activeVisitorId: VisitorId | null = null;
  private visitorArrivalTimer = 15.0;
  private visitorRotationIdx = 0;

  // Mythical Forge Spirit runtime state (Legendary Contracts)
  private spiritState: ForgeSpiritRuntimeState = {
    manifested: false,
    manifestedBuff: null,
    manifestTimeRemaining: 0,
    activeBuff: null,
    buffTimeRemaining: 0,
    buffDuration: 9.0,
  };
  private spiritCheckCooldown = 0;
  private spiritSpawnedCount = 0;

  // Mythical Celestial Forge Spirit runtime state (Midnight Meteor Showers)
  private celestialSpiritState: CelestialSpiritRuntimeState = {
    manifested: false,
    spiritName: '',
    manifestedBuff: null,
    manifestTimeRemaining: 0,
    activeBuff: null,
    activeBuffLabel: '',
    buffTimeRemaining: 0,
    buffDuration: 18.0,
    primedForNextRun: false,
    channeledCount: 0,
  };
  private celestialSpiritRotationIdx = 0;

  // Input state (Pointer / Touch / Keyboard / Gamepad)
  private pointerDown = false;
  private pointerStartX = 0;
  private pointerLastX = 0;
  private pointerLastY = 0;
  private wallDragged = false;
  private keyHeld = false;
  private swipeKeyDir = 0;
  private prevGamepadDown = false;

  private rafId = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.forgeScene = new ForgeScene(this.canvas);
    this.audio = new ForgeAudioEngine();
    this.storage = new PlatformStorage();

    this.ui = new ForgeUI({
      onPlay: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startSession(this.activeSession);
      },
      onSelectLevel: (levelNumber) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startLevel(levelNumber);
      },
      onSelectContract: (contractId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startContract(contractId);
      },
      onSelectMetal: (metalId, startNow) => {
        this.audio.unlock();
        this.audio.playUiClick();
        const session = createFreeForgeSession(metalId);
        this.activeSession = session;
        this.forgeScene.setActiveBlade(metalId, 0.85, 0.25, session.silhouette);
        this.ui.syncSessionHeader(session, this.storage.getSave());
        if (startNow) {
          this.startSession(session);
        }
      },
      onOpenWall: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.openWall();
      },
      onCloseWall: () => {
        this.audio.playUiClick();
        this.returnToTitle();
      },
      onInspectBlade: (index) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.inspectBlade(index);
      },
      onToggleMute: () => {
        if (!this.platformAudioEnabled) {
          this.ui.showToast(t().soundPlatformOff);
          return;
        }
        this.audio.unlock();
        const next = !this.audio.isMuted();
        this.audio.setMuted(next);
        this.storage.setMuted(next);
        this.ui.setMuted(next, this.platformAudioEnabled);
      },
      onReturnTitle: () => {
        this.audio.playUiClick();
        if (this.screen === 'gameover') {
          void this.leaveSummaryWithAd(() => this.returnToTitle());
        } else {
          this.returnToTitle();
        }
      },
      onForgeAgain: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        if (this.screen === 'gameover') {
          void this.leaveSummaryWithAd(() => this.startSession(this.activeSession));
        } else {
          this.startSession(this.activeSession);
        }
      },
      onNextAction: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        const proceed = () => {
          if (
            this.activeSession.mode === 'tournament' &&
            this.tournamentState &&
            this.tournamentState.active
          ) {
            this.startTournamentStage();
          } else if (this.activeSession.mode === 'campaign' && this.activeSession.levelNumber) {
            const nextLv = Math.min(TOTAL_LEVELS, this.activeSession.levelNumber + 1);
            this.startLevel(nextLv);
          } else {
            const idx = METAL_ORDER.indexOf(this.activeSession.metalId);
            const next = METAL_ORDER[Math.min(METAL_ORDER.length - 1, idx + 1)];
            this.startTrack(next);
          }
        };
        if (this.screen === 'gameover') {
          void this.leaveSummaryWithAd(proceed);
        } else {
          proceed();
        }
      },
      onSelectWorkshopSpace: (space) => {
        this.audio.unlock();
        this.setWorkshopSpace(space, true);
      },
      onCycleWorkshopSpace: () => {
        this.audio.unlock();
        const cur = this.storage.getSave().workshopSpace;
        const idx = WORKSHOP_SPACE_ORDER.indexOf(cur);
        const next = WORKSHOP_SPACE_ORDER[(idx + 1) % WORKSHOP_SPACE_ORDER.length];
        this.setWorkshopSpace(next, true);
      },
      onSelectLightingPreset: (preset) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.setLightingPreset(preset);
      },
      onCycleLightingPreset: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        const cur = this.storage.getSave().lightingPreset;
        const idx = LIGHTING_PRESET_ORDER.indexOf(cur);
        const next = LIGHTING_PRESET_ORDER[(idx + 1) % LIGHTING_PRESET_ORDER.length];
        this.setLightingPreset(next);
      },
      onHireApprentice: (id) => {
        this.audio.unlock();
        this.hireApprentice(id);
      },
      onAssignApprentice: (id, role) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.assignApprentice(id, role);
      },
      onAssignApprenticeTask: (id, task) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.assignApprenticeTask(id, task);
      },
      onPurchaseGuildUpgrade: (id) => {
        this.audio.unlock();
        this.purchaseGuildUpgrade(id);
      },
      onChannelSpirit: () => {
        this.audio.unlock();
        this.channelSpirit();
      },
      onChannelCelestialSpirit: () => {
        this.audio.unlock();
        this.channelCelestialSpirit();
      },
      onStartRivalry: (contestId, championId, rivalId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startRivalry(contestId, championId, rivalId);
      },
      onSummonVisitor: (visitorId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.summonVisitor(visitorId);
      },
      onAcceptVisitorRace: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startVisitorRace(this.activeVisitorId ?? undefined);
      },
      onNextVisitor: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.summonVisitor();
      },
      onDismissVisitor: () => {
        this.audio.playUiClick();
        this.dismissVisitor();
      },
      onTriggerMeteorShower: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.triggerMeteorShower();
      },
      onHarvestMeteorOre: () => {
        this.audio.unlock();
        this.harvestMeteoriteOre();
      },
      onForgeCelestial: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startTrack('celestial');
      },
      onEquipTool: (toolId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.equipForgingTool(toolId);
      },
      onForgeBlueprint: (blueprintId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.forgeBlueprint(blueprintId);
      },
      onEquipTitle: (title) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.equipTitle(title);
      },
      onOpenEngrave: (bladeId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.openEngrave(bladeId);
      },
      onSelectRuneStyle: (style) => {
        this.audio.unlock();
        this.audio.playRuneEtch(0.5);
        this.engravingDraft.style = style;
        this.forgeScene.setActiveBladeEngraving(this.engravingDraft);
        const rec = this.getEngravingBladeRecord();
        this.ui.renderEngraveControls(
          rec?.bladeTitle || this.activeSession.title,
          this.engravingDraft.style,
          this.engravingDraft.preset
        );
      },
      onApplyRunePreset: (preset) => {
        this.audio.unlock();
        this.applyRunePreset(preset);
      },
      onClearRunes: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.engravingDraft.strokes = [];
        this.engravingDraft.preset = 'custom';
        this.forgeScene.setActiveBladeEngraving(undefined);
        const rec = this.getEngravingBladeRecord();
        this.ui.renderEngraveControls(
          rec?.bladeTitle || this.activeSession.title,
          this.engravingDraft.style,
          this.engravingDraft.preset
        );
      },
      onSaveEngraving: () => {
        this.audio.unlock();
        this.saveEngraving();
      },
      onCancelEngraving: () => {
        this.audio.playUiClick();
        this.cancelEngraving();
      },
      onOpenEnchant: (bladeId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.openEnchant(bladeId);
      },
      onSelectEnchantBlade: (bladeId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.selectEnchantBlade(bladeId);
      },
      onPreviewEnchantment: (enchantId) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.previewEnchantment(enchantId);
      },
      onImbueEnchantment: (bladeId, enchantId) => {
        this.audio.unlock();
        this.imbueEnchantment(bladeId, enchantId);
      },
      onOpenGallery: () => {
        this.audio.unlock();
        this.openGallery();
      },
      onInspectGalleryPillar: (pillarIndex) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.inspectGalleryPillar(pillarIndex);
      },
      onMountHeirloom: (pillarIndex, bladeId) => {
        this.audio.unlock();
        this.mountHeirloom(pillarIndex, bladeId);
      },
      onOpenTournament: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.openTournament();
      },
      onStartTournamentStage: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startTournamentStage();
      },
      onResetTournament: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.resetTournament();
      },
      onWatchBonusGoldAd: () => {
        void this.watchBonusGoldAd();
      },
      onWatchBonusOreAd: () => {
        void this.watchBonusOreAd();
      },
      onWatchDoubleGoldAd: () => {
        void this.watchDoubleGoldAd();
      },
    });

    this.forgeScene.setContextHandlers(
      () => {
        ytPlayables.logError();
        this.ui.showToast(t().contextLost, 4.0);
      },
      () => {
        this.forgeScene.resize(window.innerWidth, window.innerHeight);
      }
    );

    this.registerPlayablesLifecycle();
    this.bindInputs();
    this.registerDebugHandle();
    void this.boot();
  }

  private registerPlayablesLifecycle(): void {
    ytPlayables.installGlobalErrorHandlers();

    this.platformAudioEnabled = ytPlayables.isAudioEnabled();
    this.audio.setPlatformAudioEnabled(this.platformAudioEnabled);

    this.unsubAudioChange = ytPlayables.onAudioEnabledChange((enabled) => {
      this.platformAudioEnabled = enabled;
      this.audio.setPlatformAudioEnabled(enabled);
      this.ui.setMuted(this.audio.isMuted(), this.platformAudioEnabled);
    });

    this.unsubPause = ytPlayables.onPause(() => {
      this.handlePlatformPause();
    });

    this.unsubResume = ytPlayables.onResume(() => {
      this.handlePlatformResume();
    });

    ytPlayables.setAdLifecycleCallbacks(
      () => {
        this.adPaused = true;
        this.syncPauseState();
      },
      () => {
        this.adPaused = false;
        this.syncPauseState();
      }
    );

    window.addEventListener('pagehide', () => {
      void this.storage.flushSave();
    });

    window.addEventListener('beforeunload', () => {
      void this.storage.flushSave();
      this.unsubAudioChange?.();
      this.unsubPause?.();
      this.unsubResume?.();
    });

    // Outside YouTube Playables, pause cleanly when tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (ytPlayables.inPlayablesEnv) return;
      if (document.hidden) {
        this.handlePlatformPause();
      } else {
        this.handlePlatformResume();
      }
    });
  }

  private clearHeldInputs(): void {
    this.pointerDown = false;
    this.keyHeld = false;
    this.swipeKeyDir = 0;
    this.engravingStrokeActive = false;
    this.prevGamepadDown = false;
  }

  private syncPauseState(): void {
    const shouldPause = this.platformPaused || this.adPaused;
    if (shouldPause === this.paused) return;

    this.paused = shouldPause;
    if (shouldPause) {
      this.clearHeldInputs();
      this.audio.setSystemPaused(true);
      this.stopLoop();
      if (this.screen === 'playing' && !this.adPaused) {
        this.ui.setPauseOverlayVisible(true);
      }
      void this.storage.flushSave();
    } else {
      this.ui.setPauseOverlayVisible(false);
      this.timer.reset();
      this.audio.setSystemPaused(false);
      this.startLoop();
    }
    this.updateDebugState();
  }

  private handlePlatformPause(): void {
    this.platformPaused = true;
    this.syncPauseState();
  }

  private handlePlatformResume(): void {
    this.platformPaused = false;
    this.syncPauseState();
    void this.refreshLanguage();
  }

  private async refreshLanguage(): Promise<void> {
    const langTag = await ytPlayables.getLanguage();
    setLocaleFromLanguageTag(langTag);
    applyStaticTranslations();
    this.ui.setMuted(this.audio.isMuted(), this.platformAudioEnabled);
    if (this.screen === 'gameover') {
      this.ui.setDoubleGoldAdState(
        ytPlayables.canShowAds && this.lastSummaryGoldEarned > 0,
        this.doubleGoldClaimed,
        this.lastSummaryGoldEarned
      );
    }
  }

  private async leaveSummaryWithAd(next: () => void): Promise<void> {
    if (ytPlayables.canShowAds) {
      await ytPlayables.requestInterstitialAd();
    }
    next();
  }

  private async watchBonusGoldAd(): Promise<void> {
    this.ui.setAdButtonsBusy(true);
    const res = await ytPlayables.requestRewardedAd(REWARD_IDS.BONUS_GOLD_200);
    this.ui.setAdButtonsBusy(false);
    if (res.earned) {
      this.storage.addGold(200);
      void this.storage.flushSave();
      this.audio.playUpgradeUnlock();
      this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
      this.ui.showToast('+200 GOLD!');
      this.updateDebugState();
    } else {
      this.ui.showToast(res.unavailable ? t().adUnavailable : t().adNotEarned);
    }
  }

  private async watchBonusOreAd(): Promise<void> {
    this.ui.setAdButtonsBusy(true);
    const res = await ytPlayables.requestRewardedAd(REWARD_IDS.CELESTIAL_ORE_2);
    this.ui.setAdButtonsBusy(false);
    if (res.earned) {
      const count = this.storage.addCelestialOre(2);
      void this.storage.flushSave();
      this.meteorShowerState.oreCount = count;
      this.ui.updateMeteorHud(this.meteorShowerState);
      this.audio.playMeteorHarvest();
      this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
      this.ui.showToast('+2 CELESTIAL ORE!');
      this.updateDebugState();
    } else {
      this.ui.showToast(res.unavailable ? t().adUnavailable : t().adNotEarned);
    }
  }

  private async watchDoubleGoldAd(): Promise<void> {
    if (this.doubleGoldClaimed || this.lastSummaryGoldEarned <= 0) return;
    this.ui.setAdButtonsBusy(true);
    const res = await ytPlayables.requestRewardedAd(REWARD_IDS.SUMMARY_DOUBLE_GOLD);
    this.ui.setAdButtonsBusy(false);
    if (res.earned) {
      this.doubleGoldClaimed = true;
      this.storage.addGold(this.lastSummaryGoldEarned);
      void this.storage.flushSave();
      this.audio.playUpgradeUnlock();
      this.ui.setDoubleGoldAdState(true, true, this.lastSummaryGoldEarned);
      this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
      this.ui.showToast(`+${this.lastSummaryGoldEarned} GOLD (2X)!`);
      this.updateDebugState();
    } else {
      this.ui.showToast(res.unavailable ? t().adUnavailable : t().adNotEarned);
    }
  }

  private async boot(): Promise<void> {
    // 1. Show loading overlay and signal firstFrameReady() strictly before gameReady()
    this.ui.setLoadingVisible(true);
    this.ui.setAdButtonsVisible(ytPlayables.canShowAds);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    ytPlayables.firstFrameReady();

    // 2. Fetch language (non-blocking soft race so slow locale replies never stall gameReady),
    // while strictly awaiting cloud save hydration & 3D models.
    const langPromise = ytPlayables.getLanguage().then((langTag) => {
      setLocaleFromLanguageTag(langTag);
      applyStaticTranslations();
      this.ui.setMuted(this.audio.isMuted(), this.platformAudioEnabled);
      return langTag;
    });

    let save = this.storage.getSave();
    try {
      const [hydratedSave] = await Promise.all([
        this.storage.hydrate(),
        Promise.race([
          langPromise,
          new Promise<string>((resolve) => setTimeout(() => resolve('en'), 600)),
        ]),
        this.forgeScene.loadModels().catch(() => {
          ytPlayables.logError();
        }),
      ]);
      save = hydratedSave;
    } catch {
      ytPlayables.logError();
    }

    this.activeSession = createLevelSession(save.unlockedLevel);
    this.audio.setPlatformAudioEnabled(this.platformAudioEnabled);
    this.audio.setMuted(save.muted);
    this.audio.setWorkshopSpace(save.workshopSpace);
    this.forgeScene.setWorkshopSpace(save.workshopSpace);
    this.forgeScene.setLightingPreset(save.lightingPreset);
    this.forgeScene.syncApprenticeTasks(save.apprenticeTasks, save.hiredApprentices);
    this.forgeScene.setEquippedToolVisual(save.equippedTool);
    this.forgeScene.setGuestbookPlaques(save.guestbookEntries.map((e) => e.visitorId));
    this.meteorShowerState.oreCount = save.celestialOreCount;
    this.ui.updateMeteorHud(this.meteorShowerState);
    this.ui.setMuted(save.muted, this.platformAudioEnabled);
    this.forgeScene.setActiveBlade(
      this.activeSession.metalId,
      0.85,
      0.25,
      this.activeSession.silhouette
    );
    this.ui.syncSessionHeader(this.activeSession, save);
    this.ui.renderWallList(save.blades);
    this.forgeScene.refreshWeaponWall(save.blades);
    this.forgeScene.refreshHeirloomGallery(save.blades, save.heirloomMounts);
    this.forgeScene.refreshTournamentTrophies(save.tournamentTrophies.length);
    this.forgeScene.setCameraMode('title');
    this.ui.setScreen('title');

    // Render one complete title frame, hide loading overlay, and ONLY THEN call gameReady()
    this.forgeScene.render();
    this.ui.setLoadingVisible(false);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    ytPlayables.gameReady();

    if (save.totalAccuracyScore > 0) {
      void ytPlayables.sendScore(save.totalAccuracyScore);
    }

    this.startLoop();
  }

  private getCanvasNdc(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    };
  }

  private bindInputs(): void {
    const onResize = () => this.forgeScene.resize(window.innerWidth, window.innerHeight);
    window.addEventListener('resize', onResize);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.paused) return;
      this.audio.unlock();
      this.pointerDown = true;
      this.pointerStartX = e.clientX;
      this.pointerLastX = e.clientX;
      this.pointerLastY = e.clientY;
      this.wallDragged = false;

      if (this.screen === 'engrave') {
        const ndc = this.getCanvasNdc(e);
        const hit = this.forgeScene.pickBladeEngraveUV(ndc.x, ndc.y);
        if (hit) {
          this.engravingStrokeActive = true;
          this.engravingDraft.preset = 'custom';
          this.engravingDraft.strokes.push([[hit.u, hit.v]]);
          if (this.engravingDraft.strokes.length > 64) {
            this.engravingDraft.strokes.shift();
          }
          this.forgeScene.setActiveBladeEngraving(this.engravingDraft);
          this.forgeScene.emitEngraveSparks(hit.worldPos, this.engravingDraft.style);
          this.audio.playRuneEtch(hit.u);
        }
        return;
      }

      if (this.screen === 'title') {
        const ndc = this.getCanvasNdc(e);
        if (this.celestialSpiritState.manifested && this.forgeScene.pickCelestialSpirit(ndc.x, ndc.y)) {
          this.channelCelestialSpirit();
          return;
        }
        if (this.meteorShowerState.shardAvailable && this.forgeScene.pickMeteorShard(ndc.x, ndc.y)) {
          this.harvestMeteoriteOre();
          return;
        }
      }

      if (this.screen === 'playing' && !this.paused && !this.shattered) {
        const ndc = this.getCanvasNdc(e);
        if (this.celestialSpiritState.manifested && this.forgeScene.pickCelestialSpirit(ndc.x, ndc.y)) {
          this.channelCelestialSpirit();
          return;
        }
        if (this.spiritState.manifested && this.forgeScene.pickForgeSpirit(ndc.x, ndc.y)) {
          this.channelSpirit();
          return;
        }
        this.handleActionStart();
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.paused) return;
      if (this.screen === 'engrave') {
        this.canvas.style.cursor = 'crosshair';
        if (!this.pointerDown || !this.engravingStrokeActive) return;
        const ndc = this.getCanvasNdc(e);
        const hit = this.forgeScene.pickBladeEngraveUV(ndc.x, ndc.y);
        if (hit) {
          const curStroke = this.engravingDraft.strokes[this.engravingDraft.strokes.length - 1];
          if (curStroke) {
            const last = curStroke[curStroke.length - 1];
            const dist = Math.hypot(hit.u - last[0], hit.v - last[1]);
            if (dist >= 0.012 && curStroke.length < 48) {
              curStroke.push([hit.u, hit.v]);
              this.forgeScene.setActiveBladeEngraving(this.engravingDraft);
              this.forgeScene.emitEngraveSparks(hit.worldPos, this.engravingDraft.style);
              this.audio.playRuneEtch(hit.u);
            }
          }
        }
        return;
      }

      if (this.screen === 'gallery') {
        if (this.pointerDown && this.inspectedGalleryPillar !== null) {
          const dx = e.clientX - this.pointerLastX;
          const dy = e.clientY - this.pointerLastY;
          if (Math.abs(dx) + Math.abs(dy) > 2) {
            this.wallDragged = true;
            this.forgeScene.addGalleryInspectRotation(dx, dy);
          }
          this.pointerLastX = e.clientX;
          this.pointerLastY = e.clientY;
        } else if (!this.pointerDown) {
          const ndc = this.getCanvasNdc(e);
          const hovered = this.forgeScene.pickGalleryPillar(ndc.x, ndc.y);
          this.canvas.style.cursor =
            hovered !== null
              ? 'pointer'
              : this.inspectedGalleryPillar !== null
                ? 'grab'
                : 'default';
        }
        return;
      }

      if (this.screen === 'wall') {
        if (this.pointerDown && this.inspectedBladeIndex !== null) {
          const dx = e.clientX - this.pointerLastX;
          const dy = e.clientY - this.pointerLastY;
          if (Math.abs(dx) + Math.abs(dy) > 2) {
            this.wallDragged = true;
            this.forgeScene.addInspectRotation(dx, dy);
          }
          this.pointerLastX = e.clientX;
          this.pointerLastY = e.clientY;
        } else if (!this.pointerDown) {
          const ndc = this.getCanvasNdc(e);
          const hovered = this.forgeScene.pickWallBlade(ndc.x, ndc.y);
          this.forgeScene.setHoveredWallBlade(hovered);
          this.canvas.style.cursor =
            hovered !== null ? 'pointer' : this.inspectedBladeIndex !== null ? 'grab' : 'default';
        }
        return;
      }

      this.canvas.style.cursor = 'crosshair';
      if (!this.pointerDown || this.screen !== 'playing' || this.paused || this.shattered) return;
      const dx = e.clientX - this.pointerStartX;
      this.handleSwipeMotion(dx);
    });

    window.addEventListener('pointerup', (e) => {
      if (this.paused || !this.pointerDown) return;
      this.pointerDown = false;
      this.engravingStrokeActive = false;

      if (this.screen === 'gallery') {
        if (!this.wallDragged) {
          const ndc = this.getCanvasNdc(e);
          const picked = this.forgeScene.pickGalleryPillar(ndc.x, ndc.y);
          if (picked !== null) {
            this.audio.playUiClick();
            this.inspectGalleryPillar(picked);
          }
        }
        return;
      }

      if (this.screen === 'wall') {
        if (!this.wallDragged) {
          const ndc = this.getCanvasNdc(e);
          const picked = this.forgeScene.pickWallBlade(ndc.x, ndc.y);
          if (picked !== null) {
            this.audio.playUiClick();
            this.inspectBlade(picked);
          }
        }
        return;
      }

      if (this.screen === 'playing') {
        this.handleActionRelease();
      }
    });

    window.addEventListener('pointercancel', () => {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      this.engravingStrokeActive = false;
      if (this.screen === 'playing') {
        this.handleActionRelease();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (this.paused || e.repeat) return;
      if (e.code === 'KeyE') {
        if (
          (this.screen === 'title' || this.screen === 'playing') &&
          !this.paused &&
          !this.shattered &&
          this.celestialSpiritState.manifested
        ) {
          e.preventDefault();
          this.audio.unlock();
          this.channelCelestialSpirit();
          return;
        }
        if (this.screen === 'playing' && !this.paused && !this.shattered && this.spiritState.manifested) {
          e.preventDefault();
          this.audio.unlock();
          this.channelSpirit();
          return;
        }
      } else if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'Enter') {
        if (this.screen === 'playing' && !this.paused && !this.shattered) {
          e.preventDefault();
          this.audio.unlock();
          this.keyHeld = true;
          this.handleActionStart();
        }
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        if (this.screen === 'wall' && this.inspectedBladeIndex !== null) {
          const count = Math.min(12, this.storage.getSave().blades.length);
          if (count > 1) {
            this.audio.playUiClick();
            this.inspectBlade((this.inspectedBladeIndex + 1) % count);
          }
          return;
        }
        this.swipeKeyDir = 1;
        if (this.screen === 'playing' && !this.paused && !this.shattered) {
          this.audio.unlock();
          this.handleActionStart();
        }
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        if (this.screen === 'wall' && this.inspectedBladeIndex !== null) {
          const count = Math.min(12, this.storage.getSave().blades.length);
          if (count > 1) {
            this.audio.playUiClick();
            this.inspectBlade((this.inspectedBladeIndex - 1 + count) % count);
          }
          return;
        }
        this.swipeKeyDir = -1;
        if (this.screen === 'playing' && !this.paused && !this.shattered) {
          this.audio.unlock();
          this.handleActionStart();
        }
      } else if (e.code === 'Escape') {
        if (this.ui.hasOpenModal()) {
          this.audio.playUiClick();
          this.ui.closeModals();
        } else if (this.screen === 'engrave') {
          this.cancelEngraving();
        } else if (this.screen === 'enchant' || this.screen === 'gallery') {
          this.audio.playUiClick();
          this.returnToTitle();
        } else if (this.screen === 'wall') {
          if (this.inspectedBladeIndex !== null) {
            this.inspectBlade(null);
          } else {
            this.returnToTitle();
          }
        } else if (this.screen === 'playing') {
          this.returnToTitle();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'Enter') {
        this.keyHeld = false;
        if (this.screen === 'playing') {
          this.handleActionRelease();
        }
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.swipeKeyDir = 0;
        if (this.screen === 'playing') {
          this.handleActionRelease();
        }
      }
    });
  }

  private pollHardwareGamepad(): void {
    if (this.screen !== 'playing' || this.paused || this.shattered) return;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (!pad) return;
    const pressed = Boolean(pad.buttons[0]?.pressed || pad.buttons[1]?.pressed || pad.buttons[7]?.pressed);
    if (pressed && !this.prevGamepadDown) {
      this.audio.unlock();
      this.handleActionStart();
    } else if (!pressed && this.prevGamepadDown) {
      this.handleActionRelease();
    }
    if (pressed && Math.abs(pad.axes[0] || 0) > 0.35) {
      this.handleSwipeMotion((pad.axes[0] || 0) * 140);
    }
    this.prevGamepadDown = pressed;
  }

  // -------------------- WORKSHOP ACOUSTICS, LIGHTING, TITLES & APPRENTICES --------------------

  setWorkshopSpace(space: WorkshopSpaceId, playPreview = false): void {
    this.storage.setWorkshopSpace(space);
    this.audio.setWorkshopSpace(space);
    this.audio.setActiveWeaponAcoustics(this.activeSession.metalId, this.activeSession.silhouette);
    this.forgeScene.setWorkshopSpace(space);
    this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
    this.ui.updateAcousticReadout(this.audio.getAcousticSummary());
    if (playPreview) {
      this.audio.playSpacePreview(this.activeSession.metalId, this.activeSession.silhouette);
    }
    this.updateDebugState();
  }

  // -------------------- TRAVELING MASTER ARTISAN VISITORS --------------------

  summonVisitor(visitorId?: VisitorId): VisitorId {
    let target = visitorId ? getVisitorConfig(visitorId) : null;
    if (!target) {
      target = TRAVELING_VISITORS[this.visitorRotationIdx % TRAVELING_VISITORS.length];
      this.visitorRotationIdx = (this.visitorRotationIdx + 1) % TRAVELING_VISITORS.length;
    }
    this.activeVisitorId = target.id;
    this.visitorArrivalTimer = 24.0;
    this.forgeScene.setVisitorPresence(true, target.tunicColor, target.apronColor, target.accentHex);
    this.ui.updateVisitorBanner(target, this.storage.getSave());
    this.audio.playVisitorArrival();
    this.updateDebugState();
    return target.id;
  }

  dismissVisitor(): void {
    this.activeVisitorId = null;
    this.visitorArrivalTimer = 26.0;
    this.forgeScene.setVisitorPresence(false);
    this.ui.updateVisitorBanner(null, this.storage.getSave());
    this.updateDebugState();
  }

  startVisitorRace(visitorId?: VisitorId): boolean {
    const id = visitorId ?? this.activeVisitorId ?? TRAVELING_VISITORS[0].id;
    const visitor = getVisitorConfig(id);
    if (!visitor) return false;
    this.activeVisitorId = visitor.id;
    this.ui.updateVisitorBanner(null, this.storage.getSave());
    const session = createVisitorRaceSession(visitor);
    this.startSession(session);
    return true;
  }

  triggerMeteorShower(): void {
    const featured =
      METEOR_ESSENCE_ORDER[this.meteorEssenceRotationIdx % METEOR_ESSENCE_ORDER.length];
    this.meteorEssenceRotationIdx++;

    this.meteorShowerState.active = true;
    this.meteorShowerState.timeRemaining = 24.0;
    this.meteorShowerState.shardAvailable = true;
    this.meteorShowerState.oreCount = this.storage.getSave().celestialOreCount;
    this.meteorShowerState.featuredEssence = featured;
    this.meteorNextTimer = 42.0;

    // Hide visitor banner if open so meteor shower announcement stays unobstructed
    if (this.activeVisitorId) {
      this.ui.updateVisitorBanner(null, this.storage.getSave());
    }
    this.forgeScene.setMeteorShower(true, true);
    this.audio.playMeteorShowerChime();
    this.ui.updateMeteorHud(this.meteorShowerState);

    // Manifest a mythical Celestial Forge Spirit alongside the Midnight Meteor Shower
    this.spawnCelestialSpirit();
    this.updateDebugState();
  }

  harvestMeteoriteOre(): boolean {
    if (!this.meteorShowerState.shardAvailable && !this.meteorShowerState.active) {
      return false;
    }
    const newCount = this.storage.addCelestialOre(2);
    const featured = this.meteorShowerState.featuredEssence;
    const secondary =
      METEOR_ESSENCE_ORDER[
        (METEOR_ESSENCE_ORDER.indexOf(featured) + 1) % METEOR_ESSENCE_ORDER.length
      ];
    this.storage.addMeteorEssence(featured, 2);
    this.storage.addMeteorEssence(secondary, 1);

    const essCfg = getEssenceConfig(featured);
    this.meteorShowerState.shardAvailable = false;
    this.meteorShowerState.oreCount = newCount;
    this.forgeScene.triggerMeteorHarvestVfx();
    this.forgeScene.setMeteorShower(this.meteorShowerState.active, false);
    this.audio.playMeteorHarvest();
    this.ui.showJudgment(`ORE +2 · ${essCfg.shortName.toUpperCase()} +2!`, 'celestial');
    this.ui.updateMeteorHud(this.meteorShowerState);
    const save = this.storage.getSave();
    this.ui.syncSessionHeader(this.activeSession, save);
    if (this.screen === 'enchant') {
      this.ui.renderEnchantStation(save, this.enchantingBladeId, this.previewEnchantId);
    }
    this.updateDebugState();
    return true;
  }

  // -------------------- MYTHIC RUNE ENCHANTING STATION --------------------

  private getEnchantBoosts() {
    return computeEnchantmentWorkshopBoosts(this.storage.getSave().blades);
  }

  openEnchant(bladeId?: string): void {
    const save = this.storage.getSave();
    const target = bladeId
      ? save.blades.find((b) => b.id === bladeId)
      : save.blades[0];

    this.screen = 'enchant';
    this.enchantingBladeId = target?.id ?? null;
    this.previewEnchantId = target?.enchantment ?? null;
    this.inspectedBladeIndex = null;
    this.inspectedGalleryPillar = null;
    this.rivalryState = null;
    this.forgeScene.setRivalryStage(false);
    this.forgeScene.setTournamentMode(false);
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);

    if (target) {
      this.forgeScene.setActiveBlade(
        target.metalId,
        target.quality / 100,
        1.0,
        target.silhouette || 'arming'
      );
      this.forgeScene.updateBladeAppearance(target.quality / 100, 1.0, false, 0.25);
      this.forgeScene.setActiveBladeEngraving(target.engraving);
      this.forgeScene.setActiveBladeEnchantment(target.enchantment);
      this.forgeScene.setBladeVisible(true);
    }
    this.forgeScene.setCameraMode('enchant');
    this.ui.renderEnchantStation(save, this.enchantingBladeId, this.previewEnchantId);
    this.ui.setScreen('enchant');
    this.updateDebugState();
  }

  private selectEnchantBlade(bladeId: string): void {
    const save = this.storage.getSave();
    const target = save.blades.find((b) => b.id === bladeId);
    if (!target) return;
    this.enchantingBladeId = target.id;
    this.previewEnchantId = target.enchantment ?? null;
    this.forgeScene.setActiveBlade(
      target.metalId,
      target.quality / 100,
      1.0,
      target.silhouette || 'arming'
    );
    this.forgeScene.updateBladeAppearance(target.quality / 100, 1.0, false, 0.25);
    this.forgeScene.setActiveBladeEngraving(target.engraving);
    this.forgeScene.setActiveBladeEnchantment(target.enchantment);
    this.ui.renderEnchantStation(save, this.enchantingBladeId, this.previewEnchantId);
    this.updateDebugState();
  }

  private previewEnchantment(enchantId: MythicEnchantmentId): void {
    this.previewEnchantId = enchantId;
    this.forgeScene.setActiveBladeEnchantment(enchantId);
    this.ui.renderEnchantStation(
      this.storage.getSave(),
      this.enchantingBladeId,
      this.previewEnchantId
    );
  }

  imbueEnchantment(bladeId: string, enchantId: MythicEnchantmentId): boolean {
    const cfg = getEnchantmentConfig(enchantId);
    if (!cfg) return false;
    const save = this.storage.getSave();
    const blade = save.blades.find((b) => b.id === bladeId);
    if (!blade) return false;
    if (blade.enchantment === enchantId) return true;
    if (!this.storage.consumeMeteorEssence(cfg.essenceId, cfg.cost)) return false;

    this.storage.setBladeEnchantment(bladeId, enchantId);
    this.enchantingBladeId = bladeId;
    this.previewEnchantId = enchantId;

    const updated = this.storage.getSave();
    this.forgeScene.setActiveBladeEnchantment(enchantId);
    this.forgeScene.emitEnchantBurst(enchantId);
    this.forgeScene.refreshWeaponWall(updated.blades);
    this.forgeScene.refreshHeirloomGallery(updated.blades, updated.heirloomMounts);

    const pitchMap: Record<MythicEnchantmentId, number> = {
      solar_flare: 1.0,
      glacial_aegis: 1.18,
      tempest_arc: 1.32,
      void_eclipse: 0.88,
    };
    this.audio.playMythicEnchant(pitchMap[enchantId] || 1.0);
    this.ui.showJudgment(`${cfg.icon} ${cfg.name.toUpperCase()} IMBUED!`, 'celestial');
    this.ui.renderEnchantStation(updated, this.enchantingBladeId, this.previewEnchantId);
    this.ui.renderWallList(updated.blades);
    this.updateDebugState();
    return true;
  }

  // -------------------- HEIRLOOM GALLERY ROOM --------------------

  openGallery(): void {
    this.screen = 'gallery';
    this.inspectedBladeIndex = null;
    this.inspectedGalleryPillar = null;
    this.engravingBladeId = null;
    this.enchantingBladeId = null;
    this.rivalryState = null;
    this.resetSpiritState();
    this.forgeScene.setCelestialBuffActive(false);
    this.forgeScene.setRivalryStage(false);
    this.forgeScene.setTournamentMode(false);
    this.ui.updateRivalryHud(null);
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);
    this.audio.stopQuenchLoop(false);
    this.audio.playGalleryEnter();

    const save = this.storage.getSave();
    this.forgeScene.refreshHeirloomGallery(save.blades, save.heirloomMounts);
    this.forgeScene.setCameraMode('gallery');
    this.ui.renderHeirloomGallery(save, null);
    this.ui.setScreen('gallery');
    this.updateDebugState();
  }

  inspectGalleryPillar(pillarIndex: number | null): void {
    if (pillarIndex !== null && (pillarIndex < 0 || pillarIndex >= 4)) {
      this.inspectedGalleryPillar = null;
    } else {
      this.inspectedGalleryPillar = pillarIndex;
    }
    this.forgeScene.setInspectedGalleryPillar(this.inspectedGalleryPillar);
    this.ui.renderHeirloomGallery(this.storage.getSave(), this.inspectedGalleryPillar);
    this.updateDebugState();
  }

  mountHeirloom(pillarIndex: number, bladeId: string | null): boolean {
    const ok = this.storage.setHeirloomMount(pillarIndex, bladeId);
    if (!ok) return false;
    const save = this.storage.getSave();
    this.forgeScene.refreshHeirloomGallery(save.blades, save.heirloomMounts);
    this.audio.playGalleryEnter();
    this.ui.renderHeirloomGallery(save, this.inspectedGalleryPillar);
    this.updateDebugState();
    return true;
  }

  // -------------------- ANNUAL GRAND MASTER SMITH TOURNAMENT --------------------

  private ensureTournamentBracket(): TournamentRuntimeState {
    const save = this.storage.getSave();
    if (!this.tournamentState) {
      this.tournamentState = createInitialTournamentBracket(save.tournamentWins + 1);
    }
    return this.tournamentState;
  }

  openTournament(): void {
    const save = this.storage.getSave();
    const bracket = this.ensureTournamentBracket();
    this.ui.openTournamentModal(bracket, save);
    this.updateDebugState();
  }

  resetTournament(): void {
    const save = this.storage.getSave();
    this.tournamentState = createInitialTournamentBracket(save.tournamentWins + 1);
    this.ui.openTournamentModal(this.tournamentState, save);
    this.updateDebugState();
  }

  startTournamentStage(): boolean {
    const save = this.storage.getSave();
    if (!this.tournamentState || this.tournamentState.champion || this.tournamentState.eliminated) {
      this.tournamentState = createInitialTournamentBracket(save.tournamentWins + 1);
    }
    const stage = getTournamentStageConfig(this.tournamentState.stageIndex);
    const session = createTournamentStageSession(stage, this.tournamentState.year);
    this.startSession(session);
    return true;
  }

  equipForgingTool(toolId: ForgingToolId | null): boolean {
    const ok = this.storage.equipForgingTool(toolId);
    if (!ok) return false;
    const save = this.storage.getSave();
    this.forgeScene.setEquippedToolVisual(save.equippedTool);
    this.ui.syncSessionHeader(this.activeSession, save);
    this.updateDebugState();
    return true;
  }

  forgeBlueprint(blueprintId: RareBlueprintId): boolean {
    const save = this.storage.getSave();
    if (!save.unlockedBlueprints.includes(blueprintId)) return false;
    const bp = getBlueprintConfig(blueprintId);
    if (!bp) return false;
    const session = createBlueprintSession(bp);
    this.startSession(session);
    return true;
  }

  private getEquippedTool() {
    return getForgingToolConfig(this.storage.getSave().equippedTool);
  }

  private isCelestialBuffActive(buff: CelestialSpiritBuffType): boolean {
    return (
      this.celestialSpiritState.activeBuff === buff &&
      !this.celestialSpiritState.primedForNextRun &&
      this.celestialSpiritState.buffTimeRemaining > 0
    );
  }

  private getQuenchSweetBounds(): { min: number; max: number } {
    const tool = this.getEquippedTool();
    const celestialBonus = this.isCelestialBuffActive('celestial_temper') ? 0.1 : 0;
    const enchantBonus = this.getEnchantBoosts().quenchSweetBonus;
    const extraHalf = ((tool?.sweetSpotBonus ?? 0) + celestialBonus + enchantBonus) * 0.5;
    return {
      min: Math.max(0.24, 0.44 - extraHalf),
      max: Math.min(0.86, 0.68 + extraHalf),
    };
  }

  private setQuenchGaugeTemp(norm: number, visible: boolean, active: boolean): void {
    const clamped = Math.max(0.05, Math.min(1.0, norm));
    const { min, max } = this.getQuenchSweetBounds();
    const inSweet = clamped >= min && clamped <= max;
    const approaching = !inSweet && clamped > max && clamped <= max + 0.14;

    if (active && inSweet && !this.wasInQuenchSweetSpot) {
      this.audio.playSweetSpotEnterCue();
    }
    this.wasInQuenchSweetSpot = active && inSweet;

    this.quenchGauge.visible = visible;
    this.quenchGauge.active = active;
    this.quenchGauge.tempNormalized = clamped;
    this.quenchGauge.tempCelsius = Math.round(
      QUENCH_TEMP_MIN_C + clamped * (QUENCH_TEMP_MAX_C - QUENCH_TEMP_MIN_C)
    );
    this.quenchGauge.sweetMin = min;
    this.quenchGauge.sweetMax = max;
    this.quenchGauge.inSweetSpot = inSweet;
    this.quenchGauge.approachingSweetSpot = approaching;

    if (active) {
      this.forgeScene.setQuenchSweetSpot(inSweet, clamped);
    }
    this.ui.updateQuenchGauge(this.quenchGauge);
  }

  triggerQuenchPreview(heatRatio = 0.56): void {
    const h = Math.max(0.2, Math.min(1.0, heatRatio));
    this.heat = Math.round(h * 100);
    this.quenchPreviewTimer = 4.5;
    this.quenchOutcomeFlashTimer = 0;
    this.quenchGauge.lastOutcome = null;
    this.wasInQuenchSweetSpot = false;
    this.setQuenchGaugeTemp(h, true, true);
    this.forgeScene.updateBladeAppearance(this.quality / 100, 0.5, false, h);
    this.forgeScene.setQuenching(true, h, this.quenchGauge.inSweetSpot);
    this.audio.playQuenchSizzle(1.0, h);
    this.updateDebugState();
  }

  setLightingPreset(preset: LightingPresetId): void {
    this.storage.setLightingPreset(preset);
    this.forgeScene.setLightingPreset(preset);
    this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
    this.updateDebugState();
  }

  equipTitle(title: string): void {
    this.storage.setActiveTitle(title);
    this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
    this.updateDebugState();
  }

  hireApprentice(id: ApprenticeId): boolean {
    const cfg = getApprenticeConfig(id);
    if (!cfg) return false;
    const ok = this.storage.hireApprentice(id, cfg.cost, cfg.role);
    if (ok) {
      this.audio.playApprenticeHire();
      const save = this.storage.getSave();
      this.forgeScene.syncApprenticeTasks(save.apprenticeTasks, save.hiredApprentices);
      this.ui.syncSessionHeader(this.activeSession, save);
      this.updateDebugState();
    }
    return ok;
  }

  assignApprentice(id: ApprenticeId | null, role: ApprenticeRole): void {
    this.storage.assignApprentice(id, role);
    const save = this.storage.getSave();
    this.forgeScene.syncApprenticeTasks(save.apprenticeTasks, save.hiredApprentices);
    this.ui.syncSessionHeader(this.activeSession, save);
    this.updateDebugState();
  }

  assignApprenticeTask(id: ApprenticeId, task: ApprenticeTask): void {
    this.storage.assignApprenticeTask(id, task);
    const save = this.storage.getSave();
    this.forgeScene.syncApprenticeTasks(save.apprenticeTasks, save.hiredApprentices);
    this.ui.syncSessionHeader(this.activeSession, save);
    this.updateDebugState();
  }

  private checkAndUnlockAchievements(opts?: {
    session?: ActiveSessionConfig;
    rank?: BladeRank;
    accuracy?: number;
    shattered?: boolean;
    rivalryWon?: boolean;
    livePerfectStreak?: number;
    justEngraved?: boolean;
  }): AchievementConfig[] {
    const newlyUnlocked = evaluateNewAchievements({
      save: this.storage.getSave(),
      ...opts,
    });
    if (newlyUnlocked.length === 0) return [];
    const granted: AchievementConfig[] = [];
    for (const ach of newlyUnlocked) {
      if (this.storage.unlockAchievement(ach.id, ach.rewardGold)) {
        granted.push(ach);
      }
    }
    if (granted.length > 0) {
      this.audio.playUpgradeUnlock();
      this.ui.showAchievementToasts(granted);
      this.ui.syncSessionHeader(this.activeSession, this.storage.getSave());
      this.updateDebugState();
    }
    return granted;
  }

  purchaseGuildUpgrade(id: GuildUpgradeId): boolean {
    const cfg = getGuildUpgradeConfig(id);
    if (!cfg) return false;
    const ok = this.storage.purchaseGuildUpgrade(id, cfg.cost, cfg.requires);
    if (ok) {
      this.audio.playUpgradeUnlock();
      this.checkAndUnlockAchievements();
      const save = this.storage.getSave();
      this.ui.syncSessionHeader(this.activeSession, save);
      this.updateDebugState();
    }
    return ok;
  }

  private resetSpiritState(): void {
    this.spiritState = {
      manifested: false,
      manifestedBuff: null,
      manifestTimeRemaining: 0,
      activeBuff: null,
      buffTimeRemaining: 0,
      buffDuration: 9.0,
    };
    this.forgeScene.setForgeSpiritVisual(false);
    this.ui.updateSpiritHud(this.spiritState);
  }

  manifestSpirit(buffOverride?: ForgeSpiritBuffType): boolean {
    if (this.screen !== 'playing' || this.shattered) return false;
    const chosenBuff: ForgeSpiritBuffType =
      buffOverride ??
      (this.activeSession.heatManagement && (this.heat < 62 || this.heat > 92 || Math.random() < 0.45)
        ? 'instant_cool'
        : 'double_accuracy');

    this.spiritState.manifested = true;
    this.spiritState.manifestedBuff = chosenBuff;
    this.spiritState.manifestTimeRemaining = 7.5;
    this.spiritSpawnedCount++;

    this.forgeScene.setForgeSpiritVisual(true, chosenBuff);
    this.audio.playSpiritManifest(chosenBuff);
    this.ui.updateSpiritHud(this.spiritState);
    this.updateDebugState();
    return true;
  }

  channelSpirit(): boolean {
    if (
      this.screen !== 'playing' ||
      this.shattered ||
      !this.spiritState.manifested ||
      !this.spiritState.manifestedBuff
    ) {
      return false;
    }

    const buff = this.spiritState.manifestedBuff;
    const guildBonuses = this.getGuildBonuses();
    const duration = 9.0 + guildBonuses.spiritDurationBonusSec;

    this.spiritState.manifested = false;
    this.spiritState.manifestedBuff = null;
    this.spiritState.manifestTimeRemaining = 0;
    this.spiritState.activeBuff = buff;
    this.spiritState.buffDuration = duration;
    this.spiritState.buffTimeRemaining = duration;

    this.forgeScene.setForgeSpiritVisual(false, buff);
    this.forgeScene.triggerSpiritChannelVfx(buff);
    this.audio.playSpiritChannel(buff);

    if (buff === 'instant_cool') {
      // Immediately cool / stabilize volatile metal to optimal forging temperature + polish quality
      this.heat = 88;
      this.quality = Math.min(100, this.quality + 4.0);
      this.ui.showJudgment('INSTANT COOLING!', 'spirit-cool');
    } else {
      this.ui.showJudgment('2X ACCURACY BLESSING!', 'spirit');
    }

    this.ui.updateSpiritHud(this.spiritState);
    this.updateDebugState();
    return true;
  }

  spawnCelestialSpirit(buffOverride?: CelestialSpiritBuffType): boolean {
    if (this.screen !== 'title' && this.screen !== 'playing') return false;
    const catalog: Array<{ buff: CelestialSpiritBuffType; name: string; label: string }> = [
      { buff: 'cosmic_precision', name: 'Astraea of the Zenith', label: 'Cosmic Precision' },
      { buff: 'celestial_temper', name: 'Vespera the Starweaver', label: 'Celestial Temper' },
      { buff: 'starlight_tempo', name: 'Orion of the Comet', label: 'Starlight Tempo' },
    ];
    const picked = buffOverride
      ? catalog.find((c) => c.buff === buffOverride) ?? catalog[0]
      : catalog[this.celestialSpiritRotationIdx++ % catalog.length];

    this.celestialSpiritState.manifested = true;
    this.celestialSpiritState.spiritName = picked.name;
    this.celestialSpiritState.manifestedBuff = picked.buff;
    this.celestialSpiritState.manifestTimeRemaining = Math.max(
      18.0,
      this.meteorShowerState.active ? this.meteorShowerState.timeRemaining : 20.0
    );

    this.forgeScene.setCelestialSpiritVisual(true, picked.buff);
    this.audio.playCelestialSpiritManifest();
    this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);
    this.updateDebugState();
    return true;
  }

  channelCelestialSpirit(): boolean {
    if (
      (this.screen !== 'title' && this.screen !== 'playing') ||
      this.shattered ||
      !this.celestialSpiritState.manifested ||
      !this.celestialSpiritState.manifestedBuff
    ) {
      return false;
    }

    const buff = this.celestialSpiritState.manifestedBuff;
    const guildBonuses = this.getGuildBonuses();
    const baseDur = buff === 'celestial_temper' ? 20.0 : 18.0;
    const duration = baseDur + guildBonuses.spiritDurationBonusSec;
    const labelMap: Record<CelestialSpiritBuffType, string> = {
      cosmic_precision: 'Cosmic Precision',
      celestial_temper: 'Celestial Temper',
      starlight_tempo: 'Starlight Tempo',
    };
    const calloutMap: Record<
      CelestialSpiritBuffType,
      'COSMIC PRECISION!' | 'CELESTIAL TEMPER!' | 'STARLIGHT TEMPO!'
    > = {
      cosmic_precision: 'COSMIC PRECISION!',
      celestial_temper: 'CELESTIAL TEMPER!',
      starlight_tempo: 'STARLIGHT TEMPO!',
    };

    this.celestialSpiritState.manifested = false;
    this.celestialSpiritState.manifestedBuff = null;
    this.celestialSpiritState.manifestTimeRemaining = 0;
    this.celestialSpiritState.activeBuff = buff;
    this.celestialSpiritState.activeBuffLabel = labelMap[buff];
    this.celestialSpiritState.buffDuration = duration;
    this.celestialSpiritState.buffTimeRemaining = duration;
    this.celestialSpiritState.primedForNextRun = this.screen === 'title';
    this.celestialSpiritState.channeledCount++;

    this.forgeScene.setCelestialSpiritVisual(false, buff);
    this.forgeScene.triggerCelestialStarlightBurst();
    this.forgeScene.setCelestialBuffActive(this.screen === 'playing');
    this.audio.playCelestialStarlightBurst();
    this.ui.showJudgment(calloutMap[buff], 'starlight');

    if (this.screen === 'playing' && buff === 'celestial_temper') {
      // Immediate gleaming starlight temper polish
      this.quality = Math.min(100, this.quality + 6.0);
    }

    this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);
    this.updateDebugState();
    return true;
  }

  // -------------------- CUSTOM RUNE ENGRAVING STATION --------------------

  private getEngravingBladeRecord(): ForgedBladeRecord | undefined {
    if (!this.engravingBladeId) return undefined;
    return this.storage.getSave().blades.find((b) => b.id === this.engravingBladeId);
  }

  openEngrave(bladeId?: string): void {
    const save = this.storage.getSave();
    const target = bladeId
      ? save.blades.find((b) => b.id === bladeId)
      : save.blades[0];
    if (!target) return;

    this.engravingReturnScreen = this.screen === 'gameover' ? 'gameover' : 'wall';
    this.engravingBladeId = target.id;
    this.engravingDraft = target.engraving
      ? structuredClone(target.engraving)
      : {
          style: target.metalId === 'meteoric' ? 'astral' : target.metalId === 'dragonsteel' ? 'wyrm' : 'ember',
          preset: 'custom',
          strokes: [],
        };

    this.screen = 'engrave';
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);
    this.forgeScene.setActiveBlade(
      target.metalId,
      target.quality / 100,
      1.0,
      target.silhouette || 'arming'
    );
    this.forgeScene.updateBladeAppearance(target.quality / 100, 1.0, false, 0.22);
    this.forgeScene.setBladeVisible(true);
    this.forgeScene.setActiveBladeEngraving(this.engravingDraft);
    this.forgeScene.setCameraMode('engrave');

    this.ui.renderEngraveControls(
      target.bladeTitle,
      this.engravingDraft.style,
      this.engravingDraft.preset
    );
    this.ui.setScreen('engrave');
    this.updateDebugState();
  }

  applyRunePreset(preset: RunePresetId, style?: RuneStyleId): void {
    if (style) {
      this.engravingDraft.style = style;
    }
    if (preset === 'custom') {
      this.engravingDraft.preset = 'custom';
    } else {
      this.engravingDraft.preset = preset;
      this.engravingDraft.strokes = buildPresetStrokes(preset);
    }
    this.forgeScene.setActiveBladeEngraving(this.engravingDraft);
    this.forgeScene.emitEngraveSparks(
      new THREE.Vector3(-0.10, 1.04, 0),
      this.engravingDraft.style
    );
    this.audio.playRuneComplete();

    const rec = this.getEngravingBladeRecord();
    this.ui.renderEngraveControls(
      rec?.bladeTitle || this.activeSession.title,
      this.engravingDraft.style,
      this.engravingDraft.preset
    );
  }

  private saveEngraving(): void {
    if (!this.engravingBladeId) return;
    const toSave =
      this.engravingDraft.strokes.length > 0 ? structuredClone(this.engravingDraft) : undefined;
    this.storage.updateBladeEngraving(this.engravingBladeId, toSave);
    this.audio.playRuneComplete();
    if (toSave && toSave.strokes.length > 0) {
      this.checkAndUnlockAchievements({ justEngraved: true });
    }

    const save = this.storage.getSave();
    const wallIdx = save.blades.slice(0, 12).findIndex((b) => b.id === this.engravingBladeId);
    this.engravingBladeId = null;

    this.openWall();
    if (wallIdx >= 0) {
      this.inspectBlade(wallIdx);
    }
  }

  private cancelEngraving(): void {
    this.engravingBladeId = null;
    if (this.engravingReturnScreen === 'wall') {
      this.openWall();
    } else {
      this.returnToTitle();
    }
  }

  // -------------------- SESSION LIFECYCLE --------------------

  startLevel(levelNumber: number): void {
    const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber)));
    this.startSession(createLevelSession(clamped));
  }

  startContract(contractId: string): void {
    const contract = getContractConfig(contractId);
    if (!contract) return;
    this.startSession(createContractSession(contract));
  }

  startTrack(metalId: MetalId = this.activeSession.metalId): void {
    this.startSession(createFreeForgeSession(metalId));
  }

  startRivalry(
    contestId: RivalryContestId,
    championId: ApprenticeId | null = null,
    rivalId: ApprenticeId | null = null
  ): void {
    const contest = getRivalryContest(contestId);
    if (!contest) return;
    const save = this.storage.getSave();

    const validChampId =
      championId && save.hiredApprentices.includes(championId)
        ? championId
        : save.hiredApprentices[0] ?? null;
    const champCfg = getApprenticeConfig(validChampId);
    const champName = champCfg ? champCfg.name : 'Master Smith';

    const validRivalId =
      rivalId && rivalId !== validChampId && save.hiredApprentices.includes(rivalId)
        ? rivalId
        : null;
    const rivalCfg = getApprenticeConfig(validRivalId);
    const rivalName = rivalCfg ? rivalCfg.name : contest.rivalName;

    const session = createRivalrySession(contest, validChampId, champName, validRivalId, rivalName);
    this.startSession(session);
  }

  private startSession(session: ActiveSessionConfig): void {
    this.activeSession = session;
    const { notes, duration } = generateTrackNotes(session);
    this.notes = notes;
    this.songTime = 0;
    this.songDuration =
      (session.mode === 'rivalry' ||
        session.mode === 'commission_race' ||
        session.mode === 'tournament') &&
      session.rivalryDurationSec
        ? Math.min(duration, session.rivalryDurationSec)
        : duration;
    this.quality = 78;
    this.heat = 100;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.perfectStreak = 0;
    this.perfects = 0;
    this.goods = 0;
    this.misses = 0;
    this.shattered = false;
    this.shatterReason = '';
    this.shatterDelay = 0;
    this.wasSurging = false;
    this.perfectQuenches = 0;
    this.sessionDurabilityBonus = this.getEquippedTool()?.durabilityBonus ?? 0;
    this.quenchPreviewTimer = 0;
    this.quenchGauge.lastOutcome = null;
    this.setQuenchGaugeTemp(0.88, false, false);
    this.inspectedBladeIndex = null;

    if (session.metalId === 'celestial' && session.mode === 'free') {
      this.storage.consumeCelestialOre(1);
      this.meteorShowerState.oreCount = this.storage.getSave().celestialOreCount;
      this.ui.updateMeteorHud(this.meteorShowerState);
    }
    this.engravingBladeId = null;
    this.pointerDown = false;
    this.keyHeld = false;
    this.swipeKeyDir = 0;

    // Initialize apprentice assist counters & spirit manifestation schedule for this track
    const save = this.storage.getSave();
    const bonuses = computeWorkshopTaskBonuses(save.apprenticeTasks, save.hiredApprentices);
    this.quenchAutoSavesRemaining = bonuses.quenchAutoSaves;
    this.bellowsPulseCooldown = 1.6;
    this.oreSortPulseCooldown = 3.6;
    this.overheatCoolCooldown = 0;
    this.resetSpiritState();
    this.spiritCheckCooldown = 5.5;
    this.spiritSpawnedCount = 0;

    // Initialize Rivalry Contest, Rare Weapon Commission Race, or Grand Master Smith Tournament live state
    if (session.mode === 'tournament' && typeof session.tournamentStageIndex === 'number') {
      const stage = getTournamentStageConfig(session.tournamentStageIndex);
      const dur = session.rivalryDurationSec ?? stage.durationSec;
      this.rivalryState = {
        contestId: 'starforged_tournament',
        contestTitle: `${stage.stageName} · ${stage.weaponName}`,
        championName: 'Master Smith',
        championId: null,
        rivalName: stage.rivalName,
        rivalId: null,
        playerScore: 0,
        rivalScore: 0,
        timeRemaining: dur,
        durationSec: dur,
        isVisitorRace: true,
        isTournament: true,
        visitorCrest: stage.rivalCrest,
        visitorAccentHex: stage.rivalAccentHex,
        minQuality: session.minQuality,
        minAccuracy: session.minAccuracy,
        playerQuality: this.quality,
        playerAccuracy: 100,
      };
      this.forgeScene.setRivalryStage(true, stage.rivalTunicColor, stage.rivalApronColor);
      this.forgeScene.setTournamentMode(true, stage.crowdEnergyBase);
      this.audio.playCrowdCheer(stage.crowdEnergyBase);
      this.ui.updateRivalryHud(this.rivalryState);
    } else if (session.mode === 'commission_race' && session.visitorId) {
      const visitor = getVisitorConfig(session.visitorId);
      const dur = session.rivalryDurationSec ?? visitor?.durationSec ?? 28;
      this.rivalryState = {
        contestId: session.visitorId,
        contestTitle: session.title,
        championName: 'Master Smith',
        championId: null,
        rivalName: visitor?.name ?? session.visitorName ?? 'Master Artisan',
        rivalId: null,
        playerScore: 0,
        rivalScore: 0,
        timeRemaining: dur,
        durationSec: dur,
        isVisitorRace: true,
        visitorCrest: visitor?.crest ?? session.visitorCrest ?? '★',
        visitorAccentHex: visitor?.accentHex ?? session.visitorAccentHex ?? '#ffb84d',
        minQuality: session.minQuality,
        minAccuracy: session.minAccuracy,
        playerQuality: this.quality,
        playerAccuracy: 100,
      };
      this.forgeScene.setRivalryStage(
        true,
        visitor?.tunicColor ?? 0x8f3418,
        visitor?.apronColor ?? 0x2a140c
      );
      this.forgeScene.setTournamentMode(false);
      this.ui.updateRivalryHud(this.rivalryState);
    } else if (session.mode === 'rivalry' && session.rivalryContestId) {
      const contest = getRivalryContest(session.rivalryContestId);
      const rivalCfg = getApprenticeConfig(session.rivalryRivalId);
      const dur = session.rivalryDurationSec ?? 24;
      this.rivalryState = {
        contestId: session.rivalryContestId,
        contestTitle: session.title,
        championName: session.rivalryChampionName || 'Master Smith',
        championId: session.rivalryChampionId ?? null,
        rivalName: session.rivalryRivalName || contest?.rivalName || 'Rival Smith',
        rivalId: session.rivalryRivalId ?? null,
        playerScore: 0,
        rivalScore: 0,
        timeRemaining: dur,
        durationSec: dur,
      };
      this.forgeScene.setRivalryStage(
        true,
        rivalCfg?.tunicColor ?? contest?.rivalTunicColor ?? 0x7a2b1c,
        rivalCfg?.apronColor ?? 0x1c1410
      );
      this.forgeScene.setTournamentMode(false);
      this.ui.updateRivalryHud(this.rivalryState);
    } else {
      this.rivalryState = null;
      this.forgeScene.setRivalryStage(false);
      this.forgeScene.setTournamentMode(false);
      this.ui.updateRivalryHud(null);
    }

    this.forgeScene.particles.clearShards();
    this.forgeScene.setActiveBlade(session.metalId, this.quality / 100, 0, session.silhouette);
    this.forgeScene.setBladeVisible(true);
    this.forgeScene.setQuenching(false);
    this.forgeScene.setCameraMode('playing');

    this.audio.startTrack(session.metalId, session.bpm, session.silhouette);
    this.ui.updateAcousticReadout(this.audio.getAcousticSummary());
    this.screen = 'playing';
    // Activate any Celestial Cosmic Buff primed in the workshop during a Midnight Meteor Shower
    if (this.celestialSpiritState.primedForNextRun && this.celestialSpiritState.activeBuff) {
      this.celestialSpiritState.primedForNextRun = false;
      this.forgeScene.setCelestialBuffActive(true);
      if (this.celestialSpiritState.activeBuff === 'celestial_temper') {
        this.quality = Math.min(100, this.quality + 5.0);
      }
      this.forgeScene.triggerCelestialStarlightBurst();
    } else {
      const hasLiveCosmic =
        this.celestialSpiritState.activeBuff !== null &&
        this.celestialSpiritState.buffTimeRemaining > 0;
      this.forgeScene.setCelestialBuffActive(hasLiveCosmic);
    }

    this.ui.syncSessionHeader(session, save);
    this.ui.setScreen('playing');
    this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);
    this.updateDebugState();
  }

  openWall(): void {
    this.screen = 'wall';
    this.inspectedBladeIndex = null;
    this.engravingBladeId = null;
    this.rivalryState = null;
    this.resetSpiritState();
    this.forgeScene.setCelestialBuffActive(false);
    this.forgeScene.setRivalryStage(false);
    this.forgeScene.setTournamentMode(false);
    this.ui.updateRivalryHud(null);
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);
    this.audio.stopQuenchLoop(false);
    this.forgeScene.setCameraMode('wall');
    const save = this.storage.getSave();
    this.forgeScene.refreshWeaponWall(save.blades);
    this.ui.renderWallList(save.blades);
    this.ui.setInspectedBlade(null);
    this.ui.setScreen('wall');
    this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);
    this.updateDebugState();
  }

  inspectBlade(index: number | null): void {
    const count = Math.min(12, this.storage.getSave().blades.length);
    if (index !== null && (index < 0 || index >= count)) {
      this.inspectedBladeIndex = null;
    } else {
      this.inspectedBladeIndex = index;
    }
    this.forgeScene.setInspectedWallBlade(this.inspectedBladeIndex);
    this.ui.setInspectedBlade(this.inspectedBladeIndex);
    this.updateDebugState();
  }

  returnToTitle(): void {
    this.screen = 'title';
    this.inspectedBladeIndex = null;
    this.inspectedGalleryPillar = null;
    this.engravingBladeId = null;
    this.enchantingBladeId = null;
    this.rivalryState = null;
    this.resetSpiritState();
    this.audio.stopQuenchLoop(false);
    this.quenchOutcomeFlashTimer = 0;
    this.forgeScene.setCelestialBuffActive(false);
    this.forgeScene.setRivalryStage(false);
    this.forgeScene.setTournamentMode(false);
    this.ui.updateRivalryHud(null);
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);
    this.forgeScene.particles.clearShards();
    this.forgeScene.setActiveBlade(
      this.activeSession.metalId,
      0.85,
      0.25,
      this.activeSession.silhouette
    );
    this.forgeScene.setBladeVisible(true);
    this.forgeScene.setCameraMode('title');
    const save = this.storage.getSave();
    this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);
    this.ui.syncSessionHeader(this.activeSession, save);
    this.ui.setScreen('title');
    this.updateDebugState();
  }

  // -------------------- RHYTHM MECHANICS + APPRENTICE ASSISTS --------------------

  private isSurging(): boolean {
    return this.combo >= this.getGuildBonuses().surgeComboThreshold;
  }

  private getTaskBonuses() {
    const save = this.storage.getSave();
    return computeWorkshopTaskBonuses(save.apprenticeTasks, save.hiredApprentices);
  }

  private getGuildBonuses() {
    return computeGuildUpgradeBonuses(this.storage.getSave().guildUpgrades);
  }

  private getWindows(type: ActionType): { perfect: number; good: number } {
    const scale = this.activeSession.windowScale;
    const guild = this.getGuildBonuses();
    const enchantBoosts = this.getEnchantBoosts();
    const toolPerfMult = 1 + (this.getEquippedTool()?.perfectWindowBonus ?? 0);
    const spiritAccActive =
      this.spiritState.activeBuff === 'double_accuracy' && this.spiritState.buffTimeRemaining > 0;
    const cosmicPrecisionActive = this.isCelestialBuffActive('cosmic_precision');
    const spiritPerfMult = (spiritAccActive ? 1.35 : 1.0) * (cosmicPrecisionActive ? 1.28 : 1.0);
    const spiritGoodMult = (spiritAccActive ? 1.25 : 1.0) * (cosmicPrecisionActive ? 1.2 : 1.0);
    const perfMult =
      guild.perfectWindowMult * toolPerfMult * spiritPerfMult * enchantBoosts.perfectWindowMult;

    if (type === 'tap') {
      return {
        perfect: PERFECT_WINDOW * scale * perfMult,
        good: GOOD_WINDOW * scale * spiritGoodMult,
      };
    }
    let bonus = 1.0;
    if (type === 'hold') {
      bonus = this.getTaskBonuses().quenchWindowBonus;
    }
    return {
      perfect: ENGAGE_PERFECT_WINDOW * scale * bonus * perfMult,
      good: ENGAGE_GOOD_WINDOW * scale * bonus * spiritGoodMult,
    };
  }

  private findClosestHittableNote(): NoteEvent | null {
    let best: NoteEvent | null = null;
    let bestAbs = Infinity;
    for (const n of this.notes) {
      if (n.state === 'hit' || n.state === 'missed') continue;
      if (n.engaged) return n;
      const diff = Math.abs(n.time - this.songTime);
      const maxWindow = this.getWindows(n.type).good + 0.08;
      if (diff <= maxWindow && diff < bestAbs) {
        best = n;
        bestAbs = diff;
      }
    }
    return best;
  }

  private handleActionStart(): void {
    const note = this.findClosestHittableNote();
    if (!note) {
      this.forgeScene.triggerHammerStrike(-0.08, false, false, 0);
      this.audio.playHammerStrike('MISS', 0);
      return;
    }

    const absDiff = Math.abs(note.time - this.songTime);
    const { perfect, good } = this.getWindows(note.type);
    const judgment: Judgment =
      absDiff <= perfect ? 'PERFECT' : absDiff <= good ? 'GOOD' : 'MISS';

    if (note.type === 'tap') {
      if (judgment === 'MISS') {
        this.registerMiss(note);
      } else {
        this.registerHit(note, judgment);
      }
    } else if (note.type === 'swipe') {
      note.engaged = true;
      note.state = 'active';
      note.judgment = judgment === 'MISS' ? 'GOOD' : judgment;
      this.audio.playDrawSwipe();
      this.forgeScene.triggerDrawStroke(note.xPos, note.endXPos, 0.18, this.isSurging());
    } else if (note.type === 'hold') {
      note.engaged = true;
      note.state = 'active';
      note.judgment = judgment === 'MISS' ? 'GOOD' : judgment;
      const heatRatio = this.activeSession.heatManagement ? this.heat / 100 : 0.92;
      this.quenchOutcomeFlashTimer = 0;
      this.quenchGauge.lastOutcome = null;
      this.wasInQuenchSweetSpot = false;
      this.audio.startQuenchLoop(heatRatio);
      this.forgeScene.setQuenching(true, heatRatio, false);
    }
  }

  private handleSwipeMotion(dxPixels: number): void {
    const activeSwipe = this.notes.find(
      (n) => n.type === 'swipe' && n.engaged && n.state === 'active'
    );
    if (!activeSwipe) return;

    const wantRight = activeSwipe.endXPos > activeSwipe.xPos;
    const progressDelta = (wantRight ? dxPixels : -dxPixels) / 92;
    const clamped = Math.max(activeSwipe.holdProgress, Math.min(1, Math.max(0.18, progressDelta)));
    activeSwipe.holdProgress = clamped;
    this.forgeScene.triggerDrawStroke(
      activeSwipe.xPos,
      activeSwipe.endXPos,
      clamped,
      this.isSurging()
    );

    if (clamped >= 0.78) {
      this.registerHit(activeSwipe, activeSwipe.judgment || 'PERFECT');
    }
  }

  private handleActionRelease(): void {
    const bonuses = this.getTaskBonuses();
    const hasQuenchApp = bonuses.quenchWorkers.length > 0;
    const releaseFloor = bonuses.quenchReleaseFloor;

    for (const n of this.notes) {
      if (!n.engaged || n.state !== 'active') continue;
      if (n.type === 'hold') {
        this.forgeScene.setQuenching(false);
        this.audio.stopQuenchLoop(false);
        const { min, max } = this.getQuenchSweetBounds();
        const t = this.quenchGauge.tempNormalized;
        const inSweet = t >= min && t <= max;
        if (inSweet) {
          this.registerHit(n, 'PERFECT', true, false, 'perfect');
        } else if (n.holdProgress >= releaseFloor) {
          const outcome: QuenchOutcome = t > max ? 'too_hot' : 'too_cold';
          if (hasQuenchApp && n.holdProgress < 0.68) {
            this.forgeScene.triggerQuenchAssist();
            this.ui.pulseApprenticeHud('quench');
          }
          this.registerHit(n, n.judgment || 'GOOD', true, false, outcome);
        } else if (this.quenchAutoSavesRemaining > 0) {
          this.quenchAutoSavesRemaining--;
          this.forgeScene.triggerQuenchAssist();
          this.ui.pulseApprenticeHud('quench');
          this.registerHit(n, 'GOOD', true, true, 'standard');
        } else {
          // Released way too hot before reaching releaseFloor
          if (t > max && n.holdProgress >= 0.22) {
            this.registerHit(n, 'GOOD', true, false, 'too_hot');
          } else {
            this.setQuenchGaugeTemp(this.quenchGauge.tempNormalized, false, false);
            this.registerMiss(n);
          }
        }
      } else if (n.type === 'swipe') {
        if (n.holdProgress >= 0.50) {
          this.registerHit(n, n.judgment || 'GOOD');
        } else {
          this.registerMiss(n);
        }
      }
    }
  }

  private registerHit(
    note: NoteEvent,
    judgment: Judgment,
    isQuench = false,
    apprenticeSaved = false,
    quenchOutcome: QuenchOutcome = 'standard'
  ): void {
    note.state = 'hit';
    note.engaged = false;
    note.judgment = judgment;

    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    if (judgment === 'PERFECT') {
      this.perfectStreak++;
      this.storage.recordPerfectHit(this.perfectStreak);
      if (this.perfectStreak === 12 || this.perfectStreak === 25) {
        this.checkAndUnlockAchievements({ livePerfectStreak: this.perfectStreak });
      }
      if (
        this.activeSession.mode === 'tournament' &&
        (this.perfectStreak === 5 || this.perfectStreak % 8 === 0)
      ) {
        this.forgeScene.triggerCrowdCheerBurst();
        this.audio.playCrowdCheer(0.65);
      }
    } else {
      this.perfectStreak = 0;
    }

    const surge = this.isSurging();
    const surgeBonus = surge ? 1.5 : 1.0;
    const save = this.storage.getSave();
    const bonuses = computeWorkshopTaskBonuses(save.apprenticeTasks, save.hiredApprentices);
    const guildBonuses = computeGuildUpgradeBonuses(save.guildUpgrades);
    const enchantBoosts = computeEnchantmentWorkshopBoosts(save.blades);
    const titlePerk = getTitlePerk(save.activeTitle);
    const tool = this.getEquippedTool();
    const titleScoreMult = 1 + (titlePerk?.scoreBonusPct ?? 0) / 100;
    const toolScoreMult = 1 + (tool?.scoreBonusPct ?? 0) / 100;
    const enchantScoreMult = 1 + enchantBoosts.scoreBonusPct / 100;
    const celestialScoreMult = this.activeSession.metalId === 'celestial' ? 1.15 : 1.0;
    const quenchScoreMult = isQuench && quenchOutcome === 'perfect' ? 1.25 : 1.0;
    const spiritScoreMult =
      this.spiritState.activeBuff === 'double_accuracy' && this.spiritState.buffTimeRemaining > 0
        ? 2.0
        : 1.0;
    const cosmicScoreMult = this.isCelestialBuffActive('starlight_tempo')
      ? 1.45
      : this.isCelestialBuffActive('cosmic_precision')
        ? 1.35
        : 1.0;
    const cosmicQualMult = this.isCelestialBuffActive('celestial_temper') ? 1.25 : 1.0;
    const totalScoreMult =
      surgeBonus *
      titleScoreMult *
      toolScoreMult *
      enchantScoreMult *
      celestialScoreMult *
      quenchScoreMult *
      spiritScoreMult *
      cosmicScoreMult;
    const quenchQualExtra =
      isQuench
        ? bonuses.quenchQualityBonus +
          (quenchOutcome === 'perfect' ? 3.5 : quenchOutcome === 'too_hot' ? -1.5 : quenchOutcome === 'too_cold' ? -2.0 : 0)
        : 0;

    if (judgment === 'PERFECT') {
      this.perfects++;
      if (this.isCelestialBuffActive('starlight_tempo')) {
        this.perfectStreak++;
      }
      this.quality = Math.min(100, this.quality + (isQuench ? 6.5 + quenchQualExtra : 3.6) * cosmicQualMult);
      this.heat = Math.min(100, this.heat + (isQuench ? 14 : 11));
      this.score += Math.round(
        (300 + this.combo * 20 * guildBonuses.comboScoreMult) * totalScoreMult
      );
    } else {
      this.goods++;
      this.quality = Math.min(100, this.quality + (isQuench ? 3.5 + quenchQualExtra : 1.6) * cosmicQualMult);
      this.heat = Math.min(100, this.heat + (isQuench ? 8 : 5.5));
      this.score += Math.round(
        (150 + this.combo * 10 * guildBonuses.comboScoreMult) * totalScoreMult
      );
    }

    // Quench & Cool apprentice prevents overheating on high-tempo Master Contracts
    if (
      !isQuench &&
      this.activeSession.heatManagement &&
      this.activeSession.bpm >= 115 &&
      this.heat >= 98 &&
      bonuses.preventsOverheat &&
      this.overheatCoolCooldown <= 0
    ) {
      this.overheatCoolCooldown = 4.2;
      this.heat = 86;
      this.quality = Math.min(100, this.quality + 1.5);
      this.forgeScene.triggerOverheatCool();
      this.ui.pulseApprenticeHud('quench');
      this.ui.showJudgment('OVERHEAT COOLED!', 'quench');
    }

    if (isQuench) {
      this.forgeScene.setQuenching(false);
      this.audio.stopQuenchLoop(false);
      this.quenchGauge.lastOutcome = quenchOutcome;
      this.quenchOutcomeFlashTimer = 0.78;
      this.setQuenchGaugeTemp(this.quenchGauge.tempNormalized, true, false);

      if (quenchOutcome === 'perfect') {
        this.perfectQuenches++;
        this.sessionDurabilityBonus += 15;
        this.audio.playPerfectQuench();
        this.forgeScene.triggerQuenchOutcomeVfx('perfect');
        this.ui.showJudgment('PERFECT QUENCH!', 'celestial');
      } else if (quenchOutcome === 'too_hot') {
        this.sessionDurabilityBonus += 4;
        this.audio.playBrittleQuench();
        this.forgeScene.triggerQuenchOutcomeVfx('too_hot');
        this.ui.showJudgment('TOO HOT · STEAM BURST!', 'good');
      } else if (quenchOutcome === 'too_cold') {
        this.sessionDurabilityBonus += 2;
        this.audio.playDullQuench();
        this.forgeScene.triggerQuenchOutcomeVfx('too_cold');
        this.ui.showJudgment('TOO COLD · DULL!', 'miss');
      } else {
        this.sessionDurabilityBonus += 6;
        this.audio.playQuenchComplete();
        this.ui.showJudgment(apprenticeSaved ? 'APPRENTICE SAVE!' : 'QUENCHED!', 'quench');
      }

      if (bonuses.quenchWorkers.length > 0) {
        this.ui.pulseApprenticeHud('quench');
      }
      this.forgeScene.addShake(0.034);
    } else {
      if (surge && !this.wasSurging) {
        this.ui.showJudgment('FORGE SURGE!', 'surge');
      } else if (this.overheatCoolCooldown < 4.15) {
        this.ui.showJudgment(judgment, judgment === 'PERFECT' ? 'perfect' : 'good');
      }
      this.forgeScene.triggerHammerStrike(
        note.xPos,
        judgment === 'PERFECT',
        surge,
        this.perfectStreak
      );
      this.audio.playHammerStrike(judgment, this.combo);
    }

    if (this.rivalryState) {
      this.rivalryState.playerScore = this.score;
      this.ui.updateRivalryHud(this.rivalryState);
    }

    this.wasSurging = surge;
  }

  private registerMiss(note: NoteEvent): void {
    // Master Temperer apprentice can catch a missed quench hold!
    if (note.type === 'hold' && this.quenchAutoSavesRemaining > 0) {
      this.quenchAutoSavesRemaining--;
      this.forgeScene.triggerQuenchAssist();
      this.ui.pulseApprenticeHud('quench');
      this.registerHit(note, 'GOOD', true, true);
      return;
    }

    note.state = 'missed';
    note.engaged = false;
    note.judgment = 'MISS';
    this.misses++;
    this.combo = 0;
    this.perfectStreak = 0;
    this.wasSurging = false;
    this.quality = Math.max(0, this.quality - 9.0);
    if (this.activeSession.heatManagement) {
      const bonuses = this.getTaskBonuses();
      const guild = this.getGuildBonuses();
      const spiritCoolScale =
        this.spiritState.activeBuff === 'instant_cool' && this.spiritState.buffTimeRemaining > 0
          ? 0.45
          : 1.0;
      const penaltyScale =
        Math.max(0.22, 1 - bonuses.missPenaltyReduction - guild.missHeatPenaltyReduction) *
        spiritCoolScale;
      this.heat = Math.max(0, this.heat - this.activeSession.heatMissPenalty * penaltyScale);
    }
    this.forgeScene.setQuenching(false);
    this.audio.stopQuenchLoop(false);
    this.audio.playHammerStrike('MISS', 0);
    this.ui.showJudgment('MISS', 'miss');

    if (this.activeSession.heatManagement && this.heat <= COLD_FRACTURE_HEAT && !this.shattered) {
      this.triggerShatter('Blade cooled below working temperature — Cold Fracture!', 'COLD FRACTURE!');
    } else if (this.quality < 18 && !this.shattered) {
      this.triggerShatter('Blade fractured under uneven strikes.', 'SHATTERED!');
    }
  }

  private triggerShatter(
    reason: string,
    popupText: 'SHATTERED!' | 'COLD FRACTURE!' = 'SHATTERED!'
  ): void {
    this.shattered = true;
    this.shatterReason = reason;
    this.shatterDelay = 1.65;
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);
    this.audio.stopQuenchLoop(false);
    this.forgeScene.triggerBladeShatter();
    this.audio.playShatter();
    this.ui.showJudgment(popupText, 'miss');
  }

  private computeAccuracy(): number {
    const total = this.perfects + this.goods + this.misses;
    if (total === 0) return 100;
    const weighted = this.perfects * 1.0 + this.goods * 0.65;
    return Math.round((weighted / total) * 100);
  }

  private computeRank(quality: number, accuracy: number, failed: boolean): BladeRank {
    if (failed) return 'SHATTERED';
    if (accuracy >= 92 && quality >= 88) return 'S';
    if (accuracy >= 80 && quality >= 72) return 'A';
    if (accuracy >= 65 && quality >= 55) return 'B';
    return 'C';
  }

  private finishTrack(): void {
    this.resetSpiritState();
    this.forgeScene.hideAllHotspots();
    this.forgeScene.setQuenching(false);
    this.forgeScene.setRivalryStage(false);
    this.forgeScene.setTournamentMode(false);
    this.ui.updateRivalryHud(null);

    const saveBefore = this.storage.getSave();
    const bonuses = computeWorkshopTaskBonuses(saveBefore.apprenticeTasks, saveBefore.hiredApprentices);
    const guildBonuses = computeGuildUpgradeBonuses(saveBefore.guildUpgrades);
    const enchantBoosts = computeEnchantmentWorkshopBoosts(saveBefore.blades);
    const titlePerk = getTitlePerk(saveBefore.activeTitle);
    const cfg = METALS[this.activeSession.metalId];

    const finalQuality = Math.round(this.quality);
    const rawAccuracy = this.computeAccuracy();
    const oreAccuracyBonus = !this.shattered && bonuses.oreAccuracyBonus > 0 ? bonuses.oreAccuracyBonus : 0;
    const accuracy = Math.min(100, rawAccuracy + oreAccuracyBonus);
    const minQ = this.activeSession.minQuality;
    const minAcc = this.activeSession.minAccuracy;

    let failReason = this.shatterReason;
    if (!this.shattered && finalQuality < minQ) {
      failReason = `Quality ${finalQuality}% fell short of the ${minQ}% requirement.`;
    } else if (!this.shattered && minAcc > 0 && accuracy < minAcc) {
      failReason = `Accuracy ${accuracy}% fell short of the ${minAcc}% contract requirement.`;
    }

    const failed = this.shattered || finalQuality < minQ || (minAcc > 0 && accuracy < minAcc);

    if (failed && !this.shattered) {
      this.triggerShatter(failReason, 'SHATTERED!');
      return;
    }

    const rank = this.computeRank(finalQuality, accuracy, failed);

    let bladeRecord: ForgedBladeRecord | undefined;
    let unlockedNextLevel: number | undefined;
    let awardedTitle: string | undefined;
    let contractCompleted = false;
    let goldEarned = 0;
    let oreBonusGold = 0;
    let titleBonusGold = 0;
    let rivalryResult: TrackSummary['rivalryResult'];
    let tournamentResult: TrackSummary['tournamentResult'];

    const isTournament =
      this.activeSession.mode === 'tournament' &&
      typeof this.activeSession.tournamentStageIndex === 'number' &&
      Boolean(this.rivalryState);
    const isVisitorRace = this.activeSession.mode === 'commission_race' && Boolean(this.rivalryState);
    const isRivalry =
      (this.activeSession.mode === 'rivalry' || isVisitorRace) && Boolean(this.rivalryState);
    let rivalryWon = false;
    let tournamentWon = false;

    if (isTournament && this.rivalryState) {
      const stageIdx = this.activeSession.tournamentStageIndex!;
      const stage = getTournamentStageConfig(stageIdx);
      const rivalFinal = Math.round(this.rivalryState.rivalScore);
      tournamentWon = !failed && this.score >= rivalFinal;
      const curBracket = this.ensureTournamentBracket();
      this.tournamentState = advanceTournamentBracket(curBracket, tournamentWon, this.score);
      const nextStageName =
        tournamentWon && !this.tournamentState.champion
          ? getTournamentStageConfig(this.tournamentState.stageIndex).stageName
          : undefined;

      let trophyAwarded: ReturnType<typeof buildTournamentTrophy> | undefined;
      if (tournamentWon && this.tournamentState.champion) {
        trophyAwarded = buildTournamentTrophy(
          this.tournamentState.year,
          this.tournamentState.totalTournamentScore,
          stage.weaponName
        );
        this.storage.recordTournamentWin(trophyAwarded, 'Realm Grand Master');
        awardedTitle = 'Realm Grand Master';
        this.forgeScene.refreshTournamentTrophies(this.storage.getSave().tournamentTrophies.length);
        this.audio.playTournamentFanfare();
      } else if (tournamentWon) {
        this.audio.playCrowdCheer(0.9);
      }

      tournamentResult = {
        stageIndex: stageIdx,
        stageName: stage.stageName,
        won: tournamentWon,
        champion: Boolean(this.tournamentState.champion),
        rivalName: stage.rivalName,
        playerScore: this.score,
        rivalScore: rivalFinal,
        nextStageName,
        trophyAwarded,
      };
    } else if (isRivalry && this.rivalryState) {
      const rivalFinal = Math.round(this.rivalryState.rivalScore);
      rivalryWon = !failed && this.score >= rivalFinal;
      const visitorCfg = isVisitorRace ? getVisitorConfig(this.activeSession.visitorId) : null;
      rivalryResult = {
        won: rivalryWon,
        contestTitle: this.rivalryState.contestTitle,
        championName: this.rivalryState.championName,
        rivalName: this.rivalryState.rivalName,
        playerScore: this.score,
        rivalScore: rivalFinal,
        isVisitorRace,
        visitorQuote: visitorCfg ? (rivalryWon ? visitorCfg.winQuote : visitorCfg.lossQuote) : undefined,
        rareWeaponName: visitorCfg?.rareWeaponName ?? this.activeSession.title,
      };
    }

    if (!failed) {
      if (!tournamentResult?.champion) {
        this.audio.playCompleteFanfare();
      }

      // Calculate Forge Gold reward + Ore Sorting bonus + Equipped Title prestige perk + Guild & Enchantment Perks
      const rankBonus = rank === 'S' ? 160 : rank === 'A' ? 95 : rank === 'B' ? 50 : 25;
      const modeBonus =
        this.activeSession.mode === 'contract'
          ? 280
          : (isRivalry && rivalryWon) || (isTournament && tournamentWon)
            ? this.activeSession.rivalryRewardGold ?? 320
            : 0;
      const tool = this.getEquippedTool();
      const toolGoldPct = tool?.goldBonusPct ?? 0;
      const baseGold = Math.round(
        (140 + this.score * 0.015 + rankBonus + modeBonus) *
          (1 + (guildBonuses.goldBonusPct + toolGoldPct + enchantBoosts.goldBonusPct) / 100)
      );

      if (bonuses.oreWorkers.length > 0) {
        const rawOre = bonuses.oreBonusGold + (cfg.isExotic ? bonuses.oreExoticBonusGold : 0);
        oreBonusGold = Math.round(rawOre * guildBonuses.apprenticeBonusMult);
      }
      if (titlePerk && titlePerk.goldBonusPct > 0) {
        titleBonusGold = Math.round(baseGold * (titlePerk.goldBonusPct / 100));
      }

      goldEarned = baseGold + oreBonusGold + titleBonusGold;
      this.storage.addGold(goldEarned);

      if (this.activeSession.mode === 'campaign' && this.activeSession.levelNumber) {
        unlockedNextLevel = this.storage.recordLevelClear(this.activeSession.levelNumber, rank);
      }

      if (
        this.activeSession.mode === 'contract' &&
        this.activeSession.contractId &&
        this.activeSession.rewardTitle
      ) {
        contractCompleted = true;
        this.storage.recordContractComplete(
          this.activeSession.contractId,
          this.activeSession.rewardTitle
        );
        awardedTitle = this.activeSession.rewardTitle;
      }

      let guestbookSignedBy: string | undefined;
      let unlockedBlueprintName: string | undefined;
      let unlockedToolName: string | undefined;

      if (
        isVisitorRace &&
        rivalryWon &&
        this.activeSession.visitorId &&
        this.activeSession.rewardTitle
      ) {
        const visitRes = this.storage.recordVisitorRaceWin(
          this.activeSession.visitorId,
          this.activeSession.rewardTitle
        );
        awardedTitle = this.activeSession.rewardTitle;
        const vCfg = getVisitorConfig(this.activeSession.visitorId);
        if (visitRes.signedGuestbook && vCfg) {
          guestbookSignedBy = vCfg.name;
          this.audio.playGuestbookSign();
        }
        if (visitRes.unlockedBlueprintId) {
          unlockedBlueprintName = getBlueprintConfig(visitRes.unlockedBlueprintId)?.name;
        }
        if (visitRes.unlockedToolId) {
          unlockedToolName = getForgingToolConfig(visitRes.unlockedToolId)?.name;
        }
        const postSave = this.storage.getSave();
        this.forgeScene.setGuestbookPlaques(postSave.guestbookEntries.map((e) => e.visitorId));
        this.forgeScene.setEquippedToolVisual(postSave.equippedTool);
      } else if (
        isRivalry &&
        rivalryWon &&
        this.activeSession.rivalryContestId &&
        this.activeSession.rewardTitle
      ) {
        this.storage.recordRivalryWin(
          this.activeSession.rivalryContestId,
          this.activeSession.rewardTitle
        );
        awardedTitle = this.activeSession.rewardTitle;
      }

      // Trigger responsive Apprentice Voice Lines & Anvil Cheering Applause when hired apprentices are present!
      if (saveBefore.hiredApprentices.length > 0 && (!isRivalry || rivalryWon)) {
        const cheerContext: CheerContext =
          (isRivalry && rivalryWon) || (isTournament && tournamentWon)
            ? 'rivalry_win'
            : contractCompleted || this.activeSession.isLegendary
              ? 'legendary_contract'
              : accuracy >= 90 || rank === 'S'
                ? 'high_accuracy'
                : 'forge_success';
        const isMajor = cheerContext === 'rivalry_win' || cheerContext === 'legendary_contract';
        this.audio.playAnvilCheer(saveBefore.hiredApprentices.length, isMajor);
        const cheers = pickApprenticeCheers(
          saveBefore.hiredApprentices,
          cheerContext,
          this.activeSession.rivalryChampionId ?? saveBefore.assignedBellows ?? saveBefore.assignedQuench
        );
        this.ui.showApprenticeCheers(cheers);
      }

      const gleamingFinish = this.perfectQuenches > 0;
      const bpTrait = this.activeSession.blueprintId
        ? getBlueprintConfig(this.activeSession.blueprintId)?.traitLabel
        : undefined;
      const stellarTrait = cfg.stellarTrait ?? bpTrait;
      const totalDurability = 100 + this.sessionDurabilityBonus;
      const forgedDuringMeteorShower =
        this.meteorShowerState.active || this.activeSession.metalId === 'celestial';

      bladeRecord = {
        id: `${this.activeSession.metalId}_${Date.now()}`,
        metalId: this.activeSession.metalId,
        bladeTitle: this.activeSession.title,
        silhouette: this.activeSession.silhouette,
        rank,
        quality: finalQuality,
        accuracy,
        score: this.score,
        maxCombo: this.maxCombo,
        timestamp: Date.now(),
        levelNumber: this.activeSession.levelNumber,
        contractId: this.activeSession.contractId,
        visitorId: this.activeSession.visitorId,
        blueprintId: this.activeSession.blueprintId,
        isLegendary: this.activeSession.isLegendary || forgedDuringMeteorShower,
        forgedDuringMeteorShower: forgedDuringMeteorShower || undefined,
        tournamentYear: this.activeSession.tournamentYear,
        bpm: this.activeSession.bpm,
        windowScale: this.activeSession.windowScale,
        durability: totalDurability,
        gleamingFinish,
        stellarTrait,
      };
      const updated = this.storage.recordForgedBlade(bladeRecord, cfg.name);
      if (
        bladeRecord.isLegendary ||
        bladeRecord.forgedDuringMeteorShower ||
        bladeRecord.visitorId ||
        bladeRecord.tournamentYear
      ) {
        this.storage.autoMountHeirloomIfOpen(bladeRecord.id);
      }
      const postGallerySave = this.storage.getSave();
      this.forgeScene.refreshWeaponWall(postGallerySave.blades);
      this.forgeScene.refreshHeirloomGallery(postGallerySave.blades, postGallerySave.heirloomMounts);
      this.ui.syncSessionHeader(this.activeSession, postGallerySave);
      this.ui.renderWallList(postGallerySave.blades);

      // Invite a traveling master artisan to arrive after finishing a normal forge track
      if (!isVisitorRace && !isTournament && !this.activeVisitorId) {
        this.visitorArrivalTimer = 3.5;
      } else if (isVisitorRace && rivalryWon) {
        // After defeating a visitor, clear them so a new artisan can arrive next
        this.activeVisitorId = null;
        this.visitorArrivalTimer = 14.0;
      }

      const summary: TrackSummary = {
        session: this.activeSession,
        metalId: this.activeSession.metalId,
        rank,
        shattered: failed,
        failReason: failed ? failReason : undefined,
        quality: finalQuality,
        accuracy,
        score: this.score,
        maxCombo: this.maxCombo,
        perfects: this.perfects,
        goods: this.goods,
        misses: this.misses,
        unlockedNextLevel,
        awardedTitle,
        contractCompleted,
        bladeRecord,
        goldEarned,
        oreBonusGold: oreBonusGold > 0 ? oreBonusGold : undefined,
        oreAccuracyBonus: oreAccuracyBonus > 0 ? oreAccuracyBonus : undefined,
        titleBonusGold: titleBonusGold > 0 ? titleBonusGold : undefined,
        perfectQuenches: this.perfectQuenches > 0 ? this.perfectQuenches : undefined,
        durabilityBonus: this.sessionDurabilityBonus > 0 ? this.sessionDurabilityBonus : undefined,
        gleamingFinish,
        stellarTrait,
        guestbookSignedBy,
        unlockedBlueprintName,
        unlockedToolName,
        tournamentResult,
        rivalryResult,
      };
      this.rivalryState = null;
      this.screen = 'gameover';
      this.lastSummaryGoldEarned = goldEarned;
      this.doubleGoldClaimed = false;
      ytPlayables.noteTrackFinished();
      void this.storage.flushSave();
      void ytPlayables.sendScore(postGallerySave.totalAccuracyScore);
      this.ui.showSummary(summary);
      this.ui.setDoubleGoldAdState(ytPlayables.canShowAds && goldEarned > 0, false, goldEarned);
      this.updateDebugState();
      return;
    }

    this.rivalryState = null;

    const summary: TrackSummary = {
      session: this.activeSession,
      metalId: this.activeSession.metalId,
      rank,
      shattered: failed,
      failReason: failed ? failReason : undefined,
      quality: finalQuality,
      accuracy,
      score: this.score,
      maxCombo: this.maxCombo,
      perfects: this.perfects,
      goods: this.goods,
      misses: this.misses,
      unlockedNextLevel,
      awardedTitle,
      contractCompleted,
      bladeRecord,
      goldEarned,
      oreBonusGold: oreBonusGold > 0 ? oreBonusGold : undefined,
      oreAccuracyBonus: oreAccuracyBonus > 0 ? oreAccuracyBonus : undefined,
      titleBonusGold: titleBonusGold > 0 ? titleBonusGold : undefined,
      tournamentResult,
      rivalryResult,
    };

    this.screen = 'gameover';
    this.lastSummaryGoldEarned = 0;
    this.doubleGoldClaimed = false;
    ytPlayables.noteTrackFinished();
    void this.storage.flushSave();
    this.forgeScene.setCelestialBuffActive(false);
    this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);
    this.ui.showSummary(summary);
    this.ui.setDoubleGoldAdState(false, false, 0);
    this.updateDebugState();
  }

  private stepSimulation(dt: number): void {
    this.ui.updateTimers(dt);

    // Periodic Traveling Master Artisan arrival while in the workshop (title screen)
    if (this.screen === 'title' && !this.paused && !this.activeVisitorId && !this.meteorShowerState.active) {
      this.visitorArrivalTimer -= dt;
      if (this.visitorArrivalTimer <= 0) {
        this.summonVisitor();
      }
    }

    // Midnight Meteor Shower timer & active countdown + Celestial Forge Spirit lifecycle
    if (!this.paused) {
      if (this.meteorShowerState.active) {
        this.meteorShowerState.timeRemaining = Math.max(0, this.meteorShowerState.timeRemaining - dt);
        this.ui.updateMeteorHud(this.meteorShowerState);
        if (this.meteorShowerState.timeRemaining <= 0) {
          this.meteorShowerState.active = false;
          this.meteorShowerState.shardAvailable = false;
          this.forgeScene.setMeteorShower(false, false);
          this.ui.updateMeteorHud(this.meteorShowerState);
          if (this.celestialSpiritState.manifested) {
            this.celestialSpiritState.manifested = false;
            this.celestialSpiritState.manifestedBuff = null;
            this.celestialSpiritState.manifestTimeRemaining = 0;
            this.forgeScene.setCelestialSpiritVisual(false);
          }
        }
      } else if (this.screen === 'title') {
        const light = this.storage.getSave().lightingPreset;
        const speedMult = light === 'midnight' || light === 'twilight' ? 1.0 : 0.45;
        this.meteorNextTimer -= dt * speedMult;
        if (this.meteorNextTimer <= 0) {
          this.triggerMeteorShower();
        }
      }

      // Celestial Forge Spirit manifestation & cosmic buff timers
      if (this.celestialSpiritState.manifested) {
        this.celestialSpiritState.manifestTimeRemaining = Math.max(
          0,
          this.celestialSpiritState.manifestTimeRemaining - dt
        );
        if (this.celestialSpiritState.manifestTimeRemaining <= 0) {
          this.celestialSpiritState.manifested = false;
          this.celestialSpiritState.manifestedBuff = null;
          this.forgeScene.setCelestialSpiritVisual(false);
        }
      }
      if (
        this.screen === 'playing' &&
        !this.shattered &&
        this.celestialSpiritState.activeBuff &&
        !this.celestialSpiritState.primedForNextRun
      ) {
        this.celestialSpiritState.buffTimeRemaining = Math.max(
          0,
          this.celestialSpiritState.buffTimeRemaining - dt
        );
        if (this.celestialSpiritState.buffTimeRemaining <= 0) {
          this.celestialSpiritState.activeBuff = null;
          this.celestialSpiritState.activeBuffLabel = '';
          this.forgeScene.setCelestialBuffActive(false);
        }
      }
      this.ui.updateCelestialSpiritHud(this.celestialSpiritState, this.screen);

      if (this.quenchPreviewTimer > 0) {
        this.quenchPreviewTimer = Math.max(0, this.quenchPreviewTimer - dt);
        if (this.quenchPreviewTimer <= 0 && this.screen !== 'playing') {
          this.setQuenchGaugeTemp(0.88, false, false);
          this.forgeScene.setQuenching(false);
        }
      }
    }

    if (this.screen === 'playing' && !this.paused) {
      if (this.shattered) {
        this.shatterDelay -= dt;
        if (this.shatterDelay <= 0) {
          this.finishTrack();
        }
      } else {
        this.songTime += dt;
        this.audio.updateTrack(this.songTime, this.isSurging());
        this.overheatCoolCooldown = Math.max(0, this.overheatCoolCooldown - dt);

        // Task-Assigned Apprentice Automation + Guild Upgrade Perks + Mythical Forge Spirits
        const countInEnd = (60 / this.activeSession.bpm) * 4;
        const bonuses = this.getTaskBonuses();
        const guildBonuses = this.getGuildBonuses();

        // Mythical Forge Spirit timers & manifestation during Legendary Contracts
        if (this.spiritState.manifested) {
          this.spiritState.manifestTimeRemaining = Math.max(
            0,
            this.spiritState.manifestTimeRemaining - dt
          );
          if (this.spiritState.manifestTimeRemaining <= 0) {
            this.spiritState.manifested = false;
            this.spiritState.manifestedBuff = null;
            this.forgeScene.setForgeSpiritVisual(false);
          }
        }
        if (this.spiritState.activeBuff) {
          this.spiritState.buffTimeRemaining = Math.max(0, this.spiritState.buffTimeRemaining - dt);
          if (this.spiritState.buffTimeRemaining <= 0) {
            this.spiritState.activeBuff = null;
          }
        }
        const canSpawnSpirit =
          (this.activeSession.mode === 'contract' || this.activeSession.isLegendary) &&
          this.songTime > countInEnd + 1.2 &&
          this.songTime < this.songDuration - 5.0 &&
          !this.spiritState.manifested &&
          !this.spiritState.activeBuff;
        if (canSpawnSpirit) {
          this.spiritCheckCooldown -= dt;
          if (this.spiritCheckCooldown <= 0) {
            this.spiritCheckCooldown = 5.0;
            const baseChance = this.spiritSpawnedCount === 0 ? 0.65 : 0.34;
            const chance = Math.min(0.95, baseChance * guildBonuses.spiritChanceMult);
            if (Math.random() < chance) {
              this.manifestSpirit();
            }
          }
        }
        this.ui.updateSpiritHud(this.spiritState);

        // Sort Ores: periodic glittering ore bin pulse during forging
        if (bonuses.oreWorkers.length > 0) {
          this.oreSortPulseCooldown -= dt;
          if (this.oreSortPulseCooldown <= 0) {
            this.oreSortPulseCooldown = 5.2;
            this.forgeScene.triggerOreSortSpark();
            this.ui.pulseApprenticeHud('ore_sorting');
          }
        }

        if (this.activeSession.heatManagement && this.songTime > countInEnd) {
          const spiritCoolActive =
            this.spiritState.activeBuff === 'instant_cool' &&
            this.spiritState.buffTimeRemaining > 0;
          if (spiritCoolActive) {
            // Instant Metal Cooling blessing gently stabilizes blade at optimal 88% forging heat
            this.heat = THREE.MathUtils.lerp(this.heat, 88, Math.min(1, dt * 2.5));
          } else {
            const toolHeatRed = this.getEquippedTool()?.heatDecayReduction ?? 0;
            const decayScale = Math.max(
              0.15,
              1 - bonuses.heatDecayReduction - guildBonuses.heatDecayReduction - toolHeatRed
            );
            this.heat = Math.max(
              0,
              this.heat - this.activeSession.heatDecayPerSec * decayScale * dt
            );
          }

          if (
            bonuses.bellowsWorkers.length > 0 &&
            bonuses.heatRegenPerSec > 0 &&
            this.heat < bonuses.heatRegenThreshold
          ) {
            this.heat = Math.min(
              100,
              this.heat + bonuses.heatRegenPerSec * guildBonuses.apprenticeBonusMult * dt
            );
            this.bellowsPulseCooldown -= dt;
            if (this.bellowsPulseCooldown <= 0) {
              this.bellowsPulseCooldown = 2.4;
              this.forgeScene.triggerBellowsPulse();
              this.audio.playBellowsPump();
              this.ui.pulseApprenticeHud('bellows');
            }
          }

          if (this.heat <= COLD_FRACTURE_HEAT && !this.shattered) {
            this.triggerShatter('Blade cooled below working temperature — Cold Fracture!', 'COLD FRACTURE!');
            return;
          }
        }

        // Live Rivalry Contest countdown & dynamic rival score pacing
        if (this.rivalryState) {
          this.rivalryState.timeRemaining = Math.max(0, this.rivalryState.durationSec - this.songTime);
          this.rivalryState.playerScore = this.score;
          if (this.songTime > countInEnd * 0.75) {
            const baseRate = this.activeSession.rivalryPointsPerSec ?? 380;
            const rhythmWave = 0.72 + 0.56 * Math.abs(Math.sin(this.songTime * 2.4));
            this.rivalryState.rivalScore += baseRate * rhythmWave * dt;
          }
          this.ui.updateRivalryHud(this.rivalryState);
        }

        const approachTime = this.activeSession.approachTime;
        const tapWindows = this.getWindows('tap');
        const quenchSpeed =
          bonuses.quenchSpeedBonus *
          guildBonuses.quenchSpeedMult *
          this.getEnchantBoosts().quenchSpeedMult;
        let upcomingAction: ActionType | null = null;
        let activeHoldNote: NoteEvent | null = null;
        let approachingHoldNote: NoteEvent | null = null;
        for (const n of this.notes) {
          if (n.state === 'hit' || n.state === 'missed') continue;

          if (
            !upcomingAction &&
            n.time - this.songTime <= approachTime &&
            n.time + n.duration >= this.songTime - 0.1
          ) {
            upcomingAction = n.type;
          }

          if (
            n.type === 'hold' &&
            !n.engaged &&
            !approachingHoldNote &&
            n.time - this.songTime <= approachTime * 1.35 &&
            n.time - this.songTime >= -0.3
          ) {
            approachingHoldNote = n;
          }

          if (n.engaged && n.state === 'active') {
            if (n.type === 'hold') {
              activeHoldNote = n;
              const held = this.pointerDown || this.keyHeld || this.prevGamepadDown;
              if (held) {
                n.holdProgress = Math.min(
                  1,
                  ((this.songTime - n.time) * quenchSpeed) / Math.max(0.2, n.duration)
                );
                // Smooth thermal cooling curve: brisk initial drop, readable glide through sweet spot (0.44..0.68), then chill
                const startTemp = this.activeSession.heatManagement
                  ? Math.max(0.78, this.heat / 100)
                  : 0.92;
                const p = n.holdProgress;
                const coolDrop = 0.62 * (0.72 * p + 0.28 * Math.pow(p, 1.35));
                const cooledTemp = startTemp - coolDrop;
                this.setQuenchGaugeTemp(cooledTemp, true, true);
                this.audio.updateQuenchAudio(
                  cooledTemp,
                  this.quenchGauge.inSweetSpot,
                  Boolean(this.quenchGauge.approachingSweetSpot),
                  dt
                );
                if (n.holdProgress >= 0.96) {
                  const { min, max } = this.getQuenchSweetBounds();
                  const outcome: QuenchOutcome =
                    cooledTemp >= min && cooledTemp <= max
                      ? 'perfect'
                      : cooledTemp > max
                        ? 'too_hot'
                        : 'too_cold';
                  this.registerHit(n, outcome === 'perfect' ? 'PERFECT' : n.judgment || 'GOOD', true, false, outcome);
                }
              }
            } else if (n.type === 'swipe') {
              if (this.swipeKeyDir !== 0) {
                const wantDir = n.endXPos > n.xPos ? 1 : -1;
                if (this.swipeKeyDir === wantDir) {
                  n.holdProgress = Math.min(1, n.holdProgress + dt * 2.5);
                  this.forgeScene.triggerDrawStroke(
                    n.xPos,
                    n.endXPos,
                    n.holdProgress,
                    this.isSurging()
                  );
                  if (n.holdProgress >= 0.78) {
                    this.registerHit(n, n.judgment || 'PERFECT');
                  }
                }
              }
              if (this.songTime > n.time + n.duration + 0.25 && n.state === 'active') {
                if (n.holdProgress >= 0.48) {
                  this.registerHit(n, 'GOOD');
                } else {
                  this.registerMiss(n);
                }
              }
            }
          } else {
            const missThreshold = this.getWindows(n.type).good;
            if (this.songTime > n.time + missThreshold) {
              this.registerMiss(n);
            }
          }
        }

        if (this.quenchOutcomeFlashTimer > 0) {
          this.quenchOutcomeFlashTimer = Math.max(0, this.quenchOutcomeFlashTimer - dt);
        }

        if (!activeHoldNote) {
          if (this.quenchOutcomeFlashTimer > 0) {
            // Keep brief outcome flash visible so player sees where their release landed
          } else if (approachingHoldNote) {
            this.quenchGauge.lastOutcome = null;
            const preTemp = this.activeSession.heatManagement
              ? Math.max(0.78, this.heat / 100)
              : 0.92;
            this.setQuenchGaugeTemp(preTemp, true, false);
          } else if (this.quenchPreviewTimer <= 0 && this.quenchGauge.visible) {
            this.quenchGauge.lastOutcome = null;
            this.setQuenchGaugeTemp(0.88, false, false);
          }
        }

        const progress = Math.min(1, this.songTime / Math.max(1, this.songDuration));
        this.forgeScene.renderHotspots(this.notes, this.songTime, approachTime, tapWindows.perfect);
        this.forgeScene.updateBladeAppearance(
          this.quality / 100,
          progress,
          this.isSurging(),
          this.activeSession.heatManagement ? this.heat / 100 : 0.85
        );
        this.ui.updateHud(
          this.quality,
          this.activeSession.minQuality,
          this.heat,
          this.activeSession.heatManagement,
          this.score,
          this.combo,
          progress,
          this.isSurging(),
          upcomingAction
        );

        if (
          this.songTime >= this.songDuration ||
          (this.rivalryState && this.rivalryState.timeRemaining <= 0)
        ) {
          this.finishTrack();
        }
      }
    }

    this.forgeScene.update(dt, this.screen, this.screen === 'playing' && this.isSurging());
    this.updateDebugState();
  }

  private stopLoop(): void {
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.loopRunning = false;
  }

  private startLoop(): void {
    if (this.loopRunning || this.paused) return;
    this.loopRunning = true;
    this.timer.reset();
    const tick = (time?: number) => {
      if (this.paused) {
        this.loopRunning = false;
        this.rafId = 0;
        return;
      }
      this.rafId = requestAnimationFrame(tick);
      this.timer.update(time);
      const dt = Math.min(0.05, Math.max(0.001, this.timer.getDelta()));
      this.pollHardwareGamepad();
      this.stepSimulation(dt);
      this.forgeScene.render();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private getSnapshot(): GameStateSnapshot {
    const approachTime = this.activeSession.approachTime;
    const activeNotes = this.notes.filter(
      (n) =>
        n.state !== 'hit' &&
        n.state !== 'missed' &&
        n.time - this.songTime <= approachTime
    ).length;
    const save = this.storage.getSave();

    return {
      screen: this.screen,
      mode: this.activeSession.mode,
      levelNumber: this.activeSession.levelNumber ?? 0,
      unlockedLevel: save.unlockedLevel,
      contractId: this.activeSession.contractId ?? null,
      metalId: this.activeSession.metalId,
      silhouette: this.activeSession.silhouette,
      bpm: this.activeSession.bpm,
      score: this.score,
      lives: this.shattered ? 0 : Math.max(0, Math.round(this.quality)),
      quality: Math.round(this.quality),
      heat: Math.round(this.heat),
      heatManagement: this.activeSession.heatManagement,
      accuracy: this.computeAccuracy(),
      combo: this.combo,
      maxCombo: this.maxCombo,
      perfectStreak: this.perfectStreak,
      forgeSurge: this.isSurging(),
      songTime: Number(this.songTime.toFixed(2)),
      songDuration: Number(this.songDuration.toFixed(2)),
      shattered: this.shattered,
      player: {
        x: Number(this.forgeScene.camera.position.x.toFixed(2)),
        y: Number(this.forgeScene.camera.position.y.toFixed(2)),
        z: Number(this.forgeScene.camera.position.z.toFixed(2)),
      },
      activeNotes,
      wallBladeCount: save.blades.length,
      completedContracts: save.completedContracts.length,
      completedRivalries: save.completedRivalries.length,
      completedVisitorRaces: save.completedVisitorRaces.length,
      activeVisitor: this.activeVisitorId,
      inspectedBladeIndex: this.inspectedBladeIndex,
      inspectedGalleryPillar: this.inspectedGalleryPillar,
      workshopSpace: save.workshopSpace,
      lightingPreset: save.lightingPreset,
      acoustics: this.audio.getAcousticSummary(),
      gold: save.gold,
      activeTitle: save.activeTitle,
      assignedBellows: save.assignedBellows,
      assignedQuench: save.assignedQuench,
      apprenticeTasks: { ...save.apprenticeTasks },
      guildUpgrades: [...save.guildUpgrades],
      unlockedAchievements: Object.keys(save.unlockedAchievements) as AchievementId[],
      trophyStats: { ...save.trophyStats },
      engravingBladeId: this.engravingBladeId,
      enchantingBladeId: this.enchantingBladeId,
      meteorEssences: { ...save.meteorEssences },
      heirloomMounts: [...save.heirloomMounts],
      tournament: this.tournamentState ? { ...this.tournamentState } : null,
      tournamentWins: save.tournamentWins,
      tournamentTrophiesCount: save.tournamentTrophies.length,
      rivalry: this.rivalryState ? { ...this.rivalryState } : null,
      spirit: { ...this.spiritState },
      celestialSpirit: { ...this.celestialSpiritState },
      meteorShower: { ...this.meteorShowerState },
      quenchGauge: { ...this.quenchGauge },
      guestbookCount: save.guestbookEntries.length,
      unlockedBlueprints: [...save.unlockedBlueprints],
      unlockedTools: [...save.unlockedTools],
      equippedTool: save.equippedTool,
    };
  }

  private updateDebugState(): void {
    if (window.game) {
      window.game.state = this.getSnapshot();
    }
  }

  private registerDebugHandle(): void {
    window.game = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(Math.min(0.05, stepDt));
        }
        this.forgeScene.render();
      },
      pause: () => {
        this.handlePlatformPause();
      },
      resume: () => {
        this.handlePlatformResume();
      },
      startTrack: (metalId?: MetalId) => {
        this.startTrack(metalId || this.activeSession.metalId);
      },
      startLevel: (levelNumber: number) => {
        this.startLevel(levelNumber);
      },
      startContract: (contractId: string) => {
        this.startContract(contractId);
      },
      startRivalry: (
        contestId: RivalryContestId,
        championId?: ApprenticeId | null,
        rivalId?: ApprenticeId | null
      ) => {
        this.startRivalry(contestId, championId ?? null, rivalId ?? null);
      },
      summonVisitor: (visitorId?: VisitorId) => {
        return this.summonVisitor(visitorId);
      },
      startVisitorRace: (visitorId?: VisitorId) => {
        return this.startVisitorRace(visitorId);
      },
      triggerQuenchPreview: (heatRatio?: number) => {
        this.triggerQuenchPreview(heatRatio);
      },
      triggerMeteorShower: () => {
        this.triggerMeteorShower();
      },
      harvestMeteoriteOre: () => {
        return this.harvestMeteoriteOre();
      },
      openEnchant: (bladeId?: string) => {
        this.openEnchant(bladeId);
      },
      imbueEnchantment: (bladeId: string, enchantmentId: MythicEnchantmentId) => {
        return this.imbueEnchantment(bladeId, enchantmentId);
      },
      openGallery: () => {
        this.openGallery();
      },
      mountHeirloom: (pillarIndex: number, bladeId: string | null) => {
        return this.mountHeirloom(pillarIndex, bladeId);
      },
      inspectGalleryPillar: (pillarIndex: number | null) => {
        this.inspectGalleryPillar(pillarIndex);
      },
      openTournament: () => {
        this.openTournament();
      },
      startTournamentStage: () => {
        return this.startTournamentStage();
      },
      openGuestbook: () => {
        this.ui.openTrophyRoom('guestbook');
      },
      equipForgingTool: (toolId: ForgingToolId | null) => {
        return this.equipForgingTool(toolId);
      },
      forgeBlueprint: (blueprintId: RareBlueprintId) => {
        return this.forgeBlueprint(blueprintId);
      },
      hitActiveNote: () => {
        const next = this.notes.find((n) => n.state === 'pending' || n.state === 'active');
        if (!next) return false;
        this.registerHit(
          next,
          'PERFECT',
          next.type === 'hold',
          false,
          next.type === 'hold' ? 'perfect' : 'standard'
        );
        this.updateDebugState();
        return true;
      },
      openWall: () => {
        this.openWall();
      },
      openTrophyRoom: () => {
        this.ui.openTrophyRoom('plaques');
      },
      openGuild: (tab?: 'tasks' | 'upgrades' | 'rivalries' | 'ambiance') => {
        this.ui.openGuildModal(tab || 'tasks');
      },
      inspectBlade: (index: number | null) => {
        this.inspectBlade(index);
      },
      returnToTitle: () => {
        this.returnToTitle();
      },
      setWorkshopSpace: (space: WorkshopSpaceId) => {
        this.setWorkshopSpace(space, false);
      },
      setLightingPreset: (preset: LightingPresetId) => {
        this.setLightingPreset(preset);
      },
      equipTitle: (title: string) => {
        this.equipTitle(title);
      },
      openEngrave: (bladeId?: string) => {
        this.openEngrave(bladeId);
      },
      applyRunePreset: (preset: RunePresetId, style?: RuneStyleId) => {
        this.applyRunePreset(preset, style);
      },
      hireApprentice: (id: ApprenticeId) => {
        return this.hireApprentice(id);
      },
      assignApprentice: (id: ApprenticeId | null, role: ApprenticeRole) => {
        this.assignApprentice(id, role);
      },
      assignApprenticeTask: (id: ApprenticeId, task: ApprenticeTask) => {
        this.assignApprenticeTask(id, task);
      },
      purchaseGuildUpgrade: (id: GuildUpgradeId) => {
        return this.purchaseGuildUpgrade(id);
      },
      manifestSpirit: (buff?: ForgeSpiritBuffType) => {
        return this.manifestSpirit(buff);
      },
      channelSpirit: () => {
        return this.channelSpirit();
      },
      spawnCelestialSpirit: (buff?: CelestialSpiritBuffType) => {
        return this.spawnCelestialSpirit(buff);
      },
      channelCelestialSpirit: () => {
        return this.channelCelestialSpirit();
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ForgeSymphonyGame();
});
