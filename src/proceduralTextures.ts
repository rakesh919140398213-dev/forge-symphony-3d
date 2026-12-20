import * as THREE from 'three';

export interface ProceduralPBRSet {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  rough: THREE.CanvasTexture;
}

function hash2D(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq, seed + i * 19);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

function buildNormalFromHeight(height: Float32Array, size: number, strength: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // 3x3 Sobel kernel for ultra-crisp, artifact-free micro-bevel normals
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    const rowM = ym * size;
    const row0 = y * size;
    const rowP = yp * size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = height[rowM + xm];
      const t = height[rowM + x];
      const tr = height[rowM + xp];
      const l = height[row0 + xm];
      const r = height[row0 + xp];
      const bl = height[rowP + xm];
      const b = height[rowP + x];
      const br = height[rowP + xp];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength * 0.25;
      let ny = -dy * strength * 0.25;
      let nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (row0 + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Generates a 1024x1024 Meteoric Iron PBR texture set:
 * Cosmic dark nickel-iron with Widmanstatten crystalline cross-hatched lamellae,
 * fine etched micro-striations, violet-indigo sheen, and scattered bright silver stardust inclusions.
 */
export function createMeteoricIronPBR(anisotropy = 16): ProceduralPBRSet {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n = fbm(u * 10, v * 10, 11, 5);
      const micro = smoothNoise(u * 64, v * 64, 53) * 0.5 + smoothNoise(u * 128, v * 128, 79) * 0.5;

      // Widmanstatten octahedral iron-nickel crystal bands at 3 intersecting angles
      const a1 = Math.sin((u * 18 + v * 10 + n * 1.4) * Math.PI * 2);
      const a2 = Math.sin((u * 14 - v * 16 + n * 1.2) * Math.PI * 2);
      const a3 = Math.sin((u * 6 + v * 22 - n * 1.1) * Math.PI * 2);
      const crystal = Math.max(Math.abs(a1), Math.abs(a2) * 0.9, Math.abs(a3) * 0.78);
      const facet = Math.pow(crystal, 2.35);

      // Scattered cosmic silver-violet star speckles
      const speckRaw = hash2D(Math.floor(x / 2), Math.floor(y / 2), 97);
      const isStar = speckRaw > 0.988 ? (speckRaw - 0.988) / 0.012 : 0;

      const h = facet * 0.62 + n * 0.28 + micro * 0.14 + isStar * 0.38;
      height[y * size + x] = h;

      // Dark indigo-obsidian steel with silver-violet crystal ridges
      const r = Math.min(255, Math.round(38 + facet * 102 + n * 24 + micro * 12 + isStar * 145));
      const g = Math.min(255, Math.round(36 + facet * 88 + n * 22 + micro * 10 + isStar * 135));
      const b = Math.min(255, Math.round(64 + facet * 132 + n * 34 + micro * 14 + isStar * 160));

      const idx = (y * size + x) * 4;
      colorImg.data[idx] = r;
      colorImg.data[idx + 1] = g;
      colorImg.data[idx + 2] = b;
      colorImg.data[idx + 3] = 255;

      // Glossy crystal facets, matte dark cosmic matrix with fine grain
      const roughVal = Math.max(
        14,
        Math.min(238, Math.round((0.50 - facet * 0.35 - isStar * 0.26 + n * 0.12 + micro * 0.08) * 255))
      );
      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.5, 1.4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = anisotropy;

  const normal = buildNormalFromHeight(height, size, 4.2);
  normal.repeat.set(2.5, 1.4);
  normal.anisotropy = anisotropy;

  const rough = new THREE.CanvasTexture(roughCanvas);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(2.5, 1.4);
  rough.minFilter = THREE.LinearMipmapLinearFilter;
  rough.anisotropy = anisotropy;

  return { map, normal, rough };
}

/**
 * Generates a 1024x1024 Dragonsteel PBR texture set:
 * Crimson-obsidian forged Damascus ripples layered with molten gold wyrm-scale veins
 * and fine hammer-forged micro-relief.
 */
export function createDragonsteelPBR(anisotropy = 16): ProceduralPBRSet {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = fbm(u * 8, v * 8, 33, 5);
      const micro = smoothNoise(u * 72, v * 72, 61) * 0.55 + smoothNoise(u * 144, v * 144, 83) * 0.45;

      // Overlapping dragon-scale arcs + Damascus wave folding
      const sx = u * 16 + warp * 1.1;
      const sy = v * 12 + Math.floor(sx) * 0.5;
      const fx = sx - Math.floor(sx) - 0.5;
      const fy = sy - Math.floor(sy) - 0.5;
      const scaleDist = Math.sqrt(fx * fx + fy * fy);
      const scaleRim = Math.exp(-Math.pow((scaleDist - 0.42) * 8.2, 2));

      const damascusWave = 0.5 + 0.5 * Math.sin((u * 28 + warp * 5.4 + Math.sin(v * 14) * 0.6) * Math.PI);
      const goldVein = Math.pow(Math.max(scaleRim, damascusWave * 0.88), 3.1);

      const h = scaleRim * 0.52 + damascusWave * 0.32 + warp * 0.16 + micro * 0.12;
      height[y * size + x] = h;

      // Deep charred crimson-black steel with gleaming gold-crimson scale ridges
      const r = Math.min(255, Math.round(52 + damascusWave * 94 + goldVein * 150 + micro * 10));
      const g = Math.min(255, Math.round(20 + damascusWave * 36 + goldVein * 140 + micro * 6));
      const b = Math.min(255, Math.round(18 + damascusWave * 18 + goldVein * 48 + micro * 5));

      const idx = (y * size + x) * 4;
      colorImg.data[idx] = r;
      colorImg.data[idx + 1] = g;
      colorImg.data[idx + 2] = b;
      colorImg.data[idx + 3] = 255;

      // Mirror-polished gold veins vs satin dark crimson scales
      const roughVal = Math.max(
        14,
        Math.min(232, Math.round((0.46 - goldVein * 0.35 - damascusWave * 0.1 + warp * 0.08 + micro * 0.07) * 255))
      );
      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.8, 1.3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = anisotropy;

  const normal = buildNormalFromHeight(height, size, 4.6);
  normal.repeat.set(2.8, 1.3);
  normal.anisotropy = anisotropy;

  const rough = new THREE.CanvasTexture(roughCanvas);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(2.8, 1.3);
  rough.minFilter = THREE.LinearMipmapLinearFilter;
  rough.anisotropy = anisotropy;

  return { map, normal, rough };
}

/**
 * Generates a 512x512 oiled workshop leather PBR texture set for the bellows and aprons.
 */
export function createLeatherPBR(anisotropy = 16): ProceduralPBRSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const colorCtx = colorCanvas.getContext('2d')!;
  const colorImg = colorCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(size, size);

  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const base = fbm(u * 6, v * 6, 41, 4);
      const pebble = fbm(u * 42, v * 42, 89, 3);
      const crease = Math.abs(Math.sin((u * 8 + base * 2.2) * Math.PI) * Math.cos((v * 5 + base * 1.8) * Math.PI));
      const h = pebble * 0.55 + base * 0.25 + crease * 0.2;
      height[y * size + x] = h;

      const idx = (y * size + x) * 4;
      colorImg.data[idx] = Math.min(255, Math.round(46 + h * 34));
      colorImg.data[idx + 1] = Math.min(255, Math.round(28 + h * 22));
      colorImg.data[idx + 2] = Math.min(255, Math.round(20 + h * 15));
      colorImg.data[idx + 3] = 255;

      const rVal = Math.max(95, Math.min(238, Math.round((0.82 - pebble * 0.22 + (1 - crease) * 0.08) * 255)));
      roughImg.data[idx] = rVal;
      roughImg.data[idx + 1] = rVal;
      roughImg.data[idx + 2] = rVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = anisotropy;

  const normal = buildNormalFromHeight(height, size, 3.0);
  normal.repeat.set(2, 2);
  normal.anisotropy = anisotropy;

  const rough = new THREE.CanvasTexture(roughCanvas);
  rough.wrapS = THREE.RepeatWrapping;
  rough.wrapT = THREE.RepeatWrapping;
  rough.repeat.set(2, 2);
  rough.minFilter = THREE.LinearMipmapLinearFilter;
  rough.anisotropy = anisotropy;

  return { map, normal, rough };
}

/**
 * Generates a tileable 512x512 water ripple normal map for the quench trough surface.
 */
export function createQuenchWaterNormal(anisotropy = 16): THREE.CanvasTexture {
  const size = 512;
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const w1 = Math.sin((u * 6 + v * 4) * Math.PI * 2) * 0.35;
      const w2 = Math.cos((u * 10 - v * 8) * Math.PI * 2) * 0.25;
      const n = fbm(u * 12, v * 12, 131, 4) * 0.4;
      height[y * size + x] = 0.5 + (w1 + w2) * 0.25 + n * 0.5;
    }
  }

  const normal = buildNormalFromHeight(height, size, 2.2);
  normal.repeat.set(2, 2);
  normal.anisotropy = anisotropy;
  return normal;
}

/**
 * Generates a soft billowing multi-puff volumetric smoke sprite texture (256x256).
 */
export function createVolumetricSmokeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const ny = (y / size) * 2 - 1;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const dist = Math.sqrt(nx * nx + ny * ny);
      const radial = Math.max(0, 1 - dist);
      const cloud = fbm((x / size) * 5.0, (y / size) * 5.0, 71, 5);
      const alpha = Math.pow(radial, 1.85) * (0.44 + 0.56 * cloud);

      const shade = Math.round(192 + cloud * 63);
      const idx = (y * size + x) * 4;
      img.data[idx] = shade;
      img.data[idx + 1] = shade;
      img.data[idx + 2] = shade;
      img.data[idx + 3] = Math.max(0, Math.min(255, Math.round(alpha * 255)));
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
