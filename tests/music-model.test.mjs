import { describe, expect, it, vi } from 'vite-plus/test';
import { PianoEngine } from '../src/lib/PianoEngine';
import {
  BLACK_KEYS,
  KEY_BY_ID,
  PIANO_KEYS,
  SONGS,
  SONG_BY_ID,
  TIMBRES,
  WHITE_KEYS,
} from '../src/worlds/music/songs';
import {
  BLACK_KEY_HEIGHT_RATIO,
  KeyPressTracker,
  getSongProgress,
  getTargetKey,
  getTargetRepeatCount,
  initialMusicState,
  resolveKeyAtPoint,
  updateMusicState,
} from '../src/worlds/music/model';

describe('music world songs and keyboard geometry', () => {
  it('defines exactly 18 keys (11 white + 7 black) from G3 (55) to C5 (72)', () => {
    expect(PIANO_KEYS).toHaveLength(18);
    expect(WHITE_KEYS).toHaveLength(11);
    expect(BLACK_KEYS).toHaveLength(7);
    expect(PIANO_KEYS[0]?.id).toBe('G3');
    expect(PIANO_KEYS[0]?.midi).toBe(55);
    expect(PIANO_KEYS.at(-1)?.id).toBe('C5');
    expect(PIANO_KEYS.at(-1)?.midi).toBe(72);
    expect(TIMBRES).toHaveLength(4);
  });

  it('ensures all 7 curated songs use only pure white keys within G3-C5', () => {
    expect(SONGS).toHaveLength(7);
    for (const song of SONGS) {
      expect(song.notes.length).toBeGreaterThanOrEqual(20);
      for (const note of song.notes) {
        const spec = KEY_BY_ID[note.key];
        expect(spec, `${song.id} note ${note.key}`).toBeDefined();
        expect(spec.type, `${song.id} uses pure white key ${note.key}`).toBe('white');
        expect(spec.midi).toBeGreaterThanOrEqual(55);
        expect(spec.midi).toBeLessThanOrEqual(72);
        expect(note.beats).toBeGreaterThan(0);
      }
      for (const chord of song.chords) {
        const spec = KEY_BY_ID[chord.key];
        expect(spec, `${song.id} chord ${chord.key}`).toBeDefined();
        expect(spec.type, `${song.id} chord uses pure white key ${chord.key}`).toBe('white');
        if (chord.lead) {
          const barSteps = chord.beats <= 1 ? 2 : chord.beats <= 2 ? 4 : chord.beats === 3 ? 6 : 8;
          expect(
            chord.lead.length === barSteps || chord.lead.length === barSteps * 2,
            `${song.id} chord lead length (${chord.lead.length}) matches barSteps (${barSteps})`,
          ).toBe(true);
          for (const leadKey of chord.lead) {
            if (!leadKey) continue;
            const leadSpec = KEY_BY_ID[leadKey];
            expect(leadSpec, `${song.id} lead ${leadKey}`).toBeDefined();
            expect(leadSpec.type, `${song.id} lead uses pure white key ${leadKey}`).toBe('white');
          }
        }
      }
    }
  });

  it('gives Ode to Joy, Twinkle, and Two Tigers rich chord-mode lead melodies aligned to their themes', () => {
    const cases = [
      { id: 'ode', themeOffsetBeats: 0 },
      { id: 'ode', themeOffsetBeats: 32 },
      { id: 'twinkle', themeOffsetBeats: 16 },
      { id: 'tiger', themeOffsetBeats: 16 },
    ];

    for (const { id, themeOffsetBeats } of cases) {
      const song = SONG_BY_ID[id];
      expect(song.chords.every((c) => Array.isArray(c.lead) && c.lead.length > 0)).toBe(true);

      const noteGrid = new Map();
      let noteCursor = 0;
      for (const n of song.notes) {
        noteGrid.set(Math.round((themeOffsetBeats + noteCursor) * 2), n.key);
        noteCursor += n.beats;
      }

      const leadGrid = new Map();
      let chordCursor = 0;
      for (const c of song.chords) {
        const slotBeats = c.beats / c.lead.length;
        c.lead.forEach((k, i) => {
          if (k) leadGrid.set(Math.round((chordCursor + i * slotBeats) * 2), k);
        });
        chordCursor += c.beats;
      }

      for (const [slot, key] of noteGrid) {
        expect(leadGrid.get(slot), `${id} theme @${themeOffsetBeats} 8th-slot ${slot}`).toBe(key);
      }
    }
  });

  it('aligns 小手拉大手 full first pass (Verse A + Verse B + Pre-Chorus + Chorus A + Chorus B) 1:1 on the eighth-note grid', () => {
    const hands = SONG_BY_ID.hands;
    expect(hands).toBeDefined();

    // 45 measures in 4/4 = 180 beats in chords; vocal enters at m.5 after 17.5 beats (4-bar intro + 1.5-beat pickup rest)
    const chordBeats = hands.chords.reduce((sum, c) => sum + c.beats, 0);
    const noteBeats = hands.notes.reduce((sum, n) => sum + n.beats, 0);
    expect(chordBeats).toBe(180);
    expect(noteBeats).toBe(162.5);

    const vocalOffsetBeats = 17.5;
    const noteGrid = new Map();
    let noteCursor = 0;
    for (const n of hands.notes) {
      noteGrid.set(Math.round((vocalOffsetBeats + noteCursor) * 2), n.key);
      noteCursor += n.beats;
    }

    const leadGrid = new Map();
    let chordCursor = 0;
    for (const c of hands.chords) {
      if (c.lead) {
        const slotBeats = c.beats / c.lead.length;
        c.lead.forEach((k, i) => {
          if (k && chordCursor + i * slotBeats >= vocalOffsetBeats) {
            leadGrid.set(Math.round((chordCursor + i * slotBeats) * 2), k);
          }
        });
      }
      chordCursor += c.beats;
    }

    expect(leadGrid.size).toBe(noteGrid.size);
    for (const [slot, key] of noteGrid) {
      expect(leadGrid.get(slot), `hands 8th-slot ${slot} (beat ${slot / 2})`).toBe(key);
    }
  });

  it('aligns Young and Beautiful full first pass (Intro + Verse A + Chorus A) 1:1 on a clean eighth-note grid without 16th-note clashes', () => {
    const young = SONG_BY_ID.young;
    expect(young).toBeDefined();

    // 40 measures in 4/4 = 160 beats in chords; vocal enters in m.8 after 29.5 beats (7*4 + 1.5)
    const chordBeats = young.chords.reduce((sum, c) => sum + c.beats, 0);
    const noteBeats = young.notes.reduce((sum, n) => sum + n.beats, 0);
    expect(young.chords).toHaveLength(40);
    expect(chordBeats).toBe(160);
    expect(noteBeats).toBe(130.5);

    // Every vocal note is >= 0.5 beat so adjacent stepwise notes never rush or collide
    for (const n of young.notes) {
      expect(n.beats).toBeGreaterThanOrEqual(0.5);
    }

    const vocalOffsetBeats = 29.5;
    const noteGrid = new Map();
    let noteCursor = 0;
    for (const n of young.notes) {
      noteGrid.set(Math.round((vocalOffsetBeats + noteCursor) * 2), n.key);
      noteCursor += n.beats;
    }

    const leadGrid = new Map();
    let chordCursor = 0;
    for (const c of young.chords) {
      if (c.lead) {
        expect(c.lead).toHaveLength(8);
        const slotBeats = c.beats / c.lead.length;
        c.lead.forEach((k, i) => {
          if (k && chordCursor + i * slotBeats >= vocalOffsetBeats) {
            leadGrid.set(Math.round((chordCursor + i * slotBeats) * 2), k);
          }
        });
      }
      chordCursor += c.beats;
    }

    expect(leadGrid.size).toBe(noteGrid.size);
    for (const [slot, key] of noteGrid) {
      expect(leadGrid.get(slot), `young 8th-slot ${slot} (beat ${slot / 2})`).toBe(key);
    }
  });

  it('aligns Canon in C melody and chord-lead tracks 1:1 across 6 full 8-chord cycles + finale', () => {
    const canon = SONGS.find((s) => s.id === 'canon');
    expect(canon).toBeDefined();

    const noteBeats = canon.notes.reduce((sum, n) => sum + n.beats, 0);
    const chordBeats = canon.chords.reduce((sum, c) => sum + c.beats, 0);
    expect(noteBeats).toBe(100);
    expect(chordBeats).toBe(100);

    // Every chord follows Pachelbel's C - G - Am - Em - F - C - F - G ground bass + C finale
    const groundBass = ['C4', 'G3', 'A3', 'E4', 'F4', 'C4', 'F4', 'G3'];
    canon.chords.forEach((chord, idx) => {
      expect(chord.key).toBe(groundBass[idx % 8]);
    });

    // Melody notes and chord lead slots match 1:1 on the 16th-note grid
    const noteGrid = new Map();
    let cursor = 0;
    for (const n of canon.notes) {
      noteGrid.set(Math.round(cursor * 4), n.key);
      cursor += n.beats;
    }

    const leadGrid = new Map();
    let chordCursor = 0;
    for (const c of canon.chords) {
      const slotBeats = c.beats / c.lead.length;
      c.lead.forEach((k, i) => {
        if (k) leadGrid.set(Math.round((chordCursor + i * slotBeats) * 4), k);
      });
      chordCursor += c.beats;
    }

    expect(leadGrid.size).toBe(noteGrid.size);
    for (const [slot, key] of noteGrid) {
      expect(leadGrid.get(slot), `16th slot ${slot} (beat ${slot / 4})`).toBe(key);
    }
  });

  it('resolves white and black key hitboxes with toddler anti-mispress geometry and 2px hysteresis', () => {
    const rect = { left: 0, top: 0, width: 1100, height: 200 };
    // White key lower 44% never hits a black key
    expect(resolveKeyAtPoint(100, 150, rect, false)).toBe('A3');
    // Upper 56% centered on Gs3 (whiteUnits=1.0 -> x=100) hits Gs3
    expect(resolveKeyAtPoint(100, 200 * (BLACK_KEY_HEIGHT_RATIO - 0.1), rect, false)).toBe('Gs3');
    // Just below 56% hits white key underneath
    expect(resolveKeyAtPoint(100, 200 * (BLACK_KEY_HEIGHT_RATIO + 0.05), rect, false)).toBe('A3');
    // Out of bounds returns null
    expect(resolveKeyAtPoint(-1, 50, rect, false)).toBeNull();
    expect(resolveKeyAtPoint(1101, 50, rect, false)).toBeNull();

    // Narrow portrait shrinks black key hit width by 2px per side
    const narrowRect = { left: 0, top: 0, width: 385, height: 180 }; // whiteWidth = 35px
    const blackHalfNormal = (35 * 0.6) / 2; // 10.5px
    const blackHalfNarrow = (35 * 0.54) / 2 - 2; // 7.45px
    expect(blackHalfNarrow).toBeLessThan(blackHalfNormal);
    // At 9px from Gs3 center (x=35 -> x=44): normal hits Gs3, narrow hits white A3
    expect(resolveKeyAtPoint(44, 40, narrowRect, false)).toBe('Gs3');
    expect(resolveKeyAtPoint(44, 40, narrowRect, true)).toBe('A3');

    // 2px hysteresis holds previous white key at seam x=101 (between G3 [0..100] and A3 [100..200])
    expect(resolveKeyAtPoint(101, 160, rect, false, 'G3')).toBe('G3');
    expect(resolveKeyAtPoint(103, 160, rect, false, 'G3')).toBe('A3');
  });
});

describe('music world state machine', () => {
  it('supports zero-punishment guided waiting, celebration, and song toggle back to free play', () => {
    let state = initialMusicState();
    expect(state.mode).toBe('free');
    expect(getTargetKey(state)).toBeNull();

    state = updateMusicState(state, { type: 'SELECT_SONG', songId: 'ode' });
    expect(state.mode).toBe('guided');
    expect(getTargetKey(state)).toBe('E4');
    expect(getTargetRepeatCount(state)).toBe(2);
    expect(getSongProgress(state)).toEqual({ current: 0, total: 30 });

    // Wrong key does not advance or penalize
    const afterWrong = updateMusicState(state, { type: 'PRESS_KEY', key: 'C5' });
    expect(afterWrong.stepIndex).toBe(0);
    expect(afterWrong.celebrating).toBe(false);

    // Play every note of Ode to Joy to reach celebration
    const ode = SONGS.find((s) => s.id === 'ode');
    expect(ode).toBeDefined();
    for (const note of ode.notes) {
      state = updateMusicState(state, { type: 'PRESS_KEY', key: note.key });
    }
    expect(state.celebrating).toBe(true);
    expect(state.celebrationCount).toBe(1);
    expect(getTargetKey(state)).toBeNull();

    // Selecting the same song while celebrating restarts cleanly; tapping again returns to free play
    state = updateMusicState(state, { type: 'SELECT_SONG', songId: 'ode' });
    expect(state.celebrating).toBe(false);
    expect(state.stepIndex).toBe(0);

    state = updateMusicState(state, { type: 'SELECT_SONG', songId: 'ode' });
    expect(state.mode).toBe('free');
    expect(state.selectedSongId).toBeNull();
  });

  it('toggles drumMode cleanly without disrupting selected song progress or chord mode', () => {
    let state = initialMusicState();
    expect(state.drumMode).toBe(false);

    state = updateMusicState(state, { type: 'SELECT_SONG', songId: 'hands' });
    state = updateMusicState(state, { type: 'PRESS_KEY', key: 'G3' });
    expect(state.stepIndex).toBe(1);

    state = updateMusicState(state, { type: 'TOGGLE_DRUM_MODE' });
    expect(state.drumMode).toBe(true);
    expect(state.selectedSongId).toBe('hands');
    expect(state.stepIndex).toBe(1);

    state = updateMusicState(state, { type: 'TOGGLE_CHORD_MODE' });
    expect(state.chordMode).toBe(true);
    expect(state.drumMode).toBe(true);
    expect(state.stepIndex).toBe(0);

    state = updateMusicState(state, { type: 'TOGGLE_DRUM_MODE' });
    expect(state.drumMode).toBe(false);
    expect(state.chordMode).toBe(true);
  });

  it('interrupts demo playback cleanly when any key is pressed', () => {
    let state = updateMusicState(initialMusicState(), { type: 'SELECT_SONG', songId: 'ode' });
    state = updateMusicState(state, { type: 'START_DEMO' });
    state = updateMusicState(state, { type: 'DEMO_NOTE', key: 'E4' });
    expect(state.demoPlaying).toBe(true);
    expect(state.demoActiveKey).toBe('E4');

    // Pressing the expected first note interrupts demo AND advances stepIndex
    state = updateMusicState(state, { type: 'PRESS_KEY', key: 'E4' });
    expect(state.demoPlaying).toBe(false);
    expect(state.demoActiveKey).toBeNull();
    expect(state.stepIndex).toBe(1);
  });

  it('tracks multi-touch and glissando reference counts without stuck notes', () => {
    const tracker = new KeyPressTracker();
    expect(tracker.press('p1', 'C4')).toEqual({ noteOn: 'C4', noteOff: undefined });
    // Second finger on same key does not re-trigger noteOn
    expect(tracker.press('p2', 'C4')).toEqual({ noteOn: undefined, noteOff: undefined });
    // Releasing first finger keeps C4 held
    expect(tracker.release('p1')).toBeNull();
    expect(tracker.getActiveKeys()).toEqual(['C4']);
    // Sliding p2 from C4 to D4 releases C4 and presses D4
    expect(tracker.press('p2', 'D4')).toEqual({ noteOn: 'D4', noteOff: 'C4' });
    expect(tracker.getActiveKeys()).toEqual(['D4']);
    // Emergency blur/cancel releaseAll clears everything
    expect(tracker.releaseAll()).toEqual(['D4']);
    expect(tracker.getActiveKeys()).toEqual([]);
  });

  it('plays Canon demo in both melody and chord modes locked to BPM without rushing or double-striking chord changes', async () => {
    vi.useFakeTimers();
    const prevWindow = globalThis.window;
    const prevFetch = globalThis.fetch;
    globalThis.window = globalThis;
    globalThis.fetch = () => Promise.resolve({ ok: false });

    const noopParam = () => ({
      value: 0,
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
      cancelScheduledValues() {},
    });
    const fakeNode = () => ({ connect() {}, disconnect() {} });
    const ctx = {
      currentTime: 0,
      state: 'running',
      sampleRate: 44100,
      destination: fakeNode(),
      resume: () => Promise.resolve(),
      createGain: () => ({ ...fakeNode(), gain: noopParam() }),
      createDynamicsCompressor: () => ({
        ...fakeNode(),
        threshold: noopParam(),
        knee: noopParam(),
        ratio: noopParam(),
        attack: noopParam(),
        release: noopParam(),
      }),
      createConvolver: () => fakeNode(),
      createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
      createBufferSource: () => ({
        ...fakeNode(),
        playbackRate: noopParam(),
        detune: noopParam(),
        start() {},
        stop() {},
      }),
      createBiquadFilter: () => ({ ...fakeNode(), frequency: noopParam(), Q: noopParam() }),
      createOscillator: () => ({
        ...fakeNode(),
        frequency: noopParam(),
        start() {},
        stop() {},
      }),
    };

    try {
      const canon = SONG_BY_ID.canon;
      const beatSec = 60 / canon.bpm;
      const engine = new PianoEngine(() => ctx);
      const leadHits = [];
      const origPlay = engine.playSingleTone.bind(engine);
      engine.playSingleTone = (c, d, r, trig, note, timbre, delay = 0, gain = 1, opts) => {
        if (gain === 1.06) {
          leadHits.push({ sec: c.currentTime + delay, note });
        }
        return origPlay(c, d, r, trig, note, timbre, delay, gain, opts);
      };

      const chordStarts = [];
      engine.playDemo(
        canon,
        'piano',
        {
          onNoteOn: (k) => chordStarts.push({ sec: ctx.currentTime, key: k }),
          onNoteOff: () => {},
          onComplete: () => {},
        },
        { chordMode: true },
      );

      const totalMs = Math.ceil((100 * beatSec + 1) * 1000);
      for (let step = 0; step < totalMs; step += 5) {
        await vi.advanceTimersByTimeAsync(5);
        ctx.currentTime += 0.005;
      }

      // Exactly 49 chord triggers and 174 right-hand lead notes (zero extra re-looped notes before chord boundary!)
      expect(chordStarts).toHaveLength(canon.chords.length);
      expect(leadHits).toHaveLength(canon.notes.length);

      // Every lead note lands squarely on its 16th-note grid slot without rushing
      let cursor = 0;
      canon.notes.forEach((expectedNote, idx) => {
        const hit = leadHits[idx];
        expect(hit.note).toBe(expectedNote.key);
        const expectedSec = 0.08 + cursor * beatSec;
        expect(Math.abs(hit.sec - expectedSec)).toBeLessThan(0.015);
        cursor += expectedNote.beats;
      });
    } finally {
      vi.useRealTimers();
      globalThis.window = prevWindow;
      globalThis.fetch = prevFetch;
    }
  });
});
