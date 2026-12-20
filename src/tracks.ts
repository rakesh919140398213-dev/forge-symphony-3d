import type {
  ActiveSessionConfig,
  ApprenticeId,
  BladeSilhouette,
  ContractConfig,
  LevelConfig,
  MetalConfig,
  MetalId,
  NoteEvent,
  RivalryContestConfig,
} from './types';

export const METAL_ORDER: MetalId[] = [
  'iron',
  'steel',
  'damascus',
  'meteoric',
  'celestial',
  'dragonsteel',
  'mythic',
];

export const METALS: Record<MetalId, MetalConfig> = {
  iron: {
    id: 'iron',
    name: 'Iron',
    subtitle: 'Steady Forge',
    bladeTitle: 'Iron Arming Sword',
    trackTheme: 'Hearth March',
    bpm: 95,
    approachTime: 1.26,
    difficulty: 'Apprentice',
    syncopationLabel: 'Steady 4/4 Pulse',
    unlockLevel: 1,
    tierIndex: 1,
    baseColor: 0x9098a2,
    emissiveHot: 0xff5a12,
    emissiveSurge: 0xffba3b,
    sparkRgb: [1.65, 0.88, 0.22],
    hazeRgb: [1.0, 0.45, 0.12],
    bladeMetalness: 0.90,
    bladeRoughness: 0.30,
    iridescence: 0.25,
    textureKind: 'steel',
    baseMeshId: 'iron',
    rootHz: 73.42,
    scaleHz: [146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66],
    trackMeasures: 12,
    accentHex: '#e88b3a',
  },
  steel: {
    id: 'steel',
    name: 'Steel',
    subtitle: 'Tempered Edge',
    bladeTitle: 'Knightly Steel Sabre',
    trackTheme: 'Anvil Cadence',
    bpm: 112,
    approachTime: 1.18,
    difficulty: 'Journeyman',
    syncopationLabel: 'Driving Syncopation',
    unlockLevel: 10,
    tierIndex: 2,
    baseColor: 0xc2ccd8,
    emissiveHot: 0xff701e,
    emissiveSurge: 0xffd258,
    sparkRgb: [1.75, 1.02, 0.30],
    hazeRgb: [1.0, 0.58, 0.18],
    bladeMetalness: 0.95,
    bladeRoughness: 0.20,
    iridescence: 0.45,
    textureKind: 'steel',
    baseMeshId: 'steel',
    rootHz: 82.41,
    scaleHz: [164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66, 329.63],
    trackMeasures: 14,
    accentHex: '#7cb5e8',
  },
  damascus: {
    id: 'damascus',
    name: 'Damascus',
    subtitle: 'Folded Waves',
    bladeTitle: 'Damascus Falchion',
    trackTheme: 'Silk & Ember',
    bpm: 126,
    approachTime: 1.12,
    difficulty: 'Master Smith',
    syncopationLabel: 'Off-Beat Polyrhythm',
    unlockLevel: 19,
    tierIndex: 3,
    baseColor: 0xd0d7e0,
    emissiveHot: 0xff4d1f,
    emissiveSurge: 0xffbe52,
    sparkRgb: [1.82, 0.95, 0.28],
    hazeRgb: [1.0, 0.38, 0.14],
    bladeMetalness: 0.97,
    bladeRoughness: 0.15,
    iridescence: 0.65,
    textureKind: 'damascus',
    baseMeshId: 'damascus',
    rootHz: 92.5,
    scaleHz: [185.0, 196.0, 233.08, 246.94, 277.18, 293.66, 329.63, 369.99],
    trackMeasures: 16,
    accentHex: '#d89b48',
  },
  meteoric: {
    id: 'meteoric',
    name: 'Meteoric Iron',
    subtitle: 'Cosmic Alloy',
    bladeTitle: 'Nebula Voidblade',
    trackTheme: 'Starfall Polyrhythm',
    bpm: 136,
    approachTime: 1.06,
    difficulty: 'Exotic Artisan',
    syncopationLabel: 'Irregular Polyrhythm',
    unlockLevel: 28,
    tierIndex: 4,
    baseColor: 0x9ca4cf,
    emissiveHot: 0x9c4dff,
    emissiveSurge: 0xd8a8ff,
    sparkRgb: [1.35, 0.78, 2.15],
    hazeRgb: [0.68, 0.36, 1.0],
    bladeMetalness: 0.98,
    bladeRoughness: 0.13,
    iridescence: 0.88,
    textureKind: 'meteoric',
    baseMeshId: 'mythic',
    // C# Lydian cosmic scale
    rootHz: 69.3,
    scaleHz: [138.59, 155.56, 174.61, 196.0, 207.65, 233.08, 261.63, 277.18],
    trackMeasures: 16,
    accentHex: '#b388ff',
    isExotic: true,
  },
  celestial: {
    id: 'celestial',
    name: 'Celestial Meteorite',
    subtitle: 'Starfall Essence',
    bladeTitle: 'Astral Cometblade',
    trackTheme: 'Cosmic Starfall',
    bpm: 132,
    approachTime: 1.06,
    difficulty: 'Cosmic Artisan',
    syncopationLabel: 'Syncopated Starfall',
    unlockLevel: 1,
    tierIndex: 4,
    baseColor: 0x8cc8ff,
    emissiveHot: 0x7b5cff,
    emissiveSurge: 0x7ef7ff,
    sparkRgb: [0.92, 1.55, 2.45],
    hazeRgb: [0.46, 0.72, 1.0],
    bladeMetalness: 0.99,
    bladeRoughness: 0.09,
    iridescence: 1.0,
    textureKind: 'meteoric',
    baseMeshId: 'mythic',
    // E Lydian starlight harmonic scale
    rootHz: 82.41,
    scaleHz: [164.81, 185.0, 207.65, 233.08, 246.94, 277.18, 311.13, 329.63],
    trackMeasures: 16,
    accentHex: '#7ef7ff',
    isExotic: true,
    stellarTrait: 'Starlight Resonance (+15% Score · Nebula Gleam)',
  },
  dragonsteel: {
    id: 'dragonsteel',
    name: 'Dragonsteel',
    subtitle: 'Wyrmfire Scales',
    bladeTitle: 'Wyrmfire Claymore',
    trackTheme: 'Inferno Scales',
    bpm: 148,
    approachTime: 1.00,
    difficulty: 'Dragonforger',
    syncopationLabel: 'Fiery Syncopation',
    unlockLevel: 37,
    tierIndex: 5,
    baseColor: 0xd6967a,
    emissiveHot: 0xff2b12,
    emissiveSurge: 0xffc838,
    sparkRgb: [2.25, 0.65, 0.18],
    hazeRgb: [1.0, 0.24, 0.08],
    bladeMetalness: 0.98,
    bladeRoughness: 0.12,
    iridescence: 0.82,
    textureKind: 'dragonsteel',
    baseMeshId: 'damascus',
    // G Phrygian Dominant / Hungarian fiery scale
    rootHz: 98.0,
    scaleHz: [196.0, 207.65, 246.94, 261.63, 293.66, 311.13, 369.99, 392.0],
    trackMeasures: 18,
    accentHex: '#ff5c38',
    isExotic: true,
  },
  mythic: {
    id: 'mythic',
    name: 'Star-Metal',
    subtitle: 'Celestial Alloy',
    bladeTitle: 'Astral Greatsword',
    trackTheme: 'Astral Crucible',
    bpm: 158,
    approachTime: 0.95,
    difficulty: 'Grandmaster',
    syncopationLabel: 'Virtuoso Syncopation',
    unlockLevel: 46,
    tierIndex: 6,
    baseColor: 0xc2deff,
    emissiveHot: 0xff62c4,
    emissiveSurge: 0x7ef2ff,
    sparkRgb: [0.85, 1.75, 2.25],
    hazeRgb: [0.45, 0.85, 1.0],
    bladeMetalness: 0.99,
    bladeRoughness: 0.10,
    iridescence: 0.95,
    textureKind: 'damascus',
    baseMeshId: 'mythic',
    rootHz: 110.0,
    scaleHz: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 415.3, 440.0],
    trackMeasures: 18,
    accentHex: '#92d8ff',
    isExotic: true,
  },
};

export const TOTAL_LEVELS = 55;

interface TierDef {
  metalId: MetalId;
  tierName: string;
  startLevel: number;
  endLevel: number;
  silhouettes: BladeSilhouette[];
  names: string[];
}

const TIER_DEFS: TierDef[] = [
  {
    metalId: 'iron',
    tierName: 'Tier I · Hearth Iron',
    startLevel: 1,
    endLevel: 9,
    silhouettes: ['dirk', 'arming', 'sabre'],
    names: [
      'Apprentice Dirk',
      'Hearthside Dagger',
      'Watchman Shortblade',
      'Iron Arming Sword',
      'Footman Cleaver',
      'Militia Broadsword',
      'Borderland Sabre',
      'Anvil-Sworn Blade',
      'Ironwarden Longsword',
    ],
  },
  {
    metalId: 'steel',
    tierName: 'Tier II · Tempered Steel',
    startLevel: 10,
    endLevel: 18,
    silhouettes: ['arming', 'sabre', 'falchion'],
    names: [
      'Tempered Stiletto',
      'Cavalry Steel Sabre',
      'Vanguard Broadsword',
      'Templar Bastard Sword',
      'Silveredge Falchion',
      'Citadel Duellist',
      'Garrison Claymore',
      'Highguard Warblade',
      'Knight-Captain Sabre',
    ],
  },
  {
    metalId: 'damascus',
    tierName: 'Tier III · Folded Damascus',
    startLevel: 19,
    endLevel: 27,
    silhouettes: ['falchion', 'sabre', 'odachi'],
    names: [
      'Ripple-Folded Kris',
      'Silk-Steel Scimitar',
      'Damascus Falchion',
      'Emberwave Shamshir',
      'Sultanate Kilij',
      'Folded Crescent Odachi',
      'Tidebreaker Blade',
      'Crimson-Folded Talwar',
      'Grand Vizier Sabre',
    ],
  },
  {
    metalId: 'meteoric',
    tierName: 'Tier IV · Meteoric Iron',
    startLevel: 28,
    endLevel: 36,
    silhouettes: ['odachi', 'claymore', 'greatsword'],
    names: [
      'Starshard Stiletto',
      'Comet-Tail Sabre',
      'Nebula Voidblade',
      'Craterborn Odachi',
      'Eclipse Estoc',
      'Aether-Vein Falchion',
      'Orbit-Breaker Claymore',
      'Supernova Warblade',
      'Voidstar Greatsword',
    ],
  },
  {
    metalId: 'dragonsteel',
    tierName: 'Tier V · Dragonsteel',
    startLevel: 37,
    endLevel: 45,
    silhouettes: ['falchion', 'claymore', 'greatsword'],
    names: [
      'Emberfang Dirk',
      'Scaled Wyrm-Sabre',
      'Cinderclaw Falchion',
      'Magma-Vein Broadsword',
      'Wyrmfire Claymore',
      'Drake-Heart Odachi',
      'Volcanic Executioner',
      'Obsidian Flameblade',
      'Elder Wyrm Greatsword',
    ],
  },
  {
    metalId: 'mythic',
    tierName: 'Tier VI · Celestial Star-Metal',
    startLevel: 46,
    endLevel: 55,
    silhouettes: ['odachi', 'claymore', 'greatsword'],
    names: [
      'Radiant Dawnblade',
      'Prism-Edge Sabre',
      'Lumen Falchion',
      'Zenith Odachi',
      'Seraphim Claymore',
      'Astral Crucible Blade',
      'Chronos Greatsword',
      'Aurelia Sovereign',
      'Infinity Forgeblade',
      'Symphony Eternus',
    ],
  },
];

export const LEVELS: LevelConfig[] = (() => {
  const list: LevelConfig[] = [];
  for (const tier of TIER_DEFS) {
    const count = tier.endLevel - tier.startLevel + 1;
    for (let i = 0; i < count; i++) {
      const level = tier.startLevel + i;
      const t = (level - 1) / (TOTAL_LEVELS - 1); // 0..1 across all 55 levels
      const bpm = Math.round(90 + t * 86); // 90 BPM -> 176 BPM
      const approachTime = Number((1.28 - t * 0.38).toFixed(2)); // 1.28s -> 0.90s
      const trackMeasures = Math.min(22, 10 + Math.floor(t * 12)); // 10 -> 22 measures
      const windowScale = Number((1.06 - t * 0.36).toFixed(3)); // 1.06 -> 0.70
      const complexity = Number(t.toFixed(3));
      const minQuality = Math.min(70, 40 + Math.floor(t * 26)); // 40% -> 66%
      const heatDecayPerSec = level >= 20 ? Number((1.4 + t * 2.8).toFixed(2)) : 0;

      list.push({
        level,
        name: tier.names[i] || `${METALS[tier.metalId].name} Blade #${level}`,
        tierName: tier.tierName,
        metalId: tier.metalId,
        silhouette: tier.silhouettes[i % tier.silhouettes.length],
        bpm,
        approachTime,
        trackMeasures,
        windowScale,
        complexity,
        minQuality,
        heatDecayPerSec,
      });
    }
  }
  return list;
})();

export const CONTRACTS: ContractConfig[] = [
  {
    id: 'contract_iron_oath',
    title: 'The Sentinel’s Oath',
    patron: 'Lord Commander Vane',
    legendaryBlade: 'Aegis Bastard Sword',
    rewardTitle: 'Oathkeeper Smith',
    metalId: 'iron',
    silhouette: 'claymore',
    bpm: 114,
    approachTime: 1.12,
    trackMeasures: 14,
    windowScale: 0.90,
    complexity: 0.42,
    minQuality: 82,
    minAccuracy: 85,
    heatManagement: true,
    heatDecayPerSec: 3.2,
    heatMissPenalty: 14,
    unlockLevel: 1,
    description: 'Forge a flawless Sentinel blade at brisk tempo while keeping the iron glowing hot.',
  },
  {
    id: 'contract_meteoric_eclipse',
    title: 'Eclipse of the Falling Star',
    patron: 'Arch-Astronomer Lyra',
    legendaryBlade: 'Voidstar Odachi',
    rewardTitle: 'Starforger',
    metalId: 'meteoric',
    silhouette: 'odachi',
    bpm: 140,
    approachTime: 1.02,
    trackMeasures: 16,
    windowScale: 0.84,
    complexity: 0.68,
    minQuality: 84,
    minAccuracy: 84,
    heatManagement: true,
    heatDecayPerSec: 3.8,
    heatMissPenalty: 16,
    unlockLevel: 1,
    description: 'Shape cosmic Meteoric Iron through irregular polyrhythms before its stellar heat fades.',
  },
  {
    id: 'contract_dragon_wyrmfire',
    title: 'Heart of the Magma Wyrm',
    patron: 'Ember-King Torvald',
    legendaryBlade: 'Ignis Draconis',
    rewardTitle: 'Wyrmsmith',
    metalId: 'dragonsteel',
    silhouette: 'greatsword',
    bpm: 152,
    approachTime: 0.96,
    trackMeasures: 18,
    windowScale: 0.78,
    complexity: 0.82,
    minQuality: 85,
    minAccuracy: 85,
    heatManagement: true,
    heatDecayPerSec: 4.5,
    heatMissPenalty: 18,
    unlockLevel: 1,
    description: 'Temper ferocious Dragonsteel at blazing speed. Misses chill the scales rapidly.',
  },
  {
    id: 'contract_damascus_tempest',
    title: 'Tempest of Folded Silk',
    patron: 'Empress Soraya',
    legendaryBlade: 'Tempest Shamshir',
    rewardTitle: 'Wavebinder',
    metalId: 'damascus',
    silhouette: 'falchion',
    bpm: 138,
    approachTime: 1.02,
    trackMeasures: 16,
    windowScale: 0.84,
    complexity: 0.66,
    minQuality: 86,
    minAccuracy: 88,
    heatManagement: true,
    heatDecayPerSec: 3.9,
    heatMissPenalty: 16,
    unlockLevel: 5,
    description: 'Maintain razor-sharp accuracy on off-beat Damascus draw strokes under strict heat.',
  },
  {
    id: 'contract_dragon_twinfang',
    title: 'Infernal Twin-Fang',
    patron: 'High Inquisitor Kael',
    legendaryBlade: 'Cinderfang Claymore',
    rewardTitle: 'Lord of Embers',
    metalId: 'dragonsteel',
    silhouette: 'claymore',
    bpm: 164,
    approachTime: 0.92,
    trackMeasures: 18,
    windowScale: 0.74,
    complexity: 0.90,
    minQuality: 88,
    minAccuracy: 88,
    heatManagement: true,
    heatDecayPerSec: 5.0,
    heatMissPenalty: 20,
    unlockLevel: 15,
    description: 'Endure relentless Dragonsteel syncopation with severe thermal decay.',
  },
  {
    id: 'contract_astral_crown',
    title: 'Crown of the Celestial Crucible',
    patron: 'The Eternal Forge Guild',
    legendaryBlade: 'Astral Sovereign',
    rewardTitle: 'Grandmaster Smith',
    metalId: 'mythic',
    silhouette: 'greatsword',
    bpm: 170,
    approachTime: 0.88,
    trackMeasures: 20,
    windowScale: 0.70,
    complexity: 0.98,
    minQuality: 90,
    minAccuracy: 90,
    heatManagement: true,
    heatDecayPerSec: 5.4,
    heatMissPenalty: 22,
    unlockLevel: 25,
    description: 'The ultimate Master Smith trial: virtuosic Star-Metal tempo, 90% quality, zero mercy.',
  },
];

export function getLevelConfig(levelNumber: number): LevelConfig {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNumber - 1));
  return LEVELS[idx];
}

export function getContractConfig(contractId: string): ContractConfig | undefined {
  return CONTRACTS.find((c) => c.id === contractId);
}

export function createLevelSession(levelNumber: number): ActiveSessionConfig {
  const lv = getLevelConfig(levelNumber);
  return {
    mode: 'campaign',
    levelNumber: lv.level,
    title: `LV ${lv.level} · ${lv.name}`,
    subtitle: `${lv.tierName} · ${METALS[lv.metalId].trackTheme}`,
    metalId: lv.metalId,
    silhouette: lv.silhouette,
    bpm: lv.bpm,
    approachTime: lv.approachTime,
    trackMeasures: lv.trackMeasures,
    windowScale: lv.windowScale,
    complexity: lv.complexity,
    minQuality: lv.minQuality,
    minAccuracy: 0,
    heatManagement: lv.heatDecayPerSec > 0,
    heatDecayPerSec: lv.heatDecayPerSec,
    heatMissPenalty: lv.heatDecayPerSec > 0 ? 11 : 0,
    isLegendary: lv.level % 9 === 0 || lv.level === TOTAL_LEVELS,
  };
}

export function createContractSession(contract: ContractConfig): ActiveSessionConfig {
  return {
    mode: 'contract',
    contractId: contract.id,
    title: contract.legendaryBlade,
    subtitle: `CONTRACT · ${contract.title}`,
    metalId: contract.metalId,
    silhouette: contract.silhouette,
    bpm: contract.bpm,
    approachTime: contract.approachTime,
    trackMeasures: contract.trackMeasures,
    windowScale: contract.windowScale,
    complexity: contract.complexity,
    minQuality: contract.minQuality,
    minAccuracy: contract.minAccuracy,
    heatManagement: contract.heatManagement,
    heatDecayPerSec: contract.heatDecayPerSec,
    heatMissPenalty: contract.heatMissPenalty,
    isLegendary: true,
    rewardTitle: contract.rewardTitle,
  };
}

export function createFreeForgeSession(metalId: MetalId): ActiveSessionConfig {
  const cfg = METALS[metalId];
  const silhouetteMap: Record<MetalId, BladeSilhouette> = {
    iron: 'arming',
    steel: 'sabre',
    damascus: 'falchion',
    meteoric: 'odachi',
    celestial: 'odachi',
    dragonsteel: 'claymore',
    mythic: 'greatsword',
  };
  const complexityMap: Record<MetalId, number> = {
    iron: 0.12,
    steel: 0.34,
    damascus: 0.56,
    meteoric: 0.72,
    celestial: 0.76,
    dragonsteel: 0.84,
    mythic: 0.94,
  };
  return {
    mode: 'free',
    title: cfg.bladeTitle,
    subtitle: `${cfg.name} · ${cfg.trackTheme}`,
    metalId,
    silhouette: silhouetteMap[metalId],
    bpm: cfg.bpm,
    approachTime: cfg.approachTime,
    trackMeasures: cfg.trackMeasures,
    windowScale:
      metalId === 'iron'
        ? 1.0
        : metalId === 'steel'
          ? 0.95
          : metalId === 'damascus'
            ? 0.90
            : metalId === 'celestial'
              ? 0.88
              : 0.84,
    complexity: complexityMap[metalId],
    minQuality: 40,
    minAccuracy: 0,
    heatManagement: false,
    heatDecayPerSec: 0,
    heatMissPenalty: 0,
    isLegendary: metalId === 'celestial',
  };
}

/** Base timing windows (seconds), scaled by session.windowScale */
export const PERFECT_WINDOW = 0.125;
export const GOOD_WINDOW = 0.245;
export const ENGAGE_PERFECT_WINDOW = 0.155;
export const ENGAGE_GOOD_WINDOW = 0.275;

/** Hot spot positions along the blade on the anvil (-0.34 tip .. +0.08 near guard) */
const BLADE_SLOTS = [-0.34, -0.20, -0.06, 0.08];

/**
 * Generates a deterministic, musically structured beatmap for any Campaign Level,
 * Master Smith Contract, or Free Forge Ore session.
 */
export function generateTrackNotes(session: ActiveSessionConfig): {
  notes: NoteEvent[];
  duration: number;
} {
  const beatSec = 60 / session.bpm;
  const notes: NoteEvent[] = [];
  let idCounter = 1;
  const metalId = session.metalId;
  const comp = session.complexity; // 0..1
  const seed = (session.levelNumber || 1) * 7 + METAL_ORDER.indexOf(metalId) * 13;

  const pushTap = (beat: number, slotIdx: number) => {
    const idx = ((slotIdx % BLADE_SLOTS.length) + BLADE_SLOTS.length) % BLADE_SLOTS.length;
    notes.push({
      id: idCounter++,
      type: 'tap',
      time: beat * beatSec,
      duration: 0,
      xPos: BLADE_SLOTS[idx],
      endXPos: BLADE_SLOTS[idx],
      state: 'pending',
      holdProgress: 0,
      engaged: false,
    });
  };

  const pushSwipe = (beat: number, beatsDur: number, leftToRight: boolean) => {
    notes.push({
      id: idCounter++,
      type: 'swipe',
      time: beat * beatSec,
      duration: beatsDur * beatSec,
      xPos: leftToRight ? -0.34 : 0.10,
      endXPos: leftToRight ? 0.10 : -0.34,
      state: 'pending',
      holdProgress: 0,
      engaged: false,
    });
  };

  const pushHold = (beat: number, beatsDur: number) => {
    notes.push({
      id: idCounter++,
      type: 'hold',
      time: beat * beatSec,
      duration: beatsDur * beatSec,
      xPos: -0.10,
      endXPos: -0.10,
      state: 'pending',
      holdProgress: 0,
      engaged: false,
    });
  };

  const totalMeasures = session.trackMeasures;
  const midQuench = Math.floor(totalMeasures * 0.5);
  const earlyQuench = totalMeasures >= 18 ? Math.floor(totalMeasures * 0.28) : -1;

  for (let m = 1; m < totalMeasures; m++) {
    const b0 = m * 4;
    const isQuenchMeasure = m === earlyQuench || m === midQuench || m === totalMeasures - 1;

    if (isQuenchMeasure) {
      pushTap(b0, (m + seed) % 4);
      if (comp >= 0.45) {
        pushTap(b0 + 0.5, (m + 1) % 4);
      }
      pushTap(b0 + 1, (m + 2) % 4);
      pushHold(b0 + 2, comp >= 0.7 ? 1.6 : 1.5);
      continue;
    }

    if (metalId === 'iron') {
      if (m % 3 === 0) {
        pushTap(b0, 0);
        pushSwipe(b0 + 1.5, 1.35, m % 2 === 0);
        if (comp > 0.25) pushTap(b0 + 3.5, 3);
      } else {
        pushTap(b0, (m + seed) % 4);
        pushTap(b0 + 1, (m + 1) % 4);
        pushTap(b0 + 2, (m + 2) % 4);
        if (m % 2 === 0 || comp > 0.18) {
          pushTap(b0 + 3, (m + 3) % 4);
        }
        if (comp > 0.32 && m % 2 === 1) {
          pushTap(b0 + 3.5, 1);
        }
      }
    } else if (metalId === 'steel') {
      if (m % 4 === 3) {
        pushTap(b0, 3);
        pushTap(b0 + 0.5, 2);
        pushSwipe(b0 + 1.5, 1.3, m % 2 === 1);
        if (comp > 0.35) pushTap(b0 + 3.5, 0);
      } else if (m % 2 === 1) {
        pushTap(b0, 0);
        pushTap(b0 + 1, 1);
        if (comp > 0.28) pushTap(b0 + 1.5, 2);
        pushTap(b0 + 2.5, 3);
        pushTap(b0 + 3, 2);
      } else {
        pushTap(b0, 3);
        pushTap(b0 + 1.5, 1);
        pushTap(b0 + 2, 0);
        pushTap(b0 + 3, 2);
        if (comp > 0.38) pushTap(b0 + 3.5, 3);
      }
    } else if (metalId === 'damascus') {
      if (m % 3 === 2) {
        pushTap(b0, 0);
        pushTap(b0 + 0.5, 1);
        pushSwipe(b0 + 1.5, 1.25, m % 2 === 0);
        pushTap(b0 + 3.5, 3);
      } else if (m % 2 === 1) {
        pushTap(b0, 0);
        pushTap(b0 + 0.75, 2);
        pushTap(b0 + 1.5, 1);
        pushTap(b0 + 2.5, 3);
        pushTap(b0 + 3, 2);
        if (comp > 0.58) pushTap(b0 + 3.5, 0);
      } else {
        pushTap(b0 + 0.5, 3);
        pushTap(b0 + 1.5, 2);
        pushTap(b0 + 2, 1);
        pushTap(b0 + 2.5, 0);
        pushTap(b0 + 3.5, 1);
      }
    } else if (metalId === 'meteoric') {
      // Irregular cosmic polyrhythms (3-over-4 & 5-step groupings + reverse draw strokes)
      if (m % 3 === 1) {
        pushTap(b0, 0);
        pushTap(b0 + 0.67, 2);
        pushTap(b0 + 1.33, 3);
        pushSwipe(b0 + 2.0, 1.3, m % 2 === 0);
        pushTap(b0 + 3.5, 1);
      } else if (m % 2 === 0) {
        // Dotted-8th cosmic polyrhythm (0, 0.75, 1.5, 2.25, 3.0, 3.5)
        pushTap(b0, 3);
        pushTap(b0 + 0.75, 1);
        pushTap(b0 + 1.5, 2);
        pushTap(b0 + 2.25, 0);
        pushTap(b0 + 3.0, 3);
        if (comp > 0.6) pushTap(b0 + 3.5, 1);
      } else {
        pushTap(b0, 1);
        pushTap(b0 + 0.5, 2);
        pushTap(b0 + 1.25, 0);
        pushTap(b0 + 2.0, 3);
        pushTap(b0 + 2.67, 1);
        pushTap(b0 + 3.33, 2);
      }
    } else if (metalId === 'celestial') {
      // Cosmic starfall syncopation: triplet chimes, flowing comet draw strokes, and harmonic off-beats
      if (m % 3 === 1) {
        pushTap(b0, 0);
        pushTap(b0 + 0.75, 2);
        pushSwipe(b0 + 1.5, 1.35, m % 2 === 1);
        pushTap(b0 + 3.25, 3);
      } else if (m % 2 === 0) {
        pushTap(b0, 0);
        pushTap(b0 + 0.67, 1);
        pushTap(b0 + 1.33, 3);
        pushTap(b0 + 2.0, 2);
        pushTap(b0 + 2.75, 0);
        pushTap(b0 + 3.5, 3);
      } else {
        pushTap(b0, 3);
        pushTap(b0 + 0.5, 1);
        pushTap(b0 + 1.25, 2);
        pushTap(b0 + 2.0, 0);
        pushTap(b0 + 2.5, 3);
        pushTap(b0 + 3.25, 1);
      }
    } else if (metalId === 'dragonsteel') {
      // Fiery syncopated rapid-tap bursts + alternating double-draw strokes
      if (m % 4 === 2) {
        pushSwipe(b0, 1.2, true);
        pushTap(b0 + 1.75, 3);
        pushTap(b0 + 2.25, 2);
        pushSwipe(b0 + 2.75, 1.15, false);
      } else if (m % 2 === 1) {
        pushTap(b0, 0);
        pushTap(b0 + 0.5, 1);
        pushTap(b0 + 1.0, 2);
        pushTap(b0 + 1.75, 3);
        pushTap(b0 + 2.5, 1);
        pushTap(b0 + 3.0, 0);
        if (comp > 0.72) pushTap(b0 + 3.5, 3);
      } else {
        pushTap(b0, 3);
        pushTap(b0 + 0.5, 2);
        pushTap(b0 + 1.25, 0);
        pushTap(b0 + 2.0, 1);
        pushTap(b0 + 2.5, 3);
        pushTap(b0 + 3.25, 2);
      }
    } else {
      // Mythic / Star-Metal: Virtuoso syncopation & dramatic rapid sequences
      if (m % 4 === 2) {
        pushTap(b0, 0);
        pushTap(b0 + 0.5, 2);
        pushSwipe(b0 + 1.25, 1.25, m % 8 === 2);
        pushTap(b0 + 3.0, 3);
        pushTap(b0 + 3.5, 1);
      } else if (m % 2 === 1) {
        pushTap(b0, 0);
        pushTap(b0 + 0.5, 1);
        pushTap(b0 + 1.25, 3);
        pushTap(b0 + 1.75, 2);
        pushTap(b0 + 2.5, 0);
        pushTap(b0 + 3.0, 2);
        if (comp > 0.82) pushTap(b0 + 3.5, 3);
      } else {
        pushTap(b0, 3);
        pushTap(b0 + 0.5, 1);
        pushTap(b0 + 1.25, 2);
        pushTap(b0 + 2.0, 0);
        pushTap(b0 + 2.5, 1);
        pushTap(b0 + 3.0, 3);
        if (comp > 0.85) pushTap(b0 + 3.5, 0);
      }
    }
  }

  notes.sort((a, b) => a.time - b.time);

  const lastNote = notes[notes.length - 1];
  const duration = lastNote
    ? lastNote.time + lastNote.duration + beatSec * 2.5
    : totalMeasures * 4 * beatSec;

  return { notes, duration };
}

export function createRivalrySession(
  contest: RivalryContestConfig,
  championId: ApprenticeId | null,
  championName: string,
  rivalId: ApprenticeId | null,
  rivalName: string
): ActiveSessionConfig {
  return {
    mode: 'rivalry',
    rivalryContestId: contest.id,
    rivalryChampionId: championId,
    rivalryChampionName: championName,
    rivalryRivalId: rivalId,
    rivalryRivalName: rivalName,
    rivalryDurationSec: contest.durationSec,
    rivalryPointsPerSec: contest.rivalPointsPerSec,
    rivalryRewardGold: contest.rewardGold,
    title: contest.title,
    subtitle: `${championName} vs ${rivalName}`,
    metalId: contest.metalId,
    silhouette: contest.silhouette,
    bpm: contest.bpm,
    approachTime: contest.approachTime,
    trackMeasures: contest.trackMeasures,
    windowScale: contest.windowScale,
    complexity: contest.complexity,
    minQuality: 40,
    minAccuracy: 0,
    heatManagement: contest.id !== 'anvil_supremacy',
    heatDecayPerSec: contest.id === 'starforged_tournament' ? 5.6 : 4.2,
    heatMissPenalty: 12,
    isLegendary: true,
    rewardTitle: contest.rewardTitle,
  };
}

