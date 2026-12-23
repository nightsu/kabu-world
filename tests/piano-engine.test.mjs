import { describe, expect, it, vi } from 'vite-plus/test';
import {
  INSTRUMENT_ANCHORS,
  PIANO_ANCHORS,
  instrumentSampleUrls,
  pianoSampleUrls,
} from '../src/assets/pianoSamples';
import { PianoEngine } from '../src/lib/PianoEngine';
import { KEY_BY_ID, PIANO_KEYS, getChordKeys } from '../src/worlds/music/songs';

function createParam(initial = 0) {
  return {
    value: initial,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
}

function createMockAudioContext({ withStereoPanner = true } = {}) {
  const created = {
    gains: [],
    filters: [],
    panners: [],
    sources: [],
    convolvers: [],
    buffers: [],
  };

  const makeNode = (extra = {}) => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    ...extra,
  });

  const ctx = {
    state: 'running',
    sampleRate: 44100,
    currentTime: 0,
    destination: makeNode({ kind: 'destination' }),
    resume: vi.fn().mockResolvedValue(undefined),
    createGain: vi.fn(() => {
      const node = makeNode({ kind: 'gain', gain: createParam(1) });
      created.gains.push(node);
      return node;
    }),
    createDynamicsCompressor: vi.fn(() =>
      makeNode({
        kind: 'compressor',
        threshold: createParam(-24),
        knee: createParam(30),
        ratio: createParam(12),
        attack: createParam(0.003),
        release: createParam(0.25),
      }),
    ),
    createBiquadFilter: vi.fn(() => {
      const node = makeNode({
        kind: 'biquad',
        type: 'lowpass',
        frequency: createParam(350),
        Q: createParam(1),
        gain: createParam(0),
      });
      created.filters.push(node);
      return node;
    }),
    createConvolver: vi.fn(() => {
      const node = makeNode({ kind: 'convolver', buffer: null });
      created.convolvers.push(node);
      return node;
    }),
    createBuffer: vi.fn((channels, length, sampleRate) => {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      const buf = {
        numberOfChannels: channels,
        length,
        sampleRate,
        duration: length / sampleRate,
        getChannelData: (ch) => data[ch],
      };
      created.buffers.push(buf);
      return buf;
    }),
    createBufferSource: vi.fn(() => {
      const node = makeNode({
        kind: 'source',
        buffer: null,
        playbackRate: createParam(1),
        detune: createParam(0),
        onended: null,
        start: vi.fn(),
        stop: vi.fn(),
      });
      created.sources.push(node);
      return node;
    }),
    createOscillator: vi.fn(() =>
      makeNode({
        kind: 'oscillator',
        type: 'sine',
        frequency: createParam(440),
        onended: null,
        start: vi.fn(),
        stop: vi.fn(),
      }),
    ),
    decodeAudioData: vi.fn(async () => ({
      numberOfChannels: 2,
      length: 44100 * 3,
      sampleRate: 44100,
      duration: 3,
      getChannelData: () => new Float32Array(128),
    })),
    ...(withStereoPanner
      ? {
          createStereoPanner: vi.fn(() => {
            const node = makeNode({ kind: 'panner', pan: createParam(0) });
            created.panners.push(node);
            return node;
          }),
        }
      : {}),
  };

  return { ctx, created };
}

describe('acoustic instrument sample anchor mapping', () => {
  it('provides dense minor-third anchors (C3..C5) for piano and guitar so pitch-shifting stays within 2 semitones', () => {
    for (const timbre of ['piano', 'guitar']) {
      const anchors = INSTRUMENT_ANCHORS[timbre];
      expect(anchors.length).toBeGreaterThanOrEqual(9);
      const urls = instrumentSampleUrls[timbre];
      for (const anchor of anchors) {
        expect(urls[anchor.name], `${timbre}/${anchor.name} URL`).toBeTruthy();
      }

      // Check all 18 keyboard notes AND all real octave-down chord bass notes from CHORD_VOICINGS
      const bassMidis = PIANO_KEYS.map((k) => {
        const bassKey = getChordKeys(k.id)[0] ?? k.id;
        const m = KEY_BY_ID[bassKey].midi;
        return m >= 60 ? m - 12 : m;
      });
      const playableMidis = Array.from(new Set([...PIANO_KEYS.map((k) => k.midi), ...bassMidis]));
      for (const midi of playableMidis) {
        const nearestDist = Math.min(...anchors.map((a) => Math.abs(midi - a.midi)));
        expect(nearestDist, `${timbre} midi ${midi} nearest anchor distance`).toBeLessThanOrEqual(
          2,
        );
      }
    }

    // Backwards-compatible exports remain intact
    expect(PIANO_ANCHORS).toBe(INSTRUMENT_ANCHORS.piano);
    expect(pianoSampleUrls).toBe(instrumentSampleUrls.piano);
  });
});

describe('PianoEngine acoustic chain', () => {
  it('builds a stereo warm hall impulse with >= 1.8s duration and decorrelated L/R channels', () => {
    const { ctx, created } = createMockAudioContext();
    const engine = new PianoEngine(() => ctx);
    engine.noteOn('C4', 'piano');

    expect(created.convolvers).toHaveLength(1);
    const impulse = created.convolvers[0].buffer;
    expect(impulse).toBeTruthy();
    expect(impulse.numberOfChannels).toBe(2);
    expect(impulse.duration).toBeGreaterThanOrEqual(1.8);

    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);
    let diffEnergy = 0;
    let totalEnergy = 0;
    for (let i = 0; i < left.length; i++) {
      const d = left[i] - right[i];
      diffEnergy += d * d;
      totalEnergy += left[i] * left[i] + right[i] * right[i];
    }
    expect(totalEnergy).toBeGreaterThan(0);
    expect(diffEnergy / totalEnergy).toBeGreaterThan(0.2);

    // Verify early reflections (10..70 ms) are audible and in-phase (not inverted)
    const sr = ctx.sampleRate;
    let erSum = 0;
    for (let i = Math.floor(sr * 0.01); i < Math.floor(sr * 0.02); i++) {
      erSum += left[i] + right[i];
    }
    expect(erSum).toBeGreaterThan(0.1);

    engine.dispose();
  });

  it('applies subtle pitch-based stereo panning for piano and safely falls back when createStereoPanner is absent', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      // With StereoPannerNode
      const { ctx, created } = createMockAudioContext({ withStereoPanner: true });
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('piano');
      expect(engine.getDecodedSampleCount('piano')).toBe(INSTRUMENT_ANCHORS.piano.length);

      engine.noteOn('G3', 'piano');
      engine.noteOn('C5', 'piano');

      expect(created.panners.length).toBeGreaterThanOrEqual(2);
      const lowPan = created.panners[0].pan.value;
      const highPan = created.panners[1].pan.value;
      expect(lowPan).toBeLessThan(0);
      expect(highPan).toBeGreaterThan(0);
      expect(Math.abs(lowPan)).toBeLessThanOrEqual(0.35);
      expect(Math.abs(highPan)).toBeLessThanOrEqual(0.35);
      engine.dispose();

      // Without StereoPannerNode (older browsers / minimal mocks)
      const fallback = createMockAudioContext({ withStereoPanner: false });
      const engineNoPan = new PianoEngine(() => fallback.ctx);
      await engineNoPan.preloadTimbre('guitar');
      expect(() => {
        engineNoPan.noteOn('C4', 'guitar');
        engineNoPan.noteOff('C4');
      }).not.toThrow();
      expect(fallback.created.sources).toHaveLength(1);
      engineNoPan.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('gives piano a generous pedal-like release and lets guitar ring naturally on key lift', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const { ctx, created } = createMockAudioContext();
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('piano');
      await engine.preloadTimbre('guitar');

      // Piano release: should sustain past 0.5s and fade smoothly over >= 0.7s
      engine.noteOn('C4', 'piano');
      const pianoSource = created.sources.at(-1);
      ctx.currentTime = 0.05;
      engine.noteOff('C4');
      expect(pianoSource.stop).toHaveBeenCalledTimes(1);
      const stopTime = pianoSource.stop.mock.calls[0][0];
      expect(stopTime).toBeGreaterThanOrEqual(1.25); // minSustain (>=0.55) + releaseFade (>=0.7)

      // Guitar release: ringOnRelease=true should NOT call source.stop on noteOff
      engine.noteOn('D4', 'guitar');
      const guitarSource = created.sources.at(-1);
      ctx.currentTime = 0.1;
      engine.noteOff('D4');
      expect(guitarSource.stop).not.toHaveBeenCalled();

      // Nearest anchor for C4 (midi 60) should be exact match (playbackRate === 1)
      expect(pianoSource.playbackRate.value).toBeCloseTo(1, 5);
      // D4 (midi 62) is 1 semitone below Ds4 (63) or 2 above C4 (60) -> |rate - 1| < 0.13
      expect(Math.abs(Math.log2(guitarSource.playbackRate.value) * 12)).toBeLessThanOrEqual(2);
      expect(KEY_BY_ID.D4.midi).toBe(62);

      engine.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('disconnects per-timbre EQ bus nodes cleanly on dispose and uses gentle chord crossfades', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);
    vi.stubGlobal('window', {
      setTimeout: vi.fn(() => 1),
      clearTimeout: vi.fn(),
    });

    try {
      const { ctx, created } = createMockAudioContext();
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('piano');
      await engine.preloadTimbre('guitar');

      // Trigger guitar chord C4 then switch to G3 -> old voices should crossfade over >= 0.14s
      engine.noteOn('C4', 'guitar', { chordMode: true, arpeggioSteps: 4 });
      const firstSource = created.sources[0];
      expect(firstSource).toBeTruthy();

      ctx.currentTime = 0.2;
      engine.noteOn('G3', 'guitar', { chordMode: true, arpeggioSteps: 4 });
      expect(firstSource.stop).toHaveBeenCalledTimes(1);
      const fadeDuration = firstSource.stop.mock.calls[0][0] - 0.2;
      expect(fadeDuration).toBeGreaterThanOrEqual(0.14);

      // Piano timbre bus creates EQ filters and dispose() disconnects every created filter node
      engine.noteOn('E4', 'piano');
      expect(created.filters.length).toBeGreaterThanOrEqual(5); // 3 guitar + 2 piano bus nodes
      engine.dispose();
      for (const filter of created.filters) {
        expect(filter.disconnect).toHaveBeenCalled();
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not swell fallback synth gain on release and disconnects previous bus on AudioContext swap', () => {
    const first = createMockAudioContext();
    let activeCtx = first.ctx;
    const engine = new PianoEngine(() => activeCtx);

    // No samples decoded -> triggers fallback synth path
    engine.noteOn('C4', 'piano');
    const synthGain = first.created.gains.at(-1);
    expect(synthGain).toBeTruthy();

    // Release at 0.5s (before minSustainSec 0.6s): must cancel at currentTime (0.5)
    // and never re-anchor above the attack peak (0.42)
    first.ctx.currentTime = 0.5;
    engine.noteOff('C4');
    expect(synthGain.gain.cancelScheduledValues).toHaveBeenCalledWith(0.5);
    const anchoredCalls = synthGain.gain.setValueAtTime.mock.calls.filter(([, t]) => t >= 0.5);
    expect(anchoredCalls.length).toBeGreaterThanOrEqual(1);
    for (const [val] of anchoredCalls) {
      expect(val).toBeLessThan(0.42);
    }

    // Swapping AudioContext must disconnect previous master/reverb/compressor/limiter chain
    const second = createMockAudioContext();
    activeCtx = second.ctx;
    engine.noteOn('D4', 'piano');
    expect(first.created.convolvers[0].disconnect).toHaveBeenCalled();
    expect(first.created.gains[0].disconnect).toHaveBeenCalled();

    engine.dispose();
  });

  it('resumes interrupted or suspended AudioContext before firing noteOn and clears stale decoded samples on context replacement', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const first = createMockAudioContext();
      first.ctx.state = 'interrupted';
      let resolveResume;
      first.ctx.resume = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveResume = () => {
              first.ctx.state = 'running';
              resolve(undefined);
            };
          }),
      );

      let activeCtx = first.ctx;
      const engine = new PianoEngine(() => activeCtx);
      await engine.preloadTimbre('piano');
      expect(engine.getDecodedSampleCount('piano')).toBe(INSTRUMENT_ANCHORS.piano.length);

      // Tapping a key while AudioContext is 'interrupted' (e.g. after Safari HTMLAudioElement voice cheer)
      // must resume it and still emit the note once resumed.
      engine.noteOn('C4', 'piano');
      expect(first.ctx.resume).toHaveBeenCalled();
      expect(first.created.sources).toHaveLength(0);

      resolveResume();
      await Promise.resolve();
      await Promise.resolve();
      expect(first.created.sources).toHaveLength(1);
      expect(first.created.sources[0].start).toHaveBeenCalledTimes(1);

      // If the previous AudioContext is closed and replaced, stale decoded samples must be cleared
      // and the new context must produce sound cleanly.
      first.ctx.state = 'closed';
      const second = createMockAudioContext();
      activeCtx = second.ctx;
      engine.noteOn('E4', 'piano');
      expect(engine.getDecodedSampleCount('piano')).toBe(0);
      expect(second.created.gains.length).toBeGreaterThan(0);

      engine.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('deduplicates concurrent resume() calls, reuses cached MP3 bytes without re-fetching, and rebuilds DSP bus on iPad rotation or FaceTime recovery', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(32),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const first = createMockAudioContext();
      let activeCtx = first.ctx;
      let busEpoch = 1;

      const engine = new PianoEngine(() => activeCtx, {
        getBusEpoch: () => busEpoch,
      });

      await engine.preloadTimbre('piano');
      const initialFetchCalls = mockFetch.mock.calls.length;
      expect(initialFetchCalls).toBe(INSTRUMENT_ANCHORS.piano.length);
      expect(engine.getDecodedSampleCount('piano')).toBe(INSTRUMENT_ANCHORS.piano.length);

      // 1. Multi-touch chord tap while 'interrupted' must call ctx.resume() ONLY ONCE (single-flight)
      first.ctx.state = 'interrupted';
      let resolveResume;
      first.ctx.resume = vi.fn(
        () =>
          new Promise((resolve) => {
            resolveResume = () => {
              first.ctx.state = 'running';
              resolve(undefined);
            };
          }),
      );

      engine.noteOn('C4', 'piano');
      engine.noteOn('E4', 'piano');
      engine.noteOn('G4', 'piano');
      expect(first.ctx.resume).toHaveBeenCalledTimes(1);

      resolveResume();
      await Promise.resolve();
      await Promise.resolve();
      expect(first.created.sources).toHaveLength(3);

      // 2. iPad screen rotation bumps busEpoch while keeping the same AudioContext:
      // refreshBus() must disconnect the old Convolver/Compressor chain and build a fresh bus
      const oldConvolver = first.created.convolvers[0];
      expect(oldConvolver.disconnect).not.toHaveBeenCalled();
      busEpoch += 1;
      engine.refreshBus();
      expect(oldConvolver.disconnect).toHaveBeenCalledTimes(1);
      expect(first.created.convolvers).toHaveLength(2);

      // 3. Post-FaceTime AudioContext replacement: re-decodes offline from cached raw ArrayBuffers
      // with ZERO network fetch() calls, even if WebKit detached previous ArrayBuffer copies!
      const second = createMockAudioContext();
      second.ctx.decodeAudioData = vi.fn(async (buf) => {
        // Simulate WebKit detaching/mutating the passed buffer without corrupting rawSampleBytes
        expect(buf.byteLength).toBe(32);
        return {
          numberOfChannels: 2,
          length: 44100,
          sampleRate: 44100,
          duration: 1,
          getChannelData: () => new Float32Array(64),
        };
      });
      activeCtx = second.ctx;
      busEpoch += 1;

      await engine.preloadTimbre('piano');
      expect(mockFetch.mock.calls.length).toBe(initialFetchCalls);
      expect(engine.getDecodedSampleCount('piano')).toBe(INSTRUMENT_ANCHORS.piano.length);

      engine.noteOn('C4', 'piano');
      expect(second.created.sources).toHaveLength(1);

      engine.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('fades previous lead voice smoothly on monophonic chord-mode lead transitions so stepwise notes never clash', async () => {
    vi.useFakeTimers();
    const prevWindow = globalThis.window;
    globalThis.window = globalThis;
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const { ctx, created } = createMockAudioContext();
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('piano');

      // Step 0 triggers accompaniment C3 + lead F4; Step 1 triggers accompaniment E4 + lead E4 -> Step 2 lead D4
      engine.noteOn('C4', 'piano', {
        chordMode: true,
        rhythmPreset: 'lullaby',
        arpeggioStepMs: 250,
        arpeggioSteps: 8,
        leadNotes: ['F4', 'E4', 'D4', null, null, null, null, null],
      });

      // Step 0: bass C3 + lead F4 (2 sources; lead is the 2nd source)
      expect(created.sources).toHaveLength(2);
      const leadF4 = created.sources[1];
      expect(leadF4.stop).not.toHaveBeenCalled();

      // Advance 1 step (250ms): lead E4 arrives and must smoothly fade the previous lead F4 (~0.11s)
      ctx.currentTime = 0.25;
      await vi.advanceTimersByTimeAsync(250);
      expect(leadF4.stop).toHaveBeenCalledTimes(1);
      const fadeSec = leadF4.stop.mock.calls[0][0] - 0.25;
      expect(fadeSec).toBeGreaterThanOrEqual(0.09);
      expect(fadeSec).toBeLessThanOrEqual(0.15);

      engine.dispose();
    } finally {
      vi.useRealTimers();
      globalThis.window = prevWindow;
      vi.unstubAllGlobals();
    }
  });

  it('bows released violin leaps cleanly as a solo line while preserving simultaneous two-finger double-stops', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const { ctx, created } = createMockAudioContext();
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('violin');

      // 1. Released melodic leap (> 2 semitones: C4 -> G4) fades the previous violin bow over ~0.09s
      engine.noteOn('C4', 'violin');
      const bowC4 = created.sources.at(-1);
      ctx.currentTime = 0.08;
      engine.noteOff('C4');
      // On key lift alone, minSustainSec (0.42s) + releaseFadeSec (0.34s) schedules stop >= 0.76s
      expect(bowC4.stop).toHaveBeenCalledTimes(1);
      expect(bowC4.stop.mock.calls[0][0]).toBeGreaterThanOrEqual(0.75);

      ctx.currentTime = 0.12;
      engine.noteOn('G4', 'violin');
      expect(bowC4.stop).toHaveBeenCalledTimes(2);
      const leapFade = bowC4.stop.mock.calls[1][0] - 0.12;
      expect(leapFade).toBeGreaterThanOrEqual(0.08);
      expect(leapFade).toBeLessThanOrEqual(0.12);

      // 2. Simultaneous two-finger double-stop (G4 still held -> B4 pressed): G4 keeps singing!
      const heldG4 = created.sources.at(-1);
      ctx.currentTime = 0.2;
      engine.noteOn('B4', 'violin');
      expect(heldG4.stop).not.toHaveBeenCalled();

      engine.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('protects sustained lead notes from accompaniment unison chops and clears 2nd clashes across guitar and violin', async () => {
    vi.useFakeTimers();
    const prevWindow = globalThis.window;
    globalThis.window = globalThis;
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const { ctx, created } = createMockAudioContext();
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('guitar');
      await engine.preloadTimbre('violin');

      // 1. Guitar C4 lullaby (tones: C4[->C3 bass], E4, G4, C5):
      // Step 0: bass C3 + lead E4 (held across Step 1 where lead is null and accompaniment step 1 is E4!)
      // Step 1 must NOT kill the sustaining lead E4 and must skip re-plucking accompaniment E4.
      // Step 2: accompaniment G4 + lead D4 -> D4 is 2 semitones below E4, and G4 (67) is 5 above D4 (62) so G4 plays.
      // Step 3: accompaniment E4 while D4 lead is sustaining -> E4 (64) is 2 semitones from D4 (62), so E4 is skipped!
      engine.noteOn('C4', 'guitar', {
        chordMode: true,
        rhythmPreset: 'lullaby',
        arpeggioStepMs: 250,
        arpeggioSteps: 8,
        leadNotes: ['E4', null, 'D4', null, null, null, null, null],
      });

      // Step 0: bass C3 (source 0) + lead E4 (source 1)
      expect(created.sources).toHaveLength(2);
      const bassC3 = created.sources[0];
      const sustainedLeadE4 = created.sources[1];

      // Step 1 (250ms): accompaniment wants E4, lead is null (holding E4) -> sustainedLeadE4 stays alive, 0 new sources!
      ctx.currentTime = 0.25;
      await vi.advanceTimersByTimeAsync(250);
      expect(sustainedLeadE4.stop).not.toHaveBeenCalled();
      expect(created.sources).toHaveLength(2);

      // Step 2 (500ms): accompaniment G4 + new lead D4 -> fades old lead E4, keeps bass C3 untouched, spawns G4 + D4
      ctx.currentTime = 0.5;
      await vi.advanceTimersByTimeAsync(250);
      expect(sustainedLeadE4.stop).toHaveBeenCalledTimes(1);
      expect(bassC3.stop).not.toHaveBeenCalled();
      expect(created.sources).toHaveLength(4);
      const sustainedLeadD4 = created.sources[3];

      // Step 3 (750ms): accompaniment wants E4 (within 2 semitones of sustaining lead D4) -> skipped cleanly!
      ctx.currentTime = 0.75;
      await vi.advanceTimersByTimeAsync(250);
      expect(sustainedLeadD4.stop).not.toHaveBeenCalled();
      expect(created.sources).toHaveLength(4);

      // 2. Violin chord accompaniment tapers previous upper bowed chord notes on the next arpeggio step
      engine.stopAll(0.01);
      const beforeViolinCount = created.sources.length;
      ctx.currentTime = 1.0;
      engine.noteOn('C4', 'violin', {
        chordMode: true,
        rhythmPreset: 'lullaby',
        arpeggioStepMs: 250,
        arpeggioSteps: 8,
      });
      // Step 0: bass root C4
      expect(created.sources.length - beforeViolinCount).toBe(1);
      const violinBass = created.sources.at(-1);

      // Step 1: upper chord tone E4
      ctx.currentTime = 1.25;
      await vi.advanceTimersByTimeAsync(250);
      const violinUpperE4 = created.sources.at(-1);
      expect(violinBass.stop).not.toHaveBeenCalled();
      expect(violinUpperE4.stop).not.toHaveBeenCalled();

      // Step 2: upper chord tone G4 arrives -> softly tapers previous upper E4 (~0.12s) so vibrato bows don't pile up
      ctx.currentTime = 1.5;
      await vi.advanceTimersByTimeAsync(250);
      expect(violinUpperE4.stop).toHaveBeenCalledTimes(1);
      const violinTaper = violinUpperE4.stop.mock.calls[0][0] - 1.5;
      expect(violinTaper).toBeGreaterThanOrEqual(0.1);
      expect(violinTaper).toBeLessThanOrEqual(0.15);

      engine.dispose();
    } finally {
      vi.useRealTimers();
      globalThis.window = prevWindow;
      vi.unstubAllGlobals();
    }
  });

  it('synchronizes unplugged drum accompaniment to the chord bar grid, stops after one bar on release, and guards melody mode from wrong-key or glissando clutter', async () => {
    vi.useFakeTimers();
    const prevWindow = globalThis.window;
    globalThis.window = globalThis;
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(16),
    });
    vi.stubGlobal('fetch', mockFetch);

    try {
      const { ctx } = createMockAudioContext();
      const engine = new PianoEngine(() => ctx);
      await engine.preloadTimbre('piano');

      const drumEvents = [];
      engine.setDrumHitListener((ev) => {
        drumEvents.push({ stepMs: Math.round(ctx.currentTime * 1000), ...ev });
      });

      // 1. Chord mode + drumEnabled: 1 tap (noteOn + noteOff) plays exactly 1 bar (8 eighth-note steps) then stops!
      engine.noteOn('C4', 'piano', {
        chordMode: true,
        drumEnabled: true,
        rhythmPreset: 'bouncy',
        arpeggioStepMs: 200,
        arpeggioSteps: 8,
      });
      engine.noteOff('C4');

      // Step 0 fires immediately: bouncy beat 1 has kick + shaker
      expect(drumEvents.map((e) => e.piece)).toEqual(['kick', 'shaker']);

      // Advance across remaining 7 steps (7 * 200ms = 1400ms) + 1000ms idle silence after bar ends
      for (let t = 0; t < 2400; t += 200) {
        ctx.currentTime += 0.2;
        await vi.advanceTimersByTimeAsync(200);
      }
      const barHitCount = drumEvents.length;
      // Bouncy 8-step bar has 12 hits total, and ZERO hits after 1600ms once the bar completes!
      expect(barHitCount).toBe(12);
      expect(drumEvents.every((e) => e.stepMs < 1500)).toBe(true);
      expect(drumEvents.some((e) => e.piece === 'snare')).toBe(true);

      // 2. Guided single-note mode: wrong key ('none') and glissando never trigger drums;
      // phraseEnd triggers warm kick + chime; snare backbeat triggers crisp snare; rapid <150ms double-mash is throttled cleanly.
      drumEvents.length = 0;
      engine.noteOn('G3', 'piano', {
        drumEnabled: true,
        melodyDrumHint: 'none',
      });
      engine.noteOn('A3', 'piano', {
        drumEnabled: true,
        fromGlissando: true,
      });
      expect(drumEvents).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(200);
      engine.noteOn('C4', 'piano', {
        drumEnabled: true,
        melodyDrumHint: 'phraseEnd',
      });
      expect(drumEvents.map((e) => e.piece)).toEqual(['kick', 'chime']);

      // Immediate second mash 30ms later is throttled (< 150ms) so drums never machine-gun
      await vi.advanceTimersByTimeAsync(30);
      engine.noteOn('D4', 'piano', {
        drumEnabled: true,
        melodyDrumHint: 'snare',
      });
      expect(drumEvents).toHaveLength(2);

      // After 200ms (>= 150ms), snare backbeat fires cleanly
      await vi.advanceTimersByTimeAsync(200);
      engine.noteOn('E4', 'piano', {
        drumEnabled: true,
        melodyDrumHint: 'snare',
      });
      expect(drumEvents.map((e) => e.piece)).toEqual(['kick', 'chime', 'snare']);

      // Celebration fill emits upbeat kick -> snare -> snare -> kick + chime
      drumEvents.length = 0;
      engine.playCelebrationFill();
      for (let t = 0; t < 500; t += 50) {
        ctx.currentTime += 0.05;
        await vi.advanceTimersByTimeAsync(50);
      }
      expect(drumEvents.map((e) => e.piece)).toEqual(['kick', 'snare', 'snare', 'kick', 'chime']);

      engine.dispose();
    } finally {
      vi.useRealTimers();
      globalThis.window = prevWindow;
      vi.unstubAllGlobals();
    }
  });
});
