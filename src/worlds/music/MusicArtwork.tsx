import type { SongId, TimbreId } from './songs';

export function FreePlayIcon() {
  return (
    <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
      <rect
        x="6"
        y="13"
        width="32"
        height="22"
        rx="6"
        fill="#FFFDF8"
        stroke="#7E6655"
        strokeWidth="2.4"
      />
      <rect x="9" y="27" width="6" height="6" rx="1.5" fill="#F39C82" />
      <rect x="16" y="27" width="6" height="6" rx="1.5" fill="#F5D678" />
      <rect x="23" y="27" width="6" height="6" rx="1.5" fill="#93CE9A" />
      <rect x="30" y="27" width="5" height="6" rx="1.5" fill="#99AEE8" />
      <rect x="13.5" y="13" width="4.5" height="12" rx="1.5" fill="#4A3E38" />
      <rect x="21" y="13" width="4.5" height="12" rx="1.5" fill="#4A3E38" />
      <rect x="28.5" y="13" width="4.5" height="12" rx="1.5" fill="#4A3E38" />
      <path
        d="M14 9c3-4 13-4 16 0"
        fill="none"
        stroke="#E59B6F"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SongIcon({ songId }: { songId: SongId }) {
  switch (songId) {
    case 'ode':
      // Joyful Sun Wreath
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <circle cx="22" cy="22" r="10.5" fill="#FFD966" stroke="#C98A2C" strokeWidth="2.2" />
          <g stroke="#EFA641" strokeWidth="2.6" strokeLinecap="round">
            <line x1="22" y1="5" x2="22" y2="9" />
            <line x1="22" y1="35" x2="22" y2="39" />
            <line x1="5" y1="22" x2="9" y2="22" />
            <line x1="35" y1="22" x2="39" y2="22" />
            <line x1="10" y1="10" x2="13" y2="13" />
            <line x1="31" y1="31" x2="34" y2="34" />
            <line x1="34" y1="10" x2="31" y2="13" />
            <line x1="13" y1="31" x2="10" y2="34" />
          </g>
          <circle cx="18.5" cy="20.5" r="1.4" fill="#6E4B1F" />
          <circle cx="25.5" cy="20.5" r="1.4" fill="#6E4B1F" />
          <path
            d="M18.5 24.5q3.5 3 7 0"
            fill="none"
            stroke="#6E4B1F"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'hands':
      // Holding Hands Heart
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <path
            d="M22 35C22 35 8 26.2 8 16.5C8 12.2 11.4 9 15.4 9C18.2 9 20.6 10.6 22 13C23.4 10.6 25.8 9 28.6 9C32.6 9 36 12.2 36 16.5C36 26.2 22 35 22 35Z"
            fill="#F69EB0"
            stroke="#C75E76"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="16.5" cy="18" r="2.2" fill="#FFF7F0" />
          <circle cx="27.5" cy="18" r="2.2" fill="#FFF7F0" />
          <path
            d="M16.5 23q5.5 3.5 11 0"
            fill="none"
            stroke="#FFF7F0"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'daoxiang':
      // Golden Rice Ear
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <path
            d="M14 37C16 27 22 18 31 9"
            fill="none"
            stroke="#9B7A2F"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <ellipse
            cx="22"
            cy="18"
            rx="4.5"
            ry="2.6"
            transform="rotate(-38 22 18)"
            fill="#F3C964"
            stroke="#B68B2E"
            strokeWidth="1.6"
          />
          <ellipse
            cx="28"
            cy="16"
            rx="4.5"
            ry="2.6"
            transform="rotate(24 28 16)"
            fill="#F7D57E"
            stroke="#B68B2E"
            strokeWidth="1.6"
          />
          <ellipse
            cx="18"
            cy="24"
            rx="4.8"
            ry="2.7"
            transform="rotate(-38 18 24)"
            fill="#F3C964"
            stroke="#B68B2E"
            strokeWidth="1.6"
          />
          <ellipse
            cx="24"
            cy="23"
            rx="4.8"
            ry="2.7"
            transform="rotate(24 24 23)"
            fill="#F7D57E"
            stroke="#B68B2E"
            strokeWidth="1.6"
          />
          <ellipse
            cx="27"
            cy="10"
            rx="4"
            ry="2.4"
            transform="rotate(-48 27 10)"
            fill="#FCE094"
            stroke="#B68B2E"
            strokeWidth="1.6"
          />
          <path
            d="M15 36q-5-3-7-8"
            fill="none"
            stroke="#7CB373"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M18 35q6-1 10-5"
            fill="none"
            stroke="#7CB373"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'twinkle':
      // Smiling Star
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <path
            d="M22 6l4.6 9.5 10.4 1.5-7.5 7.3 1.8 10.3L22 29.7l-9.3 4.9 1.8-10.3L7 17l10.4-1.5Z"
            fill="#FFE27A"
            stroke="#C9942A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="21" r="1.4" fill="#6E4E1B" />
          <circle cx="25" cy="21" r="1.4" fill="#6E4E1B" />
          <path
            d="M19.5 24.5q2.5 2.2 5 0"
            fill="none"
            stroke="#6E4E1B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'tiger':
      // Cute Little Tiger
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <circle cx="12" cy="13" r="5" fill="#F2A45A" stroke="#9C5B24" strokeWidth="2" />
          <circle cx="32" cy="13" r="5" fill="#F2A45A" stroke="#9C5B24" strokeWidth="2" />
          <circle cx="22" cy="23" r="13" fill="#F6B26B" stroke="#9C5B24" strokeWidth="2.2" />
          <path
            d="M22 10v5M18 11.5l1.5 3.5M26 11.5l-1.5 3.5"
            stroke="#8C4E1D"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <ellipse cx="22" cy="27" rx="6.5" ry="4.8" fill="#FFF4DE" />
          <circle cx="17" cy="21.5" r="1.7" fill="#4A2E1B" />
          <circle cx="27" cy="21.5" r="1.7" fill="#4A2E1B" />
          <polygon points="22,24.5 20,26.8 24,26.8" fill="#C96452" />
        </svg>
      );
    case 'young':
      // Sparkling Diamond ("Diamonds, brilliant..." — Young and Beautiful)
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <polygon
            points="14,12 30,12 36,20 22,35 8,20"
            fill="#E3C7F7"
            stroke="#8B5CB0"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="14,12 22,20 30,12" fill="#F6EBFF" />
          <polygon points="22,20 36,20 22,35" fill="#CFA6EE" opacity="0.72" />
          <path
            d="M8 20h28M14 12l8 8 8-8M16 20l6 15 6-15"
            fill="none"
            stroke="#8B5CB0"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M34 8v4M32 10h4M10 9v3M8.5 10.5h3"
            stroke="#E3A336"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'canon':
      // Classical Storybook Harp (Canon in C)
      return (
        <svg viewBox="0 0 44 44" className="music-svg-icon" aria-hidden="true">
          <path
            d="M14 9c6 0 11 4 17 5 1.5 0.3 2.5 1.4 2.2 3L29 34H13V11c0-1.1 0.5-2 1-2Z"
            fill="#F4D79A"
            stroke="#9C6E36"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 13v19M20.5 14v18M24.5 15.5v16.5M28 17v15"
            stroke="#FFFBF0"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <rect
            x="10.5"
            y="33"
            width="22"
            height="4"
            rx="2"
            fill="#D49E5A"
            stroke="#8B5E28"
            strokeWidth="1.6"
          />
        </svg>
      );
  }
}

export function TimbreIcon({ timbre }: { timbre: TimbreId }) {
  switch (timbre) {
    case 'piano':
      return (
        <svg viewBox="0 0 36 36" className="music-svg-icon" aria-hidden="true">
          <rect
            x="5"
            y="9"
            width="26"
            height="19"
            rx="4"
            fill="#FFFDF8"
            stroke="#7A5A43"
            strokeWidth="2.2"
          />
          <line x1="13.5" y1="9" x2="13.5" y2="28" stroke="#D9CBB8" strokeWidth="1.5" />
          <line x1="22.5" y1="9" x2="22.5" y2="28" stroke="#D9CBB8" strokeWidth="1.5" />
          <rect x="11" y="9" width="4.5" height="11" rx="1.5" fill="#4B3E36" />
          <rect x="20.5" y="9" width="4.5" height="11" rx="1.5" fill="#4B3E36" />
        </svg>
      );
    case 'violin':
      return (
        <svg viewBox="0 0 36 36" className="music-svg-icon" aria-hidden="true">
          {/* Violin body tilted gracefully */}
          <g transform="rotate(-32 18 18)">
            <path
              d="M18 11c-3.4 0-5.4 2.1-4.8 4.9.3 1.4 1.3 2.1 1.3 3.1 0 1-1.6 1.8-1.8 4-.3 3.2 2 5.8 5.3 5.8s5.6-2.6 5.3-5.8c-.2-2.2-1.8-3-1.8-4 0-1 1-1.7 1.3-3.1.6-2.8-1.4-4.9-4.8-4.9Z"
              fill="#D4745E"
              stroke="#7A3628"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Neck & scroll */}
            <rect x="16.8" y="4.5" width="2.4" height="8" rx="1.1" fill="#5A372A" />
            <circle cx="18" cy="4" r="1.8" fill="#7A3628" />
            {/* F-holes & bridge */}
            <path
              d="M15.4 18.5v2.6M20.6 18.5v2.6"
              stroke="#5A281E"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <rect x="16.2" y="21.4" width="3.6" height="1.4" rx="0.6" fill="#F8E2C4" />
            <rect x="16.6" y="24.2" width="2.8" height="3.2" rx="1" fill="#462920" />
          </g>
          {/* Bow */}
          <line
            x1="7"
            y1="29"
            x2="29"
            y2="11"
            stroke="#B68346"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'guitar':
      return (
        <svg viewBox="0 0 36 36" className="music-svg-icon" aria-hidden="true">
          <g transform="rotate(-34 18 18)">
            {/* Acoustic guitar body */}
            <path
              d="M18 12.2c-3.5 0-5.4 2.1-4.7 4.7.3 1.1 1 1.7 1 2.5 0 .9-1.9 1.9-2.1 4.3-.3 3.4 2.2 6.1 5.8 6.1s6.1-2.7 5.8-6.1c-.2-2.4-2.1-3.4-2.1-4.3 0-.8.7-1.4 1-2.5.7-2.6-1.2-4.7-4.7-4.7Z"
              fill="#E9B26B"
              stroke="#8A5524"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Neck & headstock */}
            <rect x="16.6" y="3.5" width="2.8" height="10" rx="1.2" fill="#7D4C26" />
            <rect x="15.8" y="2.2" width="4.4" height="3" rx="1.1" fill="#633A1B" />
            {/* Soundhole & bridge */}
            <circle cx="18" cy="18.6" r="2.7" fill="#593318" stroke="#FCE5BE" strokeWidth="1.1" />
            <rect x="15.4" y="23.5" width="5.2" height="1.8" rx="0.8" fill="#593318" />
          </g>
        </svg>
      );
    case 'ukulele':
      return (
        <svg viewBox="0 0 36 36" className="music-svg-icon" aria-hidden="true">
          <g transform="rotate(-28 18 18)">
            {/* Compact round pineapple/figure-8 ukulele */}
            <path
              d="M18 14c-3.1 0-4.8 1.9-4.2 4.1.2.8.8 1.3.8 1.9 0 .8-1.6 1.6-1.8 3.6-.3 2.9 1.9 5.2 5.2 5.2s5.5-2.3 5.2-5.2c-.2-2-1.8-2.8-1.8-3.6 0-.6.6-1.1.8-1.9.6-2.2-1.1-4.1-4.2-4.1Z"
              fill="#7CD0B4"
              stroke="#3A806A"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Short ukulele neck & headstock */}
            <rect x="16.8" y="6.2" width="2.4" height="8.5" rx="1.1" fill="#A66D3E" />
            <rect x="16" y="4.5" width="4" height="2.8" rx="1.1" fill="#85522B" />
            {/* Soundhole with sunny flower ring */}
            <circle cx="18" cy="19.8" r="2.3" fill="#3B5B4F" stroke="#FFF3C9" strokeWidth="1.2" />
            <rect x="15.8" y="24" width="4.4" height="1.6" rx="0.7" fill="#7D4C26" />
          </g>
          {/* Little sunny sparkle */}
          <circle cx="27.5" cy="9.5" r="2.2" fill="#FFD966" stroke="#C88B22" strokeWidth="1.2" />
        </svg>
      );
  }
}

export function ChordModeIcon() {
  return (
    <svg viewBox="0 0 36 36" className="music-svg-icon" aria-hidden="true">
      {/* Three stacked colorful notes symbolizing a rich chord */}
      <circle cx="11.5" cy="24.5" r="3.4" fill="#F39C82" stroke="#8F4C38" strokeWidth="1.7" />
      <circle cx="18.5" cy="21" r="3.4" fill="#F5D678" stroke="#8E6F1E" strokeWidth="1.7" />
      <circle cx="25.5" cy="17.5" r="3.4" fill="#7EC4D9" stroke="#3E7488" strokeWidth="1.7" />
      <path
        d="M14.5 23.5V11l14-4v10"
        fill="none"
        stroke="#6B4D38"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="21.5"
        y1="20"
        x2="21.5"
        y2="9"
        stroke="#6B4D38"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DrumModeIcon() {
  return (
    <svg viewBox="0 0 36 36" className="music-svg-icon" aria-hidden="true">
      {/* Crossed wooden drumsticks + round tips above drumhead */}
      <g stroke="#7A4C2A" strokeWidth="2.1" strokeLinecap="round">
        <line x1="8" y1="6.5" x2="19.5" y2="14.5" />
        <line x1="28" y1="6.5" x2="16.5" y2="14.5" />
      </g>
      <circle cx="19.8" cy="14.7" r="2.1" fill="#FCE5BE" stroke="#7A4C2A" strokeWidth="1.3" />
      <circle cx="16.2" cy="14.7" r="2.1" fill="#FCE5BE" stroke="#7A4C2A" strokeWidth="1.3" />
      {/* Warm wooden parade snare shell */}
      <path
        d="M7.5 16.8v9.4c0 2.6 4.7 4.6 10.5 4.6s10.5-2 10.5-4.6v-9.4Z"
        fill="#E88B6E"
        stroke="#7D3B2A"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Zigzag tension cord */}
      <path
        d="M8.4 20.5l3.2 5.4 3.2-5.2 3.2 5.4 3.2-5.4 3.2 5.2 3.2-5.4"
        fill="none"
        stroke="#FFF6E5"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bottom wood rim */}
      <path
        d="M7.5 25.8c0 2.6 4.7 4.6 10.5 4.6s10.5-2 10.5-4.6"
        fill="none"
        stroke="#C9924A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Cream drumhead & rim */}
      <ellipse
        cx="18"
        cy="16.8"
        rx="10.5"
        ry="4.1"
        fill="#FFFBF2"
        stroke="#8C5430"
        strokeWidth="1.9"
      />
      <ellipse cx="18" cy="16.8" rx="6.8" ry="2.2" fill="#F6EAD4" />
    </svg>
  );
}

export function StageMiniDrumArt({
  activePiece,
}: {
  activePiece: 'kick' | 'snare' | 'shaker' | 'chime' | null;
}) {
  const isCymbalHit = activePiece === 'shaker' || activePiece === 'chime';
  const isDrumHit = activePiece === 'kick' || activePiece === 'snare';
  return (
    <svg
      viewBox="0 0 88 64"
      className={`music-stage-drum-svg ${isDrumHit ? 'is-drum-hit' : ''} ${isCymbalHit ? 'is-cymbal-hit' : ''}`}
      aria-hidden="true"
    >
      {/* Brass mini crash/hi-hat stand on right */}
      <line
        x1="67"
        y1="15"
        x2="65"
        y2="52"
        stroke="#8E6842"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M58 53l7-4 7 4"
        fill="none"
        stroke="#8E6842"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g className="music-stage-cymbal">
        <ellipse
          cx="67"
          cy="14"
          rx="13.5"
          ry="4.2"
          transform="rotate(-8 67 14)"
          fill="#F9D667"
          stroke="#A8741E"
          strokeWidth="1.9"
        />
        <ellipse cx="67" cy="13.2" rx="4" ry="1.6" transform="rotate(-8 67 13.2)" fill="#FFF4BD" />
      </g>

      {/* Wooden tom/snare stand */}
      <path
        d="M24 55l12-9 12 9M36 41v12"
        fill="none"
        stroke="#8E6842"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Storybook wooden snare drum */}
      <g className="music-stage-snare">
        <path
          d="M17 27v13c0 4.2 8.5 7.4 19 7.4s19-3.2 19-7.4V27Z"
          fill="#E5886B"
          stroke="#7A3A29"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M19 31.5l5.6 9 5.7-8.8 5.7 9 5.7-9 5.6 8.8 5.7-9"
          fill="none"
          stroke="#FFF6E6"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <ellipse
          cx="36"
          cy="27"
          rx="19"
          ry="6.6"
          fill="#FFFDF6"
          stroke="#8B532F"
          strokeWidth="2.1"
        />
        <ellipse cx="36" cy="27" rx="12" ry="3.6" fill="#F5E7CE" />
      </g>

      {/* Animated drumstick bounce */}
      <g className="music-stage-stick-left">
        <line
          x1="15"
          y1="14"
          x2="31"
          y2="25"
          stroke="#7A4C2A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="31.5" cy="25.3" r="2.5" fill="#FCE5BE" stroke="#7A4C2A" strokeWidth="1.3" />
      </g>
      <g className="music-stage-stick-right">
        <line
          x1="54"
          y1="13"
          x2="41"
          y2="25"
          stroke="#7A4C2A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="40.5" cy="25.3" r="2.5" fill="#FCE5BE" stroke="#7A4C2A" strokeWidth="1.3" />
      </g>
    </svg>
  );
}

export function DemoPlayIcon({ playing }: { playing: boolean }) {
  if (playing) {
    return (
      <svg viewBox="0 0 32 32" className="music-svg-icon" aria-hidden="true">
        <rect x="9" y="9" width="14" height="14" rx="3.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="music-svg-icon" aria-hidden="true">
      <path
        d="M11 8.5L24.5 16L11 23.5Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ReplayIcon() {
  return (
    <svg viewBox="0 0 32 32" className="music-svg-icon" aria-hidden="true">
      <path
        d="M23.5 15.5a7.5 7.5 0 1 1-2.2-5.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M21 6.5l3.2 4.3-5.2.6Z" fill="currentColor" />
    </svg>
  );
}

export function TargetKeyStar() {
  return (
    <svg viewBox="0 0 36 36" className="piano-target-star" aria-hidden="true">
      {/* Soft cream sticker outline so the warm-gold star pops cleanly on yellow & cool keys alike */}
      <path
        d="M18 4.4l3.8 7.8 8.6 1.25-6.2 6.05 1.46 8.55L18 24l-7.66 4.05 1.46-8.55-6.2-6.05 8.6-1.25Z"
        fill="none"
        stroke="#FFFDF6"
        strokeWidth="4.6"
        strokeLinejoin="round"
      />
      <path
        d="M18 4.4l3.8 7.8 8.6 1.25-6.2 6.05 1.46 8.55L18 24l-7.66 4.05 1.46-8.55-6.2-6.05 8.6-1.25Z"
        fill="#FFD85C"
        stroke="#B87A1E"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Gentle inner specular highlight */}
      <path
        d="M18 8.6l1.7 3.6 3.9.55-2.8 2.75"
        fill="none"
        stroke="#FFF6CF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
    </svg>
  );
}

export function HomeMusicCardArt() {
  return (
    <svg viewBox="0 0 260 190" className="home-music-art-svg" aria-hidden="true">
      <defs>
        <linearGradient id="hmBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6C39A" />
          <stop offset="100%" stopColor="#C89665" />
        </linearGradient>
      </defs>
      {/* Floating music notes */}
      <g opacity="0.9">
        <ellipse cx="64" cy="48" rx="8" ry="6" transform="rotate(-18 64 48)" fill="#F39C82" />
        <path
          d="M70 46V24c6 2 10 5 11 10"
          fill="none"
          stroke="#8F4E3A"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <ellipse cx="192" cy="42" rx="7.5" ry="5.5" transform="rotate(-16 192 42)" fill="#9E8CE0" />
        <ellipse cx="212" cy="36" rx="7.5" ry="5.5" transform="rotate(-16 212 36)" fill="#7EC4D9" />
        <path
          d="M198 40V20l20-5v20"
          fill="none"
          stroke="#535D88"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* Warm sparkle */}
      <path
        d="M132 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
        fill="#FFD966"
        stroke="#C98A2C"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Mini wooden storybook piano */}
      <rect
        x="26"
        y="66"
        width="208"
        height="106"
        rx="20"
        fill="url(#hmBody)"
        stroke="#8B603A"
        strokeWidth="3.5"
      />
      {/* Speakers */}
      <circle cx="52" cy="86" r="11" fill="#7D5534" stroke="#5B3C22" strokeWidth="2.2" />
      <circle cx="52" cy="86" r="5" fill="#F5DCB8" />
      <circle cx="208" cy="86" r="11" fill="#7D5534" stroke="#5B3C22" strokeWidth="2.2" />
      <circle cx="208" cy="86" r="5" fill="#F5DCB8" />
      {/* Rainbow LED */}
      <rect x="76" y="79" width="108" height="14" rx="7" fill="#573E30" />
      <rect x="82" y="83" width="22" height="6" rx="3" fill="#F39C82" />
      <rect x="108" y="83" width="22" height="6" rx="3" fill="#F5D678" />
      <rect x="134" y="83" width="22" height="6" rx="3" fill="#93CE9A" />
      <rect x="160" y="83" width="18" height="6" rx="3" fill="#B9A7F0" />
      {/* White keys + macaron rainbow tips */}
      {[
        { x: 38, color: '#EE858B' },
        { x: 64, color: '#F4AF76' },
        { x: 90, color: '#EED46C' },
        { x: 116, color: '#93CE9A' },
        { x: 142, color: '#7EC4D9' },
        { x: 168, color: '#99AEE8' },
        { x: 194, color: '#C1A3E2' },
      ].map((k) => (
        <g key={k.x}>
          <rect
            x={k.x}
            y="102"
            width="24"
            height="60"
            rx="5"
            fill="#FFFDF8"
            stroke="#CBBBA6"
            strokeWidth="1.8"
          />
          <rect x={k.x + 3} y="148" width="18" height="10" rx="3.5" fill={k.color} />
        </g>
      ))}
      {/* Black keys */}
      {[56, 82, 134, 160, 186].map((bx) => (
        <rect
          key={bx}
          x={bx}
          y="102"
          width="14"
          height="34"
          rx="4"
          fill="#463D38"
          stroke="#2D2623"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}
