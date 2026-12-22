import {
  BLACK_KEYS,
  SONG_BY_ID,
  WHITE_KEYS,
  WHITE_KEY_COUNT,
  type ChordStyle,
  type InstrumentId,
  type KeyId,
  type SongId,
  type SongNote,
  type TimbreId,
} from './songs';

export type MusicMode = 'free' | 'guided';

export interface MusicState {
  instrument: InstrumentId;
  mode: MusicMode;
  chordMode: boolean;
  chordStyle: ChordStyle;
  selectedSongId: SongId | null;
  stepIndex: number;
  demoPlaying: boolean;
  demoActiveKey: KeyId | null;
  timbre: TimbreId;
  celebrating: boolean;
  celebrationCount: number;
}

export type MusicAction =
  | { type: 'SELECT_SONG'; songId: SongId }
  | { type: 'SET_FREE_MODE' }
  | { type: 'TOGGLE_CHORD_MODE' }
  | { type: 'TOGGLE_CHORD_STYLE' }
  | { type: 'SET_TIMBRE'; timbre: TimbreId }
  | { type: 'START_DEMO' }
  | { type: 'DEMO_NOTE'; key: KeyId | null }
  | { type: 'STOP_DEMO' }
  | { type: 'PRESS_KEY'; key: KeyId }
  | { type: 'REPLAY_SONG' }
  | { type: 'END_CELEBRATION' };

export function initialMusicState(): MusicState {
  return {
    instrument: 'piano',
    mode: 'free',
    chordMode: false,
    chordStyle: 'arpeggio',
    selectedSongId: null,
    stepIndex: 0,
    demoPlaying: false,
    demoActiveKey: null,
    timbre: 'piano',
    celebrating: false,
    celebrationCount: 0,
  };
}

export function getActiveSongTrack(state: MusicState): readonly SongNote[] {
  if (!state.selectedSongId) return [];
  const song = SONG_BY_ID[state.selectedSongId];
  return state.chordMode ? song.chords : song.notes;
}

export function getTargetKey(state: MusicState): KeyId | null {
  if (state.mode !== 'guided' || !state.selectedSongId || state.celebrating) return null;
  const track = getActiveSongTrack(state);
  return track[state.stepIndex]?.key ?? null;
}

/**
 * Counts how many consecutive times the current target key must be pressed starting at stepIndex
 * (e.g. Ode to Joy opens with E4, E4 -> returns 2 on step 0, then 1 on step 1).
 */
export function getTargetRepeatCount(state: MusicState): number {
  const target = getTargetKey(state);
  if (!target || !state.selectedSongId) return 0;
  const track = getActiveSongTrack(state);
  let count = 0;
  for (let i = state.stepIndex; i < track.length; i++) {
    if (track[i]?.key !== target) break;
    count += 1;
  }
  return count;
}

export function getSongProgress(state: MusicState): { current: number; total: number } {
  if (state.mode !== 'guided' || !state.selectedSongId) {
    return { current: 0, total: 0 };
  }
  const total = getActiveSongTrack(state).length;
  return {
    current: state.celebrating ? total : Math.min(state.stepIndex, total),
    total,
  };
}

export function updateMusicState(state: MusicState, action: MusicAction): MusicState {
  switch (action.type) {
    case 'SELECT_SONG': {
      // Tapping the currently active song toggles back to Free Play for zero-literacy toddlers
      if (state.mode === 'guided' && state.selectedSongId === action.songId && !state.celebrating) {
        return {
          ...state,
          mode: 'free',
          selectedSongId: null,
          stepIndex: 0,
          demoPlaying: false,
          demoActiveKey: null,
          celebrating: false,
        };
      }
      return {
        ...state,
        mode: 'guided',
        selectedSongId: action.songId,
        stepIndex: 0,
        demoPlaying: false,
        demoActiveKey: null,
        celebrating: false,
      };
    }

    case 'SET_FREE_MODE':
      return {
        ...state,
        mode: 'free',
        selectedSongId: null,
        stepIndex: 0,
        demoPlaying: false,
        demoActiveKey: null,
        celebrating: false,
      };

    case 'TOGGLE_CHORD_MODE': {
      return {
        ...state,
        chordMode: !state.chordMode,
        // Keep selected song active (compatible!) and restart step progress cleanly on the new track
        stepIndex: 0,
        demoPlaying: false,
        demoActiveKey: null,
        celebrating: false,
      };
    }

    case 'TOGGLE_CHORD_STYLE':
      return {
        ...state,
        chordStyle: state.chordStyle === 'arpeggio' ? 'strum' : 'arpeggio',
      };

    case 'SET_TIMBRE':
      return {
        ...state,
        timbre: action.timbre,
      };

    case 'START_DEMO': {
      if (!state.selectedSongId) return state;
      return {
        ...state,
        mode: 'guided',
        demoPlaying: true,
        demoActiveKey: null,
        celebrating: false,
      };
    }

    case 'DEMO_NOTE': {
      if (!state.demoPlaying) return state;
      return {
        ...state,
        demoActiveKey: action.key,
      };
    }

    case 'STOP_DEMO':
      if (!state.demoPlaying && state.demoActiveKey === null) return state;
      return {
        ...state,
        demoPlaying: false,
        demoActiveKey: null,
      };

    case 'PRESS_KEY': {
      const baseState = state.demoPlaying
        ? { ...state, demoPlaying: false, demoActiveKey: null }
        : state;

      if (baseState.mode !== 'guided' || !baseState.selectedSongId) {
        return baseState;
      }

      if (baseState.celebrating) {
        // Pressing any key after celebration lets the child keep playing freely on the same song or replay
        const track = getActiveSongTrack(baseState);
        const firstKey = track[0]?.key;
        if (firstKey && action.key === firstKey) {
          return {
            ...baseState,
            celebrating: false,
            stepIndex: track.length > 1 ? 1 : 0,
          };
        }
        return {
          ...baseState,
          celebrating: false,
          stepIndex: 0,
        };
      }

      const track = getActiveSongTrack(baseState);
      const expected = track[baseState.stepIndex]?.key;
      if (!expected || action.key !== expected) {
        // Zero-punishment: wrong key still plays sound, target stays lit and waiting
        return baseState;
      }

      const nextIndex = baseState.stepIndex + 1;
      if (nextIndex >= track.length) {
        return {
          ...baseState,
          stepIndex: track.length,
          celebrating: true,
          celebrationCount: baseState.celebrationCount + 1,
        };
      }

      return {
        ...baseState,
        stepIndex: nextIndex,
      };
    }

    case 'REPLAY_SONG':
      if (!state.selectedSongId) return state;
      return {
        ...state,
        mode: 'guided',
        stepIndex: 0,
        demoPlaying: false,
        demoActiveKey: null,
        celebrating: false,
      };

    case 'END_CELEBRATION':
      if (!state.celebrating) return state;
      return {
        ...state,
        celebrating: false,
        stepIndex: 0,
      };
  }
}

export interface KeyboardRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const BLACK_KEY_HEIGHT_RATIO = 0.56;
export const BLACK_KEY_WIDTH_RATIO_NORMAL = 0.6;
export const BLACK_KEY_WIDTH_RATIO_NARROW = 0.54;
export const HYSTERESIS_PX = 2;

export function getBlackKeyWidthRatio(isNarrowPortrait: boolean): number {
  return isNarrowPortrait ? BLACK_KEY_WIDTH_RATIO_NARROW : BLACK_KEY_WIDTH_RATIO_NORMAL;
}

/**
 * Pure geometric hitbox resolver for container-level multi-touch & glissando.
 * - Black keys occupy top 56% of keyboard height; narrow portrait shrinks hit width by 2px per side.
 * - Horizontal 2px hysteresis keeps finger wobble on key seams from re-triggering adjacent keys.
 */
export function resolveKeyAtPoint(
  clientX: number,
  clientY: number,
  rect: KeyboardRect,
  isNarrowPortrait: boolean,
  previousKey: KeyId | null = null,
): KeyId | null {
  if (rect.width <= 0 || rect.height <= 0) return null;
  const relX = clientX - rect.left;
  const relY = clientY - rect.top;
  if (relX < 0 || relX > rect.width || relY < 0 || relY > rect.height) {
    return null;
  }

  const whiteWidth = rect.width / WHITE_KEY_COUNT;
  const blackHeight = rect.height * BLACK_KEY_HEIGHT_RATIO;
  const blackWidth = whiteWidth * getBlackKeyWidthRatio(isNarrowPortrait);
  const hitInset = isNarrowPortrait ? 2 : 0;

  if (relY <= blackHeight) {
    for (const key of BLACK_KEYS) {
      const center = (key.blackCenterWhiteUnits ?? 0) * whiteWidth;
      const half = Math.max(4, blackWidth / 2 - hitInset);
      const pad = previousKey === key.id ? HYSTERESIS_PX : 0;
      if (relX >= center - half - pad && relX <= center + half + pad) {
        return key.id;
      }
    }
  }

  // Hysteresis check for previously active white key near seam
  if (previousKey) {
    const prevSpec = WHITE_KEYS.find((k) => k.id === previousKey);
    if (prevSpec) {
      const left = prevSpec.whiteIndex * whiteWidth - HYSTERESIS_PX;
      const right = (prevSpec.whiteIndex + 1) * whiteWidth + HYSTERESIS_PX;
      if (relX >= left && relX <= right) {
        return prevSpec.id;
      }
    }
  }

  const idx = Math.min(WHITE_KEY_COUNT - 1, Math.max(0, Math.floor(relX / whiteWidth)));
  return WHITE_KEYS[idx]?.id ?? null;
}

/**
 * Pure reference-counted multi-touch & desktop keyboard tracker.
 * Ensures two fingers holding the same key won't cut the note when one lifts.
 */
export class KeyPressTracker {
  private readonly sources = new Map<string, KeyId>();
  private readonly counts = new Map<KeyId, number>();

  press(sourceId: string, keyId: KeyId): { noteOn?: KeyId; noteOff?: KeyId } {
    const prev = this.sources.get(sourceId);
    if (prev === keyId) return {};

    let noteOff: KeyId | undefined;
    if (prev) {
      const nextCount = (this.counts.get(prev) ?? 1) - 1;
      if (nextCount <= 0) {
        this.counts.delete(prev);
        noteOff = prev;
      } else {
        this.counts.set(prev, nextCount);
      }
    }

    this.sources.set(sourceId, keyId);
    const prevCount = this.counts.get(keyId) ?? 0;
    this.counts.set(keyId, prevCount + 1);
    const noteOn = prevCount === 0 ? keyId : undefined;
    return { noteOn, noteOff };
  }

  release(sourceId: string): KeyId | null {
    const prev = this.sources.get(sourceId);
    if (!prev) return null;
    this.sources.delete(sourceId);
    const nextCount = (this.counts.get(prev) ?? 1) - 1;
    if (nextCount <= 0) {
      this.counts.delete(prev);
      return prev;
    }
    this.counts.set(prev, nextCount);
    return null;
  }

  releaseAll(): KeyId[] {
    const active = [...this.counts.keys()];
    this.sources.clear();
    this.counts.clear();
    return active;
  }

  getActiveKeys(): KeyId[] {
    return [...this.counts.keys()];
  }

  getSourceKey(sourceId: string): KeyId | null {
    return this.sources.get(sourceId) ?? null;
  }
}
