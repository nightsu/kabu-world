import { getFloorLabel, robotModelInfo } from './content';
import { getPhotoFrameStyle, type PhotoFrameId } from '../../game/memoryDecor';
import type { RobotState } from './model';
import {
  KidCharacterArt,
  MallBackdropSvg,
  ObstacleArt,
  PuduRobotArt,
  RobotStickerGraphic,
  WorkstationArt,
  type RobotExpression,
  type RobotStickerKind,
} from './RobotArtwork';

export interface RobotPlacedSticker {
  id: number;
  kind: RobotStickerKind;
  x: number;
  y: number;
  rotate: number;
  scale: number;
}

export const ROBOT_STICKER_KINDS: readonly { kind: RobotStickerKind; label: string }[] = [
  { kind: 'brush', label: '旋转边刷贴纸' },
  { kind: 'yield', label: '注意避让贴纸' },
  { kind: 'sparkle', label: '亮晶晶贴纸' },
  { kind: 'battery', label: '满格电池贴纸' },
  { kind: 'heart', label: '小爱心贴纸' },
] as const;

export const ROBOT_POSE_PRESETS: readonly {
  id: string;
  label: string;
  expression: RobotExpression;
}[] = [
  { id: 'happy', label: '微笑待机', expression: 'happy' },
  { id: 'working', label: '认真巡航', expression: 'working' },
  { id: 'alert', label: '亮灯请注意避让', expression: 'alert' },
  { id: 'wink', label: '眨眼打招呼', expression: 'wink' },
] as const;

export function RobotMemoryCard({
  state,
  date,
  frame = 'classic',
  stickers = [],
  posePreset = 0,
}: {
  state: RobotState;
  date: string;
  frame?: PhotoFrameId;
  stickers?: readonly RobotPlacedSticker[];
  posePreset?: number;
}) {
  const frameStyle = getPhotoFrameStyle(frame);
  const preset = ROBOT_POSE_PRESETS[posePreset % ROBOT_POSE_PRESETS.length]!;
  const robotName = robotModelInfo[state.model].name;
  const floorName = getFloorLabel(state.floor);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 840"
      width="1200"
      height="840"
      role="img"
      aria-label={`扫地机器人${robotName}纪念照`}
      data-frame={frame}
      data-pose-preset={posePreset}
    >
      <rect
        width="1200"
        height="840"
        rx="14"
        fill={frameStyle.cardBg}
        stroke={frameStyle.cardBorder}
        strokeWidth="6"
      />
      <svg
        x="32"
        y="32"
        width="1136"
        height="570"
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
      >
        <MallBackdropSvg floor={state.floor} />

        {/* Workstation dock on left */}
        <svg x="180" y="230" width="184" height="202" viewBox="0 0 200 220">
          <WorkstationArt charging lightIndex={state.lightIndex} />
        </svg>

        {/* Pudu Robot hero in center */}
        <svg x="468" y="198" width="248" height="248" viewBox="0 0 220 220">
          <PuduRobotArt
            model={state.model}
            expression={preset.expression}
            mode={preset.expression === 'alert' ? 'braking' : 'cruising'}
            lightIndex={state.lightIndex}
            brushAngle={24}
          />
        </svg>

        {/* One charming storybook kid standing happily beside the robot */}
        <svg x="748" y="236" width="160" height="202" viewBox="0 0 150 190">
          <KidCharacterArt pose="wave" facing={-1} />
        </svg>

        {/* Yellow floor caution sign */}
        <svg x="944" y="328" width="104" height="104" viewBox="0 0 110 110">
          <ObstacleArt kind="sign" />
        </svg>
      </svg>

      <text
        x="600"
        y="674"
        textAnchor="middle"
        fill="#39574b"
        fontSize="39"
        fontFamily="STSong, Songti SC, serif"
      >
        {robotName}在商场{floorName}工作的一天
      </text>
      <text
        x="600"
        y="724"
        textAnchor="middle"
        fill="#6f8076"
        fontSize="21"
        fontFamily="system-ui, sans-serif"
      >
        {state.yieldCount > 0
          ? `今天一共播报了 ${state.yieldCount} 次“请注意避让”，认真工作真棒！`
          : `坐电梯来到${floorName}大厅，跟着${robotName}慢慢巡航。`}
      </text>
      <text
        x="600"
        y="785"
        textAnchor="middle"
        fill="#9a9382"
        fontSize="17"
        letterSpacing="3"
        fontFamily="system-ui, sans-serif"
      >
        {date} · {state.model === 'cc1' ? 'XIAOPU CC1' : 'XIAODU MT1'} PATROL
      </text>

      {stickers.length > 0 && (
        <g data-memory-stickers="true">
          {stickers.map((sticker) => (
            <g
              key={sticker.id}
              data-memory-sticker={sticker.kind}
              transform={`translate(${sticker.x} ${sticker.y}) rotate(${sticker.rotate}) scale(${sticker.scale})`}
            >
              <RobotStickerGraphic kind={sticker.kind} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
