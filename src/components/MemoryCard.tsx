import { Landscape } from './Landscape';
import { AnimalArt, BlanketArt, ButterflyArt, FrogArt, OwlArt, UmbrellaArt } from './Illustrations';
import { ANIMALS, favorites, type Animal, type PicnicState } from '../game/model';
import {
  getAnimalDepthScale,
  getAnimalOffset,
  sortAnimalsByDepth,
  type AnimalOffsets,
} from '../game/picnicPhysics';
import {
  getPhotoFrameStyle,
  type PhotoFrameId,
  type PlacedSticker,
  type StickerKind,
} from '../game/memoryDecor';
import { WeatherArt } from './SvgArtwork';
import { computePlateLayout, ServingArt } from './ServingArt';
import { SkyRainbow } from './SkyRainbow';

import type { Portraits } from './AnimalPuppet';

export function StickerGraphic({ kind }: { kind: StickerKind }) {
  switch (kind) {
    case 'star':
      return (
        <g>
          <path
            d="M0 -24 L7 -8 L24 -6 L11 6 L15 23 L0 14 L-15 23 L-11 6 L-24 -6 L-7 -8 Z"
            fill="#ffd966"
            stroke="#8a6222"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="-5" cy="-2" r="2.2" fill="#6b4b18" />
          <circle cx="5" cy="-2" r="2.2" fill="#6b4b18" />
          <path
            d="M-3 4 Q0 7 3 4"
            fill="none"
            stroke="#6b4b18"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      );
    case 'heart':
      return (
        <g>
          <path
            d="M0 20 C-15 9 -24 -1 -24 -10 C-24 -18 -17 -23 -10 -23 C-5 -23 -2 -20 0 -16 C2 -20 5 -23 10 -23 C17 -23 24 -18 24 -10 C24 -1 15 9 0 20 Z"
            fill="#f2858b"
            stroke="#813c43"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <ellipse
            cx="-10"
            cy="-12"
            rx="4.5"
            ry="2.5"
            transform="rotate(-25 -10 -12)"
            fill="#ffd6d8"
          />
        </g>
      );
    case 'flower':
      return (
        <g stroke="#6c5145" strokeWidth="2.5" strokeLinejoin="round">
          <circle cx="0" cy="-14" r="9" fill="#f9c8c5" />
          <circle cx="13" cy="-4" r="9" fill="#f9c8c5" />
          <circle cx="8" cy="11" r="9" fill="#f9c8c5" />
          <circle cx="-8" cy="11" r="9" fill="#f9c8c5" />
          <circle cx="-13" cy="-4" r="9" fill="#f9c8c5" />
          <circle cx="0" cy="0" r="8.5" fill="#fde07c" />
        </g>
      );
    case 'rainbow':
      return (
        <g>
          <path
            d="M-21 8 A21 21 0 0 1 21 8"
            fill="none"
            stroke="#ef9288"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M-15.5 8 A15.5 15.5 0 0 1 15.5 8"
            fill="none"
            stroke="#f7da74"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M-10 8 A10 10 0 0 1 10 8"
            fill="none"
            stroke="#8cc9d9"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          <g fill="#fffdf6" stroke="#7d8f86" strokeWidth="2">
            <ellipse cx="-18" cy="11" rx="8" ry="5.5" />
            <ellipse cx="18" cy="11" rx="8" ry="5.5" />
          </g>
        </g>
      );
    case 'crown':
      return (
        <g>
          <path
            d="M-21 14 L-23 -8 L-9 2 L0 -16 L9 2 L23 -8 L21 14 Z"
            fill="#f9d265"
            stroke="#7f5b22"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <circle cx="-23" cy="-10" r="3.2" fill="#f59792" stroke="#7f5b22" strokeWidth="1.8" />
          <circle cx="0" cy="-18" r="3.8" fill="#8fd0dc" stroke="#7f5b22" strokeWidth="1.8" />
          <circle cx="23" cy="-10" r="3.2" fill="#f59792" stroke="#7f5b22" strokeWidth="1.8" />
        </g>
      );
  }
}

/** Shared composition; exportMemory embeds any external raster artwork before PNG export. */
export function MemoryCard({
  state,
  date,
  portraits = {},
  daisies = {},
  standingAnimals = {},
  animalOffsets = {},
  stagePhoto,
  frame = 'classic',
  stickers = [],
  showRainbow = false,
  posePreset = 0,
}: {
  state: PicnicState;
  date: string;
  portraits?: Portraits;
  daisies?: Partial<Record<Animal, boolean>>;
  standingAnimals?: Partial<Record<Animal, boolean>>;
  animalOffsets?: AnimalOffsets;
  stagePhoto?: string;
  frame?: PhotoFrameId;
  stickers?: readonly PlacedSticker[];
  showRainbow?: boolean;
  posePreset?: number;
}) {
  const frameStyle = getPhotoFrameStyle(frame);
  const allFavoritesServed = ANIMALS.every((animal) =>
    state.served.some((item) => item.animal === animal && item.food === favorites[animal]),
  );

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 840"
      width="1200"
      height="840"
      role="img"
      aria-label="卡布的野餐纪念照"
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
      {frame === 'blossom' && (
        <g fill={frameStyle.accent} opacity="0.35">
          {[90, 240, 410, 790, 960, 1110].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="648" r="6" />
              <circle cx={cx} cy="804" r="6" />
            </g>
          ))}
          {[140, 320, 500, 680].map((cy) => (
            <g key={cy}>
              <circle cx="16" cy={cy} r="5" />
              <circle cx="1184" cy={cy} r="5" />
            </g>
          ))}
        </g>
      )}
      {frame === 'meadow' && (
        <g fill={frameStyle.accent} opacity="0.45">
          <path d="M52 642c16-14 34-12 42 4-16 14-34 12-42-4Z" />
          <path d="M84 662c12-10 26-8 32 4-12 10-26 8-32-4Z" />
          <path d="M1148 642c-16-14-34-12-42 4 16 14 34 12 42-4Z" />
          <path d="M1116 662c-12-10-26-8-32 4 12 10 26 8 32-4Z" />
        </g>
      )}
      {frame === 'starry' && (
        <g fill={frameStyle.accent} opacity="0.52">
          {[
            [74, 650],
            [140, 770],
            [1060, 770],
            [1126, 650],
            [290, 795],
            [910, 795],
          ].map(([cx, cy], idx) => (
            <path
              key={idx}
              d={`M${cx} ${cy! - 10} L${cx! + 3} ${cy! - 3} L${cx! + 10} ${cy} L${cx! + 3} ${cy! + 3} L${cx} ${cy! + 10} L${cx! - 3} ${cy! + 3} L${cx! - 10} ${cy} L${cx! - 3} ${cy! - 3} Z`}
            />
          ))}
        </g>
      )}
      <svg
        x="32"
        y="32"
        width="1136"
        height="570"
        viewBox="0 0 1200 520"
        preserveAspectRatio="xMidYMid slice"
      >
        {stagePhoto ? (
          <image href={stagePhoto} width="1200" height="520" preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <Landscape weather={state.weather} />
            {state.weather === 'rain' && (
              <>
                <UmbrellaArt layer="pole" x={295} y={227} width={620} height={260} />
                <UmbrellaArt layer="canopy-back" x={295} y={78} width={620} height={167} />
              </>
            )}
            <BlanketArt color={state.blanket} x={280} y={300} width={650} height={190} />
            {sortAnimalsByDepth(animalOffsets).map((animal) => {
              const i = ANIMALS.indexOf(animal);
              const off = getAnimalOffset(animalOffsets, animal);
              const scale = getAnimalDepthScale(off.y);
              const drawW = 155 * scale;
              const drawH = 224 * scale;
              const offsetXPx = (off.x / 100) * 1200;
              const offsetYPx = (off.y / 100) * 520;
              const clampedX = Math.max(
                140,
                Math.min(1060 - drawW, 365 + i * 158 + offsetXPx - (drawW - 155) * 0.5),
              );
              const clampedY = Math.max(
                115,
                Math.min(485 - drawH, 170 + offsetYPx - (drawH - 224) * 0.9),
              );
              return portraits[animal] ? (
                <svg
                  key={animal}
                  x={clampedX}
                  y={clampedY}
                  width={drawW}
                  height={drawH}
                  viewBox="0 0 160 200"
                  overflow={animal === 'squirrel' ? 'visible' : undefined}
                >
                  <image href={portraits[animal]} x={-40} y={-24} width={240} height={240} />
                </svg>
              ) : (
                <AnimalArt
                  key={animal}
                  animal={animal}
                  happy
                  daisy={Boolean(daisies[animal])}
                  standing={Boolean(standingAnimals[animal])}
                  x={clampedX}
                  y={clampedY}
                  width={drawW}
                  height={drawH}
                />
              );
            })}
          </>
        )}
        {showRainbow && state.weather === 'sun' && (
          <svg
            data-memory-rainbow="true"
            x="270"
            y="8"
            width="660"
            height="220"
            viewBox="0 0 640 260"
            opacity="0.72"
          >
            <SkyRainbow staticMode />
          </svg>
        )}
        <svg x="865" y="24" width="115" height="115" viewBox="0 0 100 100">
          <WeatherArt weather={state.weather} />
        </svg>
        {ANIMALS.map((animal, i) => {
          const animalServings = state.served.filter((item) => item.animal === animal);
          const visibleLayout = computePlateLayout(
            animalServings.map((item) => item.food),
            animalServings,
            { hideFinished: true },
          );
          if (visibleLayout.length === 0) return null;
          const plateX = 370 + i * 158;
          return (
            <g key={animal} data-memory-plate={animal}>
              <ServingArt
                foods={animalServings.map((item) => item.food)}
                servings={animalServings}
                hideFinished
                x={plateX}
                y={358}
                width={150}
                height={84}
              />
            </g>
          );
        })}
        {!stagePhoto && state.weather === 'rain' && (
          <UmbrellaArt
            layer="canopy"
            className="memory-canopy"
            x={295}
            y={78}
            width={620}
            height={167}
          />
        )}
        {state.discoveries.map((item) => (
          <svg
            key={item}
            data-memory-discovery={item}
            x={item === 'butterfly' ? 280 : item === 'frog' ? 890 : 210}
            y={item === 'butterfly' ? 195 : item === 'frog' ? 420 : 390}
            width={item === 'owl' ? 76 : 65}
            height={item === 'owl' ? 76 : 65}
            viewBox="0 0 120 120"
          >
            {item === 'butterfly' ? <ButterflyArt /> : item === 'frog' ? <FrogArt /> : <OwlArt />}
          </svg>
        ))}
      </svg>
      <text
        x="600"
        y="674"
        textAnchor="middle"
        fill="#435e4d"
        fontSize="39"
        fontFamily="STSong, Songti SC, serif"
      >
        卡布的森林野餐
      </text>
      <text
        x="600"
        y="724"
        textAnchor="middle"
        fill="#7b8572"
        fontSize="21"
        fontFamily="system-ui, sans-serif"
      >
        和喜欢的朋友，分享小小的快乐。
      </text>
      <text
        x="600"
        y="785"
        textAnchor="middle"
        fill="#a3977f"
        fontSize="17"
        letterSpacing="3"
        fontFamily="system-ui, sans-serif"
      >
        {date} · A LITTLE DAY TO REMEMBER
      </text>
      {allFavoritesServed && (
        <g data-memory-seal="favorites" transform="translate(1078 730) rotate(-8)">
          <circle cx="0" cy="0" r="34" fill="#fff8df" stroke="#d5aa53" strokeWidth="3" />
          <circle
            cx="0"
            cy="0"
            r="27"
            fill="none"
            stroke="#e3be6d"
            strokeWidth="1.8"
            strokeDasharray="4 4"
          />
          <path
            d="M0 -14 L4 -4 L15 -3 L7 4 L9 15 L0 9 L-9 15 L-7 4 L-15 -3 L-4 -4 Z"
            fill="#f4c75c"
            stroke="#8c6222"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>
      )}
      {stickers.length > 0 && (
        <g data-memory-stickers="true">
          {stickers.map((sticker) => (
            <g
              key={sticker.id}
              data-memory-sticker={sticker.kind}
              transform={`translate(${sticker.x} ${sticker.y}) rotate(${sticker.rotate}) scale(${sticker.scale})`}
            >
              <StickerGraphic kind={sticker.kind} />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
