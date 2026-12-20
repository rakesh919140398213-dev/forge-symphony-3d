export type MetalId =
  | 'iron'
  | 'steel'
  | 'damascus'
  | 'meteoric'
  | 'celestial'
  | 'dragonsteel'
  | 'mythic';

export type BladeSilhouette =
  | 'dirk'
  | 'arming'
  | 'sabre'
  | 'falchion'
  | 'odachi'
  | 'claymore'
  | 'greatsword';

export type ActionType = 'tap' | 'swipe' | 'hold';
export type Judgment = 'PERFECT' | 'GOOD' | 'MISS';
export type BladeRank = 'S' | 'A' | 'B' | 'C' | 'SHATTERED';
export type GameScreen = 'title' | 'playing' | 'wall' | 'engrave' | 'enchant' | 'gallery' | 'gameover';
export type PlayMode =
  | 'campaign'
  | 'contract'
  | 'free'
  | 'rivalry'
  | 'commission_race'
  | 'blueprint'
  | 'tournament';
export type VisitorId = 'kora' | 'solarius' | 'veyra' | 'morvath';

export type MeteorEssenceId = 'starfire' | 'frostveil' | 'stormcore' | 'voidshadow';
export type MythicEnchantmentId =
  | 'solar_flare'
  | 'glacial_aegis'
  | 'tempest_arc'
  | 'void_eclipse';

export type TournamentStageIndex = 0 | 1 | 2;

export interface TournamentBracketMatch {
  id: string;
  round: TournamentStageIndex;
  slotA: string;
  slotB: string;
  winner: string | null;
  isPlayerMatch: boolean;
}

export interface TournamentTrophyRecord {
  id: string;
  year: number;
  name: string;
  finalWeaponName: string;
  bestScore: number;
  awardedAt: number;
}

export interface TournamentRuntimeState {
  active: boolean;
  year: number;
  stageIndex: TournamentStageIndex;
  completedStages: number;
  eliminated: boolean;
  champion: boolean;
  totalTournamentScore: number;
  crowdEnergy: number;
  matches: TournamentBracketMatch[];
}

export type ForgingToolId =
  | 'etched_hammer'
  | 'rune_tongs'
  | 'starlight_bellows'
  | 'abyssal_mallet';

export type RareBlueprintId =
  | 'bp_dune_twinblade'
  | 'bp_solaris_flamberge'
  | 'bp_astrolabe_estoc'
  | 'bp_abyssal_leviathan';

export type QuenchOutcome = 'perfect' | 'too_hot' | 'too_cold' | 'standard';

export interface QuenchGaugeState {
  visible: boolean;
  active: boolean;
  /** Current blade temperature normalized 0..1 (0 = 350°C cold, 1 = 1050°C white-hot) */
  tempNormalized: number;
  /** Display temperature in Celsius */
  tempCelsius: number;
  /** Sweet spot lower bound (0..1) */
  sweetMin: number;
  /** Sweet spot upper bound (0..1) */
  sweetMax: number;
  /** Whether current temp is inside the thermal sweet spot */
  inSweetSpot: boolean;
  /** Whether needle is closely approaching the thermal sweet spot */
  approachingSweetSpot?: boolean;
  /** Last quench outcome for feedback badge */
  lastOutcome: QuenchOutcome | null;
}

export interface MeteorShowerState {
  active: boolean;
  /** Seconds remaining in the current shower */
  timeRemaining: number;
  /** Whether a fallen meteorite shard is currently ready to harvest */
  shardAvailable: boolean;
  /** Total celestial meteorite ore in player's inventory */
  oreCount: number;
  /** Featured Meteor Essence falling during the active shower */
  featuredEssence: MeteorEssenceId;
}

export interface GuestbookEntry {
  visitorId: VisitorId;
  visitorName: string;
  visitorTitle: string;
  origin: string;
  crest: string;
  accentHex: string;
  plaqueQuote: string;
  signature: string;
  weaponForged: string;
  signedAt: number;
}

export type WorkshopSpaceId = 'cozy_hearth' | 'stone_hall' | 'grand_cathedral';
export type LightingPresetId = 'midnight' | 'midday' | 'twilight';

export type RuneStyleId = 'ember' | 'frost' | 'astral' | 'wyrm' | 'aegis';
export type RunePresetId =
  | 'elder_futhark'
  | 'celestial_sigils'
  | 'dragon_script'
  | 'oath_inlay'
  | 'custom';

export interface RuneEngravingData {
  style: RuneStyleId;
  preset: RunePresetId;
  /** Freehand or preset strokes in normalized blade fuller UV coords (u: 0..1, v: 0..1) */
  strokes: Array<Array<[number, number]>>;
}

export type ApprenticeRole = 'bellows' | 'quench';
export type ApprenticeTask = 'bellows' | 'ore_sorting' | 'quench' | 'rest';
export type ApprenticeId = 'toren' | 'bram' | 'sera' | 'kaelen';
export type RivalryContestId =
  | 'anvil_supremacy'
  | 'ember_crucible'
  | 'starforged_tournament';

export interface ApprenticeConfig {
  id: ApprenticeId;
  name: string;
  title: string;
  role: ApprenticeRole;
  tier: 1 | 2;
  cost: number;
  tunicColor: number;
  apronColor: number;
  accentHex: string;
  description: string;
  perkSummary: string;
  /** Bellows: fraction of heat decay reduced (0..1) */
  heatDecayReduction?: number;
  /** Bellows: passive heat restored per second when below threshold */
  heatRegenPerSec?: number;
  /** Bellows: heat threshold below which regen activates */
  heatRegenThreshold?: number;
  /** Bellows: fraction of miss heat penalty reduced */
  missPenaltyReduction?: number;
  /** Quench: multiplier on hold engage window (> 1.0 is more forgiving) */
  quenchWindowBonus?: number;
  /** Quench: speed multiplier on quench hold fill */
  quenchSpeedBonus?: number;
  /** Quench: minimum hold progress to still succeed on early release */
  quenchReleaseFloor?: number;
  /** Quench: number of missed quench holds auto-saved per track */
  quenchAutoSaves?: number;
  /** Quench: bonus quality on successful quench */
  quenchQualityBonus?: number;
}

export interface RivalryContestConfig {
  id: RivalryContestId;
  title: string;
  subtitle: string;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  durationSec: number;
  trackMeasures: number;
  approachTime: number;
  windowScale: number;
  complexity: number;
  rivalName: string;
  rivalTitle: string;
  rivalTunicColor: number;
  rivalAccentHex: string;
  /** Simulated rival score gain per second during the timed contest */
  rivalPointsPerSec: number;
  rewardTitle: string;
  rewardGold: number;
  description: string;
}

export interface WorkshopTitlePerk {
  title: string;
  perkLabel: string;
  goldBonusPct: number;
  scoreBonusPct: number;
  isLegendary: boolean;
  source: string;
}

export interface RivalryRuntimeState {
  contestId: RivalryContestId | VisitorId;
  contestTitle: string;
  championName: string;
  championId: ApprenticeId | null;
  rivalName: string;
  rivalId: ApprenticeId | null;
  playerScore: number;
  rivalScore: number;
  timeRemaining: number;
  durationSec: number;
  isVisitorRace?: boolean;
  isTournament?: boolean;
  visitorCrest?: string;
  visitorAccentHex?: string;
  minQuality?: number;
  minAccuracy?: number;
  playerQuality?: number;
  playerAccuracy?: number;
}

export interface AcousticProfileSummary {
  workshopSpace: WorkshopSpaceId;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  weaponAcousticLabel: string;
  materialAcousticLabel: string;
  effectiveRt60: number;
  echoDelayMs: number;
  pitchMult: number;
}

export type ForgeSpiritBuffType = 'double_accuracy' | 'instant_cool';

export interface ForgeSpiritRuntimeState {
  /** Whether an unchanneled 3D spirit is currently manifested near the anvil */
  manifested: boolean;
  /** Buff type offered by the currently manifested spirit */
  manifestedBuff: ForgeSpiritBuffType | null;
  /** Seconds remaining before the manifested spirit fades if unchanneled */
  manifestTimeRemaining: number;
  /** Currently active buff granted by a channeled spirit */
  activeBuff: ForgeSpiritBuffType | null;
  /** Remaining duration (seconds) of the active spirit buff */
  buffTimeRemaining: number;
  /** Total duration (seconds) of the active spirit buff (for HUD progress bar) */
  buffDuration: number;
}

export type CelestialSpiritBuffType =
  | 'cosmic_precision'
  | 'celestial_temper'
  | 'starlight_tempo';

export interface CelestialSpiritRuntimeState {
  /** Whether a Celestial Forge Spirit is currently manifested during a Midnight Meteor Shower */
  manifested: boolean;
  /** Evocative name of the manifested Celestial Forge Spirit */
  spiritName: string;
  /** Cosmic buff offered by the manifested Celestial Spirit */
  manifestedBuff: CelestialSpiritBuffType | null;
  /** Seconds remaining before the manifested Celestial Spirit departs */
  manifestTimeRemaining: number;
  /** Currently active cosmic buff granted by a channeled Celestial Spirit */
  activeBuff: CelestialSpiritBuffType | null;
  /** Human-readable label for the active cosmic buff */
  activeBuffLabel: string;
  /** Remaining duration (seconds) of the active cosmic buff */
  buffTimeRemaining: number;
  /** Total duration (seconds) of the active cosmic buff */
  buffDuration: number;
  /** Whether the cosmic buff was channeled in the workshop and is primed for the next forging run */
  primedForNextRun: boolean;
  /** Total number of Celestial Forge Spirits channeled */
  channeledCount: number;
}

export type GuildUpgradeBranch = 'masterclass' | 'quenching' | 'workshop';

export type GuildUpgradeId =
  | 'mc_1'
  | 'mc_2'
  | 'mc_3'
  | 'qu_1'
  | 'qu_2'
  | 'qu_3'
  | 'ws_1'
  | 'ws_2'
  | 'ws_3';

export interface GuildUpgradeConfig {
  id: GuildUpgradeId;
  branch: GuildUpgradeBranch;
  tier: 1 | 2 | 3;
  name: string;
  cost: number;
  requires?: GuildUpgradeId;
  accentHex: string;
  summary: string;
  detail: string;
}

export interface ApprenticeCheerMessage {
  apprenticeId: ApprenticeId;
  name: string;
  title: string;
  accentHex: string;
  line: string;
  contextLabel: string;
}

export interface MetalConfig {
  id: MetalId;
  name: string;
  subtitle: string;
  bladeTitle: string;
  trackTheme: string;
  bpm: number;
  approachTime: number;
  difficulty: string;
  syncopationLabel: string;
  unlockLevel: number;
  tierIndex: number;
  baseColor: number;
  emissiveHot: number;
  emissiveSurge: number;
  sparkRgb: [number, number, number];
  hazeRgb: [number, number, number];
  bladeMetalness: number;
  bladeRoughness: number;
  iridescence: number;
  textureKind: 'steel' | 'damascus' | 'meteoric' | 'dragonsteel';
  baseMeshId: 'iron' | 'steel' | 'damascus' | 'mythic';
  scaleHz: number[];
  rootHz: number;
  trackMeasures: number;
  accentHex: string;
  isExotic?: boolean;
  /** Optional stellar trait label for celestial meteorite blades */
  stellarTrait?: string;
}

export interface LevelConfig {
  level: number;
  name: string;
  tierName: string;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  approachTime: number;
  trackMeasures: number;
  /** Multiplier on timing windows (1.05 at Lv1 down to 0.68 at Lv55) */
  windowScale: number;
  /** Complexity 0..1 controlling syncopation, rapid taps, and multi-actions */
  complexity: number;
  minQuality: number;
  heatDecayPerSec: number;
}

export interface ContractConfig {
  id: string;
  title: string;
  patron: string;
  legendaryBlade: string;
  rewardTitle: string;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  approachTime: number;
  trackMeasures: number;
  windowScale: number;
  complexity: number;
  minQuality: number;
  minAccuracy: number;
  heatManagement: boolean;
  heatDecayPerSec: number;
  heatMissPenalty: number;
  unlockLevel: number;
  description: string;
}

export interface ActiveSessionConfig {
  mode: PlayMode;
  levelNumber?: number;
  contractId?: string;
  rivalryContestId?: RivalryContestId;
  rivalryChampionId?: ApprenticeId | null;
  rivalryChampionName?: string;
  rivalryRivalId?: ApprenticeId | null;
  rivalryRivalName?: string;
  rivalryDurationSec?: number;
  rivalryPointsPerSec?: number;
  rivalryRewardGold?: number;
  visitorId?: VisitorId;
  visitorName?: string;
  visitorTitle?: string;
  visitorCrest?: string;
  visitorAccentHex?: string;
  blueprintId?: RareBlueprintId;
  tournamentStageIndex?: TournamentStageIndex;
  tournamentYear?: number;
  title: string;
  subtitle: string;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  approachTime: number;
  trackMeasures: number;
  windowScale: number;
  complexity: number;
  minQuality: number;
  minAccuracy: number;
  heatManagement: boolean;
  heatDecayPerSec: number;
  heatMissPenalty: number;
  isLegendary: boolean;
  rewardTitle?: string;
}

export interface NoteEvent {
  id: number;
  type: ActionType;
  /** Target hit time in seconds from track start */
  time: number;
  /** Duration in seconds for swipe or hold notes (0 for tap) */
  duration: number;
  /** Normalized position along the blade X axis (-0.38 to +0.18) */
  xPos: number;
  /** End X position for swipe notes */
  endXPos: number;
  /** Runtime state */
  state: 'pending' | 'active' | 'hit' | 'missed';
  /** Progress 0..1 for active swipe/hold */
  holdProgress: number;
  /** Whether player started holding/swiping this note */
  engaged: boolean;
  judgment?: Judgment;
}

export type AchievementId =
  | 'first_blade'
  | 'flawless_rank_s'
  | 'perfect_streak_12'
  | 'perfect_streak_25'
  | 'tight_tempo_legend'
  | 'flawless_legend'
  | 'master_contract_clear'
  | 'three_contracts'
  | 'rivalry_victor'
  | 'guild_upgrade_first'
  | 'legendary_workshop_perk'
  | 'guild_grandmaster'
  | 'rune_artisan';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'legendary';
export type AchievementCategory = 'forging' | 'timing' | 'contracts' | 'guild';

export interface AchievementConfig {
  id: AchievementId;
  name: string;
  tier: AchievementTier;
  category: AchievementCategory;
  icon: string;
  description: string;
  requirementLabel: string;
  rewardGold: number;
}

export interface TrophyStats {
  totalBladesForged: number;
  totalPerfectHits: number;
  bestPerfectStreak: number;
  legendaryBladesCrafted: number;
  tightTimingLegendaries: number;
}

export interface ForgedBladeRecord {
  id: string;
  metalId: MetalId;
  bladeTitle: string;
  silhouette?: BladeSilhouette;
  rank: BladeRank;
  quality: number;
  accuracy: number;
  score: number;
  maxCombo: number;
  timestamp: number;
  levelNumber?: number;
  contractId?: string;
  visitorId?: VisitorId;
  blueprintId?: RareBlueprintId;
  isLegendary?: boolean;
  bpm?: number;
  windowScale?: number;
  engraving?: RuneEngravingData;
  /** Mythic elemental enchantment imbued via Meteor Essences */
  enchantment?: MythicEnchantmentId;
  /** Whether this blade was forged during a Midnight Meteor Shower */
  forgedDuringMeteorShower?: boolean;
  /** Annual Grand Master Smith Tournament year if forged in the tournament */
  tournamentYear?: number;
  /** Bonus durability earned via thermal sweet-spot quenching (base 100 + bonus) */
  durability?: number;
  /** Whether the blade earned a Gleaming Finish from perfect thermal quenching */
  gleamingFinish?: boolean;
  /** Unique stellar weapon property for Celestial Meteorite blades */
  stellarTrait?: string;
}

export interface LeaderboardEntry {
  id: string;
  metalId: MetalId;
  metalName: string;
  rank: BladeRank;
  score: number;
  accuracy: number;
  quality: number;
  maxCombo: number;
  timestamp: number;
}

export interface SaveData {
  schemaVersion: number;
  blades: ForgedBladeRecord[];
  leaderboard: LeaderboardEntry[];
  totalAccuracyScore: number;
  bestRankByMetal: Partial<Record<MetalId, BladeRank>>;
  unlockedLevel: number;
  bestRankByLevel: Record<number, BladeRank>;
  completedContracts: string[];
  completedRivalries: RivalryContestId[];
  completedVisitorRaces: VisitorId[];
  earnedTitles: string[];
  activeTitle: string;
  muted: boolean;
  gold: number;
  hiredApprentices: ApprenticeId[];
  assignedBellows: ApprenticeId | null;
  assignedQuench: ApprenticeId | null;
  apprenticeTasks: Partial<Record<ApprenticeId, ApprenticeTask>>;
  guildUpgrades: GuildUpgradeId[];
  unlockedAchievements: Partial<Record<AchievementId, number>>;
  trophyStats: TrophyStats;
  workshopSpace: WorkshopSpaceId;
  lightingPreset: LightingPresetId;
  /** Harvested Celestial Meteorite Ore from Midnight Meteor Showers */
  celestialOreCount: number;
  /** Harvested rare Meteor Essences for Mythic Rune Enchanting */
  meteorEssences: Record<MeteorEssenceId, number>;
  /** 4 velvet-lined display pillars in the Heirloom Gallery (bladeRecord IDs or null) */
  heirloomMounts: Array<string | null>;
  /** Earned Annual Grand Master Smith Tournament Trophies */
  tournamentTrophies: TournamentTrophyRecord[];
  /** Number of Grand Master Smith Tournament championships won */
  tournamentWins: number;
  /** Signed plaques left by visiting master smiths in the Artisan Guestbook */
  guestbookEntries: GuestbookEntry[];
  /** Rare weapon blueprints gifted after commission race victories */
  unlockedBlueprints: RareBlueprintId[];
  /** Unique forging tools gifted by visiting master smiths */
  unlockedTools: ForgingToolId[];
  /** Currently equipped unique forging tool */
  equippedTool: ForgingToolId | null;
}

export interface TrackSummary {
  session: ActiveSessionConfig;
  metalId: MetalId;
  rank: BladeRank;
  shattered: boolean;
  failReason?: string;
  quality: number;
  accuracy: number;
  score: number;
  maxCombo: number;
  perfects: number;
  goods: number;
  misses: number;
  unlockedNextLevel?: number;
  awardedTitle?: string;
  contractCompleted?: boolean;
  bladeRecord?: ForgedBladeRecord;
  goldEarned?: number;
  oreBonusGold?: number;
  oreAccuracyBonus?: number;
  titleBonusGold?: number;
  perfectQuenches?: number;
  durabilityBonus?: number;
  gleamingFinish?: boolean;
  stellarTrait?: string;
  unlockedBlueprintName?: string;
  unlockedToolName?: string;
  guestbookSignedBy?: string;
  newlyUnlockedAchievements?: AchievementConfig[];
  tournamentResult?: {
    stageIndex: TournamentStageIndex;
    stageName: string;
    won: boolean;
    champion: boolean;
    rivalName: string;
    playerScore: number;
    rivalScore: number;
    nextStageName?: string;
    trophyAwarded?: TournamentTrophyRecord;
  };
  rivalryResult?: {
    won: boolean;
    contestTitle: string;
    championName: string;
    rivalName: string;
    playerScore: number;
    rivalScore: number;
    isVisitorRace?: boolean;
    visitorQuote?: string;
    rareWeaponName?: string;
  };
}

export interface GameStateSnapshot {
  screen: GameScreen;
  mode: PlayMode;
  levelNumber: number;
  unlockedLevel: number;
  contractId: string | null;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  score: number;
  lives: number;
  quality: number;
  heat: number;
  heatManagement: boolean;
  accuracy: number;
  combo: number;
  maxCombo: number;
  perfectStreak: number;
  forgeSurge: boolean;
  songTime: number;
  songDuration: number;
  shattered: boolean;
  player: {
    x: number;
    y: number;
    z: number;
  };
  activeNotes: number;
  wallBladeCount: number;
  completedContracts: number;
  completedRivalries: number;
  completedVisitorRaces: number;
  activeVisitor: VisitorId | null;
  inspectedBladeIndex: number | null;
  inspectedGalleryPillar: number | null;
  workshopSpace: WorkshopSpaceId;
  lightingPreset: LightingPresetId;
  acoustics: AcousticProfileSummary;
  gold: number;
  activeTitle: string;
  assignedBellows: ApprenticeId | null;
  assignedQuench: ApprenticeId | null;
  apprenticeTasks: Partial<Record<ApprenticeId, ApprenticeTask>>;
  guildUpgrades: GuildUpgradeId[];
  unlockedAchievements: AchievementId[];
  trophyStats: TrophyStats;
  engravingBladeId: string | null;
  enchantingBladeId: string | null;
  meteorEssences: Record<MeteorEssenceId, number>;
  heirloomMounts: Array<string | null>;
  tournament: TournamentRuntimeState | null;
  tournamentWins: number;
  tournamentTrophiesCount: number;
  rivalry: RivalryRuntimeState | null;
  spirit: ForgeSpiritRuntimeState;
  celestialSpirit: CelestialSpiritRuntimeState;
  meteorShower: MeteorShowerState;
  quenchGauge: QuenchGaugeState;
  guestbookCount: number;
  unlockedBlueprints: RareBlueprintId[];
  unlockedTools: ForgingToolId[];
  equippedTool: ForgingToolId | null;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startTrack(metalId?: MetalId): void;
  startLevel(levelNumber: number): void;
  startContract(contractId: string): void;
  startRivalry(
    contestId: RivalryContestId,
    championId?: ApprenticeId | null,
    rivalId?: ApprenticeId | null
  ): void;
  summonVisitor(visitorId?: VisitorId): VisitorId;
  startVisitorRace(visitorId?: VisitorId): boolean;
  triggerQuenchPreview(heatRatio?: number): void;
  triggerMeteorShower(): void;
  harvestMeteoriteOre(): boolean;
  openEnchant(bladeId?: string): void;
  imbueEnchantment(bladeId: string, enchantmentId: MythicEnchantmentId): boolean;
  openGallery(): void;
  mountHeirloom(pillarIndex: number, bladeId: string | null): boolean;
  inspectGalleryPillar(pillarIndex: number | null): void;
  openTournament(): void;
  startTournamentStage(): boolean;
  openGuestbook(): void;
  equipForgingTool(toolId: ForgingToolId | null): boolean;
  forgeBlueprint(blueprintId: RareBlueprintId): boolean;
  hitActiveNote(): boolean;
  openWall(): void;
  openTrophyRoom(): void;
  openGuild(tab?: 'tasks' | 'upgrades' | 'rivalries' | 'ambiance'): void;
  inspectBlade(index: number | null): void;
  returnToTitle(): void;
  setWorkshopSpace(space: WorkshopSpaceId): void;
  setLightingPreset(preset: LightingPresetId): void;
  equipTitle(title: string): void;
  openEngrave(bladeId?: string): void;
  applyRunePreset(preset: RunePresetId, style?: RuneStyleId): void;
  hireApprentice(id: ApprenticeId): boolean;
  assignApprentice(id: ApprenticeId | null, role: ApprenticeRole): void;
  assignApprenticeTask(id: ApprenticeId, task: ApprenticeTask): void;
  purchaseGuildUpgrade(id: GuildUpgradeId): boolean;
  manifestSpirit(buff?: ForgeSpiritBuffType): boolean;
  channelSpirit(): boolean;
  spawnCelestialSpirit(buff?: CelestialSpiritBuffType): boolean;
  channelCelestialSpirit(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
    pillowfort?: {
      storage?: {
        get<T = unknown>(key: string, defaultValue?: T): Promise<T | null>;
        set<T>(key: string, value: T): Promise<T>;
        delete(key: string): Promise<void>;
        clear(): Promise<void>;
        keys(): Promise<string[]>;
        onAutoSave(
          callback: (reason: string) => Record<string, unknown> | unknown | void,
          options?: { intervalMs?: number; key?: string }
        ): () => void;
      };
      gamepad?: {
        setControls(config: unknown): void;
      };
    };
  }
}
