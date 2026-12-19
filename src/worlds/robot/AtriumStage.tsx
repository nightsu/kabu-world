import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Icon } from '../../components/Illustrations';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  SHEEN_MAX_AGE,
  addDustSpot,
  computeKidFollowerPose,
  createInitialArena,
  dismissObstacle,
  getDepthScale,
  getForegroundLoomFactor,
  moveObstacle,
  removeKidObstacles,
  spawnObstacleAhead,
  selectPatrolRoute,
  syncKidCompanionBehindRobot,
  triggerForegroundThrillPass,
  type DustSpotKind,
  type PatrolRoute,
  stepArena,
  summonRobotTo,
  toggleRobotPause,
  type ArenaEvent,
  type ArenaState,
} from './cruiseEngine';
import { getAtriumHeading, obstacleNames } from './content';
import { ROBOT_LIGHT_SWATCHES, type ObstacleKind, type RobotState } from './model';
import {
  FloorDustArt,
  FloorPictogramSvg,
  KidCharacterArt,
  LightStripCyclerArt,
  MallBackdropSvg,
  ObstacleArt,
  PuduRobotArt,
  type RobotExpression,
} from './RobotArtwork';
import { KidRiveActor } from './KidRiveActor';
import { ObstacleRiveActor } from './ObstacleRiveActor';
import { RobotRiveActor } from './RobotRiveActor';

const routeCards = {
  lanes: { label: '来回扫', path: 'M8 24 H48 Q56 24 56 16 T48 8 H8' },
  circle: { label: '绕圈扫', path: 'M8 16 A24 11 0 1 0 56 16 A24 11 0 1 0 8 16' },
  wave: { label: 'S 形扫', path: 'M5 16 C15 44 22 16 32 16 S47 -10 59 16' },
  thrill: { label: '贴近巡航', path: 'M10 9 Q32 4 54 9 Q60 28 32 30 Q4 28 10 9' },
} as const;

function computeKidLook(
  kidX: number,
  kidY: number,
  robotX: number,
  robotY: number,
  facing: 1 | -1,
  pointerArena?: { x: number; y: number } | null,
): { lookX: number; lookY: number } {
  const usePointer =
    pointerArena !== null &&
    pointerArena !== undefined &&
    Math.hypot(pointerArena.x - kidX, pointerArena.y - (kidY - 42)) <= 240;
  const targetX = usePointer ? pointerArena.x : robotX;
  const targetY = usePointer ? pointerArena.y : robotY - 36;
  return {
    lookX: Math.max(-1, Math.min(1, ((targetX - kidX) * facing) / 160)),
    lookY: Math.max(-1, Math.min(1, (targetY - (kidY - 42)) / 90)),
  };
}

function RouteDrawing({ route, animate }: { route: PatrolRoute; animate: boolean }) {
  const path = routeCards[route].path;
  return (
    <svg viewBox="0 0 64 34" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      {animate && (
        <circle r="4.5" fill="#ffd76b" stroke="#674f26">
          <animateMotion path={path} dur="2.6s" repeatCount="indefinite" />
        </circle>
      )}
    </svg>
  );
}

interface AtriumStageProps {
  state: RobotState;
  message: string;
  kidTeasing?: boolean;
  onToggleKidFollow: () => void;
  onSetKidFollow: (following: boolean) => void;
  onKidBlockRobot?: () => void;
  onCycleLight: () => void;
  onArenaEvents: (events: readonly ArenaEvent[]) => void;
  onTapRobotBody: () => void;
  onToggleRobotPause: (paused: boolean) => void;
  onReturnToElevator: () => void;
  onSpeakYieldNow: () => void;
  onObstacleCleared: (kind: ObstacleKind) => void;
  onSummon: () => void;
  onShopMessSpawned?: (kind: DustSpotKind) => void;
}

export function AtriumStage({
  state,
  message,
  kidTeasing = false,
  onToggleKidFollow,
  onSetKidFollow,
  onKidBlockRobot,
  onCycleLight,
  onArenaEvents,
  onTapRobotBody,
  onToggleRobotPause,
  onReturnToElevator,
  onSpeakYieldNow,
  onObstacleCleared,
  onSummon,
  onShopMessSpawned,
}: AtriumStageProps) {
  const reduced = Boolean(useReducedMotion());
  const [arena, setArena] = useState<ArenaState>(() => createInitialArena());
  const [boardOpen, setBoardOpen] = useState(false);
  const [preview, setPreview] = useState('');
  const [elevatorCueVisible, setElevatorCueVisible] = useState(false);
  const [pointerArena, setPointerArena] = useState<{ x: number; y: number } | null>(null);
  const [draggingObstacleId, setDraggingObstacleId] = useState<number | null>(null);
  const [shopPuff, setShopPuff] = useState<{
    id: number;
    side: 'left' | 'right';
    kind: DustSpotKind;
  } | null>(null);
  const shopPuffIdRef = useRef(0);
  const shopPuffTimerRef = useRef(0);
  const arenaRef = useRef<HTMLDivElement>(null);
  const suppressObstacleClickRef = useRef<Record<number, boolean>>({});
  const suppressFloorClickRef = useRef(false);
  const obstacleDragCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setElevatorCueVisible(false);
    const timer = window.setTimeout(() => setElevatorCueVisible(true), reduced ? 400 : 3200);
    return () => window.clearTimeout(timer);
  }, [state.floor, reduced]);

  function chooseRoute(route: PatrolRoute) {
    let sample =
      route === 'thrill' ? triggerForegroundThrillPass(arena) : selectPatrolRoute(arena, route);
    const points = [`${sample.robot.x},${sample.robot.y}`];
    for (let frame = 0; frame < 60; frame++) {
      sample = stepArena(sample, 0.05).arena;
      points.push(`${sample.robot.x},${sample.robot.y}`);
    }
    setPreview(points.join(' '));
    setArena((current) =>
      route === 'thrill' ? triggerForegroundThrillPass(current) : selectPatrolRoute(current, route),
    );
    setBoardOpen(false);
  }

  useEffect(() => {
    if (!preview) return;
    const timer = window.setTimeout(() => setPreview(''), 2200);
    return () => window.clearTimeout(timer);
  }, [preview]);

  const [manualExpr, setManualExpr] = useState<RobotExpression | null>(null);
  const [alertSignal, setAlertSignal] = useState<'none' | 'yield' | 'sound'>('none');
  const signalTimer = useRef(0);
  const exprTimer = useRef(0);
  const onEventsRef = useRef(onArenaEvents);
  onEventsRef.current = onArenaEvents;

  const hasKidObstacle = arena.obstacles.some((o) => o.kind === 'kid' && o.status !== 'clearing');
  const kidPresent = state.kidFollowing || hasKidObstacle;

  function pulseSignal(kind: 'yield' | 'sound', duration = 1900) {
    if (signalTimer.current) window.clearTimeout(signalTimer.current);
    setAlertSignal(kind);
    signalTimer.current = window.setTimeout(() => {
      signalTimer.current = 0;
      setAlertSignal('none');
    }, duration);
  }

  useEffect(() => {
    return () => {
      obstacleDragCleanupRef.current?.();
      if (signalTimer.current) window.clearTimeout(signalTimer.current);
      if (exprTimer.current) window.clearTimeout(exprTimer.current);
      if (shopPuffTimerRef.current) window.clearTimeout(shopPuffTimerRef.current);
    };
  }, []);

  // Main autonomous 2.5D mall cruise loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const tickInterval = reduced ? 140 : 0;
    let accum = 0;

    const frame = (now: number) => {
      if (!document.hidden) {
        const dt = Math.min(0.06, Math.max(0.004, (now - lastTime) / 1000));
        accum += dt;
        if (!tickInterval || accum >= tickInterval / 1000) {
          const stepDt = tickInterval ? Math.min(0.08, accum) : dt;
          accum = 0;
          setArena((prev) => {
            const { arena: next, events } = stepArena(prev, stepDt);
            if (events.length > 0) {
              queueMicrotask(() => {
                for (const evt of events) {
                  if (evt.type === 'brake') {
                    pulseSignal('yield', 2000);
                  } else if (evt.type === 'detour') {
                    pulseSignal('sound', 1400);
                  }
                }
                onEventsRef.current(events);
              });
            }
            return next;
          });
        }
      }
      lastTime = now;
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [reduced]);

  const kidPose = useMemo(
    () => computeKidFollowerPose(arena, state.kidFollowing),
    [arena, state.kidFollowing],
  );

  const activeExpr: RobotExpression = manualExpr
    ? manualExpr
    : arena.robot.mode === 'paused'
      ? arena.robot.estopPressed
        ? 'alert'
        : 'sleep'
      : arena.robot.mode === 'braking' || arena.robot.mode === 'warning'
        ? 'alert'
        : arena.robot.mode === 'detouring'
          ? 'working'
          : 'happy';

  const robotScale = getDepthScale(arena.robot.y);
  const loomFactor = getForegroundLoomFactor(arena.robot.y);
  const isForegroundClosePass = loomFactor > 0.55;
  const headingLabel = getAtriumHeading(state.floor);
  const currentSwatch = ROBOT_LIGHT_SWATCHES[state.lightIndex] ?? ROBOT_LIGHT_SWATCHES[0]!;

  // Giant expressive eyes track the child's pointer/finger during close-pass or interaction!
  const lookTargetX = pointerArena
    ? Math.max(-1, Math.min(1, (pointerArena.x - arena.robot.x) / 240))
    : arena.robot.targetPoint
      ? Math.max(-1, Math.min(1, (arena.robot.targetPoint.x - arena.robot.x) / 220))
      : arena.robot.yaw * 0.6;
  const lookTargetY = pointerArena
    ? Math.max(-1, Math.min(1, (pointerArena.y - (arena.robot.y - 80)) / 150))
    : kidPose && arena.robot.mode === 'braking'
      ? 0.35
      : isForegroundClosePass
        ? 0.22
        : 0;

  // In close-pass foreground lane, robot subtly turns toward the child (`yaw` blends toward 0)
  const effectiveYaw = isForegroundClosePass
    ? arena.robot.yaw * (1 - loomFactor * 0.55)
    : arena.robot.yaw;

  const dynamicWaterLevel = Math.max(0.45, Number((0.92 - arena.sweptCount * 0.045).toFixed(3)));

  const robotArt = (
    <PuduRobotArt
      model={state.model}
      expression={activeExpr}
      mode={arena.robot.mode}
      brushAngle={arena.robot.brushAngle}
      facing={Math.cos(arena.robot.heading)}
      lightIndex={state.lightIndex}
      waterLevel={dynamicWaterLevel}
      estopPressed={arena.robot.estopPressed}
      paused={arena.robot.mode === 'paused'}
      lookX={lookTargetX}
      lookY={lookTargetY}
      showRadar
    />
  );

  function moveKidToFront() {
    if (state.kidFollowing) onSetKidFollow(false);
    setArena((prev) => spawnObstacleAhead(prev, 'kid'));
    onKidBlockRobot?.();
  }

  function moveKidBehind() {
    setArena((prev) => syncKidCompanionBehindRobot(removeKidObstacles(prev)));
    if (!state.kidFollowing) onToggleKidFollow();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setPointerArena({
      x: ((event.clientX - rect.left) / rect.width) * ARENA_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * ARENA_HEIGHT,
    });
  }

  function handleFloorClick(event: MouseEvent<HTMLDivElement>) {
    if (suppressFloorClickRef.current) {
      suppressFloorClickRef.current = false;
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((event.clientX - rect.left) / rect.width) * ARENA_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * ARENA_HEIGHT;

    if (kidPresent) {
      // Clicking ahead of Xiaopu puts the kid in front to test yielding; clicking behind makes the kid follow!
      const signedAhead = (x - arena.robot.x) * arena.robot.facing;
      if (signedAhead > 24) {
        moveKidToFront();
      } else {
        moveKidBehind();
      }
      return;
    }

    setArena((prev) => summonRobotTo(prev, x, y));
    onSummon();
  }

  function handleRobotClick(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (exprTimer.current) window.clearTimeout(exprTimer.current);
    setManualExpr((prev) => (prev === 'wink' ? 'happy' : 'wink'));
    exprTimer.current = window.setTimeout(() => setManualExpr(null), 1600);
    pulseSignal('sound', 1600);
    onTapRobotBody();
  }

  function handleRobotButtonToggle(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const nextPaused = arena.robot.mode !== 'paused';
    setArena((prev) => toggleRobotPause(prev, 'estop').arena);
    pulseSignal(nextPaused ? 'yield' : 'sound', nextPaused ? 1900 : 1200);
    onToggleRobotPause(nextPaused);
  }

  function handleToggleKidButton() {
    if (kidPresent) {
      setArena((prev) => removeKidObstacles(prev));
      onSetKidFollow(false);
    } else {
      setArena((prev) => syncKidCompanionBehindRobot(removeKidObstacles(prev)));
      onToggleKidFollow();
    }
  }

  function handleSpawnProp(kind: Exclude<ObstacleKind, 'kid'>) {
    setArena((prev) => spawnObstacleAhead(prev, kind));
  }

  function handleSpawnShopMess(side: 'left' | 'right', event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const kind: DustSpotKind =
      state.floor === 1
        ? side === 'left'
          ? 'crumb'
          : 'water'
        : side === 'left'
          ? 'crumb'
          : 'petal';
    const baseX = side === 'left' ? 275 : 925;
    const jitterX = ((shopPuffIdRef.current * 47) % 90) - 45;
    const jitterY = (shopPuffIdRef.current * 31) % 64;
    const targetX = baseX + jitterX;
    const targetY = 316 + jitterY;
    setArena((prev) => addDustSpot(prev, kind, targetX, targetY, { summon: true }));
    shopPuffIdRef.current += 1;
    const id = shopPuffIdRef.current;
    setShopPuff({ id, side, kind });
    if (shopPuffTimerRef.current) window.clearTimeout(shopPuffTimerRef.current);
    shopPuffTimerRef.current = window.setTimeout(() => {
      shopPuffTimerRef.current = 0;
      setShopPuff(null);
    }, 780);
    pulseSignal('sound', 1200);
    onShopMessSpawned?.(kind);
  }

  function handleObstaclePointerDown(
    id: number,
    kind: ObstacleKind,
    event: PointerEvent<HTMLButtonElement>,
  ) {
    if (kind === 'kid' || event.button > 0) return;
    event.stopPropagation();
    const existingObs = arena.obstacles.find((o) => o.id === id && o.status !== 'clearing');
    if (!existingObs) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const initialArenaX = existingObs.x;
    const initialArenaY = existingObs.y;
    let dragging = false;

    const updateMove = (cx: number, cy: number) => {
      const dx = cx - startX;
      const dy = cy - startY;
      if (!dragging && Math.hypot(dx, dy) > 10) {
        dragging = true;
        setDraggingObstacleId(id);
        suppressObstacleClickRef.current[id] = true;
        suppressFloorClickRef.current = true;
      }
      if (dragging) {
        const rect = arenaRef.current?.getBoundingClientRect();
        if (rect && rect.width && rect.height) {
          const nextX = initialArenaX + (dx / rect.width) * ARENA_WIDTH;
          const nextY = initialArenaY + (dy / rect.height) * ARENA_HEIGHT;
          setArena((prev) => moveObstacle(prev, id, nextX, nextY));
        }
      }
    };

    const handleMove = (moveEvt: globalThis.PointerEvent) => {
      updateMove(moveEvt.clientX, moveEvt.clientY);
    };

    const handleTouchMove = (touchEvt: TouchEvent) => {
      const touch = touchEvt.touches[0];
      if (!touch) return;
      if (Math.hypot(touch.clientX - startX, touch.clientY - startY) > 10 && touchEvt.cancelable) {
        touchEvt.preventDefault();
      }
      updateMove(touch.clientX, touch.clientY);
    };

    const cleanup = () => {
      if (obstacleDragCleanupRef.current === cleanup) {
        obstacleDragCleanupRef.current = null;
      }
      if (dragging) {
        setDraggingObstacleId((curr) => (curr === id ? null : curr));
        window.setTimeout(() => {
          delete suppressObstacleClickRef.current[id];
          suppressFloorClickRef.current = false;
        }, 120);
      }
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', cleanup);
      window.removeEventListener('touchcancel', cleanup);
    };

    obstacleDragCleanupRef.current?.();
    obstacleDragCleanupRef.current = cleanup;
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', cleanup);
    window.addEventListener('touchcancel', cleanup);
  }

  function handleClearObstacle(
    id: number,
    kind: ObstacleKind,
    event: MouseEvent<HTMLButtonElement>,
  ) {
    event.stopPropagation();
    if (suppressObstacleClickRef.current[id]) {
      delete suppressObstacleClickRef.current[id];
      return;
    }
    if (kind === 'kid') {
      setArena((prev) => syncKidCompanionBehindRobot(removeKidObstacles(prev)));
      onSetKidFollow(true);
      onObstacleCleared('kid');
      return;
    }
    const existing = arena.obstacles.find((o) => o.id === id && o.status !== 'clearing');
    setArena((prev) => dismissObstacle(prev, id).arena);
    if (existing) {
      onObstacleCleared(existing.kind);
    }
  }

  const sheenPoints = arena.robot.cleanSheen;
  const brakePitchTransform =
    arena.robot.mode === 'braking'
      ? ` rotate(${(arena.robot.facing * 2.2).toFixed(1)}deg) scaleY(0.975)`
      : '';

  return (
    <div className="robot-scene robot-scene-phase-2" aria-label={headingLabel}>
      <p className="sr-only" role="status" data-robot-status>
        {message}
      </p>

      {/* 95cm Toddler Eye-Level 2.5D Mall Atrium Stage */}
      <div
        ref={arenaRef}
        className="atrium-arena"
        onClick={handleFloorClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setPointerArena(null)}
        role="application"
        aria-label="点小普前面或后面切换小朋友位置，点后方电梯换楼层，或点地板召唤小普"
      >
        <MallBackdropSvg floor={state.floor} className="atrium-arena-svg" />

        {/* Interactive Mall Storefronts: tap left/right shop windows to drop floor messes! */}
        <button
          type="button"
          className="atrium-shop-hotspot atrium-shop-left"
          aria-label={state.floor === 1 ? '点面包店掉下面包屑' : '点寿司店掉下饭团屑'}
          onClick={(e) => handleSpawnShopMess('left', e)}
        >
          {shopPuff?.side === 'left' && (
            <span key={shopPuff.id} className="shop-mess-puff" aria-hidden="true">
              <FloorDustArt kind={shopPuff.kind} />
            </span>
          )}
        </button>

        <button
          type="button"
          className="atrium-shop-hotspot atrium-shop-right"
          aria-label={state.floor === 1 ? '点饮品店洒出小水滴' : '点玩具店滚出小彩纸'}
          onClick={(e) => handleSpawnShopMess('right', e)}
        >
          {shopPuff?.side === 'right' && (
            <span key={shopPuff.id} className="shop-mess-puff" aria-hidden="true">
              <FloorDustArt kind={shopPuff.kind} />
            </span>
          )}
        </button>

        {/* Clickable Background Sightseeing Elevator: returns to Phase 1 on current floor */}
        <button
          type="button"
          className={`atrium-elevator-hotspot ${elevatorCueVisible ? 'is-inviting' : ''}`}
          aria-label="坐电梯换楼层"
          title={state.floor === 1 ? '去二楼玩具寿司店' : '去一楼面包咖啡屋'}
          onPointerEnter={() => setElevatorCueVisible(true)}
          onClick={(e) => {
            e.stopPropagation();
            onReturnToElevator();
          }}
        >
          <span className="atrium-elevator-cue" aria-hidden="true">
            <span className="atrium-elevator-cue-num">{state.floor === 1 ? '▲ 2' : '▼ 1'}</span>
            <FloorPictogramSvg
              floor={state.floor === 1 ? 2 : 1}
              className="atrium-elevator-cue-svg"
            />
          </span>
        </button>

        {preview && (
          <svg
            key={preview}
            className="atrium-trail-overlay patrol-preview"
            viewBox="0 0 1200 520"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <polyline
              points={preview}
              fill="none"
              stroke="#fff8cb"
              strokeWidth="5"
              strokeDasharray="7 9"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Smoothly evaporating clean floor sheen */}
        {sheenPoints.length > 1 && (
          <svg
            className="atrium-trail-overlay"
            viewBox={`0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}`}
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            {sheenPoints.slice(1).map((pt, idx) => {
              const prev = sheenPoints[idx]!;
              const life = Math.max(0, 1 - pt.age / SHEEN_MAX_AGE);
              const midY = (prev.y + pt.y) * 0.5;
              const sheenDepth = getDepthScale(midY);
              const sheenBoost = 1 + getForegroundLoomFactor(midY) * 0.14;
              const opacity = Number((life * life * 0.42 * sheenBoost).toFixed(3));
              if (opacity <= 0.01) return null;
              return (
                <line
                  key={`${idx}-${pt.x.toFixed(0)}-${pt.y.toFixed(0)}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#ffffff"
                  strokeWidth={(36 * sheenDepth).toFixed(1)}
                  strokeLinecap="round"
                  strokeOpacity={opacity}
                />
              );
            })}
          </svg>
        )}

        {/* Floor dust / leaf / spill spots visibly swept up with sparkle burst */}
        {arena.dustSpots.map((spot) => {
          const spotScale = getDepthScale(spot.y);
          return (
            <div
              key={spot.id}
              className={`arena-dust-spot ${spot.swept ? 'is-swept' : ''}`}
              style={{
                left: `${(spot.x / ARENA_WIDTH) * 100}%`,
                top: `${(spot.y / ARENA_HEIGHT) * 100}%`,
                zIndex: Math.max(1, Math.round(spot.y) - 2),
                transform: `translate(-50%, -60%) scale(${spotScale.toFixed(4)})`,
              }}
              aria-hidden="true"
            >
              {spot.swept ? (
                <span className="dust-sweep-sparkles">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <FloorDustArt kind={spot.kind} />
              )}
            </div>
          );
        })}

        {/* Single Plush Side-Profile Kid (~95cm toddler looking up at towering commercial robot!) */}
        {kidPose &&
          (() => {
            const followerPose = kidPose.peeking ? 'peek' : kidPose.walking ? 'walk' : 'happy';
            const followerFallback = (
              <KidCharacterArt pose={followerPose} facing={kidPose.facing} />
            );
            const followerLook = computeKidLook(
              kidPose.x,
              kidPose.y,
              arena.robot.x,
              arena.robot.y,
              kidPose.facing,
              pointerArena,
            );
            return (
              <button
                type="button"
                className={`arena-kid-follower ${kidPose.peeking ? 'peeking' : ''} ${kidPose.walking ? 'walking' : ''}`}
                style={{
                  left: `${(kidPose.x / ARENA_WIDTH) * 100}%`,
                  top: `${(kidPose.y / ARENA_HEIGHT) * 100}%`,
                  zIndex: Math.round(kidPose.y),
                  transform: `translate(-50%, -88%) scale(${kidPose.scale.toFixed(4)})`,
                }}
                aria-label="点小朋友跑到小普前面"
                data-kid-follower="true"
                data-peeking={kidPose.peeking ? 'true' : 'false'}
                onClick={(e) => {
                  e.stopPropagation();
                  moveKidToFront();
                }}
              >
                {reduced ? (
                  followerFallback
                ) : (
                  <KidRiveActor
                    pose={followerPose}
                    facing={kidPose.facing}
                    bodyYaw={kidPose.bodyYaw}
                    lookX={followerLook.lookX}
                    lookY={followerLook.lookY}
                    fallback={followerFallback}
                  />
                )}
              </button>
            );
          })()}

        {/* Active Obstacles (kid standing ahead / plush family cart / 3D wet-floor sign) */}
        {arena.obstacles.map((obs) => {
          const obsScale = getDepthScale(obs.y);
          const obsFacing: 1 | -1 = obs.x >= arena.robot.x ? -1 : 1;
          const obsFallback = <ObstacleArt kind={obs.kind} facing={obsFacing} />;
          const obsKidLook =
            obs.kind === 'kid' && !reduced
              ? computeKidLook(obs.x, obs.y, arena.robot.x, arena.robot.y, obsFacing, pointerArena)
              : null;
          const isDraggingThis = draggingObstacleId === obs.id;
          const isYieldingThis =
            obs.status === 'yielding' ||
            (arena.robot.activeObstacleId === obs.id &&
              (arena.robot.mode === 'warning' || arena.robot.mode === 'braking'));
          const isKidTeasingThis = obs.kind === 'kid' && kidTeasing && obs.status !== 'clearing';
          return (
            <button
              key={obs.id}
              type="button"
              className={`arena-obstacle arena-obstacle-${obs.kind} ${obs.status} ${isDraggingThis ? 'is-dragging' : ''} ${isKidTeasingThis ? 'is-teasing' : ''}`}
              style={{
                left: `${(obs.x / ARENA_WIDTH) * 100}%`,
                top: `${(obs.y / ARENA_HEIGHT) * 100}%`,
                zIndex: Math.round(obs.y),
                transform: `translate(-50%, -86%) scale(${obsScale.toFixed(4)})`,
              }}
              aria-label={`请${obstacleNames[obs.kind]}让路`}
              data-kid-teasing={
                obs.kind === 'kid' ? (isKidTeasingThis ? 'true' : 'false') : undefined
              }
              onPointerDown={(e) => handleObstaclePointerDown(obs.id, obs.kind, e)}
              onClick={(e) => handleClearObstacle(obs.id, obs.kind, e)}
            >
              {isKidTeasingThis && (
                <span className="arena-kid-bubble" aria-hidden="true">
                  <svg viewBox="0 0 36 32" fill="none">
                    <path
                      d="M9 12.5 Q12 9 15 12.5"
                      stroke="#7a4c2a"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M21 12.5 Q24 9 27 12.5"
                      stroke="#7a4c2a"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M11 18 Q18 25 25 18"
                      stroke="#7a4c2a"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M19 20.5 Q21.5 24.5 23.5 20.2"
                      fill="#f28b88"
                      stroke="#7a4c2a"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M31 4 L32 6.8 L34.8 7.8 L32 8.8 L31 11.6 L30 8.8 L27.2 7.8 L30 6.8 Z"
                      fill="#f4b740"
                    />
                  </svg>
                </span>
              )}
              {obsKidLook ? (
                <KidRiveActor
                  pose="wave"
                  facing={obsFacing}
                  lookX={obsKidLook.lookX}
                  lookY={obsKidLook.lookY}
                  fallback={obsFallback}
                />
              ) : obs.kind !== 'kid' && !reduced ? (
                <ObstacleRiveActor
                  kind={obs.kind}
                  yielding={isYieldingThis}
                  dragging={isDraggingThis}
                  fallback={obsFallback}
                />
              ) : (
                obsFallback
              )}
            </button>
          );
        })}

        {/* Eye-level Standing Commercial Robot with Looming Foreground Presence & Body Hotzones */}
        <div
          className={`arena-robot-btn arena-robot-standing model-${state.model} mode-${arena.robot.mode} ${isForegroundClosePass ? 'is-looming' : ''}`}
          style={{
            left: `${(arena.robot.x / ARENA_WIDTH) * 100}%`,
            top: `${(arena.robot.y / ARENA_HEIGHT) * 100}%`,
            zIndex: Math.round(arena.robot.y) + 1,
            transform: `translate(-50%, -88%) scale(${robotScale.toFixed(4)})${brakePitchTransform}`,
          }}
          data-robot-mode={arena.robot.mode}
          data-estop-pressed={arena.robot.estopPressed ? 'true' : 'false'}
          data-looming={isForegroundClosePass ? 'true' : 'false'}
          data-winking={manualExpr === 'wink' ? 'true' : 'false'}
          data-water-level={dynamicWaterLevel.toFixed(2)}
        >
          {(alertSignal !== 'none' ||
            arena.robot.mode === 'braking' ||
            arena.robot.mode === 'paused') && (
            <span
              className={`arena-robot-signal ${arena.robot.estopPressed ? 'is-estop' : ''}`}
              aria-hidden="true"
            >
              {arena.robot.mode === 'paused' ? (
                <svg viewBox="0 0 28 28" fill="none">
                  <rect x="7" y="6" width="5" height="16" rx="2" fill="currentColor" />
                  <rect x="16" y="6" width="5" height="16" rx="2" fill="currentColor" />
                </svg>
              ) : alertSignal === 'sound' ? (
                <Icon name="speaker" />
              ) : (
                <svg viewBox="0 0 28 28" fill="none">
                  <path
                    d="M14 4 L25 23 H3 Z"
                    fill="#ffd95e"
                    stroke="#855e1a"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="14"
                    y1="11"
                    x2="14"
                    y2="17"
                    stroke="#6c4910"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <circle cx="14" cy="20.5" r="1.5" fill="#6c4910" />
                </svg>
              )}
            </span>
          )}
          {reduced ? (
            robotArt
          ) : (
            <RobotRiveActor
              model={state.model}
              paused={arena.robot.mode === 'paused' || arena.robot.mode === 'braking'}
              estopPressed={arena.robot.estopPressed}
              alert={
                arena.robot.mode === 'braking' ||
                arena.robot.mode === 'warning' ||
                (isForegroundClosePass && kidPresent)
              }
              sleeping={arena.robot.mode === 'paused' && !arena.robot.estopPressed}
              winking={manualExpr === 'wink'}
              lightIndex={state.lightIndex}
              lookX={lookTargetX}
              lookY={lookTargetY}
              lookYaw={effectiveYaw}
              waterLevel={dynamicWaterLevel}
              fallback={robotArt}
            />
          )}
          <button
            type="button"
            className="robot-hit-face"
            aria-label="点一点扫地机器人小普"
            onClick={handleRobotClick}
          />
          <button
            type="button"
            className="robot-hit-estop"
            aria-label={arena.robot.estopPressed ? '再拍一下肚子上的开关' : '拍下肚子上的开关'}
            title={arena.robot.estopPressed ? '再拍一下继续打扫' : '拍一下停下来'}
            onClick={(e) => handleRobotButtonToggle(e)}
          />
        </div>
      </div>

      <div className="atrium-dock" role="region" aria-label="小朋友与避让工具栏">
        <div className="atrium-dock-group" role="group" aria-label="小朋友开关">
          <motion.button
            type="button"
            className={`atrium-tool-btn atrium-follow-btn ${kidPresent ? 'active' : ''}`}
            aria-label="让小朋友一起玩"
            aria-pressed={kidPresent}
            title="点小朋友出场，再点小普前后可切换位置"
            onClick={handleToggleKidButton}
            whileTap={reduced ? undefined : { scale: 0.92 }}
          >
            {reduced ? (
              <KidCharacterArt pose="walk" />
            ) : (
              <KidRiveActor
                pose={kidPresent ? 'wave' : 'walk'}
                lookX={0.25}
                lookY={-0.1}
                fallback={<KidCharacterArt pose="walk" />}
              />
            )}
          </motion.button>
        </div>

        <div className="atrium-dock-divider" aria-hidden="true" />

        <div className="atrium-dock-group" role="group" aria-label="挡路道具">
          {(['cart', 'sign'] as const).map((kind) => (
            <motion.button
              key={kind}
              type="button"
              className="atrium-tool-btn atrium-obstacle-btn"
              aria-label={`放${obstacleNames[kind]}让机器人避让`}
              title={obstacleNames[kind]}
              onClick={() => handleSpawnProp(kind)}
              whileTap={reduced ? undefined : { scale: 0.92 }}
            >
              <ObstacleArt kind={kind} />
            </motion.button>
          ))}
        </div>

        <div className="atrium-dock-divider" aria-hidden="true" />

        <div className="patrol-board">
          <button
            type="button"
            className="atrium-tool-btn"
            aria-label="选择巡航路线"
            aria-expanded={boardOpen}
            onClick={() => setBoardOpen(!boardOpen)}
          >
            <RouteDrawing route={arena.route} animate={false} />
          </button>
          {boardOpen && (
            <div className="patrol-cards" role="group" aria-label="巡航路线">
              {(Object.keys(routeCards) as PatrolRoute[]).map((route) => (
                <button
                  key={route}
                  type="button"
                  aria-label={routeCards[route].label}
                  aria-pressed={arena.route === route}
                  onClick={() => chooseRoute(route)}
                >
                  <RouteDrawing route={route} animate={!reduced} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="atrium-dock-group" role="group" aria-label="灯光与播报">
          <motion.button
            type="button"
            className="atrium-tool-btn atrium-light-btn"
            aria-label={`切换机身灯带颜色（当前：${currentSwatch.name}）`}
            title={currentSwatch.name}
            data-light-index={state.lightIndex}
            onClick={onCycleLight}
            whileTap={reduced ? undefined : { scale: 0.92 }}
          >
            <LightStripCyclerArt lightIndex={state.lightIndex} />
          </motion.button>

          <motion.button
            type="button"
            className="atrium-tool-btn atrium-horn-btn"
            aria-label="播报请注意避让"
            title="播报请注意避让"
            onClick={() => {
              pulseSignal('sound', 1800);
              onSpeakYieldNow();
            }}
            whileTap={reduced ? undefined : { scale: 0.92 }}
          >
            <Icon name="speaker" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
