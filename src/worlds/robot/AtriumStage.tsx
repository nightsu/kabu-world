import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Icon } from '../../components/Illustrations';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  SHEEN_MAX_AGE,
  computeKidFollowerPose,
  createInitialArena,
  dismissObstacle,
  getDepthScale,
  removeKidObstacles,
  spawnObstacleAhead,
  selectPatrolRoute,
  type PatrolRoute,
  stepArena,
  summonRobotTo,
  toggleRobotPause,
  type ArenaEvent,
  type ArenaState,
} from './cruiseEngine';
import { getAtriumHeading, obstacleNames } from './content';
import { type ObstacleKind, type RobotState } from './model';
import {
  FloorDustArt,
  FloorPictogramSvg,
  KidCharacterArt,
  MallBackdropSvg,
  ObstacleArt,
  PuduRobotArt,
  type RobotExpression,
} from './RobotArtwork';
import { KidRiveActor } from './KidRiveActor';
import { RobotRiveActor } from './RobotRiveActor';

const routeCards = {
  lanes: { label: '来回扫', path: 'M8 24 H48 Q56 24 56 16 T48 8 H8' },
  circle: { label: '绕圈扫', path: 'M8 16 A24 11 0 1 0 56 16 A24 11 0 1 0 8 16' },
  wave: { label: 'S 形扫', path: 'M5 16 C15 44 22 16 32 16 S47 -10 59 16' },
} as const;

function computeKidLook(
  kidX: number,
  kidY: number,
  robotX: number,
  robotY: number,
  facing: 1 | -1,
): { lookX: number; lookY: number } {
  return {
    lookX: Math.max(-1, Math.min(1, ((robotX - kidX) * facing) / 180)),
    lookY: Math.max(-1, Math.min(1, (robotY - kidY) / 90)),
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
  onToggleKidFollow: () => void;
  onSetKidFollow: (following: boolean) => void;
  onArenaEvents: (events: readonly ArenaEvent[]) => void;
  onTapRobotBody: () => void;
  onToggleRobotPause: (paused: boolean) => void;
  onReturnToElevator: () => void;
  onSpeakYieldNow: () => void;
  onObstacleCleared: (kind: ObstacleKind) => void;
  onSummon: () => void;
}

export function AtriumStage({
  state,
  message,
  onToggleKidFollow,
  onSetKidFollow,
  onArenaEvents,
  onTapRobotBody,
  onToggleRobotPause,
  onReturnToElevator,
  onSpeakYieldNow,
  onObstacleCleared,
  onSummon,
}: AtriumStageProps) {
  const reduced = Boolean(useReducedMotion());
  const [arena, setArena] = useState<ArenaState>(() => createInitialArena());
  const [boardOpen, setBoardOpen] = useState(false);
  const [preview, setPreview] = useState('');
  const [elevatorCueVisible, setElevatorCueVisible] = useState(false);

  useEffect(() => {
    setElevatorCueVisible(false);
    const timer = window.setTimeout(() => setElevatorCueVisible(true), reduced ? 400 : 3200);
    return () => window.clearTimeout(timer);
  }, [state.floor, reduced]);
  function chooseRoute(route: PatrolRoute) {
    let sample = selectPatrolRoute(arena, route);
    const points = [`${sample.robot.x},${sample.robot.y}`];
    for (let frame = 0; frame < 60; frame++) {
      sample = stepArena(sample, 0.05).arena;
      points.push(`${sample.robot.x},${sample.robot.y}`);
    }
    setPreview(points.join(' '));
    setArena((current) => selectPatrolRoute(current, route));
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
      if (signalTimer.current) window.clearTimeout(signalTimer.current);
      if (exprTimer.current) window.clearTimeout(exprTimer.current);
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
    () => computeKidFollowerPose(arena.robot, state.kidFollowing),
    [arena.robot, state.kidFollowing],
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
  const headingLabel = getAtriumHeading(state.floor);
  const lookTargetX = arena.robot.targetPoint
    ? Math.max(-1, Math.min(1, (arena.robot.targetPoint.x - arena.robot.x) / 220))
    : arena.robot.facing * 0.45;
  const lookTargetY = kidPose && arena.robot.mode === 'braking' ? 0.35 : 0;
  const robotArt = (
    <PuduRobotArt
      model={state.model}
      expression={activeExpr}
      mode={arena.robot.mode}
      brushAngle={arena.robot.brushAngle}
      facing={Math.cos(arena.robot.heading)}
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
  }

  function moveKidBehind() {
    setArena((prev) => removeKidObstacles(prev));
    if (!state.kidFollowing) onToggleKidFollow();
  }

  function handleFloorClick(event: MouseEvent<HTMLDivElement>) {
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
    exprTimer.current = window.setTimeout(() => setManualExpr(null), 1500);
    pulseSignal('sound', 1600);
    onTapRobotBody();
  }

  function handleRobotButtonToggle(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    // Compute the next paused state synchronously from current arena; React 18/19
    // defers functional updater callbacks until render, so mutating a local variable
    // inside `setArena((prev) => ...)` leaves it at its initial value (`false`).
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
      setArena((prev) => removeKidObstacles(prev));
      onToggleKidFollow();
    }
  }

  function handleSpawnProp(kind: Exclude<ObstacleKind, 'kid'>) {
    setArena((prev) => spawnObstacleAhead(prev, kind));
  }

  function handleClearObstacle(
    id: number,
    kind: ObstacleKind,
    event: MouseEvent<HTMLButtonElement>,
  ) {
    event.stopPropagation();
    if (kind === 'kid') {
      // Tapping the kid standing in front smoothly switches them back to following behind Xiaopu!
      setArena((prev) => removeKidObstacles(prev));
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

  return (
    <div className="robot-scene robot-scene-phase-2" aria-label={headingLabel}>
      <p className="sr-only" role="status" data-robot-status>
        {message}
      </p>

      {/* Eye-level 2.5D Mall Atrium Stage */}
      <div
        className="atrium-arena"
        onClick={handleFloorClick}
        role="application"
        aria-label="点小普前面或后面切换小朋友位置，点后方电梯换楼层，或点地板召唤小普"
      >
        <MallBackdropSvg floor={state.floor} className="atrium-arena-svg" />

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

        {/* Smoothly evaporating clean floor sheen (fades by age, never snaps shorter) */}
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
              const opacity = Number((life * life * 0.42).toFixed(3));
              if (opacity <= 0.01) return null;
              return (
                <line
                  key={`${idx}-${pt.x.toFixed(0)}-${pt.y.toFixed(0)}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={pt.x}
                  y2={pt.y}
                  stroke="#ffffff"
                  strokeWidth="34"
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
                transform: `translate(-50%, -60%) scale(${spotScale.toFixed(2)})`,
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

        {/* Single Plush Side-Profile Kid walking behind Xiaopu (tapping directly also sends them ahead) */}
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
            );
            return (
              <button
                type="button"
                className={`arena-kid-follower ${kidPose.peeking ? 'peeking' : ''} ${kidPose.walking ? 'walking' : ''}`}
                style={{
                  left: `${(kidPose.x / ARENA_WIDTH) * 100}%`,
                  top: `${(kidPose.y / ARENA_HEIGHT) * 100}%`,
                  zIndex: Math.round(kidPose.y),
                  transform: `translate(-50%, -88%) scale(${kidPose.scale.toFixed(2)})`,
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
                    lookX={followerLook.lookX}
                    lookY={followerLook.lookY}
                    fallback={followerFallback}
                  />
                )}
              </button>
            );
          })()}

        {/* Active Obstacles (kid standing ahead / cart / sign) */}
        {arena.obstacles.map((obs) => {
          const obsScale = getDepthScale(obs.y);
          const obsFacing: 1 | -1 = obs.x >= arena.robot.x ? -1 : 1;
          const obsFallback = <ObstacleArt kind={obs.kind} facing={obsFacing} />;
          const obsKidLook =
            obs.kind === 'kid' && !reduced
              ? computeKidLook(obs.x, obs.y, arena.robot.x, arena.robot.y, obsFacing)
              : null;
          return (
            <button
              key={obs.id}
              type="button"
              className={`arena-obstacle arena-obstacle-${obs.kind} ${obs.status}`}
              style={{
                left: `${(obs.x / ARENA_WIDTH) * 100}%`,
                top: `${(obs.y / ARENA_HEIGHT) * 100}%`,
                zIndex: Math.round(obs.y),
                transform: `translate(-50%, -86%) scale(${obsScale.toFixed(2)})`,
              }}
              aria-label={`请${obstacleNames[obs.kind]}让路`}
              onClick={(e) => handleClearObstacle(obs.id, obs.kind, e)}
            >
              {obsKidLook ? (
                <KidRiveActor
                  pose="wave"
                  facing={obsFacing}
                  lookX={obsKidLook.lookX}
                  lookY={obsKidLook.lookY}
                  fallback={obsFallback}
                />
              ) : (
                obsFallback
              )}
            </button>
          );
        })}

        {/* Eye-level Standing 3/4 Xiaopu Robot with interactive body buttons */}
        <div
          className={`arena-robot-btn arena-robot-standing mode-${arena.robot.mode}`}
          style={{
            left: `${(arena.robot.x / ARENA_WIDTH) * 100}%`,
            top: `${(arena.robot.y / ARENA_HEIGHT) * 100}%`,
            zIndex: Math.round(arena.robot.y) + 1,
            transform: `translate(-50%, -88%) scale(${robotScale.toFixed(2)})`,
          }}
          data-robot-mode={arena.robot.mode}
          data-estop-pressed={arena.robot.estopPressed ? 'true' : 'false'}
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
              alert={arena.robot.mode === 'braking' || arena.robot.mode === 'warning'}
              sleeping={arena.robot.mode === 'paused' && !arena.robot.estopPressed}
              lookX={lookTargetX}
              lookY={lookTargetY}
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
            <KidCharacterArt pose="walk" />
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
        <div className="atrium-dock-group" role="group" aria-label="播报避让语音">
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
