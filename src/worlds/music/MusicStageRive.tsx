import { useEffect, useImperativeHandle, useRef, useState, type RefObject } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import AnimalPuppet, { type Puppets } from '../../components/AnimalPuppet';
import { AnimalArt } from '../../components/SvgArtwork';
import {
  initRiveRuntime,
  loadRiveBuffer,
  preloadRiveAssets,
  waitForFirstRiveFrame,
} from '../../lib/riveLoader';
import rabbitUrl from '../../assets/rive/rabbit.riv?url';
import bearUrl from '../../assets/rive/bear.riv?url';
import squirrelUrl from '../../assets/rive/squirrel.riv?url';
import { TIMBRE_BY_ID, type TimbreId } from './songs';

// Optional pre-compiled music-stage.riv: discovered via glob so builds succeed cleanly
// even before `rive login && npm run rive:music` publishes the binary locally.
const musicStageGlob = import.meta.glob<string>('../../assets/rive/music-stage.riv', {
  eager: true,
  query: '?url',
  import: 'default',
});
const MUSIC_STAGE_URL = Object.values(musicStageGlob)[0] ?? null;

export const MUSIC_RIVE_URLS: readonly string[] = [
  ...(MUSIC_STAGE_URL ? [MUSIC_STAGE_URL] : []),
  rabbitUrl,
  bearUrl,
  squirrelUrl,
];

export function preloadMusicRiveAssets(): Promise<void> {
  return preloadRiveAssets(MUSIC_RIVE_URLS);
}

export interface MusicStageController {
  notifyNoteHit: (pitch: number, clientX: number | null, clientY: number | null) => void;
  triggerCelebration: () => void;
}

interface FloatingNote {
  id: number;
  xPercent: number;
  color: string;
  double: boolean;
}

const NOTE_COLORS = ['#F39C82', '#F5D678', '#93CE9A', '#7EC4D9', '#C1A3E2', '#EA9EC6'];

function MusicStageRiveCanvas({
  buffer,
  timbre,
  isPlaying,
  isDemoMode,
  isCelebrating,
  lastPitch,
  hitCounter,
  celebrationCount,
  paused,
  reducedMotion,
}: {
  buffer: ArrayBuffer;
  timbre: TimbreId;
  isPlaying: boolean;
  isDemoMode: boolean;
  isCelebrating: boolean;
  lastPitch: number;
  hitCounter: number;
  celebrationCount: number;
  paused: boolean;
  reducedMotion: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const trackToggle = useRef(false);
  const lastHitMs = useRef(0);
  const prevCeleb = useRef(celebrationCount);

  const { rive, canvas, RiveComponent } = useRive(
    {
      buffer,
      artboard: 'MusicStage',
      stateMachine: 'MusicStageSM',
      autoplay: !reducedMotion,
      autoBind: true,
      layout: new Layout({
        fit: Fit.Cover,
        alignment: Alignment.BottomCenter,
      }),
      onLoad: () => setLoaded(true),
      onLoadError: () => setFailed(true),
    },
    {
      useOffscreenRenderer: true,
      customDevicePixelRatio:
        typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    },
  );

  const vm = loaded ? rive?.viewModelInstance : undefined;

  useEffect(() => {
    if (!loaded || !rive || !vm || failed) return;
    let active = true;
    void waitForFirstRiveFrame(rive, requestAnimationFrame).then(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [loaded, rive, vm, failed]);

  useEffect(() => {
    if (!loaded || !rive || failed) return;
    if ((paused || reducedMotion) && ready) {
      rive.pause();
      return;
    }
    rive.resizeDrawingSurfaceToCanvas();
    if (!reducedMotion) {
      rive.play('MusicStageSM');
    } else {
      rive.drawFrame();
    }
  }, [loaded, rive, paused, reducedMotion, ready, failed]);

  useEffect(() => {
    if (!loaded || !rive || !canvas || failed || typeof ResizeObserver === 'undefined') return;
    const target = canvas.parentElement ?? canvas;
    const observer = new ResizeObserver(() => {
      rive.resizeDrawingSurfaceToCanvas();
      if (!rive.isPlaying) rive.drawFrame();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [loaded, rive, canvas, failed]);

  useEffect(() => {
    if (!vm || failed) return;
    const pPlaying = vm.boolean('isPlaying');
    const pDemo = vm.boolean('isDemoMode');
    const pCeleb = vm.boolean('isCelebrating');
    const pTimbre = vm.number('timbreIndex');
    const pPitch = vm.number('notePitch');
    if (pPlaying) pPlaying.value = isPlaying;
    if (pDemo) pDemo.value = isDemoMode;
    if (pCeleb) pCeleb.value = isCelebrating;
    if (pTimbre) pTimbre.value = TIMBRE_BY_ID[timbre].index;
    if (pPitch) pPitch.value = lastPitch;
  }, [vm, failed, isPlaying, isDemoMode, isCelebrating, timbre, lastPitch]);

  useEffect(() => {
    if (!vm || failed || hitCounter === 0) return;
    const now = performance.now();
    if (now - lastHitMs.current < 120) return;
    lastHitMs.current = now;
    trackToggle.current = !trackToggle.current;
    vm.trigger(trackToggle.current ? 'onNoteHitA' : 'onNoteHitB')?.trigger();
  }, [vm, failed, hitCounter]);

  useEffect(() => {
    if (!vm || failed || celebrationCount === prevCeleb.current) return;
    prevCeleb.current = celebrationCount;
    vm.trigger('onCelebration')?.trigger();
  }, [vm, failed, celebrationCount]);

  if (failed) return null;

  return (
    <div className="music-stage-rive-canvas" data-ready={ready} aria-hidden="true">
      <RiveComponent />
    </div>
  );
}

/**
 * Pure vector storybook concert backdrop matching art/rive/music-stage/scene.rml 1:1.
 * Acts as instant zero-flash base layer beneath Rive and full fallback if music-stage.riv is not yet published.
 */
function MusicStageVectorBackdrop({ isCelebrating }: { isCelebrating: boolean }) {
  return (
    <svg
      className="music-stage-vector-bg"
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="msSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EFEAF9" />
          <stop offset="62%" stopColor="#FAF6EC" />
          <stop offset="100%" stopColor="#E4F0DC" />
        </linearGradient>
        <linearGradient id="msMeadow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C4DFB5" />
          <stop offset="100%" stopColor="#9CC391" />
        </linearGradient>
        <radialGradient id="msGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF5CE" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFF5CE" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="520" fill="url(#msSky)" />
      <ellipse cx="600" cy="290" rx="320" ry="165" fill="url(#msGlow)" />

      {/* Clouds */}
      <g className="ms-cloud-left" opacity="0.88">
        <ellipse cx="310" cy="138" rx="60" ry="23" fill="#FFFDF8" />
        <ellipse cx="284" cy="124" rx="32" ry="21" fill="#FFFDF8" />
        <ellipse cx="332" cy="128" rx="27" ry="18" fill="#FFFDF8" />
      </g>
      <g className="ms-cloud-right" opacity="0.88">
        <ellipse cx="890" cy="150" rx="55" ry="21" fill="#FFFDF8" />
        <ellipse cx="870" cy="138" rx="29" ry="19" fill="#FFFDF8" />
      </g>

      {/* Distant Hills */}
      <ellipse cx="300" cy="398" rx="370" ry="110" fill="#D3E6C6" />
      <ellipse cx="920" cy="404" rx="380" ry="110" fill="#C9E0BA" />

      {/* Framing Trees */}
      <g className="ms-tree-left">
        <rect x="96" y="320" width="38" height="160" rx="12" fill="#A87C56" />
        <ellipse cx="101" cy="285" rx="75" ry="67" fill="#93BD8B" />
        <ellipse cx="151" cy="260" rx="60" ry="55" fill="#AAD09E" />
      </g>
      <g className="ms-tree-right">
        <rect x="1066" y="320" width="38" height="160" rx="12" fill="#A87C56" />
        <ellipse cx="1099" cy="285" rx="75" ry="67" fill="#93BD8B" />
        <ellipse cx="1049" cy="260" rx="60" ry="55" fill="#AAD09E" />
      </g>

      {/* Meadow & Wooden Bandstand */}
      <ellipse cx="600" cy="462" rx="740" ry="122" fill="url(#msMeadow)" />
      <ellipse cx="600" cy="472" rx="400" ry="42" fill="#EED5B2" stroke="#C49D6E" strokeWidth="3" />

      {/* Fairy String Lights Arch */}
      <g className="ms-fairy-lights">
        <path
          d="M 60 54 Q 600 162 1140 54"
          fill="none"
          stroke="#9A7B64"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="180" cy="80" r="11" fill="#FFE58F" />
        <circle cx="340" cy="108" r="12" fill="#FFB7C5" />
        <circle cx="505" cy="122" r="12" fill="#A8E2C2" />
        <circle cx="695" cy="122" r="12" fill="#9FD8F0" />
        <circle cx="860" cy="108" r="12" fill="#D3B8F4" />
        <circle cx="1020" cy="80" r="11" fill="#FFD38C" />
      </g>

      {/* Celebration Stars */}
      {isCelebrating && (
        <g className="ms-celebration-stars">
          <circle cx="310" cy="180" r="14" fill="#FFD966" />
          <circle cx="470" cy="130" r="11" fill="#FF9EB5" />
          <circle cx="600" cy="110" r="16" fill="#FFE58F" />
          <circle cx="730" cy="132" r="12" fill="#95D8B3" />
          <circle cx="890" cy="178" r="13" fill="#B9A7F0" />
        </g>
      )}
    </svg>
  );
}

interface MusicStageRiveProps {
  timbre: TimbreId;
  isPlaying: boolean;
  isDemoMode: boolean;
  isCelebrating: boolean;
  celebrationCount: number;
  speakingRole: string | null;
  reducedMotion: boolean;
  controllerRef: RefObject<MusicStageController | null>;
}

export function MusicStageRive({
  timbre,
  isPlaying,
  isDemoMode,
  isCelebrating,
  celebrationCount,
  speakingRole,
  reducedMotion,
  controllerRef,
}: MusicStageRiveProps) {
  const [stageBuffer, setStageBuffer] = useState<ArrayBuffer | null>(null);
  const [pageHidden, setPageHidden] = useState(false);
  const [lastPitch, setLastPitch] = useState(0.5);
  const [hitCounter, setHitCounter] = useState(0);
  const [floatingNotes, setFloatingNotes] = useState<FloatingNote[]>([]);

  const puppetsRef = useRef<Puppets>({});
  const bandmateElRefs = useRef<Record<'bear' | 'rabbit' | 'squirrel', HTMLDivElement | null>>({
    bear: null,
    rabbit: null,
    squirrel: null,
  });
  const bounceAnims = useRef<Record<'bear' | 'rabbit' | 'squirrel', Animation | null>>({
    bear: null,
    rabbit: null,
    squirrel: null,
  });
  const noteIdRef = useRef(1);
  const prevCelebRef = useRef(celebrationCount);

  useEffect(() => {
    const onVisibility = () => setPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!MUSIC_STAGE_URL) return;
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(MUSIC_STAGE_URL))
      .then((buf) => {
        if (active) setStageBuffer(buf);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useImperativeHandle(
    controllerRef,
    () => ({
      notifyNoteHit: (pitch: number, clientX: number | null, clientY: number | null) => {
        setLastPitch(pitch);
        setHitCounter((c) => c + 1);

        // Gaze tracking on all three Rive bandmates
        for (const puppet of Object.values(puppetsRef.current)) {
          puppet?.look(clientX, clientY, { touch: true });
        }

        // Natural parabolic squash-and-stretch bounce via WAAPI (never freezes mid-air on rapid notes)
        const triggerBounce = (who: 'bear' | 'rabbit' | 'squirrel') => {
          if (reducedMotion) return;
          const el = bandmateElRefs.current[who];
          if (!el || typeof el.animate !== 'function') return;
          bounceAnims.current[who]?.cancel();
          const tilt = who === 'bear' ? -1.4 : who === 'squirrel' ? 1.6 : 1.1;
          const lift = who === 'bear' ? -8 : who === 'squirrel' ? -11 : -10;
          bounceAnims.current[who] = el.animate(
            [
              { transform: 'translateY(0) scale(1, 1) rotate(0deg)', offset: 0 },
              {
                transform: 'translateY(1px) scale(1.03, 0.97) rotate(0deg)',
                offset: 0.14,
                easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
              },
              {
                transform: `translateY(${lift}px) scale(0.97, 1.04) rotate(${tilt}deg)`,
                offset: 0.48,
                easing: 'cubic-bezier(0.42, 0, 0.58, 1)',
              },
              {
                transform: 'translateY(1px) scale(1.025, 0.975) rotate(0deg)',
                offset: 0.82,
                easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
              },
              { transform: 'translateY(0) scale(1, 1) rotate(0deg)', offset: 1 },
            ],
            { duration: 360, fill: 'none' },
          );
        };
        if (pitch <= 0.42) triggerBounce('bear');
        if (pitch > 0.28 && pitch < 0.72) triggerBounce('rabbit');
        if (pitch >= 0.58) triggerBounce('squirrel');

        if (!reducedMotion) {
          const id = noteIdRef.current++;
          const xPercent = Math.max(12, Math.min(88, 14 + pitch * 72));
          const color = NOTE_COLORS[id % NOTE_COLORS.length]!;
          setFloatingNotes((prev) => [
            ...prev.slice(-7),
            { id, xPercent, color, double: id % 2 === 0 },
          ]);
          window.setTimeout(() => {
            setFloatingNotes((prev) => prev.filter((item) => item.id !== id));
          }, 900);
        }
      },
      triggerCelebration: () => {
        for (const puppet of Object.values(puppetsRef.current)) {
          puppet?.play('onJumpJoy');
        }
      },
    }),
    [reducedMotion],
  );

  useEffect(() => {
    if (celebrationCount === prevCelebRef.current) return;
    prevCelebRef.current = celebrationCount;
    for (const puppet of Object.values(puppetsRef.current)) {
      puppet?.play('onJumpJoy');
    }
  }, [celebrationCount]);

  useEffect(
    () => () => {
      bounceAnims.current.bear?.cancel();
      bounceAnims.current.rabbit?.cancel();
      bounceAnims.current.squirrel?.cancel();
    },
    [],
  );

  return (
    <div
      className={`music-stage ${isCelebrating ? 'is-celebrating' : ''}`}
      data-music-stage
      data-celebrating={isCelebrating ? 'true' : 'false'}
    >
      <MusicStageVectorBackdrop isCelebrating={isCelebrating} />

      {stageBuffer && (
        <MusicStageRiveCanvas
          buffer={stageBuffer}
          timbre={timbre}
          isPlaying={isPlaying}
          isDemoMode={isDemoMode}
          isCelebrating={isCelebrating}
          lastPitch={lastPitch}
          hitCounter={hitCounter}
          celebrationCount={celebrationCount}
          paused={pageHidden}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Bandmates: Bear (low), Rabbit (mid), Squirrel (high) */}
      <div className="music-bandmates" aria-hidden="true">
        <div
          ref={(el) => {
            bandmateElRefs.current.bear = el;
          }}
          className="music-bandmate music-bandmate-bear"
        >
          <div className="music-bandmate-fallback">
            <AnimalArt animal="bear" happy={isCelebrating} />
          </div>
          <AnimalPuppet
            animal="bear"
            selected={null}
            rain={false}
            daisy={isCelebrating}
            speaking={speakingRole === 'bear'}
            paused={pageHidden}
            reducedMotion={reducedMotion}
            puppets={puppetsRef.current}
          />
        </div>

        <div
          ref={(el) => {
            bandmateElRefs.current.rabbit = el;
          }}
          className="music-bandmate music-bandmate-rabbit"
        >
          <div className="music-bandmate-fallback">
            <AnimalArt animal="rabbit" happy={isCelebrating} />
          </div>
          <AnimalPuppet
            animal="rabbit"
            selected={null}
            rain={false}
            daisy={isCelebrating}
            speaking={speakingRole === 'rabbit'}
            paused={pageHidden}
            reducedMotion={reducedMotion}
            puppets={puppetsRef.current}
          />
        </div>

        <div
          ref={(el) => {
            bandmateElRefs.current.squirrel = el;
          }}
          className="music-bandmate music-bandmate-squirrel"
        >
          <div className="music-bandmate-fallback">
            <AnimalArt animal="squirrel" happy={isCelebrating} />
          </div>
          <AnimalPuppet
            animal="squirrel"
            selected={null}
            rain={false}
            daisy={isCelebrating}
            speaking={speakingRole === 'squirrel'}
            paused={pageHidden}
            reducedMotion={reducedMotion}
            puppets={puppetsRef.current}
          />
        </div>
      </div>

      {/* Floating notes overlay */}
      <div className="music-floating-notes" aria-hidden="true">
        {floatingNotes.map((note) => (
          <span
            key={note.id}
            className="music-floating-note"
            style={{ left: `${note.xPercent}%`, color: note.color }}
          >
            {note.double ? (
              <svg viewBox="0 0 36 36" width="28" height="28">
                <ellipse cx="10" cy="27" rx="6" ry="4.5" fill="currentColor" />
                <ellipse cx="26" cy="24" rx="6" ry="4.5" fill="currentColor" />
                <path
                  d="M15 26V10l16-3v16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 32 36" width="26" height="28">
                <ellipse cx="12" cy="27" rx="6.5" ry="4.8" fill="currentColor" />
                <path
                  d="M17.5 26V8c4 1.5 7 4 7.5 8"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
