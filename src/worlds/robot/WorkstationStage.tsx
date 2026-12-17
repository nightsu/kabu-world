import { motion, useReducedMotion } from 'motion/react';
import { Icon } from '../../components/Illustrations';
import { robotModelInfo } from './content';
import { ROBOT_LIGHT_SWATCHES, ROBOT_MODELS, type RobotModel, type RobotState } from './model';
import {
  LightStripCyclerArt,
  PuduRobotArt,
  WorkstationArt,
  WorkstationRoomBackdrop,
} from './RobotArtwork';
import { RobotRiveActor } from './RobotRiveActor';
import { WorkstationRiveActor } from './WorkstationRiveActor';

interface WorkstationStageProps {
  state: RobotState;
  message: string;
  onSelectModel: (model: RobotModel) => void;
  onCycleLight: () => void;
  onWake: () => void;
  onTogglePower: () => void;
}

function PowerIcon() {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M12 3v8" />
      <path d="M7.05 6.45a7.5 7.5 0 1 0 9.9 0" />
    </svg>
  );
}

export function WorkstationStage({
  state,
  message,
  onSelectModel,
  onCycleLight,
  onWake,
  onTogglePower,
}: WorkstationStageProps) {
  const reduced = Boolean(useReducedMotion());
  // The single belly E-stop is the real power switch: depressed while resting, popped up while working.
  const estopPressed = !state.awake;
  const waterLevel = state.awake ? 0.94 : 0.42;
  const stationCleanLevel = state.awake ? 0.88 : 0.92;
  const stationBatteryLevel = state.awake ? 1.0 : 0.96;
  const currentSwatch = ROBOT_LIGHT_SWATCHES[state.lightIndex] ?? ROBOT_LIGHT_SWATCHES[0]!;
  const robotArt = (
    <PuduRobotArt
      model={state.model}
      expression={state.awake ? 'happy' : 'sleep'}
      waterLevel={waterLevel}
      lightIndex={state.lightIndex}
      brushAngle={0}
      estopPressed={estopPressed}
      paused={true}
      facing={-1}
    />
  );
  const stationFallback = (
    <WorkstationArt
      wideStage
      model={state.model}
      charging={!state.awake}
      cleanTankLevel={stationCleanLevel}
      dirtyTankLevel={0.14}
      batteryBars={4}
      lightIndex={state.lightIndex}
    />
  );

  return (
    <div className="robot-scene robot-scene-phase-0" aria-label="小普工作站">
      <div className="robot-stage-backdrop" aria-hidden="true">
        <WorkstationRoomBackdrop className="robot-stage-room-svg" />
      </div>

      <p className="sr-only" role="status" data-robot-status>
        {message}
      </p>

      <div className="workstation-hero">
        <div className={`workstation-dock-wrap ${!state.awake ? 'is-charging' : ''}`}>
          {reduced ? (
            stationFallback
          ) : (
            <WorkstationRiveActor
              model={state.model}
              charging={!state.awake}
              cleanTankLevel={stationCleanLevel}
              dirtyTankLevel={0.14}
              batteryLevel={stationBatteryLevel}
              lightIndex={state.lightIndex}
              fallback={stationFallback}
            />
          )}
        </div>

        <motion.div
          className={`workstation-robot-btn model-${state.model} ${state.awake ? 'awake' : 'sleeping is-docked'}`}
          data-docked={!state.awake ? 'true' : 'false'}
          initial={false}
          animate={{
            left: state.awake ? '53.0%' : '31.8%',
          }}
          transition={reduced ? { duration: 0 } : { duration: 0.78, ease: [0.25, 0.1, 0.25, 1] }}
        >
          {reduced ? (
            robotArt
          ) : (
            <RobotRiveActor
              model={state.model}
              paused={true}
              estopPressed={estopPressed}
              alert={false}
              sleeping={!state.awake}
              lightIndex={state.lightIndex}
              lookYaw={state.awake ? -0.35 : 0}
              waterLevel={waterLevel}
              fallback={robotArt}
            />
          )}
          <button
            type="button"
            className="robot-hit-face"
            onClick={onWake}
            aria-label={state.awake ? '和唤醒的小普打招呼' : '点一点唤醒小普'}
          />
          <button
            type="button"
            className="robot-hit-estop"
            onClick={onTogglePower}
            aria-label={state.awake ? '拍下肚子上的开关' : '再拍一下肚子上的开关'}
            title={state.awake ? '拍一下让机器人休息' : '再拍一下开机出发'}
          />
        </motion.div>
      </div>

      <div className="robot-setup-dock" role="region" aria-label="挑选机器人">
        <div className="robot-model-row" role="group" aria-label="选择小普造型">
          {ROBOT_MODELS.map((model) => {
            const info = robotModelInfo[model];
            const active = state.model === model;
            return (
              <motion.button
                key={model}
                type="button"
                className={`robot-model-card ${active ? 'active' : ''}`}
                aria-label={`选择${info.name}`}
                aria-pressed={active}
                onClick={() => onSelectModel(model)}
                whileTap={reduced ? undefined : { scale: 0.95 }}
              >
                <span className="robot-model-thumb">
                  <PuduRobotArt
                    model={model}
                    expression={active ? 'happy' : 'working'}
                    lightIndex={state.lightIndex}
                  />
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="robot-setup-controls">
          <motion.button
            type="button"
            className="robot-light-cycler-btn"
            onClick={onCycleLight}
            aria-label={`切换机身灯带颜色（当前：${currentSwatch.name}）`}
            title={currentSwatch.name}
            data-light-index={state.lightIndex}
            whileTap={reduced ? undefined : { scale: 0.92 }}
          >
            <LightStripCyclerArt lightIndex={state.lightIndex} />
          </motion.button>

          <motion.button
            type="button"
            className={`robot-wake-action robot-power-btn ${state.awake ? 'ready' : ''}`}
            onClick={onWake}
            aria-label={state.awake ? '再和机器人打个招呼' : '加满水唤醒小普'}
            title={state.awake ? '已开机' : '开机唤醒小普'}
            whileTap={reduced ? undefined : { scale: 0.92 }}
          >
            {state.awake ? <Icon name="check" /> : <PowerIcon />}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
