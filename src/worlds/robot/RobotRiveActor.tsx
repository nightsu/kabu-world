import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useRive } from '@rive-app/react-webgl2';
import {
  initRiveRuntime,
  loadRiveBuffer,
  preloadRiveAssets,
  waitForFirstRiveFrame,
} from '../../lib/riveLoader';
import { ROBOT_MODELS, type LightIndex, type RobotModel } from './model';

const publishedRobotRive = import.meta.glob<string>('../../assets/rive/robot-actors.riv', {
  eager: true,
  query: '?url',
  import: 'default',
});

const robotRiveUrl = Object.values(publishedRobotRive)[0] ?? null;

/** Warm the Rive runtime + robot buffer early (called at app start) so the actor is ready on entry. */
export function preloadRobotRiveAssets(): Promise<void> {
  if (!robotRiveUrl) return Promise.resolve();
  return preloadRiveAssets([robotRiveUrl]);
}

export type RobotRiveStatus = 'loading' | 'ready' | 'failed';

export interface RobotRivePose {
  paused: boolean;
  estopPressed: boolean;
  alert: boolean;
  sleeping: boolean;
  winking?: boolean;
  lightIndex?: LightIndex;
  lookX?: number;
  lookY?: number;
  /** Continuous 3D-ish yaw (`-1` = left 3/4, `0` = straight front toward kid, `+1` = right 3/4). */
  lookYaw?: number;
  /** Dynamic clean water tank fill (`0..1`). */
  waterLevel?: number;
}

export interface RobotRiveActorProps extends RobotRivePose {
  model: RobotModel;
  /** Horizontal facing fallback (`1` = right 3/4, `-1` = left 3/4) when `lookYaw` is omitted. */
  facing?: 1 | -1;
  className?: string;
  /** Rendered only if Rive genuinely fails (or is unavailable) — never as a loading placeholder. */
  fallback?: ReactNode;
  /** Reports load progress so the stage can show a loading curtain until Rive is ready. */
  onStatus?: (status: RobotRiveStatus) => void;
}

const DEFAULT_POSE: RobotRivePose = {
  paused: true,
  estopPressed: false,
  alert: false,
  sleeping: false,
  winking: false,
  lightIndex: 0,
  lookX: 0,
  lookY: 0,
  lookYaw: 0.45,
  waterLevel: 0.85,
};

interface PooledAttachment {
  model: RobotModel;
  host: HTMLElement;
  pose: RobotRivePose;
}

interface RobotRivePoolContextValue {
  status: RobotRiveStatus;
  attach: (attachment: PooledAttachment) => void;
  updatePose: (host: HTMLElement, model: RobotModel, pose: RobotRivePose) => void;
  detach: (host: HTMLElement) => void;
}

const RobotRivePoolContext = createContext<RobotRivePoolContextValue | null>(null);

function RobotRiveCanvas({
  buffer,
  model,
  paused,
  estopPressed,
  alert,
  sleeping,
  winking = false,
  lightIndex = 0,
  lookX = 0,
  lookY = 0,
  lookYaw = 0.45,
  waterLevel = 0.85,
  active = true,
  target,
  fallback,
  onStatus,
}: Omit<RobotRiveActorProps, 'className' | 'facing'> & {
  buffer: ArrayBuffer;
  /** When false, pauses rendering once the initial Rive frame is ready to save GPU. */
  active?: boolean;
  /** Current portal host element; changing it triggers a resize to fit the new stage slot. */
  target?: HTMLElement | null;
}) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const artboard = model === 'mt1' ? 'RobotMT1' : 'RobotCC1';

  const { rive, canvas, RiveComponent } = useRive(
    {
      buffer,
      artboard,
      stateMachine: 'MainSM',
      autoplay: true,
      autoBind: true,
      onLoad: () => setLoaded(true),
      onLoadError: () => setFailed(true),
    },
    { useOffscreenRenderer: true, shouldUseIntersectionObserver: false },
  );

  const vm = loaded ? rive?.viewModelInstance : undefined;

  useEffect(() => {
    if (!loaded || !rive || !vm || failed) return;
    let mounted = true;
    void waitForFirstRiveFrame(rive, requestAnimationFrame).then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, [loaded, rive, vm, failed]);

  useEffect(() => {
    if (!loaded || !rive || failed) return;
    // Let unready instances flush their first frame while parked,
    // then pause inactive instances to save GPU until they are shown on stage.
    if (!active && ready) {
      rive.pause();
      return;
    }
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
  }, [loaded, rive, canvas, active, ready, failed, target]);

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
    setBool('isPaused', paused);
    setBool('estopPressed', estopPressed);
    setBool('isAlert', alert);
    setBool('isSleeping', sleeping);
    setBool('isWinking', winking);
    setNum('lightIndex', lightIndex);
    setNum('lookX', Math.max(-1, Math.min(1, lookX)));
    setNum('lookY', Math.max(-1, Math.min(1, lookY)));
    setNum('lookYaw', Math.max(-1, Math.min(1, lookYaw)));
    setNum('waterLevel', Math.max(0, Math.min(1, waterLevel)));
    // Only force an immediate drawFrame when parked/inactive; while active, Rive's native rAF loop drives smooth 60fps playback without tearing.
    if (!active && ready) {
      rive?.drawFrame();
    }
  }, [
    vm,
    rive,
    failed,
    active,
    ready,
    paused,
    estopPressed,
    alert,
    sleeping,
    winking,
    lightIndex,
    lookX,
    lookY,
    lookYaw,
    waterLevel,
  ]);

  useEffect(() => {
    onStatus?.(failed ? 'failed' : ready ? 'ready' : 'loading');
  }, [ready, failed, onStatus]);

  if (failed) return <>{fallback ?? null}</>;

  return (
    <div className="robot-rive-layer" data-ready={ready && active} aria-hidden="true">
      <RiveComponent />
    </div>
  );
}

/**
 * World-level persistent pool that pre-warms both `cc1` and `mt1` Rive instances once
 * when entering the Robot world, then teleports the active instance into whichever stage
 * mounts `<RobotRiveActor>`. Switching models or advancing between stages is instant with
 * zero re-initialization or repeated loading curtains.
 */
export function RobotRivePool({
  disabled = false,
  onStatus,
  children,
}: {
  disabled?: boolean;
  onStatus?: (status: RobotRiveStatus) => void;
  children: ReactNode;
}) {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [bufferFailed, setBufferFailed] = useState(false);
  const [modelStatuses, setModelStatuses] = useState<Record<RobotModel, RobotRiveStatus>>({
    cc1: 'loading',
    mt1: 'loading',
  });
  const [attachment, setAttachment] = useState<PooledAttachment | null>(null);
  const parkingRefs = useRef<Record<RobotModel, HTMLDivElement | null>>({
    cc1: null,
    mt1: null,
  });

  useEffect(() => {
    if (disabled || !robotRiveUrl) return;
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(robotRiveUrl))
      .then((loaded) => {
        if (active) setBuffer(loaded);
      })
      .catch(() => {
        if (active) setBufferFailed(true);
      });
    return () => {
      active = false;
    };
  }, [disabled]);

  const status: RobotRiveStatus = useMemo(() => {
    if (disabled) return 'ready';
    if (!robotRiveUrl || bufferFailed) return 'failed';
    if (!buffer) return 'loading';
    const statuses = ROBOT_MODELS.map((m) => modelStatuses[m]);
    if (statuses.some((s) => s === 'loading')) return 'loading';
    if (statuses.every((s) => s === 'failed')) return 'failed';
    return 'ready';
  }, [disabled, buffer, bufferFailed, modelStatuses]);

  useEffect(() => {
    onStatus?.(status);
  }, [status, onStatus]);

  const contextValue = useMemo<RobotRivePoolContextValue>(
    () => ({
      status,
      attach: (next) => {
        setAttachment(next);
      },
      updatePose: (host, model, pose) => {
        setAttachment((prev) => {
          if (prev && prev.host !== host) return prev;
          return { host, model, pose };
        });
      },
      detach: (host) => {
        setAttachment((prev) => (prev?.host === host ? null : prev));
      },
    }),
    [status],
  );

  const reportModelStatus = useMemo(
    () => ({
      cc1: (next: RobotRiveStatus) =>
        setModelStatuses((prev) => (prev.cc1 === next ? prev : { ...prev, cc1: next })),
      mt1: (next: RobotRiveStatus) =>
        setModelStatuses((prev) => (prev.mt1 === next ? prev : { ...prev, mt1: next })),
    }),
    [],
  );

  return (
    <RobotRivePoolContext.Provider value={contextValue}>
      {children}
      {!disabled && robotRiveUrl && (
        <div className="robot-rive-parking" aria-hidden="true">
          {ROBOT_MODELS.map((model) => (
            <div
              key={model}
              className="robot-rive-parking-slot"
              ref={(el) => {
                parkingRefs.current[model] = el;
              }}
            />
          ))}
        </div>
      )}
      {!disabled &&
        buffer &&
        ROBOT_MODELS.map((model) => {
          const isAttached = attachment?.model === model && attachment.host.isConnected;
          const target = isAttached ? attachment.host : parkingRefs.current[model];
          if (!target) return null;
          const pose = isAttached ? attachment.pose : DEFAULT_POSE;
          return (
            <RobotRivePoolEntry
              key={model}
              buffer={buffer}
              model={model}
              pose={pose}
              active={isAttached}
              target={target}
              onStatus={reportModelStatus[model]}
            />
          );
        })}
    </RobotRivePoolContext.Provider>
  );
}

/**
 * Keeps a single `<RobotRiveCanvas>` mounted in a stable off-DOM container and moves
 * that DOM node between the parking bay and the active stage host, so WebGL2/Rive is
 * initialized strictly once per model for the entire lifetime of RobotWorld.
 */
function RobotRivePoolEntry({
  buffer,
  model,
  pose,
  active,
  target,
  onStatus,
}: {
  buffer: ArrayBuffer;
  model: RobotModel;
  pose: RobotRivePose;
  active: boolean;
  target: HTMLElement;
  onStatus: (status: RobotRiveStatus) => void;
}) {
  const [slot] = useState<HTMLDivElement>(() => {
    const el = document.createElement('div');
    el.className = 'robot-rive-slot';
    return el;
  });

  useLayoutEffect(() => {
    target.appendChild(slot);
    return () => {
      if (slot.parentNode === target) {
        target.removeChild(slot);
      }
    };
  }, [slot, target]);

  return createPortal(
    <RobotRiveCanvas
      buffer={buffer}
      model={model}
      paused={pose.paused}
      estopPressed={pose.estopPressed}
      alert={pose.alert}
      sleeping={pose.sleeping}
      winking={pose.winking}
      lightIndex={pose.lightIndex}
      lookX={pose.lookX}
      lookY={pose.lookY}
      lookYaw={pose.lookYaw}
      waterLevel={pose.waterLevel}
      active={active}
      target={target}
      onStatus={onStatus}
    />,
    slot,
  );
}

function StandaloneRobotRiveActor(props: RobotRiveActorProps) {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [bufferFailed, setBufferFailed] = useState(false);

  useEffect(() => {
    if (!robotRiveUrl) return;
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(robotRiveUrl))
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

  useEffect(() => {
    if (!robotRiveUrl || bufferFailed) props.onStatus?.('failed');
    else if (!buffer) props.onStatus?.('loading');
  }, [buffer, bufferFailed, props.onStatus]);

  if (!robotRiveUrl || bufferFailed) return <>{props.fallback ?? null}</>;
  if (!buffer) return null;

  const resolvedYaw =
    props.lookYaw !== undefined ? props.lookYaw : props.facing === -1 ? -0.75 : 0.65;

  return (
    <div className={`robot-rive-host ${props.className ?? ''}`}>
      <RobotRiveCanvas
        key={props.model}
        buffer={buffer}
        model={props.model}
        paused={props.paused}
        estopPressed={props.estopPressed}
        alert={props.alert}
        sleeping={props.sleeping}
        winking={props.winking}
        lightIndex={props.lightIndex}
        lookX={props.lookX}
        lookY={props.lookY}
        lookYaw={resolvedYaw}
        waterLevel={props.waterLevel}
        fallback={props.fallback}
        onStatus={props.onStatus}
      />
    </div>
  );
}

/**
 * Optional compiled Rive robot renderer: activates automatically once
 * `npm run rive:robot` publishes `src/assets/rive/robot-actors.riv`.
 * When rendered inside `<RobotRivePool>`, reuses the pre-warmed persistent Rive
 * instance across model switches and stage transitions without re-loading.
 * Smooth 3D-ish yaw (`lookYaw` `-1..1`) handles left/front/right steering with zero coarse CSS mirror!
 */
export function RobotRiveActor(props: RobotRiveActorProps) {
  const pool = useContext(RobotRivePoolContext);
  const hostRef = useRef<HTMLDivElement | null>(null);

  const resolvedYaw =
    props.lookYaw !== undefined ? props.lookYaw : props.facing === -1 ? -0.75 : 0.65;

  useLayoutEffect(() => {
    if (!pool || !hostRef.current) return;
    const host = hostRef.current;
    pool.attach({
      model: props.model,
      host,
      pose: {
        paused: props.paused,
        estopPressed: props.estopPressed,
        alert: props.alert,
        sleeping: props.sleeping,
        winking: props.winking,
        lightIndex: props.lightIndex,
        lookX: props.lookX,
        lookY: props.lookY,
        lookYaw: resolvedYaw,
        waterLevel: props.waterLevel,
      },
    });
    return () => {
      pool.detach(host);
    };
  }, [pool]);

  useEffect(() => {
    if (!pool || !hostRef.current) return;
    pool.updatePose(hostRef.current, props.model, {
      paused: props.paused,
      estopPressed: props.estopPressed,
      alert: props.alert,
      sleeping: props.sleeping,
      winking: props.winking,
      lightIndex: props.lightIndex,
      lookX: props.lookX,
      lookY: props.lookY,
      lookYaw: resolvedYaw,
      waterLevel: props.waterLevel,
    });
  }, [
    pool,
    props.model,
    props.paused,
    props.estopPressed,
    props.alert,
    props.sleeping,
    props.winking,
    props.lightIndex,
    props.lookX,
    props.lookY,
    resolvedYaw,
    props.waterLevel,
  ]);

  useEffect(() => {
    if (!pool) return;
    props.onStatus?.(pool.status);
  }, [pool, pool?.status, props.onStatus]);

  if (!pool) {
    return <StandaloneRobotRiveActor {...props} />;
  }

  if (pool.status === 'failed') {
    return <>{props.fallback ?? null}</>;
  }

  return <div ref={hostRef} className={`robot-rive-host ${props.className ?? ''}`} />;
}
