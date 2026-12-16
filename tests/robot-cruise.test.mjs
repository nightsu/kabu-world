import { describe, it, expect } from 'vite-plus/test';
import {
  FLOOR_BOUNDS,
  addDustSpot,
  computeKidFollowerPose,
  createInitialArena,
  dismissObstacle,
  getDepthScale,
  getForegroundLoomFactor,
  moveObstacle,
  spawnObstacleAhead,
  selectPatrolRoute,
  stepArena,
  summonRobotTo,
  toggleRobotPause,
  triggerForegroundThrillPass,
} from '../src/worlds/robot/cruiseEngine';

describe('eye-level 2.5D robot cruise engine', () => {
  it.each(['circle', 'wave', 'thrill'])(
    'joins and resumes the %s route after yielding',
    (route) => {
      const start = createInitialArena();
      let arena = selectPatrolRoute(start, route);
      expect(arena.robot.x).toBe(start.robot.x);
      expect(arena.robot.y).toBe(start.robot.y);
      arena = spawnObstacleAhead(arena, 'cart');
      const events = new Set();
      let completedLap = false;
      for (let i = 0; i < 2000; i++) {
        const previous = arena.robot.waypointIndex;
        const step = stepArena(arena, 0.05);
        arena = step.arena;
        step.events.forEach((event) => events.add(event.type));
        if (arena.robot.waypointIndex < previous) completedLap = true;
      }
      expect(events.has('brake')).toBe(true);
      expect(events.has('detour')).toBe(true);
      expect(arena.route).toBe(route);
      expect(completedLap).toBe(true);
    },
  );

  it('slows down and steers gradually when called from behind', () => {
    let arena = createInitialArena();
    const target = { x: FLOOR_BOUNDS.minX, y: arena.robot.y };
    arena = summonRobotTo(arena, target.x, target.y);
    expect(arena.robot.facing).toBe(1);
    const startX = arena.robot.x;
    for (let i = 0; i < 100; i++) {
      const previous = arena.robot;
      arena = stepArena(arena, 0.05).arena;
      expect(Math.abs(arena.robot.heading - previous.heading)).toBeLessThanOrEqual(0.08);
      if (i === 0) expect(arena.robot.speed).toBe(0);
      if (arena.robot.targetPoint === null) break;
    }
    expect(arena.robot.x).toBeLessThan(startX);
    expect(arena.robot.targetPoint).toBeNull();
  });

  it('detects obstacle ahead, triggers warning then brake, then detours into opposite lane', () => {
    let arena = createInitialArena();
    const startY = arena.robot.y;
    arena = spawnObstacleAhead(arena, 'kid');

    const seen = [];
    for (let i = 0; i < 160; i++) {
      const step = stepArena(arena, 0.05);
      arena = step.arena;
      seen.push(...step.events.map((e) => e.type));
      expect(arena.robot.x).toBeGreaterThanOrEqual(FLOOR_BOUNDS.minX);
      expect(arena.robot.x).toBeLessThanOrEqual(FLOOR_BOUNDS.maxX);
      expect(arena.robot.y).toBeGreaterThanOrEqual(FLOOR_BOUNDS.minY);
      expect(arena.robot.y).toBeLessThanOrEqual(FLOOR_BOUNDS.maxY);
    }

    expect(seen).toContain('warning');
    expect(seen).toContain('brake');
    expect(seen).toContain('detour');
    expect(Math.abs(arena.robot.y - startY)).toBeGreaterThan(15);
  });

  it('resumes cruising immediately when a blocking obstacle is tapped away', () => {
    let arena = createInitialArena();
    arena = spawnObstacleAhead(arena, 'cart');
    const obstacleId = arena.obstacles[0].id;

    for (let i = 0; i < 90; i++) {
      arena = stepArena(arena, 0.05).arena;
      if (arena.robot.mode === 'braking') break;
    }
    expect(arena.robot.mode).toBe('braking');

    const dismissed = dismissObstacle(arena, obstacleId);
    expect(dismissed.cleared?.id).toBe(obstacleId);
    expect(dismissed.arena.robot.mode).toBe('cruising');
  });

  it('scales actors dramatically (>2.1x depth looming) from background to foreground close-pass lane', () => {
    const backScale = getDepthScale(FLOOR_BOUNDS.minY);
    const frontScale = getDepthScale(FLOOR_BOUNDS.maxY);
    expect(backScale).toBeCloseTo(0.68, 2);
    expect(frontScale).toBeGreaterThanOrEqual(1.48);
    expect(frontScale / backScale).toBeGreaterThan(2.1);
    expect(getForegroundLoomFactor(FLOOR_BOUNDS.minY)).toBe(0);
    expect(getForegroundLoomFactor(FLOOR_BOUNDS.maxY)).toBe(1);
  });

  it('drives forward into foreground close-pass lane and updates 3D yaw smoothly', () => {
    let arena = triggerForegroundThrillPass(createInitialArena());
    expect(arena.route).toBe('thrill');
    expect(arena.robot.targetPoint?.y).toBeGreaterThan(450);
    for (let i = 0; i < 120; i++) {
      arena = stepArena(arena, 0.05).arena;
      expect(arena.robot.yaw).toBeGreaterThanOrEqual(-1);
      expect(arena.robot.yaw).toBeLessThanOrEqual(1);
      if (arena.robot.targetPoint === null) break;
    }
    expect(arena.robot.y).toBeGreaterThan(430);
  });

  it('keeps the single kid trailing behind the robot and peeking while braking', () => {
    let arena = createInitialArena();
    arena = summonRobotTo(arena, 700, arena.robot.y);
    for (let i = 0; i < 20; i++) {
      arena = stepArena(arena, 0.05).arena;
    }
    const walkingPose = computeKidFollowerPose(arena.robot, true);
    expect(walkingPose).not.toBeNull();
    expect(walkingPose.walking).toBe(true);
    expect(walkingPose.peeking).toBe(false);
    expect(
      Math.hypot(walkingPose.x - arena.robot.x, walkingPose.y - arena.robot.y),
    ).toBeGreaterThan(70);

    arena = spawnObstacleAhead(arena, 'sign');
    for (let i = 0; i < 90; i++) {
      arena = stepArena(arena, 0.05).arena;
      if (arena.robot.mode === 'braking') break;
    }
    expect(arena.robot.mode).toBe('braking');
    const peekingPose = computeKidFollowerPose(arena.robot, true);
    expect(peekingPose.peeking).toBe(true);
    expect(peekingPose.walking).toBe(false);
  });

  it('freezes movement and brush rotation when paused by red E-stop and resumes cleanly', () => {
    let arena = createInitialArena();
    const pausedRes = toggleRobotPause(arena, 'estop');
    expect(pausedRes.paused).toBe(true);
    expect(pausedRes.arena.robot.mode).toBe('paused');
    expect(pausedRes.arena.robot.estopPressed).toBe(true);

    const beforeX = pausedRes.arena.robot.x;
    const beforeBrush = pausedRes.arena.robot.brushAngle;
    const stepped = stepArena(pausedRes.arena, 0.05).arena;
    expect(stepped.robot.x).toBe(beforeX);
    expect(stepped.robot.brushAngle).toBe(beforeBrush);
    expect(stepped.robot.speed).toBe(0);

    const resumed = toggleRobotPause(stepped, 'estop');
    expect(resumed.paused).toBe(false);
    expect(resumed.arena.robot.mode).toBe('cruising');
    expect(resumed.arena.robot.estopPressed).toBe(false);
  });

  it('sweeps floor dust spots with sparkle feedback as the robot cruises over them', () => {
    let arena = createInitialArena();
    const firstSpot = arena.dustSpots[0];
    expect(firstSpot.swept).toBe(false);
    arena = summonRobotTo(arena, firstSpot.x + 20, firstSpot.y);

    const events = [];
    for (let i = 0; i < 120; i++) {
      const step = stepArena(arena, 0.05);
      arena = step.arena;
      events.push(...step.events);
    }
    expect(events.some((e) => e.type === 'swept')).toBe(true);
    expect(arena.sweptCount).toBeGreaterThanOrEqual(1);
  });

  it('spawns storefront floor messes via addDustSpot and clamps/updates obstacles via moveObstacle', () => {
    let arena = createInitialArena();
    arena = addDustSpot(arena, 'petal', 930, 350, { summon: true });
    const added = arena.dustSpots.at(-1);
    expect(added.kind).toBe('petal');
    expect(added.x).toBe(930);
    expect(arena.robot.targetPoint).toEqual({ x: 930, y: 350 });

    arena = spawnObstacleAhead(arena, 'cart');
    const cartId = arena.obstacles[0].id;
    for (let i = 0; i < 90; i++) {
      arena = stepArena(arena, 0.05).arena;
      if (arena.robot.mode === 'braking') break;
    }
    expect(arena.robot.mode).toBe('braking');

    // Dragging the blocking cart far out of the robot's lane clamps to FLOOR_BOUNDS and lets the robot resume!
    const moved = moveObstacle(arena, cartId, 1400, 520);
    const updatedCart = moved.obstacles.find((o) => o.id === cartId);
    expect(updatedCart.x).toBe(1055);
    expect(updatedCart.y).toBe(468);
    expect(moved.robot.mode).toBe('cruising');
  });
});
