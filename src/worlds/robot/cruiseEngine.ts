import type { ObstacleKind } from './model';

export const ARENA_WIDTH = 1200;
export const ARENA_HEIGHT = 520;

export const FLOOR_BOUNDS = {
  minX: 145,
  maxX: 1055,
  minY: 292,
  maxY: 468,
} as const;

const BACK_LANE_Y = 312;
const MID_LANE_Y = 396;
const FRONT_LANE_Y = 456;

export const PATROL_WAYPOINTS: readonly { x: number; y: number }[] = [
  { x: 950, y: BACK_LANE_Y },
  { x: 960, y: MID_LANE_Y },
  { x: 240, y: MID_LANE_Y },
  { x: 250, y: BACK_LANE_Y },
];

export type PatrolRoute = 'lanes' | 'circle' | 'wave' | 'thrill';

const circle = Array.from({ length: 60 }, (_, index) => {
  const angle = (2 * Math.PI * index) / 60;
  return { x: 600 + 310 * Math.cos(angle), y: 382 + 68 * Math.sin(angle) };
});
const wave = Array.from({ length: 41 }, (_, index) => {
  const t = index / 40;
  return { x: 240 + 720 * t, y: 382 + 62 * Math.sin(2 * Math.PI * t) };
});
/**
 * "Safe Thrill" (安全的刺激感) Foreground Looming Pass:
 * Sweeps from the distant skylight atrium forward toward the toddler's 95cm eye-level camera,
 * swelling dramatically in the close-pass foreground lane (y ~ 458) before curving smoothly away!
 */
const thrill = Array.from({ length: 64 }, (_, index) => {
  const angle = (2 * Math.PI * index) / 64;
  return {
    x: 600 + 340 * Math.cos(angle),
    y: 384 - 82 * Math.cos(angle) + 76 * Math.sin(angle),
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

export interface ArenaState {
  route: PatrolRoute;
  robot: RobotActorState;
  obstacles: ArenaObstacle[];
  dustSpots: FloorDustSpot[];
  sweptCount: number;
  nextEntityId: number;
}

export type ArenaEvent =
  | { type: 'warning'; obstacleId: number; kind: ObstacleKind }
  | { type: 'brake'; obstacleId: number; kind: ObstacleKind }
  | { type: 'detour'; obstacleId: number | null }
  | { type: 'cleared'; obstacleId: number; kind: ObstacleKind }
  | { type: 'swept'; spotId: number };

export interface KidFollowerPose {
  x: number;
  y: number;
  facing: 1 | -1;
  scale: number;
  peeking: boolean;
  walking: boolean;
}

export const SHEEN_MAX_AGE = 5.2;

const BASE_SPEED = 62;
const LANE_CHANGE_SPEED = 32;
const WARNING_DX = 198;
const BRAKE_DX = 124;
const LANE_BAND_Y = 48;
const BRAKE_HOLD_SEC = 1.9;
const DETOUR_MAX_SEC = 3.2;
const TRAIL_SPACING = 8;
const SHEEN_SPACING = 14;
const MAX_TRAIL_POINTS = 100;

export function clampFloorPoint(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(FLOOR_BOUNDS.minX, Math.min(FLOOR_BOUNDS.maxX, x)),
    y: Math.max(FLOOR_BOUNDS.minY, Math.min(FLOOR_BOUNDS.maxY, y)),
  };
}

/**
 * 95cm toddler eye-level 2.5D depth scaling:
 * Farther back near shopfronts/elevator (`minY`) scales down to `0.68`, while cruising forward
 * into the close-pass foreground lane (`maxY`) swells dramatically to `1.52` (~2.24x depth looming!).
 */
export function getDepthScale(y: number): number {
  const t = Math.max(
    0,
    Math.min(1, (y - FLOOR_BOUNDS.minY) / (FLOOR_BOUNDS.maxY - FLOOR_BOUNDS.minY)),
  );
  return 0.68 + Math.pow(t, 1.08) * 0.84;
}

/** Returns `0..1` proximity factor when the robot looms into the close-pass foreground zone. */
export function getForegroundLoomFactor(y: number): number {
  return Math.max(0, Math.min(1, (y - 418) / (FLOOR_BOUNDS.maxY - 418)));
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
    obstacles: [],
    dustSpots,
    sweptCount: 0,
    nextEntityId: 10,
  };
}

/** Summons the robot forward into a thrilling foreground close-pass toward the toddler's screen! */
export function triggerForegroundThrillPass(arena: ArenaState): ArenaState {
  const switched = selectPatrolRoute(arena, 'thrill');
  const closeSpot = clampFloorPoint(600, FLOOR_BOUNDS.maxY - 6);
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
  const aheadX = arena.robot.x + arena.robot.facing * 190;
  const spot = clampFloorPoint(aheadX, arena.robot.y);
  const tooClose = Math.abs(spot.x - arena.robot.x) < 115;
  const finalSpot = tooClose
    ? clampFloorPoint(arena.robot.x - arena.robot.facing * 190, arena.robot.y)
    : spot;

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
  const stillBlocking =
    arena.robot.activeObstacleId === obstacleId
      ? findForwardObstacle(arena.robot, obstacles)
      : null;
  const nextRobot =
    arena.robot.activeObstacleId === obstacleId &&
    !stillBlocking &&
    (arena.robot.mode === 'braking' || arena.robot.mode === 'warning')
      ? {
          ...arena.robot,
          mode: 'cruising' as const,
          modeTimer: 0,
          activeObstacleId: null,
        }
      : arena.robot;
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

function findForwardObstacle(
  robot: RobotActorState,
  obstacles: readonly ArenaObstacle[],
): { obstacle: ArenaObstacle; dx: number } | null {
  let nearest: { obstacle: ArenaObstacle; dx: number } | null = null;
  for (const obs of obstacles) {
    if (obs.status === 'clearing') continue;
    const dy = Math.abs(obs.y - robot.y);
    if (dy > LANE_BAND_Y) continue;
    const signedDx = (obs.x - robot.x) * robot.facing;
    if (signedDx < -18 || signedDx > WARNING_DX) continue;
    const absDx = Math.max(0, signedDx);
    if (!nearest || absDx < nearest.dx) {
      nearest = { obstacle: obs, dx: absDx };
    }
  }
  return nearest;
}

function steerToward(robot: RobotActorState, goal: { x: number; y: number }, dt: number) {
  const desired = Math.atan2(goal.y - robot.y, goal.x - robot.x);
  const delta = desired - robot.heading;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  const limit = (Math.PI / 2) * dt;
  robot.heading += Math.max(-limit, Math.min(limit, turn));
  robot.speed *= Math.max(0, Math.cos(turn));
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
    return {
      arena: {
        ...arena,
        robot,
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

  const detected = robot.mode === 'detouring' ? null : findForwardObstacle(robot, obstacles);

  if (robot.mode === 'braking') {
    robot.speed = 0;
    robot.modeTimer += dt;
    // Gently turn slightly toward the viewer/obstacle while yielding
    robot.yaw += (robot.facing * 0.35 - robot.yaw) * Math.min(1, dt * 4);
    if (robot.modeTimer >= BRAKE_HOLD_SEC) {
      const otherLaneY = robot.y > (BACK_LANE_Y + FRONT_LANE_Y) / 2 ? BACK_LANE_Y : FRONT_LANE_Y;
      const detourPoint = clampFloorPoint(robot.x + robot.facing * 220, otherLaneY);
      robot.mode = 'detouring';
      robot.modeTimer = 0;
      robot.detourTarget = detourPoint;
      robot.targetPoint = null;
      events.push({ type: 'detour', obstacleId: robot.activeObstacleId });
    }
  } else if (robot.mode === 'detouring') {
    robot.modeTimer += dt;
    const target = robot.detourTarget ?? clampFloorPoint(robot.x + robot.facing * 180, BACK_LANE_Y);
    robot.speed = BASE_SPEED * 0.92;
    steerToward(robot, target, dt);
    if (dist(robot.x, robot.y, target.x, target.y) < 22 || robot.modeTimer >= DETOUR_MAX_SEC) {
      robot.mode = 'cruising';
      robot.modeTimer = 0;
      robot.detourTarget = null;
      robot.activeObstacleId = null;
    }
  } else {
    if (detected && detected.dx <= BRAKE_DX) {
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

  return {
    arena: {
      ...arena,
      robot,
      obstacles,
      dustSpots,
      sweptCount,
      nextEntityId,
    },
    events,
  };
}

export function computeKidFollowerPose(
  robot: RobotActorState,
  kidFollowing: boolean,
): KidFollowerPose | null {
  if (!kidFollowing) return null;
  const peeking = robot.mode === 'braking' || robot.mode === 'warning';
  const walking = robot.speed > 8 && !peeking;

  let remaining = 148;
  let px = robot.x;
  let py = robot.y;
  let resolved = false;

  for (let i = robot.trail.length - 1; i > 0; i--) {
    const cur = robot.trail[i]!;
    const prev = robot.trail[i - 1]!;
    const segLen = dist(cur.x, cur.y, prev.x, prev.y);
    if (segLen >= remaining && segLen > 0.001) {
      const t = remaining / segLen;
      px = cur.x + (prev.x - cur.x) * t;
      py = cur.y + (prev.y - cur.y) * t;
      resolved = true;
      break;
    }
    remaining -= segLen;
    px = prev.x;
    py = prev.y;
  }

  if (!resolved) {
    px = robot.x - robot.facing * remaining;
    py = robot.y;
  }

  const clamped = clampFloorPoint(px, py);
  return {
    x: clamped.x,
    y: clamped.y,
    facing: robot.x >= clamped.x ? 1 : -1,
    scale: getDepthScale(clamped.y),
    peeking,
    walking,
  };
}
