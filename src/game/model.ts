export const FOODS = ['apple', 'banana', 'bread', 'strawberry', 'carrot', 'water'] as const;
export const ANIMALS = ['rabbit', 'bear', 'squirrel'] as const;
export const favorites = { rabbit: 'carrot', bear: 'strawberry', squirrel: 'banana' } as const;
export const DISCOVERIES = ['butterfly', 'frog', 'owl'] as const;
export type Food = (typeof FOODS)[number];
export type Animal = (typeof ANIMALS)[number];
export type Discovery = (typeof DISCOVERIES)[number];
export type Weather = 'sun' | 'rain';
export type Blanket = 'peach' | 'sage' | 'lavender';
export type Phase = 0 | 1 | 2 | 3;

export type BiteStage = 0 | 1 | 2;
export type CupLevel = 'full' | 'half' | 'empty';

export interface ServedItem {
  food: Food;
  animal: Animal;
  bites?: BiteStage;
  cupLevel?: CupLevel;
}

export interface PicnicState {
  phase: Phase;
  packed: Food[];
  served: ServedItem[];
  selected: Food | null;
  discoveries: Discovery[];
  weather: Weather;
  blanket: Blanket;
}

export type PicnicAction =
  | { type: 'PACK' | 'SELECT'; food: Food }
  | { type: 'FEED'; animal: Animal }
  | { type: 'NIBBLE'; animal: Animal; food: Food }
  | { type: 'DISCOVER'; item: Discovery }
  | { type: 'WEATHER'; weather: Weather }
  | { type: 'BLANKET'; blanket: Blanket }
  | { type: 'NEXT' | 'BACK' | 'RESET' };

export const initialState = (): PicnicState => ({
  phase: 0,
  packed: [],
  served: [],
  selected: null,
  discoveries: [],
  weather: 'sun',
  blanket: 'peach',
});

export function update(state: PicnicState, action: PicnicAction): PicnicState {
  switch (action.type) {
    case 'PACK': {
      if (state.phase !== 0 || !FOODS.includes(action.food)) return state;
      const removing = state.packed.includes(action.food);
      const packed = removing
        ? state.packed.filter((food) => food !== action.food)
        : [...state.packed, action.food];
      const served = removing
        ? state.served.filter((item) => item.food !== action.food)
        : state.served;
      return {
        ...state,
        packed,
        served,
      };
    }
    case 'NEXT':
      if (
        state.phase === 3 ||
        (state.phase === 0 && !state.packed.length) ||
        (state.phase === 2 && !state.served.length)
      )
        return state;
      return { ...state, phase: (state.phase + 1) as Phase, selected: null };
    case 'BACK':
      if (!state.phase) return state;
      return {
        ...state,
        phase: (state.phase - 1) as Phase,
        selected: null,
      };
    case 'SELECT':
      if (state.phase !== 2 || !state.packed.includes(action.food)) return state;
      return { ...state, selected: state.selected === action.food ? null : action.food };
    case 'FEED': {
      if (state.phase !== 2 || !state.selected || !ANIMALS.includes(action.animal)) return state;
      const food = state.selected;
      const animal = action.animal;
      const existingIdx = state.served.findIndex(
        (item) => item.animal === animal && item.food === food,
      );
      const freshEntry: ServedItem =
        food === 'water' ? { food, animal, cupLevel: 'full' } : { food, animal, bites: 0 };
      const served =
        existingIdx >= 0
          ? state.served.map((item, idx) => (idx === existingIdx ? freshEntry : item))
          : [...state.served, freshEntry];
      return {
        ...state,
        served,
        selected: null,
      };
    }
    case 'NIBBLE': {
      if (state.phase !== 2 || !ANIMALS.includes(action.animal) || !FOODS.includes(action.food)) {
        return state;
      }
      const idx = state.served.findIndex(
        (item) => item.animal === action.animal && item.food === action.food,
      );
      if (idx < 0) return state;
      const currentItem = state.served[idx]!;
      if (currentItem.food === 'water') {
        const cur = currentItem.cupLevel ?? 'full';
        if (cur === 'empty') return state;
        const nextLevel: CupLevel = cur === 'full' ? 'half' : 'empty';
        const served = state.served.map((item, i) =>
          i === idx ? { ...item, cupLevel: nextLevel } : item,
        );
        return { ...state, served };
      }
      const curBites = currentItem.bites ?? 0;
      if (curBites >= 2) return state;
      const nextBites: BiteStage = curBites === 0 ? 1 : 2;
      const served = state.served.map((item, i) =>
        i === idx ? { ...item, bites: nextBites } : item,
      );
      return { ...state, served };
    }
    case 'DISCOVER':
      if (
        state.phase !== 1 ||
        !DISCOVERIES.includes(action.item) ||
        state.discoveries.includes(action.item)
      )
        return state;
      return { ...state, discoveries: [...state.discoveries, action.item] };
    case 'WEATHER':
      return ['sun', 'rain'].includes(action.weather)
        ? { ...state, weather: action.weather }
        : state;
    case 'BLANKET':
      return ['peach', 'sage', 'lavender'].includes(action.blanket)
        ? { ...state, blanket: action.blanket }
        : state;
    case 'RESET':
      return initialState();
  }
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && list.includes(value as T);
}

function isUniqueList<T extends string>(list: readonly T[], value: unknown): value is T[] {
  return (
    Array.isArray(value) &&
    value.every((item) => isOneOf(list, item)) &&
    new Set(value).size === value.length
  );
}

function isServing(value: unknown): value is ServedItem {
  if (typeof value !== 'object' || value === null || !('food' in value) || !('animal' in value)) {
    return false;
  }
  const raw = value as Record<string, unknown>;
  if (!isOneOf(FOODS, raw.food) || !isOneOf(ANIMALS, raw.animal)) return false;
  if (raw.food === 'water') {
    if (raw.bites !== undefined) return false;
    if (raw.cupLevel !== undefined && !isOneOf(['full', 'half', 'empty'], raw.cupLevel)) {
      return false;
    }
    return true;
  }
  if (raw.cupLevel !== undefined) return false;
  if (raw.bites !== undefined && raw.bites !== 0 && raw.bites !== 1 && raw.bites !== 2) {
    return false;
  }
  return true;
}

/** Browser storage is untrusted. Invalid or older data always starts a fresh picnic. */
export function restore(value: unknown): PicnicState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return initialState();
  const { phase, packed, served, selected, discoveries, weather, blanket } = value as Record<
    string,
    unknown
  >;
  if (
    typeof phase !== 'number' ||
    ![0, 1, 2, 3].includes(phase) ||
    !isUniqueList(FOODS, packed) ||
    !Array.isArray(served) ||
    !served.every(isServing) ||
    served.some((item) => !packed.includes(item.food)) ||
    new Set(served.map((item) => `${item.animal}:${item.food}`)).size !== served.length ||
    !isUniqueList(DISCOVERIES, discoveries) ||
    !isOneOf(['sun', 'rain'], weather) ||
    !isOneOf(['peach', 'sage', 'lavender'], blanket) ||
    (selected !== null &&
      (!isOneOf(FOODS, selected) || phase !== 2 || !packed.includes(selected))) ||
    (phase > 0 && !packed.length) ||
    (phase === 3 && !served.length)
  )
    return initialState();
  return {
    phase: phase as Phase,
    packed: [...packed],
    served: served.map(({ food, animal, bites, cupLevel }) => ({
      food,
      animal,
      ...(food === 'water' ? { cupLevel: cupLevel ?? 'full' } : { bites: bites ?? 0 }),
    })),
    selected: selected as Food | null,
    discoveries: [...discoveries],
    weather,
    blanket,
  };
}
