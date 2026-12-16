import { motion, useReducedMotion } from 'motion/react';
import { Icon } from '../../components/Illustrations';
import { getPhotoFrameStyle, PHOTO_FRAMES, type PhotoFrameId } from '../../game/memoryDecor';
import type { RobotState } from './model';
import { RobotStickerGraphic, type RobotStickerKind } from './RobotArtwork';
import { ROBOT_STICKER_KINDS, RobotMemoryCard, type RobotPlacedSticker } from './RobotMemoryCard';

interface RobotMemoryStudioProps {
  state: RobotState;
  date: string;
  frame: PhotoFrameId;
  stickers: readonly RobotPlacedSticker[];
  selectedSticker: RobotStickerKind | null;
  posePreset: number;
  photoNonce: number;
  saving: boolean;
  feedback: string;
  onSelectFrame: (frame: PhotoFrameId) => void;
  onStickerButton: (kind: RobotStickerKind) => void;
  onStampAt: (x: number, y: number) => void;
  onClearStickers: () => void;
  onRobotBye: () => void;
  onRetake: () => void;
  onSave: () => void;
}

export function RobotMemoryStudio({
  state,
  date,
  frame,
  stickers,
  selectedSticker,
  posePreset,
  photoNonce,
  saving,
  feedback,
  onSelectFrame,
  onStickerButton,
  onStampAt,
  onClearStickers,
  onRobotBye,
  onRetake,
  onSave,
}: RobotMemoryStudioProps) {
  const reduced = Boolean(useReducedMotion());
  const frameStyle = getPhotoFrameStyle(frame);

  return (
    <section className="memory-section" aria-label="机器人清洁纪念照">
      <motion.div
        key={photoNonce}
        className={`memory-picture ${selectedSticker ? 'memory-picture-stamping' : ''}`}
        onClick={(event) => {
          if (!selectedSticker) return;
          const svg = event.currentTarget.querySelector('svg');
          if (!svg) return;
          const rect = svg.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = Math.round(((event.clientX - rect.left) / rect.width) * 1200);
          const y = Math.round(((event.clientY - rect.top) / rect.height) * 840);
          onStampAt(Math.max(48, Math.min(1152, x)), Math.max(48, Math.min(792, y)));
        }}
        initial={reduced ? undefined : { opacity: 0, y: -32, scale: 0.92, rotate: -4 }}
        animate={reduced ? undefined : { opacity: 1, y: 0, scale: 1, rotate: -2 }}
        transition={{ type: 'spring', stiffness: 210, damping: 20 }}
      >
        <span
          className="paper-tape"
          style={{ backgroundColor: frameStyle.tapeColor }}
          aria-hidden="true"
        />
        <div className={`polaroid-develop ${photoNonce > 0 ? 'polaroid-develop-live' : ''}`}>
          <RobotMemoryCard
            state={state}
            date={date}
            frame={frame}
            stickers={stickers}
            posePreset={posePreset}
          />
          {!selectedSticker && (
            <button
              type="button"
              className="robot-photo-hotspot"
              aria-label="和扫地机器人小普挥手再见"
              onClick={(event) => {
                event.stopPropagation();
                onRobotBye();
              }}
            />
          )}
        </div>
      </motion.div>

      <div className="memory-copy">
        <div className="memory-toolbar" aria-label="机器人纪念照装饰与重拍">
          <div
            className={`memory-tool-row memory-stickers-row ${stickers.length === 0 && !selectedSticker ? 'stickers-inviting' : ''}`}
            role="group"
            aria-label="机器人贴纸"
          >
            {ROBOT_STICKER_KINDS.map(({ kind, label }) => {
              const active = selectedSticker === kind;
              return (
                <motion.button
                  key={kind}
                  type="button"
                  className={`sticker-tool-btn ${active ? 'active' : ''}`}
                  aria-label={label}
                  aria-pressed={active}
                  title={label}
                  onClick={() => onStickerButton(kind)}
                  whileTap={reduced ? undefined : { scale: 0.88 }}
                >
                  <svg viewBox="-30 -30 60 60" aria-hidden="true">
                    <RobotStickerGraphic kind={kind} />
                  </svg>
                </motion.button>
              );
            })}
            <motion.button
              type="button"
              className="sticker-clear-btn"
              aria-label="清空贴纸"
              title="清空贴纸"
              disabled={stickers.length === 0}
              onClick={onClearStickers}
              whileTap={reduced ? undefined : { scale: 0.9 }}
            >
              <Icon name="close" />
            </motion.button>
          </div>

          <div className="memory-tool-row memory-frames-row" role="group" aria-label="相纸边框">
            {PHOTO_FRAMES.map((item) => {
              const active = frame === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  className={`frame-swatch-btn ${active ? 'active' : ''}`}
                  style={{ backgroundColor: item.swatch, borderColor: item.accent }}
                  aria-label={item.label}
                  aria-pressed={active}
                  title={item.label}
                  onClick={() => onSelectFrame(item.id)}
                  whileTap={reduced ? undefined : { scale: 0.9 }}
                >
                  {active && <Icon name="check" />}
                </motion.button>
              );
            })}
          </div>

          <div className="memory-tool-row memory-action-row">
            <motion.button
              type="button"
              className="retake-photo-btn"
              aria-label="换个表情再拍一张"
              title="换个表情再拍一张"
              onClick={onRetake}
              whileTap={reduced ? undefined : { scale: 0.94 }}
            >
              <Icon name="camera" />
              <Icon name="refresh" className="retake-sync-icon" />
            </motion.button>
            <button
              type="button"
              className="save-picture-subtle"
              onClick={onSave}
              disabled={saving}
              aria-label={saving ? '正在准备' : '保存纪念照'}
              aria-busy={saving}
              title="保存纪念照"
            >
              <Icon name="download" />
            </button>
          </div>
        </div>
        <p className="photo-feedback sr-only" role="status">
          {feedback || '点点照片里的小普，或者贴上喜欢的贴纸吧！'}
        </p>
      </div>
    </section>
  );
}
