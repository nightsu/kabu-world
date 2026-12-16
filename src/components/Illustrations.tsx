export {
  FoodArt,
  PicnicCupArt,
  AnimalArt,
  BasketArt,
  OpenBasketBackdropArt,
  UmbrellaArt,
  BlanketArt,
  ButterflyArt,
  FrogArt,
  OwlArt,
  DaisyBloomArt,
  MeadowDaisyPatchArt,
} from './SvgArtwork';

export function CameraCountdownBadge({ stage }: { stage: string }) {
  if (!stage.startsWith('countdown-') && stage !== 'cheese') return null;
  if (stage === 'cheese') {
    return (
      <span
        key={stage}
        className="camera-countdown-badge camera-countdown-cheese"
        role="img"
        aria-label="茄子"
      >
        <SmileCameraIcon className="camera-cheese-icon" />
      </span>
    );
  }
  const count = Number(stage.split('-')[1]) || 1;
  return (
    <span key={stage} className="camera-countdown-badge" role="img" aria-label={String(count)}>
      <span className="sr-only">{count}</span>
      <svg className="camera-dots-icon" viewBox="0 0 84 36" fill="none" aria-hidden="true">
        {Array.from({ length: count }).map((_, idx) => {
          const spacing = 24;
          const startX = 42 - ((count - 1) * spacing) / 2;
          const cx = startX + idx * spacing;
          return (
            <g key={idx}>
              <circle cx={cx} cy="18" r="9.5" fill="#ffd454" stroke="#b97b28" strokeWidth="2.4" />
              <circle cx={cx - 3} cy="15" r="2.2" fill="#fffaf0" />
            </g>
          );
        })}
      </svg>
    </span>
  );
}

export function SmileCameraIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Sunny Starburst Rays */}
      <path
        d="M32 3 L35 10 L32 8 L29 10 Z M54 11 L50 18 L48 15 L45 16 Z M10 11 L19 16 L16 15 L14 18 Z"
        fill="#ffd559"
      />
      <circle cx="11" cy="34" r="3" fill="#ff9ca6" />
      <circle cx="53" cy="34" r="3" fill="#82decb" />
      {/* Friendly Cream & Coral Camera Body */}
      <rect
        x="10"
        y="18"
        width="44"
        height="34"
        rx="11"
        fill="#fffaf0"
        stroke="#c97d68"
        strokeWidth="3"
      />
      <path
        d="M22 18 L25 12 H39 L42 18 Z"
        fill="#f7cf65"
        stroke="#c97d68"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <circle cx="46" cy="25" r="3" fill="#f38b7d" />
      {/* Smiling Lens Face */}
      <circle cx="32" cy="35" r="11.5" fill="#ffe9a8" stroke="#b97845" strokeWidth="2.6" />
      <path
        d="M26.5 33.5 Q28.5 30.5 30.5 33.5 M33.5 33.5 Q35.5 30.5 37.5 33.5"
        stroke="#6d482e"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M27.5 38.5 Q32 42.5 36.5 38.5"
        stroke="#6d482e"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Sprout({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path
        d="M16 27V16M16 21C3 23 3 9 4 7c11-1 14 6 12 14ZM16 15C15 4 23 2 29 4c0 8-5 13-13 11Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Icon({
  name,
  className = '',
}: {
  name:
    | 'sound'
    | 'mute'
    | 'arrow'
    | 'back'
    | 'camera'
    | 'download'
    | 'heart'
    | 'check'
    | 'refresh'
    | 'sun'
    | 'rain'
    | 'expand'
    | 'compress'
    | 'close'
    | 'home'
    | 'plus'
    | 'speaker';
  className?: string;
}) {
  const paths = {
    sound: (
      <>
        <path d="m11 5-5 4H3v6h3l5 4V5Z" />
        <path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" />
      </>
    ),
    mute: (
      <>
        <path d="m11 5-5 4H3v6h3l5 4V5Z" />
        <path d="m16 9 5 6m0-6-5 6" />
      </>
    ),
    arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
    back: <path d="M20 12H5m6-6-6 6 6 6" />,
    camera: (
      <>
        <path d="M4 6h4l2-3h4l2 3h4v14H4Z" />
        <circle cx="12" cy="12.5" r="4" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
      </>
    ),
    heart: <path d="M12 20 3.5 12C-3 5 8 0 12 7c4-7 15-2 8.5 5L12 20Z" />,
    check: <path d="m5 12 4 4L20 5" />,
    refresh: (
      <>
        <path d="M20 8A9 9 0 1 0 21 15M20 3v6h-6" />
      </>
    ),
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
      </>
    ),
    rain: (
      <>
        <path d="M5 15a5 5 0 0 1 1-10 6 6 0 0 1 11 1 4 4 0 0 1 2 8H5m2 4-1 3m7-3-1 3m7-3-1 3" />
      </>
    ),
    expand: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
    compress: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
    close: <path d="M6 6 18 18M18 6 6 18" />,
    home: (
      <>
        <path d="M3 11.5 12 4l9 7.5" />
        <path d="M6 9.5V20h12V9.5" />
        <path d="M10 20v-5.5h4V20" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    speaker: (
      <>
        <path d="M5 10v4h3l4.5 3.5v-11L8 10H5Z" />
        <path d="M16 9.2a4.2 4.2 0 0 1 0 5.6M18.6 6.8a7.4 7.4 0 0 1 0 10.4" />
      </>
    ),
  };
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
