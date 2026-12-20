import * as THREE from 'three';
import type { RuneEngravingData, RunePresetId, RuneStyleId } from './types';

export interface RuneStyleConfig {
  id: RuneStyleId;
  name: string;
  coreHex: string;
  glowHex: string;
  sparkRgb: [number, number, number];
}

export const RUNE_STYLES: Record<RuneStyleId, RuneStyleConfig> = {
  ember: {
    id: 'ember',
    name: 'Emberfire',
    coreHex: '#fff0b8',
    glowHex: '#ff6a14',
    sparkRgb: [2.2, 1.0, 0.25],
  },
  frost: {
    id: 'frost',
    name: 'Frostbite',
    coreHex: '#e2fbff',
    glowHex: '#32c8ff',
    sparkRgb: [0.55, 1.75, 2.35],
  },
  astral: {
    id: 'astral',
    name: 'Starlight',
    coreHex: '#f4e0ff',
    glowHex: '#a958ff',
    sparkRgb: [1.55, 0.78, 2.35],
  },
  wyrm: {
    id: 'wyrm',
    name: 'Wyrmblood',
    coreHex: '#ffd2b8',
    glowHex: '#ff2438',
    sparkRgb: [2.35, 0.35, 0.28],
  },
  aegis: {
    id: 'aegis',
    name: 'Sunforged',
    coreHex: '#fffbe0',
    glowHex: '#ffc82e',
    sparkRgb: [2.3, 1.85, 0.45],
  },
};

export const RUNE_STYLE_ORDER: RuneStyleId[] = ['ember', 'frost', 'astral', 'wyrm', 'aegis'];

export interface RunePresetInfo {
  id: Exclude<RunePresetId, 'custom'>;
  name: string;
  subtitle: string;
}

export const RUNE_PRESETS: RunePresetInfo[] = [
  { id: 'elder_futhark', name: 'Elder Runes', subtitle: 'Angular forge-carved glyphs' },
  { id: 'celestial_sigils', name: 'Celestial', subtitle: 'Starlight orbit & constellation' },
  { id: 'dragon_script', name: 'Wyrm Script', subtitle: 'Serpentine fangs & flame chevrons' },
  { id: 'oath_inlay', name: 'Oath Inlay', subtitle: 'Royal diamond fuller filigree' },
];

/**
 * Generates normalized (0..1, 0..1) stroke polylines along the blade's fuller
 * for each preset rune pattern.
 */
export function buildPresetStrokes(preset: Exclude<RunePresetId, 'custom'>): Array<Array<[number, number]>> {
  const strokes: Array<Array<[number, number]>> = [];

  if (preset === 'elder_futhark') {
    // 7 distinct angular runic glyphs spaced evenly along the fuller
    const centers = [0.12, 0.24, 0.36, 0.48, 0.60, 0.72, 0.84];
    centers.forEach((cx, idx) => {
      const top = 0.22;
      const mid = 0.50;
      const bot = 0.78;
      const w = 0.035;
      // Vertical stem
      strokes.push([
        [cx - w * 0.4, bot],
        [cx - w * 0.4, top],
      ]);
      if (idx % 4 === 0) {
        // Fehu-like branches
        strokes.push([
          [cx - w * 0.4, mid],
          [cx + w, top],
        ]);
        strokes.push([
          [cx - w * 0.4, bot - 0.12],
          [cx + w * 0.85, mid - 0.04],
        ]);
      } else if (idx % 4 === 1) {
        // Ansuz / Raido chevron
        strokes.push([
          [cx - w * 0.4, top],
          [cx + w, mid - 0.05],
          [cx - w * 0.4, mid + 0.06],
          [cx + w, bot],
        ]);
      } else if (idx % 4 === 2) {
        // Diamond Othala / Ingwaz
        strokes.push([
          [cx, top],
          [cx + w, mid],
          [cx, bot],
          [cx - w, mid],
          [cx, top],
        ]);
      } else {
        // Tiwaz / Algiz trident
        strokes.push([
          [cx - w, top + 0.14],
          [cx, top],
          [cx + w, top + 0.14],
        ]);
        strokes.push([
          [cx - w * 0.8, mid + 0.10],
          [cx + w * 0.8, mid - 0.10],
        ]);
      }
    });
  } else if (preset === 'celestial_sigils') {
    // Central arcane spine + 4 star-rings + crescent arcs
    strokes.push([
      [0.08, 0.5],
      [0.92, 0.5],
    ]);
    const nodes = [0.20, 0.42, 0.64, 0.82];
    nodes.forEach((cx, i) => {
      const rX = i % 2 === 0 ? 0.036 : 0.024;
      const rY = i % 2 === 0 ? 0.24 : 0.16;
      const ring: Array<[number, number]> = [];
      for (let s = 0; s <= 12; s++) {
        const a = (s / 12) * Math.PI * 2;
        ring.push([cx + Math.cos(a) * rX, 0.5 + Math.sin(a) * rY]);
      }
      strokes.push(ring);
      // 4-point star flare
      strokes.push([
        [cx, 0.5 - rY * 1.25],
        [cx, 0.5 + rY * 1.25],
      ]);
      strokes.push([
        [cx - rX * 1.2, 0.5 - rY * 0.6],
        [cx + rX * 1.2, 0.5 + rY * 0.6],
      ]);
    });
  } else if (preset === 'dragon_script') {
    // Sinuous wyrm wave + serrated flame chevrons
    const wave: Array<[number, number]> = [];
    for (let i = 0; i <= 24; i++) {
      const u = 0.08 + (i / 24) * 0.84;
      const v = 0.5 + Math.sin(i * 0.85) * 0.22;
      wave.push([u, v]);
    }
    strokes.push(wave);
    for (let k = 0; k < 6; k++) {
      const cx = 0.14 + k * 0.14;
      strokes.push([
        [cx - 0.03, 0.22],
        [cx + 0.025, 0.50],
        [cx - 0.03, 0.78],
      ]);
    }
  } else {
    // Oathkeeper Inlay: twin fuller borders + repeating royal diamonds
    strokes.push([
      [0.08, 0.28],
      [0.92, 0.28],
    ]);
    strokes.push([
      [0.08, 0.72],
      [0.92, 0.72],
    ]);
    for (let k = 0; k < 5; k++) {
      const cx = 0.16 + k * 0.17;
      strokes.push([
        [cx - 0.05, 0.5],
        [cx, 0.26],
        [cx + 0.05, 0.5],
        [cx, 0.74],
        [cx - 0.05, 0.5],
      ]);
    }
  }

  return strokes;
}

/**
 * Renders a RuneEngravingData object onto a transparent glowing CanvasTexture
 * suitable for additive emissive projection onto a 3D blade mesh.
 */
export function renderRuneTexture(
  engraving: RuneEngravingData,
  existingCanvas?: HTMLCanvasElement
): { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture } {
  const canvas = existingCanvas || document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const style = RUNE_STYLES[engraving.style] || RUNE_STYLES.ember;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawPass = (strokeStyle: string, lineWidth: number, shadowBlur: number, shadowColor: string) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowColor = shadowColor;
    for (const stroke of engraving.strokes) {
      if (stroke.length === 0) continue;
      ctx.beginPath();
      if (stroke.length === 1) {
        const [u, v] = stroke[0];
        ctx.arc(u * canvas.width, v * canvas.height, lineWidth * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = strokeStyle;
        ctx.fill();
        continue;
      }
      stroke.forEach(([u, v], idx) => {
        const x = u * canvas.width;
        const y = v * canvas.height;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
  };

  // Outer arcane-ember halo pass
  drawPass(style.glowHex, 13, 24, style.glowHex);
  // Mid heat-bloom pass
  drawPass(style.glowHex, 7, 10, style.glowHex);
  // Crisp incandescent inner etched core
  drawPass(style.coreHex, 3.2, 4, style.coreHex);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { canvas, texture };
}

/**
 * Creates a double-sided emissive rune strip mesh that sits flush on top of
 * the blade's fuller (both top & bottom faces so it's visible on the anvil and wall).
 */
export function createBladeRuneOverlay(
  engraving: RuneEngravingData
): { group: THREE.Group; mat: THREE.MeshBasicMaterial; texture: THREE.CanvasTexture } {
  const { texture } = renderRuneTexture(engraving);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    color: new THREE.Color(1.65, 1.65, 1.65), // HDR boost so UnrealBloomPass makes runes glow
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  group.name = 'RuneOverlayGroup';

  // Blade spans roughly X: -0.42 (tip) to +0.16 (guard), thickness Y ~0.018
  const planeGeom = new THREE.PlaneGeometry(0.50, 0.056);

  const topStrip = new THREE.Mesh(planeGeom, mat);
  topStrip.rotation.x = -Math.PI / 2;
  topStrip.position.set(-0.14, 0.014, 0);

  const botStrip = new THREE.Mesh(planeGeom, mat);
  botStrip.rotation.x = Math.PI / 2;
  botStrip.position.set(-0.14, -0.014, 0);

  group.add(topStrip, botStrip);
  return { group, mat, texture };
}

export function getRuneSummaryLabel(engraving?: RuneEngravingData): string {
  if (!engraving || engraving.strokes.length === 0) return 'Unengraved';
  const styleName = RUNE_STYLES[engraving.style]?.name || 'Emberfire';
  if (engraving.preset === 'custom') return `${styleName} · Custom Etching`;
  const presetInfo = RUNE_PRESETS.find((p) => p.id === engraving.preset);
  return `${styleName} · ${presetInfo?.name || 'Runes'}`;
}
