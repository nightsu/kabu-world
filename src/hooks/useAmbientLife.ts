import { useCallback, useEffect, useRef } from 'react';
import { ANIMALS, type Animal, type Discovery } from '../game/model';
import type { Puppets } from '../components/AnimalPuppet';
import type { FlybyDirection } from '../lib/SoundEffects';

interface UseAmbientLifeOptions {
  active: boolean;
  reduced: boolean;
  puppets: Puppets;
  sceneRef: React.RefObject<HTMLElement | null>;
}

/**
 * Gives the three meadow friends autonomous NPC life when idle:
 * - Natural staggered gaze wandering (peeking at basket, friends, sky/butterflies, or back at Kabu)
 * - Periodic species-specific idle fidgets (ear twitch, belly sway, tail flick)
 * - Social gaze linkage when the player interacts with a specific animal or companion
 */
export function useAmbientLife({ active, reduced, puppets, sceneRef }: UseAmbientLifeOptions) {
  const lastInputAt = useRef(0);
  const socialUntil = useRef(0);

  const noteUserInput = useCallback(() => {
    lastInputAt.current = Date.now();
  }, []);

  const lookAtSceneTarget = useCallback(
    (observer: Animal, point: { xRatio: number; yRatio: number }, durationMs = 2000) => {
      const scene = sceneRef.current;
      if (!scene || reduced) return;
      const rect = scene.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const targetX = rect.left + rect.width * point.xRatio;
      const targetY = rect.top + rect.height * point.yRatio;
      puppets[observer]?.look(targetX, targetY, { touch: true });
      if (durationMs > 0) {
        socialUntil.current = Math.max(socialUntil.current, Date.now() + durationMs);
      }
    },
    [puppets, reduced, sceneRef],
  );

  const notifyAnimalInteraction = useCallback(
    (target: Animal, celebrate = false) => {
      lastInputAt.current = Date.now();
      const scene = sceneRef.current;
      if (scene) {
        scene.dataset.lastSocialTarget = target;
        scene.dataset.lastSocialCelebrate = celebrate ? 'true' : 'false';
        scene.dataset.socialNonce = String(Number(scene.dataset.socialNonce ?? '0') + 1);
      }
      if (reduced || !active) return;
      if (!scene) return;
      const targetEl = scene.querySelector<HTMLElement>(`.animal-${target}`);
      if (!targetEl) return;
      const box = targetEl.getBoundingClientRect();
      const cx = box.left + box.width * 0.5;
      const cy = box.top + box.height * 0.42;
      socialUntil.current = Date.now() + 2400;

      for (const other of ANIMALS) {
        if (other === target) continue;
        puppets[other]?.look(cx, cy, { touch: true });
        if (celebrate) {
          window.setTimeout(
            () => {
              puppets[other]?.play('onWave');
            },
            other === 'rabbit' ? 90 : 170,
          );
        }
      }
    },
    [active, puppets, reduced, sceneRef],
  );

  const notifyCompanionInteraction = useCallback(
    (item: Discovery) => {
      lastInputAt.current = Date.now();
      if (reduced || !active) return;
      const scene = sceneRef.current;
      if (!scene) return;
      const el = scene.querySelector<HTMLElement>(`.companion-${item}`);
      if (!el) return;
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width * 0.5;
      const cy = box.top + box.height * 0.5;
      socialUntil.current = Date.now() + 2000;
      for (const animal of ANIMALS) {
        puppets[animal]?.look(cx, cy, { touch: true });
      }
    },
    [active, puppets, reduced, sceneRef],
  );

  const notifySkyFlyby = useCallback(
    (direction: FlybyDirection) => {
      if (reduced || !active) return;
      const now = Date.now();
      if (now - lastInputAt.current <= 3200 || now <= socialUntil.current) return;
      const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)]!;
      const xRatio = direction === 'ltr' ? 0.36 : 0.64;
      lookAtSceneTarget(animal, { xRatio, yRatio: 0.16 }, 1800);
    },
    [active, lookAtSceneTarget, reduced],
  );

  useEffect(() => {
    if (!active || reduced) return;
    lastInputAt.current = Date.now();
    let gazeTimer = 0;
    let fidgetTimer = 0;
    let disposed = false;
    let lastFidgetIndex = -1;

    const ANIMAL_POINTS: Record<Animal, Array<{ xRatio: number; yRatio: number }>> = {
      rabbit: [
        { xRatio: 0.16, yRatio: 0.72 }, // picnic basket
        { xRatio: 0.52, yRatio: 0.58 }, // bear
        { xRatio: 0.2, yRatio: 0.3 }, // butterfly / sky
        { xRatio: 0.33, yRatio: 0.55 }, // center / Kabu
      ],
      bear: [
        { xRatio: 0.33, yRatio: 0.56 }, // rabbit
        { xRatio: 0.71, yRatio: 0.56 }, // squirrel
        { xRatio: 0.16, yRatio: 0.72 }, // basket
        { xRatio: 0.52, yRatio: 0.52 }, // center / Kabu
      ],
      squirrel: [
        { xRatio: 0.52, yRatio: 0.56 }, // bear
        { xRatio: 0.88, yRatio: 0.74 }, // frog
        { xRatio: 0.16, yRatio: 0.72 }, // basket
        { xRatio: 0.71, yRatio: 0.52 }, // center / Kabu
      ],
    };

    const scheduleGaze = () => {
      gazeTimer = window.setTimeout(
        () => {
          if (disposed) return;
          const now = Date.now();
          if (now - lastInputAt.current > 3200 && now > socialUntil.current) {
            const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)]!;
            const choices = ANIMAL_POINTS[animal];
            const point = choices[Math.floor(Math.random() * choices.length)]!;
            lookAtSceneTarget(animal, point, 0);
          }
          scheduleGaze();
        },
        2400 + Math.random() * 2000,
      );
    };

    const scheduleFidget = () => {
      fidgetTimer = window.setTimeout(
        () => {
          if (disposed) return;
          const now = Date.now();
          if (now - lastInputAt.current > 2800) {
            lastFidgetIndex =
              (lastFidgetIndex + 1 + Math.floor(Math.random() * 2)) % ANIMALS.length;
            const animal = ANIMALS[lastFidgetIndex]!;
            puppets[animal]?.play('onFidget');
          }
          scheduleFidget();
        },
        4800 + Math.random() * 3400,
      );
    };

    scheduleGaze();
    scheduleFidget();

    return () => {
      disposed = true;
      if (gazeTimer) window.clearTimeout(gazeTimer);
      if (fidgetTimer) window.clearTimeout(fidgetTimer);
    };
  }, [active, reduced, puppets, lookAtSceneTarget]);

  return {
    noteUserInput,
    notifyAnimalInteraction,
    notifyCompanionInteraction,
    notifySkyFlyby,
  };
}
