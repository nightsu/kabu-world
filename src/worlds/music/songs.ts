export type KeyId =
  | 'G3'
  | 'Gs3'
  | 'A3'
  | 'As3'
  | 'B3'
  | 'C4'
  | 'Cs4'
  | 'D4'
  | 'Ds4'
  | 'E4'
  | 'F4'
  | 'Fs4'
  | 'G4'
  | 'Gs4'
  | 'A4'
  | 'As4'
  | 'B4'
  | 'C5';

export type TimbreId = 'piano' | 'violin' | 'guitar' | 'ukulele';
export type ChordStyle = 'arpeggio' | 'strum';
export type RhythmPreset = 'folk' | 'bouncy' | 'playful' | 'lullaby' | 'march' | 'waltz';
export type SongId = 'ode' | 'hands' | 'daoxiang' | 'young' | 'canon' | 'twinkle' | 'tiger';
export type InstrumentId = 'piano';

export interface PianoKeySpec {
  id: KeyId;
  midi: number;
  freq: number;
  type: 'white' | 'black';
  /** 0..10 for white keys; left-adjacent white key index for black keys */
  whiteIndex: number;
  /** Horizontal center of black key as a fraction of white-key width from the start of the keyboard */
  blackCenterWhiteUnits?: number;
  rainbowColor: string;
  rainbowGlow: string;
  desktopKey: string;
  label: string;
  /** Jianpu degree digit for white keys ('1'..'7') */
  jianpu?: string;
  /** Octave dot for Jianpu: -1 = low dot below, 0 = middle, 1 = high dot above */
  jianpuOctave?: -1 | 0 | 1;
  /** Short chord symbol shown on white keys in chord mode */
  chordLabel?: string;
}

function midiToFreq(midi: number): number {
  return Number((440 * Math.pow(2, (midi - 69) / 12)).toFixed(2));
}

export const WHITE_KEY_COUNT = 11;

export const PIANO_KEYS: readonly PianoKeySpec[] = [
  {
    id: 'G3',
    midi: 55,
    freq: midiToFreq(55),
    type: 'white',
    whiteIndex: 0,
    rainbowColor: '#F39C82',
    rainbowGlow: 'rgba(243, 156, 130, 0.55)',
    desktopKey: 'a',
    label: '低音Sol',
    jianpu: '5',
    jianpuOctave: -1,
    chordLabel: 'G',
  },
  {
    id: 'Gs3',
    midi: 56,
    freq: midiToFreq(56),
    type: 'black',
    whiteIndex: 0,
    blackCenterWhiteUnits: 1.0,
    rainbowColor: '#E58A70',
    rainbowGlow: 'rgba(229, 138, 112, 0.5)',
    desktopKey: 'w',
    label: '升低音Sol',
  },
  {
    id: 'A3',
    midi: 57,
    freq: midiToFreq(57),
    type: 'white',
    whiteIndex: 1,
    rainbowColor: '#F6B87A',
    rainbowGlow: 'rgba(246, 184, 122, 0.55)',
    desktopKey: 's',
    label: '低音La',
    jianpu: '6',
    jianpuOctave: -1,
    chordLabel: 'Am',
  },
  {
    id: 'As3',
    midi: 58,
    freq: midiToFreq(58),
    type: 'black',
    whiteIndex: 1,
    blackCenterWhiteUnits: 2.04,
    rainbowColor: '#E8A568',
    rainbowGlow: 'rgba(232, 165, 104, 0.5)',
    desktopKey: 'e',
    label: '升低音La',
  },
  {
    id: 'B3',
    midi: 59,
    freq: midiToFreq(59),
    type: 'white',
    whiteIndex: 2,
    rainbowColor: '#F5D678',
    rainbowGlow: 'rgba(245, 214, 120, 0.55)',
    desktopKey: 'd',
    label: '低音Si',
    jianpu: '7',
    jianpuOctave: -1,
    chordLabel: 'G/B',
  },
  {
    id: 'C4',
    midi: 60,
    freq: midiToFreq(60),
    type: 'white',
    whiteIndex: 3,
    rainbowColor: '#EE858B',
    rainbowGlow: 'rgba(238, 133, 139, 0.55)',
    desktopKey: 'f',
    label: '中央Do',
    jianpu: '1',
    jianpuOctave: 0,
    chordLabel: 'C',
  },
  {
    id: 'Cs4',
    midi: 61,
    freq: midiToFreq(61),
    type: 'black',
    whiteIndex: 3,
    blackCenterWhiteUnits: 3.94,
    rainbowColor: '#DF747B',
    rainbowGlow: 'rgba(223, 116, 123, 0.5)',
    desktopKey: 't',
    label: '升Do',
  },
  {
    id: 'D4',
    midi: 62,
    freq: midiToFreq(62),
    type: 'white',
    whiteIndex: 4,
    rainbowColor: '#F4AF76',
    rainbowGlow: 'rgba(244, 175, 118, 0.55)',
    desktopKey: 'g',
    label: 'Re',
    jianpu: '2',
    jianpuOctave: 0,
    chordLabel: 'Dm',
  },
  {
    id: 'Ds4',
    midi: 63,
    freq: midiToFreq(63),
    type: 'black',
    whiteIndex: 4,
    blackCenterWhiteUnits: 5.06,
    rainbowColor: '#E49C64',
    rainbowGlow: 'rgba(228, 156, 100, 0.5)',
    desktopKey: 'y',
    label: '升Re',
  },
  {
    id: 'E4',
    midi: 64,
    freq: midiToFreq(64),
    type: 'white',
    whiteIndex: 5,
    rainbowColor: '#EED46C',
    rainbowGlow: 'rgba(238, 212, 108, 0.55)',
    desktopKey: 'h',
    label: 'Mi',
    jianpu: '3',
    jianpuOctave: 0,
    chordLabel: 'Em',
  },
  {
    id: 'F4',
    midi: 65,
    freq: midiToFreq(65),
    type: 'white',
    whiteIndex: 6,
    rainbowColor: '#93CE9A',
    rainbowGlow: 'rgba(147, 206, 154, 0.55)',
    desktopKey: 'j',
    label: 'Fa',
    jianpu: '4',
    jianpuOctave: 0,
    chordLabel: 'F',
  },
  {
    id: 'Fs4',
    midi: 66,
    freq: midiToFreq(66),
    type: 'black',
    whiteIndex: 6,
    blackCenterWhiteUnits: 6.94,
    rainbowColor: '#7FC087',
    rainbowGlow: 'rgba(127, 192, 135, 0.5)',
    desktopKey: 'i',
    label: '升Fa',
  },
  {
    id: 'G4',
    midi: 67,
    freq: midiToFreq(67),
    type: 'white',
    whiteIndex: 7,
    rainbowColor: '#7EC4D9',
    rainbowGlow: 'rgba(126, 196, 217, 0.55)',
    desktopKey: 'k',
    label: 'Sol',
    jianpu: '5',
    jianpuOctave: 0,
    chordLabel: 'G',
  },
  {
    id: 'Gs4',
    midi: 68,
    freq: midiToFreq(68),
    type: 'black',
    whiteIndex: 7,
    blackCenterWhiteUnits: 8.0,
    rainbowColor: '#6BB4CA',
    rainbowGlow: 'rgba(107, 180, 202, 0.5)',
    desktopKey: 'o',
    label: '升Sol',
  },
  {
    id: 'A4',
    midi: 69,
    freq: midiToFreq(69),
    type: 'white',
    whiteIndex: 8,
    rainbowColor: '#99AEE8',
    rainbowGlow: 'rgba(153, 174, 232, 0.55)',
    desktopKey: 'l',
    label: 'La',
    jianpu: '6',
    jianpuOctave: 0,
    chordLabel: 'Am',
  },
  {
    id: 'As4',
    midi: 70,
    freq: midiToFreq(70),
    type: 'black',
    whiteIndex: 8,
    blackCenterWhiteUnits: 9.06,
    rainbowColor: '#869CD9',
    rainbowGlow: 'rgba(134, 156, 217, 0.5)',
    desktopKey: 'p',
    label: '升La',
  },
  {
    id: 'B4',
    midi: 71,
    freq: midiToFreq(71),
    type: 'white',
    whiteIndex: 9,
    rainbowColor: '#C1A3E2',
    rainbowGlow: 'rgba(193, 163, 226, 0.55)',
    desktopKey: ';',
    label: 'Si',
    jianpu: '7',
    jianpuOctave: 0,
    chordLabel: 'G/B',
  },
  {
    id: 'C5',
    midi: 72,
    freq: midiToFreq(72),
    type: 'white',
    whiteIndex: 10,
    rainbowColor: '#EA9EC6',
    rainbowGlow: 'rgba(234, 158, 198, 0.55)',
    desktopKey: "'",
    label: '高音Do',
    jianpu: '1',
    jianpuOctave: 1,
    chordLabel: 'C',
  },
] as const;

export const WHITE_KEYS = PIANO_KEYS.filter((k) => k.type === 'white');
export const BLACK_KEYS = PIANO_KEYS.filter((k) => k.type === 'black');

export const KEY_BY_ID: Readonly<Record<KeyId, PianoKeySpec>> = Object.fromEntries(
  PIANO_KEYS.map((key) => [key.id, key]),
) as Record<KeyId, PianoKeySpec>;

export const KEY_BY_DESKTOP: Readonly<Record<string, KeyId>> = Object.fromEntries(
  PIANO_KEYS.map((key) => [key.desktopKey, key.id]),
);

export function getKeyNormalizedPitch(keyId: KeyId): number {
  const spec = KEY_BY_ID[keyId];
  return (spec.midi - 55) / (72 - 55);
}

export interface TimbreSpec {
  id: TimbreId;
  index: number;
  label: string;
  accent: string;
  voiceId: string;
}

export const TIMBRES: readonly TimbreSpec[] = [
  { id: 'piano', index: 0, label: '钢琴音色', accent: '#E59B6F', voiceId: 'music-timbre-piano' },
  {
    id: 'violin',
    index: 1,
    label: '小提琴音色',
    accent: '#C96B7C',
    voiceId: 'music-timbre-violin',
  },
  {
    id: 'guitar',
    index: 2,
    label: '吉他音色',
    accent: '#D9944A',
    voiceId: 'music-timbre-guitar',
  },
  {
    id: 'ukulele',
    index: 3,
    label: '尤克里里音色',
    accent: '#63B59B',
    voiceId: 'music-timbre-ukulele',
  },
] as const;

export const TIMBRE_BY_ID: Readonly<Record<TimbreId, TimbreSpec>> = Object.fromEntries(
  TIMBRES.map((t) => [t.id, t]),
) as Record<TimbreId, TimbreSpec>;

export interface InstrumentSpec {
  id: InstrumentId;
  label: string;
}

/** V2 expansion slot: add xylophone / drums here when new instruments arrive. */
export const INSTRUMENTS: readonly InstrumentSpec[] = [{ id: 'piano', label: '小电子琴' }] as const;

export interface SongNote {
  key: KeyId;
  beats: number;
  /**
   * Optional right-hand lead melody played over this chord bar on the eighth-note grid
   * (length = barSteps, null = sustain/rest). Used for instrumental pieces like Canon in C
   * or guitar intros like 稻香 so single-finger chord taps sound like a full arrangement.
   */
  lead?: readonly (KeyId | null)[];
  /** Optional per-bar accompaniment override (e.g. Verse fingerpicking vs Chorus strumming) */
  styleOverride?: ChordStyle;
  /** Optional per-bar rhythm preset override */
  presetOverride?: RhythmPreset;
}

export interface SongSpec {
  id: SongId;
  label: string;
  bpm: number;
  rhythmPreset: RhythmPreset;
  accent: string;
  voiceId: string;
  notes: readonly SongNote[];
  /** C-major sing-along chord progression (root keys on the 18-key keyboard) */
  chords: readonly SongNote[];
}

export const SONGS: readonly SongSpec[] = [
  {
    id: 'ode',
    label: '欢乐颂',
    bpm: 108,
    rhythmPreset: 'march',
    accent: '#F0AE5B',
    voiceId: 'music-song-ode',
    // Classic Beethoven 9th theme in C major (30 notes, C4-G4, pure white keys)
    notes: [
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 2 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 2 },
    ],
    // 8 bars (32 beats): C(4) G(4) C(4) G(4) | C(4) G(4) C(4) G(2) C(2)
    chords: [
      { key: 'C4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
    ],
  },
  {
    id: 'hands',
    label: '小手拉大手',
    bpm: 116,
    rhythmPreset: 'bouncy',
    accent: '#EC8A9B',
    voiceId: 'music-song-hands',
    // Full verified Fish Leong "小手拉大手" (Ayano Tsuji "Kaze ni Naru") in C major:
    // Verse + Pre-Chorus + Chorus (G3-C5, 100% pure white keys)
    notes: [
      // === 主歌 Verse ===
      // 还记得那场音乐会的烟火: 5- 6- 1 1 2 | 3 6 5 3 2 2 1
      { key: 'G3', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      // 还记得那个凉凉的深秋: 1 2 1 7- 1 | 4 1 3 3 2
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1.5 },
      // 还记得人潮把你推向了我: 2 3 2 1 2 | 5 2 3 2 2 1
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      // 游乐园拥挤的正是时候: 1 2 1 7- 1 | 4 7- 1 2 2 1
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1.5 },
      { key: 'B3', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },

      // === 导歌 Pre-Chorus ===
      // 你大大的勇敢保护着我 / 我小小的关怀喋喋不休:
      // 3 4 3 2 3 | 4 3 2 3 3 | 4 4 5 4 5 4 | 3 2 1 2 2
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      // 感谢我们一起走了那么久 / 又再一次回到凉凉深秋:
      // 3 3 3 2 1 3 | 3 2 2 1 1 | 2 2 2 3 3 2 | 6 5 5 5 6 6 5
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },

      // === 副歌 Chorus ===
      // 给你我的手: 3 4 3 4 5
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 1.5 },
      // 像温柔野兽: 3 4 3 4 5
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 1.5 },
      // 把自由交给草原的辽阔: 5 6 5 6 7 1+ | 3 6 6 5
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'C5', beats: 1.5 },
      { key: 'E4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      // 我们小手拉大手: 1 2 1 4 3 2 1
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1.5 },
      // 今天加油: 4 3 2 1
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      // 向昨天挥挥手: 1 2 6- 6- 1 2 1
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 2 },
    ],
    // Full song chords: Verse + Pre-Chorus + Chorus (4 beats per bar)
    chords: [
      // Verse: C Am F G | Em Am F G C
      { key: 'C4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'F4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'F4', beats: 4 },
      { key: 'G3', beats: 4 },
      // Pre-Chorus: F C Am Dm G
      { key: 'F4', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'D4', beats: 4 },
      { key: 'G3', beats: 4 },
      // Chorus: C G Am G F C Dm G C
      { key: 'C4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'F4', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'D4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'C4', beats: 4 },
    ],
  },
  {
    id: 'daoxiang',
    label: '稻香',
    bpm: 80,
    rhythmPreset: 'folk',
    accent: '#D8B154',
    voiceId: 'music-song-daoxiang',
    // Transposed from the G-key (Capo 2 = A major, 80 BPM) guitar score to C major (pure white keys):
    // G -> C, D/F# -> G/B (B3), Em -> Am (A3), Bm/Bm7 -> Em (E4), Am7 -> Dm (D4), C -> F (F4), D -> G (G3)
    // Includes signature 8-bar Intro + Verse (Part 1 & 2) + Double Chorus + Interlude + Outro!
    notes: [
      // === 前奏 Intro (iconic acoustic riff transposed to C major) ===
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'B4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'C5', beats: 0.5 },
      { key: 'G3', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },

      // === 主歌 Verse ===
      // 对这个世界如果你有太多的抱怨
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      // 跌倒了就不敢继续往前走
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      // 为什么人要这么的脆弱堕落
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 2 },
      // 请你打开电视看看 多少人为生命在努力勇敢的走下去
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      // 我们是不是该知足
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      // 珍惜一切就算没有拥有
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'C4', beats: 2 },

      // === 副歌 1 Chorus Part 1 ===
      // 还记得你说家是唯一的城堡: 3 5 | 5 5 5 5 5 5 5 5 3 2 1
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      // 随着稻香河流继续奔跑: 1 3 3 3 3 3 3 3 3 1 6-
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      // 微微笑 小时候的梦我知道: 6- 1 1 1 1 2 2 2 1 3 3
      { key: 'A3', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 2 },

      // === 副歌 2 Chorus Part 2 ===
      // 不要哭让萤火虫带着你逃跑: 3 5 | 5 5 5 5 5 5 5 5 3 2 1
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      // 乡间的歌谣永远的依靠: 1 3 3 3 3 3 3 3 3 1 6-
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      // 回家吧 回到最初的美好: 6- 1 1 1 1 2 2 2 1
      { key: 'A3', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 1.5 },
      { key: 'C4', beats: 2 },
    ],
    // Exact C-major transposition of the uploaded Ask guitar arrangement (4/4, 80 BPM):
    // G->C(C4), D/F#->G/B(B3), Em->Am(A3), Bm/Bm7->Em(E4), Am7->Dm(D4), C->F(F4), D->G(G3)
    chords: [
      // === 前奏 Intro (Bars 1-8): 2x [C - G/B | Am - Em | Dm - G | C(3) - G(1)] with signature guitar riff ===
      // Bars 1-4
      { key: 'C4', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'A4', 'G4'] },
      { key: 'B3', beats: 2, styleOverride: 'arpeggio', lead: [null, null, null, 'G4'] },
      { key: 'A3', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'E4', 'G4'] },
      { key: 'E4', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'G4', 'B4'] },
      { key: 'D4', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'A4', null] },
      { key: 'G3', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'D4', 'G4'] },
      {
        key: 'C4',
        beats: 3,
        styleOverride: 'arpeggio',
        lead: [null, null, 'A4', 'G4', 'A4', 'G4'],
      },
      { key: 'G3', beats: 1, styleOverride: 'strum' },
      // Bars 5-8
      { key: 'C4', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'A4', 'G4'] },
      { key: 'B3', beats: 2, styleOverride: 'arpeggio', lead: [null, null, null, 'G4'] },
      { key: 'A3', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'E4', 'G4'] },
      { key: 'E4', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'G4', 'B4'] },
      { key: 'D4', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'A4', null] },
      { key: 'G3', beats: 2, styleOverride: 'arpeggio', lead: [null, null, 'D4', 'G4'] },
      {
        key: 'C4',
        beats: 3,
        styleOverride: 'arpeggio',
        lead: [null, null, 'A4', 'G4', 'A4', 'G4'],
      },
      { key: 'G3', beats: 1, styleOverride: 'strum' },

      // === 主歌 Verse 1 (Bars 9-12): 对这个世界如果你有太多的抱怨…为什么人要这么的脆弱堕落 ===
      { key: 'C4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'B3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'A3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'E4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'F4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'G3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'C4', beats: 4, styleOverride: 'arpeggio' },

      // === 主歌 Verse 2 (Bars 13-16): 请你打开电视看看…珍惜一切就算没有拥有 ===
      { key: 'C4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'B3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'A3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'E4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'F4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'G3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'C4', beats: 4, styleOverride: 'arpeggio' },

      // === 副歌 Chorus 1 (Bars 17-20): 还记得你说家是唯一的城堡…小时候的梦我知道 (扫弦) ===
      { key: 'C4', beats: 2, styleOverride: 'strum' },
      { key: 'G3', beats: 2, styleOverride: 'strum' },
      { key: 'A3', beats: 2, styleOverride: 'strum' },
      { key: 'E4', beats: 2, styleOverride: 'strum' },
      { key: 'F4', beats: 2, styleOverride: 'strum' },
      { key: 'G3', beats: 2, styleOverride: 'strum' },
      { key: 'C4', beats: 4, styleOverride: 'strum' },

      // === 副歌 Chorus 2 (Bars 21-24): 不要哭让萤火虫带着你逃跑…回家吧回到最初的美好 (扫弦) ===
      { key: 'C4', beats: 2, styleOverride: 'strum' },
      { key: 'G3', beats: 2, styleOverride: 'strum' },
      { key: 'A3', beats: 2, styleOverride: 'strum' },
      { key: 'E4', beats: 2, styleOverride: 'strum' },
      { key: 'F4', beats: 2, styleOverride: 'strum' },
      { key: 'G3', beats: 2, styleOverride: 'strum' },
      { key: 'C4', beats: 4, styleOverride: 'strum' },

      // === 尾奏 Outro (Bars 46-49): C - G/B | Am - Em | F - G | C (轻柔分解收尾) ===
      { key: 'C4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'B3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'A3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'E4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'F4', beats: 2, styleOverride: 'arpeggio' },
      { key: 'G3', beats: 2, styleOverride: 'arpeggio' },
      { key: 'C4', beats: 4, styleOverride: 'arpeggio' },
    ],
  },
  {
    id: 'twinkle',
    label: '小星星',
    bpm: 104,
    rhythmPreset: 'lullaby',
    accent: '#7CA8E4',
    voiceId: 'music-song-twinkle',
    // Twinkle Twinkle Little Star (42 notes, C4-A4, pure white keys)
    notes: [
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 2 },
      { key: 'F4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 2 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 2 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 2 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 2 },
      { key: 'F4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 2 },
    ],
    // Complete 12 bars (48 beats) matching all 3 phrases of Twinkle Twinkle
    chords: [
      // Phrase 1: C C G G | A A G- | F F E E | D D C-
      { key: 'C4', beats: 4 },
      { key: 'F4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
      // Phrase 2: G G F F | E E D- | G G F F | E E D-
      { key: 'C4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      // Phrase 3: C C G G | A A G- | F F E E | D D C-
      { key: 'C4', beats: 4 },
      { key: 'F4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
    ],
  },
  {
    id: 'tiger',
    label: '两只老虎',
    bpm: 112,
    rhythmPreset: 'playful',
    accent: '#E8955A',
    voiceId: 'music-song-tiger',
    // Frere Jacques / Two Tigers (32 notes, G3-A4, pure white keys)
    notes: [
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 2 },
      { key: 'E4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 2 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'G3', beats: 1 },
      { key: 'C4', beats: 2 },
      { key: 'D4', beats: 1 },
      { key: 'G3', beats: 1 },
      { key: 'C4', beats: 2 },
    ],
    // Complete 8 bars (32 beats): 两只老虎(C) 两只老虎(C) 跑得快(C->G) 跑得快(C->G) 一只没有耳朵(G->C) 一只没有尾巴(G->C) 真奇怪(G->C) 真奇怪(G->C)
    chords: [
      { key: 'C4', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 2 },
    ],
  },
  {
    id: 'young',
    label: 'Young and Beautiful',
    bpm: 78,
    rhythmPreset: 'lullaby',
    accent: '#C48CE0',
    voiceId: 'music-song-young',
    // Lana Del Rey "Young and Beautiful" transposed to C major / A minor (pure white keys, G3-C5):
    // Verse ("I've seen the world...") + Chorus ("Will you still love me when I'm no longer young and beautiful...")
    // + Bridge ("Dear Lord, when I get to heaven...") + Final Chorus
    notes: [
      // === 主歌 Verse ===
      // I've seen the world, done it all, had my cake now: 1 3 2 1 | 3 2 1 | 3 2 1 6-
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 2 },
      // Diamonds, brilliant, and Bel Air now: 3 2 1 3 2 1 | 3 2 1 6-
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 2 },
      // Hot summer nights, mid-July, when you and I were forever wild:
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'A3', beats: 1.5 },
      { key: 'G3', beats: 1.5 },

      // === 副歌 Chorus ===
      // Will you still love me when I'm no longer young and beautiful:
      // 3 3 3 5 3 | 3 3 3 5 3 | 3 2 1 2 1 6-
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 1.5 },
      // Will you still love me when I got nothing but my aching soul:
      // 3 3 3 5 3 | 3 3 3 5 3 | 3 2 1 2 1 6-
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 1.5 },
      // I know you will, I know you will, I know that you will:
      // 1 2 3 5 | 1 2 3 5 | 5 4 3 2 1
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 2 },
      // Will you still love me when I'm no longer beautiful:
      // 3 3 3 5 3 | 3 2 1 2 1 6-
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'E4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 2 },

      // === 桥段 Bridge ===
      // Dear Lord, when I get to heaven, please let me bring my man:
      // 5 1+ | 7 6 5 6 5 | 5 1+ 7 6 5 3
      { key: 'G4', beats: 1 },
      { key: 'C5', beats: 1.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'C5', beats: 1 },
      { key: 'B4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'E4', beats: 2 },
      // When he comes tell me that you'll let him in, Father tell me if you can:
      // 3 5 6 | 6 5 4 3 2 1 | 1 2 3 2 1 6-
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 1.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 2 },
    ],
    // Full C-major / A-minor sing-along chord progression (4 beats per bar):
    // Verse: C Em Am F (x2) | Chorus: C Em Am G | C Em Am G | F G Am G | C Em Am G | Bridge: F G Am Em | F G C Am
    chords: [
      // Verse 1
      { key: 'C4', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'F4', beats: 4 },
      // Verse 2
      { key: 'C4', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'F4', beats: 4 },
      // Chorus 1 ("Will you still love me when I'm no longer young and beautiful")
      { key: 'C4', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'G3', beats: 4 },
      // Chorus 2 ("Will you still love me when I got nothing but my aching soul")
      { key: 'C4', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'G3', beats: 4 },
      // Chorus 3 ("I know you will, I know you will, I know that you will")
      { key: 'F4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'G3', beats: 4 },
      // Chorus 4 ("Will you still love me when I'm no longer beautiful")
      { key: 'C4', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'G3', beats: 4 },
      // Bridge ("Dear Lord, when I get to heaven...")
      { key: 'F4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'A3', beats: 4 },
      { key: 'E4', beats: 4 },
      { key: 'F4', beats: 4 },
      { key: 'G3', beats: 4 },
      { key: 'C4', beats: 4 },
      { key: 'A3', beats: 4 },
    ],
  },
  {
    id: 'canon',
    label: '卡农',
    bpm: 72,
    rhythmPreset: 'lullaby',
    accent: '#78B7B2',
    voiceId: 'music-song-canon',
    // Strictly transcribed from yopu.co/view/BXjKgagP (Pachelbel Canon Piano Solo, 93 measures, D->C major,
    // shifted down 1 octave where needed to fit pure white keys G3-C5):
    // Part A (m.5-8 Theme) -> Part B (m.13-24 Lyrical Solo) -> Part C-1 (m.25-32 Syncopated Melody)
    // -> Part D-1 (m.33-36 Iconic 16th-Note Climax) -> Part D-2 (m.41-48 Full 16th-Note Climax Reprise)
    // -> Part E-1 (m.69-72 Virtuoso Bounce) -> Part F (m.85-93 Serene Return & Finale)
    notes: [
      // === Part A (m.5-8): Classic Half-Note Theme (E-D-C-B-A-G-A-B) ===
      { key: 'E4', beats: 2 },
      { key: 'D4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'B3', beats: 2 },

      // === Part B (m.13-20): Lyrical Piano Solo ===
      // m.13-16: C5-B4-F4 | C5-E5-G5-A5 -> down 1 octave: C4-E4-G4-A4 | F4-C4-E4 | F4-C4-B3
      { key: 'C5', beats: 2 },
      { key: 'B4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      // m.17-20: C4-B3-C4-G3-B3 | C4-E4-G4-E4-G4-A4 | F4-E4-D4-F4 | E4-D4-C4-B3 | A3-F4-C5-B4
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'G3', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'C5', beats: 1 },
      { key: 'F4', beats: 0.5 },
      { key: 'C5', beats: 0.5 },
      { key: 'B4', beats: 1 },

      // === Part C-1 (m.25-32): Iconic Syncopated Melody ===
      // m.25-28: E4-G4-E4-C4 | D4-E4-F4-E4-D4 | C4-C4-B3-C4 | B3-G3-E4-G4 | A3-B3-C4-G3 | A3-F4-A4-C5 | B4-C5-D4-G4
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'G3', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'C5', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'C5', beats: 0.5 },
      { key: 'G4', beats: 0.5 },

      // === Part D-1 (m.33-36): The Famous 16th-Note Chorus (yopu exact notes, 1 octave down) ===
      // m.33 [C | G]: G4 E4 F4 G4 E4 F4 G4 | G3 A3 B3 C4 D4 E4 F4
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.5 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'G3', beats: 0.25 },
      { key: 'A3', beats: 0.25 },
      { key: 'B3', beats: 0.25 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      // m.34 [Am | Em]: E4 C4 D4 E4 | E4 F4 G4 A4 G4 F4 G4 C5 B4 C5
      { key: 'E4', beats: 0.5 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      // m.35 [F | C]: A4 C5 B4 A4 | G4 F4 G4 F4 E4 F4 G4 A4 B4 C5
      { key: 'A4', beats: 0.5 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      // m.36 [F | G]: A4 C5 B4 C5 | B4 C5 B4 A4 B4 C5 D4 E4 F4 G4
      { key: 'A4', beats: 0.5 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.5 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },

      // === Part D-2 (m.45-48): Second Climax Variation (yopu exact notes) ===
      // m.45 [C | G]: E4 C4 D4 E4 D4 C4 D4 | B3 C4 D4 E4 D4 C4 B3
      { key: 'E4', beats: 0.5 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'B3', beats: 0.25 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 0.25 },
      { key: 'B3', beats: 0.25 },
      // m.46 [Am | Em]: C5 A4 B4 C5 | C4 D4 E4 F4 E4 D4 E4 C5 B4 C5
      { key: 'C5', beats: 0.5 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.5 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      // m.47 [F | C]: A4 C5 B4 A4 | G4 F4 G4 F4 E4 F4 G4 A4 B4 C5
      { key: 'A4', beats: 0.5 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      // m.48 [F | G]: A4 C5 B4 C5 | B4 A4 B4 C5 D4 C4 B3 C4 A3 B3
      { key: 'A4', beats: 0.5 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.5 },
      { key: 'B4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      { key: 'B4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.5 },

      // === Part F (m.85-93): Serene Return & Warm C5 Finale ===
      { key: 'E4', beats: 2 },
      { key: 'D4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'C5', beats: 4 },
    ],
    // Full two-hand single-finger arrangement (49 bars) strictly aligned with yopu.co/view/BXjKgagP:
    // Part A -> Part B -> Part C-1 -> Part D-1 (16th-note chorus!) -> Part D-2 (16th-note chorus reprise!) -> Part F
    chords: [
      // === Part A (m.5-8): Classic Half-Note Theme ===
      { key: 'C4', beats: 2, lead: ['E4', null, null, null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
      { key: 'A3', beats: 2, lead: ['C4', null, null, null] },
      { key: 'E4', beats: 2, lead: ['B3', null, null, null] },
      { key: 'F4', beats: 2, lead: ['A3', null, null, null] },
      { key: 'C4', beats: 2, lead: ['G3', null, null, null] },
      { key: 'F4', beats: 2, lead: ['A3', null, null, null] },
      { key: 'G3', beats: 2, lead: ['B3', null, null, null] },

      // === Part B (m.17-20): Lyrical Piano Solo ===
      { key: 'C4', beats: 2, lead: ['C4', 'B3', 'C4', null] },
      { key: 'G3', beats: 2, lead: ['G3', 'B3', 'C4', 'E4'] },
      { key: 'A3', beats: 2, lead: ['G4', 'E4', 'G4', 'A4'] },
      { key: 'E4', beats: 2, lead: ['F4', 'E4', 'D4', 'F4'] },
      { key: 'F4', beats: 2, lead: ['E4', 'D4', 'C4', 'B3'] },
      { key: 'C4', beats: 2, lead: ['A3', 'F4', 'C5', null] },
      { key: 'F4', beats: 2, lead: ['F4', 'C5', 'B4', null] },
      { key: 'G3', beats: 2, lead: ['B4', 'C5', 'D4', 'G4'] },

      // === Part C-1 (m.25-28): Syncopated Melody ===
      { key: 'C4', beats: 2, lead: ['E4', 'G4', 'E4', 'C4'] },
      { key: 'G3', beats: 2, lead: ['D4', 'E4', 'F4', 'D4'] },
      { key: 'A3', beats: 2, lead: ['C4', 'C4', 'B3', 'C4'] },
      { key: 'E4', beats: 2, lead: ['B3', 'G3', 'E4', 'G4'] },
      { key: 'F4', beats: 2, lead: ['A3', 'B3', 'B3', 'C4'] },
      { key: 'C4', beats: 2, lead: ['C4', null, 'G4', null] },
      { key: 'F4', beats: 2, lead: ['A3', 'F4', 'A4', 'C5'] },
      { key: 'G3', beats: 2, lead: ['B4', 'B4', 'C5', 'G4'] },

      // === Part D-1 (m.33-36): The Famous 16th-Note Chorus (8 slots per 2-beat chord!) ===
      // m.33 [C | G]: 5 - 3 4 5 - 3 4 | 5 5, 6, 7, 1 2 3 4
      { key: 'C4', beats: 2, lead: ['G4', null, 'E4', 'F4', 'G4', null, 'E4', 'F4'] },
      { key: 'G3', beats: 2, lead: ['G4', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4'] },
      // m.34 [Am | Em]: 3 - 1 2 3 - 3 4 | 5 6 5 4 5 1+ 7 1+
      { key: 'A3', beats: 2, lead: ['E4', null, 'C4', 'D4', 'E4', null, 'E4', 'F4'] },
      { key: 'E4', beats: 2, lead: ['G4', 'A4', 'G4', 'F4', 'G4', 'C5', 'B4', 'C5'] },
      // m.35 [F | C]: 6 - 1+ 7 6 - 5 4 | 5 4 3 4 5 6 7 1+
      { key: 'F4', beats: 2, lead: ['A4', null, 'C5', 'B4', 'A4', null, 'G4', 'F4'] },
      { key: 'C4', beats: 2, lead: ['G4', 'F4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] },
      // m.36 [F | G]: 6 - 1+ 7 1+ - 7 1+ | 7 6 7 1+ 2 3 4 5
      { key: 'F4', beats: 2, lead: ['A4', null, 'C5', 'B4', 'C5', null, 'B4', 'C5'] },
      { key: 'G3', beats: 2, lead: ['B4', 'A4', 'B4', 'C5', 'D4', 'E4', 'F4', 'G4'] },

      // === Part D-2 (m.45-48): Second 16th-Note Chorus Variation ===
      // m.45 [C | G]: 3 - 1 2 3 - 2 1 | 2 7, 1 2 3 2 1 7,
      { key: 'C4', beats: 2, lead: ['E4', null, 'C4', 'D4', 'E4', null, 'D4', 'C4'] },
      { key: 'G3', beats: 2, lead: ['D4', 'B3', 'C4', 'D4', 'E4', 'D4', 'C4', 'B3'] },
      // m.46 [Am | Em]: 1+ - 6 7 1+ - 1 2 | 3 4 3 2 3 1+ 7 1+
      { key: 'A3', beats: 2, lead: ['C5', null, 'A4', 'B4', 'C5', null, 'C4', 'D4'] },
      { key: 'E4', beats: 2, lead: ['E4', 'F4', 'E4', 'D4', 'E4', 'C5', 'B4', 'C5'] },
      // m.47 [F | C]: 6 - 1+ 7 6 - 5 4 | 5 4 3 4 5 6 7 1+
      { key: 'F4', beats: 2, lead: ['A4', null, 'C5', 'B4', 'A4', null, 'G4', 'F4'] },
      { key: 'C4', beats: 2, lead: ['G4', 'F4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] },
      // m.48 [F | G]: 6 - 1+ 7 1+ - 7 6 | 7 1+ 7 6 5 6 7 -
      { key: 'F4', beats: 2, lead: ['A4', null, 'C5', 'B4', 'C5', null, 'B4', 'A4'] },
      { key: 'G3', beats: 2, lead: ['B4', 'C5', 'B4', 'A4', 'G4', 'A4', 'B4', null] },

      // === Part F (m.85-93): Serene Return & Warm Finale ===
      { key: 'C4', beats: 2, lead: ['E4', null, null, null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
      { key: 'A3', beats: 2, lead: ['C4', null, null, null] },
      { key: 'E4', beats: 2, lead: ['B3', null, null, null] },
      { key: 'F4', beats: 2, lead: ['A3', null, null, null] },
      { key: 'C4', beats: 2, lead: ['G3', null, null, null] },
      { key: 'F4', beats: 2, lead: ['A3', null, null, null] },
      { key: 'G3', beats: 2, lead: ['B3', null, null, null] },
      { key: 'C4', beats: 4, lead: ['C5', null, null, null, null, null, null, null] },
    ],
  },
] as const;

export const SONG_BY_ID: Readonly<Record<SongId, SongSpec>> = Object.fromEntries(
  SONGS.map((song) => [song.id, song]),
) as Record<SongId, SongSpec>;

export const MUSIC_CHEER_VOICE_IDS = [
  'music-cheer-rabbit',
  'music-cheer-bear',
  'music-cheer-squirrel',
  'music-cheer-all',
] as const;

/**
 * Single-finger C-major sing-along 4-note chord voicings inside our 18-key G3-C5 range.
 * Every white key maps to a rich 4-tone voicing (bass root + 3rd + 5th + bright top 1-string)
 * so folk `5323 1323` arpeggios and guitar/ukulele strums sound full and musical.
 */
export const CHORD_VOICINGS: Readonly<Record<KeyId, readonly KeyId[]>> = {
  G3: ['G3', 'B3', 'D4', 'G4'], // G
  Gs3: ['Gs3', 'C4', 'Ds4', 'Gs4'], // G#
  A3: ['A3', 'C4', 'E4', 'A4'], // Am
  As3: ['As3', 'D4', 'F4', 'As4'], // Bb
  B3: ['B3', 'D4', 'G4', 'B4'], // G/B (warm pop chord instead of harsh Bdim)
  C4: ['C4', 'E4', 'G4', 'C5'], // C
  Cs4: ['Cs4', 'F4', 'Gs4', 'C5'], // C#maj7-like warm voicing
  D4: ['A3', 'D4', 'F4', 'A4'], // Dm (warm folk voicing with bright A4 top)
  Ds4: ['As3', 'Ds4', 'G4', 'As4'], // Eb
  E4: ['B3', 'E4', 'G4', 'B4'], // Em (smooth voice-leading with bright B4 top)
  F4: ['C4', 'F4', 'A4', 'C5'], // F (clean 4-note ascending voicing without clashing with Am)
  Fs4: ['As3', 'Cs4', 'Fs4', 'As4'], // F#
  G4: ['G3', 'B3', 'D4', 'G4'], // Full bright G
  Gs4: ['Gs3', 'C4', 'Ds4', 'Gs4'], // G#
  A4: ['A3', 'C4', 'E4', 'A4'], // Full Am
  As4: ['As3', 'D4', 'F4', 'As4'], // Bb
  B4: ['B3', 'D4', 'G4', 'B4'], // Full G/B
  C5: ['C4', 'E4', 'G4', 'C5'], // Full C
};

export function getChordKeys(root: KeyId): readonly KeyId[] {
  return CHORD_VOICINGS[root];
}
