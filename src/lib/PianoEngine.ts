import {
  INSTRUMENT_ANCHORS,
  instrumentSampleUrls,
  type InstrumentAnchor,
} from '../assets/pianoSamples';
import {
  KEY_BY_ID,
  getChordKeys,
  type KeyId,
  type RhythmPreset,
  type SongSpec,
  type TimbreId,
} from '../worlds/music/songs';

const MAX_VOICES = 20;
const GLISSANDO_DEBOUNCE_MS = 45;
const ARPEGGIO_STEP_MS = 285; // ~105 BPM eighth-note grid: 4-step half-bar = 1.14s, 8-step full bar = 2.28s

interface PatternStep {
  /** Empty array = rest (let previous notes ring cleanly to shape the groove) */
  keys: readonly KeyId[];
  /** Velocity / loudness accent (Beat 1 strong, weak eighths soft) */
  gain: number;
  /** Gentle upward arpeggiated roll for resonant transition chords (e.g. 1-beat chord) */
  roll?: boolean;
}

interface ArpeggioRunner {
  sessionId: number;
  triggerKeyId: KeyId;
  timbre: TimbreId;
  held: boolean;
  stepIndex: number;
  stepMs: number;
  barSteps: number;
  timerId: number | null;
  steps: readonly PatternStep[];
  drumSteps?: readonly (readonly DrumHitEvent[])[];
  leadNotes?: readonly (KeyId | null)[];
}

interface TimbrePlaybackProfile {
  gain: number;
  attackSec: number;
  minSustainSec: number;
  releaseFadeSec: number;
  maxHoldSec: number;
  /** Gentle reverb send level for concert warmth */
  reverbSend: number;
  /** Pluck instruments ring naturally on short taps instead of cutting off abruptly */
  ringOnRelease: boolean;
  /** Strum delay between chord tones in seconds (e.g. guitar/ukulele down-strum) */
  chordStrumSec: number;
  /** Subtle delayed vibrato for bowed strings (cents) */
  vibratoCents?: number;
  vibratoHz?: number;
  vibratoDelaySec?: number;
}

const TIMBRE_PROFILES: Readonly<Record<TimbreId, TimbrePlaybackProfile>> = {
  piano: {
    gain: 0.78,
    attackSec: 0.005,
    minSustainSec: 0.6,
    releaseFadeSec: 0.85,
    maxHoldSec: 3.6,
    reverbSend: 0.34,
    ringOnRelease: false,
    chordStrumSec: 0.007,
  },
  violin: {
    gain: 0.84,
    attackSec: 0.075,
    minSustainSec: 0.42,
    releaseFadeSec: 0.34,
    maxHoldSec: 1.95,
    reverbSend: 0.34,
    ringOnRelease: false,
    chordStrumSec: 0.01,
    vibratoCents: 7,
    vibratoHz: 5.2,
    vibratoDelaySec: 0.14,
  },
  guitar: {
    gain: 0.82,
    attackSec: 0.004,
    minSustainSec: 0.62,
    releaseFadeSec: 0.65,
    maxHoldSec: 3.0,
    reverbSend: 0.36,
    ringOnRelease: true,
    chordStrumSec: 0.0095,
  },
  ukulele: {
    gain: 0.92,
    attackSec: 0.004,
    minSustainSec: 0.35,
    releaseFadeSec: 0.34,
    maxHoldSec: 1.35,
    reverbSend: 0.18,
    ringOnRelease: true,
    chordStrumSec: 0.007,
  },
};

interface TimbreBusChain {
  input: AudioNode;
  nodes: AudioNode[];
}

interface ActiveVoice {
  id: number;
  /** Root trigger key (used for noteOff matching in both single-note and chord mode) */
  triggerKeyId: KeyId;
  keyId: KeyId;
  /** Actual sounding MIDI pitch (includes octave shift on bass roots) */
  effectiveMidi: number;
  timbre: TimbreId;
  /** True when spawned as the right-hand vocal/lead line in chord mode */
  isLead?: boolean;
  /** True when spawned as the chord root/bass anchor in chord mode */
  isBass?: boolean;
  startedAt: number;
  releasedAt: number | null;
  stop: (fadeSec?: number) => void;
  release: () => void;
}

export interface DemoCallbacks {
  onNoteOn: (key: KeyId) => void;
  onNoteOff: (key: KeyId) => void;
  onComplete: () => void;
}

export type DrumPiece = 'kick' | 'snare' | 'shaker' | 'chime';

export interface DrumHitEvent {
  piece: DrumPiece;
  velocity: number;
}

export interface AccompanimentProgress {
  rootKey: KeyId;
  /** 0-based step within the bar (0..barSteps-1) */
  stepIndex: number;
  /** Total eighth-note steps in the bar (2, 4, 6, or 8) */
  barSteps: number;
  /** 1-based current beat number (1..totalBeats) */
  currentBeat: number;
  /** Total beats in this chord bar (1, 2, 3, or 4) */
  totalBeats: number;
  /** True on the last eighth-note step of the bar — cueing the child to press the next chord */
  isLastStep: boolean;
}

export interface PianoEngineOptions {
  /** Single-flight recovery / unlock helper (handles wedged iOS 'interrupted' contexts) */
  ensureRunning?: () => Promise<AudioContext | null>;
  /** Monotonic epoch bumped on iPad rotation or post-FaceTime recovery to rebuild DSP nodes */
  getBusEpoch?: () => number;
}

export class PianoEngine {
  private readonly getContext: () => AudioContext | null;
  private readonly ensureRunningFn?: () => Promise<AudioContext | null>;
  private readonly getBusEpochFn?: () => number;
  private busContext: AudioContext | null = null;
  private busEpoch = -1;
  private sampleContext: AudioContext | null = null;
  private disposed = false;
  private masterGain: GainNode | null = null;
  private drumBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;
  private timbreBuses: Partial<Record<TimbreId, TimbreBusChain>> = {};

  /** Context-independent compressed MP3 bytes so a recreated AudioContext decodes in ~2ms offline */
  private readonly rawSampleBytes: Record<TimbreId, Map<string, ArrayBuffer>> = {
    piano: new Map(),
    violin: new Map(),
    guitar: new Map(),
    ukulele: new Map(),
  };
  private readonly decodedSamples: Record<TimbreId, Map<string, AudioBuffer>> = {
    piano: new Map(),
    violin: new Map(),
    guitar: new Map(),
    ukulele: new Map(),
  };
  private readonly preloadPromises: Partial<Record<TimbreId, Promise<void>>> = {};
  private resumePromise: Promise<AudioContext | null> | null = null;
  private resumePromiseCtx: AudioContext | null = null;

  private readonly voices: ActiveVoice[] = [];
  private readonly lastTriggerMs = new Map<KeyId, number>();
  private nextVoiceId = 1;
  private enabled = true;

  private demoSessionId = 0;
  private readonly demoTimers = new Set<number>();
  private arpeggioSessionId = 0;
  private activeArpeggio: ArpeggioRunner | null = null;
  private accompanimentListener: ((progress: AccompanimentProgress | null) => void) | null = null;
  private drumHitListener: ((event: DrumHitEvent) => void) | null = null;
  private drumNoiseBuffer: AudioBuffer | null = null;
  private drumNoiseContext: AudioContext | null = null;
  private lastMelodyDrumMs = -1000;

  constructor(getContext: () => AudioContext | null, options?: PianoEngineOptions) {
    this.getContext = getContext;
    this.ensureRunningFn = options?.ensureRunning;
    this.getBusEpochFn = options?.getBusEpoch;
  }

  setAccompanimentListener(
    listener: ((progress: AccompanimentProgress | null) => void) | null,
  ): void {
    this.accompanimentListener = listener;
  }

  setDrumHitListener(listener: ((event: DrumHitEvent) => void) | null): void {
    this.drumHitListener = listener;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopDemo();
      this.stopAll(0.03);
    }
  }

  /**
   * Builds a genuinely warm stereo wooden-hall impulse response (~2.0s) with audible,
   * in-phase asymmetric early reflections (12-67 ms) for room intimacy + a silkily damped
   * diffuse tail (strong low-mid warmth, progressive HF roll-off) so piano and guitar bloom
   * ("润") without brightness glare or mud.
   */
  private createWarmHallImpulse(ctx: AudioContext): AudioBuffer {
    const durationSec = 2.0;
    const sr = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sr * durationSec));
    const buffer = ctx.createBuffer(2, length, sr);

    // Asymmetric left/right early reflection taps (delayMs, gain) for natural stereo room width
    const earlyTaps: readonly (readonly [number, number])[][] = [
      [
        [12, 0.48],
        [23, 0.38],
        [37, 0.3],
        [52, 0.22],
        [64, 0.16],
      ],
      [
        [15, 0.46],
        [28, 0.36],
        [41, 0.28],
        [56, 0.21],
        [67, 0.15],
      ],
    ];

    const preDelaySamples = Math.floor(sr * 0.022);
    // Short warm 3ms Hann-windowed burst per early reflection so reflections carry real acoustic
    // energy (not a single-sample impulse buried by convolver RMS normalization) and stay in phase.
    const erHalfWidth = Math.max(8, Math.floor(sr * 0.0015));

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);

      for (const [delayMs, tapGain] of earlyTaps[ch]!) {
        const center = Math.floor((delayMs / 1000) * sr);
        for (let k = -erHalfWidth; k <= erHalfWidth; k++) {
          const idx = center + k;
          if (idx >= 0 && idx < length) {
            const w = 0.5 * (1 + Math.cos((Math.PI * k) / erHalfWidth));
            data[idx] = (data[idx] ?? 0) + tapGain * w * 0.24;
          }
        }
      }

      // Diffuse warm wooden tail: cascaded 2-pole lowpass so energy stays warm (<2 kHz)
      // and gets progressively silkier as the tail decays, with gentle 60 Hz sub-bass cleanup.
      let lp1 = 0;
      let lp2 = 0;
      let hpState = 0;
      for (let i = preDelaySamples; i < length; i++) {
        const t = (i - preDelaySamples) / Math.max(1, length - preDelaySamples);
        const attack = Math.min(1, (i - preDelaySamples) / Math.max(1, sr * 0.04));
        const env = Math.pow(1 - t, 2.2) * attack;
        const white = Math.random() * 2 - 1;
        // 2-pole progressive lowpass (~2.8 kHz early -> ~900 Hz late at 44.1 kHz)
        const damp = 0.72 + t * 0.2;
        lp1 = lp1 * damp + white * (1 - damp);
        lp2 = lp2 * damp + lp1 * (1 - damp);
        // Gentle sub-bass DC blocker (~55 Hz) preserving warm 120-400 Hz room body
        hpState = hpState * 0.992 + lp2 * 0.008;
        const warm = lp2 - hpState;
        data[i] = (data[i] ?? 0) + warm * env * 0.55;
      }
    }
    return buffer;
  }

  private createTimbreBus(
    ctx: AudioContext,
    timbre: TimbreId,
    destination: AudioNode,
  ): TimbreBusChain | null {
    try {
      if (timbre === 'piano') {
        const body = ctx.createBiquadFilter();
        body.type = 'peaking';
        body.frequency.value = 240;
        body.Q.value = 0.85;
        body.gain.value = 1.6;

        const soften = ctx.createBiquadFilter();
        soften.type = 'highshelf';
        soften.frequency.value = 3400;
        soften.gain.value = -1.2;

        body.connect(soften);
        soften.connect(destination);
        return { input: body, nodes: [body, soften] };
      }

      if (timbre === 'guitar') {
        const woodBody = ctx.createBiquadFilter();
        woodBody.type = 'peaking';
        woodBody.frequency.value = 170;
        woodBody.Q.value = 1.0;
        woodBody.gain.value = 1.5;

        const biteTame = ctx.createBiquadFilter();
        biteTame.type = 'peaking';
        biteTame.frequency.value = 2850;
        biteTame.Q.value = 1.3;
        biteTame.gain.value = -1.6;

        const air = ctx.createBiquadFilter();
        air.type = 'highshelf';
        air.frequency.value = 5000;
        air.gain.value = 0.5;

        woodBody.connect(biteTame);
        biteTame.connect(air);
        air.connect(destination);
        return { input: woodBody, nodes: [woodBody, biteTame, air] };
      }
    } catch {
      return null;
    }
    return null;
  }

  private clearTimbreBuses(): void {
    for (const bus of Object.values(this.timbreBuses)) {
      if (!bus) continue;
      for (const node of bus.nodes) {
        try {
          node.disconnect();
        } catch {
          /* ignore */
        }
      }
    }
    this.timbreBuses = {};
  }

  private getTimbreDestination(
    ctx: AudioContext,
    timbre: TimbreId,
    masterGain: AudioNode,
  ): AudioNode {
    const existing = this.timbreBuses[timbre];
    if (existing) return existing.input;
    const created = this.createTimbreBus(ctx, timbre, masterGain);
    if (created) {
      this.timbreBuses[timbre] = created;
      return created.input;
    }
    return masterGain;
  }

  private syncSampleContext(ctx: AudioContext): void {
    if (this.sampleContext && this.sampleContext !== ctx) {
      this.decodedSamples.piano.clear();
      this.decodedSamples.violin.clear();
      this.decodedSamples.guitar.clear();
      this.decodedSamples.ukulele.clear();
      delete this.preloadPromises.piano;
      delete this.preloadPromises.violin;
      delete this.preloadPromises.guitar;
      delete this.preloadPromises.ukulele;
    }
    this.sampleContext = ctx;
  }

  private resumeContextOnce(ctx: AudioContext): Promise<AudioContext | null> {
    if (this.ensureRunningFn) {
      return this.ensureRunningFn();
    }
    if (this.resumePromise && this.resumePromiseCtx === ctx) {
      return this.resumePromise;
    }
    const job = ctx.resume().then(
      () => {
        if (this.resumePromise === job) {
          this.resumePromise = null;
          this.resumePromiseCtx = null;
        }
        const latest = this.getContext() ?? ctx;
        return (latest.state as string) === 'closed' ? null : latest;
      },
      () => {
        if (this.resumePromise === job) {
          this.resumePromise = null;
          this.resumePromiseCtx = null;
        }
        return null;
      },
    );
    this.resumePromise = job;
    this.resumePromiseCtx = ctx;
    return job;
  }

  /** Force a clean rebuild of Master / Compressor / Limiter / Convolver on the next note or immediately */
  refreshBus(): void {
    if (this.disposed) return;
    this.busEpoch = -1;
    const ctx = this.getContext();
    if (ctx && (ctx.state as string) === 'running') {
      this.ensureBus(ctx);
      if (this.decodedSamples.piano.size === 0) {
        void this.preloadSamples();
      }
    }
  }

  private ensureBus(explicitCtx?: AudioContext): {
    ctx: AudioContext;
    dryDestination: AudioNode;
    drumDestination: AudioNode;
    reverbInput: AudioNode | null;
  } | null {
    if (this.disposed) return null;
    const ctx = explicitCtx ?? this.getContext();
    if (!ctx || (ctx.state as string) === 'closed') return null;
    this.syncSampleContext(ctx);
    const targetEpoch = this.getBusEpochFn ? this.getBusEpochFn() : 0;
    if (
      this.busContext !== ctx ||
      this.busEpoch !== targetEpoch ||
      !this.masterGain ||
      !this.drumBus ||
      !this.compressor
    ) {
      // Stop any voices wired into the previous bus/context before tearing it down
      if (this.voices.length > 0) {
        const staleVoices = this.voices.splice(0, this.voices.length);
        for (const v of staleVoices) {
          try {
            v.stop(0.01);
          } catch {
            /* ignore */
          }
        }
      }
      this.clearTimbreBuses();
      this.reverbNode?.disconnect();
      this.reverbReturn?.disconnect();
      this.masterGain?.disconnect();
      this.drumBus?.disconnect();
      this.compressor?.disconnect();
      this.limiter?.disconnect();
      this.reverbNode = null;
      this.reverbReturn = null;
      this.drumBus = null;
      this.limiter = null;

      this.busContext = ctx;
      this.busEpoch = targetEpoch;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.78;
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3.5;
      this.compressor.attack.value = 0.006;
      this.compressor.release.value = 0.18;

      this.limiter = ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -1.5;
      this.limiter.knee.value = 2;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.001;
      this.limiter.release.value = 0.08;

      // Dedicated percussion bus routed directly into the final brickwall limiter
      // so lush piano/guitar chords never compress or duck drum transients!
      this.drumBus = ctx.createGain();
      this.drumBus.gain.value = 1.08;
      this.drumBus.connect(this.limiter);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.limiter);
      this.limiter.connect(ctx.destination);

      try {
        this.reverbNode = ctx.createConvolver();
        this.reverbNode.buffer = this.createWarmHallImpulse(ctx);
        this.reverbReturn = ctx.createGain();
        this.reverbReturn.gain.value = 0.82;
        this.reverbNode.connect(this.reverbReturn);
        this.reverbReturn.connect(this.masterGain);
      } catch {
        this.reverbNode = null;
        this.reverbReturn = null;
      }
    }
    return {
      ctx,
      dryDestination: this.masterGain,
      drumDestination: this.drumBus,
      reverbInput: this.reverbNode,
    };
  }

  preloadTimbre(timbre: TimbreId): Promise<void> {
    if (this.disposed) return Promise.resolve();
    const ctx = this.getContext();
    if (!ctx || (ctx.state as string) === 'closed') return Promise.resolve();
    this.syncSampleContext(ctx);

    const existing = this.preloadPromises[timbre];
    if (existing) return existing;

    const anchors = INSTRUMENT_ANCHORS[timbre];
    const urls = instrumentSampleUrls[timbre];
    const cache = this.decodedSamples[timbre];
    const byteCache = this.rawSampleBytes[timbre];

    const promise = Promise.allSettled(
      anchors.map(async ({ name }) => {
        if (cache.has(name)) return;
        const url = urls[name];
        if (!url) return;
        try {
          let bytes = byteCache.get(name);
          if (!bytes) {
            const response = await fetch(url);
            if (!response.ok) return;
            bytes = await response.arrayBuffer();
            byteCache.set(name, bytes);
          }
          // Slice a fresh copy so `rawSampleBytes` stays intact across AudioContext recreations
          // even when WebKit's `decodeAudioData` detaches the passed-in ArrayBuffer!
          const buffer = await ctx.decodeAudioData(bytes.slice(0));
          if (this.sampleContext === ctx && !this.disposed) {
            cache.set(name, buffer);
          }
        } catch {
          // Transparent fallback to expressive synth if a sample fails to decode
        }
      }),
    ).then(() => {
      if (cache.size === 0 && this.preloadPromises[timbre] === promise) {
        delete this.preloadPromises[timbre];
      }
    });

    this.preloadPromises[timbre] = promise;
    return promise;
  }

  preloadSamples(): Promise<void> {
    return Promise.all([
      this.preloadTimbre('piano'),
      this.preloadTimbre('violin'),
      this.preloadTimbre('guitar'),
      this.preloadTimbre('ukulele'),
    ]).then(() => {});
  }

  getDecodedSampleCount(timbre?: TimbreId): number {
    if (timbre) return this.decodedSamples[timbre].size;
    return (
      this.decodedSamples.piano.size +
      this.decodedSamples.violin.size +
      this.decodedSamples.guitar.size +
      this.decodedSamples.ukulele.size
    );
  }

  private pickNearestSample(
    timbre: TimbreId,
    midi: number,
  ): { buffer: AudioBuffer; playbackRate: number } | null {
    const cache = this.decodedSamples[timbre];
    const anchors: readonly InstrumentAnchor[] = INSTRUMENT_ANCHORS[timbre];
    let best: { name: string; midi: number; dist: number } | null = null;
    for (const anchor of anchors) {
      if (!cache.has(anchor.name)) continue;
      const dist = Math.abs(midi - anchor.midi);
      if (!best || dist < best.dist) {
        best = { name: anchor.name, midi: anchor.midi, dist };
      }
    }
    if (!best) return null;
    const buffer = cache.get(best.name)!;
    const playbackRate = Math.pow(2, (midi - best.midi) / 12);
    return { buffer, playbackRate };
  }

  private stealIfNeeded(): void {
    while (this.voices.length >= MAX_VOICES) {
      let victimIdx = this.voices.findIndex((v) => v.releasedAt !== null);
      if (victimIdx < 0) victimIdx = 0;
      const [victim] = this.voices.splice(victimIdx, 1);
      victim?.stop(0.025);
    }
  }

  private stopArpeggio(): void {
    const hadActive = this.activeArpeggio !== null;
    this.arpeggioSessionId += 1;
    if (this.activeArpeggio?.timerId != null) {
      window.clearTimeout(this.activeArpeggio.timerId);
    }
    this.activeArpeggio = null;
    if (hadActive) {
      this.accompanimentListener?.(null);
    }
  }

  /**
   * Builds a song-matched fingerpicking/arpeggio accompaniment pattern on an eighth-note grid
   * (8 steps = 4/4 full bar, 6 steps = 3/4 waltz, 4 steps = 2 beats, 2 steps = 1 beat).
   * Strong Beat 1 bass accents make it effortless for kids & parents to lock onto the sing-along pulse.
   */
  private buildAccompanimentPattern(
    rootKey: KeyId,
    timbre: TimbreId,
    preset: RhythmPreset,
    barSteps: number,
  ): { steps: PatternStep[]; stepMs: number } {
    const tones = getChordKeys(rootKey);
    const n0 = tones[0] ?? rootKey; // 5-string / bass root
    const n1 = tones[1] ?? n0; // 3-string / low-mid
    const n2 = tones[2] ?? n1; // 2-string / upper-mid
    const n3 = tones[3] ?? n2; // 1-string / bright top tone
    const rest: PatternStep = { keys: [], gain: 0 };
    const topTwo: readonly KeyId[] = [n2, n3];
    const fullChord: readonly KeyId[] = [n0, n1, n2, n3];
    const stepMs = timbre === 'violin' ? Math.round(ARPEGGIO_STEP_MS * 1.12) : ARPEGGIO_STEP_MS;

    // 1-beat transition chord (e.g. Daoxiang Intro Bar 4 & 8 G chord): warm rolled arpeggio + sustain
    if (barSteps === 2) {
      return {
        steps: [{ keys: fullChord, gain: 0.96, roll: true }, rest],
        stepMs,
      };
    }

    // === Song-Matched Arpeggio Patterns (with pronounced Beat 1 & Beat 3 accents) ===
    if (preset === 'waltz') {
      // 3/4 Waltz (生日快乐): 5 - 3 - 2 - 1 - 2 - 3 (strong beat 1, flowing 2-3)
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.08 },
        { keys: [n1], gain: 0.62 },
        { keys: [n2], gain: 0.78 },
        { keys: [n3], gain: 0.86 },
        { keys: [n2], gain: 0.68 },
        { keys: [n1], gain: 0.58 },
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    if (preset === 'bouncy') {
      // Light bouncy folk/ukulele (小手拉大手): 5 - 3 - (1+2) - 3 | 5 - 3 - (1+2) - 3
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.08 },
        { keys: [n1], gain: 0.64 },
        { keys: topTwo, gain: 0.86 },
        { keys: [n1], gain: 0.6 },
        { keys: [n0], gain: 0.92 },
        { keys: [n1], gain: 0.62 },
        { keys: topTwo, gain: 0.82 },
        { keys: [n1], gain: 0.58 },
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    if (preset === 'playful') {
      // Nursery bounce (两只老虎): Root - (mid+high) - Root - (mid+high)
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.08 },
        rest,
        { keys: [n1, n2], gain: 0.82 },
        rest,
        { keys: [n0], gain: 0.92 },
        rest,
        { keys: topTwo, gain: 0.8 },
        rest,
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    if (preset === 'march') {
      // Steady piano/hymn accompaniment (欢乐颂): Root - 3 - 5 - 3 | Top - 3 - 5 - 3
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.08 },
        { keys: [n1], gain: 0.62 },
        { keys: [n2], gain: 0.82 },
        { keys: [n1], gain: 0.6 },
        { keys: [n3], gain: 0.9 },
        { keys: [n2], gain: 0.64 },
        { keys: [n1], gain: 0.76 },
        { keys: [n2], gain: 0.58 },
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    if (preset === 'lullaby') {
      // Soft music-box lullaby (小星星 / 卡农 / 年少有为): gentle 5 - 3 - 2 - 3 with airy dynamics
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.0 },
        { keys: [n1], gain: 0.58 },
        { keys: [n2], gain: 0.74 },
        { keys: [n1], gain: 0.54 },
        { keys: [n3], gain: 0.82 },
        { keys: [n1], gain: 0.56 },
        { keys: [n2], gain: 0.7 },
        { keys: [n1], gain: 0.52 },
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    // Default 'folk' (稻香 & free play): Matches Ask's guitar tab fingerpicking:
    // Bass -> 3rd-string -> (1st+2nd double-stop) -> 3rd-string (per 2-beat chord, repeated for 4-beat bar)
    const steps: PatternStep[] = [
      { keys: [n0], gain: 1.08 }, // 1: Bass root (6/5/4 string)
      { keys: [n1], gain: 0.58 }, // 1&: 3-string
      { keys: topTwo, gain: 0.86 }, // 2: 1+2 string double-stop pinch
      { keys: [n1], gain: 0.56 }, // 2&: 3-string
      { keys: [n0], gain: 0.94 }, // 3: Bass root
      { keys: [n1], gain: 0.58 }, // 3&: 3-string
      { keys: topTwo, gain: 0.84 }, // 4: 1+2 string double-stop pinch
      { keys: [n1], gain: 0.56 }, // 4&: 3-string
    ];
    return { steps: steps.slice(0, barSteps), stepMs };
  }

  /**
   * Builds a warm unplugged wooden-kit drum pattern on the exact same eighth-note grid
   * as `buildAccompanimentPattern` so drums breathe & stop cleanly with each chord bar
   * (never running away as a relentless metronome if the child pauses).
   */
  private buildDrumPattern(preset: RhythmPreset, barSteps: number): (readonly DrumHitEvent[])[] {
    const empty: readonly DrumHitEvent[] = [];
    if (barSteps === 2) {
      return [
        [
          { piece: 'kick', velocity: 0.95 },
          { piece: 'chime', velocity: 0.78 },
        ],
        empty,
      ];
    }

    if (preset === 'waltz') {
      // 3/4 Waltz: Cajon Kick | Brush Snare | Brush Snare (6 eighth-note slots)
      const pattern: (readonly DrumHitEvent[])[] = [
        [{ piece: 'kick', velocity: 1.0 }],
        [{ piece: 'shaker', velocity: 0.58 }],
        [{ piece: 'snare', velocity: 0.88 }],
        [{ piece: 'shaker', velocity: 0.54 }],
        [{ piece: 'snare', velocity: 0.84 }],
        [{ piece: 'shaker', velocity: 0.54 }],
      ];
      return pattern.slice(0, barSteps);
    }

    if (preset === 'bouncy') {
      // Light bouncy pop/ukulele (小手拉大手): Kick+Hat - Hat - Snare+Hat - Kick | Kick+Hat - Hat - Snare+Hat - Hat
      const pattern: (readonly DrumHitEvent[])[] = [
        [
          { piece: 'kick', velocity: 1.0 },
          { piece: 'shaker', velocity: 0.64 },
        ],
        [{ piece: 'shaker', velocity: 0.66 }],
        [
          { piece: 'snare', velocity: 0.96 },
          { piece: 'shaker', velocity: 0.68 },
        ],
        [{ piece: 'kick', velocity: 0.78 }],
        [
          { piece: 'kick', velocity: 0.94 },
          { piece: 'shaker', velocity: 0.62 },
        ],
        [{ piece: 'shaker', velocity: 0.66 }],
        [
          { piece: 'snare', velocity: 0.95 },
          { piece: 'shaker', velocity: 0.68 },
        ],
        [{ piece: 'shaker', velocity: 0.7 }],
      ];
      return pattern.slice(0, barSteps);
    }

    if (preset === 'playful') {
      // Nursery bounce (两只老虎): Kick - Hat - Snare - Hat | Kick - Kick - Snare - Hat
      const pattern: (readonly DrumHitEvent[])[] = [
        [{ piece: 'kick', velocity: 1.0 }],
        [{ piece: 'shaker', velocity: 0.6 }],
        [{ piece: 'snare', velocity: 0.94 }],
        [{ piece: 'shaker', velocity: 0.6 }],
        [{ piece: 'kick', velocity: 0.92 }],
        [{ piece: 'kick', velocity: 0.74 }],
        [{ piece: 'snare', velocity: 0.96 }],
        [{ piece: 'shaker', velocity: 0.68 }],
      ];
      return pattern.slice(0, barSteps);
    }

    if (preset === 'march') {
      // Cheerful parade snare & warm kick (欢乐颂): Kick - Shaker - Snare - Snare(ghost) | Kick - Shaker - Snare - Shaker
      const pattern: (readonly DrumHitEvent[])[] = [
        [{ piece: 'kick', velocity: 1.0 }],
        [{ piece: 'shaker', velocity: 0.64 }],
        [{ piece: 'snare', velocity: 0.96 }],
        [{ piece: 'snare', velocity: 0.62 }],
        [{ piece: 'kick', velocity: 0.95 }],
        [{ piece: 'shaker', velocity: 0.64 }],
        [{ piece: 'snare', velocity: 0.98 }],
        [{ piece: 'shaker', velocity: 0.68 }],
      ];
      return pattern.slice(0, barSteps);
    }

    if (preset === 'lullaby') {
      // Warm acoustic groove (小星星 / 卡农 / 年少有为): clearly audible yet gentle
      const pattern: (readonly DrumHitEvent[])[] = [
        [{ piece: 'kick', velocity: 0.88 }],
        [{ piece: 'shaker', velocity: 0.56 }],
        [{ piece: 'snare', velocity: 0.78 }],
        [{ piece: 'shaker', velocity: 0.52 }],
        [{ piece: 'kick', velocity: 0.82 }],
        [{ piece: 'shaker', velocity: 0.56 }],
        [
          { piece: 'snare', velocity: 0.8 },
          { piece: 'chime', velocity: 0.62 },
        ],
        [{ piece: 'shaker', velocity: 0.54 }],
      ];
      return pattern.slice(0, barSteps);
    }

    // Default 'folk' (稻香 & free play): Punchy warm acoustic drum kit groove
    const pattern: (readonly DrumHitEvent[])[] = [
      [{ piece: 'kick', velocity: 1.0 }],
      [{ piece: 'shaker', velocity: 0.64 }],
      [{ piece: 'snare', velocity: 0.94 }],
      [{ piece: 'shaker', velocity: 0.6 }],
      [{ piece: 'kick', velocity: 0.92 }],
      [{ piece: 'kick', velocity: 0.76 }],
      [{ piece: 'snare', velocity: 0.96 }],
      [{ piece: 'shaker', velocity: 0.66 }],
    ];
    return pattern.slice(0, barSteps);
  }

  private getDrumNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (
      this.drumNoiseBuffer &&
      this.drumNoiseContext === ctx &&
      this.drumNoiseBuffer.sampleRate === ctx.sampleRate
    ) {
      return this.drumNoiseBuffer;
    }
    const sr = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sr * 0.45));
    const buffer = ctx.createBuffer(1, length, sr);
    const data = buffer.getChannelData(0);
    // Silky filtered pink-white blend for natural brush snare & wooden shaker
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lp = 0.62 * lp + 0.38 * white;
      data[i] = white * 0.62 + lp * 0.38;
    }
    this.drumNoiseBuffer = buffer;
    this.drumNoiseContext = ctx;
    return buffer;
  }

  /**
   * Synthesizes a punchy, speaker-friendly acoustic drum kit hit (kick, snare,
   * hi-hat/shaker, or crash chime) routed into the dedicated `drumBus` so small
   * phone/iPad speakers and laptop speakers reproduce every beat with clarity & warmth.
   */
  private playDrumVoice(
    ctx: AudioContext,
    drumDestination: AudioNode,
    reverbInput: AudioNode | null,
    piece: DrumPiece,
    velocity = 0.9,
    delaySec = 0,
  ): void {
    const start = ctx.currentTime + delaySec;
    const vel = Math.max(0.15, Math.min(1.25, velocity));

    const connectWithPanAndReverb = (
      node: AudioNode,
      panValue: number,
      reverbSend: number,
      cleanupMs: number,
      extraNodes: AudioNode[],
    ) => {
      let out: AudioNode = node;
      let panner: StereoPannerNode | null = null;
      let wet: GainNode | null = null;
      if (Math.abs(panValue) > 0.001 && typeof ctx.createStereoPanner === 'function') {
        try {
          panner = ctx.createStereoPanner();
          panner.pan.value = panValue;
          node.connect(panner);
          out = panner;
        } catch {
          panner = null;
        }
      }
      out.connect(drumDestination);
      if (reverbInput && reverbSend > 0) {
        wet = ctx.createGain();
        wet.gain.value = reverbSend;
        out.connect(wet);
        wet.connect(reverbInput);
      }
      if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
        window.setTimeout(
          () => {
            for (const n of [...extraNodes, node, panner, wet]) {
              if (!n) continue;
              try {
                n.disconnect();
              } catch {
                /* ignore */
              }
            }
          },
          Math.ceil((delaySec + cleanupMs / 1000) * 1000) + 40,
        );
      }
    };

    if (piece === 'kick') {
      // Full-bodied acoustic kick + 140-260Hz upper-bass wood harmonics + crisp beater skin tap
      // so iPad/iPhone speakers (which roll off <120Hz) still project a rich, unmistakable "咚!"
      const bodyOsc = ctx.createOscillator();
      const punchOsc = ctx.createOscillator();
      const punchGain = ctx.createGain();
      const beaterSrc = ctx.createBufferSource();
      const beaterFilter = ctx.createBiquadFilter();
      const beaterGain = ctx.createGain();
      const outGain = ctx.createGain();

      bodyOsc.type = 'sine';
      bodyOsc.frequency.setValueAtTime(168, start);
      bodyOsc.frequency.exponentialRampToValueAtTime(68, start + 0.12);

      // Triangle harmonic layer carries odd harmonics (240-480Hz) audible on tiny mobile speakers
      punchOsc.type = 'triangle';
      punchOsc.frequency.setValueAtTime(245, start);
      punchOsc.frequency.exponentialRampToValueAtTime(84, start + 0.075);
      punchGain.gain.setValueAtTime(0.56 * vel, start);
      punchGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

      // Felt beater drumhead transient (~1250Hz)
      beaterSrc.buffer = this.getDrumNoiseBuffer(ctx);
      beaterFilter.type = 'bandpass';
      beaterFilter.frequency.setValueAtTime(1250, start);
      beaterFilter.Q.value = 1.1;
      beaterGain.gain.setValueAtTime(0.0001, start);
      beaterGain.gain.linearRampToValueAtTime(0.42 * vel, start + 0.002);
      beaterGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.028);

      const peak = 0.82 * vel;
      outGain.gain.setValueAtTime(0.0001, start);
      outGain.gain.linearRampToValueAtTime(peak, start + 0.003);
      outGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      bodyOsc.connect(outGain);
      punchOsc.connect(punchGain);
      punchGain.connect(outGain);
      beaterSrc.connect(beaterFilter);
      beaterFilter.connect(beaterGain);
      beaterGain.connect(outGain);
      connectWithPanAndReverb(outGain, 0, 0.09, 250, [
        bodyOsc,
        punchOsc,
        punchGain,
        beaterSrc,
        beaterFilter,
        beaterGain,
      ]);

      bodyOsc.start(start);
      punchOsc.start(start);
      beaterSrc.start(start, 0, 0.04);
      bodyOsc.stop(start + 0.24);
      punchOsc.stop(start + 0.12);
    } else if (piece === 'snare') {
      // Crisp, lively acoustic snare: dual wood-shell tone (260Hz->165Hz) + stick attack + wide snare wires
      const shellOsc = ctx.createOscillator();
      const shellGain = ctx.createGain();
      const stickOsc = ctx.createOscillator();
      const stickGain = ctx.createGain();
      const noiseSrc = ctx.createBufferSource();
      const hpFilter = ctx.createBiquadFilter();
      const lpFilter = ctx.createBiquadFilter();
      const noiseGain = ctx.createGain();
      const mixGain = ctx.createGain();

      shellOsc.type = 'triangle';
      shellOsc.frequency.setValueAtTime(265, start);
      shellOsc.frequency.exponentialRampToValueAtTime(168, start + 0.07);
      shellGain.gain.setValueAtTime(0.0001, start);
      shellGain.gain.linearRampToValueAtTime(0.5 * vel, start + 0.002);
      shellGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.105);

      stickOsc.type = 'sine';
      stickOsc.frequency.setValueAtTime(580, start);
      stickOsc.frequency.exponentialRampToValueAtTime(220, start + 0.022);
      stickGain.gain.setValueAtTime(0.36 * vel, start);
      stickGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.026);

      // Wide passband (850Hz - 6200Hz) preserves broadband RMS energy so snare wires sound crisp & full
      noiseSrc.buffer = this.getDrumNoiseBuffer(ctx);
      hpFilter.type = 'highpass';
      hpFilter.frequency.setValueAtTime(850, start);
      lpFilter.type = 'lowpass';
      lpFilter.frequency.setValueAtTime(6200, start);

      noiseGain.gain.setValueAtTime(0.0001, start);
      noiseGain.gain.linearRampToValueAtTime(0.68 * vel, start + 0.003);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.165);

      mixGain.gain.value = 1;
      shellOsc.connect(shellGain);
      shellGain.connect(mixGain);
      stickOsc.connect(stickGain);
      stickGain.connect(mixGain);
      noiseSrc.connect(hpFilter);
      hpFilter.connect(lpFilter);
      lpFilter.connect(noiseGain);
      noiseGain.connect(mixGain);

      connectWithPanAndReverb(mixGain, -0.08, 0.22, 200, [
        shellOsc,
        shellGain,
        stickOsc,
        stickGain,
        noiseSrc,
        hpFilter,
        lpFilter,
        noiseGain,
      ]);

      shellOsc.start(start);
      stickOsc.start(start);
      shellOsc.stop(start + 0.12);
      stickOsc.stop(start + 0.03);
      noiseSrc.start(start, 0, 0.18);
    } else if (piece === 'shaker') {
      // Crisp, articulate closed hi-hat / shaker chick that cuts cleanly above chords
      const noiseSrc = ctx.createBufferSource();
      const hpFilter = ctx.createBiquadFilter();
      const lpFilter = ctx.createBiquadFilter();
      const outGain = ctx.createGain();

      noiseSrc.buffer = this.getDrumNoiseBuffer(ctx);
      hpFilter.type = 'highpass';
      hpFilter.frequency.setValueAtTime(3100, start);
      lpFilter.type = 'lowpass';
      lpFilter.frequency.setValueAtTime(9800, start);

      outGain.gain.setValueAtTime(0.0001, start);
      outGain.gain.linearRampToValueAtTime(0.42 * vel, start + 0.003);
      outGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.072);

      noiseSrc.connect(hpFilter);
      hpFilter.connect(lpFilter);
      lpFilter.connect(outGain);
      connectWithPanAndReverb(outGain, 0.14, 0.12, 100, [noiseSrc, hpFilter, lpFilter]);

      noiseSrc.start(start, 0.04, 0.09);
    } else {
      // Bright, warm brass cymbal / chime shimmer for phrase endings & celebration fills
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const shimmerSrc = ctx.createBufferSource();
      const shimmerFilter = ctx.createBiquadFilter();
      const shimmerGain = ctx.createGain();
      const outGain = ctx.createGain();

      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(1318.51, start); // E6
      oscB.frequency.setValueAtTime(1975.53, start); // B6

      shimmerSrc.buffer = this.getDrumNoiseBuffer(ctx);
      shimmerFilter.type = 'bandpass';
      shimmerFilter.frequency.setValueAtTime(5200, start);
      shimmerFilter.Q.value = 0.85;
      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.linearRampToValueAtTime(0.36 * vel, start + 0.004);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      outGain.gain.setValueAtTime(0.0001, start);
      outGain.gain.linearRampToValueAtTime(0.28 * vel, start + 0.004);
      outGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.52);

      oscA.connect(outGain);
      oscB.connect(outGain);
      shimmerSrc.connect(shimmerFilter);
      shimmerFilter.connect(shimmerGain);
      shimmerGain.connect(drumDestination);

      connectWithPanAndReverb(outGain, 0.16, 0.28, 560, [
        oscA,
        oscB,
        shimmerSrc,
        shimmerFilter,
        shimmerGain,
      ]);

      oscA.start(start);
      oscB.start(start);
      oscA.stop(start + 0.54);
      oscB.stop(start + 0.54);
      shimmerSrc.start(start, 0.06, 0.45);
    }

    if (delaySec <= 0.005) {
      this.drumHitListener?.({ piece, velocity: vel });
    } else if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
      const expectedSession = this.arpeggioSessionId;
      window.setTimeout(
        () => {
          if (!this.disposed && this.enabled && this.arpeggioSessionId === expectedSession) {
            this.drumHitListener?.({ piece, velocity: vel });
          }
        },
        Math.round(delaySec * 1000),
      );
    }
  }

  /** Plays a cheerful, unmistakable drum fill when drum mode is turned on or a song finishes */
  playCelebrationFill(): void {
    if (!this.enabled || this.disposed) return;
    const bus = this.ensureBus();
    if (!bus) return;
    const { ctx, drumDestination, reverbInput } = bus;
    this.playDrumVoice(ctx, drumDestination, reverbInput, 'kick', 0.96, 0);
    this.playDrumVoice(ctx, drumDestination, reverbInput, 'snare', 0.86, 0.11);
    this.playDrumVoice(ctx, drumDestination, reverbInput, 'snare', 0.96, 0.22);
    this.playDrumVoice(ctx, drumDestination, reverbInput, 'kick', 1.0, 0.34);
    this.playDrumVoice(ctx, drumDestination, reverbInput, 'chime', 0.95, 0.34);
  }

  private computeVoicePan(timbre: TimbreId, effectiveMidi: number, panOffset?: number): number {
    if (typeof panOffset === 'number') {
      return Math.max(-0.45, Math.min(0.45, panOffset));
    }
    if (timbre === 'piano') {
      // Natural player-perspective stereo image: low keys slightly left, high keys slightly right
      const normalized = (effectiveMidi - 60) / 14;
      return Math.max(-0.28, Math.min(0.28, normalized * 0.24));
    }
    if (timbre === 'guitar') {
      // Gentle acoustic guitar spread: bass strings subtly left, treble strings subtly right
      const normalized = (effectiveMidi - 60) / 16;
      return Math.max(-0.22, Math.min(0.22, normalized * 0.16));
    }
    return 0;
  }

  private playSingleTone(
    ctx: AudioContext,
    dryDestination: AudioNode,
    reverbInput: AudioNode | null,
    triggerKeyId: KeyId,
    noteKey: KeyId,
    timbre: TimbreId,
    delaySec = 0,
    gainScale = 1,
    toneOpts?: {
      midiShift?: number;
      lowpassHz?: number;
      detuneCents?: number;
      pan?: number;
      isLead?: boolean;
      isBass?: boolean;
    },
  ): void {
    this.stealIfNeeded();
    const spec = KEY_BY_ID[noteKey];
    const midiShift = toneOpts?.midiShift ?? 0;
    const effectiveMidi = spec.midi + midiShift;
    const effectiveFreq =
      midiShift === 0
        ? spec.freq
        : Number((440 * Math.pow(2, (effectiveMidi - 69) / 12)).toFixed(2));
    const timbreDest = this.getTimbreDestination(ctx, timbre, dryDestination);
    const voicePan = this.computeVoicePan(timbre, effectiveMidi, toneOpts?.pan);
    const sample = this.pickNearestSample(timbre, effectiveMidi);
    const voice = sample
      ? this.spawnSampledVoice(
          ctx,
          timbreDest,
          reverbInput,
          triggerKeyId,
          noteKey,
          effectiveMidi,
          timbre,
          sample.buffer,
          sample.playbackRate,
          delaySec,
          gainScale,
          toneOpts?.lowpassHz,
          toneOpts?.detuneCents,
          voicePan,
        )
      : this.spawnFallbackSynthVoice(
          ctx,
          timbreDest,
          triggerKeyId,
          noteKey,
          effectiveMidi,
          timbre,
          effectiveFreq,
          delaySec,
          gainScale,
        );
    if (toneOpts?.isLead) {
      voice.isLead = true;
    }
    if (toneOpts?.isBass) {
      voice.isBass = true;
    }
    this.voices.push(voice);
  }

  private startChordAccompaniment(
    rootKey: KeyId,
    timbre: TimbreId,
    preset: RhythmPreset,
    customStepMs?: number,
    barSteps = 8,
    leadNotes?: readonly (KeyId | null)[],
    drumEnabled = false,
  ): void {
    this.stopArpeggio();
    const bus = this.ensureBus();
    if (!bus) return;

    // Softly crossfade any previous chord so chord changes breathe into each other
    const chordCrossfadeSec = timbre === 'piano' || timbre === 'guitar' ? 0.16 : 0.08;
    for (let i = this.voices.length - 1; i >= 0; i--) {
      const existing = this.voices[i];
      if (existing) {
        this.voices.splice(i, 1);
        existing.stop(chordCrossfadeSec);
      }
    }

    const normalizedBarSteps = barSteps === 2 || barSteps === 4 || barSteps === 6 ? barSteps : 8;
    const { steps: rawSteps, stepMs } = this.buildAccompanimentPattern(
      rootKey,
      timbre,
      preset,
      normalizedBarSteps,
    );
    const rawDrumSteps = drumEnabled
      ? this.buildDrumPattern(preset, normalizedBarSteps)
      : undefined;
    // When leadNotes uses 16th-note resolution (2x accompaniment steps, e.g. 8 lead slots in a 2-beat bar),
    // interleave rests in the left-hand accompaniment and halve tick duration so right-hand 16ths flow cleanly.
    const leadSubdivision = leadNotes && leadNotes.length === normalizedBarSteps * 2 ? 2 : 1;
    const steps: PatternStep[] =
      leadSubdivision === 2 ? rawSteps.flatMap((s) => [s, { keys: [], gain: 0 }]) : rawSteps;
    const drumSteps: (readonly DrumHitEvent[])[] | undefined = rawDrumSteps
      ? leadSubdivision === 2
        ? rawDrumSteps.flatMap((hits) => [hits, []])
        : rawDrumSteps
      : undefined;
    const effectiveBarSteps = normalizedBarSteps * leadSubdivision;
    const effectiveStepMs = (customStepMs ?? stepMs) / leadSubdivision;
    const startMs = performance.now();
    const runner: ArpeggioRunner = {
      sessionId: ++this.arpeggioSessionId,
      triggerKeyId: rootKey,
      timbre,
      held: true,
      stepIndex: 0,
      stepMs: effectiveStepMs,
      barSteps: effectiveBarSteps,
      timerId: null,
      steps,
      drumSteps,
      leadNotes,
    };
    this.activeArpeggio = runner;

    const profile = TIMBRE_PROFILES[timbre];
    const hasLead = Boolean(leadNotes && leadNotes.length > 0);
    // Slightly soften left-hand accompaniment when a right-hand lead melody is layered on top
    const accompBalance = hasLead ? 0.68 : 1;
    const bassKey = getChordKeys(rootKey)[0] ?? rootKey;
    const bassMidiShift =
      (timbre === 'guitar' || timbre === 'piano') && KEY_BY_ID[bassKey].midi >= 60 ? -12 : 0;

    const tick = () => {
      if (
        !this.enabled ||
        !this.activeArpeggio ||
        this.activeArpeggio.sessionId !== runner.sessionId
      ) {
        return;
      }
      const activeBus = this.ensureBus();
      if (!activeBus) return;

      const idx = runner.stepIndex % runner.steps.length;
      const step = runner.steps[idx]!;
      const leadKey = hasLead
        ? (runner.leadNotes?.[runner.stepIndex % runner.leadNotes.length] ?? null)
        : null;
      const sustainedLeadVoice = !leadKey ? this.voices.find((v) => v.isLead) : undefined;
      const activeLeadMidi = leadKey
        ? KEY_BY_ID[leadKey].midi
        : (sustainedLeadVoice?.effectiveMidi ?? null);

      if (step.keys.length > 0) {
        const orderedKeys = step.keys;
        const polyScale = orderedKeys.length > 1 ? 1 / Math.sqrt(orderedKeys.length * 0.84) : 1;
        const rollSec = step.roll ? profile.chordStrumSec * 1.4 : 0;

        // Softly crossfade same-pitch accompaniment ringing before re-plucking (never kill a
        // sustaining vocal lead voice!), and taper previous upper violin accompaniment strokes
        // so 2-second bowed vibrato notes act like airy detaché bowing instead of piling into mud.
        const retriggerFadeSec = timbre === 'piano' || timbre === 'guitar' ? 0.085 : 0.045;
        for (let i = this.voices.length - 1; i >= 0; i--) {
          const v = this.voices[i];
          if (!v || v.isLead) continue;
          if (orderedKeys.includes(v.keyId)) {
            this.voices.splice(i, 1);
            v.stop(retriggerFadeSec);
          } else if (timbre === 'violin' && !v.isBass) {
            this.voices.splice(i, 1);
            v.stop(0.12);
          }
        }

        const strokeLowpassHz =
          step.gain >= 0.9
            ? undefined
            : timbre === 'guitar'
              ? 3600
              : timbre === 'piano'
                ? 4400
                : 4800;

        for (let k = 0; k < orderedKeys.length; k++) {
          const noteKey = orderedKeys[k]!;
          const isBassAnchor = noteKey === bassKey;
          const isShiftedBass = isBassAnchor && bassMidiShift !== 0;
          const noteEffectiveMidi = KEY_BY_ID[noteKey].midi + (isShiftedBass ? bassMidiShift : 0);
          // Voice-leading clearance: keep non-bass accompaniment tones out of a 0–2 semitone
          // clash zone around the active/sustained lead melody (prevents unison chop & 2nd rub).
          if (
            activeLeadMidi !== null &&
            !isBassAnchor &&
            Math.abs(noteEffectiveMidi - activeLeadMidi) <= 2
          ) {
            continue;
          }
          // Subtle stereo spread across chord tones on guitar so fingerpicking feels wide & lush
          const guitarSpreadPan =
            timbre === 'guitar'
              ? isShiftedBass
                ? -0.14
                : orderedKeys.length > 1
                  ? -0.16 + (k / (orderedKeys.length - 1)) * 0.34
                  : ((runner.stepIndex % 3) - 1) * 0.14
              : undefined;
          this.playSingleTone(
            activeBus.ctx,
            activeBus.dryDestination,
            activeBus.reverbInput,
            rootKey,
            noteKey,
            timbre,
            k * rollSec,
            step.gain * polyScale * accompBalance,
            {
              midiShift: isShiftedBass ? bassMidiShift : 0,
              lowpassHz: strokeLowpassHz,
              pan: guitarSpreadPan,
              isBass: isBassAnchor,
            },
          );
        }
      }

      if (leadKey) {
        // Monophonic legato lead handoff + accompaniment 2nd clearance:
        // smoothly fade the previous right-hand lead voice AND any ringing upper accompaniment
        // voice within 0–2 semitones of the new melody pitch so passing tones never rub against
        // a held chord string (while preserving the chord's bass root anchor).
        const leadMidi = KEY_BY_ID[leadKey].midi;
        const leadLegatoFadeSec = timbre === 'piano' || timbre === 'guitar' ? 0.11 : 0.065;
        for (let i = this.voices.length - 1; i >= 0; i--) {
          const v = this.voices[i];
          if (!v) continue;
          if (v.isLead) {
            this.voices.splice(i, 1);
            v.stop(v.effectiveMidi === leadMidi ? 0.024 : leadLegatoFadeSec);
          } else if (!v.isBass && Math.abs(v.effectiveMidi - leadMidi) <= 2) {
            this.voices.splice(i, 1);
            v.stop(v.effectiveMidi === leadMidi ? 0.03 : 0.085);
          }
        }
        this.playSingleTone(
          activeBus.ctx,
          activeBus.dryDestination,
          activeBus.reverbInput,
          rootKey,
          leadKey,
          timbre,
          0,
          1.06,
          { isLead: true },
        );
      }

      if (runner.drumSteps && runner.drumSteps.length > 0) {
        const drumHits = runner.drumSteps[runner.stepIndex % runner.drumSteps.length];
        if (drumHits && drumHits.length > 0) {
          for (const hit of drumHits) {
            this.playDrumVoice(
              activeBus.ctx,
              activeBus.drumDestination,
              activeBus.reverbInput,
              hit.piece,
              hit.velocity,
              0,
            );
          }
        }
      }

      const stepInBar = runner.stepIndex % runner.barSteps;
      const stepsPerBeat = 2 * leadSubdivision;
      const totalBeats = Math.max(1, Math.round(runner.barSteps / stepsPerBeat));
      const currentBeat = Math.min(totalBeats, Math.floor(stepInBar / stepsPerBeat) + 1);
      const isLastStep = stepInBar >= runner.barSteps - leadSubdivision;
      this.accompanimentListener?.({
        rootKey,
        stepIndex: stepInBar,
        barSteps: runner.barSteps,
        currentBeat,
        totalBeats,
        isLastStep,
      });

      runner.stepIndex += 1;
      const nextDelayMs = Math.max(
        1,
        Math.round(startMs + runner.stepIndex * runner.stepMs - performance.now()),
      );

      // Arranger-style one-tap completion: tapping once finishes the full bar
      // (8 steps for 4/4, 6 steps for 3/4 waltz, 4 steps for 2-beat chords).
      // Pressing any next chord immediately interrupts & crossfades onto the new root.
      if (
        !runner.held &&
        runner.stepIndex >= runner.barSteps &&
        runner.stepIndex % runner.barSteps === 0
      ) {
        const doneSession = runner.sessionId;
        runner.timerId = window.setTimeout(() => {
          if (this.activeArpeggio?.sessionId === doneSession) {
            this.activeArpeggio = null;
            this.accompanimentListener?.(null);
          }
        }, nextDelayMs);
        return;
      }

      runner.timerId = window.setTimeout(tick, nextDelayMs);
    };

    tick();
  }

  private triggerNoteOnBus(
    keyId: KeyId,
    timbre: TimbreId,
    options?: {
      fromGlissando?: boolean;
      chordMode?: boolean;
      drumEnabled?: boolean;
      melodyDrumHint?: 'accent' | 'snare' | 'pulse' | 'phraseEnd' | 'none';
      rhythmPreset?: RhythmPreset;
      arpeggioStepMs?: number;
      arpeggioSteps?: number;
      leadNotes?: readonly (KeyId | null)[];
    },
    explicitCtx?: AudioContext,
  ): void {
    if (!this.enabled || this.disposed) return;
    const bus = this.ensureBus(explicitCtx);
    if (!bus) return;
    const { ctx, dryDestination, drumDestination, reverbInput } = bus;

    // Kick off lazy preload for this timbre if not already loaded
    if (this.decodedSamples[timbre].size === 0) {
      void this.preloadTimbre(timbre);
    }

    if (options?.chordMode) {
      this.startChordAccompaniment(
        keyId,
        timbre,
        options.rhythmPreset ?? 'folk',
        options.arpeggioStepMs,
        options.arpeggioSteps ?? 8,
        options.leadNotes,
        Boolean(options.drumEnabled),
      );
      return;
    }

    // Any single-note trigger cancels an active chord accompaniment cleanly
    this.stopArpeggio();

    // Gentle damping on same-trigger overlapping voices, solo legato bow handoff on released
    // violin notes (even across leaps > 2 semitones, while preserving held two-finger double-stops),
    // and quick legato release on adjacent semitone/whole-tone melody notes for plucked/struck timbres.
    const sameKeyFadeSec = timbre === 'piano' || timbre === 'guitar' ? 0.075 : 0.03;
    const newMidi = KEY_BY_ID[keyId].midi;
    for (let i = this.voices.length - 1; i >= 0; i--) {
      const existing = this.voices[i];
      if (!existing) continue;
      if (existing.triggerKeyId === keyId || existing.keyId === keyId) {
        this.voices.splice(i, 1);
        existing.stop(sameKeyFadeSec);
      } else if (existing.releasedAt !== null) {
        if (timbre === 'violin') {
          this.voices.splice(i, 1);
          existing.stop(0.09);
        } else if (Math.abs(existing.effectiveMidi - newMidi) <= 2) {
          this.voices.splice(i, 1);
          existing.stop(0.14);
        }
      }
    }

    this.playSingleTone(ctx, dryDestination, reverbInput, keyId, keyId, timbre, 0, 1);

    // Punchy, zero-clutter single-note drum accompaniment:
    // - Never fires on glissando sweeps or wrong guided keys (`melodyDrumHint === 'none'`)
    // - Throttled to >= 150ms so rapid two-hand mashing stays warm & musical
    if (options?.drumEnabled && !options.fromGlissando && options.melodyDrumHint !== 'none') {
      const nowMs = performance.now();
      if (nowMs - this.lastMelodyDrumMs >= 150) {
        this.lastMelodyDrumMs = nowMs;
        const hint = options.melodyDrumHint;
        if (hint === 'phraseEnd') {
          this.playDrumVoice(ctx, drumDestination, reverbInput, 'kick', 0.92, 0);
          this.playDrumVoice(ctx, drumDestination, reverbInput, 'chime', 0.85, 0);
        } else if (hint === 'accent') {
          this.playDrumVoice(ctx, drumDestination, reverbInput, 'kick', 0.94, 0);
        } else if (hint === 'snare') {
          this.playDrumVoice(ctx, drumDestination, reverbInput, 'snare', 0.88, 0);
        } else if (hint === 'pulse') {
          this.playDrumVoice(ctx, drumDestination, reverbInput, 'shaker', 0.68, 0);
        } else {
          // Free play: low keys trigger punchy kick, mid keys crisp snare, high keys hi-hat
          const piece: DrumPiece = newMidi <= 60 ? 'kick' : newMidi <= 67 ? 'snare' : 'shaker';
          const vel = piece === 'kick' ? 0.94 : piece === 'snare' ? 0.88 : 0.76;
          this.playDrumVoice(ctx, drumDestination, reverbInput, piece, vel, 0);
        }
      }
    }
  }

  noteOn(
    keyId: KeyId,
    timbre: TimbreId,
    options?: {
      fromGlissando?: boolean;
      chordMode?: boolean;
      drumEnabled?: boolean;
      melodyDrumHint?: 'accent' | 'snare' | 'pulse' | 'phraseEnd' | 'none';
      rhythmPreset?: RhythmPreset;
      arpeggioStepMs?: number;
      arpeggioSteps?: number;
      leadNotes?: readonly (KeyId | null)[];
    },
  ): void {
    if (!this.enabled || this.disposed) return;
    const nowMs = performance.now();
    const prevMs = this.lastTriggerMs.get(keyId) ?? 0;
    if (options?.fromGlissando && nowMs - prevMs < GLISSANDO_DEBOUNCE_MS) {
      return;
    }
    this.lastTriggerMs.set(keyId, nowMs);

    const ctx = this.getContext();
    if (!ctx || (ctx.state as string) === 'closed') return;

    // On iOS/iPadOS Safari, HTMLAudioElement voice lines, FaceTime calls, or screen rotation
    // can leave AudioContext in 'suspended'/'interrupted' or require a bus/clock check.
    // Use single-flight resume (or AudioContextManager.ensureRunning) so we never spam
    // concurrent `.resume()` calls or build DSP nodes on a dead/wedged context!
    if ((ctx.state as string) !== 'running') {
      void this.resumeContextOnce(ctx)
        .then((readyCtx) => {
          if (!readyCtx || this.disposed || !this.enabled) return;
          this.triggerNoteOnBus(keyId, timbre, options, readyCtx);
        })
        .catch(() => {});
      return;
    }

    // If an external AudioContextManager is wired in, let it run any post-rotation /
    // post-interruption bus refresh & clock health check synchronously when already running.
    if (this.ensureRunningFn) {
      void this.ensureRunningFn().catch(() => {});
    }

    this.triggerNoteOnBus(keyId, timbre, options);
  }

  noteOff(keyId: KeyId): void {
    if (this.activeArpeggio && this.activeArpeggio.triggerKeyId === keyId) {
      // Let the current 4-note half-bar (`5323` or `1323`) finish gracefully instead of cutting mid-beat
      this.activeArpeggio.held = false;
      return;
    }
    for (const voice of this.voices) {
      if (voice.triggerKeyId === keyId && voice.releasedAt === null) {
        voice.release();
      }
    }
  }

  stopAll(fadeSec = 0.04): void {
    this.stopArpeggio();
    const active = this.voices.splice(0, this.voices.length);
    for (const voice of active) {
      voice.stop(fadeSec);
    }
  }

  playDemo(
    song: SongSpec,
    timbre: TimbreId,
    callbacks: DemoCallbacks,
    options?: { chordMode?: boolean; drumEnabled?: boolean },
  ): void {
    this.stopDemo();
    this.stopAll(0.03);
    const session = ++this.demoSessionId;
    const beatMs = (60 / song.bpm) * 1000;
    const isChordDemo = Boolean(options?.chordMode);
    const isDrumDemo = Boolean(options?.drumEnabled);
    const track = isChordDemo ? song.chords : song.notes;

    let beatCursor = 0;
    const startOffsetMs = 80;
    track.forEach((note, idx) => {
      const noteBeatStart = beatCursor;
      const startMs = startOffsetMs + Math.round(beatCursor * beatMs);
      beatCursor += note.beats;
      const endMs = startOffsetMs + Math.round(beatCursor * beatMs);
      const noteMs = Math.max(60, endMs - startMs);
      const holdMs = isChordDemo
        ? Math.max(80, Math.min(noteMs - 20, Math.round(noteMs * 0.72)))
        : Math.max(60, Math.round(noteMs * 0.85));
      const arpStepMs = beatMs / 2;
      const isDownbeat = Math.abs(noteBeatStart % 4) < 0.01;
      const isBackbeat = Math.abs((noteBeatStart % 4) - 2) < 0.01;
      const melodyDrumHint: 'accent' | 'snare' | 'pulse' | 'phraseEnd' =
        note.beats >= 2 || idx === track.length - 1
          ? 'phraseEnd'
          : isDownbeat
            ? 'accent'
            : isBackbeat
              ? 'snare'
              : 'pulse';

      const onTimer = window.setTimeout(() => {
        this.demoTimers.delete(onTimer);
        if (session !== this.demoSessionId) return;
        const barSteps = note.beats <= 1 ? 2 : note.beats <= 2 ? 4 : note.beats === 3 ? 6 : 8;
        this.noteOn(note.key, timbre, {
          chordMode: isChordDemo,
          drumEnabled: isDrumDemo,
          melodyDrumHint: isChordDemo ? undefined : melodyDrumHint,
          rhythmPreset: (isChordDemo && note.presetOverride) || song.rhythmPreset,
          arpeggioStepMs: arpStepMs,
          arpeggioSteps: barSteps,
          leadNotes: isChordDemo ? note.lead : undefined,
        });
        callbacks.onNoteOn(note.key);
      }, startMs);
      this.demoTimers.add(onTimer);

      const offTimer = window.setTimeout(() => {
        this.demoTimers.delete(offTimer);
        if (session !== this.demoSessionId) return;
        this.noteOff(note.key);
        callbacks.onNoteOff(note.key);
      }, startMs + holdMs);
      this.demoTimers.add(offTimer);
    });

    const totalEndMs = startOffsetMs + Math.round(beatCursor * beatMs);
    const doneTimer = window.setTimeout(() => {
      this.demoTimers.delete(doneTimer);
      if (session !== this.demoSessionId) return;
      this.stopArpeggio();
      callbacks.onComplete();
    }, totalEndMs + 220);
    this.demoTimers.add(doneTimer);
  }

  stopDemo(): void {
    this.demoSessionId += 1;
    for (const timer of this.demoTimers) {
      window.clearTimeout(timer);
    }
    this.demoTimers.clear();
  }

  dispose(): void {
    this.disposed = true;
    this.stopDemo();
    this.stopAll(0.02);
    this.clearTimbreBuses();
    this.reverbNode?.disconnect();
    this.reverbReturn?.disconnect();
    this.masterGain?.disconnect();
    this.drumBus?.disconnect();
    this.compressor?.disconnect();
    this.limiter?.disconnect();
    this.reverbNode = null;
    this.reverbReturn = null;
    this.masterGain = null;
    this.drumBus = null;
    this.compressor = null;
    this.limiter = null;
    this.busContext = null;
    this.sampleContext = null;
    this.drumNoiseBuffer = null;
    this.drumNoiseContext = null;
    this.drumHitListener = null;
    this.resumePromise = null;
    this.resumePromiseCtx = null;
  }

  private removeVoice(id: number): void {
    const idx = this.voices.findIndex((v) => v.id === id);
    if (idx >= 0) this.voices.splice(idx, 1);
  }

  private spawnSampledVoice(
    ctx: AudioContext,
    dryDestination: AudioNode,
    reverbInput: AudioNode | null,
    triggerKeyId: KeyId,
    keyId: KeyId,
    effectiveMidi: number,
    timbre: TimbreId,
    buffer: AudioBuffer,
    playbackRate: number,
    delaySec = 0,
    gainScale = 1,
    lowpassHz?: number,
    detuneCents = 0,
    pan = 0,
  ): ActiveVoice {
    const id = this.nextVoiceId++;
    const startAt = ctx.currentTime + delaySec;
    const profile = TIMBRE_PROFILES[timbre];

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    let toneFilter: BiquadFilterNode | null = null;
    let panner: StereoPannerNode | null = null;
    let wetSend: GainNode | null = null;
    let vibOsc: OscillatorNode | null = null;
    let vibGain: GainNode | null = null;

    source.buffer = buffer;
    source.playbackRate.value = playbackRate;
    if (detuneCents !== 0) {
      source.detune.value = detuneCents;
    }

    // Gentle delayed vibrato for expressive violin bowing
    if (profile.vibratoCents && profile.vibratoHz) {
      vibOsc = ctx.createOscillator();
      vibGain = ctx.createGain();
      vibOsc.frequency.value = profile.vibratoHz;
      const vibStart = startAt + (profile.vibratoDelaySec ?? 0.14);
      vibGain.gain.setValueAtTime(0, startAt);
      vibGain.gain.setValueAtTime(0, vibStart);
      vibGain.gain.linearRampToValueAtTime(profile.vibratoCents, vibStart + 0.28);
      vibOsc.connect(vibGain);
      vibGain.connect(source.detune);
    }

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(profile.gain * gainScale, startAt + profile.attackSec);

    if (lowpassHz && lowpassHz > 0) {
      toneFilter = ctx.createBiquadFilter();
      toneFilter.type = 'lowpass';
      toneFilter.frequency.setValueAtTime(lowpassHz, startAt);
      toneFilter.Q.value = 0.65;
      source.connect(toneFilter);
      toneFilter.connect(gain);
    } else {
      source.connect(gain);
    }

    let voiceOut: AudioNode = gain;
    if (Math.abs(pan) > 0.001 && typeof ctx.createStereoPanner === 'function') {
      try {
        panner = ctx.createStereoPanner();
        panner.pan.value = pan;
        gain.connect(panner);
        voiceOut = panner;
      } catch {
        panner = null;
        voiceOut = gain;
      }
    }

    voiceOut.connect(dryDestination);

    if (reverbInput && profile.reverbSend > 0) {
      wetSend = ctx.createGain();
      wetSend.gain.value = profile.reverbSend;
      voiceOut.connect(wetSend);
      wetSend.connect(reverbInput);
    }

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      this.removeVoice(id);
      try {
        vibOsc?.stop();
      } catch {
        /* ignore */
      }
      try {
        source.disconnect();
        toneFilter?.disconnect();
        gain.disconnect();
        panner?.disconnect();
        wetSend?.disconnect();
        vibOsc?.disconnect();
        vibGain?.disconnect();
      } catch {
        /* ignore */
      }
    };
    source.onended = cleanup;
    source.start(startAt);
    vibOsc?.start(startAt);

    const voice: ActiveVoice = {
      id,
      triggerKeyId,
      keyId,
      effectiveMidi,
      timbre,
      startedAt: startAt,
      releasedAt: null,
      release: () => {
        if (cleaned || voice.releasedAt !== null) return;
        voice.releasedAt = ctx.currentTime;
        // Plucked strings (guitar & ukulele) ring out naturally rather than muting hard on key lift
        if (profile.ringOnRelease) return;
        const releaseStart = Math.max(ctx.currentTime, startAt + profile.minSustainSec);
        gain.gain.cancelScheduledValues(releaseStart);
        gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), releaseStart);
        gain.gain.exponentialRampToValueAtTime(0.0001, releaseStart + profile.releaseFadeSec);
        try {
          source.stop(releaseStart + profile.releaseFadeSec + 0.02);
        } catch {
          cleanup();
        }
      },
      stop: (fadeSec = 0.03) => {
        if (cleaned) return;
        const nowTime = ctx.currentTime;
        if (nowTime < startAt) {
          // Voice has not started yet (e.g. a rolled chord tone): cancel silently before it sounds
          gain.gain.cancelScheduledValues(nowTime);
          gain.gain.setValueAtTime(0.0001, nowTime);
          try {
            source.stop(startAt);
          } catch {
            cleanup();
          }
          return;
        }
        gain.gain.cancelScheduledValues(nowTime);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), nowTime);
        gain.gain.linearRampToValueAtTime(0.0001, nowTime + fadeSec);
        try {
          source.stop(nowTime + fadeSec + 0.01);
        } catch {
          cleanup();
        }
      },
    };
    return voice;
  }

  private spawnFallbackSynthVoice(
    ctx: AudioContext,
    destination: AudioNode,
    triggerKeyId: KeyId,
    keyId: KeyId,
    effectiveMidi: number,
    timbre: TimbreId,
    freq: number,
    delaySec = 0,
    gainScale = 1,
  ): ActiveVoice {
    const id = this.nextVoiceId++;
    const now = ctx.currentTime + delaySec;
    const profile = TIMBRE_PROFILES[timbre];

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc2Gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (timbre === 'violin') {
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2Gain.gain.value = 0.35;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, now);
    } else if (timbre === 'ukulele') {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc2Gain.gain.value = 0.4;
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(Math.min(3400, freq * 2.4), now);
      filter.Q.value = 0.8;
    } else {
      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc2Gain.gain.value = 0.32;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(950, now + 0.7);
    }

    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 2;
    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    const peakGain = 0.42 * gainScale;
    const attackEnd = now + profile.attackSec;
    const decayEnd = now + profile.maxHoldSec;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, attackEnd);
    gain.gain.exponentialRampToValueAtTime(0.0001, decayEnd);

    const estimateGainAt = (timeSec: number): number => {
      if (timeSec <= now) return 0.0001;
      if (timeSec <= attackEnd) {
        const frac = (timeSec - now) / Math.max(0.0001, profile.attackSec);
        return Math.max(0.0001, 0.0001 + (peakGain - 0.0001) * frac);
      }
      if (timeSec >= decayEnd) return 0.0001;
      const frac = (timeSec - attackEnd) / Math.max(0.0001, decayEnd - attackEnd);
      return Math.max(0.0001, peakGain * Math.pow(0.0001 / Math.max(0.0002, peakGain), frac));
    };

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      this.removeVoice(id);
      try {
        osc1.disconnect();
        osc2.disconnect();
        osc2Gain.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        /* ignore */
      }
    };
    osc1.onended = cleanup;
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + profile.maxHoldSec + 0.05);
    osc2.stop(now + profile.maxHoldSec + 0.05);

    const voice: ActiveVoice = {
      id,
      triggerKeyId,
      keyId,
      effectiveMidi,
      timbre,
      startedAt: now,
      releasedAt: null,
      release: () => {
        if (cleaned || voice.releasedAt !== null) return;
        voice.releasedAt = ctx.currentTime;
        if (profile.ringOnRelease) return;
        const nowTime = ctx.currentTime;
        const releaseStart = Math.max(nowTime, now + profile.minSustainSec);
        const startLevel = estimateGainAt(releaseStart);
        gain.gain.cancelScheduledValues(nowTime);
        if (releaseStart > nowTime) {
          gain.gain.setValueAtTime(estimateGainAt(nowTime), nowTime);
          gain.gain.exponentialRampToValueAtTime(startLevel, releaseStart);
        } else {
          gain.gain.setValueAtTime(startLevel, nowTime);
        }
        gain.gain.exponentialRampToValueAtTime(0.0001, releaseStart + profile.releaseFadeSec);
        try {
          osc1.stop(releaseStart + profile.releaseFadeSec + 0.02);
          osc2.stop(releaseStart + profile.releaseFadeSec + 0.02);
        } catch {
          cleanup();
        }
      },
      stop: (fadeSec = 0.03) => {
        if (cleaned) return;
        const nowTime = ctx.currentTime;
        if (nowTime < now) {
          gain.gain.cancelScheduledValues(nowTime);
          gain.gain.setValueAtTime(0.0001, nowTime);
          try {
            osc1.stop(now);
            osc2.stop(now);
          } catch {
            cleanup();
          }
          return;
        }
        gain.gain.cancelScheduledValues(nowTime);
        gain.gain.setValueAtTime(estimateGainAt(nowTime), nowTime);
        gain.gain.linearRampToValueAtTime(0.0001, nowTime + fadeSec);
        try {
          osc1.stop(nowTime + fadeSec + 0.01);
          osc2.stop(nowTime + fadeSec + 0.01);
        } catch {
          cleanup();
        }
      },
    };
    return voice;
  }
}
