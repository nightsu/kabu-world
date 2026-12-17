import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ElevatorEvent, RobotState } from './model';
import { FloorPictogramSvg, PuduRobotArt } from './RobotArtwork';
import { RobotRiveActor } from './RobotRiveActor';

interface CorridorStageProps {
  state: RobotState;
  message: string;
  onTriggerElevator: (event: ElevatorEvent) => void;
}

type ElevatorStageState =
  | 'hall-1f'
  | 'boarding-1f'
  | 'inside-1f'
  | 'riding-up'
  | 'arrived-2f'
  | 'hall-2f'
  | 'boarding-2f'
  | 'riding-down';

/**
 * Shared vertical floor anchors (in % of full viewport height) so the 1F/2F floor slabs,
 * elevator cab floor, and single unified robot actor are pixel-perfectly aligned.
 */
const FLOOR_1_Y = '6%';
const FLOOR_2_Y = '54%';
const HALL_X = '25%';
const CAB_X = '50%';
const ELEVATOR_RIDE_SEC = 2.6;
const BOARD_MOVE_SEC = 1.1;

function SoftMallStoriesBackdrop() {
  return (
    <svg
      className="elevator-blurred-shops"
      viewBox="0 0 1200 720"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <filter id="shop-gentle-depth" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      <g filter="url(#shop-gentle-depth)" opacity="0.68">
        {/* 2F Left: distant sushi shopfront resting on 2F floor (y=331) */}
        <g>
          <rect
            x="64"
            y="165"
            width="286"
            height="166"
            rx="12"
            fill="#fbf5e8"
            stroke="#d1bea8"
            strokeWidth="2.5"
          />
          <rect x="64" y="165" width="286" height="30" rx="8" fill="#e27a73" />
          {[80, 134, 188, 242, 296].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y="195"
              width="42"
              height="18"
              rx="4"
              fill={idx % 2 === 0 ? '#eb8880' : '#fff7ea'}
            />
          ))}
          <rect
            x="86"
            y="220"
            width="242"
            height="94"
            rx="7"
            fill="#e8f3f2"
            stroke="#c8b7a2"
            strokeWidth="2"
          />
          <rect x="98" y="278" width="218" height="12" rx="4" fill="#d9ba93" />
          <ellipse cx="144" cy="274" rx="16" ry="5" fill="#e97c74" />
          <ellipse cx="206" cy="274" rx="16" ry="5" fill="#f5ce66" />
          <ellipse cx="268" cy="274" rx="16" ry="5" fill="#7fc2d4" />
        </g>

        {/* 2F Right: distant brick toy shop resting on 2F floor (y=331) */}
        <g>
          <rect
            x="850"
            y="165"
            width="286"
            height="166"
            rx="12"
            fill="#fffdf3"
            stroke="#dec077"
            strokeWidth="2.5"
          />
          <rect x="850" y="165" width="286" height="32" rx="8" fill="#f7d560" />
          <rect x="870" y="173" width="38" height="16" rx="3" fill="#e76d66" />
          <rect x="920" y="173" width="38" height="16" rx="3" fill="#5da6e3" />
          <rect x="970" y="173" width="38" height="16" rx="3" fill="#67c083" />
          <rect
            x="872"
            y="208"
            width="242"
            height="106"
            rx="7"
            fill="#ebf5f7"
            stroke="#b3ccd3"
            strokeWidth="2"
          />
          <rect x="896" y="268" width="44" height="34" rx="3" fill="#67ace4" />
          <rect x="904" y="246" width="28" height="22" rx="3" fill="#f6d260" />
          <rect x="972" y="278" width="50" height="22" rx="4" fill="#ea756d" />
          <rect x="1044" y="250" width="46" height="52" rx="3" fill="#6cc488" />
        </g>

        {/* 1F Left: warm lobby cafe resting on 1F floor (y=676) */}
        <g>
          <rect
            x="64"
            y="510"
            width="296"
            height="166"
            rx="12"
            fill="#f7f3ea"
            stroke="#bfd0c5"
            strokeWidth="2.5"
          />
          <rect x="64" y="510" width="296" height="28" rx="8" fill="#9bc3b2" />
          <rect
            x="88"
            y="550"
            width="248"
            height="106"
            rx="7"
            fill="#eaf3f0"
            stroke="#b9ccc2"
            strokeWidth="2"
          />
          <rect x="112" y="616" width="200" height="24" rx="5" fill="#d9be9d" />
          <circle cx="164" cy="602" r="14" fill="#f2d7b4" />
          <circle cx="248" cy="602" r="14" fill="#f2d7b4" />
        </g>

        {/* 1F Right: atrium lobby entrance & plants resting on 1F floor (y=676) */}
        <g>
          <rect
            x="850"
            y="510"
            width="286"
            height="166"
            rx="12"
            fill="#f2f7f4"
            stroke="#b8cdc2"
            strokeWidth="2.5"
          />
          <rect x="850" y="510" width="286" height="28" rx="8" fill="#8cb6c4" />
          <rect
            x="878"
            y="550"
            width="230"
            height="114"
            rx="7"
            fill="#e1eff3"
            stroke="#a6c3cc"
            strokeWidth="2"
          />
          <line x1="993" y1="550" x2="993" y2="664" stroke="#a6c3cc" strokeWidth="2" />
        </g>

        {/* Potted lobby plants flanking the elevator shaft on 1F */}
        {[404, 796].map((cx) => (
          <g key={cx}>
            <path d={`M${cx - 16} 644 H${cx + 16} L${cx + 12} 676 H${cx - 12} Z`} fill="#e0bd9d" />
            <circle cx={cx} cy="622" r="22" fill="#a2c99a" />
            <circle cx={cx - 12} cy="632" r="13" fill="#b4d6ab" />
          </g>
        ))}
      </g>
    </svg>
  );
}

export function CorridorStage({ state, message, onTriggerElevator }: CorridorStageProps) {
  const reduced = Boolean(useReducedMotion());
  const [stage, setStage] = useState<ElevatorStageState>(() =>
    state.floor === 2 ? 'hall-2f' : 'hall-1f',
  );
  const [cabFloor, setCabFloor] = useState<1 | 2>(() => state.floor);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const timers = useRef<number[]>([]);

  function clearTimers() {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }

  function later(fn: () => void, ms: number) {
    const id = window.setTimeout(fn, reduced ? Math.min(ms, 120) : ms);
    timers.current.push(id);
  }

  useEffect(() => clearTimers, []);

  function handleCall1F() {
    clearTimers();
    if (stage === 'hall-2f' || stage === 'arrived-2f' || stage === 'boarding-2f') {
      // Drive calmly back into the 2F cab, close doors, descend slowly to 1F, open doors & step out.
      setDoorsOpen(true);
      setStage('boarding-2f');
      later(() => {
        setDoorsOpen(false);
        setStage('riding-down');
        setCabFloor(1);
      }, 1300);
      later(() => {
        setDoorsOpen(true);
        setStage('inside-1f');
        onTriggerElevator('arrive1f');
      }, 3950);
      later(() => {
        setStage('hall-1f');
      }, 4750);
      later(() => {
        setDoorsOpen(false);
      }, 5400);
      return;
    }

    onTriggerElevator('board1f');
    setCabFloor(1);
    setDoorsOpen(true);
    setStage('boarding-1f');
    later(() => {
      setStage('inside-1f');
      setDoorsOpen(false);
    }, 1400);
  }

  function handleCall2F() {
    clearTimers();
    if (stage === 'hall-2f' || stage === 'arrived-2f') {
      setDoorsOpen(true);
      later(() => {
        setStage('hall-2f');
      }, 900);
      return;
    }
    if (stage === 'hall-1f') {
      // Board at 1F -> close doors -> slow 2.6s ascent -> announce 2F -> exit to 2F hall.
      onTriggerElevator('board1f');
      setCabFloor(1);
      setDoorsOpen(true);
      setStage('boarding-1f');
      later(() => {
        setStage('inside-1f');
        setDoorsOpen(false);
      }, 1400);
      later(() => {
        setStage('riding-up');
        setCabFloor(2);
      }, 1900);
      later(() => {
        setDoorsOpen(true);
        setStage('arrived-2f');
        onTriggerElevator('arrive2f');
      }, 4550);
      later(() => {
        setStage('hall-2f');
      }, 5300);
      return;
    }

    // Already inside cab at 1F (or riding down): smooth vertical ride to 2F.
    setDoorsOpen(false);
    setStage('riding-up');
    setCabFloor(2);
    later(() => {
      setDoorsOpen(true);
      setStage('arrived-2f');
      onTriggerElevator('arrive2f');
    }, 2650);
    later(() => {
      setStage('hall-2f');
    }, 3400);
  }

  // Single unified robot position: strictly horizontal when entering/exiting, strictly vertical when riding!
  const robotInCabX =
    stage === 'boarding-1f' ||
    stage === 'inside-1f' ||
    stage === 'riding-up' ||
    stage === 'arrived-2f' ||
    stage === 'boarding-2f' ||
    stage === 'riding-down';

  const robotLeft = robotInCabX ? CAB_X : HALL_X;
  const robotBottom = cabFloor === 2 ? FLOOR_2_Y : FLOOR_1_Y;
  const isVerticalRide = stage === 'riding-up' || stage === 'riding-down';
  const robotFacing: 1 | -1 =
    stage === 'hall-1f' || stage === 'boarding-1f' || stage === 'boarding-2f' ? 1 : -1;
  const robotBehindGlass =
    !doorsOpen && (stage === 'inside-1f' || stage === 'riding-up' || stage === 'riding-down');

  const verticalEase = [0.35, 0.05, 0.25, 1] as const;

  return (
    <div
      className="robot-scene robot-scene-phase-1 elevator-vertical-scene"
      aria-label="坐电梯上二楼"
    >
      <p className="sr-only" role="status" data-robot-status>
        {message}
      </p>

      {/* Two-story Mall Cutaway with Soft Shop Silhouettes */}
      <div className="elevator-building" aria-hidden="true">
        <div className="elevator-story elevator-story-2f">
          <div className="story-floor" />
        </div>
        <div className="elevator-story elevator-story-1f">
          <div className="story-floor" />
        </div>

        <SoftMallStoriesBackdrop />

        {/* Vertical Glass Elevator Shaft spanning full height so cab bottom% === viewport floor bottom% */}
        <div className="elevator-shaft">
          <div className="shaft-rail shaft-rail-left" />
          <div className="shaft-rail shaft-rail-right" />

          {/* Moving Glass Elevator Cab aligned flush with FLOOR_1_Y (6%) and FLOOR_2_Y (54%) */}
          <motion.div
            className={`elevator-cab ${doorsOpen ? 'doors-open' : ''}`}
            data-cab-floor={cabFloor}
            initial={false}
            animate={{ bottom: cabFloor === 2 ? FLOOR_2_Y : FLOOR_1_Y }}
            transition={
              reduced ? { duration: 0.08 } : { duration: ELEVATOR_RIDE_SEC, ease: verticalEase }
            }
          >
            <div className="cab-header" aria-hidden="true">
              {stage === 'riding-up' && (
                <span className="cab-direction-arrow is-up" data-cab-arrow="up">
                  ▲
                </span>
              )}
              {stage === 'riding-down' && (
                <span className="cab-direction-arrow is-down" data-cab-arrow="down">
                  ▼
                </span>
              )}
              <span className="cab-floor-num">{cabFloor}</span>
              <FloorPictogramSvg floor={cabFloor} className="cab-floor-pictogram" />
            </div>
            <div className="cab-interior" />
            <span className="cab-door cab-door-left" />
            <span className="cab-door cab-door-right" />
          </motion.div>
        </div>
      </div>

      {/* Single Unified Robot Actor: drives horizontally in/out, rides vertically in lockstep with cab */}
      <motion.div
        className={`elevator-robot-actor model-${state.model} ${robotBehindGlass ? 'behind-glass' : ''}`}
        initial={false}
        animate={{ left: robotLeft, bottom: robotBottom }}
        transition={
          reduced
            ? { duration: 0.05 }
            : isVerticalRide
              ? { duration: ELEVATOR_RIDE_SEC, ease: verticalEase }
              : { duration: BOARD_MOVE_SEC, ease: 'easeInOut' }
        }
      >
        {(() => {
          const fallbackArt = (
            <PuduRobotArt
              model={state.model}
              expression={isVerticalRide ? 'working' : 'happy'}
              facing={robotFacing}
              lightIndex={state.lightIndex}
              brushAngle={stage === 'boarding-1f' || stage === 'hall-2f' ? 120 : 0}
            />
          );
          if (reduced) return fallbackArt;
          const isStationary =
            stage === 'hall-1f' ||
            stage === 'inside-1f' ||
            stage === 'arrived-2f' ||
            stage === 'hall-2f';
          const lookY = stage === 'riding-up' ? -0.45 : stage === 'riding-down' ? 0.45 : 0;
          const lookYaw = isVerticalRide || stage === 'inside-1f' ? 0 : robotFacing * 0.72;
          return (
            <RobotRiveActor
              model={state.model}
              facing={robotFacing}
              paused={isStationary || isVerticalRide}
              estopPressed={false}
              alert={false}
              sleeping={false}
              lightIndex={state.lightIndex}
              lookX={isVerticalRide ? 0 : robotFacing * 0.4}
              lookY={lookY}
              lookYaw={lookYaw}
              waterLevel={0.92}
              fallback={fallbackArt}
            />
          );
        })()}
      </motion.div>

      {/* Interactive 2F & 1F Call Panel Buttons */}
      <div className="elevator-panel" role="group" aria-label="电梯楼层按钮">
        <motion.button
          type="button"
          className={`elevator-floor-btn ${cabFloor === 2 && (stage === 'arrived-2f' || stage === 'hall-2f') ? 'active' : ''}`}
          aria-label="呼叫电梯上二楼"
          title="二楼玩具寿司店"
          data-floor-btn="2"
          onClick={handleCall2F}
          whileTap={reduced ? undefined : { scale: 0.92 }}
        >
          {stage === 'riding-up' && (
            <span className="floor-arrow is-moving is-up" aria-hidden="true">
              ▲
            </span>
          )}
          <span className="floor-num" aria-hidden="true">
            2
          </span>
          <FloorPictogramSvg floor={2} className="floor-btn-pictogram" />
        </motion.button>

        <motion.button
          type="button"
          className={`elevator-floor-btn ${cabFloor === 1 && (stage === 'boarding-1f' || stage === 'inside-1f') ? 'active' : ''}`}
          aria-label="呼叫一楼电梯进梯"
          title="一楼面包咖啡屋"
          data-floor-btn="1"
          onClick={handleCall1F}
          whileTap={reduced ? undefined : { scale: 0.92 }}
        >
          {stage === 'riding-down' && (
            <span className="floor-arrow is-moving is-down" aria-hidden="true">
              ▼
            </span>
          )}
          <span className="floor-num" aria-hidden="true">
            1
          </span>
          <FloorPictogramSvg floor={1} className="floor-btn-pictogram" />
        </motion.button>
      </div>
    </div>
  );
}
