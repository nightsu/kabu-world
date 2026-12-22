import { readFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const lines = JSON.parse(await readFile(new URL('src/game/voiceLines.json', root), 'utf8'));
const allowPending = process.argv.includes('--allow-pending');
const missing = [];
const invalid = [];
for (const line of lines) {
  let bytes;
  try {
    bytes = await readFile(new URL(`src/assets/audio/${line.id}.mp3`, root));
  } catch {
    missing.push(line.id);
    continue;
  }
  const isMp3 =
    bytes.subarray(0, 3).toString() === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (bytes.length < 1000 || !isMp3) invalid.push(line.id);
}
if (invalid.length) {
  throw new Error(`Invalid MP3 recordings (${invalid.length}): ${invalid.join(', ')}`);
}
if (missing.length && !allowPending) {
  throw new Error(
    `Missing recordings (${missing.length}): ${missing.join(', ')}. Run MINIMAX_API_KEY=... npm run audio:generate before deployment.`,
  );
}
if (missing.length) {
  console.warn(
    `WARN ${lines.length - missing.length}/${lines.length} voice files present; ${missing.length} pending MiniMax TTS generation (${missing.join(', ')})`,
  );
} else {
  console.log(`PASS all ${lines.length} voice files present with MP3 headers`);
}

// Also verify offline acoustic instrument anchor samples (piano, violin, guitar, ukulele)
const DENSE_ANCHORS = ['C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5'];
const INSTRUMENT_SETS = [
  { name: 'piano', dir: 'src/assets/piano', anchors: DENSE_ANCHORS },
  {
    name: 'violin',
    dir: 'src/assets/instruments/violin',
    anchors: ['G3', 'C4', 'E4', 'G4', 'A4', 'C5'],
  },
  { name: 'guitar', dir: 'src/assets/instruments/guitar', anchors: DENSE_ANCHORS },
  {
    name: 'ukulele',
    dir: 'src/assets/instruments/ukulele',
    anchors: ['G3', 'B3', 'D4', 'F4', 'A4', 'C5'],
  },
];
const TOTAL_INSTRUMENT_BUDGET_BYTES = 1100 * 1024;
const missingSamples = [];
const invalidSamples = [];
let totalSampleBytes = 0;
let totalSampleCount = 0;

for (const set of INSTRUMENT_SETS) {
  for (const anchor of set.anchors) {
    totalSampleCount += 1;
    let bytes;
    try {
      bytes = await readFile(new URL(`${set.dir}/${anchor}.mp3`, root));
    } catch {
      missingSamples.push(`${set.name}/${anchor}`);
      continue;
    }
    totalSampleBytes += bytes.length;
    const isMp3 =
      bytes.subarray(0, 3).toString() === 'ID3' ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    if (bytes.length < 2000 || !isMp3) invalidSamples.push(`${set.name}/${anchor}`);
  }
}

if (missingSamples.length) {
  throw new Error(`Missing instrument anchor samples: ${missingSamples.join(', ')}`);
}
if (invalidSamples.length) {
  throw new Error(`Invalid instrument anchor MP3 files: ${invalidSamples.join(', ')}`);
}
if (totalSampleBytes > TOTAL_INSTRUMENT_BUDGET_BYTES) {
  throw new Error(
    `Instrument anchor samples exceed ${Math.round(TOTAL_INSTRUMENT_BUDGET_BYTES / 1024)}KB budget: ${(totalSampleBytes / 1024).toFixed(1)}KB`,
  );
}
console.log(
  `PASS all ${totalSampleCount} acoustic instrument samples present (${(totalSampleBytes / 1024).toFixed(1)}KB total)`,
);
