import lines from './voiceLines.json';
import { animalNames, foodNames } from './content';
import { favorites, type Animal, type Discovery, type Food, type PicnicState } from './model';

export type TouchZone = 'head' | 'belly' | 'feet' | 'wave' | 'special';

export interface VoiceChoice {
  id: string;
  message: string;
  /** Visual cue to pulse in UI alongside this line. */
  cue?: 'basket' | 'camera' | 'craving' | 'hearts' | 'music' | 'sparkle';
}

/**
 * Resolves a click/tap position inside `.animal-${animal}` into a body hot zone,
 * carving out one signature body-part Easter egg per friend while keeping core zones intuitive.
 */
export function resolveTouchZone(
  animal: Animal,
  x: number,
  y: number,
  detail: number,
  standing = false,
): TouchZone {
  if (!detail) return 'wave';
  // Standing lifts the upper body ~8% inside the 512x512 artboard while planting feet at the bottom.
  if (standing && y >= 0.72) return 'feet';
  const bodyY = standing ? Math.min(1, y + 0.08) : y;
  if (animal === 'rabbit' && bodyY < 0.23) return 'special';
  if (animal === 'bear' && bodyY >= 0.33 && bodyY <= 0.5 && x >= 0.3 && x <= 0.7) return 'special';
  if (animal === 'squirrel' && x >= 0.68 && bodyY >= 0.2 && bodyY <= 0.82) return 'special';
  if (bodyY < 0.38) return 'head';
  if (bodyY < 0.55) return 'wave';
  if (y >= 0.74) return 'feet';
  if (x < 0.22 || x > 0.78) return 'wave';
  return 'belly';
}

const byId = new Map(lines.map((line) => [line.id, line]));

function entry(id: string, cue?: VoiceChoice['cue']): VoiceChoice {
  const line = byId.get(id);
  if (!line) throw new Error(`Missing voice line id: ${id}`);
  return { id: line.id, message: line.message, cue };
}

const HEAD_POOL: Record<Animal, string[]> = {
  rabbit: ['pat-rabbit', 'pat-rabbit-2', 'pat-rabbit-3'],
  bear: ['pat-bear', 'pat-bear-2', 'pat-bear-3'],
  squirrel: ['pat-squirrel', 'pat-squirrel-2', 'pat-squirrel-3'],
};

const BELLY_HUNGRY_POOL: Record<Animal, string[]> = {
  rabbit: ['belly-rabbit', 'belly-rabbit-2', 'belly-rabbit-3'],
  bear: ['belly-bear', 'belly-bear-2', 'belly-bear-3'],
  squirrel: ['belly-squirrel', 'belly-squirrel-2', 'belly-squirrel-3'],
};

const FEET_POOL: Record<Animal, string[]> = {
  rabbit: ['tickle-rabbit', 'tickle-rabbit-2', 'tickle-rabbit-3'],
  bear: ['tickle-bear', 'tickle-bear-2', 'tickle-bear-3'],
  squirrel: ['tickle-squirrel', 'tickle-squirrel-2', 'tickle-squirrel-3'],
};

const SPECIAL_POOL: Record<Animal, string[]> = {
  rabbit: ['special-rabbit', 'special-rabbit-2', 'special-rabbit-3'],
  bear: ['special-bear', 'special-bear-2', 'special-bear-3'],
  squirrel: ['special-squirrel', 'special-squirrel-2', 'special-squirrel-3'],
};

const BUMP_POOL: Record<Animal, string[]> = {
  rabbit: ['bump-rabbit-1', 'bump-rabbit-2'],
  bear: ['bump-bear-1', 'bump-bear-2'],
  squirrel: ['bump-squirrel-1', 'bump-squirrel-2'],
};

export interface DialogueTracker {
  /** Tracks sequential/shuffled rotation per bucket so the 1st click is deterministic and consecutive clicks never repeat. */
  pick(bucket: string, ids: readonly string[]): string;
  /** Counts interactions per (animal, key) to mix in occasional rainy-day lines after initial interactions. */
  bump(key: string): number;
  reset(): void;
}

export function createDialogueTracker(): DialogueTracker {
  const cursors = new Map<string, number>();
  const lastPicked = new Map<string, string>();
  const counts = new Map<string, number>();

  return {
    pick(bucket, ids) {
      if (ids.length <= 1) return ids[0]!;
      const step = cursors.get(bucket) ?? 0;
      cursors.set(bucket, step + 1);
      // First click always plays ids[0] so initial greeting/reaction matches expectations;
      // subsequent clicks shuffle without repeating the immediately preceding line.
      if (step === 0) {
        lastPicked.set(bucket, ids[0]!);
        return ids[0]!;
      }
      const prev = lastPicked.get(bucket);
      const candidates = ids.filter((id) => id !== prev);
      const chosen = candidates[(step - 1) % candidates.length]!;
      lastPicked.set(bucket, chosen);
      return chosen;
    },
    bump(key) {
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      return next;
    },
    reset() {
      cursors.clear();
      lastPicked.clear();
      counts.clear();
    },
  };
}

export function pickFeedVoice(animal: Animal, food: Food): VoiceChoice {
  if (food === 'water') {
    return entry(`share-${animal}-water`, 'hearts');
  }
  if (food === favorites[animal]) {
    return entry(`favorite-${animal}`, 'hearts');
  }
  const fallbackMessage = `${animalNames[animal]}吃到了${foodNames[food]}：啊呜，谢谢卡布！`;
  const id = `share-${animal}-${food}`;
  const found = byId.get(id);
  return found
    ? { id: found.id, message: found.message, cue: 'hearts' }
    : { id, message: fallbackMessage, cue: 'hearts' };
}

export function pickAnimalReaction(
  animal: Animal,
  zone: TouchZone,
  state: PicnicState,
  tracker: DialogueTracker,
): VoiceChoice {
  if (state.phase === 0) {
    return entry(`hello-${animal}`);
  }
  if (state.phase === 3) {
    return entry(`bye-${animal}`);
  }

  const animalServings = state.served.filter((item) => item.animal === animal);
  const hasEaten = animalServings.length > 0;
  const remainingCount = state.packed.filter(
    (food) => !state.served.some((item) => item.food === food),
  ).length;

  // Rainy-day flavor line: sprinkle into 'wave' or 'head' on every 2nd+ tap when raining
  if (state.weather === 'rain' && (zone === 'wave' || zone === 'head')) {
    const rainHits = tracker.bump(`rain:${animal}:${zone}`);
    if (rainHits >= 2 && rainHits % 2 === 0) {
      return entry(`rain-${animal}`);
    }
  }

  if (zone === 'head') {
    return entry(tracker.pick(`head:${animal}`, HEAD_POOL[animal]), 'hearts');
  }

  if (zone === 'special') {
    return entry(tracker.pick(`special:${animal}`, SPECIAL_POOL[animal]), 'sparkle');
  }

  if (zone === 'feet') {
    return entry(tracker.pick(`feet:${animal}`, FEET_POOL[animal]), 'music');
  }

  if (zone === 'belly') {
    if (hasEaten) {
      return entry(
        tracker.pick(`belly-full:${animal}`, [
          `belly-full-${animal}`,
          ...BELLY_HUNGRY_POOL[animal].slice(1),
        ]),
        'hearts',
      );
    }
    return entry(tracker.pick(`belly:${animal}`, BELLY_HUNGRY_POOL[animal]), 'craving');
  }

  // zone === 'wave' in Phase 2: link directly to the animal's meal status & picnic basket status!
  if (remainingCount === 0) {
    return entry(`all-served-${animal}`, 'camera');
  }
  if (hasEaten) {
    return entry(`after-eat-${animal}`, 'basket');
  }
  return entry(`invite-${animal}`, 'basket');
}

export function pickAfterEatVoice(animal: Animal): VoiceChoice {
  return entry(`after-eat-${animal}`, 'basket');
}

export function pickPostureVoice(animal: Animal, standing: boolean): VoiceChoice {
  return entry(standing ? `stand-${animal}` : `sit-${animal}`, standing ? 'sparkle' : undefined);
}

export function pickBumpVoice(bumpedAnimal: Animal, tracker: DialogueTracker): VoiceChoice {
  return entry(tracker.pick(`bump:${bumpedAnimal}`, BUMP_POOL[bumpedAnimal]), 'sparkle');
}

export function pickDiscoveryReaction(item: Discovery, phase: PicnicState['phase']): VoiceChoice {
  if (phase === 2) {
    return entry(`picnic-${item}`);
  }
  return entry(`discover-${item}`);
}

export const PHASE_PRELOAD_IDS: Record<number, string[]> = {
  0: lines
    .filter((l) => /^(chapter-0|pack-|unpack-|basket-pack-|hello-|blanket-|weather-)/.test(l.id))
    .map((l) => l.id),
  1: lines.filter((l) => /^(chapter-1|discover-|weather-)/.test(l.id)).map((l) => l.id),
  2: lines
    .filter((l) =>
      /^(chapter-2|chapter-3|invite-|pat-|belly-|tickle-|special-|bump-|favorite-|share-|after-eat-|all-served-|stand-|sit-|rain-|umbrella-|picnic-|basket-|select-|choose-|weather-|photo-count-|photo-cheese)/.test(
        l.id,
      ),
    )
    .map((l) => l.id),
  3: lines.filter((l) => /^(chapter-3|bye-|photo-)/.test(l.id)).map((l) => l.id),
};
