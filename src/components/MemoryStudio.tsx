import { useState, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { type Animal, type PicnicState } from '../game/model';
import { getAnimalOffset, type AnimalOffsets } from '../game/picnicPhysics';
import { animalNames } from '../game/content';
import {
  getPhotoFrameStyle,
  PHOTO_FRAMES,
  STICKER_KINDS,
  type PhotoFrameId,
  type PlacedSticker,
  type StickerKind,
} from '../game/memoryDecor';
import type { Portraits } from './AnimalPuppet';
import { Icon } from './Illustrations';
import { MemoryCard, StickerGraphic } from './MemoryCard';

interface MemoryStudioProps {
  state: PicnicState;
  date: string;
  portraits: Portraits;
  daisies?: Partial<Record<Animal, boolean>>;
  standingAnimals?: Partial<Record<Animal, boolean>>;
  animalOffsets?: AnimalOffsets;
  stagePhoto?: string;
  frame: PhotoFrameId;
  stickers: readonly PlacedSticker[];
  selectedSticker: StickerKind | null;
  showRainbow: boolean;
  posePreset: number;
  photoNonce: number;
  retaking: boolean;
  saving: boolean;
  feedback: string;
  onSelectFrame: (frame: PhotoFrameId) => void;
  onStickerButton: (kind: StickerKind) => void;
  onStampAt: (x: number, y: number) => void;
  onClearStickers: () => void;
  onAnimalBye: (animal: Animal) => void;
  onRetake: () => void;
  onSave: () => void;
}

const ANIMAL_HOTSPOTS: readonly { animal: Animal; leftPct: number }[] = [
  { animal: 'rabbit', leftPct: 37.5 },
  { animal: 'bear', leftPct: 50 },
  { animal: 'squirrel', leftPct: 62.5 },
];

export function MemoryStudio({
  state,
  date,
  portraits,
  daisies,
  standingAnimals = {},
  animalOffsets = {},
  stagePhoto,
  frame,
  stickers,
  selectedSticker,
  showRainbow,
  posePreset,
  photoNonce,
  retaking,
  saving,
  feedback,
  onSelectFrame,
  onStickerButton,
  onStampAt,
  onClearStickers,
  onAnimalBye,
  onRetake,
  onSave,
}: MemoryStudioProps) {
  const reduced = Boolean(useReducedMotion());
  const [byeWave, setByeWave] = useState<{ animal: Animal; id: number } | null>(null);
  const frameStyle = getPhotoFrameStyle(frame);

  function handleCardClick(event: MouseEvent<HTMLDivElement>) {
    if (!selectedSticker) return;
    const svg = event.currentTarget.querySelector('svg');
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 1200);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 840);
    onStampAt(Math.max(48, Math.min(1152, x)), Math.max(48, Math.min(792, y)));
  }

  return (
    <section className="memory-section" aria-label="野餐纪念照">
      <motion.div
        key={photoNonce}
        className={`memory-picture ${selectedSticker ? 'memory-picture-stamping' : ''}`}
        onClick={handleCardClick}
        initial={reduced ? undefined : { opacity: 0, y: -38, scale: 0.9, rotate: -6 }}
        animate={reduced ? undefined : { opacity: 1, y: 0, scale: 1, rotate: -2.4 }}
        transition={{ type: 'spring', stiffness: 210, damping: 20 }}
      >
        <span
          className="paper-tape"
          style={{ backgroundColor: frameStyle.tapeColor }}
          aria-hidden="true"
        />
        <div className={`polaroid-develop ${photoNonce > 0 ? 'polaroid-develop-live' : ''}`}>
          <MemoryCard
            portraits={portraits}
            daisies={daisies}
            standingAnimals={standingAnimals}
            animalOffsets={animalOffsets}
            stagePhoto={stagePhoto}
            state={state}
            date={date}
            frame={frame}
            stickers={stickers}
            showRainbow={showRainbow}
            posePreset={posePreset}
          />
          {!selectedSticker && (
            <div className="memory-animal-hotspots">
              {ANIMAL_HOTSPOTS.map(({ animal, leftPct }) => {
                const waving = byeWave?.animal === animal;
                const off = getAnimalOffset(animalOffsets, animal);
                const adjustedLeft = Math.max(14, Math.min(86, leftPct + off.x));
                return (
                  <button
                    key={animal}
                    type="button"
                    className={`memory-animal-hotspot ${waving ? 'waving' : ''}`}
                    style={{ left: `${adjustedLeft}%` }}
                    aria-label={`和${animalNames[animal]}挥手再见`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setByeWave({ animal, id: Date.now() });
                      onAnimalBye(animal);
                    }}
                  >
                    {waving && (
                      <span key={byeWave.id} className="memory-bye-heart" aria-hidden="true">
                        <Icon name="heart" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>

      <div className="memory-copy">
        <div className="memory-toolbar" aria-label="装饰和重拍工具栏">
          <div
            className={`memory-tool-row memory-stickers-row ${stickers.length === 0 && !selectedSticker ? 'stickers-inviting' : ''}`}
            role="group"
            aria-label="贴纸印章"
          >
            {STICKER_KINDS.map(({ kind, label }) => {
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
                    <StickerGraphic kind={kind} />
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
              disabled={retaking}
              aria-label="换个姿势再拍一张"
              title="换个姿势再拍一张"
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
          {feedback || '点点照片里的好朋友，或者贴上喜欢的小贴纸！'}
        </p>
      </div>
    </section>
  );
}
