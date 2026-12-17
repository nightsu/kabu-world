import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Icon } from '../../components/Illustrations';
import { maintenanceTaskNames } from './content';
import type { MaintenanceTask, RobotState } from './model';
import { PuduRobotArt, WorkstationArt, WorkstationRoomBackdrop } from './RobotArtwork';
import { RobotRiveActor } from './RobotRiveActor';
import { WorkstationRiveActor } from './WorkstationRiveActor';

interface MaintenanceStageProps {
  state: RobotState;
  message: string;
  onDoTask: (task: MaintenanceTask) => void;
  onOpenPhoto: () => void;
}

function TaskArt({ task }: { task: MaintenanceTask }) {
  if (task === 'drain') {
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M18 18 H46 L42 50 H22 Z"
          fill="#d9e5dc"
          stroke="#4f665a"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M25 32 Q32 26 39 32 L38 44 H26 Z" fill="#9fb5a9" />
        <path
          d="M32 10 V24 M26 19 L32 25 L38 19"
          stroke="#5c7b6f"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (task === 'refill') {
    return (
      <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path
          d="M32 10 C32 10 18 28 18 39 C18 47 24 53 32 53 C40 53 46 47 46 39 C46 28 32 10 32 10 Z"
          fill="#7cdcd3"
          stroke="#3e7b74"
          strokeWidth="2.8"
        />
        <ellipse cx="27" cy="36" rx="3.5" ry="6" transform="rotate(-18 27 36)" fill="#d6fbf7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect
        x="14"
        y="20"
        width="32"
        height="24"
        rx="6"
        fill="#dff5e4"
        stroke="#3f7351"
        strokeWidth="2.8"
      />
      <rect x="46" y="26" width="5" height="12" rx="2.5" fill="#3f7351" />
      <path
        d="M31 24 L24 34 H30 L28 42 L37 31 H31 Z"
        fill="#59c97b"
        stroke="#376e49"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function MaintenanceStage({ state, message, onDoTask, onOpenPhoto }: MaintenanceStageProps) {
  const reduced = Boolean(useReducedMotion());
  const drained = state.maintenanceDone.includes('drain');
  const refilled = state.maintenanceDone.includes('refill');
  const charged = state.maintenanceDone.includes('charge');

  const [activeTask, setActiveTask] = useState<MaintenanceTask | null>(null);
  const [batteryLevel, setBatteryLevel] = useState<number>(charged ? 1.0 : 0.25);
  const [robotWater, setRobotWater] = useState<number>(refilled ? 0.96 : drained ? 0.14 : 0.48);
  const [stationClean, setStationClean] = useState<number>(refilled ? 0.42 : 0.9);
  const [stationDirty, setStationDirty] = useState<number>(drained ? 0.84 : 0.2);
  const [docked, setDocked] = useState<boolean>(charged);

  const taskTimers = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);

  function clearTaskHandles() {
    for (const id of taskTimers.current) window.clearTimeout(id);
    taskTimers.current = [];
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  useEffect(() => clearTaskHandles, []);

  function animateLevels(
    durationMs: number,
    onUpdate: (easedT: number) => void,
    onDone?: () => void,
  ) {
    if (reduced || durationMs <= 0) {
      onUpdate(1);
      onDone?.();
      return;
    }
    const start = performance.now();
    const tick = (now: number) => {
      const rawT = Math.min(1, (now - start) / durationMs);
      onUpdate(easeInOutCubic(rawT));
      if (rawT < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        onDone?.();
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }

  function runInteractiveTask(task: MaintenanceTask) {
    clearTaskHandles();
    setActiveTask(task);
    onDoTask(task);

    if (task === 'drain') {
      const wasDocked = docked;
      setDocked(false);
      const startDelay = wasDocked && !reduced ? 380 : 0;
      const runDrain = () => {
        animateLevels(
          1350,
          (t) => {
            setRobotWater(lerp(0.76, 0.14, t));
            setStationDirty(lerp(0.22, 0.86, t));
          },
          () => {
            taskTimers.current.push(
              window.setTimeout(() => setActiveTask(null), reduced ? 60 : 280),
            );
          },
        );
      };
      if (startDelay > 0) {
        setRobotWater(0.76);
        setStationDirty(0.22);
        taskTimers.current.push(window.setTimeout(runDrain, startDelay));
      } else {
        runDrain();
      }
      return;
    }

    if (task === 'refill') {
      const wasDocked = docked;
      setDocked(false);
      const startDelay = wasDocked && !reduced ? 380 : 0;
      const runRefill = () => {
        animateLevels(
          1350,
          (t) => {
            setRobotWater(lerp(0.16, 0.96, t));
            setStationClean(lerp(0.92, 0.4, t));
          },
          () => {
            taskTimers.current.push(
              window.setTimeout(() => setActiveTask(null), reduced ? 60 : 280),
            );
          },
        );
      };
      if (startDelay > 0) {
        setRobotWater(0.16);
        setStationClean(0.92);
        taskTimers.current.push(window.setTimeout(runRefill, startDelay));
      } else {
        runRefill();
      }
      return;
    }

    // Charge: if already docked, step forward first then reverse smoothly onto the right-hand charging bay!
    if (docked) {
      setDocked(false);
      setBatteryLevel(0.32);
      const redockDelay = reduced ? 40 : 320;
      taskTimers.current.push(
        window.setTimeout(() => {
          setDocked(true);
          animateLevels(
            1250,
            (t) => setBatteryLevel(lerp(0.32, 1.0, t)),
            () => {
              taskTimers.current.push(
                window.setTimeout(() => setActiveTask(null), reduced ? 60 : 240),
              );
            },
          );
        }, redockDelay),
      );
    } else {
      setDocked(true);
      animateLevels(
        1350,
        (t) => setBatteryLevel(lerp(0.28, 1.0, t)),
        () => {
          taskTimers.current.push(window.setTimeout(() => setActiveTask(null), reduced ? 60 : 240));
        },
      );
    }
  }

  const isCoupled = !docked && (activeTask === 'drain' || activeTask === 'refill');
  const batteryBars = Math.max(1, Math.min(4, Math.round(batteryLevel * 4)));
  const stationFallback = (
    <WorkstationArt
      wideStage
      model={state.model}
      charging={docked || activeTask === 'charge'}
      activeTask={isCoupled ? activeTask : activeTask === 'charge' ? 'charge' : null}
      cleanTankLevel={stationClean}
      dirtyTankLevel={stationDirty}
      batteryBars={batteryBars}
      lightIndex={state.lightIndex}
    />
  );

  const robotFallback = (
    <PuduRobotArt
      model={state.model}
      expression={
        activeTask === 'refill' || activeTask === 'drain'
          ? 'happy'
          : docked
            ? 'sleep'
            : refilled
              ? 'happy'
              : 'working'
      }
      waterLevel={robotWater}
      lightIndex={state.lightIndex}
      brushAngle={0}
      paused={true}
      facing={-1}
    />
  );

  return (
    <div className="robot-scene robot-scene-phase-3" aria-label="回工作站维护与合影">
      <div className="robot-stage-backdrop" aria-hidden="true">
        <WorkstationRoomBackdrop className="robot-stage-room-svg" />
      </div>

      <p className="sr-only" role="status" data-robot-status>
        {message}
      </p>

      <div className="workstation-hero maintenance-hero">
        <div
          className={`workstation-dock-wrap ${docked ? 'is-charging' : ''} ${isCoupled ? 'is-coupled' : ''}`}
        >
          {reduced ? (
            stationFallback
          ) : (
            <WorkstationRiveActor
              model={state.model}
              charging={docked || activeTask === 'charge'}
              activeTask={isCoupled ? activeTask : activeTask === 'charge' ? 'charge' : null}
              cleanTankLevel={stationClean}
              dirtyTankLevel={stationDirty}
              batteryLevel={batteryLevel}
              lightIndex={state.lightIndex}
              fallback={stationFallback}
            />
          )}
          {/* Direct interactive hotspots calibrated to the 560x360 Rive Workstation tower */}
          <button
            type="button"
            className="station-hit-charge"
            aria-label="直接点基站充电"
            onClick={() => runInteractiveTask('charge')}
          />
          <button
            type="button"
            className="station-hit-refill"
            aria-label="直接点基站加水"
            onClick={() => runInteractiveTask('refill')}
          />
          <button
            type="button"
            className="station-hit-drain"
            aria-label="直接点基站排水"
            onClick={() => runInteractiveTask('drain')}
          />
        </div>

        {/* Robot shares the exact 760x360 unified stage coordinate frame with WorkstationRiveActor */}
        <motion.div
          className={`workstation-robot-parked model-${state.model} ${docked ? 'is-docked' : ''}`}
          data-docked={docked ? 'true' : 'false'}
          initial={false}
          animate={{
            left: docked ? '31.8%' : '53.0%',
          }}
          transition={reduced ? { duration: 0.08 } : { duration: 0.82, ease: [0.25, 0.1, 0.25, 1] }}
        >
          {reduced ? (
            robotFallback
          ) : (
            <RobotRiveActor
              model={state.model}
              paused={true}
              estopPressed={false}
              alert={false}
              sleeping={docked && !activeTask}
              winking={activeTask === 'refill' || activeTask === 'drain'}
              lightIndex={state.lightIndex}
              lookYaw={docked ? 0 : isCoupled ? -0.85 : -0.45}
              waterLevel={robotWater}
              fallback={robotFallback}
            />
          )}
          {docked && (
            <span className="charging-bolt-badge" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M13 2 L5 13 H12 L10 22 L19 10 H12 Z"
                  fill="#66dc88"
                  stroke="#2f7044"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          )}
        </motion.div>
      </div>

      {/* Pure-icon bottom maintenance dock (repeatable interactive buttons) */}
      <div className="maintenance-dock" role="region" aria-label="睡前护理与拍照">
        {(['drain', 'refill', 'charge'] as const).map((task) => {
          const done = state.maintenanceDone.includes(task);
          const running = activeTask === task;
          return (
            <motion.button
              key={task}
              type="button"
              className={`maintenance-btn ${done ? 'done' : ''} ${running ? 'is-running' : ''}`}
              aria-label={maintenanceTaskNames[task]}
              aria-pressed={done}
              title={maintenanceTaskNames[task]}
              onClick={() => runInteractiveTask(task)}
              whileTap={reduced ? undefined : { scale: 0.9 }}
            >
              <span className="maintenance-btn-art">
                <TaskArt task={task} />
              </span>
              {done && (
                <span className="maintenance-done-badge" aria-hidden="true">
                  <Icon name="check" />
                </span>
              )}
            </motion.button>
          );
        })}

        <motion.button
          type="button"
          className="maintenance-photo-btn"
          aria-label="拍清洁纪念照"
          title="拍清洁纪念照"
          onClick={onOpenPhoto}
          whileTap={reduced ? undefined : { scale: 0.9 }}
        >
          <Icon name="camera" />
        </motion.button>
      </div>
    </div>
  );
}
