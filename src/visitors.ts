import type {
  ActiveSessionConfig,
  BladeSilhouette,
  ForgingToolId,
  GuestbookEntry,
  MetalId,
  RareBlueprintId,
  VisitorId,
  WorkshopTitlePerk,
} from './types';

export interface RareBlueprintConfig {
  id: RareBlueprintId;
  visitorId: VisitorId;
  name: string;
  subtitle: string;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  approachTime: number;
  trackMeasures: number;
  windowScale: number;
  complexity: number;
  minQuality: number;
  accentHex: string;
  traitLabel: string;
}

export interface ForgingToolConfig {
  id: ForgingToolId;
  visitorId: VisitorId;
  name: string;
  icon: string;
  accentHex: string;
  colorHex: number;
  emissiveHex: number;
  slot: 'hammer' | 'tongs' | 'bellows';
  perkLabel: string;
  description: string;
  perfectWindowBonus?: number;
  heatDecayReduction?: number;
  sweetSpotBonus?: number;
  durabilityBonus?: number;
  scoreBonusPct?: number;
  goldBonusPct?: number;
}

export interface TravelingVisitorConfig {
  id: VisitorId;
  name: string;
  title: string;
  origin: string;
  crest: string;
  accentHex: string;
  tunicColor: number;
  apronColor: number;
  arrivalQuote: string;
  winQuote: string;
  lossQuote: string;
  plaqueQuote: string;
  signature: string;
  rareWeaponName: string;
  blueprintId: RareBlueprintId;
  toolId: ForgingToolId;
  metalId: MetalId;
  silhouette: BladeSilhouette;
  bpm: number;
  durationSec: number;
  trackMeasures: number;
  approachTime: number;
  windowScale: number;
  complexity: number;
  minQuality: number;
  minAccuracy: number;
  /** Simulated artisan score pace (points per second) */
  rivalPointsPerSec: number;
  rewardGold: number;
  rewardTitle: string;
  titlePerk: WorkshopTitlePerk;
}

export const RARE_BLUEPRINTS: RareBlueprintConfig[] = [
  {
    id: 'bp_dune_twinblade',
    visitorId: 'kora',
    name: 'Dune-Silk Twinblade',
    subtitle: 'Folded Nomad Pattern · Kora’s Blueprint',
    metalId: 'damascus',
    silhouette: 'sabre',
    bpm: 128,
    approachTime: 1.08,
    trackMeasures: 15,
    windowScale: 0.88,
    complexity: 0.62,
    minQuality: 72,
    accentHex: '#e89c48',
    traitLabel: 'Silk-Wave Balance (+10% Score)',
  },
  {
    id: 'bp_solaris_flamberge',
    visitorId: 'solarius',
    name: 'Solaris Flamberge',
    subtitle: 'Sun-Crest Wave Pattern · Solarius’s Blueprint',
    metalId: 'dragonsteel',
    silhouette: 'claymore',
    bpm: 144,
    approachTime: 1.0,
    trackMeasures: 16,
    windowScale: 0.82,
    complexity: 0.76,
    minQuality: 76,
    accentHex: '#ffb84d',
    traitLabel: 'Solar Temper (+12 Durability)',
  },
  {
    id: 'bp_astrolabe_estoc',
    visitorId: 'veyra',
    name: 'Celestial Astrolabe Estoc',
    subtitle: 'Starfall Observatory Pattern · Veyra’s Blueprint',
    metalId: 'celestial',
    silhouette: 'odachi',
    bpm: 136,
    approachTime: 1.02,
    trackMeasures: 16,
    windowScale: 0.84,
    complexity: 0.74,
    minQuality: 76,
    accentHex: '#a5e8ff',
    traitLabel: 'Astrolabe Harmonic (+15% Score · Cosmic Gleam)',
  },
  {
    id: 'bp_abyssal_leviathan',
    visitorId: 'morvath',
    name: 'Abyssal Leviathan Greatsword',
    subtitle: 'Deep-Forge Sovereign Pattern · Morvath’s Blueprint',
    metalId: 'mythic',
    silhouette: 'greatsword',
    bpm: 154,
    approachTime: 0.94,
    trackMeasures: 18,
    windowScale: 0.78,
    complexity: 0.88,
    minQuality: 80,
    accentHex: '#58d8ff',
    traitLabel: 'Leviathan Resonance (+15% Gold & Score)',
  },
];

export const FORGING_TOOLS: ForgingToolConfig[] = [
  {
    id: 'etched_hammer',
    visitorId: 'kora',
    name: 'Nomad’s Etched Hammer',
    icon: '⚒',
    accentHex: '#e89c48',
    colorHex: 0xdca048,
    emissiveHex: 0x8f4e12,
    slot: 'hammer',
    perkLabel: '+8% Perfect Timing Window',
    description: 'Gold-inlaid Damascus hammer head gifted by Grandmaster Kora; sings cleanly on every strike.',
    perfectWindowBonus: 0.08,
  },
  {
    id: 'rune_tongs',
    visitorId: 'solarius',
    name: 'Solar Rune Tongs',
    icon: '☀',
    accentHex: '#ffb84d',
    colorHex: 0xff9a38,
    emissiveHex: 0xc9420e,
    slot: 'tongs',
    perkLabel: '-15% Heat Decay · +6 Durability',
    description: 'Sun-etched crucible tongs resting beside your anvil, preserving working heat across long bars.',
    heatDecayReduction: 0.15,
    durabilityBonus: 6,
  },
  {
    id: 'starlight_bellows',
    visitorId: 'veyra',
    name: 'Starlight Bellows',
    icon: '✦',
    accentHex: '#c699ff',
    colorHex: 0x9b7cff,
    emissiveHex: 0x4b2ea8,
    slot: 'bellows',
    perkLabel: '+10% Quench Sweet Spot Width',
    description: 'Silver-stitched astral bellows from Lady Veyra that steady thermal cooling during quenching.',
    sweetSpotBonus: 0.10,
  },
  {
    id: 'abyssal_mallet',
    visitorId: 'morvath',
    name: 'Abyssal Crucible Mallet',
    icon: '⚔',
    accentHex: '#58d8ff',
    colorHex: 0x4ad4ff,
    emissiveHex: 0x0e6e96,
    slot: 'hammer',
    perkLabel: '+12% Forge Score & Gold',
    description: 'Deep-forge alloy mallet forged by High Smith Morvath, resonating with glacial blue arcs.',
    scoreBonusPct: 12,
    goldBonusPct: 12,
  },
];

export const TRAVELING_VISITORS: TravelingVisitorConfig[] = [
  {
    id: 'kora',
    name: 'Grandmaster Kora',
    title: 'Folded-Silk Nomad',
    origin: 'Dune-Forge Caravans',
    crest: '◈',
    accentHex: '#e89c48',
    tunicColor: 0x6e4420,
    apronColor: 0x241810,
    arrivalQuote: 'I travel from forge to forge seeking a blade worthy of the desert wind. Care to race?',
    winQuote: 'Magnificent cadence! Your hammer sings truer than any smith across the dunes.',
    lossQuote: 'Swift steel, yet my folded edge finished first. Hone your tempo for our next meeting.',
    plaqueQuote: 'Here rings an anvil whose rhythm outpaces the desert gale. Take my etched hammer and twinblade pattern.',
    signature: '— Kora of the Dune-Forge',
    rareWeaponName: 'Gilded Tempest Odachi',
    blueprintId: 'bp_dune_twinblade',
    toolId: 'etched_hammer',
    metalId: 'damascus',
    silhouette: 'odachi',
    bpm: 124,
    durationSec: 26,
    trackMeasures: 14,
    approachTime: 1.12,
    windowScale: 0.88,
    complexity: 0.58,
    minQuality: 76,
    minAccuracy: 80,
    rivalPointsPerSec: 390,
    rewardGold: 480,
    rewardTitle: "Nomad's Equal",
    titlePerk: {
      title: "Nomad's Equal",
      perkLabel: '+12% Forge Gold · +5% Score',
      goldBonusPct: 12,
      scoreBonusPct: 5,
      isLegendary: true,
      source: 'Grandmaster Kora Commission Race',
    },
  },
  {
    id: 'solarius',
    name: 'Master Solarius',
    title: 'Sun-Crest Bladesmith',
    origin: 'Citadel of the Solar Anvil',
    crest: '☀',
    accentHex: '#ffb84d',
    tunicColor: 0x8f3418,
    apronColor: 0x2a140c,
    arrivalQuote: 'My hearth burns with volcanic fire. Let us race to temper the Sunfire Claymore!',
    winQuote: 'Blazing precision! The Sunfire Claymore rightfully hangs upon your wall.',
    lossQuote: 'My dragonsteel cooled to perfection ahead of yours. Stoke your fire and challenge me again!',
    plaqueQuote: 'Few hearths burn this bright or steady. May my Solar Rune Tongs hold your steel true.',
    signature: '— Solarius, Sun-Crest',
    rareWeaponName: 'Sunfire Claymore',
    blueprintId: 'bp_solaris_flamberge',
    toolId: 'rune_tongs',
    metalId: 'dragonsteel',
    silhouette: 'claymore',
    bpm: 136,
    durationSec: 28,
    trackMeasures: 16,
    approachTime: 1.04,
    windowScale: 0.82,
    complexity: 0.72,
    minQuality: 80,
    minAccuracy: 82,
    rivalPointsPerSec: 495,
    rewardGold: 650,
    rewardTitle: 'Sunfire Rival',
    titlePerk: {
      title: 'Sunfire Rival',
      perkLabel: '+18% Forge Gold · +6% Score',
      goldBonusPct: 18,
      scoreBonusPct: 6,
      isLegendary: true,
      source: 'Master Solarius Commission Race',
    },
  },
  {
    id: 'veyra',
    name: 'Lady Veyra',
    title: 'Astral Rapier Virtuoso',
    origin: 'Observatory of Falling Stars',
    crest: '✦',
    accentHex: '#c699ff',
    tunicColor: 0x3b266e,
    apronColor: 0x161224,
    arrivalQuote: 'A meteor fell at midnight. Show me whether your rhythm can shape the Starfall Rapier faster than mine.',
    winQuote: 'Extraordinary grace! Even the stars themselves keep time with your anvil.',
    lossQuote: 'A hair too slow on the draw strokes. Practice your polyrhythms and summon me again.',
    plaqueQuote: 'Under midnight meteors, your strikes answered the constellations. Keep my Starlight Bellows.',
    signature: '— Lady Veyra, Observatory',
    rareWeaponName: 'Starfall Rapier',
    blueprintId: 'bp_astrolabe_estoc',
    toolId: 'starlight_bellows',
    metalId: 'meteoric',
    silhouette: 'sabre',
    bpm: 142,
    durationSec: 28,
    trackMeasures: 16,
    approachTime: 1.0,
    windowScale: 0.8,
    complexity: 0.78,
    minQuality: 82,
    minAccuracy: 84,
    rivalPointsPerSec: 560,
    rewardGold: 760,
    rewardTitle: 'Starfall Duelist',
    titlePerk: {
      title: 'Starfall Duelist',
      perkLabel: '+15% Forge Gold · +10% Score',
      goldBonusPct: 15,
      scoreBonusPct: 10,
      isLegendary: true,
      source: 'Lady Veyra Commission Race',
    },
  },
  {
    id: 'morvath',
    name: 'High Smith Morvath',
    title: 'Deep-Forge Warden',
    origin: 'Abyssal Ironworks',
    crest: '⚔',
    accentHex: '#58d8ff',
    tunicColor: 0x1a3e54,
    apronColor: 0x12161c,
    arrivalQuote: 'Only a true virtuoso can forge the Abyssal Halberd under pressure. Step to the anvil!',
    winQuote: 'Unbelievable power and restraint! You have bested the Deep-Forge Warden himself.',
    lossQuote: 'The Abyssal alloy demands unwavering perfection. Return when your hammer never falters.',
    plaqueQuote: 'Strength tempered by flawless measure. I leave my Abyssal Mallet and Leviathan draft in your keeping.',
    signature: '— High Smith Morvath',
    rareWeaponName: 'Abyssal Halberd',
    blueprintId: 'bp_abyssal_leviathan',
    toolId: 'abyssal_mallet',
    metalId: 'mythic',
    silhouette: 'greatsword',
    bpm: 150,
    durationSec: 30,
    trackMeasures: 18,
    approachTime: 0.96,
    windowScale: 0.76,
    complexity: 0.88,
    minQuality: 84,
    minAccuracy: 84,
    rivalPointsPerSec: 650,
    rewardGold: 950,
    rewardTitle: 'Abyssal Conqueror',
    titlePerk: {
      title: 'Abyssal Conqueror',
      perkLabel: '+22% Forge Gold · +12% Score',
      goldBonusPct: 22,
      scoreBonusPct: 12,
      isLegendary: true,
      source: 'High Smith Morvath Commission Race',
    },
  },
];

export const VISITOR_TITLE_PERKS: Record<string, WorkshopTitlePerk> = Object.fromEntries(
  TRAVELING_VISITORS.map((v) => [v.rewardTitle, v.titlePerk])
);

export function getVisitorConfig(id: VisitorId | null | undefined): TravelingVisitorConfig | null {
  if (!id) return null;
  return TRAVELING_VISITORS.find((v) => v.id === id) || null;
}

export function getBlueprintConfig(id: RareBlueprintId | null | undefined): RareBlueprintConfig | null {
  if (!id) return null;
  return RARE_BLUEPRINTS.find((b) => b.id === id) || null;
}

export function getForgingToolConfig(id: ForgingToolId | null | undefined): ForgingToolConfig | null {
  if (!id) return null;
  return FORGING_TOOLS.find((t) => t.id === id) || null;
}

export function buildGuestbookEntry(visitor: TravelingVisitorConfig, signedAt = Date.now()): GuestbookEntry {
  return {
    visitorId: visitor.id,
    visitorName: visitor.name,
    visitorTitle: visitor.title,
    origin: visitor.origin,
    crest: visitor.crest,
    accentHex: visitor.accentHex,
    plaqueQuote: visitor.plaqueQuote,
    signature: visitor.signature,
    weaponForged: visitor.rareWeaponName,
    signedAt,
  };
}

export function createBlueprintSession(bp: RareBlueprintConfig): ActiveSessionConfig {
  return {
    mode: 'blueprint',
    blueprintId: bp.id,
    visitorId: bp.visitorId,
    title: bp.name,
    subtitle: `RARE BLUEPRINT · ${bp.subtitle.toUpperCase()}`,
    metalId: bp.metalId,
    silhouette: bp.silhouette,
    bpm: bp.bpm,
    approachTime: bp.approachTime,
    trackMeasures: bp.trackMeasures,
    windowScale: bp.windowScale,
    complexity: bp.complexity,
    minQuality: bp.minQuality,
    minAccuracy: 0,
    heatManagement: false,
    heatDecayPerSec: 0,
    heatMissPenalty: 0,
    isLegendary: true,
  };
}

export function createVisitorRaceSession(visitor: TravelingVisitorConfig): ActiveSessionConfig {
  return {
    mode: 'commission_race',
    visitorId: visitor.id,
    visitorName: visitor.name,
    visitorTitle: visitor.title,
    visitorCrest: visitor.crest,
    visitorAccentHex: visitor.accentHex,
    rivalryDurationSec: visitor.durationSec,
    rivalryPointsPerSec: visitor.rivalPointsPerSec,
    rivalryRewardGold: visitor.rewardGold,
    title: visitor.rareWeaponName,
    subtitle: `COMMISSION RACE · VS ${visitor.name.toUpperCase()}`,
    metalId: visitor.metalId,
    silhouette: visitor.silhouette,
    bpm: visitor.bpm,
    approachTime: visitor.approachTime,
    trackMeasures: visitor.trackMeasures,
    windowScale: visitor.windowScale,
    complexity: visitor.complexity,
    minQuality: visitor.minQuality,
    minAccuracy: visitor.minAccuracy,
    heatManagement: true,
    heatDecayPerSec: visitor.metalId === 'mythic' ? 3.8 : visitor.metalId === 'dragonsteel' ? 3.4 : 2.8,
    heatMissPenalty: 14,
    isLegendary: true,
    rewardTitle: visitor.rewardTitle,
  };
}
