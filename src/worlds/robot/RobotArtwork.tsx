import {
  ROBOT_LIGHT_SWATCHES,
  type FloorLevel,
  type LightIndex,
  type ObstacleKind,
  type RobotModel,
  type RobotPhase,
} from './model';
import type { DustSpotKind, RobotCruiseMode } from './cruiseEngine';

/** Purely pictorial cyber-neon LED swatch icon for zero-literacy color cycling. */
export function LightStripCyclerArt({ lightIndex }: { lightIndex: LightIndex }) {
  const active = ROBOT_LIGHT_SWATCHES[lightIndex] ?? ROBOT_LIGHT_SWATCHES[0]!;
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="19" fill="#223530" stroke={active.hex} strokeWidth="2.8" />
      <rect
        x="11"
        y="20"
        width="26"
        height="8"
        rx="4"
        fill={active.glow}
        stroke={active.hex}
        strokeWidth="1.8"
      />
      {ROBOT_LIGHT_SWATCHES.map((swatch, i) => {
        const angle = -Math.PI / 2 + (i * Math.PI) / 2;
        const cx = 24 + Math.cos(angle) * 13.5;
        const cy = 24 + Math.sin(angle) * 13.5;
        const isCurrent = swatch.index === lightIndex;
        return (
          <circle
            key={swatch.index}
            cx={cx}
            cy={cy}
            r={isCurrent ? 3.8 : 2.5}
            fill={swatch.hex}
            stroke={isCurrent ? '#ffffff' : 'none'}
            strokeWidth={isCurrent ? 1.4 : 0}
          />
        );
      })}
    </svg>
  );
}

/** Loading curtain over a robot stage until its Rive actor is ready (mirrors the picnic stage-loading). */
export function RobotStageLoading({ hidden }: { hidden: boolean }) {
  return (
    <div className={`robot-stage-loading ${hidden ? 'is-hidden' : ''}`} aria-hidden="true">
      <span className="robot-stage-loading-badge">
        <svg viewBox="0 0 48 48" fill="none">
          <rect
            x="10"
            y="8"
            width="28"
            height="32"
            rx="9"
            fill="#f4f7f2"
            stroke="#4a6156"
            strokeWidth="2.4"
          />
          <rect x="15" y="14" width="18" height="12" rx="5" fill="#20322e" />
          <path
            d="M19 20 q2.5 -3 5 0 M26 20 q2.5 -3 5 0"
            stroke="#8ef4e4"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="24" cy="33" r="4" fill="#f04d42" stroke="#7d221c" strokeWidth="1.6" />
        </svg>
      </span>
      <span className="robot-stage-loading-dots">
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}

export type RobotExpression = 'sleep' | 'happy' | 'alert' | 'wink' | 'working';
export type RobotStickerKind = 'brush' | 'yield' | 'sparkle' | 'battery' | 'heart';
export type KidPose = 'happy' | 'walk' | 'wave' | 'peek';

function RobotFace({
  expression,
  cx,
  cy,
  scale = 1,
  lookX = 0,
  lookY = 0,
}: {
  expression: RobotExpression;
  cx: number;
  cy: number;
  scale?: number;
  lookX?: number;
  lookY?: number;
}) {
  const gx = Math.max(-1, Math.min(1, lookX)) * 4.5;
  const gy = Math.max(-1, Math.min(1, lookY)) * 2.5;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <defs>
        <radialGradient id="robot-cheek-blush" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff9ca6" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#ff9ca6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {expression === 'sleep' && (
        <g stroke="#8ce7d9" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d="M-20 0 Q-13 6 -6 0" />
          <path d="M6 0 Q13 6 20 0" />
          <g fill="#a3ede1" stroke="none">
            <circle cx="22" cy="-6" r="2.2" opacity="0.85" />
            <circle cx="28" cy="-12" r="3.1" opacity="0.92" />
            <circle cx="35" cy="-19" r="4.1" opacity="0.78" />
          </g>
        </g>
      )}
      {expression === 'happy' && (
        <g>
          <ellipse cx="-24" cy="9" rx="7" ry="4.4" fill="url(#robot-cheek-blush)" />
          <ellipse cx="24" cy="9" rx="7" ry="4.4" fill="url(#robot-cheek-blush)" />
          <g
            transform={`translate(${gx} ${gy})`}
            className="robot-eyes-blink"
            stroke="#8ef4e4"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M-20 2 Q-13 -8 -6 2" />
            <path d="M6 2 Q13 -8 20 2" />
            <path d="M-7 11 Q0 17 7 11" strokeWidth="2.8" />
          </g>
        </g>
      )}
      {expression === 'working' && (
        <g>
          <ellipse cx="-24" cy="9" rx="6" ry="3.8" fill="url(#robot-cheek-blush)" opacity="0.7" />
          <ellipse cx="24" cy="9" rx="6" ry="3.8" fill="url(#robot-cheek-blush)" opacity="0.7" />
          <g transform={`translate(${gx} ${gy})`} className="robot-eyes-blink" fill="#8ef4e4">
            <circle cx="-13" cy="-1" r="4.8" />
            <circle cx="13" cy="-1" r="4.8" />
            <circle cx="-11.3" cy="-2.6" r="1.7" fill="#ffffff" />
            <circle cx="14.7" cy="-2.6" r="1.7" fill="#ffffff" />
            <path
              d="M-6 10 Q0 14.5 6 10"
              fill="none"
              stroke="#8ef4e4"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}
      {expression === 'alert' && (
        <g transform={`translate(${gx * 0.6} ${gy * 0.6})`}>
          <circle cx="-13" cy="0" r="6.4" fill="#ffe27a" />
          <circle cx="13" cy="0" r="6.4" fill="#ffe27a" />
          <circle cx="-13" cy="0" r="2.6" fill="#2b3d39" />
          <circle cx="13" cy="0" r="2.6" fill="#2b3d39" />
          <circle cx="-11.6" cy="-1.4" r="1.2" fill="#ffffff" />
          <circle cx="14.4" cy="-1.4" r="1.2" fill="#ffffff" />
          <ellipse cx="0" cy="12" rx="4.2" ry="3.2" fill="#ffe27a" />
        </g>
      )}
      {expression === 'wink' && (
        <g>
          <ellipse cx="-24" cy="9" rx="7" ry="4.4" fill="url(#robot-cheek-blush)" />
          <ellipse cx="24" cy="9" rx="7" ry="4.4" fill="url(#robot-cheek-blush)" />
          <g
            transform={`translate(${gx * 0.7} ${gy * 0.7})`}
            stroke="#8ef4e4"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M-20 2 Q-13 -8 -6 2" />
            <circle cx="13" cy="0" r="4.8" fill="#8ef4e4" stroke="none" />
            <circle cx="14.6" cy="-1.6" r="1.7" fill="#ffffff" stroke="none" />
            <path d="M-6 11 Q0 17 7 11" strokeWidth="2.8" />
          </g>
        </g>
      )}
    </g>
  );
}

function SpinningBrush({
  cx,
  cy,
  angle = 0,
  radius = 16,
}: {
  cx: number;
  cy: number;
  angle?: number;
  radius?: number;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${angle})`}>
      <circle cx="0" cy="0" r={radius * 0.32} fill="#667b72" stroke="#394c43" strokeWidth="2" />
      {[0, 120, 240].map((deg) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <path
            d={`M0 0 L${radius} -2.5 L${radius * 0.92} 2.5 Z`}
            fill="#88c2b7"
            stroke="#446860"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </g>
  );
}

/**
 * Plush-storybook 3/4 side-profile toddler ("小朋友"):
 * Styled after the soft plush rabbit aesthetic — warm radial gradients, soft low-contrast edges,
 * blurred rosy cheeks, big glossy eyes, stitched yellow coat, and natural side-walking stride.
 */
export function KidCharacterArt({
  pose = 'happy',
  facing = 1,
  className = '',
}: {
  pose?: KidPose;
  facing?: 1 | -1;
  className?: string;
}) {
  const isPeeking = pose === 'peek';
  const isWalking = pose === 'walk';
  const isWaving = pose === 'wave';

  return (
    <svg className={className} viewBox="0 0 156 196" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="kid-skin-grad" cx="58%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#fff3e6" />
          <stop offset="72%" stopColor="#fbe0c9" />
          <stop offset="100%" stopColor="#eec5a6" />
        </radialGradient>
        <radialGradient id="kid-hair-grad" cx="42%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#85685a" />
          <stop offset="68%" stopColor="#664c40" />
          <stop offset="100%" stopColor="#4f3930" />
        </radialGradient>
        <linearGradient id="kid-coat-grad" x1="30%" y1="10%" x2="75%" y2="95%">
          <stop offset="0%" stopColor="#fceaa7" />
          <stop offset="60%" stopColor="#f5d57a" />
          <stop offset="100%" stopColor="#e4bc5d" />
        </linearGradient>
        <radialGradient id="kid-pack-grad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#a4d7ca" />
          <stop offset="100%" stopColor="#6ea89b" />
        </radialGradient>
        <radialGradient id="kid-blush-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f38e88" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#f38e88" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform={facing === -1 ? 'translate(156 0) scale(-1 1)' : undefined}>
        {/* Soft plush ground shadow */}
        <ellipse cx="78" cy="182" rx="34" ry="8.5" fill="#2c443722" />

        {/* Back leg (alternating stride animated via CSS when walking) */}
        <g className={isWalking ? 'kid-leg-back' : undefined}>
          <rect x="57" y="146" width="16" height="24" rx="8" fill="#6b8479" />
          <path
            d="M55 166 C55 161 78 161 79 168 C80 174 75 177 65 177 C58 177 55 173 55 166 Z"
            fill="#d98e68"
          />
          <rect x="55" y="174.1" width="24" height="3.4" rx="1.7" fill="#f7f1e3" />
          <ellipse cx="74.8" cy="171.2" rx="4.8" ry="3.6" fill="#f7f1e3" />
        </g>

        {/* Little sage plush backpack clearly visible on the back in side-3/4 view */}
        <g transform={isPeeking ? 'translate(2 2) rotate(5 48 118)' : undefined}>
          <rect x="33" y="96" width="32" height="44" rx="14" fill="url(#kid-pack-grad)" />
          <path
            d="M38 112 Q49 116 60 112"
            stroke="#eaf7f3"
            strokeWidth="2.2"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <path
            d="M45.5 120.2 L46.9 123.3 L50.3 123.7 L47.8 126.0 L48.5 129.3 L45.5 127.6 L42.5 129.3 L43.2 126.0 L40.7 123.7 L44.1 123.3 Z"
            fill="#ffe584"
            stroke="#d9a84e"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </g>

        {/* Far arm (slightly ahead of torso when walking or waving) */}
        {isWaving ? (
          <g>
            <path
              d="M96 105 C112 94 123 79 120 62"
              stroke="#f5d57a"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <circle cx="120" cy="60" r="7.5" fill="url(#kid-skin-grad)" />
            <rect
              x="112.8"
              y="64.5"
              width="14.4"
              height="5.2"
              rx="2.6"
              transform="rotate(-10 120 67)"
              fill="#fffaf0"
              stroke="#e4cfa5"
              strokeWidth="1.1"
            />
          </g>
        ) : (
          <g className={isWalking ? 'kid-arm-far' : undefined}>
            <path
              d="M95 106 C106 114 112 125 109 134"
              stroke="#ecc96b"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <circle cx="109" cy="135.5" r="6.8" fill="url(#kid-skin-grad)" />
            <rect
              x="99.6"
              y="127.6"
              width="14.4"
              height="5.2"
              rx="2.6"
              transform="rotate(-24 106.8 130.2)"
              fill="#fffaf0"
              stroke="#e4cfa5"
              strokeWidth="1.1"
            />
          </g>
        )}

        {/* Front leg (alternating opposite stride when walking) */}
        <g className={isWalking ? 'kid-leg-front' : undefined}>
          <rect x="77" y="146" width="16" height="24" rx="8" fill="#5e796e" />
          <path
            d="M75 166 C75 161 101 161 102 168 C103 174 97 177 86 177 C78 177 75 173 75 166 Z"
            fill="#e49a74"
          />
          <rect x="75" y="174" width="27" height="3.6" rx="1.8" fill="#fffaf0" />
          <ellipse cx="97.5" cy="171.2" rx="5.25" ry="3.8" fill="#fffaf0" />
        </g>

        {/* Plush A-line yellow coat (3/4 side silhouette with soft stitched seam like plush rabbit) */}
        <g transform={isPeeking ? 'rotate(6 78 124)' : undefined}>
          <path
            d="M55 94 C55 85 97 85 100 95 L108 148 C108 156 96 160 77 160 C58 160 47 155 48 147 Z"
            fill="url(#kid-coat-grad)"
          />
          {/* Subtle plush vertical stitch line */}
          <path
            d="M84 100 L86 153"
            stroke="#fff7dc"
            strokeWidth="2.2"
            strokeDasharray="4 5"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Soft cream collar */}
          <path
            d="M62 92 Q74 103 86 96 Q94 101 99 93"
            fill="#fffaf0"
            stroke="#e4cfa5"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Soft rounded coat pocket */}
          <path d="M65 129 H81 V139 C81 144 65 144 65 139 Z" fill="#e8be5f" opacity="0.8" />
          {/* Sage backpack shoulder strap over plush coat */}
          <path
            d="M59 97 C64 107 64 118 60 128"
            stroke="#7bb5a7"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          {/* Wooden coat toggle buttons */}
          <rect
            x="80.3"
            y="110.8"
            width="8.4"
            height="4.4"
            rx="2.2"
            fill="#d99b66"
            stroke="#9c683d"
            strokeWidth="1.1"
          />
          <rect
            x="80.3"
            y="119.8"
            width="8.4"
            height="4.4"
            rx="2.2"
            fill="#d99b66"
            stroke="#9c683d"
            strokeWidth="1.1"
          />
          {/* Near arm swinging naturally */}
          <g className={isWalking ? 'kid-arm-near' : undefined}>
            <path
              d={isPeeking ? 'M67 105 C76 114 86 121 94 123' : 'M65 106 C58 117 59 128 65 136'}
              stroke="#fae196"
              strokeWidth="13.5"
              strokeLinecap="round"
            />
            <circle
              cx={isPeeking ? 95 : 66}
              cy={isPeeking ? 123 : 137.5}
              r="7"
              fill="url(#kid-skin-grad)"
            />
            <rect
              x={isPeeking ? 83.5 : 57.8}
              y={isPeeking ? 119.5 : 128.7}
              width="15.2"
              height="5.6"
              rx="2.8"
              transform={isPeeking ? 'rotate(-68 91 122.3)' : undefined}
              fill="#fffaf0"
              stroke="#e4cfa5"
              strokeWidth="1.2"
            />
          </g>
        </g>

        {/* 3/4 Side-Profile Plush Head (hair cleanly wraps crown — zero forehead gap!) */}
        <g transform={isPeeking ? 'translate(6 2) rotate(7 80 56)' : undefined}>
          {/* Bouncy crown hair-puff with coral tie */}
          <g transform="translate(50 32)">
            <ellipse
              cx="-7"
              cy="-4"
              rx="10"
              ry="9"
              transform="rotate(-18 -7 -4)"
              fill="url(#kid-hair-grad)"
            />
            <ellipse
              cx="-1"
              cy="-1"
              rx="4.2"
              ry="3"
              transform="rotate(32 -1 -1)"
              fill="#f49994"
              stroke="#d97872"
              strokeWidth="1"
            />
          </g>
          {/* Back full hair volume */}
          <path
            d="M39 58 C37 22 110 18 116 54 C117 75 106 88 92 91 L58 91 C44 89 39 76 39 58 Z"
            fill="url(#kid-hair-grad)"
          />
          {/* Soft plump toddler face shifted slightly forward for 3/4 profile */}
          <ellipse cx="84" cy="62" rx="31" ry="29" fill="url(#kid-skin-grad)" />
          {/* Little ear on the back-left side of 3/4 head */}
          <circle cx="53" cy="64" r="7.5" fill="#f7d6bc" />
          <circle cx="53.5" cy="64.5" r="3.6" fill="#eab89a" opacity="0.55" />

          {/* Sweeping bangs & crown cap fully covering top of head */}
          <path
            d="M44 54 C44 18 113 18 115 52 C107 43 97 46 89 41 C80 47 70 43 60 50 C54 54 48 56 44 54 Z"
            fill="url(#kid-hair-grad)"
          />
          {/* Hair shine arc */}
          <path
            d="M62 32 Q78 26 94 32"
            stroke="#a58677"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Pastel coral hairclip */}
          <rect
            x="55"
            y="43"
            width="14.5"
            height="6.8"
            rx="3.4"
            transform="rotate(-14 62 46)"
            fill="#f49994"
          />
          <circle cx="57.5" cy="44.8" r="1.7" fill="#ffe584" />

          {/* Soft blurred blush cheeks (plush rabbit style!) */}
          <ellipse cx="71.5" cy="70.5" rx="8.5" ry="5.2" fill="url(#kid-blush-grad)" />
          <ellipse cx="103.5" cy="69.5" rx="7" ry="4.6" fill="url(#kid-blush-grad)" />

          {/* Warm curved plush eyebrows */}
          <path
            d="M72.8 51.8 Q77.8 49.6 82.8 51.2 M94.5 51.6 Q98.8 49.8 103.2 52.4"
            stroke="#5e4134"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Big expressive plush eyes (proportional highlights leaving >80% dark iris visible) */}
          <g>
            {/* Upper lash rims */}
            <path
              d="M71.9 58.4 Q78.4 53.2 84.7 58.0 M93.2 58.2 Q98.8 53.6 104.6 58.6"
              stroke="#3e251c"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Deep espresso-brown irises with natural 3/4 foreshortening */}
            <ellipse
              cx="78.5"
              cy="61"
              rx={isPeeking ? 6.6 : 6.3}
              ry={isPeeking ? 7.2 : 6.9}
              fill="#2b1a14"
            />
            <ellipse
              cx="98.8"
              cy="61"
              rx={isPeeking ? 5.8 : 5.5}
              ry={isPeeking ? 6.9 : 6.6}
              fill="#2b1a14"
            />
            {/* Warm chestnut-amber lower iris glow */}
            <ellipse cx="78.5" cy="63.6" rx="4.2" ry="2.7" fill="#8c5840" />
            <ellipse cx="98.8" cy="63.6" rx="3.7" ry="2.6" fill="#8c5840" />
            {/* Crisp proportional catchlights */}
            <circle cx="80.7" cy="58.4" r="1.6" fill="#fffdf8" />
            <circle cx="76.1" cy="63.6" r="0.75" fill="#fffdf8" opacity="0.85" />
            <circle cx="101.0" cy="58.4" r="1.6" fill="#fffdf8" />
            <circle cx="96.4" cy="63.6" r="0.75" fill="#fffdf8" opacity="0.85" />
          </g>

          {/* Cute warm peach-terracotta button nose */}
          <ellipse cx="88.5" cy="66.5" rx="2.3" ry="1.7" fill="#e49b7e" />
          <ellipse cx="87.8" cy="65.8" rx="0.8" ry="0.55" fill="#fff8ee" opacity="0.7" />

          {/* Gentle toddler smile, joyful grin when waving, or curious 'wow' mouth when peeking */}
          {isPeeking ? (
            <g>
              <ellipse
                cx="90.8"
                cy="73.2"
                rx="3.6"
                ry="3.2"
                fill="#d97872"
                stroke="#6b4b3e"
                strokeWidth="1.8"
              />
              <rect x="88.9" y="70.2" width="3.8" height="2.2" rx="1" fill="#fffdf7" />
            </g>
          ) : isWaving ? (
            <g>
              <path
                d="M84.5 71.5 H96.5 C96.5 76.5 84.5 76.5 84.5 71.5 Z"
                fill="#e07a74"
                stroke="#6b4b3e"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <rect x="87.4" y="71.6" width="6.2" height="2" rx="0.9" fill="#fffdf7" />
            </g>
          ) : (
            <path
              d="M84.5 72.5 Q90.5 77.5 96.5 72.5"
              stroke="#6b4b3e"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          )}
        </g>
      </g>
    </svg>
  );
}

/**
 * Pictorial SVG floor destination icon for pre-literate 3-4yo children:
 * - 1F: Warm Bakery Croissant & Steaming Cup
 * - 2F: Colorful Toy Brick Blocks & Nigiri Sushi
 */
export function FloorPictogramGraphic({ floor }: { floor: FloorLevel }) {
  if (floor === 1) {
    return (
      <g>
        {/* Golden Bakery Croissant */}
        <path
          d="M-20 8 C-21 -3 -12 -11 -4 -10 C2 -9 5 -3 3 5 C-2 3 -8 3 -14 9 Z"
          fill="#f2b25c"
          stroke="#966122"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M-13 -4 Q-9 1 -9 6 M-6 -7 Q-3 -1 -3 4"
          stroke="#966122"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Warm Cafe Cup & Steam */}
        <path
          d="M5 -3 H20 V6 C20 11 16 14 12.5 14 C9 14 5 11 5 6 Z"
          fill="#fffaf0"
          stroke="#4c7a69"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M20 0 H22.5 C24.5 0 25.5 1.5 25.5 3.5 C25.5 5.5 24.5 7 22.5 7 H20"
          stroke="#4c7a69"
          strokeWidth="1.9"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M10 -7 Q11.5 -11 10 -14 M15.5 -7 Q17 -11 15.5 -14"
          stroke="#9fd8c7"
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }
  return (
    <g>
      {/* Colorful Studded Toy Brick Block */}
      <rect x="-21" y="-12" width="6" height="4" rx="1.5" fill="#f56960" />
      <rect x="-11" y="-12" width="6" height="4" rx="1.5" fill="#f56960" />
      <rect
        x="-24"
        y="-9"
        width="22"
        height="13"
        rx="3"
        fill="#f56960"
        stroke="#92332d"
        strokeWidth="1.8"
      />
      <rect
        x="-18"
        y="3"
        width="20"
        height="10"
        rx="2.6"
        fill="#5aa8e8"
        stroke="#2c6291"
        strokeWidth="1.7"
      />
      {/* Cute Nigiri Sushi on Plate */}
      <ellipse cx="14" cy="11" rx="12" ry="3.4" fill="#f7cf57" />
      <rect
        x="6"
        y="3"
        width="16"
        height="7"
        rx="3.5"
        fill="#ffffff"
        stroke="#b9ad99"
        strokeWidth="1.2"
      />
      <path
        d="M5 5 Q14 -3 23 5 Z"
        fill="#f58b60"
        stroke="#a64f2e"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <rect x="12" y="0" width="4" height="10" rx="1" fill="#32473f" />
    </g>
  );
}

export function FloorPictogramSvg({
  floor,
  className = '',
}: {
  floor: FloorLevel;
  className?: string;
}) {
  return (
    <svg className={className} viewBox="-28 -18 56 36" fill="none" aria-hidden="true">
      <FloorPictogramGraphic floor={floor} />
    </svg>
  );
}

/**
 * Shared sunlit storybook shopping mall atrium backdrop (1200x520).
 * Left: Conveyor-belt sushi restaurant (red-white noren awning & sushi plates).
 * Center: 2F glass sightseeing elevator.
 * Right: Colorful interlocking brick toy shop (colorful studded brick facade & display).
 */
export function MallBackdropSvg({
  floor,
  floorLabel,
  className = '',
}: {
  floor?: FloorLevel;
  floorLabel?: string;
  className?: string;
}) {
  const resolvedFloor: FloorLevel = floor ?? (floorLabel === '1F' ? 1 : 2);
  const isFirstFloor = resolvedFloor === 1;
  return (
    <svg
      className={className}
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mall-sky-dome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isFirstFloor ? '#e3f1ea' : '#d7edf5'} />
          <stop offset="68%" stopColor="#f4f8f4" />
          <stop offset="100%" stopColor="#edf3ee" />
        </linearGradient>
        <linearGradient id="mall-gloss-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isFirstFloor ? '#eceee4' : '#e6efe9'} />
          <stop offset="52%" stopColor={isFirstFloor ? '#e1e8dd' : '#dae8e0'} />
          <stop offset="100%" stopColor={isFirstFloor ? '#d3ded1' : '#cbded4'} />
        </linearGradient>
      </defs>

      {/* Upper Atrium Wall & Curved Glass Skylight / Beams (95cm toddler eye-level horizon at y=224!) */}
      <rect width="1200" height="226" fill="url(#mall-sky-dome)" />
      {isFirstFloor ? (
        <>
          <rect x="0" y="0" width="1200" height="28" fill="#dfe9e1" />
          <line x1="0" y1="28" x2="1200" y2="28" stroke="#c3d4c7" strokeWidth="2.5" />
          {[220, 420, 780, 980].map((x) => (
            <g key={x}>
              <line x1={x} y1="28" x2={x} y2="54" stroke="#9db6b0" strokeWidth="2" />
              <path
                d={`M${x - 14} 58 H${x + 14} L${x + 10} 48 H${x - 10} Z`}
                fill="#ffe9a6"
                stroke="#cfa653"
                strokeWidth="2"
              />
              <ellipse cx={x} cy="62" rx="18" ry="8" fill="#fff4c4" opacity="0.28" />
            </g>
          ))}
        </>
      ) : (
        <>
          <path d="M-20 0 Q600 94 1220 0" fill="none" stroke="#c0dce5" strokeWidth="5" />
          <path d="M160 0 Q600 58 1040 0" fill="none" stroke="#d1e6ec" strokeWidth="3" />
          {[290, 445, 755, 910].map((x) => (
            <g key={x}>
              <line x1={x} y1="0" x2={x} y2="50" stroke="#9db6b0" strokeWidth="2.2" />
              <circle cx={x} cy="58" r="10.5" fill="#fff4c4" stroke="#d9b664" strokeWidth="2.2" />
              <circle cx={x} cy="58" r="20" fill="#fff4c4" opacity="0.22" />
            </g>
          ))}
        </>
      )}

      {/* Upper Architecture shifted up -22px so shops, elevator & ficus pots sit flush on the y=224 toddler horizon! */}
      <g transform="translate(0 -22)">
        {/* LEFT STOREFRONT: 1F Warm Bakery Cafe vs 2F Conveyor-Belt Sushi Restaurant */}
        {isFirstFloor ? (
          <g>
            <rect
              x="34"
              y="78"
              width="342"
              height="168"
              rx="14"
              fill="#faf4e8"
              stroke="#8da694"
              strokeWidth="3"
            />
            <rect x="34" y="78" width="342" height="32" rx="10" fill="#78b39a" />
            {/* Bakery awning scallops */}
            {[50, 100, 150, 200, 250, 300].map((x, idx) => (
              <path
                key={x}
                d={`M${x} 110 H${x + 44} V124 Q${x + 22} 131 ${x} 124 Z`}
                fill={idx % 2 === 0 ? '#97cbb4' : '#fff8eb'}
                stroke="#679782"
                strokeWidth="1.4"
              />
            ))}
            <rect x="148" y="83" width="114" height="22" rx="8" fill="#fffaf0" />
            {/* Little croissant & cup icon on bakery signboard */}
            <path d="M174 97 Q184 87 194 97 Q184 99 174 97 Z" fill="#e6a95c" />
            <rect x="214" y="89" width="14" height="11" rx="3" fill="#89b8a3" />
            <circle cx="230" cy="94" r="3" stroke="#89b8a3" strokeWidth="1.8" />

            {/* Warm glass bakery window */}
            <rect
              x="56"
              y="134"
              width="298"
              height="98"
              rx="8"
              fill="#fff8ec"
              stroke="#a7b7a8"
              strokeWidth="2.4"
            />
            {/* Pastry display counter */}
            <rect
              x="68"
              y="186"
              width="160"
              height="36"
              rx="6"
              fill="#e5c79e"
              stroke="#a58258"
              strokeWidth="1.8"
            />
            <rect
              x="76"
              y="160"
              width="144"
              height="26"
              rx="5"
              fill="#e8f5f6"
              stroke="#9ec0c4"
              strokeWidth="1.6"
            />
            {/* Croissants & strawberry shortcake */}
            <ellipse cx="108" cy="179" rx="14" ry="7" fill="#e8a85a" />
            <ellipse cx="148" cy="179" rx="13" ry="7" fill="#f3c674" />
            <rect
              x="178"
              y="170"
              width="22"
              height="14"
              rx="4"
              fill="#fff3e6"
              stroke="#d9a68b"
              strokeWidth="1.4"
            />
            <circle cx="189" cy="168" r="4" fill="#ea696e" />
            {/* Cozy cafe round table + 2 chairs */}
            <rect x="284" y="194" width="6" height="30" rx="2" fill="#9e7b56" />
            <ellipse
              cx="287"
              cy="194"
              rx="28"
              ry="6"
              fill="#dfb98d"
              stroke="#9e7b56"
              strokeWidth="1.6"
            />
            <circle cx="277" cy="186" r="5" fill="#fffdf6" stroke="#85a898" strokeWidth="1.5" />
            <circle cx="298" cy="186" r="5" fill="#fffdf6" stroke="#85a898" strokeWidth="1.5" />
          </g>
        ) : (
          <g>
            {/* Warm Japanese wood storefront frame */}
            <rect
              x="34"
              y="78"
              width="342"
              height="168"
              rx="14"
              fill="#fbf5e8"
              stroke="#9d7b5c"
              strokeWidth="3"
            />
            {/* Red-and-cream Japanese signboard header */}
            <rect x="34" y="78" width="342" height="32" rx="10" fill="#d9534f" />
            {/* Cute sushi & fish icon plaque in center of signboard */}
            <rect x="148" y="83" width="114" height="22" rx="8" fill="#fff9ee" />
            <ellipse
              cx="182"
              cy="95"
              rx="12"
              ry="5.5"
              fill="#ffffff"
              stroke="#d1c2ac"
              strokeWidth="1.2"
            />
            <path d="M172 93 Q182 86 192 93 Z" fill="#f3865c" />
            <ellipse
              cx="222"
              cy="95"
              rx="11"
              ry="5.5"
              fill="#ffffff"
              stroke="#d1c2ac"
              strokeWidth="1.2"
            />
            <rect x="214" y="88" width="16" height="6" rx="2" fill="#f6d15b" />
            <rect x="220" y="88" width="4" height="7" fill="#3a4c44" />

            {/* Classic Japanese noren curtain flaps */}
            {[52, 102, 152, 202, 252, 302].map((x, idx) => (
              <path
                key={x}
                d={`M${x} 110 H${x + 42} V130 Q${x + 21} 135 ${x} 130 Z`}
                fill={idx % 2 === 0 ? '#e3645b' : '#fff7ea'}
                stroke="#b5594f"
                strokeWidth="1.5"
              />
            ))}

            {/* Large glass dining window showing conveyor belt + colorful sushi plates */}
            <rect
              x="56"
              y="138"
              width="298"
              height="92"
              rx="8"
              fill="#eef6f4"
              stroke="#b39a7d"
              strokeWidth="2.4"
            />
            {/* Warm wooden counter & conveyor track */}
            <rect
              x="64"
              y="196"
              width="282"
              height="14"
              rx="5"
              fill="#d8b58a"
              stroke="#9e7b54"
              strokeWidth="1.8"
            />
            <line
              x1="72"
              y1="203"
              x2="338"
              y2="203"
              stroke="#fff2db"
              strokeWidth="2.2"
              strokeDasharray="10 8"
            />
            {/* Plate 1: Salmon nigiri on red plate */}
            <g transform="translate(108 192)">
              <ellipse cx="0" cy="3" rx="20" ry="5" fill="#e66b63" />
              <rect x="-12" y="-7" width="24" height="9" rx="4.5" fill="#ffffff" />
              <path d="M-13 -4 Q0 -13 13 -4 Z" fill="#f5895e" />
            </g>
            {/* Plate 2: Tamago sushi on yellow plate */}
            <g transform="translate(178 192)">
              <ellipse cx="0" cy="3" rx="20" ry="5" fill="#f5c953" />
              <rect x="-11" y="-8" width="22" height="10" rx="3" fill="#ffe173" />
              <rect x="-3" y="-8" width="6" height="11" fill="#3b4d44" />
            </g>
            {/* Plate 3: Shrimp / tuna sushi on sky-blue plate */}
            <g transform="translate(248 192)">
              <ellipse cx="0" cy="3" rx="20" ry="5" fill="#70bcd1" />
              <rect x="-11" y="-7" width="22" height="9" rx="4" fill="#ffffff" />
              <path d="M-12 -3 Q0 -12 12 -3 Z" fill="#eb6e76" />
            </g>
            {/* Green matcha tea cup */}
            <g transform="translate(310 189)">
              <rect
                x="-9"
                y="-9"
                width="18"
                height="17"
                rx="4"
                fill="#9bc797"
                stroke="#597d56"
                strokeWidth="1.6"
              />
              <ellipse cx="0" cy="-9" rx="9" ry="3" fill="#7cad78" />
            </g>
          </g>
        )}

        {/* CENTER: Sightseeing Elevator Doors (1F or 2F) */}
        <g>
          <rect
            x="488"
            y="70"
            width="224"
            height="178"
            rx="16"
            fill="#dcebf0"
            stroke="#6f919c"
            strokeWidth="3.5"
          />
          <rect x="544" y="80" width="112" height="32" rx="9" fill="#273a36" />
          <text
            x="568"
            y="103"
            textAnchor="middle"
            fill="#8ef4e4"
            fontSize="20"
            fontWeight="800"
            fontFamily="ui-rounded, 'SF Pro Rounded', 'Quicksand', 'PingFang SC', system-ui, sans-serif"
          >
            {resolvedFloor}
          </text>
          <g transform="translate(616 96) scale(0.76)">
            <FloorPictogramGraphic floor={resolvedFloor} />
          </g>
          <rect
            x="506"
            y="118"
            width="91"
            height="128"
            rx="4"
            fill="#eef7f9"
            stroke="#85a6b0"
            strokeWidth="2.4"
          />
          <rect
            x="603"
            y="118"
            width="91"
            height="128"
            rx="4"
            fill="#eef7f9"
            stroke="#85a6b0"
            strokeWidth="2.4"
          />
          <path
            d="M522 134 L574 186"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M620 134 L672 186"
            stroke="#ffffff"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.65"
          />
          <rect
            x="722"
            y="168"
            width="18"
            height="36"
            rx="6"
            fill="#f4f3ea"
            stroke="#7d958e"
            strokeWidth="2"
          />
          <circle cx="731" cy="180" r="3.4" fill={isFirstFloor ? '#c3d2cb' : '#63cbb3'} />
          <circle cx="731" cy="193" r="3.4" fill={isFirstFloor ? '#63cbb3' : '#c3d2cb'} />
        </g>

        {/* RIGHT STOREFRONT: 1F Sunny Glass Lobby Entrance & Flowers vs 2F Colorful Brick Toy Shop */}
        {isFirstFloor ? (
          <g>
            <rect
              x="824"
              y="78"
              width="342"
              height="168"
              rx="14"
              fill="#f2f8f5"
              stroke="#7ca6b2"
              strokeWidth="3"
            />
            <rect x="824" y="78" width="342" height="30" rx="10" fill="#77b1bf" />
            {/* Sunny outdoor garden glimpsed through tall glass entrance doors */}
            <rect
              x="848"
              y="116"
              width="210"
              height="128"
              rx="8"
              fill="#d9eff7"
              stroke="#8cb4c0"
              strokeWidth="2.4"
            />
            <circle cx="905" cy="144" r="14" fill="#ffe485" />
            <ellipse cx="952" cy="222" rx="95" ry="22" fill="#a8d59b" />
            <circle cx="912" cy="196" r="22" fill="#89be7f" />
            <circle cx="998" cy="192" r="24" fill="#7cb273" />
            <line x1="953" y1="116" x2="953" y2="244" stroke="#8cb4c0" strokeWidth="2.6" />
            <path
              d="M876 138 L924 192"
              stroke="#ffffff"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M976 138 L1024 192"
              stroke="#ffffff"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.55"
            />
            {/* Lobby welcome flower stand + information kiosk */}
            <rect
              x="1076"
              y="164"
              width="68"
              height="80"
              rx="10"
              fill="#f9efe0"
              stroke="#a68a6a"
              strokeWidth="2.2"
            />
            <rect x="1086" y="176" width="48" height="24" rx="5" fill="#74b9a9" />
            <circle cx="1098" cy="154" r="10" fill="#f59b99" />
            <circle cx="1114" cy="150" r="11" fill="#ffd970" />
            <circle cx="1128" cy="155" r="9" fill="#9ad1a3" />
          </g>
        ) : (
          <g>
            <rect
              x="824"
              y="78"
              width="342"
              height="168"
              rx="14"
              fill="#fffdf4"
              stroke="#d6a738"
              strokeWidth="3"
            />
            {/* Cheerful yellow-and-red brick storefront header */}
            <rect x="824" y="78" width="342" height="36" rx="10" fill="#f7cf48" />
            {/* Colorful studded brick blocks along header */}
            {[
              { x: 844, fill: '#e65b53' },
              { x: 904, fill: '#4e9be0' },
              { x: 964, fill: '#57b875' },
              { x: 1024, fill: '#e65b53' },
              { x: 1084, fill: '#4e9be0' },
            ].map((b) => (
              <g key={b.x}>
                <rect x={b.x + 8} y="82" width="10" height="5" rx="2" fill={b.fill} />
                <rect x={b.x + 28} y="82" width="10" height="5" rx="2" fill={b.fill} />
                <rect
                  x={b.x}
                  y="86"
                  width="46"
                  height="22"
                  rx="4"
                  fill={b.fill}
                  stroke="#ffffff99"
                  strokeWidth="1.4"
                />
              </g>
            ))}

            {/* Bright toy display window */}
            <rect
              x="846"
              y="126"
              width="298"
              height="104"
              rx="8"
              fill="#eef7f9"
              stroke="#8fb2bd"
              strokeWidth="2.4"
            />
            {/* Left display: colorful brick castle tower */}
            <g transform="translate(874 152)">
              <rect x="6" y="42" width="54" height="26" rx="3" fill="#4e9be0" />
              <rect x="14" y="20" width="38" height="22" rx="3" fill="#f7cf48" />
              <rect x="22" y="4" width="22" height="16" rx="3" fill="#e65b53" />
              <rect x="26" y="0" width="6" height="4" rx="1.5" fill="#e65b53" />
              <rect x="35" y="0" width="6" height="4" rx="1.5" fill="#e65b53" />
            </g>
            {/* Center display: brick toy car */}
            <g transform="translate(972 184)">
              <rect x="0" y="14" width="56" height="18" rx="4" fill="#e65b53" />
              <rect x="12" y="2" width="30" height="14" rx="3" fill="#f7cf48" />
              <circle cx="14" cy="34" r="6" fill="#3a4c45" />
              <circle cx="42" cy="34" r="6" fill="#3a4c45" />
            </g>
            {/* Right display: brick wall shelves */}
            <g transform="translate(1056 144)">
              <rect x="0" y="0" width="64" height="18" rx="3" fill="#57b875" />
              <rect x="8" y="22" width="52" height="18" rx="3" fill="#f59a47" />
              <rect x="2" y="44" width="60" height="18" rx="3" fill="#4e9be0" />
              <rect x="12" y="66" width="44" height="12" rx="3" fill="#e65b53" />
            </g>
          </g>
        )}

        {/* Indoor Potted Ficus Trees */}
        {[426, 774].map((cx) => (
          <g key={cx}>
            <path
              d={`M${cx - 18} 214 H${cx + 18} L${cx + 13} 246 H${cx - 13} Z`}
              fill="#e3be9c"
              stroke="#85654c"
              strokeWidth="2.4"
            />
            <circle cx={cx} cy="186" r="24" fill="#9ec595" stroke="#557750" strokeWidth="2.6" />
            <circle
              cx={cx - 14}
              cy="198"
              r="15"
              fill="#b2d4a7"
              stroke="#557750"
              strokeWidth="2.4"
            />
            <circle
              cx={cx + 15}
              cy="196"
              r="16"
              fill="#8eb986"
              stroke="#557750"
              strokeWidth="2.4"
            />
          </g>
        ))}
      </g>

      {/* Polished 2.5D Perspective Mall Floor + 95cm Toddler Eye-Level Horizon */}
      <rect y="224" width="1200" height="296" fill="url(#mall-gloss-floor)" />
      <line x1="0" y1="225" x2="1200" y2="225" stroke="#a6bfb3" strokeWidth="3.5" />

      {[276, 342, 424].map((y) => (
        <line key={y} x1="0" y1={y} x2="1200" y2={y} stroke="#c1d5ca" strokeWidth="1.6" />
      ))}
      {[-140, 110, 355, 600, 845, 1090, 1340].map((bx, i) => {
        const tx = 140 + i * 153;
        return (
          <line key={bx} x1={tx} y1="225" x2={bx} y2="520" stroke="#c3d7cc" strokeWidth="1.5" />
        );
      })}

      {/* Warm slanted skylight sunbeams matching Forest Picnic atmosphere */}
      <polygon points="220,0 410,0 590,460 320,460" fill="#fff9db" opacity="0.16" />
      <polygon points="730,0 910,0 1050,450 810,450" fill="#fff9db" opacity="0.14" />
      <ellipse cx="600" cy="378" rx="460" ry="56" fill="#ffffff" opacity="0.34" />
    </svg>
  );
}

/**
 * Warm storybook Mall Service Alcove backdrop for Workstation & Maintenance stages
 * (matches the cozy indoor room + slanted window sunbeam aesthetic of Forest Picnic).
 */
export function WorkstationRoomBackdrop({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ws-wall-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eff6f4" />
          <stop offset="100%" stopColor="#e4eee7" />
        </linearGradient>
        <linearGradient id="ws-floor-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e6efe8" />
          <stop offset="100%" stopColor="#cfe0d5" />
        </linearGradient>
        <linearGradient id="ws-sunbeam-grad" x1="0.7" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#fff7cf" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#fff7cf" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Cozy wall & wainscoting (baseboard at y=282 so the sunlit tiled floor generously grounds the service bay!) */}
      <rect width="1200" height="284" fill="url(#ws-wall-grad)" />
      <rect y="196" width="1200" height="88" fill="#f7f2e5" />
      <line x1="0" y1="196" x2="1200" y2="196" stroke="#d5cab4" strokeWidth="4" />
      {[80, 220, 360, 1020, 1140].map((x) => (
        <rect
          key={x}
          x={x}
          y="210"
          width="96"
          height="60"
          rx="6"
          fill="#fbf7ec"
          stroke="#e2d7c2"
          strokeWidth="2"
        />
      ))}

      {/* Tall Sunny Arched Window showing sky & mall courtyard greenery */}
      <g>
        <path
          d="M780 212 V104 C780 52 840 22 910 22 C980 22 1040 52 1040 104 V212 Z"
          fill="#d7eef7"
          stroke="#b8ab92"
          strokeWidth="6"
        />
        <circle cx="972" cy="80" r="24" fill="#fff2ad" />
        <circle cx="972" cy="80" r="36" fill="#fff2ad" opacity="0.26" />
        <ellipse cx="860" cy="190" rx="70" ry="26" fill="#a8d19b" />
        <circle cx="842" cy="164" r="25" fill="#89be7f" />
        <circle cx="910" cy="172" r="21" fill="#9bc98f" />
        <line x1="910" y1="22" x2="910" y2="212" stroke="#b8ab92" strokeWidth="4" />
        <line x1="780" y1="128" x2="1040" y2="128" stroke="#b8ab92" strokeWidth="4" />
      </g>

      {/* Left Cozy Wall Shelf & Pegboard */}
      <g>
        <rect
          x="110"
          y="88"
          width="176"
          height="16"
          rx="6"
          fill="#dfb88c"
          stroke="#a68158"
          strokeWidth="2.4"
        />
        <rect
          x="132"
          y="56"
          width="32"
          height="32"
          rx="8"
          fill="#8fd6cb"
          stroke="#539187"
          strokeWidth="2"
        />
        <rect
          x="176"
          y="64"
          width="26"
          height="24"
          rx="6"
          fill="#f7cf6c"
          stroke="#a88435"
          strokeWidth="2"
        />
        <circle cx="242" cy="70" r="18" fill="#98c491" stroke="#577d53" strokeWidth="2" />
        <path d="M226 78 H258 L254 88 H230 Z" fill="#d9a87e" />
      </g>

      {/* Tiled floor & soft sunbeam with subtle perspective tile seams */}
      <rect y="282" width="1200" height="238" fill="url(#ws-floor-grad)" />
      <line x1="0" y1="283" x2="1200" y2="283" stroke="#b3c9bd" strokeWidth="3.5" />
      <line x1="0" y1="356" x2="1200" y2="356" stroke="#bfd3c7" strokeWidth="1.8" opacity="0.55" />
      <line x1="0" y1="438" x2="1200" y2="438" stroke="#b8cec1" strokeWidth="2" opacity="0.55" />
      <line x1="360" y1="283" x2="230" y2="520" stroke="#bdd1c5" strokeWidth="1.8" opacity="0.5" />
      <line x1="600" y1="283" x2="600" y2="520" stroke="#bdd1c5" strokeWidth="1.8" opacity="0.5" />
      <line x1="840" y1="283" x2="970" y2="520" stroke="#bdd1c5" strokeWidth="1.8" opacity="0.5" />
      <polygon points="780,128 1040,128 820,490 420,490" fill="url(#ws-sunbeam-grad)" />

      {/* Warm Potted Plant beside Workstation */}
      <g transform="translate(196 232)">
        <path d="M-22 36 H22 L16 74 H-16 Z" fill="#dda87e" stroke="#8a6042" strokeWidth="2.4" />
        <circle cx="0" cy="4" r="32" fill="#8ec087" stroke="#4f784a" strokeWidth="2.2" />
        <circle cx="-22" cy="18" r="20" fill="#a5d19d" stroke="#4f784a" strokeWidth="2" />
        <circle cx="22" cy="16" r="22" fill="#7cb175" stroke="#4f784a" strokeWidth="2" />
      </g>
    </svg>
  );
}

export function FloorDustArt({ kind }: { kind: DustSpotKind }) {
  if (kind === 'leaf') {
    return (
      <svg viewBox="0 0 36 26" fill="none" aria-hidden="true">
        <path
          d="M4 18 Q16 3 31 8 Q24 23 4 18 Z"
          fill="#99c67f"
          stroke="#5f864c"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M7 17 Q18 13 27 10" stroke="#5f864c" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'spill' || kind === 'water') {
    return (
      <svg viewBox="0 0 38 24" fill="none" aria-hidden="true">
        <ellipse cx="18" cy="13" rx="14" ry="7" fill="#7fd0ee" opacity="0.78" />
        <ellipse cx="27" cy="8" rx="5" ry="3.2" fill="#b4ecff" opacity="0.88" />
        <ellipse cx="13" cy="11" rx="4" ry="1.8" fill="#ffffff" opacity="0.72" />
      </svg>
    );
  }
  if (kind === 'petal') {
    return (
      <svg viewBox="0 0 38 26" fill="none" aria-hidden="true">
        <rect
          x="5"
          y="10"
          width="8"
          height="6"
          rx="2"
          transform="rotate(-18 9 13)"
          fill="#f27d7a"
          stroke="#98413e"
          strokeWidth="1.3"
        />
        <rect
          x="16"
          y="7"
          width="8"
          height="6"
          rx="2"
          transform="rotate(14 20 10)"
          fill="#f7cf54"
          stroke="#987424"
          strokeWidth="1.3"
        />
        <circle cx="29" cy="16" r="3.4" fill="#67b8e6" stroke="#366c8e" strokeWidth="1.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="14" r="4.2" fill="#dfb374" stroke="#8f6b3a" strokeWidth="1.4" />
      <circle cx="22" cy="11" r="3.4" fill="#e8c387" stroke="#8f6b3a" strokeWidth="1.3" />
      <circle cx="26" cy="17" r="2.6" fill="#d7a765" />
    </svg>
  );
}

export function PuduRobotArt({
  model,
  expression = 'happy',
  brushAngle = 0,
  mode = 'cruising',
  waterLevel = 0.85,
  lightIndex = 0,
  showRadar = false,
  facing = 1,
  estopPressed = false,
  paused = false,
  lookX = 0,
  lookY = 0,
  className = '',
}: {
  model: RobotModel;
  expression?: RobotExpression;
  brushAngle?: number;
  mode?: RobotCruiseMode;
  waterLevel?: number;
  lightIndex?: LightIndex;
  showRadar?: boolean;
  facing?: number;
  estopPressed?: boolean;
  paused?: boolean;
  lookX?: number;
  lookY?: number;
  className?: string;
}) {
  const palette = ROBOT_LIGHT_SWATCHES[lightIndex] ?? ROBOT_LIGHT_SWATCHES[0]!;
  const isYielding = mode === 'braking' || mode === 'warning';
  const isStopped = paused || mode === 'paused' || estopPressed;
  const stripColor = estopPressed
    ? '#f04d42'
    : isStopped
      ? '#42c29e'
      : isYielding
        ? '#ffb830'
        : palette.hex;
  const stripGlow = estopPressed
    ? '#ff9a92'
    : isStopped
      ? '#9bebd4'
      : isYielding
        ? '#ffe396'
        : palette.glow;
  const clampedWater = Math.max(0.05, Math.min(1, waterLevel));

  return (
    <svg className={className} viewBox="0 0 220 220" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="robot-shell-plush" cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="62%" stopColor="#f4f7f2" />
          <stop offset="100%" stopColor="#dce6df" />
        </radialGradient>
        <linearGradient id="robot-bumper-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4c6057" />
          <stop offset="100%" stopColor="#31413a" />
        </linearGradient>
        <linearGradient id="robot-screen-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#20322e" />
          <stop offset="100%" stopColor="#2f4540" />
        </linearGradient>
        <radialGradient id="robot-estop-dome" cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#ff958c" />
          <stop offset="62%" stopColor="#f04e42" />
          <stop offset="100%" stopColor="#c42e25" />
        </radialGradient>
        <radialGradient id="robot-floor-ambient" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={stripGlow} stopOpacity="0.46" />
          <stop offset="100%" stopColor={stripGlow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g>
        {showRadar && !isStopped && (
          <path
            d={`M${110 + 48 * facing} 184 L${110 + 108 * facing} 164 L${110 + 108 * facing} 206 Z`}
            fill={isYielding ? '#ffbd45' : '#6de0ce'}
            opacity={isYielding ? 0.42 : 0.24}
          />
        )}

        {/* Ambient LED floor glow + soft plush ground contact shadow */}
        <ellipse
          cx="110"
          cy="196"
          rx={model === 'mt1' ? 86 : 72}
          ry="18"
          fill="url(#robot-floor-ambient)"
        />
        <ellipse cx="110" cy="196" rx={model === 'mt1' ? 76 : 62} ry="13" fill="#2c443722" />

        {model === 'mt1' ? (
          <>
            <SpinningBrush cx={46} cy={178} angle={brushAngle} radius={21} />
            <SpinningBrush cx={174} cy={178} angle={-brushAngle} radius={21} />
          </>
        ) : (
          <SpinningBrush cx={110 + 42 * facing} cy={180} angle={brushAngle} radius={18} />
        )}

        <rect
          x={model === 'mt1' ? 40 : 62}
          y={model === 'mt1' ? 164 : 162}
          width={model === 'mt1' ? 140 : 96}
          height="22"
          rx="10"
          fill="url(#robot-bumper-grad)"
          stroke="#27352f88"
          strokeWidth="2.2"
        />
        {model === 'cc1' && <rect x="74" y="176" width="72" height="9" rx="4.5" fill="#70a398" />}

        {model === 'mt1' ? (
          <>
            {/* MT1 小度: Low-profile wide industrial sweeper with soft plush shading */}
            <rect
              x="32"
              y="72"
              width="156"
              height="98"
              rx="26"
              fill="url(#robot-shell-plush)"
              stroke="#4a615688"
              strokeWidth="2.2"
            />
            <path
              d="M46 78 Q110 64 174 78 L168 94 Q110 86 52 94 Z"
              fill="#e3ebe5"
              stroke="#5b726766"
              strokeWidth="1.8"
            />
            <rect x="44" y="138" width="132" height="16" rx="8" fill="#e2e8e2" />
          </>
        ) : (
          <>
            {/* CC1 小普: Taller upright streamlined 4-in-1 scrubber-dryer with dual water tank windows */}
            <path
              d="M66 44 C66 30 154 30 154 44 L158 158 C158 168 148 172 110 172 C72 172 62 168 62 158 Z"
              fill="url(#robot-shell-plush)"
              stroke="#4a615688"
              strokeWidth="2.2"
            />
            <rect
              x={101 + 32 * facing}
              y="108"
              width="18"
              height="44"
              rx="7"
              fill="#e4f5f4"
              stroke="#6a8d86aa"
              strokeWidth="1.9"
            />
            <rect
              x={103 + 32 * facing}
              y={150 - 38 * clampedWater}
              width="14"
              height={38 * clampedWater}
              rx="5"
              fill="#6cd4cb"
            />
            <ellipse
              cx={110 + 32 * facing}
              cy={150 - 38 * clampedWater}
              rx="6.5"
              ry="1.8"
              fill="#bff7f1"
              opacity="0.8"
            />
          </>
        )}

        <rect
          x={model === 'mt1' ? 35 : 64}
          y={model === 'mt1' ? 124 : 112}
          width={model === 'mt1' ? 150 : 92}
          height="10"
          rx="5"
          fill={stripGlow}
          stroke={stripColor}
          strokeWidth="1.8"
        />

        <rect
          x={model === 'mt1' ? 62 : 73}
          y={model === 'mt1' ? 84 : 58}
          width={model === 'mt1' ? 96 : 74}
          height={model === 'mt1' ? 36 : 44}
          rx="14"
          fill="url(#robot-screen-grad)"
          stroke="#465c52aa"
          strokeWidth="2.2"
        />
        {/* Subtle curved glass reflection on screen bezel */}
        <path
          d={model === 'mt1' ? 'M72 90 Q110 86 148 90' : 'M82 64 Q110 60 138 64'}
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.16"
        />
        <RobotFace
          expression={expression}
          cx={110 + 3 * facing}
          cy={model === 'mt1' ? 102 : 79}
          scale={model === 'mt1' ? 0.88 : 0.9}
          lookX={lookX}
          lookY={lookY}
        />

        <rect
          x="90"
          y={model === 'mt1' ? 54 : 25}
          width="40"
          height="15"
          rx="7"
          fill="#354842"
          stroke="#25342f99"
          strokeWidth="2"
        />
        {model === 'mt1' ? (
          <>
            <circle cx="102" cy="61.5" r="3.2" fill={stripGlow} />
            <circle cx="118" cy="61.5" r="3.2" fill={stripGlow} />
          </>
        ) : (
          <rect x="96" y="30" width="28" height="5" rx="2.5" fill={stripGlow} />
        )}

        {/* Big red slap switch on the belly, drawn straight-on (top-down) as concentric circles */}
        <g transform="translate(110 146)">
          <circle cx="0" cy="0" r="15.5" fill="#ffdf6b" stroke="#6c531b88" strokeWidth="1.9" />
          <circle
            cx="0"
            cy="0"
            r={estopPressed ? 10 : 12}
            fill="url(#robot-estop-dome)"
            stroke="#7d221c99"
            strokeWidth="2"
          />
          <ellipse
            cx="-4"
            cy="-4.5"
            rx="4.2"
            ry="2.8"
            fill="#ffc4be"
            opacity={estopPressed ? 0.4 : 0.78}
          />
        </g>
      </g>
    </svg>
  );
}

export function WorkstationArt({
  charging = false,
  activeTask = null,
  cleanTankLevel = 0.72,
  dirtyTankLevel = 0.25,
  batteryBars = charging ? 4 : 2,
  lightIndex = 0,
  model = 'cc1',
  wideStage = false,
  className = '',
}: {
  charging?: boolean;
  activeTask?: 'drain' | 'refill' | 'charge' | null;
  cleanTankLevel?: number;
  dirtyTankLevel?: number;
  batteryBars?: number;
  lightIndex?: LightIndex;
  model?: RobotModel;
  /** When true, renders the full 560x360 calibrated stage dock + coupling hose matching the Rive `Workstation` artboard. */
  wideStage?: boolean;
  className?: string;
}) {
  const palette = ROBOT_LIGHT_SWATCHES[lightIndex] ?? ROBOT_LIGHT_SWATCHES[0]!;
  if (wideStage) {
    const cleanH = Math.max(6, Math.min(76, Math.round(76 * cleanTankLevel)));
    const dirtyH = Math.max(6, Math.min(76, Math.round(76 * dirtyTankLevel)));
    const hosePath = model === 'mt1' ? 'M226 232 Q335 290 444 263' : 'M226 232 Q345 278 464 240';
    const nozzleX = model === 'mt1' ? 444 : 464;
    const nozzleY = model === 'mt1' ? 263 : 240;
    const showHose = activeTask === 'drain' || activeTask === 'refill';
    return (
      <svg className={className} viewBox="0 0 560 360" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="ws-shell-ceramic" cx="35%" cy="26%" r="74%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="62%" stopColor="#f2f7f3" />
            <stop offset="100%" stopColor="#d8e4dd" />
          </radialGradient>
          <linearGradient id="ws-dock-plat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e3ece6" />
            <stop offset="100%" stopColor="#c6d6cd" />
          </linearGradient>
        </defs>
        <ellipse cx="254" cy="331" rx="212" ry="12" fill="#263c302e" />
        <path
          d="M66 310 H438 L454 328 H52 Z"
          fill="url(#ws-dock-plat)"
          stroke="#49605599"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {charging && <ellipse cx="348" cy="322" rx="98" ry="16" fill="#72f2a855" />}
        <rect
          x="301"
          y="316.5"
          width="38"
          height="7"
          rx="3.5"
          fill={charging ? '#6fe69d' : '#9ab2a6'}
        />
        <rect
          x="357"
          y="316.5"
          width="38"
          height="7"
          rx="3.5"
          fill={charging ? '#6fe69d' : '#9ab2a6'}
        />

        {/* Plush-Ceramic Station Tower centered at x=148 */}
        <rect
          x="72"
          y="80"
          width="152"
          height="238"
          rx="32"
          fill="url(#ws-shell-ceramic)"
          stroke="#465d528c"
          strokeWidth="2.8"
        />
        <rect
          x="114"
          y="79"
          width="68"
          height="10"
          rx="5"
          fill={charging ? '#58df8b' : palette.hex}
          stroke="#2c5e5488"
          strokeWidth="1.6"
        />
        <rect
          x="218"
          y="218"
          width="14"
          height="28"
          rx="5"
          fill="#475d54"
          stroke="#26363088"
          strokeWidth="2"
        />

        {/* Top Dark Glass Screen */}
        <rect
          x="91"
          y="104"
          width="114"
          height="64"
          rx="18"
          fill="#243834"
          stroke={charging ? '#67e097' : '#486157aa'}
          strokeWidth="2.6"
        />
        {[0, 1, 2, 3].map((idx) => {
          const h = 14 + idx * 5;
          return (
            <rect
              key={idx}
              x={104.5 + idx * 16}
              y={152 - h}
              width="11"
              height={h}
              rx="3.5"
              fill={idx < batteryBars ? '#74eba0' : '#384f48'}
            />
          );
        })}
        <path
          d="M185 120 L173 137 H181 L178 152 L191 134 H183 Z"
          fill="#82f7b2"
          stroke="#2e8a55"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Left Clean Water Tank */}
        <rect
          x="94"
          y="190"
          width="48"
          height="88"
          rx="14"
          fill="#dff5f3"
          stroke={activeTask === 'refill' ? '#49cfbf' : '#56877faa'}
          strokeWidth="2.6"
        />
        <rect x="98" y={273 - cleanH} width="40" height={cleanH} rx="10" fill="#5cd9cd" />
        <ellipse
          cx="118"
          cy={273 - cleanH}
          rx="18"
          ry="3.2"
          fill="#cbfbf6"
          opacity={cleanTankLevel > 0.08 ? 0.85 : 0}
        />

        {/* Right Dirty Sewage Tank */}
        <rect
          x="154"
          y="190"
          width="48"
          height="88"
          rx="14"
          fill="#eceee8"
          stroke={activeTask === 'drain' ? '#c59e68' : '#738278aa'}
          strokeWidth="2.6"
        />
        <rect x="158" y={273 - dirtyH} width="40" height={dirtyH} rx="10" fill="#9d8b70" />

        {/* Calibrated Coupling Hose */}
        {showHose && (
          <g>
            <path d={hosePath} stroke="#48645a66" strokeWidth="17" strokeLinecap="round" />
            <path d={hosePath} stroke="#eaf5f2bb" strokeWidth="13" strokeLinecap="round" />
            <path
              d={hosePath}
              stroke={activeTask === 'drain' ? '#a88d68cc' : '#4ed8cbcc'}
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d={hosePath}
              stroke={activeTask === 'drain' ? '#e3c596' : '#d4fff9'}
              strokeWidth="6.5"
              strokeDasharray="14 16"
              strokeLinecap="round"
            />
            <rect x={nozzleX - 15} y={nozzleY - 11} width="14" height="22" rx="5" fill="#465d54" />
            <ellipse
              cx={nozzleX}
              cy={nozzleY}
              rx="6"
              ry="9"
              fill="#7ef5e6"
              stroke="#2e7e73"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    );
  }

  const cleanH = Math.max(4, Math.min(44, Math.round(44 * cleanTankLevel)));
  const dirtyH = Math.max(4, Math.min(44, Math.round(44 * dirtyTankLevel)));
  return (
    <svg className={className} viewBox="0 0 200 220" fill="none" aria-hidden="true">
      <ellipse cx="100" cy="198" rx="76" ry="14" fill="#2e45371c" />
      <path
        d="M30 184 L170 184 L182 198 L18 198 Z"
        fill={charging ? '#d2ecdc' : '#d8e2dc'}
        stroke={charging ? '#3e7f5a' : '#51685d'}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Glowing charging dock contact strip */}
      <rect
        x="132"
        y="187"
        width="34"
        height="7"
        rx="3.5"
        fill={charging ? '#69df93' : '#9ab2a6'}
      />
      <rect
        x="48"
        y="36"
        width="104"
        height="150"
        rx="20"
        fill="#eef3ee"
        stroke="#4b6156"
        strokeWidth="3.2"
      />
      {/* Top status screen: battery bars + lightning bolt */}
      <rect
        x="62"
        y="50"
        width="76"
        height="48"
        rx="12"
        fill="#2c3e39"
        stroke={activeTask === 'charge' ? '#67e097' : '#475c53'}
        strokeWidth="2.4"
      />
      {/* 4-bar battery indicator */}
      {[0, 1, 2, 3].map((idx) => (
        <rect
          key={idx}
          x={70 + idx * 11}
          y={74 - idx * 2}
          width="8"
          height={12 + idx * 2}
          rx="2.5"
          fill={idx < batteryBars ? (charging ? '#74eba0' : palette.glow) : '#425953'}
        />
      ))}
      <path
        d="M123 58 L115 71 H121 L118 83 L129 69 H122 Z"
        fill={charging ? '#80f2b0' : palette.glow}
      />

      {/* Left Tank: Fresh Clean Water */}
      <rect
        x="62"
        y="110"
        width="34"
        height="56"
        rx="9"
        fill="#dff3f2"
        stroke={activeTask === 'refill' ? '#36a89c' : '#5f8b83'}
        strokeWidth="2.4"
      />
      <rect x="65" y={163 - cleanH} width="28" height={cleanH} rx="6" fill="#6fd6ce" />
      <ellipse
        cx="79"
        cy={163 - cleanH}
        rx="13"
        ry="2.5"
        fill="#b8f5ef"
        opacity={cleanTankLevel > 0.1 ? 0.8 : 0}
      />

      {/* Right Tank: Dirty Sewage / Dust Hopper */}
      <rect
        x="104"
        y="110"
        width="34"
        height="56"
        rx="9"
        fill="#eaede7"
        stroke={activeTask === 'drain' ? '#8c7254' : '#76847b'}
        strokeWidth="2.4"
      />
      <rect x="107" y={163 - dirtyH} width="28" height={dirtyH} rx="6" fill="#9a8b73" />
      {dirtyTankLevel > 0.2 && (
        <>
          <circle cx="115" cy="150" r="2.2" fill="#6f634f" />
          <circle cx="126" cy="144" r="2.6" fill="#7c6e58" />
        </>
      )}
    </svg>
  );
}

export function ObstacleArt({
  kind,
  facing = -1,
  className = '',
}: {
  kind: ObstacleKind;
  facing?: 1 | -1;
  className?: string;
}) {
  switch (kind) {
    case 'kid':
      return <KidCharacterArt pose="wave" facing={facing} className={className} />;
    case 'cart':
      return (
        <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <ellipse cx="62" cy="105" rx="44" ry="8.5" fill="#263c302e" />
          {/* Far depth wheels */}
          <circle cx="48" cy="96" r="7.5" fill="#475c54" />
          <circle cx="88" cy="96" r="7.5" fill="#475c54" />
          {/* Cozy groceries inside basket: plush bunny, milk carton, baguette & red apple */}
          <g>
            {/* Baguette & kraft bag */}
            <rect
              x="72"
              y="32"
              width="12"
              height="24"
              rx="6"
              transform="rotate(14 78 44)"
              fill="#f6cb67"
              stroke="#7e5519"
              strokeWidth="1.8"
            />
            {/* Cream Plush Bunny with pink inner ears */}
            <ellipse
              cx="44"
              cy="32"
              rx="3.8"
              ry="9"
              transform="rotate(-10 44 32)"
              fill="#f9efe0"
              stroke="#7c6752"
              strokeWidth="1.7"
            />
            <ellipse
              cx="53"
              cy="32"
              rx="3.8"
              ry="9"
              transform="rotate(12 53 32)"
              fill="#f9efe0"
              stroke="#7c6752"
              strokeWidth="1.7"
            />
            <ellipse
              cx="48.5"
              cy="44"
              rx="12"
              ry="10.5"
              fill="#fbf3e6"
              stroke="#7c6752"
              strokeWidth="1.8"
            />
            <circle cx="45" cy="43" r="1.6" fill="#3a2e2a" />
            <circle cx="52" cy="43" r="1.6" fill="#3a2e2a" />
            {/* Sky-blue Milk Carton */}
            <rect
              x="58"
              y="39"
              width="15"
              height="22"
              rx="3"
              fill="#f2f9fc"
              stroke="#3a6b88"
              strokeWidth="1.8"
            />
            <path d="M58 42 L65.5 35 L73 42 Z" fill="#58b2e4" stroke="#3a6b88" strokeWidth="1.6" />
            <rect x="60" y="48" width="11" height="7" rx="1.5" fill="#6dc4f2" />
            {/* Glossy Red Apple */}
            <circle cx="80" cy="52" r="9.5" fill="#ee554a" stroke="#7a231d" strokeWidth="1.8" />
            <ellipse cx="77.5" cy="49" rx="2.8" ry="1.8" fill="#ffd4ce" />
          </g>
          {/* Handle stem & coral grip */}
          <path
            d="M24 31 L31 39 L37 78"
            stroke="#4f6960"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="15"
            y="26"
            width="16"
            height="9"
            rx="4.5"
            fill="#f27267"
            stroke="#85322b"
            strokeWidth="1.8"
          />
          {/* Chrome wire basket with front lattice */}
          <path
            d="M31 41 L98 47 L91 77 L38 77 Z"
            fill="#e4f2ee66"
            stroke="#536e65"
            strokeWidth="3.6"
            strokeLinejoin="round"
          />
          <line x1="47" y1="43" x2="50" y2="76" stroke="#647f77" strokeWidth="2" />
          <line x1="63" y1="44" x2="64" y2="76" stroke="#647f77" strokeWidth="2" />
          <line x1="79" y1="46" x2="78" y2="76" stroke="#647f77" strokeWidth="2" />
          <line x1="34" y1="56" x2="95" y2="59" stroke="#647f77" strokeWidth="2" />
          <circle cx="97" cy="47" r="4.2" fill="#f47f74" stroke="#8c3d35" strokeWidth="1.5" />
          {/* Lower tray & swivel caster wheels */}
          <path
            d="M39 77 L42 91 H87"
            stroke="#526c63"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="43" cy="98" r="8.5" fill="#33443e" stroke="#1e2b27" strokeWidth="1.8" />
          <circle cx="43" cy="98" r="3.2" fill="#d6e4de" />
          <circle cx="82" cy="98" r="8.5" fill="#33443e" stroke="#1e2b27" strokeWidth="1.8" />
          <circle cx="82" cy="98" r="3.2" fill="#d6e4de" />
        </svg>
      );
    case 'sign':
      return (
        <svg className={className} viewBox="0 0 120 120" fill="none" aria-hidden="true">
          <ellipse cx="62" cy="105" rx="38" ry="7.5" fill="#263c302e" />
          {/* 3D Back A-Frame Support Leg & Hinge */}
          <path
            d="M62 24 L72 26 L92 97 L78 99 Z"
            fill="#d8a724"
            stroke="#755415"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <line
            x1="68"
            y1="62"
            x2="84"
            y2="65"
            stroke="#9a7422"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Molded Lemon-Gold Front Panel */}
          <path
            d="M45 22 H67 L82 100 H32 Z"
            fill="#fcd449"
            stroke="#7d5b18"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Top Handle Cutout */}
          <rect
            x="49"
            y="28"
            width="14"
            height="5"
            rx="2.5"
            fill="#d9ede4"
            stroke="#8c681e"
            strokeWidth="1.6"
          />
          {/* Non-slip rubber feet */}
          <rect x="31" y="98" width="11" height="5" rx="2.5" fill="#4a5b53" />
          <rect x="72" y="98" width="11" height="5" rx="2.5" fill="#4a5b53" />
          {/* Cream Pictogram Medallion: Exclamation + Water Droplet + Puddle */}
          <circle cx="57" cy="63" r="19" fill="#fffbef" stroke="#8c681e" strokeWidth="2.2" />
          <ellipse
            cx="57"
            cy="73"
            rx="13"
            ry="3.4"
            fill="#6fd2f2"
            stroke="#3383a1"
            strokeWidth="1.2"
          />
          <path d="M54 51 V62" stroke="#5e4212" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="54" cy="67.5" r="2.2" fill="#5e4212" />
          <path
            d="M64 51 C64 51 60 56 60 58.5 C60 60.8 61.8 62.5 64 62.5 C66.2 62.5 68 60.8 68 58.5 C68 56 64 51 64 51 Z"
            fill="#59c4ea"
            stroke="#2a7390"
            strokeWidth="1.2"
          />
        </svg>
      );
  }
}

export function RobotJourneyArt({ phase }: { phase: RobotPhase }) {
  if (phase === 0) {
    return (
      <span className="journey-art" aria-hidden="true">
        <WorkstationArt charging />
      </span>
    );
  }
  if (phase === 1) {
    return (
      <span className="journey-art" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none">
          <rect
            x="12"
            y="8"
            width="40"
            height="48"
            rx="8"
            fill="#dceef2"
            stroke="#4f6c73"
            strokeWidth="2.8"
          />
          <line x1="32" y1="12" x2="32" y2="54" stroke="#7aa4ad" strokeWidth="2" />
          <path
            d="M23 22 L28 16 L33 22"
            stroke="#4f6c73"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="40" r="9" fill="#f7f9f5" stroke="#43574d" strokeWidth="2.4" />
          <rect x="26" y="36" width="12" height="5" rx="2" fill="#263834" />
        </svg>
      </span>
    );
  }
  if (phase === 2) {
    return (
      <span className="journey-art" aria-hidden="true">
        <PuduRobotArt model="cc1" expression="happy" />
      </span>
    );
  }
  return (
    <span className="journey-art" aria-hidden="true">
      <span className="journey-photo">
        <PuduRobotArt model="cc1" expression="wink" />
      </span>
    </span>
  );
}

export function RobotStickerGraphic({ kind }: { kind: RobotStickerKind }) {
  switch (kind) {
    case 'brush':
      return (
        <g>
          <circle cx="0" cy="0" r="22" fill="#e2f7f3" stroke="#448276" strokeWidth="2.6" />
          <SpinningBrush cx={0} cy={0} angle={18} radius={16} />
        </g>
      );
    case 'yield':
      return (
        <g>
          <path
            d="M0 -22 L22 18 L-22 18 Z"
            fill="#ffd95e"
            stroke="#8a6320"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <line
            x1="0"
            y1="-8"
            x2="0"
            y2="5"
            stroke="#704e15"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="0" cy="11.5" r="2.4" fill="#704e15" />
        </g>
      );
    case 'sparkle':
      return (
        <g>
          <path
            d="M0 -23 L6 -6 L23 0 L6 6 L0 23 L-6 6 L-23 0 L-6 -6 Z"
            fill="#ffe072"
            stroke="#8f6722"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="-13" cy="-14" r="3" fill="#fff6cc" />
        </g>
      );
    case 'battery':
      return (
        <g>
          <rect
            x="-18"
            y="-12"
            width="32"
            height="24"
            rx="5"
            fill="#e7f7ea"
            stroke="#427252"
            strokeWidth="2.6"
          />
          <rect x="14" y="-6" width="5" height="12" rx="2" fill="#427252" />
          <rect x="-13" y="-7" width="7" height="14" rx="2" fill="#6fd492" />
          <rect x="-3" y="-7" width="7" height="14" rx="2" fill="#6fd492" />
          <rect x="7" y="-7" width="5" height="14" rx="2" fill="#6fd492" />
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
        </g>
      );
  }
}
