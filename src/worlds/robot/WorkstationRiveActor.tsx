import { useEffect, useState, type ReactNode } from 'react';
import { Alignment, Fit, Layout, useRive } from '@rive-app/react-webgl2';
import { initRiveRuntime, loadRiveBuffer, waitForFirstRiveFrame } from '../../lib/riveLoader';
import type { LightIndex, MaintenanceTask, RobotModel } from './model';

const publishedRobotRive = import.meta.glob<string>('../../assets/rive/robot-actors.riv', {
  eager: true,
  query: '?url',
  import: 'default',
});
const workstationRiveUrl = Object.values(publishedRobotRive)[0] ?? null;

const WORKSTATION_LAYOUT = new Layout({
  fit: Fit.Contain,
  alignment: Alignment.BottomLeft,
});

export interface WorkstationRiveActorProps {
  model: RobotModel;
  charging?: boolean;
  activeTask?: MaintenanceTask | null;
  cleanTankLevel?: number;
  dirtyTankLevel?: number;
  batteryLevel?: number;
  lightIndex?: LightIndex;
  className?: string;
  /** Rendered only if Rive genuinely fails or is unavailable. */
  fallback?: ReactNode;
}

function resolveTaskMode(
  activeTask: MaintenanceTask | null | undefined,
  charging: boolean,
): number {
  if (activeTask === 'drain') return 1;
  if (activeTask === 'refill') return 2;
  if (activeTask === 'charge' || charging) return 3;
  return 0;
}

function WorkstationRiveCanvas({
  buffer,
  model,
  charging = false,
  activeTask = null,
  cleanTankLevel = 0.82,
  dirtyTankLevel = 0.24,
  batteryLevel = 0.75,
  lightIndex = 0,
  fallback,
}: Omit<WorkstationRiveActorProps, 'className'> & { buffer: ArrayBuffer }) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const { rive, canvas, RiveComponent } = useRive(
    {
      buffer,
      artboard: 'Workstation',
      stateMachine: 'MainSM',
      autoplay: true,
      autoBind: true,
      layout: WORKSTATION_LAYOUT,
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
    setBool('isMT1', model === 'mt1');
    setNum('taskMode', resolveTaskMode(activeTask, charging));
    setNum('lightIndex', lightIndex);
    setNum('cleanLevel', Math.max(0, Math.min(1, cleanTankLevel)));
    setNum('dirtyLevel', Math.max(0, Math.min(1, dirtyTankLevel)));
    setNum('batteryLevel', Math.max(0, Math.min(1, batteryLevel)));
  }, [
    vm,
    failed,
    model,
    activeTask,
    charging,
    lightIndex,
    cleanTankLevel,
    dirtyTankLevel,
    batteryLevel,
  ]);

  if (failed) return <>{fallback ?? null}</>;

  return (
    <div className="robot-rive-layer" data-ready={ready} aria-hidden="true">
      <RiveComponent />
    </div>
  );
}

/**
 * Rive plush-ceramic service workstation: animated clean/dirty water tanks, 4-bar battery screen,
 * wide emerald charging bay, and model-calibrated magnetic fluid hose for CC1 & MT1.
 */
export function WorkstationRiveActor(props: WorkstationRiveActorProps) {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [bufferFailed, setBufferFailed] = useState(false);

  useEffect(() => {
    if (!workstationRiveUrl) return;
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(workstationRiveUrl))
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

  if (!workstationRiveUrl || bufferFailed) return <>{props.fallback ?? null}</>;
  if (!buffer) return null;

  return (
    <div className={`robot-rive-host ${props.className ?? ''}`}>
      <WorkstationRiveCanvas
        buffer={buffer}
        model={props.model}
        charging={props.charging}
        activeTask={props.activeTask}
        cleanTankLevel={props.cleanTankLevel}
        dirtyTankLevel={props.dirtyTankLevel}
        batteryLevel={props.batteryLevel}
        lightIndex={props.lightIndex}
        fallback={props.fallback}
      />
    </div>
  );
}
