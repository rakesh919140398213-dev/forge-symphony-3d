import * as THREE from 'three';
import { createVolumetricSmokeTexture } from './proceduralTextures';

interface Spark {
  active: boolean;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
  streakScale: number;
}

interface SteamPuff {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SmokePuff {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  baseScale: number;
  rotSpeed: number;
  isHearth: boolean;
}

interface Shard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxScale: number;
  active: boolean;
}

interface QuenchCloudPuff {
  active: boolean;
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  baseScale: number;
  endScale: number;
  rotSpeed: number;
  heatRatio: number;
  swirlPhase: number;
  isGleam: boolean;
}

interface QuenchBubble {
  active: boolean;
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  maxScale: number;
  isDroplet: boolean;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 60);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.16, 'rgba(255,245,205,0.98)');
  grad.addColorStop(0.45, 'rgba(255,140,36,0.45)');
  grad.addColorStop(1.0, 'rgba(255,64,8,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0.0, 'rgba(240,248,255,0.62)');
  grad.addColorStop(0.45, 'rgba(205,224,244,0.28)');
  grad.addColorStop(1.0, 'rgba(180,200,220,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const TRAIL_POINTS = 6;
const TRAIL_SEGS = TRAIL_POINTS - 1;

interface SparkTrail {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  bounces: number;
  headColor: THREE.Color;
  midColor: THREE.Color;
  tailColor: THREE.Color;
  /** Ring-ordered history from newest (0) to oldest (TRAIL_POINTS - 1) */
  history: Float32Array;
  sampleAccum: number;
}

/**
 * High-intensity volumetric spark bursts with multi-segment arcing spark trails that
 * bounce and scatter across the anvil face and stone workshop floor, rising hearth embers,
 * volumetric rising hearth smoke plumes & quench barrel vapor, impact shockwave heat rings,
 * billowing steam plumes, and 3D shattered blade shards.
 */
export class ForgeParticles {
  private readonly maxSparks = 1200;
  private sparks: Spark[] = [];
  private sparkPositions: Float32Array;
  private sparkColors: Float32Array;
  private sparkGeom: THREE.BufferGeometry;
  private sparkPoints: THREE.Points;

  private streakPositions: Float32Array;
  private streakColors: Float32Array;
  private streakGeom: THREE.BufferGeometry;
  private streakLines: THREE.LineSegments;

  // Dynamic multi-segment arcing & bouncing spark trails (single draw call, zero runtime alloc)
  private readonly maxTrails = 260;
  private trails: SparkTrail[] = [];
  private trailPositions: Float32Array;
  private trailColors: Float32Array;
  private trailGeom: THREE.BufferGeometry;
  private trailLines: THREE.LineSegments;
  private trailCursor = 0;

  private readonly maxEmbers = 180;
  private emberPositions: Float32Array;
  private emberPhases: Float32Array;
  private emberGeom: THREE.BufferGeometry;
  private emberPoints: THREE.Points;

  // Volumetric layered smoke plumes rising from hearth & quench trough
  private smokeGroup = new THREE.Group();
  private smokePuffs: SmokePuff[] = [];

  // Quench steam plumes (fine rising mist + thick billowing volumetric clouds)
  private readonly maxSteam = 300;
  private steams: SteamPuff[] = [];
  private steamPositions: Float32Array;
  private steamColors: Float32Array;
  private steamGeom: THREE.BufferGeometry;
  private steamPoints: THREE.Points;

  private quenchCloudGroup = new THREE.Group();
  private quenchClouds: QuenchCloudPuff[] = [];
  private quenchCloudCursor = 0;

  private bubbleGroup = new THREE.Group();
  private bubbles: QuenchBubble[] = [];
  private bubbleCursor = 0;

  private shockwaves: ShockwaveRing[] = [];
  private shardsGroup = new THREE.Group();
  private shards: Shard[] = [];
  private shardGeom: THREE.BufferGeometry;

  private elapsed = 0;

  constructor(scene: THREE.Scene) {
    const glowTex = createSoftGlowTexture();
    const steamTex = createSteamTexture();
    const smokeTex = createVolumetricSmokeTexture();

    // 1. Sparks (additive HDR-blooming point cloud + velocity-stretched streak lines)
    this.sparkPositions = new Float32Array(this.maxSparks * 3);
    this.sparkColors = new Float32Array(this.maxSparks * 3);
    this.streakPositions = new Float32Array(this.maxSparks * 6);
    this.streakColors = new Float32Array(this.maxSparks * 6);

    for (let i = 0; i < this.maxSparks; i++) {
      this.sparks.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        prevPos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        color: new THREE.Color(1, 0.7, 0.2),
        streakScale: 1.0,
      });
      this.sparkPositions[i * 3 + 1] = -10;
      this.streakPositions[i * 6 + 1] = -10;
      this.streakPositions[i * 6 + 4] = -10;
    }

    this.sparkGeom = new THREE.BufferGeometry();
    this.sparkGeom.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkGeom.setAttribute('color', new THREE.BufferAttribute(this.sparkColors, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.044,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.sparkPoints = new THREE.Points(this.sparkGeom, sparkMat);
    this.sparkPoints.frustumCulled = false;
    scene.add(this.sparkPoints);

    this.streakGeom = new THREE.BufferGeometry();
    this.streakGeom.setAttribute('position', new THREE.BufferAttribute(this.streakPositions, 3));
    this.streakGeom.setAttribute('color', new THREE.BufferAttribute(this.streakColors, 3));
    const streakMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.streakLines = new THREE.LineSegments(this.streakGeom, streakMat);
    this.streakLines.frustumCulled = false;
    scene.add(this.streakLines);

    // 1b. Multi-segment dynamic glowing spark trails (gold -> ember-orange arcs)
    const trailVerts = this.maxTrails * TRAIL_SEGS * 2;
    this.trailPositions = new Float32Array(trailVerts * 3);
    this.trailColors = new Float32Array(trailVerts * 3);
    for (let i = 0; i < this.maxTrails; i++) {
      const history = new Float32Array(TRAIL_POINTS * 3);
      for (let p = 0; p < TRAIL_POINTS; p++) {
        history[p * 3 + 1] = -10;
      }
      this.trails.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        bounces: 0,
        headColor: new THREE.Color(2.45, 1.92, 0.78),
        midColor: new THREE.Color(2.1, 1.05, 0.22),
        tailColor: new THREE.Color(1.45, 0.32, 0.04),
        history,
        sampleAccum: 0,
      });
      const base = i * TRAIL_SEGS * 6;
      for (let s = 0; s < TRAIL_SEGS; s++) {
        this.trailPositions[base + s * 6 + 1] = -10;
        this.trailPositions[base + s * 6 + 4] = -10;
      }
    }
    this.trailGeom = new THREE.BufferGeometry();
    this.trailGeom.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.trailGeom.setAttribute('color', new THREE.BufferAttribute(this.trailColors, 3));
    const trailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.trailLines = new THREE.LineSegments(this.trailGeom, trailMat);
    this.trailLines.frustumCulled = false;
    scene.add(this.trailLines);

    // 2. Ambient Hearth Embers & Workshop Floating Glow Motes
    this.emberPositions = new Float32Array(this.maxEmbers * 3);
    this.emberPhases = new Float32Array(this.maxEmbers);
    for (let i = 0; i < this.maxEmbers; i++) {
      this.emberPhases[i] = Math.random() * Math.PI * 2;
      const inHearth = i < 125;
      this.emberPositions[i * 3] = inHearth
        ? -1.25 + (Math.random() - 0.5) * 1.6
        : (Math.random() - 0.5) * 4.4;
      this.emberPositions[i * 3 + 1] = 0.72 + Math.random() * 2.6;
      this.emberPositions[i * 3 + 2] = inHearth
        ? -1.45 + (Math.random() - 0.5) * 1.1
        : -1.8 + Math.random() * 3.0;
    }
    this.emberGeom = new THREE.BufferGeometry();
    this.emberGeom.setAttribute('position', new THREE.BufferAttribute(this.emberPositions, 3));
    const emberMat = new THREE.PointsMaterial({
      size: 0.052,
      map: glowTex,
      color: new THREE.Color(2.4, 0.92, 0.25),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.emberPoints = new THREE.Points(this.emberGeom, emberMat);
    this.emberPoints.frustumCulled = false;
    scene.add(this.emberPoints);

    // 3. Volumetric Rising Smoke Plumes (22 hearth smoke puffs + 8 quench barrel vapor wisps)
    const totalSmoke = 30;
    for (let i = 0; i < totalSmoke; i++) {
      const isHearth = i < 22;
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: isHearth ? new THREE.Color(0x523426) : new THREE.Color(0x9cb4c8),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        rotation: Math.random() * Math.PI * 2,
      });
      const sprite = new THREE.Sprite(mat);
      this.smokeGroup.add(sprite);
      const puff: SmokePuff = {
        sprite,
        mat,
        vel: new THREE.Vector3(),
        age: Math.random() * (isHearth ? 4.8 : 3.2),
        maxAge: isHearth ? 4.2 + Math.random() * 2.2 : 2.6 + Math.random() * 1.4,
        baseScale: isHearth ? 0.52 + Math.random() * 0.42 : 0.24 + Math.random() * 0.16,
        rotSpeed: (Math.random() - 0.5) * 0.45,
        isHearth,
      };
      this.resetSmokePuff(puff, true);
      this.smokePuffs.push(puff);
    }
    scene.add(this.smokeGroup);

    // 4. Quench Steam Plumes
    this.steamPositions = new Float32Array(this.maxSteam * 3);
    this.steamColors = new Float32Array(this.maxSteam * 3);
    for (let i = 0; i < this.maxSteam; i++) {
      this.steams.push({
        active: false,
        pos: new THREE.Vector3(0, -10, 0),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
      this.steamPositions[i * 3 + 1] = -10;
    }
    this.steamGeom = new THREE.BufferGeometry();
    this.steamGeom.setAttribute('position', new THREE.BufferAttribute(this.steamPositions, 3));
    this.steamGeom.setAttribute('color', new THREE.BufferAttribute(this.steamColors, 3));
    const steamMat = new THREE.PointsMaterial({
      size: 0.44,
      map: steamTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.steamPoints = new THREE.Points(this.steamGeom, steamMat);
    this.steamPoints.frustumCulled = false;
    scene.add(this.steamPoints);

    // 4b. Thick Billowing Volumetric Quench Steam Clouds (72 layered soft smoke sprites)
    for (let i = 0; i < 72; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokeTex,
        color: new THREE.Color(0xe6f2ff),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        rotation: Math.random() * Math.PI * 2,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      this.quenchCloudGroup.add(sprite);
      this.quenchClouds.push({
        active: false,
        sprite,
        mat,
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 1.8,
        baseScale: 0.28,
        endScale: 1.05,
        rotSpeed: 0.3,
        heatRatio: 0.85,
        swirlPhase: Math.random() * Math.PI * 2,
        isGleam: false,
      });
    }
    scene.add(this.quenchCloudGroup);

    // 4c. Dynamic Bubbling Water & Boiling Splash Droplets on Trough Surface (96 3D glossy bubbles)
    const bubbleGeom = new THREE.SphereGeometry(0.014, 10, 8);
    const bubbleMat = new THREE.MeshPhysicalMaterial({
      color: 0xbceaff,
      emissive: new THREE.Color(0x3a98cc),
      emissiveIntensity: 0.35,
      roughness: 0.06,
      metalness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.84,
    });
    for (let i = 0; i < 96; i++) {
      const mesh = new THREE.Mesh(bubbleGeom, bubbleMat);
      mesh.visible = false;
      this.bubbleGroup.add(mesh);
      this.bubbles.push({
        active: false,
        mesh,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        age: 0,
        maxAge: 0.48,
        maxScale: 1.0,
        isDroplet: false,
      });
    }
    scene.add(this.bubbleGroup);

    // 5. Expanding 3D Impact Shockwave & Quench Ripple Rings (pool of 22)
    const ringGeom = new THREE.RingGeometry(0.030, 0.048, 36);
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(2.4, 1.5, 0.45),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(ringGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      this.shockwaves.push({
        mesh,
        mat,
        age: 0,
        maxAge: 0.35,
        maxScale: 5.0,
        active: false,
      });
    }

    // 6. Shatter Shards group
    this.shardGeom = new THREE.TetrahedronGeometry(0.032, 0);
    scene.add(this.shardsGroup);
  }

  private resetSmokePuff(puff: SmokePuff, prewarm = false): void {
    if (puff.isHearth) {
      puff.sprite.position.set(
        -1.22 + (Math.random() - 0.5) * 0.68,
        1.06 + (prewarm ? Math.random() * 1.9 : 0),
        -1.44 + (Math.random() - 0.5) * 0.55
      );
      puff.vel.set(
        (Math.random() - 0.42) * 0.14,
        0.38 + Math.random() * 0.28,
        (Math.random() - 0.5) * 0.10
      );
    } else {
      puff.sprite.position.set(
        0.95 + (Math.random() - 0.5) * 0.32,
        0.74 + (prewarm ? Math.random() * 0.7 : 0),
        0.08 + (Math.random() - 0.5) * 0.32
      );
      puff.vel.set(
        (Math.random() - 0.5) * 0.08,
        0.24 + Math.random() * 0.18,
        (Math.random() - 0.5) * 0.08
      );
    }
    if (!prewarm) {
      puff.age = 0;
    }
  }

  emitSparks(
    origin: THREE.Vector3,
    count: number,
    intensity = 1.0,
    goldSurge = false,
    perfectBurst = false,
    tintRgb?: [number, number, number]
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.maxSparks && spawned < count; i++) {
      const s = this.sparks[i];
      if (s.active) continue;
      s.active = true;
      s.pos.copy(origin);
      s.pos.x += (Math.random() - 0.5) * 0.05;
      s.pos.z += (Math.random() - 0.5) * 0.05;
      s.prevPos.copy(s.pos);

      const angle = Math.random() * Math.PI * 2;
      const isFountain = perfectBurst && spawned % 3 === 0;
      const speed = (isFountain ? 0.8 + Math.random() * 2.2 : 1.1 + Math.random() * 3.5) * intensity;
      const up = (isFountain ? 2.2 + Math.random() * 2.9 : 0.9 + Math.random() * 2.2) * intensity;
      s.vel.set(Math.cos(angle) * speed, up, Math.sin(angle) * speed);
      s.maxLife = (perfectBurst ? 0.50 : 0.34) + Math.random() * 0.58;
      s.life = s.maxLife;
      s.streakScale = perfectBurst ? 1.62 : 1.0;

      if (goldSurge) {
        s.color.setRGB(1.95, 1.35 + Math.random() * 0.45, 0.42 + Math.random() * 0.32);
      } else if (tintRgb) {
        const j = 0.84 + Math.random() * 0.35;
        s.color.setRGB(tintRgb[0] * j, tintRgb[1] * j, tintRgb[2] * j);
      } else if (perfectBurst) {
        s.color.setRGB(1.75, 0.98 + Math.random() * 0.48, 0.26 + Math.random() * 0.24);
      } else {
        s.color.setRGB(1.45, 0.65 + Math.random() * 0.40, 0.14 + Math.random() * 0.16);
      }
      spawned++;
    }
  }

  /**
   * Spawns dynamic multi-segment glowing spark trails that arc outward,
   * skim/bounce/scatter across the steel anvil surface and stone workshop floor,
   * and fade from incandescent gold to rich ember-orange.
   */
  emitSparkTrails(
    origin: THREE.Vector3,
    count: number,
    intensity = 1.0,
    goldSurge = false,
    perfectBurst = false,
    tintRgb?: [number, number, number]
  ): void {
    for (let n = 0; n < count; n++) {
      const idx = this.trailCursor;
      this.trailCursor = (this.trailCursor + 1) % this.maxTrails;
      const t = this.trails[idx];
      t.active = true;
      t.bounces = 0;
      t.sampleAccum = 0;
      t.pos.copy(origin);
      t.pos.x += (Math.random() - 0.5) * 0.04;
      t.pos.y += 0.008;
      t.pos.z += (Math.random() - 0.5) * 0.04;

      // Mix of skimming anvil-scatters (~40%) and sweeping high floor-arcs (~60%)
      const angle = Math.random() * Math.PI * 2;
      const isAnvilSkimmer = n % 5 < 2;
      const speed = isAnvilSkimmer
        ? (1.15 + Math.random() * 2.1) * intensity
        : (1.45 + Math.random() * 2.85) * intensity;
      const up = isAnvilSkimmer
        ? (0.42 + Math.random() * 0.85) * intensity
        : (1.55 + Math.random() * 2.35) * intensity;
      t.vel.set(Math.cos(angle) * speed, up, Math.sin(angle) * speed);

      t.maxLife = (perfectBurst ? 0.72 : 0.48) + Math.random() * 0.58;
      t.life = t.maxLife;

      if (goldSurge) {
        t.headColor.setRGB(2.6, 2.15, 0.95);
        t.midColor.setRGB(2.35, 1.48, 0.34);
        t.tailColor.setRGB(1.65, 0.58, 0.08);
      } else if (tintRgb) {
        t.headColor.setRGB(
          Math.min(2.6, tintRgb[0] * 1.25 + 0.45),
          Math.min(2.4, tintRgb[1] * 1.15 + 0.35),
          Math.min(2.6, tintRgb[2] * 1.15 + 0.25)
        );
        t.midColor.setRGB(tintRgb[0] * 1.05, tintRgb[1] * 0.88, tintRgb[2] * 0.75);
        t.tailColor.setRGB(1.45, 0.38, 0.08);
      } else if (perfectBurst) {
        // White-gold head -> molten gold -> ember-orange tail
        t.headColor.setRGB(2.55, 2.02, 0.82);
        t.midColor.setRGB(2.25, 1.18, 0.24);
        t.tailColor.setRGB(1.55, 0.34, 0.04);
      } else {
        // Warm gold head -> deep ember-orange tail
        t.headColor.setRGB(2.15, 1.45, 0.42);
        t.midColor.setRGB(1.85, 0.78, 0.14);
        t.tailColor.setRGB(1.25, 0.24, 0.03);
      }

      // Initialize all trail history samples at spawn point
      for (let p = 0; p < TRAIL_POINTS; p++) {
        t.history[p * 3] = t.pos.x;
        t.history[p * 3 + 1] = t.pos.y;
        t.history[p * 3 + 2] = t.pos.z;
      }
    }
  }

  emitShockwave(
    origin: THREE.Vector3,
    r: number,
    g: number,
    b: number,
    maxScale = 5.5,
    maxAge = 0.34
  ): void {
    const slot = this.shockwaves.find((sw) => !sw.active) || this.shockwaves[0];
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.maxScale = maxScale;
    slot.mesh.visible = true;
    slot.mesh.position.copy(origin);
    slot.mesh.scale.setScalar(0.6);
    slot.mat.color.setRGB(r, g, b);
    slot.mat.opacity = 0.95;
  }

  emitSteam(origin: THREE.Vector3, count: number): void {
    let spawned = 0;
    for (let i = 0; i < this.maxSteam && spawned < count; i++) {
      const p = this.steams[i];
      if (p.active) continue;
      p.active = true;
      p.pos.copy(origin);
      p.pos.x += (Math.random() - 0.5) * 0.24;
      p.pos.z += (Math.random() - 0.5) * 0.24;
      p.vel.set(
        (Math.random() - 0.5) * 0.44,
        0.90 + Math.random() * 1.0,
        (Math.random() - 0.5) * 0.44
      );
      p.maxLife = 0.90 + Math.random() * 0.80;
      p.life = p.maxLife;
      spawned++;
    }
  }

  /**
   * Spawns thick, billowing volumetric steam clouds rising from the quench trough
   * and enveloping the plunged blade. Density, size, speed, and warm base under-glow
   * scale dynamically with blade heatRatio (0..1). When isGleam is true (Perfect Quench),
   * emits luminous cyan-gold silver steam plumes that billow higher and linger longer.
   */
  emitQuenchVolumetricSteam(
    origin: THREE.Vector3,
    heatRatio = 0.85,
    count = 8,
    isGleam = false
  ): void {
    const h = Math.max(0.2, Math.min(1.0, heatRatio));
    const scaledCount = Math.max(3, Math.round(count * (0.55 + h * 0.9)));

    for (let n = 0; n < scaledCount; n++) {
      const idx = this.quenchCloudCursor;
      this.quenchCloudCursor = (this.quenchCloudCursor + 1) % this.quenchClouds.length;
      const puff = this.quenchClouds[idx];
      puff.active = true;
      puff.age = 0;
      puff.isGleam = isGleam;
      puff.maxAge = (isGleam ? 1.85 + Math.random() * 1.1 : 1.45 + Math.random() * 1.05) * (0.82 + h * 0.42);
      puff.heatRatio = h;
      puff.baseScale = (0.28 + Math.random() * 0.18) * (0.72 + h * 0.55);
      puff.endScale = puff.baseScale * (isGleam ? 3.2 + h * 1.55 : 2.85 + h * 1.5);
      puff.rotSpeed = (Math.random() - 0.5) * (0.95 + h * 0.65);
      puff.swirlPhase = Math.random() * Math.PI * 2;

      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * (isGleam ? 0.27 : 0.23);
      puff.sprite.position.set(
        origin.x + Math.cos(ang) * rad,
        origin.y + 0.02 + Math.random() * 0.10,
        origin.z + Math.sin(ang) * rad
      );
      puff.vel.set(
        Math.cos(ang) * (0.16 + Math.random() * 0.30) * (0.65 + h * 0.55),
        (isGleam ? 0.72 : 0.58) + Math.random() * (0.65 * (0.65 + h * 0.65)),
        Math.sin(ang) * (0.16 + Math.random() * 0.30) * (0.65 + h * 0.55)
      );
      puff.mat.rotation = Math.random() * Math.PI * 2;
      puff.sprite.visible = true;
    }

    // Also layer crisp fine mist particles around the volumetric cloud core
    this.emitSteam(origin, Math.round((isGleam ? 10 : 6) + h * 14));
  }

  /**
   * Spawns dynamic boiling water bubbles & splashing micro-droplets across the
   * quench trough surface, scaled by blade heatRatio (0..1).
   */
  emitQuenchBubbles(origin: THREE.Vector3, heatRatio = 0.85, count = 10): void {
    const h = Math.max(0.2, Math.min(1.0, heatRatio));
    const scaledCount = Math.max(3, Math.round(count * (0.5 + h * 0.95)));

    for (let n = 0; n < scaledCount; n++) {
      const idx = this.bubbleCursor;
      this.bubbleCursor = (this.bubbleCursor + 1) % this.bubbles.length;
      const b = this.bubbles[idx];
      b.active = true;
      b.age = 0;
      const isDroplet = n % 3 === 0;
      b.isDroplet = isDroplet;

      const ang = Math.random() * Math.PI * 2;
      // Concentrate boiling cluster near blade entry center with outer foaming ring
      const rad = (n % 2 === 0 ? Math.random() * 0.14 : 0.10 + Math.random() * 0.16);
      b.pos.set(
        origin.x + Math.cos(ang) * rad,
        origin.y + (isDroplet ? 0.012 : -0.006),
        origin.z + Math.sin(ang) * rad
      );

      if (isDroplet) {
        const speed = (0.38 + Math.random() * 0.62) * (0.62 + h * 0.72);
        b.vel.set(
          Math.cos(ang) * speed,
          (0.72 + Math.random() * 1.05) * (0.62 + h * 0.72),
          Math.sin(ang) * speed
        );
        b.maxAge = 0.30 + Math.random() * 0.26;
        b.maxScale = (0.46 + Math.random() * 0.40) * (0.72 + h * 0.45);
      } else {
        b.vel.set(
          Math.cos(ang) * (0.06 + Math.random() * 0.12),
          (0.14 + Math.random() * 0.26) * (0.68 + h * 0.65),
          Math.sin(ang) * (0.06 + Math.random() * 0.12)
        );
        b.maxAge = 0.24 + Math.random() * 0.32;
        b.maxScale = (0.72 + Math.random() * 0.98) * (0.68 + h * 0.68);
      }

      b.mesh.position.copy(b.pos);
      b.mesh.scale.setScalar(0.12);
      b.mesh.visible = true;
    }
  }

  emitBladeShatter(origin: THREE.Vector3, emissiveHex: number): void {
    this.clearShards();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x9aa4b0,
      metalness: 0.92,
      roughness: 0.25,
      emissive: new THREE.Color(emissiveHex),
      emissiveIntensity: 1.8,
    });

    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(this.shardGeom, mat);
      m.position.set(
        origin.x + (Math.random() - 0.5) * 0.55,
        origin.y + 0.03 + Math.random() * 0.04,
        origin.z + (Math.random() - 0.5) * 0.08
      );
      m.scale.set(
        0.8 + Math.random() * 1.4,
        0.3 + Math.random() * 0.4,
        0.6 + Math.random() * 1.0
      );
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      this.shardsGroup.add(m);
      this.shards.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 2.2,
          1.4 + Math.random() * 1.8,
          (Math.random() - 0.5) * 2.0
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        ),
        life: 3.5,
      });
    }
    this.emitSparks(origin, 130, 1.48, false, true);
    this.emitSparkTrails(origin, 36, 1.35, false, true);
  }

  clearShards(): void {
    for (const s of this.shards) {
      this.shardsGroup.remove(s.mesh);
    }
    this.shards = [];
  }

  update(dt: number, surgeActive: boolean): void {
    this.elapsed += dt;

    // 1. Update sparks + velocity-stretched incandescent streak trails
    for (let i = 0; i < this.maxSparks; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.sparkPositions[i * 3 + 1] = -10;
        this.streakPositions[i * 6 + 1] = -10;
        this.streakPositions[i * 6 + 4] = -10;
        continue;
      }

      s.prevPos.copy(s.pos);
      s.vel.y -= 7.2 * dt;
      s.vel.multiplyScalar(Math.max(0, 1 - 1.05 * dt));
      s.pos.addScaledVector(s.vel, dt);

      const onAnvil = Math.abs(s.pos.x) < 0.45 && Math.abs(s.pos.z) < 0.15;
      if (onAnvil && s.pos.y < 1.01 && s.prevPos.y >= 0.96 && s.vel.y < 0) {
        s.pos.y = 1.01;
        s.vel.y *= -0.48;
        s.vel.x = s.vel.x * 0.84 + (Math.random() - 0.5) * 0.35;
        s.vel.z = s.vel.z * 0.84 + (Math.random() - 0.5) * 0.35;
      } else if (s.pos.y < 0.02 && s.vel.y < 0) {
        s.pos.y = 0.02;
        s.vel.y *= -0.42;
        s.vel.x = s.vel.x * 0.82 + (Math.random() - 0.5) * 0.25;
        s.vel.z = s.vel.z * 0.82 + (Math.random() - 0.5) * 0.25;
      }

      const fade = Math.max(0, s.life / s.maxLife);
      const r = s.color.r * fade;
      const g = s.color.g * fade * fade;
      const b = s.color.b * fade * fade;

      const p3 = i * 3;
      this.sparkPositions[p3] = s.pos.x;
      this.sparkPositions[p3 + 1] = s.pos.y;
      this.sparkPositions[p3 + 2] = s.pos.z;
      this.sparkColors[p3] = r;
      this.sparkColors[p3 + 1] = g;
      this.sparkColors[p3 + 2] = b;

      const tailLen = Math.min(0.18, 0.028 * s.streakScale);
      const tx = s.pos.x - s.vel.x * tailLen;
      const ty = s.pos.y - s.vel.y * tailLen;
      const tz = s.pos.z - s.vel.z * tailLen;

      const p6 = i * 6;
      this.streakPositions[p6] = s.pos.x;
      this.streakPositions[p6 + 1] = s.pos.y;
      this.streakPositions[p6 + 2] = s.pos.z;
      this.streakPositions[p6 + 3] = tx;
      this.streakPositions[p6 + 4] = ty;
      this.streakPositions[p6 + 5] = tz;

      this.streakColors[p6] = r;
      this.streakColors[p6 + 1] = g;
      this.streakColors[p6 + 2] = b;
      this.streakColors[p6 + 3] = r * 0.25;
      this.streakColors[p6 + 4] = g * 0.12;
      this.streakColors[p6 + 5] = b * 0.12;
    }
    this.sparkGeom.attributes.position.needsUpdate = true;
    this.sparkGeom.attributes.color.needsUpdate = true;
    this.streakGeom.attributes.position.needsUpdate = true;
    this.streakGeom.attributes.color.needsUpdate = true;

    // 1b. Update multi-segment dynamic glowing spark trails
    let anyTrailDirty = false;
    for (let i = 0; i < this.maxTrails; i++) {
      const t = this.trails[i];
      if (!t.active) continue;
      anyTrailDirty = true;
      t.life -= dt;
      const base = i * TRAIL_SEGS * 6;
      if (t.life <= 0) {
        t.active = false;
        for (let s = 0; s < TRAIL_SEGS; s++) {
          this.trailPositions[base + s * 6 + 1] = -10;
          this.trailPositions[base + s * 6 + 4] = -10;
        }
        continue;
      }

      const prevY = t.pos.y;
      t.vel.y -= 7.6 * dt;
      t.vel.multiplyScalar(Math.max(0, 1 - 0.88 * dt));
      t.pos.addScaledVector(t.vel, dt);

      // Bounce & scatter across the steel anvil surface or stone workshop floor
      const onAnvil = Math.abs(t.pos.x) < 0.46 && Math.abs(t.pos.z) < 0.155;
      if (onAnvil && t.pos.y < 1.014 && prevY >= 0.96 && t.vel.y < 0) {
        t.pos.y = 1.014;
        t.vel.y *= -(0.44 + Math.random() * 0.18);
        t.vel.x = t.vel.x * 0.86 + (Math.random() - 0.5) * 0.62;
        t.vel.z = t.vel.z * 0.86 + (Math.random() - 0.5) * 0.62;
        if (t.bounces === 0 && Math.abs(t.vel.y) > 0.35) {
          this.emitSparks(t.pos, 2, 0.42, false, false);
        }
        t.bounces++;
      } else if (t.pos.y < 0.018 && t.vel.y < 0) {
        t.pos.y = 0.018;
        t.vel.y *= -(0.38 + Math.random() * 0.16);
        t.vel.x = t.vel.x * 0.84 + (Math.random() - 0.5) * 0.42;
        t.vel.z = t.vel.z * 0.84 + (Math.random() - 0.5) * 0.42;
        if (t.bounces < 2 && Math.abs(t.vel.y) > 0.3) {
          this.emitSparks(t.pos, 1, 0.35, false, false);
        }
        t.bounces++;
      }

      // Shift history buffer smoothly (~60 Hz sample cadence for crisp curved ribbons)
      t.sampleAccum += dt;
      if (t.sampleAccum >= 0.014) {
        t.sampleAccum = 0;
        for (let p = TRAIL_POINTS - 1; p > 0; p--) {
          t.history[p * 3] = t.history[(p - 1) * 3];
          t.history[p * 3 + 1] = t.history[(p - 1) * 3 + 1];
          t.history[p * 3 + 2] = t.history[(p - 1) * 3 + 2];
        }
      }
      t.history[0] = t.pos.x;
      t.history[1] = t.pos.y;
      t.history[2] = t.pos.z;

      const lifeFade = Math.max(0, t.life / t.maxLife);
      const lifeGlow = Math.pow(lifeFade, 0.85);

      for (let s = 0; s < TRAIL_SEGS; s++) {
        const segBase = base + s * 6;
        const h0 = s * 3;
        const h1 = (s + 1) * 3;

        this.trailPositions[segBase] = t.history[h0];
        this.trailPositions[segBase + 1] = t.history[h0 + 1];
        this.trailPositions[segBase + 2] = t.history[h0 + 2];
        this.trailPositions[segBase + 3] = t.history[h1];
        this.trailPositions[segBase + 4] = t.history[h1 + 1];
        this.trailPositions[segBase + 5] = t.history[h1 + 2];

        const f0 = s / TRAIL_SEGS;
        const f1 = (s + 1) / TRAIL_SEGS;
        const a0 = (1 - f0 * 0.82) * lifeGlow;
        const a1 = (1 - f1 * 0.92) * lifeGlow;

        // Interpolate Head (white-gold) -> Mid (molten gold) -> Tail (ember-orange)
        const c0r = f0 < 0.45
          ? THREE.MathUtils.lerp(t.headColor.r, t.midColor.r, f0 / 0.45)
          : THREE.MathUtils.lerp(t.midColor.r, t.tailColor.r, (f0 - 0.45) / 0.55);
        const c0g = f0 < 0.45
          ? THREE.MathUtils.lerp(t.headColor.g, t.midColor.g, f0 / 0.45)
          : THREE.MathUtils.lerp(t.midColor.g, t.tailColor.g, (f0 - 0.45) / 0.55);
        const c0b = f0 < 0.45
          ? THREE.MathUtils.lerp(t.headColor.b, t.midColor.b, f0 / 0.45)
          : THREE.MathUtils.lerp(t.midColor.b, t.tailColor.b, (f0 - 0.45) / 0.55);

        const c1r = f1 < 0.45
          ? THREE.MathUtils.lerp(t.headColor.r, t.midColor.r, f1 / 0.45)
          : THREE.MathUtils.lerp(t.midColor.r, t.tailColor.r, (f1 - 0.45) / 0.55);
        const c1g = f1 < 0.45
          ? THREE.MathUtils.lerp(t.headColor.g, t.midColor.g, f1 / 0.45)
          : THREE.MathUtils.lerp(t.midColor.g, t.tailColor.g, (f1 - 0.45) / 0.55);
        const c1b = f1 < 0.45
          ? THREE.MathUtils.lerp(t.headColor.b, t.midColor.b, f1 / 0.45)
          : THREE.MathUtils.lerp(t.midColor.b, t.tailColor.b, (f1 - 0.45) / 0.55);

        this.trailColors[segBase] = c0r * a0;
        this.trailColors[segBase + 1] = c0g * a0;
        this.trailColors[segBase + 2] = c0b * a0;
        this.trailColors[segBase + 3] = c1r * a1;
        this.trailColors[segBase + 4] = c1g * a1;
        this.trailColors[segBase + 5] = c1b * a1;
      }
    }
    if (anyTrailDirty) {
      this.trailGeom.attributes.position.needsUpdate = true;
      this.trailGeom.attributes.color.needsUpdate = true;
    }

    // 2. Update ambient rising embers & workshop motes
    const emberSpeed = surgeActive ? 1.18 : 0.44;
    for (let i = 0; i < this.maxEmbers; i++) {
      const idx = i * 3;
      const inHearth = i < 125;
      const speed = inHearth ? emberSpeed : 0.16;
      this.emberPositions[idx + 1] += speed * dt;
      this.emberPositions[idx] +=
        Math.sin(this.elapsed * (inHearth ? 2.4 : 1.1) + this.emberPhases[i]) *
        (surgeActive ? 0.28 : 0.14) *
        dt;
      if (this.emberPositions[idx + 1] > 3.3) {
        this.emberPositions[idx] = inHearth
          ? -1.25 + (Math.random() - 0.5) * 1.5
          : (Math.random() - 0.5) * 4.4;
        this.emberPositions[idx + 1] = inHearth ? 0.85 : 0.5;
        this.emberPositions[idx + 2] = inHearth
          ? -1.45 + (Math.random() - 0.5) * 1.0
          : -1.8 + Math.random() * 3.0;
      }
    }
    this.emberGeom.attributes.position.needsUpdate = true;

    // 3. Update volumetric hearth smoke plumes & quench barrel vapor
    const smokeSpeedBoost = surgeActive ? 1.4 : 1.0;
    for (let i = 0; i < this.smokePuffs.length; i++) {
      const puff = this.smokePuffs[i];
      puff.age += dt * smokeSpeedBoost;
      if (puff.age >= puff.maxAge) {
        this.resetSmokePuff(puff, false);
      }
      const t = puff.age / puff.maxAge; // 0..1
      puff.sprite.position.addScaledVector(puff.vel, dt * smokeSpeedBoost);
      puff.sprite.position.x += Math.sin(this.elapsed * 0.9 + i * 1.3) * 0.08 * dt;
      puff.mat.rotation += puff.rotSpeed * dt;

      const scale = puff.baseScale * (0.65 + t * (puff.isHearth ? 2.35 : 1.55));
      puff.sprite.scale.set(scale, scale, 1);

      const envelope = Math.sin(t * Math.PI);
      if (puff.isHearth) {
        // Warm ember-lit smoke near hearth coals -> cool charcoal soot higher up
        const emberLift = Math.max(0, 1 - t * 2.0);
        puff.mat.color.setRGB(
          0.22 + emberLift * (surgeActive ? 0.62 : 0.44),
          0.17 + emberLift * (surgeActive ? 0.28 : 0.16),
          0.16 + emberLift * 0.06
        );
        puff.mat.opacity = envelope * (surgeActive ? 0.44 : 0.36);
      } else {
        puff.mat.color.setRGB(0.72, 0.82, 0.92);
        puff.mat.opacity = envelope * 0.18;
      }
    }

    // 4. Update quench steam
    for (let i = 0; i < this.maxSteam; i++) {
      const p = this.steams[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.steamPositions[i * 3 + 1] = -10;
        continue;
      }
      p.pos.addScaledVector(p.vel, dt);
      p.vel.x *= Math.max(0, 1 - 1.4 * dt);
      p.vel.z *= Math.max(0, 1 - 1.4 * dt);
      const fade = Math.sin((p.life / p.maxLife) * Math.PI);
      this.steamPositions[i * 3] = p.pos.x;
      this.steamPositions[i * 3 + 1] = p.pos.y;
      this.steamPositions[i * 3 + 2] = p.pos.z;
      this.steamColors[i * 3] = 0.88 * fade;
      this.steamColors[i * 3 + 1] = 0.92 * fade;
      this.steamColors[i * 3 + 2] = 0.98 * fade;
    }
    this.steamGeom.attributes.position.needsUpdate = true;
    this.steamGeom.attributes.color.needsUpdate = true;

    // 4b. Update thick billowing volumetric quench steam clouds
    for (let i = 0; i < this.quenchClouds.length; i++) {
      const puff = this.quenchClouds[i];
      if (!puff.active) continue;
      puff.age += dt;
      if (puff.age >= puff.maxAge) {
        puff.active = false;
        puff.sprite.visible = false;
        continue;
      }
      const t = puff.age / puff.maxAge;
      const easeOut = 1 - Math.pow(1 - t, 2);
      puff.sprite.position.addScaledVector(puff.vel, dt);
      puff.vel.x *= Math.max(0, 1 - 1.3 * dt);
      puff.vel.z *= Math.max(0, 1 - 1.3 * dt);
      puff.vel.y = Math.max(0.28, puff.vel.y - 0.12 * dt);
      puff.sprite.position.x += Math.sin(this.elapsed * 2.4 + puff.swirlPhase) * 0.14 * dt;
      puff.sprite.position.z += Math.cos(this.elapsed * 2.1 + puff.swirlPhase) * 0.11 * dt;
      puff.mat.rotation += puff.rotSpeed * dt;

      const scale = THREE.MathUtils.lerp(puff.baseScale, puff.endScale, easeOut);
      puff.sprite.scale.set(scale, scale, 1);

      // Dense billow opacity peaking fast then gently dissipating
      const fadeIn = Math.min(1, t * 5.8);
      const fadeOut = Math.pow(Math.max(0, 1 - t), puff.isGleam ? 1.18 : 1.28);
      puff.mat.opacity = fadeIn * fadeOut * (puff.isGleam ? 0.46 + puff.heatRatio * 0.22 : 0.36 + puff.heatRatio * 0.24);

      if (puff.isGleam) {
        // Gleaming cyan-white-gold luminous vapor on Perfect Quench
        const shimmer = Math.max(0, 1 - t * 2.1);
        puff.mat.color.setRGB(
          0.84 + shimmer * 0.16,
          0.96 + shimmer * 0.04,
          1.0
        );
      } else {
        // Subtle warm hot-metal under-glow near the trough that cools into bright silver-white steam
        const warmLift = Math.max(0, 1 - t * 2.8) * puff.heatRatio;
        puff.mat.color.setRGB(
          0.88 + warmLift * 0.12,
          0.92 + warmLift * 0.02,
          0.98 - warmLift * 0.18
        );
      }
    }

    // 4c. Update boiling water bubbles & splashing micro-droplets
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      if (!b.active) continue;
      b.age += dt;
      if (b.age >= b.maxAge) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      const t = b.age / b.maxAge;
      if (b.isDroplet) {
        b.vel.y -= 5.4 * dt;
        b.pos.addScaledVector(b.vel, dt);
        const sc = b.maxScale * (1 - t * 0.65);
        b.mesh.scale.setScalar(Math.max(0.05, sc));
      } else {
        b.pos.addScaledVector(b.vel, dt);
        b.vel.y *= Math.max(0, 1 - 1.8 * dt);
        // Swell rapidly then pop at surface
        const popCurve = t < 0.78 ? Math.sin((t / 0.78) * (Math.PI * 0.5)) : (1 - t) / 0.22;
        b.mesh.scale.setScalar(Math.max(0.05, b.maxScale * popCurve));
      }
      b.mesh.position.copy(b.pos);
    }

    // 5. Update expanding 3D shockwaves & quench ripples
    for (const sw of this.shockwaves) {
      if (!sw.active) continue;
      sw.age += dt;
      if (sw.age >= sw.maxAge) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      const t = sw.age / sw.maxAge;
      const eased = 1 - Math.pow(1 - t, 3);
      sw.mesh.scale.setScalar(0.6 + eased * sw.maxScale);
      sw.mat.opacity = (1 - t) * (1 - t) * 0.92;
    }

    // 6. Update 3D shatter shards
    for (const s of this.shards) {
      s.life -= dt;
      s.vel.y -= 7.8 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.mesh.rotation.x += s.rotVel.x * dt;
      s.mesh.rotation.y += s.rotVel.y * dt;
      s.mesh.rotation.z += s.rotVel.z * dt;

      const onAnvil = Math.abs(s.mesh.position.x) < 0.42 && Math.abs(s.mesh.position.z) < 0.14;
      const floorY = onAnvil ? 1.015 : 0.02;
      if (s.mesh.position.y < floorY && s.vel.y < 0) {
        s.mesh.position.y = floorY;
        s.vel.y *= -0.32;
        s.vel.x *= 0.72;
        s.vel.z *= 0.72;
        s.rotVel.multiplyScalar(0.65);
      }
    }
  }
}
