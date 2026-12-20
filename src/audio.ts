import { WORKSHOP_SPACES } from './apprentices';
import { METALS } from './tracks';
import type {
  AcousticProfileSummary,
  BladeSilhouette,
  Judgment,
  MetalId,
  WorkshopSpaceId,
} from './types';

interface MetalAcousticProfile {
  label: string;
  bodyHz: number;
  bodyDecay: number;
  partials: number[];
  partialDecayScale: number;
  crackFreq: number;
  crackQ: number;
  toneCutoffHz: number;
  reverbSend: number;
  /** Stereo hammer echo feedback amount (0.12..0.52) */
  echoFeedback: number;
  /** Stereo hammer echo brightness cutoff (Hz) */
  echoFilterHz: number;
  /** Multiplier on echo delay spacing */
  echoDelayScale: number;
  hasCosmicSub?: boolean;
  hasDragonRoar?: boolean;
}

interface WeaponAcousticProfile {
  label: string;
  /** Pitch multiplier for metallic partials (small dagger > 1, greatsword < 1) */
  pitchMult: number;
  /** Multiplier on anvil/blade body thump frequency */
  bodyHzMult: number;
  /** Multiplier on harmonic ring sustain */
  decayMult: number;
  /** Multiplier on stereo echo tail & reverb send */
  echoTailMult: number;
  /** Multiplier on echo damping brightness */
  echoDampMult: number;
  /** Low-end resonant boom gain for heavy weapons (0 for dagger, up to 0.36 for greatsword/halberd) */
  subBoomGain: number;
  /** Crisp high-frequency ping gain for light blades */
  pingGain: number;
}

const WEAPON_ACOUSTICS: Record<BladeSilhouette, WeaponAcousticProfile> = {
  dirk: {
    label: 'Crisp High Ping',
    pitchMult: 1.42,
    bodyHzMult: 1.36,
    decayMult: 0.64,
    echoTailMult: 0.74,
    echoDampMult: 1.32,
    subBoomGain: 0.0,
    pingGain: 0.24,
  },
  sabre: {
    label: 'Bright Singing Ring',
    pitchMult: 1.18,
    bodyHzMult: 1.15,
    decayMult: 0.86,
    echoTailMult: 0.90,
    echoDampMult: 1.16,
    subBoomGain: 0.06,
    pingGain: 0.14,
  },
  arming: {
    label: 'Balanced Steel Clang',
    pitchMult: 1.0,
    bodyHzMult: 1.0,
    decayMult: 1.0,
    echoTailMult: 1.0,
    echoDampMult: 1.0,
    subBoomGain: 0.10,
    pingGain: 0.06,
  },
  falchion: {
    label: 'Rich Mid-Low Ring',
    pitchMult: 0.90,
    bodyHzMult: 0.88,
    decayMult: 1.14,
    echoTailMult: 1.12,
    echoDampMult: 0.92,
    subBoomGain: 0.16,
    pingGain: 0.02,
  },
  odachi: {
    label: 'Long Resonant Sustain',
    pitchMult: 0.84,
    bodyHzMult: 0.82,
    decayMult: 1.28,
    echoTailMult: 1.24,
    echoDampMult: 1.04,
    subBoomGain: 0.20,
    pingGain: 0.04,
  },
  claymore: {
    label: 'Deep Resonant Boom',
    pitchMult: 0.74,
    bodyHzMult: 0.72,
    decayMult: 1.38,
    echoTailMult: 1.34,
    echoDampMult: 0.86,
    subBoomGain: 0.28,
    pingGain: 0.0,
  },
  greatsword: {
    label: 'Thunderous Anvil Boom',
    pitchMult: 0.66,
    bodyHzMult: 0.62,
    decayMult: 1.52,
    echoTailMult: 1.46,
    echoDampMult: 0.80,
    subBoomGain: 0.36,
    pingGain: 0.0,
  },
};

const METAL_ACOUSTICS: Record<MetalId, MetalAcousticProfile> = {
  iron: {
    label: 'Warm Hearth Thud',
    bodyHz: 165,
    bodyDecay: 0.11,
    partials: [1.0, 2.38, 3.62],
    partialDecayScale: 0.78,
    crackFreq: 2150,
    crackQ: 2.0,
    toneCutoffHz: 2900,
    reverbSend: 0.72,
    echoFeedback: 0.20,
    echoFilterHz: 2100,
    echoDelayScale: 0.92,
  },
  steel: {
    label: 'Crisp Singing Steel',
    bodyHz: 205,
    bodyDecay: 0.085,
    partials: [1.0, 2.756, 4.07, 5.404],
    partialDecayScale: 1.05,
    crackFreq: 4100,
    crackQ: 3.4,
    toneCutoffHz: 6800,
    reverbSend: 0.92,
    echoFeedback: 0.28,
    echoFilterHz: 4600,
    echoDelayScale: 1.0,
  },
  damascus: {
    label: 'Folded Silk Shimmer',
    bodyHz: 198,
    bodyDecay: 0.095,
    partials: [1.0, 2.01, 2.77, 4.11, 5.45],
    partialDecayScale: 1.15,
    crackFreq: 3750,
    crackQ: 3.0,
    toneCutoffHz: 5600,
    reverbSend: 1.0,
    echoFeedback: 0.34,
    echoFilterHz: 4100,
    echoDelayScale: 1.06,
  },
  meteoric: {
    label: 'Cosmic Crystalline Echo',
    bodyHz: 138,
    bodyDecay: 0.16,
    partials: [1.0, 1.5, 2.005, 3.01, 5.02],
    partialDecayScale: 1.48,
    crackFreq: 4800,
    crackQ: 4.0,
    toneCutoffHz: 8200,
    reverbSend: 1.28,
    echoFeedback: 0.44,
    echoFilterHz: 6400,
    echoDelayScale: 1.18,
    hasCosmicSub: true,
  },
  celestial: {
    label: 'Starfall Harmonic Chime',
    bodyHz: 164,
    bodyDecay: 0.18,
    partials: [1.0, 1.5, 2.0, 2.5, 3.005, 4.01],
    partialDecayScale: 1.62,
    crackFreq: 5400,
    crackQ: 4.5,
    toneCutoffHz: 9600,
    reverbSend: 1.38,
    echoFeedback: 0.50,
    echoFilterHz: 7600,
    echoDelayScale: 1.22,
    hasCosmicSub: true,
  },
  dragonsteel: {
    label: 'Volcanic Metallic Roar',
    bodyHz: 148,
    bodyDecay: 0.14,
    partials: [1.0, 1.498, 2.68, 3.98, 5.22],
    partialDecayScale: 1.28,
    crackFreq: 3150,
    crackQ: 2.4,
    toneCutoffHz: 5200,
    reverbSend: 1.18,
    echoFeedback: 0.39,
    echoFilterHz: 3300,
    echoDelayScale: 1.12,
    hasDragonRoar: true,
  },
  mythic: {
    label: 'Celestial Cathedral Bell',
    bodyHz: 190,
    bodyDecay: 0.12,
    partials: [1.0, 2.0, 3.0, 4.01, 6.02],
    partialDecayScale: 1.55,
    crackFreq: 5200,
    crackQ: 4.2,
    toneCutoffHz: 9400,
    reverbSend: 1.32,
    echoFeedback: 0.48,
    echoFilterHz: 7200,
    echoDelayScale: 1.24,
    hasCosmicSub: true,
  },
};

/**
 * Procedural Web Audio API Forge Synthesizer + Dynamic Workshop Acoustic Reverb Network.
 * Features 6 distinct musical backing tracks plus metal-accurate hammer strikes,
 * draw strokes, quench sizzles, rune etching, and bellows whooshes routed through
 * a stereo convolution + early-reflection reverb engine tuned to workshop size.
 */
export class ForgeAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private sfxDryGain: GainNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private reverbDampFilter: BiquadFilterNode | null = null;
  private reverbWetGain: GainNode | null = null;
  private earlyDelayL: DelayNode | null = null;
  private earlyDelayR: DelayNode | null = null;
  private earlyGain: GainNode | null = null;
  // Dynamic stereo hammer-strike echo network (adapts to Workshop Space x Weapon Size x Material)
  private hammerEchoSend: GainNode | null = null;
  private hammerEchoDelayL: DelayNode | null = null;
  private hammerEchoDelayR: DelayNode | null = null;
  private hammerEchoFeedbackL: GainNode | null = null;
  private hammerEchoFeedbackR: GainNode | null = null;
  private hammerEchoFilter: BiquadFilterNode | null = null;
  private hammerEchoWet: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private irCache = new Map<WorkshopSpaceId, AudioBuffer>();
  private ambienceAudio: HTMLAudioElement | null = null;
  private ambienceSource: MediaElementAudioSourceNode | null = null;
  private userMuted = false;
  private platformAudioEnabled = true;
  private systemPaused = false;
  private muted = false;
  private unlocked = false;

  // Beat scheduling & acoustic state
  private lastStepIndex = -1;
  private activeMetal: MetalId = 'iron';
  private activeSilhouette: BladeSilhouette = 'arming';
  private activeBpm = 95;
  private workshopSpace: WorkshopSpaceId = 'stone_hall';
  private lastEtchSoundTime = 0;
  private activeQuenchVoice: {
    hissSrc: AudioBufferSourceNode;
    hissFilter: BiquadFilterNode;
    hissGain: GainNode;
    boilSrc: AudioBufferSourceNode;
    boilFilter: BiquadFilterNode;
    boilGain: GainNode;
    sweetOsc: OscillatorNode;
    sweetGain: GainNode;
    bubbleTimer: number;
  } | null = null;

  private applyEffectiveMute(): void {
    const effectiveMuted = this.userMuted || !this.platformAudioEnabled || this.systemPaused;
    this.muted = effectiveMuted;
    if (this.masterGain && this.ctx) {
      if (effectiveMuted) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
      } else {
        this.masterGain.gain.setTargetAtTime(0.88, this.ctx.currentTime, 0.03);
      }
    }
    if (this.ambienceAudio) {
      this.ambienceAudio.muted = effectiveMuted;
      if (effectiveMuted && !this.ambienceAudio.paused) {
        this.ambienceAudio.pause();
      } else if (
        !effectiveMuted &&
        this.unlocked &&
        this.ambienceAudio.paused &&
        !this.systemPaused
      ) {
        void this.ambienceAudio.play().catch(() => {});
      }
    }
    if (effectiveMuted) {
      this.stopQuenchLoop(false);
    }
  }

  setMuted(muted: boolean): void {
    this.userMuted = muted;
    this.applyEffectiveMute();
  }

  setPlatformAudioEnabled(enabled: boolean): void {
    this.platformAudioEnabled = enabled;
    this.applyEffectiveMute();
    if (this.ctx) {
      if ((!enabled || this.systemPaused) && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      } else if (enabled && !this.systemPaused && this.unlocked && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
  }

  setSystemPaused(paused: boolean): void {
    this.systemPaused = paused;
    this.applyEffectiveMute();
    if (!this.ctx) return;
    if (paused) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (this.unlocked && this.platformAudioEnabled && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  isMuted(): boolean {
    return this.userMuted;
  }

  isPlatformAudioEnabled(): boolean {
    return this.platformAudioEnabled;
  }

  isEffectivelyMuted(): boolean {
    return this.muted;
  }

  getWorkshopSpace(): WorkshopSpaceId {
    return this.workshopSpace;
  }

  getAcousticSummary(): AcousticProfileSummary {
    const space = WORKSHOP_SPACES[this.workshopSpace];
    const metal = METAL_ACOUSTICS[this.activeMetal];
    const weapon = WEAPON_ACOUSTICS[this.activeSilhouette] || WEAPON_ACOUSTICS.arming;
    const effectiveRt60 = Number(
      (space.rt60 * (0.72 + weapon.echoTailMult * 0.28) * (0.78 + metal.reverbSend * 0.22)).toFixed(2)
    );
    const baseDelayMs = space.earlyDelaysMs[2] ?? 72;
    const echoDelayMs = Math.round(baseDelayMs * metal.echoDelayScale * (0.85 + weapon.echoTailMult * 0.15));
    return {
      workshopSpace: this.workshopSpace,
      metalId: this.activeMetal,
      silhouette: this.activeSilhouette,
      weaponAcousticLabel: weapon.label,
      materialAcousticLabel: metal.label,
      effectiveRt60,
      echoDelayMs,
      pitchMult: weapon.pitchMult,
    };
  }

  setActiveWeaponAcoustics(metalId: MetalId, silhouette: BladeSilhouette): void {
    this.activeMetal = metalId;
    this.activeSilhouette = silhouette;
    this.applyDynamicAcousticRouting(metalId, silhouette);
  }

  private applyDynamicAcousticRouting(metalId: MetalId, silhouette: BladeSilhouette): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const space = WORKSHOP_SPACES[this.workshopSpace];
    const metal = METAL_ACOUSTICS[metalId];
    const weapon = WEAPON_ACOUSTICS[silhouette] || WEAPON_ACOUSTICS.arming;

    // 1. Adapt convolution reverb send & damping cutoff to Space x Weapon x Material
    if (this.reverbSendGain) {
      const send = Math.min(1.55, metal.reverbSend * (0.75 + weapon.echoTailMult * 0.28));
      this.reverbSendGain.gain.setTargetAtTime(send, now, 0.025);
    }
    if (this.reverbDampFilter) {
      const dampHz = Math.max(
        1400,
        Math.min(11500, space.dampHz * weapon.echoDampMult * (0.78 + (metal.echoFilterHz / 4500) * 0.28))
      );
      this.reverbDampFilter.frequency.setTargetAtTime(dampHz, now, 0.03);
    }

    // 2. Adapt stereo hammer echo network (ping-pong delay spacing, feedback decay, filter)
    if (
      this.hammerEchoDelayL &&
      this.hammerEchoDelayR &&
      this.hammerEchoFeedbackL &&
      this.hammerEchoFeedbackR &&
      this.hammerEchoFilter &&
      this.hammerEchoWet
    ) {
      const baseMsL = (space.earlyDelaysMs[2] ?? 72) * metal.echoDelayScale;
      const baseMsR = (space.earlyDelaysMs[3] ?? 106) * metal.echoDelayScale * (0.9 + weapon.echoTailMult * 0.12);
      const delaySecL = Math.max(0.022, Math.min(0.45, baseMsL / 1000));
      const delaySecR = Math.max(0.032, Math.min(0.55, baseMsR / 1000));
      this.hammerEchoDelayL.delayTime.setTargetAtTime(delaySecL, now, 0.03);
      this.hammerEchoDelayR.delayTime.setTargetAtTime(delaySecR, now, 0.03);

      const spaceFeedbackScale =
        this.workshopSpace === 'cozy_hearth'
          ? 0.58
          : this.workshopSpace === 'stone_hall'
            ? 0.86
            : 1.16;
      const fb = Math.max(
        0.10,
        Math.min(0.62, metal.echoFeedback * weapon.echoTailMult * spaceFeedbackScale)
      );
      this.hammerEchoFeedbackL.gain.setTargetAtTime(fb, now, 0.03);
      this.hammerEchoFeedbackR.gain.setTargetAtTime(fb * 0.92, now, 0.03);

      const echoCutoff = Math.max(1200, Math.min(9800, metal.echoFilterHz * weapon.echoDampMult));
      this.hammerEchoFilter.frequency.setTargetAtTime(echoCutoff, now, 0.03);

      const wet = Math.min(0.44, space.wetMix * (0.52 + weapon.echoTailMult * 0.34));
      this.hammerEchoWet.gain.setTargetAtTime(wet, now, 0.03);
    }
  }

  setWorkshopSpace(space: WorkshopSpaceId): void {
    this.workshopSpace = space;
    if (!this.ctx || !this.convolver || !this.reverbWetGain || !this.reverbDampFilter) return;

    const info = WORKSHOP_SPACES[space];
    const now = this.ctx.currentTime;

    let ir = this.irCache.get(space);
    if (!ir) {
      ir = this.buildImpulseResponse(space);
      this.irCache.set(space, ir);
    }
    this.convolver.buffer = ir;
    this.reverbDampFilter.frequency.setTargetAtTime(info.dampHz, now, 0.05);
    this.reverbWetGain.gain.setTargetAtTime(info.wetMix, now, 0.05);

    if (this.earlyDelayL && this.earlyDelayR && this.earlyGain) {
      this.earlyDelayL.delayTime.setTargetAtTime(info.earlyDelaysMs[0] / 1000, now, 0.04);
      this.earlyDelayR.delayTime.setTargetAtTime(info.earlyDelaysMs[1] / 1000, now, 0.04);
      this.earlyGain.gain.setTargetAtTime(info.wetMix * 0.42, now, 0.04);
    }
    this.applyDynamicAcousticRouting(this.activeMetal, this.activeSilhouette);
  }

  /**
   * Procedurally synthesizes a realistic stereo impulse response (early discrete
   * stone/timber reflections + frequency-damped diffuse stereo tail) for the workshop.
   */
  private buildImpulseResponse(space: WorkshopSpaceId): AudioBuffer {
    const ctx = this.ctx!;
    const info = WORKSHOP_SPACES[space];
    const sr = ctx.sampleRate;
    const duration = Math.min(3.2, info.rt60 + 0.35);
    const length = Math.floor(sr * duration);
    const buffer = ctx.createBuffer(2, length, sr);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    // 1. Discrete early reflections (panned left/right for physical room width)
    info.earlyDelaysMs.forEach((ms, i) => {
      const idx = Math.min(length - 1, Math.floor((ms / 1000) * sr));
      const amp = 0.62 * Math.pow(0.74, i);
      const panL = i % 2 === 0 ? 1.0 : 0.62;
      const panR = i % 2 === 0 ? 0.62 : 1.0;
      left[idx] += amp * panL;
      right[idx] += amp * panR;
      // Add subtle smear around each early reflection
      if (idx + 3 < length) {
        left[idx + 3] -= amp * 0.25 * panL;
        right[idx + 2] -= amp * 0.25 * panR;
      }
    });

    // 2. Diffuse exponentially decaying stereo tail with progressive high-freq damping
    const decayConst = -6.907755 / Math.max(0.25, info.rt60); // -60 dB at RT60
    const smoothAlpha = space === 'cozy_hearth' ? 0.35 : space === 'stone_hall' ? 0.55 : 0.72;
    let prevL = 0;
    let prevR = 0;
    const preDelaySamples = Math.floor((info.earlyDelaysMs[0] / 1000) * sr);

    for (let i = preDelaySamples; i < length; i++) {
      const t = (i - preDelaySamples) / sr;
      const env = Math.exp(decayConst * t) * Math.min(1, t * 42);
      const nL = (Math.random() * 2 - 1) * env * 0.34;
      const nR = (Math.random() * 2 - 1) * env * 0.34;
      prevL = prevL + smoothAlpha * (nL - prevL);
      prevR = prevR + smoothAlpha * (nR - prevR);
      left[i] += prevL;
      right[i] += prevR;
    }

    return buffer;
  }

  unlock(): void {
    if (this.systemPaused || !this.platformAudioEnabled) {
      return;
    }
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (this.ambienceAudio && this.ambienceAudio.paused && !this.muted) {
        void this.ambienceAudio.play().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Master bus: glue compressor -> brickwall safety limiter -> masterGain -> destination
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -11;
      this.compressor.knee.value = 14;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -2.2;
      this.limiter.knee.value = 2.0;
      this.limiter.ratio.value = 14.0;
      this.limiter.attack.value = 0.001;
      this.limiter.release.value = 0.08;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.88;
      this.compressor.connect(this.limiter);
      this.limiter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.54;
      this.musicGain.connect(this.compressor);

      // SFX bus splits cleanly into Dry path + Stereo Convolution/Early-Reflection Reverb Network
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.90;

      this.sfxDryGain = this.ctx.createGain();
      this.sfxDryGain.gain.value = 0.94;
      this.sfxGain.connect(this.sfxDryGain);
      this.sfxDryGain.connect(this.compressor);

      // Dynamic Convolution Reverb Bus
      this.reverbSendGain = this.ctx.createGain();
      this.reverbSendGain.gain.value = 0.85;
      this.convolver = this.ctx.createConvolver();
      this.reverbDampFilter = this.ctx.createBiquadFilter();
      this.reverbDampFilter.type = 'lowpass';
      this.reverbDampFilter.frequency.value = 4200;
      this.reverbWetGain = this.ctx.createGain();
      this.reverbWetGain.gain.value = 0.36;

      this.sfxGain.connect(this.reverbSendGain);
      this.reverbSendGain.connect(this.convolver);
      this.convolver.connect(this.reverbDampFilter);
      this.reverbDampFilter.connect(this.reverbWetGain);
      this.reverbWetGain.connect(this.compressor);

      // Stereo Early-Reflection Slapback Network (distinct L/R stone-wall bounce)
      this.earlyDelayL = this.ctx.createDelay(0.25);
      this.earlyDelayR = this.ctx.createDelay(0.25);
      this.earlyGain = this.ctx.createGain();
      this.earlyGain.gain.value = 0.14;
      const earlyMerger = this.ctx.createChannelMerger(2);
      const earlyFilter = this.ctx.createBiquadFilter();
      earlyFilter.type = 'bandpass';
      earlyFilter.frequency.value = 1850;
      earlyFilter.Q.value = 0.65;

      this.reverbSendGain.connect(this.earlyDelayL);
      this.reverbSendGain.connect(this.earlyDelayR);
      this.earlyDelayL.connect(earlyMerger, 0, 0);
      this.earlyDelayR.connect(earlyMerger, 0, 1);
      earlyMerger.connect(earlyFilter);
      earlyFilter.connect(this.earlyGain);
      this.earlyGain.connect(this.compressor);

      // Stereo Weapon/Material Hammer Echo Network (cross-coupled L/R delay with dynamic damping)
      this.hammerEchoSend = this.ctx.createGain();
      this.hammerEchoSend.gain.value = 0.72;
      this.hammerEchoDelayL = this.ctx.createDelay(0.65);
      this.hammerEchoDelayR = this.ctx.createDelay(0.65);
      this.hammerEchoFeedbackL = this.ctx.createGain();
      this.hammerEchoFeedbackR = this.ctx.createGain();
      this.hammerEchoFilter = this.ctx.createBiquadFilter();
      this.hammerEchoFilter.type = 'lowpass';
      this.hammerEchoFilter.frequency.value = 3800;
      this.hammerEchoWet = this.ctx.createGain();
      this.hammerEchoWet.gain.value = 0.24;
      const echoMerger = this.ctx.createChannelMerger(2);

      this.hammerEchoSend.connect(this.hammerEchoDelayL);
      this.hammerEchoSend.connect(this.hammerEchoDelayR);
      this.hammerEchoDelayL.connect(this.hammerEchoFeedbackL);
      this.hammerEchoFeedbackL.connect(this.hammerEchoFilter);
      this.hammerEchoDelayR.connect(this.hammerEchoFeedbackR);
      this.hammerEchoFeedbackR.connect(this.hammerEchoFilter);
      this.hammerEchoFilter.connect(this.hammerEchoDelayR);
      this.hammerEchoFilter.connect(this.hammerEchoDelayL);
      this.hammerEchoDelayL.connect(echoMerger, 0, 0);
      this.hammerEchoDelayR.connect(echoMerger, 0, 1);
      echoMerger.connect(this.hammerEchoWet);
      this.hammerEchoWet.connect(this.compressor);

      // Apply current workshop space IR & dynamic weapon/material parameters
      this.setWorkshopSpace(this.workshopSpace);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.25;
      this.ambienceGain.connect(this.masterGain);

      // Reusable 2.0s white noise buffer for steam/scrapes/percussion
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 2.0);
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Looping atmospheric hearth ambience
      const audio = new Audio('assets/audio/forge_ambience.mp3');
      audio.loop = true;
      audio.volume = 0.32;
      audio.muted = this.muted;
      this.ambienceAudio = audio;
      try {
        this.ambienceSource = this.ctx.createMediaElementSource(audio);
        this.ambienceSource.connect(this.ambienceGain);
      } catch {
        // Fallback: direct HTMLAudioElement output
      }
      void audio.play().catch(() => {});

      this.unlocked = true;
      this.applyEffectiveMute();
    } catch {
      // Audio unavailable (e.g., headless environment without audio device)
    }
  }

  startTrack(metalId: MetalId, bpmOverride?: number, silhouetteOverride?: BladeSilhouette): void {
    this.activeMetal = metalId;
    if (silhouetteOverride) {
      this.activeSilhouette = silhouetteOverride;
    }
    this.activeBpm = bpmOverride ?? METALS[metalId].bpm;
    this.lastStepIndex = -1;
    this.applyDynamicAcousticRouting(this.activeMetal, this.activeSilhouette);
  }

  /**
   * Called every frame with current songTime. Triggers 16th-note backing track
   * locked to the active session's BPM so music and contracting rings never drift.
   */
  updateTrack(songTime: number, forgeSurge: boolean): void {
    if (!this.ctx || !this.musicGain || this.muted || songTime < 0) return;
    const stepSec = 60 / this.activeBpm / 4; // 16th note
    const stepIdx = Math.floor(songTime / stepSec);

    if (stepIdx <= this.lastStepIndex) return;
    if (stepIdx - this.lastStepIndex > 4) {
      this.lastStepIndex = stepIdx;
      return;
    }

    for (let s = this.lastStepIndex + 1; s <= stepIdx; s++) {
      this.triggerStep(s, forgeSurge);
    }
    this.lastStepIndex = stepIdx;
  }

  private triggerStep(step: number, surge: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const inBar = step % 16;
    const bar = Math.floor(step / 16);

    // Subtle anvil count-in tick on measure 0 so the player locks into tempo immediately
    if (bar === 0 && inBar % 4 === 0) {
      this.playAnvilTick(now, inBar === 0 ? 1180 : 880, inBar === 0 ? 0.24 : 0.16);
    }

    switch (this.activeMetal) {
      case 'iron':
        this.triggerIronMarch(now, bar, inBar, surge);
        break;
      case 'steel':
        this.triggerSteelCadence(now, bar, inBar, surge);
        break;
      case 'damascus':
        this.triggerDamascusPolyrhythm(now, bar, inBar, surge);
        break;
      case 'meteoric':
        this.triggerMeteoricPolyrhythm(now, bar, inBar, surge);
        break;
      case 'celestial':
        this.triggerCelestialMeteorite(now, bar, inBar, surge);
        break;
      case 'dragonsteel':
        this.triggerDragonsteelInferno(now, bar, inBar, surge);
        break;
      case 'mythic':
        this.triggerMythicCrucible(now, bar, inBar, surge);
        break;
    }
  }

  /**
   * TRACK 1 — IRON (95 BPM, D Dorian): "Hearth March"
   * Heavy war-drum taiko march, warm resonant bronze drone bass, and folk hammered-dulcimer motif.
   */
  private triggerIronMarch(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.iron.scaleHz;
    // Heavy war-drum kick on 1, 3, and occasional pickup
    if (inBar === 0 || inBar === 8 || (bar % 2 === 1 && inBar === 14)) {
      this.playWarDrum(now, inBar === 0 ? 0.92 : 0.68, 92, 36);
    }
    // Deep iron chain / anvil rim clack on 2 and 4
    if (inBar === 4 || inBar === 12) {
      this.playMetallicSnare(now, 0.42, 1350, 0.14);
      this.playAnvilTick(now, 620, 0.12);
    }
    // Bellows shaker on eighth notes
    if (inBar % 2 === 0) {
      this.playHat(now, inBar % 4 === 2 ? 0.18 : 0.09, 5200);
    }
    // Warm resonant drone bass on beats 1 and 3
    if (inBar === 0 || inBar === 8) {
      const progression = [0, 0, 3, 2, 0, 4, 3, 1];
      const deg = progression[(bar * 2 + (inBar >= 8 ? 1 : 0)) % progression.length];
      this.playWarmDroneBass(now, scale[deg] * 0.5, 0.52, 0.25);
    }
    // Hammered dulcimer / folk bronze pluck melody
    if (bar >= 1 && (inBar === 0 || inBar === 4 || inBar === 6 || inBar === 10 || inBar === 12)) {
      const motif = [0, 2, 4, 3, 2, 0, 5, 4];
      const deg = motif[(bar + Math.floor(inBar / 2)) % motif.length];
      const oct = surge ? 2.0 : 1.0;
      this.playPluck(now, scale[deg] * oct, surge ? 0.16 : 0.10, 0.34, 'triangle');
    }
  }

  /**
   * TRACK 2 — STEEL (115 BPM, E Phrygian): "Anvil Cadence"
   * Driving syncopated rock-forge groove, palm-muted power bass riff, metallic ride bell, brassy stabs.
   */
  private triggerSteelCadence(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.steel.scaleHz;
    // Syncopated driving kick
    if (inBar === 0 || inBar === 6 || inBar === 8 || inBar === 14) {
      this.playWarDrum(now, inBar === 0 ? 0.88 : 0.65, 138, 42);
    }
    // Crisp snappy snare + ghost hit
    if (inBar === 4 || inBar === 12 || inBar === 15) {
      this.playMetallicSnare(now, inBar === 15 ? 0.20 : 0.48, 2100, 0.12);
    }
    // Metallic ride / tongs pulse
    if (inBar % 2 === 0 || inBar === 7 || inBar === 11) {
      this.playHat(now, inBar % 4 === 2 ? 0.22 : 0.11, 7200);
    }
    // Driving 8th-note power bassline
    if (inBar === 0 || inBar === 2 || inBar === 6 || inBar === 8 || inBar === 10 || inBar === 14) {
      const riff = [0, 0, 1, 0, 3, 2, 1, 0];
      const deg = riff[(bar + Math.floor(inBar / 2)) % riff.length];
      this.playBass(now, scale[deg] * 0.5, 0.19, 0.24, 680);
    }
    // Brassy forge horn stab on bar downbeats & surge harmonies
    if (bar >= 1 && (inBar === 0 || (surge && inBar === 10))) {
      const chordRoot = bar % 2 === 0 ? scale[0] : scale[3];
      this.playBrassStab(now, chordRoot, 0.28, surge ? 0.15 : 0.10);
      this.playBrassStab(now, chordRoot * 1.498, 0.28, surge ? 0.11 : 0.07);
    }
    if (surge && inBar % 4 === 2) {
      const deg = (bar * 2 + Math.floor(inBar / 4)) % scale.length;
      this.playPluck(now, scale[deg] * 2.0, 0.13, 0.22, 'sawtooth');
    }
  }

  /**
   * TRACK 3 — DAMASCUS (130 BPM, F# Hijaz): "Silk & Ember"
   * Intricate off-beat darbuka/frame-drum percussion, exotic FM plucked oud arpeggios, sinuous sub-bass.
   */
  private triggerDamascusPolyrhythm(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.damascus.scaleHz;
    // Polyrhythmic dum-tak frame drum pattern (3+3+2+3+3+2 feel)
    if (inBar === 0 || inBar === 3 || inBar === 8 || inBar === 11) {
      this.playWarDrum(now, inBar === 0 ? 0.85 : 0.58, 155, 48);
    }
    // Crisp darbuka rim / metallic slap on off-beats
    if (inBar === 4 || inBar === 6 || inBar === 10 || inBar === 12 || inBar === 14) {
      this.playMetallicSnare(now, inBar === 4 || inBar === 12 ? 0.42 : 0.24, 2900, 0.085);
    }
    // Intricate 16th shaker accents
    if (inBar % 2 === 1 || inBar === 0 || inBar === 8) {
      this.playHat(now, inBar % 4 === 3 ? 0.18 : 0.09, 8600);
    }
    // Sinuous modal bass
    if (inBar === 0 || inBar === 6 || inBar === 10 || inBar === 14) {
      const deg = (bar % 4 === 3 ? [1, 0, 2, 1] : [0, 3, 2, 1])[Math.floor(inBar / 4) % 4];
      this.playBass(now, scale[deg] * 0.5, 0.22, 0.22, 520);
    }
    // Exotic Hijaz FM plucked oud/sitar arpeggio
    if (bar >= 1 && (inBar === 0 || inBar === 2 || inBar === 5 || inBar === 8 || inBar === 10 || inBar === 13)) {
      const arp = [0, 1, 2, 4, 5, 4, 2, 1];
      const deg = arp[(bar * 3 + inBar) % arp.length];
      this.playOudFM(now, scale[deg] * (surge ? 2.0 : 1.0), surge ? 0.15 : 0.10, 0.24);
    }
  }

  /**
   * TRACK 4 — METEORIC IRON (C# Lydian): "Starfall Polyrhythm"
   * Cosmic deep sub-pulse, irregular 3+3+2+3+3+2 & 5-step bell polyrhythms, shimmering glass-steel arpeggios.
   */
  private triggerMeteoricPolyrhythm(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.meteoric.scaleHz;
    // Irregular polyrhythmic cosmic sub-kick (every 3 steps across bar)
    if (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 10 || inBar === 13) {
      this.playWarDrum(now, inBar === 0 ? 0.90 : 0.60, 128, 34);
    }
    // Crisp glassy metallic snare on shifted off-beats
    if (inBar === 4 || inBar === 9 || inBar === 12) {
      this.playMetallicSnare(now, inBar === 9 ? 0.26 : 0.44, 3400, 0.10);
    }
    // Shimmering stardust hi-hat pattern
    if (inBar % 3 === 0 || inBar % 4 === 2) {
      this.playHat(now, 0.15, 9200);
    }
    // Deep cosmic bass drone stepping through Lydian intervals
    if (inBar === 0 || inBar === 6 || inBar === 11) {
      const prog = [0, 3, 4, 2, 0, 5, 4, 1];
      const deg = prog[(bar * 2 + (inBar >= 6 ? 1 : 0)) % prog.length];
      this.playWarmDroneBass(now, scale[deg] * 0.5, 0.34, 0.24);
    }
    // Crystalline irregular polyrhythm chimes
    if (bar >= 1 && (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 8 || inBar === 11 || inBar === 14)) {
      const idx = (bar * 3 + inBar) % scale.length;
      const oct = surge ? 2.0 : (inBar % 6 === 0 ? 2.0 : 1.0);
      this.playCrystalChime(now, scale[idx] * oct, surge ? 0.15 : 0.095, 0.32);
    }
    if (bar >= 1 && inBar === 0) {
      const root = scale[bar % 2 === 0 ? 0 : 4];
      this.playCelestialPad(now, root * 1.5, 0.78, surge ? 0.12 : 0.06);
    }
  }

  /**
   * TRACK 4B — CELESTIAL METEORITE (132 BPM, E Lydian): "Cosmic Starfall"
   * Syncopated celestial synth-chimes, resonant cosmic anvil hammer backing pulse, and shimmering nebula pads.
   */
  private triggerCelestialMeteorite(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.celestial.scaleHz;
    // Syncopated cosmic sub-pulse & hammer-anvil groove
    if (inBar === 0 || inBar === 6 || inBar === 10 || (bar % 2 === 1 && inBar === 14)) {
      this.playWarDrum(now, inBar === 0 ? 0.88 : 0.62, 136, 36);
    }
    // Resonant celestial anvil rim strike on off-beat syncopation
    if (inBar === 4 || inBar === 12 || inBar === 15) {
      this.playMetallicSnare(now, inBar === 15 ? 0.22 : 0.42, 3800, 0.11);
      this.playAnvilTick(now, inBar === 4 ? 1046 : 1318, 0.14);
    }
    // Starlight sparkle hi-hat
    if (inBar % 2 === 0 || inBar === 7 || inBar === 11) {
      this.playHat(now, inBar % 4 === 2 ? 0.18 : 0.09, 9800);
    }
    // Velvet Lydian sub-drone
    if (inBar === 0 || inBar === 8) {
      const prog = [0, 4, 2, 5, 0, 3, 4, 6];
      const deg = prog[(bar * 2 + (inBar >= 8 ? 1 : 0)) % prog.length];
      this.playWarmDroneBass(now, scale[deg] * 0.5, 0.42, 0.23);
    }
    // Syncopated celestial synth-chimes (twin harmonic fifths)
    if (bar >= 1 && (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 8 || inBar === 10 || inBar === 14)) {
      const motif = [0, 2, 4, 6, 7, 4, 3, 5];
      const idx = motif[(bar * 2 + inBar) % motif.length] % scale.length;
      const oct = surge ? 2.0 : inBar === 0 || inBar === 10 ? 2.0 : 1.0;
      this.playCrystalChime(now, scale[idx] * oct, surge ? 0.16 : 0.11, 0.36);
      if (inBar === 0 || inBar === 6 || inBar === 10) {
        this.playCrystalChime(now + 0.03, scale[idx] * oct * 1.498, surge ? 0.09 : 0.055, 0.42);
      }
    }
    // Lush nebula pad swell
    if (bar >= 1 && (inBar === 0 || inBar === 8)) {
      const root = scale[bar % 2 === 0 ? 0 : 3];
      this.playCelestialPad(now, root, 0.88, surge ? 0.12 : 0.065);
      this.playCelestialPad(now, root * 1.5, 0.88, surge ? 0.09 : 0.048);
    }
  }

  /**
   * TRACK 5 — DRAGONSTEEL (G Phrygian Dominant): "Inferno Scales"
   * Relentless double-kick war drums, blazing dragon-horn brass power chords, searing syncopated leads.
   */
  private triggerDragonsteelInferno(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.dragonsteel.scaleHz;
    // Relentless double-kick volcanic war drums
    if (inBar === 0 || inBar === 2 || inBar === 6 || inBar === 8 || inBar === 10 || inBar === 14) {
      this.playWarDrum(now, inBar === 0 || inBar === 8 ? 0.94 : 0.62, 165, 38);
    }
    // Heavy iron-chain snare + fiery fill
    if (inBar === 4 || inBar === 12 || (bar % 2 === 1 && (inBar === 14 || inBar === 15))) {
      this.playMetallicSnare(now, inBar === 4 || inBar === 12 ? 0.52 : 0.28, 2250, 0.13);
    }
    // Rapid 16th-note ember hi-hat
    this.playHat(now, inBar % 2 === 0 ? 0.16 : 0.08, 7800);

    // Growling syncopated dragon bass
    if (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 8 || inBar === 12 || inBar === 14) {
      const riff = [0, 1, 0, 4, 3, 1, 0, 6];
      const deg = riff[(bar * 2 + Math.floor(inBar / 2)) % riff.length];
      this.playBass(now, scale[deg] * 0.5, 0.16, 0.26, 980);
    }
    // Blazing dragon-horn brass power stabs
    if (bar >= 1 && (inBar === 0 || inBar === 6 || (surge && inBar === 12))) {
      const root = bar % 2 === 0 ? scale[0] : scale[4];
      this.playBrassStab(now, root, 0.26, surge ? 0.16 : 0.11);
      this.playBrassStab(now, root * 1.498, 0.26, surge ? 0.12 : 0.08);
    }
    // Searing FM/saw lead flourish
    if (bar >= 1 && (inBar === 2 || inBar === 5 || inBar === 10 || inBar === 13)) {
      const arp = [0, 2, 4, 5, 6, 4, 2, 1];
      const deg = arp[(bar * 3 + inBar) % arp.length];
      this.playPluck(now, scale[deg] * (surge ? 2.0 : 1.0), surge ? 0.15 : 0.10, 0.20, 'sawtooth');
    }
  }

  /**
   * TRACK 4 — STAR-METAL / MYTHIC (145 BPM, A Harmonic Minor / Lydian): "Astral Crucible"
   * High-energy virtuosic syncopation, crystalline shimmer arpeggios, cinematic sub-drops, celestial surge pad.
   */
  private triggerMythicCrucible(now: number, bar: number, inBar: number, surge: boolean): void {
    const scale = METALS.mythic.scaleHz;
    // Fast, driving cinematic double-kick syncopation
    if (inBar === 0 || inBar === 3 || inBar === 6 || inBar === 10 || inBar === 14) {
      this.playWarDrum(now, inBar === 0 ? 0.90 : 0.62, 160, 40);
    }
    // Crisp high-energy metallic snare + syncopated accents
    if (inBar === 4 || inBar === 12 || inBar === 15) {
      this.playMetallicSnare(now, inBar === 15 ? 0.26 : 0.46, 2600, 0.11);
    }
    // Double-time crystalline hi-hat shimmer
    this.playHat(now, inBar % 2 === 0 ? 0.14 : 0.07, 9400);

    // Pulsing 16th-drive synth bass
    if (inBar % 2 === 0) {
      const bassProg = [0, 0, 5, 4, 3, 3, 2, 6];
      const deg = bassProg[(bar + (inBar >= 8 ? 1 : 0)) % bassProg.length];
      this.playBass(now, scale[deg] * 0.5, 0.14, 0.22, 850);
    }
    // Virtuosic crystalline chime arpeggio
    if (bar >= 1 && (inBar % 2 === 0)) {
      const idx = (bar * 5 + Math.floor(inBar / 2)) % scale.length;
      const mult = surge ? 2.0 : (inBar % 4 === 0 ? 2.0 : 1.0);
      this.playCrystalChime(now, scale[idx] * mult, surge ? 0.14 : 0.085, 0.26);
    }
    // Celestial pad swell on bar downbeat (especially lush in Forge Surge)
    if (bar >= 1 && inBar === 0) {
      const padVol = surge ? 0.13 : 0.06;
      const root = scale[bar % 2 === 0 ? 0 : 3];
      this.playCelestialPad(now, root, 0.85, padVol);
      this.playCelestialPad(now, root * 1.5, 0.85, padVol * 0.75);
    }
  }

  // -------------------- SYNTHESIS VOICES --------------------

  private playWarDrum(time: number, vol: number, startHz: number, endHz: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(endHz, time + 0.15);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playMetallicSnare(time: number, vol: number, freq: number, dur: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 1.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  private playAnvilTick(time: number, freq: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.07);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 0.08);
  }

  private playHat(time: number, vol: number, hpFreq: number): void {
    if (!this.ctx || !this.musicGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = hpFreq;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.042);

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.musicGain);
    src.start(time);
    src.stop(time + 0.048);
  }

  private playBass(time: number, freq: number, dur: number, vol: number, cutoff: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, time);
    lp.frequency.exponentialRampToValueAtTime(140, time + dur);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playWarmDroneBass(time: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, time);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, time);
    lp.frequency.exponentialRampToValueAtTime(120, time + dur);

    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(lp);
    sub.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.02);
    sub.stop(time + dur + 0.02);
  }

  private playPluck(
    time: number,
    freq: number,
    vol: number,
    dur: number,
    wave: OscillatorType
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, time);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 4.5, time);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.2, time + dur);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playBrassStab(time: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, time);
    lp.frequency.exponentialRampToValueAtTime(340, time + dur);
    g.gain.setValueAtTime(0.005, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playOudFM(time: number, freq: number, vol: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const carrier = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    const modGain = this.ctx.createGain();
    const g = this.ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, time);
    mod.type = 'triangle';
    mod.frequency.setValueAtTime(freq * 2.0, time);
    modGain.gain.setValueAtTime(freq * 1.4, time);
    modGain.gain.exponentialRampToValueAtTime(1.0, time + dur * 0.7);

    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(g);
    g.connect(this.musicGain);
    mod.start(time);
    carrier.start(time);
    mod.stop(time + dur + 0.02);
    carrier.stop(time + dur + 0.02);
  }

  private playCrystalChime(time: number, freq: number, vol: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, time);

    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(g);
    overtone.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.02);
    overtone.stop(time + dur + 0.02);
  }

  private playCelestialPad(time: number, freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.16);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  // -------------------- BLACKSMITH SFX (SYNCED TO RHYTHM) --------------------

  /**
   * Crisp, punchy hammer-on-anvil clang with weapon-size + metal-specific resonance
   * and dynamic stereo workshop reverb/echoes!
   * Light dagger (dirk): crisp high-pitched ping; heavy claymore/greatsword: deep resonant boom;
   * Iron/Steel/Damascus/Meteoric/Dragonsteel/Star-Metal each have distinct harmonics & echo tails.
   */
  playHammerStrike(
    judgment: Judgment,
    combo: number,
    metalOverride?: MetalId,
    silhouetteOverride?: BladeSilhouette
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const metalId = metalOverride ?? this.activeMetal;
    const silhouette = silhouetteOverride ?? this.activeSilhouette;
    const cfg = METALS[metalId];
    const prof = METAL_ACOUSTICS[metalId];
    const weapon = WEAPON_ACOUSTICS[silhouette] || WEAPON_ACOUSTICS.arming;

    // Dynamically tune workshop reverb & stereo hammer echo tail to Space x Weapon x Material
    this.applyDynamicAcousticRouting(metalId, silhouette);

    if (judgment === 'MISS') {
      // Dull muted thud on cold iron (still weighted by weapon size)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(112 * weapon.bodyHzMult, now);
      osc.frequency.exponentialRampToValueAtTime(42 * weapon.bodyHzMult, now + 0.14);
      gain.gain.setValueAtTime(0.42, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);
      return;
    }

    const isPerfect = judgment === 'PERFECT';
    const scaleNote = cfg.scaleHz[combo % cfg.scaleHz.length];
    const basePitch = scaleNote * (isPerfect ? 4.0 : 3.0) * weapon.pitchMult;
    const decayMult = prof.partialDecayScale * weapon.decayMult;

    // Metal + weapon tone-shaping lowpass filter
    const toneFilter = this.ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(
      Math.min(14000, prof.toneCutoffHz * weapon.echoDampMult * (isPerfect ? 1.15 : 0.88)),
      now
    );
    toneFilter.connect(this.sfxGain);
    if (this.hammerEchoSend) {
      toneFilter.connect(this.hammerEchoSend);
    }

    // 1. Punchy anvil/blade body thump (scaled by weapon mass)
    const bodyOsc = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    const bodyDecay = prof.bodyDecay * (0.75 + weapon.decayMult * 0.35);
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(
      prof.bodyHz * weapon.bodyHzMult * (isPerfect ? 1.12 : 0.96),
      now
    );
    bodyOsc.frequency.exponentialRampToValueAtTime(
      Math.max(32, 54 * weapon.bodyHzMult),
      now + bodyDecay
    );
    bodyGain.gain.setValueAtTime(isPerfect ? 0.48 : 0.34, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + bodyDecay + 0.03);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.sfxGain);
    if (this.hammerEchoSend && weapon.subBoomGain > 0.12) {
      bodyGain.connect(this.hammerEchoSend);
    }
    bodyOsc.start(now);
    bodyOsc.stop(now + bodyDecay + 0.05);

    // 1b. Heavy-weapon deep resonant anvil boom (claymore, greatsword, halberd, odachi)
    if (weapon.subBoomGain > 0.01) {
      const boomOsc = this.ctx.createOscillator();
      const boomG = this.ctx.createGain();
      boomOsc.type = 'sine';
      const boomHz = Math.max(46, cfg.rootHz * weapon.bodyHzMult * 1.18);
      boomOsc.frequency.setValueAtTime(boomHz, now);
      boomOsc.frequency.exponentialRampToValueAtTime(boomHz * 0.62, now + 0.34 * weapon.decayMult);
      boomG.gain.setValueAtTime(weapon.subBoomGain * (isPerfect ? 1.0 : 0.68), now);
      boomG.gain.exponentialRampToValueAtTime(0.001, now + 0.38 * weapon.decayMult);
      boomOsc.connect(boomG);
      boomG.connect(this.sfxGain);
      if (this.hammerEchoSend) {
        boomG.connect(this.hammerEchoSend);
      }
      boomOsc.start(now);
      boomOsc.stop(now + 0.42 * weapon.decayMult);
    }

    // 1c. Light-weapon crisp high-pitched ping (dirk, sabre, rapier)
    if (weapon.pingGain > 0.01) {
      const pingOsc = this.ctx.createOscillator();
      const pingG = this.ctx.createGain();
      pingOsc.type = 'sine';
      pingOsc.frequency.setValueAtTime(Math.min(5800, basePitch * 2.12), now);
      pingG.gain.setValueAtTime(weapon.pingGain * (isPerfect ? 1.0 : 0.65), now);
      pingG.gain.exponentialRampToValueAtTime(0.001, now + 0.22 * prof.partialDecayScale);
      pingOsc.connect(pingG);
      pingG.connect(toneFilter);
      pingOsc.start(now);
      pingOsc.stop(now + 0.25 * prof.partialDecayScale);
    }

    // 2. Metal-specific inharmonic/harmonic bell partials scaled by weapon size
    const partials = isPerfect ? prof.partials : prof.partials.slice(0, 3);
    partials.forEach((r, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(Math.min(9500, basePitch * r), now);
      const peak = (isPerfect ? 0.30 : 0.19) / (idx * 0.85 + 1);
      const decay = ((isPerfect ? 0.62 : 0.28) * decayMult) / (idx * 0.52 + 1);
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + decay);
      osc.connect(g);
      g.connect(toneFilter);
      osc.start(now);
      osc.stop(now + decay + 0.03);
    });

    // 3a. Cosmic sub-chime for Meteoric Iron & Star-Metal
    if (prof.hasCosmicSub) {
      const subOsc = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(scaleNote * 2.0 * weapon.pitchMult, now);
      subOsc.frequency.exponentialRampToValueAtTime(scaleNote * 1.97 * weapon.pitchMult, now + 0.95 * weapon.decayMult);
      subG.gain.setValueAtTime(isPerfect ? 0.20 : 0.12, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 0.95 * weapon.decayMult);
      subOsc.connect(subG);
      subG.connect(toneFilter);
      subOsc.start(now);
      subOsc.stop(now + 0.98 * weapon.decayMult);
    }

    // 3b. Resonant metallic roar for Dragonsteel
    if (prof.hasDragonRoar) {
      const roarOsc = this.ctx.createOscillator();
      const roarFilter = this.ctx.createBiquadFilter();
      const roarG = this.ctx.createGain();
      roarOsc.type = 'sawtooth';
      roarOsc.frequency.setValueAtTime(scaleNote * 1.5 * weapon.bodyHzMult, now);
      roarOsc.frequency.exponentialRampToValueAtTime(scaleNote * 0.95 * weapon.bodyHzMult, now + 0.44 * weapon.decayMult);
      roarFilter.type = 'bandpass';
      roarFilter.frequency.setValueAtTime(920 * weapon.echoDampMult, now);
      roarFilter.frequency.exponentialRampToValueAtTime(420, now + 0.44 * weapon.decayMult);
      roarFilter.Q.value = 3.2;
      roarG.gain.setValueAtTime(isPerfect ? 0.24 : 0.14, now);
      roarG.gain.exponentialRampToValueAtTime(0.001, now + 0.46 * weapon.decayMult);
      roarOsc.connect(roarFilter);
      roarFilter.connect(roarG);
      roarG.connect(this.sfxGain);
      if (this.hammerEchoSend) {
        roarG.connect(this.hammerEchoSend);
      }
      roarOsc.start(now);
      roarOsc.stop(now + 0.48 * weapon.decayMult);
    }

    // 3c. Extra shimmering harmonic fifth resonance on PERFECT hits
    if (isPerfect) {
      const shimmerOsc = this.ctx.createOscillator();
      const shimmerG = this.ctx.createGain();
      shimmerOsc.type = 'sine';
      const streakBoost = Math.min(1.28, 1.0 + combo * 0.025);
      shimmerOsc.frequency.setValueAtTime(Math.min(9200, basePitch * 1.498), now);
      shimmerG.gain.setValueAtTime(0.14 * streakBoost, now);
      shimmerG.gain.exponentialRampToValueAtTime(0.001, now + 0.55 * decayMult);
      shimmerOsc.connect(shimmerG);
      shimmerG.connect(toneFilter);
      shimmerOsc.start(now);
      shimmerOsc.stop(now + 0.58 * decayMult);
    }

    // 4. Razor-crisp metallic strike crack transient
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(
        11000,
        (isPerfect ? prof.crackFreq : prof.crackFreq * 0.65) * weapon.echoDampMult
      );
      bp.Q.value = isPerfect ? prof.crackQ : prof.crackQ * 0.72;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(isPerfect ? 0.44 : 0.26, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      if (this.hammerEchoSend) {
        g.connect(this.hammerEchoSend);
      }
      src.start(now);
      src.stop(now + 0.065);
    }
  }

  /** Plays a single resonant anvil test strike so the player hears Space x Weapon x Material acoustics immediately */
  playSpacePreview(metalId: MetalId = 'steel', silhouette?: BladeSilhouette): void {
    this.playHammerStrike('PERFECT', 2, metalId, silhouette ?? this.activeSilhouette);
  }

  /** Draw stroke (swipe) resonant metallic scrape + singing steel friction */
  playDrawSwipe(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const cfg = METALS[this.activeMetal];

    // Swept metallic rasp noise
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(850, now);
    bp.frequency.exponentialRampToValueAtTime(3800, now + 0.26);
    bp.Q.value = 5.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.38, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.34);

    // Subtle singing steel glide harmonic
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(cfg.scaleHz[0] * 2.0, now);
    osc.frequency.exponentialRampToValueAtTime(cfg.scaleHz[4] * 3.0, now + 0.28);
    og.gain.setValueAtTime(0.01, now);
    og.gain.linearRampToValueAtTime(0.13, now + 0.05);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /**
   * Rich heat-scaled quench sizzle: billowing high-pressure steam hiss,
   * boiling water plunge rumble, and dynamic popping water bubbles.
   */
  playQuenchSizzle(duration = 0.85, heatRatio = 0.85): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const h = Math.max(0.2, Math.min(1.0, heatRatio));
    const dur = Math.max(0.55, duration * (0.85 + h * 0.32));

    // 1. High-pressure billowing steam hiss (brighter & louder at high blade heat)
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4200 + h * 2600, now);
    bp.frequency.exponentialRampToValueAtTime(1150 + h * 450, now + dur);
    bp.Q.value = 0.85;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.32 + h * 0.26, now + 0.032);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.06);

    // 2. Low boiling-water plunge rumble
    const boil = this.ctx.createBufferSource();
    boil.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(480 + h * 280, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + dur * 0.72);
    lp.Q.value = 1.9;
    const bg = this.ctx.createGain();
    bg.gain.setValueAtTime(0.20 + h * 0.18, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.76);
    boil.connect(lp);
    lp.connect(bg);
    bg.connect(this.sfxGain);
    boil.start(now);
    boil.stop(now + dur * 0.8);

    // 3. Dynamic bubbling water pops (rate & pitch intensity scale with blade heat)
    const bubbleCount = Math.round(8 + h * 13);
    for (let i = 0; i < bubbleCount; i++) {
      const t = now + 0.025 + (i / bubbleCount) * dur * 0.84 + Math.random() * 0.032;
      this.playBubblePopAt(t, h);
    }
  }

  /** Plays a single resonant boiling-water bubble pop at scheduled AudioContext time */
  private playBubblePopAt(t: number, heatRatio: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const h = Math.max(0.2, Math.min(1.0, heatRatio));
    const osc = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    const startHz = 320 + Math.random() * 480 + h * 210;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(startHz * (1.85 + Math.random() * 0.55), t + 0.044);
    const amp = (0.048 + Math.random() * 0.056) * (0.58 + h * 0.65);
    bGain.gain.setValueAtTime(0.001, t);
    bGain.gain.linearRampToValueAtTime(amp, t + 0.007);
    bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
    osc.connect(bGain);
    bGain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  /**
   * Starts a live-modulated quench submersion soundscape: initial water plunge swoosh,
   * continuous pitch-tracked steam hiss, roiling water turbulence, and a subtle singing
   * harmonic layer that blooms when the blade enters the thermal sweet spot.
   */
  startQuenchLoop(heatRatio = 0.85): void {
    this.stopQuenchLoop(false);
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const h = Math.max(0.2, Math.min(1.0, heatRatio));

    // Initial plunge water-entry splash & sub-thump
    const plungeOsc = this.ctx.createOscillator();
    const plungeGain = this.ctx.createGain();
    plungeOsc.type = 'sine';
    plungeOsc.frequency.setValueAtTime(165 + h * 45, now);
    plungeOsc.frequency.exponentialRampToValueAtTime(52, now + 0.14);
    plungeGain.gain.setValueAtTime(0.24, now);
    plungeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    plungeOsc.connect(plungeGain);
    plungeGain.connect(this.sfxGain);
    plungeOsc.start(now);
    plungeOsc.stop(now + 0.18);

    // 1. Continuous high-pressure steam hiss (modulated live in updateQuenchAudio)
    const hissSrc = this.ctx.createBufferSource();
    hissSrc.buffer = this.noiseBuffer;
    hissSrc.loop = true;

    const hissFilter = this.ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(4400 + h * 2600, now);
    hissFilter.Q.setValueAtTime(0.95, now);

    const hissGain = this.ctx.createGain();
    hissGain.gain.setValueAtTime(0.001, now);
    hissGain.gain.linearRampToValueAtTime(0.32 + h * 0.24, now + 0.04);

    hissSrc.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.sfxGain);
    hissSrc.start(now);

    // 2. Continuous roiling boiling-water rumble
    const boilSrc = this.ctx.createBufferSource();
    boilSrc.buffer = this.noiseBuffer;
    boilSrc.loop = true;

    const boilFilter = this.ctx.createBiquadFilter();
    boilFilter.type = 'bandpass';
    boilFilter.frequency.setValueAtTime(520 + h * 280, now);
    boilFilter.Q.setValueAtTime(1.8, now);

    const boilGain = this.ctx.createGain();
    boilGain.gain.setValueAtTime(0.001, now);
    boilGain.gain.linearRampToValueAtTime(0.20 + h * 0.16, now + 0.05);

    boilSrc.connect(boilFilter);
    boilFilter.connect(boilGain);
    boilGain.connect(this.sfxGain);
    boilSrc.start(now);

    // 3. Subtle crystalline harmonic resonance that swells inside the thermal sweet spot
    const cfg = METALS[this.activeMetal];
    const sweetOsc = this.ctx.createOscillator();
    sweetOsc.type = 'triangle';
    sweetOsc.frequency.setValueAtTime((cfg.scaleHz[4] || 440) * 2.0, now);
    const sweetGain = this.ctx.createGain();
    sweetGain.gain.setValueAtTime(0.0001, now);
    sweetOsc.connect(sweetGain);
    sweetGain.connect(this.sfxGain);
    sweetOsc.start(now);

    // Burst of immediate plunge bubbles
    for (let i = 0; i < 4; i++) {
      this.playBubblePopAt(now + 0.02 + i * 0.032, h);
    }

    this.activeQuenchVoice = {
      hissSrc,
      hissFilter,
      hissGain,
      boilSrc,
      boilFilter,
      boilGain,
      sweetOsc,
      sweetGain,
      bubbleTimer: 0.06,
    };
  }

  /**
   * Modulates active quench hiss pitch, boiling turbulence, bubble rate, and harmonic
   * sweet-spot shimmer in real time as the blade cools in the trough.
   */
  updateQuenchAudio(
    tempNormalized: number,
    inSweetSpot: boolean,
    approachingSweetSpot: boolean,
    dt = 0.016
  ): void {
    const v = this.activeQuenchVoice;
    if (!v || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const t = Math.max(0.05, Math.min(1.0, tempNormalized));

    // Pitch sweeps smoothly from violent high-pressure sizzle down to deep simmering boil,
    // with a crisp luminous lift as the needle enters the thermal sweet spot
    const sweetLift = inSweetSpot ? 950 : approachingSweetSpot ? 380 : 0;
    const targetHissHz = 1350 + t * 4400 + sweetLift;
    const targetHissQ = inSweetSpot ? 1.55 : approachingSweetSpot ? 1.2 : 0.92;
    const targetHissGain = (0.18 + t * 0.34) * (inSweetSpot ? 1.12 : 1.0);

    v.hissFilter.frequency.setTargetAtTime(targetHissHz, now, 0.035);
    v.hissFilter.Q.setTargetAtTime(targetHissQ, now, 0.04);
    v.hissGain.gain.setTargetAtTime(targetHissGain, now, 0.04);

    const targetBoilHz = 240 + t * 460;
    const targetBoilGain = 0.10 + t * 0.22;
    v.boilFilter.frequency.setTargetAtTime(targetBoilHz, now, 0.04);
    v.boilGain.gain.setTargetAtTime(targetBoilGain, now, 0.04);

    // Bloom subtle harmonic hum inside the thermal sweet spot
    v.sweetGain.gain.setTargetAtTime(inSweetSpot ? 0.068 : 0.0001, now, 0.035);

    // Continuous organic bubbling water pops while submerged
    v.bubbleTimer -= dt;
    if (v.bubbleTimer <= 0) {
      this.playBubblePopAt(now + 0.004, t);
      v.bubbleTimer = 0.055 + (1 - t) * 0.075 + Math.random() * 0.035;
    }
  }

  /** Crisp, delicate crystalline shimmer ping the instant the cooling needle enters the sweet spot */
  playSweetSpotEnterCue(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const cfg = METALS[this.activeMetal];
    const baseHz = (cfg.scaleHz[4] || 440) * 3.0;
    this.playCrystalChime(now, baseHz, 0.13, 0.28);
    this.playCrystalChime(now + 0.032, baseHz * 1.498, 0.09, 0.24);
  }

  /** Cleanly fades out the active quench loop and plays a crisp withdrawal steam-puff tail */
  stopQuenchLoop(withSteamPuff = true): void {
    const v = this.activeQuenchVoice;
    this.activeQuenchVoice = null;
    if (!v || !this.ctx) return;

    const now = this.ctx.currentTime;
    try {
      v.hissGain.gain.cancelScheduledValues(now);
      v.hissGain.gain.setTargetAtTime(0.0001, now, 0.035);
      v.boilGain.gain.cancelScheduledValues(now);
      v.boilGain.gain.setTargetAtTime(0.0001, now, 0.03);
      v.sweetGain.gain.cancelScheduledValues(now);
      v.sweetGain.gain.setTargetAtTime(0.0001, now, 0.025);

      const stopAt = now + 0.16;
      v.hissSrc.stop(stopAt);
      v.boilSrc.stop(stopAt);
      v.sweetOsc.stop(stopAt);
    } catch {
      // Ignore already-stopped nodes
    }

    if (withSteamPuff && this.sfxGain && this.noiseBuffer && !this.muted) {
      const puff = this.ctx.createBufferSource();
      puff.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3200, now);
      hp.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
      hp.Q.value = 1.1;
      const pg = this.ctx.createGain();
      pg.gain.setValueAtTime(0.14, now);
      pg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      puff.connect(hp);
      hp.connect(pg);
      pg.connect(this.sfxGain);
      puff.start(now);
      puff.stop(now + 0.26);
    }
  }

  /** Warm brass & anvil-bell fanfare when a Traveling Master Artisan arrives at the workshop */
  playVisitorArrival(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(f * 2.0, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15 / (idx * 0.14 + 1), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(g);
      overtone.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.66);
      overtone.stop(t + 0.66);
    });
  }

  /** Crisp tempered steel ring when a quench hold succeeds */
  playQuenchComplete(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const cfg = METALS[this.activeMetal];
    const freqs = [cfg.scaleHz[4] * 3, cfg.scaleHz[7] * 4];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      g.gain.setValueAtTime(0.18 / (idx + 1), now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.68);
    });
  }

  /** Crystalline-ember stylus sizzle when etching runes onto a blade */
  playRuneEtch(uPos = 0.5): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastEtchSoundTime < 0.055) return;
    this.lastEtchSoundTime = now;

    // Fine incandescent chisel rasp
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400 + uPos * 2200, now);
    bp.Q.value = 6.5;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.16, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.08);

    // Subtle resonant rune chime
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    const pitch = 780 + uPos * 640;
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.12, now + 0.09);
    og.gain.setValueAtTime(0.08, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Shimmering harmonic chord when saving/applying a rune pattern */
  playRuneComplete(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  /** Warm leather bellows air whoosh when Bellows Apprentice stokes the forge */
  playBellowsPump(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.setValueAtTime(260, now);
    lp.frequency.exponentialRampToValueAtTime(720, now + 0.18);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.42);
    lp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.46);
  }

  /** Warm coin/anvil chime when hiring an apprentice */
  playApprenticeHire(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 880, 1174.66].forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  /** Dramatic blade shatter crash */
  playShatter(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1500;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.50, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.6);

    const freqs = [1420, 1980, 2650, 3190, 4120, 980];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.032;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + 0.28);
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  }

  /** Triumphant tempered blade fanfare */
  playCompleteFanfare(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const cfg = METALS[this.activeMetal];
    const chord = [cfg.scaleHz[0] * 2, cfg.scaleHz[2] * 2, cfg.scaleHz[4] * 2, cfg.scaleHz[7] * 2];
    chord.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.20, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  /** Ethereal shimmer + airy whoosh when a Mythical Forge Spirit manifests */
  playSpiritManifest(buff: 'double_accuracy' | 'instant_cool'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes =
      buff === 'double_accuracy'
        ? [587.33, 880.0, 1174.66, 1760.0]
        : [523.25, 783.99, 1046.5, 1567.98];

    // Ethereal crystalline bell rise
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.02, t + 0.55);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14 / (idx * 0.25 + 1), t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.76);
    });

    // Soft spectral wind whoosh
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(buff === 'double_accuracy' ? 900 : 1400, now);
      bp.frequency.exponentialRampToValueAtTime(buff === 'double_accuracy' ? 2800 : 3800, now + 0.45);
      bp.Q.value = 2.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.55);
    }
  }

  /** Radiant crystalline chord + whoosh when channeling a Mythical Forge Spirit */
  playSpiritChannel(buff: 'double_accuracy' | 'instant_cool'): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chord =
      buff === 'double_accuracy'
        ? [440, 659.25, 880, 1108.73, 1318.51, 1760]
        : [392, 587.33, 783.99, 987.77, 1174.66, 1567.98];

    chord.forEach((f, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + i * 0.042;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(f * 2.0, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.15 / (i * 0.2 + 1), t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc.connect(g);
      overtone.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.9);
      overtone.stop(t + 0.9);
    });

    // Cool steam/aether rush for instant cooling, or warm solar flare whoosh for accuracy
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(buff === 'instant_cool' ? 4200 : 1800, now);
      bp.frequency.exponentialRampToValueAtTime(buff === 'instant_cool' ? 1100 : 4400, now + 0.55);
      bp.Q.value = buff === 'instant_cool' ? 1.4 : 2.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.26, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.65);
    }
  }

  /**
   * Joyous Apprentice Workshop Celebration:
   * Synthesized rhythmic hammer-clink applause on anvils + warm cheering crowd swell!
   */
  playAnvilCheer(apprenticeCount: number, isMajorVictory: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const count = Math.max(1, Math.min(4, apprenticeCount));

    // Rhythmic anvil-clink applause cadence: two bursts of bright staggered hammer clinks
    const clinkOffsets = isMajorVictory
      ? [0.06, 0.17, 0.28, 0.42, 0.53, 0.64, 0.78, 0.92, 1.05, 1.20]
      : [0.08, 0.21, 0.34, 0.52, 0.66, 0.82];
    const basePitches = [1320, 1568, 1760, 2093];

    clinkOffsets.forEach((offset, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + offset + (Math.random() - 0.5) * 0.018;
      const pitch = basePitches[i % count] * (0.96 + Math.random() * 0.08);
      const isAccent = i % 3 === 2 || i === clinkOffsets.length - 1;

      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(pitch * 2.756, t);

      const amp = (isAccent ? 0.18 : 0.11) * (0.85 + count * 0.08);
      g.gain.setValueAtTime(amp, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (isAccent ? 0.34 : 0.18));

      osc.connect(g);
      overtone.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.38);
      overtone.stop(t + 0.38);
    });

    // Warm celebratory vocal-formant cheer swell (bandpassed air + triumphant triad)
    if (this.noiseBuffer) {
      const cheerDur = isMajorVictory ? 1.35 : 0.92;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f1 = this.ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(720, now + 0.05);
      f1.frequency.linearRampToValueAtTime(1180, now + cheerDur * 0.45);
      f1.frequency.linearRampToValueAtTime(860, now + cheerDur);
      f1.Q.value = 3.6;
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.001, now + 0.05);
      cg.gain.linearRampToValueAtTime(0.14 + count * 0.03, now + 0.24);
      cg.gain.exponentialRampToValueAtTime(0.001, now + cheerDur);
      src.connect(f1);
      f1.connect(cg);
      cg.connect(this.sfxGain);
      src.start(now + 0.05);
      src.stop(now + cheerDur + 0.04);
    }
  }

  /** Rich guild seal chime when unlocking a Guild Upgrade Tree perk */
  playUpgradeUnlock(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = now + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /** Subtle crisp metallic UI click */
  playUiClick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.045);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Shimmering descending-then-rising starlight chime when a Midnight Meteor Shower begins */
  playMeteorShowerChime(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [1318.5, 1174.66, 987.77, 1479.98, 1975.53];
    freqs.forEach((f, idx) => {
      this.playCrystalChime(now + idx * 0.09, f, 0.13, 0.55);
    });
    this.playCelestialPad(now, 329.63, 1.4, 0.09);
  }

  /** Sparkling cosmic chord when harvesting Celestial Meteorite Ore */
  playMeteorHarvest(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 830.61, 987.77, 1318.5, 1661.22];
    notes.forEach((f, i) => {
      this.playCrystalChime(now + i * 0.055, f, 0.15, 0.42);
    });
  }

  /** Gleaming crystalline harmonic ring + crisp steam-pop on Perfect Thermal Sweet-Spot Quench */
  playPerfectQuench(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Crisp pressurized steam-pop transient on blade withdrawal
    if (this.noiseBuffer) {
      const popNoise = this.ctx.createBufferSource();
      popNoise.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(5200, now);
      bp.frequency.exponentialRampToValueAtTime(1900, now + 0.18);
      bp.Q.value = 1.6;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.34, now + 0.012);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      popNoise.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      popNoise.start(now);
      popNoise.stop(now + 0.26);
    }

    // Tactile resonant pop thump (gives the steam-pop physical weight)
    const popOsc = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(280, now);
    popOsc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    popOsc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    popGain.gain.setValueAtTime(0.001, now);
    popGain.gain.linearRampToValueAtTime(0.22, now + 0.008);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    popOsc.connect(popGain);
    popGain.connect(this.sfxGain);
    popOsc.start(now);
    popOsc.stop(now + 0.18);

    // 2. Tempered steel fundamental ring + gleaming harmonic chime cascade (5th, octave, major 9th)
    this.playQuenchComplete();
    const cfg = METALS[this.activeMetal];
    const root = (cfg.scaleHz[0] || 293.66) * 2.0;
    const chimeNotes = [root * 1.5, root * 2.0, root * 2.5, root * 3.0, root * 4.0];
    chimeNotes.forEach((f, i) => {
      this.playCrystalChime(now + 0.025 + i * 0.038, f, 0.15 / (1 + i * 0.14), 0.62);
    });
  }

  /** Sharp steam burst hiss on Too-Hot Quench */
  playBrittleQuench(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playQuenchSizzle(0.45, 1.0);
    this.playAnvilTick(now, 420, 0.18);
  }

  /** Muted low thud on Too-Cold Quench */
  playDullQuench(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    this.playWarDrum(now, 0.48, 110, 48);
  }

  /** Warm brass-plaque chord when a Master Artisan signs the Guestbook */
  playGuestbookSign(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      this.playPluck(now + i * 0.065, f, 0.15, 0.42, 'triangle');
    });
  }

  /** Shimmering Lydian starlight harp & nebula pad when a Celestial Forge Spirit manifests */
  playCelestialSpiritManifest(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // E Lydian cosmic ascending chime cascade (E5, G#5, B5, D#6, F#6, B6)
    const freqs = [659.25, 830.61, 987.77, 1244.51, 1479.98, 1975.53];
    freqs.forEach((f, idx) => {
      this.playCrystalChime(now + idx * 0.075, f, 0.14 / (1 + idx * 0.12), 0.72);
    });
    this.playCelestialPad(now, 329.63, 1.55, 0.1);
    this.playCelestialPad(now + 0.08, 493.88, 1.45, 0.08);
  }

  /** Grand cosmic starlight burst chord + cascading chimes + astral whoosh when channeling a Celestial Forge Spirit */
  playCelestialStarlightBurst(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Deep cosmic sub-swell anchoring the starlight wave
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(164.81, now);
    sub.frequency.exponentialRampToValueAtTime(82.41, now + 0.95);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.06);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
    sub.connect(subGain);
    subGain.connect(this.sfxGain);
    sub.start(now);
    sub.stop(now + 1.2);

    // Lush nebula choir pads (E4 + B4 + F#5)
    this.playCelestialPad(now, 329.63, 1.7, 0.12);
    this.playCelestialPad(now + 0.04, 493.88, 1.65, 0.1);
    this.playCelestialPad(now + 0.09, 739.99, 1.55, 0.085);

    // Cascading starlight crystalline shimmer
    const sparkle = [659.25, 830.61, 987.77, 1318.51, 1479.98, 1975.53, 2489.02, 2959.96];
    sparkle.forEach((f, i) => {
      this.playCrystalChime(now + i * 0.048, f, 0.16 / (1 + i * 0.14), 0.78);
    });

    // Astral starlight sweep whoosh
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950, now);
      bp.frequency.exponentialRampToValueAtTime(5200, now + 0.65);
      bp.Q.value = 2.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.1);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.88);
    }
  }

  /** Elemental harmonic infusion chord + arcane shimmer when imbuing a Mythic Rune Enchantment */
  playMythicEnchant(elementPitchMult = 1.0): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const root = 261.63 * elementPitchMult;
    const chord = [root, root * 1.25, root * 1.5, root * 2.0, root * 2.5, root * 3.0];
    chord.forEach((f, idx) => {
      this.playCrystalChime(now + idx * 0.052, f, 0.16 / (1 + idx * 0.1), 0.75);
    });
    this.playCelestialPad(now, root * 0.5, 1.35, 0.11);
    this.playCelestialPad(now + 0.05, root * 0.75, 1.25, 0.08);
  }

  /** Regal velvet-hall resonance chime when entering or mounting a blade in the Heirloom Gallery */
  playGalleryEnter(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 440.0, 554.37, 659.25];
    notes.forEach((f, idx) => {
      this.playPluck(now + idx * 0.07, f, 0.13, 0.65, 'triangle');
    });
  }

  /** Lively tournament crowd cheer swell + rhythmic anvil-clink applause */
  playCrowdCheer(intensity = 0.75): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0.25, Math.min(1.0, intensity));

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(720 + clamped * 450, now);
      bp.frequency.exponentialRampToValueAtTime(1450 + clamped * 520, now + 0.42);
      bp.frequency.exponentialRampToValueAtTime(640, now + 1.35);
      bp.Q.value = 1.15;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18 * clamped, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 1.45);
    }

    const clinks = Math.round(3 + clamped * 4);
    for (let i = 0; i < clinks; i++) {
      const t = now + 0.08 + i * 0.11 + (i % 2) * 0.03;
      this.playCrystalChime(t, 920 + (i % 3) * 240, 0.07 * clamped, 0.18);
    }
  }

  /** Grand brass-and-anvil tournament championship fanfare */
  playTournamentFanfare(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const fanfare = [392.0, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      const t = now + i * 0.095;
      this.playPluck(t, f, 0.18, 0.72, 'sawtooth');
      this.playCrystalChime(t + 0.02, f * 2, 0.12, 0.55);
    });
    this.playCrowdCheer(1.0);
  }
}
