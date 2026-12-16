import { useEffect, useId, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { Animal, BiteStage, Blanket, CupLevel, Discovery, Food, Weather } from '../game/model';

export type ArtProps = {
  preserveAspectRatio?: string;
  className?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

export function PicnicCupArt({
  level = 'full',
  pouring = false,
  ...props
}: ArtProps & { level?: CupLevel; pouring?: boolean }) {
  return (
    <svg viewBox="0 0 80 96" aria-hidden="true" data-cup-level={level} {...props}>
      <ellipse cx="38" cy="85" rx="22" ry="5.5" fill="#3a5d42" opacity=".15" />
      <g stroke="#395768" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* Cute plush mug handle */}
        <path
          d="M57 44h6c6 0 10 5 10 11s-4 11-10 11h-8"
          fill="none"
          stroke="#5c7e90"
          strokeWidth="4.2"
        />
        {/* Cup body */}
        <path d="M17 34h42l-4 42c-1 6-5 9-11 9H32c-6 0-10-3-11-9l-4-42Z" fill="#fff9ec" />
        {/* Sparkling sky-blue water fill */}
        {level !== 'empty' && (
          <g stroke="none">
            <path
              d={
                level === 'full'
                  ? 'M20 46c7-3 12 2 18 0s11-3 18 0l-2.6 30c-.6 4-3.2 6-7.4 6H30c-4.2 0-6.8-2-7.4-6L20 46Z'
                  : 'M21.5 61c6-2.5 11 2 16.5 0s10.5-2.5 16.5 0l-1.5 15c-.6 4-3.2 6-7.4 6H30c-4.2 0-6.8-2-7.4-6l-1.1-15Z'
              }
              fill="#7fd0ee"
            />
            <ellipse
              cx="38"
              cy={level === 'full' ? 46 : 61}
              rx={level === 'full' ? 17.5 : 16}
              ry="4"
              fill="#b8ecff"
            />
            <circle cx="31" cy={level === 'full' ? 56 : 69} r="2.2" fill="#ffffff" opacity=".88" />
            <circle cx="44" cy={level === 'full' ? 63 : 73} r="1.7" fill="#ffffff" opacity=".82" />
            {level === 'full' && (
              <path
                d="M45 39l1.6 3.6 3.6 1.6-3.6 1.6-1.6 3.6-1.6-3.6-3.6-1.6 3.6-1.6Z"
                fill="#ffe580"
              />
            )}
          </g>
        )}
        {level === 'empty' && (
          <g stroke="none" opacity=".75">
            <circle cx="34" cy="74" r="2.1" fill="#8fd5f0" />
            <circle cx="43" cy="76" r="1.5" fill="#8fd5f0" />
          </g>
        )}
        {/* Cup rim & stitched band */}
        <ellipse cx="38" cy="34" rx="21" ry="5.2" fill="#eef8fc" />
        <path
          d="M22 54h32"
          fill="none"
          stroke="#e8a798"
          strokeWidth="2.4"
          strokeDasharray="4 4"
          opacity=".75"
        />
        {/* Little heart emblem on cup */}
        <path
          d="M38 66c-3.5-2.8-5.5-5-5.5-7a3 3 0 0 1 5.5-1.2A3 3 0 0 1 43.5 59c0 2-2 4.2-5.5 7Z"
          fill="#f28c88"
          stroke="#8a4442"
          strokeWidth="1.6"
        />
      </g>
      {pouring && (
        <g className="cup-pour-arc" aria-hidden="true">
          <path
            d="M58 8C46 12 40 21 38 33"
            fill="none"
            stroke="#7fd3f4"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray="6 5"
          />
          <circle cx="33" cy="26" r="2.6" fill="#aef0ff" />
          <circle cx="45" cy="24" r="2.2" fill="#aef0ff" />
        </g>
      )}
    </svg>
  );
}

export function FoodArt({
  food,
  shadow = true,
  bites = 0,
  ...props
}: ArtProps & { food: Food; shadow?: boolean; bites?: BiteStage }) {
  const maskId = useId();
  const isBittenOnce = bites === 1 && food !== 'water';
  const isCrumbs = bites === 2 && food !== 'water';

  if (isCrumbs) {
    const crumbColor =
      food === 'apple' || food === 'strawberry'
        ? '#ef6a6b'
        : food === 'carrot'
          ? '#f28738'
          : food === 'banana'
            ? '#f7d459'
            : '#dfb074';
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true" data-bite-stage="2" {...props}>
        {shadow && (
          <ellipse cx="60" cy="96" rx="26" ry="6" fill="#3a5d42" opacity=".12" stroke="none" />
        )}
        <g stroke="#6b4e35" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="44" cy="76" r="6.5" fill={crumbColor} />
          <circle cx="65" cy="82" r="5" fill="#f9e6be" />
          <circle cx="75" cy="69" r="4.2" fill={crumbColor} />
          <circle cx="54" cy="66" r="3.4" fill="#ffe9a3" stroke="none" />
          <path
            d="M60 36l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
            fill="#ffe074"
            stroke="#b58328"
            strokeWidth="2"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      data-bite-stage={bites > 0 ? String(bites) : undefined}
      {...props}
    >
      {isBittenOnce && (
        <defs>
          <mask id={maskId}>
            <rect width="120" height="120" fill="#ffffff" />
            <circle cx="84" cy="54" r="17" fill="#000000" />
            <circle cx="77" cy="67" r="13" fill="#000000" />
          </mask>
        </defs>
      )}
      <g mask={isBittenOnce ? `url(#${maskId})` : undefined}>
        {food === 'apple' && (
          <g stroke="#5b392b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {shadow && (
              <ellipse cx="60" cy="103" rx="30" ry="7" fill="#3a5d42" opacity=".15" stroke="none" />
            )}
            <path
              d="M60 35C44 26 24 38 24 62c0 24 15 41 30 41 4 0 5-2 6-2s2 2 6 2c15 0 30-17 30-41 0-24-20-36-36-27Z"
              fill="#e86259"
            />
            <path
              d="M41 45c-6 7-8 16-6 25"
              fill="none"
              stroke="#ffd4cf"
              strokeWidth="5"
              opacity=".7"
            />
            <path d="M60 34c1-10 5-17 11-20" fill="none" stroke="#6c4532" strokeWidth="4.5" />
            <path d="M63 23c10-9 22-7 25 2-9 6-19 6-25-2Z" fill="#7bb661" />
          </g>
        )}
        {food === 'banana' && (
          <g stroke="#6b4e24" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {shadow && (
              <ellipse cx="60" cy="101" rx="33" ry="7" fill="#3a5d42" opacity=".15" stroke="none" />
            )}
            <path
              d="M27 78c18 22 57 18 70-12 7-15 6-33 0-43-4-4-11-3-11 3 1 13-3 26-14 36-11 10-25 13-39 8-6-2-10 3-6 8Z"
              fill="#f7d459"
            />
            <path
              d="M43 81c19 3 39-7 47-27"
              fill="none"
              stroke="#fff3b5"
              strokeWidth="4.5"
              opacity=".8"
            />
            <path d="M87 23c3-4 8-5 11-2" fill="none" stroke="#6b4e24" strokeWidth="5" />
          </g>
        )}
        {food === 'bread' && (
          <g stroke="#6d4728" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {shadow && (
              <ellipse cx="60" cy="102" rx="36" ry="7" fill="#3a5d42" opacity=".15" stroke="none" />
            )}
            <path
              d="M23 50c-5-14 6-27 21-25 6-7 26-7 32 0 15-2 26 11 21 25l-4 40c-1 7-6 11-13 11H40c-7 0-12-4-13-11l-4-40Z"
              fill="#c98544"
            />
            <path
              d="M31 51c-3-10 5-19 16-18 5-5 21-5 26 0 11-1 19 8 16 18l-3 36c-1 4-4 7-9 7H43c-5 0-8-3-9-7l-3-36Z"
              fill="#f9e6be"
            />
            <circle cx="48" cy="58" r="2.2" fill="#d9b27a" stroke="none" />
            <circle cx="67" cy="64" r="2.6" fill="#d9b27a" stroke="none" />
            <circle cx="55" cy="76" r="2" fill="#d9b27a" stroke="none" />
          </g>
        )}
        {food === 'strawberry' && (
          <g stroke="#652c31" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {shadow && (
              <ellipse cx="60" cy="103" rx="26" ry="7" fill="#3a5d42" opacity=".15" stroke="none" />
            )}
            <path
              d="M60 31c21 0 34 14 31 35-3 20-18 36-31 36S32 86 29 66c-3-21 10-35 31-35Z"
              fill="#ef5b67"
            />
            <path
              d="M39 32c5-11 16-12 21-5 5-7 16-6 21 5-6 5-13 4-21 0-8 4-15 5-21 0Z"
              fill="#6cb25c"
            />
            <path d="M60 18v11" fill="none" stroke="#538d46" strokeWidth="4" />
            <g fill="#ffe9a3" stroke="none">
              <ellipse cx="47" cy="53" rx="2.3" ry="3.4" />
              <ellipse cx="60" cy="49" rx="2.3" ry="3.4" />
              <ellipse cx="73" cy="54" rx="2.3" ry="3.4" />
              <ellipse cx="52" cy="70" rx="2.3" ry="3.4" />
              <ellipse cx="68" cy="70" rx="2.3" ry="3.4" />
              <ellipse cx="60" cy="84" rx="2.3" ry="3.4" />
            </g>
          </g>
        )}
        {food === 'carrot' && (
          <g stroke="#6c3e20" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {shadow && (
              <ellipse
                cx="60"
                cy="103"
                rx="27"
                ry="6.5"
                fill="#3a5d42"
                opacity=".15"
                stroke="none"
              />
            )}
            <path
              d="M74 36c9-12 21-15 26-8-4 8-12 13-22 14M68 33c3-14 11-22 20-18-1 10-6 18-16 22M64 33c-5-13-2-23 6-24 4 8 3 16-2 24"
              fill="#6db45c"
            />
            <path
              d="M66 34c11 4 15 16 8 27L42 98c-5 6-14 4-14-4l16-47c4-11 13-16 22-13Z"
              fill="#f28738"
            />
            <path
              d="M52 54l12 4M45 70l10 3M39 83l7 2"
              fill="none"
              stroke="#c95d1d"
              strokeWidth="3"
            />
          </g>
        )}
        {food === 'water' && (
          <g stroke="#395768" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
            {shadow && (
              <ellipse
                cx="60"
                cy="105"
                rx="28"
                ry="6.5"
                fill="#3a5d42"
                opacity=".15"
                stroke="none"
              />
            )}
            <path d="M47 22h26v10H47Z" fill="#f2b866" />
            <rect x="42" y="30" width="36" height="10" rx="4" fill="#d9e8ef" />
            <path
              d="M40 42h40c7 0 12 6 12 13v35c0 8-6 14-14 14H42c-8 0-14-6-14-14V55c0-7 5-13 12-13Z"
              fill="#8ec9e6"
            />
            <path
              d="M32 69c10-5 18 4 28 0s18-5 28 0v21c0 6-5 10-10 10H42c-6 0-10-4-10-10V69Z"
              fill="#66b1d9"
              stroke="none"
              opacity=".65"
            />
            <path d="M40 53v28" fill="none" stroke="#eaf8ff" strokeWidth="5" opacity=".75" />
            <circle cx="60" cy="70" r="9" fill="#fff7e2" stroke="#537a8c" strokeWidth="2.4" />
            <path d="M60 65c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8Z" fill="#63b3dc" stroke="none" />
          </g>
        )}
      </g>
      {isBittenOnce && (
        <g
          className="food-bite-rim"
          fill="none"
          stroke="#7b5338"
          strokeWidth="2.6"
          strokeLinecap="round"
        >
          <path d="M72 41a16 16 0 0 0 2 21a12 12 0 0 0 11 16" stroke="#fff6df" strokeWidth="4" />
          <path d="M72 41a16 16 0 0 0 2 21a12 12 0 0 0 11 16" />
        </g>
      )}
    </svg>
  );
}

export type AnimalGesture = 'greet' | 'eat';

const ANIMAL_PALETTES = {
  rabbit: { body: '#faf4ea', inner: '#f3c6c2', nose: '#e08989', stroke: '#6c5a4c' },
  bear: { body: '#c78c57', inner: '#ebd2b1', nose: '#593b29', stroke: '#5a3b27' },
  squirrel: { body: '#a9aeb3', inner: '#ebeef0', nose: '#545b63', stroke: '#4d535a' },
} as const;

export function AnimalArt({
  animal,
  happy = false,
  daisy = false,
  standing = false,
  gesture,
  ...props
}: ArtProps & {
  animal: Animal;
  happy?: boolean;
  daisy?: boolean;
  standing?: boolean;
  gesture?: AnimalGesture;
}) {
  const reducedMotion = useReducedMotion();
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!gesture) return;
    const sequence = reducedMotion
      ? [gesture === 'eat' ? 3 : 1, 0]
      : gesture === 'eat'
        ? [3, 2, 3, 2, 3, 0]
        : [1, 2, 1, 2, 1, 0];
    const timers = sequence.map((pose, index) =>
      window.setTimeout(() => setFrame(pose), index * (reducedMotion ? 700 : 230)),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [gesture, reducedMotion]);
  const pose = gesture ? frame : happy ? 1 : 0;
  const palette = ANIMAL_PALETTES[animal];
  const smiling = happy || pose > 0;
  const daisyPos =
    animal === 'rabbit'
      ? { x: 46, y: 66 }
      : animal === 'bear'
        ? { x: 50, y: 62 }
        : { x: 52, y: 63 };
  return (
    <svg
      viewBox="0 0 160 200"
      aria-hidden="true"
      data-pose={pose}
      data-gesture={gesture}
      data-daisy={daisy ? 'true' : undefined}
      data-standing={standing ? 'true' : 'false'}
      overflow="visible"
      {...props}
    >
      <ellipse cx="80" cy="191" rx="49" ry="5" fill="#37593c" opacity=".13" />
      <g stroke={palette.stroke} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {standing && (
          <g data-standing-legs="true">
            <path d="M52 158c-5 8-5 20 0 28h16c4-8 4-20 0-28z" fill={palette.body} />
            <ellipse cx="59" cy="187" rx="14" ry="6.5" fill={palette.body} />
            <circle cx="52" cy="188" r="2.2" fill={palette.nose} stroke="none" opacity=".75" />
            <circle cx="59" cy="189" r="2.4" fill={palette.nose} stroke="none" opacity=".75" />
            <circle cx="66" cy="188" r="2.2" fill={palette.nose} stroke="none" opacity=".75" />
            <path d="M92 158c-4 8-4 20 0 28h16c5-8 5-20 0-28z" fill={palette.body} />
            <ellipse cx="101" cy="187" rx="14" ry="6.5" fill={palette.body} />
            <circle cx="94" cy="188" r="2.2" fill={palette.nose} stroke="none" opacity=".75" />
            <circle cx="101" cy="189" r="2.4" fill={palette.nose} stroke="none" opacity=".75" />
            <circle cx="108" cy="188" r="2.2" fill={palette.nose} stroke="none" opacity=".75" />
          </g>
        )}
        <g transform={standing ? 'translate(0 -14)' : undefined}>
          {animal === 'squirrel' && (
            <path
              d="M112 162c28-10 38-46 22-72-10-16-30-16-34 2-3 12 6 20 14 16"
              fill={palette.body}
            />
          )}
          {animal === 'rabbit' ? (
            <>
              <ellipse
                cx="62"
                cy="48"
                rx="12"
                ry="34"
                transform="rotate(-8 62 48)"
                fill={palette.body}
              />
              <ellipse
                cx="62"
                cy="50"
                rx="6"
                ry="22"
                transform="rotate(-8 62 50)"
                fill={palette.inner}
                stroke="none"
              />
              <ellipse
                cx="98"
                cy="48"
                rx="12"
                ry="34"
                transform="rotate(8 98 48)"
                fill={palette.body}
              />
              <ellipse
                cx="98"
                cy="50"
                rx="6"
                ry="22"
                transform="rotate(8 98 50)"
                fill={palette.inner}
                stroke="none"
              />
            </>
          ) : (
            <>
              <circle cx="52" cy="64" r={animal === 'bear' ? 16 : 13} fill={palette.body} />
              <circle
                cx="52"
                cy="64"
                r={animal === 'bear' ? 8 : 6}
                fill={palette.inner}
                stroke="none"
              />
              <circle cx="108" cy="64" r={animal === 'bear' ? 16 : 13} fill={palette.body} />
              <circle
                cx="108"
                cy="64"
                r={animal === 'bear' ? 8 : 6}
                fill={palette.inner}
                stroke="none"
              />
            </>
          )}
          <ellipse cx="80" cy="150" rx="34" ry="38" fill={palette.body} />
          <ellipse
            cx="80"
            cy="156"
            rx="20"
            ry="24"
            fill={palette.inner}
            stroke="none"
            opacity=".8"
          />
          <ellipse
            cx="80"
            cy="96"
            rx={animal === 'rabbit' ? 37 : animal === 'bear' ? 43 : 42}
            ry={animal === 'rabbit' ? 36 : animal === 'bear' ? 33 : 31}
            fill={palette.body}
          />
          {animal === 'squirrel' && (
            <>
              <ellipse cx="80" cy="83" rx="32" ry="22" fill={palette.body} stroke="none" />
              <path d="M74 63l5-10 4 6 6-7 3 11z" fill={palette.body} strokeWidth="2.4" />
            </>
          )}
          <ellipse
            cx="80"
            cy={animal === 'rabbit' ? 108 : 107}
            rx={animal === 'bear' ? 18 : 15}
            ry={animal === 'bear' ? 12 : 10.5}
            fill={palette.inner}
            stroke="none"
          />
          {animal === 'bear' && (
            <>
              <ellipse
                cx="62"
                cy="81"
                rx="4.5"
                ry="2.2"
                fill="#fce8cd"
                stroke="none"
                opacity=".9"
              />
              <ellipse
                cx="98"
                cy="81"
                rx="4.5"
                ry="2.2"
                fill="#fce8cd"
                stroke="none"
                opacity=".9"
              />
            </>
          )}
          {smiling ? (
            <>
              <path d="M62 93q5-6 10 0M88 93q5-6 10 0" fill="none" strokeWidth="3.2" />
            </>
          ) : (
            <>
              <circle
                cx={animal === 'bear' ? 63 : 67}
                cy="93"
                r={animal === 'bear' ? 3.5 : 4.2}
                fill="#3a332d"
                stroke="none"
              />
              <circle
                cx={animal === 'bear' ? 97 : 93}
                cy="93"
                r={animal === 'bear' ? 3.5 : 4.2}
                fill="#3a332d"
                stroke="none"
              />
            </>
          )}
          <circle
            cx={animal === 'rabbit' ? 58 : 54}
            cy="104"
            r="6"
            fill="#f5a7a7"
            stroke="none"
            opacity=".55"
          />
          <circle
            cx={animal === 'rabbit' ? 102 : 106}
            cy="104"
            r="6"
            fill="#f5a7a7"
            stroke="none"
            opacity=".55"
          />
          {animal === 'squirrel' && (
            <>
              <path
                d="M47 101l-7-2M46 105l-8 1M113 101l7-2M114 105l8 1"
                strokeWidth="1.8"
                opacity=".55"
              />
            </>
          )}
          <ellipse
            cx="80"
            cy="102"
            rx={animal === 'bear' ? 6 : animal === 'rabbit' ? 5 : 4.2}
            ry={animal === 'bear' ? 4 : animal === 'rabbit' ? 3.5 : 3}
            fill={palette.nose}
            stroke="none"
          />
          <path
            d={smiling ? 'M73 108q7 7 14 0' : 'M75 109q5 4 10 0'}
            fill="none"
            strokeWidth="2.8"
          />
          {!standing && (
            <>
              <ellipse cx="56" cy="184" rx="13" ry="8" fill={palette.body} />
              <ellipse cx="104" cy="184" rx="13" ry="8" fill={palette.body} />
            </>
          )}
          {daisy && (
            <g
              data-daisy-crown="true"
              transform={`translate(${daisyPos.x} ${daisyPos.y}) rotate(-14)`}
              strokeWidth="1.6"
            >
              <ellipse
                cx="-11"
                cy="8"
                rx="4.2"
                ry="7.2"
                transform="rotate(-48 -11 8)"
                fill="#7ca17f"
                stroke="#527456"
              />
              <ellipse
                cx="11"
                cy="8"
                rx="4.2"
                ry="7.2"
                transform="rotate(48 11 8)"
                fill="#7ca17f"
                stroke="#527456"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-9.5"
                  rx="4.2"
                  ry="6.5"
                  transform={`rotate(${deg})`}
                  fill="#fff9ec"
                  stroke="#cfbfa4"
                />
              ))}
              <circle cx="0" cy="0" r="6.4" fill="#ffd66b" stroke="#c08a24" />
              <circle cx="-1.8" cy="-1.8" r="1.6" fill="#fff6d6" stroke="none" />
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}

export function BasketArt({
  className = '',
  foods = [],
  liner = 'peach',
}: {
  className?: string;
  foods?: readonly Food[];
  liner?: Blanket;
}) {
  const bodyClipId = useId();
  const cavityGradId = useId();
  const frontGradId = useId();
  const cloth = BLANKET_PALETTES[liner];
  const hasBackRow = foods.length > 3;
  return (
    <svg viewBox="0 0 210 180" className={className} aria-hidden="true">
      <defs>
        <clipPath id={bodyClipId}>
          <path d="M25 89Q105 109 185 89L170 153C167 164 157 169 144 169H66C53 169 43 164 40 153Z" />
        </clipPath>
        <linearGradient id={cavityGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#85512a" />
          <stop offset="100%" stopColor="#573116" />
        </linearGradient>
        <linearGradient id={frontGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2aa6c" />
          <stop offset="100%" stopColor="#be7e41" />
        </linearGradient>
      </defs>

      {/* Layer 1: Soft table/grass shadow + arched rattan handle (behind opening) */}
      <ellipse cx="105" cy="166" rx="74" ry="11" fill="#4f3b26" opacity=".16" />
      <path
        d="M46 90C46 24 164 24 164 90"
        fill="none"
        stroke="#6d4323"
        strokeWidth="15"
        strokeLinecap="round"
      />
      <path
        d="M46 90C46 24 164 24 164 90"
        fill="none"
        stroke="#c98e55"
        strokeWidth="8.5"
        strokeLinecap="round"
      />
      <path
        d="M52 72C64 38 146 38 158 72"
        fill="none"
        stroke="#e8ba82"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity=".7"
      />
      {/* Rattan wrap stitches on handle */}
      <path
        d="M74 44l4 8M94 37l2 9M116 37l-2 9M136 44l-4 8"
        stroke="#8d582e"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity=".75"
      />

      {/* Layer 2: Back elliptical rim, dark inner cavity & gingham liner cloth */}
      <path
        d="M25 89Q105 69 185 89Q105 109 25 89Z"
        fill={`url(#${cavityGradId})`}
        stroke="#6d4323"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      {/* Gingham liner cloth tucked along inner back rim */}
      <path
        d="M34 89Q105 74 176 89Q105 103 34 89Z"
        fill={cloth.base}
        stroke="#7b6859"
        strokeWidth="2"
        opacity=".95"
      />
      <path d="M42 89Q105 78 168 89Q105 101 42 89Z" fill={`url(#${cavityGradId})`} opacity=".72" />

      {/* Layer 3 & 4: Foods nestled deep INSIDE the basket cavity (back row higher, front row tucked deeper) */}
      {foods.map((food, i) => {
        const rear = hasBackRow && i < 3;
        const count = rear ? 3 : Math.min(3, hasBackRow ? foods.length - 3 : foods.length);
        const col = rear ? i : hasBackRow ? i - 3 : i;
        const spread = count === 1 ? 0 : count === 2 ? 44 : 43;
        const cx = 105 + (col - (count - 1) / 2) * spread;
        const size = rear ? 48 : 50;
        const x = cx - size / 2;
        const y = rear ? 50 : hasBackRow ? 66 : 61;
        const tilt = count === 1 ? 0 : col === 0 ? -7 : col === count - 1 ? 7 : rear ? 2 : -2;
        return (
          <g
            key={food}
            className="basket-item"
            transform={`rotate(${tilt} ${cx} ${y + size * 0.65})`}
          >
            <FoodArt food={food} shadow={false} x={x} y={y} width={size} height={size} />
          </g>
        );
      })}

      {/* Layer 5: Front woven wicker basket wall (occludes lower half of nestled foods) */}
      <path
        d="M25 89Q105 109 185 89L170 153C167 164 157 169 144 169H66C53 169 43 164 40 153Z"
        fill={`url(#${frontGradId})`}
        stroke="#6d4323"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${bodyClipId})`}>
        {/* Subtle depth shadow tucked right beneath the curved front rim */}
        <path
          d="M20 93Q105 113 190 93"
          fill="none"
          stroke="#7b4922"
          strokeWidth="8"
          opacity=".25"
        />
        {/* Interlaced alternating wicker weave tiles following perspective curves */}
        <g fill="#efc188" opacity=".42">
          <path d="M40 107Q57 112 73 114L75 125Q59 123 42 118Z" />
          <path d="M92 116Q105 117 118 116L117 127Q105 128 93 127Z" />
          <path d="M137 114Q153 112 170 107L168 118Q151 123 135 125Z" />
          <path d="M68 128Q84 131 100 132L100 144Q84 143 69 140Z" />
          <path d="M110 132Q126 131 142 128L141 140Q126 143 110 144Z" />
          <path d="M48 144Q64 148 80 150L82 162Q66 160 50 156Z" />
          <path d="M95 151Q105 152 115 151L114 163Q105 164 96 163Z" />
          <path d="M130 150Q146 148 162 144L160 156Q144 160 128 162Z" />
        </g>
        {/* Curved horizontal rattan bands */}
        <path
          d="M28 111Q105 130 182 111M34 129Q105 147 176 129M39 147Q105 163 171 147"
          fill="none"
          stroke="#8d562c"
          strokeWidth="2.6"
          strokeLinecap="round"
          opacity=".75"
        />
        {/* Perspective-converging vertical rattan ribs */}
        <path
          d="M52 98L61 169M78 103L83 169M105 105V169M132 103L127 169M158 98L149 169"
          fill="none"
          stroke="#8d562c"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity=".72"
        />
      </g>
      {/* Re-stroke front basket contour cleanly over weave */}
      <path
        d="M25 89Q105 109 185 89L170 153C167 164 157 169 144 169H66C53 169 43 164 40 153Z"
        fill="none"
        stroke="#6d4323"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      {/* Cute draped corner of the matching gingham picnic cloth over the left front rim */}
      <path
        d="M34 91Q52 96 72 99L53 126C48 131 41 129 38 122Z"
        fill={cloth.base}
        stroke="#7b6859"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M42 96L56 116M40 108L62 104"
        stroke={cloth.stripe}
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity=".55"
      />
      {/* Thick rounded braided front rim (smooth continuous curve, zero pointy edges) */}
      <path
        d="M22 88Q105 110 188 88"
        fill="none"
        stroke="#6d4323"
        strokeWidth="13.5"
        strokeLinecap="round"
      />
      <path
        d="M22 88Q105 110 188 88"
        fill="none"
        stroke="#e8b679"
        strokeWidth="7.5"
        strokeLinecap="round"
      />
      {/* Braided diagonal texture ticks along front rim */}
      <path
        d="M44 92l-3 5M68 97l-3 5M93 100l-2 5M117 100l2 5M142 97l3 5M166 92l3 5"
        stroke="#9b6233"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity=".7"
      />
    </svg>
  );
}

/**
 * 3/4 tilted top-down open picnic basket backdrop for Phase 2 food selection.
 * Shows folded-out rattan handles, a woven front wall, and a gingham-lined cavity.
 */
export function OpenBasketBackdropArt({
  className = '',
  liner = 'peach',
  empty = false,
}: {
  className?: string;
  liner?: Blanket;
  empty?: boolean;
}) {
  const bodyClipId = useId();
  const interiorClipId = useId();
  const frontGradId = useId();
  const cloth = BLANKET_PALETTES[liner];
  const rimTicks = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const x1 = 210 + Math.cos(angle) * 159;
    const y1 = 136 + Math.sin(angle) * 87;
    const x2 = 210 + Math.cos(angle + 0.08) * 169;
    const y2 = 136 + Math.sin(angle + 0.08) * 96;
    return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
  }).join('');

  return (
    <svg viewBox="0 0 420 310" className={className} aria-hidden="true">
      <defs>
        <clipPath id={bodyClipId}>
          <path d="M46 138C46 218 112 268 210 268C308 268 374 218 374 138Z" />
        </clipPath>
        <clipPath id={interiorClipId}>
          <ellipse cx="210" cy="136" rx="158" ry="86" />
        </clipPath>
        <linearGradient id={frontGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e2aa6c" />
          <stop offset="100%" stopColor="#bd7c3f" />
        </linearGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="210" cy="276" rx="172" ry="24" fill="#3a4c38" opacity=".16" />

      {/* Folded-out rattan handles on left and right sides */}
      <g fill="none" strokeLinecap="round">
        <path
          d="M52 124C22 126 16 160 36 178C48 189 65 182 70 169"
          stroke="#6d4323"
          strokeWidth="15"
        />
        <path
          d="M52 124C22 126 16 160 36 178C48 189 65 182 70 169"
          stroke="#c98e55"
          strokeWidth="8.5"
        />
        <path d="M46 131C28 135 24 156 38 170" stroke="#e8ba82" strokeWidth="2.4" opacity=".75" />

        <path
          d="M368 124C398 126 404 160 384 178C372 189 355 182 350 169"
          stroke="#6d4323"
          strokeWidth="15"
        />
        <path
          d="M368 124C398 126 404 160 384 178C372 189 355 182 350 169"
          stroke="#c98e55"
          strokeWidth="8.5"
        />
        <path
          d="M374 131C392 135 396 156 382 170"
          stroke="#e8ba82"
          strokeWidth="2.4"
          opacity=".75"
        />
      </g>

      {/* Lower woven exterior wall visible from 3/4 tilted top-down angle */}
      <path
        d="M46 138C46 218 112 268 210 268C308 268 374 218 374 138Z"
        fill={`url(#${frontGradId})`}
        stroke="#6d4323"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />
      <g clipPath={`url(#${bodyClipId})`}>
        <g fill="#efc188" opacity=".42">
          <rect x="74" y="218" width="44" height="16" rx="4" />
          <rect x="166" y="226" width="44" height="16" rx="4" />
          <rect x="256" y="222" width="44" height="16" rx="4" />
          <rect x="120" y="242" width="44" height="16" rx="4" />
          <rect x="212" y="242" width="44" height="16" rx="4" />
          <rect x="304" y="232" width="44" height="16" rx="4" />
        </g>
        <path
          d="M46 214Q210 256 374 214M58 236Q210 274 362 236"
          fill="none"
          stroke="#8d562c"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity=".75"
        />
        <path
          d="M96 206L114 268M152 220L162 272M210 226V272M268 220L258 272M324 206L306 268"
          fill="none"
          stroke="#8d562c"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity=".72"
        />
      </g>
      <path
        d="M46 138C46 218 112 268 210 268C308 268 374 218 374 138Z"
        fill="none"
        stroke="#6d4323"
        strokeWidth="3.8"
        strokeLinejoin="round"
      />

      {/* Open elliptical basket interior lined with matching gingham cloth */}
      <ellipse cx="210" cy="136" rx="162" ry="90" fill="#7c4b25" />
      <g clipPath={`url(#${interiorClipId})`}>
        <ellipse cx="210" cy="136" rx="158" ry="86" fill={cloth.base} />
        <g fill={cloth.stripe} opacity=".34">
          <rect x="40" y="66" width="340" height="22" />
          <rect x="40" y="124" width="340" height="22" />
          <rect x="40" y="182" width="340" height="22" />
          <rect x="78" y="42" width="26" height="188" />
          <rect x="148" y="42" width="26" height="188" />
          <rect x="218" y="42" width="26" height="188" />
          <rect x="288" y="42" width="26" height="188" />
        </g>
        {/* Subtle inner concave wall shadow around top/back edge */}
        <ellipse
          cx="210"
          cy="144"
          rx="158"
          ry="84"
          fill="none"
          stroke="#6d4323"
          strokeWidth="18"
          opacity=".18"
        />
        <ellipse
          cx="210"
          cy="136"
          rx="145"
          ry="75"
          fill="none"
          stroke={cloth.trim}
          strokeWidth="3"
          strokeDasharray="8 6"
          opacity=".85"
        />
        {empty && (
          <g opacity=".82">
            {/* Cozy fallen petals and warm crumbs when all foods have been shared */}
            <path
              d="M168 122c7-6 15-3 15 5-8 5-15 2-15-5Z"
              fill="#f8e8c8"
              stroke="#9a7d5e"
              strokeWidth="1.6"
            />
            <path
              d="M248 118c8-5 15 0 12 8-8 3-14-1-12-8Z"
              fill="#f7c8bd"
              stroke="#9a6b63"
              strokeWidth="1.6"
            />
            <path
              d="M206 158c6-7 14-4 14 4-7 5-14 3-14-4Z"
              fill="#f8e8c8"
              stroke="#9a7d5e"
              strokeWidth="1.6"
            />
            <circle cx="190" cy="144" r="2.5" fill="#c98c53" />
            <circle cx="232" cy="146" r="2" fill="#c98c53" />
            <circle cx="212" cy="116" r="2.2" fill="#c98c53" />
          </g>
        )}
      </g>

      {/* Draped front gingham corners tucked over the rim */}
      <path
        d="M78 192Q106 205 130 212L108 238C101 244 91 241 86 232Z"
        fill={cloth.base}
        stroke="#7b6859"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M92 204L112 225M89 218L116 212"
        stroke={cloth.stripe}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity=".55"
      />
      <path
        d="M342 192Q314 205 290 212L312 238C319 244 329 241 334 232Z"
        fill={cloth.base}
        stroke="#7b6859"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M328 204L308 225M331 218L304 212"
        stroke={cloth.stripe}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity=".55"
      />

      {/* Thick braided oval rattan rim */}
      <ellipse cx="210" cy="136" rx="164" ry="92" fill="none" stroke="#6d4323" strokeWidth="17" />
      <ellipse cx="210" cy="136" rx="164" ry="92" fill="none" stroke="#e8b679" strokeWidth="10" />
      <path d={rimTicks} stroke="#9b6233" strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
    </svg>
  );
}

export function UmbrellaArt({
  layer = 'all',
  ...props
}: ArtProps & { layer?: 'all' | 'pole' | 'canopy' | 'canopy-back' }) {
  const id = useId();
  return (
    <svg
      viewBox={
        layer === 'canopy' || layer === 'canopy-back'
          ? '0 0 600 120'
          : layer === 'pole'
            ? '0 120 600 210'
            : '0 0 600 330'
      }
      preserveAspectRatio="none"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <clipPath id={id}>
          <path
            d={
              layer === 'canopy'
                ? 'M0 0H600V120H0Z'
                : layer === 'canopy-back'
                  ? 'M0 0H600V120H0Z'
                  : layer === 'pole'
                    ? 'M450 120H600V330H450Z'
                    : 'M0 0H600V330H0Z'
            }
          />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        {/* Side-standing curved wooden pole planted on right-rear grass */}
        <path
          d="M498 106C554 128 576 196 574 316"
          fill="none"
          stroke="#614025"
          strokeWidth="22"
          strokeLinecap="round"
        />
        <path
          d="M498 106C554 128 576 196 574 316"
          fill="none"
          stroke="#9c6b43"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <rect
          x="552"
          y="310"
          width="42"
          height="14"
          rx="7"
          fill="#9c6b43"
          stroke="#614025"
          strokeWidth="3"
        />
        <path
          d="M28 112C82 22 212 10 300 10s218 12 272 102c-46-16-86-16-136 0-48-16-90-16-136 0-46-16-88-16-136 0-50-16-90-16-136 0Z"
          fill="#e78478"
          stroke="#6b3b36"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path
          d="M164 112C194 34 252 14 300 10c48 4 106 24 136 102-46-16-88-16-136 0-46-16-88-16-136 0Z"
          fill="#fbf3de"
          stroke="#6b3b36"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <circle cx="300" cy="10" r="8" fill="#f2c46b" stroke="#6b3b36" strokeWidth="3" />
      </g>
    </svg>
  );
}

/**
 * Foreground umbrella dome aligned 1:1 with the 1200x520 Rive PicnicStage artboard.
 * Rendered at z-index: 3 (pointer-events: none) so animals' tall ears tuck naturally
 * behind the canopy while the curved wooden pole stays behind the animals in Rive.
 */
export function StageUmbrellaCanopy(props: ArtProps) {
  const gradId = useId();
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f09488" />
          <stop offset="100%" stopColor="#e3796d" />
        </linearGradient>
      </defs>
      <g transform="translate(600 146)">
        <g className="stage-canopy-open">
          <g className="stage-canopy-sway">
            {/* Soft shadow under canopy rim */}
            <ellipse cx="0" cy="46" rx="270" ry="17" fill="#4e2a26" opacity="0.14" />
            {/* Outer coral-red scalloped dome */}
            <path
              d="M-288 48C-234 -44 -106 -58 0 -58C106 -58 234 -44 288 48C252 34 224 34 192 34C158 34 130 46 96 46C62 46 34 32 0 32C-34 32 -62 46 -96 46C-130 46 -158 34 -192 34C-224 34 -252 34 -288 48Z"
              fill={`url(#${gradId})`}
              stroke="#6b3b36"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {/* Cream center panel */}
            <path
              d="M-108 42C-82 -34 -34 -54 0 -58C34 -54 82 -34 108 42C68 32 36 32 0 32C-36 32 -68 32 -108 42Z"
              fill="#fdf6e4"
              stroke="#6b3b36"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Subtle top-left highlight */}
            <ellipse
              cx="-82"
              cy="-22"
              rx="55"
              ry="11"
              transform="rotate(-12 -82 -22)"
              fill="#ffffff"
              opacity="0.26"
            />
            {/* Brass finial tip */}
            <circle cx="0" cy="-62" r="9" fill="#f4c86e" stroke="#6b3b36" strokeWidth="3" />
            {/* Gentle dripping raindrops off the left and right edges */}
            <ellipse
              className="canopy-drip canopy-drip-left"
              cx="-284"
              cy="54"
              rx="3"
              ry="5"
              fill="#96c6d8"
            />
            <ellipse
              className="canopy-drip canopy-drip-right"
              cx="284"
              cy="54"
              rx="3"
              ry="5"
              fill="#96c6d8"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}

const BLANKET_PALETTES: Record<Blanket, { base: string; stripe: string; trim: string }> = {
  peach: { base: '#f6d1c1', stripe: '#e8a28d', trim: '#fff7ef' },
  sage: { base: '#cde0c8', stripe: '#98bc92', trim: '#f5fbf2' },
  lavender: { base: '#d9d0ea', stripe: '#ae9fd0', trim: '#f8f5ff' },
};

export function BlanketArt({ color = 'peach', ...props }: ArtProps & { color?: Blanket }) {
  const palette = BLANKET_PALETTES[color];
  return (
    <svg viewBox="0 0 540 250" preserveAspectRatio="none" aria-hidden="true" {...props}>
      <path
        d="M52 24h436l36 202H16L52 24Z"
        fill={palette.base}
        stroke="#7b6859"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <g opacity=".45" fill={palette.stripe}>
        <polygon points="118,26 164,26 146,224 92,224" />
        <polygon points="244,26 296,26 300,224 240,224" />
        <polygon points="376,26 422,26 448,224 394,224" />
        <polygon points="40,86 500,86 508,126 32,126" />
        <polygon points="26,160 514,160 520,196 20,196" />
      </g>
      <path
        d="M60 34h420l32 182H28L60 34Z"
        fill="none"
        stroke={palette.trim}
        strokeWidth="4"
        strokeDasharray="10 8"
      />
    </svg>
  );
}

export function ButterflyArt({ animated = false }: { animated?: boolean } = {}) {
  if (!animated) {
    return (
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g stroke="#5b4338" strokeWidth="2.8" strokeLinejoin="round">
          <g className="butterfly-idle-wing butterfly-idle-wing-left">
            <path d="M57 58C38 30 14 26 14 48c0 16 18 22 40 16Z" fill="#f9d06d" />
            <circle cx="32" cy="46" r="6" fill="#fff6d4" stroke="none" opacity=".75" />
            <path d="M56 64C34 68 24 84 36 92c10 7 20-4 22-22Z" fill="#f3a668" />
          </g>
          <g className="butterfly-idle-wing butterfly-idle-wing-right">
            <path d="M63 58C82 30 106 26 106 48c0 16-18 22-40 16Z" fill="#f9d06d" />
            <circle cx="88" cy="46" r="6" fill="#fff6d4" stroke="none" opacity=".75" />
            <path d="M64 64C86 68 96 84 84 92c-10 7-20-4-22-22Z" fill="#f3a668" />
          </g>
          <rect x="55" y="42" width="10" height="44" rx="5" fill="#684a3c" />
          <circle cx="60" cy="40" r="6.5" fill="#684a3c" />
          <path
            d="M57 34c-6-11-12-15-17-13M63 34c6-11 12-15 17-13"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="40" cy="21" r="2.2" fill="#684a3c" stroke="none" />
          <circle cx="80" cy="21" r="2.2" fill="#684a3c" stroke="none" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 520 480" className="butterfly-puppet" aria-hidden="true">
      <g className="butterfly-wing butterfly-wing-left" data-butterfly-part="left-wing">
        <path
          d="M248 232C168 110 66 96 66 190c0 68 78 96 176 70Z"
          fill="#f9d06d"
          stroke="#5b4338"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <circle cx="144" cy="182" r="26" fill="#fff6d4" opacity=".78" />
        <circle cx="192" cy="214" r="14" fill="#f28c6b" opacity=".6" />
        <path
          d="M244 260C150 278 108 346 158 380c44 28 84-16 92-92Z"
          fill="#f3a668"
          stroke="#5b4338"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <circle cx="176" cy="332" r="15" fill="#fff4d2" opacity=".72" />
      </g>
      <g className="butterfly-wing butterfly-wing-right" data-butterfly-part="right-wing">
        <path
          d="M272 232C352 110 454 96 454 190c0 68-78 96-176 70Z"
          fill="#f9d06d"
          stroke="#5b4338"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <circle cx="376" cy="182" r="26" fill="#fff6d4" opacity=".78" />
        <circle cx="328" cy="214" r="14" fill="#f28c6b" opacity=".6" />
        <path
          d="M276 260C370 278 412 346 362 380c-44 28-84-16-92-92Z"
          fill="#f3a668"
          stroke="#5b4338"
          strokeWidth="10"
          strokeLinejoin="round"
        />
        <circle cx="344" cy="332" r="15" fill="#fff4d2" opacity=".72" />
      </g>
      <g data-butterfly-part="body">
        <rect
          x="242"
          y="168"
          width="36"
          height="178"
          rx="18"
          fill="#684a3c"
          stroke="#5b4338"
          strokeWidth="8"
        />
        <circle cx="260" cy="160" r="24" fill="#684a3c" stroke="#5b4338" strokeWidth="8" />
        <path
          d="M250 138c-22-44-44-58-62-50M270 138c22-44 44-58 62-50"
          fill="none"
          stroke="#5b4338"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="188" cy="88" r="9" fill="#684a3c" />
        <circle cx="332" cy="88" r="9" fill="#684a3c" />
      </g>
    </svg>
  );
}

export type FrogPose = 'idle' | 'crouch' | 'leap' | 'land';

function FrogPoseArt({ pose }: { pose: FrogPose }) {
  const dy = pose === 'crouch' ? 20 : pose === 'leap' ? -28 : pose === 'land' ? 10 : 0;
  return (
    <g
      transform={`translate(0 ${dy})`}
      stroke="#3c5e3a"
      strokeWidth="10"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Back legs */}
      <ellipse cx="106" cy="272" rx="46" ry="34" transform="rotate(-18 106 272)" fill="#73b160" />
      <ellipse cx="324" cy="272" rx="46" ry="34" transform="rotate(18 324 272)" fill="#73b160" />
      {/* Webbed feet */}
      <ellipse cx="104" cy="314" rx="40" ry="18" fill="#6aa557" />
      <ellipse cx="326" cy="314" rx="40" ry="18" fill="#6aa557" />
      {/* Plump body */}
      <ellipse cx="215" cy="228" rx="118" ry="88" fill="#88c474" />
      <ellipse cx="215" cy="252" rx="80" ry="52" fill="#e1f1c4" stroke="none" />
      {/* Eye bumps */}
      <circle cx="152" cy="136" r="38" fill="#88c474" />
      <circle cx="278" cy="136" r="38" fill="#88c474" />
      <circle cx="152" cy="134" r="24" fill="#fffdf6" stroke="none" />
      <circle cx="278" cy="134" r="24" fill="#fffdf6" stroke="none" />
      <circle cx="154" cy="134" r="13" fill="#2b382b" stroke="none" />
      <circle cx="276" cy="134" r="13" fill="#2b382b" stroke="none" />
      <circle cx="159" cy="128" r="5" fill="#ffffff" stroke="none" />
      <circle cx="281" cy="128" r="5" fill="#ffffff" stroke="none" />
      {/* Rosy cheeks & gentle smile */}
      <ellipse cx="136" cy="204" rx="22" ry="14" fill="#f5a7a7" stroke="none" opacity=".6" />
      <ellipse cx="294" cy="204" rx="22" ry="14" fill="#f5a7a7" stroke="none" opacity=".6" />
      <path d="M166 206q49 32 98 0" fill="none" strokeWidth="9" />
      {/* Little front hands */}
      <path d="M168 270l-14 38M262 270l14 38" strokeWidth="14" stroke="#78b564" />
      <path d="M168 270l-14 38M262 270l14 38" strokeWidth="7" stroke="#3c5e3a" />
    </g>
  );
}

export function FrogArt({ animated = false, pose }: { animated?: boolean; pose?: FrogPose } = {}) {
  const poses: readonly FrogPose[] = pose
    ? [pose]
    : animated
      ? ['idle', 'crouch', 'leap', 'land']
      : ['idle'];
  return (
    <svg
      viewBox="0 0 430 370"
      className={animated && !pose ? 'frog-poses' : undefined}
      overflow="visible"
      aria-hidden="true"
    >
      {poses.map((frame) => (
        <g key={frame} className={`frog-pose frog-pose-${frame}`} data-frog-pose={frame}>
          <FrogPoseArt pose={frame} />
        </g>
      ))}
    </svg>
  );
}

export function OwlArt({ animated = false, ...props }: ArtProps & { animated?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={animated ? 'owl-art owl-animated' : 'owl-art'}
      aria-hidden="true"
      {...props}
    >
      <g stroke="#5b3d28" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* Soft perch shadow */}
        <ellipse cx="60" cy="106" rx="28" ry="6" fill="#3a5d42" opacity=".18" stroke="none" />
        {/* Tiny golden feet */}
        <path
          d="M47 98v6M43 103l4-2 4 2M73 98v6M69 103l4-2 4 2"
          fill="none"
          stroke="#d9913b"
          strokeWidth="3.2"
        />
        {/* Left & right articulated wings */}
        <g className="owl-wing owl-wing-left">
          <path d="M32 62C17 65 13 81 24 91c6 5 14 2 16-6l-2-19Z" fill="#a57249" />
          <path
            d="M24 73c3 2 6 3 9 2M26 81c3 2 6 2 8 1"
            fill="none"
            stroke="#7d5231"
            strokeWidth="2"
          />
        </g>
        <g className="owl-wing owl-wing-right">
          <path d="M88 62c15 3 19 19 8 29-6 5-14 2-16-6l2-19Z" fill="#a57249" />
          <path
            d="M96 73c-3 2-6 3-9 2M94 81c-3 2-6 2-8 1"
            fill="none"
            stroke="#7d5231"
            strokeWidth="2"
          />
        </g>
        {/* Plump round owl body + cute ear tufts */}
        <path
          d="M32 40c-2-10 3-17 11-12 6-4 12-6 17-6s11 2 17 6c8-5 13 2 11 12 6 9 8 21 6 34-2 16-14 27-34 27S28 90 26 74c-2-13 0-25 6-34Z"
          fill="#c48d5e"
        />
        {/* Soft cream belly with scalloped feather marks */}
        <ellipse cx="60" cy="77" rx="22" ry="20" fill="#fbf0dc" stroke="none" />
        <path
          d="M49 71q4 4 8 0M63 71q4 4 8 0M56 79q4 4 8 0M47 84q4 3 7 0M66 84q4 3 7 0"
          fill="none"
          stroke="#c9996d"
          strokeWidth="2.1"
        />
        {/* Cream facial disc around big eyes */}
        <circle cx="47" cy="50" r="14" fill="#fff7e8" stroke="#8a5d3b" strokeWidth="2.2" />
        <circle cx="73" cy="50" r="14" fill="#fff7e8" stroke="#8a5d3b" strokeWidth="2.2" />
        {/* Big expressive eyes with glossy catchlights */}
        <g className="owl-eye-blink">
          <circle cx="48" cy="50" r="6.8" fill="#3a281d" stroke="none" />
          <circle cx="72" cy="50" r="6.8" fill="#3a281d" stroke="none" />
          <circle cx="45.8" cy="47.8" r="2.4" fill="#fff" stroke="none" />
          <circle cx="69.8" cy="47.8" r="2.4" fill="#fff" stroke="none" />
          <circle cx="50.4" cy="52.4" r="1.2" fill="#fff" stroke="none" />
          <circle cx="74.4" cy="52.4" r="1.2" fill="#fff" stroke="none" />
        </g>
        {/* Rosy cheeks */}
        <ellipse cx="36" cy="59" rx="4.5" ry="2.6" fill="#f3a6a6" opacity=".7" stroke="none" />
        <ellipse cx="84" cy="59" rx="4.5" ry="2.6" fill="#f3a6a6" opacity=".7" stroke="none" />
        {/* Tiny warm golden beak */}
        <path d="M55 56h10l-5 8-5-8Z" fill="#f2b24c" strokeWidth="2.4" />
      </g>
    </svg>
  );
}

export function FoldedBlanketArt({ color = 'peach', ...props }: ArtProps & { color?: Blanket }) {
  const palette = BLANKET_PALETTES[color];
  return (
    <svg viewBox="0 0 130 96" aria-hidden="true" {...props}>
      {/* Soft table shadow */}
      <ellipse cx="65" cy="84" rx="52" ry="8" fill="#5e4024" opacity=".16" />
      {/* Bottom folded layer */}
      <g stroke="#7b6859" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M16 58c0-6 5-10 12-10h74c7 0 12 4 12 10v14c0 6-5 10-12 10H28c-7 0-12-4-12-10V58Z"
          fill={palette.stripe}
        />
        {/* Middle folded layer */}
        <path
          d="M18 42c0-6 5-10 12-10h70c7 0 12 4 12 10v13c0 6-5 10-12 10H30c-7 0-12-4-12-10V42Z"
          fill={palette.base}
        />
        {/* Top folded square */}
        <path
          d="M24 22c2-4 7-7 13-7h56c6 0 11 3 13 7l6 17c1 5-3 9-10 9H28c-7 0-11-4-10-9l6-17Z"
          fill={palette.base}
        />
        {/* Gingham stripes on top fold */}
        <g fill={palette.stripe} stroke="none" opacity=".52">
          <rect x="40" y="16" width="12" height="31" rx="2" />
          <rect x="78" y="16" width="12" height="31" rx="2" />
          <rect x="22" y="27" width="86" height="9" rx="2" />
        </g>
        {/* Stitch trim */}
        <path
          d="M28 24h74l4 16H24l4-16Z"
          fill="none"
          stroke={palette.trim}
          strokeWidth="2.2"
          strokeDasharray="6 5"
        />
        {/* Cute twine strap holding the folded picnic blanket */}
        <path d="M58 15v67M72 15v67" stroke="#c89b66" strokeWidth="3.6" />
        <path
          d="M65 28c-8-7-14-3-12 3 2 4 8 3 12-1 4 4 10 5 12 1 2-6-4-10-12-3Z"
          fill="#e7c391"
          stroke="#8a623c"
          strokeWidth="2.2"
        />
      </g>
    </svg>
  );
}

export function InvitationCardArt(props: ArtProps) {
  return (
    <svg viewBox="0 0 156 122" aria-hidden="true" {...props}>
      {/* Drop shadow on wall */}
      <rect x="12" y="18" width="134" height="96" rx="8" fill="#5e4a34" opacity=".14" />
      {/* Cream storybook postcard */}
      <rect
        x="8"
        y="14"
        width="134"
        height="96"
        rx="8"
        fill="#fffdf5"
        stroke="#c5b496"
        strokeWidth="2.6"
      />
      {/* Washi tape at top */}
      <rect
        x="54"
        y="6"
        width="44"
        height="15"
        rx="3"
        transform="rotate(-3 76 13)"
        fill="#e7c59c"
        opacity=".85"
      />
      {/* Mini forest backdrop inside card */}
      <rect x="16" y="24" width="118" height="62" rx="5" fill="#dff0f2" />
      <ellipse cx="75" cy="86" rx="68" ry="22" fill="#b8d99c" />
      {/* Tiny rabbit face */}
      <g transform="translate(42 62)" stroke="#6c5a4c" strokeWidth="1.8">
        <ellipse cx="-5" cy="-16" rx="3.4" ry="9" fill="#faf4ea" />
        <ellipse cx="5" cy="-16" rx="3.4" ry="9" fill="#faf4ea" />
        <circle cx="0" cy="0" r="11" fill="#faf4ea" />
        <circle cx="-3.6" cy="-1" r="1.4" fill="#3a332d" stroke="none" />
        <circle cx="3.6" cy="-1" r="1.4" fill="#3a332d" stroke="none" />
        <circle cx="-6" cy="2" r="2" fill="#f5a7a7" stroke="none" opacity=".7" />
        <circle cx="6" cy="2" r="2" fill="#f5a7a7" stroke="none" opacity=".7" />
        <path d="M-2.5 3q2.5 2.5 5 0" fill="none" />
      </g>
      {/* Tiny bear face */}
      <g transform="translate(75 58)" stroke="#5a3b27" strokeWidth="1.8">
        <circle cx="-9" cy="-9" r="4.5" fill="#c78c57" />
        <circle cx="9" cy="-9" r="4.5" fill="#c78c57" />
        <circle cx="0" cy="0" r="12" fill="#c78c57" />
        <ellipse cx="0" cy="3" rx="5" ry="3.5" fill="#ebd2b1" stroke="none" />
        <circle cx="-4" cy="-2" r="1.5" fill="#3a332d" stroke="none" />
        <circle cx="4" cy="-2" r="1.5" fill="#3a332d" stroke="none" />
        <circle cx="0" cy="1.8" r="1.5" fill="#593b29" stroke="none" />
      </g>
      {/* Tiny squirrel face */}
      <g transform="translate(108 63)" stroke="#4d535a" strokeWidth="1.8">
        <circle cx="-7" cy="-9" r="3.6" fill="#a9aeb3" />
        <circle cx="7" cy="-9" r="3.6" fill="#a9aeb3" />
        <circle cx="0" cy="0" r="10.5" fill="#a9aeb3" />
        <circle cx="-3.4" cy="-1" r="1.4" fill="#3a332d" stroke="none" />
        <circle cx="3.4" cy="-1" r="1.4" fill="#3a332d" stroke="none" />
        <path d="M-2.5 3q2.5 2.5 5 0" fill="none" />
      </g>
      {/* Little coral heart & handwritten squiggle below */}
      <path d="M75 103c-5-4-8-7-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3-3 6-8 10Z" fill="#e58677" />
      <path
        d="M28 97h28M94 97h28"
        stroke="#c9bda3"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray="6 5"
      />
    </svg>
  );
}

export function DiscoveryArt({ item, found = false }: { item: Discovery; found?: boolean }) {
  const canopyClipId = useId();
  if (item === 'butterfly') {
    const blossomPath =
      'M-2.2 -3.1C-4.2 -10.4 4.2 -10.4 2.2 -3.1C8.6 -7.2 11.2 0.7 3.6 1.2C9.5 6 2.8 10.9 0 3.8C-2.8 10.9 -9.5 6 -3.6 1.2C-11.2 0.7 -8.6 -7.2 -2.2 -3.1Z';
    return (
      <svg viewBox="0 0 210 155" aria-hidden="true" overflow="visible">
        <g stroke="#4b6845" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
          {/* Soft blended meadow grass base */}
          <ellipse cx="105" cy="135" rx="90" ry="15" fill="#8dc075" opacity=".42" stroke="none" />
          <ellipse cx="105" cy="138" rx="74" ry="9" fill="#3f6239" opacity=".14" stroke="none" />

          {/* Back leafy sprigs framing the top saddle */}
          <ellipse cx="70" cy="64" rx="14" ry="8" transform="rotate(-24 70 64)" fill="#68a45b" />
          <ellipse cx="140" cy="66" rx="14" ry="8" transform="rotate(24 140 66)" fill="#68a45b" />

          {/* Natural micro-motion cue: golden butterfly peeking behind the leafy crest */}
          {!found && (
            <g className="cue-butterfly-peek">
              <g className="cue-wing-peek">
                <path
                  d="M104 54C82 26 60 28 66 50c4 13 18 17 38 11Z"
                  fill="#f9d06d"
                  stroke="#5b4338"
                  strokeWidth="2.5"
                />
                <circle cx="80" cy="44" r="4.3" fill="#fff6d4" stroke="none" opacity=".88" />
                <path
                  d="M108 54C130 26 152 28 146 50c-4 13-18 17-38 11Z"
                  fill="#f7c454"
                  stroke="#5b4338"
                  strokeWidth="2.5"
                />
                <circle cx="132" cy="44" r="4.3" fill="#fff6d4" stroke="none" opacity=".88" />
                <rect
                  x="103"
                  y="39"
                  width="6"
                  height="22"
                  rx="3"
                  fill="#684a3c"
                  stroke="#5b4338"
                  strokeWidth="1.8"
                />
                <path
                  d="M104 39c-4-7-8-9-11-8M108 39c4-7 8-9 11-8"
                  fill="none"
                  stroke="#5b4338"
                  strokeWidth="1.8"
                />
              </g>
              <circle
                className="cue-sparkle cue-sparkle-1"
                cx="68"
                cy="28"
                r="4"
                fill="#ffe785"
                stroke="none"
              />
              <circle
                className="cue-sparkle cue-sparkle-2"
                cx="144"
                cy="30"
                r="3.4"
                fill="#fff5b8"
                stroke="none"
              />
              <circle
                className="cue-sparkle cue-sparkle-3"
                cx="106"
                cy="18"
                r="2.8"
                fill="#ffe785"
                stroke="none"
              />
            </g>
          )}

          {/* Unified scalloped wildflower shrub silhouette */}
          <path
            d="M32 130C16 122 18 96 38 92C38 72 60 58 82 66C92 54 118 54 128 66C148 58 170 72 170 92C190 96 192 122 176 130C156 139 128 139 105 137C82 139 52 139 32 130Z"
            fill="#78b568"
          />
          {/* Soft internal foliage shading & sunlit puffs (stroke-free for clean silhouette) */}
          <path
            d="M34 128C48 117 72 120 96 123C122 117 150 114 174 128C156 138 128 138 105 136C82 138 52 138 34 128Z"
            fill="#639e57"
            stroke="none"
          />
          <ellipse cx="66" cy="86" rx="26" ry="18" fill="#89c578" stroke="none" opacity=".72" />
          <ellipse cx="105" cy="75" rx="24" ry="16" fill="#92cc80" stroke="none" opacity=".62" />
          <ellipse cx="143" cy="90" rx="24" ry="17" fill="#84bf73" stroke="none" opacity=".55" />
          {/* Gentle open leaf-cluster curves */}
          <path
            d="M46 98c10-7 21-7 29-2M130 85c9-6 20-5 27 2M84 114c12-6 25-6 36 0"
            fill="none"
            stroke="#4e7a45"
            strokeWidth="2.1"
            opacity=".52"
          />
          {/* Meadow grass blades blending shrub into ground */}
          <path
            d="M28 131c-6-10-12-15-17-18M37 133c-2-10 0-17 3-22M180 131c6-10 12-15 17-18M170 133c2-10 0-17-3-22M104 137c-1-8-4-14-7-18"
            stroke="#4e7a45"
            strokeWidth="2.4"
            fill="none"
          />

          {/* Wildflower blossoms with stems & leaves (pink, cream-white & lavender for clear contrast with golden butterfly) */}
          <g className={!found ? 'cue-flowers-sway' : undefined}>
            {/* Stems & paired leaves */}
            <g stroke="#4b7742" strokeWidth="2.2" fill="#87c473">
              <path
                d="M54 96c2 10 6 18 10 24M80 78c1 9 4 17 7 23M144 86c-2 10-5 18-9 24M114 110c-1 7-2 13-3 18"
                fill="none"
              />
              <ellipse cx="47" cy="112" rx="6.5" ry="3.2" transform="rotate(-28 47 112)" />
              <ellipse cx="72" cy="94" rx="6" ry="3" transform="rotate(-32 72 94)" />
              <ellipse cx="152" cy="102" rx="6.5" ry="3.2" transform="rotate(28 152 102)" />
              <ellipse cx="122" cy="122" rx="5.5" ry="2.8" transform="rotate(24 122 122)" />
            </g>

            {/* Left coral-pink 5-petal blossom */}
            <g
              transform="translate(53 94) scale(1.18) rotate(-10)"
              stroke="#6b4e42"
              strokeWidth="1.65"
            >
              <path d={blossomPath} fill="#f6a8b2" />
              <circle cx="0" cy="0" r="3.4" fill="#ffe680" stroke="#7d5d38" strokeWidth="1.1" />
            </g>

            {/* Upper-left creamy-white daisy */}
            <g
              transform="translate(80 76) scale(1.02) rotate(14)"
              stroke="#6b4e42"
              strokeWidth="1.75"
            >
              <path d={blossomPath} fill="#fffdf3" />
              <circle cx="0" cy="0" r="3.5" fill="#f3a668" stroke="#7d5238" strokeWidth="1.1" />
            </g>

            {/* Right lavender 5-petal blossom */}
            <g
              transform="translate(145 86) scale(1.14) rotate(12)"
              stroke="#6b4e42"
              strokeWidth="1.65"
            >
              <path d={blossomPath} fill="#d9baf6" />
              <circle cx="0" cy="0" r="3.4" fill="#fff2a6" stroke="#7d6442" strokeWidth="1.1" />
            </g>

            {/* Lower-center blush rose blossom */}
            <g
              transform="translate(114 109) scale(0.95) rotate(-18)"
              stroke="#6b4e42"
              strokeWidth="1.8"
            >
              <path d={blossomPath} fill="#fabec6" />
              <circle cx="0" cy="0" r="3.2" fill="#fff6c4" stroke="#7d5d38" strokeWidth="1.1" />
            </g>

            {/* Tiny sky-blue forget-me-not buds on outer edges */}
            <g stroke="#556b78" strokeWidth="1.4" fill="#b2ddf5">
              <circle cx="35" cy="116" r="4.2" />
              <circle cx="166" cy="112" r="4" />
            </g>
            <circle cx="35" cy="116" r="1.5" fill="#fff7c2" stroke="none" />
            <circle cx="166" cy="112" r="1.5" fill="#fff7c2" stroke="none" />
          </g>
        </g>
      </svg>
    );
  }
  if (item === 'frog') {
    return (
      <svg viewBox="0 0 230 140" aria-hidden="true" overflow="visible">
        <g stroke="#44707a" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
          {/* Soft mossy shore blending pond into meadow */}
          <ellipse cx="115" cy="96" rx="104" ry="36" fill="#9bc980" opacity=".55" stroke="none" />
          {/* Main clear forest pond */}
          <ellipse cx="115" cy="94" rx="92" ry="32" fill="#82c5d2" />
          <ellipse cx="115" cy="90" rx="76" ry="22" fill="#9cd6e0" stroke="none" opacity=".72" />
          {/* Gentle water reflections */}
          <path
            d="M64 98c18 6 42 7 62 4M144 82c12 2 22 4 30 7"
            fill="none"
            stroke="#e4f7fa"
            strokeWidth="2.4"
            opacity=".85"
          />
          {/* Smooth river pebbles on shore */}
          <g fill="#cfc9b8" stroke="#7d7a6e" strokeWidth="2">
            <ellipse cx="34" cy="104" rx="11" ry="6" />
            <ellipse cx="48" cy="110" rx="7" ry="4.2" fill="#dfd9c9" />
            <ellipse cx="196" cy="104" rx="10" ry="5.5" />
          </g>
          {/* Reeds & cattails framing both banks */}
          <g stroke="#54824c" strokeWidth="2.8" fill="none">
            <path d="M32 90c-3-18-7-30-11-40M40 88c1-16 3-26 6-36M192 88c4-18 8-28 11-38M183 90c-1-14-2-22-4-30" />
            <ellipse
              cx="21"
              cy="54"
              rx="3.4"
              ry="8.5"
              fill="#8c5f3c"
              stroke="#5b3d28"
              strokeWidth="2"
            />
            <ellipse
              cx="203"
              cy="54"
              rx="3.4"
              ry="8.5"
              fill="#8c5f3c"
              stroke="#5b3d28"
              strokeWidth="2"
            />
          </g>
          {/* Natural micro-motion cue: clear expanding water ripples & bubbles */}
          {!found && (
            <g className="cue-pond-ripples" fill="none">
              <ellipse
                className="cue-ripple cue-ripple-1"
                cx="94"
                cy="92"
                rx="26"
                ry="11"
                stroke="#f2fcff"
                strokeWidth="2.8"
              />
              <ellipse
                className="cue-ripple cue-ripple-2"
                cx="94"
                cy="92"
                rx="26"
                ry="11"
                stroke="#dff7fc"
                strokeWidth="2.2"
              />
              <circle
                className="cue-bubble cue-bubble-1"
                cx="122"
                cy="84"
                r="3.6"
                fill="#eefbff"
                stroke="#78b7c4"
                strokeWidth="1.6"
              />
              <circle
                className="cue-bubble cue-bubble-2"
                cx="131"
                cy="76"
                r="2.6"
                fill="#eefbff"
                stroke="#78b7c4"
                strokeWidth="1.4"
              />
            </g>
          )}
          {/* Notched lily pads (main pad bobs gently when undiscovered) */}
          <g className={!found ? 'cue-lily-bob' : undefined}>
            <path d="M64 90a25 13 0 1 0 47-3l-22 3Z" fill="#78b868" stroke="#426c47" />
          </g>
          <path d="M132 100a21 11 0 1 0 40-2l-19 2Z" fill="#78b868" stroke="#426c47" />
          {/* Pink lotus blossom */}
          <path
            d="M150 90c0-12 7-19 10-19s10 7 10 19c-6 3-14 3-20 0Z"
            fill="#f7b7c2"
            stroke="#7d4f58"
            strokeWidth="2.1"
          />
        </g>
      </svg>
    );
  }
  // Full tall woodland oak tree with canopy, warm trunk, flared roots, mushrooms & cozy hollow
  const canopyPath =
    'M64 136C34 146 -6 134 -8 100C-10 72 12 52 34 48C32 20 58 2 86 8C100 -14 144 -12 158 14C188 12 210 34 204 64C224 78 222 118 192 132C170 144 150 142 134 135C112 145 86 144 64 136Z';
  return (
    <svg viewBox="0 0 210 310" aria-hidden="true" overflow="visible">
      <defs>
        <clipPath id={canopyClipId}>
          <path d={canopyPath} />
        </clipPath>
      </defs>
      <g stroke="#5b3d28" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
        {/* Soft forest ground shadow & mossy base */}
        <ellipse cx="106" cy="286" rx="74" ry="15" fill="#3f6239" opacity=".17" stroke="none" />
        {/* Warm oak trunk with flared roots & side branch */}
        <path
          d="M44 282c16-10 24-28 28-56l6-94h54l6 94c4 28 12 46 28 56-22 8-42 8-61 8s-39 0-61-8Z"
          fill="#a97349"
        />
        {/* Side branch extending left into the foliage */}
        <path d="M78 162c-16-6-28-14-36-24l8-10c10 8 19 14 31 18Z" fill="#9d6840" />
        {/* Bark grain details */}
        <path
          d="M84 148v42M126 150v46M76 236c-4 14-8 24-16 32M134 236c4 14 8 24 16 32M105 250v24"
          stroke="#7b4f30"
          strokeWidth="2.2"
          opacity=".68"
          fill="none"
        />
        {/* Lush deep forest-green oak canopy, clipped cleanly inside outer silhouette */}
        <g>
          <path d={canopyPath} fill="#54914b" stroke="none" />
          <g clipPath={`url(#${canopyClipId})`}>
            {/* Deep shaded underside mass */}
            <path
              d="M-12 106C12 118 42 114 68 122C94 114 124 118 152 114C176 110 198 100 214 84L224 148H-14Z"
              fill="#3e7538"
              stroke="none"
              opacity=".88"
            />
            {/* Sunlit upper-left & top foliage cushions */}
            <ellipse
              cx="72"
              cy="46"
              rx="56"
              ry="35"
              transform="rotate(-12 72 46)"
              fill="#67a659"
              stroke="none"
              opacity=".78"
            />
            <ellipse
              cx="134"
              cy="42"
              rx="42"
              ry="28"
              transform="rotate(10 134 42)"
              fill="#5f9f53"
              stroke="none"
              opacity=".65"
            />
            <ellipse
              cx="96"
              cy="20"
              rx="34"
              ry="19"
              transform="rotate(-6 96 20)"
              fill="#77b767"
              stroke="none"
              opacity=".58"
            />
            {/* Staggered asymmetric open leaf-tuft curves (no center crease) */}
            <path
              d="M28 66c14-10 32-10 46-2M128 84c16-10 34-8 48 4M20 104c13-8 28-7 40 1M92 32c14-8 30-8 42-1"
              fill="none"
              stroke="#335730"
              strokeWidth="2.4"
              opacity=".62"
            />
          </g>
          <path d={canopyPath} fill="none" stroke="#31502e" strokeWidth="3" />
        </g>
        {/* Cozy dark tree hollow in the trunk */}
        <ellipse cx="105" cy="196" rx="22" ry="25" fill="#492e1c" />
        <ellipse cx="105" cy="200" rx="16" ry="18" fill="#2d1a0f" stroke="none" />
        {/* Natural micro-motion cue: curious glowing blinking eyes peeking from inside the dark hollow */}
        {!found && (
          <g className="cue-owl-eyes" stroke="none">
            <circle cx="97" cy="198" r="5.6" fill="#fff4cf" />
            <circle cx="113" cy="198" r="5.6" fill="#fff4cf" />
            <circle cx="97.5" cy="198" r="3" fill="#2b1b11" />
            <circle cx="112.5" cy="198" r="3" fill="#2b1b11" />
            <circle cx="96.2" cy="196.4" r="1.2" fill="#ffffff" />
            <circle cx="111.2" cy="196.4" r="1.2" fill="#ffffff" />
          </g>
        )}
        {/* Little twig sprout beside the hollow (wiggles when undiscovered) */}
        <g className={!found ? 'cue-leaf-wiggle' : undefined}>
          <path
            d="M132 186c11-11 22-11 25-3-8 8-18 8-25 3Z"
            fill="#7cb86c"
            stroke="#476c42"
            strokeWidth="2.2"
          />
          <path
            d="M134 196c9-3 17 0 18 6-7 4-14 2-18-6Z"
            fill="#8ec87c"
            stroke="#476c42"
            strokeWidth="2"
          />
        </g>
        {/* Tiny storybook mushrooms at the tree roots */}
        <g transform="translate(54 274)">
          <rect
            x="-4"
            y="-8"
            width="8"
            height="12"
            rx="3"
            fill="#f9eed6"
            stroke="#7d6852"
            strokeWidth="2"
          />
          <path d="M-12 -6c0-10 24-10 24 0Z" fill="#e6796b" stroke="#6c3a32" strokeWidth="2.2" />
          <circle cx="-4" cy="-10" r="1.7" fill="#fff6e0" stroke="none" />
          <circle cx="4" cy="-9" r="1.5" fill="#fff6e0" stroke="none" />
        </g>
        <g transform="translate(154 278)">
          <rect
            x="-3"
            y="-6"
            width="6"
            height="9"
            rx="2.5"
            fill="#f9eed6"
            stroke="#7d6852"
            strokeWidth="1.8"
          />
          <path d="M-9 -5c0-8 18-8 18 0Z" fill="#e6796b" stroke="#6c3a32" strokeWidth="2" />
          <circle cx="0" cy="-8" r="1.4" fill="#fff6e0" stroke="none" />
        </g>
      </g>
    </svg>
  );
}

export function WeatherArt({ weather }: { weather: Weather }) {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      {weather === 'sun' ? (
        <g stroke="#b87624" strokeWidth="4" strokeLinecap="round">
          <circle cx="60" cy="60" r="26" fill="#f9d05b" />
          <path d="M60 16v12M60 92v12M16 60h12M92 60h12M29 29l9 9M82 82l9 9M91 29l-9 9M38 82l-9 9" />
        </g>
      ) : (
        <g stroke="#507385" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 72h54a16 16 0 0 0 2-32 22 22 0 0 0-42-6 18 18 0 0 0-14 38Z" fill="#c2dce8" />
          <path d="M44 82l-5 14M62 82l-5 14M80 82l-5 14" stroke="#6aa9cc" strokeWidth="4.5" />
        </g>
      )}
    </svg>
  );
}

export function ForestArt() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <g stroke="#466844" strokeWidth="3.2" strokeLinejoin="round">
        <ellipse cx="60" cy="96" rx="46" ry="14" fill="#9bc782" />
        <rect x="34" y="64" width="10" height="28" rx="4" fill="#9e6d45" />
        <circle cx="39" cy="52" r="22" fill="#77b368" />
        <rect x="74" y="60" width="12" height="32" rx="4" fill="#9e6d45" />
        <circle cx="80" cy="46" r="24" fill="#639e58" />
      </g>
    </svg>
  );
}

export function DaisyBloomArt({ shadow = false, ...props }: ArtProps & { shadow?: boolean }) {
  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" {...props}>
      {shadow && <ellipse cx="40" cy="68" rx="18" ry="5" fill="#37593c" opacity=".16" />}
      <g transform="translate(40 38)" strokeLinejoin="round">
        <ellipse
          cx="-14"
          cy="11"
          rx="5.6"
          ry="9.5"
          transform="rotate(-48 -14 11)"
          fill="#7ca17f"
          stroke="#527456"
          strokeWidth="2"
        />
        <ellipse
          cx="14"
          cy="11"
          rx="5.6"
          ry="9.5"
          transform="rotate(48 14 11)"
          fill="#7ca17f"
          stroke="#527456"
          strokeWidth="2"
        />
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-13"
            rx="5.6"
            ry="9"
            transform={`rotate(${deg})`}
            fill="#fff9ec"
            stroke="#cfbfa4"
            strokeWidth="2"
          />
        ))}
        <circle cx="0" cy="0" r="8.8" fill="#ffd66b" stroke="#c08a24" strokeWidth="2.1" />
        <circle cx="-2.5" cy="-2.5" r="2.2" fill="#fff8df" />
      </g>
    </svg>
  );
}

export function MeadowDaisyPatchArt({
  daisies = {},
  ...props
}: ArtProps & { daisies?: Partial<Record<Animal, boolean>> }) {
  const activeCount = (['rabbit', 'bear', 'squirrel'] as const).filter((a) => daisies[a]).length;
  return (
    <svg viewBox="0 0 132 94" aria-hidden="true" overflow="visible" {...props}>
      <ellipse cx="66" cy="82" rx="48" ry="9" fill="#3b5e3d" opacity=".17" />
      {/* Lush meadow grass tuft */}
      <g stroke="#4a6f45" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M20 79c4-15 16-24 27-17 6-13 24-15 33-4 10-9 25-3 28 11 9-3 15 4 11 10Z"
          fill="#7eb672"
        />
        <path
          d="M30 80c3-10 13-14 21-8 6-9 19-9 25 0 8-5 19 0 20 8Z"
          fill="#95ca87"
          stroke="none"
        />
        <path
          d="M44 74Q40 53 34 44M66 74Q66 50 67 38M88 74Q92 54 98 46"
          fill="none"
          stroke="#55824e"
          strokeWidth="3"
        />
      </g>
      {/* Three blooming daisies corresponding to rabbit, bear, squirrel */}
      {(
        [
          { animal: 'rabbit', x: 34, y: 44, rot: -14, scale: 0.84 },
          { animal: 'bear', x: 67, y: 35, rot: 4, scale: 0.96 },
          { animal: 'squirrel', x: 98, y: 46, rot: 15, scale: 0.84 },
        ] as const
      ).map(({ animal, x, y, rot, scale }) => {
        const gifted = Boolean(daisies[animal]);
        return (
          <g
            key={animal}
            data-patch-daisy={animal}
            data-gifted={gifted ? 'true' : 'false'}
            transform={`translate(${x} ${y}) rotate(${rot}) scale(${gifted ? scale * 0.88 : scale})`}
            opacity={gifted ? 0.86 : 1}
          >
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-11.5"
                rx="4.8"
                ry="7.8"
                transform={`rotate(${deg})`}
                fill={gifted ? '#fff5dc' : '#fffdf4'}
                stroke={gifted ? '#d8be84' : '#cfbfa4'}
                strokeWidth="1.8"
              />
            ))}
            <circle
              cx="0"
              cy="0"
              r="7.5"
              fill={gifted ? '#ffcf54' : '#ffd86b'}
              stroke="#be8722"
              strokeWidth="1.9"
            />
            <circle cx="-2.2" cy="-2.2" r="1.9" fill="#fff9e2" />
          </g>
        );
      })}
      {activeCount > 0 && (
        <g className="daisy-patch-sparkles" fill="#ffe27a" stroke="#c88d28" strokeWidth="1.3">
          <path d="M22 24l2.2 4.8 4.8 2.2-4.8 2.2-2.2 4.8-2.2-4.8-4.8-2.2 4.8-2.2Z" />
          <path d="M110 22l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8Z" />
        </g>
      )}
    </svg>
  );
}
