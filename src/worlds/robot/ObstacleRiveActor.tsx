import { useEffect, useState, type ReactNode } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import { initRiveRuntime, loadRiveBuffer, waitForFirstRiveFrame } from '../../lib/riveLoader';

const publishedRobotRive = import.meta.glob<string>('../../assets/rive/robot-actors.riv', {
  eager: true,
  query: '?url',
  import: 'default',
});
const obstacleRiveUrl = Object.values(publishedRobotRive)[0] ?? null;

const OBSTACLE_LAYOUT = new Layout({
  fit: Fit.Contain,
  alignment: Alignment.BottomCenter,
});

export interface ObstacleRiveActorProps {
  kind: 'cart' | 'sign';
  yielding?: boolean;
  dragging?: boolean;
  className?: string;
  fallback?: ReactNode;
}

function ObstacleRiveCanvas({
  buffer,
  kind,
  yielding = false,
  dragging = false,
  fallback,
}: Omit<ObstacleRiveActorProps, 'className'> & { buffer: ArrayBuffer }) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const { rive, canvas, RiveComponent } = useRive(
    {
      buffer,
      artboard: 'MallObstacle',
      stateMachine: 'MainSM',
      autoplay: true,
      autoBind: true,
      layout: OBSTACLE_LAYOUT,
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
    setBool('isSign', kind === 'sign');
    setBool('isYielding', yielding);
    setBool('isDragging', dragging);
  }, [vm, failed, kind, yielding, dragging]);

  if (failed) return <>{fallback ?? null}</>;

  return (
    <div className="robot-rive-layer" data-ready={ready} aria-hidden="true">
      <RiveComponent />
    </div>
  );
}

/**
 * Rive 2.5D storybook mall obstacles:
 * - `cart`: Plush family shopping cart stocked with a wiggling-ear bunny plushie, milk carton, baguette & glossy apple, plus spinning caster wheels when dragged!
 * - `sign`: 3D molded folding wet-floor A-frame sign with puddle-droplet medallion & responsive pendulum sway!
 */
export function ObstacleRiveActor(props: ObstacleRiveActorProps) {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [bufferFailed, setBufferFailed] = useState(false);

  useEffect(() => {
    if (!obstacleRiveUrl) return;
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(obstacleRiveUrl))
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

  if (!obstacleRiveUrl || bufferFailed) return <>{props.fallback ?? null}</>;
  if (!buffer) return null;

  return (
    <div className={`robot-rive-host ${props.className ?? ''}`}>
      <ObstacleRiveCanvas
        buffer={buffer}
        kind={props.kind}
        yielding={props.yielding}
        dragging={props.dragging}
        fallback={props.fallback}
      />
    </div>
  );
}
