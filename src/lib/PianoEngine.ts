import {
  INSTRUMENT_ANCHORS,
  instrumentSampleUrls,
  type InstrumentAnchor,
} from '../assets/pianoSamples';
import {
  KEY_BY_ID,
  getChordKeys,
  type ChordStyle,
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
  /** Optional strum roll direction when multiple tones sound together */
  strumDir?: 'down' | 'up' | 'none';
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
    gain: 0.92,
    attackSec: 0.005,
    minSustainSec: 0.36,
    releaseFadeSec: 0.32,
    maxHoldSec: 2.2,
    reverbSend: 0.18,
    ringOnRelease: false,
    chordStrumSec: 0.005,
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
    gain: 0.94,
    attackSec: 0.004,
    minSustainSec: 0.45,
    releaseFadeSec: 0.42,
    maxHoldSec: 1.95,
    reverbSend: 0.24,
    ringOnRelease: true,
    chordStrumSec: 0.0085,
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

interface ActiveVoice {
  id: number;
  /** Root trigger key (used for noteOff matching in both single-note and chord mode) */
  triggerKeyId: KeyId;
  keyId: KeyId;
  timbre: TimbreId;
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

export class PianoEngine {
  private readonly getContext: () => AudioContext | null;
  private busContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbReturn: GainNode | null = null;

  private readonly decodedSamples: Record<TimbreId, Map<string, AudioBuffer>> = {
    piano: new Map(),
    violin: new Map(),
    guitar: new Map(),
    ukulele: new Map(),
  };
  private readonly preloadPromises: Partial<Record<TimbreId, Promise<void>>> = {};

  private readonly voices: ActiveVoice[] = [];
  private readonly lastTriggerMs = new Map<KeyId, number>();
  private nextVoiceId = 1;
  private enabled = true;

  private demoSessionId = 0;
  private readonly demoTimers = new Set<number>();
  private arpeggioSessionId = 0;
  private activeArpeggio: ArpeggioRunner | null = null;
  private accompanimentListener: ((progress: AccompanimentProgress | null) => void) | null = null;

  constructor(getContext: () => AudioContext | null) {
    this.getContext = getContext;
  }

  setAccompanimentListener(
    listener: ((progress: AccompanimentProgress | null) => void) | null,
  ): void {
    this.accompanimentListener = listener;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopDemo();
      this.stopAll(0.03);
    }
  }

  private createWarmHallImpulse(ctx: AudioContext): AudioBuffer {
    const durationSec = 1.05;
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const env = Math.pow(1 - t, 2.8) * (i < 600 ? i / 600 : 1);
        const white = Math.random() * 2 - 1;
        // Soft low-pass smoothing so the room tail feels warm and wooden
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env * 0.42;
      }
    }
    return buffer;
  }

  private ensureBus(): {
    ctx: AudioContext;
    dryDestination: AudioNode;
    reverbInput: AudioNode | null;
  } | null {
    const ctx = this.getContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    if (this.busContext !== ctx || !this.masterGain || !this.compressor) {
      this.busContext = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 0.88;
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 3.2;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.18;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(ctx.destination);

      try {
        this.reverbNode = ctx.createConvolver();
        this.reverbNode.buffer = this.createWarmHallImpulse(ctx);
        this.reverbReturn = ctx.createGain();
        this.reverbReturn.gain.value = 0.85;
        this.reverbNode.connect(this.reverbReturn);
        this.reverbReturn.connect(this.masterGain);
      } catch {
        this.reverbNode = null;
        this.reverbReturn = null;
      }
    }
    return { ctx, dryDestination: this.masterGain, reverbInput: this.reverbNode };
  }

  preloadTimbre(timbre: TimbreId): Promise<void> {
    const existing = this.preloadPromises[timbre];
    if (existing) return existing;
    const ctx = this.getContext();
    if (!ctx) return Promise.resolve();

    const anchors = INSTRUMENT_ANCHORS[timbre];
    const urls = instrumentSampleUrls[timbre];
    const cache = this.decodedSamples[timbre];

    const promise = Promise.allSettled(
      anchors.map(async ({ name }) => {
        if (cache.has(name)) return;
        const url = urls[name];
        if (!url) return;
        try {
          const response = await fetch(url);
          if (!response.ok) return;
          const bytes = await response.arrayBuffer();
          const buffer = await ctx.decodeAudioData(bytes);
          cache.set(name, buffer);
        } catch {
          // Transparent fallback to expressive synth if a sample fails to decode
        }
      }),
    ).then(() => {
      if (cache.size === 0) {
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
   * Builds a song-matched accompaniment pattern (either arpeggio or rhythmic strum)
   * on an eighth-note grid (8 steps = 4/4 full bar, 6 steps = 3/4 waltz, 4 steps = 2 beats, 2 steps = 1 beat).
   * Strong Beat 1 bass accents make it effortless for kids & parents to lock onto the sing-along pulse.
   */
  private buildAccompanimentPattern(
    rootKey: KeyId,
    timbre: TimbreId,
    chordStyle: ChordStyle,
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
    const upperThree: readonly KeyId[] = [n1, n2, n3];
    const fullDown: readonly KeyId[] = [n0, n1, n2, n3];
    const stepMs = timbre === 'violin' ? Math.round(ARPEGGIO_STEP_MS * 1.12) : ARPEGGIO_STEP_MS;

    if (chordStyle === 'strum') {
      // === Rhythmic Strum Patterns (Down / Up strokes + bass thump with clear Beat 1 pulse) ===
      if (preset === 'waltz') {
        // 3/4 Waltz: Boom - Chuck - Chuck (Beat 1 bass root, Beats 2 & 3 gentle upper-string brush)
        const steps: PatternStep[] = [
          { keys: [n0], gain: 1.06, strumDir: 'none' },
          rest,
          { keys: upperThree, gain: 0.72, strumDir: 'down' },
          rest,
          { keys: upperThree, gain: 0.64, strumDir: 'down' },
          rest,
        ];
        return { steps: steps.slice(0, barSteps), stepMs };
      }

      if (barSteps === 2) {
        // 1-beat chord (e.g. Daoxiang Intro Bar 4 & 8 G chord sweep): warm resonant down-strum
        return {
          steps: [{ keys: fullDown, gain: 0.96, strumDir: 'down' }, rest],
          stepMs,
        };
      }

      if (preset === 'lullaby') {
        // Gentle lullaby strum (小星星): warm Beat 1 down-strum + soft Beat 3 lift
        const steps: PatternStep[] = [
          { keys: fullDown, gain: 0.95, strumDir: 'down' },
          rest,
          rest,
          { keys: topTwo, gain: 0.56, strumDir: 'up' },
          { keys: upperThree, gain: 0.76, strumDir: 'down' },
          rest,
          rest,
          { keys: topTwo, gain: 0.54, strumDir: 'up' },
        ];
        return { steps: steps.slice(0, barSteps), stepMs };
      }

      if (preset === 'march') {
        // Steady 4-beat hymn/march strum (欢乐颂): Strong - light - Medium - light
        const steps: PatternStep[] = [
          { keys: fullDown, gain: 1.02, strumDir: 'down' },
          rest,
          { keys: upperThree, gain: 0.68, strumDir: 'down' },
          rest,
          { keys: fullDown, gain: 0.84, strumDir: 'down' },
          rest,
          { keys: upperThree, gain: 0.66, strumDir: 'down' },
          rest,
        ];
        return { steps: steps.slice(0, barSteps), stepMs };
      }

      if (preset === 'playful') {
        // Nursery-rhyme bouncy strum (两只老虎): Bass - Chuck - Bass - Chuck
        const steps: PatternStep[] = [
          { keys: [n0], gain: 1.04, strumDir: 'none' },
          rest,
          { keys: upperThree, gain: 0.78, strumDir: 'down' },
          { keys: topTwo, gain: 0.55, strumDir: 'up' },
          { keys: [n0], gain: 0.9, strumDir: 'none' },
          rest,
          { keys: upperThree, gain: 0.76, strumDir: 'down' },
          { keys: topTwo, gain: 0.54, strumDir: 'up' },
        ];
        return { steps: steps.slice(0, barSteps), stepMs };
      }

      // 'folk' (稻香 & free play) & 'bouncy' (小手拉大手):
      // Breathable acoustic folk strum `D - D U - U D U` (half-bar: `D - D U`)
      // Letting Beat 1& and Beat 3 ring naturally avoids machine-gun MIDI choppiness.
      const isBouncy = preset === 'bouncy';
      const steps: PatternStep[] = [
        { keys: fullDown, gain: isBouncy ? 1.04 : 1.0, strumDir: 'down' }, // 1: warm full down-strum
        rest, // 1&: let acoustic body ring naturally
        { keys: upperThree, gain: isBouncy ? 0.82 : 0.78, strumDir: 'down' }, // 2: mid-high down-strum
        { keys: topTwo, gain: isBouncy ? 0.6 : 0.56, strumDir: 'up' }, // 2&: silky upbeat brush
        rest, // 3: syncopated ring
        { keys: topTwo, gain: isBouncy ? 0.64 : 0.6, strumDir: 'up' }, // 3&: gentle upbeat lift
        { keys: upperThree, gain: isBouncy ? 0.84 : 0.8, strumDir: 'down' }, // 4: Beat 4 down-strum
        { keys: topTwo, gain: isBouncy ? 0.56 : 0.52, strumDir: 'up' }, // 4&: soft lead-in up-strum
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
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
        { keys: topTwo, gain: 0.86, strumDir: 'none' },
        { keys: [n1], gain: 0.6 },
        { keys: [n0], gain: 0.92 },
        { keys: [n1], gain: 0.62 },
        { keys: topTwo, gain: 0.82, strumDir: 'none' },
        { keys: [n1], gain: 0.58 },
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    if (preset === 'playful') {
      // Nursery bounce (两只老虎): Root - (mid+high) - Root - (mid+high)
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.08 },
        rest,
        { keys: [n1, n2], gain: 0.82, strumDir: 'none' },
        rest,
        { keys: [n0], gain: 0.92 },
        rest,
        { keys: topTwo, gain: 0.8, strumDir: 'none' },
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
      // Soft music-box lullaby (小星星): gentle 5 - 3 - 2 - 3 with airy dynamics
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
    if (timbre === 'piano') {
      const steps: PatternStep[] = [
        { keys: [n0], gain: 1.08 },
        { keys: [n1], gain: 0.58 },
        { keys: topTwo, gain: 0.84, strumDir: 'none' },
        { keys: [n1], gain: 0.56 },
        { keys: [n0], gain: 0.94 },
        { keys: [n1], gain: 0.58 },
        { keys: topTwo, gain: 0.82, strumDir: 'none' },
        { keys: [n1], gain: 0.56 },
      ];
      return { steps: steps.slice(0, barSteps), stepMs };
    }

    const steps: PatternStep[] = [
      { keys: [n0], gain: 1.08 }, // 1: Bass root (6/5/4 string)
      { keys: [n1], gain: 0.58 }, // 1&: 3-string
      { keys: topTwo, gain: 0.86, strumDir: 'none' }, // 2: 1+2 string double-stop pinch
      { keys: [n1], gain: 0.56 }, // 2&: 3-string
      { keys: [n0], gain: 0.94 }, // 3: Bass root
      { keys: [n1], gain: 0.58 }, // 3&: 3-string
      { keys: topTwo, gain: 0.84, strumDir: 'none' }, // 4: 1+2 string double-stop pinch
      { keys: [n1], gain: 0.56 }, // 4&: 3-string
    ];
    return { steps: steps.slice(0, barSteps), stepMs };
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
    toneOpts?: { midiShift?: number; lowpassHz?: number; detuneCents?: number },
  ): void {
    this.stealIfNeeded();
    const spec = KEY_BY_ID[noteKey];
    const midiShift = toneOpts?.midiShift ?? 0;
    const effectiveMidi = spec.midi + midiShift;
    const effectiveFreq =
      midiShift === 0
        ? spec.freq
        : Number((440 * Math.pow(2, (effectiveMidi - 69) / 12)).toFixed(2));
    const sample = this.pickNearestSample(timbre, effectiveMidi);
    const voice = sample
      ? this.spawnSampledVoice(
          ctx,
          dryDestination,
          reverbInput,
          triggerKeyId,
          noteKey,
          timbre,
          sample.buffer,
          sample.playbackRate,
          delaySec,
          gainScale,
          toneOpts?.lowpassHz,
          toneOpts?.detuneCents,
        )
      : this.spawnFallbackSynthVoice(
          ctx,
          dryDestination,
          triggerKeyId,
          noteKey,
          timbre,
          effectiveFreq,
          delaySec,
          gainScale,
        );
    this.voices.push(voice);
  }

  private startChordAccompaniment(
    rootKey: KeyId,
    timbre: TimbreId,
    chordStyle: ChordStyle,
    preset: RhythmPreset,
    customStepMs?: number,
    barSteps = 8,
    leadNotes?: readonly (KeyId | null)[],
  ): void {
    this.stopArpeggio();
    const bus = this.ensureBus();
    if (!bus) return;

    // Fade out any previous chord cleanly so chord changes never clash
    for (let i = this.voices.length - 1; i >= 0; i--) {
      const existing = this.voices[i];
      if (existing) {
        this.voices.splice(i, 1);
        existing.stop(0.05);
      }
    }

    const normalizedBarSteps = barSteps === 2 || barSteps === 4 || barSteps === 6 ? barSteps : 8;
    const { steps: rawSteps, stepMs } = this.buildAccompanimentPattern(
      rootKey,
      timbre,
      chordStyle,
      preset,
      normalizedBarSteps,
    );
    // When leadNotes uses 16th-note resolution (2x accompaniment steps, e.g. 8 lead slots in a 2-beat bar),
    // interleave rests in the left-hand accompaniment and halve tick duration so right-hand 16ths flow cleanly.
    const leadSubdivision = leadNotes && leadNotes.length === normalizedBarSteps * 2 ? 2 : 1;
    const steps: PatternStep[] =
      leadSubdivision === 2 ? rawSteps.flatMap((s) => [s, { keys: [], gain: 0 }]) : rawSteps;
    const effectiveBarSteps = normalizedBarSteps * leadSubdivision;
    const effectiveStepMs = Math.round((customStepMs ?? stepMs) / leadSubdivision);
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

      if (step.keys.length > 0) {
        const isUp = step.strumDir === 'up';
        const isStrum = step.strumDir === 'down' || isUp;
        const orderedKeys = isUp ? [...step.keys].reverse() : step.keys;
        const polyScale = orderedKeys.length > 1 ? 1 / Math.sqrt(orderedKeys.length * 0.84) : 1;
        const rollSec =
          step.strumDir === 'down'
            ? profile.chordStrumSec
            : isUp
              ? profile.chordStrumSec * 0.76
              : 0;

        // Softly crossfade same-pitch ringing before re-strumming so acoustic sustain breathes
        for (let i = this.voices.length - 1; i >= 0; i--) {
          const v = this.voices[i];
          if (v && orderedKeys.includes(v.keyId)) {
            this.voices.splice(i, 1);
            v.stop(0.045);
          }
        }

        // Velocity-to-brightness filter: strong down-strums open up, soft brushes stay silky warm
        const strokeLowpassHz = isStrum
          ? step.gain >= 0.92
            ? 8200
            : step.gain >= 0.72
              ? 4400
              : 2300
          : step.gain >= 0.9
            ? undefined
            : 4800;

        for (let k = 0; k < orderedKeys.length; k++) {
          const noteKey = orderedKeys[k]!;
          // Avoid double-triggering the exact same pitch on the same step if lead already plays it
          if (leadKey && noteKey === leadKey) continue;
          const isBass = noteKey === bassKey && bassMidiShift !== 0;
          // Natural hand-stroke taper: down-strum leans slightly warmer on bass, up-strum grazes lightly
          const stringTaper = isStrum
            ? isUp
              ? 0.94 - k * 0.06
              : isBass
                ? 1.06
                : 0.96 - k * 0.03
            : 1;
          const humanJitterSec = isStrum && k > 0 ? (Math.random() - 0.5) * 0.0022 : 0;
          const delaySec = Math.max(0, k * rollSec + humanJitterSec);
          const detuneCents = isStrum ? (Math.random() - 0.5) * 5 : 0;
          this.playSingleTone(
            activeBus.ctx,
            activeBus.dryDestination,
            activeBus.reverbInput,
            rootKey,
            noteKey,
            timbre,
            delaySec,
            step.gain * polyScale * accompBalance * stringTaper,
            {
              midiShift: isBass ? bassMidiShift : 0,
              lowpassHz: strokeLowpassHz,
              detuneCents,
            },
          );
        }
      }

      if (leadKey) {
        for (let i = this.voices.length - 1; i >= 0; i--) {
          const v = this.voices[i];
          if (v && v.keyId === leadKey) {
            this.voices.splice(i, 1);
            v.stop(0.024);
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
        );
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
        }, runner.stepMs);
        return;
      }

      runner.timerId = window.setTimeout(tick, runner.stepMs);
    };

    tick();
  }

  noteOn(
    keyId: KeyId,
    timbre: TimbreId,
    options?: {
      fromGlissando?: boolean;
      chordMode?: boolean;
      chordStyle?: ChordStyle;
      rhythmPreset?: RhythmPreset;
      arpeggioStepMs?: number;
      arpeggioSteps?: number;
      leadNotes?: readonly (KeyId | null)[];
    },
  ): void {
    if (!this.enabled) return;
    const nowMs = performance.now();
    const prevMs = this.lastTriggerMs.get(keyId) ?? 0;
    if (options?.fromGlissando && nowMs - prevMs < GLISSANDO_DEBOUNCE_MS) {
      return;
    }
    this.lastTriggerMs.set(keyId, nowMs);

    const bus = this.ensureBus();
    if (!bus) return;
    const { ctx, dryDestination, reverbInput } = bus;

    // Kick off lazy preload for this timbre if not already loaded
    if (this.decodedSamples[timbre].size === 0) {
      void this.preloadTimbre(timbre);
    }

    if (options?.chordMode) {
      this.startChordAccompaniment(
        keyId,
        timbre,
        options.chordStyle ?? 'arpeggio',
        options.rhythmPreset ?? 'folk',
        options.arpeggioStepMs,
        options.arpeggioSteps ?? 8,
        options.leadNotes,
      );
      return;
    }

    // Any single-note trigger cancels an active chord accompaniment cleanly
    this.stopArpeggio();

    // Gentle damping on same-trigger overlapping voices
    for (let i = this.voices.length - 1; i >= 0; i--) {
      const existing = this.voices[i];
      if (existing && (existing.triggerKeyId === keyId || existing.keyId === keyId)) {
        this.voices.splice(i, 1);
        existing.stop(0.03);
      }
    }

    this.playSingleTone(ctx, dryDestination, reverbInput, keyId, keyId, timbre, 0, 1);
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
    options?: { chordMode?: boolean; chordStyle?: ChordStyle },
  ): void {
    this.stopDemo();
    this.stopAll(0.03);
    const session = ++this.demoSessionId;
    const beatMs = (60 / song.bpm) * 1000;
    const isChordDemo = Boolean(options?.chordMode);
    const chordStyle: ChordStyle = options?.chordStyle ?? 'arpeggio';
    const track = isChordDemo ? song.chords : song.notes;

    let offsetMs = 80;
    for (const note of track) {
      const noteMs = Math.max(120, Math.round(note.beats * beatMs));
      const holdMs = isChordDemo
        ? Math.max(160, Math.round(noteMs * 0.88))
        : Math.max(90, Math.round(noteMs * 0.84));
      const arpStepMs = Math.max(180, Math.min(400, Math.round(beatMs / 2)));

      const onTimer = window.setTimeout(() => {
        this.demoTimers.delete(onTimer);
        if (session !== this.demoSessionId) return;
        const barSteps = note.beats <= 1 ? 2 : note.beats <= 2 ? 4 : note.beats === 3 ? 6 : 8;
        this.noteOn(note.key, timbre, {
          chordMode: isChordDemo,
          chordStyle: isChordDemo && note.styleOverride ? note.styleOverride : chordStyle,
          rhythmPreset: (isChordDemo && note.presetOverride) || song.rhythmPreset,
          arpeggioStepMs: arpStepMs,
          arpeggioSteps: barSteps,
          leadNotes: isChordDemo ? note.lead : undefined,
        });
        callbacks.onNoteOn(note.key);
      }, offsetMs);
      this.demoTimers.add(onTimer);

      const offTimer = window.setTimeout(() => {
        this.demoTimers.delete(offTimer);
        if (session !== this.demoSessionId) return;
        this.noteOff(note.key);
        callbacks.onNoteOff(note.key);
      }, offsetMs + holdMs);
      this.demoTimers.add(offTimer);

      offsetMs += noteMs;
    }

    const doneTimer = window.setTimeout(() => {
      this.demoTimers.delete(doneTimer);
      if (session !== this.demoSessionId) return;
      this.stopArpeggio();
      callbacks.onComplete();
    }, offsetMs + 220);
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
    this.stopDemo();
    this.stopAll(0.02);
    this.reverbNode?.disconnect();
    this.reverbReturn?.disconnect();
    this.masterGain?.disconnect();
    this.compressor?.disconnect();
    this.reverbNode = null;
    this.reverbReturn = null;
    this.masterGain = null;
    this.compressor = null;
    this.busContext = null;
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
    timbre: TimbreId,
    buffer: AudioBuffer,
    playbackRate: number,
    delaySec = 0,
    gainScale = 1,
    lowpassHz?: number,
    detuneCents = 0,
  ): ActiveVoice {
    const id = this.nextVoiceId++;
    const startAt = ctx.currentTime + delaySec;
    const profile = TIMBRE_PROFILES[timbre];

    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    let toneFilter: BiquadFilterNode | null = null;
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
    gain.connect(dryDestination);

    if (reverbInput && profile.reverbSend > 0) {
      wetSend = ctx.createGain();
      wetSend.gain.value = profile.reverbSend;
      gain.connect(wetSend);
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
        const t = Math.max(ctx.currentTime, startAt);
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), t);
        gain.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
        try {
          source.stop(t + fadeSec + 0.01);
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

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.42 * gainScale, now + profile.attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + profile.maxHoldSec);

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
      timbre,
      startedAt: now,
      releasedAt: null,
      release: () => {
        if (cleaned || voice.releasedAt !== null) return;
        voice.releasedAt = ctx.currentTime;
        if (profile.ringOnRelease) return;
        const releaseStart = Math.max(ctx.currentTime, now + profile.minSustainSec);
        gain.gain.cancelScheduledValues(releaseStart);
        gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), releaseStart);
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
        const t = Math.max(ctx.currentTime, now);
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(Math.max(0.001, gain.gain.value), t);
        gain.gain.linearRampToValueAtTime(0.0001, t + fadeSec);
        try {
          osc1.stop(t + fadeSec + 0.01);
          osc2.stop(t + fadeSec + 0.01);
        } catch {
          cleanup();
        }
      },
    };
    return voice;
  }
}
