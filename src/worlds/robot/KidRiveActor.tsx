import { useEffect, useState, type ReactNode } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import { initRiveRuntime, loadRiveBuffer, waitForFirstRiveFrame } from '../../lib/riveLoader';
import type { KidPose } from './RobotArtwork';

const publishedKidRive = import.meta.glob<string>('../../assets/rive/robot-actors.riv', {
  eager: true,
  query: '?url',
  import: 'default',
});
const kidRiveUrl = Object.values(publishedKidRive)[0] ?? null;

const KID_LAYOUT = new Layout({
  fit: Fit.Contain,
  alignment: Alignment.BottomCenter,
});

interface KidRiveActorProps {
  pose: KidPose;
  facing?: 1 | -1;
  /** Continuous 2.5D body yaw (`-1` = left 3/4, `0` = front-facing pass, `+1` = right 3/4). */
  bodyYaw?: number;
  lookX?: number;
  lookY?: number;
  className?: string;
  /** Rendered only if Rive genuinely fails (or is unavailable) — never as a loading placeholder. */
  fallback?: ReactNode;
}

function KidRiveCanvas({
  buffer,
  pose,
  bodyYaw = 1,
  lookX = 0,
  lookY = 0,
  fallback,
}: Omit<KidRiveActorProps, 'className' | 'facing'> & { buffer: ArrayBuffer }) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const { rive, canvas, RiveComponent } = useRive(
    {
      buffer,
      artboard: 'Kid',
      stateMachine: 'MainSM',
      autoplay: true,
      autoBind: true,
      layout: KID_LAYOUT,
      onLoad: () => setLoaded(true),
      onLoadError: () => setFailed(true),
    },
    { useOffscreenRenderer: true },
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
    rive.resizeDrawingSurfaceToCanvas();
    if (!rive.isPlaying) rive.play('MainSM');
    const frame = window.requestAnimationFrame(() => {
      rive.resizeDrawingSurfaceToCanvas();
      if (!rive.isPlaying) rive.play('MainSM');
      rive.drawFrame();
    });
    const observer =
      typeof ResizeObserver !== 'undefined' && canvas?.parentElement
        ? new ResizeObserver(() => {
            rive.resizeDrawingSurfaceToCanvas();
            rive.drawFrame();
          })
        : undefined;
    if (observer && canvas?.parentElement) {
      observer.observe(canvas.parentElement);
    }
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [loaded, rive, canvas, failed]);

  useEffect(() => {
    if (!vm || failed) return;
    const setBool = (name: string, val: boolean) => {
      const prop = vm.boolean(name);
      if (prop) prop.value = val;
    };
    const setNum = (name: string, val: number) => {
      const prop = vm.number(name);
      if (prop) prop.value = val;
    };
    setBool('isWalking', pose === 'walk');
    setBool('isWaving', pose === 'wave');
    setBool('isPeeking', pose === 'peek');
    setNum('bodyYaw', Math.max(-1, Math.min(1, bodyYaw)));
    setNum('lookX', Math.max(-1, Math.min(1, lookX)));
    setNum('lookY', Math.max(-1, Math.min(1, lookY)));
  }, [vm, failed, pose, bodyYaw, lookX, lookY]);

  if (failed) return <>{fallback ?? null}</>;

  return (
    <div className="robot-rive-layer" data-ready={ready} aria-hidden="true">
      <RiveComponent />
    </div>
  );
}

/**
 * Rive plush toddler: breathing, natural blink, eye-tracking, 2.5D plush body yaw turn, walk stride, wave and peek.
 * Falls back to the inline SVG kid only when Rive is unavailable or fails.
 */
export function KidRiveActor(props: KidRiveActorProps) {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [bufferFailed, setBufferFailed] = useState(false);
  const resolvedBodyYaw = props.bodyYaw ?? (props.facing === -1 ? -1 : 1);

  useEffect(() => {
    if (!kidRiveUrl) return;
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(kidRiveUrl))
      .then((loaded) => {
        if (active) setBuffer(loaded);
      })
      .catch(() => {
        if (active) setBufferFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!kidRiveUrl || bufferFailed) return <>{props.fallback ?? null}</>;
  if (!buffer) return null;

  return (
    <div className={`robot-rive-host ${props.className ?? ''}`}>
      <KidRiveCanvas
        buffer={buffer}
        pose={props.pose}
        bodyYaw={resolvedBodyYaw}
        lookX={props.lookX}
        lookY={props.lookY}
        fallback={props.fallback}
      />
    </div>
  );
}
