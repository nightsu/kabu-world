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
    // Two-hand single-finger arrangement: Theme A (classic C/G) + Enriched Theme B (C/G/Am/Em/F/C/Dm/G/C)
    // Every bar carries its exact right-hand lead melody on the eighth-note grid so chord mode sounds full & singing.
    chords: [
      // === 主题 A Theme A (8 bars, 32 beats): 经典 C-G 稳健进行 ===
      // 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2 2 -
      { key: 'C4', beats: 4, lead: ['E4', null, 'E4', null, 'F4', null, 'G4', null] },
      { key: 'G3', beats: 4, lead: ['G4', null, 'F4', null, 'E4', null, 'D4', null] },
      { key: 'C4', beats: 4, lead: ['C4', null, 'C4', null, 'D4', null, 'E4', null] },
      { key: 'G3', beats: 4, lead: ['E4', null, null, 'D4', 'D4', null, null, null] },
      // 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1 1 -
      { key: 'C4', beats: 4, lead: ['E4', null, 'E4', null, 'F4', null, 'G4', null] },
      { key: 'G3', beats: 4, lead: ['G4', null, 'F4', null, 'E4', null, 'D4', null] },
      { key: 'C4', beats: 4, lead: ['C4', null, 'C4', null, 'D4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, 'C4'] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },

      // === 主题 B 丰富和声变奏 Theme B Enriched Harmony (8 bars, 32 beats): C-G-Am-Em-F-C-Dm-G-C ===
      // 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2 2 -
      { key: 'C4', beats: 2, lead: ['E4', null, 'E4', null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'G4', null] },
      { key: 'E4', beats: 2, lead: ['G4', null, 'F4', null] },
      { key: 'D4', beats: 2, lead: ['E4', null, 'D4', null] },
      { key: 'A3', beats: 2, lead: ['C4', null, 'C4', null] },
      { key: 'E4', beats: 2, lead: ['D4', null, 'E4', null] },
      { key: 'D4', beats: 2, lead: ['E4', null, null, 'D4'] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
      // 3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1 1 -
      { key: 'C4', beats: 2, lead: ['E4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['F4', null, 'G4', null] },
      { key: 'A3', beats: 2, lead: ['G4', null, 'F4', null] },
      { key: 'E4', beats: 2, lead: ['E4', null, 'D4', null] },
      { key: 'F4', beats: 2, lead: ['C4', null, 'C4', null] },
      { key: 'C4', beats: 2, lead: ['D4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, 'C4'] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },
    ],
  },
  {
    id: 'hands',
    label: '小手拉大手',
    bpm: 130,
    rhythmPreset: 'bouncy',
    accent: '#EC8A9B',
    voiceId: 'music-song-hands',
    // Full first-pass vocal melody (m.5-45, C major, 130 BPM, pure white keys G3-C5) verified
    // bar-by-bar against yopu.co/view/21VVDzK1 & yopu.co/view/41WEoa8P:
    // Verse A (m.5-12) + Verse B (m.13-20) + Pre-Chorus (m.21-28) + Chorus A (m.29-36) + Chorus B (m.37-45).
    notes: [
      // === 主歌 A Verse A (m.5-12): 还记得那场音乐会的烟火…游乐园拥挤的正是时候 ===
      // m.5-6 [C | C]: 还记得那场音乐会的烟火
      { key: 'G3', beats: 0.5 },
      { key: 'G3', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 2 },
      // m.7-8 [Am | Fmaj7]: 还记得那个凉凉的深秋
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 2 },
      // m.9-10 [G | Em7]: 还记得人潮把你推向了我
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'B3', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 2 },
      // m.11-12 [Am | Dm7]: 游乐园拥挤的正是时候
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 1 },
      { key: 'G3', beats: 2 },

      // === 主歌 B Verse B (m.13-20): 一个夜晚坚持不睡的等候…因为你的微笑幻化成风 ===
      // m.13-14 [G | C]: 一个夜晚坚持不睡的等候
      { key: 'G3', beats: 0.5 },
      { key: 'G3', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 2 },
      // m.15-16 [Am | Fmaj7]: 一起泡温泉奢侈的享受
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 2 },
      // m.17-18 [G | Em7]: 又一次日记里愚蠢的困惑
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'B3', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 2 },
      // m.19-20 [Am | F - G]: 因为你的微笑幻化成风
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'B3', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 2 },

      // === 导歌 A Pre-Chorus A (m.21-28): 你大大的勇敢保护着我…又再一次回到凉凉深秋 ===
      // m.21-22 [C | F]: 你大大的勇敢保护着我
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'F4', beats: 2 },
      // m.23-24 [F | C/E]: 我小小的关怀喋喋不休
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 2 },
      // m.25-26 [Am | Dm]: 感谢我们一起走了那么久
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 2 },
      // m.27-28 [Dm | G]: 又再一次回到凉凉深秋
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'G4', beats: 2 },

      // === 副歌 A Chorus A (m.29-36): 给你我的手 像温柔野兽…今天别想太多 ===
      // m.29-30 [G | Cadd9]: 给你我的手 像温柔野兽
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 2 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 2 },
      // m.31-32 [Em7/B | Am]: 把自由交给草原的辽阔
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'C5', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 3 },
      // m.33-34 [Em7 | Csus4/F]: 我们小手拉大手
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1.5 },
      // m.35-36 [Cadd9/E | Dm7]: 一起郊游 今天别想太多
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'G4', beats: 2 },

      // === 副歌 B Chorus B Finale (m.37-45): 你是我的梦 像北方的风…向昨天挥挥手 ===
      // m.37-38 [G | Cadd9]: 你是我的梦 像北方的风
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 2 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 2 },
      // m.39-40 [Em7/B | Am]: 吹着南方暖洋洋的哀愁
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'C5', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 3 },
      // m.41-42 [Em7 | Csus4/F]: 我们小手拉大手
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1.5 },
      // m.43-45 [Cadd9/E | Dm7 - G | Cadd9]: 今天加油 向昨天挥挥手
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'A3', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 4.5 },
    ],
    // Strictly aligned 1:1 on the eighth-note grid with yopu.co/view/21VVDzK1 & yopu.co/view/41WEoa8P
    // (C major, 4/4, 130 BPM, 45 measures = 180 beats):
    // Intro (m.1-4) + Verse A (m.5-12) + Verse B (m.13-20) + Pre-Chorus (m.21-28) + Chorus A (m.29-36) + Chorus B (m.37-45)
    chords: [
      // === 前奏 Intro (m.1-4): F(m.1) -> C/E(m.2) -> Dm7->G(m.3) -> C(m.4) ===
      { key: 'F4', beats: 4, lead: ['C5', null, null, null, null, null, null, null] },
      { key: 'C4', beats: 4, lead: ['C5', null, null, null, null, null, null, null] },
      { key: 'D4', beats: 2, lead: ['C5', null, null, null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
      { key: 'C4', beats: 4 },

      // === 主歌 A Verse A (m.5-12): C | C | Am | Fmaj7 | G | Em7 | Am | Dm7 ===
      { key: 'C4', beats: 4, lead: [null, null, null, 'G3', 'G3', 'A3', 'C4', 'D4'] },
      { key: 'C4', beats: 4, lead: ['E4', null, 'A4', 'G4', null, 'E4', 'D4', 'C4'] },
      { key: 'A3', beats: 4, lead: [null, null, null, 'C4', 'D4', 'C4', 'B3', 'C4'] },
      { key: 'F4', beats: 4, lead: ['F4', null, 'A3', 'C4', null, 'E4', null, 'D4'] },
      { key: 'G3', beats: 4, lead: [null, null, null, 'D4', 'E4', 'D4', 'C4', 'D4'] },
      { key: 'E4', beats: 4, lead: ['G4', null, 'B3', 'D4', null, 'E4', 'D4', 'C4'] },
      { key: 'A3', beats: 4, lead: [null, null, null, 'C4', 'D4', 'C4', 'B3', 'C4'] },
      { key: 'D4', beats: 4, lead: ['F4', null, 'A3', 'C4', null, 'A3', null, 'G3'] },

      // === 主歌 B Verse B (m.13-20): G | C | Am | Fmaj7 | G | Em7 | Am | F - G ===
      { key: 'G3', beats: 4, lead: [null, null, null, 'G3', 'G3', 'A3', 'C4', 'D4'] },
      { key: 'C4', beats: 4, lead: ['E4', null, 'A4', 'G4', null, 'E4', 'D4', 'C4'] },
      { key: 'A3', beats: 4, lead: [null, null, null, 'C4', 'D4', 'C4', 'B3', 'C4'] },
      { key: 'F4', beats: 4, lead: ['F4', null, 'A3', 'C4', null, 'E4', null, 'D4'] },
      { key: 'G3', beats: 4, lead: [null, null, null, 'D4', 'E4', 'D4', 'C4', 'D4'] },
      { key: 'E4', beats: 4, lead: ['G4', null, 'B3', 'D4', null, 'E4', 'D4', 'C4'] },
      { key: 'A3', beats: 4, lead: [null, null, null, 'C4', 'D4', 'C4', 'B3', 'C4'] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'A3', 'C4'] },
      { key: 'G3', beats: 2, lead: [null, 'D4', null, 'C4'] },

      // === 导歌 A Pre-Chorus A (m.21-28): C | F | F | C/E | Am | Dm | Dm | G ===
      { key: 'C4', beats: 4, lead: [null, null, null, 'E4', 'F4', 'E4', 'D4', 'E4'] },
      { key: 'F4', beats: 4, lead: ['F4', null, 'E4', 'D4', null, 'E4', null, 'F4'] },
      { key: 'F4', beats: 4, lead: [null, null, null, 'F4', 'G4', 'F4', 'G4', 'F4'] },
      { key: 'E4', beats: 4, lead: ['E4', null, 'D4', 'C4', null, 'D4', null, 'E4'] },
      { key: 'A3', beats: 4, lead: [null, null, null, 'E4', 'E4', 'D4', 'C4', 'E4'] },
      { key: 'D4', beats: 4, lead: ['E4', null, 'D4', 'D4', null, 'D4', 'C4', 'D4'] },
      { key: 'D4', beats: 4, lead: [null, null, null, 'D4', 'D4', 'E4', 'F4', 'D4'] },
      { key: 'G3', beats: 4, lead: ['A4', null, 'G4', 'G4', null, 'F4', null, 'G4'] },

      // === 副歌 A Chorus A (m.29-36): G | Cadd9 | Em7/B | Am | Em7 | F | C/E | Dm7 ===
      { key: 'G3', beats: 4, lead: [null, null, null, 'E4', 'F4', 'E4', 'F4', 'G4'] },
      { key: 'C4', beats: 4, lead: [null, null, null, 'E4', 'F4', 'E4', 'F4', 'G4'] },
      { key: 'B3', beats: 4, lead: [null, null, null, 'G4', 'A4', 'G4', 'A4', 'B4'] },
      { key: 'A3', beats: 4, lead: ['C5', null, 'E4', 'E4', null, 'A4', null, 'G4'] },
      { key: 'E4', beats: 4, lead: [null, null, null, null, null, 'C4', 'D4', 'C4'] },
      { key: 'F4', beats: 4, lead: ['F4', null, 'E4', 'D4', null, 'C4', null, null] },
      { key: 'E4', beats: 4, lead: ['F4', 'E4', null, 'D4', null, 'C4', null, 'C4'] },
      { key: 'D4', beats: 4, lead: ['D4', null, 'A3', 'C4', null, 'E4', null, 'G4'] },

      // === 副歌 B Chorus B Finale (m.37-45): G | Cadd9 | Em7/B | Am | Em7 | F | C/E | Dm7 - G | Cadd9 ===
      { key: 'G3', beats: 4, lead: [null, null, null, 'E4', 'F4', 'E4', 'F4', 'G4'] },
      { key: 'C4', beats: 4, lead: [null, null, null, 'E4', 'F4', 'E4', 'F4', 'G4'] },
      { key: 'B3', beats: 4, lead: [null, null, null, 'G4', 'A4', 'G4', 'A4', 'B4'] },
      { key: 'A3', beats: 4, lead: ['C5', null, 'E4', 'E4', null, 'A4', null, 'G4'] },
      { key: 'E4', beats: 4, lead: [null, null, null, null, null, 'C4', 'D4', 'C4'] },
      { key: 'F4', beats: 4, lead: ['F4', null, 'E4', 'D4', null, 'C4', null, null] },
      { key: 'E4', beats: 4, lead: ['F4', 'E4', null, 'D4', null, 'C4', null, 'C4'] },
      { key: 'D4', beats: 2, lead: ['D4', null, 'A3', 'C4'] },
      { key: 'G3', beats: 2, lead: [null, 'D4', null, 'C4'] },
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
    // Single-note guided mode: Chorus Part 1 & 2 ("还记得你说家是唯一的城堡…回家吧 回到最初的美好",
    // C major, 80 BPM, pure white keys A3-G4). Full guitar Intro + Verses + Choruses + Outro live in `chords`.
    notes: [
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
      { key: 'C4', beats: 2, lead: [null, null, 'A4', 'G4'] },
      { key: 'B3', beats: 2, lead: [null, null, null, 'G4'] },
      { key: 'A3', beats: 2, lead: [null, null, 'E4', 'G4'] },
      { key: 'E4', beats: 2, lead: [null, null, 'G4', 'B4'] },
      { key: 'D4', beats: 2, lead: [null, null, 'A4', null] },
      { key: 'G3', beats: 2, lead: [null, null, 'D4', 'G4'] },
      { key: 'C4', beats: 3, lead: [null, null, 'A4', 'G4', 'A4', 'G4'] },
      { key: 'G3', beats: 1 },
      // Bars 5-8
      { key: 'C4', beats: 2, lead: [null, null, 'A4', 'G4'] },
      { key: 'B3', beats: 2, lead: [null, null, null, 'G4'] },
      { key: 'A3', beats: 2, lead: [null, null, 'E4', 'G4'] },
      { key: 'E4', beats: 2, lead: [null, null, 'G4', 'B4'] },
      { key: 'D4', beats: 2, lead: [null, null, 'A4', null] },
      { key: 'G3', beats: 2, lead: [null, null, 'D4', 'G4'] },
      { key: 'C4', beats: 3, lead: [null, null, 'A4', 'G4', 'A4', 'G4'] },
      { key: 'G3', beats: 1 },

      // === 主歌 Verse 1 (Bars 9-12): 对这个世界如果你有太多的抱怨…为什么人要这么的脆弱堕落 ===
      { key: 'C4', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'E4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 4 },

      // === 主歌 Verse 2 (Bars 13-16): 请你打开电视看看…珍惜一切就算没有拥有 ===
      { key: 'C4', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'E4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 4 },

      // === 副歌 Chorus 1 (Bars 17-20): 还记得你说家是唯一的城堡…小时候的梦我知道 ===
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'E4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 4 },

      // === 副歌 Chorus 2 (Bars 21-24): 不要哭让萤火虫带着你逃跑…回家吧回到最初的美好 ===
      { key: 'C4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'E4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 4 },

      // === 尾奏 Outro (Bars 46-49): C - G/B | Am - Em | F - G | C ===
      { key: 'C4', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'E4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'C4', beats: 4 },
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
    // Two-hand single-finger arrangement: gentle 4-bar music-box Intro + complete 12-bar Theme with right-hand lead melody
    chords: [
      // === 前奏 Intro (4 bars, 16 beats): 八音盒星光引子 ===
      { key: 'C4', beats: 4, lead: ['C4', null, 'E4', null, 'G4', null, 'C5', null] },
      { key: 'F4', beats: 4, lead: ['A4', null, 'G4', null, 'F4', null, 'A4', null] },
      { key: 'D4', beats: 2, lead: ['F4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, 'G4', null] },
      { key: 'C4', beats: 4, lead: ['E4', null, 'C4', null, null, null, null, null] },

      // === 第一段 Phrase 1: 一闪一闪亮晶晶，满天都是小星星 ===
      // 1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -
      { key: 'C4', beats: 4, lead: ['C4', null, 'C4', null, 'G4', null, 'G4', null] },
      { key: 'F4', beats: 2, lead: ['A4', null, 'A4', null] },
      { key: 'C4', beats: 2, lead: ['G4', null, null, null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'F4', null] },
      { key: 'C4', beats: 2, lead: ['E4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, 'D4', null] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },

      // === 第二段 Phrase 2: 挂在天上放光明，好像许多小眼睛 ===
      // 5 5 4 4 | 3 3 2 - | 5 5 4 4 | 3 3 2 -
      { key: 'C4', beats: 2, lead: ['G4', null, 'G4', null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'F4', null] },
      { key: 'C4', beats: 2, lead: ['E4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
      { key: 'E4', beats: 2, lead: ['G4', null, 'G4', null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'F4', null] },
      { key: 'D4', beats: 2, lead: ['E4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },

      // === 第三段 Phrase 3: 一闪一闪亮晶晶，满天都是小星星 ===
      // 1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -
      { key: 'C4', beats: 4, lead: ['C4', null, 'C4', null, 'G4', null, 'G4', null] },
      { key: 'F4', beats: 2, lead: ['A4', null, 'A4', null] },
      { key: 'C4', beats: 2, lead: ['G4', null, null, null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'F4', null] },
      { key: 'A3', beats: 2, lead: ['E4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, 'D4', null] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },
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
    // Two-hand single-finger arrangement: playful 4-bar Intro + complete 8-bar Theme with right-hand lead melody
    chords: [
      // === 前奏 Intro (4 bars, 16 beats): 俏皮小老虎出场 ===
      { key: 'C4', beats: 2, lead: ['C4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['G4', null, 'D4', null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'A4', null] },
      { key: 'G3', beats: 2, lead: ['G4', null, null, null] },
      { key: 'C4', beats: 4, lead: ['G4', 'A4', 'G4', 'F4', 'E4', null, 'C4', null] },
      { key: 'G3', beats: 2, lead: ['D4', null, 'G3', null] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },

      // === 主歌 Theme (8 bars, 32 beats) ===
      // 两只老虎 两只老虎: 1 2 3 1 | 1 2 3 1
      { key: 'C4', beats: 4, lead: ['C4', null, 'D4', null, 'E4', null, 'C4', null] },
      { key: 'C4', beats: 4, lead: ['C4', null, 'D4', null, 'E4', null, 'C4', null] },
      // 跑得快 跑得快: 3 4 5 - | 3 4 5 -
      { key: 'C4', beats: 2, lead: ['E4', null, 'F4', null] },
      { key: 'G3', beats: 2, lead: ['G4', null, null, null] },
      { key: 'F4', beats: 2, lead: ['E4', null, 'F4', null] },
      { key: 'G3', beats: 2, lead: ['G4', null, null, null] },
      // 一只没有耳朵 一只没有尾巴: 56 54 3 1 | 56 54 3 1
      { key: 'G3', beats: 2, lead: ['G4', 'A4', 'G4', 'F4'] },
      { key: 'C4', beats: 2, lead: ['E4', null, 'C4', null] },
      { key: 'G3', beats: 2, lead: ['G4', 'A4', 'G4', 'F4'] },
      { key: 'C4', beats: 2, lead: ['E4', null, 'C4', null] },
      // 真奇怪 真奇怪: 2 5- 1 - | 2 5- 1 -
      { key: 'G3', beats: 2, lead: ['D4', null, 'G3', null] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },
      { key: 'G3', beats: 2, lead: ['D4', null, 'G3', null] },
      { key: 'C4', beats: 2, lead: ['C4', null, null, null] },
    ],
  },
  {
    id: 'young',
    label: 'Young and Beautiful',
    bpm: 116,
    rhythmPreset: 'lullaby',
    accent: '#C48CE0',
    voiceId: 'music-song-young',
    // Full first-pass vocal melody (m.8-40, D -> C major, 116 BPM, pure white keys G3-E4, 127 notes = 130.5 beats)
    // strictly verified bar-by-bar against yopu.co/view/aXYV7dRP (116 BPM) & yopu.co/view/RPO7dZwP:
    // Verse A (m.8-24) + Chorus A (m.25-40), preserving exact dotted-8th/16th syncopations & cross-bar ties.
    notes: [
      // === 主歌 A Verse A Part 1 (m.8-15): I've seen the world…Diamonds, brilliant, and Bel Air now ===
      // m.8-11 [C | F | G | Am]: I've seen the world, done it all, had my cake now
      { key: 'A3', beats: 0.5 },
      { key: 'A3', beats: 1 },
      { key: 'B3', beats: 0.5 },
      { key: 'B3', beats: 2.5 },
      { key: 'A3', beats: 1 },
      { key: 'B3', beats: 0.5 },
      { key: 'B3', beats: 2.5 },
      { key: 'A3', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 4 },
      // m.12-15 [C | F | G | Am]: Diamonds, brilliant, and Bel Air now
      { key: 'A3', beats: 1 },
      { key: 'B3', beats: 3 },
      { key: 'A3', beats: 1 },
      { key: 'B3', beats: 0.5 },
      { key: 'B3', beats: 2.5 },
      { key: 'A3', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 3 },

      // === 主歌 A Verse A Part 2 (m.16-24): Hot summer nights, mid-July…play with me like a child ===
      // m.16-17 [C | F]: Hot summer nights, mid-July
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'A4', beats: 2.5 },
      { key: 'E4', beats: 1 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 2 },
      // m.18-20 [G | C | Am]: When you and I were forever wild
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 1 },
      { key: 'G4', beats: 0.75 },
      { key: 'E4', beats: 1.25 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'F4', beats: 0.75 },
      { key: 'E4', beats: 0.75 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 0.75 },
      // m.20-21 [Am | F]: The crazy days, the city lights
      { key: 'E4', beats: 0.5 },
      { key: 'E4', beats: 0.75 },
      { key: 'G4', beats: 0.75 },
      { key: 'A4', beats: 1.25 },
      { key: 'C4', beats: 1.25 },
      { key: 'E4', beats: 0.75 },
      { key: 'G4', beats: 0.75 },
      { key: 'A4', beats: 0.25 },
      { key: 'G4', beats: 1.75 },
      // m.22-24 [G | Am | C]: The way you'd play with me like a child
      { key: 'G4', beats: 0.5 },
      { key: 'G4', beats: 0.75 },
      { key: 'G4', beats: 0.75 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 1.25 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'F4', beats: 0.75 },
      { key: 'E4', beats: 0.75 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 3.25 },

      // === 副歌 A Chorus A (m.25-40): Will you still love me when I'm no longer young and beautiful ===
      // m.25-28 [F | G | Am | C]: Will you still love me when I'm no longer young and beautiful
      { key: 'D4', beats: 0.75 },
      { key: 'C4', beats: 0.75 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 0.75 },
      { key: 'C4', beats: 0.75 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 0.75 },
      { key: 'C4', beats: 0.75 },
      { key: 'A3', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 1.75 },
      { key: 'C4', beats: 3.5 },
      // m.29-32 [F | G | Am | C]: Will you still love me when I got nothing but my aching soul
      { key: 'D4', beats: 0.75 },
      { key: 'C4', beats: 0.75 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 0.75 },
      { key: 'C4', beats: 0.75 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 1.75 },
      { key: 'C4', beats: 1 },
      // m.32-36 [C | F | G | Am | C]: I know you will, I know you will, I know that you will (oh-oh-oh)
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 1.75 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 1.75 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'E4', beats: 1.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      // m.36-40 [C | F | G | Am | C]: Will you still love me when I'm no longer beautiful
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.75 },
      { key: 'D4', beats: 2.75 },
      { key: 'C4', beats: 6.5 },
    ],
    // Strictly aligned 1:1 on the 16th-note grid with yopu.co/view/aXYV7dRP & yopu.co/view/RPO7dZwP
    // transposed D -> C major (4/4, 116 BPM, 40 measures = 160 beats):
    // Intro A (m.1-8) + Verse A (m.9-24) + Chorus A (m.25-40)
    chords: [
      // === 前奏 A Intro A (m.1-8): F | G | Am | C (x2) with signature syncopated piano motif ===
      { key: 'F4', beats: 4, lead: ['B3', null, 'A3', null, null, 'D4', null, null] },
      { key: 'G3', beats: 4, lead: ['B3', null, 'A3', null, null, 'D4', null, null] },
      { key: 'A3', beats: 4, lead: ['B3', null, 'A3', null, null, null, null, null] },
      { key: 'C4', beats: 4, lead: ['G3', null, null, null, null, null, null, null] },
      { key: 'F4', beats: 4, lead: ['B3', null, 'A3', null, null, 'D4', null, null] },
      { key: 'G3', beats: 4, lead: ['B3', null, 'A3', null, null, 'D4', null, null] },
      { key: 'A3', beats: 4, lead: ['B3', null, 'A3', null, null, 'C4', null, null] },
      { key: 'C4', beats: 4, lead: ['G3', null, null, 'A3', 'A3', null, 'B3', 'B3'] },

      // === 主歌 A Verse A Part 1 (m.9-16): F | G | Am | C | F | G | Am | C ===
      { key: 'F4', beats: 4, lead: [null, null, null, null, 'A3', null, 'B3', 'B3'] },
      { key: 'G3', beats: 4, lead: [null, null, null, null, 'A3', null, 'D4', null] },
      { key: 'A3', beats: 4, lead: ['B3', null, null, null, 'A3', null, null, null] },
      { key: 'C4', beats: 4, lead: [null, null, null, null, 'A3', null, 'B3', null] },
      { key: 'F4', beats: 4, lead: [null, null, null, null, 'A3', null, 'B3', 'B3'] },
      { key: 'G3', beats: 4, lead: [null, null, null, null, 'A3', null, 'D4', null] },
      { key: 'A3', beats: 4, lead: ['B3', null, null, null, 'A3', null, null, null] },
      { key: 'C4', beats: 4, lead: [null, null, 'C4', null, 'E4', 'G4', null, 'A4'] },

      // === 主歌 A Verse A Part 2 (m.17-24): F | G | C | Am | F | G | Am | C (16th-note syncopation) ===
      { key: 'F4', beats: 4, lead: [null, null, null, null, 'E4', null, 'G4', 'A4'] },
      {
        key: 'G3',
        beats: 4,
        lead: [
          null,
          null,
          null,
          null,
          null,
          null,
          'G4',
          null,
          'G4',
          null,
          null,
          null,
          'G4',
          null,
          null,
          'E4',
        ],
      },
      {
        key: 'C4',
        beats: 4,
        lead: [
          null,
          null,
          null,
          null,
          'D4',
          null,
          'D4',
          null,
          'F4',
          null,
          null,
          'E4',
          null,
          null,
          'E4',
          null,
        ],
      },
      {
        key: 'A3',
        beats: 4,
        lead: [
          null,
          null,
          'D4',
          'C4',
          null,
          null,
          'E4',
          null,
          'E4',
          null,
          null,
          'G4',
          null,
          null,
          'A4',
          null,
        ],
      },
      {
        key: 'F4',
        beats: 4,
        lead: [
          null,
          null,
          null,
          'C4',
          null,
          null,
          null,
          null,
          'E4',
          null,
          null,
          'G4',
          null,
          null,
          'A4',
          'G4',
        ],
      },
      {
        key: 'G3',
        beats: 4,
        lead: [
          null,
          null,
          null,
          null,
          null,
          null,
          'G4',
          null,
          'G4',
          null,
          null,
          'G4',
          null,
          null,
          'D4',
          'E4',
        ],
      },
      {
        key: 'A3',
        beats: 4,
        lead: [
          null,
          null,
          null,
          null,
          'D4',
          null,
          'D4',
          null,
          'F4',
          null,
          null,
          'E4',
          null,
          null,
          'E4',
          null,
        ],
      },
      {
        key: 'C4',
        beats: 4,
        lead: [
          null,
          null,
          'D4',
          'C4',
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
          null,
        ],
      },

      // === 副歌 A Chorus A (m.25-40): F | G | Am | C (x4) ===
      {
        key: 'F4',
        beats: 4,
        lead: [
          'D4',
          null,
          null,
          'C4',
          null,
          null,
          'D4',
          null,
          'C4',
          null,
          null,
          null,
          'C4',
          null,
          null,
          null,
        ],
      },
      {
        key: 'G3',
        beats: 4,
        lead: [
          'D4',
          null,
          null,
          'C4',
          null,
          null,
          'D4',
          null,
          'C4',
          null,
          null,
          null,
          'C4',
          null,
          null,
          null,
        ],
      },
      {
        key: 'A3',
        beats: 4,
        lead: [
          'D4',
          null,
          null,
          'C4',
          null,
          null,
          'A3',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          null,
          null,
        ],
      },
      { key: 'C4', beats: 4, lead: [null, 'C4', null, null, null, null, null, null] },
      {
        key: 'F4',
        beats: 4,
        lead: [
          'D4',
          null,
          null,
          'C4',
          null,
          null,
          'D4',
          null,
          'C4',
          null,
          null,
          null,
          'C4',
          null,
          null,
          null,
        ],
      },
      {
        key: 'G3',
        beats: 4,
        lead: [
          'D4',
          null,
          null,
          'C4',
          null,
          null,
          'D4',
          null,
          'C4',
          null,
          null,
          null,
          'C4',
          null,
          null,
          null,
        ],
      },
      {
        key: 'A3',
        beats: 4,
        lead: [
          'D4',
          null,
          null,
          null,
          'C4',
          null,
          'A3',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          null,
          null,
        ],
      },
      {
        key: 'C4',
        beats: 4,
        lead: [
          null,
          null,
          'C4',
          null,
          null,
          null,
          'E4',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          'D4',
          'C4',
        ],
      },
      {
        key: 'F4',
        beats: 4,
        lead: [
          null,
          null,
          null,
          null,
          null,
          null,
          'E4',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          'D4',
          'C4',
        ],
      },
      { key: 'G3', beats: 4, lead: [null, null, null, 'E4', 'D4', 'D4', 'C4', 'D4'] },
      { key: 'A3', beats: 4, lead: [null, 'E4', null, null, 'D4', 'E4', 'D4', null] },
      {
        key: 'C4',
        beats: 4,
        lead: [
          'C4',
          null,
          null,
          null,
          'E4',
          null,
          'D4',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          'D4',
          null,
        ],
      },
      {
        key: 'F4',
        beats: 4,
        lead: [
          null,
          null,
          'C4',
          null,
          null,
          null,
          'E4',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          'D4',
          null,
        ],
      },
      {
        key: 'G3',
        beats: 4,
        lead: [
          null,
          null,
          'C4',
          null,
          'C4',
          null,
          'E4',
          null,
          'D4',
          null,
          null,
          'D4',
          null,
          null,
          null,
          null,
        ],
      },
      { key: 'A3', beats: 4, lead: [null, null, null, 'C4', null, null, null, null] },
      { key: 'C4', beats: 4 },
    ],
  },
  {
    id: 'canon',
    label: '卡农',
    bpm: 74,
    rhythmPreset: 'lullaby',
    accent: '#78B7B2',
    voiceId: 'music-song-canon',
    // Strictly verified against Pachelbel's public-domain Canon per 3 Violini e Basso (P.37, Mutopia Project
    // violin_common.ily), transposed from D major to C major (pure white keys G3-C5, 100 beats = 25 bars):
    // Cycle 1 (Var 1): Half-Note Theme -> Cycle 2 (Var 3): Quarter-Note Counterpoint
    // -> Cycle 3 (Var 6): Flowing 8th-Note Variation -> Cycle 4 (Var 9): Famous 16th-Note Climax
    // -> Cycle 5 (Var 10): Second 16th-Note Climax -> Cycle 6 (Var 2 + Finale): Upper Return & C5 Resolution
    notes: [
      // === Cycle 1 (Pachelbel Var 1, 16 beats): 经典二分音符主题 [C | G | Am | Em | F | C | F | G] ===
      // Original D major: fis4 e d cis | b a b cis -> C major (1 octave down): E4 D4 C4 B3 | A3 G3 A3 B3
      { key: 'E4', beats: 2 },
      { key: 'D4', beats: 2 },
      { key: 'C4', beats: 2 },
      { key: 'B3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'G3', beats: 2 },
      { key: 'A3', beats: 2 },
      { key: 'B3', beats: 2 },

      // === Cycle 2 (Pachelbel Var 3, 16 beats): 原版四分音符对位 [C | G | Am | Em | F | C | F | G] ===
      // Original D major: d8 fis a g fis d fis e | d b d a' g b a g
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'E4', beats: 1 },
      { key: 'D4', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'A3', beats: 1 },
      { key: 'C4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },
      { key: 'A4', beats: 1 },
      { key: 'G4', beats: 1 },
      { key: 'F4', beats: 1 },

      // === Cycle 3 (Pachelbel Var 6, 16 beats): 原版八分音符流动变奏 [C | G | Am | Em | F | C | F | G] ===
      // Original D major: d16 e fis g a e a g fis b a g a g fis e | d b b' cis d cis b a g fis e b' a b a g
      // Exact 1:1 pitch-exact transcription in C major (all 32 notes naturally inside A3-C5!)
      { key: 'C4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'C4', beats: 0.5 },
      { key: 'A3', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'C5', beats: 0.5 },
      { key: 'B4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.5 },
      { key: 'D4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'A4', beats: 0.5 },
      { key: 'G4', beats: 0.5 },
      { key: 'F4', beats: 0.5 },

      // === Cycle 4 (Pachelbel Var 9, 16 beats): 原版最著名十六分音符高潮第一段 ===
      // Original Bar 1 [C | G]: a16 fis32 g a16 fis32 g a a, b cis d e fis g (1 octave down -> G3-G4)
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
      // Original Bar 1b [Am | Em]: fis16 d32 e fis16 fis,32 g a b a g a fis g a
      // -> E4 - C4 D4 E4 - E4 F4 | G4 A4 G4 F4 G4 E4 F4 G4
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
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      // Original Bar 2a [F | C]: g16 b32 a g16 fis32 e fis e d e fis g a b
      // -> F4 - A4 G4 F4 - E4 D4 | E4 D4 C4 D4 E4 F4 G4 A4
      { key: 'F4', beats: 0.5 },
      { key: 'A4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'F4', beats: 0.5 },
      { key: 'E4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      // Original Bar 2b [F | G]: g16 b32 a b16 cis32 d a b cis d e fis g a (1 octave down on G run -> G3..G4 -> E4!)
      { key: 'F4', beats: 0.5 },
      { key: 'A4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.5 },
      { key: 'B4', beats: 0.25 },
      { key: 'C5', beats: 0.25 },
      { key: 'G3', beats: 0.25 },
      { key: 'A3', beats: 0.25 },
      { key: 'B3', beats: 0.25 },
      { key: 'C4', beats: 0.25 },
      { key: 'D4', beats: 0.25 },
      { key: 'E4', beats: 0.25 },
      { key: 'F4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },

      // === Cycle 5 (Pachelbel Var 10, 16 beats): 原版十六分音符高潮第二段 ===
      // Original Bar 3a [C | G]: fis16 d32 e fis16 e32 d e cis d e fis e d cis (1 octave down -> B3-E4)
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
      // Original Bar 3b [Am | Em]: d16 b32 cis d16 d,32 e fis g fis e fis d' cis d
      // -> C4(first note matches B3->C4 step, then climbs to C5): C4 - A4 B4 C5 - C4 D4 | E4 F4 E4 D4 E4 C5 B4 C5
      { key: 'C4', beats: 0.5 },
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
      // Original Bar 4a [F | C]: b16 d32 cis b16 a32 g a g fis g a b cis d
      // -> A4 - C5 B4 A4 - G4 F4 | G4 F4 E4 F4 G4 A4 B4 C5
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
      // Original Bar 4b [F | G]: b16 d32 cis d16 cis32 b cis d e d cis d b cis
      // -> A4 - C5 B4 C5 - B4 A4 | B4 C5 B4 A4 B4 G4 A4 B4 -> resolves straight into C5!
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
      { key: 'B4', beats: 0.25 },
      { key: 'G4', beats: 0.25 },
      { key: 'A4', beats: 0.25 },
      { key: 'B4', beats: 0.25 },

      // === Cycle 6 + Finale (Pachelbel Var 2 + Tonic Cadence, 20 beats): 原版高音下行回归与终曲 ===
      // Original Var 2: d4 cis b a | g fis g e -> C5 B4 A4 G4 | F4 E4 F4 D4 -> C5(4)
      { key: 'C5', beats: 2 },
      { key: 'B4', beats: 2 },
      { key: 'A4', beats: 2 },
      { key: 'G4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'E4', beats: 2 },
      { key: 'F4', beats: 2 },
      { key: 'D4', beats: 2 },
      { key: 'C5', beats: 4 },
    ],
    // Full two-hand single-finger arrangement (49 chord bars, 100 beats, 1:1 aligned with Pachelbel's score above):
    // C - G - Am - Em - F - C - F - G (x6 cycles) + Warm C major Finale
    chords: [
      // === Cycle 1 (Pachelbel Var 1): Half-Note Theme ===
      { key: 'C4', beats: 2, lead: ['E4', null, null, null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
      { key: 'A3', beats: 2, lead: ['C4', null, null, null] },
      { key: 'E4', beats: 2, lead: ['B3', null, null, null] },
      { key: 'F4', beats: 2, lead: ['A3', null, null, null] },
      { key: 'C4', beats: 2, lead: ['G3', null, null, null] },
      { key: 'F4', beats: 2, lead: ['A3', null, null, null] },
      { key: 'G3', beats: 2, lead: ['B3', null, null, null] },

      // === Cycle 2 (Pachelbel Var 3): Quarter-Note Counterpoint ===
      { key: 'C4', beats: 2, lead: ['C4', null, 'E4', null] },
      { key: 'G3', beats: 2, lead: ['G4', null, 'F4', null] },
      { key: 'A3', beats: 2, lead: ['E4', null, 'C4', null] },
      { key: 'E4', beats: 2, lead: ['E4', null, 'D4', null] },
      { key: 'F4', beats: 2, lead: ['C4', null, 'A3', null] },
      { key: 'C4', beats: 2, lead: ['C4', null, 'G4', null] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'A4', null] },
      { key: 'G3', beats: 2, lead: ['G4', null, 'F4', null] },

      // === Cycle 3 (Pachelbel Var 6): Exact 8th-Note Flowing Variation ===
      { key: 'C4', beats: 2, lead: ['C4', 'D4', 'E4', 'F4'] },
      { key: 'G3', beats: 2, lead: ['G4', 'D4', 'G4', 'F4'] },
      { key: 'A3', beats: 2, lead: ['E4', 'A4', 'G4', 'F4'] },
      { key: 'E4', beats: 2, lead: ['G4', 'F4', 'E4', 'D4'] },
      { key: 'F4', beats: 2, lead: ['C4', 'A3', 'A4', 'B4'] },
      { key: 'C4', beats: 2, lead: ['C5', 'B4', 'A4', 'G4'] },
      { key: 'F4', beats: 2, lead: ['F4', 'E4', 'D4', 'A4'] },
      { key: 'G3', beats: 2, lead: ['G4', 'A4', 'G4', 'F4'] },

      // === Cycle 4 (Pachelbel Var 9): Famous 16th-Note Climax I ===
      { key: 'C4', beats: 2, lead: ['G4', null, 'E4', 'F4', 'G4', null, 'E4', 'F4'] },
      { key: 'G3', beats: 2, lead: ['G4', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4'] },
      { key: 'A3', beats: 2, lead: ['E4', null, 'C4', 'D4', 'E4', null, 'E4', 'F4'] },
      { key: 'E4', beats: 2, lead: ['G4', 'A4', 'G4', 'F4', 'G4', 'E4', 'F4', 'G4'] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'A4', 'G4', 'F4', null, 'E4', 'D4'] },
      { key: 'C4', beats: 2, lead: ['E4', 'D4', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4'] },
      { key: 'F4', beats: 2, lead: ['F4', null, 'A4', 'G4', 'A4', null, 'B4', 'C5'] },
      { key: 'G3', beats: 2, lead: ['G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4'] },

      // === Cycle 5 (Pachelbel Var 10): Famous 16th-Note Climax II ===
      { key: 'C4', beats: 2, lead: ['E4', null, 'C4', 'D4', 'E4', null, 'D4', 'C4'] },
      { key: 'G3', beats: 2, lead: ['D4', 'B3', 'C4', 'D4', 'E4', 'D4', 'C4', 'B3'] },
      { key: 'A3', beats: 2, lead: ['C4', null, 'A4', 'B4', 'C5', null, 'C4', 'D4'] },
      { key: 'E4', beats: 2, lead: ['E4', 'F4', 'E4', 'D4', 'E4', 'C5', 'B4', 'C5'] },
      { key: 'F4', beats: 2, lead: ['A4', null, 'C5', 'B4', 'A4', null, 'G4', 'F4'] },
      { key: 'C4', beats: 2, lead: ['G4', 'F4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'] },
      { key: 'F4', beats: 2, lead: ['A4', null, 'C5', 'B4', 'C5', null, 'B4', 'A4'] },
      { key: 'G3', beats: 2, lead: ['B4', 'C5', 'B4', 'A4', 'B4', 'G4', 'A4', 'B4'] },

      // === Cycle 6 + Finale (Pachelbel Var 2 + Cadence): Upper Return & Warm C5 Finale ===
      { key: 'C4', beats: 2, lead: ['C5', null, null, null] },
      { key: 'G3', beats: 2, lead: ['B4', null, null, null] },
      { key: 'A3', beats: 2, lead: ['A4', null, null, null] },
      { key: 'E4', beats: 2, lead: ['G4', null, null, null] },
      { key: 'F4', beats: 2, lead: ['F4', null, null, null] },
      { key: 'C4', beats: 2, lead: ['E4', null, null, null] },
      { key: 'F4', beats: 2, lead: ['F4', null, null, null] },
      { key: 'G3', beats: 2, lead: ['D4', null, null, null] },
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
