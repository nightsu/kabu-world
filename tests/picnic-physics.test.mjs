import { describe, it, expect } from 'vite-plus/test';
import {
  ANIMAL_X_BOUNDS,
  ANIMAL_Y_BOUNDS,
  BUMP_RELEASE_RATIO,
  clampAnimalOffset,
  createDefaultColliders,
  getAnimalDepthScale,
  getAnimalDepthZIndex,
  resolveAnimalMove,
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
});
