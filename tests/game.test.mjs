import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { initialState, update, restore, FOODS } from '../src/game/model';

const step = (state, type, data = {}) => update(state, { type, ...data });
const packed = () => step(initialState(), 'PACK', { food: 'apple' });
const sharing = () => step(step(packed(), 'NEXT'), 'NEXT');

test('food selection toggles and empty baskets cannot leave', () => {
  assert.equal(step(initialState(), 'NEXT').phase, 0);
  const state = packed();
  assert.deepEqual(state.packed, ['apple']);
  assert.equal(step(state, 'NEXT').phase, 1);
  assert.deepEqual(step(state, 'PACK', { food: 'apple' }).packed, []);
  assert.deepEqual(step(state, 'PACK', { food: 'unknown' }).packed, ['apple']);
});

test('packed foods can be shared repeatedly across multiple friends and refilled on the same plate', () => {
  let state = sharing();
  assert.equal(step(state, 'NEXT').phase, 2);
  state = step(state, 'SELECT', { food: 'apple' });
  assert.equal(step(state, 'FEED', { animal: 'unknown' }).served.length, 0);
  state = step(state, 'FEED', { animal: 'bear' });
  assert.deepEqual(state.served, [{ food: 'apple', animal: 'bear', bites: 0 }]);
  assert.equal(state.selected, null);

  // Nibble bear's apple, then re-share apple to rabbit AND refill bear's apple!
  state = step(state, 'NIBBLE', { animal: 'bear', food: 'apple' });
  assert.equal(state.served[0].bites, 1);

  state = step(step(state, 'SELECT', { food: 'apple' }), 'FEED', { animal: 'rabbit' });
  assert.equal(state.served.length, 2);
  assert.deepEqual(state.served[1], { food: 'apple', animal: 'rabbit', bites: 0 });

  state = step(step(state, 'SELECT', { food: 'apple' }), 'FEED', { animal: 'bear' });
  assert.equal(state.served.length, 2, 'Refilling same food on same plate keeps slot clean');
  assert.equal(state.served[0].bites, 0, 'Refilling resets bite stage back to whole plump food');
  assert.equal(step(state, 'NEXT').phase, 3);
});

test('multi-bite snacks and pourable water cups cycle cleanly through nibble stages', () => {
  let state = step(initialState(), 'PACK', { food: 'carrot' });
  state = step(state, 'PACK', { food: 'water' });
  state = step(step(state, 'NEXT'), 'NEXT');
  state = step(step(state, 'SELECT', { food: 'carrot' }), 'FEED', { animal: 'rabbit' });
  state = step(step(state, 'SELECT', { food: 'water' }), 'FEED', { animal: 'rabbit' });
  assert.deepEqual(state.served, [
    { food: 'carrot', animal: 'rabbit', bites: 0 },
    { food: 'water', animal: 'rabbit', cupLevel: 'full' },
  ]);

  state = step(state, 'NIBBLE', { animal: 'rabbit', food: 'carrot' });
  assert.equal(state.served[0].bites, 1);
  state = step(state, 'NIBBLE', { animal: 'rabbit', food: 'carrot' });
  assert.equal(state.served[0].bites, 2);
  state = step(state, 'NIBBLE', { animal: 'rabbit', food: 'carrot' });
  assert.equal(state.served[0].bites, 2, 'Finished crumbs stay finished until refilled via FEED');

  state = step(state, 'NIBBLE', { animal: 'rabbit', food: 'water' });
  assert.equal(state.served[1].cupLevel, 'half');
  state = step(state, 'NIBBLE', { animal: 'rabbit', food: 'water' });
  assert.equal(state.served[1].cupLevel, 'empty');
  state = step(state, 'NIBBLE', { animal: 'rabbit', food: 'water' });
  assert.equal(
    state.served[1].cupLevel,
    'empty',
    'Empty cup stays empty until refilled from the picnic basket',
  );
  // Refilling water via FEED restores cupLevel to 'full'
  state = step(step(state, 'SELECT', { food: 'water' }), 'FEED', { animal: 'rabbit' });
  assert.equal(state.served[1].cupLevel, 'full');
});

test('forest surprises are optional and discoveries do not duplicate', () => {
  let state = step(packed(), 'NEXT');
  state = step(state, 'DISCOVER', { item: 'butterfly' });
  state = step(state, 'DISCOVER', { item: 'butterfly' });
  assert.deepEqual(state.discoveries, ['butterfly']);
  assert.equal(step(state, 'NEXT').phase, 2);
});

test('all three forest friends can be discovered and preserved across saves', () => {
  let state = step(packed(), 'NEXT');
  state = step(state, 'DISCOVER', { item: 'butterfly' });
  state = step(state, 'DISCOVER', { item: 'frog' });
  state = step(state, 'DISCOVER', { item: 'owl' });
  assert.deepEqual(state.discoveries, ['butterfly', 'frog', 'owl']);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(step(state, 'RESET').discoveries, []);
});

test('older saves with retired discovery items safely start a fresh picnic', () => {
  assert.deepEqual(restore({ ...sharing(), discoveries: ['acorn'] }), initialState());
});

test('all six foods can go to the same animal without a score or failure', () => {
  let state = FOODS.reduce((s, food) => step(s, 'PACK', { food }), initialState());
  state = step(step(state, 'NEXT'), 'NEXT');
  for (const food of FOODS)
    state = step(step(state, 'SELECT', { food }), 'FEED', { animal: 'bear' });
  assert.equal(state.served.length, 6);
  assert.equal(step(state, 'NEXT').phase, 3);
});

test('going back from picnic preserves served plates while unpacking removes unpacked servings', () => {
  let state = step(initialState(), 'PACK', { food: 'apple' });
  state = step(state, 'PACK', { food: 'bread' });
  state = step(step(state, 'NEXT'), 'NEXT');
  state = step(step(state, 'SELECT', { food: 'apple' }), 'FEED', { animal: 'bear' });
  state = step(step(state, 'SELECT', { food: 'bread' }), 'FEED', { animal: 'rabbit' });
  state = step(state, 'SELECT', { food: 'apple' });
  assert.equal(state.selected, 'apple', 'Packed food stays selectable for repeatable sharing');

  // Phase 2 -> Phase 1 preserves served plates and clears selected
  state = step(state, 'BACK');
  assert.equal(state.phase, 1);
  assert.equal(state.selected, null);
  assert.deepEqual(state.served, [
    { food: 'apple', animal: 'bear', bites: 0 },
    { food: 'bread', animal: 'rabbit', bites: 0 },
  ]);

  // Returning to Phase 2 keeps all shared food intact
  state = step(state, 'NEXT');
  assert.equal(state.phase, 2);
  assert.deepEqual(state.served, [
    { food: 'apple', animal: 'bear', bites: 0 },
    { food: 'bread', animal: 'rabbit', bites: 0 },
  ]);

  // Going all the way back to Phase 0 preserves served until unpacked, and unpacking filters served
  state = step(step(state, 'BACK'), 'BACK');
  assert.equal(state.phase, 0);
  assert.deepEqual(state.served, [
    { food: 'apple', animal: 'bear', bites: 0 },
    { food: 'bread', animal: 'rabbit', bites: 0 },
  ]);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);

  state = step(state, 'PACK', { food: 'apple' });
  assert.deepEqual(state.packed, ['bread']);
  assert.deepEqual(state.served, [{ food: 'bread', animal: 'rabbit', bites: 0 }]);
});

test('restore safely rejects broken saves, arbitrary values, and impossible states', () => {
  for (const input of [null, [], 'oops', { phase: 99 }, { phase: 3, packed: [] }]) {
    assert.deepEqual(restore(input), initialState());
  }
  const state = step(step(sharing(), 'SELECT', { food: 'apple' }), 'FEED', { animal: 'rabbit' });
  assert.deepEqual(restore(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(restore({ ...state, packed: ['<script>'] }), initialState());
  assert.deepEqual(
    restore({
      ...state,
      packed: ['water'],
      served: [{ food: 'water', animal: 'rabbit', bites: 1 }],
    }),
    initialState(),
  );
  assert.deepEqual(
    restore({
      ...state,
      served: [{ food: 'apple', animal: 'rabbit', cupLevel: 'half' }],
    }),
    initialState(),
  );
});

test('weather and blanket only accept known choices and reset starts fresh', () => {
  let state = step(packed(), 'WEATHER', { weather: 'rain' });
  state = step(state, 'BLANKET', { blanket: 'sage' });
  assert.equal(state.weather, 'rain');
  assert.equal(state.blanket, 'sage');
  assert.equal(step(state, 'WEATHER', { weather: 'bad' }).weather, 'rain');
  assert.deepEqual(step(state, 'RESET'), initialState());
});

test('out-of-phase actions cannot consume food or skip stages', () => {
  const state = packed();
  assert.deepEqual(step(state, 'FEED', { animal: 'bear' }), state);
  assert.deepEqual(step(state, 'DISCOVER', { item: 'frog' }), state);
  assert.deepEqual(step(sharing(), 'PACK', { food: 'bread' }).packed, ['apple']);
});
