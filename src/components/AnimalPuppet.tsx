import { useEffect, useState } from 'react';
import { useRive } from '@rive-app/react-webgl2';
import { favorites, type Animal, type Food } from '../game/model';
import { initRiveRuntime, loadRiveBuffer, waitForFirstRiveFrame } from '../lib/riveLoader';
import rabbit from '../assets/rive/rabbit.riv?url';
import bear from '../assets/rive/bear.riv?url';
import squirrel from '../assets/rive/squirrel.riv?url';

const files = { rabbit, bear, squirrel };
export type PuppetAction =
  | 'onPatHead'
  | 'onPokeBelly'
  | 'onTickleFeet'
  | 'onWave'
  | 'onSpecial'
  | 'onEatNormal'
  | 'onEatFavorite'
  | 'onFidget'
  | 'onJumpJoy';
export interface Puppet {
  play: (action: PuppetAction) => void;
  look: (x: number | null, y: number | null, options?: { touch?: boolean }) => void;
  snapshot: () => string | undefined;
  captureCenteredCanvas?: () => HTMLCanvasElement | undefined;
}
export type Puppets = Partial<Record<Animal, Puppet>>;
export type Portraits = Partial<Record<Animal, string>>;

function AnimalPuppetCanvas({
  animal,
  buffer,
  selected,
  rain,
  daisy,
  speaking,
  standing,
  walking,
  holdLeftHand,
  holdRightHand,
  mouthProximity,
  paused,
  reducedMotion = false,
  puppets,
}: {
  animal: Animal;
  buffer: ArrayBuffer;
  selected: Food | null;
  rain: boolean;
  daisy: boolean;
  speaking: boolean;
  standing: boolean;
  walking: boolean;
  holdLeftHand: boolean;
  holdRightHand: boolean;
  mouthProximity: number;
  paused: boolean;
  reducedMotion?: boolean;
  puppets: Puppets;
}) {
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const { rive, canvas, RiveComponent } = useRive(
    {
      buffer,
      artboard: animal[0]!.toUpperCase() + animal.slice(1),
      stateMachine: 'MainSM',
      autoplay: !reducedMotion,
      autoBind: true,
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
    // Pause parked puppets once their initial frame is ready to save GPU until visible.
    if ((paused || reducedMotion) && ready) {
      rive.pause();
      return;
    }
    rive.resizeDrawingSurfaceToCanvas();
    if (!reducedMotion) {
      rive.play('MainSM');
    } else {
      rive.drawFrame();
    }
    const frame = window.requestAnimationFrame(() => {
      rive.resizeDrawingSurfaceToCanvas();
      if (!reducedMotion) {
        rive.play('MainSM');
      } else {
        rive.drawFrame();
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loaded, rive, paused, reducedMotion, ready, failed]);

  useEffect(() => {
    if (!loaded || !rive || !canvas || failed || typeof ResizeObserver === 'undefined') return;
    const target = canvas.parentElement ?? canvas;
    const observer = new ResizeObserver(() => {
      rive.resizeDrawingSurfaceToCanvas();
      if (!rive.isPlaying) {
        rive.drawFrame();
      }
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [loaded, rive, canvas, failed]);

  useEffect(() => {
    if (!vm || !canvas || failed) return;
    const x = vm.number('lookX');
    const y = vm.number('lookY');
    let currentX = x?.value ?? 0;
    let currentY = y?.value ?? 0;
    let targetX = currentX;
    let targetY = currentY;
    let rafId = 0;
    let lastTime = 0;
    let resetTimer = 0;
    let smoothSpeed = 12;

    const applyGaze = (nx: number, ny: number) => {
      currentX = nx;
      currentY = ny;
      if (x) x.value = nx;
      if (y) y.value = ny;
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTime = 0;
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      const alpha = 1 - Math.exp(-smoothSpeed * dt);
      const nextX = currentX + (targetX - currentX) * alpha;
      const nextY = currentY + (targetY - currentY) * alpha;
      if (Math.hypot(targetX - nextX, targetY - nextY) < 0.003) {
        applyGaze(targetX, targetY);
        rafId = 0;
        lastTime = 0;
        return;
      }
      applyGaze(nextX, nextY);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const renderCenteredCopy = (): HTMLCanvasElement | undefined => {
      if (!rive) return undefined;
      const prevX = currentX;
      const prevY = currentY;
      const wasPlaying = rive.isPlaying;
      if (x) x.value = 0;
      if (y) y.value = 0;
      try {
        // Rive's drawFrame() is a no-op while an animation frame is already queued;
        // stopRendering() clears frameRequestId so drawFrame() synchronously renders the centered gaze.
        rive.stopRendering();
        rive.drawFrame();
        const copy = document.createElement('canvas');
        copy.width = copy.height = 512;
        const ctx = copy.getContext('2d');
        if (!ctx) return undefined;
        ctx.drawImage(canvas, 0, 0, 512, 512);
        // A portrait needs a visible face and transparent space around the character.
        if (ctx.getImageData(8, 8, 1, 1).data[3] || !ctx.getImageData(256, 270, 1, 1).data[3]) {
          return undefined;
        }
        return copy;
      } catch {
        return undefined;
      } finally {
        if (x) x.value = prevX;
        if (y) y.value = prevY;
        if (wasPlaying) {
          rive.startRendering();
        } else {
          rive.drawFrame();
        }
      }
    };

    puppets[animal] = {
      play: (action) => {
        if (rive && !rive.isPlaying) {
          rive.resizeDrawingSurfaceToCanvas();
          rive.play();
        }
        vm.trigger(action)?.trigger();
        rive?.drawFrame();
      },
      look: (clientX, clientY, options) => {
        if (resetTimer) {
          window.clearTimeout(resetTimer);
          resetTimer = 0;
        }
        const rect = canvas.getBoundingClientRect();
        const clamp = (value: number) => Math.max(-1, Math.min(1, value));
        const isTouch = Boolean(options?.touch);
        targetX =
          clientX === null || !rect.width
            ? 0
            : clamp((clientX - rect.left - rect.width / 2) / (rect.width / 2));
        targetY =
          clientY === null || !rect.height
            ? 0
            : clamp((clientY - rect.top - rect.height / 2) / (rect.height / 2));
        // Gentle, natural head-turn easing on phone/iPad taps; crisp tracking for mouse pointers.
        smoothSpeed = isTouch ? 8.5 : clientX === null ? 6.5 : 15;
        startLoop();
        if (isTouch && clientX !== null) {
          resetTimer = window.setTimeout(() => {
            targetX = 0;
            targetY = 0;
            smoothSpeed = 4.5;
            startLoop();
          }, 2400);
        }
      },
      snapshot: () => renderCenteredCopy()?.toDataURL('image/png'),
      captureCenteredCanvas: renderCenteredCopy,
    };
    return () => {
      stopLoop();
      if (resetTimer) window.clearTimeout(resetTimer);
      delete puppets[animal];
    };
  }, [animal, vm, canvas, rive, puppets, failed]);

  useEffect(() => {
    if (!vm) return;
    for (const [name, value] of Object.entries({
      isHoldingFood: !!selected,
      isFavoriteFood: selected === favorites[animal],
      isRaining: rain,
      showDaisy: daisy,
      isSpeaking: speaking,
      isStanding: standing,
      isWalking: walking,
      holdLeftHand,
      holdRightHand,
    })) {
      const property = vm.boolean(name);
      if (property) property.value = value;
    }
    const proximityProp = vm.number('mouthProximity');
    if (proximityProp) {
      proximityProp.value = Math.max(0, Math.min(1, mouthProximity));
    }
    if (rive && !rive.isPlaying) {
      rive.drawFrame();
    }
  }, [
    vm,
    rive,
    animal,
    selected,
    rain,
    daisy,
    speaking,
    standing,
    walking,
    holdLeftHand,
    holdRightHand,
    mouthProximity,
  ]);

  return (
    <div className="puppet-canvas" data-ready={ready && !failed} aria-hidden="true">
      <RiveComponent />
    </div>
  );
}

export default function AnimalPuppet({
  animal,
  selected,
  rain,
  daisy,
  speaking = false,
  standing = false,
  walking = false,
  holdLeftHand = false,
  holdRightHand = false,
  mouthProximity = 0,
  paused = false,
  reducedMotion = false,
  puppets,
}: {
  animal: Animal;
  selected: Food | null;
  rain: boolean;
  daisy: boolean;
  speaking?: boolean;
  standing?: boolean;
  walking?: boolean;
  holdLeftHand?: boolean;
  holdRightHand?: boolean;
  mouthProximity?: number;
  paused?: boolean;
  reducedMotion?: boolean;
  puppets: Puppets;
}) {
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);

  useEffect(() => {
    let active = true;
    void initRiveRuntime()
      .then(() => loadRiveBuffer(files[animal]))
      .then((loaded) => {
        if (active) setBuffer(loaded);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [animal]);

  if (!buffer) return null;
  return (
    <AnimalPuppetCanvas
      animal={animal}
      buffer={buffer}
      selected={selected}
      rain={rain}
      daisy={daisy}
      speaking={speaking}
      standing={standing}
      walking={walking}
      holdLeftHand={holdLeftHand}
      holdRightHand={holdRightHand}
      mouthProximity={mouthProximity}
      paused={paused}
      reducedMotion={reducedMotion}
      puppets={puppets}
    />
  );
}
