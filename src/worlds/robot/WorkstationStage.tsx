import { motion, useReducedMotion } from 'motion/react';
import { Icon } from '../../components/Illustrations';
import { robotModelInfo } from './content';
import { ROBOT_MODELS, type RobotModel, type RobotState } from './model';
import { PuduRobotArt, WorkstationArt, WorkstationRoomBackdrop } from './RobotArtwork';
import { RobotRiveActor } from './RobotRiveActor';

interface WorkstationStageProps {
  state: RobotState;
  message: string;
  onSelectModel: (model: RobotModel) => void;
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
  onWake,
  onTogglePower,
}: WorkstationStageProps) {
  const reduced = Boolean(useReducedMotion());
  // The single belly E-stop is the real power switch: depressed while resting, popped up while working.
  const estopPressed = !state.awake;
  const robotArt = (
    <PuduRobotArt
      model={state.model}
      expression={state.awake ? 'happy' : 'sleep'}
      waterLevel={state.awake ? 0.92 : 0.3}
      brushAngle={state.awake ? 35 : 0}
      estopPressed={estopPressed}
      paused={!state.awake}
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
        <div className="workstation-dock-wrap">
          <WorkstationArt charging={!state.awake} />
        </div>

        <motion.div
          className={`workstation-robot-btn ${state.awake ? 'awake' : 'sleeping'}`}
          animate={reduced ? undefined : state.awake ? { x: 24, y: [0, -5, 0] } : { x: 0, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          {reduced ? (
            robotArt
          ) : (
            <RobotRiveActor
              model={state.model}
              paused={!state.awake}
              estopPressed={estopPressed}
              alert={false}
              sleeping={!state.awake}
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
                  <PuduRobotArt model={model} expression={active ? 'happy' : 'working'} />
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="robot-setup-controls">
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
