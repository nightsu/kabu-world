import type { ObstacleKind } from './model';

export const ARENA_WIDTH = 1200;
export const ARENA_HEIGHT = 520;

export const FLOOR_BOUNDS = {
  minX: 145,
  maxX: 1055,
  minY: 292,
  maxY: 468,
} as const;

const BACK_LANE_Y = 324;
const MID_LANE_Y = 392;
const FRONT_LANE_Y = 446;

export const PATROL_WAYPOINTS: readonly { x: number; y: number }[] = [
  { x: 950, y: BACK_LANE_Y },
  { x: 960, y: MID_LANE_Y },
  { x: 240, y: MID_LANE_Y },
  { x: 250, y: BACK_LANE_Y },
];

export type PatrolRoute = 'lanes' | 'circle' | 'wave' | 'thrill';

const circle = Array.from({ length: 60 }, (_, index) => {
  const angle = (2 * Math.PI * index) / 60;
  return { x: 600 + 310 * Math.cos(angle), y: 385 + 56 * Math.sin(angle) };
});
const wave = Array.from({ length: 41 }, (_, index) => {
  const t = index / 40;
  return { x: 240 + 720 * t, y: 385 + 52 * Math.sin(2 * Math.PI * t) };
});
/**
 * "Safe Thrill" (安全的刺激感) Foreground Close-Pass:
 * Sweeps from the sunlit upper atrium forward toward the toddler's 95cm eye-level camera,
 * gliding naturally through the close-pass foreground lane (y ~ 448) without fisheye distortion.
 */
const thrill = Array.from({ length: 64 }, (_, index) => {
  const angle = (2 * Math.PI * index) / 64;
  return {
    x: 600 + 340 * Math.cos(angle),
    y: 386 - 62 * Math.cos(angle) + 60 * Math.sin(angle),
  };
}).map((pt) => ({
  x: Math.max(FLOOR_BOUNDS.minX, Math.min(FLOOR_BOUNDS.maxX, pt.x)),
  y: Math.max(FLOOR_BOUNDS.minY, Math.min(FLOOR_BOUNDS.maxY, pt.y)),
}));

const patrolPaths: Record<PatrolRoute, typeof PATROL_WAYPOINTS> = {
  lanes: PATROL_WAYPOINTS,
  circle,
  wave: [...wave, ...wave.slice(1, -1).reverse()],
  thrill,
};

export function selectPatrolRoute(arena: ArenaState, route: PatrolRoute): ArenaState {
  if (arena.route === route) return arena;
  const points = patrolPaths[route];
  const { x, y } = arena.robot;
  const waypointIndex = points.reduce((nearest, point, index) => {
    const best = points[nearest]!;
    return dist(x, y, point.x, point.y) < dist(x, y, best.x, best.y) ? index : nearest;
  }, 0);
  return {
    ...arena,
    route,
    robot: { ...arena.robot, waypointIndex, targetPoint: null },
  };
}

export type RobotCruiseMode = 'cruising' | 'warning' | 'braking' | 'detouring' | 'paused';

export interface TrailPoint {
  x: number;
  y: number;
  facing: 1 | -1;
}

export interface CleanSheenPoint {
  x: number;
  y: number;
  age: number;
}

export type DustSpotKind = 'leaf' | 'crumb' | 'spill' | 'water' | 'petal';

export interface FloorDustSpot {
  id: number;
  x: number;
  y: number;
  kind: DustSpotKind;
  swept: boolean;
  sweepAge: number;
}

export interface RobotActorState {
  x: number;
  y: number;
  heading: number;
  facing: 1 | -1;
  /** Continuous 3D-ish yaw (`-1` = left 3/4, `0` = straight toward toddler/screen, `+1` = right 3/4). */
  yaw: number;
  mode: RobotCruiseMode;
  estopPressed: boolean;
  modeTimer: number;
  speed: number;
  waypointIndex: number;
  targetPoint: { x: number; y: number } | null;
  detourTarget: { x: number; y: number } | null;
  activeObstacleId: number | null;
  brushAngle: number;
  trail: TrailPoint[];
  /** Time-aged floor sheen points that smoothly evaporate to opacity 0 instead of snapping shorter. */
  cleanSheen: CleanSheenPoint[];
}

export interface ArenaObstacle {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  ttl: number;
  status: 'waiting' | 'yielding' | 'clearing';
  clearTimer: number;
}

export interface KidCompanionState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  /** Continuous 2.5D body yaw (`-1` = left 3/4, `0` = round front-facing pass, `+1` = right 3/4). */
  bodyYaw: number;
  walking: boolean;
  /** Seconds spent in the current walk/idle state for debounce hysteresis. */
  gaitHoldTimer: number;
}

export interface ArenaState {
  route: PatrolRoute;
  robot: RobotActorState;
  kidCompanion: KidCompanionState;
  obstacles: ArenaObstacle[];
  dustSpots: FloorDustSpot[];
  sweptCount: number;
  nextEntityId: number;
}

export type ArenaEvent =
  | { type: 'warning'; obstacleId: number; kind: ObstacleKind }
  | { type: 'brake'; obstacleId: number; kind: ObstacleKind }
  | { type: 'detour'; obstacleId: number | null; kind?: ObstacleKind }
  | { type: 'cleared'; obstacleId: number; kind: ObstacleKind }
  | { type: 'swept'; spotId: number };

export interface KidFollowerPose {
  x: number;
  y: number;
  facing: 1 | -1;
  /** Continuous 2.5D body yaw (`-1..+1`) for smooth non-flat plush turning. */
  bodyYaw: number;
  scale: number;
  peeking: boolean;
  walking: boolean;
}

export const SHEEN_MAX_AGE = 5.2;

const BASE_SPEED = 62;
const LANE_CHANGE_SPEED = 32;
const WARNING_DIST = 268;
const BRAKE_DIST = 194;
const BRAKE_HOLD_SEC = 1.9;
const KID_BRAKE_HOLD_SEC = 2.7;
const DETOUR_MAX_SEC = 3.6;
const TRAIL_SPACING = 8;
const SHEEN_SPACING = 14;
const MAX_TRAIL_POINTS = 100;

/**
 * 2.5D elliptical ground-footprint exclusion envelope (in `1200x520` arena units) between the
 * commercial sweeper chassis and an obstacle so their rendered sprites NEVER visually overlap!
 */
export function getObstacleClearanceEnvelope(
  kind: ObstacleKind,
  avgY: number,
): { rx: number; ry: number } {
  const scale = getDepthScale(avgY);
  const baseRx = kind === 'cart' ? 168 : kind === 'sign' ? 148 : 146;
  const baseRy = kind === 'cart' ? 62 : kind === 'sign' ? 56 : 52;
  return {
    rx: baseRx * scale,
    ry: baseRy * scale,
  };
}

function resolveRobotObstacleSeparation(
  robot: RobotActorState,
  obstacles: readonly ArenaObstacle[],
): { pushedBy: ArenaObstacle | null } {
  let pushedBy: ArenaObstacle | null = null;
  for (const obs of obstacles) {
    if (obs.status === 'clearing') continue;
    const avgY = (robot.y + obs.y) * 0.5;
    const { rx, ry } = getObstacleClearanceEnvelope(obs.kind, avgY);
    let relX = robot.x - obs.x;
    let relY = robot.y - obs.y;
    let norm = Math.hypot(relX / rx, relY / ry);
    if (norm < 1) {
      if (norm < 0.001) {
        relX = -Math.cos(robot.heading) * rx;
        relY = -Math.sin(robot.heading) * ry;
        norm = 1;
      } else {
        const pushScale = 1.015 / norm;
        relX *= pushScale;
        relY *= pushScale;
      }
      const clamped = clampFloorPoint(obs.x + relX, obs.y + relY);
      robot.x = clamped.x;
      robot.y = clamped.y;
      pushedBy = obs;
    }
  }
  return { pushedBy };
}

export function clampFloorPoint(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(FLOOR_BOUNDS.minX, Math.min(FLOOR_BOUNDS.maxX, x)),
    y: Math.max(FLOOR_BOUNDS.minY, Math.min(FLOOR_BOUNDS.maxY, y)),
  };
}

/**
 * Storybook medium-telephoto 2.5D depth scaling aligned with the mall floor tiles (`y=225` horizon):
 * Farther back near shopfronts/elevator (`minY`) renders at a sturdy `0.82`, mid-atrium (`MID_LANE_Y`)
 * sits near `1.01`, and the foreground close-pass lane (`maxY`) warms up to `1.16` (~1.41x span)
 * without wide-angle fisheye size jumps.
 */
export function getDepthScale(y: number): number {
  const t = Math.max(
    0,
    Math.min(1, (y - FLOOR_BOUNDS.minY) / (FLOOR_BOUNDS.maxY - FLOOR_BOUNDS.minY)),
  );
  return 0.82 + t * 0.34;
}

/** Returns `0..1` proximity factor when the robot glides into the close-pass foreground zone. */
export function getForegroundLoomFactor(y: number): number {
  return Math.max(0, Math.min(1, (y - 412) / (FLOOR_BOUNDS.maxY - 412)));
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

const INITIAL_DUST_SEED: ReadonlyArray<{ x: number; y: number; kind: FloorDustSpot['kind'] }> = [
  { x: 460, y: MID_LANE_Y - 4, kind: 'crumb' },
  { x: 740, y: FRONT_LANE_Y - 12, kind: 'leaf' },
  { x: 890, y: BACK_LANE_Y + 8, kind: 'spill' },
  { x: 610, y: BACK_LANE_Y - 4, kind: 'crumb' },
  { x: 350, y: MID_LANE_Y + 10, kind: 'leaf' },
];

export function createInitialArena(): ArenaState {
  const start = { x: 270, y: MID_LANE_Y };
  const trail: TrailPoint[] = [];
  for (let i = 20; i >= 0; i--) {
    trail.push({
      x: Math.max(FLOOR_BOUNDS.minX, start.x - i * TRAIL_SPACING),
      y: start.y,
      facing: 1,
    });
  }
  const dustSpots: FloorDustSpot[] = INITIAL_DUST_SEED.map((seed, idx) => ({
    id: idx + 1,
    x: seed.x,
    y: seed.y,
    kind: seed.kind,
    swept: false,
    sweepAge: 0,
  }));
  const initialKidSpot = clampFloorPoint(start.x - 136, start.y + 8);
  return {
    route: 'lanes',
    robot: {
      x: start.x,
      y: start.y,
      heading: 0,
      facing: 1,
      yaw: 0.85,
      mode: 'cruising',
      estopPressed: false,
      modeTimer: 0,
      speed: BASE_SPEED,
      waypointIndex: 1,
      targetPoint: null,
      detourTarget: null,
      activeObstacleId: null,
      brushAngle: 0,
      trail,
      cleanSheen: [{ x: start.x, y: start.y, age: 0 }],
    },
    kidCompanion: {
      x: initialKidSpot.x,
      y: initialKidSpot.y,
      vx: 0,
      vy: 0,
      facing: 1,
      bodyYaw: 1,
      walking: false,
      gaitHoldTimer: 0,
    },
    obstacles: [],
    dustSpots,
    sweptCount: 0,
    nextEntityId: 10,
  };
}

/** Places the autonomous toddler companion smoothly into the trailing comfort slot behind the robot. */
export function syncKidCompanionBehindRobot(arena: ArenaState): ArenaState {
  const { robot } = arena;
  const spot = clampFloorPoint(
    robot.x - Math.cos(robot.heading) * 136,
    robot.y - Math.sin(robot.heading) * 32 + 8,
  );
  const facing: 1 | -1 = robot.x >= spot.x ? 1 : -1;
  return {
    ...arena,
    kidCompanion: {
      x: spot.x,
      y: spot.y,
      vx: 0,
      vy: 0,
      facing,
      bodyYaw: facing,
      walking: false,
      gaitHoldTimer: 0,
    },
  };
}

/** Summons the robot forward into a close-pass foreground lane toward the toddler's screen! */
export function triggerForegroundThrillPass(arena: ArenaState): ArenaState {
  const switched = selectPatrolRoute(arena, 'thrill');
  const closeSpot = clampFloorPoint(600, FRONT_LANE_Y + 8);
  return {
    ...switched,
    robot: {
      ...switched.robot,
      mode: switched.robot.mode === 'paused' ? 'cruising' : switched.robot.mode,
      estopPressed: false,
      targetPoint: closeSpot,
    },
  };
}

export function spawnObstacleAhead(arena: ArenaState, kind: ObstacleKind): ArenaState {
  const dirX =
    Math.abs(Math.cos(arena.robot.heading)) > 0.25
      ? Math.sign(Math.cos(arena.robot.heading))
      : arena.robot.facing;
  const preferredDist = 256;
  const minSafeSpawnDist = 206;
  const aheadCandidate = clampFloorPoint(arena.robot.x + dirX * preferredDist, arena.robot.y);
  const aheadDist = Math.hypot(aheadCandidate.x - arena.robot.x, aheadCandidate.y - arena.robot.y);

  // If the robot is near a wall facing outward, place the obstacle in the open floor across from it
  // with generous 236px runway so it turns cleanly and approaches head-on without instant overlap!
  const finalSpot =
    aheadDist >= minSafeSpawnDist
      ? aheadCandidate
      : clampFloorPoint(arena.robot.x - dirX * preferredDist, arena.robot.y);

  const kept = arena.obstacles.filter((o) => (kind === 'kid' ? o.kind !== 'kid' : true)).slice(-3);

  const obstacle: ArenaObstacle = {
    id: arena.nextEntityId,
    kind,
    x: finalSpot.x,
    y: finalSpot.y,
    ttl: 16,
    status: 'waiting',
    clearTimer: 0,
  };
  return {
    ...arena,
    robot: {
      ...arena.robot,
      targetPoint: { x: finalSpot.x, y: finalSpot.y },
    },
    obstacles: [...kept, obstacle],
    nextEntityId: arena.nextEntityId + 1,
  };
}

export function removeKidObstacles(arena: ArenaState): ArenaState {
  const nextObstacles = arena.obstacles.filter((o) => o.kind !== 'kid');
  const clearedActive =
    arena.robot.activeObstacleId !== null &&
    !nextObstacles.some((o) => o.id === arena.robot.activeObstacleId);
  return {
    ...arena,
    obstacles: nextObstacles,
    robot: clearedActive
      ? { ...arena.robot, mode: 'cruising', modeTimer: 0, activeObstacleId: null }
      : arena.robot,
  };
}

export function summonRobotTo(arena: ArenaState, x: number, y: number): ArenaState {
  const spot = clampFloorPoint(x, y);
  return {
    ...arena,
    robot: {
      ...arena.robot,
      targetPoint: spot,
    },
  };
}

export function toggleRobotPause(
  arena: ArenaState,
  source: 'estop' | 'power' = 'power',
): { arena: ArenaState; paused: boolean } {
  const isPaused = arena.robot.mode === 'paused';
  if (isPaused) {
    return {
      paused: false,
      arena: {
        ...arena,
        robot: {
          ...arena.robot,
          mode: 'cruising',
          estopPressed: false,
          modeTimer: 0,
          speed: BASE_SPEED,
        },
      },
    };
  }
  return {
    paused: true,
    arena: {
      ...arena,
      robot: {
        ...arena.robot,
        mode: 'paused',
        estopPressed: source === 'estop',
        modeTimer: 0,
        speed: 0,
      },
    },
  };
}

export function addDustSpot(
  arena: ArenaState,
  kind: DustSpotKind,
  x: number,
  y: number,
  options?: { summon?: boolean },
): ArenaState {
  const spot = clampFloorPoint(x, y);
  const kept = arena.dustSpots.slice(-7);
  const newSpot: FloorDustSpot = {
    id: arena.nextEntityId,
    x: spot.x,
    y: spot.y,
    kind,
    swept: false,
    sweepAge: 0,
  };
  const shouldSummon = options?.summon !== false;
  return {
    ...arena,
    dustSpots: [...kept, newSpot],
    nextEntityId: arena.nextEntityId + 1,
    robot: shouldSummon
      ? {
          ...arena.robot,
          targetPoint: spot,
        }
      : arena.robot,
  };
}

export function moveObstacle(
  arena: ArenaState,
  obstacleId: number,
  x: number,
  y: number,
): ArenaState {
  const clamped = {
    x: Math.max(FLOOR_BOUNDS.minX, Math.min(FLOOR_BOUNDS.maxX, x)),
    y: Math.max(FLOOR_BOUNDS.minY, Math.min(FLOOR_BOUNDS.maxY, y)),
  };
  let found = false;
  const obstacles = arena.obstacles.map((obs) => {
    if (obs.id !== obstacleId || obs.status === 'clearing') return obs;
    found = true;
    return {
      ...obs,
      x: clamped.x,
      y: clamped.y,
      ttl: Math.max(obs.ttl, 16),
      status: obs.status === 'yielding' ? ('waiting' as const) : obs.status,
    };
  });
  if (!found) return arena;
  const foundObs = obstacles.find((o) => o.id === obstacleId && o.status !== 'clearing');
  let nextRobot = { ...arena.robot };
  if (foundObs) {
    const { pushedBy } = resolveRobotObstacleSeparation(nextRobot, [foundObs]);
    if (pushedBy && nextRobot.mode !== 'paused') {
      nextRobot = {
        ...nextRobot,
        mode: 'braking',
        modeTimer: 0,
        speed: 0,
        activeObstacleId: obstacleId,
      };
      const idx = obstacles.findIndex((o) => o.id === obstacleId);
      if (idx >= 0) {
        obstacles[idx] = { ...obstacles[idx]!, status: 'yielding' };
      }
    }
  }
  const stillBlocking =
    nextRobot.activeObstacleId === obstacleId ? findForwardObstacle(nextRobot, obstacles) : null;
  if (
    nextRobot.activeObstacleId === obstacleId &&
    !stillBlocking &&
    (nextRobot.mode === 'braking' || nextRobot.mode === 'warning')
  ) {
    nextRobot = {
      ...nextRobot,
      mode: 'cruising',
      modeTimer: 0,
      activeObstacleId: null,
    };
  }
  return {
    ...arena,
    obstacles,
    robot: nextRobot,
  };
}

export function dismissObstacle(
  arena: ArenaState,
  obstacleId: number,
): { arena: ArenaState; cleared: ArenaObstacle | null } {
  const found = arena.obstacles.find((o) => o.id === obstacleId && o.status !== 'clearing');
  if (!found) return { arena, cleared: null };
  const nextObstacles = arena.obstacles.map((o) =>
    o.id === obstacleId ? { ...o, status: 'clearing' as const, clearTimer: 0.4 } : o,
  );
  const wasBlocking = arena.robot.activeObstacleId === obstacleId;
  const nextRobot =
    wasBlocking && (arena.robot.mode === 'braking' || arena.robot.mode === 'warning')
      ? {
          ...arena.robot,
          mode: 'cruising' as const,
          modeTimer: 0,
          activeObstacleId: null,
          targetPoint: null,
        }
      : arena.robot;
  return {
    arena: {
      ...arena,
      obstacles: nextObstacles,
      robot: nextRobot,
    },
    cleared: found,
  };
}

/**
 * Heading-cone + 2.5D elliptical proximity detector:
 * Works along ANY travel direction (`lanes`, `circle`, `wave`, `thrill`, diagonal lane changes)
 * and optionally ignores the single `ignoreObstacleId` currently being detoured around while
 * staying 100% alert to all other obstacles!
 */
function findForwardObstacle(
  robot: RobotActorState,
  obstacles: readonly ArenaObstacle[],
  ignoreObstacleId: number | null = null,
): { obstacle: ArenaObstacle; distMetric: number; shouldBrake: boolean } | null {
  const hx = Math.cos(robot.heading);
  const hy = Math.sin(robot.heading);
  let nearest: { obstacle: ArenaObstacle; distMetric: number; shouldBrake: boolean } | null = null;

  for (const obs of obstacles) {
    if (obs.status === 'clearing' || obs.id === ignoreObstacleId) continue;
    const vx = obs.x - robot.x;
    const vy = obs.y - robot.y;
    const avgY = (robot.y + obs.y) * 0.5;
    const { rx, ry } = getObstacleClearanceEnvelope(obs.kind, avgY);

    // Normalized elliptical distance (`<= 1.14` means right at the safe bumper stop cushion!)
    const ellipNorm = Math.hypot(vx / rx, vy / ry);

    // Forward & lateral projection in perspective-adjusted space (vertical axis weighted 2.1x for 2.5D floor foreshortening)
    const forwardProj = vx * hx + vy * 2.1 * hy;
    const lateralProj = Math.abs(-vx * hy * 0.65 + vy * 1.45 * hx);
    const metricDist = Math.hypot(vx, vy * 2.1);

    const inWarningCone = forwardProj > -14 && forwardProj <= WARNING_DIST && lateralProj <= 78;
    const inBrakeZone =
      ellipNorm <= 1.15 || (forwardProj > -10 && metricDist <= BRAKE_DIST && lateralProj <= 64);

    if (!inWarningCone && !inBrakeZone) continue;

    if (!nearest || metricDist < nearest.distMetric) {
      nearest = {
        obstacle: obs,
        distMetric: metricDist,
        shouldBrake: inBrakeZone,
      };
    }
  }
  return nearest;
}

function chooseClearDetourLaneY(obsY: number, currentRobotY: number): number {
  const spaceAbove = obsY - FLOOR_BOUNDS.minY;
  const spaceBelow = FLOOR_BOUNDS.maxY - obsY;
  // Pick the side with the widest vertical corridor so the robot curves cleanly around the obstacle!
  if (spaceBelow >= spaceAbove + 14) {
    return Math.min(FLOOR_BOUNDS.maxY - 6, Math.max(FRONT_LANE_Y, obsY + 66));
  }
  if (spaceAbove >= spaceBelow + 14) {
    return Math.max(FLOOR_BOUNDS.minY + 6, Math.min(BACK_LANE_Y, obsY - 66));
  }
  return currentRobotY > (BACK_LANE_Y + FRONT_LANE_Y) / 2 ? BACK_LANE_Y : FRONT_LANE_Y;
}

function steerToward(
  robot: RobotActorState,
  goal: { x: number; y: number },
  dt: number,
  turnRateScale = 1,
) {
  const desired = Math.atan2(goal.y - robot.y, goal.x - robot.x);
  const delta = desired - robot.heading;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const limit = (Math.PI / 2) * turnRateScale * dt;
  robot.heading += Math.max(-limit, Math.min(limit, turn));
  const cosTurn = Math.max(0, Math.cos(turn));
  robot.speed *= turnRateScale > 1.2 ? cosTurn * cosTurn : cosTurn;
  const dx = Math.cos(robot.heading);
  const dy = Math.sin(robot.heading);
  if (Math.abs(dx) > 0.12) robot.facing = dx >= 0 ? 1 : -1;
  // Smoothly interpolate 3D yaw: approaching screen (`dy > 0` with small `dx`) centers yaw toward 0!
  const desiredYaw = Math.max(-1, Math.min(1, dx * (dy > 0.35 ? 0.65 : 0.95)));
  const yawBlend = Math.min(1, dt * 6.5);
  robot.yaw += (desiredYaw - robot.yaw) * yawBlend;
  const next = clampFloorPoint(robot.x + dx * robot.speed * dt, robot.y + dy * robot.speed * dt);
  robot.x = next.x;
  robot.y = next.y;
}

export function stepArena(
  arena: ArenaState,
  dtRaw: number,
): { arena: ArenaState; events: ArenaEvent[] } {
  const dt = Math.max(0.001, Math.min(0.08, dtRaw));
  const events: ArenaEvent[] = [];

  let obstacles: ArenaObstacle[] = [];
  for (const obs of arena.obstacles) {
    if (obs.status === 'clearing') {
      const nextClear = obs.clearTimer - dt;
      if (nextClear > 0) obstacles.push({ ...obs, clearTimer: nextClear });
      continue;
    }
    const nextTtl = obs.ttl - dt;
    if (nextTtl > 0) {
      obstacles.push({ ...obs, ttl: nextTtl });
    }
  }

  const robot: RobotActorState = {
    ...arena.robot,
    trail: arena.robot.trail,
    cleanSheen: arena.robot.cleanSheen
      .map((pt) => ({ ...pt, age: pt.age + dt }))
      .filter((pt) => pt.age < SHEEN_MAX_AGE),
  };

  if (robot.mode === 'paused') {
    robot.speed = 0;
    const pausedKid = stepKidCompanion(arena.kidCompanion, robot, dt);
    return {
      arena: {
        ...arena,
        robot,
        kidCompanion: pausedKid,
        obstacles,
      },
      events,
    };
  }

  const activeMissing =
    robot.activeObstacleId !== null &&
    !obstacles.some((o) => o.id === robot.activeObstacleId && o.status !== 'clearing');
  if (activeMissing && (robot.mode === 'braking' || robot.mode === 'warning')) {
    robot.mode = 'cruising';
    robot.modeTimer = 0;
    robot.activeObstacleId = null;
  }

  // Even during detouring, keep scanning for ANY OTHER obstacle (or if the user dragged the active obstacle back in front!)
  const detected = findForwardObstacle(
    robot,
    obstacles,
    robot.mode === 'detouring' ? robot.activeObstacleId : null,
  );

  // Also check if the user dragged the currently detoured obstacle directly into the detour path!
  const activeDetourObs =
    robot.mode === 'detouring' && robot.activeObstacleId !== null
      ? obstacles.find((o) => o.id === robot.activeObstacleId && o.status !== 'clearing')
      : undefined;
  const detourBlockedByDraggedActive =
    activeDetourObs !== undefined &&
    robot.detourTarget !== null &&
    Math.abs(activeDetourObs.y - robot.detourTarget.y) < 34 &&
    Math.hypot(activeDetourObs.x - robot.x, (activeDetourObs.y - robot.y) * 2.1) <= BRAKE_DIST;

  if (
    robot.mode === 'detouring' &&
    ((detected && detected.shouldBrake) || detourBlockedByDraggedActive)
  ) {
    const blocker = detected?.obstacle ?? activeDetourObs!;
    robot.mode = 'braking';
    robot.modeTimer = 0;
    robot.speed = 0;
    robot.detourTarget = null;
    robot.activeObstacleId = blocker.id;
    obstacles = obstacles.map((o) =>
      o.id === blocker.id ? { ...o, status: 'yielding' as const } : o,
    );
    events.push({
      type: 'brake',
      obstacleId: blocker.id,
      kind: blocker.kind,
    });
  } else if (robot.mode === 'braking') {
    robot.speed = 0;
    robot.modeTimer += dt;
    // Polite commercial-robot cushion: if stopped slightly close to the obstacle, ease back ~14px smoothly!
    const blockingObs = obstacles.find(
      (o) => o.id === robot.activeObstacleId && o.status !== 'clearing',
    );
    if (blockingObs) {
      const avgY = (robot.y + blockingObs.y) * 0.5;
      const { rx, ry } = getObstacleClearanceEnvelope(blockingObs.kind, avgY);
      const cushionRx = rx * 1.1;
      const cushionRy = ry * 1.1;
      const relX = robot.x - blockingObs.x;
      const relY = robot.y - blockingObs.y;
      const norm = Math.hypot(relX / cushionRx, relY / cushionRy);
      if (norm < 1 && norm > 0.01) {
        const backStep = Math.min(1, dt * 4.5) * (1 - norm);
        const backed = clampFloorPoint(robot.x + relX * backStep, robot.y + relY * backStep * 0.5);
        robot.x = backed.x;
        robot.y = backed.y;
      }
    }
    // Gently turn slightly toward the viewer/obstacle while yielding
    robot.yaw += (robot.facing * 0.35 - robot.yaw) * Math.min(1, dt * 4);
    const brakeHold = blockingObs?.kind === 'kid' ? KID_BRAKE_HOLD_SEC : BRAKE_HOLD_SEC;
    if (robot.modeTimer >= brakeHold) {
      const refY = blockingObs ? blockingObs.y : robot.y;
      const refX = blockingObs ? blockingObs.x : robot.x + robot.facing * 140;
      const clearLaneY = chooseClearDetourLaneY(refY, robot.y);
      // Aim past the obstacle along the open lane so the robot pivots into the clear corridor FIRST!
      const detourX = clampFloorPoint(refX + robot.facing * 135, clearLaneY).x;
      const detourPoint = clampFloorPoint(detourX, clearLaneY);
      robot.mode = 'detouring';
      robot.modeTimer = 0;
      robot.detourTarget = detourPoint;
      robot.targetPoint = null;
      events.push({
        type: 'detour',
        obstacleId: robot.activeObstacleId,
        kind: blockingObs?.kind,
      });
    }
  } else if (robot.mode === 'detouring') {
    robot.modeTimer += dt;
    const target = robot.detourTarget ?? clampFloorPoint(robot.x + robot.facing * 180, BACK_LANE_Y);
    // Lateral clearance waypoint: first curve out into the clear lane Y before passing the obstacle's X!
    const lateralClearanceGoal =
      activeDetourObs && Math.abs(robot.y - target.y) > 26
        ? clampFloorPoint(robot.x + robot.facing * 48, target.y)
        : target;
    robot.speed = detected ? BASE_SPEED * 0.52 : BASE_SPEED * 0.92;
    steerToward(robot, lateralClearanceGoal, dt, 1.85);
    if (dist(robot.x, robot.y, target.x, target.y) < 24 || robot.modeTimer >= DETOUR_MAX_SEC) {
      robot.mode = 'cruising';
      robot.modeTimer = 0;
      robot.detourTarget = null;
      robot.activeObstacleId = null;
    }
  } else {
    if (detected && detected.shouldBrake) {
      robot.mode = 'braking';
      robot.modeTimer = 0;
      robot.speed = 0;
      robot.activeObstacleId = detected.obstacle.id;
      obstacles = obstacles.map((o) =>
        o.id === detected.obstacle.id ? { ...o, status: 'yielding' as const } : o,
      );
      events.push({
        type: 'brake',
        obstacleId: detected.obstacle.id,
        kind: detected.obstacle.kind,
      });
    } else if (detected) {
      if (robot.mode !== 'warning' || robot.activeObstacleId !== detected.obstacle.id) {
        events.push({
          type: 'warning',
          obstacleId: detected.obstacle.id,
          kind: detected.obstacle.kind,
        });
      }
      robot.mode = 'warning';
      robot.activeObstacleId = detected.obstacle.id;
      robot.speed = BASE_SPEED * 0.45;
    } else {
      robot.mode = 'cruising';
      robot.activeObstacleId = null;
      robot.speed = BASE_SPEED;
    }

    if (robot.speed > 0) {
      let goal = robot.targetPoint;
      if (!goal) {
        const points = patrolPaths[arena.route];
        const wp = points[robot.waypointIndex]!;
        const arrivalRadius = arena.route === 'lanes' ? 28 : 16;
        if (dist(robot.x, robot.y, wp.x, wp.y) < arrivalRadius) {
          robot.waypointIndex = (robot.waypointIndex + 1) % points.length;
        }
        goal = points[robot.waypointIndex]!;
        if (Math.abs(goal.y - robot.y) > Math.abs(goal.x - robot.x)) {
          robot.speed = Math.min(robot.speed, LANE_CHANGE_SPEED);
        } else if (arena.route !== 'lanes') {
          robot.speed = Math.min(
            robot.speed,
            LANE_CHANGE_SPEED / Math.max(0.01, Math.abs(Math.sin(robot.heading))),
          );
        }
      } else if (dist(robot.x, robot.y, goal.x, goal.y) < 24) {
        robot.targetPoint = null;
      }

      steerToward(robot, goal, dt);
    }
  }

  // Final hard elliptical collision barrier: guarantees 0 sprite overlap in every cruise/detour/turn state!
  resolveRobotObstacleSeparation(robot, obstacles);

  if (robot.mode !== 'braking') {
    robot.brushAngle = (robot.brushAngle + 280 * dt) % 360;
  }

  const lastTrail = robot.trail.at(-1);
  if (!lastTrail || dist(lastTrail.x, lastTrail.y, robot.x, robot.y) >= TRAIL_SPACING) {
    const nextTrail = [...robot.trail, { x: robot.x, y: robot.y, facing: robot.facing }];
    if (nextTrail.length > MAX_TRAIL_POINTS) {
      nextTrail.splice(0, nextTrail.length - MAX_TRAIL_POINTS);
    }
    robot.trail = nextTrail;
  }

  const lastSheen = robot.cleanSheen.at(-1);
  if (!lastSheen || dist(lastSheen.x, lastSheen.y, robot.x, robot.y) >= SHEEN_SPACING) {
    robot.cleanSheen = [...robot.cleanSheen, { x: robot.x, y: robot.y, age: 0 }];
  }

  let nextEntityId = arena.nextEntityId;
  let sweptCount = arena.sweptCount;
  const dustSpots: FloorDustSpot[] = [];
  let needReplacement = 0;
  for (const spot of arena.dustSpots) {
    if (spot.swept) {
      const nextAge = spot.sweepAge + dt;
      if (nextAge < 1.1) {
        dustSpots.push({ ...spot, sweepAge: nextAge });
      } else {
        needReplacement += 1;
      }
      continue;
    }
    if (robot.speed > 4 && dist(robot.x, robot.y, spot.x, spot.y) < 62) {
      events.push({ type: 'swept', spotId: spot.id });
      sweptCount += 1;
      dustSpots.push({ ...spot, swept: true, sweepAge: 0 });
    } else {
      dustSpots.push(spot);
    }
  }
  for (let i = 0; i < needReplacement; i++) {
    const seed = INITIAL_DUST_SEED[(nextEntityId + i) % INITIAL_DUST_SEED.length]!;
    const y =
      robot.y > (BACK_LANE_Y + FRONT_LANE_Y) / 2
        ? BACK_LANE_Y + (i % 2) * 12
        : FRONT_LANE_Y - 12 - (i % 2) * 10;
    dustSpots.push({
      id: nextEntityId,
      x: seed.x,
      y,
      kind: seed.kind,
      swept: false,
      sweepAge: 0,
    });
    nextEntityId += 1;
  }

  const kidCompanion = stepKidCompanion(arena.kidCompanion, robot, dt);

  return {
    arena: {
      ...arena,
      robot,
      kidCompanion,
      obstacles,
      dustSpots,
      sweptCount,
      nextEntityId,
    },
    events,
  };
}

function stepKidCompanion(
  prev: KidCompanionState,
  robot: RobotActorState,
  dt: number,
): KidCompanionState {
  const dirX = Math.cos(robot.heading);
  const dirY = Math.sin(robot.heading);
  // Target comfort pocket behind the robot's stern with subtle depth offset (+8px)
  const rawGoalX = robot.x - dirX * 136;
  const rawGoalY = Math.max(robot.y - 40, Math.min(robot.y + 40, robot.y - dirY * 36 + 8));
  const goal = clampFloorPoint(rawGoalX, rawGoalY);

  const relX = prev.x - robot.x;
  const relY = prev.y - robot.y;
  const distToRobot = Math.hypot(relX, relY);
  // Elliptical personal-space bubble so the toddler NEVER clips into the wide sweeper body during U-turns
  const bubbleRx = 114;
  const bubbleRy = 38;
  const normDist = Math.hypot(relX / bubbleRx, relY / bubbleRy);

  // Detect when the robot has turned toward the toddler ("approaching pass"):
  // toddler pauses or steps gently aside to watch it roll past instead of marching into its bumper!
  const dotAhead = relX * dirX + relY * dirY;
  const robotApproachingKid = robot.speed > 8 && dotAhead > 18 && distToRobot < 168;

  let desiredVx = 0;
  let desiredVy = 0;

  if (robotApproachingKid) {
    desiredVx = 0;
    // Gently step vertically clear of the robot's oncoming sweep path if standing right in its lane
    if (Math.abs(relY) < 26) {
      const sideSign = relY >= 0 ? 1 : -1;
      const safeY = clampFloorPoint(prev.x, robot.y + sideSign * 32).y;
      desiredVy = (safeY - prev.y) * 2.4;
    }
  } else {
    const errX = goal.x - prev.x;
    const errY = goal.y - prev.y;
    const errDist = Math.hypot(errX, errY);
    // Deadzone hysteresis: settle comfortably when close (`< 14px`) when robot is stopped, or `< 5px` while cruising
    const stopRadius = robot.speed > 6 ? 5 : 14;
    if (errDist > stopRadius) {
      const springGain = 2.65;
      desiredVx = errX * springGain;
      desiredVy = errY * springGain;
    }
  }

  // Soft personal-space repulsion if robot turns into the toddler's bubble
  if (normDist < 1 && normDist > 0.001) {
    const pushStrength = (1 - normDist) * 115;
    desiredVx += (relX / bubbleRx) * pushStrength;
    desiredVy += (relY / bubbleRy) * pushStrength * 0.65;
  }

  // Cap toddler trot speed naturally (`76 px/s`, slightly quicker than robot's `62 px/s` so kid can catch up smoothly)
  const maxKidSpeed = 76;
  const desiredSpeed = Math.hypot(desiredVx, desiredVy);
  if (desiredSpeed > maxKidSpeed) {
    const scale = maxKidSpeed / desiredSpeed;
    desiredVx *= scale;
    desiredVy *= scale;
  }

  const blend = 1 - Math.exp(-7.5 * dt);
  const vx = prev.vx + (desiredVx - prev.vx) * blend;
  const vy = prev.vy + (desiredVy - prev.vy) * blend;

  const nextPos = clampFloorPoint(prev.x + vx * dt, prev.y + vy * dt);
  const actualVx = (nextPos.x - prev.x) / dt;
  const actualVy = (nextPos.y - prev.y) / dt;
  const speed = Math.hypot(actualVx, actualVy);

  // Hysteresis + 140ms hold timer prevents rapid walk <-> idle animation flicker on corners
  let gaitHoldTimer = prev.gaitHoldTimer + dt;
  let walking = prev.walking;
  if (walking) {
    if (speed < 7.5 && gaitHoldTimer >= 0.14) {
      walking = false;
      gaitHoldTimer = 0;
    }
  } else if (speed > 13.5 && gaitHoldTimer >= 0.1) {
    walking = true;
    gaitHoldTimer = 0;
  }

  // Always align facing with horizontal travel as soon as moving (`|vx| > 3.5`) so the toddler
  // never takes a backward step when starting a diagonal turn, or face the robot when standing.
  let facing = prev.facing;
  if (Math.abs(actualVx) > 3.5) {
    facing = actualVx >= 0 ? 1 : -1;
  } else if (speed < 9 && Math.abs(robot.x - nextPos.x) > 14) {
    facing = robot.x >= nextPos.x ? 1 : -1;
  }

  // Smooth 2.5D plush body yaw (`-1..+1`): pivots through a round front-facing pose (`0`)
  // instead of ever collapsing width like a flat cardboard cutout!
  const targetYaw =
    walking && Math.abs(actualVy) > Math.abs(actualVx) * 1.15 && actualVy > 8
      ? facing * 0.45
      : facing;
  const yawStep = Math.min(1, dt * 8.5);
  const bodyYaw = Math.max(-1, Math.min(1, prev.bodyYaw + (targetYaw - prev.bodyYaw) * yawStep));

  return {
    x: nextPos.x,
    y: nextPos.y,
    vx: actualVx,
    vy: actualVy,
    facing,
    bodyYaw,
    walking,
    gaitHoldTimer,
  };
}

export function computeKidFollowerPose(
  robotOrArena: RobotActorState | ArenaState,
  kidFollowing: boolean,
): KidFollowerPose | null {
  if (!kidFollowing) return null;
  if ('kidCompanion' in robotOrArena) {
    const { robot, kidCompanion } = robotOrArena;
    const peeking = robot.mode === 'braking' || robot.mode === 'warning';
    const resolvedFacing: 1 | -1 = peeking
      ? Math.abs(robot.x - kidCompanion.x) > 10
        ? robot.x >= kidCompanion.x
          ? 1
          : -1
        : robot.facing
      : kidCompanion.facing;
    return {
      x: kidCompanion.x,
      y: kidCompanion.y,
      facing: resolvedFacing,
      bodyYaw: peeking ? resolvedFacing : kidCompanion.bodyYaw,
      scale: getDepthScale(kidCompanion.y),
      peeking,
      walking: kidCompanion.walking && !peeking,
    };
  }

  // Legacy fallback if called with bare RobotActorState
  const robot = robotOrArena;
  const peeking = robot.mode === 'braking' || robot.mode === 'warning';
  const walking = robot.speed > 8 && !peeking;
  const clamped = clampFloorPoint(
    robot.x - Math.cos(robot.heading) * 136,
    robot.y - Math.sin(robot.heading) * 32 + 8,
  );
  const facing: 1 | -1 = robot.x >= clamped.x ? 1 : -1;
  return {
    x: clamped.x,
    y: clamped.y,
    facing,
    bodyYaw: facing,
    scale: getDepthScale(clamped.y),
    peeking,
    walking,
  };
}
