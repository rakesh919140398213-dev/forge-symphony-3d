import { ACHIEVEMENTS, isTightTimingConstraint } from './achievements';
import {
  APPRENTICES,
  APPRENTICE_TASK_ORDER,
  APPRENTICE_TASKS,
  computeGuildUpgradeBonuses,
  computeWorkshopTaskBonuses,
  getApprenticeConfig,
  getTitlePerk,
  GUILD_BRANCHES,
  GUILD_UPGRADES,
  LIGHTING_PRESET_ORDER,
  LIGHTING_PRESETS,
  RIVALRY_CONTESTS,
  WORKSHOP_SPACE_ORDER,
  WORKSHOP_SPACES,
  WORKSHOP_TITLE_PERKS,
} from './apprentices';
import {
  computeEnchantmentWorkshopBoosts,
  getEnchantmentConfig,
  getEssenceConfig,
  METEOR_ESSENCE_ORDER,
  METEOR_ESSENCES,
  MYTHIC_ENCHANTMENT_ORDER,
  MYTHIC_ENCHANTMENTS,
} from './enchanting';
import { t } from './i18n';
import {
  getRuneSummaryLabel,
  RUNE_PRESETS,
  RUNE_STYLE_ORDER,
  RUNE_STYLES,
} from './runeSystem';
import {
  formatTournamentYear,
  getTournamentStageConfig,
  TOURNAMENT_STAGES,
} from './tournament';
import { CONTRACTS, LEVELS, METAL_ORDER, METALS, TOTAL_LEVELS } from './tracks';
import {
  FORGING_TOOLS,
  RARE_BLUEPRINTS,
  TRAVELING_VISITORS,
  type TravelingVisitorConfig,
} from './visitors';
import type {
  AchievementConfig,
  AcousticProfileSummary,
  ActionType,
  ActiveSessionConfig,
  ApprenticeCheerMessage,
  ApprenticeId,
  ApprenticeRole,
  ApprenticeTask,
  BladeRank,
  CelestialSpiritRuntimeState,
  ForgeSpiritRuntimeState,
  ForgedBladeRecord,
  ForgingToolId,
  GameScreen,
  GuildUpgradeId,
  Judgment,
  LightingPresetId,
  MetalId,
  MeteorShowerState,
  MythicEnchantmentId,
  QuenchGaugeState,
  RareBlueprintId,
  RivalryContestId,
  RivalryRuntimeState,
  RunePresetId,
  RuneStyleId,
  SaveData,
  TournamentRuntimeState,
  TrackSummary,
  VisitorId,
  WorkshopSpaceId,
} from './types';

export interface UICallbacks {
  onPlay: () => void;
  onSelectLevel: (levelNumber: number) => void;
  onSelectContract: (contractId: string) => void;
  onSelectMetal: (metalId: MetalId, startImmediately: boolean) => void;
  onOpenWall: () => void;
  onCloseWall: () => void;
  onInspectBlade: (index: number | null) => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
  onForgeAgain: () => void;
  onNextAction: () => void;
  onSelectWorkshopSpace: (space: WorkshopSpaceId) => void;
  onCycleWorkshopSpace: () => void;
  onSelectLightingPreset: (preset: LightingPresetId) => void;
  onCycleLightingPreset: () => void;
  onHireApprentice: (id: ApprenticeId) => void;
  onAssignApprentice: (id: ApprenticeId | null, role: ApprenticeRole) => void;
  onAssignApprenticeTask: (id: ApprenticeId, task: ApprenticeTask) => void;
  onPurchaseGuildUpgrade: (id: GuildUpgradeId) => void;
  onChannelSpirit: () => void;
  onChannelCelestialSpirit: () => void;
  onStartRivalry: (
    contestId: RivalryContestId,
    championId: ApprenticeId | null,
    rivalId: ApprenticeId | null
  ) => void;
  onSummonVisitor: (visitorId?: VisitorId) => void;
  onAcceptVisitorRace: () => void;
  onNextVisitor: () => void;
  onDismissVisitor: () => void;
  onTriggerMeteorShower: () => void;
  onHarvestMeteorOre: () => void;
  onForgeCelestial: () => void;
  onEquipTool: (toolId: ForgingToolId | null) => void;
  onForgeBlueprint: (blueprintId: RareBlueprintId) => void;
  onEquipTitle: (title: string) => void;
  onOpenEngrave: (bladeId?: string) => void;
  onSelectRuneStyle: (style: RuneStyleId) => void;
  onApplyRunePreset: (preset: Exclude<RunePresetId, 'custom'>) => void;
  onClearRunes: () => void;
  onSaveEngraving: () => void;
  onCancelEngraving: () => void;
  onOpenEnchant: (bladeId?: string) => void;
  onSelectEnchantBlade: (bladeId: string) => void;
  onPreviewEnchantment: (enchantId: MythicEnchantmentId) => void;
  onImbueEnchantment: (bladeId: string, enchantId: MythicEnchantmentId) => void;
  onOpenGallery: () => void;
  onInspectGalleryPillar: (pillarIndex: number | null) => void;
  onMountHeirloom: (pillarIndex: number, bladeId: string | null) => void;
  onOpenTournament: () => void;
  onStartTournamentStage: () => void;
  onResetTournament: () => void;
  onWatchBonusGoldAd?: () => void;
  onWatchBonusOreAd?: () => void;
  onWatchDoubleGoldAd?: () => void;
}

type GuildTabId = 'tasks' | 'upgrades' | 'rivalries' | 'ambiance';
type TrophyTabId = 'plaques' | 'guestbook' | 'vault' | 'stats';

function getFinishTierLabel(
  rank: BladeRank,
  quality: number,
  isLegendary?: boolean,
  gleamingFinish?: boolean
): string {
  if (gleamingFinish && (isLegendary || rank === 'S')) return 'Gleaming Mythic Mirror Finish';
  if (gleamingFinish) return 'Gleaming Sweet-Spot Temper';
  if (isLegendary && rank === 'S') return 'Legendary Mythic Masterpiece';
  if (isLegendary) return 'Legendary Contract Blade';
  if (rank === 'S') return 'Flawless Mirror Temper';
  if (rank === 'A') return 'Masterwork Gleam';
  if (rank === 'B' || quality >= 60) return 'Tempered Battle Edge';
  return 'Hammer-Forged Finish';
}

export class ForgeUI {
  private callbacks: UICallbacks;

  private titleOverlay: HTMLElement;
  private hudOverlay: HTMLElement;
  private engraveOverlay: HTMLElement;
  private enchantOverlay: HTMLElement;
  private galleryOverlay: HTMLElement;
  private wallOverlay: HTMLElement;
  private summaryOverlay: HTMLElement;
  private levelsModal: HTMLElement;
  private contractsModal: HTMLElement;
  private apprenticesModal: HTMLElement;
  private trophyModal: HTMLElement;
  private tournamentModal: HTMLElement;
  private metalModal: HTMLElement;
  private leaderboardModal: HTMLElement;
  private galleryDrawerOpen = false;
  private galleryActivePillar = 0;
  private lastGallerySave: SaveData | null = null;
  private lastGalleryInspected: number | null = null;

  // Title elements
  private titleMetalChip: HTMLElement;
  private titleBadgePill: HTMLButtonElement;
  private titleGoldPill: HTMLElement;
  private meteorTitleBtn: HTMLButtonElement;
  private visitorTitleBtn: HTMLButtonElement;
  private lightingTitleBtn: HTMLButtonElement;
  private acousticsTitleBtn: HTMLButtonElement;

  // Meteor Shower Banner elements
  private meteorBanner: HTMLElement;
  private meteorBannerDesc: HTMLElement;
  private meteorHarvestBtn: HTMLButtonElement;
  private meteorForgeBtn: HTMLButtonElement;

  // Quench Temperature Gauge elements
  private quenchGaugeWrap: HTMLElement;
  private quenchTempReadout: HTMLElement;
  private quenchStatusPill: HTMLElement;
  private quenchBarFill: HTMLElement | null;
  private quenchSweetZone: HTMLElement;
  private quenchTempNeedle: HTMLElement;

  // Traveling Master Artisan Visitor Banner elements
  private visitorBanner: HTMLElement;
  private visitorCrest: HTMLElement;
  private visitorName: HTMLElement;
  private visitorRole: HTMLElement;
  private visitorQuote: HTMLElement;
  private visitorWeapon: HTMLElement;
  private visitorStatusPill: HTMLElement;
  private visitorTags: HTMLElement;
  private visitorRewards: HTMLElement;

  // HUD elements
  private hudMetalName: HTMLElement;
  private hudBpm: HTMLElement;
  private hudProgressFill: HTMLElement;
  private hudApprenticesRow: HTMLElement;
  private hudAppBellows: HTMLElement;
  private hudAppOre: HTMLElement;
  private hudAppQuench: HTMLElement;
  private hudQualityVal: HTMLElement;
  private hudQualityFill: HTMLElement;
  private hudQualityThreshold: HTMLElement;
  private hudHeatWrap: HTMLElement;
  private hudHeatVal: HTMLElement;
  private hudHeatFill: HTMLElement;
  private hudScore: HTMLElement;
  private hudCombo: HTMLElement;
  private hudSurgeBanner: HTMLElement;
  private hudActionHint: HTMLElement;
  private judgmentEl: HTMLElement;
  private lightingHudBtn: HTMLButtonElement;
  private muteBtnHud: HTMLButtonElement;
  private muteBtnTitle: HTMLButtonElement;

  // Live Rivalry & Commission Race HUD elements
  private hudRivalryBar: HTMLElement;
  private hudRivalryChampName: HTMLElement;
  private hudRivalryChampScore: HTMLElement;
  private hudRivalryTimer: HTMLElement;
  private hudRivalryRivalName: HTMLElement;
  private hudRivalryRivalScore: HTMLElement;
  private hudRivalryTugFill: HTMLElement;
  private hudRivalryTarget: HTMLElement;
  private hudRivalryTargetLabel: HTMLElement;
  private hudRivalryTargetStatus: HTMLElement;

  // Mythical Forge Spirit HUD, Apprentice Cheer & Achievement Toast elements
  private hudSpiritPrompt: HTMLButtonElement;
  private hudSpiritBuff: HTMLElement;
  private hudSpiritBuffLabel: HTMLElement;
  private hudSpiritBuffTimer: HTMLElement;
  private hudSpiritBuffFill: HTMLElement;
  private celestialHudAnchor: HTMLElement;
  private celestialSigilBtn: HTMLButtonElement;
  private celestialSigilKicker: HTMLElement;
  private celestialSigilTitle: HTMLElement;
  private celestialSigilSub: HTMLElement;
  private celestialBuffCard: HTMLElement;
  private celestialBuffLabel: HTMLElement;
  private celestialBuffTimer: HTMLElement;
  private celestialBuffDesc: HTMLElement;
  private celestialBuffFill: HTMLElement;
  private cheerStack: HTMLElement;
  private achievementToastStack: HTMLElement;

  // Rune Engraving Station elements
  private engraveSubtitle: HTMLElement;
  private engraveStyleRow: HTMLElement;
  private engravePresetRow: HTMLElement;

  // Summary elements
  private sumRank: HTMLElement;
  private sumTitle: HTMLElement;
  private sumSubtitle: HTMLElement;
  private sumAward: HTMLElement;
  private sumQuality: HTMLElement;
  private sumAccuracy: HTMLElement;
  private sumCombo: HTMLElement;
  private sumScore: HTMLElement;
  private sumEngraveBtn: HTMLButtonElement;
  private sumHangBtn: HTMLButtonElement;
  private sumNextBtn: HTMLButtonElement;
  private sumAdDoubleBtn: HTMLButtonElement | null;
  private adGoldTitleBtn: HTMLButtonElement | null;
  private adOreTitleBtn: HTMLButtonElement | null;
  private loadingOverlay: HTMLElement | null;
  private pauseOverlay: HTMLElement | null;
  private toastEl: HTMLElement | null;
  private toastTimer = 0;

  // Modals & Wall elements
  private levelsProgress: HTMLElement;
  private tierTabs: HTMLElement;
  private levelsGrid: HTMLElement;
  private contractsTitlesBar: HTMLElement;
  private contractsList: HTMLElement;
  private apprenticesStatusBar: HTMLElement;
  private guildPaneTasks: HTMLElement;
  private guildPaneUpgrades: HTMLElement;
  private guildPaneRivalries: HTMLElement;
  private guildPaneAmbiance: HTMLElement;
  private tabGuildTasks: HTMLButtonElement;
  private tabGuildUpgrades: HTMLButtonElement;
  private tabGuildRivalries: HTMLButtonElement;
  private tabGuildAmbiance: HTMLButtonElement;
  private guildUpgradeSummary: HTMLElement;
  private guildUpgradeTree: HTMLElement;
  private trophySummaryBar: HTMLElement;
  private trophyPanePlaques: HTMLElement;
  private trophyPaneGuestbook: HTMLElement;
  private trophyPaneVault: HTMLElement;
  private trophyPaneStats: HTMLElement;
  private tabTrophyPlaques: HTMLButtonElement;
  private tabTrophyGuestbook: HTMLButtonElement;
  private tabTrophyVault: HTMLButtonElement;
  private tabTrophyStats: HTMLButtonElement;
  private trophyPlaquesGrid: HTMLElement;
  private guestbookPlaquesGrid: HTMLElement;
  private guestbookBlueprintsGrid: HTMLElement;
  private guestbookToolsGrid: HTMLElement;
  private trophyVaultGrid: HTMLElement;
  private trophyStatsGrid: HTMLElement;
  private lightingGrid: HTMLElement;
  private acousticsLiveReadout: HTMLElement;
  private acousticsGrid: HTMLElement;
  private titlesGrid: HTMLElement;
  private apprenticeGrid: HTMLElement;
  private rivalryMatchupBar: HTMLElement;
  private rivalryGrid: HTMLElement;
  private metalGrid: HTMLElement;
  private leaderboardList: HTMLElement;
  private leaderboardTotal: HTMLElement;
  private wallList: HTMLElement;
  private wallEmpty: HTMLElement;
  private wallSubtitle: HTMLElement;
  private inspectCard: HTMLElement;
  private inspectRank: HTMLElement;
  private inspectTitle: HTMLElement;
  private inspectMeta: HTMLElement;
  private inspectFinish: HTMLElement;
  private inspectTrait: HTMLElement;
  private inspectRunes: HTMLElement;
  private inspectQuality: HTMLElement;
  private inspectAccuracy: HTMLElement;
  private inspectCombo: HTMLElement;
  private inspectScore: HTMLElement;
  private inspectPrevBtn: HTMLButtonElement;
  private inspectNextBtn: HTMLButtonElement;

  private judgmentTimer = 0;
  private bellowsPulseTimer = 0;
  private orePulseTimer = 0;
  private quenchPulseTimer = 0;
  private activeCheers: Array<{ el: HTMLElement; remaining: number; delay: number }> = [];
  private activeAchievementToasts: Array<{ el: HTMLElement; remaining: number; delay: number }> = [];
  private wallBladesCache: ForgedBladeRecord[] = [];
  private currentInspectIndex: number | null = null;
  private lastSummaryBladeId: string | undefined;
  private activeTierFilter: 'all' | MetalId = 'all';
  private activeGuildTab: GuildTabId = 'tasks';
  private activeTrophyTab: TrophyTabId = 'plaques';
  private selectedChampId: ApprenticeId | null = null;
  private selectedRivalId: ApprenticeId | 'master' = 'master';
  private isCoarsePointer = false;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudOverlay = document.getElementById('hud-overlay')!;
    this.engraveOverlay = document.getElementById('engrave-overlay')!;
    this.enchantOverlay = document.getElementById('enchant-overlay')!;
    this.galleryOverlay = document.getElementById('gallery-overlay')!;
    this.wallOverlay = document.getElementById('wall-overlay')!;
    this.summaryOverlay = document.getElementById('summary-overlay')!;
    this.levelsModal = document.getElementById('levels-modal')!;
    this.contractsModal = document.getElementById('contracts-modal')!;
    this.apprenticesModal = document.getElementById('apprentices-modal')!;
    this.trophyModal = document.getElementById('trophy-modal')!;
    this.tournamentModal = document.getElementById('tournament-modal')!;
    this.metalModal = document.getElementById('metal-modal')!;
    this.leaderboardModal = document.getElementById('leaderboard-modal')!;

    this.titleMetalChip = document.getElementById('title-metal-chip')!;
    this.titleBadgePill = document.getElementById('title-badge-pill') as HTMLButtonElement;
    this.titleGoldPill = document.getElementById('title-gold-pill')!;
    this.meteorTitleBtn = document.getElementById('btn-meteor-title') as HTMLButtonElement;
    this.visitorTitleBtn = document.getElementById('btn-visitor-title') as HTMLButtonElement;
    this.lightingTitleBtn = document.getElementById('btn-lighting-title') as HTMLButtonElement;
    this.acousticsTitleBtn = document.getElementById('btn-acoustics-title') as HTMLButtonElement;

    this.meteorBanner = document.getElementById('meteor-banner')!;
    this.meteorBannerDesc = document.getElementById('meteor-banner-desc')!;
    this.meteorHarvestBtn = document.getElementById('btn-meteor-harvest') as HTMLButtonElement;
    this.meteorForgeBtn = document.getElementById('btn-meteor-forge') as HTMLButtonElement;

    this.quenchGaugeWrap = document.getElementById('quench-gauge-wrap')!;
    this.quenchTempReadout = document.getElementById('quench-temp-readout')!;
    this.quenchStatusPill = document.getElementById('quench-status-pill')!;
    this.quenchBarFill = document.getElementById('quench-bar-fill');
    this.quenchSweetZone = document.getElementById('quench-sweet-zone')!;
    this.quenchTempNeedle = document.getElementById('quench-temp-needle')!;

    this.visitorBanner = document.getElementById('visitor-banner')!;
    this.visitorCrest = document.getElementById('visitor-crest')!;
    this.visitorName = document.getElementById('visitor-name')!;
    this.visitorRole = document.getElementById('visitor-role')!;
    this.visitorQuote = document.getElementById('visitor-quote')!;
    this.visitorWeapon = document.getElementById('visitor-weapon')!;
    this.visitorStatusPill = document.getElementById('visitor-status-pill')!;
    this.visitorTags = document.getElementById('visitor-tags')!;
    this.visitorRewards = document.getElementById('visitor-rewards')!;

    this.hudMetalName = document.getElementById('hud-metal-name')!;
    this.hudBpm = document.getElementById('hud-bpm')!;
    this.hudProgressFill = document.getElementById('hud-progress-fill')!;
    this.hudApprenticesRow = document.getElementById('hud-apprentices-row')!;
    this.hudAppBellows = document.getElementById('hud-app-bellows')!;
    this.hudAppOre = document.getElementById('hud-app-ore')!;
    this.hudAppQuench = document.getElementById('hud-app-quench')!;
    this.hudQualityVal = document.getElementById('hud-quality-val')!;
    this.hudQualityFill = document.getElementById('hud-quality-fill')!;
    this.hudQualityThreshold = document.getElementById('hud-quality-threshold')!;
    this.hudHeatWrap = document.getElementById('hud-heat-wrap')!;
    this.hudHeatVal = document.getElementById('hud-heat-val')!;
    this.hudHeatFill = document.getElementById('hud-heat-fill')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudCombo = document.getElementById('hud-combo')!;
    this.hudSurgeBanner = document.getElementById('hud-surge-banner')!;
    this.hudActionHint = document.getElementById('hud-action-hint')!;
    this.judgmentEl = document.getElementById('judgment-popup')!;
    this.lightingHudBtn = document.getElementById('btn-lighting-hud') as HTMLButtonElement;
    this.muteBtnHud = document.getElementById('btn-mute-hud') as HTMLButtonElement;
    this.muteBtnTitle = document.getElementById('btn-mute-title') as HTMLButtonElement;

    this.hudRivalryBar = document.getElementById('hud-rivalry-bar')!;
    this.hudRivalryChampName = document.getElementById('hud-rivalry-champ-name')!;
    this.hudRivalryChampScore = document.getElementById('hud-rivalry-champ-score')!;
    this.hudRivalryTimer = document.getElementById('hud-rivalry-timer')!;
    this.hudRivalryRivalName = document.getElementById('hud-rivalry-rival-name')!;
    this.hudRivalryRivalScore = document.getElementById('hud-rivalry-rival-score')!;
    this.hudRivalryTugFill = document.getElementById('hud-rivalry-tug-fill')!;
    this.hudRivalryTarget = document.getElementById('hud-rivalry-target')!;
    this.hudRivalryTargetLabel = document.getElementById('hud-rivalry-target-label')!;
    this.hudRivalryTargetStatus = document.getElementById('hud-rivalry-target-status')!;

    this.hudSpiritPrompt = document.getElementById('hud-spirit-prompt') as HTMLButtonElement;
    this.hudSpiritBuff = document.getElementById('hud-spirit-buff')!;
    this.hudSpiritBuffLabel = document.getElementById('hud-spirit-buff-label')!;
    this.hudSpiritBuffTimer = document.getElementById('hud-spirit-buff-timer')!;
    this.hudSpiritBuffFill = document.getElementById('hud-spirit-buff-fill')!;
    this.celestialHudAnchor = document.getElementById('celestial-hud-anchor')!;
    this.celestialSigilBtn = document.getElementById('btn-celestial-sigil') as HTMLButtonElement;
    this.celestialSigilKicker = document.getElementById('celestial-sigil-kicker')!;
    this.celestialSigilTitle = document.getElementById('celestial-sigil-title')!;
    this.celestialSigilSub = document.getElementById('celestial-sigil-sub')!;
    this.celestialBuffCard = document.getElementById('celestial-buff-card')!;
    this.celestialBuffLabel = document.getElementById('celestial-buff-label')!;
    this.celestialBuffTimer = document.getElementById('celestial-buff-timer')!;
    this.celestialBuffDesc = document.getElementById('celestial-buff-desc')!;
    this.celestialBuffFill = document.getElementById('celestial-buff-fill')!;
    this.cheerStack = document.getElementById('apprentice-cheer-stack')!;
    this.achievementToastStack = document.getElementById('achievement-toast-stack')!;

    this.engraveSubtitle = document.getElementById('engrave-subtitle')!;
    this.engraveStyleRow = document.getElementById('engrave-style-row')!;
    this.engravePresetRow = document.getElementById('engrave-preset-row')!;

    this.sumRank = document.getElementById('sum-rank')!;
    this.sumTitle = document.getElementById('sum-title')!;
    this.sumSubtitle = document.getElementById('sum-subtitle')!;
    this.sumAward = document.getElementById('sum-award')!;
    this.sumQuality = document.getElementById('sum-quality')!;
    this.sumAccuracy = document.getElementById('sum-accuracy')!;
    this.sumCombo = document.getElementById('sum-combo')!;
    this.sumScore = document.getElementById('sum-score')!;
    this.sumEngraveBtn = document.getElementById('btn-sum-engrave') as HTMLButtonElement;
    this.sumHangBtn = document.getElementById('btn-sum-wall') as HTMLButtonElement;
    this.sumNextBtn = document.getElementById('btn-sum-next') as HTMLButtonElement;
    this.sumAdDoubleBtn = document.getElementById('btn-sum-ad-double') as HTMLButtonElement | null;
    this.adGoldTitleBtn = document.getElementById('btn-ad-gold-title') as HTMLButtonElement | null;
    this.adOreTitleBtn = document.getElementById('btn-ad-ore-title') as HTMLButtonElement | null;
    this.loadingOverlay = document.getElementById('loading-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.toastEl = document.getElementById('yt-toast');

    this.levelsProgress = document.getElementById('levels-progress')!;
    this.tierTabs = document.getElementById('tier-tabs')!;
    this.levelsGrid = document.getElementById('levels-grid')!;
    this.contractsTitlesBar = document.getElementById('contracts-titles-bar')!;
    this.contractsList = document.getElementById('contracts-list')!;
    this.apprenticesStatusBar = document.getElementById('apprentices-status-bar')!;
    this.guildPaneTasks = document.getElementById('guild-pane-tasks')!;
    this.guildPaneUpgrades = document.getElementById('guild-pane-upgrades')!;
    this.guildPaneRivalries = document.getElementById('guild-pane-rivalries')!;
    this.guildPaneAmbiance = document.getElementById('guild-pane-ambiance')!;
    this.tabGuildTasks = document.getElementById('tab-guild-tasks') as HTMLButtonElement;
    this.tabGuildUpgrades = document.getElementById('tab-guild-upgrades') as HTMLButtonElement;
    this.tabGuildRivalries = document.getElementById('tab-guild-rivalries') as HTMLButtonElement;
    this.tabGuildAmbiance = document.getElementById('tab-guild-ambiance') as HTMLButtonElement;
    this.guildUpgradeSummary = document.getElementById('guild-upgrade-summary')!;
    this.guildUpgradeTree = document.getElementById('guild-upgrade-tree')!;
    this.trophySummaryBar = document.getElementById('trophy-summary-bar')!;
    this.trophyPanePlaques = document.getElementById('trophy-pane-plaques')!;
    this.trophyPaneGuestbook = document.getElementById('trophy-pane-guestbook')!;
    this.trophyPaneVault = document.getElementById('trophy-pane-vault')!;
    this.trophyPaneStats = document.getElementById('trophy-pane-stats')!;
    this.tabTrophyPlaques = document.getElementById('tab-trophy-plaques') as HTMLButtonElement;
    this.tabTrophyGuestbook = document.getElementById('tab-trophy-guestbook') as HTMLButtonElement;
    this.tabTrophyVault = document.getElementById('tab-trophy-vault') as HTMLButtonElement;
    this.tabTrophyStats = document.getElementById('tab-trophy-stats') as HTMLButtonElement;
    this.trophyPlaquesGrid = document.getElementById('trophy-plaques-grid')!;
    this.guestbookPlaquesGrid = document.getElementById('guestbook-plaques-grid')!;
    this.guestbookBlueprintsGrid = document.getElementById('guestbook-blueprints-grid')!;
    this.guestbookToolsGrid = document.getElementById('guestbook-tools-grid')!;
    this.trophyVaultGrid = document.getElementById('trophy-vault-grid')!;
    this.trophyStatsGrid = document.getElementById('trophy-stats-grid')!;
    this.lightingGrid = document.getElementById('lighting-grid')!;
    this.acousticsLiveReadout = document.getElementById('acoustics-live-readout')!;
    this.acousticsGrid = document.getElementById('acoustics-grid')!;
    this.titlesGrid = document.getElementById('titles-grid')!;
    this.apprenticeGrid = document.getElementById('apprentice-grid')!;
    this.rivalryMatchupBar = document.getElementById('rivalry-matchup-bar')!;
    this.rivalryGrid = document.getElementById('rivalry-grid')!;
    this.metalGrid = document.getElementById('metal-grid')!;
    this.leaderboardList = document.getElementById('leaderboard-list')!;
    this.leaderboardTotal = document.getElementById('leaderboard-total')!;
    this.wallList = document.getElementById('wall-list')!;
    this.wallEmpty = document.getElementById('wall-empty')!;
    this.wallSubtitle = document.getElementById('wall-subtitle')!;
    this.inspectCard = document.getElementById('blade-inspect-card')!;
    this.inspectRank = document.getElementById('inspect-rank')!;
    this.inspectTitle = document.getElementById('inspect-title')!;
    this.inspectMeta = document.getElementById('inspect-meta')!;
    this.inspectFinish = document.getElementById('inspect-finish')!;
    this.inspectTrait = document.getElementById('inspect-trait')!;
    this.inspectRunes = document.getElementById('inspect-runes')!;
    this.inspectQuality = document.getElementById('inspect-quality')!;
    this.inspectAccuracy = document.getElementById('inspect-accuracy')!;
    this.inspectCombo = document.getElementById('inspect-combo')!;
    this.inspectScore = document.getElementById('inspect-score')!;
    this.inspectPrevBtn = document.getElementById('btn-inspect-prev') as HTMLButtonElement;
    this.inspectNextBtn = document.getElementById('btn-inspect-next') as HTMLButtonElement;

    this.bindEvents();
  }

  private setGuildTab(tab: GuildTabId): void {
    this.activeGuildTab = tab;
    this.guildPaneTasks.classList.toggle('hidden', tab !== 'tasks');
    this.guildPaneUpgrades.classList.toggle('hidden', tab !== 'upgrades');
    this.guildPaneRivalries.classList.toggle('hidden', tab !== 'rivalries');
    this.guildPaneAmbiance.classList.toggle('hidden', tab !== 'ambiance');
    this.tabGuildTasks.classList.toggle('active', tab === 'tasks');
    this.tabGuildUpgrades.classList.toggle('active', tab === 'upgrades');
    this.tabGuildRivalries.classList.toggle('active', tab === 'rivalries');
    this.tabGuildAmbiance.classList.toggle('active', tab === 'ambiance');
  }

  openGuildModal(tab: GuildTabId = 'tasks'): void {
    this.closeModals();
    this.setGuildTab(tab);
    this.apprenticesModal.classList.remove('hidden');
  }

  private setTrophyTab(tab: TrophyTabId): void {
    this.activeTrophyTab = tab;
    this.trophyPanePlaques.classList.toggle('hidden', tab !== 'plaques');
    this.trophyPaneGuestbook.classList.toggle('hidden', tab !== 'guestbook');
    this.trophyPaneVault.classList.toggle('hidden', tab !== 'vault');
    this.trophyPaneStats.classList.toggle('hidden', tab !== 'stats');
    this.tabTrophyPlaques.classList.toggle('active', tab === 'plaques');
    this.tabTrophyGuestbook.classList.toggle('active', tab === 'guestbook');
    this.tabTrophyVault.classList.toggle('active', tab === 'vault');
    this.tabTrophyStats.classList.toggle('active', tab === 'stats');
  }

  openTrophyRoom(tab: TrophyTabId = 'plaques'): void {
    this.closeModals();
    this.setTrophyTab(tab);
    this.trophyModal.classList.remove('hidden');
  }

  private bindEvents(): void {
    document.getElementById('btn-play')?.addEventListener('click', () => this.callbacks.onPlay());
    document.getElementById('btn-levels')?.addEventListener('click', () => {
      this.closeModals();
      this.levelsModal.classList.remove('hidden');
    });
    document.getElementById('btn-contracts')?.addEventListener('click', () => {
      this.closeModals();
      this.contractsModal.classList.remove('hidden');
    });
    document.getElementById('btn-contracts-rivalries')?.addEventListener('click', () => {
      this.openGuildModal('rivalries');
    });
    document.getElementById('btn-apprentices')?.addEventListener('click', () => {
      this.openGuildModal('tasks');
    });
    document.getElementById('btn-guild-trophies')?.addEventListener('click', () => {
      this.openTrophyRoom('plaques');
    });
    document.getElementById('btn-trophy-room')?.addEventListener('click', () => {
      this.openTrophyRoom('plaques');
    });
    document.getElementById('btn-guestbook-title')?.addEventListener('click', () => {
      this.openTrophyRoom('guestbook');
    });
    document.getElementById('btn-wall-trophies')?.addEventListener('click', () => {
      this.openTrophyRoom('plaques');
    });
    document.getElementById('btn-sum-trophies')?.addEventListener('click', () => {
      this.openTrophyRoom('plaques');
    });
    document.getElementById('btn-trophy-guild-tree')?.addEventListener('click', () => {
      this.openGuildModal('upgrades');
    });
    this.titleBadgePill.addEventListener('click', () => {
      this.openGuildModal('ambiance');
    });
    document.getElementById('btn-select-metal')?.addEventListener('click', () => {
      this.closeModals();
      this.metalModal.classList.remove('hidden');
    });
    document.getElementById('btn-open-wall')?.addEventListener('click', () => {
      this.closeModals();
      this.callbacks.onOpenWall();
    });
    document.getElementById('btn-leaderboard')?.addEventListener('click', () => {
      this.closeModals();
      this.leaderboardModal.classList.remove('hidden');
    });

    this.tabGuildTasks.addEventListener('click', () => this.setGuildTab('tasks'));
    this.tabGuildUpgrades.addEventListener('click', () => this.setGuildTab('upgrades'));
    this.tabGuildRivalries.addEventListener('click', () => this.setGuildTab('rivalries'));
    this.tabGuildAmbiance.addEventListener('click', () => this.setGuildTab('ambiance'));

    this.tabTrophyPlaques.addEventListener('click', () => this.setTrophyTab('plaques'));
    this.tabTrophyGuestbook.addEventListener('click', () => this.setTrophyTab('guestbook'));
    this.tabTrophyVault.addEventListener('click', () => this.setTrophyTab('vault'));
    this.tabTrophyStats.addEventListener('click', () => this.setTrophyTab('stats'));

    this.meteorTitleBtn.addEventListener('click', () => this.callbacks.onTriggerMeteorShower());
    this.meteorHarvestBtn.addEventListener('click', () => this.callbacks.onHarvestMeteorOre());
    this.meteorForgeBtn.addEventListener('click', () => this.callbacks.onForgeCelestial());
    document.getElementById('btn-meteor-close')?.addEventListener('click', () => {
      this.meteorBanner.classList.add('hidden');
    });

    this.hudSpiritPrompt.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.hudSpiritPrompt.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onChannelSpirit();
    });

    this.celestialSigilBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
    });
    this.celestialSigilBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.callbacks.onChannelCelestialSpirit();
    });

    this.visitorTitleBtn.addEventListener('click', () => this.callbacks.onSummonVisitor());
    document.getElementById('btn-visitor-accept')?.addEventListener('click', () => {
      this.callbacks.onAcceptVisitorRace();
    });
    document.getElementById('btn-visitor-next')?.addEventListener('click', () => {
      this.callbacks.onNextVisitor();
    });
    document.getElementById('btn-visitor-dismiss')?.addEventListener('click', () => {
      this.callbacks.onDismissVisitor();
    });

    this.lightingTitleBtn.addEventListener('click', () => this.callbacks.onCycleLightingPreset());
    this.lightingHudBtn.addEventListener('click', () => this.callbacks.onCycleLightingPreset());
    this.acousticsTitleBtn.addEventListener('click', () => this.callbacks.onCycleWorkshopSpace());

    document.getElementById('btn-close-levels')?.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-contracts')?.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-apprentices')?.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-trophy')?.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-metal')?.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-leaderboard')?.addEventListener('click', () => this.closeModals());
    document.getElementById('btn-wall-back')?.addEventListener('click', () => this.callbacks.onCloseWall());
    document.getElementById('btn-hud-menu')?.addEventListener('click', () => this.callbacks.onReturnTitle());

    document.getElementById('btn-inspect-close')?.addEventListener('click', () => {
      this.callbacks.onInspectBlade(null);
    });
    document.getElementById('btn-inspect-engrave')?.addEventListener('click', () => {
      if (this.currentInspectIndex === null) return;
      const rec = this.wallBladesCache[this.currentInspectIndex];
      if (rec) this.callbacks.onOpenEngrave(rec.id);
    });
    this.inspectPrevBtn.addEventListener('click', () => {
      if (this.currentInspectIndex === null || this.wallBladesCache.length === 0) return;
      const count = Math.min(12, this.wallBladesCache.length);
      this.callbacks.onInspectBlade((this.currentInspectIndex - 1 + count) % count);
    });
    this.inspectNextBtn.addEventListener('click', () => {
      if (this.currentInspectIndex === null || this.wallBladesCache.length === 0) return;
      const count = Math.min(12, this.wallBladesCache.length);
      this.callbacks.onInspectBlade((this.currentInspectIndex + 1) % count);
    });

    this.muteBtnHud.addEventListener('click', () => this.callbacks.onToggleMute());
    this.muteBtnTitle.addEventListener('click', () => this.callbacks.onToggleMute());
    this.adGoldTitleBtn?.addEventListener('click', () => this.callbacks.onWatchBonusGoldAd?.());
    this.adOreTitleBtn?.addEventListener('click', () => this.callbacks.onWatchBonusOreAd?.());
    this.sumAdDoubleBtn?.addEventListener('click', () => this.callbacks.onWatchDoubleGoldAd?.());

    this.sumEngraveBtn.addEventListener('click', () =>
      this.callbacks.onOpenEngrave(this.lastSummaryBladeId)
    );
    this.sumHangBtn.addEventListener('click', () => this.callbacks.onOpenWall());
    document.getElementById('btn-sum-again')?.addEventListener('click', () => this.callbacks.onForgeAgain());
    this.sumNextBtn.addEventListener('click', () => this.callbacks.onNextAction());
    document.getElementById('btn-sum-menu')?.addEventListener('click', () => this.callbacks.onReturnTitle());

    document.getElementById('btn-engrave-clear')?.addEventListener('click', () =>
      this.callbacks.onClearRunes()
    );
    document.getElementById('btn-engrave-save')?.addEventListener('click', () =>
      this.callbacks.onSaveEngraving()
    );
    document.getElementById('btn-engrave-cancel')?.addEventListener('click', () =>
      this.callbacks.onCancelEngraving()
    );
    document.getElementById('btn-engrave-to-enchant')?.addEventListener('click', () =>
      this.callbacks.onOpenEnchant()
    );

    // Mythic Rune Enchanting Station buttons
    document.getElementById('btn-enchant-title')?.addEventListener('click', () => {
      this.closeModals();
      this.callbacks.onOpenEnchant();
    });
    document.getElementById('btn-enchant-back')?.addEventListener('click', () => {
      this.callbacks.onReturnTitle();
    });
    document.getElementById('btn-enchant-meteor')?.addEventListener('click', () => {
      this.callbacks.onReturnTitle();
      this.callbacks.onTriggerMeteorShower();
    });
    document.getElementById('btn-inspect-enchant')?.addEventListener('click', () => {
      if (this.currentInspectIndex === null) return;
      const rec = this.wallBladesCache[this.currentInspectIndex];
      if (rec) this.callbacks.onOpenEnchant(rec.id);
    });

    // Heirloom Gallery Room buttons
    document.getElementById('btn-gallery-title')?.addEventListener('click', () => {
      this.closeModals();
      this.callbacks.onOpenGallery();
    });
    document.getElementById('btn-wall-gallery')?.addEventListener('click', () => {
      this.callbacks.onOpenGallery();
    });
    document.getElementById('btn-gallery-back')?.addEventListener('click', () => {
      this.callbacks.onReturnTitle();
    });
    document.getElementById('btn-gallery-wall')?.addEventListener('click', () => {
      this.callbacks.onOpenWall();
    });
    document.getElementById('btn-gallery-enchant')?.addEventListener('click', () => {
      this.callbacks.onOpenEnchant();
    });
    document.getElementById('btn-gallery-overview')?.addEventListener('click', () => {
      this.galleryDrawerOpen = false;
      this.callbacks.onInspectGalleryPillar(null);
    });
    document.getElementById('btn-gallery-mount-swap')?.addEventListener('click', () => {
      this.galleryDrawerOpen = !this.galleryDrawerOpen;
      if (this.lastGallerySave) {
        this.renderHeirloomGallery(this.lastGallerySave, this.lastGalleryInspected);
      }
    });
    document.getElementById('btn-gallery-drawer-close')?.addEventListener('click', () => {
      this.galleryDrawerOpen = false;
      if (this.lastGallerySave) {
        this.renderHeirloomGallery(this.lastGallerySave, this.lastGalleryInspected);
      }
    });
    document.getElementById('btn-gallery-inspect-enchant')?.addEventListener('click', () => {
      if (!this.lastGallerySave || this.lastGalleryInspected === null) return;
      const bid = this.lastGallerySave.heirloomMounts[this.lastGalleryInspected];
      if (bid) this.callbacks.onOpenEnchant(bid);
    });

    // Annual Grand Master Smith Tournament modal buttons
    document.getElementById('btn-tournament-title')?.addEventListener('click', () => {
      this.callbacks.onOpenTournament();
    });
    document.getElementById('btn-close-tournament')?.addEventListener('click', () => {
      this.closeModals();
    });
    document.getElementById('btn-tournament-start')?.addEventListener('click', () => {
      this.closeModals();
      this.callbacks.onStartTournamentStage();
    });
    document.getElementById('btn-tournament-reset')?.addEventListener('click', () => {
      this.callbacks.onResetTournament();
    });
  }

  hasOpenModal(): boolean {
    return (
      !this.levelsModal.classList.contains('hidden') ||
      !this.contractsModal.classList.contains('hidden') ||
      !this.apprenticesModal.classList.contains('hidden') ||
      !this.trophyModal.classList.contains('hidden') ||
      !this.tournamentModal.classList.contains('hidden') ||
      !this.metalModal.classList.contains('hidden') ||
      !this.leaderboardModal.classList.contains('hidden')
    );
  }

  closeModals(): void {
    this.levelsModal.classList.add('hidden');
    this.contractsModal.classList.add('hidden');
    this.apprenticesModal.classList.add('hidden');
    this.trophyModal.classList.add('hidden');
    this.tournamentModal.classList.add('hidden');
    this.metalModal.classList.add('hidden');
    this.leaderboardModal.classList.add('hidden');
  }

  setScreen(screen: GameScreen): void {
    this.closeModals();
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.hudOverlay.classList.toggle('hidden', screen !== 'playing');
    this.engraveOverlay.classList.toggle('hidden', screen !== 'engrave');
    this.enchantOverlay.classList.toggle('hidden', screen !== 'enchant');
    this.galleryOverlay.classList.toggle('hidden', screen !== 'gallery');
    this.wallOverlay.classList.toggle('hidden', screen !== 'wall');
    this.summaryOverlay.classList.toggle('hidden', screen !== 'gameover');
    if (screen !== 'playing') {
      this.judgmentTimer = 0;
      this.judgmentEl.classList.remove('show');
    }
    if (screen !== 'wall') {
      this.setInspectedBlade(null);
    }
    if (screen !== 'gallery') {
      this.galleryDrawerOpen = false;
    }
  }

  setMuted(muted: boolean, platformAudioEnabled = true): void {
    const s = t();
    if (!platformAudioEnabled) {
      this.muteBtnHud.textContent = s.mute;
      this.muteBtnTitle.textContent = s.soundPlatformOff;
      this.muteBtnHud.disabled = true;
      this.muteBtnTitle.disabled = true;
    } else {
      this.muteBtnHud.textContent = muted ? s.mute : s.sfx;
      this.muteBtnTitle.textContent = muted ? s.soundOff : s.soundOn;
      this.muteBtnHud.disabled = false;
      this.muteBtnTitle.disabled = false;
    }
  }

  setLoadingVisible(visible: boolean): void {
    if (!this.loadingOverlay) return;
    if (visible) {
      this.loadingOverlay.classList.remove('hidden', 'fade-out');
    } else {
      this.loadingOverlay.classList.add('fade-out');
      this.loadingOverlay.classList.add('hidden');
    }
  }

  setPauseOverlayVisible(visible: boolean): void {
    this.pauseOverlay?.classList.toggle('hidden', !visible);
  }

  setAdButtonsVisible(visible: boolean): void {
    this.adGoldTitleBtn?.classList.toggle('hidden', !visible);
    this.adOreTitleBtn?.classList.toggle('hidden', !visible);
    if (!visible) {
      this.sumAdDoubleBtn?.classList.add('hidden');
    }
  }

  setAdButtonsBusy(busy: boolean): void {
    if (this.adGoldTitleBtn) this.adGoldTitleBtn.disabled = busy;
    if (this.adOreTitleBtn) this.adOreTitleBtn.disabled = busy;
    if (this.sumAdDoubleBtn && !this.sumAdDoubleBtn.dataset.claimed) {
      this.sumAdDoubleBtn.disabled = busy;
    }
  }

  setDoubleGoldAdState(visible: boolean, claimed = false, goldEarned = 0): void {
    const btn = this.sumAdDoubleBtn;
    if (!btn) return;
    btn.classList.toggle('hidden', !visible);
    const s = t();
    if (claimed) {
      btn.dataset.claimed = '1';
      btn.disabled = true;
      btn.textContent = s.adClaimed;
    } else {
      delete btn.dataset.claimed;
      btn.disabled = false;
      btn.textContent = goldEarned > 0 ? `${s.doubleGoldAd} (+${goldEarned})` : s.doubleGoldAd;
    }
  }

  showToast(message: string, durationSec = 2.8): void {
    if (!this.toastEl) return;
    this.toastEl.textContent = message;
    this.toastEl.classList.add('show');
    this.toastTimer = durationSec;
  }

  syncSessionHeader(session: ActiveSessionConfig, save: SaveData): void {
    const cfg = METALS[session.metalId];
    const spaceInfo = WORKSHOP_SPACES[save.workshopSpace];
    const lightInfo = LIGHTING_PRESETS[save.lightingPreset];
    const titlePerk = getTitlePerk(save.activeTitle);

    this.titleBadgePill.textContent = titlePerk?.isLegendary
      ? `★ ${save.activeTitle.toUpperCase()}`
      : save.activeTitle.toUpperCase();
    this.titleBadgePill.classList.toggle('legendary', Boolean(titlePerk?.isLegendary));
    this.titleGoldPill.textContent = `${save.gold.toLocaleString()} GOLD`;
    this.lightingTitleBtn.textContent = `LIGHT: ${lightInfo.shortName.toUpperCase()}`;
    this.lightingTitleBtn.style.borderColor = lightInfo.accentHex;
    this.lightingHudBtn.textContent = lightInfo.badgeText;
    this.lightingHudBtn.style.borderColor = lightInfo.accentHex;
    this.acousticsTitleBtn.textContent = `ECHO: ${spaceInfo.shortName.toUpperCase()}`;
    this.titleMetalChip.innerHTML = `<span class="dot" style="background:${cfg.accentHex}"></span>${session.title.toUpperCase()} &middot; ${cfg.name} (${session.bpm} BPM)`;
    this.hudMetalName.textContent = session.title.toUpperCase();
    this.hudBpm.textContent = `${session.bpm} BPM`;
    this.hudQualityThreshold.style.left = `${session.minQuality}%`;
    this.hudHeatWrap.classList.toggle('hidden', !session.heatManagement);

    this.syncHudApprentices(save);
    this.renderAllModals(session, save);
  }

  syncHudApprentices(save: SaveData): void {
    const bonuses = computeWorkshopTaskBonuses(save.apprenticeTasks, save.hiredApprentices);
    const hasB = bonuses.bellowsWorkers.length > 0;
    const hasO = bonuses.oreWorkers.length > 0;
    const hasQ = bonuses.quenchWorkers.length > 0;
    this.hudApprenticesRow.classList.toggle('hidden', !(hasB || hasO || hasQ));

    this.hudAppBellows.classList.toggle('hidden', !hasB);
    if (hasB) {
      const names = bonuses.bellowsWorkers.map((w) => w.name.toUpperCase()).join(' & ');
      this.hudAppBellows.textContent = `BELLOWS: ${names}`;
      this.hudAppBellows.style.borderColor = '#ff9642';
    }

    this.hudAppOre.classList.toggle('hidden', !hasO);
    if (hasO) {
      const names = bonuses.oreWorkers.map((w) => w.name.toUpperCase()).join(' & ');
      this.hudAppOre.textContent = `ORE BIN: ${names}`;
      this.hudAppOre.style.borderColor = '#ffd166';
    }

    this.hudAppQuench.classList.toggle('hidden', !hasQ);
    if (hasQ) {
      const names = bonuses.quenchWorkers.map((w) => w.name.toUpperCase()).join(' & ');
      this.hudAppQuench.textContent = `QUENCH: ${names}`;
      this.hudAppQuench.style.borderColor = '#58d8ff';
    }
  }

  pulseApprenticeHud(task: 'bellows' | 'ore_sorting' | 'quench'): void {
    if (task === 'bellows') {
      this.bellowsPulseTimer = 0.55;
      this.hudAppBellows.classList.add('pulse');
    } else if (task === 'ore_sorting') {
      this.orePulseTimer = 0.55;
      this.hudAppOre.classList.add('pulse');
    } else {
      this.quenchPulseTimer = 0.55;
      this.hudAppQuench.classList.add('pulse');
    }
  }

  updateVisitorBanner(visitor: TravelingVisitorConfig | null, save: SaveData): void {
    if (!visitor) {
      this.visitorBanner.classList.add('hidden');
      this.visitorTitleBtn.textContent = 'VISITOR';
      this.visitorTitleBtn.classList.remove('visitor-btn-pulse');
      return;
    }

    const cfg = METALS[visitor.metalId];
    const wonBefore = save.completedVisitorRaces.includes(visitor.id);

    this.visitorTitleBtn.textContent = `${visitor.crest} ${visitor.name.split(' ').pop()?.toUpperCase() || 'VISITOR'}`;
    this.visitorTitleBtn.classList.add('visitor-btn-pulse');

    this.visitorBanner.style.borderColor = visitor.accentHex;
    this.visitorBanner.style.borderLeftColor = visitor.accentHex;
    this.visitorCrest.textContent = visitor.crest;
    this.visitorCrest.style.color = visitor.accentHex;
    this.visitorCrest.style.borderColor = visitor.accentHex;
    this.visitorName.textContent = visitor.name;
    this.visitorName.style.color = visitor.accentHex;
    this.visitorRole.textContent = `${visitor.title} · ${visitor.origin}`;
    this.visitorQuote.textContent = `“${visitor.arrivalQuote}”`;
    this.visitorWeapon.textContent = visitor.rareWeaponName;
    this.visitorWeapon.style.color = cfg.accentHex;
    this.visitorStatusPill.textContent = wonBefore ? 'DEFEATED' : 'RARE RACE';
    this.visitorStatusPill.className = `rank-pill ${wonBefore ? 'rank-A' : 'rank-S'}`;

    this.visitorTags.innerHTML = `
      <span class="cond-pill ${cfg.isExotic ? 'exotic' : ''}">${cfg.name.toUpperCase()}</span>
      <span class="cond-pill">${visitor.bpm} BPM</span>
      <span class="cond-pill">${visitor.durationSec}s RACE</span>
      <span class="cond-pill">MIN ${visitor.minQuality}% Q / ${visitor.minAccuracy}% ACC</span>
    `;
    this.visitorRewards.textContent = `PRIZE: +${visitor.rewardGold} GOLD · ★ TITLE: ${visitor.rewardTitle.toUpperCase()} · GUESTBOOK PLAQUE & TOOL`;
    this.visitorBanner.classList.remove('hidden');
  }

  updateMeteorHud(state: MeteorShowerState): void {
    this.meteorTitleBtn.textContent =
      state.active
        ? `☄ SHOWER (${Math.ceil(state.timeRemaining)}s)`
        : state.oreCount > 0
          ? `✦ ORE: ${state.oreCount}`
          : '★ METEOR';
    this.meteorTitleBtn.classList.toggle('meteor-btn-active', state.active || state.shardAvailable);

    if (state.active || state.shardAvailable) {
      this.meteorBanner.classList.remove('hidden');
      const ess = getEssenceConfig(state.featuredEssence);
      if (state.shardAvailable) {
        this.meteorBannerDesc.textContent =
          `A glowing meteorite shard infused with ${ess.icon} ${ess.name} fell beside your anvil! Click the shard or harvest below.`;
        this.meteorHarvestBtn.textContent = `HARVEST ORE + ${ess.shortName.toUpperCase()}`;
        this.meteorHarvestBtn.classList.remove('hidden');
        this.meteorForgeBtn.classList.add('hidden');
      } else {
        this.meteorBannerDesc.textContent =
          `Harvested Celestial Ore (${state.oreCount} in vault) & ${ess.icon} ${ess.name} for the Mythic Enchanting Station!`;
        this.meteorHarvestBtn.classList.add('hidden');
        this.meteorForgeBtn.classList.toggle('hidden', state.oreCount <= 0);
      }
    } else {
      this.meteorBanner.classList.add('hidden');
    }
  }

  updateQuenchGauge(gauge: QuenchGaugeState): void {
    if (!gauge.visible) {
      this.quenchGaugeWrap.classList.add('hidden');
      this.quenchGaugeWrap.classList.remove(
        'sweet',
        'approaching',
        'outcome-perfect',
        'outcome-hot',
        'outcome-cold'
      );
      return;
    }
    this.quenchGaugeWrap.classList.remove('hidden');

    const showingOutcome = !gauge.active && gauge.lastOutcome !== null;
    const approaching = Boolean(gauge.approachingSweetSpot) && !showingOutcome;
    const inSweet = gauge.inSweetSpot && !showingOutcome;

    this.quenchGaugeWrap.classList.toggle('sweet', inSweet);
    this.quenchGaugeWrap.classList.toggle('approaching', approaching);
    this.quenchGaugeWrap.classList.toggle('outcome-perfect', showingOutcome && gauge.lastOutcome === 'perfect');
    this.quenchGaugeWrap.classList.toggle('outcome-hot', showingOutcome && gauge.lastOutcome === 'too_hot');
    this.quenchGaugeWrap.classList.toggle('outcome-cold', showingOutcome && gauge.lastOutcome === 'too_cold');

    this.quenchTempReadout.textContent = `${Math.round(gauge.tempCelsius)}°C`;
    const leftPct = Math.max(0, Math.min(100, gauge.sweetMin * 100));
    const widthPct = Math.max(6, Math.min(100 - leftPct, (gauge.sweetMax - gauge.sweetMin) * 100));
    this.quenchSweetZone.style.left = `${leftPct}%`;
    this.quenchSweetZone.style.width = `${widthPct}%`;

    const needlePct = Math.max(2, Math.min(98, gauge.tempNormalized * 100));
    this.quenchTempNeedle.style.left = `${needlePct}%`;
    if (this.quenchBarFill) {
      this.quenchBarFill.style.left = `${needlePct}%`;
    }

    if (showingOutcome) {
      if (gauge.lastOutcome === 'perfect') {
        this.quenchStatusPill.textContent = '★ PERFECT TEMPER!';
        this.quenchStatusPill.className = 'quench-status-pill sweet';
      } else if (gauge.lastOutcome === 'too_hot') {
        this.quenchStatusPill.textContent = 'TOO HOT · BRITTLE';
        this.quenchStatusPill.className = 'quench-status-pill';
      } else if (gauge.lastOutcome === 'too_cold') {
        this.quenchStatusPill.textContent = 'TOO COLD · DULL';
        this.quenchStatusPill.className = 'quench-status-pill cold';
      } else {
        this.quenchStatusPill.textContent = 'TEMPERED';
        this.quenchStatusPill.className = 'quench-status-pill';
      }
      return;
    }

    if (gauge.inSweetSpot) {
      this.quenchStatusPill.textContent = gauge.active ? '★ RELEASE NOW!' : '★ SWEET SPOT READY';
      this.quenchStatusPill.className = 'quench-status-pill sweet';
    } else if (approaching) {
      this.quenchStatusPill.textContent = gauge.active ? 'ALMOST THERE...' : 'HOLD TO QUENCH';
      this.quenchStatusPill.className = 'quench-status-pill approaching';
    } else if (gauge.tempNormalized > gauge.sweetMax) {
      this.quenchStatusPill.textContent = gauge.active ? 'COOLING...' : 'HOLD TO QUENCH';
      this.quenchStatusPill.className = 'quench-status-pill';
    } else {
      this.quenchStatusPill.textContent = 'TOO COLD · DULL';
      this.quenchStatusPill.className = 'quench-status-pill cold';
    }
  }

  updateAcousticReadout(summary: AcousticProfileSummary): void {
    const spaceName = WORKSHOP_SPACES[summary.workshopSpace].name.toUpperCase();
    const metalName = METALS[summary.metalId].name.toUpperCase();
    this.acousticsLiveReadout.innerHTML = `
      <span>LIVE ECHO: ${spaceName} &middot; ${summary.silhouette.toUpperCase()} (${summary.weaponAcousticLabel.toUpperCase()}) &middot; ${metalName} (${summary.materialAcousticLabel.toUpperCase()})</span>
      <span>RT60 ${summary.effectiveRt60.toFixed(2)}s &middot; ECHO ${summary.echoDelayMs}ms</span>
    `;
  }

  updateRivalryHud(state: RivalryRuntimeState | null): void {
    if (!state) {
      this.hudRivalryBar.classList.add('hidden');
      this.hudRivalryTarget.classList.add('hidden');
      return;
    }
    this.hudRivalryBar.classList.remove('hidden');
    this.hudRivalryChampName.textContent = `${state.championName.toUpperCase()} (YOU)`;
    this.hudRivalryChampScore.textContent = Math.round(state.playerScore).toLocaleString();
    this.hudRivalryRivalName.textContent = state.visitorCrest
      ? `${state.visitorCrest} ${state.rivalName.toUpperCase()}`
      : state.rivalName.toUpperCase();
    this.hudRivalryRivalScore.textContent = Math.round(state.rivalScore).toLocaleString();
    this.hudRivalryTimer.textContent = `${Math.max(0, state.timeRemaining).toFixed(1)}s`;
    this.hudRivalryTimer.classList.toggle('urgent', state.timeRemaining <= 5.0);

    const total = state.playerScore + state.rivalScore;
    const share = total > 0 ? (state.playerScore / total) * 100 : 50;
    this.hudRivalryTugFill.style.width = `${Math.max(6, Math.min(94, share))}%`;

    if (state.isVisitorRace && state.minQuality && state.minAccuracy) {
      const q = Math.round(state.playerQuality ?? 0);
      const acc = Math.round(state.playerAccuracy ?? 0);
      const qOk = q >= state.minQuality;
      const accOk = acc >= state.minAccuracy;
      this.hudRivalryTarget.classList.remove('hidden');
      const prefix = state.isTournament ? 'GRAND MASTER TOURNAMENT' : 'RARE COMMISSION';
      this.hudRivalryTargetLabel.textContent = `${prefix}: ${state.contestTitle.toUpperCase()}`;
      this.hudRivalryTargetStatus.innerHTML =
        `<span class="${qOk ? 'met' : 'warn'}">QUAL ${q}%/${state.minQuality}%</span> &middot; ` +
        `<span class="${accOk ? 'met' : 'warn'}">ACC ${acc}%/${state.minAccuracy}%</span>`;
    } else {
      this.hudRivalryTarget.classList.add('hidden');
    }
  }

  updateSpiritHud(spirit: ForgeSpiritRuntimeState): void {
    if (spirit.manifested && spirit.manifestedBuff) {
      const isCool = spirit.manifestedBuff === 'instant_cool';
      this.hudSpiritPrompt.classList.remove('hidden');
      this.hudSpiritPrompt.classList.toggle('cool', isCool);
      const keyLabel = this.isCoarsePointer ? 'TAP' : 'CLICK / E';
      this.hudSpiritPrompt.textContent = isCool
        ? `✦ CHANNEL FROST SPIRIT (${keyLabel}) · INSTANT COOL (${spirit.manifestTimeRemaining.toFixed(1)}s)`
        : `✦ CHANNEL EMBER SPIRIT (${keyLabel}) · 2X ACCURACY (${spirit.manifestTimeRemaining.toFixed(1)}s)`;
    } else {
      this.hudSpiritPrompt.classList.add('hidden');
    }

    if (spirit.activeBuff && spirit.buffTimeRemaining > 0) {
      const isCool = spirit.activeBuff === 'instant_cool';
      this.hudSpiritBuff.classList.remove('hidden');
      this.hudSpiritBuff.classList.toggle('cool', isCool);
      this.hudSpiritBuffLabel.textContent = isCool
        ? 'SPIRIT BLESSING: INSTANT COOL STABILITY'
        : 'SPIRIT BLESSING: 2X BEAT ACCURACY';
      this.hudSpiritBuffTimer.textContent = `${spirit.buffTimeRemaining.toFixed(1)}s`;
      const pct = Math.max(
        0,
        Math.min(100, (spirit.buffTimeRemaining / Math.max(0.1, spirit.buffDuration)) * 100)
      );
      this.hudSpiritBuffFill.style.width = `${pct}%`;
    } else {
      this.hudSpiritBuff.classList.add('hidden');
    }
  }

  updateCelestialSpiritHud(state: CelestialSpiritRuntimeState, screen: GameScreen): void {
    const showInScreen = screen === 'title' || screen === 'playing';
    this.celestialHudAnchor.classList.toggle('hidden', !showInScreen);
    if (!showInScreen) return;

    const buffMeta: Record<
      NonNullable<CelestialSpiritRuntimeState['manifestedBuff']>,
      { title: string; short: string; desc: string }
    > = {
      cosmic_precision: {
        title: 'COSMIC PRECISION',
        short: '+28% PERFECT · +35% SCORE',
        desc: 'Wider Perfect timing window & +35% Starlight Score',
      },
      celestial_temper: {
        title: 'CELESTIAL TEMPER',
        short: '+10% SWEET SPOT · +25% QUALITY',
        desc: 'Wider quench sweet spot & gleaming +25% durability gain',
      },
      starlight_tempo: {
        title: 'STARLIGHT TEMPO',
        short: '+45% SCORE · 2X SURGE CHARGE',
        desc: '+45% Starlight Score & double Forge Surge streak charge',
      },
    };

    if (state.manifested && state.manifestedBuff) {
      const meta = buffMeta[state.manifestedBuff];
      const keyHint = this.isCoarsePointer ? 'TAP SIGIL' : 'CLICK / E';
      this.celestialSigilBtn.classList.remove('hidden');
      this.celestialSigilKicker.textContent = `CELESTIAL SPIRIT · ${keyHint}`;
      this.celestialSigilTitle.textContent = state.spiritName;
      this.celestialSigilSub.textContent = `${meta.title} · ${Math.ceil(state.manifestTimeRemaining)}s`;
    } else {
      this.celestialSigilBtn.classList.add('hidden');
    }

    if (state.activeBuff && (state.primedForNextRun || state.buffTimeRemaining > 0)) {
      const meta = buffMeta[state.activeBuff];
      this.celestialBuffCard.classList.remove('hidden');
      this.celestialBuffLabel.textContent = `✧ ${meta.title}`;
      this.celestialBuffDesc.textContent = meta.desc;
      if (state.primedForNextRun && screen === 'title') {
        this.celestialBuffTimer.textContent = 'NEXT FORGE';
        this.celestialBuffFill.style.width = '100%';
      } else {
        this.celestialBuffTimer.textContent = `${state.buffTimeRemaining.toFixed(1)}s`;
        const pct = Math.max(
          0,
          Math.min(100, (state.buffTimeRemaining / Math.max(0.1, state.buffDuration)) * 100)
        );
        this.celestialBuffFill.style.width = `${pct}%`;
      }
    } else {
      this.celestialBuffCard.classList.add('hidden');
    }
  }

  showApprenticeCheers(cheers: ApprenticeCheerMessage[]): void {
    if (cheers.length === 0) return;
    cheers.forEach((c, idx) => {
      const el = document.createElement('div');
      el.className = 'cheer-bubble';
      el.style.borderLeftColor = c.accentHex;
      el.innerHTML = `
        <div class="cheer-head">
          <span class="cheer-name" style="color:${c.accentHex}">${c.name} · ${c.title}</span>
          <span class="cheer-tag">${c.contextLabel}</span>
        </div>
        <div class="cheer-quote">“${c.line}”</div>
      `;
      this.cheerStack.appendChild(el);
      const delay = idx * 0.55;
      if (delay === 0) {
        requestAnimationFrame(() => el.classList.add('show'));
      }
      this.activeCheers.push({ el, remaining: 5.8 + delay, delay });
    });
    while (this.activeCheers.length > 3) {
      const oldest = this.activeCheers.shift();
      oldest?.el.remove();
    }
  }

  renderGuildUpgradeTree(save: SaveData): void {
    const bonuses = computeGuildUpgradeBonuses(save.guildUpgrades);
    const unlockedCount = save.guildUpgrades.length;
    this.guildUpgradeSummary.innerHTML = `
      <span>UNLOCKED: ${unlockedCount} / ${GUILD_UPGRADES.length}</span>
      <span>&middot; PERFECT +${Math.round((bonuses.perfectWindowMult - 1) * 100)}%</span>
      <span>&middot; QUENCH +${Math.round((bonuses.quenchSpeedMult - 1) * 100)}%</span>
      <span>&middot; GOLD +${bonuses.goldBonusPct}%</span>
      <span>&middot; SPIRIT ODDS +${Math.round((bonuses.spiritChanceMult - 1) * 100)}%</span>
    `;

    this.guildUpgradeTree.innerHTML = '';
    for (const branch of GUILD_BRANCHES) {
      const col = document.createElement('div');
      col.className = 'upgrade-branch';
      col.innerHTML = `
        <div class="upgrade-branch-head">
          <div class="upgrade-branch-title" style="color:${branch.accentHex}">${branch.title}</div>
          <div class="upgrade-branch-sub">${branch.subtitle}</div>
        </div>
      `;

      const nodes = GUILD_UPGRADES.filter((u) => u.branch === branch.id).sort((a, b) => a.tier - b.tier);
      nodes.forEach((upg, idx) => {
        const unlocked = save.guildUpgrades.includes(upg.id);
        const reqMet = !upg.requires || save.guildUpgrades.includes(upg.requires);
        const canAfford = save.gold >= upg.cost;

        if (idx > 0) {
          const conn = document.createElement('div');
          conn.className = `upgrade-connector ${reqMet ? 'lit' : ''}`;
          col.appendChild(conn);
        }

        const node = document.createElement('div');
        node.className = `upgrade-node ${unlocked ? 'unlocked' : !reqMet ? 'locked' : ''}`;
        node.innerHTML = `
          <div class="upgrade-node-top">
            <span class="upgrade-node-name">${upg.name}</span>
            <span class="rank-pill ${unlocked ? 'rank-S' : reqMet ? 'rank-A' : ''}">
              ${unlocked ? 'UNLOCKED' : `TIER ${upg.tier}`}
            </span>
          </div>
          <div class="upgrade-node-summary">${upg.summary}</div>
          <div class="upgrade-node-detail">${upg.detail}</div>
        `;

        if (!unlocked) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `forge-btn compact ${reqMet && canAfford ? 'primary' : ''}`;
          btn.disabled = !reqMet || !canAfford;
          btn.textContent = !reqMet
            ? `REQUIRES TIER ${upg.tier - 1}`
            : canAfford
              ? `UNLOCK (${upg.cost.toLocaleString()}G)`
              : `NEED ${upg.cost.toLocaleString()}G`;
          btn.addEventListener('click', () => this.callbacks.onPurchaseGuildUpgrade(upg.id));
          node.appendChild(btn);
        }

        col.appendChild(node);
      });

      this.guildUpgradeTree.appendChild(col);
    }
  }

  renderEngraveControls(
    bladeTitle: string,
    activeStyle: RuneStyleId,
    activePreset: RunePresetId
  ): void {
    this.engraveSubtitle.textContent = `${bladeTitle} · Drag along the blade fuller to etch freehand, or choose a pattern`;

    this.engraveStyleRow.innerHTML = '';
    for (const styleId of RUNE_STYLE_ORDER) {
      const st = RUNE_STYLES[styleId];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rune-swatch ${activeStyle === styleId ? 'active' : ''}`;
      btn.innerHTML = `<span class="swatch-dot" style="background:${st.glowHex};color:${st.glowHex}"></span>${st.name}`;
      btn.addEventListener('click', () => this.callbacks.onSelectRuneStyle(styleId));
      this.engraveStyleRow.appendChild(btn);
    }

    this.engravePresetRow.innerHTML = '';
    for (const p of RUNE_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rune-swatch ${activePreset === p.id ? 'active' : ''}`;
      btn.textContent = p.name;
      btn.title = p.subtitle;
      btn.addEventListener('click', () => this.callbacks.onApplyRunePreset(p.id));
      this.engravePresetRow.appendChild(btn);
    }
  }

  showAchievementToasts(achievements: AchievementConfig[]): void {
    if (achievements.length === 0) return;
    achievements.forEach((ach, idx) => {
      const el = document.createElement('div');
      el.className = `achievement-toast tier-${ach.tier}`;
      el.innerHTML = `
        <div class="achievement-toast-icon">${ach.icon}</div>
        <div class="achievement-toast-body">
          <div class="achievement-toast-kicker">ACHIEVEMENT UNLOCKED &middot; ${ach.tier.toUpperCase()}</div>
          <div class="achievement-toast-name">${ach.name}</div>
          <div class="achievement-toast-sub">+${ach.rewardGold} GOLD &middot; ${ach.requirementLabel}</div>
        </div>
      `;
      this.achievementToastStack.appendChild(el);
      const delay = idx * 0.45;
      if (delay === 0) {
        requestAnimationFrame(() => el.classList.add('show'));
      }
      this.activeAchievementToasts.push({ el, remaining: 5.2 + delay, delay });
    });
    while (this.activeAchievementToasts.length > 4) {
      const oldest = this.activeAchievementToasts.shift();
      oldest?.el.remove();
    }
  }

  renderTrophyRoom(save: SaveData): void {
    const unlockedIds = Object.keys(save.unlockedAchievements);
    const unlockedCount = unlockedIds.length;
    const totalCount = ACHIEVEMENTS.length;
    const stats = save.trophyStats;
    const sRankCount = save.blades.filter((b) => b.rank === 'S').length;

    this.trophySummaryBar.innerHTML = `
      <div class="trophy-stat-box">
        <div class="stat-label">ACHIEVEMENTS</div>
        <div class="trophy-stat-num">${unlockedCount} / ${totalCount}</div>
      </div>
      <div class="trophy-stat-box">
        <div class="stat-label">BEST PERFECT STREAK</div>
        <div class="trophy-stat-num">${stats.bestPerfectStreak}x</div>
      </div>
      <div class="trophy-stat-box">
        <div class="stat-label">LEGENDARIES</div>
        <div class="trophy-stat-num">${stats.legendaryBladesCrafted}</div>
      </div>
      <div class="trophy-stat-box">
        <div class="stat-label">TIGHT-TIMING LEGENDS</div>
        <div class="trophy-stat-num">${stats.tightTimingLegendaries}</div>
      </div>
    `;

    // TAB 1: TOURNAMENT TROPHIES & ACHIEVEMENTS PLAQUES
    const tournGrid = document.getElementById('trophy-tournament-grid');
    if (tournGrid) {
      tournGrid.innerHTML = '';
      if (save.tournamentTrophies.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-msg';
        empty.style.gridColumn = '1 / -1';
        empty.textContent =
          'No Tournament Trophies claimed yet. Enter the Annual Grand Master Smith Tournament to win your first Chalice!';
        tournGrid.appendChild(empty);
      } else {
        for (const tr of save.tournamentTrophies) {
          const card = document.createElement('div');
          card.className = 'tournament-trophy-card';
          card.innerHTML = `
            <div style="font-family:'Spectral',serif;font-weight:700;font-size:15px;color:#ffe299;">🏆 ${tr.name}</div>
            <div style="font-size:12px;color:var(--text-dim);">Champion Blade: ${tr.finalWeaponName}</div>
            <div style="font-family:'Space Mono',monospace;font-size:11px;color:#ffd166;">FINAL SCORE: ${tr.bestScore.toLocaleString()}</div>
          `;
          tournGrid.appendChild(card);
        }
      }
    }

    this.trophyPlaquesGrid.innerHTML = '';
    const sortedAchievements = [...ACHIEVEMENTS].sort((a, b) => {
      const ua = save.unlockedAchievements[a.id] ? 1 : 0;
      const ub = save.unlockedAchievements[b.id] ? 1 : 0;
      return ub - ua;
    });
    for (const ach of sortedAchievements) {
      const unlockedAt = save.unlockedAchievements[ach.id];
      const unlocked = Boolean(unlockedAt);
      const card = document.createElement('div');
      card.className = `trophy-plaque tier-${ach.tier} ${unlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="trophy-plaque-head">
          <div class="trophy-emblem">${ach.icon}</div>
          <div>
            <div class="trophy-plaque-name">${ach.name}</div>
            <div class="trophy-plaque-tier">${ach.tier.toUpperCase()} PLAQUE &middot; ${ach.category.toUpperCase()}</div>
          </div>
        </div>
        <div class="trophy-plaque-desc">${ach.description}</div>
        <div class="trophy-plaque-foot">
          <span>${ach.requirementLabel.toUpperCase()}</span>
          <span>${unlocked ? '★ UNLOCKED' : `+${ach.rewardGold}G`}</span>
        </div>
      `;
      this.trophyPlaquesGrid.appendChild(card);
    }

    // TAB 2: ARTISAN GUESTBOOK (Signed Plaques, Rare Blueprints & Unique Forging Tools)
    this.renderGuestbook(save);

    // TAB 3: LEGENDARY WEAPONS VAULT
    this.trophyVaultGrid.innerHTML = '';
    const legendaries = save.blades.filter((b) => b.isLegendary);
    if (legendaries.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-msg';
      empty.textContent =
        'No Legendary Weapons vaulted yet. Complete Master Smith Contracts or Tier Finale levels (Lv 9, 18, 27, 36, 45, 55) under tight timing constraints to display them here.';
      this.trophyVaultGrid.appendChild(empty);
    } else {
      legendaries.forEach((b) => {
        const cfg = METALS[b.metalId] || METALS.iron;
        const isTight = isTightTimingConstraint(b.bpm ?? 0, b.windowScale);
        const wallIdx = save.blades.slice(0, 12).findIndex((wb) => wb.id === b.id);
        const card = document.createElement('div');
        card.className = `legendary-vault-card ${isTight ? 'tight' : ''}`;
        const windowTag =
          typeof b.windowScale === 'number'
            ? `${b.windowScale.toFixed(2)}× WINDOW`
            : 'MASTER TIMING';
        const bpmTag = b.bpm ? `${b.bpm} BPM` : `${cfg.bpm} BPM`;

        card.innerHTML = `
          <div class="apprentice-top">
            <div>
              <div class="apprentice-name" style="color:${cfg.accentHex}">★ ${b.bladeTitle}</div>
              <div class="apprentice-role">${cfg.name.toUpperCase()} &middot; ${b.contractId ? 'MASTER CONTRACT' : b.levelNumber ? 'LEVEL ' + b.levelNumber : 'LEGENDARY FORGE'}</div>
            </div>
            <span class="rank-pill rank-${b.rank}">${b.rank}</span>
          </div>
          <div class="contract-tags">
            <span class="cond-pill ${isTight ? 'exotic' : ''}">${bpmTag}</span>
            <span class="cond-pill ${isTight ? 'heat' : ''}">${windowTag}</span>
            <span class="cond-pill">${b.quality}% QUAL</span>
            <span class="cond-pill">${b.accuracy}% ACC</span>
            ${isTight ? '<span class="cond-pill exotic">TIGHT TIMING</span>' : ''}
          </div>
          <div class="apprentice-footer">
            <span>SCORE: ${b.score.toLocaleString()} &middot; ${b.maxCombo}x COMBO</span>
          </div>
        `;
        if (wallIdx >= 0) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'forge-btn compact';
          btn.textContent = 'INSPECT';
          btn.addEventListener('click', () => {
            this.closeModals();
            this.callbacks.onOpenWall();
            this.callbacks.onInspectBlade(wallIdx);
          });
          card.querySelector('.apprentice-footer')?.appendChild(btn);
        }
        this.trophyVaultGrid.appendChild(card);
      });
    }

    // TAB 3: MASTER LEDGER
    this.trophyStatsGrid.innerHTML = '';
    const ledgerItems: Array<{ label: string; value: string; sub: string }> = [
      { label: 'BLADES FORGED', value: String(stats.totalBladesForged), sub: 'Completed without shatter' },
      { label: 'S-RANK MASTERWORKS', value: String(sRankCount), sub: '92%+ Acc & 88%+ Quality' },
      { label: 'TOTAL PERFECT STRIKES', value: stats.totalPerfectHits.toLocaleString(), sub: 'Lifetime precision hits' },
      { label: 'BEST PERFECT STREAK', value: `${stats.bestPerfectStreak}x`, sub: 'Consecutive Perfect beats' },
      { label: 'MASTER CONTRACTS', value: `${save.completedContracts.length} / ${CONTRACTS.length}`, sub: 'Patron trials cleared' },
      { label: 'RIVALRY VICTORIES', value: `${save.completedRivalries.length} / ${RIVALRY_CONTESTS.length}`, sub: 'Timed duels won' },
      { label: 'GUILD UPGRADES', value: `${save.guildUpgrades.length} / ${GUILD_UPGRADES.length}`, sub: 'Upgrade Tree nodes unlocked' },
      { label: 'EARNED TITLES', value: String(save.earnedTitles.length), sub: `Active: ${save.activeTitle}` },
    ];
    for (const item of ledgerItems) {
      const box = document.createElement('div');
      box.className = 'trophy-stat-box';
      box.innerHTML = `
        <div class="stat-label">${item.label}</div>
        <div class="trophy-stat-num">${item.value}</div>
        <div class="acoustic-card-sub">${item.sub}</div>
      `;
      this.trophyStatsGrid.appendChild(box);
    }
  }

  private renderGuestbook(save: SaveData): void {
    // 1. Signed Master Smith Plaques
    this.guestbookPlaquesGrid.innerHTML = '';
    for (const visitor of TRAVELING_VISITORS) {
      const entry = save.guestbookEntries.find((e) => e.visitorId === visitor.id);
      const card = document.createElement('div');
      card.className = `guestbook-plaque ${entry ? 'signed' : 'locked'}`;
      if (entry) {
        card.style.borderLeftColor = entry.accentHex;
        card.innerHTML = `
          <div class="apprentice-top">
            <div>
              <div class="apprentice-name" style="color:${entry.accentHex}">${entry.crest} ${entry.visitorName}</div>
              <div class="apprentice-role">${entry.visitorTitle.toUpperCase()} &middot; ${entry.origin}</div>
            </div>
            <span class="rank-pill rank-S">SIGNED</span>
          </div>
          <div class="guestbook-quote">“${entry.plaqueQuote}”</div>
          <div class="guestbook-sig">${entry.signature}</div>
        `;
      } else {
        card.innerHTML = `
          <div class="apprentice-top">
            <div>
              <div class="apprentice-name" style="color:${visitor.accentHex}">${visitor.crest} ${visitor.name}</div>
              <div class="apprentice-role">${visitor.title.toUpperCase()} &middot; ${visitor.origin}</div>
            </div>
            <span class="rank-pill">UNSIGNED</span>
          </div>
          <div class="contract-desc">Win ${visitor.name}’s commission race (${visitor.rareWeaponName}) to earn their signed plaque, rare blueprint, and forging tool.</div>
          <div class="apprentice-footer"><span>${visitor.bpm} BPM &middot; ${METALS[visitor.metalId].name.toUpperCase()}</span></div>
        `;
        const summonBtn = document.createElement('button');
        summonBtn.type = 'button';
        summonBtn.className = 'forge-btn compact primary';
        summonBtn.textContent = 'SUMMON MASTER';
        summonBtn.addEventListener('click', () => {
          this.closeModals();
          this.callbacks.onSummonVisitor(visitor.id);
        });
        card.querySelector('.apprentice-footer')?.appendChild(summonBtn);
      }
      this.guestbookPlaquesGrid.appendChild(card);
    }

    // 2. Unlocked Rare Weapon Blueprints
    this.guestbookBlueprintsGrid.innerHTML = '';
    for (const bp of RARE_BLUEPRINTS) {
      const unlocked = save.unlockedBlueprints.includes(bp.id);
      const metal = METALS[bp.metalId];
      const card = document.createElement('div');
      card.className = `guestbook-tool-card ${unlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="apprentice-top">
          <div>
            <div class="apprentice-name" style="color:${bp.accentHex}">${unlocked ? '★ ' : ''}${bp.name}</div>
            <div class="apprentice-role">${bp.subtitle.toUpperCase()}</div>
          </div>
          <span class="rank-pill ${unlocked ? 'rank-S' : ''}">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
        </div>
        <div class="apprentice-perk">${bp.traitLabel} &middot; ${metal.name} (${bp.bpm} BPM)</div>
        <div class="apprentice-footer"><span>SILHOUETTE: ${bp.silhouette.toUpperCase()}</span></div>
      `;
      if (unlocked) {
        const forgeBtn = document.createElement('button');
        forgeBtn.type = 'button';
        forgeBtn.className = 'forge-btn compact primary';
        forgeBtn.textContent = 'FORGE BLUEPRINT';
        forgeBtn.addEventListener('click', () => {
          this.closeModals();
          this.callbacks.onForgeBlueprint(bp.id);
        });
        card.querySelector('.apprentice-footer')?.appendChild(forgeBtn);
      }
      this.guestbookBlueprintsGrid.appendChild(card);
    }

    // 3. Unique Forging Tools
    this.guestbookToolsGrid.innerHTML = '';
    for (const tool of FORGING_TOOLS) {
      const unlocked = save.unlockedTools.includes(tool.id);
      const equipped = save.equippedTool === tool.id;
      const card = document.createElement('div');
      card.className = `guestbook-tool-card ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="apprentice-top">
          <div>
            <div class="apprentice-name" style="color:${tool.accentHex}">${tool.icon} ${tool.name}</div>
            <div class="apprentice-role">${tool.slot.toUpperCase()} TOOL</div>
          </div>
          <span class="rank-pill ${equipped ? 'rank-S' : unlocked ? 'rank-A' : ''}">
            ${equipped ? 'EQUIPPED' : unlocked ? 'OWNED' : 'LOCKED'}
          </span>
        </div>
        <div class="contract-desc">${tool.description}</div>
        <div class="apprentice-perk">PERK: ${tool.perkLabel}</div>
        <div class="apprentice-footer"><span>${equipped ? 'ACTIVE IN WORKSHOP' : unlocked ? 'READY TO EQUIP' : 'WIN COMMISSION RACE'}</span></div>
      `;
      if (unlocked) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `forge-btn compact ${equipped ? '' : 'primary'}`;
        btn.textContent = equipped ? 'UNEQUIP' : 'EQUIP TOOL';
        btn.addEventListener('click', () => {
          this.callbacks.onEquipTool(equipped ? null : tool.id);
        });
        card.querySelector('.apprentice-footer')?.appendChild(btn);
      }
      this.guestbookToolsGrid.appendChild(card);
    }
  }

  renderAllModals(session: ActiveSessionConfig, save: SaveData): void {
    this.renderLevelsMap(session.levelNumber ?? save.unlockedLevel, save);
    this.renderContracts(save);
    this.renderApprenticesModal(save);
    this.renderTrophyRoom(save);
    this.renderMetalCards(session.metalId, save);
    this.renderLeaderboard(save);
  }

  renderApprenticesModal(save: SaveData): void {
    const bonuses = computeWorkshopTaskBonuses(save.apprenticeTasks, save.hiredApprentices);
    this.apprenticesStatusBar.innerHTML = `
      <span>FORGE GOLD: ${save.gold.toLocaleString()}</span>
      <span>BELLOWS: ${bonuses.bellowsWorkers.length} &middot; ORE BIN: ${bonuses.oreWorkers.length} &middot; QUENCH: ${bonuses.quenchWorkers.length}</span>
    `;

    // --- TAB 1: HIREABLE APPRENTICES & AUTOMATED TASK SELECTOR ---
    this.apprenticeGrid.innerHTML = '';
    for (const app of APPRENTICES) {
      const hired = save.hiredApprentices.includes(app.id);
      const currentTask: ApprenticeTask = hired ? save.apprenticeTasks[app.id] || 'rest' : 'rest';
      const activeTaskInfo = APPRENTICE_TASKS[currentTask];
      const isWorking = hired && currentTask !== 'rest';
      const canAfford = save.gold >= app.cost;

      const card = document.createElement('div');
      card.className = `apprentice-card ${isWorking ? 'assigned' : ''}`;
      card.innerHTML = `
        <div class="apprentice-top">
          <div>
            <div class="apprentice-name" style="color:${app.accentHex}">${app.name}</div>
            <div class="apprentice-role">${app.title.toUpperCase()} &middot; TIER ${app.tier}</div>
          </div>
          <span class="rank-pill ${isWorking ? 'rank-S' : hired ? 'rank-A' : ''}">
            ${isWorking ? activeTaskInfo.shortLabel.toUpperCase() : hired ? 'RESTING' : 'TIER ' + app.tier}
          </span>
        </div>
        <div class="contract-desc">${app.description}</div>
        <div class="apprentice-perk">${hired ? `ACTIVE TASK: ${activeTaskInfo.label} — ${activeTaskInfo.summary}` : app.perkSummary}</div>
      `;

      if (hired) {
        const selector = document.createElement('div');
        selector.className = 'task-selector';
        for (const taskId of APPRENTICE_TASK_ORDER) {
          const tInfo = APPRENTICE_TASKS[taskId];
          const tBtn = document.createElement('button');
          tBtn.type = 'button';
          tBtn.className = `task-btn ${currentTask === taskId ? 'active' : ''}`;
          tBtn.textContent = tInfo.shortLabel;
          tBtn.title = tInfo.summary;
          tBtn.addEventListener('click', () => this.callbacks.onAssignApprenticeTask(app.id, taskId));
          selector.appendChild(tBtn);
        }
        card.appendChild(selector);
      } else {
        const footer = document.createElement('div');
        footer.className = 'apprentice-footer';
        footer.innerHTML = `<span>HIRE COST: ${app.cost.toLocaleString()} GOLD</span>`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `forge-btn compact ${canAfford ? 'primary' : ''}`;
        btn.disabled = !canAfford;
        btn.textContent = canAfford ? `HIRE (${app.cost}G)` : `NEED ${app.cost}G`;
        btn.addEventListener('click', () => this.callbacks.onHireApprentice(app.id));
        footer.appendChild(btn);
        card.appendChild(footer);
      }

      this.apprenticeGrid.appendChild(card);
    }

    // --- TAB 2: APPRENTICE GUILD UPGRADE TREE ---
    this.renderGuildUpgradeTree(save);

    // --- TAB 3: MASTER APPRENTICE RIVALRY CONTESTS ---
    this.renderRivalriesTab(save);

    // --- TAB 3: ATMOSPHERIC LIGHTING, ACOUSTICS & WORKSHOP TITLES ---
    this.lightingGrid.innerHTML = '';
    for (const presetId of LIGHTING_PRESET_ORDER) {
      const info = LIGHTING_PRESETS[presetId];
      const active = save.lightingPreset === presetId;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `acoustic-card ${active ? 'active' : ''}`;
      card.innerHTML = `
        <div class="acoustic-card-title">
          <span style="color:${info.accentHex}">${info.name}</span>
          <span class="rank-pill ${active ? 'rank-S' : ''}">${active ? 'ACTIVE' : info.badgeText}</span>
        </div>
        <div class="acoustic-card-sub">${info.subtitle}</div>
      `;
      card.addEventListener('click', () => this.callbacks.onSelectLightingPreset(presetId));
      this.lightingGrid.appendChild(card);
    }

    this.acousticsGrid.innerHTML = '';
    for (const spaceId of WORKSHOP_SPACE_ORDER) {
      const info = WORKSHOP_SPACES[spaceId];
      const active = save.workshopSpace === spaceId;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `acoustic-card ${active ? 'active' : ''}`;
      card.innerHTML = `
        <div class="acoustic-card-title">
          <span>${info.name}</span>
          <span class="rank-pill ${active ? 'rank-S' : ''}">${active ? 'ACTIVE' : info.rt60.toFixed(1) + 's RT'}</span>
        </div>
        <div class="acoustic-card-sub">${info.subtitle}</div>
      `;
      card.addEventListener('click', () => this.callbacks.onSelectWorkshopSpace(spaceId));
      this.acousticsGrid.appendChild(card);
    }

    this.renderTitlesGrid(save);
  }

  private renderRivalriesTab(save: SaveData): void {
    const hired = save.hiredApprentices;
    if (this.selectedChampId && !hired.includes(this.selectedChampId)) {
      this.selectedChampId = hired[0] ?? null;
    } else if (!this.selectedChampId && hired.length > 0) {
      this.selectedChampId = hired[0];
    }
    if (
      this.selectedRivalId !== 'master' &&
      (!hired.includes(this.selectedRivalId) || this.selectedRivalId === this.selectedChampId)
    ) {
      const alt = hired.find((id) => id !== this.selectedChampId);
      this.selectedRivalId = alt ?? 'master';
    }

    // Matchup Bar
    this.rivalryMatchupBar.innerHTML = '';
    const champWrap = document.createElement('div');
    champWrap.className = 'matchup-slot';
    champWrap.innerHTML = `<span class="matchup-label">YOUR CHAMPION:</span>`;
    const champSelect = document.createElement('select');
    champSelect.className = 'matchup-select';
    if (hired.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'Master Smith (Guild Exhibition)';
      champSelect.appendChild(opt);
    } else {
      for (const id of hired) {
        const cfg = getApprenticeConfig(id);
        if (!cfg) continue;
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = `${cfg.name} (Tier ${cfg.tier})`;
        opt.selected = this.selectedChampId === id;
        champSelect.appendChild(opt);
      }
    }
    champSelect.addEventListener('change', () => {
      this.selectedChampId = (champSelect.value || null) as ApprenticeId | null;
      this.renderRivalriesTab(save);
    });
    champWrap.appendChild(champSelect);

    const rivalWrap = document.createElement('div');
    rivalWrap.className = 'matchup-slot';
    rivalWrap.innerHTML = `<span class="matchup-label">OPPONENT:</span>`;
    const rivalSelect = document.createElement('select');
    rivalSelect.className = 'matchup-select';
    const masterOpt = document.createElement('option');
    masterOpt.value = 'master';
    masterOpt.textContent = 'Rival Master Smith (Contest Boss)';
    masterOpt.selected = this.selectedRivalId === 'master';
    rivalSelect.appendChild(masterOpt);

    if (hired.length >= 2) {
      for (const id of hired) {
        if (id === this.selectedChampId) continue;
        const cfg = getApprenticeConfig(id);
        if (!cfg) continue;
        const opt = document.createElement('option');
        opt.value = id;
        opt.textContent = `Hired Rival: ${cfg.name}`;
        opt.selected = this.selectedRivalId === id;
        rivalSelect.appendChild(opt);
      }
    }
    rivalSelect.addEventListener('change', () => {
      this.selectedRivalId = rivalSelect.value as ApprenticeId | 'master';
      this.renderRivalriesTab(save);
    });
    rivalWrap.appendChild(rivalSelect);

    this.rivalryMatchupBar.appendChild(champWrap);
    this.rivalryMatchupBar.appendChild(rivalWrap);

    // Contest Cards
    this.rivalryGrid.innerHTML = '';
    for (const contest of RIVALRY_CONTESTS) {
      const cfg = METALS[contest.metalId];
      const won = save.completedRivalries.includes(contest.id);
      const perk = getTitlePerk(contest.rewardTitle);
      const rivalCfg =
        this.selectedRivalId !== 'master' ? getApprenticeConfig(this.selectedRivalId) : null;
      const opponentLabel = rivalCfg ? `${rivalCfg.name} (Apprentice Duel)` : contest.rivalName;

      const card = document.createElement('div');
      card.className = `rivalry-card ${won ? 'won' : ''}`;
      card.innerHTML = `
        <div class="apprentice-top">
          <div>
            <div class="apprentice-name" style="color:${cfg.accentHex}">${contest.title}</div>
            <div class="apprentice-role">${contest.durationSec}s TIMED DUEL &middot; ${contest.bpm} BPM &middot; VS ${opponentLabel.toUpperCase()}</div>
          </div>
          <span class="rank-pill ${won ? 'rank-S' : ''}">${won ? 'WON' : cfg.name.toUpperCase()}</span>
        </div>
        <div class="contract-desc">${contest.description}</div>
        <div class="apprentice-perk">★ TITLE: ${contest.rewardTitle} (${perk?.perkLabel || 'Legendary Prestige'})</div>
        <div class="apprentice-footer">
          <span>PRIZE: +${contest.rewardGold} GOLD</span>
        </div>
      `;

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = `forge-btn compact ${won ? '' : 'primary'}`;
      startBtn.textContent = won ? 'REMATCH' : 'START CONTEST';
      startBtn.addEventListener('click', () => {
        this.closeModals();
        this.callbacks.onStartRivalry(
          contest.id,
          this.selectedChampId,
          this.selectedRivalId === 'master' ? null : this.selectedRivalId
        );
      });
      card.querySelector('.apprentice-footer')?.appendChild(startBtn);
      this.rivalryGrid.appendChild(card);
    }
  }

  private renderTitlesGrid(save: SaveData): void {
    this.titlesGrid.innerHTML = '';
    const allTitles = Array.from(
      new Set([...save.earnedTitles, ...Object.keys(WORKSHOP_TITLE_PERKS)])
    );

    for (const title of allTitles) {
      const unlocked = save.earnedTitles.includes(title);
      const active = save.activeTitle === title;
      const perk = getTitlePerk(title);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = !unlocked;
      btn.className = `title-card ${active ? 'active' : ''}`;
      btn.innerHTML = `
        <div class="acoustic-card-title">
          <span>${perk?.isLegendary ? '★ ' : ''}${title}</span>
          <span class="rank-pill ${active ? 'rank-S' : unlocked ? 'rank-A' : ''}">
            ${active ? 'EQUIPPED' : unlocked ? 'EQUIP' : 'LOCKED'}
          </span>
        </div>
        <div class="acoustic-card-sub">
          ${perk ? `${perk.perkLabel} · Win ${perk.source}` : 'Earned Workshop Title'}
        </div>
      `;
      if (unlocked && !active) {
        btn.addEventListener('click', () => this.callbacks.onEquipTitle(title));
      }
      this.titlesGrid.appendChild(btn);
    }
  }

  renderLevelsMap(currentLevel: number, save: SaveData): void {
    const clearedCount = Object.keys(save.bestRankByLevel).length;
    this.levelsProgress.innerHTML = `
      <span>FORGED: ${clearedCount} / ${TOTAL_LEVELS} LEVELS</span>
      <span>UNLOCKED: LV ${save.unlockedLevel}</span>
    `;

    // Tier filter tabs
    const tabs: Array<{ id: 'all' | MetalId; label: string }> = [
      { id: 'all', label: `ALL (55)` },
      { id: 'iron', label: 'I · Iron' },
      { id: 'steel', label: 'II · Steel' },
      { id: 'damascus', label: 'III · Damascus' },
      { id: 'meteoric', label: 'IV · Meteoric' },
      { id: 'dragonsteel', label: 'V · Dragonsteel' },
      { id: 'mythic', label: 'VI · Star-Metal' },
    ];
    this.tierTabs.innerHTML = '';
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tier-tab ${this.activeTierFilter === t.id ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.activeTierFilter = t.id;
        this.renderLevelsMap(currentLevel, save);
      });
      this.tierTabs.appendChild(btn);
    }

    this.levelsGrid.innerHTML = '';
    const visibleLevels =
      this.activeTierFilter === 'all'
        ? LEVELS
        : LEVELS.filter((l) => l.metalId === this.activeTierFilter);

    for (const lv of visibleLevels) {
      const cfg = METALS[lv.metalId];
      const unlocked = lv.level <= save.unlockedLevel;
      const best = save.bestRankByLevel[lv.level];
      const card = document.createElement('button');
      card.type = 'button';
      card.disabled = !unlocked;
      card.className = `level-card ${lv.level === currentLevel ? 'current' : ''}`;
      card.innerHTML = `
        <div class="level-card-top">
          <span style="color:${cfg.accentHex}">LV ${lv.level}</span>
          ${
            best
              ? `<span class="rank-pill rank-${best}">${best}</span>`
              : unlocked
                ? `<span style="color:var(--gold)">READY</span>`
                : `<span>LOCKED</span>`
          }
        </div>
        <div class="level-card-name">${lv.name}</div>
        <div class="level-card-meta">
          <span>${cfg.name}</span>
          <span>${lv.bpm} BPM</span>
        </div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          this.closeModals();
          this.callbacks.onSelectLevel(lv.level);
        });
      }
      this.levelsGrid.appendChild(card);
    }
  }

  renderContracts(save: SaveData): void {
    this.contractsTitlesBar.innerHTML = `
      <span>ACTIVE TITLE: ${save.activeTitle.toUpperCase()}</span>
      <span>${save.completedContracts.length} / ${CONTRACTS.length} CONTRACTS COMPLETED</span>
    `;

    this.contractsList.innerHTML = '';
    for (const c of CONTRACTS) {
      const cfg = METALS[c.metalId];
      const completed = save.completedContracts.includes(c.id);
      const unlocked = save.unlockedLevel >= c.unlockLevel || completed;
      const card = document.createElement('div');
      card.className = `contract-card ${completed ? 'completed' : ''} ${!unlocked ? 'locked' : ''}`;

      card.innerHTML = `
        <div class="contract-top">
          <div>
            <div class="contract-title" style="color:${cfg.accentHex}">${c.title}</div>
            <div class="contract-patron">${c.patron} &middot; Forges: ${c.legendaryBlade}</div>
          </div>
          <span class="rank-pill ${completed ? 'rank-S' : ''}">${completed ? 'DONE' : unlocked ? 'OPEN' : 'LV ' + c.unlockLevel}</span>
        </div>
        <div class="contract-desc">${c.description}</div>
        <div class="contract-tags">
          <span class="cond-pill ${cfg.isExotic ? 'exotic' : ''}">${cfg.name.toUpperCase()}</span>
          <span class="cond-pill">${c.bpm} BPM</span>
          <span class="cond-pill">MIN ${c.minQuality}% QUAL</span>
          <span class="cond-pill">MIN ${c.minAccuracy}% ACC</span>
          ${c.heatManagement ? `<span class="cond-pill heat">HEAT CONTROL</span>` : ''}
        </div>
        <div class="contract-footer">
          <span>REWARD TITLE: ${c.rewardTitle.toUpperCase()}</span>
        </div>
      `;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = `forge-btn compact ${unlocked && !completed ? 'primary' : ''}`;
      actionBtn.disabled = !unlocked;
      actionBtn.textContent = !unlocked
        ? `UNLOCK LV ${c.unlockLevel}`
        : completed
          ? 'REFORGE'
          : 'ACCEPT';
      if (unlocked) {
        actionBtn.addEventListener('click', () => {
          this.closeModals();
          this.callbacks.onSelectContract(c.id);
        });
      }
      card.querySelector('.contract-footer')?.appendChild(actionBtn);
      this.contractsList.appendChild(card);
    }
  }

  renderMetalCards(selectedId: MetalId, save: SaveData): void {
    this.metalGrid.innerHTML = '';
    for (const id of METAL_ORDER) {
      const cfg = METALS[id];
      const best = save.bestRankByMetal[id];
      const isCelestial = id === 'celestial';
      const oreCount = save.celestialOreCount;
      const needsOre = isCelestial && oreCount <= 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `metal-card ${id === selectedId ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="metal-card-top">
          <span class="metal-card-name" style="color:${cfg.accentHex}">
            ${cfg.name}${cfg.isExotic ? `<span class="exotic-badge">${isCelestial ? `ORE: ${oreCount}` : 'EXOTIC'}</span>` : ''}
          </span>
          <span class="metal-card-bpm">${cfg.bpm} BPM</span>
        </div>
        <div class="metal-card-blade">${cfg.bladeTitle} &middot; <em>${cfg.trackTheme}</em></div>
        ${cfg.stellarTrait ? `<div class="apprentice-perk" style="margin:2px 0 6px">${cfg.stellarTrait}</div>` : ''}
        <div class="metal-card-meta">
          <span>${needsOre ? 'Harvest during Midnight Meteor Shower' : cfg.syncopationLabel}</span>
          <span class="rank-pill ${best ? 'rank-' + best : isCelestial ? 'rank-A' : ''}">${
            needsOre ? 'SUMMON SHOWER' : best ? 'BEST ' + best : cfg.difficulty
          }</span>
        </div>
      `;
      card.addEventListener('click', () => {
        this.closeModals();
        if (needsOre) {
          this.callbacks.onTriggerMeteorShower();
        } else {
          this.callbacks.onSelectMetal(id, true);
        }
      });
      this.metalGrid.appendChild(card);
    }
  }

  renderLeaderboard(save: SaveData): void {
    this.leaderboardTotal.textContent = save.totalAccuracyScore.toLocaleString();
    this.leaderboardList.innerHTML = '';

    if (save.leaderboard.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-msg';
      empty.textContent = 'Forge your first blade to record an Accuracy Score.';
      this.leaderboardList.appendChild(empty);
      return;
    }

    save.leaderboard.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'lb-row';
      row.innerHTML = `
        <span class="lb-idx">#${idx + 1}</span>
        <span class="lb-metal">${entry.metalName}</span>
        <span class="rank-pill rank-${entry.rank}">${entry.rank}</span>
        <span class="lb-acc">${entry.accuracy}% ACC</span>
        <span class="lb-score">${entry.score.toLocaleString()}</span>
      `;
      this.leaderboardList.appendChild(row);
    });
  }

  renderWallList(blades: ForgedBladeRecord[]): void {
    this.wallBladesCache = blades.slice(0, 12);
    this.wallList.innerHTML = '';
    this.wallEmpty.classList.toggle('hidden', this.wallBladesCache.length > 0);
    this.wallSubtitle.textContent =
      this.wallBladesCache.length > 0
        ? `${this.wallBladesCache.length} Masterpiece${this.wallBladesCache.length === 1 ? '' : 's'} Mounted · Click any blade to inspect or engrave`
        : 'Forge blades above threshold quality to hang them on your workshop wall';

    this.wallBladesCache.forEach((b, idx) => {
      const cfg = METALS[b.metalId] || METALS.iron;
      const hasRunes = Boolean(b.engraving && b.engraving.strokes.length > 0);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `wall-chip ${this.currentInspectIndex === idx ? 'active' : ''}`;
      chip.dataset.index = String(idx);
      chip.innerHTML = `
        <span class="rank-pill rank-${b.rank}">${b.rank}</span>
        <div class="wall-chip-info">
          <div class="wall-chip-name" style="color:${cfg.accentHex}">${b.isLegendary ? '★ ' : ''}${b.bladeTitle}${hasRunes ? ' ✦' : ''}</div>
          <div class="wall-chip-sub">${cfg.name} &middot; ${b.quality}% Q &middot; ${b.accuracy}% Acc</div>
        </div>
      `;
      chip.addEventListener('click', () => {
        this.callbacks.onInspectBlade(idx);
      });
      this.wallList.appendChild(chip);
    });
  }

  setInspectedBlade(index: number | null): void {
    this.currentInspectIndex = index;

    const chips = this.wallList.querySelectorAll<HTMLElement>('.wall-chip');
    chips.forEach((chip) => {
      chip.classList.toggle('active', index !== null && Number(chip.dataset.index) === index);
    });

    if (index === null || index < 0 || index >= this.wallBladesCache.length) {
      this.inspectCard.classList.add('hidden');
      return;
    }

    const rec = this.wallBladesCache[index];
    const cfg = METALS[rec.metalId] || METALS.iron;
    this.inspectRank.textContent = rec.rank;
    this.inspectRank.className = `inspect-rank rank-${rec.rank}`;
    this.inspectTitle.textContent = rec.bladeTitle;
    this.inspectTitle.style.color = cfg.accentHex;
    this.inspectMeta.textContent = `${cfg.name} · ${rec.levelNumber ? 'Level ' + rec.levelNumber : rec.contractId ? 'Legendary Contract' : rec.blueprintId ? 'Master Blueprint' : cfg.trackTheme}`;
    this.inspectFinish.textContent = getFinishTierLabel(
      rec.rank,
      rec.quality,
      rec.isLegendary,
      rec.gleamingFinish
    );

    const traitParts: string[] = [];
    if (rec.durability && rec.durability > 100) {
      traitParts.push(`DURABILITY ${rec.durability}`);
    }
    if (rec.gleamingFinish) {
      traitParts.push('★ GLEAMING FINISH');
    }
    if (rec.stellarTrait) {
      traitParts.push(`✦ ${rec.stellarTrait.toUpperCase()}`);
    }
    if (traitParts.length > 0) {
      this.inspectTrait.textContent = traitParts.join(' · ');
      this.inspectTrait.classList.remove('hidden');
    } else {
      this.inspectTrait.classList.add('hidden');
    }

    if (rec.engraving && rec.engraving.strokes.length > 0) {
      this.inspectRunes.textContent = `RUNES: ${getRuneSummaryLabel(rec.engraving).toUpperCase()}`;
      this.inspectRunes.classList.remove('hidden');
    } else {
      this.inspectRunes.classList.add('hidden');
    }

    this.inspectQuality.textContent = `${rec.quality}%`;
    this.inspectAccuracy.textContent = `${rec.accuracy}%`;
    this.inspectCombo.textContent = `${rec.maxCombo}x`;
    this.inspectScore.textContent = rec.score.toLocaleString();

    const multi = this.wallBladesCache.length > 1;
    this.inspectPrevBtn.disabled = !multi;
    this.inspectNextBtn.disabled = !multi;
    this.inspectCard.classList.remove('hidden');
  }

  updateHud(
    quality: number,
    minQuality: number,
    heat: number,
    heatManagement: boolean,
    score: number,
    combo: number,
    progress: number,
    surgeActive: boolean,
    nextAction: ActionType | null
  ): void {
    const q = Math.max(0, Math.min(100, Math.round(quality)));
    this.hudQualityVal.textContent = `${q}%`;
    this.hudQualityFill.style.width = `${q}%`;
    this.hudQualityFill.classList.toggle('danger', q < minQuality + 6);
    this.hudQualityFill.classList.toggle('radiant', q >= 86);

    if (heatManagement) {
      const h = Math.max(0, Math.min(100, Math.round(heat)));
      this.hudHeatVal.textContent = `${h}%`;
      this.hudHeatFill.style.width = `${h}%`;
      this.hudHeatFill.classList.toggle('cold', h < 38);
    }

    this.hudProgressFill.style.width = `${Math.max(0, Math.min(100, progress * 100))}%`;
    this.hudScore.textContent = score.toLocaleString();
    this.hudCombo.textContent = combo > 0 ? `${combo}x` : '0x';
    this.hudCombo.classList.toggle('surge', surgeActive);
    this.hudSurgeBanner.classList.toggle('hidden', !surgeActive);

    if (nextAction === 'swipe') {
      this.hudActionHint.textContent = this.isCoarsePointer
        ? 'SWIPE ACROSS BLADE TO DRAW'
        : 'DRAG / A-D TO DRAW METAL';
      this.hudActionHint.className = 'action-hint swipe';
    } else if (nextAction === 'hold') {
      this.hudActionHint.textContent = this.isCoarsePointer
        ? 'HOLD SCREEN TO QUENCH'
        : 'HOLD CLICK / SPACE TO QUENCH';
      this.hudActionHint.className = 'action-hint hold';
    } else if (nextAction === 'tap') {
      this.hudActionHint.textContent = this.isCoarsePointer
        ? 'TAP ON THE RING'
        : 'TAP / SPACE ON THE RING';
      this.hudActionHint.className = 'action-hint tap';
    } else {
      this.hudActionHint.textContent = '';
      this.hudActionHint.className = 'action-hint hidden';
    }
  }

  showJudgment(text: string, styleClass: string): void {
    this.judgmentEl.textContent = text;
    this.judgmentEl.className = `judgment-popup show ${styleClass}`;
    this.judgmentTimer = 0.65;
  }

  updateTimers(dt: number): void {
    if (this.judgmentTimer > 0) {
      this.judgmentTimer -= dt;
      if (this.judgmentTimer <= 0) {
        this.judgmentEl.classList.remove('show');
      }
    }
    if (this.bellowsPulseTimer > 0) {
      this.bellowsPulseTimer -= dt;
      if (this.bellowsPulseTimer <= 0) {
        this.hudAppBellows.classList.remove('pulse');
      }
    }
    if (this.orePulseTimer > 0) {
      this.orePulseTimer -= dt;
      if (this.orePulseTimer <= 0) {
        this.hudAppOre.classList.remove('pulse');
      }
    }
    if (this.quenchPulseTimer > 0) {
      this.quenchPulseTimer -= dt;
      if (this.quenchPulseTimer <= 0) {
        this.hudAppQuench.classList.remove('pulse');
      }
    }
    for (let i = this.activeCheers.length - 1; i >= 0; i--) {
      const c = this.activeCheers[i];
      if (c.delay > 0) {
        c.delay -= dt;
        if (c.delay <= 0) {
          c.el.classList.add('show');
        }
      }
      c.remaining -= dt;
      if (c.remaining <= 0.3 && c.el.classList.contains('show')) {
        c.el.classList.remove('show');
      }
      if (c.remaining <= 0) {
        c.el.remove();
        this.activeCheers.splice(i, 1);
      }
    }
    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer <= 0) {
        this.toastEl?.classList.remove('show');
      }
    }
    for (let i = this.activeAchievementToasts.length - 1; i >= 0; i--) {
      const t = this.activeAchievementToasts[i];
      if (t.delay > 0) {
        t.delay -= dt;
        if (t.delay <= 0) {
          t.el.classList.add('show');
        }
      }
      t.remaining -= dt;
      if (t.remaining <= 0.3 && t.el.classList.contains('show')) {
        t.el.classList.remove('show');
      }
      if (t.remaining <= 0) {
        t.el.remove();
        this.activeAchievementToasts.splice(i, 1);
      }
    }
  }

  showSummary(summary: TrackSummary): void {
    this.lastSummaryBladeId = summary.bladeRecord?.id;
    this.sumRank.textContent = summary.shattered ? 'X' : summary.rank;
    this.sumRank.className = `summary-rank rank-${summary.rank}`;

    if (summary.tournamentResult) {
      const tr = summary.tournamentResult;
      if (tr.champion) {
        this.sumTitle.textContent = 'GRAND MASTER CHAMPION!';
        this.sumSubtitle.textContent =
          `You defeated ${tr.rivalName} (${tr.playerScore.toLocaleString()} vs ${tr.rivalScore.toLocaleString()}) to win the Annual Grand Master Smith Tournament!`;
        this.sumHangBtn.classList.remove('hidden');
        this.sumEngraveBtn.classList.remove('hidden');
      } else if (tr.won) {
        this.sumTitle.textContent = `${tr.stageName.toUpperCase()} VICTORY!`;
        this.sumSubtitle.textContent =
          `You out-forged ${tr.rivalName} (${tr.playerScore.toLocaleString()} vs ${tr.rivalScore.toLocaleString()})! Advancing to ${tr.nextStageName || 'Next Stage'}.`;
        this.sumHangBtn.classList.remove('hidden');
        this.sumEngraveBtn.classList.remove('hidden');
      } else {
        this.sumTitle.textContent = `ELIMINATED IN ${tr.stageName.toUpperCase()}`;
        this.sumSubtitle.textContent = summary.shattered
          ? summary.failReason || `Your blade fractured during the ${tr.stageName}!`
          : `${tr.rivalName} (${tr.rivalScore.toLocaleString()}) edged past you (${tr.playerScore.toLocaleString()}).`;
        this.sumHangBtn.classList.toggle('hidden', summary.shattered);
        this.sumEngraveBtn.classList.toggle('hidden', summary.shattered);
      }
    } else if (summary.rivalryResult) {
      const rr = summary.rivalryResult;
      if (rr.isVisitorRace) {
        if (rr.won) {
          this.sumTitle.textContent = 'COMMISSION RACE VICTORY!';
          this.sumSubtitle.textContent =
            `${rr.rareWeaponName || summary.session.title} forged (${rr.playerScore.toLocaleString()} vs ${rr.rivalName} ${rr.rivalScore.toLocaleString()})` +
            (rr.visitorQuote ? ` — “${rr.visitorQuote}”` : '');
          this.sumHangBtn.classList.remove('hidden');
          this.sumEngraveBtn.classList.remove('hidden');
        } else {
          this.sumTitle.textContent = 'COMMISSION RACE DEFEAT';
          this.sumSubtitle.textContent = summary.shattered
            ? summary.failReason || `Blade failed before beating ${rr.rivalName}!`
            : `${rr.rivalName} (${rr.rivalScore.toLocaleString()}) outpaced you (${rr.playerScore.toLocaleString()})` +
              (rr.visitorQuote ? ` — “${rr.visitorQuote}”` : '');
          this.sumHangBtn.classList.toggle('hidden', summary.shattered);
          this.sumEngraveBtn.classList.toggle('hidden', summary.shattered);
        }
      } else if (rr.won) {
        this.sumTitle.textContent = 'RIVALRY VICTORY!';
        this.sumSubtitle.textContent = `${rr.championName} (${rr.playerScore.toLocaleString()}) defeated ${rr.rivalName} (${rr.rivalScore.toLocaleString()}) in ${rr.contestTitle}`;
        this.sumHangBtn.classList.remove('hidden');
        this.sumEngraveBtn.classList.remove('hidden');
      } else {
        this.sumTitle.textContent = 'RIVALRY DEFEAT';
        this.sumSubtitle.textContent = summary.shattered
          ? summary.failReason || `${rr.championName}'s blade shattered during the duel!`
          : `${rr.rivalName} (${rr.rivalScore.toLocaleString()}) edged out ${rr.championName} (${rr.playerScore.toLocaleString()}). Try again!`;
        this.sumHangBtn.classList.toggle('hidden', summary.shattered);
        this.sumEngraveBtn.classList.toggle('hidden', summary.shattered);
      }
    } else if (summary.shattered) {
      this.sumTitle.textContent =
        summary.session.mode === 'contract' ? 'CONTRACT FAILED' : 'BLADE SHATTERED';
      this.sumSubtitle.textContent =
        summary.failReason ||
        `${summary.session.title} fractured below ${summary.session.minQuality}% quality.`;
      this.sumHangBtn.classList.add('hidden');
      this.sumEngraveBtn.classList.add('hidden');
    } else {
      this.sumTitle.textContent = `${summary.session.title.toUpperCase()} FORGED`;
      this.sumSubtitle.textContent = `Mounted on your workshop wall · ${summary.perfects} Perfect, ${summary.goods} Good, ${summary.misses} Miss`;
      this.sumHangBtn.classList.remove('hidden');
      this.sumEngraveBtn.classList.remove('hidden');
    }

    const awards: string[] = [];
    if (summary.tournamentResult?.trophyAwarded) {
      awards.push(`🏆 ${summary.tournamentResult.trophyAwarded.name.toUpperCase()}`);
    }
    if (summary.goldEarned && summary.goldEarned > 0) awards.push(`+${summary.goldEarned} GOLD`);
    if (summary.oreBonusGold && summary.oreBonusGold > 0) {
      awards.push(`ORE SORT +${summary.oreBonusGold}G`);
    }
    if (summary.oreAccuracyBonus && summary.oreAccuracyBonus > 0) {
      awards.push(`ORE ACC +${summary.oreAccuracyBonus}%`);
    }
    if (summary.titleBonusGold && summary.titleBonusGold > 0) {
      awards.push(`TITLE PERK +${summary.titleBonusGold}G`);
    }
    if (summary.awardedTitle) awards.push(`★ TITLE: ${summary.awardedTitle.toUpperCase()}`);
    if (summary.gleamingFinish) {
      awards.push(`★ GLEAMING FINISH (+${summary.durabilityBonus ?? 15} DURABILITY)`);
    } else if (summary.durabilityBonus && summary.durabilityBonus > 0) {
      awards.push(`+${summary.durabilityBonus} DURABILITY`);
    }
    if (summary.stellarTrait) {
      awards.push(`✦ ${summary.stellarTrait.toUpperCase()}`);
    }
    if (summary.guestbookSignedBy) {
      awards.push(`✍ GUESTBOOK SIGNED BY ${summary.guestbookSignedBy.toUpperCase()}`);
    }
    if (summary.unlockedBlueprintName) {
      awards.push(`📜 BLUEPRINT: ${summary.unlockedBlueprintName.toUpperCase()}`);
    }
    if (summary.unlockedToolName) {
      awards.push(`⚒ TOOL: ${summary.unlockedToolName.toUpperCase()}`);
    }
    if (summary.unlockedNextLevel) awards.push(`LEVEL ${summary.unlockedNextLevel} UNLOCKED`);
    if (summary.newlyUnlockedAchievements && summary.newlyUnlockedAchievements.length > 0) {
      const names = summary.newlyUnlockedAchievements.map((a) => a.name.toUpperCase()).join(', ');
      awards.push(`🏆 TROPHY: ${names}`);
    }
    if (awards.length > 0) {
      this.sumAward.textContent = awards.join(' · ');
      this.sumAward.classList.remove('hidden');
    } else {
      this.sumAward.classList.add('hidden');
    }

    this.sumQuality.textContent = `${summary.quality}%`;
    this.sumAccuracy.textContent = `${summary.accuracy}%`;
    this.sumCombo.textContent = `${summary.maxCombo}x`;
    this.sumScore.textContent = summary.score.toLocaleString();

    if (summary.tournamentResult && summary.tournamentResult.won && !summary.tournamentResult.champion) {
      this.sumNextBtn.classList.remove('hidden');
      this.sumNextBtn.textContent = `NEXT: ${(summary.tournamentResult.nextStageName || 'STAGE').toUpperCase()}`;
    } else if (
      summary.session.mode === 'campaign' &&
      summary.session.levelNumber &&
      summary.session.levelNumber < TOTAL_LEVELS &&
      !summary.shattered
    ) {
      this.sumNextBtn.classList.remove('hidden');
      this.sumNextBtn.textContent = `NEXT: LV ${summary.session.levelNumber + 1}`;
    } else if (summary.session.mode === 'free') {
      const idx = METAL_ORDER.indexOf(summary.metalId);
      const hasNext = idx >= 0 && idx < METAL_ORDER.length - 1;
      this.sumNextBtn.classList.toggle('hidden', !hasNext);
      if (hasNext) {
        this.sumNextBtn.textContent = `NEXT: ${METALS[METAL_ORDER[idx + 1]].name.toUpperCase()}`;
      }
    } else {
      this.sumNextBtn.classList.add('hidden');
    }

    this.setScreen('gameover');
  }

  // ==================== MYTHIC RUNE ENCHANTING STATION ====================

  renderEnchantStation(
    save: SaveData,
    selectedBladeId: string | null,
    previewEnchantId: MythicEnchantmentId | null
  ): void {
    const essenceStrip = document.getElementById('enchant-essence-strip');
    const bladeRow = document.getElementById('enchant-blade-row');
    const enchantGrid = document.getElementById('enchant-grid');
    const boostSummary = document.getElementById('enchant-boost-summary');
    const subtitle = document.getElementById('enchant-subtitle');

    if (essenceStrip) {
      essenceStrip.innerHTML = '';
      for (const eid of METEOR_ESSENCE_ORDER) {
        const cfg = METEOR_ESSENCES[eid];
        const count = save.meteorEssences[eid] || 0;
        const chip = document.createElement('div');
        chip.className = 'essence-chip';
        chip.style.borderColor = count > 0 ? cfg.accentHex : 'rgba(255,255,255,0.12)';
        chip.innerHTML = `
          <div class="e-name" style="color:${cfg.accentHex}">${cfg.icon} ${cfg.shortName}</div>
          <div class="e-count" style="color:${count > 0 ? '#fff6e0' : 'var(--text-dim)'}">${count}</div>
        `;
        essenceStrip.appendChild(chip);
      }
    }

    const selectedBlade =
      save.blades.find((b) => b.id === selectedBladeId) || save.blades[0] || null;

    if (subtitle) {
      subtitle.textContent = selectedBlade
        ? `Imbuing ${selectedBlade.bladeTitle} (${selectedBlade.rank}-Rank) — Harvest Meteor Essences during Midnight Meteor Showers`
        : 'Forge at least one blade first, then harvest Meteor Essences during Midnight Meteor Showers to imbue elemental glows!';
    }

    if (bladeRow) {
      bladeRow.innerHTML = '';
      if (save.blades.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-msg';
        empty.textContent = 'No finished blades yet. Forge a weapon on the anvil first!';
        bladeRow.appendChild(empty);
      } else {
        for (const b of save.blades.slice(0, 12)) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `enchant-blade-pill ${selectedBlade?.id === b.id ? 'active' : ''}`;
          const ench = b.enchantment ? getEnchantmentConfig(b.enchantment) : null;
          btn.textContent = `${ench ? ench.icon + ' ' : ''}${b.bladeTitle} (${b.rank})`;
          btn.addEventListener('click', () => this.callbacks.onSelectEnchantBlade(b.id));
          bladeRow.appendChild(btn);
        }
      }
    }

    if (enchantGrid) {
      enchantGrid.innerHTML = '';
      for (const id of MYTHIC_ENCHANTMENT_ORDER) {
        const cfg = MYTHIC_ENCHANTMENTS[id];
        const ess = METEOR_ESSENCES[cfg.essenceId];
        const owned = save.meteorEssences[cfg.essenceId] || 0;
        const alreadyImbued = selectedBlade?.enchantment === id;
        const canAfford = Boolean(selectedBlade) && owned >= cfg.cost && !alreadyImbued;
        const isPreview = previewEnchantId === id || alreadyImbued;

        const card = document.createElement('div');
        card.className = `enchant-card ${isPreview ? 'active-enchant' : ''}`;
        card.style.borderColor = isPreview ? cfg.accentHex : 'rgba(255,255,255,0.14)';
        card.innerHTML = `
          <div class="enchant-card-head">
            <span class="enchant-card-title" style="color:${cfg.accentHex}">${cfg.icon} ${cfg.name}</span>
            <span class="enchant-card-boost">${cfg.elementLabel}</span>
          </div>
          <div class="enchant-card-boost">${cfg.boostSummary}</div>
          <div class="enchant-card-desc">${cfg.boostDetail}</div>
          <div class="enchant-card-foot">
            <span style="font-family:'Space Mono',monospace;font-size:11px;color:${owned >= cfg.cost ? '#a8f0c6' : '#ff9988'}">
              COST: ${cfg.cost} ${ess.shortName.toUpperCase()} (HAVE ${owned})
            </span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="forge-btn compact btn-prev">PREVIEW</button>
              <button type="button" class="forge-btn compact primary btn-imbue" ${canAfford ? '' : 'disabled'}>
                ${alreadyImbued ? 'IMBUED' : 'IMBUE'}
              </button>
            </div>
          </div>
        `;
        card.querySelector('.btn-prev')?.addEventListener('click', () => {
          this.callbacks.onPreviewEnchantment(id);
        });
        card.querySelector('.btn-imbue')?.addEventListener('click', () => {
          if (selectedBlade) this.callbacks.onImbueEnchantment(selectedBlade.id, id);
        });
        enchantGrid.appendChild(card);
      }
    }

    if (boostSummary) {
      const boosts = computeEnchantmentWorkshopBoosts(save.blades);
      const perfPct = Math.round((boosts.perfectWindowMult - 1) * 100);
      const quenchPct = Math.round(boosts.quenchSweetBonus * 100);
      boostSummary.innerHTML =
        `<strong>ACTIVE WORKSHOP PASSIVE BOOSTS (${boosts.totalEnchantedBlades} Enchanted Blades):</strong><br>` +
        `☀ Gold +${boosts.goldBonusPct}% · ❄ Quench Sweet Spot +${quenchPct}% · ⚡ Perfect Window +${perfPct}% · ✦ Score +${boosts.scoreBonusPct}%`;
    }
  }

  // ==================== HEIRLOOM GALLERY ROOM ====================

  private getHeirloomProvenance(rec: ForgedBladeRecord): string {
    if (rec.tournamentYear) return `GRAND MASTER TOURNAMENT · YEAR ${rec.tournamentYear}`;
    if (rec.metalId === 'celestial' || rec.forgedDuringMeteorShower) return 'MIDNIGHT METEOR SHOWER HEIRLOOM';
    if (rec.visitorId) return 'TRAVELING ARTISAN RACE HEIRLOOM';
    if (rec.blueprintId) return 'RARE ARTISAN BLUEPRINT HEIRLOOM';
    if (rec.contractId) return 'LEGENDARY PATRON CONTRACT';
    return 'MASTERWORK WORKSHOP HEIRLOOM';
  }

  renderHeirloomGallery(save: SaveData, inspectedPillar: number | null): void {
    this.lastGallerySave = save;
    this.lastGalleryInspected = inspectedPillar;
    if (inspectedPillar !== null) {
      this.galleryActivePillar = inspectedPillar;
    }

    const byId = new Map(save.blades.map((b) => [b.id, b]));
    const pillarLabels = ['PILLAR I', 'PILLAR II', 'PILLAR III', 'PILLAR IV'];

    // Eligible legendary weapons (prioritize meteor/artisan/tournament/legendary, fall back to S/A blades if none)
    const legendaryBlades = save.blades.filter(
      (b) =>
        b.isLegendary ||
        b.metalId === 'celestial' ||
        b.forgedDuringMeteorShower ||
        Boolean(b.visitorId) ||
        Boolean(b.tournamentYear) ||
        b.rank === 'S'
    );
    const eligible = legendaryBlades.length > 0 ? legendaryBlades : save.blades;

    const pillarBar = document.getElementById('gallery-pillar-bar');
    if (pillarBar) {
      pillarBar.innerHTML = '';
      for (let i = 0; i < 4; i++) {
        const bid = save.heirloomMounts[i];
        const rec = bid ? byId.get(bid) : null;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `gallery-pillar-btn ${inspectedPillar === i ? 'active' : ''}`;
        const ench = rec?.enchantment ? getEnchantmentConfig(rec.enchantment) : null;
        btn.innerHTML = `
          <span class="gallery-pillar-num">${pillarLabels[i]}${ench ? ` · ${ench.icon}` : ''}</span>
          <span class="gallery-pillar-name">${rec ? rec.bladeTitle : 'Empty Velvet Pillar — Click to Mount'}</span>
        `;
        btn.addEventListener('click', () => {
          this.galleryActivePillar = i;
          if (!rec) {
            this.galleryDrawerOpen = true;
          }
          this.callbacks.onInspectGalleryPillar(i);
        });
        pillarBar.appendChild(btn);
      }
    }

    const plaqueCard = document.getElementById('gallery-plaque-card');
    if (plaqueCard) {
      if (inspectedPillar === null) {
        plaqueCard.classList.add('hidden');
      } else {
        plaqueCard.classList.remove('hidden');
        const bid = save.heirloomMounts[inspectedPillar];
        const rec = bid ? byId.get(bid) : null;
        const provEl = document.getElementById('gallery-plaque-provenance');
        const rankEl = document.getElementById('gallery-plaque-rank');
        const titleEl = document.getElementById('gallery-plaque-title');
        const metaEl = document.getElementById('gallery-plaque-meta');
        const enchEl = document.getElementById('gallery-plaque-enchant');
        const traitEl = document.getElementById('gallery-plaque-trait');
        const qualEl = document.getElementById('gallery-plaque-quality');
        const accEl = document.getElementById('gallery-plaque-accuracy');
        const comboEl = document.getElementById('gallery-plaque-combo');
        const scoreEl = document.getElementById('gallery-plaque-score');
        const enchBtn = document.getElementById('btn-gallery-inspect-enchant');

        if (rec) {
          const metal = METALS[rec.metalId] || METALS.iron;
          if (provEl) provEl.textContent = `${pillarLabels[inspectedPillar]} · ${this.getHeirloomProvenance(rec)}`;
          if (rankEl) {
            rankEl.textContent = rec.rank;
            rankEl.className = `inspect-rank rank-${rec.rank}`;
          }
          if (titleEl) titleEl.textContent = rec.bladeTitle;
          if (metaEl) metaEl.textContent = `${metal.name} · ${metal.trackTheme}`;
          if (enchEl) {
            const eCfg = rec.enchantment ? getEnchantmentConfig(rec.enchantment) : null;
            if (eCfg) {
              enchEl.textContent = `${eCfg.icon} ${eCfg.name.toUpperCase()} · ${eCfg.elementLabel.toUpperCase()}`;
              enchEl.classList.remove('hidden');
            } else if (rec.engraving && rec.engraving.strokes.length > 0) {
              enchEl.textContent = `RUNES: ${getRuneSummaryLabel(rec.engraving).toUpperCase()}`;
              enchEl.classList.remove('hidden');
            } else {
              enchEl.classList.add('hidden');
            }
          }
          if (traitEl) {
            const parts: string[] = [];
            if (rec.durability) parts.push(`DURABILITY ${rec.durability}`);
            if (rec.gleamingFinish) parts.push('GLEAMING FINISH');
            if (rec.stellarTrait) parts.push(rec.stellarTrait);
            if (parts.length > 0) {
              traitEl.textContent = parts.join(' · ').toUpperCase();
              traitEl.classList.remove('hidden');
            } else {
              traitEl.classList.add('hidden');
            }
          }
          if (qualEl) qualEl.textContent = `${rec.quality}%`;
          if (accEl) accEl.textContent = `${rec.accuracy}%`;
          if (comboEl) comboEl.textContent = `${rec.maxCombo}x`;
          if (scoreEl) scoreEl.textContent = rec.score.toLocaleString();
          if (enchBtn) enchBtn.classList.remove('hidden');
        } else {
          if (provEl) provEl.textContent = `${pillarLabels[inspectedPillar]} · VACANT VELVET PILLAR`;
          if (rankEl) {
            rankEl.textContent = '—';
            rankEl.className = 'inspect-rank';
          }
          if (titleEl) titleEl.textContent = 'No Heirloom Mounted';
          if (metaEl) metaEl.textContent = 'Forge legendary weapons in Meteor Showers, Artisan Races, or Tournaments to mount here.';
          if (enchEl) enchEl.classList.add('hidden');
          if (traitEl) traitEl.classList.add('hidden');
          if (qualEl) qualEl.textContent = '—';
          if (accEl) accEl.textContent = '—';
          if (comboEl) comboEl.textContent = '—';
          if (scoreEl) scoreEl.textContent = '—';
          if (enchBtn) enchBtn.classList.add('hidden');
        }
      }
    }

    const drawer = document.getElementById('gallery-mount-drawer');
    const drawerTitle = document.getElementById('gallery-drawer-title');
    const mountList = document.getElementById('gallery-mount-list');
    if (drawer && mountList) {
      drawer.classList.toggle('hidden', !this.galleryDrawerOpen);
      if (this.galleryDrawerOpen) {
        if (drawerTitle) {
          drawerTitle.textContent = `MOUNT LEGENDARY WEAPON ON ${pillarLabels[this.galleryActivePillar]}`;
        }
        mountList.innerHTML = '';

        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'forge-btn compact';
        clearBtn.textContent = 'CLEAR PILLAR';
        clearBtn.addEventListener('click', () => {
          this.callbacks.onMountHeirloom(this.galleryActivePillar, null);
        });
        mountList.appendChild(clearBtn);

        if (eligible.length === 0) {
          const msg = document.createElement('span');
          msg.className = 'empty-msg';
          msg.textContent = 'Forge a weapon first to mount it on this velvet pillar!';
          mountList.appendChild(msg);
        } else {
          for (const b of eligible.slice(0, 12)) {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isMountedHere = save.heirloomMounts[this.galleryActivePillar] === b.id;
            btn.className = `enchant-blade-pill ${isMountedHere ? 'active' : ''}`;
            const ench = b.enchantment ? getEnchantmentConfig(b.enchantment) : null;
            btn.textContent = `${ench ? ench.icon + ' ' : ''}${b.bladeTitle} (${b.rank} · ${b.quality}%)`;
            btn.addEventListener('click', () => {
              this.galleryDrawerOpen = false;
              this.callbacks.onMountHeirloom(this.galleryActivePillar, b.id);
            });
            mountList.appendChild(btn);
          }
        }
      }
    }
  }

  // ==================== ANNUAL GRAND MASTER SMITH TOURNAMENT ====================

  openTournamentModal(bracket: TournamentRuntimeState, save: SaveData): void {
    this.closeModals();
    this.renderTournamentModal(bracket, save);
    this.tournamentModal.classList.remove('hidden');
  }

  renderTournamentModal(bracket: TournamentRuntimeState, save: SaveData): void {
    const titleEl = document.getElementById('tournament-modal-title');
    const stageCard = document.getElementById('tournament-stage-card');
    const bracketEl = document.getElementById('tournament-bracket');
    const startBtn = document.getElementById('btn-tournament-start') as HTMLButtonElement | null;
    const resetBtn = document.getElementById('btn-tournament-reset') as HTMLButtonElement | null;

    if (titleEl) {
      titleEl.textContent = `GRAND MASTER SMITH TOURNAMENT · ${formatTournamentYear(bracket.year).toUpperCase()}`;
    }

    const stage = getTournamentStageConfig(bracket.stageIndex);

    if (stageCard) {
      if (bracket.champion) {
        stageCard.innerHTML = `
          <div style="font-family:'Spectral',serif;font-weight:700;font-size:18px;color:#ffe299;">
            🏆 REIGNING GRAND MASTER CHAMPION (${save.tournamentWins}x WINNER)
          </div>
          <div style="font-size:13px;color:var(--text);">
            You conquered every challenger in ${formatTournamentYear(bracket.year)} with ${bracket.totalTournamentScore.toLocaleString()} total tournament score!
          </div>
          <div style="font-family:'Space Mono',monospace;font-size:11px;color:#ffd166;">
            TROPHY AWARDED TO YOUR WORKSHOP SHELF &amp; TROPHY ROOM · READY FOR NEXT YEAR'S TOURNAMENT
          </div>
        `;
      } else if (bracket.eliminated) {
        stageCard.innerHTML = `
          <div style="font-family:'Spectral',serif;font-weight:700;font-size:17px;color:#ff9b85;">
            ELIMINATED IN ${stage.stageName.toUpperCase()}
          </div>
          <div style="font-size:13px;color:var(--text-dim);">
            ${stage.rivalName} advanced past you in the ${stage.stageName}. Reset the bracket to challenge the Annual Tournament anew!
          </div>
        `;
      } else {
        const metal = METALS[stage.metalId];
        stageCard.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <span style="font-family:'Space Mono',monospace;font-size:11px;color:#ffd166;letter-spacing:0.08em;">
              STAGE ${bracket.stageIndex + 1} OF 3 · ${stage.stageName.toUpperCase()}
            </span>
            <span style="font-family:'Space Mono',monospace;font-size:11px;color:${stage.rivalAccentHex};">
              ${stage.durationSec}s TIMED SHOWDOWN · ${stage.bpm} BPM
            </span>
          </div>
          <div style="font-family:'Spectral',serif;font-weight:700;font-size:18px;color:#fff6e2;">
            ${stage.rivalCrest} Challenger: ${stage.rivalName} — <span style="color:${stage.rivalAccentHex}">${stage.rivalTitle}</span>
          </div>
          <div style="font-size:12px;color:var(--text-dim);font-style:italic;">“${stage.rivalTaunt}”</div>
          <div style="font-family:'Space Mono',monospace;font-size:11px;color:#ffd98a;margin-top:2px;">
            WEAPON: ${stage.weaponName.toUpperCase()} (${metal.name.toUpperCase()}) · STAGE PRIZE: +${stage.stageRewardGold} GOLD
            ${bracket.stageIndex === 2 ? ' · 🏆 GRAND MASTER TROPHY &amp; TITLE' : ''}
          </div>
        `;
      }
    }

    if (bracketEl) {
      bracketEl.innerHTML = '';
      const roundTitles = ['QUARTERFINALS', 'SEMIFINALS', 'GRAND FINAL'];
      for (let r = 0; r < 3; r++) {
        const col = document.createElement('div');
        col.className = 'bracket-col';
        const head = document.createElement('div');
        head.className = 'bracket-col-title';
        head.textContent = roundTitles[r];
        col.appendChild(head);

        const matches = bracket.matches.filter((m) => m.round === r);
        for (const m of matches) {
          const card = document.createElement('div');
          card.className = `bracket-match ${m.isPlayerMatch ? 'player-match' : ''}`;
          card.innerHTML = `
            <div class="bracket-slot ${m.winner === m.slotA ? 'winner' : ''}">
              <span>${m.slotA}</span>
              <span>${m.winner === m.slotA ? '★' : ''}</span>
            </div>
            <div class="bracket-slot ${m.winner === m.slotB ? 'winner' : ''}">
              <span>${m.slotB}</span>
              <span>${m.winner === m.slotB ? '★' : ''}</span>
            </div>
          `;
          col.appendChild(card);
        }
        bracketEl.appendChild(col);
      }
    }

    if (startBtn && resetBtn) {
      if (bracket.champion || bracket.eliminated) {
        startBtn.classList.add('hidden');
        resetBtn.classList.remove('hidden');
        resetBtn.textContent = bracket.champion
          ? `START ${formatTournamentYear(save.tournamentWins + 1).toUpperCase()} TOURNAMENT`
          : 'RETRY TOURNAMENT';
      } else {
        startBtn.classList.remove('hidden');
        startBtn.textContent = `ENTER ${TOURNAMENT_STAGES[bracket.stageIndex].stageName.toUpperCase()}`;
        resetBtn.classList.toggle('hidden', bracket.completedStages === 0);
      }
    }
  }
}
