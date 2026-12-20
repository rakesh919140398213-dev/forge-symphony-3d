import type {
  ApprenticeCheerMessage,
  ApprenticeConfig,
  ApprenticeId,
  ApprenticeTask,
  GuildUpgradeBranch,
  GuildUpgradeConfig,
  GuildUpgradeId,
  LightingPresetId,
  RivalryContestConfig,
  RivalryContestId,
  WorkshopSpaceId,
  WorkshopTitlePerk,
} from './types';
import { VISITOR_TITLE_PERKS } from './visitors';

export interface WorkshopSpaceInfo {
  id: WorkshopSpaceId;
  name: string;
  shortName: string;
  subtitle: string;
  rt60: number;
  wetMix: number;
  dampHz: number;
  earlyDelaysMs: number[];
  fogDensity: number;
}

export const WORKSHOP_SPACE_ORDER: WorkshopSpaceId[] = [
  'cozy_hearth',
  'stone_hall',
  'grand_cathedral',
];

export const WORKSHOP_SPACES: Record<WorkshopSpaceId, WorkshopSpaceInfo> = {
  cozy_hearth: {
    id: 'cozy_hearth',
    name: 'Cozy Hearth',
    shortName: 'Hearth',
    subtitle: 'Intimate timber smithy · Tight warm reflections',
    rt60: 0.58,
    wetMix: 0.24,
    dampHz: 2500,
    earlyDelaysMs: [11, 21, 34, 49],
    fogDensity: 0.115,
  },
  stone_hall: {
    id: 'stone_hall',
    name: 'Stone Hall',
    shortName: 'Stone Hall',
    subtitle: 'Vaulted guild forge · Crisp stone chamber echo',
    rt60: 1.42,
    wetMix: 0.36,
    dampHz: 4200,
    earlyDelaysMs: [23, 46, 72, 106],
    fogDensity: 0.10,
  },
  grand_cathedral: {
    id: 'grand_cathedral',
    name: 'Grand Cathedral Forge',
    shortName: 'Cathedral',
    subtitle: 'Cavernous vaulted ironworks · Lush resonant tail',
    rt60: 2.65,
    wetMix: 0.48,
    dampHz: 6200,
    earlyDelaysMs: [36, 69, 112, 168],
    fogDensity: 0.088,
  },
};

export interface LightingPresetInfo {
  id: LightingPresetId;
  name: string;
  shortName: string;
  subtitle: string;
  accentHex: string;
  badgeText: string;
}

export const LIGHTING_PRESET_ORDER: LightingPresetId[] = [
  'midnight',
  'midday',
  'twilight',
];

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetInfo> = {
  midnight: {
    id: 'midnight',
    name: 'Midnight Torchlight',
    shortName: 'Midnight',
    subtitle: 'Deep night ambiance · Flickering hearth & wall torches · Rich amber shadows',
    accentHex: '#ff9642',
    badgeText: 'TORCH',
  },
  midday: {
    id: 'midday',
    name: 'Blazing Midday Sun',
    shortName: 'Midday',
    subtitle: 'Golden-white sunlight streaming across the anvil · Crisp daylight shadows',
    accentHex: '#ffe082',
    badgeText: 'SUNLIT',
  },
  twilight: {
    id: 'twilight',
    name: 'Mystical Twilight',
    shortName: 'Twilight',
    subtitle: 'Indigo dusk sky · Arcane cyan-magenta rim highlights on metal & runes',
    accentHex: '#b388ff',
    badgeText: 'ARCANE',
  },
};

export interface ApprenticeTaskInfo {
  id: ApprenticeTask;
  label: string;
  shortLabel: string;
  summary: string;
  accentHex: string;
}

export const APPRENTICE_TASK_ORDER: ApprenticeTask[] = [
  'bellows',
  'ore_sorting',
  'quench',
  'rest',
];

export const APPRENTICE_TASKS: Record<ApprenticeTask, ApprenticeTaskInfo> = {
  bellows: {
    id: 'bellows',
    label: 'Pump Bellows',
    shortLabel: 'Bellows',
    summary: 'Maintains optimal forge heat & slows heat decay during songs',
    accentHex: '#ff9642',
  },
  ore_sorting: {
    id: 'ore_sorting',
    label: 'Sort Ores',
    shortLabel: 'Sort Ores',
    summary: 'Generates bonus Forge Gold & exotic ore accuracy bonuses after tracks',
    accentHex: '#ffd166',
  },
  quench: {
    id: 'quench',
    label: 'Quench & Cool',
    shortLabel: 'Quench',
    summary: 'Assists quench hold notes & prevents overheating on high-tempo contracts',
    accentHex: '#58d8ff',
  },
  rest: {
    id: 'rest',
    label: 'Rest',
    shortLabel: 'Rest',
    summary: 'Off-duty in the guild quarters',
    accentHex: '#9a8c82',
  },
};

export const APPRENTICES: ApprenticeConfig[] = [
  {
    id: 'toren',
    name: 'Toren',
    title: 'Bellows Boy',
    role: 'bellows',
    tier: 1,
    cost: 250,
    tunicColor: 0x5c3e2a,
    apronColor: 0x2e1c12,
    accentHex: '#ff9642',
    description:
      'Stands by the hearth pumping the leather bellows in steady rhythm, or lends a keen hand sorting ingots.',
    perkSummary: 'Tier 1 · Bellows Specialty (-35% Heat Decay) · Can be assigned any workshop task',
    heatDecayReduction: 0.35,
    heatRegenPerSec: 1.6,
    heatRegenThreshold: 78,
    missPenaltyReduction: 0.12,
  },
  {
    id: 'bram',
    name: 'Bram Ironlung',
    title: 'Master Bellows Keeper',
    role: 'bellows',
    tier: 2,
    cost: 900,
    tunicColor: 0x7a2b1c,
    apronColor: 0x1e1410,
    accentHex: '#ff5d38',
    description:
      'Veteran furnace tender who drives roaring white-hot drafts and spots rare star-iron veins in raw ore.',
    perkSummary: 'Tier 2 · Bellows Master (-65% Heat Decay) · Strong bonus on any assigned task',
    heatDecayReduction: 0.65,
    heatRegenPerSec: 3.4,
    heatRegenThreshold: 88,
    missPenaltyReduction: 0.35,
  },
  {
    id: 'sera',
    name: 'Sera',
    title: 'Quench Attendant',
    role: 'quench',
    tier: 1,
    cost: 300,
    tunicColor: 0x294a63,
    apronColor: 0x1d1a18,
    accentHex: '#5cd8ff',
    description:
      'Prepares the oil-and-brine trough, guides blade plunges, and prevents high-tempo overheat.',
    perkSummary: 'Tier 1 · Quench Specialty (+22% Window & Overheat Guard) · Flexible task assignment',
    quenchWindowBonus: 1.22,
    quenchSpeedBonus: 1.20,
    quenchReleaseFloor: 0.50,
    quenchAutoSaves: 0,
    quenchQualityBonus: 1.2,
  },
  {
    id: 'kaelen',
    name: 'Kaelen Frosthand',
    title: 'Master Temperer',
    role: 'quench',
    tier: 2,
    cost: 1000,
    tunicColor: 0x3b356e,
    apronColor: 0x1a1724,
    accentHex: '#b388ff',
    description:
      'Alchemical temper specialist who catches botched quenches mid-plunge and refines exotic ore alloys.',
    perkSummary: 'Tier 2 · Quench Master (Auto-Save Quench & Overheat Guard) · Elite task yields',
    quenchWindowBonus: 1.40,
    quenchSpeedBonus: 1.32,
    quenchReleaseFloor: 0.42,
    quenchAutoSaves: 1,
    quenchQualityBonus: 2.5,
  },
];

export interface WorkshopTaskBonuses {
  bellowsWorkers: ApprenticeConfig[];
  oreWorkers: ApprenticeConfig[];
  quenchWorkers: ApprenticeConfig[];
  // Bellows aggregates
  heatDecayReduction: number;
  heatRegenPerSec: number;
  heatRegenThreshold: number;
  missPenaltyReduction: number;
  // Ore sorting aggregates
  oreBonusGold: number;
  oreAccuracyBonus: number;
  oreExoticBonusGold: number;
  // Quench & cool aggregates
  quenchWindowBonus: number;
  quenchSpeedBonus: number;
  quenchReleaseFloor: number;
  quenchAutoSaves: number;
  quenchQualityBonus: number;
  preventsOverheat: boolean;
}

export function computeWorkshopTaskBonuses(
  tasks: Partial<Record<ApprenticeId, ApprenticeTask>>,
  hired: ApprenticeId[]
): WorkshopTaskBonuses {
  const bellowsWorkers: ApprenticeConfig[] = [];
  const oreWorkers: ApprenticeConfig[] = [];
  const quenchWorkers: ApprenticeConfig[] = [];

  for (const id of hired) {
    const cfg = getApprenticeConfig(id);
    if (!cfg) continue;
    const t = tasks[id] || 'rest';
    if (t === 'bellows') bellowsWorkers.push(cfg);
    else if (t === 'ore_sorting') oreWorkers.push(cfg);
    else if (t === 'quench') quenchWorkers.push(cfg);
  }

  // Bellows bonuses (specialty apprentices get full stats; cross-trained apprentices get solid base stats)
  let heatDecayReduction = 0;
  let heatRegenPerSec = 0;
  let heatRegenThreshold = 0;
  let missPenaltyReduction = 0;
  for (const w of bellowsWorkers) {
    const decay = w.heatDecayReduction ?? (w.tier === 2 ? 0.45 : 0.25);
    const regen = w.heatRegenPerSec ?? (w.tier === 2 ? 2.4 : 1.2);
    const thresh = w.heatRegenThreshold ?? (w.tier === 2 ? 84 : 74);
    const missRed = w.missPenaltyReduction ?? (w.tier === 2 ? 0.22 : 0.10);
    heatDecayReduction = Math.min(0.82, heatDecayReduction + decay * (heatDecayReduction > 0 ? 0.45 : 1));
    heatRegenPerSec = Math.min(5.5, heatRegenPerSec + regen * (heatRegenPerSec > 0 ? 0.55 : 1));
    heatRegenThreshold = Math.max(heatRegenThreshold, thresh);
    missPenaltyReduction = Math.min(0.60, missPenaltyReduction + missRed * (missPenaltyReduction > 0 ? 0.5 : 1));
  }

  // Ore sorting bonuses
  let oreBonusGold = 0;
  let oreAccuracyBonus = 0;
  let oreExoticBonusGold = 0;
  for (const w of oreWorkers) {
    oreBonusGold += w.tier === 2 ? 120 : 65;
    oreAccuracyBonus += w.tier === 2 ? 3 : 2;
    oreExoticBonusGold += w.tier === 2 ? 85 : 40;
  }
  oreAccuracyBonus = Math.min(6, oreAccuracyBonus);

  // Quench & Cool bonuses
  let quenchWindowBonus = 1.0;
  let quenchSpeedBonus = 1.0;
  let quenchReleaseFloor = 0.68;
  let quenchAutoSaves = 0;
  let quenchQualityBonus = 0;
  for (const w of quenchWorkers) {
    const win = w.quenchWindowBonus ?? (w.tier === 2 ? 1.28 : 1.15);
    const spd = w.quenchSpeedBonus ?? (w.tier === 2 ? 1.22 : 1.12);
    const flr = w.quenchReleaseFloor ?? (w.tier === 2 ? 0.48 : 0.56);
    const saves = w.quenchAutoSaves ?? (w.tier === 2 ? 1 : 0);
    const qBonus = w.quenchQualityBonus ?? (w.tier === 2 ? 1.8 : 0.9);
    quenchWindowBonus = Math.min(1.65, Math.max(quenchWindowBonus, win) + (quenchWindowBonus > 1 ? (win - 1) * 0.35 : 0));
    quenchSpeedBonus = Math.min(1.55, Math.max(quenchSpeedBonus, spd) + (quenchSpeedBonus > 1 ? (spd - 1) * 0.35 : 0));
    quenchReleaseFloor = Math.min(quenchReleaseFloor, flr);
    quenchAutoSaves = Math.min(2, quenchAutoSaves + saves);
    quenchQualityBonus = Math.min(4.5, quenchQualityBonus + qBonus);
  }

  return {
    bellowsWorkers,
    oreWorkers,
    quenchWorkers,
    heatDecayReduction,
    heatRegenPerSec,
    heatRegenThreshold,
    missPenaltyReduction,
    oreBonusGold,
    oreAccuracyBonus,
    oreExoticBonusGold,
    quenchWindowBonus,
    quenchSpeedBonus,
    quenchReleaseFloor,
    quenchAutoSaves,
    quenchQualityBonus,
    preventsOverheat: quenchWorkers.length > 0,
  };
}

export const RIVALRY_CONTESTS: RivalryContestConfig[] = [
  {
    id: 'anvil_supremacy',
    title: 'Anvil Supremacy Trial',
    subtitle: '24s Timed Steel Duel · High-Tempo Hammering',
    metalId: 'steel',
    silhouette: 'sabre',
    bpm: 108,
    durationSec: 24,
    trackMeasures: 12,
    approachTime: 1.18,
    windowScale: 0.92,
    complexity: 0.45,
    rivalName: 'Ironclad Vance',
    rivalTitle: 'Guild Ironwright',
    rivalTunicColor: 0x6e3a24,
    rivalAccentHex: '#ff9642',
    rivalPointsPerSec: 360,
    rewardTitle: 'Grand Anvil Sovereign',
    rewardGold: 320,
    description:
      'Out-forge your rival in a 24-second steel blitz. Hold your combo to surge ahead before the bell tolls.',
  },
  {
    id: 'ember_crucible',
    title: 'Ember-Heart Crucible',
    subtitle: '28s Timed Damascus Showdown · Heat & Rhythm',
    metalId: 'damascus',
    silhouette: 'falchion',
    bpm: 122,
    durationSec: 28,
    trackMeasures: 15,
    approachTime: 1.10,
    windowScale: 0.84,
    complexity: 0.68,
    rivalName: 'Cinder-Queen Mira',
    rivalTitle: 'Hearth Duelist',
    rivalTunicColor: 0x8a2630,
    rivalAccentHex: '#ff5d47',
    rivalPointsPerSec: 520,
    rewardTitle: 'Ember-Hearted Maestro',
    rewardGold: 520,
    description:
      'Fold Damascus steel under fierce rival pressure. Maintain heat and nail draw-strokes to claim the Ember title.',
  },
  {
    id: 'starforged_tournament',
    title: 'Starforged Grand Tournament',
    subtitle: '30s Mythic Meteoric Duel · Legendary Prestige',
    metalId: 'meteoric',
    silhouette: 'greatsword',
    bpm: 134,
    durationSec: 30,
    trackMeasures: 18,
    approachTime: 1.04,
    windowScale: 0.78,
    complexity: 0.84,
    rivalName: 'Astral Smith Orin',
    rivalTitle: 'Star-Metal Champion',
    rivalTunicColor: 0x412d78,
    rivalAccentHex: '#c699ff',
    rivalPointsPerSec: 680,
    rewardTitle: 'Starforged Virtuoso',
    rewardGold: 850,
    description:
      'The pinnacle workshop rivalry. Forge cosmic meteoric alloy against an elite rival to earn the Starforged mantle.',
  },
];

export const WORKSHOP_TITLE_PERKS: Record<string, WorkshopTitlePerk> = {
  'Grand Anvil Sovereign': {
    title: 'Grand Anvil Sovereign',
    perkLabel: '+15% Forge Gold on all blades',
    goldBonusPct: 15,
    scoreBonusPct: 0,
    isLegendary: true,
    source: 'Anvil Supremacy Trial',
  },
  'Ember-Hearted Maestro': {
    title: 'Ember-Hearted Maestro',
    perkLabel: '+10% Forge Gold · +8% Score',
    goldBonusPct: 10,
    scoreBonusPct: 8,
    isLegendary: true,
    source: 'Ember-Heart Crucible',
  },
  'Starforged Virtuoso': {
    title: 'Starforged Virtuoso',
    perkLabel: '+20% Forge Gold · +10% Score',
    goldBonusPct: 20,
    scoreBonusPct: 10,
    isLegendary: true,
    source: 'Starforged Grand Tournament',
  },
  'Realm Grand Master': {
    title: 'Realm Grand Master',
    perkLabel: '+25% Forge Gold · +15% Score',
    goldBonusPct: 25,
    scoreBonusPct: 15,
    isLegendary: true,
    source: 'Annual Grand Master Smith Tournament',
  },
  ...VISITOR_TITLE_PERKS,
};

export function getRivalryContest(id: RivalryContestId): RivalryContestConfig | undefined {
  return RIVALRY_CONTESTS.find((c) => c.id === id);
}

export function getTitlePerk(title: string): WorkshopTitlePerk | null {
  return WORKSHOP_TITLE_PERKS[title] || null;
}

export function getApprenticeConfig(id: ApprenticeId | null | undefined): ApprenticeConfig | null {
  if (!id) return null;
  return APPRENTICES.find((a) => a.id === id) || null;
}

// ==================== APPRENTICE GUILD UPGRADE TREE ====================

export interface GuildBranchInfo {
  id: GuildUpgradeBranch;
  title: string;
  subtitle: string;
  accentHex: string;
}

export const GUILD_BRANCHES: GuildBranchInfo[] = [
  {
    id: 'masterclass',
    title: 'Masterclass Techniques',
    subtitle: 'Timing precision & combo mastery',
    accentHex: '#ffd166',
  },
  {
    id: 'quenching',
    title: 'Faster Quenching Speeds',
    subtitle: 'Rapid cooling & heat stabilization',
    accentHex: '#58d8ff',
  },
  {
    id: 'workshop',
    title: 'Legendary Workshop Perks',
    subtitle: 'Spirits, gold yield & apprentice output',
    accentHex: '#c699ff',
  },
];

export const GUILD_UPGRADES: GuildUpgradeConfig[] = [
  // Branch 1: Masterclass Techniques
  {
    id: 'mc_1',
    branch: 'masterclass',
    tier: 1,
    name: 'Steady Cadence',
    cost: 280,
    accentHex: '#ffd166',
    summary: '+10% Perfect Window',
    detail: 'Refines hammer recoil recovery, widening the Perfect strike window by 10% on all beats.',
  },
  {
    id: 'mc_2',
    branch: 'masterclass',
    tier: 2,
    name: 'Harmonic Resonance',
    cost: 580,
    requires: 'mc_1',
    accentHex: '#ffb74d',
    summary: '+18% Perfect · +15% Combo Score',
    detail: 'Tunes every anvil strike into harmonic overtones, boosting combo score scaling by 15%.',
  },
  {
    id: 'mc_3',
    branch: 'masterclass',
    tier: 3,
    name: 'Grandmaster Tempo',
    cost: 1100,
    requires: 'mc_2',
    accentHex: '#ffe680',
    summary: '+26% Perfect · +30% Combo · Surge @ 4x',
    detail: 'Peak guild mastery: wider Perfect windows, +30% combo score, and Forge Surge triggers at 4x combo.',
  },

  // Branch 2: Faster Quenching Speeds
  {
    id: 'qu_1',
    branch: 'quenching',
    tier: 1,
    name: 'Tempered Brine',
    cost: 260,
    accentHex: '#58d8ff',
    summary: '+20% Quench Speed · -12% Heat Decay',
    detail: 'Mineral-rich brine accelerates quench hold completion by 20% and slows heat loss.',
  },
  {
    id: 'qu_2',
    branch: 'quenching',
    tier: 2,
    name: 'Cryo-Oil Trough',
    cost: 540,
    requires: 'qu_1',
    accentHex: '#4cc4ff',
    summary: '+38% Quench Speed · -22% Decay',
    detail: 'Alchemical oil blend speeds quenching by 38% and cushions miss heat penalties by 15%.',
  },
  {
    id: 'qu_3',
    branch: 'quenching',
    tier: 3,
    name: 'Glacial Immersion',
    cost: 1050,
    requires: 'qu_2',
    accentHex: '#8ef0ff',
    summary: '+58% Quench Speed · -35% Decay',
    detail: 'Near-instant quench plunges (+58% fill speed), -35% heat decay, and -28% miss heat penalty.',
  },

  // Branch 3: Legendary Workshop Perks
  {
    id: 'ws_1',
    branch: 'workshop',
    tier: 1,
    name: 'Gilded Crucible',
    cost: 300,
    accentHex: '#c699ff',
    summary: '+15% Gold · +20% Spirit Chance',
    detail: 'Attracts Mythical Forge Spirits during legendary contracts and increases Forge Gold payouts by 15%.',
  },
  {
    id: 'ws_2',
    branch: 'workshop',
    tier: 2,
    name: 'Guild Patronage',
    cost: 640,
    requires: 'ws_1',
    accentHex: '#b388ff',
    summary: '+30% Gold · +45% Spirits · +35% Crew',
    detail: 'Boosts Forge Gold by 30%, Spirit odds by 45%, and strengthens apprentice Bellows & Ore-Sorting by 35%.',
  },
  {
    id: 'ws_3',
    branch: 'workshop',
    tier: 3,
    name: 'Sanctum of Embers',
    cost: 1250,
    requires: 'ws_2',
    accentHex: '#e0b8ff',
    summary: '+50% Gold · +75% Spirits · +3s Buffs',
    detail: 'Turns your forge into a legendary sanctum: +50% Gold, +75% Spirit chance, +3s Spirit buffs, and +65% crew bonuses.',
  },
];

export interface GuildUpgradeBonuses {
  perfectWindowMult: number;
  comboScoreMult: number;
  surgeComboThreshold: number;
  quenchSpeedMult: number;
  heatDecayReduction: number;
  missHeatPenaltyReduction: number;
  goldBonusPct: number;
  spiritChanceMult: number;
  spiritDurationBonusSec: number;
  apprenticeBonusMult: number;
}

export function getGuildUpgradeConfig(id: GuildUpgradeId): GuildUpgradeConfig | undefined {
  return GUILD_UPGRADES.find((u) => u.id === id);
}

export function computeGuildUpgradeBonuses(unlocked: GuildUpgradeId[]): GuildUpgradeBonuses {
  const has = (id: GuildUpgradeId) => unlocked.includes(id);

  const perfectWindowMult = has('mc_3') ? 1.26 : has('mc_2') ? 1.18 : has('mc_1') ? 1.10 : 1.0;
  const comboScoreMult = has('mc_3') ? 1.30 : has('mc_2') ? 1.15 : 1.0;
  const surgeComboThreshold = has('mc_3') ? 4 : 5;

  const quenchSpeedMult = has('qu_3') ? 1.58 : has('qu_2') ? 1.38 : has('qu_1') ? 1.20 : 1.0;
  const heatDecayReduction = has('qu_3') ? 0.35 : has('qu_2') ? 0.22 : has('qu_1') ? 0.12 : 0;
  const missHeatPenaltyReduction = has('qu_3') ? 0.28 : has('qu_2') ? 0.15 : 0;

  const goldBonusPct = has('ws_3') ? 50 : has('ws_2') ? 30 : has('ws_1') ? 15 : 0;
  const spiritChanceMult = has('ws_3') ? 1.75 : has('ws_2') ? 1.45 : has('ws_1') ? 1.20 : 1.0;
  const spiritDurationBonusSec = has('ws_3') ? 3.0 : has('ws_2') ? 1.5 : 0;
  const apprenticeBonusMult = has('ws_3') ? 1.65 : has('ws_2') ? 1.35 : 1.0;

  return {
    perfectWindowMult,
    comboScoreMult,
    surgeComboThreshold,
    quenchSpeedMult,
    heatDecayReduction,
    missHeatPenaltyReduction,
    goldBonusPct,
    spiritChanceMult,
    spiritDurationBonusSec,
    apprenticeBonusMult,
  };
}

// ==================== APPRENTICE RESPONSIVE VOICE LINES ====================

export type CheerContext = 'rivalry_win' | 'legendary_contract' | 'high_accuracy' | 'forge_success';

const APPRENTICE_VOICE_LINES: Record<ApprenticeId, Record<CheerContext, string[]>> = {
  toren: {
    rivalry_win: [
      'Did you see their faces?! Our hearth burned twice as bright!',
      'Victory for our forge! Raise the hammers—that duel was ours!',
    ],
    legendary_contract: [
      'A true legend forged right on our anvil! The bellows sang with every strike!',
      'Even the embers danced for that blade, Master! What a masterpiece!',
    ],
    high_accuracy: [
      'Not a single wasted beat! Every clang rang pure as church bells!',
      'My arms can barely keep up with your rhythm—flawless hammering!',
    ],
    forge_success: [
      'Clean temper and bright steel! Ready to stoke the coals for the next one!',
      'That edge gleams like morning fire! Great work at the anvil, Master!',
    ],
  },
  bram: {
    rivalry_win: [
      'Hah! Let the Guild hear our anvils ring—no rival matches our furnace!',
      'Crushed them under white-hot steel! Drink up, our smithy rules the hall!',
    ],
    legendary_contract: [
      'In thirty winters by the hearth, I have never seen steel obey like that!',
      'A contract worthy of songs! The fire itself bows to your hammer!',
    ],
    high_accuracy: [
      'Iron discipline! Every blow landed dead-center on the glowing fuller!',
      'Now THAT is masterwork cadence—the whole stone hall rattled in time!',
    ],
    forge_success: [
      'Solid heat, steady tempo, fine steel. Hang it high on the wall!',
      'Good fire and better craft. The furnace is stoked whenever you are ready.',
    ],
  },
  sera: {
    rivalry_win: [
      'We out-forged them beat for beat! That final quench sealed the victory!',
      'Cheers from the trough! Our rivals never stood a chance against that tempo!',
    ],
    legendary_contract: [
      'Look at that mirror temper—not a hairline flaw! A legendary finish!',
      'The steam rose like silver mist! That blade belongs in a royal vault!',
    ],
    high_accuracy: [
      'Pure precision! The steel cooled straight and razor-true on the very first plunge!',
      'Every ring, every draw, every quench—spotless timing, Master!',
    ],
    forge_success: [
      'Crisp quench and a gleaming bevel! Another worthy blade for the rack!',
      'Smooth work at the anvil—the brine sang when that edge went in!',
    ],
  },
  kaelen: {
    rivalry_win: [
      'A decisive triumph! Our rhythmic precision left the challenger in sparks!',
      'Brilliant duel! Let the hammer-clink applause echo through the guild!',
    ],
    legendary_contract: [
      'Exquisite alchemy of heat and rhythm—this blade hums with mythic resonance!',
      'Even the forge spirits would envy that temper. Truly grandmaster craft!',
    ],
    high_accuracy: [
      'Near-perfect harmonic alignment! The crystalline grain is utterly immaculate!',
      'Extraordinary accuracy—every strike chimed in pure concert with the steel!',
    ],
    forge_success: [
      'Balanced, tempered, and gleaming. Our workshop grows more renowned by the hour.',
      'Well forged, Master. The alloy settled with remarkable clarity.',
    ],
  },
};

const CHEER_CONTEXT_LABELS: Record<CheerContext, string> = {
  rivalry_win: 'RIVALRY VICTORY CHEER',
  legendary_contract: 'LEGENDARY CONTRACT CHEER',
  high_accuracy: 'FLAWLESS ACCURACY PRAISE',
  forge_success: 'WORKSHOP APPLAUSE',
};

export function pickApprenticeCheers(
  hired: ApprenticeId[],
  context: CheerContext,
  preferredId?: ApprenticeId | null
): ApprenticeCheerMessage[] {
  if (hired.length === 0) return [];
  const ordered: ApprenticeId[] = [];
  if (preferredId && hired.includes(preferredId)) {
    ordered.push(preferredId);
  }
  const rest = hired.filter((id) => id !== preferredId);
  // Rotate selection slightly based on timestamp so lines stay fresh across runs
  const offset = Math.floor(Date.now() / 1000) % Math.max(1, rest.length);
  for (let i = 0; i < rest.length; i++) {
    ordered.push(rest[(i + offset) % rest.length]);
  }

  const maxSpeakers = context === 'rivalry_win' || context === 'legendary_contract' ? 2 : 1;
  const chosen = ordered.slice(0, Math.min(maxSpeakers, ordered.length));
  const messages: ApprenticeCheerMessage[] = [];

  chosen.forEach((id, idx) => {
    const cfg = getApprenticeConfig(id);
    if (!cfg) return;
    const pool = APPRENTICE_VOICE_LINES[id]?.[context] || [];
    const line = pool[(Math.floor(Date.now() / 500) + idx) % Math.max(1, pool.length)] || 'Well forged, Master!';
    messages.push({
      apprenticeId: id,
      name: cfg.name,
      title: cfg.title,
      accentHex: cfg.accentHex,
      line,
      contextLabel: CHEER_CONTEXT_LABELS[context],
    });
  });

  return messages;
}
