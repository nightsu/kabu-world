import type { TimbreId } from '../worlds/music/songs';

// Lazy-decoded static URL maps for the 4 acoustic instrument timbres.
// Only fetched & decoded when the child enters the Music World.
const pianoSources = import.meta.glob<string>('./piano/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});

const instrumentSources = import.meta.glob<string>('./instruments/*/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
});

export interface InstrumentAnchor {
  name: string;
  midi: number;
}

const STANDARD_ANCHORS: readonly InstrumentAnchor[] = [
  { name: 'G3', midi: 55 },
  { name: 'B3', midi: 59 },
  { name: 'D4', midi: 62 },
  { name: 'F4', midi: 65 },
  { name: 'A4', midi: 69 },
  { name: 'C5', midi: 72 },
] as const;

/**
 * Dense minor-third anchor grid (C3..C5, 9 stereo anchors) for piano and guitar.
 * Covers the full 18-key keyboard (G3..C5) plus octave-down chord bass (midiShift: -12 -> C3..B3)
 * so pitch-shifting never exceeds 2 semitones.
 */
const DENSE_ACOUSTIC_ANCHORS: readonly InstrumentAnchor[] = [
  { name: 'C3', midi: 48 },
  { name: 'Ds3', midi: 51 },
  { name: 'Fs3', midi: 54 },
  { name: 'A3', midi: 57 },
  { name: 'C4', midi: 60 },
  { name: 'Ds4', midi: 63 },
  { name: 'Fs4', midi: 66 },
  { name: 'A4', midi: 69 },
  { name: 'C5', midi: 72 },
] as const;

const VIOLIN_ANCHORS: readonly InstrumentAnchor[] = [
  { name: 'G3', midi: 55 },
  { name: 'C4', midi: 60 },
  { name: 'E4', midi: 64 },
  { name: 'G4', midi: 67 },
  { name: 'A4', midi: 69 },
  { name: 'C5', midi: 72 },
] as const;

export const INSTRUMENT_ANCHORS: Readonly<Record<TimbreId, readonly InstrumentAnchor[]>> = {
  piano: DENSE_ACOUSTIC_ANCHORS,
  violin: VIOLIN_ANCHORS,
  guitar: DENSE_ACOUSTIC_ANCHORS,
  ukulele: STANDARD_ANCHORS,
};

function buildUrlMap(
  entries: [string, string][],
  folderPrefix?: string,
): Partial<Record<string, string>> {
  const out: Partial<Record<string, string>> = {};
  for (const [path, url] of entries) {
    if (folderPrefix && !path.includes(`/${folderPrefix}/`)) continue;
    const filename = path.split('/').at(-1);
    if (!filename) continue;
    out[filename.replace(/\.mp3$/, '')] = url;
  }
  return out;
}

export const instrumentSampleUrls: Readonly<Record<TimbreId, Partial<Record<string, string>>>> = {
  piano: buildUrlMap(Object.entries(pianoSources)),
  violin: buildUrlMap(Object.entries(instrumentSources), 'violin'),
  guitar: buildUrlMap(Object.entries(instrumentSources), 'guitar'),
  ukulele: buildUrlMap(Object.entries(instrumentSources), 'ukulele'),
};

export type PianoAnchorName = 'C3' | 'Ds3' | 'Fs3' | 'A3' | 'C4' | 'Ds4' | 'Fs4' | 'A4' | 'C5';
export const PIANO_ANCHORS = DENSE_ACOUSTIC_ANCHORS;
export const pianoSampleUrls = instrumentSampleUrls.piano;
