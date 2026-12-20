import * as THREE from 'three';
import type {
  ForgedBladeRecord,
  MeteorEssenceId,
  MythicEnchantmentId,
} from './types';

export interface MeteorEssenceConfig {
  id: MeteorEssenceId;
  name: string;
  shortName: string;
  icon: string;
  accentHex: string;
  colorHex: number;
  description: string;
}

export interface MythicEnchantmentConfig {
  id: MythicEnchantmentId;
  essenceId: MeteorEssenceId;
  name: string;
  elementLabel: string;
  icon: string;
  cost: number;
  accentHex: string;
  coreHex: string;
  glowHex: string;
  colorHex: number;
  emissiveHex: number;
  sparkRgb: [number, number, number];
  boostSummary: string;
  boostDetail: string;
  /** Passive workshop boost granted per enchanted blade (capped at 3 stacks per element) */
  goldBonusPctPerStack: number;
  perfectWindowPctPerStack: number;
  quenchSweetBonusPerStack: number;
  quenchSpeedPctPerStack: number;
  scoreBonusPctPerStack: number;
}

export interface EnchantmentWorkshopBoosts {
  goldBonusPct: number;
  perfectWindowMult: number;
  quenchSweetBonus: number;
  quenchSpeedMult: number;
  scoreBonusPct: number;
  stacksByEnchant: Record<MythicEnchantmentId, number>;
  totalEnchantedBlades: number;
}

export const METEOR_ESSENCE_ORDER: MeteorEssenceId[] = [
  'starfire',
  'frostveil',
  'stormcore',
  'voidshadow',
];

export const METEOR_ESSENCES: Record<MeteorEssenceId, MeteorEssenceConfig> = {
  starfire: {
    id: 'starfire',
    name: 'Starfire Essence',
    shortName: 'Starfire',
    icon: '☀',
    accentHex: '#ff8a3d',
    colorHex: 0xff7824,
    description: 'Incandescent solar-flare motes condensed from blazing midnight meteors.',
  },
  frostveil: {
    id: 'frostveil',
    name: 'Frostveil Essence',
    shortName: 'Frostveil',
    icon: '❄',
    accentHex: '#56e0ff',
    colorHex: 0x38d4ff,
    description: 'Crystalline comet-ice vapor that stabilizes quenching temperatures.',
  },
  stormcore: {
    id: 'stormcore',
    name: 'Stormcore Essence',
    shortName: 'Stormcore',
    icon: '⚡',
    accentHex: '#b983ff',
    colorHex: 0xa462ff,
    description: 'Crackling ion-storm resonance harvested from high-altitude starfall.',
  },
  voidshadow: {
    id: 'voidshadow',
    name: 'Voidshadow Essence',
    shortName: 'Voidshadow',
    icon: '✦',
    accentHex: '#ff5ce0',
    colorHex: 0xe638cc,
    description: 'Deep-nebula astral dust radiating harmonic twilight luminescence.',
  },
};

export const MYTHIC_ENCHANTMENT_ORDER: MythicEnchantmentId[] = [
  'solar_flare',
  'glacial_aegis',
  'tempest_arc',
  'void_eclipse',
];

export const MYTHIC_ENCHANTMENTS: Record<MythicEnchantmentId, MythicEnchantmentConfig> = {
  solar_flare: {
    id: 'solar_flare',
    essenceId: 'starfire',
    name: 'Solar Flare Rune',
    elementLabel: 'Starfire Glow',
    icon: '☀',
    cost: 2,
    accentHex: '#ff8a3d',
    coreHex: '#fff3c4',
    glowHex: '#ff6a14',
    colorHex: 0xff7b26,
    emissiveHex: 0xff5a12,
    sparkRgb: [2.4, 1.15, 0.25],
    boostSummary: '+8% Forge Gold / blade (max +24%)',
    boostDetail: 'Imbues the edge with molten solar corona glow and passively increases Forge Gold payouts.',
    goldBonusPctPerStack: 8,
    perfectWindowPctPerStack: 0,
    quenchSweetBonusPerStack: 0,
    quenchSpeedPctPerStack: 0,
    scoreBonusPctPerStack: 0,
  },
  glacial_aegis: {
    id: 'glacial_aegis',
    essenceId: 'frostveil',
    name: 'Glacial Aegis Rune',
    elementLabel: 'Frostveil Glow',
    icon: '❄',
    cost: 2,
    accentHex: '#56e0ff',
    coreHex: '#e6fcff',
    glowHex: '#26c8ff',
    colorHex: 0x3ed6ff,
    emissiveHex: 0x1ca8ff,
    sparkRgb: [0.55, 1.85, 2.5],
    boostSummary: '+8% Quench Sweet Spot & +8% Cooling (max +24%)',
    boostDetail: 'Wraps the fuller in frost-crystal light, widening the thermal quench sweet spot and cooling speed.',
    goldBonusPctPerStack: 0,
    perfectWindowPctPerStack: 0,
    quenchSweetBonusPerStack: 0.08,
    quenchSpeedPctPerStack: 8,
    scoreBonusPctPerStack: 0,
  },
  tempest_arc: {
    id: 'tempest_arc',
    essenceId: 'stormcore',
    name: 'Tempest Arc Rune',
    elementLabel: 'Stormcore Glow',
    icon: '⚡',
    cost: 2,
    accentHex: '#b983ff',
    coreHex: '#f4e6ff',
    glowHex: '#9d52ff',
    colorHex: 0xaa62ff,
    emissiveHex: 0x8636ff,
    sparkRgb: [1.55, 0.85, 2.55],
    boostSummary: '+6% Perfect Timing Window / blade (max +18%)',
    boostDetail: 'Channels arcs of violet lightning along the bevel, passively widening Perfect strike timing.',
    goldBonusPctPerStack: 0,
    perfectWindowPctPerStack: 6,
    quenchSweetBonusPerStack: 0,
    quenchSpeedPctPerStack: 0,
    scoreBonusPctPerStack: 0,
  },
  void_eclipse: {
    id: 'void_eclipse',
    essenceId: 'voidshadow',
    name: 'Void Eclipse Rune',
    elementLabel: 'Voidshadow Glow',
    icon: '✦',
    cost: 2,
    accentHex: '#ff5ce0',
    coreHex: '#ffe3fa',
    glowHex: '#e632c8',
    colorHex: 0xf244d4,
    emissiveHex: 0xc91eb0,
    sparkRgb: [2.25, 0.55, 2.1],
    boostSummary: '+8% Forge Score Multiplier / blade (max +24%)',
    boostDetail: 'Envelops the blade in iridescent nebula-magenta flame, boosting rhythmic Forge Score.',
    goldBonusPctPerStack: 0,
    perfectWindowPctPerStack: 0,
    quenchSweetBonusPerStack: 0,
    quenchSpeedPctPerStack: 0,
    scoreBonusPctPerStack: 8,
  },
};

export const VALID_ESSENCE_IDS = new Set<MeteorEssenceId>(METEOR_ESSENCE_ORDER);
export const VALID_ENCHANTMENT_IDS = new Set<MythicEnchantmentId>(MYTHIC_ENCHANTMENT_ORDER);

export function getEssenceConfig(id: MeteorEssenceId): MeteorEssenceConfig {
  return METEOR_ESSENCES[id] || METEOR_ESSENCES.starfire;
}

export function getEnchantmentConfig(
  id: MythicEnchantmentId | null | undefined
): MythicEnchantmentConfig | null {
  if (!id) return null;
  return MYTHIC_ENCHANTMENTS[id] || null;
}

export function computeEnchantmentWorkshopBoosts(
  blades: ForgedBladeRecord[]
): EnchantmentWorkshopBoosts {
  const stacksByEnchant: Record<MythicEnchantmentId, number> = {
    solar_flare: 0,
    glacial_aegis: 0,
    tempest_arc: 0,
    void_eclipse: 0,
  };
  let totalEnchantedBlades = 0;

  for (const b of blades) {
    if (b.enchantment && VALID_ENCHANTMENT_IDS.has(b.enchantment)) {
      totalEnchantedBlades++;
      stacksByEnchant[b.enchantment] = Math.min(3, stacksByEnchant[b.enchantment] + 1);
    }
  }

  let goldBonusPct = 0;
  let perfectWindowPct = 0;
  let quenchSweetBonus = 0;
  let quenchSpeedPct = 0;
  let scoreBonusPct = 0;

  for (const id of MYTHIC_ENCHANTMENT_ORDER) {
    const stacks = stacksByEnchant[id];
    if (stacks <= 0) continue;
    const cfg = MYTHIC_ENCHANTMENTS[id];
    goldBonusPct += stacks * cfg.goldBonusPctPerStack;
    perfectWindowPct += stacks * cfg.perfectWindowPctPerStack;
    quenchSweetBonus += stacks * cfg.quenchSweetBonusPerStack;
    quenchSpeedPct += stacks * cfg.quenchSpeedPctPerStack;
    scoreBonusPct += stacks * cfg.scoreBonusPctPerStack;
  }

  return {
    goldBonusPct,
    perfectWindowMult: 1 + perfectWindowPct / 100,
    quenchSweetBonus,
    quenchSpeedMult: 1 + quenchSpeedPct / 100,
    scoreBonusPct,
    stacksByEnchant,
    totalEnchantedBlades,
  };
}

/** Cached procedural elemental aura textures (shared across blades to save VRAM). */
const auraTextureCache = new Map<MythicEnchantmentId, THREE.CanvasTexture>();

function getElementalAuraTexture(enchantId: MythicEnchantmentId): THREE.CanvasTexture {
  const existing = auraTextureCache.get(enchantId);
  if (existing) return existing;

  const cfg = MYTHIC_ENCHANTMENTS[enchantId];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft outer elemental aura gradient along the blade silhouette
  const grad = ctx.createRadialGradient(256, 64, 14, 256, 64, 240);
  grad.addColorStop(0, cfg.coreHex);
  grad.addColorStop(0.28, cfg.glowHex);
  grad.addColorStop(0.72, `${cfg.glowHex}44`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  // Crisp glowing elemental edge wisps & arcane sigil chevrons
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = cfg.coreHex;
  ctx.shadowColor = cfg.glowHex;
  ctx.shadowBlur = 16;
  ctx.lineWidth = 3.2;

  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const t = i / 32;
    const x = 36 + t * 440;
    const wave =
      enchantId === 'tempest_arc'
        ? (i % 2 === 0 ? -1 : 1) * (10 + Math.sin(t * Math.PI) * 14)
        : Math.sin(t * Math.PI * 5) * 14 * Math.sin(t * Math.PI);
    const y = 64 + wave;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Secondary parallel edge glow along top & bottom edges
  ctx.lineWidth = 2.0;
  ctx.strokeStyle = cfg.glowHex;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = 42 + t * 428;
      const y = 64 + dir * (22 * Math.sin(t * Math.PI) + 4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  auraTextureCache.set(enchantId, tex);
  return tex;
}

export interface BladeElementalGlowHandle {
  enchantId: MythicEnchantmentId;
  group: THREE.Group;
  auraMat: THREE.MeshBasicMaterial;
  moteMat: THREE.MeshBasicMaterial;
  motes: THREE.Mesh[];
  dispose: () => void;
}

/**
 * Creates a glowing 3D elemental aura + orbiting arcane motes attached to a blade mesh.
 * Visible on the anvil, on the Workshop Wall, and in the Heirloom Gallery.
 */
export function createBladeElementalGlow(
  enchantId: MythicEnchantmentId
): BladeElementalGlowHandle {
  const cfg = MYTHIC_ENCHANTMENTS[enchantId];
  const tex = getElementalAuraTexture(enchantId);

  const auraMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(cfg.colorHex).multiplyScalar(1.45),
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  group.name = 'ElementalGlowGroup';

  // Horizontal & vertical crossed additive aura planes wrapping the blade
  const planeGeom = new THREE.PlaneGeometry(0.62, 0.14);
  const topAura = new THREE.Mesh(planeGeom, auraMat);
  topAura.rotation.x = -Math.PI / 2;
  topAura.position.set(-0.14, 0.020, 0);

  const sideAura = new THREE.Mesh(planeGeom, auraMat);
  sideAura.position.set(-0.14, 0.0, 0);

  group.add(topAura, sideAura);

  // Orbiting miniature elemental rune motes
  const moteMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cfg.colorHex).multiplyScalar(1.85),
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const moteGeom = new THREE.OctahedronGeometry(0.011, 0);
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const mote = new THREE.Mesh(moteGeom, moteMat);
    const t = i / 6;
    mote.position.set(-0.40 + t * 0.50, 0.03, (i % 2 === 0 ? 1 : -1) * 0.045);
    mote.userData.motePhase = i * 1.05;
    mote.userData.moteX = -0.40 + t * 0.50;
    group.add(mote);
    motes.push(mote);
  }

  return {
    enchantId,
    group,
    auraMat,
    moteMat,
    motes,
    dispose: () => {
      planeGeom.dispose();
      moteGeom.dispose();
      auraMat.dispose();
      moteMat.dispose();
    },
  };
}

/** Animates a BladeElementalGlowHandle gently each frame. */
export function animateBladeElementalGlow(
  handle: BladeElementalGlowHandle,
  elapsed: number
): void {
  const pulse = 0.72 + Math.sin(elapsed * 3.8) * 0.16;
  handle.auraMat.opacity = pulse;
  for (let i = 0; i < handle.motes.length; i++) {
    const m = handle.motes[i];
    const phase = (m.userData.motePhase as number) + elapsed * 2.4;
    const baseX = m.userData.moteX as number;
    m.position.x = baseX + Math.sin(phase * 0.7) * 0.025;
    m.position.y = Math.sin(phase) * 0.038;
    m.position.z = Math.cos(phase) * 0.052;
    m.rotation.y = phase * 1.6;
    m.rotation.x = phase * 0.9;
  }
}
