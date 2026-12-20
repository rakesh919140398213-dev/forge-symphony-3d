import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { APPRENTICES, getApprenticeConfig, WORKSHOP_SPACES } from './apprentices';
import { METALS, PERFECT_WINDOW } from './tracks';
import { ForgeParticles } from './particles';
import {
  createDragonsteelPBR,
  createLeatherPBR,
  createMeteoricIronPBR,
  createQuenchWaterNormal,
  type ProceduralPBRSet,
} from './proceduralTextures';
import {
  animateBladeElementalGlow,
  createBladeElementalGlow,
  getEnchantmentConfig,
  type BladeElementalGlowHandle,
} from './enchanting';
import {
  createBladeRuneOverlay,
  renderRuneTexture,
  RUNE_STYLES,
} from './runeSystem';
import { getForgingToolConfig, TRAVELING_VISITORS } from './visitors';
import type {
  ApprenticeId,
  ApprenticeTask,
  BladeSilhouette,
  CelestialSpiritBuffType,
  ForgeSpiritBuffType,
  ForgedBladeRecord,
  ForgingToolId,
  GameScreen,
  LightingPresetId,
  MetalId,
  MythicEnchantmentId,
  NoteEvent,
  QuenchOutcome,
  RuneEngravingData,
  RuneStyleId,
  VisitorId,
  WorkshopSpaceId,
} from './types';

interface HotspotVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  outerRing: THREE.Mesh;
  targetRing: THREE.Mesh;
  swipeTrack: THREE.Mesh;
  swipeArrow: THREE.Mesh;
  holdArc: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  outerMat: THREE.MeshBasicMaterial;
  targetMat: THREE.MeshBasicMaterial;
  trackMat: THREE.MeshBasicMaterial;
}

interface WallBladeSlot {
  index: number;
  record: ForgedBladeRecord;
  group: THREE.Group;
  bladeMat: THREE.MeshPhysicalMaterial;
  baseEmissiveIntensity: number;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  elementalGlow?: BladeElementalGlowHandle;
}

interface GalleryPillarSlot {
  index: number;
  pillarPos: THREE.Vector3;
  mountAnchor: THREE.Group;
  bladeRoot: THREE.Group | null;
  record: ForgedBladeRecord | null;
  elementalGlow: BladeElementalGlowHandle | null;
  coneMat: THREE.MeshBasicMaterial;
  velvetMat: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
}

interface ApprenticeRig {
  root: THREE.Group;
  torso: THREE.Object3D | null;
  head: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  tunicMats: THREE.MeshStandardMaterial[];
  apronMats: THREE.MeshStandardMaterial[];
}

const ANVIL_Y = 1.015;
const TROUGH_POS = new THREE.Vector3(0.95, 0.72, 0.08);
const ORE_BIN_POS = new THREE.Vector3(0.58, 0, -1.32);
const WALL_CENTER_X = 1.25;
const WALL_CENTER_Y = 1.82;
const WALL_Z = -2.08;
const GALLERY_CENTER = new THREE.Vector3(10.0, 0, -1.5);

const SILHOUETTE_SCALE: Record<BladeSilhouette, [number, number, number]> = {
  dirk: [0.74, 0.92, 0.84],
  arming: [0.96, 1.0, 1.0],
  sabre: [1.04, 0.94, 0.92],
  falchion: [1.02, 1.06, 1.16],
  odachi: [1.18, 0.92, 0.88],
  claymore: [1.12, 1.08, 1.14],
  greatsword: [1.20, 1.12, 1.20],
};

export class ForgeScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly composer: EffectComposer;
  readonly bloomPass: UnrealBloomPass;
  readonly particles: ForgeParticles;

  private texLoader = new THREE.TextureLoader();
  private gltfLoader = new GLTFLoader();
  private raycaster = new THREE.Raycaster();

  // Loaded & Procedural PBR textures
  private stoneTex!: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
  private steelTex!: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
  private oakTex!: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
  private floorTex!: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
  private damascusTex!: { map: THREE.Texture; normal: THREE.Texture; rough: THREE.Texture };
  private meteoricTex!: ProceduralPBRSet;
  private dragonsteelTex!: ProceduralPBRSet;
  private leatherTex!: ProceduralPBRSet;
  private waterNormalTex!: THREE.CanvasTexture;

  // Dynamic lights
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private anvilFillLight!: THREE.PointLight;
  private arcaneAccentLight!: THREE.PointLight;
  private hearthLight!: THREE.PointLight;
  private hearthSpotLight!: THREE.SpotLight;
  private bladeLight!: THREE.PointLight;
  private surgeLight!: THREE.PointLight;
  private perfectFlashLight!: THREE.PointLight;
  private wallLightLeft!: THREE.PointLight;
  private wallLightRight!: THREE.PointLight;
  private inspectLight!: THREE.PointLight;
  private engraveLight!: THREE.PointLight;
  private spiritLight!: THREE.PointLight;
  private wallLanternMat: THREE.MeshBasicMaterial | null = null;
  private sunShaftMesh: THREE.Mesh | null = null;

  // Mythical Forge Spirit 3D rig (manifested during Legendary Contracts)
  private spiritGroup = new THREE.Group();
  private spiritCoreMat!: THREE.MeshBasicMaterial;
  private spiritAuraMat!: THREE.MeshBasicMaterial;
  private spiritRingA!: THREE.Mesh;
  private spiritRingB!: THREE.Mesh;
  private spiritRingMat!: THREE.MeshBasicMaterial;
  private spiritMotes: THREE.Mesh[] = [];
  private spiritHitMesh!: THREE.Mesh;
  private spiritManifested = false;
  private spiritBuffType: ForgeSpiritBuffType = 'double_accuracy';
  private spiritAppearBlend = 0;
  private spiritParticleTimer = 0;
  private spiritChannelFlash = 0;

  // Mythical Celestial Forge Spirit 3D rig (manifested during Midnight Meteor Showers)
  private celestialSpiritGroup = new THREE.Group();
  private celestialCoreA!: THREE.Mesh;
  private celestialCoreB!: THREE.Mesh;
  private celestialCoreMat!: THREE.MeshBasicMaterial;
  private celestialNebulaMat!: THREE.MeshBasicMaterial;
  private celestialAuraMat!: THREE.MeshBasicMaterial;
  private celestialRingOuter!: THREE.Mesh;
  private celestialRingMid!: THREE.Mesh;
  private celestialRingInner!: THREE.Mesh;
  private celestialRingGoldMat!: THREE.MeshBasicMaterial;
  private celestialRingCyanMat!: THREE.MeshBasicMaterial;
  private celestialMotes: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    radius: number;
    speed: number;
    phase: number;
    inclination: number;
  }> = [];
  private celestialSpiritHitMesh!: THREE.Mesh;
  private celestialSpiritManifested = false;
  private celestialSpiritBuffType: CelestialSpiritBuffType = 'cosmic_precision';
  private celestialSpiritAppearBlend = 0;
  private celestialSpiritParticleTimer = 0;
  private celestialBuffActive = false;

  // Rare Starlight Burst animation meshes & timers (pooled, always in scene)
  private starlightPillarMesh!: THREE.Mesh;
  private starlightPillarMat!: THREE.MeshBasicMaterial;
  private starlightWaveMesh!: THREE.Mesh;
  private starlightWaveMat!: THREE.MeshBasicMaterial;
  private starlightConstellationMesh!: THREE.Mesh;
  private starlightConstellationMat!: THREE.MeshBasicMaterial;
  private starlightBurstTimer = 0;
  private starlightBurstDuration = 2.4;
  private starlightCascadeTimer = 0;
  private starlightCascadeStage = 0;
  private celestialBuffAuraTimer = 0;

  // Atmospheric lighting & space state
  private lightingPreset: LightingPresetId = 'midnight';
  private workshopSpace: WorkshopSpaceId = 'stone_hall';
  private lightingBase = {
    hearthIntensity: 15.5,
    hearthSpotIntensity: 16.0,
    wallLightBase: 3.4,
    wallFlickerAmp: 0.14,
    bloomBase: 0.36,
    fogScale: 1.0,
  };

  // Hero 3D groups
  private anvilGroup = new THREE.Group();
  private hammerPivot = new THREE.Group();
  private bladePivot = new THREE.Group();
  private wallBladesGroup = new THREE.Group();
  private wallSlots: WallBladeSlot[] = [];
  private bladeTemplates = new Map<string, THREE.Object3D>();
  private activeBladeMesh: THREE.Object3D | null = null;
  private activeBladeMat: THREE.MeshPhysicalMaterial | null = null;
  private activeRuneOverlay: {
    group: THREE.Group;
    mat: THREE.MeshBasicMaterial;
    texture: THREE.CanvasTexture;
    canvas: HTMLCanvasElement;
  } | null = null;
  private activeElementalGlow: BladeElementalGlowHandle | null = null;
  private enchantLightColor = new THREE.Color(0xff9a44);

  // Heirloom Gallery Wing (dedicated velvet-lined pillar hall off the main workshop)
  private galleryGroup = new THREE.Group();
  private galleryPillars: GalleryPillarSlot[] = [];
  private galleryAmbientLight!: THREE.PointLight;
  private gallerySpotLight!: THREE.PointLight;
  private galleryInspectedPillar: number | null = null;
  private galleryInspectYaw = 0;
  private galleryInspectPitch = 0;

  // Annual Grand Master Smith Tournament Crowd, Banners & 3D Trophies
  private tournamentCrowdGroup = new THREE.Group();
  private crowdRigs: Array<{
    rig: ApprenticeRig;
    baseY: number;
    phase: number;
    cheerBias: number;
  }> = [];
  private tournamentBannersGroup = new THREE.Group();
  private tournamentBannerMeshes: THREE.Mesh[] = [];
  private tournamentTrophyShelfGroup = new THREE.Group();
  private tournamentActive = false;
  private tournamentCrowdEnergy = 0.6;
  private crowdCheerBurstTimer = 0;

  private engraveHitPlane: THREE.Mesh | null = null;
  private hearthCoalMat: THREE.MeshStandardMaterial | null = null;
  private hearthGlowCone: THREE.Mesh | null = null;
  private bladeHeatHazeMat: THREE.ShaderMaterial | null = null;
  private bladeHeatHazeMesh: THREE.Mesh | null = null;
  private hearthHeatHazeMat: THREE.ShaderMaterial | null = null;
  private waterMesh: THREE.Mesh | null = null;

  // Articulated Bellows & Apprentice Blacksmiths
  private bellowsTopPivot: THREE.Object3D | null = null;
  private bellowsChamberPivot: THREE.Object3D | null = null;
  private apprenticeRigs = new Map<ApprenticeId, ApprenticeRig>();
  private apprenticeTaskMap: Partial<Record<ApprenticeId, ApprenticeTask>> = {};
  private hiredApprenticeIds: ApprenticeId[] = [];
  private rivalRig: ApprenticeRig | null = null;
  private rivalryActive = false;
  private visitorRig: ApprenticeRig | null = null;
  private visitorAuraMesh: THREE.Mesh | null = null;
  private visitorPresent = false;
  private bellowsPumpPhase = 0;
  private bellowsBoostTimer = 0;
  private quenchAssistTimer = 0;
  private oreSparkTimer = 0;

  // Skylight & Midnight Meteor Shower 3D visuals
  private skylightShaderMat: THREE.ShaderMaterial | null = null;
  private meteorShowerActive = false;
  private meteorShowerBlend = 0;
  private meteorStreaks: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    active: boolean;
    age: number;
    life: number;
    startPos: THREE.Vector3;
    vel: THREE.Vector3;
  }> = [];
  private meteorSpawnCooldown = 0;
  private meteorShardGroup = new THREE.Group();
  private meteorShardHitMesh: THREE.Mesh | null = null;
  private meteorShardHalo: THREE.Mesh | null = null;
  private meteorShardVisible = false;
  private celestialAuraTimer = 0;

  // Unique Forging Tools & Guestbook 3D Plaque Display
  private hammerSteelMats: THREE.MeshStandardMaterial[] = [];
  private bellowsAccentMats: THREE.MeshStandardMaterial[] = [];
  private runeTongsGroup = new THREE.Group();
  private guestbookPlaqueMeshes = new Map<VisitorId, THREE.Mesh>();

  // Hotspot visual pool (up to 8 simultaneous visible notes)
  private hotspotPool: HotspotVisual[] = [];

  // Animation states
  private elapsed = 0;
  private cameraTargetPos = new THREE.Vector3(0.05, 1.88, 1.18);
  private cameraTargetLook = new THREE.Vector3(0.05, 0.96, -0.08);
  private currentLook = new THREE.Vector3(0.05, 0.96, -0.08);

  // Screen shake & physical anvil impact micro-shake
  private shakeIntensity = 0;
  private shakeOffset = new THREE.Vector3();
  private anvilRecoil = 0;
  private bladeSquash = 0;

  // Hammer animation state (expressive anticipation -> whip-down -> recoil -> recovery)
  private hammerTargetX = -0.10;
  private hammerCurrentX = -0.10;
  private hammerSwingTimer = 0;
  private readonly hammerSwingDuration = 0.24;
  private hammerMode: 'idle' | 'strike' | 'draw' | 'aside' = 'idle';
  private hammerDrawProgress = 0;

  // Blade quench animation state (0 = on anvil, 1 = plunged in trough)
  private quenchBlend = 0;
  private quenchingNow = false;
  private quenchInSweetSpot = false;
  private quenchHeatRatio = 0.85;
  private quenchSteamTimer = 0;
  private quenchBubbleTimer = 0;
  private quenchLingerTimer = 0;
  private quenchLingerSteamTimer = 0;
  private bladeHeatFlash = 0;
  private perfectFlash = 0;
  private quenchRippleTimer = 0;
  private quenchFoamMesh: THREE.Mesh | null = null;
  private currentHeatRatio = 0.85;

  // Forge Surge visual intensity (0..1)
  private surgeLevel = 0;
  private currentMetal: MetalId = 'iron';
  private currentSilhouette: BladeSilhouette = 'arming';

  // Workshop Wall inspection state
  private inspectedIndex: number | null = null;
  private hoveredIndex: number | null = null;
  private inspectYawOffset = 0;
  private inspectPitchOffset = 0;

  private onContextLostCb: (() => void) | null = null;
  private onContextRestoredCb: (() => void) | null = null;

  setContextHandlers(onLost: () => void, onRestored?: () => void): void {
    this.onContextLostCb = onLost;
    this.onContextRestoredCb = onRestored ?? null;
  }

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    const dpr = this.getOptimalPixelRatio();
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090605);
    this.scene.fog = new THREE.FogExp2(0x110b08, 0.095);

    // Custom Forge HDR environment map: warm hearth reflections on left, cool skylight rim on right
    this.scene.environment = this.buildForgeEnvironment();
    this.scene.environmentIntensity = 1.05;

    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.08, 35);
    this.camera.position.copy(this.cameraTargetPos);
    this.camera.lookAt(this.cameraTargetLook);

    // 16-bit HalfFloat HDR + 4x MSAA Post-processing pipeline for razor-sharp edges & optical bloom
    const renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, window.innerWidth),
      Math.max(1, window.innerHeight),
      {
        type: THREE.HalfFloatType,
        samples: this.renderer.capabilities.isWebGL2 ? 4 : 0,
      }
    );
    this.composer = new EffectComposer(this.renderer, renderTarget);
    this.composer.setPixelRatio(dpr);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.36, // rich optical glow on incandescent steel, coals & sparks
      0.38, // smooth cinematic halo without muddying textures
      0.92  // high HDR threshold so only true emissive/specular peaks bloom
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.particles = new ForgeParticles(this.scene);

    this.setupLighting();
    this.loadTextures();
    this.buildWorkshopArchitecture();
    this.buildHeirloomGallery();
    this.buildTournamentBannersAndTrophyShelf();
    this.createHotspotPool();
    this.createForgeSpirit();
    this.createCelestialForgeSpirit();

    this.scene.add(this.anvilGroup);
    this.scene.add(this.hammerPivot);
    this.scene.add(this.bladePivot);
    this.scene.add(this.wallBladesGroup);
    this.scene.add(this.galleryGroup);
    this.scene.add(this.tournamentCrowdGroup);
    this.scene.add(this.tournamentBannersGroup);
    this.scene.add(this.tournamentTrophyShelfGroup);

    this.hammerPivot.position.set(0.08, 1.16, 0.50);
    this.bladePivot.position.set(0.04, ANVIL_Y, 0.0);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.onContextLostCb?.();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.onContextRestoredCb?.();
    });

    this.resize(window.innerWidth, window.innerHeight);
  }

  private getOptimalPixelRatio(): number {
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    return Math.min(window.devicePixelRatio || 1, isCoarse ? 2 : 3);
  }

  /**
   * Bakes a custom high-dynamic-range Forge Workshop reflection probe via PMREMGenerator.
   * Gives hammered iron, polished anvil face, Damascus folds, and brass rivets photorealistic
   * warm hearth bounce + crisp cool skylight specular highlights.
   */
  private buildForgeEnvironment(): THREE.Texture {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b0807);

    // Enclosure room with matte dark stone walls
    const roomGeom = new THREE.BoxGeometry(12, 8, 12);
    const roomMat = new THREE.MeshStandardMaterial({
      color: 0x1c1512,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(roomGeom, roomMat));

    const addLightPanel = (
      w: number,
      h: number,
      pos: [number, number, number],
      look: [number, number, number],
      color: THREE.Color
    ) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(look[0], look[1], look[2]);
      envScene.add(mesh);
    };

    // Intense fiery hearth reflection panel (back-left)
    addLightPanel(3.4, 2.4, [-4.8, 0.6, -4.4], [0, 0, 0], new THREE.Color(4.5, 1.45, 0.25));
    // Secondary warm amber bounce on left wall
    addLightPanel(4.2, 2.8, [-5.6, 1.4, 0.5], [0, 0, 0], new THREE.Color(1.4, 0.58, 0.18));
    // Crisp cool moonlight / high forge window reflection strip (top-right) for steel edge pop
    addLightPanel(3.6, 2.2, [4.6, 3.2, -0.8], [0, 0, 0], new THREE.Color(1.85, 2.45, 3.6));
    // Overhead soft warm-neutral skylight diffuser so horizontal anvil & blade surfaces gleam
    addLightPanel(5.0, 3.6, [0.4, 3.85, 1.2], [0, 0, 0], new THREE.Color(1.55, 1.25, 0.95));
    // Warm golden gallery sconce strip (back-right)
    addLightPanel(2.6, 1.4, [3.2, 1.8, -5.2], [0, 0, 0], new THREE.Color(2.2, 1.25, 0.42));
    // Subtle front-upper fill strip so first-person facing bevels catch metallic sheen
    addLightPanel(3.8, 1.6, [0.2, 2.4, 5.4], [0, 0, 0], new THREE.Color(0.95, 0.82, 0.72));

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    const envTex = pmrem.fromScene(envScene, 0.025).texture;
    pmrem.dispose();
    return envTex;
  }

  private setupLighting(): void {
    // Warm readable hemisphere fill so dark workshop stone & steel stay rich and legible
    this.hemiLight = new THREE.HemisphereLight(0xffdfb8, 0x261b17, 1.22);
    this.scene.add(this.hemiLight);

    // Ultra-sharp 4096x4096 directional key light casting crisp contact shadows across anvil & blade
    const maxShadow = this.renderer.capabilities.maxTextureSize >= 4096 ? 4096 : 2048;
    this.keyLight = new THREE.DirectionalLight(0xffe6cc, 2.45);
    this.keyLight.position.set(1.55, 3.85, 2.05);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(maxShadow, maxShadow);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 11;
    const d = 2.55;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0002;
    this.keyLight.shadow.normalBias = 0.015;
    this.keyLight.shadow.radius = 2.0;
    this.scene.add(this.keyLight);

    // Cool moonlight / workshop window rim light for dramatic metallic edge contrast
    this.rimLight = new THREE.DirectionalLight(0x82beff, 1.38);
    this.rimLight.position.set(2.8, 2.6, -0.4);
    this.scene.add(this.rimLight);

    // Subtle warm front-low fill light so the anvil waist, horn, and oak stump grain pop
    this.anvilFillLight = new THREE.PointLight(0xffd4a8, 2.25, 5.8, 1.7);
    this.anvilFillLight.position.set(0.35, 1.28, 1.42);
    this.scene.add(this.anvilFillLight);

    // Arcane magenta-violet rim accent light (active during Mystical Twilight)
    this.arcaneAccentLight = new THREE.PointLight(0xd94cff, 0.0, 9.5, 1.55);
    this.arcaneAccentLight.position.set(-1.65, 2.45, 1.25);
    this.scene.add(this.arcaneAccentLight);

    // Flickering Forge Hearth Firelight (behind-left)
    this.hearthLight = new THREE.PointLight(0xff6b1a, 14.5, 10.5, 1.85);
    this.hearthLight.position.set(-1.35, 1.38, -1.35);
    this.scene.add(this.hearthLight);

    // Shadow-casting Hearth Fire SpotLight projecting living fire shadows across anvil & floor
    this.hearthSpotLight = new THREE.SpotLight(0xff6d1c, 16.0, 9.5, Math.PI * 0.42, 0.82, 1.65);
    this.hearthSpotLight.position.set(-1.26, 1.42, -1.28);
    this.hearthSpotLight.target.position.set(0.25, 0.55, 0.25);
    this.hearthSpotLight.castShadow = true;
    this.hearthSpotLight.shadow.mapSize.set(1024, 1024);
    this.hearthSpotLight.shadow.camera.near = 0.35;
    this.hearthSpotLight.shadow.camera.far = 8.5;
    this.hearthSpotLight.shadow.bias = -0.0004;
    this.hearthSpotLight.shadow.normalBias = 0.02;
    this.hearthSpotLight.shadow.radius = 2.5;
    this.scene.add(this.hearthSpotLight);
    this.scene.add(this.hearthSpotLight.target);

    // Dynamic Hot-Metal Glow above the anvil blade
    this.bladeLight = new THREE.PointLight(0xff842b, 3.4, 5.4, 1.85);
    this.bladeLight.position.set(-0.08, 1.24, 0.06);
    this.scene.add(this.bladeLight);

    // Forge Surge dramatic golden light (illuminates whole workshop on streaks!)
    this.surgeLight = new THREE.PointLight(0xffb63e, 0.0, 13.0, 1.6);
    this.surgeLight.position.set(0.0, 2.25, 0.25);
    this.scene.add(this.surgeLight);

    // Warm amber forge-wide bounce flash on Perfect hits (controlled, never blows out)
    this.perfectFlashLight = new THREE.PointLight(0xffc864, 0.0, 12.0, 1.6);
    this.perfectFlashLight.position.set(0.0, 1.55, 0.25);
    this.scene.add(this.perfectFlashLight);

    // Twin warm gallery sconce lights highlighting the Workshop Weapon Wall
    this.wallLightLeft = new THREE.PointLight(0xffad58, 3.0, 6.2, 1.8);
    this.wallLightLeft.position.set(WALL_CENTER_X - 1.42, 2.52, -1.05);
    this.scene.add(this.wallLightLeft);

    this.wallLightRight = new THREE.PointLight(0xffbe74, 3.2, 6.2, 1.8);
    this.wallLightRight.position.set(WALL_CENTER_X + 1.42, 2.52, -1.05);
    this.scene.add(this.wallLightRight);

    // Close-up blade inspection spotlight (active only when inspecting a wall blade)
    this.inspectLight = new THREE.PointLight(0xffe8c6, 0.0, 3.8, 1.7);
    this.inspectLight.position.set(WALL_CENTER_X, WALL_CENTER_Y + 0.4, -0.9);
    this.scene.add(this.inspectLight);

    // Focused Rune Engraving Station spotlight angled off-axis so metallic grain & glowing runes stay crisp
    this.engraveLight = new THREE.PointLight(0xffe0b2, 0.0, 3.8, 1.6);
    this.engraveLight.position.set(-0.42, ANVIL_Y + 0.68, 0.52);
    this.scene.add(this.engraveLight);

    // Pooled Mythical Forge Spirit ethereal light (always visible, intensity driven dynamically)
    this.spiritLight = new THREE.PointLight(0xffcb5c, 0.0, 6.2, 1.65);
    this.spiritLight.position.set(-0.56, 1.40, -0.28);
    this.scene.add(this.spiritLight);

    // Pooled Heirloom Gallery lights (always visible, ramped up when viewing the Heirloom Gallery)
    this.galleryAmbientLight = new THREE.PointLight(0xffd2a6, 0.0, 12.0, 1.4);
    this.galleryAmbientLight.position.set(GALLERY_CENTER.x, 3.1, GALLERY_CENTER.z + 1.4);
    this.scene.add(this.galleryAmbientLight);

    this.gallerySpotLight = new THREE.PointLight(0xfff0d4, 0.0, 7.5, 1.5);
    this.gallerySpotLight.position.set(GALLERY_CENTER.x, 2.85, GALLERY_CENTER.z - 0.1);
    this.scene.add(this.gallerySpotLight);

    // Invisible raycast plane aligned with the blade fuller for freehand rune etching
    const hitPlaneMat = new THREE.MeshBasicMaterial({ visible: false });
    this.engraveHitPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), hitPlaneMat);
    this.engraveHitPlane.rotation.x = -Math.PI / 2;
    this.engraveHitPlane.position.set(-0.10, ANVIL_Y + 0.025, 0.0);
    this.scene.add(this.engraveHitPlane);
  }

  private loadRepeatingTex(path: string, repeatX: number, repeatY: number, isColor: boolean): THREE.Texture {
    const tex = this.texLoader.load(path);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  }

  private loadTextures(): void {
    this.stoneTex = {
      map: this.loadRepeatingTex('assets/textures/stone_wall.jpg', 4, 2.5, true),
      normal: this.loadRepeatingTex('assets/textures/stone_wall_normal.jpg', 4, 2.5, false),
      rough: this.loadRepeatingTex('assets/textures/stone_wall_roughness.jpg', 4, 2.5, false),
    };
    this.steelTex = {
      map: this.loadRepeatingTex('assets/textures/forged_steel.jpg', 2, 2, true),
      normal: this.loadRepeatingTex('assets/textures/forged_steel_normal.jpg', 2, 2, false),
      rough: this.loadRepeatingTex('assets/textures/forged_steel_roughness.jpg', 2, 2, false),
    };
    this.oakTex = {
      map: this.loadRepeatingTex('assets/textures/oak_wood.jpg', 1.5, 1.5, true),
      normal: this.loadRepeatingTex('assets/textures/oak_wood_normal.jpg', 1.5, 1.5, false),
      rough: this.loadRepeatingTex('assets/textures/oak_wood_roughness.jpg', 1.5, 1.5, false),
    };
    this.floorTex = {
      map: this.loadRepeatingTex('assets/textures/forge_floor.jpg', 4, 4, true),
      normal: this.loadRepeatingTex('assets/textures/forge_floor_normal.jpg', 4, 4, false),
      rough: this.loadRepeatingTex('assets/textures/forge_floor_roughness.jpg', 4, 4, false),
    };
    this.damascusTex = {
      map: this.loadRepeatingTex('assets/textures/damascus_metal.jpg', 3, 1.2, true),
      normal: this.loadRepeatingTex('assets/textures/damascus_metal_normal.jpg', 3, 1.2, false),
      rough: this.loadRepeatingTex('assets/textures/damascus_metal_roughness.jpg', 3, 1.2, false),
    };
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    this.meteoricTex = createMeteoricIronPBR(aniso);
    this.dragonsteelTex = createDragonsteelPBR(aniso);
    this.leatherTex = createLeatherPBR(aniso);
    this.waterNormalTex = createQuenchWaterNormal(aniso);
  }

  private buildWorkshopArchitecture(): void {
    // Cobblestone floor with crisp normal relief & warm hearth specular glints
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTex.map,
      normalMap: this.floorTex.normal,
      normalScale: new THREE.Vector2(1.55, 1.55),
      roughnessMap: this.floorTex.rough,
      roughness: 0.78,
      metalness: 0.16,
      envMapIntensity: 0.9,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Stone masonry walls (Back + Left + Right) with deep sculpted mortar normals
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.stoneTex.map,
      normalMap: this.stoneTex.normal,
      normalScale: new THREE.Vector2(1.65, 1.65),
      roughnessMap: this.stoneTex.rough,
      roughness: 0.86,
      metalness: 0.08,
      envMapIntensity: 0.75,
    });

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 5.2), wallMat);
    backWall.position.set(0, 2.5, -2.15);
    backWall.receiveShadow = true;
    this.scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.4, 2.5, 0.5);
    leftWall.receiveShadow = true;
    this.scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 5.2), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.4, 2.5, 0.5);
    rightWall.receiveShadow = true;
    this.scene.add(rightWall);

    // ---------------- GRAND WORKSHOP WEAPON DISPLAY WALL ----------------
    const rackWoodMat = new THREE.MeshStandardMaterial({
      map: this.oakTex.map,
      normalMap: this.oakTex.normal,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: this.oakTex.rough,
      roughness: 0.70,
      metalness: 0.06,
      color: 0x624531,
      envMapIntensity: 0.85,
    });
    const rackIronMat = new THREE.MeshStandardMaterial({
      map: this.steelTex.map,
      normalMap: this.steelTex.normal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: this.steelTex.rough,
      roughness: 0.34,
      metalness: 0.94,
      color: 0x3f434c,
      envMapIntensity: 1.35,
    });
    const rackBrassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc89a42,
      metalness: 0.92,
      roughness: 0.32,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.4,
    });

    // Main dark-oak backboard (3 columns x 4 rows = 12 blade slots)
    const rackBoard = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.78, 0.075), rackWoodMat);
    rackBoard.position.set(WALL_CENTER_X, WALL_CENTER_Y, WALL_Z);
    rackBoard.receiveShadow = true;
    this.scene.add(rackBoard);

    // Recessed matte dark oiled-slate inner mounting panel so gleaming blades pop cleanly
    const velvetMat = new THREE.MeshStandardMaterial({
      normalMap: this.stoneTex.normal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: this.stoneTex.rough,
      color: 0x161210,
      roughness: 0.92,
      metalness: 0.06,
      envMapIntensity: 0.45,
    });
    const innerPanel = new THREE.Mesh(new THREE.BoxGeometry(2.88, 1.56, 0.02), velvetMat);
    innerPanel.position.set(WALL_CENTER_X, WALL_CENTER_Y, WALL_Z + 0.036);
    innerPanel.receiveShadow = true;
    this.scene.add(innerPanel);

    // Wrought-iron top, bottom, and side frame rails
    for (const yOff of [-0.87, 0.87]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.07, 0.11), rackIronMat);
      bar.position.set(WALL_CENTER_X, WALL_CENTER_Y + yOff, WALL_Z + 0.02);
      bar.castShadow = true;
      this.scene.add(bar);
    }
    for (const xOff of [-1.54, 1.54]) {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.80, 0.11), rackIronMat);
      sideBar.position.set(WALL_CENTER_X + xOff, WALL_CENTER_Y, WALL_Z + 0.02);
      sideBar.castShadow = true;
      this.scene.add(sideBar);
    }

    // Forged brass corner rivets & top emblem plaque
    const rivetGeom = new THREE.CylinderGeometry(0.026, 0.026, 0.03, 16);
    for (const rx of [-1.46, 1.46]) {
      for (const ry of [-0.80, 0.80]) {
        const rivet = new THREE.Mesh(rivetGeom, rackBrassMat);
        rivet.rotation.x = Math.PI / 2;
        rivet.position.set(WALL_CENTER_X + rx, WALL_CENTER_Y + ry, WALL_Z + 0.07);
        this.scene.add(rivet);
      }
    }
    const headerPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.11, 0.03), rackBrassMat);
    headerPlaque.position.set(WALL_CENTER_X, WALL_CENTER_Y + 0.88, WALL_Z + 0.07);
    this.scene.add(headerPlaque);

    // Physical wrought-iron mounting cradle pegs for all 12 blade slots (3 cols x 4 rows)
    const pegGeom = new THREE.CylinderGeometry(0.012, 0.015, 0.11, 12);
    const cradleGeom = new THREE.BoxGeometry(0.024, 0.045, 0.032);
    for (let i = 0; i < 12; i++) {
      const pos = this.getWallSlotPosition(i);
      for (const dx of [-0.26, 0.20]) {
        const peg = new THREE.Mesh(pegGeom, rackIronMat);
        peg.rotation.x = Math.PI / 2;
        peg.position.set(pos.x + dx, pos.y - 0.022, WALL_Z + 0.065);
        this.scene.add(peg);

        const tip = new THREE.Mesh(cradleGeom, rackBrassMat);
        tip.position.set(pos.x + dx, pos.y - 0.012, WALL_Z + 0.115);
        this.scene.add(tip);
      }
    }

    // Twin glowing wall sconce lanterns flanking the Weapon Wall
    this.wallLanternMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.15, 1.32, 0.48) });
    for (const sx of [WALL_CENTER_X - 1.66, WALL_CENTER_X + 1.66]) {
      const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.18), rackIronMat);
      bracket.position.set(sx, 2.52, -2.02);
      this.scene.add(bracket);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 2), this.wallLanternMat);
      flame.position.set(sx, 2.64, -1.93);
      this.scene.add(flame);
    }

    // 3D Workshop Ore Sorting Bin (oak crate + wrought-iron corner bands + gleaming ore chunks)
    const oreBinGroup = new THREE.Group();
    oreBinGroup.position.copy(ORE_BIN_POS);
    const binBox = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.46, 0.48), rackWoodMat);
    binBox.position.y = 0.23;
    binBox.castShadow = true;
    binBox.receiveShadow = true;
    oreBinGroup.add(binBox);
    const binRim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.52), rackIronMat);
    binRim.position.y = 0.46;
    binRim.castShadow = true;
    oreBinGroup.add(binRim);
    const binBaseBand = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.05, 0.51), rackIronMat);
    binBaseBand.position.y = 0.06;
    oreBinGroup.add(binBaseBand);

    const oreIronMat = new THREE.MeshStandardMaterial({
      map: this.steelTex.map,
      normalMap: this.steelTex.normal,
      color: 0x7c8694,
      metalness: 0.88,
      roughness: 0.34,
    });
    const oreGoldMat = new THREE.MeshStandardMaterial({
      color: 0xdca13b,
      metalness: 0.92,
      roughness: 0.24,
      emissive: new THREE.Color(0x6b3c08),
      emissiveIntensity: 0.4,
    });
    const oreExoticMat = new THREE.MeshStandardMaterial({
      color: 0x8f66ff,
      metalness: 0.92,
      roughness: 0.2,
      emissive: new THREE.Color(0x6c38d8),
      emissiveIntensity: 0.85,
    });
    const oreGeom = new THREE.DodecahedronGeometry(0.085, 0);
    const orePlacements: Array<[number, number, number, number, THREE.Material]> = [
      [-0.16, 0.48, -0.06, 1.0, oreIronMat],
      [0.02, 0.51, 0.02, 1.15, oreGoldMat],
      [0.18, 0.48, -0.04, 0.95, oreExoticMat],
      [-0.08, 0.49, 0.11, 0.88, oreIronMat],
      [0.12, 0.50, 0.10, 0.92, oreGoldMat],
      [-0.20, 0.47, 0.09, 0.82, oreExoticMat],
    ];
    for (const [ox, oy, oz, sc, mat] of orePlacements) {
      const rock = new THREE.Mesh(oreGeom, mat);
      rock.position.set(ox, oy, oz);
      rock.scale.setScalar(sc);
      rock.rotation.set(ox * 6, oy * 4, oz * 5);
      rock.castShadow = true;
      oreBinGroup.add(rock);
    }
    this.scene.add(oreBinGroup);

    // Volumetric Golden Sunlight Shaft (visible only in Blazing Midday Sun lighting mode)
    const sunShaftGeom = new THREE.ConeGeometry(1.75, 4.6, 28, 1, true);
    const sunShaftMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        uniform float uTime;
        void main() {
          float fresnel = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float edge = pow(fresnel, 3.2);
          float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float motes = 0.82 + 0.18 * sin(vUv.x * 24.0 + uTime * 0.8) * cos(vUv.y * 14.0 - uTime * 0.6);
          float alpha = edge * vert * motes * 0.085;
          gl_FragColor = vec4(1.0, 0.92, 0.72, alpha);
        }
      `,
      uniforms: { uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.sunShaftMesh = new THREE.Mesh(sunShaftGeom, sunShaftMat);
    this.sunShaftMesh.position.set(1.15, 2.55, 0.45);
    this.sunShaftMesh.rotation.set(-0.22, 0, 0.48);
    this.sunShaftMesh.visible = false;
    this.scene.add(this.sunShaftMesh);

    // Shimmering normal-mapped water/oil surface inside quench trough (y = 0.695 at TROUGH_POS)
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x122634,
      normalMap: this.waterNormalTex,
      normalScale: new THREE.Vector2(0.42, 0.42),
      metalness: 0.28,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.45,
      emissive: new THREE.Color(0x0a202e),
      emissiveIntensity: 0.55,
    });
    this.waterMesh = new THREE.Mesh(new THREE.CircleGeometry(0.295, 36), waterMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(TROUGH_POS.x, 0.695, TROUGH_POS.z);
    this.scene.add(this.waterMesh);

    // Dynamic boiling foam & harmonic shimmer ring on the quench water surface
    const foamMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uBoil;
        uniform float uSweet;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float ripple1 = sin(r * 22.0 - uTime * 11.5 + sin(ang * 5.0 + uTime * 4.2) * 0.85) * 0.5 + 0.5;
          float ripple2 = sin(r * 34.0 - uTime * 15.0 - cos(ang * 7.0 - uTime * 5.1) * 0.7) * 0.5 + 0.5;
          float coreFoam = smoothstep(0.65, 0.08, r) * (0.38 + 0.62 * ripple1 * ripple2);
          float outerRing = smoothstep(0.95, 0.72, r) * smoothstep(0.38, 0.64, r) * ripple1;
          float alpha = (coreFoam * 0.36 + outerRing * 0.28) * uBoil;
          vec3 hotCol = vec3(0.58, 0.82, 0.96);
          vec3 sweetCol = vec3(0.36, 0.92, 0.96);
          vec3 col = mix(hotCol, sweetCol, uSweet) * (0.85 + uSweet * 0.35);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.48));
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uBoil: { value: 0 },
        uSweet: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.quenchFoamMesh = new THREE.Mesh(new THREE.CircleGeometry(0.285, 36), foamMat);
    this.quenchFoamMesh.rotation.x = -Math.PI / 2;
    this.quenchFoamMesh.position.set(TROUGH_POS.x, 0.701, TROUGH_POS.z);
    this.scene.add(this.quenchFoamMesh);

    // Subtle turbulent volumetric warm hearth light scatter (soft Fresnel + rising heat wisps)
    const coneGeom = new THREE.ConeGeometry(0.95, 2.15, 32, 1, true);
    const coneMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        uniform float uOpacity;
        uniform float uTime;
        void main() {
          float fresnel = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float edgeSoft = pow(fresnel, 4.4);
          float vertFade = smoothstep(0.0, 0.38, vUv.y) * smoothstep(1.0, 0.14, vUv.y);
          float wisp = 0.78 + 0.22 * sin(vUv.x * 18.0 + sin(vUv.y * 8.0 - uTime * 3.2) * 1.6);
          float alpha = edgeSoft * vertFade * wisp * uOpacity;
          vec3 col = mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.66, 0.22), 1.0 - vUv.y);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      uniforms: {
        uOpacity: { value: 0.055 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.hearthGlowCone = new THREE.Mesh(coneGeom, coneMat);
    this.hearthGlowCone.position.set(-1.22, 1.78, -1.42);
    this.hearthGlowCone.rotation.z = -0.14;
    this.scene.add(this.hearthGlowCone);

    // GLSL Volumetric Heat Haze & Convective Shimmer Shader (shared vertex/fragment)
    const hazeVertex = /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(uv.x * 16.0 + uTime * 5.2) * cos(uv.y * 9.0 - uTime * 6.8);
        pos.z += wave * 0.016 * uIntensity * uv.y;
        pos.x += sin(uv.y * 12.0 - uTime * 5.6) * 0.012 * uIntensity * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `;
    const hazeFragment = /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      void main() {
        // Rising convective turbulence ripples
        float w1 = sin(vUv.x * 22.0 + sin(vUv.y * 10.0 - uTime * 5.5) * 2.2 + uTime * 1.4);
        float w2 = cos(vUv.x * 34.0 - vUv.y * 16.0 + uTime * 7.2);
        float shimmer = 0.5 + 0.5 * (w1 * 0.6 + w2 * 0.4);
        shimmer = pow(shimmer, 2.4);

        // Soft elliptical plume fade (strong near hot steel, dissipates cleanly upward & sideways)
        float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float edgeY = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float alpha = edgeX * edgeY * (0.14 + shimmer * 0.42) * uIntensity;

        vec3 col = mix(uColor, vec3(1.0, 0.92, 0.78), shimmer * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `;

    this.bladeHeatHazeMat = new THREE.ShaderMaterial({
      vertexShader: hazeVertex,
      fragmentShader: hazeFragment,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.42 },
        uColor: { value: new THREE.Color(1.0, 0.45, 0.12) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.bladeHeatHazeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.36, 18, 12), this.bladeHeatHazeMat);
    this.bladeHeatHazeMesh.position.set(-0.08, ANVIL_Y + 0.19, 0.02);
    this.bladeHeatHazeMesh.rotation.x = -0.32;
    this.scene.add(this.bladeHeatHazeMesh);

    this.hearthHeatHazeMat = new THREE.ShaderMaterial({
      vertexShader: hazeVertex,
      fragmentShader: hazeFragment,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.55 },
        uColor: { value: new THREE.Color(1.0, 0.36, 0.08) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const hearthHazeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.78, 14, 10), this.hearthHeatHazeMat);
    hearthHazeMesh.position.set(-1.20, 1.38, -1.36);
    hearthHazeMesh.rotation.y = 0.52;
    this.scene.add(hearthHazeMesh);

    // ---------------- STARRY WORKSHOP SKYLIGHT & MIDNIGHT METEOR SHOWER ----------------
    const skyW = 3.05;
    const skyH = 0.72;
    const skyX = WALL_CENTER_X;
    const skyY = 2.84;
    const skyZ = -2.11;

    this.skylightShaderMat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uNightFactor;
        uniform float uShower;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          // Deep midnight indigo -> zenith navy gradient, or warm daylight sky
          vec3 nightLow = vec3(0.05, 0.06, 0.14);
          vec3 nightHigh = vec3(0.015, 0.02, 0.07);
          vec3 nightCol = mix(nightLow, nightHigh, vUv.y);

          // Nebula wisps glowing brighter during meteor showers
          float neb = sin(vUv.x * 7.5 + uTime * 0.14) * cos(vUv.y * 5.0 - uTime * 0.09);
          float neb2 = sin((vUv.x + vUv.y) * 11.0 - uTime * 0.18);
          float nebMask = smoothstep(0.1, 0.95, 0.5 + 0.5 * (neb * 0.65 + neb2 * 0.35));
          vec3 nebulaCol = mix(vec3(0.18, 0.10, 0.42), vec3(0.12, 0.45, 0.72), vUv.x);
          nightCol += nebulaCol * nebMask * (0.28 + uShower * 0.62);

          // Procedural twinkling starfield grid
          vec2 grid = vUv * vec2(36.0, 14.0);
          vec2 id = floor(grid);
          vec2 gv = fract(grid) - 0.5;
          float rnd = hash21(id);
          float star = 0.0;
          if (rnd > 0.68) {
            vec2 offset = vec2(hash21(id + 13.7) - 0.5, hash21(id + 29.3) - 0.5) * 0.55;
            float d = length(gv - offset);
            float twinkle = 0.55 + 0.45 * sin(uTime * (2.2 + rnd * 4.5) + rnd * 40.0);
            star = smoothstep(0.12, 0.01, d) * twinkle * (0.9 + uShower * 0.85);
          }
          vec3 starTint = mix(vec3(0.85, 0.92, 1.0), vec3(0.75, 0.88, 1.0), rnd);
          nightCol += starTint * star * 1.45;

          // Warm daylight sky fallback for Midday preset
          vec3 dayCol = mix(vec3(0.82, 0.76, 0.62), vec3(0.42, 0.58, 0.80), vUv.y);
          vec3 finalCol = mix(dayCol, nightCol, uNightFactor);

          // Soft iron frame vignette
          float edge = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x)
                     * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
          finalCol *= mix(0.45, 1.0, edge);
          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
      uniforms: {
        uTime: { value: 0 },
        uNightFactor: { value: 1.0 },
        uShower: { value: 0.0 },
      },
    });
    const skylightPane = new THREE.Mesh(new THREE.PlaneGeometry(skyW, skyH), this.skylightShaderMat);
    skylightPane.position.set(skyX, skyY, skyZ);
    this.scene.add(skylightPane);

    // Wrought-iron skylight frame & vertical mullions
    const frameTop = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.14, 0.075, 0.10), rackIronMat);
    frameTop.position.set(skyX, skyY + skyH * 0.5 + 0.02, skyZ + 0.03);
    this.scene.add(frameTop);
    const frameBot = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.14, 0.075, 0.12), rackIronMat);
    frameBot.position.set(skyX, skyY - skyH * 0.5 - 0.02, skyZ + 0.03);
    this.scene.add(frameBot);
    for (const mx of [-1.52, -0.76, 0.0, 0.76, 1.52]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.055, skyH + 0.08, 0.09), rackIronMat);
      mullion.position.set(skyX + mx, skyY, skyZ + 0.035);
      this.scene.add(mullion);
    }

    // Pool of 6 diagonal shooting-star meteor streaks across the skylight
    const streakGeom = new THREE.PlaneGeometry(0.46, 0.028);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 1.85, 2.65),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(streakGeom, mat);
      mesh.visible = false;
      mesh.rotation.z = -0.36;
      this.scene.add(mesh);
      this.meteorStreaks.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.7,
        startPos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
      });
    }

    // Fallen Glowing Celestial Meteorite Shard (clickable in 3D beside the anvil!)
    this.meteorShardGroup.position.set(-0.62, 0.86, 0.12);
    this.meteorShardGroup.visible = false;
    const shardMat = new THREE.MeshPhysicalMaterial({
      color: 0x7fd8ff,
      metalness: 0.94,
      roughness: 0.12,
      iridescence: 1.0,
      iridescenceIOR: 1.85,
      emissive: new THREE.Color(0x6e4cff),
      emissiveIntensity: 2.1,
      clearcoat: 1.0,
    });
    const shardCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), shardMat);
    shardCore.scale.set(0.85, 1.35, 0.85);
    this.meteorShardGroup.add(shardCore);

    const haloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.85, 1.65, 2.65),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.meteorShardHalo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.009, 12, 36), haloMat);
    this.meteorShardHalo.rotation.x = Math.PI * 0.42;
    this.meteorShardGroup.add(this.meteorShardHalo);

    this.meteorShardHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.meteorShardGroup.add(this.meteorShardHitMesh);
    this.scene.add(this.meteorShardGroup);

    // ---------------- SOLAR RUNE TONGS PROP (visible when Rune Tongs tool is equipped) ----------------
    const tongsMat = new THREE.MeshPhysicalMaterial({
      color: 0xffa648,
      metalness: 0.94,
      roughness: 0.22,
      emissive: new THREE.Color(0xb8420c),
      emissiveIntensity: 0.75,
      clearcoat: 0.6,
    });
    const tongArmA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.018), tongsMat);
    tongArmA.position.set(0, 0, 0.014);
    tongArmA.rotation.y = 0.08;
    const tongArmB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.018), tongsMat);
    tongArmB.position.set(0, 0, -0.014);
    tongArmB.rotation.y = -0.08;
    this.runeTongsGroup.add(tongArmA, tongArmB);
    this.runeTongsGroup.position.set(0.34, ANVIL_Y + 0.012, 0.12);
    this.runeTongsGroup.rotation.y = -0.42;
    this.runeTongsGroup.visible = false;
    this.anvilGroup.add(this.runeTongsGroup);

    // ---------------- 3D ARTISAN GUESTBOOK PLAQUE BOARD (beside Weapon Display Wall) ----------------
    const plaqueBoard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.18, 0.06), rackWoodMat);
    plaqueBoard.position.set(WALL_CENTER_X - 1.88, WALL_CENTER_Y, WALL_Z);
    plaqueBoard.receiveShadow = true;
    this.scene.add(plaqueBoard);

    const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.50, 1.22, 0.04), rackIronMat);
    plaqueFrame.position.set(WALL_CENTER_X - 1.88, WALL_CENTER_Y, WALL_Z - 0.012);
    this.scene.add(plaqueFrame);

    TRAVELING_VISITORS.forEach((v, idx) => {
      const pMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b2c20,
        metalness: 0.86,
        roughness: 0.36,
        emissive: new THREE.Color(v.accentHex),
        emissiveIntensity: 0.0,
        clearcoat: 0.45,
      });
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.20, 0.025), pMat);
      plaque.position.set(
        WALL_CENTER_X - 1.88,
        WALL_CENTER_Y + 0.39 - idx * 0.26,
        WALL_Z + 0.04
      );
      this.scene.add(plaque);
      this.guestbookPlaqueMeshes.set(v.id, plaque);
    });
  }

  private getWallSlotPosition(index: number): THREE.Vector3 {
    const cols = 3;
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = WALL_CENTER_X - 0.96 + col * 0.96;
    const y = WALL_CENTER_Y + 0.52 - row * 0.36;
    return new THREE.Vector3(x, y, WALL_Z + 0.095);
  }

  async loadModels(): Promise<void> {
    const [anvilGltf, hammerGltf, troughGltf, bladesGltf, hearthGltf, bellowsGltf, apprenticeGltf] =
      await Promise.all([
        this.gltfLoader.loadAsync('assets/models/anvil.glb'),
        this.gltfLoader.loadAsync('assets/models/hammer.glb'),
        this.gltfLoader.loadAsync('assets/models/quench_trough.glb'),
        this.gltfLoader.loadAsync('assets/models/blades.glb'),
        this.gltfLoader.loadAsync('assets/models/forge_hearth.glb'),
        this.gltfLoader.loadAsync('assets/models/bellows.glb'),
        this.gltfLoader.loadAsync('assets/models/apprentice.glb'),
      ]);

    // 1. Anvil & Stump (inside anvilGroup so physical impact micro-shake works)
    const anvil = anvilGltf.scene;
    anvil.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.name.includes('AnvilFace')) {
          m.map = this.steelTex.map;
          m.normalMap = this.steelTex.normal;
          m.normalScale = new THREE.Vector2(1.35, 1.35);
          m.roughnessMap = this.steelTex.rough;
          m.color.setHex(0x9ca4b2);
          m.metalness = 0.97;
          m.roughness = 0.20;
          m.envMapIntensity = 1.5;
        } else if (m.name.includes('AnvilSteel') || m.name.includes('IronBand')) {
          m.map = this.steelTex.map;
          m.normalMap = this.steelTex.normal;
          m.normalScale = new THREE.Vector2(1.42, 1.42);
          m.roughnessMap = this.steelTex.rough;
          m.color.setHex(0x68707f);
          m.metalness = 0.92;
          m.roughness = 0.38;
          m.envMapIntensity = 1.45;
        } else if (m.name.includes('Oak')) {
          m.map = this.oakTex.map;
          m.normalMap = this.oakTex.normal;
          m.normalScale = new THREE.Vector2(1.45, 1.45);
          m.roughnessMap = this.oakTex.rough;
          m.color.setHex(0x8c684b);
          m.roughness = 0.78;
          m.envMapIntensity = 0.85;
        }
      }
    });
    this.anvilGroup.add(anvil);

    // 2. Blacksmith Hammer
    const hammer = hammerGltf.scene;
    hammer.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.name.includes('Steel')) {
          m.map = this.steelTex.map;
          m.normalMap = this.steelTex.normal;
          m.normalScale = new THREE.Vector2(1.28, 1.28);
          m.roughnessMap = this.steelTex.rough;
          m.color.setHex(0x8e98a6);
          m.metalness = 0.97;
          m.roughness = 0.19;
          m.envMapIntensity = 1.55;
          this.hammerSteelMats.push(m);
        } else {
          m.map = this.oakTex.map;
          m.normalMap = this.oakTex.normal;
          m.normalScale = new THREE.Vector2(1.3, 1.3);
          m.roughnessMap = this.oakTex.rough;
          m.color.setHex(0xbc885a);
          m.roughness = 0.58;
          m.envMapIntensity = 0.9;
        }
      }
    });
    this.hammerPivot.add(hammer);

    // 3. Quench Trough
    const trough = troughGltf.scene;
    trough.position.set(TROUGH_POS.x, 0, TROUGH_POS.z);
    trough.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.name.includes('Oak')) {
          m.map = this.oakTex.map;
          m.normalMap = this.oakTex.normal;
          m.normalScale = new THREE.Vector2(1.4, 1.4);
          m.roughnessMap = this.oakTex.rough;
          m.color.setHex(0x825d40);
          m.roughness = 0.74;
          m.envMapIntensity = 0.85;
        } else {
          m.map = this.steelTex.map;
          m.normalMap = this.steelTex.normal;
          m.normalScale = new THREE.Vector2(1.3, 1.3);
          m.roughnessMap = this.steelTex.rough;
          m.color.setHex(0x42464f);
          m.metalness = 0.92;
          m.roughness = 0.40;
          m.envMapIntensity = 1.3;
        }
      }
    });
    this.scene.add(trough);

    // 4. Forge Hearth in background-left
    const hearth = hearthGltf.scene;
    hearth.position.set(-1.18, 0, -1.42);
    hearth.rotation.y = 0.52;
    hearth.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.name.includes('Stone')) {
          m.map = this.stoneTex.map;
          m.normalMap = this.stoneTex.normal;
          m.normalScale = new THREE.Vector2(1.5, 1.5);
          m.roughnessMap = this.stoneTex.rough;
          m.color.setHex(0x6e6862);
          m.roughness = 0.86;
          m.envMapIntensity = 0.75;
        } else if (m.name.includes('Iron')) {
          m.map = this.steelTex.map;
          m.normalMap = this.steelTex.normal;
          m.normalScale = new THREE.Vector2(1.25, 1.25);
          m.roughnessMap = this.steelTex.rough;
          m.color.setHex(0x363940);
          m.metalness = 0.90;
          m.roughness = 0.46;
          m.envMapIntensity = 1.2;
        } else if (m.name.includes('Coals')) {
          m.normalMap = this.stoneTex.normal;
          m.normalScale = new THREE.Vector2(1.4, 1.4);
          m.color.setHex(0x281208);
          m.emissive = new THREE.Color(0xff520a);
          m.emissiveIntensity = 3.2;
          m.roughness = 0.78;
          this.hearthCoalMat = m;
        }
      }
    });
    this.scene.add(hearth);

    // 5. Articulated Forge Bellows beside the hearth
    const bellows = bellowsGltf.scene;
    bellows.position.set(-1.18, 0, -0.68);
    bellows.rotation.y = -0.35;
    bellows.scale.setScalar(0.76);
    bellows.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const m = mesh.material as THREE.MeshStandardMaterial;
        if (m.name.includes('Oak')) {
          m.map = this.oakTex.map;
          m.normalMap = this.oakTex.normal;
          m.normalScale = new THREE.Vector2(1.35, 1.35);
          m.roughnessMap = this.oakTex.rough;
          m.color.setHex(0x7c5436);
          m.roughness = 0.70;
          m.envMapIntensity = 0.85;
        } else if (m.name.includes('Iron')) {
          m.map = this.steelTex.map;
          m.normalMap = this.steelTex.normal;
          m.normalScale = new THREE.Vector2(1.2, 1.2);
          m.roughnessMap = this.steelTex.rough;
          m.color.setHex(0x3f444e);
          m.metalness = 0.94;
          m.roughness = 0.36;
          m.envMapIntensity = 1.3;
          this.bellowsAccentMats.push(m);
        } else if (m.name.includes('Leather')) {
          m.map = this.leatherTex.map;
          m.normalMap = this.leatherTex.normal;
          m.normalScale = new THREE.Vector2(1.25, 1.25);
          m.roughnessMap = this.leatherTex.rough;
          m.color.setHex(0x8a6450);
          m.roughness = 0.80;
          m.envMapIntensity = 0.75;
        }
      }
    });
    this.bellowsTopPivot = bellows.getObjectByName('TopPaddlePivot') || null;
    this.bellowsChamberPivot = bellows.getObjectByName('LeatherChamberPivot') || null;
    this.scene.add(bellows);

    // 6. Hireable Apprentice Blacksmith rigs (one rig per apprentice, positioned by active task)
    for (const cfg of APPRENTICES) {
      const rig = this.buildApprenticeRig(apprenticeGltf.scene.clone(true));
      rig.tunicMats.forEach((m) => m.color.setHex(cfg.tunicColor));
      rig.apronMats.forEach((m) => m.color.setHex(cfg.apronColor));
      rig.root.scale.setScalar(0.84);
      rig.root.visible = false;
      this.scene.add(rig.root);
      this.apprenticeRigs.set(cfg.id, rig);
    }

    // Rivalry Opponent rig (shown at the rivalry forging station during Rivalry Contests & Commission Races)
    this.rivalRig = this.buildApprenticeRig(apprenticeGltf.scene.clone(true));
    this.rivalRig.root.position.set(1.38, 0, -0.78);
    this.rivalRig.root.rotation.y = -0.82;
    this.rivalRig.root.scale.setScalar(0.88);
    this.rivalRig.root.visible = false;
    this.scene.add(this.rivalRig.root);

    // Traveling Master Artisan Visitor rig (stands at the workshop threshold when visiting)
    this.visitorRig = this.buildApprenticeRig(apprenticeGltf.scene.clone(true));
    this.visitorRig.root.position.set(1.12, 0, -0.88);
    this.visitorRig.root.rotation.y = -0.58;
    this.visitorRig.root.scale.setScalar(0.92);
    this.visitorRig.root.visible = false;
    const auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.36, 36),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xffb84d),
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.025;
    this.visitorRig.root.add(auraRing);
    this.visitorAuraMesh = auraRing;
    this.scene.add(this.visitorRig.root);

    // Annual Grand Master Smith Tournament Crowd (6 cheering smiths around the workshop perimeter)
    const crowdSpecs: Array<{
      x: number;
      z: number;
      rotY: number;
      tunic: number;
      apron: number;
      scale: number;
      bias: number;
    }> = [
      { x: -1.72, z: -0.95, rotY: 0.92, tunic: 0x6b2c2c, apron: 0x1e1612, scale: 0.82, bias: 1.0 },
      { x: -1.45, z: -1.48, rotY: 0.52, tunic: 0x2c4e6b, apron: 0x1b1a1e, scale: 0.80, bias: 0.85 },
      { x: -0.58, z: -1.78, rotY: 0.16, tunic: 0x5c4224, apron: 0x201812, scale: 0.81, bias: 1.15 },
      { x: 0.42, z: -1.80, rotY: -0.20, tunic: 0x4b2e68, apron: 0x191522, scale: 0.83, bias: 0.92 },
      { x: 1.72, z: -1.42, rotY: -0.68, tunic: 0x2d5e48, apron: 0x181c18, scale: 0.80, bias: 1.08 },
      { x: 1.92, z: -0.55, rotY: -1.12, tunic: 0x7c4620, apron: 0x241812, scale: 0.82, bias: 0.95 },
    ];
    this.crowdRigs = [];
    crowdSpecs.forEach((spec, idx) => {
      const rig = this.buildApprenticeRig(apprenticeGltf.scene.clone(true));
      rig.tunicMats.forEach((m) => m.color.setHex(spec.tunic));
      rig.apronMats.forEach((m) => m.color.setHex(spec.apron));
      rig.root.position.set(spec.x, 0, spec.z);
      rig.root.rotation.y = spec.rotY;
      rig.root.scale.setScalar(spec.scale);
      this.tournamentCrowdGroup.add(rig.root);
      this.crowdRigs.push({
        rig,
        baseY: 0,
        phase: idx * 1.15,
        cheerBias: spec.bias,
      });
    });
    this.tournamentCrowdGroup.visible = false;

    // 7. Extract the 4 base blade mesh templates from blades.glb
    const baseIds = ['iron', 'steel', 'damascus', 'mythic'] as const;
    for (const id of baseIds) {
      const found = bladesGltf.scene.getObjectByName(`blade_${id}`);
      if (found) {
        found.position.set(0, 0, 0);
        this.bladeTemplates.set(id, found.clone(true));
      }
    }

    // Mount default iron blade on anvil for live title backdrop
    this.setActiveBlade('iron', 0.82, 0.25, 'arming');
    this.setLightingPreset(this.lightingPreset);
    this.syncApprenticeTasks(this.apprenticeTaskMap, this.hiredApprenticeIds);
  }

  private buildApprenticeRig(model: THREE.Group): ApprenticeRig {
    const tunicMats: THREE.MeshStandardMaterial[] = [];
    const apronMats: THREE.MeshStandardMaterial[] = [];
    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const orig = mesh.material as THREE.MeshStandardMaterial;
        const mat = orig.clone();
        mat.envMapIntensity = 0.42;
        if (mat.name.includes('Tunic')) {
          mat.roughness = 0.90;
          mat.metalness = 0.02;
          tunicMats.push(mat);
        } else if (mat.name.includes('Apron')) {
          mat.normalMap = this.leatherTex.normal;
          mat.normalScale = new THREE.Vector2(0.85, 0.85);
          mat.roughnessMap = this.leatherTex.rough;
          mat.roughness = 0.76;
          mat.metalness = 0.06;
          apronMats.push(mat);
        } else if (mat.name.includes('Pants')) {
          mat.color.setHex(0x1f1916);
          mat.roughness = 0.92;
          mat.metalness = 0.0;
        } else if (mat.name.includes('Boots')) {
          mat.color.setHex(0x160f0b);
          mat.roughness = 0.72;
          mat.metalness = 0.06;
        } else if (mat.name.includes('Skin')) {
          mat.color.setHex(0x8c6248);
          mat.roughness = 0.76;
          mat.metalness = 0.0;
        } else if (mat.name.includes('Hair')) {
          mat.color.setHex(0x1c140e);
          mat.roughness = 0.86;
          mat.metalness = 0.0;
        }
        mesh.material = mat;
      }
    });
    return {
      root: model,
      torso: model.getObjectByName('TorsoPivot') || null,
      head: model.getObjectByName('HeadPivot') || null,
      armL: model.getObjectByName('ArmPivot_L') || null,
      armR: model.getObjectByName('ArmPivot_R') || null,
      tunicMats,
      apronMats,
    };
  }

  syncApprenticeTasks(
    tasks: Partial<Record<ApprenticeId, ApprenticeTask>>,
    hired: ApprenticeId[]
  ): void {
    this.apprenticeTaskMap = { ...tasks };
    this.hiredApprenticeIds = [...hired];

    const stationCounts: Record<ApprenticeTask, number> = {
      bellows: 0,
      ore_sorting: 0,
      quench: 0,
      rest: 0,
    };

    const bellowsSpots: Array<[number, number, number, number]> = [
      [-1.36, 0, -0.64, 0.68],
      [-1.62, 0, -0.95, 0.92],
    ];
    const oreSpots: Array<[number, number, number, number]> = [
      [0.52, 0, -1.68, 0.08],
      [0.98, 0, -1.42, -0.82],
    ];
    const quenchSpots: Array<[number, number, number, number]> = [
      [1.26, 0, -0.46, -0.58],
      [1.48, 0, -0.10, -1.05],
    ];

    for (const [id, rig] of this.apprenticeRigs.entries()) {
      const isHired = hired.includes(id);
      const task: ApprenticeTask = isHired ? tasks[id] || 'rest' : 'rest';
      if (!isHired || task === 'rest') {
        rig.root.visible = false;
        continue;
      }

      const slotIdx = stationCounts[task]++;
      let spot: [number, number, number, number];
      if (task === 'bellows') {
        spot = bellowsSpots[Math.min(slotIdx, bellowsSpots.length - 1)];
      } else if (task === 'ore_sorting') {
        spot = oreSpots[Math.min(slotIdx, oreSpots.length - 1)];
      } else {
        spot = quenchSpots[Math.min(slotIdx, quenchSpots.length - 1)];
      }

      rig.root.visible = true;
      rig.root.position.set(spot[0], spot[1], spot[2]);
      rig.root.rotation.y = spot[3];
    }
  }

  setRivalryStage(active: boolean, rivalTunicColor = 0x7a2b1c, rivalApronColor = 0x1c1410): void {
    this.rivalryActive = active;
    if (this.rivalRig) {
      this.rivalRig.root.visible = active;
      if (active) {
        this.rivalRig.tunicMats.forEach((m) => m.color.setHex(rivalTunicColor));
        this.rivalRig.apronMats.forEach((m) => m.color.setHex(rivalApronColor));
      }
    }
    if (active && this.visitorRig) {
      this.visitorRig.root.visible = false;
    }
  }

  setVisitorPresence(
    present: boolean,
    tunicColor = 0x8f3418,
    apronColor = 0x2a140c,
    accentHex = '#ffb84d'
  ): void {
    const justArrived = present && !this.visitorPresent;
    this.visitorPresent = present;
    if (this.visitorRig) {
      this.visitorRig.root.visible = present && !this.rivalryActive;
      if (present) {
        this.visitorRig.tunicMats.forEach((m) => m.color.setHex(tunicColor));
        this.visitorRig.apronMats.forEach((m) => m.color.setHex(apronColor));
        if (this.visitorAuraMesh) {
          (this.visitorAuraMesh.material as THREE.MeshBasicMaterial).color.set(accentHex);
        }
        if (justArrived) {
          const pos = this.visitorRig.root.position.clone().add(new THREE.Vector3(0, 0.8, 0));
          const c = new THREE.Color(accentHex);
          this.particles.emitSparks(pos, 26, 0.72, false, false, [c.r * 1.8, c.g * 1.8, c.b * 1.8]);
        }
      }
    }
  }

  triggerBellowsPulse(): void {
    this.bellowsBoostTimer = 0.85;
    this.particles.emitSparks(
      new THREE.Vector3(-1.22, 1.08, -1.40),
      22,
      1.15,
      true,
      false
    );
  }

  triggerQuenchAssist(): void {
    this.quenchAssistTimer = 0.95;
    const waterOrigin = new THREE.Vector3(TROUGH_POS.x, TROUGH_POS.y + 0.04, TROUGH_POS.z);
    this.particles.emitSteam(waterOrigin, 14);
    this.particles.emitShockwave(waterOrigin, 0.55, 1.85, 2.45, 5.2, 0.45);
  }

  triggerOverheatCool(): void {
    this.quenchAssistTimer = 0.85;
    const anvilSteam = new THREE.Vector3(0.02, ANVIL_Y + 0.06, 0.0);
    this.particles.emitSteam(anvilSteam, 12);
    this.particles.emitShockwave(anvilSteam, 0.45, 1.55, 2.25, 4.4, 0.36);
  }

  triggerOreSortSpark(): void {
    this.oreSparkTimer = 0.7;
    this.particles.emitSparks(
      new THREE.Vector3(ORE_BIN_POS.x, 0.55, ORE_BIN_POS.z),
      14,
      0.55,
      false,
      false,
      [1.85, 1.45, 0.42]
    );
  }

  setWorkshopSpace(space: WorkshopSpaceId): void {
    this.workshopSpace = space;
    const info = WORKSHOP_SPACES[space];
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = info.fogDensity * this.lightingBase.fogScale;
    }
  }

  /**
   * Switches the 3D workshop atmospheric lighting preset immediately across
   * sky/background, fog, directional/hemisphere/point lights, lanterns, sunbeam,
   * bloom, and tone-mapping exposure.
   */
  setLightingPreset(preset: LightingPresetId): void {
    this.lightingPreset = preset;
    const spaceInfo = WORKSHOP_SPACES[this.workshopSpace];

    if (preset === 'midnight') {
      // Midnight Torchlight: Deep night ambiance, flickering hearth & wall torches, rich amber shadows
      this.scene.background = new THREE.Color(0x090605);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x110b08);
      }
      this.scene.environmentIntensity = 0.98;
      this.renderer.toneMappingExposure = 1.16;

      this.hemiLight.color.setHex(0xffd2a4);
      this.hemiLight.groundColor.setHex(0x1f1410);
      this.hemiLight.intensity = 1.05;

      this.keyLight.color.setHex(0xffdbb5);
      this.keyLight.intensity = 1.95;
      this.keyLight.position.set(1.55, 3.85, 2.05);

      this.rimLight.color.setHex(0x7ab4ff);
      this.rimLight.intensity = 1.15;
      this.rimLight.position.set(2.8, 2.6, -0.4);

      this.anvilFillLight.color.setHex(0xffc994);
      this.anvilFillLight.intensity = 2.1;

      this.arcaneAccentLight.intensity = 0.0;

      this.hearthLight.color.setHex(0xff6b1a);
      this.hearthSpotLight.color.setHex(0xff6d1c);
      this.wallLightLeft.color.setHex(0xff9f45);
      this.wallLightRight.color.setHex(0xffb45c);
      if (this.wallLanternMat) {
        this.wallLanternMat.color.setRGB(2.35, 1.32, 0.42);
      }
      if (this.sunShaftMesh) this.sunShaftMesh.visible = false;

      this.lightingBase = {
        hearthIntensity: 16.5,
        hearthSpotIntensity: 17.5,
        wallLightBase: 3.8,
        wallFlickerAmp: 0.16,
        bloomBase: 0.38,
        fogScale: 1.05,
      };
      this.bloomPass.threshold = 0.90;
      this.bloomPass.radius = 0.40;
    } else if (preset === 'midday') {
      // Blazing Midday Sun: Bright golden-white directional sunlight, crisp shadows, warm daylight fill
      this.scene.background = new THREE.Color(0x524231);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x6b563e);
      }
      this.scene.environmentIntensity = 1.65;
      this.renderer.toneMappingExposure = 1.44;

      this.hemiLight.color.setHex(0xfff9ea);
      this.hemiLight.groundColor.setHex(0x8c6d4e);
      this.hemiLight.intensity = 2.85;

      this.keyLight.color.setHex(0xfff7dc);
      this.keyLight.intensity = 5.65;
      this.keyLight.position.set(2.35, 4.35, 1.75);

      this.rimLight.color.setHex(0xffebc2);
      this.rimLight.intensity = 2.25;
      this.rimLight.position.set(-2.4, 3.2, 1.2);

      this.anvilFillLight.color.setHex(0xfff3db);
      this.anvilFillLight.intensity = 3.6;

      this.arcaneAccentLight.intensity = 0.0;

      this.hearthLight.color.setHex(0xff8028);
      this.hearthSpotLight.color.setHex(0xff842e);
      this.wallLightLeft.color.setHex(0xffe1a8);
      this.wallLightRight.color.setHex(0xffe6b8);
      if (this.wallLanternMat) {
        this.wallLanternMat.color.setRGB(1.35, 1.05, 0.68);
      }
      if (this.sunShaftMesh) this.sunShaftMesh.visible = true;

      this.lightingBase = {
        hearthIntensity: 9.5,
        hearthSpotIntensity: 8.5,
        wallLightBase: 2.1,
        wallFlickerAmp: 0.03,
        bloomBase: 0.22,
        fogScale: 0.46,
      };
      this.bloomPass.threshold = 1.02;
      this.bloomPass.radius = 0.28;
    } else {
      // Mystical Twilight: Cool indigo/violet dusk sky, arcane cyan-magenta rim highlights, balanced hearth glow
      this.scene.background = new THREE.Color(0x0d091c);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x160f2b);
      }
      this.scene.environmentIntensity = 1.22;
      this.renderer.toneMappingExposure = 1.22;

      this.hemiLight.color.setHex(0x9a8cff);
      this.hemiLight.groundColor.setHex(0x241438);
      this.hemiLight.intensity = 1.48;

      this.keyLight.color.setHex(0xc8beff);
      this.keyLight.intensity = 2.25;
      this.keyLight.position.set(1.45, 3.85, 2.05);

      this.rimLight.color.setHex(0x4ce8ff);
      this.rimLight.intensity = 2.55;
      this.rimLight.position.set(2.9, 2.5, -0.35);

      this.anvilFillLight.color.setHex(0xa892ff);
      this.anvilFillLight.intensity = 2.4;

      this.arcaneAccentLight.color.setHex(0xd94cff);
      this.arcaneAccentLight.intensity = 4.2;

      this.hearthLight.color.setHex(0xff7238);
      this.hearthSpotLight.color.setHex(0xff6b4a);
      this.wallLightLeft.color.setHex(0xa86bff);
      this.wallLightRight.color.setHex(0x52e0ff);
      if (this.wallLanternMat) {
        this.wallLanternMat.color.setRGB(1.45, 1.15, 2.45);
      }
      if (this.sunShaftMesh) this.sunShaftMesh.visible = false;

      this.lightingBase = {
        hearthIntensity: 13.0,
        hearthSpotIntensity: 12.5,
        wallLightBase: 3.6,
        wallFlickerAmp: 0.08,
        bloomBase: 0.44,
        fogScale: 0.88,
      };
      this.bloomPass.threshold = 0.86;
      this.bloomPass.radius = 0.44;
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = spaceInfo.fogDensity * this.lightingBase.fogScale;
    }
  }

  setMeteorShower(active: boolean, shardAvailable: boolean): void {
    const justStarted = active && !this.meteorShowerActive;
    this.meteorShowerActive = active;
    this.meteorShardVisible = shardAvailable;
    this.meteorShardGroup.visible = shardAvailable;
    if (justStarted) {
      this.meteorSpawnCooldown = 0.05;
      // Spawn an immediate dramatic meteor streak across the skylight
      this.spawnMeteorStreak();
    }
    if (shardAvailable) {
      const pos = this.meteorShardGroup.position.clone();
      this.particles.emitSparks(pos, 26, 0.72, false, false, [0.95, 1.65, 2.55]);
      this.particles.emitShockwave(pos, 0.9, 1.6, 2.5, 4.2, 0.45);
    }
  }

  private spawnMeteorStreak(): void {
    const slot = this.meteorStreaks.find((s) => !s.active);
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.life = 0.55 + Math.random() * 0.38;
    const startX = WALL_CENTER_X - 1.25 + Math.random() * 2.1;
    const startY = 2.98 + Math.random() * 0.14;
    slot.startPos.set(startX, startY, -2.07);
    slot.vel.set(1.6 + Math.random() * 0.8, -0.78 - Math.random() * 0.32, 0);
    slot.mesh.position.copy(slot.startPos);
    slot.mesh.rotation.z = Math.atan2(slot.vel.y, slot.vel.x);
    slot.mesh.scale.set(0.8 + Math.random() * 0.65, 0.85 + Math.random() * 0.5, 1);
    slot.mesh.visible = true;
    slot.mat.opacity = 1.0;
  }

  pickMeteorShard(ndcX: number, ndcY: number): boolean {
    if (!this.meteorShardVisible || !this.meteorShardGroup.visible || !this.meteorShardHitMesh) {
      return false;
    }
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObject(this.meteorShardHitMesh, false);
    return hits.length > 0;
  }

  triggerMeteorHarvestVfx(): void {
    const pos = this.meteorShardGroup.position.clone();
    this.particles.emitSparks(pos, 58, 1.15, true, true, [0.92, 1.65, 2.6]);
    this.particles.emitShockwave(pos, 0.85, 1.75, 2.6, 6.2, 0.48);
    this.addShake(0.028);
  }

  triggerQuenchOutcomeVfx(outcome: QuenchOutcome): void {
    const waterOrigin = new THREE.Vector3(TROUGH_POS.x, TROUGH_POS.y + 0.04, TROUGH_POS.z);
    if (outcome === 'perfect') {
      // Gleaming steam plume + starlight cyan/gold sparkle fountain + double harmonic shockwave
      this.particles.emitQuenchVolumetricSteam(waterOrigin, 1.0, 22, true);
      this.particles.emitSteam(waterOrigin, 44);
      this.particles.emitQuenchBubbles(waterOrigin, 1.0, 24);
      this.particles.emitSparks(waterOrigin, 88, 1.35, true, true, [0.95, 2.35, 2.65]);
      this.particles.emitSparkTrails(waterOrigin, 28, 1.25, true, true, [1.25, 2.35, 2.6]);
      this.particles.emitShockwave(waterOrigin, 0.85, 2.35, 2.65, 7.6, 0.56);
      this.particles.emitShockwave(
        new THREE.Vector3(waterOrigin.x, waterOrigin.y + 0.012, waterOrigin.z),
        2.5,
        2.15,
        0.85,
        5.8,
        0.44
      );
      this.quenchLingerTimer = 2.4;
      this.perfectFlash = 1.35;
      this.bladeHeatFlash = 0.85;
      this.addShake(0.046);
    } else if (outcome === 'too_hot') {
      this.particles.emitQuenchVolumetricSteam(waterOrigin, 1.0, 24, false);
      this.particles.emitSteam(waterOrigin, 28);
      this.particles.emitQuenchBubbles(waterOrigin, 1.0, 18);
      this.particles.emitShockwave(waterOrigin, 2.35, 1.15, 0.42, 6.4, 0.48);
      this.quenchLingerTimer = 1.8;
      this.addShake(0.038);
    } else if (outcome === 'too_cold') {
      this.particles.emitSteam(waterOrigin, 10);
      this.particles.emitQuenchBubbles(waterOrigin, 0.35, 6);
      this.particles.emitShockwave(waterOrigin, 0.45, 0.65, 0.95, 3.6, 0.36);
      this.quenchLingerTimer = 0.7;
    }
  }

  setEquippedToolVisual(toolId: ForgingToolId | null): void {
    const cfg = getForgingToolConfig(toolId);

    // Reset hammer steel
    for (const m of this.hammerSteelMats) {
      if (cfg && cfg.slot === 'hammer') {
        m.color.setHex(cfg.colorHex);
        m.emissive.setHex(cfg.emissiveHex);
        m.emissiveIntensity = 0.65;
      } else {
        m.color.setHex(0x8e98a6);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0.0;
      }
    }

    // Reset bellows trim
    for (const m of this.bellowsAccentMats) {
      if (cfg && cfg.slot === 'bellows') {
        m.color.setHex(cfg.colorHex);
        m.emissive.setHex(cfg.emissiveHex);
        m.emissiveIntensity = 0.85;
      } else {
        m.color.setHex(0x3f444e);
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0.0;
      }
    }

    // Toggle Solar Rune Tongs beside anvil
    this.runeTongsGroup.visible = Boolean(cfg && cfg.slot === 'tongs');
  }

  setGuestbookPlaques(signedVisitors: VisitorId[]): void {
    const signedSet = new Set(signedVisitors);
    for (const [vid, mesh] of this.guestbookPlaqueMeshes.entries()) {
      const mat = mesh.material as THREE.MeshPhysicalMaterial;
      if (signedSet.has(vid)) {
        mat.color.setHex(0xd4a64c);
        mat.emissiveIntensity = 0.65;
        mat.roughness = 0.22;
      } else {
        mat.color.setHex(0x34281e);
        mat.emissiveIntensity = 0.0;
        mat.roughness = 0.62;
      }
    }
  }

  private getTextureSetForMetal(metalId: MetalId): {
    map: THREE.Texture;
    normal: THREE.Texture;
    rough: THREE.Texture;
  } {
    const kind = METALS[metalId].textureKind;
    if (kind === 'meteoric') return this.meteoricTex;
    if (kind === 'dragonsteel') return this.dragonsteelTex;
    if (kind === 'damascus') return this.damascusTex;
    return this.steelTex;
  }

  private createBladeMaterial(
    metalId: MetalId,
    qualityRatio: number,
    isDisplayBlade: boolean,
    isRankS = false,
    isLegendary = false,
    gleamingFinish = false
  ): THREE.MeshPhysicalMaterial {
    const cfg = METALS[metalId];
    const texSet = this.getTextureSetForMetal(metalId);
    const q = Math.max(0.15, Math.min(1, qualityRatio));
    const normalBoost = cfg.textureKind === 'steel' ? 0.98 : 1.42;
    const isCelestial = metalId === 'celestial';
    const baseRough = THREE.MathUtils.lerp(isDisplayBlade ? 0.40 : 0.62, cfg.bladeRoughness, q);

    return new THREE.MeshPhysicalMaterial({
      color: cfg.baseColor,
      map: texSet.map,
      normalMap: texSet.normal,
      normalScale: new THREE.Vector2(normalBoost, normalBoost),
      roughnessMap: texSet.rough,
      metalness: THREE.MathUtils.lerp(isDisplayBlade ? 0.78 : 0.62, cfg.bladeMetalness, q),
      roughness: gleamingFinish ? Math.max(0.05, baseRough * 0.65) : baseRough,
      clearcoat:
        gleamingFinish || isCelestial || isRankS || isLegendary
          ? 1.0
          : THREE.MathUtils.lerp(0.28, cfg.isExotic ? 0.95 : 0.65, q),
      clearcoatRoughness: gleamingFinish || isCelestial ? 0.03 : isRankS || isLegendary ? 0.05 : 0.14,
      iridescence:
        isCelestial
          ? 1.0
          : gleamingFinish || isRankS || isLegendary
            ? Math.max(0.82, cfg.iridescence)
            : cfg.iridescence * q,
      iridescenceIOR: isCelestial ? 1.85 : metalId === 'meteoric' ? 1.62 : 1.45,
      envMapIntensity: gleamingFinish ? 2.05 : isCelestial || isRankS || isLegendary ? 1.82 : 1.35,
      emissive: new THREE.Color(
        isCelestial || isRankS || isLegendary ? cfg.emissiveSurge : cfg.emissiveHot
      ),
      emissiveIntensity: isDisplayBlade
        ? isCelestial
          ? 0.56
          : isLegendary || gleamingFinish
            ? 0.48
            : isRankS
              ? 0.36
              : 0.12 + q * 0.14
        : 0.68,
    });
  }

  setActiveBlade(
    metalId: MetalId,
    qualityRatio = 0.85,
    progress = 0.0,
    silhouette: BladeSilhouette = 'arming'
  ): void {
    this.currentMetal = metalId;
    this.currentSilhouette = silhouette;
    if (this.activeBladeMesh) {
      if (this.activeElementalGlow) {
        this.activeBladeMesh.remove(this.activeElementalGlow.group);
        this.activeElementalGlow.dispose();
        this.activeElementalGlow = null;
      }
      this.bladePivot.remove(this.activeBladeMesh);
      this.activeBladeMesh = null;
      this.activeBladeMat = null;
      this.activeRuneOverlay = null;
    }

    const cfg = METALS[metalId];
    const template = this.bladeTemplates.get(cfg.baseMeshId) || this.bladeTemplates.get('iron');
    if (!template) return;

    const clone = template.clone(true);
    const bladeMat = this.createBladeMaterial(metalId, qualityRatio, false, false);
    const hiltColor =
      metalId === 'mythic'
        ? 0x765e98
        : metalId === 'meteoric'
          ? 0x4b3f72
          : metalId === 'dragonsteel'
            ? 0x8f2d1e
            : 0x624228;
    const hiltMat = new THREE.MeshPhysicalMaterial({
      color: hiltColor,
      metalness: 0.78,
      roughness: 0.34,
      clearcoat: 0.42,
    });

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const origMat = mesh.material as THREE.Material | THREE.Material[];
        if (Array.isArray(origMat)) {
          mesh.material = origMat.map((om) =>
            om.name.includes('Hilt') ? hiltMat : bladeMat
          );
        } else {
          mesh.material = origMat.name.includes('Hilt') ? hiltMat : bladeMat;
        }
      }
    });

    this.activeBladeMesh = clone;
    this.activeBladeMat = bladeMat;
    this.bladePivot.add(clone);

    if (this.bladeHeatHazeMat) {
      this.bladeHeatHazeMat.uniforms.uColor.value.setRGB(
        cfg.hazeRgb[0],
        cfg.hazeRgb[1],
        cfg.hazeRgb[2]
      );
    }
    this.bladeLight.color.setHex(cfg.emissiveHot);

    this.updateBladeAppearance(qualityRatio, progress, false, 0.9);
  }

  /** Attaches or updates glowing engraved runes directly on the active blade */
  setActiveBladeEngraving(engraving?: RuneEngravingData): void {
    if (!this.activeBladeMesh) return;
    if (!engraving || engraving.strokes.length === 0) {
      if (this.activeRuneOverlay) {
        this.activeBladeMesh.remove(this.activeRuneOverlay.group);
        this.activeRuneOverlay.texture.dispose();
        this.activeRuneOverlay.mat.dispose();
        this.activeRuneOverlay = null;
      }
      return;
    }

    if (this.activeRuneOverlay) {
      renderRuneTexture(engraving, this.activeRuneOverlay.canvas);
      this.activeRuneOverlay.texture.needsUpdate = true;
    } else {
      const overlay = createBladeRuneOverlay(engraving);
      this.activeBladeMesh.add(overlay.group);
      this.activeRuneOverlay = {
        group: overlay.group,
        mat: overlay.mat,
        texture: overlay.texture,
        canvas: overlay.texture.image as HTMLCanvasElement,
      };
    }
  }

  /** Attaches or updates a Mythic Rune Elemental Glow aura directly on the active 3D blade */
  setActiveBladeEnchantment(enchantId?: MythicEnchantmentId): void {
    if (!this.activeBladeMesh) return;
    if (this.activeElementalGlow) {
      this.activeBladeMesh.remove(this.activeElementalGlow.group);
      this.activeElementalGlow.dispose();
      this.activeElementalGlow = null;
    }
    if (!enchantId) {
      this.enchantLightColor.setHex(0xffe0b2);
      return;
    }
    const cfg = getEnchantmentConfig(enchantId);
    if (!cfg) return;
    const handle = createBladeElementalGlow(enchantId);
    this.activeBladeMesh.add(handle.group);
    this.activeElementalGlow = handle;
    this.enchantLightColor.setHex(cfg.colorHex);
  }

  /** Emits an elemental spark & shockwave burst when imbuing a Mythic Rune Enchantment */
  emitEnchantBurst(enchantId: MythicEnchantmentId): void {
    const cfg = getEnchantmentConfig(enchantId);
    if (!cfg) return;
    const origin = new THREE.Vector3(-0.08, ANVIL_Y + 0.05, 0);
    this.particles.emitSparks(origin, 28, 0.85, true, false, cfg.sparkRgb);
    this.particles.emitShockwave(
      origin,
      cfg.sparkRgb[0],
      cfg.sparkRgb[1],
      cfg.sparkRgb[2],
      5.2,
      0.52
    );
    this.perfectFlash = Math.max(this.perfectFlash, 0.9);
  }

  /** Raycasts pointer NDC onto the blade fuller plane for live freehand rune etching */
  pickBladeEngraveUV(ndcX: number, ndcY: number): { u: number; v: number; worldPos: THREE.Vector3 } | null {
    if (!this.engraveHitPlane) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObject(this.engraveHitPlane, false);
    if (hits.length === 0 || !hits[0].uv) return null;
    const uv = hits[0].uv;
    return {
      u: Math.max(0.02, Math.min(0.98, uv.x)),
      v: Math.max(0.08, Math.min(0.92, 1.0 - uv.y)),
      worldPos: hits[0].point.clone(),
    };
  }

  /** Emits fine arcane-ember etching sparks at the chisel contact point on the blade */
  emitEngraveSparks(worldPos: THREE.Vector3, style: RuneStyleId): void {
    const cfg = RUNE_STYLES[style] || RUNE_STYLES.ember;
    this.particles.emitSparks(worldPos, 7, 0.42, false, false, cfg.sparkRgb);
  }

  setBladeVisible(visible: boolean): void {
    if (this.activeBladeMesh) {
      this.activeBladeMesh.visible = visible;
    }
    if (this.bladeHeatHazeMesh) {
      this.bladeHeatHazeMesh.visible = visible;
    }
  }

  /**
   * Dynamically updates the forged blade's silhouette refinement, polish, temper iridescence,
   * glowing emissive heat, and thermal haze intensity based on quality, progress, Forge Surge, and heatRatio.
   */
  updateBladeAppearance(
    qualityRatio: number,
    progress: number,
    surgeActive: boolean,
    heatRatio = 0.85
  ): void {
    if (!this.activeBladeMesh || !this.activeBladeMat) return;
    const cfg = METALS[this.currentMetal];
    const q = Math.max(0, Math.min(1, qualityRatio));
    const p = Math.max(0, Math.min(1, progress));
    const h = Math.max(0, Math.min(1, heatRatio));
    this.currentHeatRatio = h;

    const [sx, sy, sz] = SILHOUETTE_SCALE[this.currentSilhouette] || [1, 1, 1];

    // Shape refinement + physical impact compression/rebound pulse on hammer strikes
    const lengthScale = (0.87 + 0.15 * p + this.bladeSquash * 0.04) * sx;
    const thicknessScale = (1.28 - 0.30 * p * (0.6 + 0.4 * q)) * (1.0 - this.bladeSquash * 0.18) * sy;
    this.activeBladeMesh.scale.set(lengthScale, thicknessScale, (1.0 + this.bladeSquash * 0.04) * sz);

    // Polish, gleam, and heat-blued temper iridescence reflect quality
    this.activeBladeMat.roughness = THREE.MathUtils.lerp(0.64, cfg.bladeRoughness, q);
    this.activeBladeMat.metalness = THREE.MathUtils.lerp(0.60, cfg.bladeMetalness, q);
    this.activeBladeMat.iridescence = cfg.iridescence * (0.28 + 0.72 * q * p);

    // Emissive heat color: cold dark charcoal-red when heat drops, radiant hot ore color when glowing
    const baseEmissive = new THREE.Color(cfg.emissiveHot);
    const surgeEmissive = new THREE.Color(cfg.emissiveSurge);
    const dullColor = new THREE.Color(0x2e0e08);

    const thermalFactor = Math.max(0.15, q * 0.55 + h * 0.45);
    const targetColor = dullColor.clone().lerp(baseEmissive, thermalFactor);
    if (surgeActive || this.perfectFlash > 0.2) {
      targetColor.lerp(surgeEmissive, Math.min(0.85, (surgeActive ? 0.65 : 0) + this.perfectFlash * 0.45));
    }
    this.activeBladeMat.emissive.copy(targetColor);

    const heatBase =
      0.16 +
      thermalFactor * 0.72 +
      (surgeActive ? 0.66 : 0) +
      this.bladeHeatFlash * 0.88 +
      this.perfectFlash * 0.55;
    const quenchCool = 1.0 - this.quenchBlend * 0.52;
    this.activeBladeMat.emissiveIntensity = heatBase * quenchCool;
  }

  /**
   * Populate the 3D Workshop Display Wall with up to 12 completed gleaming blades!
   * Each blade is mounted on wrought-iron cradle pegs, preserves its glowing engraved runes,
   * and is tagged for 3D raycast inspection.
   */
  refreshWeaponWall(blades: ForgedBladeRecord[]): void {
    while (this.wallBladesGroup.children.length > 0) {
      this.wallBladesGroup.remove(this.wallBladesGroup.children[0]);
    }
    this.wallSlots = [];

    const displayed = blades.slice(0, 12);
    for (let i = 0; i < displayed.length; i++) {
      const rec = displayed[i];
      const cfg = METALS[rec.metalId] || METALS.iron;
      const template = this.bladeTemplates.get(cfg.baseMeshId) || this.bladeTemplates.get('iron');
      if (!template) continue;

      const q = Math.max(0.2, Math.min(1, rec.quality / 100));
      const isS = rec.rank === 'S';
      const isLeg = Boolean(rec.isLegendary);
      const isGleam = Boolean(rec.gleamingFinish);
      const clone = template.clone(true);
      const bladeMat = this.createBladeMaterial(rec.metalId, q, true, isS, isLeg, isGleam);
      const baseEmissiveIntensity = bladeMat.emissiveIntensity;

      const hiltMat = new THREE.MeshPhysicalMaterial({
        color: isLeg ? 0xffc845 : isS ? 0xd9ae48 : rec.rank === 'A' ? 0x8d6c45 : 0x5c3e26,
        metalness: isLeg || isS ? 0.92 : 0.72,
        roughness: isLeg || isS ? 0.20 : 0.42,
        clearcoat: isLeg || isS ? 0.85 : 0.25,
      });

      clone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.wallBladeIndex = i;
          const origMat = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(origMat)) {
            mesh.material = origMat.map((om) =>
              om.name.includes('Hilt') ? hiltMat : bladeMat
            );
          } else {
            mesh.material = origMat.name.includes('Hilt') ? hiltMat : bladeMat;
          }
        }
      });

      // Attach saved glowing engraved runes to the mounted wall blade!
      if (rec.engraving && rec.engraving.strokes.length > 0) {
        const runeOverlay = createBladeRuneOverlay(rec.engraving);
        runeOverlay.group.traverse((c) => {
          c.userData.wallBladeIndex = i;
        });
        clone.add(runeOverlay.group);
      }

      // Attach Mythic Elemental Glow aura if this blade has been enchanted!
      let elementalGlow: BladeElementalGlowHandle | undefined;
      if (rec.enchantment) {
        elementalGlow = createBladeElementalGlow(rec.enchantment);
        elementalGlow.group.traverse((c) => {
          c.userData.wallBladeIndex = i;
        });
        clone.add(elementalGlow.group);
      }

      const slotGroup = new THREE.Group();
      slotGroup.userData.wallBladeIndex = i;
      const basePos = this.getWallSlotPosition(i);
      const baseRot = new THREE.Euler(Math.PI / 2, 0, 0);

      const [sx, sy, sz] = SILHOUETTE_SCALE[rec.silhouette || 'arming'];
      const sleek = 0.88 + q * 0.12;
      clone.scale.set(0.80 * sleek * sx, 0.84 * sy, 0.84 * sz);
      slotGroup.add(clone);
      slotGroup.position.copy(basePos);
      slotGroup.rotation.copy(baseRot);

      this.wallBladesGroup.add(slotGroup);
      this.wallSlots.push({
        index: i,
        record: rec,
        group: slotGroup,
        bladeMat,
        baseEmissiveIntensity,
        basePos,
        baseRot,
        elementalGlow,
      });
    }

    if (this.inspectedIndex !== null && this.inspectedIndex >= this.wallSlots.length) {
      this.inspectedIndex = null;
    }
  }

  /** Raycasts against mounted 3D blades on the Workshop Wall */
  pickWallBlade(ndcX: number, ndcY: number): number | null {
    if (this.wallSlots.length === 0) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObjects(this.wallBladesGroup.children, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (typeof obj.userData.wallBladeIndex === 'number') {
          return obj.userData.wallBladeIndex;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  setHoveredWallBlade(index: number | null): void {
    this.hoveredIndex = index;
  }

  setInspectedWallBlade(index: number | null): void {
    if (index !== null && (index < 0 || index >= this.wallSlots.length)) {
      this.inspectedIndex = null;
    } else {
      this.inspectedIndex = index;
    }
    this.inspectYawOffset = 0;
    this.inspectPitchOffset = 0;

    if (this.inspectedIndex !== null) {
      const slot = this.wallSlots[this.inspectedIndex];
      // Frame the inspected blade up close with room on the right for the inspection card
      this.cameraTargetPos.set(slot.basePos.x + 0.14, slot.basePos.y + 0.02, slot.basePos.z + 0.96);
      this.cameraTargetLook.set(slot.basePos.x + 0.10, slot.basePos.y, slot.basePos.z + 0.24);
      this.inspectLight.position.set(slot.basePos.x - 0.25, slot.basePos.y + 0.35, slot.basePos.z + 0.72);
    } else {
      this.setCameraMode('wall');
    }
  }

  addInspectRotation(deltaX: number, deltaY: number): void {
    if (this.inspectedIndex === null) return;
    this.inspectYawOffset = THREE.MathUtils.clamp(this.inspectYawOffset + deltaX * 0.008, -0.75, 0.75);
    this.inspectPitchOffset = THREE.MathUtils.clamp(this.inspectPitchOffset + deltaY * 0.006, -0.45, 0.45);
  }

  // ==================== HEIRLOOM GALLERY ROOM ====================

  /**
   * Builds the dedicated Heirloom Gallery wing off the main workshop with dark slate stone,
   * crimson velvet drapes, brass trim, and 4 velvet-lined display pillars with dramatic
   * overhead spotlight cones.
   */
  private buildHeirloomGallery(): void {
    this.galleryGroup.position.copy(GALLERY_CENTER);
    this.galleryPillars = [];

    // Dark polished slate floor
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.floorTex.map,
      normalMap: this.floorTex.normal,
      roughnessMap: this.floorTex.rough,
      color: 0x2c2732,
      roughness: 0.48,
      metalness: 0.22,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 6.2), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.galleryGroup.add(floor);

    // Rich crimson carpet runner leading to the pillars
    const carpetMat = new THREE.MeshStandardMaterial({
      color: 0x5c1420,
      roughness: 0.92,
      metalness: 0.04,
    });
    const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), carpetMat);
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.set(0, 0.008, 0.35);
    this.galleryGroup.add(carpet);

    // Stone walls enclosing the Heirloom Gallery
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.stoneTex.map,
      normalMap: this.stoneTex.normal,
      roughnessMap: this.stoneTex.rough,
      color: 0x2a242b,
      roughness: 0.85,
      metalness: 0.08,
    });
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.4), wallMat);
    backWall.position.set(0, 2.2, -2.0);
    this.galleryGroup.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.4), wallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-3.6, 2.2, 0.5);
    this.galleryGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.4), wallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(3.6, 2.2, 0.5);
    this.galleryGroup.add(rightWall);

    // Velvet wall tapestries & gilded trim columns along back wall
    const velvetWallMat = new THREE.MeshStandardMaterial({
      color: 0x621526,
      roughness: 0.88,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9a84e,
      roughness: 0.28,
      metalness: 0.88,
    });
    const plinthStoneMat = new THREE.MeshStandardMaterial({
      color: 0x232028,
      roughness: 0.55,
      metalness: 0.24,
    });

    for (let i = 0; i < 4; i++) {
      const tx = -2.1 + i * 1.4;
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.8, 0.04), velvetWallMat);
      drape.position.set(tx, 2.05, -1.94);
      this.galleryGroup.add(drape);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.98, 12), brassMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(tx, 3.46, -1.90);
      this.galleryGroup.add(rod);
    }

    // 4 Velvet-lined display pillars arranged in a regal arc
    const pillarCoords: Array<[number, number]> = [
      [-1.85, -0.58],
      [-0.64, -0.88],
      [0.64, -0.88],
      [1.85, -0.58],
    ];

    pillarCoords.forEach(([px, pz], idx) => {
      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(px, 0, pz);

      // Stepped octagonal base + fluted shaft + capital
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.16, 8), plinthStoneMat);
      base.position.y = 0.08;
      pillarGroup.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.94, 8), plinthStoneMat);
      shaft.position.y = 0.62;
      pillarGroup.add(shaft);

      const brassBandBot = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.035, 16), brassMat);
      brassBandBot.position.y = 0.18;
      pillarGroup.add(brassBandBot);

      const brassBandTop = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.04, 16), brassMat);
      brassBandTop.position.y = 1.08;
      pillarGroup.add(brassBandTop);

      // Plush crimson velvet cushion lining the top of the pillar
      const velvetMat = new THREE.MeshStandardMaterial({
        color: 0x5c0c1b,
        emissive: new THREE.Color(0x180206),
        emissiveIntensity: 0.25,
        roughness: 0.90,
        metalness: 0.04,
      });
      const velvetPad = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.07, 16), velvetMat);
      velvetPad.position.y = 1.13;
      pillarGroup.add(velvetPad);

      // Twin brass display cradles
      for (const cx of [-0.12, 0.12]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.16, 8), brassMat);
        post.position.set(cx, 1.24, 0);
        pillarGroup.add(post);
      }

      // Overhead brass spotlight fixture + dramatic volumetric light cone
      const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 12), brassMat);
      lamp.position.set(0, 3.18, 0.04);
      pillarGroup.add(lamp);

      const coneMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xffe0a4),
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const lightCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.25, 24, 1, true), coneMat);
      lightCone.position.set(0, 2.02, 0.02);
      pillarGroup.add(lightCone);

      // Weapon mount anchor floating cleanly above the velvet cushion
      const mountAnchor = new THREE.Group();
      mountAnchor.position.set(0, 1.46, 0);
      pillarGroup.add(mountAnchor);

      // Invisible generous raycast hitbox for clicking the pillar or mounted blade
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.40, 0.40, 1.85, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 1.05;
      hitMesh.userData.galleryPillarIndex = idx;
      pillarGroup.add(hitMesh);

      this.galleryGroup.add(pillarGroup);

      this.galleryPillars.push({
        index: idx,
        pillarPos: new THREE.Vector3(GALLERY_CENTER.x + px, 1.46, GALLERY_CENTER.z + pz),
        mountAnchor,
        bladeRoot: null,
        record: null,
        elementalGlow: null,
        coneMat,
        velvetMat,
        hitMesh,
      });
    });
  }

  /** Populates the 4 Heirloom Gallery velvet pillars with the player's mounted legendary blades. */
  refreshHeirloomGallery(blades: ForgedBladeRecord[], mounts: Array<string | null>): void {
    const byId = new Map(blades.map((b) => [b.id, b]));

    for (let i = 0; i < this.galleryPillars.length; i++) {
      const slot = this.galleryPillars[i];
      if (slot.bladeRoot) {
        slot.mountAnchor.remove(slot.bladeRoot);
        slot.bladeRoot = null;
      }
      if (slot.elementalGlow) {
        slot.elementalGlow.dispose();
        slot.elementalGlow = null;
      }
      slot.record = null;

      const mountedId = mounts[i];
      const rec = mountedId ? byId.get(mountedId) : undefined;
      if (!rec) {
        slot.coneMat.color.setHex(0xffe0a4);
        slot.coneMat.opacity = 0.045;
        continue;
      }

      const cfg = METALS[rec.metalId] || METALS.iron;
      const template = this.bladeTemplates.get(cfg.baseMeshId) || this.bladeTemplates.get('iron');
      if (!template) continue;

      const q = Math.max(0.4, Math.min(1, rec.quality / 100));
      const clone = template.clone(true);
      const bladeMat = this.createBladeMaterial(
        rec.metalId,
        q,
        true,
        rec.rank === 'S',
        true,
        Boolean(rec.gleamingFinish)
      );
      const hiltMat = new THREE.MeshPhysicalMaterial({
        color: 0xffd058,
        metalness: 0.94,
        roughness: 0.18,
        clearcoat: 0.85,
      });

      clone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.galleryPillarIndex = i;
          const origMat = mesh.material as THREE.Material | THREE.Material[];
          if (Array.isArray(origMat)) {
            mesh.material = origMat.map((om) =>
              om.name.includes('Hilt') ? hiltMat : bladeMat
            );
          } else {
            mesh.material = origMat.name.includes('Hilt') ? hiltMat : bladeMat;
          }
        }
      });

      if (rec.engraving && rec.engraving.strokes.length > 0) {
        const runeOverlay = createBladeRuneOverlay(rec.engraving);
        clone.add(runeOverlay.group);
      }

      if (rec.enchantment) {
        const glow = createBladeElementalGlow(rec.enchantment);
        clone.add(glow.group);
        slot.elementalGlow = glow;
        const eCfg = getEnchantmentConfig(rec.enchantment);
        if (eCfg) {
          slot.coneMat.color.setHex(eCfg.colorHex);
        }
      } else {
        slot.coneMat.color.setHex(0xffe0a4);
      }
      slot.coneMat.opacity = 0.095;

      const bladeRoot = new THREE.Group();
      const [sx, sy, sz] = SILHOUETTE_SCALE[rec.silhouette || 'arming'];
      clone.scale.set(0.92 * sx, 0.96 * sy, 0.96 * sz);
      // Display upright/regally angled so the full blade profile catches the spotlight
      clone.rotation.set(Math.PI / 2, 0, Math.PI * 0.12);
      bladeRoot.add(clone);
      slot.mountAnchor.add(bladeRoot);
      slot.bladeRoot = bladeRoot;
      slot.record = rec;
    }
  }

  /** Raycasts against the 4 Heirloom Gallery display pillars */
  pickGalleryPillar(ndcX: number, ndcY: number): number | null {
    if (this.galleryPillars.length === 0) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObjects(this.galleryGroup.children, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj) {
        if (typeof obj.userData.galleryPillarIndex === 'number') {
          return obj.userData.galleryPillarIndex;
        }
        obj = obj.parent;
      }
    }
    return null;
  }

  setInspectedGalleryPillar(index: number | null): void {
    if (index !== null && (index < 0 || index >= this.galleryPillars.length)) {
      this.galleryInspectedPillar = null;
    } else {
      this.galleryInspectedPillar = index;
    }
    this.galleryInspectYaw = 0;
    this.galleryInspectPitch = 0;

    if (this.galleryInspectedPillar !== null) {
      const slot = this.galleryPillars[this.galleryInspectedPillar];
      this.cameraTargetPos.set(
        slot.pillarPos.x + 0.12,
        slot.pillarPos.y + 0.14,
        slot.pillarPos.z + 1.18
      );
      this.cameraTargetLook.set(slot.pillarPos.x + 0.08, slot.pillarPos.y - 0.04, slot.pillarPos.z);
      this.gallerySpotLight.position.set(
        slot.pillarPos.x - 0.15,
        slot.pillarPos.y + 1.15,
        slot.pillarPos.z + 0.55
      );
      const eCfg = slot.record?.enchantment ? getEnchantmentConfig(slot.record.enchantment) : null;
      this.gallerySpotLight.color.setHex(eCfg ? eCfg.colorHex : 0xfff0d4);
    } else {
      this.gallerySpotLight.position.set(GALLERY_CENTER.x, 2.85, GALLERY_CENTER.z - 0.1);
      this.gallerySpotLight.color.setHex(0xfff0d4);
      this.setCameraMode('gallery');
    }
  }

  addGalleryInspectRotation(deltaX: number, deltaY: number): void {
    if (this.galleryInspectedPillar === null) return;
    this.galleryInspectYaw = THREE.MathUtils.clamp(
      this.galleryInspectYaw + deltaX * 0.009,
      -Math.PI * 0.75,
      Math.PI * 0.75
    );
    this.galleryInspectPitch = THREE.MathUtils.clamp(
      this.galleryInspectPitch + deltaY * 0.006,
      -0.42,
      0.42
    );
  }

  // ==================== TOURNAMENT CROWD, BANNERS & 3D TROPHIES ====================

  private buildTournamentBannersAndTrophyShelf(): void {
    const crimsonBannerMat = new THREE.MeshStandardMaterial({
      color: 0x8f1826,
      roughness: 0.78,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe6b44c,
      roughness: 0.25,
      metalness: 0.90,
      emissive: new THREE.Color(0x4a3108),
      emissiveIntensity: 0.35,
    });

    // 4 Festive Tournament Heraldic Banners hung on left, back, and right beams
    const bannerPositions: Array<[number, number, number, number]> = [
      [-1.88, 2.45, -1.65, 0.38],
      [-0.78, 2.55, -2.02, 0.0],
      [0.42, 2.55, -2.02, 0.0],
      [2.12, 2.45, -1.45, -0.45],
    ];
    this.tournamentBannerMeshes = [];
    for (const [bx, by, bz, ry] of bannerPositions) {
      const grp = new THREE.Group();
      grp.position.set(bx, by, bz);
      grp.rotation.y = ry;

      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), goldTrimMat);
      crossbar.rotation.z = Math.PI / 2;
      grp.add(crossbar);

      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.92), crimsonBannerMat);
      cloth.position.y = -0.46;
      grp.add(cloth);

      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldTrimMat);
      emblem.scale.set(1.0, 1.35, 0.25);
      emblem.position.set(0, -0.36, 0.015);
      grp.add(emblem);

      this.tournamentBannerMeshes.push(cloth);
      this.tournamentBannersGroup.add(grp);
    }
    this.tournamentBannersGroup.visible = false;

    // 3D Workshop Trophy Shelf on the left-rear stone wall for Tournament Trophies
    const shelfWoodMat = new THREE.MeshStandardMaterial({
      map: this.oakTex.map,
      normalMap: this.oakTex.normal,
      roughnessMap: this.oakTex.rough,
      color: 0x5c3c24,
      roughness: 0.72,
    });
    const shelfBoard = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 0.24), shelfWoodMat);
    shelfBoard.position.set(-0.62, 1.88, -1.96);
    this.tournamentTrophyShelfGroup.add(shelfBoard);
    this.tournamentTrophyShelfGroup.visible = false;
  }

  /** Shows or hides the animated Tournament Crowd & Heraldic Banners around the workshop. */
  setTournamentMode(active: boolean, crowdEnergy = 0.65): void {
    this.tournamentActive = active;
    this.tournamentCrowdEnergy = Math.max(0.3, Math.min(1.0, crowdEnergy));
    this.tournamentCrowdGroup.visible = active;
    this.tournamentBannersGroup.visible = active;
    if (active) {
      this.crowdCheerBurstTimer = 1.6;
    }
  }

  /** Triggers an excited wave of jumping/cheering from the Tournament Crowd. */
  triggerCrowdCheerBurst(): void {
    if (!this.tournamentActive) return;
    this.crowdCheerBurstTimer = 1.8;
  }

  /** Renders up to 5 gleaming 3D golden Tournament Trophy chalices on the workshop shelf. */
  refreshTournamentTrophies(trophyCount: number): void {
    // Keep the shelf board (index 0) and rebuild chalice meshes
    while (this.tournamentTrophyShelfGroup.children.length > 1) {
      this.tournamentTrophyShelfGroup.remove(this.tournamentTrophyShelfGroup.children[1]);
    }
    const count = Math.max(0, Math.min(5, trophyCount));
    this.tournamentTrophyShelfGroup.visible = count > 0;
    if (count === 0) return;

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd252,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.8,
      emissive: new THREE.Color(0x5c3906),
      emissiveIntensity: 0.35,
    });

    for (let i = 0; i < count; i++) {
      const chalice = new THREE.Group();
      const tx = -1.04 + i * 0.21;
      chalice.position.set(tx, 1.91, -1.94);

      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, 0.035, 12), goldMat);
      foot.position.y = 0.018;
      chalice.add(foot);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.075, 10), goldMat);
      stem.position.y = 0.068;
      chalice.add(stem);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.026, 0.095, 14), goldMat);
      cup.position.y = 0.145;
      chalice.add(cup);

      this.tournamentTrophyShelfGroup.add(chalice);
    }
  }

  private createHotspotPool(): void {
    const coreGeom = new THREE.CircleGeometry(0.032, 28);
    const outerGeom = new THREE.RingGeometry(0.088, 0.102, 40);
    const targetGeom = new THREE.RingGeometry(0.044, 0.053, 40);
    const trackGeom = new THREE.PlaneGeometry(0.44, 0.040);
    const arrowGeom = new THREE.ConeGeometry(0.036, 0.072, 3);
    const holdGeom = new THREE.RingGeometry(0.056, 0.070, 40);

    for (let i = 0; i < 8; i++) {
      const group = new THREE.Group();
      group.visible = false;

      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 0.78, 0.22),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const outerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.55, 1.15, 0.42),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const targetMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.65, 1.35, 0.75),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const trackMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.45, 0.85, 0.24),
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const core = new THREE.Mesh(coreGeom, coreMat);
      core.rotation.x = -Math.PI / 2;

      const outerRing = new THREE.Mesh(outerGeom, outerMat);
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.004;

      const targetRing = new THREE.Mesh(targetGeom, targetMat);
      targetRing.rotation.x = -Math.PI / 2;
      targetRing.position.y = 0.002;

      const swipeTrack = new THREE.Mesh(trackGeom, trackMat);
      swipeTrack.rotation.x = -Math.PI / 2;
      swipeTrack.position.y = 0.001;

      const swipeArrow = new THREE.Mesh(arrowGeom, outerMat);
      swipeArrow.rotation.z = -Math.PI / 2;
      swipeArrow.position.y = 0.012;

      const holdArc = new THREE.Mesh(holdGeom, outerMat);
      holdArc.rotation.x = -Math.PI / 2;
      holdArc.position.y = 0.006;

      group.add(core, outerRing, targetRing, swipeTrack, swipeArrow, holdArc);
      this.scene.add(group);

      this.hotspotPool.push({
        group,
        core,
        outerRing,
        targetRing,
        swipeTrack,
        swipeArrow,
        holdArc,
        coreMat,
        outerMat,
        targetMat,
        trackMat,
      });
    }
  }

  private createForgeSpirit(): void {
    this.spiritGroup.position.set(-0.56, 1.38, -0.28);
    this.spiritGroup.visible = false;

    this.spiritCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.4, 1.85, 0.72),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.082, 1), this.spiritCoreMat);
    this.spiritGroup.add(coreMesh);

    this.spiritAuraMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.65, 1.05, 0.35),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const auraMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.145, 2), this.spiritAuraMat);
    this.spiritGroup.add(auraMesh);

    this.spiritRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.7, 0.75),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.spiritRingA = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.008, 12, 48), this.spiritRingMat);
    this.spiritRingA.rotation.x = Math.PI * 0.35;
    this.spiritGroup.add(this.spiritRingA);

    this.spiritRingB = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.006, 12, 40), this.spiritRingMat);
    this.spiritRingB.rotation.y = Math.PI * 0.4;
    this.spiritGroup.add(this.spiritRingB);

    const moteGeom = new THREE.OctahedronGeometry(0.018, 0);
    for (let i = 0; i < 5; i++) {
      const mote = new THREE.Mesh(moteGeom, this.spiritCoreMat);
      this.spiritGroup.add(mote);
      this.spiritMotes.push(mote);
    }

    // Invisible click/tap target sphere for direct 3D channeling
    this.spiritHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.spiritGroup.add(this.spiritHitMesh);

    this.scene.add(this.spiritGroup);
  }

  setForgeSpiritVisual(manifested: boolean, buffType: ForgeSpiritBuffType = 'double_accuracy'): void {
    const justManifested = manifested && !this.spiritManifested;
    this.spiritManifested = manifested;
    this.spiritBuffType = buffType;

    if (buffType === 'double_accuracy') {
      this.spiritCoreMat.color.setRGB(1.85, 1.28, 0.42);
      this.spiritAuraMat.color.setRGB(1.35, 0.78, 0.22);
      this.spiritRingMat.color.setRGB(1.95, 1.42, 0.52);
      this.spiritLight.color.setHex(0xffb84d);
    } else {
      this.spiritCoreMat.color.setRGB(0.55, 1.75, 2.05);
      this.spiritAuraMat.color.setRGB(0.25, 1.15, 1.75);
      this.spiritRingMat.color.setRGB(0.58, 1.85, 2.15);
      this.spiritLight.color.setHex(0x66e3ff);
    }

    if (justManifested) {
      this.spiritGroup.visible = true;
      const pos = this.spiritGroup.position.clone();
      const rgb: [number, number, number] =
        buffType === 'double_accuracy' ? [2.1, 1.55, 0.45] : [0.55, 1.85, 2.35];
      this.particles.emitSparks(pos, 32, 0.85, false, false, rgb);
      this.particles.emitShockwave(pos, rgb[0], rgb[1], rgb[2], 4.8, 0.48);
    }
  }

  triggerSpiritChannelVfx(buffType: ForgeSpiritBuffType): void {
    this.spiritChannelFlash = 1.0;
    const spiritPos = this.spiritGroup.position.clone();
    const anvilPos = new THREE.Vector3(-0.04, ANVIL_Y + 0.06, 0.0);
    const rgb: [number, number, number] =
      buffType === 'double_accuracy' ? [2.25, 1.75, 0.55] : [0.52, 1.95, 2.45];

    this.particles.emitSparks(spiritPos, 64, 1.25, buffType === 'double_accuracy', true, rgb);
    this.particles.emitShockwave(spiritPos, rgb[0], rgb[1], rgb[2], 6.4, 0.45);
    this.particles.emitSparks(anvilPos, 48, 1.1, buffType === 'double_accuracy', true, rgb);
    this.particles.emitShockwave(anvilPos, rgb[0], rgb[1], rgb[2], 6.0, 0.42);
    if (buffType === 'instant_cool') {
      this.particles.emitSteam(anvilPos, 24);
    }
    this.addShake(0.032);
  }

  pickForgeSpirit(ndcX: number, ndcY: number): boolean {
    if (!this.spiritManifested || !this.spiritGroup.visible) return false;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObject(this.spiritHitMesh, false);
    return hits.length > 0;
  }

  private createCelestialForgeSpirit(): void {
    // Positioned upper-right beside the anvil — framed cleanly to the right of the title text
    this.celestialSpiritGroup.position.set(0.68, 1.32, -0.32);
    this.celestialSpiritGroup.visible = false;

    // 8-pointed cosmic starlight crystal core (two intersecting octahedra)
    this.celestialCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.45, 1.22, 2.25),
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreGeom = new THREE.OctahedronGeometry(0.082, 0);
    this.celestialCoreA = new THREE.Mesh(coreGeom, this.celestialCoreMat);
    this.celestialCoreB = new THREE.Mesh(coreGeom, this.celestialCoreMat);
    this.celestialCoreB.rotation.set(Math.PI * 0.25, Math.PI * 0.25, Math.PI * 0.25);
    this.celestialCoreB.scale.setScalar(0.92);
    this.celestialSpiritGroup.add(this.celestialCoreA);
    this.celestialSpiritGroup.add(this.celestialCoreB);

    // Inner violet-magenta nebula mantle (saturated, non-blown-out)
    this.celestialNebulaMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.92, 0.24, 1.68),
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const nebulaMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.132, 2), this.celestialNebulaMat);
    this.celestialSpiritGroup.add(nebulaMesh);

    // Outer celestial indigo-cyan aura halo (soft translucent rim)
    this.celestialAuraMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.32, 0.58, 1.38),
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const auraHalo = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 18), this.celestialAuraMat);
    this.celestialSpiritGroup.add(auraHalo);

    // Three counter-rotating celestial astrolabe gyro rings (astral gold & starlight cyan)
    this.celestialRingGoldMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.55, 1.22, 0.55),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.celestialRingCyanMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.45, 1.25, 1.85),
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.celestialRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.245, 0.0055, 12, 56),
      this.celestialRingGoldMat
    );
    this.celestialRingOuter.rotation.x = Math.PI * 0.38;
    this.celestialSpiritGroup.add(this.celestialRingOuter);

    this.celestialRingMid = new THREE.Mesh(
      new THREE.TorusGeometry(0.195, 0.006, 12, 48),
      this.celestialRingCyanMat
    );
    this.celestialRingMid.rotation.y = Math.PI * 0.32;
    this.celestialSpiritGroup.add(this.celestialRingMid);

    this.celestialRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.0045, 10, 40),
      this.celestialRingGoldMat
    );
    this.celestialRingInner.rotation.x = -Math.PI * 0.25;
    this.celestialSpiritGroup.add(this.celestialRingInner);

    // 9 orbiting starlight motes across inclined cosmic planes
    const moteDiamondGeom = new THREE.OctahedronGeometry(0.016, 0);
    const moteOrbGeom = new THREE.SphereGeometry(0.012, 8, 8);
    const motePalette: Array<[number, number, number]> = [
      [1.65, 1.55, 2.15], // starlight white-lavender
      [1.35, 0.45, 2.05], // nebula violet
      [0.48, 1.45, 2.05], // cosmic cyan
      [1.75, 1.42, 0.68], // astral gold
    ];
    for (let i = 0; i < 9; i++) {
      const rgb = motePalette[i % motePalette.length];
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(rgb[0], rgb[1], rgb[2]),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(i % 2 === 0 ? moteDiamondGeom : moteOrbGeom, mat);
      this.celestialSpiritGroup.add(mesh);
      this.celestialMotes.push({
        mesh,
        mat,
        radius: 0.22 + (i % 3) * 0.055,
        speed: (i % 2 === 0 ? 1 : -1) * (1.25 + (i % 4) * 0.32),
        phase: (i * Math.PI * 2) / 9,
        inclination: ((i % 3) - 1) * 0.55,
      });
    }

    // Generous invisible hit sphere for direct 3D click/tap channeling
    this.celestialSpiritHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 12, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.celestialSpiritGroup.add(this.celestialSpiritHitMesh);
    this.scene.add(this.celestialSpiritGroup);

    // Pooled Rare Starlight Burst meshes (ethereal skylight starlight shaft + crisp expanding constellation ring)
    this.starlightPillarMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.55, 0.35, 1.35),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.starlightPillarMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.42, 2.6, 24, 1, true),
      this.starlightPillarMat
    );
    this.starlightPillarMesh.position.set(0.04, ANVIL_Y + 1.25, -0.06);
    this.starlightPillarMesh.visible = false;
    this.scene.add(this.starlightPillarMesh);

    this.starlightWaveMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.62, 0.95, 1.65),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.starlightWaveMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.26, 0.31, 64),
      this.starlightWaveMat
    );
    this.starlightWaveMesh.rotation.x = -Math.PI * 0.5;
    this.starlightWaveMesh.position.set(0.04, ANVIL_Y + 0.045, 0.0);
    this.starlightWaveMesh.visible = false;
    this.scene.add(this.starlightWaveMesh);

    this.starlightConstellationMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.35, 1.05, 0.52),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      wireframe: true,
    });
    this.starlightConstellationMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.008, 6, 12),
      this.starlightConstellationMat
    );
    this.starlightConstellationMesh.rotation.x = -Math.PI * 0.5;
    this.starlightConstellationMesh.position.set(0.04, ANVIL_Y + 0.08, 0.0);
    this.starlightConstellationMesh.visible = false;
    this.scene.add(this.starlightConstellationMesh);
  }

  setCelestialSpiritVisual(
    manifested: boolean,
    buffType: CelestialSpiritBuffType = 'cosmic_precision'
  ): void {
    const justManifested = manifested && !this.celestialSpiritManifested;
    this.celestialSpiritManifested = manifested;
    this.celestialSpiritBuffType = buffType;

    // Distinct cosmic starlight/nebula accents per cosmic buff (balanced for ACES + Bloom)
    if (buffType === 'cosmic_precision') {
      this.celestialCoreMat.color.setRGB(1.45, 1.22, 2.25);
      this.celestialNebulaMat.color.setRGB(0.92, 0.24, 1.68);
      this.celestialAuraMat.color.setRGB(0.32, 0.58, 1.38);
    } else if (buffType === 'celestial_temper') {
      this.celestialCoreMat.color.setRGB(1.65, 1.35, 2.05);
      this.celestialNebulaMat.color.setRGB(1.18, 0.32, 1.55);
      this.celestialAuraMat.color.setRGB(0.55, 0.65, 1.42);
    } else {
      // starlight_tempo
      this.celestialCoreMat.color.setRGB(1.25, 1.55, 2.25);
      this.celestialNebulaMat.color.setRGB(0.52, 0.42, 1.72);
      this.celestialAuraMat.color.setRGB(0.28, 0.92, 1.48);
    }

    if (justManifested) {
      this.celestialSpiritGroup.visible = true;
      const pos = this.celestialSpiritGroup.position.clone();
      this.particles.emitSparks(pos, 42, 0.95, false, true, [1.45, 1.15, 2.75]);
      this.particles.emitShockwave(pos, 1.25, 1.35, 2.8, 5.4, 0.55);
      this.spawnMeteorStreak();
    }
  }

  setCelestialBuffActive(active: boolean): void {
    this.celestialBuffActive = active;
  }

  /**
   * Triggers the rare workshop-wide Starlight Burst animation:
   * descending starlight pillar, expanding constellation wave, triple shockwaves,
   * and multi-stage cascading starlight sparks + trails across the spirit and anvil.
   */
  triggerCelestialStarlightBurst(): void {
    this.starlightBurstTimer = this.starlightBurstDuration;
    this.starlightCascadeTimer = 0.08;
    this.starlightCascadeStage = 1;

    const spiritPos = this.celestialSpiritGroup.position.clone();
    const anvilPos = new THREE.Vector3(0.02, ANVIL_Y + 0.06, 0.0);

    // Stage 0: Immediate explosive starlight bloom from spirit & anvil
    this.particles.emitSparks(spiritPos, 78, 1.35, false, true, [1.55, 1.25, 2.85]);
    this.particles.emitSparkTrails(spiritPos, 16, 1.2, false, true, [1.45, 1.55, 2.85]);
    this.particles.emitShockwave(spiritPos, 1.35, 1.25, 2.85, 7.4, 0.56);

    this.particles.emitSparks(anvilPos, 64, 1.25, false, true, [1.25, 1.85, 2.9]);
    this.particles.emitSparkTrails(anvilPos, 18, 1.28, true, true, [1.65, 1.45, 2.85]);
    this.particles.emitShockwave(anvilPos, 1.85, 1.55, 2.85, 7.8, 0.58);

    // Spawn 2 dramatic meteor streaks across the skylight simultaneously
    this.spawnMeteorStreak();
    this.spawnMeteorStreak();
    this.perfectFlash = Math.max(this.perfectFlash, 1.25);
    this.addShake(0.044);
  }

  pickCelestialSpirit(ndcX: number, ndcY: number): boolean {
    if (!this.celestialSpiritManifested || !this.celestialSpiritGroup.visible) return false;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const hits = this.raycaster.intersectObject(this.celestialSpiritHitMesh, false);
    return hits.length > 0;
  }

  /**
   * Renders active & approaching hot spots + contracting rings on the 3D blade.
   */
  renderHotspots(
    notes: NoteEvent[],
    songTime: number,
    approachTimeOverride?: number,
    perfectWindowOverride?: number
  ): void {
    const approachTime = approachTimeOverride ?? METALS[this.currentMetal].approachTime;
    const perfectWin = perfectWindowOverride ?? PERFECT_WINDOW;
    let idx = 0;

    for (const note of notes) {
      if (note.state === 'hit' || note.state === 'missed') continue;
      const dtToHit = note.time - songTime;
      const dtToEnd = note.time + note.duration - songTime;

      if (dtToHit > approachTime || dtToEnd < -0.25) continue;
      if (idx >= this.hotspotPool.length) break;

      const vis = this.hotspotPool[idx++];
      vis.group.visible = true;

      const approach = Math.max(0, Math.min(1, dtToHit / approachTime));
      const inPerfect = Math.abs(dtToHit) <= perfectWin;

      if (note.type === 'tap') {
        vis.group.position.set(note.xPos, ANVIL_Y + 0.032, 0.0);
        vis.core.visible = true;
        vis.outerRing.visible = true;
        vis.targetRing.visible = true;
        vis.swipeTrack.visible = false;
        vis.swipeArrow.visible = false;
        vis.holdArc.visible = false;

        const scale = 0.51 + approach * 2.05;
        vis.outerRing.scale.setScalar(scale);
        vis.core.scale.setScalar(inPerfect ? 1.24 : 0.85 + 0.25 * (1 - approach));

        if (inPerfect) {
          vis.outerMat.color.setRGB(2.4, 2.1, 1.15);
          vis.coreMat.color.setRGB(2.4, 1.85, 0.85);
          vis.targetMat.color.setRGB(2.5, 2.25, 1.4);
        } else {
          vis.outerMat.color.setRGB(1.55, 0.92, 0.25);
          vis.coreMat.color.setRGB(1.40, 0.55, 0.16);
          vis.targetMat.color.setRGB(1.65, 1.35, 0.75);
        }
        vis.outerMat.opacity = Math.min(1, (1.15 - approach) * 1.45);
      } else if (note.type === 'swipe') {
        const midX = (note.xPos + note.endXPos) * 0.5;
        const dir = note.endXPos > note.xPos ? 1 : -1;
        vis.group.position.set(note.xPos, ANVIL_Y + 0.034, 0.0);
        vis.core.visible = true;
        vis.outerRing.visible = true;
        vis.targetRing.visible = true;
        vis.swipeTrack.visible = true;
        vis.swipeArrow.visible = true;
        vis.holdArc.visible = false;

        vis.swipeTrack.position.x = midX - note.xPos;
        const arrowX = THREE.MathUtils.lerp(
          0,
          note.endXPos - note.xPos,
          note.engaged ? note.holdProgress : (this.elapsed * 1.9) % 1
        );
        vis.swipeArrow.position.x = arrowX;
        vis.swipeArrow.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;

        const scale = note.engaged ? 0.55 : 0.51 + approach * 2.0;
        vis.outerRing.scale.setScalar(scale);
        vis.outerMat.color.setRGB(inPerfect ? 2.3 : 1.75, inPerfect ? 1.85 : 1.15, inPerfect ? 0.75 : 0.22);
        vis.trackMat.color.setRGB(1.60, 0.92, 0.24);
        vis.coreMat.color.setRGB(1.90, 1.35, 0.42);
        vis.outerMat.opacity = 0.96;
      } else {
        vis.group.position.set(note.xPos, ANVIL_Y + 0.036, 0.0);
        vis.core.visible = true;
        vis.outerRing.visible = true;
        vis.targetRing.visible = true;
        vis.swipeTrack.visible = false;
        vis.swipeArrow.visible = false;
        vis.holdArc.visible = true;

        const scale = note.engaged ? 0.55 + note.holdProgress * 0.65 : 0.51 + approach * 2.05;
        vis.outerRing.scale.setScalar(scale);
        vis.holdArc.scale.setScalar(0.6 + note.holdProgress * 0.95);
        vis.outerMat.color.setRGB(0.42, 1.55, 2.05);
        vis.coreMat.color.setRGB(0.62, 1.72, 2.15);
        vis.targetMat.color.setRGB(1.05, 1.85, 2.15);
        vis.outerMat.opacity = 0.96;
      }
    }

    for (let i = idx; i < this.hotspotPool.length; i++) {
      this.hotspotPool[i].group.visible = false;
    }
  }

  hideAllHotspots(): void {
    for (const h of this.hotspotPool) {
      h.group.visible = false;
    }
  }

  triggerHammerStrike(
    xPos: number,
    isPerfect: boolean,
    surgeActive: boolean,
    perfectStreak = 0
  ): void {
    this.hammerTargetX = xPos;
    this.hammerMode = 'strike';
    this.hammerSwingTimer = this.hammerSwingDuration;
    this.bladeHeatFlash = isPerfect ? 1.25 : 0.52;
    this.anvilRecoil = isPerfect ? 1.0 : 0.55;
    this.bladeSquash = isPerfect ? 1.0 : 0.5;

    if (isPerfect) {
      const streakFactor = Math.min(1.8, 1.0 + perfectStreak * 0.12);
      this.perfectFlash = Math.min(1.5, 0.85 * streakFactor);
      this.addShake(surgeActive ? 0.056 : 0.034);
    } else {
      this.addShake(0.016);
    }

    const cfg = METALS[this.currentMetal];
    const hitOrigin = new THREE.Vector3(xPos, ANVIL_Y + 0.022, 0.0);
    if (isPerfect) {
      const streakExtra = Math.min(75, perfectStreak * 10);
      const sparkCount = (surgeActive ? 140 : 90) + streakExtra;
      this.particles.emitSparks(
        hitOrigin,
        sparkCount,
        surgeActive ? 1.58 : 1.38,
        surgeActive,
        true,
        cfg.isExotic ? cfg.sparkRgb : undefined
      );
      const trailCount = (surgeActive ? 42 : 28) + Math.min(18, perfectStreak * 2);
      this.particles.emitSparkTrails(
        hitOrigin,
        trailCount,
        surgeActive ? 1.32 : 1.15,
        surgeActive,
        true,
        cfg.isExotic ? cfg.sparkRgb : undefined
      );
      if (surgeActive) {
        this.particles.emitShockwave(hitOrigin, 2.8, 2.1, 0.85, 7.2, 0.38);
      } else {
        this.particles.emitShockwave(
          hitOrigin,
          cfg.sparkRgb[0] * 1.4,
          cfg.sparkRgb[1] * 1.4,
          cfg.sparkRgb[2] * 1.4,
          5.8,
          0.32
        );
      }
    } else {
      this.particles.emitSparks(
        hitOrigin,
        28,
        0.95,
        false,
        false,
        cfg.isExotic ? cfg.sparkRgb : undefined
      );
      this.particles.emitSparkTrails(
        hitOrigin,
        12,
        0.92,
        false,
        false,
        cfg.isExotic ? cfg.sparkRgb : undefined
      );
      this.particles.emitShockwave(hitOrigin, 1.8, 0.9, 0.25, 3.4, 0.24);
    }
  }

  triggerDrawStroke(startX: number, endX: number, progress: number, surgeActive: boolean): void {
    const curX = THREE.MathUtils.lerp(startX, endX, progress);
    this.hammerTargetX = curX;
    this.hammerMode = 'draw';
    this.hammerDrawProgress = progress;
    this.bladeHeatFlash = 0.95;
    const cfg = METALS[this.currentMetal];
    const origin = new THREE.Vector3(curX, ANVIL_Y + 0.026, 0);
    this.particles.emitSparks(
      origin,
      surgeActive ? 18 : 10,
      0.98,
      surgeActive,
      surgeActive,
      cfg.isExotic ? cfg.sparkRgb : undefined
    );
    this.particles.emitSparkTrails(
      origin,
      surgeActive ? 8 : 5,
      0.86,
      surgeActive,
      surgeActive,
      cfg.isExotic ? cfg.sparkRgb : undefined
    );
  }

  setQuenching(active: boolean, heatRatio?: number, inSweetSpot = false): void {
    const wasQuenching = this.quenchingNow;
    this.quenchingNow = active;
    this.quenchInSweetSpot = active && inSweetSpot;
    if (typeof heatRatio === 'number') {
      this.quenchHeatRatio = Math.max(0.2, Math.min(1.0, heatRatio));
    } else if (active) {
      this.quenchHeatRatio = Math.max(0.25, Math.min(1.0, this.currentHeatRatio));
    }
    if (active) {
      this.hammerMode = 'aside';
      this.quenchSteamTimer = 0;
      this.quenchBubbleTimer = 0;
      const h = this.quenchHeatRatio;
      const waterOrigin = new THREE.Vector3(TROUGH_POS.x, TROUGH_POS.y + 0.02, TROUGH_POS.z);
      this.particles.emitQuenchVolumetricSteam(waterOrigin, h, 14, inSweetSpot);
      this.particles.emitQuenchBubbles(waterOrigin, h, 24);
      this.particles.emitShockwave(waterOrigin, 0.72, 1.95, 2.55, 5.8 + h * 2.4, 0.56);
      this.particles.emitShockwave(
        new THREE.Vector3(waterOrigin.x, waterOrigin.y + 0.008, waterOrigin.z),
        1.1,
        2.15,
        2.5,
        3.8 + h * 1.6,
        0.38
      );
    } else {
      if (wasQuenching) {
        this.quenchLingerTimer = Math.max(this.quenchLingerTimer, 1.55);
        this.quenchLingerSteamTimer = 0;
      }
      if (this.hammerMode === 'aside') {
        this.hammerMode = 'idle';
      }
    }
  }

  /** Updates live thermal sweet-spot visual resonance on the water trough while submerged */
  setQuenchSweetSpot(inSweetSpot: boolean, tempNormalized?: number): void {
    if (typeof tempNormalized === 'number') {
      this.quenchHeatRatio = Math.max(0.2, Math.min(1.0, tempNormalized));
    }
    const entered = inSweetSpot && !this.quenchInSweetSpot && this.quenchingNow;
    this.quenchInSweetSpot = this.quenchingNow && inSweetSpot;
    if (entered) {
      const waterOrigin = new THREE.Vector3(TROUGH_POS.x, TROUGH_POS.y + 0.025, TROUGH_POS.z);
      this.particles.emitShockwave(waterOrigin, 0.85, 2.4, 2.65, 6.2, 0.45);
      this.particles.emitSparks(waterOrigin, 18, 0.72, false, true, [0.9, 2.3, 2.65]);
      this.particles.emitQuenchVolumetricSteam(waterOrigin, 0.85, 6, true);
    }
  }

  triggerBladeShatter(): void {
    this.setBladeVisible(false);
    this.addShake(0.092);
    this.anvilRecoil = 1.2;
    const cfg = METALS[this.currentMetal];
    this.particles.emitBladeShatter(new THREE.Vector3(-0.08, ANVIL_Y + 0.02, 0), cfg.emissiveHot);
  }

  addShake(amount: number): void {
    this.shakeIntensity = Math.min(0.12, this.shakeIntensity + amount);
  }

  setCameraMode(screen: GameScreen): void {
    if (screen === 'wall') {
      this.inspectedIndex = null;
      this.galleryInspectedPillar = null;
      this.cameraTargetPos.set(WALL_CENTER_X, WALL_CENTER_Y + 0.04, 0.65);
      this.cameraTargetLook.set(WALL_CENTER_X, WALL_CENTER_Y, WALL_Z);
    } else if (screen === 'gallery') {
      this.inspectedIndex = null;
      this.galleryInspectedPillar = null;
      this.hammerMode = 'aside';
      // Wide regal framing of the 4 velvet-lined Heirloom Gallery pillars
      this.cameraTargetPos.set(GALLERY_CENTER.x, 1.98, GALLERY_CENTER.z + 2.55);
      this.cameraTargetLook.set(GALLERY_CENTER.x, 1.48, GALLERY_CENTER.z - 0.72);
    } else if (screen === 'engrave') {
      this.inspectedIndex = null;
      this.galleryInspectedPillar = null;
      this.hammerMode = 'aside';
      // Close-up overhead angled framing of the blade on the anvil for precise rune etching
      this.cameraTargetPos.set(-0.08, 1.56, 0.34);
      this.cameraTargetLook.set(-0.08, ANVIL_Y + 0.01, -0.02);
    } else if (screen === 'enchant') {
      this.inspectedIndex = null;
      this.galleryInspectedPillar = null;
      this.hammerMode = 'aside';
      // Dramatic low-angle close-up of the blade on the anvil, shifted slightly left so right panel stays clear
      this.cameraTargetPos.set(0.14, 1.46, 0.72);
      this.cameraTargetLook.set(0.06, ANVIL_Y + 0.02, -0.02);
    } else if (screen === 'title') {
      this.inspectedIndex = null;
      this.galleryInspectedPillar = null;
      this.hammerMode = 'idle';
      this.cameraTargetPos.set(0.20, 1.84, 1.56);
      this.cameraTargetLook.set(0.06, 1.32, -0.45);
    } else {
      this.inspectedIndex = null;
      this.galleryInspectedPillar = null;
      this.hammerMode = 'idle';
      this.cameraTargetPos.set(0.06, 1.88, 1.18);
      this.cameraTargetLook.set(0.06, 0.96, -0.08);
    }
  }

  update(dt: number, screen: GameScreen, surgeActive: boolean): void {
    this.elapsed += dt;

    // Smooth Forge Surge level
    const targetSurge = surgeActive ? 1.0 : 0.0;
    this.surgeLevel = THREE.MathUtils.lerp(this.surgeLevel, targetSurge, Math.min(1, dt * 4.8));

    // Flickering hearth firelight + wall torchlight + volumetric sunbeam + GLSL heat haze shimmer
    this.bellowsBoostTimer = Math.max(0, this.bellowsBoostTimer - dt);
    this.quenchAssistTimer = Math.max(0, this.quenchAssistTimer - dt);
    this.oreSparkTimer = Math.max(0, this.oreSparkTimer - dt);
    const bellowsGlow = this.bellowsBoostTimer > 0 ? Math.sin((this.bellowsBoostTimer / 0.85) * Math.PI) * 7.5 : 0;

    const fireNoise =
      Math.sin(this.elapsed * 11.3) * 0.14 +
      Math.sin(this.elapsed * 23.7) * 0.08 +
      Math.cos(this.elapsed * 6.1) * 0.10;
    this.hearthLight.intensity =
      (this.lightingBase.hearthIntensity + this.surgeLevel * 12.5 + this.perfectFlash * 6.5 + bellowsGlow) *
      (1 + fireNoise);
    this.hearthSpotLight.intensity =
      (this.lightingBase.hearthSpotIntensity + this.surgeLevel * 10.0 + this.perfectFlash * 5.0 + bellowsGlow * 0.8) *
      (1 + fireNoise * 0.85);
    const torchNoiseL = 1 + fireNoise * this.lightingBase.wallFlickerAmp * 2.4;
    const torchNoiseR =
      1 +
      (Math.sin(this.elapsed * 9.7 + 1.3) * 0.14 + Math.cos(this.elapsed * 17.1) * 0.08) *
        this.lightingBase.wallFlickerAmp *
        2.4;
    this.wallLightLeft.intensity = this.lightingBase.wallLightBase * torchNoiseL;
    this.wallLightRight.intensity = this.lightingBase.wallLightBase * torchNoiseR;

    if (this.sunShaftMesh && this.sunShaftMesh.visible) {
      const sunMat = this.sunShaftMesh.material as THREE.ShaderMaterial;
      if (sunMat.uniforms?.uTime) {
        sunMat.uniforms.uTime.value = this.elapsed;
      }
    }

    // Skylight starry night shader & Midnight Meteor Shower streaks
    this.meteorShowerBlend = THREE.MathUtils.lerp(
      this.meteorShowerBlend,
      this.meteorShowerActive ? 1.0 : 0.0,
      Math.min(1, dt * 2.5)
    );
    if (this.skylightShaderMat) {
      this.skylightShaderMat.uniforms.uTime.value = this.elapsed;
      const targetNight = this.lightingPreset === 'midday' ? 0.22 : 1.0;
      this.skylightShaderMat.uniforms.uNightFactor.value = THREE.MathUtils.lerp(
        this.skylightShaderMat.uniforms.uNightFactor.value,
        targetNight,
        Math.min(1, dt * 3.0)
      );
      this.skylightShaderMat.uniforms.uShower.value = this.meteorShowerBlend;
    }

    if (this.meteorShowerActive) {
      this.meteorSpawnCooldown -= dt;
      if (this.meteorSpawnCooldown <= 0) {
        this.spawnMeteorStreak();
        this.meteorSpawnCooldown = 0.28 + Math.random() * 0.42;
      }
    } else if (this.lightingPreset !== 'midday') {
      // Occasional subtle ambient shooting star even between full showers
      this.meteorSpawnCooldown -= dt;
      if (this.meteorSpawnCooldown <= 0) {
        this.spawnMeteorStreak();
        this.meteorSpawnCooldown = 4.5 + Math.random() * 5.0;
      }
    }

    for (const s of this.meteorStreaks) {
      if (!s.active) continue;
      s.age += dt;
      const t = s.age / s.life;
      if (t >= 1) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.mesh.position.addScaledVector(s.vel, dt);
      const fade = Math.sin(t * Math.PI);
      s.mat.opacity = fade * (this.meteorShowerActive ? 1.0 : 0.65);
    }

    // Fallen glowing Celestial Meteorite Shard animation
    if (this.meteorShardVisible && this.meteorShardGroup.visible) {
      this.meteorShardGroup.position.y = 0.86 + Math.sin(this.elapsed * 2.6) * 0.035;
      this.meteorShardGroup.rotation.y = this.elapsed * 1.15;
      if (this.meteorShardHalo) {
        this.meteorShardHalo.rotation.z = this.elapsed * 1.8;
      }
    }

    // Cosmic particle aura when forging Celestial Meteorite blades
    if (this.currentMetal === 'celestial' && (screen === 'playing' || screen === 'title')) {
      this.celestialAuraTimer -= dt;
      if (this.celestialAuraTimer <= 0) {
        this.celestialAuraTimer = 0.22;
        const px = -0.32 + Math.random() * 0.46;
        const pos = new THREE.Vector3(px, ANVIL_Y + 0.04, (Math.random() - 0.5) * 0.08);
        this.particles.emitSparks(pos, 2, 0.35, false, false, [0.9, 1.55, 2.45]);
      }
    }

    if (this.hearthCoalMat) {
      this.hearthCoalMat.emissiveIntensity =
        3.1 + fireNoise * 1.25 + this.surgeLevel * 1.8 + this.perfectFlash * 0.9 + bellowsGlow * 0.30;
    }
    if (this.hearthGlowCone) {
      const mat = this.hearthGlowCone.material as THREE.ShaderMaterial;
      if (mat.uniforms?.uOpacity) {
        const coneScale = this.lightingPreset === 'midday' ? 0.45 : 1.0;
        mat.uniforms.uOpacity.value =
          (0.055 + this.surgeLevel * 0.045 + this.perfectFlash * 0.03 + bellowsGlow * 0.006 + fireNoise * 0.015) *
          coneScale;
      }
      if (mat.uniforms?.uTime) {
        mat.uniforms.uTime.value = this.elapsed;
      }
    }
    if (this.bladeHeatHazeMat) {
      this.bladeHeatHazeMat.uniforms.uTime.value = this.elapsed;
      const quenchFade = 1.0 - this.quenchBlend * 0.85;
      const hazePower =
        (0.18 + this.currentHeatRatio * 0.44 + this.surgeLevel * 0.30 + this.bladeHeatFlash * 0.28) *
        quenchFade;
      this.bladeHeatHazeMat.uniforms.uIntensity.value =
        screen === 'wall' || screen === 'engrave' ? 0.0 : hazePower;
    }
    if (this.hearthHeatHazeMat) {
      this.hearthHeatHazeMat.uniforms.uTime.value = this.elapsed * 0.9;
      this.hearthHeatHazeMat.uniforms.uIntensity.value = 0.48 + this.surgeLevel * 0.25 + fireNoise * 0.10;
    }

    // Articulated Forge Bellows & Task-Assigned Apprentice Blacksmiths animations
    const hasBellowsApprentice = this.hiredApprenticeIds.some(
      (id) => this.apprenticeTaskMap[id] === 'bellows'
    );
    const pumpRate = hasBellowsApprentice
      ? screen === 'playing'
        ? this.bellowsBoostTimer > 0
          ? 7.2
          : 4.4
        : 2.2
      : 0.9;
    this.bellowsPumpPhase += dt * pumpRate;
    const pumpWave = Math.sin(this.bellowsPumpPhase); // -1..1
    const pumpAmount = hasBellowsApprentice ? (screen === 'playing' ? 0.22 : 0.12) : 0.02;

    if (this.bellowsTopPivot) {
      this.bellowsTopPivot.rotation.x = -0.06 + pumpWave * pumpAmount;
    }
    if (this.bellowsChamberPivot) {
      this.bellowsChamberPivot.scale.y = 0.92 + pumpWave * (pumpAmount * 1.4);
    }

    let phaseIdx = 0;
    for (const [id, rig] of this.apprenticeRigs.entries()) {
      if (!rig.root.visible) continue;
      const task = this.apprenticeTaskMap[id] || 'rest';
      const offset = phaseIdx++ * 1.1;

      if (task === 'bellows') {
        if (rig.torso) {
          rig.torso.rotation.x = 0.06 + pumpWave * (screen === 'playing' ? 0.14 : 0.06);
        }
        if (rig.armL) {
          rig.armL.rotation.x = -0.18 + pumpWave * (screen === 'playing' ? 0.36 : 0.18);
        }
        if (rig.armR) {
          rig.armR.rotation.x = -0.18 + pumpWave * (screen === 'playing' ? 0.36 : 0.18);
        }
        if (rig.head) {
          rig.head.rotation.y = Math.sin(this.elapsed * 0.9 + offset) * 0.12;
        }
      } else if (task === 'ore_sorting') {
        const sortSpeed = screen === 'playing' ? 3.8 : 2.2;
        const sortWave = Math.sin(this.elapsed * sortSpeed + offset);
        if (rig.torso) {
          rig.torso.rotation.x = 0.22 + Math.sin(this.elapsed * sortSpeed * 0.5 + offset) * 0.06;
        }
        if (rig.armL) {
          rig.armL.rotation.x = -0.35 + sortWave * 0.28;
        }
        if (rig.armR) {
          rig.armR.rotation.x = -0.35 - sortWave * 0.28;
        }
        if (rig.head) {
          rig.head.rotation.y = Math.sin(this.elapsed * 1.4 + offset) * 0.22;
        }
      } else if (task === 'quench') {
        const qActive = this.quenchingNow || this.quenchAssistTimer > 0;
        const idleBreath = Math.sin(this.elapsed * 2.1 + offset);
        if (rig.torso) {
          const targetLean = qActive ? 0.24 : 0.03 + idleBreath * 0.025;
          rig.torso.rotation.x = THREE.MathUtils.lerp(
            rig.torso.rotation.x,
            targetLean,
            Math.min(1, dt * 7)
          );
        }
        if (rig.armL && rig.armR) {
          const targetArm = qActive
            ? -0.45 + Math.sin(this.elapsed * 12) * 0.12
            : -0.05 + idleBreath * 0.05;
          rig.armL.rotation.x = THREE.MathUtils.lerp(rig.armL.rotation.x, targetArm, Math.min(1, dt * 8));
          rig.armR.rotation.x = THREE.MathUtils.lerp(
            rig.armR.rotation.x,
            targetArm * 0.9,
            Math.min(1, dt * 8)
          );
        }
        if (rig.head) {
          rig.head.rotation.y = Math.sin(this.elapsed * 0.7 + 1.4 + offset) * 0.14;
        }
      }
    }

    // Rivalry Opponent energetic hammering animation during Rivalry Contests & Commission Races
    if (this.rivalRig && this.rivalRig.root.visible && this.rivalryActive) {
      const beatWave = Math.sin(this.elapsed * 9.5);
      if (this.rivalRig.torso) {
        this.rivalRig.torso.rotation.x = 0.12 + beatWave * 0.12;
      }
      if (this.rivalRig.armR) {
        this.rivalRig.armR.rotation.x = -0.45 + beatWave * 0.55;
      }
      if (this.rivalRig.armL) {
        this.rivalRig.armL.rotation.x = -0.24 - beatWave * 0.12;
      }
      if (this.rivalRig.head) {
        this.rivalRig.head.rotation.y = Math.sin(this.elapsed * 2.2) * 0.16;
      }
    }

    // Traveling Master Artisan Visitor idle animation when visiting on the workshop/title screen
    if (this.visitorRig) {
      const showVisitor = this.visitorPresent && !this.rivalryActive && screen === 'title';
      this.visitorRig.root.visible = showVisitor;
      if (showVisitor) {
        const breath = Math.sin(this.elapsed * 1.9);
        if (this.visitorRig.torso) {
          this.visitorRig.torso.rotation.x = 0.04 + breath * 0.025;
        }
        if (this.visitorRig.head) {
          this.visitorRig.head.rotation.y = -0.18 + Math.sin(this.elapsed * 0.85) * 0.16;
        }
        if (this.visitorRig.armR) {
          this.visitorRig.armR.rotation.x = -0.22 + Math.sin(this.elapsed * 1.4) * 0.08;
        }
        if (this.visitorRig.armL) {
          this.visitorRig.armL.rotation.x = -0.08 - breath * 0.04;
        }
        if (this.visitorAuraMesh) {
          this.visitorAuraMesh.rotation.z = this.elapsed * 0.65;
          const pulse = 0.94 + Math.sin(this.elapsed * 3.2) * 0.08;
          this.visitorAuraMesh.scale.setScalar(pulse);
        }
      }
    }

    // Blade heat flash, Perfect lighting surge & bloom dynamics (crisp HDR without white washout)
    this.bladeHeatFlash = Math.max(0, this.bladeHeatFlash - dt * 3.8);
    this.perfectFlash = Math.max(0, this.perfectFlash - dt * 3.8);

    this.bladeLight.intensity =
      (2.2 + this.currentHeatRatio * 1.6) + this.bladeHeatFlash * 3.6 + this.surgeLevel * 2.8;
    this.surgeLight.intensity = this.surgeLevel * 9.8 + this.perfectFlash * 4.5;
    this.perfectFlashLight.intensity = this.perfectFlash * 6.5;
    this.bloomPass.strength =
      (screen === 'engrave' ? Math.max(0.42, this.lightingBase.bloomBase + 0.08) : this.lightingBase.bloomBase) +
      this.surgeLevel * 0.18 +
      this.perfectFlash * 0.10 +
      this.bladeHeatFlash * 0.06;

    // Inspection & Rune Engraving spotlights smooth fade
    const targetInspectIntensity = screen === 'wall' && this.inspectedIndex !== null ? 1.45 : 0.0;
    this.inspectLight.intensity = THREE.MathUtils.lerp(
      this.inspectLight.intensity,
      targetInspectIntensity,
      Math.min(1, dt * 7)
    );
    const targetEngraveIntensity = screen === 'engrave' ? 1.85 : 0.0;
    this.engraveLight.intensity = THREE.MathUtils.lerp(
      this.engraveLight.intensity,
      targetEngraveIntensity,
      Math.min(1, dt * 7)
    );

    // Mythical Forge Spirit animation & ethereal light
    const targetSpirit = this.spiritManifested && screen === 'playing' ? 1.0 : 0.0;
    this.spiritAppearBlend = THREE.MathUtils.lerp(
      this.spiritAppearBlend,
      targetSpirit,
      Math.min(1, dt * 5.2)
    );
    this.spiritChannelFlash = Math.max(0, this.spiritChannelFlash - dt * 2.8);
    if (this.spiritAppearBlend > 0.015) {
      this.spiritGroup.visible = true;
      const bob = Math.sin(this.elapsed * 2.8) * 0.065;
      const swayX = Math.cos(this.elapsed * 1.6) * 0.045;
      this.spiritGroup.position.set(-0.56 + swayX, 1.38 + bob, -0.28);
      this.spiritGroup.scale.setScalar(0.35 + this.spiritAppearBlend * 0.65);

      this.spiritRingA.rotation.z = this.elapsed * 1.45;
      this.spiritRingA.rotation.x = Math.PI * 0.35 + Math.sin(this.elapsed * 1.1) * 0.28;
      this.spiritRingB.rotation.z = -this.elapsed * 1.9;
      this.spiritRingB.rotation.y = Math.PI * 0.4 + Math.cos(this.elapsed * 1.3) * 0.35;

      for (let i = 0; i < this.spiritMotes.length; i++) {
        const ang = this.elapsed * (1.8 + i * 0.22) + (i * Math.PI * 2) / this.spiritMotes.length;
        const rad = 0.21 + Math.sin(this.elapsed * 2.5 + i) * 0.03;
        this.spiritMotes[i].position.set(
          Math.cos(ang) * rad,
          Math.sin(ang * 1.4) * 0.12,
          Math.sin(ang) * rad
        );
        this.spiritMotes[i].rotation.y = ang;
      }

      this.spiritCoreMat.opacity = 0.92 * this.spiritAppearBlend;
      this.spiritAuraMat.opacity = (0.28 + Math.sin(this.elapsed * 4.2) * 0.08) * this.spiritAppearBlend;
      this.spiritRingMat.opacity = 0.85 * this.spiritAppearBlend;

      this.spiritParticleTimer -= dt;
      if (this.spiritParticleTimer <= 0 && this.spiritManifested) {
        this.spiritParticleTimer = 0.14;
        const rgb: [number, number, number] =
          this.spiritBuffType === 'double_accuracy' ? [2.1, 1.55, 0.45] : [0.55, 1.85, 2.35];
        this.particles.emitSparks(this.spiritGroup.position, 2, 0.42, false, false, rgb);
      }
    } else {
      this.spiritGroup.visible = false;
    }
    this.spiritLight.position.copy(this.spiritGroup.position);
    this.spiritLight.intensity =
      this.spiritAppearBlend * (4.6 + Math.sin(this.elapsed * 5.0) * 0.8) +
      this.spiritChannelFlash * 8.5;

    // Mythical Celestial Forge Spirit animation (visible during Midnight Meteor Showers on Title & Playing)
    const targetCelestial =
      this.celestialSpiritManifested && (screen === 'title' || screen === 'playing') ? 1.0 : 0.0;
    this.celestialSpiritAppearBlend = THREE.MathUtils.lerp(
      this.celestialSpiritAppearBlend,
      targetCelestial,
      Math.min(1, dt * 4.2)
    );
    if (this.celestialSpiritAppearBlend > 0.015) {
      this.celestialSpiritGroup.visible = true;
      const bob = Math.sin(this.elapsed * 2.2) * 0.068;
      const swayX = Math.sin(this.elapsed * 1.35) * 0.045;
      const swayZ = Math.cos(this.elapsed * 1.1) * 0.03;
      this.celestialSpiritGroup.position.set(0.68 + swayX, 1.32 + bob, -0.32 + swayZ);
      this.celestialSpiritGroup.scale.setScalar(0.32 + this.celestialSpiritAppearBlend * 0.68);

      // Counter-rotating 8-point star core
      this.celestialCoreA.rotation.y = this.elapsed * 1.2;
      this.celestialCoreA.rotation.x = Math.sin(this.elapsed * 0.9) * 0.35;
      this.celestialCoreB.rotation.y = -this.elapsed * 1.45;
      this.celestialCoreB.rotation.z = this.elapsed * 0.85;

      // Triple astrolabe gyro rings
      this.celestialRingOuter.rotation.z = this.elapsed * 0.95;
      this.celestialRingOuter.rotation.x = Math.PI * 0.38 + Math.sin(this.elapsed * 0.75) * 0.25;
      this.celestialRingMid.rotation.z = -this.elapsed * 1.45;
      this.celestialRingMid.rotation.y = Math.PI * 0.32 + Math.cos(this.elapsed * 0.95) * 0.32;
      this.celestialRingInner.rotation.x = -Math.PI * 0.25 + this.elapsed * 1.85;
      this.celestialRingInner.rotation.y = this.elapsed * 1.15;

      // 9 orbiting starlight motes on inclined cosmic planes
      for (let i = 0; i < this.celestialMotes.length; i++) {
        const m = this.celestialMotes[i];
        const ang = this.elapsed * m.speed + m.phase;
        const r = m.radius + Math.sin(this.elapsed * 2.4 + m.phase) * 0.025;
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r;
        const y = Math.sin(ang * 1.3 + m.phase) * 0.14 + z * m.inclination * 0.45;
        m.mesh.position.set(x, y, z);
        m.mesh.rotation.y = ang * 1.5;
        m.mesh.rotation.x = ang * 0.8;
        const twinkle = 0.68 + 0.32 * Math.sin(this.elapsed * 6.5 + m.phase * 2.0);
        m.mat.opacity = twinkle * this.celestialSpiritAppearBlend;
      }

      const pulse = 0.84 + 0.16 * Math.sin(this.elapsed * 3.8);
      this.celestialCoreMat.opacity = 0.94 * this.celestialSpiritAppearBlend;
      this.celestialNebulaMat.opacity = 0.22 * pulse * this.celestialSpiritAppearBlend;
      this.celestialAuraMat.opacity = (0.09 + 0.04 * Math.sin(this.elapsed * 2.9)) * this.celestialSpiritAppearBlend;
      this.celestialRingGoldMat.opacity = 0.86 * this.celestialSpiritAppearBlend;
      this.celestialRingCyanMat.opacity = 0.8 * this.celestialSpiritAppearBlend;

      // Shimmering nebula & starlight sparkles trailing off the spirit
      this.celestialSpiritParticleTimer -= dt;
      if (this.celestialSpiritParticleTimer <= 0 && this.celestialSpiritManifested) {
        this.celestialSpiritParticleTimer = 0.13;
        const starTint: [number, number, number] =
          this.celestialSpiritBuffType === 'celestial_temper'
            ? [1.55, 1.15, 2.25]
            : this.celestialSpiritBuffType === 'starlight_tempo'
              ? [0.75, 1.55, 2.35]
              : [1.15, 0.85, 2.35];
        this.particles.emitSparks(this.celestialSpiritGroup.position, 2, 0.42, false, false, starTint);
      }
    } else {
      this.celestialSpiritGroup.visible = false;
    }

    // Rare Starlight Burst workshop-wide animation
    if (this.starlightBurstTimer > 0) {
      this.starlightBurstTimer = Math.max(0, this.starlightBurstTimer - dt);
      const prog = 1.0 - this.starlightBurstTimer / this.starlightBurstDuration; // 0 -> 1
      const fadeIn = Math.min(1.0, prog * 7.0);
      const fadeOut = Math.pow(Math.max(0, 1.0 - prog), 1.45);
      const env = fadeIn * fadeOut;

      // Descending celestial skylight beam onto the anvil (subtle ethereal shaft)
      this.starlightPillarMesh.visible = true;
      this.starlightPillarMesh.rotation.y = this.elapsed * 1.4;
      const beamWidth = 0.72 + prog * 1.15;
      this.starlightPillarMesh.scale.set(beamWidth, 1.0, beamWidth);
      this.starlightPillarMat.opacity = 0.11 * env;

      // Expanding crisp cosmic starlight ring sweeping outward across anvil & workshop
      this.starlightWaveMesh.visible = true;
      const waveScale = 0.55 + prog * 5.4;
      this.starlightWaveMesh.scale.setScalar(waveScale);
      this.starlightWaveMesh.rotation.z = this.elapsed * 1.8;
      this.starlightWaveMat.opacity = 0.42 * Math.pow(Math.max(0, 1.0 - prog), 1.3) * fadeIn;

      // Rotating astral gold constellation ring hovering above the anvil
      this.starlightConstellationMesh.visible = true;
      const constScale = 0.65 + Math.sin(Math.min(1, prog * 1.6) * Math.PI * 0.5) * 1.55;
      this.starlightConstellationMesh.scale.setScalar(constScale);
      this.starlightConstellationMesh.position.y = ANVIL_Y + 0.08 + prog * 0.36;
      this.starlightConstellationMesh.rotation.z = -this.elapsed * 2.1;
      this.starlightConstellationMat.opacity = 0.45 * env;

      // Multi-stage cascading starlight bursts across the anvil & skylight
      if (this.starlightCascadeStage > 0 && this.starlightCascadeStage <= 3) {
        this.starlightCascadeTimer -= dt;
        if (this.starlightCascadeTimer <= 0) {
          this.starlightCascadeTimer = 0.24;
          const stage = this.starlightCascadeStage++;
          const sweepX = (stage - 2) * 0.38;
          const origin = new THREE.Vector3(sweepX, ANVIL_Y + 0.14 + stage * 0.1, -0.08);
          const tints: Array<[number, number, number]> = [
            [1.35, 0.95, 2.45],
            [0.65, 1.65, 2.45],
            [2.05, 1.65, 0.85],
          ];
          const rgb = tints[(stage - 1) % tints.length];
          this.particles.emitSparks(origin, 32, 1.05, stage === 3, true, rgb);
          this.particles.emitSparkTrails(origin, 8, 1.1, stage === 3, true, rgb);
          this.particles.emitShockwave(origin, rgb[0], rgb[1], rgb[2], 4.8, 0.45);
          if (stage === 2) {
            this.spawnMeteorStreak();
          }
        }
      }

      // Boost skylight nebula glow briefly during the burst
      if (this.skylightShaderMat) {
        this.skylightShaderMat.uniforms.uShower.value = Math.min(1.35, this.meteorShowerBlend + env * 0.5);
      }
    } else {
      this.starlightPillarMesh.visible = false;
      this.starlightWaveMesh.visible = false;
      this.starlightConstellationMesh.visible = false;
    }

    // Drive existing pooled arcaneAccentLight for celestial spirit & starlight burst glow (zero extra lights!)
    const baseArcane = this.lightingPreset === 'twilight' ? 4.2 : 0.0;
    const burstGlow =
      this.starlightBurstTimer > 0
        ? Math.sin((this.starlightBurstTimer / this.starlightBurstDuration) * Math.PI) * 3.8
        : 0.0;
    const celestialGlow =
      this.celestialSpiritAppearBlend * (3.2 + Math.sin(this.elapsed * 4.2) * 0.6) + burstGlow;
    if (celestialGlow > 0.05) {
      this.arcaneAccentLight.color.setHex(burstGlow > 0.5 ? 0xb58cff : 0x9b7aff);
      this.arcaneAccentLight.position.lerp(
        burstGlow > 0.5
          ? new THREE.Vector3(0.08, 1.65, 0.05)
          : this.celestialSpiritGroup.position,
        Math.min(1, dt * 6)
      );
      this.arcaneAccentLight.intensity = baseArcane + celestialGlow;
    } else if (this.lightingPreset === 'twilight') {
      this.arcaneAccentLight.color.setHex(0xd94cff);
      this.arcaneAccentLight.position.set(-1.65, 2.45, 1.25);
      this.arcaneAccentLight.intensity = baseArcane;
    } else {
      this.arcaneAccentLight.intensity = 0.0;
    }

    // Active cosmic buff starlight aura rising from the blade during forging
    if (this.celestialBuffActive && screen === 'playing') {
      this.celestialBuffAuraTimer -= dt;
      if (this.celestialBuffAuraTimer <= 0) {
        this.celestialBuffAuraTimer = 0.16;
        const bx = -0.34 + Math.random() * 0.52;
        const bPos = new THREE.Vector3(bx, ANVIL_Y + 0.045, (Math.random() - 0.5) * 0.08);
        this.particles.emitSparks(bPos, 3, 0.42, false, false, [1.45, 1.35, 2.85]);
      }
    }

    // Physical anvil & blade impact micro-shake decay
    this.anvilRecoil = Math.max(0, this.anvilRecoil - dt * 9.5);
    this.bladeSquash = Math.max(0, this.bladeSquash - dt * 8.5);
    const anvilDip = -Math.sin(this.anvilRecoil * Math.PI) * 0.011;
    this.anvilGroup.position.set(
      (Math.random() - 0.5) * this.anvilRecoil * 0.004,
      anvilDip,
      (Math.random() - 0.5) * this.anvilRecoil * 0.004
    );

    // Ambient golden spark shower during Forge Surge
    if (surgeActive && Math.random() < dt * 18) {
      this.particles.emitSparks(
        new THREE.Vector3((Math.random() - 0.5) * 0.58, ANVIL_Y + 0.03, 0),
        6,
        0.95,
        true,
        false
      );
    }

    // Expressive blacksmith hammer animation (anticipation -> whip-down -> impact recoil -> recovery)
    this.hammerCurrentX = THREE.MathUtils.lerp(this.hammerCurrentX, this.hammerTargetX, Math.min(1, dt * 18));
    if (this.hammerSwingTimer > 0) {
      this.hammerSwingTimer = Math.max(0, this.hammerSwingTimer - dt);
      const t = 1.0 - this.hammerSwingTimer / this.hammerSwingDuration; // 0..1
      let rotX: number;
      let rotY: number;
      let rotZ: number;
      let yLift = 0;

      if (t < 0.14) {
        // Snappy anticipation cock-back
        const k = t / 0.14;
        rotX = THREE.MathUtils.lerp(0.44, 0.62, k);
        rotY = THREE.MathUtils.lerp(0.36, 0.24, k);
        rotZ = -0.10;
        yLift = k * 0.04;
      } else if (t < 0.30) {
        // Whip-down acceleration into the glowing steel
        const k = (t - 0.14) / 0.16;
        const accel = k * k;
        rotX = THREE.MathUtils.lerp(0.62, -0.19, accel);
        rotY = THREE.MathUtils.lerp(0.24, 0.14, accel);
        rotZ = THREE.MathUtils.lerp(-0.10, -0.04, accel);
        yLift = (1 - accel) * 0.04 - accel * 0.02;
      } else if (t < 0.48) {
        // Crisp metallic rebound off the anvil face
        const k = (t - 0.30) / 0.18;
        const bounce = Math.sin(k * Math.PI);
        rotX = -0.19 + k * 0.34 + bounce * 0.06;
        rotY = THREE.MathUtils.lerp(0.14, 0.26, k);
        rotZ = -0.04 - k * 0.06;
        yLift = bounce * 0.025;
      } else {
        // Smooth follow-through back to poised hover
        const k = (t - 0.48) / 0.52;
        const ease = 1 - Math.pow(1 - k, 2);
        rotX = THREE.MathUtils.lerp(0.15, 0.42, ease);
        rotY = THREE.MathUtils.lerp(0.26, 0.42, ease);
        rotZ = THREE.MathUtils.lerp(-0.10, -0.12, ease);
      }

      this.hammerPivot.rotation.set(rotX, rotY, rotZ);
      this.hammerPivot.position.set(this.hammerCurrentX + 0.15, 1.15 + yLift, 0.46);
      if (this.hammerSwingTimer === 0) {
        this.hammerMode = 'idle';
      }
    } else if (this.hammerMode === 'draw') {
      this.hammerPivot.position.set(this.hammerCurrentX + 0.13, 1.11, 0.45);
      this.hammerPivot.rotation.x = -0.10;
      this.hammerPivot.rotation.y = 0.22;
      this.hammerPivot.rotation.z = Math.sin(this.hammerDrawProgress * Math.PI) * 0.18;
    } else if (this.hammerMode === 'aside' || screen === 'engrave') {
      this.hammerPivot.position.lerp(new THREE.Vector3(0.68, 1.24, 0.62), Math.min(1, dt * 8));
      this.hammerPivot.rotation.x = THREE.MathUtils.lerp(this.hammerPivot.rotation.x, 0.55, Math.min(1, dt * 8));
      this.hammerPivot.rotation.y = THREE.MathUtils.lerp(this.hammerPivot.rotation.y, 0.45, Math.min(1, dt * 8));
    } else {
      const breathe = Math.sin(this.elapsed * 2.2) * 0.024;
      this.hammerPivot.position.lerp(
        new THREE.Vector3(0.46, 1.22 + breathe, 0.50),
        Math.min(1, dt * 7)
      );
      this.hammerPivot.rotation.x = THREE.MathUtils.lerp(this.hammerPivot.rotation.x, 0.42 + breathe, Math.min(1, dt * 7));
      this.hammerPivot.rotation.y = THREE.MathUtils.lerp(this.hammerPivot.rotation.y, 0.44, Math.min(1, dt * 7));
      this.hammerPivot.rotation.z = THREE.MathUtils.lerp(this.hammerPivot.rotation.z, -0.12, Math.min(1, dt * 7));
    }

    // Blade quench plunge animation + thick volumetric steam clouds + bubbling water + ripples
    const targetQuench = this.quenchingNow ? 1 : 0;
    this.quenchBlend = THREE.MathUtils.lerp(this.quenchBlend, targetQuench, Math.min(1, dt * 9));
    if (this.quenchBlend > 0.005) {
      const arcY = Math.sin(this.quenchBlend * Math.PI) * 0.36;
      this.bladePivot.position.set(
        THREE.MathUtils.lerp(0.04, TROUGH_POS.x, this.quenchBlend),
        THREE.MathUtils.lerp(ANVIL_Y, TROUGH_POS.y - 0.05, this.quenchBlend) + arcY,
        THREE.MathUtils.lerp(0.0, TROUGH_POS.z, this.quenchBlend)
      );
      this.bladePivot.rotation.z = this.quenchBlend * (Math.PI * 0.44);
      if (this.quenchingNow) {
        const h = this.quenchHeatRatio;
        const waterOrigin = new THREE.Vector3(TROUGH_POS.x, TROUGH_POS.y + 0.02, TROUGH_POS.z);

        // Continuous thick billowing volumetric steam clouds enveloping the plunged blade
        this.quenchSteamTimer -= dt;
        if (this.quenchSteamTimer <= 0) {
          this.quenchSteamTimer = 0.072 - h * 0.032; // dense rapid billowing at higher blade heat
          this.particles.emitQuenchVolumetricSteam(waterOrigin, h, 5, this.quenchInSweetSpot);
        }

        // Continuous boiling water bubbles & splashing micro-droplets on trough surface
        this.quenchBubbleTimer -= dt;
        if (this.quenchBubbleTimer <= 0) {
          this.quenchBubbleTimer = 0.055 - h * 0.024;
          this.particles.emitQuenchBubbles(waterOrigin, h, 10);
        }

        // Expanding concentric water ripples across the trough surface
        this.quenchRippleTimer -= dt;
        if (this.quenchRippleTimer <= 0) {
          this.quenchRippleTimer = 0.16 - h * 0.065;
          const rCol = this.quenchInSweetSpot ? 0.85 : 0.55 + h * 0.25;
          const gCol = this.quenchInSweetSpot ? 2.35 : 1.72;
          const bCol = this.quenchInSweetSpot ? 2.65 : 2.42;
          this.particles.emitShockwave(
            new THREE.Vector3(
              TROUGH_POS.x + (Math.random() - 0.5) * 0.09,
              TROUGH_POS.y + 0.012,
              TROUGH_POS.z + (Math.random() - 0.5) * 0.09
            ),
            rCol,
            gCol,
            bCol,
            4.8 + h * 2.4,
            0.46
          );
        }
      }
    } else {
      this.bladePivot.position.set(0.04, ANVIL_Y + anvilDip, 0.0);
      this.bladePivot.rotation.set(0, 0, 0);
    }

    // Lingering post-quench steam clouds & gentle settling bubbles rising from the hot trough
    if (!this.quenchingNow && this.quenchLingerTimer > 0) {
      this.quenchLingerTimer = Math.max(0, this.quenchLingerTimer - dt);
      const lingerFrac = Math.min(1, this.quenchLingerTimer / 1.8);
      this.quenchLingerSteamTimer -= dt;
      if (this.quenchLingerSteamTimer <= 0) {
        this.quenchLingerSteamTimer = 0.14 + (1 - lingerFrac) * 0.18;
        const waterOrigin = new THREE.Vector3(TROUGH_POS.x, TROUGH_POS.y + 0.03, TROUGH_POS.z);
        this.particles.emitQuenchVolumetricSteam(waterOrigin, 0.25 + lingerFrac * 0.45, 2, false);
        if (lingerFrac > 0.35) {
          this.particles.emitQuenchBubbles(waterOrigin, 0.22 + lingerFrac * 0.35, 3);
        }
      }
    }

    // Animate mounted wall blades (hover gleam + close-up inspection showcase lift & specular tilt)
    for (const slot of this.wallSlots) {
      const isInspected = screen === 'wall' && this.inspectedIndex === slot.index;
      const isHovered = screen === 'wall' && this.hoveredIndex === slot.index && this.inspectedIndex === null;

      const targetZ = isInspected
        ? slot.basePos.z + 0.32
        : isHovered
          ? slot.basePos.z + 0.06
          : slot.basePos.z;
      const targetY = isInspected
        ? slot.basePos.y + Math.sin(this.elapsed * 1.8) * 0.008
        : slot.basePos.y;

      slot.group.position.x = THREE.MathUtils.lerp(slot.group.position.x, slot.basePos.x, Math.min(1, dt * 8));
      slot.group.position.y = THREE.MathUtils.lerp(slot.group.position.y, targetY, Math.min(1, dt * 8));
      slot.group.position.z = THREE.MathUtils.lerp(slot.group.position.z, targetZ, Math.min(1, dt * 8));

      const targetRotX = isInspected
        ? slot.baseRot.x + Math.sin(this.elapsed * 1.1) * 0.14 + this.inspectPitchOffset
        : slot.baseRot.x;
      const targetRotY = isInspected
        ? Math.sin(this.elapsed * 0.85) * 0.18 + this.inspectYawOffset
        : 0;
      const targetRotZ = isInspected ? Math.cos(this.elapsed * 0.7) * 0.04 : 0;

      slot.group.rotation.x = THREE.MathUtils.lerp(slot.group.rotation.x, targetRotX, Math.min(1, dt * 7));
      slot.group.rotation.y = THREE.MathUtils.lerp(slot.group.rotation.y, targetRotY, Math.min(1, dt * 7));
      slot.group.rotation.z = THREE.MathUtils.lerp(slot.group.rotation.z, targetRotZ, Math.min(1, dt * 7));

      const targetEmissive = isInspected
        ? slot.baseEmissiveIntensity + 0.06
        : isHovered
          ? slot.baseEmissiveIntensity + 0.08
          : slot.baseEmissiveIntensity;
      slot.bladeMat.emissiveIntensity = THREE.MathUtils.lerp(
        slot.bladeMat.emissiveIntensity,
        targetEmissive,
        Math.min(1, dt * 8)
      );
      if (slot.elementalGlow) {
        animateBladeElementalGlow(slot.elementalGlow, this.elapsed + slot.index * 0.7);
      }
    }

    // Animate active blade Mythic Elemental Glow + enchant station rim light
    if (this.activeElementalGlow) {
      animateBladeElementalGlow(this.activeElementalGlow, this.elapsed);
    }
    if (screen === 'enchant') {
      this.engraveLight.color.lerp(this.enchantLightColor, Math.min(1, dt * 8));
      this.engraveLight.intensity = THREE.MathUtils.lerp(this.engraveLight.intensity, 4.6, Math.min(1, dt * 7));
    }

    // Animate Heirloom Gallery spotlights, floating legendary blades, and inspection rotation
    const inGallery = screen === 'gallery';
    const targetGalleryAmb = inGallery ? 2.6 : 0.0;
    const targetGallerySpot = inGallery ? (this.galleryInspectedPillar !== null ? 5.2 : 3.8) : 0.0;
    this.galleryAmbientLight.intensity = THREE.MathUtils.lerp(
      this.galleryAmbientLight.intensity,
      targetGalleryAmb,
      Math.min(1, dt * 6)
    );
    this.gallerySpotLight.intensity = THREE.MathUtils.lerp(
      this.gallerySpotLight.intensity,
      targetGallerySpot,
      Math.min(1, dt * 6)
    );
    if (inGallery) {
      for (const slot of this.galleryPillars) {
        if (slot.bladeRoot) {
          const isInsp = this.galleryInspectedPillar === slot.index;
          const bob = Math.sin(this.elapsed * 1.9 + slot.index * 1.1) * 0.024;
          slot.mountAnchor.position.y = 1.46 + bob;
          if (isInsp) {
            slot.bladeRoot.rotation.y = THREE.MathUtils.lerp(
              slot.bladeRoot.rotation.y,
              this.galleryInspectYaw + Math.sin(this.elapsed * 0.8) * 0.08,
              Math.min(1, dt * 8)
            );
            slot.bladeRoot.rotation.x = THREE.MathUtils.lerp(
              slot.bladeRoot.rotation.x,
              this.galleryInspectPitch,
              Math.min(1, dt * 8)
            );
          } else {
            slot.bladeRoot.rotation.y = Math.sin(this.elapsed * 0.65 + slot.index * 0.9) * 0.28;
            slot.bladeRoot.rotation.x = THREE.MathUtils.lerp(slot.bladeRoot.rotation.x, 0, Math.min(1, dt * 6));
          }
          if (slot.elementalGlow) {
            animateBladeElementalGlow(slot.elementalGlow, this.elapsed + slot.index * 0.8);
          }
        }
      }
    }

    // Animate Tournament Crowd cheering & heraldic banner sway
    if (this.tournamentActive) {
      this.crowdCheerBurstTimer = Math.max(0, this.crowdCheerBurstTimer - dt);
      const burst = this.crowdCheerBurstTimer > 0 ? 1.0 : 0.0;
      const energy = Math.min(1.35, this.tournamentCrowdEnergy + (surgeActive ? 0.35 : 0) + burst * 0.45);
      for (const c of this.crowdRigs) {
        const speed = (5.5 + energy * 5.2) * c.cheerBias;
        const t = this.elapsed * speed + c.phase;
        const hop = Math.max(0, Math.sin(t)) * (0.045 + energy * 0.065);
        c.rig.root.position.y = c.baseY + hop;
        if (c.rig.armL) {
          c.rig.armL.rotation.x = -1.65 - Math.sin(t * 1.2) * (0.45 + energy * 0.35);
        }
        if (c.rig.armR) {
          c.rig.armR.rotation.x = -1.65 + Math.cos(t * 1.2) * (0.45 + energy * 0.35);
        }
        if (c.rig.head) {
          c.rig.head.rotation.z = Math.sin(t * 0.6) * 0.14;
        }
      }
      this.tournamentBannerMeshes.forEach((b, idx) => {
        b.rotation.x = Math.sin(this.elapsed * 2.2 + idx * 0.9) * 0.07;
      });
    }

    // Dynamic boiling water surface heave, normal churn, foam ring & sweet-spot harmonic sheen
    if (this.waterMesh) {
      const h = this.quenchHeatRatio;
      const lingerBoil = Math.min(1, this.quenchLingerTimer / 1.4) * 0.45;
      const boilLevel = this.quenchingNow ? 0.55 + h * 0.45 : lingerBoil;
      const boilAmp = 0.0035 + boilLevel * 0.011;
      const boilFreq = this.quenchingNow ? 22.0 : 3.1 + lingerBoil * 10.0;
      this.waterMesh.position.y = 0.695 + Math.sin(this.elapsed * boilFreq) * boilAmp;
      const rippleSpeed = 0.035 + boilLevel * 0.52;
      this.waterNormalTex.offset.x = (this.waterNormalTex.offset.x + dt * rippleSpeed) % 1;
      this.waterNormalTex.offset.y = (this.waterNormalTex.offset.y + dt * rippleSpeed * 0.82) % 1;

      const waterMat = this.waterMesh.material as THREE.MeshPhysicalMaterial;
      const targetNormalScale = 0.42 + boilLevel * 1.55;
      waterMat.normalScale.x = THREE.MathUtils.lerp(waterMat.normalScale.x, targetNormalScale, Math.min(1, dt * 10));
      waterMat.normalScale.y = waterMat.normalScale.x;
      const targetEmissiveInt =
        0.48 + boilLevel * 0.52 + (this.quenchInSweetSpot ? 0.45 : 0);
      waterMat.emissiveIntensity = THREE.MathUtils.lerp(
        waterMat.emissiveIntensity,
        targetEmissiveInt,
        Math.min(1, dt * 9)
      );
      const emAlpha = Math.min(1, dt * 8);
      waterMat.emissive.r = THREE.MathUtils.lerp(waterMat.emissive.r, this.quenchInSweetSpot ? 0.12 : 0.04, emAlpha);
      waterMat.emissive.g = THREE.MathUtils.lerp(waterMat.emissive.g, this.quenchInSweetSpot ? 0.49 : 0.13, emAlpha);
      waterMat.emissive.b = THREE.MathUtils.lerp(waterMat.emissive.b, this.quenchInSweetSpot ? 0.60 : 0.18, emAlpha);

      if (this.quenchFoamMesh) {
        const foamMat = this.quenchFoamMesh.material as THREE.ShaderMaterial;
        foamMat.uniforms.uTime.value = this.elapsed;
        foamMat.uniforms.uBoil.value = THREE.MathUtils.lerp(
          foamMat.uniforms.uBoil.value,
          boilLevel,
          Math.min(1, dt * 9)
        );
        foamMat.uniforms.uSweet.value = THREE.MathUtils.lerp(
          foamMat.uniforms.uSweet.value,
          this.quenchInSweetSpot ? 1.0 : 0.0,
          Math.min(1, dt * 10)
        );
        this.quenchFoamMesh.position.y = this.waterMesh.position.y + 0.006;
      }
    }

    // Camera transition + gentle title sway + screen shake
    const desiredPos = this.cameraTargetPos.clone();
    const desiredLook = this.cameraTargetLook.clone();
    if (screen === 'title') {
      desiredPos.x += Math.sin(this.elapsed * 0.45) * 0.14;
      desiredPos.y += Math.cos(this.elapsed * 0.35) * 0.04;
    }

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 4.8));
    this.currentLook.lerp(desiredLook, Math.min(1, dt * 5.2));

    if (this.shakeIntensity > 0.0005) {
      this.shakeOffset.set(
        (Math.random() - 0.5) * 2 * this.shakeIntensity,
        (Math.random() - 0.5) * 2 * this.shakeIntensity,
        (Math.random() - 0.5) * 2 * this.shakeIntensity * 0.5
      );
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 0.28);
    } else {
      this.shakeOffset.set(0, 0, 0);
    }

    this.camera.position.add(this.shakeOffset);
    this.camera.lookAt(this.currentLook);

    this.particles.update(dt, surgeActive);
  }

  render(): void {
    this.composer.render();
  }

  resize(width: number, height: number): void {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const dpr = this.getOptimalPixelRatio();
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  }
}
