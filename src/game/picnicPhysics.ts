import { ANIMALS, type Animal } from './model';

export interface AnimalOffset {
  x: number;
  y: number;
}

export type AnimalOffsets = Partial<Record<Animal, AnimalOffset>>;

/** Horizontal walk range in % of scene width per friend (keeping everyone inside the meadow). */
export const ANIMAL_X_BOUNDS: Record<Animal, readonly [number, number]> = {
  rabbit: [-12, 34],
  bear: [-26, 26],
  squirrel: [-34, 12],
};

/** Vertical walk range in % of scene height (`cqh`): negative moves back, positive moves forward. */
export const ANIMAL_Y_BOUNDS: readonly [number, number] = [-8, 9];

/** Hysteresis ratio: a bumped friend must separate past this normalized distance before re-triggering. */
export const BUMP_RELEASE_RATIO = 1.22;

export interface AnimalCollider {
  animal: Animal;
  /** Unshifted center X in % of scene width. */
  baseX: number;
  /** Unshifted ground-anchor Y in % of scene height. */
  baseY: number;
  /** Horizontal body half-width in % of scene width. */
  rx: number;
  /** Vertical ground-plane half-depth in % of scene height. */
  ry: number;
}

export interface ResolveAnimalMoveResult {
  offset: AnimalOffset;
  collidedWith: Animal | null;
  clearances: Partial<Record<Animal, number>>;
}

export function getAnimalOffset(offsets: AnimalOffsets | undefined, animal: Animal): AnimalOffset {
  const entry = offsets?.[animal];
  return {
    x: entry?.x ?? 0,
    y: entry?.y ?? 0,
  };
}

export function clampAnimalOffset(animal: Animal, x: number, y: number): AnimalOffset {
  const [minX, maxX] = ANIMAL_X_BOUNDS[animal];
  const [minY, maxY] = ANIMAL_Y_BOUNDS;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    y: Math.max(minY, Math.min(maxY, y)),
  };
}

/** Subtle 2.5D depth scaling as friends walk backward (-y) or forward (+y) on the meadow. */
export function getAnimalDepthScale(offsetY: number): number {
  const scale = 1 + offsetY * 0.008;
  return Number(Math.max(0.92, Math.min(1.08, scale)).toFixed(4));
}

/**
 * Dynamic z-index so foreground animals naturally overlap background animals while staying
 * strictly above the rear rain umbrella pole (z=1) and below the foreground canopy (z=30).
 */
export function getAnimalDepthZIndex(offsetY: number): number {
  return 12 + Math.round(offsetY);
}

/** Sorts animals back-to-front by vertical offset for canvas/SVG photo compositing. */
export function sortAnimalsByDepth(offsets: AnimalOffsets | undefined): Animal[] {
  return [...ANIMALS].sort((a, b) => getAnimalOffset(offsets, a).y - getAnimalOffset(offsets, b).y);
}

export function createDefaultColliders(): Record<Animal, AnimalCollider> {
  return {
    rabbit: { animal: 'rabbit', baseX: 32.3, baseY: 80, rx: 5.6, ry: 2.75 },
    bear: { animal: 'bear', baseX: 50, baseY: 80, rx: 6.0, ry: 2.75 },
    squirrel: { animal: 'squirrel', baseX: 67.7, baseY: 80, rx: 5.4, ry: 2.75 },
  };
}

function normalizedDistance(
  aPos: { x: number; y: number },
  bPos: { x: number; y: number },
  sumRx: number,
  sumRy: number,
): number {
  return Math.hypot((aPos.x - bPos.x) / sumRx, (aPos.y - bPos.y) / sumRy);
}

/**
 * Resolves a desired 2D walk offset against all sibling animals using a soft 2.5D elliptical
 * footprint so friends in the same row gently bump instead of clipping through each other,
 * while friends staggered front-to-back can walk past cleanly.
 */
export function resolveAnimalMove(
  moving: Animal,
  desired: AnimalOffset,
  currentOffsets: AnimalOffsets,
  colliders: Record<Animal, AnimalCollider>,
): ResolveAnimalMoveResult {
  const mc = colliders[moving];
  const prev = getAnimalOffset(currentOffsets, moving);
  let cand = clampAnimalOffset(moving, desired.x, desired.y);

  const others = ANIMALS.filter((a) => a !== moving).map((animal) => {
    const oc = colliders[animal];
    const off = getAnimalOffset(currentOffsets, animal);
    return {
      animal,
      x: oc.baseX + off.x,
      y: oc.baseY + off.y,
      sumRx: Math.max(4, mc.rx + oc.rx),
      sumRy: Math.max(2, mc.ry + oc.ry),
    };
  });

  let collidedWith: Animal | null = null;
  let closestNorm = Infinity;

  // Two relaxation passes keep sliding around one friend smooth without snapping into a third.
  for (let pass = 0; pass < 2; pass++) {
    for (const other of others) {
      const mx = mc.baseX + cand.x;
      const my = mc.baseY + cand.y;
      let dx = mx - other.x;
      let dy = my - other.y;
      let norm = Math.hypot(dx / other.sumRx, dy / other.sumRy);
      if (norm < 1) {
        if (norm < closestNorm) {
          closestNorm = norm;
          collidedWith = other.animal;
        }
        if (norm < 0.001) {
          const prevDx = mc.baseX + prev.x - other.x;
          const prevDy = mc.baseY + prev.y - other.y;
          const fallbackSign =
            prevDx !== 0 ? Math.sign(prevDx) : Math.sign(mc.baseX - other.x) || 1;
          dx = fallbackSign * other.sumRx;
          dy = prevDy;
          norm = Math.hypot(dx / other.sumRx, dy / other.sumRy) || 1;
        }
        const push = 1.02 / norm;
        const nextMx = other.x + dx * push;
        const nextMy = other.y + dy * push;
        cand = clampAnimalOffset(moving, nextMx - mc.baseX, nextMy - mc.baseY);
      }
    }
  }

  // If clamped between a boundary and a friend, pull back along prev -> cand so overlap stays zero.
  const isClear = (off: AnimalOffset) => {
    const mx = mc.baseX + off.x;
    const my = mc.baseY + off.y;
    return others.every((o) => normalizedDistance({ x: mx, y: my }, o, o.sumRx, o.sumRy) >= 0.97);
  };

  if (!isClear(cand)) {
    let lo = 0;
    let hi = 1;
    let best = prev;
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) * 0.5;
      const probe = clampAnimalOffset(
        moving,
        prev.x + (cand.x - prev.x) * mid,
        prev.y + (cand.y - prev.y) * mid,
      );
      if (isClear(probe)) {
        best = probe;
        lo = mid;
      } else {
        hi = mid;
      }
    }
    cand = best;
  }

  const finalMx = mc.baseX + cand.x;
  const finalMy = mc.baseY + cand.y;
  const clearances: Partial<Record<Animal, number>> = {};
  for (const other of others) {
    clearances[other.animal] = normalizedDistance(
      { x: finalMx, y: finalMy },
      other,
      other.sumRx,
      other.sumRy,
    );
  }

  return { offset: cand, collidedWith, clearances };
}
