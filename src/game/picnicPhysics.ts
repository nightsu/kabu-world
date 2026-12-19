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

/** Maximum normalized center distance at which two standing friends in the same row clasp hands. */
export const HOLD_MAX_RATIO = 1.32;

/** Target horizontal spacing ratio on clasp so extended plush paws gently kiss without body clipping. */
export const HOLD_TARGET_RATIO = 0.975;

/** Maximum vertical depth gap (in `cqh`) for two standing friends to count as side-by-side. */
export const HOLD_MAX_DY_CQH = 2.8;

export interface HandLink {
  /** The friend on the left (extends right arm). */
  left: Animal;
  /** The friend on the right (extends left arm). */
  right: Animal;
}

export interface AnimalHandFlags {
  left: boolean;
  right: boolean;
}

export type HandFlagsMap = Partial<Record<Animal, AnimalHandFlags>>;

export function handLinkKey(link: HandLink): string {
  return `${link.left}-${link.right}`;
}

export function disconnectAnimalHands(links: readonly HandLink[], animal: Animal): HandLink[] {
  return links.filter((link) => link.left !== animal && link.right !== animal);
}

export function getHandHoldFlags(links: readonly HandLink[]): HandFlagsMap {
  const flags: HandFlagsMap = {};
  for (const link of links) {
    flags[link.left] = { left: flags[link.left]?.left ?? false, right: true };
    flags[link.right] = { left: true, right: flags[link.right]?.right ?? false };
  }
  return flags;
}

function getWorldCenter(
  animal: Animal,
  offsets: AnimalOffsets,
  colliders: Record<Animal, AnimalCollider>,
): { x: number; y: number } {
  const c = colliders[animal];
  const off = getAnimalOffset(offsets, animal);
  return { x: c.baseX + off.x, y: c.baseY + off.y };
}

function hasNeighborBetween(
  left: Animal,
  right: Animal,
  offsets: AnimalOffsets,
  colliders: Record<Animal, AnimalCollider>,
): boolean {
  const lp = getWorldCenter(left, offsets, colliders);
  const rp = getWorldCenter(right, offsets, colliders);
  for (const other of ANIMALS) {
    if (other === left || other === right) continue;
    const op = getWorldCenter(other, offsets, colliders);
    const sameRow = Math.abs(op.y - (lp.y + rp.y) * 0.5) <= HOLD_MAX_DY_CQH;
    if (sameRow && op.x > lp.x && op.x < rp.x) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether a standing friend released at `offsets[moving]` is within the hand-holding
 * zone beside one or both adjacent standing friends (supporting 2-friend pairs and 3-friend chains).
 * Returns the gentle snap offset and the resulting links to add/keep for `moving`.
 */
export function resolveHandHoldOnRelease(
  moving: Animal,
  offsets: AnimalOffsets,
  standing: Partial<Record<Animal, boolean>>,
  colliders: Record<Animal, AnimalCollider>,
  existingLinks: readonly HandLink[] = [],
): {
  offset: AnimalOffset;
  snapped: boolean;
  links: HandLink[];
  joinedLinks: HandLink[];
} {
  const current = getAnimalOffset(offsets, moving);
  const baseLinks = disconnectAnimalHands(existingLinks, moving);
  if (!standing[moving]) {
    return { offset: current, snapped: false, links: baseLinks, joinedLinks: [] };
  }

  const mc = colliders[moving];
  const mp = getWorldCenter(moving, offsets, colliders);

  let leftNeighbor: { animal: Animal; x: number; y: number; sumRx: number; norm: number } | null =
    null;
  let rightNeighbor: { animal: Animal; x: number; y: number; sumRx: number; norm: number } | null =
    null;

  for (const other of ANIMALS) {
    if (other === moving || !standing[other]) continue;
    const oc = colliders[other];
    const op = getWorldCenter(other, offsets, colliders);
    const dy = Math.abs(mp.y - op.y);
    if (dy > HOLD_MAX_DY_CQH) continue;
    const dx = mp.x - op.x;
    if (Math.abs(dx) < 0.01) continue;
    const sumRx = Math.max(4, mc.rx + oc.rx);
    const sumRy = Math.max(2, mc.ry + oc.ry);
    const norm = normalizedDistance(mp, op, sumRx, sumRy);
    if (norm > HOLD_MAX_RATIO) continue;

    if (dx > 0) {
      // `other` is to the left of `moving`
      if (hasNeighborBetween(other, moving, offsets, colliders)) continue;
      if (!leftNeighbor || norm < leftNeighbor.norm) {
        leftNeighbor = { animal: other, x: op.x, y: op.y, sumRx, norm };
      }
    } else {
      // `other` is to the right of `moving`
      if (hasNeighborBetween(moving, other, offsets, colliders)) continue;
      if (!rightNeighbor || norm < rightNeighbor.norm) {
        rightNeighbor = { animal: other, x: op.x, y: op.y, sumRx, norm };
      }
    }
  }

  if (!leftNeighbor && !rightNeighbor) {
    return { offset: current, snapped: false, links: baseLinks, joinedLinks: [] };
  }

  let targetX = mp.x;
  let targetY = mp.y;

  if (leftNeighbor && rightNeighbor) {
    // Only join both if there is enough room between them without crushing into either body.
    const minSpan = (leftNeighbor.sumRx + rightNeighbor.sumRx) * 0.92;
    if (rightNeighbor.x - leftNeighbor.x >= minSpan) {
      targetY = (leftNeighbor.y + rightNeighbor.y) * 0.5;
      const idealFromLeft = leftNeighbor.x + leftNeighbor.sumRx * HOLD_TARGET_RATIO;
      const idealFromRight = rightNeighbor.x - rightNeighbor.sumRx * HOLD_TARGET_RATIO;
      targetX = (idealFromLeft + idealFromRight) * 0.5;
    } else if (leftNeighbor.norm <= rightNeighbor.norm) {
      rightNeighbor = null;
    } else {
      leftNeighbor = null;
    }
  }

  if (leftNeighbor && !rightNeighbor) {
    targetX = leftNeighbor.x + leftNeighbor.sumRx * HOLD_TARGET_RATIO;
    targetY = leftNeighbor.y;
  } else if (rightNeighbor && !leftNeighbor) {
    targetX = rightNeighbor.x - rightNeighbor.sumRx * HOLD_TARGET_RATIO;
    targetY = rightNeighbor.y;
  }

  const nextOffset = clampAnimalOffset(moving, targetX - mc.baseX, targetY - mc.baseY);
  const snapped = Math.hypot(nextOffset.x - current.x, nextOffset.y - current.y) > 0.08;

  // Verify the snapped point is genuinely still in range for each chosen neighbor (boundary safe).
  const finalPos = { x: mc.baseX + nextOffset.x, y: mc.baseY + nextOffset.y };
  const added: HandLink[] = [];
  if (leftNeighbor) {
    const oc = colliders[leftNeighbor.animal];
    const norm = normalizedDistance(
      finalPos,
      leftNeighbor,
      leftNeighbor.sumRx,
      Math.max(2, mc.ry + oc.ry),
    );
    if (norm <= HOLD_MAX_RATIO && finalPos.x > leftNeighbor.x) {
      added.push({ left: leftNeighbor.animal, right: moving });
    }
  }
  if (rightNeighbor) {
    const oc = colliders[rightNeighbor.animal];
    const norm = normalizedDistance(
      finalPos,
      rightNeighbor,
      rightNeighbor.sumRx,
      Math.max(2, mc.ry + oc.ry),
    );
    if (norm <= HOLD_MAX_RATIO && rightNeighbor.x > finalPos.x) {
      added.push({ left: moving, right: rightNeighbor.animal });
    }
  }

  const existingKeys = new Set(existingLinks.map(handLinkKey));
  const joinedLinks = added.filter((link) => !existingKeys.has(handLinkKey(link)));
  const finalLinks = [...baseLinks];
  for (const link of added) {
    const key = handLinkKey(link);
    if (!finalLinks.some((l) => handLinkKey(l) === key)) {
      // Enforce single link per hand side so a side never attaches to two friends at once.
      const filtered = finalLinks.filter((l) => l.left !== link.left && l.right !== link.right);
      finalLinks.length = 0;
      finalLinks.push(...filtered, link);
    }
  }

  return {
    offset: added.length > 0 ? nextOffset : current,
    snapped: added.length > 0 && snapped,
    links: finalLinks,
    joinedLinks,
  };
}

/** Filters links down to only those where both partners are still standing and within reach. */
export function pruneInvalidHandLinks(
  links: readonly HandLink[],
  offsets: AnimalOffsets,
  standing: Partial<Record<Animal, boolean>>,
  colliders: Record<Animal, AnimalCollider>,
): HandLink[] {
  return links.filter((link) => {
    if (!standing[link.left] || !standing[link.right]) return false;
    const lp = getWorldCenter(link.left, offsets, colliders);
    const rp = getWorldCenter(link.right, offsets, colliders);
    if (rp.x <= lp.x) return false;
    if (Math.abs(lp.y - rp.y) > HOLD_MAX_DY_CQH + 0.5) return false;
    const sumRx = Math.max(4, colliders[link.left].rx + colliders[link.right].rx);
    const sumRy = Math.max(2, colliders[link.left].ry + colliders[link.right].ry);
    return normalizedDistance(lp, rp, sumRx, sumRy) <= HOLD_MAX_RATIO + 0.08;
  });
}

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
