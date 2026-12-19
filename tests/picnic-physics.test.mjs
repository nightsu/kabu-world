import { describe, it, expect } from 'vite-plus/test';
import {
  ANIMAL_X_BOUNDS,
  ANIMAL_Y_BOUNDS,
  BUMP_RELEASE_RATIO,
  HOLD_MAX_RATIO,
  HOLD_TARGET_RATIO,
  clampAnimalOffset,
  createDefaultColliders,
  disconnectAnimalHands,
  getAnimalDepthScale,
  getAnimalDepthZIndex,
  getHandHoldFlags,
  pruneInvalidHandLinks,
  resolveAnimalMove,
  resolveHandHoldOnRelease,
  sortAnimalsByDepth,
} from '../src/game/picnicPhysics';

describe('picnic 2.5D meadow walk physics and soft collision', () => {
  it('clamps horizontal and vertical offsets within safe meadow bounds', () => {
    expect(clampAnimalOffset('rabbit', -99, -99)).toEqual({
      x: ANIMAL_X_BOUNDS.rabbit[0],
      y: ANIMAL_Y_BOUNDS[0],
    });
    expect(clampAnimalOffset('squirrel', 99, 99)).toEqual({
      x: ANIMAL_X_BOUNDS.squirrel[1],
      y: ANIMAL_Y_BOUNDS[1],
    });
  });

  it('computes subtle 2.5D depth scaling and z-index sorting between umbrella pole and canopy', () => {
    const backScale = getAnimalDepthScale(ANIMAL_Y_BOUNDS[0]);
    const frontScale = getAnimalDepthScale(ANIMAL_Y_BOUNDS[1]);
    expect(backScale).toBeLessThan(1);
    expect(frontScale).toBeGreaterThan(1);

    for (let y = ANIMAL_Y_BOUNDS[0]; y <= ANIMAL_Y_BOUNDS[1]; y += 1) {
      const z = getAnimalDepthZIndex(y);
      expect(z).toBeGreaterThan(1);
      expect(z).toBeLessThan(24);
    }
    expect(getAnimalDepthZIndex(6)).toBeGreaterThan(getAnimalDepthZIndex(-5));

    const sorted = sortAnimalsByDepth({
      rabbit: { x: 0, y: 5 },
      bear: { x: 0, y: -4 },
      squirrel: { x: 0, y: 1 },
    });
    expect(sorted).toEqual(['bear', 'squirrel', 'rabbit']);
  });

  it('blocks same-row friends from overlapping and reports which friend was bumped', () => {
    const colliders = createDefaultColliders();
    // Moving Rabbit far right straight into Bear on the same row triggers a soft collision with Bear.
    const bumped = resolveAnimalMove('rabbit', { x: 14, y: 0 }, {}, colliders);
    expect(bumped.collidedWith).toBe('bear');
    expect(bumped.offset.x).toBeLessThan(10);
    expect(bumped.clearances.bear).toBeGreaterThanOrEqual(0.99);
    expect(bumped.clearances.bear).toBeLessThan(BUMP_RELEASE_RATIO);
  });

  it('allows staggered front/back friends to walk past each other without colliding', () => {
    const colliders = createDefaultColliders();
    // Stepping Rabbit backward (-7cqh) lets Rabbit walk smoothly behind Bear without bumping.
    const passed = resolveAnimalMove('rabbit', { x: 18, y: -7 }, {}, colliders);
    expect(passed.collidedWith).toBeNull();
    expect(passed.offset.x).toBeCloseTo(18, 2);
    expect(passed.offset.y).toBeCloseTo(-7, 2);
  });

  it('clasps hands only when standing side-by-side in the same row and snaps smoothly', () => {
    const colliders = createDefaultColliders();
    // Distance between Rabbit (32.3) and Bear (50) is 17.7, sumRx is 11.6 -> ratio ~1.526 (too far).
    const offsets = { rabbit: { x: 4, y: 0 }, bear: { x: 0, y: 0 } }; // gap = 13.7, ratio ~1.18 <= HOLD_MAX_RATIO
    expect(HOLD_MAX_RATIO).toBeGreaterThan(1.18);

    // Seated friends do NOT hold hands.
    const seatedResult = resolveHandHoldOnRelease(
      'rabbit',
      offsets,
      { rabbit: true, bear: false },
      colliders,
    );
    expect(seatedResult.links).toEqual([]);
    expect(seatedResult.snapped).toBe(false);

    // Deeply staggered front/back friends do NOT hold hands.
    const staggeredResult = resolveHandHoldOnRelease(
      'rabbit',
      { rabbit: { x: 4, y: -5 }, bear: { x: 0, y: 0 } },
      { rabbit: true, bear: true },
      colliders,
    );
    expect(staggeredResult.links).toEqual([]);

    // Standing same-row friends clasp hands and gently snap to HOLD_TARGET_RATIO.
    const joined = resolveHandHoldOnRelease(
      'rabbit',
      offsets,
      { rabbit: true, bear: true },
      colliders,
    );
    expect(joined.links).toEqual([{ left: 'rabbit', right: 'bear' }]);
    expect(joined.joinedLinks).toEqual([{ left: 'rabbit', right: 'bear' }]);
    expect(joined.snapped).toBe(true);
    const sumRx = colliders.rabbit.rx + colliders.bear.rx;
    const finalGap = colliders.bear.baseX - (colliders.rabbit.baseX + joined.offset.x);
    expect(finalGap).toBeCloseTo(sumRx * HOLD_TARGET_RATIO, 2);

    const flags = getHandHoldFlags(joined.links);
    expect(flags.rabbit).toEqual({ left: false, right: true });
    expect(flags.bear).toEqual({ left: true, right: false });
  });

  it('supports a three-friend hand-holding chain and disconnects cleanly on pull or sit', () => {
    const colliders = createDefaultColliders();
    const offsets = {
      rabbit: { x: 6, y: 0 }, // center 38.3
      bear: { x: 0, y: 0 }, // center 50.0
      squirrel: { x: -6, y: 0 }, // center 61.7
    };
    const allStanding = { rabbit: true, bear: true, squirrel: true };

    const chain = resolveHandHoldOnRelease('bear', offsets, allStanding, colliders);
    expect(chain.links).toEqual([
      { left: 'rabbit', right: 'bear' },
      { left: 'bear', right: 'squirrel' },
    ]);
    expect(getHandHoldFlags(chain.links).bear).toEqual({ left: true, right: true });

    // Pulling Rabbit away disconnects only Rabbit's link; Bear and Squirrel stay joined.
    const afterPull = disconnectAnimalHands(chain.links, 'rabbit');
    expect(afterPull).toEqual([{ left: 'bear', right: 'squirrel' }]);

    // Sitting Bear down invalidates links involving Bear.
    const afterSit = pruneInvalidHandLinks(
      chain.links,
      offsets,
      { rabbit: true, bear: false, squirrel: true },
      colliders,
    );
    expect(afterSit).toEqual([]);
  });
});
