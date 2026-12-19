import { motion, useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import type { Animal, Blanket, Discovery, Food, PicnicAction, PicnicState } from '../game/model';
import { ANIMALS, favorites } from '../game/model';
import { animalNames, blanketNames, discoveryNames, foodNames } from '../game/content';
import { resolveTouchZone, type TouchZone } from '../game/dialogue';
import {
  BUMP_RELEASE_RATIO,
  createDefaultColliders,
  getAnimalDepthScale,
  getAnimalDepthZIndex,
  getAnimalOffset,
  getHandHoldFlags,
  resolveAnimalMove,
  resolveHandHoldOnRelease,
  type AnimalCollider,
  type AnimalOffset,
  type AnimalOffsets,
  type HandLink,
} from '../game/picnicPhysics';
import { useAmbientLife } from '../hooks/useAmbientLife';
import type { AircraftKind, FlybyDirection, SfxKind } from '../lib/SoundEffects';
import {
  AnimalArt,
  BasketArt,
  BlanketArt,
  CameraCountdownBadge,
  FoodArt,
  Icon,
  MeadowDaisyPatchArt,
  Sprout,
} from './Illustrations';
import { Landscape } from './Landscape';
import {
  DiscoveryArt,
  FoldedBlanketArt,
  InvitationCardArt,
  StageUmbrellaCanopy,
  WeatherArt,
} from './SvgArtwork';
import { computePlateLayout, ServingArt } from './ServingArt';
import { DiscoveryFriend } from './DiscoveryFriend';
import { PicnicShelter } from './PicnicShelter';
import { ReactionBubble, type AnimalReaction } from './ReactionBubble';
import { SkyFlyby } from './SkyAircraft';
import { SkyRainbow } from './SkyRainbow';
import AnimalPuppet, { type Puppets } from './AnimalPuppet';
import { PicnicStageRive, type StageController } from './PicnicStageRive';

export type { TouchZone };
export type ArrivalState = 'peeking' | 'arriving' | 'seated';
export type CaptureStage =
  | 'idle'
  | 'countdown-3'
  | 'countdown-2'
  | 'countdown-1'
  | 'cheese'
  | 'flash';

const BLANKETS: readonly Blanket[] = ['peach', 'sage', 'lavender'];
const GAIT_DURATION_MS: Record<Animal, number> = {
  rabbit: 920,
  bear: 1120,
  squirrel: 820,
};
const SWIPE_UP_MAX_PX = 58;
const BUMP_COOLDOWN_MS = 2400;
const HOLD_AFTER_BUMP_DELAY_MS = 420;
const SETTLE_TRANSITION_MS = 260;

function PeekBush({ animal, leaving }: { animal: Animal; leaving: boolean }) {
  return (
    <svg
      className={`peek-bush peek-bush-${animal} ${leaving ? 'peek-bush-leaving' : ''}`}
      viewBox="0 0 140 68"
      aria-hidden="true"
    >
      <ellipse cx="70" cy="60" rx="56" ry="7" fill="#3a5d3d" opacity=".16" />
      <g stroke="#4b6c46" strokeWidth="2.6" strokeLinejoin="round">
        <path
          d="M16 56c-4-16 10-28 24-22 6-14 24-18 34-8 12-10 30-6 35 10 13-3 24 8 18 20Z"
          fill="#82b876"
        />
        <path
          d="M28 56c2-11 14-17 24-11 7-10 21-10 28 0 10-6 23 0 25 11Z"
          fill="#96c988"
          stroke="none"
        />
      </g>
      {animal === 'rabbit' && (
        <g>
          <circle cx="44" cy="41" r="4.5" fill="#f7d7da" stroke="#b9787d" strokeWidth="1.5" />
          <circle cx="96" cy="43" r="4" fill="#fff2b5" stroke="#c09b44" strokeWidth="1.5" />
        </g>
      )}
      {animal === 'bear' && (
        <g>
          <circle cx="52" cy="39" r="3.5" fill="#e58c7e" />
          <circle cx="88" cy="41" r="3.5" fill="#e58c7e" />
        </g>
      )}
      {animal === 'squirrel' && (
        <g>
          <circle cx="46" cy="42" r="4" fill="#f8e39b" stroke="#bc9b44" strokeWidth="1.5" />
          <circle cx="92" cy="39" r="3.5" fill="#d9ec9c" stroke="#769d52" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

export interface PicnicSceneHandle {
  notifyFed: (animal: Animal, food: Food, options?: { highCatch?: boolean }) => void;
  notifyDaisyGifted: (animal: Animal, wearing: boolean) => void;
  notifyAllDaisiesToggled: (wearing: boolean) => void;
  notifyMeadowDance: () => void;
  summonPeekingFriends: () => void;
}

interface Props {
  puppets: Puppets;
  stageRef: RefObject<StageController | null>;
  sceneHandleRef?: RefObject<PicnicSceneHandle | null>;
  daisy?: boolean;
  daisies?: Partial<Record<Animal, boolean>>;
  standingAnimals?: Partial<Record<Animal, boolean>>;
  animalOffsets?: AnimalOffsets;
  handLinks?: readonly HandLink[];
  mouthProximities?: Partial<Record<Animal, number>>;
  hidden?: boolean;
  state: PicnicState;
  message: string;
  basketOpen?: boolean;
  basketDropActive?: boolean;
  pouringAnimals?: Partial<Record<Animal, boolean>>;
  speakingAnimal?: Animal | null;
  basketPulseNonce?: number;
  reactions?: Partial<Record<Animal, AnimalReaction>>;
  draggedFood?: { food: Food; x: number; y: number } | null;
  draggedDaisy?: { x: number; y: number } | null;
  showRainbow?: boolean;
  captureStage?: CaptureStage;
  onSfx?: (kind: SfxKind) => void;
  onStartDragHeld?: (food: Food, x: number, y: number) => void;
  onToggleAllDaisies?: () => void;
  onStartDragDaisy?: (x: number, y: number) => void;
  onUmbrellaTap?: () => void;
  onFlybyStart?: (kind: AircraftKind, durationSec: number, direction: FlybyDirection) => void;
  onFlybyEnd?: () => void;
  onFlybyTap?: () => void;
  onAction: (action: PicnicAction) => void;
  onAnimal: (animal: Animal, zone: TouchZone) => void;
  onPostureChange?: (
    animal: Animal,
    standing: boolean,
    source: 'swipe' | 'walk' | 'sit-tap',
  ) => void;
  onAnimalOffsetChange?: (animal: Animal, offset: AnimalOffset) => void;
  onAnimalBump?: (mover: Animal, bumped: Animal) => void;
  onBreakHands?: (animal: Animal) => void;
  onHandLinksChange?: (links: HandLink[], joinedLinks: HandLink[]) => void;
  onDiscover: (item: Discovery) => void;
  onBasketTap?: () => void;
  onFood?: (food: Food) => void;
  onPlateSnackTap?: (animal: Animal, food: Food) => void;
}

const discoveries: { item: Discovery; label: string; aria: string }[] = [
  { item: 'butterfly', label: '看看花丛', aria: '找找花丛里的朋友' },
  { item: 'frog', label: '听听池塘', aria: '看看池塘里的朋友' },
  { item: 'owl', label: '敲敲树洞', aria: '敲敲树洞' },
];

export function PicnicScene({
  puppets,
  stageRef,
  sceneHandleRef,
  daisy = false,
  daisies,
  standingAnimals = {},
  animalOffsets = {},
  handLinks = [],
  mouthProximities = {},
  hidden = false,
  state,
  message,
  basketOpen = false,
  basketDropActive = false,
  pouringAnimals = {},
  speakingAnimal = null,
  basketPulseNonce = 0,
  reactions = {},
  draggedFood = null,
  draggedDaisy = null,
  showRainbow = false,
  captureStage = 'idle',
  onSfx,
  onStartDragHeld,
  onToggleAllDaisies,
  onStartDragDaisy,
  onUmbrellaTap,
  onFlybyStart,
  onFlybyEnd,
  onFlybyTap,
  onAction,
  onAnimal,
  onPostureChange,
  onAnimalOffsetChange,
  onAnimalBump,
  onBreakHands,
  onHandLinksChange,
  onDiscover,
  onBasketTap,
  onFood,
  onPlateSnackTap,
}: Props) {
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [companionPlays, setCompanionPlays] = useState<Record<string, number>>({});
  const [lastAction, setLastAction] = useState<Record<string, 'greet' | 'eat'>>({});
  const [walkingAnimals, setWalkingAnimals] = useState<Partial<Record<Animal, boolean>>>({});
  const [settlingAnimals, setSettlingAnimals] = useState<Partial<Record<Animal, boolean>>>({});
  const [bumpedAnimals, setBumpedAnimals] = useState<Partial<Record<Animal, number>>>({});
  const [sitRipples, setSitRipples] = useState<Partial<Record<Animal, number>>>({});
  const [danceWalking, setDanceWalking] = useState(false);
  const [cardFriendIndex, setCardFriendIndex] = useState(0);
  const [basketBounce, setBasketBounce] = useState(0);
  const [daisyBounce, setDaisyBounce] = useState(0);
  const [umbrellaSplash, setUmbrellaSplash] = useState(0);
  const [arrivals, setArrivals] = useState<Record<Animal, ArrivalState>>({
    rabbit: 'seated',
    bear: 'seated',
    squirrel: 'seated',
  });
  const arrivalsRef = useRef<Record<Animal, ArrivalState>>(arrivals);
  arrivalsRef.current = arrivals;
  const scheduledSummonsRef = useRef<Partial<Record<Animal, boolean>>>({});
  const arrivalTimersRef = useRef<number[]>([]);
  const prevPhaseRef = useRef(state.phase);
  const servedCountRef = useRef(state.served.length);
  servedCountRef.current = state.served.length;
  const sceneRef = useRef<HTMLElement>(null);
  const suppressHeldClickRef = useRef(false);
  const suppressDaisyClickRef = useRef(false);
  const suppressAnimalClickRef = useRef<Partial<Record<Animal, boolean>>>({});
  const suppressAnimalTimerRef = useRef<Partial<Record<Animal, number>>>({});
  const bumpedTimerRef = useRef<Partial<Record<Animal, number>>>({});
  const lastBumpTimeRef = useRef<Partial<Record<Animal, number>>>({});
  const pendingHoldTimerRef = useRef<Partial<Record<Animal, number>>>({});
  const settleTimerRef = useRef<Partial<Record<Animal, number>>>({});
  const sitRippleTimerRef = useRef<Partial<Record<Animal, number>>>({});
  const danceTimerRef = useRef<number>(0);
  const standingRef = useRef(standingAnimals);
  standingRef.current = standingAnimals;
  const offsetsRef = useRef(animalOffsets);
  offsetsRef.current = animalOffsets;
  const handLinksRef = useRef(handLinks);
  handLinksRef.current = handLinks;
  const walkingRef = useRef(walkingAnimals);
  walkingRef.current = walkingAnimals;
  const handFlagsMap = getHandHoldFlags(handLinks);
  const reduced = Boolean(useReducedMotion());
  const displayPhase = state.phase === 3 && !hidden ? 2 : state.phase;
  const animalsVisible = !hidden && state.phase >= 2;
  const hasPeeking = state.phase === 2 && ANIMALS.some((animal) => arrivals[animal] === 'peeking');
  const allSeated = ANIMALS.every((animal) => arrivals[animal] === 'seated');
  const resolvedDaisies: Partial<Record<Animal, boolean>> = daisies ?? {
    rabbit: daisy,
    bear: daisy,
    squirrel: daisy,
  };
  const anyDaisy = ANIMALS.some((animal) => Boolean(resolvedDaisies[animal]));
  const allDaisies = ANIMALS.every((animal) => Boolean(resolvedDaisies[animal]));
  const remainingFoods = state.packed.filter(
    (food) => !state.served.some((item) => item.food === food),
  );
  const basketInviting =
    state.phase === 2 && remainingFoods.length > 0 && !state.selected && !basketOpen;

  const ambient = useAmbientLife({
    active: animalsVisible && !basketOpen && allSeated && captureStage === 'idle',
    reduced,
    puppets,
    sceneRef,
  });
  const { notifySkyFlyby } = ambient;

  const clearArrivalTimers = useCallback(() => {
    for (const timer of arrivalTimersRef.current) {
      window.clearTimeout(timer);
    }
    arrivalTimersRef.current = [];
    scheduledSummonsRef.current = {};
  }, []);

  const summonAnimal = useCallback(
    (animal: Animal, delayMs = 0, withSound = true) => {
      if (arrivalsRef.current[animal] !== 'peeking' || scheduledSummonsRef.current[animal]) {
        return;
      }
      scheduledSummonsRef.current[animal] = true;
      const startTimer = window.setTimeout(() => {
        if (arrivalsRef.current[animal] !== 'peeking') return;
        setArrivals((prev) =>
          prev[animal] === 'peeking' ? { ...prev, [animal]: 'arriving' } : prev,
        );
        if (withSound) {
          onSfx?.(animal === 'bear' ? 'step' : 'hop');
        }
        const settleTimer = window.setTimeout(() => {
          setArrivals((prev) =>
            prev[animal] === 'arriving' ? { ...prev, [animal]: 'seated' } : prev,
          );
          puppets[animal]?.play('onWave');
        }, GAIT_DURATION_MS[animal]);
        arrivalTimersRef.current.push(settleTimer);
      }, delayMs);
      arrivalTimersRef.current.push(startTimer);
    },
    [onSfx, puppets],
  );

  const summonAllPeeking = useCallback(
    (staggerMs = 180) => {
      let count = 0;
      for (const animal of ANIMALS) {
        if (arrivalsRef.current[animal] === 'peeking' && !scheduledSummonsRef.current[animal]) {
          summonAnimal(animal, count * staggerMs, count === 0 || staggerMs >= 250);
          count += 1;
        }
      }
    },
    [summonAnimal],
  );

  const handleFlybyStart = useCallback(
    (kind: AircraftKind, durationSec: number, direction: FlybyDirection) => {
      notifySkyFlyby(direction);
      onFlybyStart?.(kind, durationSec, direction);
    },
    [notifySkyFlyby, onFlybyStart],
  );

  useEffect(() => {
    if (basketPulseNonce > 0) {
      setBasketBounce((n) => n + 1);
    }
  }, [basketPulseNonce]);

  useEffect(() => {
    if (state.phase === 2 && (state.selected || basketOpen)) {
      summonAllPeeking(160);
    }
  }, [state.phase, state.selected, basketOpen, summonAllPeeking]);

  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = state.phase;
    clearArrivalTimers();

    if (state.phase !== 2) {
      setArrivals({ rabbit: 'seated', bear: 'seated', squirrel: 'seated' });
      return;
    }

    const shouldPeek = !reduced && prevPhase < 2 && servedCountRef.current === 0;
    if (!shouldPeek) {
      setArrivals({ rabbit: 'seated', bear: 'seated', squirrel: 'seated' });
      if (reduced || prevPhase === 2) return;
      const timers = ANIMALS.map((animal, index) =>
        window.setTimeout(
          () => {
            puppets[animal]?.play('onWave');
          },
          100 + index * 130,
        ),
      );
      arrivalTimersRef.current.push(...timers);
      return clearArrivalTimers;
    }

    setArrivals({ rabbit: 'peeking', bear: 'peeking', squirrel: 'peeking' });
    return clearArrivalTimers;
  }, [state.phase, reduced, puppets, clearArrivalTimers]);

  useEffect(
    () => () => {
      clearArrivalTimers();
      if (danceTimerRef.current) window.clearTimeout(danceTimerRef.current);
      for (const timer of Object.values(suppressAnimalTimerRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
      for (const timer of Object.values(bumpedTimerRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
      for (const timer of Object.values(pendingHoldTimerRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
      for (const timer of Object.values(settleTimerRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
      for (const timer of Object.values(sitRippleTimerRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
    },
    [clearArrivalTimers],
  );

  useEffect(() => {
    if (reduced || !animalsVisible) return;
    function track(event: PointerEvent) {
      ambient.noteUserInput();
      stageRef.current?.lookAt(event.clientX, event.clientY, {
        touch: event.pointerType !== 'mouse',
      });
    }
    function reset() {
      stageRef.current?.lookAt(null, null);
    }
    window.addEventListener('pointermove', track, { passive: true });
    window.addEventListener('pointerdown', track, { passive: true });
    document.addEventListener('pointerleave', reset);
    return () => {
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerdown', track);
      document.removeEventListener('pointerleave', reset);
    };
  }, [stageRef, reduced, animalsVisible, ambient]);

  function play(friend: Animal | Discovery) {
    setPlays((previous) => ({ ...previous, [friend]: (previous[friend] ?? 0) + 1 }));
  }

  const triggerBumpVisual = useCallback(
    (target: Animal) => {
      if (bumpedTimerRef.current[target]) {
        window.clearTimeout(bumpedTimerRef.current[target]);
      }
      setBumpedAnimals((prev) => ({ ...prev, [target]: (prev[target] ?? 0) + 1 }));
      puppets[target]?.play('onPokeBelly');
      play(target);
      bumpedTimerRef.current[target] = window.setTimeout(() => {
        bumpedTimerRef.current[target] = 0;
        setBumpedAnimals((prev) => {
          if (!prev[target]) return prev;
          const next = { ...prev };
          delete next[target];
          return next;
        });
      }, 540);
    },
    [puppets],
  );

  const measureColliders = useCallback((): Record<Animal, AnimalCollider> => {
    const fallback = createDefaultColliders();
    const sRect = sceneRef.current?.getBoundingClientRect();
    if (!sRect || !sRect.width || !sRect.height) return fallback;
    const result: Record<Animal, AnimalCollider> = { ...fallback };
    for (const candidate of ANIMALS) {
      const slotEl = sceneRef.current?.querySelector<HTMLElement>(
        `.animal-slot-${candidate}:not(.animal-plate-slot)`,
      );
      if (!slotEl) continue;
      const r = slotEl.getBoundingClientRect();
      const curOff = getAnimalOffset(offsetsRef.current, candidate);
      const scale = getAnimalDepthScale(curOff.y);
      const centerX = ((r.left + r.width * 0.5 - sRect.left) / sRect.width) * 100;
      const footY = ((r.bottom - sRect.top) / sRect.height) * 100;
      const baseWidthPct = (r.width / scale / sRect.width) * 100;
      result[candidate] = {
        animal: candidate,
        baseX: centerX - curOff.x,
        baseY: footY - curOff.y,
        rx: Math.max(4.4, baseWidthPct * 0.34),
        ry: 2.75,
      };
    }
    return result;
  }, []);

  function playCompanion(item: Discovery) {
    setCompanionPlays((previous) => ({ ...previous, [item]: (previous[item] ?? 0) + 1 }));
  }

  const triggerAnimalVisuals = useCallback(
    (animal: Animal, zone: TouchZone, feedingFood: Food | null) => {
      const isEating = state.phase === 2 && Boolean(feedingFood);
      const isFavorite = isEating && feedingFood === favorites[animal];
      const action = isEating
        ? isFavorite
          ? 'onEatFavorite'
          : 'onEatNormal'
        : zone === 'head'
          ? 'onPatHead'
          : zone === 'special'
            ? 'onSpecial'
            : zone === 'feet'
              ? 'onTickleFeet'
              : zone === 'wave'
                ? 'onWave'
                : 'onPokeBelly';
      puppets[animal]?.play(action);
      setLastAction((previous) => ({
        ...previous,
        [animal]: isEating ? 'eat' : 'greet',
      }));
      play(animal);
      ambient.notifyAnimalInteraction(animal, isFavorite);
    },
    [state.phase, puppets, ambient],
  );

  useImperativeHandle(
    sceneHandleRef,
    () => ({
      notifyFed: (animal, food, options) => {
        if (arrivalsRef.current[animal] === 'peeking') {
          summonAllPeeking(120);
        }
        if (options?.highCatch && food !== favorites[animal]) {
          puppets[animal]?.play('onJumpJoy');
          setLastAction((previous) => ({ ...previous, [animal]: 'eat' }));
          play(animal);
          ambient.notifyAnimalInteraction(animal, true);
          return;
        }
        triggerAnimalVisuals(animal, 'wave', food);
      },
      notifyDaisyGifted: (animal, wearing) => {
        if (arrivalsRef.current[animal] === 'peeking') {
          summonAnimal(animal, 0, true);
        }
        puppets[animal]?.play(wearing ? 'onPatHead' : 'onWave');
        setLastAction((previous) => ({ ...previous, [animal]: 'greet' }));
        play(animal);
        ambient.notifyAnimalInteraction(animal, false);
      },
      notifyAllDaisiesToggled: (wearing) => {
        summonAllPeeking(160);
        for (const animal of ANIMALS) {
          puppets[animal]?.play(wearing ? 'onPatHead' : 'onWave');
          play(animal);
        }
        setLastAction({ rabbit: 'greet', bear: 'greet', squirrel: 'greet' });
        ambient.notifyAnimalInteraction('rabbit', false);
      },
      notifyMeadowDance: () => {
        summonAllPeeking(120);
        if (reduced) return;
        setDanceWalking(true);
        if (danceTimerRef.current) window.clearTimeout(danceTimerRef.current);
        ANIMALS.forEach((animal, idx) => {
          const t = window.setTimeout(() => {
            puppets[animal]?.play('onJumpJoy');
            play(animal);
          }, idx * 95);
          arrivalTimersRef.current.push(t);
        });
        danceTimerRef.current = window.setTimeout(() => {
          danceTimerRef.current = 0;
          setDanceWalking(false);
        }, 1250);
      },
      summonPeekingFriends: () => {
        summonAllPeeking(160);
      },
    }),
    [triggerAnimalVisuals, summonAllPeeking, summonAnimal, puppets, ambient, reduced],
  );

  return (
    <section
      ref={sceneRef}
      className={`picnic-scene phase-${displayPhase} weather-${state.weather} ${!reduced ? 'rive-enhanced' : ''}`}
      aria-label="森林游戏场景"
      hidden={hidden}
    >
      <Landscape className="landscape" weather={state.weather} phase={state.phase} />
      {!reduced && (
        <>
          <PicnicStageRive
            state={state}
            daisy={anyDaisy}
            animalOffsets={animalOffsets}
            paused={hidden}
            reducedMotion={reduced}
            puppets={puppets}
            controllerRef={stageRef}
          />
          <div className="stage-loading" aria-hidden="true">
            <span className="stage-loading-badge">
              <Sprout />
            </span>
            <span className="stage-loading-dots">
              <i />
              <i />
              <i />
            </span>
          </div>
        </>
      )}
      <motion.button
        className="weather-button"
        aria-label={state.weather === 'sun' ? '变成下雨天' : '变成晴天'}
        onClick={() =>
          onAction({ type: 'WEATHER', weather: state.weather === 'sun' ? 'rain' : 'sun' })
        }
        whileTap={{ scale: 0.9 }}
      >
        <span key={state.weather} className="weather-art">
          <WeatherArt weather={state.weather} />
        </span>
      </motion.button>
      <SkyFlyby
        active={!hidden && !reduced && displayPhase === 2 && state.weather === 'sun'}
        pausedScheduling={basketOpen || captureStage !== 'idle'}
        onStartFlight={handleFlybyStart}
        onEndFlight={onFlybyEnd}
        onPuffCloud={onFlybyTap}
      />
      {showRainbow && state.weather === 'sun' && (state.phase === 1 || state.phase === 2) && (
        <SkyRainbow staticMode={reduced} />
      )}
      <span className="sr-only" data-stage-status role="status" aria-live="polite">
        {message}
      </span>
      {state.phase === 0 && (
        <>
          <motion.button
            type="button"
            className="indoor-postcard"
            aria-label="听听森林好朋友的邀请"
            onClick={() => {
              const friend = ANIMALS[cardFriendIndex % ANIMALS.length]!;
              setCardFriendIndex((n) => (n + 1) % ANIMALS.length);
              onAnimal(friend, 'wave');
            }}
            whileHover={{ rotate: 1, scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
          >
            <InvitationCardArt />
          </motion.button>
          <div className="indoor-blankets" role="group" aria-label="选择要带的野餐毯">
            {BLANKETS.map((blanket) => {
              const active = state.blanket === blanket;
              return (
                <motion.button
                  key={blanket}
                  type="button"
                  className={`folded-blanket folded-blanket-${blanket} ${active ? 'active' : ''}`}
                  aria-label={`带上${blanketNames[blanket]}小毯子`}
                  aria-pressed={active}
                  onClick={() => onAction({ type: 'BLANKET', blanket })}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.92 }}
                >
                  <FoldedBlanketArt color={blanket} />
                  {active && (
                    <span className="blanket-check" aria-hidden="true">
                      <Icon name="check" />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </>
      )}
      {state.phase >= 2 && <BlanketArt color={state.blanket} className="scene-blanket" />}
      {hasPeeking && (
        <motion.button
          type="button"
          className="blanket-call-cue"
          aria-label="喊好朋友过来野餐"
          onClick={() => {
            onSfx?.('hop');
            summonAllPeeking(160);
          }}
          initial={reduced ? undefined : { opacity: 0, scale: 0.84 }}
          animate={{ opacity: 1, scale: 1 }}
          whileTap={reduced ? undefined : { scale: 0.92 }}
        >
          <span className="blanket-call-ring" aria-hidden="true" />
          <Icon name="heart" />
        </motion.button>
      )}
      {state.phase !== 1 && (
        <div className="scene-basket-anchor">
          {state.phase === 2 && state.selected && (
            <motion.button
              key={state.selected}
              type="button"
              className={`held-food-badge ${draggedFood ? 'dragging-source' : ''}`}
              aria-label={`放回${foodNames[state.selected]}`}
              title={`放回${foodNames[state.selected]}（可拖给小动物）`}
              onPointerDown={(event) => {
                if (!onStartDragHeld || !state.selected || event.button > 0) return;
                const food = state.selected;
                const startX = event.clientX;
                const startY = event.clientY;
                const startDrag = (x: number, y: number) => {
                  cleanup();
                  suppressHeldClickRef.current = true;
                  window.setTimeout(() => {
                    suppressHeldClickRef.current = false;
                  }, 180);
                  onStartDragHeld(food, x, y);
                };
                const handleMove = (moveEvent: PointerEvent) => {
                  if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 10) {
                    startDrag(moveEvent.clientX, moveEvent.clientY);
                  }
                };
                const handleTouchMove = (touchEvent: TouchEvent) => {
                  if (touchEvent.cancelable) touchEvent.preventDefault();
                  const touch = touchEvent.touches[0];
                  if (touch && Math.hypot(touch.clientX - startX, touch.clientY - startY) > 10) {
                    startDrag(touch.clientX, touch.clientY);
                  }
                };
                const cleanup = () => {
                  window.removeEventListener('pointermove', handleMove);
                  window.removeEventListener('pointerup', cleanup);
                  window.removeEventListener('pointercancel', cleanup);
                  window.removeEventListener('touchmove', handleTouchMove);
                  window.removeEventListener('touchend', cleanup);
                  window.removeEventListener('touchcancel', cleanup);
                };
                window.addEventListener('pointermove', handleMove, { passive: true });
                window.addEventListener('pointerup', cleanup);
                window.addEventListener('pointercancel', cleanup);
                window.addEventListener('touchmove', handleTouchMove, { passive: false });
                window.addEventListener('touchend', cleanup);
                window.addEventListener('touchcancel', cleanup);
              }}
              onClick={() => {
                if (suppressHeldClickRef.current) return;
                onFood?.(state.selected!);
              }}
              initial={reduced ? undefined : { opacity: 0, y: 10, scale: 0.72 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              whileHover={reduced ? undefined : { scale: 1.07 }}
              whileTap={reduced ? undefined : { scale: 0.92 }}
            >
              <FoodArt food={state.selected} shadow={false} />
              <span className="held-food-cancel" aria-hidden="true">
                <Icon name="close" />
              </span>
            </motion.button>
          )}
          <motion.button
            type="button"
            className={`scene-basket ${basketInviting ? 'basket-inviting' : ''} ${basketOpen ? 'basket-active' : ''} ${basketDropActive ? 'basket-drop-hover' : ''}`}
            data-drop-hover={basketDropActive ? 'true' : 'false'}
            aria-label={state.phase === 0 ? '看看野餐篮' : '打开野餐篮'}
            aria-haspopup={state.phase === 2 ? 'dialog' : undefined}
            aria-expanded={state.phase === 2 ? basketOpen : undefined}
            onClick={() => {
              setBasketBounce((n) => n + 1);
              if (state.phase === 2) {
                summonAllPeeking(180);
              }
              onBasketTap?.();
            }}
            whileHover={reduced ? undefined : { scale: 1.04 }}
            whileTap={reduced ? undefined : { scale: 0.93 }}
          >
            <div
              key={basketBounce}
              className={basketBounce > 0 ? 'basket-art-wrap basket-bouncing' : 'basket-art-wrap'}
            >
              <BasketArt liner={state.blanket} foods={state.packed} />
            </div>
            {basketInviting && (
              <span className="basket-sparkles" aria-hidden="true">
                <i className="basket-sparkle basket-sparkle-1" />
                <i className="basket-sparkle basket-sparkle-2" />
              </span>
            )}
          </motion.button>
        </div>
      )}
      {/* Keep animal buttons and Rive instances mounted across phases to prevent WebGL black flashes. */}
      {ANIMALS.map((animal) => {
        const servings = state.served.filter((item) => item.animal === animal);
        const arrivalState = state.phase === 2 ? arrivals[animal] : 'seated';
        const wearingDaisy = Boolean(resolvedDaisies[animal]);
        const isStanding = arrivalState === 'arriving' || Boolean(standingAnimals[animal]);
        const isWalking =
          arrivalState === 'arriving' || Boolean(walkingAnimals[animal]) || danceWalking;
        const isSettling = Boolean(settlingAnimals[animal]);
        const handFlags = handFlagsMap[animal] ?? { left: false, right: false };
        const showSitZone =
          state.phase === 2 &&
          !state.selected &&
          !basketOpen &&
          !draggedFood &&
          !draggedDaisy &&
          captureStage === 'idle' &&
          arrivalState === 'seated' &&
          Boolean(standingAnimals[animal]) &&
          !isWalking;
        const offset = getAnimalOffset(animalOffsets, animal);
        const depthScale = getAnimalDepthScale(offset.y);
        const depthZ = getAnimalDepthZIndex(offset.y);
        const isBumped = Boolean(bumpedAnimals[animal]);
        const walkStyle = {
          ...(offset.x !== 0 ? { '--walk-x': `${offset.x.toFixed(2)}%` } : {}),
          ...(offset.y !== 0 ? { '--walk-y': `${offset.y.toFixed(2)}cqh` } : {}),
          ...(depthScale !== 1 ? { '--depth-scale': String(depthScale) } : {}),
          zIndex: depthZ,
        } as CSSProperties;
        const proximity = mouthProximities[animal] ?? 0;
        return (
          <div
            key={animal}
            className={`animal-slot animal-slot-${animal} ${isSettling ? 'animal-settling' : ''} ${!animalsVisible ? 'animal-parked' : ''}`}
            style={walkStyle}
          >
            <motion.button
              type="button"
              className={`animal animal-${animal} ${state.selected ? 'ready-to-share' : ''} ${danceWalking && !reduced ? 'animal-dancing' : ''} ${isBumped && !reduced ? 'animal-bumped' : ''} ${!animalsVisible ? 'animal-parked' : ''}`}
              data-arrival={arrivalState}
              data-daisy={wearingDaisy ? 'true' : 'false'}
              data-standing={isStanding ? 'true' : 'false'}
              data-walking={isWalking ? 'true' : 'false'}
              data-bumped={isBumped ? 'true' : 'false'}
              data-holding-left={handFlags.left ? 'true' : 'false'}
              data-holding-right={handFlags.right ? 'true' : 'false'}
              aria-label={animalNames[animal]}
              aria-hidden={!animalsVisible || undefined}
              tabIndex={!animalsVisible ? -1 : undefined}
              onPointerDown={(event) => {
                if (state.phase !== 2 || state.selected || event.button > 0) return;
                const startX = event.clientX;
                const startY = event.clientY;
                const initialOffset = getAnimalOffset(offsetsRef.current, animal);
                const sceneRect = sceneRef.current?.getBoundingClientRect();
                const sceneWidth = sceneRect?.width || window.innerWidth || 1200;
                const sceneHeight = sceneRect?.height || window.innerHeight || 520;
                const colliders = measureColliders();
                const activeContacts = new Set<Animal>();
                let gestureMode: 'none' | 'swipe-up-pending' | 'walk' = 'none';
                let bumpedThisDrag = false;
                let lastPointerY = startY;
                let lastStepX = startX;
                let lastStepY = startY;
                let finished = false;

                if (pendingHoldTimerRef.current[animal]) {
                  window.clearTimeout(pendingHoldTimerRef.current[animal]);
                  pendingHoldTimerRef.current[animal] = 0;
                }

                const suppressNextClick = () => {
                  suppressAnimalClickRef.current[animal] = true;
                  if (suppressAnimalTimerRef.current[animal]) {
                    window.clearTimeout(suppressAnimalTimerRef.current[animal]);
                  }
                  suppressAnimalTimerRef.current[animal] = window.setTimeout(() => {
                    suppressAnimalClickRef.current[animal] = false;
                    suppressAnimalTimerRef.current[animal] = 0;
                  }, 400);
                };

                const triggerSettleTransition = () => {
                  if (settleTimerRef.current[animal]) {
                    window.clearTimeout(settleTimerRef.current[animal]);
                  }
                  setSettlingAnimals((prev) => ({ ...prev, [animal]: true }));
                  settleTimerRef.current[animal] = window.setTimeout(() => {
                    settleTimerRef.current[animal] = 0;
                    setSettlingAnimals((prev) => {
                      if (!prev[animal]) return prev;
                      const next = { ...prev };
                      delete next[animal];
                      return next;
                    });
                  }, SETTLE_TRANSITION_MS);
                };

                const applyWalkStep = (cx: number, cy: number) => {
                  const deltaXPct = ((cx - startX) / sceneWidth) * 100;
                  const deltaYPct = ((cy - startY) / sceneHeight) * 100;
                  const desired: AnimalOffset = {
                    x: initialOffset.x + deltaXPct,
                    y: initialOffset.y + deltaYPct,
                  };
                  const resolved = resolveAnimalMove(
                    animal,
                    desired,
                    offsetsRef.current,
                    colliders,
                  );
                  offsetsRef.current = { ...offsetsRef.current, [animal]: resolved.offset };
                  onAnimalOffsetChange?.(animal, resolved.offset);

                  for (const contacted of activeContacts) {
                    if ((resolved.clearances[contacted] ?? Infinity) >= BUMP_RELEASE_RATIO) {
                      activeContacts.delete(contacted);
                    }
                  }
                  if (resolved.collidedWith) {
                    const target = resolved.collidedWith;
                    const now = Date.now();
                    if (
                      !activeContacts.has(target) &&
                      now - (lastBumpTimeRef.current[target] ?? 0) >= BUMP_COOLDOWN_MS
                    ) {
                      activeContacts.add(target);
                      bumpedThisDrag = true;
                      lastBumpTimeRef.current[target] = now;
                      triggerBumpVisual(target);
                      onAnimalBump?.(animal, target);
                    }
                  }

                  if (Math.hypot(cx - lastStepX, cy - lastStepY) > 38) {
                    lastStepX = cx;
                    lastStepY = cy;
                    onSfx?.(animal === 'bear' ? 'step' : 'hop');
                  }
                };

                const enterWalkMode = (cx: number, cy: number) => {
                  gestureMode = 'walk';
                  suppressNextClick();
                  // Pulling away naturally lets go of any held hand immediately.
                  onBreakHands?.(animal);
                  if (arrivalsRef.current[animal] === 'peeking') {
                    summonAllPeeking(120);
                  }
                  if (!standingRef.current[animal]) {
                    onPostureChange?.(animal, true, 'walk');
                  }
                  setWalkingAnimals((prev) => ({ ...prev, [animal]: true }));
                  applyWalkStep(cx, cy);
                };

                const commitHandHoldEvaluation = () => {
                  if (!standingRef.current[animal] || walkingRef.current[animal]) return;
                  const result = resolveHandHoldOnRelease(
                    animal,
                    offsetsRef.current,
                    standingRef.current,
                    measureColliders(),
                    handLinksRef.current,
                  );
                  if (result.snapped) {
                    triggerSettleTransition();
                    offsetsRef.current = { ...offsetsRef.current, [animal]: result.offset };
                    onAnimalOffsetChange?.(animal, result.offset);
                  }
                  if (
                    result.joinedLinks.length > 0 ||
                    result.links.length !== handLinksRef.current.length
                  ) {
                    onHandLinksChange?.(result.links, result.joinedLinks);
                  }
                };

                const updateGesture = (cx: number, cy: number) => {
                  if (finished) return;
                  lastPointerY = cy;
                  const dx = cx - startX;
                  const dy = cy - startY;

                  if (gestureMode === 'none') {
                    if (standingRef.current[animal]) {
                      // When standing, sitting is a simple tap below the feet, so any drag walks immediately.
                      if (Math.hypot(dx, dy) > 16) {
                        enterWalkMode(cx, cy);
                      }
                      return;
                    }
                    // When seated, short upward swipe stands joyfully; horizontal/downward or long upward drags walk.
                    if (Math.abs(dx) > 18 && Math.abs(dx) >= Math.abs(dy) * 0.8) {
                      enterWalkMode(cx, cy);
                      return;
                    }
                    if (dy > 18 && Math.abs(dy) > Math.abs(dx)) {
                      enterWalkMode(cx, cy);
                      return;
                    }
                    if (dy < -18 && Math.abs(dy) > Math.abs(dx)) {
                      gestureMode = 'swipe-up-pending';
                      suppressNextClick();
                      return;
                    }
                  } else if (gestureMode === 'swipe-up-pending') {
                    if (Math.abs(dy) > SWIPE_UP_MAX_PX || Math.abs(dx) > 18) {
                      enterWalkMode(cx, cy);
                    }
                    return;
                  }

                  if (gestureMode === 'walk') {
                    applyWalkStep(cx, cy);
                  }
                };

                const handlePointerMove = (moveEvent: PointerEvent) => {
                  updateGesture(moveEvent.clientX, moveEvent.clientY);
                };

                const handleTouchMove = (touchEvent: TouchEvent) => {
                  const touch = touchEvent.touches[0];
                  if (!touch) return;
                  if (
                    Math.hypot(touch.clientX - startX, touch.clientY - startY) > 10 &&
                    touchEvent.cancelable
                  ) {
                    touchEvent.preventDefault();
                  }
                  updateGesture(touch.clientX, touch.clientY);
                };

                const finishGesture = (fromRelease: boolean) => {
                  if (finished) return;
                  finished = true;
                  if (fromRelease && gestureMode === 'swipe-up-pending') {
                    const dy = lastPointerY - startY;
                    if (dy < -18) {
                      if (arrivalsRef.current[animal] === 'peeking') {
                        summonAnimal(animal, 0, true);
                      }
                      if (!standingRef.current[animal]) {
                        onPostureChange?.(animal, true, 'swipe');
                      }
                      puppets[animal]?.play('onJumpJoy');
                      play(animal);
                    }
                  }
                  if (gestureMode === 'walk') {
                    setWalkingAnimals((prev) => ({ ...prev, [animal]: false }));
                    walkingRef.current = { ...walkingRef.current, [animal]: false };
                    if (fromRelease && standingRef.current[animal]) {
                      if (bumpedThisDrag) {
                        if (pendingHoldTimerRef.current[animal]) {
                          window.clearTimeout(pendingHoldTimerRef.current[animal]);
                        }
                        pendingHoldTimerRef.current[animal] = window.setTimeout(() => {
                          pendingHoldTimerRef.current[animal] = 0;
                          commitHandHoldEvaluation();
                        }, HOLD_AFTER_BUMP_DELAY_MS);
                      } else {
                        commitHandHoldEvaluation();
                      }
                    }
                  }
                  window.removeEventListener('pointermove', handlePointerMove);
                  window.removeEventListener('pointerup', handlePointerUp);
                  window.removeEventListener('pointercancel', handleCancel);
                  window.removeEventListener('touchmove', handleTouchMove);
                  window.removeEventListener('touchend', handleTouchEnd);
                  window.removeEventListener('touchcancel', handleCancel);
                };

                const handlePointerUp = () => finishGesture(true);
                const handleTouchEnd = () => finishGesture(true);
                const handleCancel = () => finishGesture(false);

                window.addEventListener('pointermove', handlePointerMove, { passive: true });
                window.addEventListener('pointerup', handlePointerUp);
                window.addEventListener('pointercancel', handleCancel);
                window.addEventListener('touchmove', handleTouchMove, { passive: false });
                window.addEventListener('touchend', handleTouchEnd);
                window.addEventListener('touchcancel', handleCancel);
              }}
              onClick={(event) => {
                if (suppressAnimalClickRef.current[animal]) {
                  suppressAnimalClickRef.current[animal] = false;
                  if (suppressAnimalTimerRef.current[animal]) {
                    window.clearTimeout(suppressAnimalTimerRef.current[animal]);
                    suppressAnimalTimerRef.current[animal] = 0;
                  }
                  return;
                }
                if (state.phase === 2 && arrivalsRef.current[animal] === 'peeking') {
                  if (!state.selected) {
                    summonAnimal(animal, 0, true);
                    onAnimal(animal, 'wave');
                    return;
                  }
                  summonAllPeeking(120);
                }
                const rect = event.currentTarget.getBoundingClientRect();
                const y = (event.clientY - rect.top) / rect.height;
                const x = (event.clientX - rect.left) / rect.width;
                const zone = resolveTouchZone(
                  animal,
                  x,
                  y,
                  event.detail,
                  Boolean(standingRef.current[animal]),
                );
                if (!(state.phase === 2 && state.selected)) {
                  triggerAnimalVisuals(animal, zone, null);
                }
                onAnimal(animal, zone);
              }}
              whileHover={{ y: -5 }}
              whileTap={reduced ? { scale: 0.92 } : undefined}
            >
              {animal === 'squirrel' && <span className="squirrel-tail-hit" aria-hidden="true" />}
              <div className={`animal-gait animal-gait-${arrivalState}`}>
                <div
                  className={plays[animal] ? 'animal-portrait animal-playing' : 'animal-portrait'}
                >
                  <AnimalArt
                    key={plays[animal] ?? 0}
                    animal={animal}
                    happy={state.phase === 3}
                    daisy={wearingDaisy}
                    standing={isStanding}
                    gesture={
                      servings.length > 0 && lastAction[animal] === 'eat'
                        ? 'eat'
                        : plays[animal]
                          ? 'greet'
                          : undefined
                    }
                  />
                  {!reduced && (
                    <AnimalPuppet
                      animal={animal}
                      selected={state.selected}
                      rain={state.weather === 'rain'}
                      daisy={wearingDaisy}
                      speaking={speakingAnimal === animal}
                      standing={isStanding}
                      walking={isWalking}
                      holdLeftHand={handFlags.left}
                      holdRightHand={handFlags.right}
                      mouthProximity={proximity}
                      paused={!animalsVisible}
                      puppets={puppets}
                    />
                  )}
                </div>
                {state.phase === 2 && arrivalState === 'seated' && (
                  <ReactionBubble animal={animal} reaction={reactions[animal]} />
                )}
              </div>
              {state.phase === 2 && !reduced && arrivalState !== 'seated' && (
                <PeekBush animal={animal} leaving={arrivalState === 'arriving'} />
              )}
              <span className="sr-only">
                {animalNames[animal]}
                {servings.length > 0 && <span className="tiny-heart">♥</span>}
              </span>
            </motion.button>
            {showSitZone && (
              <button
                type="button"
                className="animal-sit-zone"
                data-sit-zone-for={animal}
                aria-label={`让${animalNames[animal]}坐下`}
                onClick={(event) => {
                  event.stopPropagation();
                  if (pendingHoldTimerRef.current[animal]) {
                    window.clearTimeout(pendingHoldTimerRef.current[animal]);
                    pendingHoldTimerRef.current[animal] = 0;
                  }
                  if (sitRippleTimerRef.current[animal]) {
                    window.clearTimeout(sitRippleTimerRef.current[animal]);
                  }
                  setSitRipples((prev) => ({ ...prev, [animal]: (prev[animal] ?? 0) + 1 }));
                  sitRippleTimerRef.current[animal] = window.setTimeout(() => {
                    sitRippleTimerRef.current[animal] = 0;
                    setSitRipples((prev) => {
                      if (!prev[animal]) return prev;
                      const next = { ...prev };
                      delete next[animal];
                      return next;
                    });
                  }, 520);
                  onPostureChange?.(animal, false, 'sit-tap');
                  puppets[animal]?.play('onWave');
                  play(animal);
                }}
              />
            )}
            {sitRipples[animal] ? (
              <span key={sitRipples[animal]} className="sit-ground-ripple" aria-hidden="true" />
            ) : null}
          </div>
        );
      })}
      {state.phase === 2 &&
        ANIMALS.map((animal) => {
          const servings = state.served.filter((item) => item.animal === animal);
          const plateLayout = computePlateLayout(
            servings.map((item) => item.food),
            servings,
            { hideFinished: true },
          );
          if (plateLayout.length === 0) return null;
          const plateContents = plateLayout.map((item) => foodNames[item.food]);
          const arrivalState = arrivals[animal];
          return (
            <div
              key={`plate-${animal}`}
              className={`animal-slot animal-plate-slot animal-slot-${animal}`}
            >
              <span
                className={`serving-plate ${arrivalState === 'seated' ? 'serving-plate-seated' : 'serving-plate-hidden'}`}
                role="group"
                data-animal-plate={animal}
                aria-label={`${animalNames[animal]}的食物：${plateContents.join('、')}`}
              >
                <ServingArt
                  foods={servings.map((item) => item.food)}
                  servings={servings}
                  pouringWater={Boolean(pouringAnimals[animal])}
                  hideFinished
                />
                {arrivalState === 'seated' &&
                  plateLayout.map((item) => (
                    <button
                      key={item.food}
                      type="button"
                      className={`plate-item-hit ${item.food === 'water' ? 'plate-cup-hit' : 'plate-snack-hit'}`}
                      data-plate-hit={item.food}
                      data-bite-stage={item.food !== 'water' ? String(item.bites) : undefined}
                      data-cup-level={item.food === 'water' ? item.cupLevel : undefined}
                      style={{
                        left: `${(item.x / 180) * 100}%`,
                        top: `${(item.y / 100) * 100}%`,
                        width: `${(item.width / 180) * 100}%`,
                        height: `${(item.height / 100) * 100}%`,
                      }}
                      aria-label={
                        item.food === 'water'
                          ? `让${animalNames[animal]}喝一口水`
                          : `让${animalNames[animal]}吃一口${foodNames[item.food]}`
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        if (state.selected) {
                          onAnimal(animal, 'wave');
                          return;
                        }
                        triggerAnimalVisuals(animal, 'wave', item.food);
                        onPlateSnackTap?.(animal, item.food);
                      }}
                    />
                  ))}
              </span>
            </div>
          );
        })}
      {state.phase === 1 && (
        <div className="discoveries">
          {discoveries.map(({ item, label, aria }) => {
            const found = state.discoveries.includes(item);
            return (
              <motion.button
                key={item}
                className={`discovery discovery-${item} ${found ? 'found' : ''}`}
                aria-label={aria}
                onClick={() => {
                  stageRef.current?.playDiscovery(item);
                  play(item);
                  onDiscover(item);
                }}
                whileTap={{ scale: 0.9 }}
                whileHover={{ y: -5 }}
              >
                <div className="discovery-art">
                  <DiscoveryArt item={item} found={found} />
                  {found && (
                    <span className="found-friend">
                      <DiscoveryFriend item={item} playCount={plays[item] ?? 0} />
                    </span>
                  )}
                </div>
                <span className="sr-only">{found ? `${discoveryNames[item]}，你好！` : label}</span>
              </motion.button>
            );
          })}
        </div>
      )}
      {state.phase === 2 && (
        <motion.button
          type="button"
          className={`meadow-daisy-patch ${draggedDaisy ? 'dragging-source' : ''}`}
          aria-label="给好朋友戴小雏菊花朵"
          aria-pressed={allDaisies}
          title="给好朋友戴小雏菊花朵（也可拖给小动物）"
          onPointerDown={(event) => {
            if (!onStartDragDaisy || event.button > 0) return;
            const startX = event.clientX;
            const startY = event.clientY;
            const startDrag = (x: number, y: number) => {
              cleanup();
              suppressDaisyClickRef.current = true;
              onStartDragDaisy(x, y);
            };
            const handleMove = (moveEvent: PointerEvent) => {
              if (Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) > 10) {
                startDrag(moveEvent.clientX, moveEvent.clientY);
              }
            };
            const handleTouchMove = (touchEvent: TouchEvent) => {
              if (touchEvent.cancelable) touchEvent.preventDefault();
              const touch = touchEvent.touches[0];
              if (touch && Math.hypot(touch.clientX - startX, touch.clientY - startY) > 10) {
                startDrag(touch.clientX, touch.clientY);
              }
            };
            const cleanup = () => {
              window.removeEventListener('pointermove', handleMove);
              window.removeEventListener('pointerup', cleanup);
              window.removeEventListener('pointercancel', cleanup);
              window.removeEventListener('touchmove', handleTouchMove);
              window.removeEventListener('touchend', cleanup);
              window.removeEventListener('touchcancel', cleanup);
            };
            const finishDragSuppression = () => {
              window.setTimeout(() => {
                suppressDaisyClickRef.current = false;
              }, 30);
              window.removeEventListener('pointerup', finishDragSuppression);
              window.removeEventListener('pointercancel', finishDragSuppression);
              window.removeEventListener('touchend', finishDragSuppression);
              window.removeEventListener('touchcancel', finishDragSuppression);
            };
            window.addEventListener('pointermove', handleMove, { passive: true });
            window.addEventListener('pointerup', cleanup);
            window.addEventListener('pointercancel', cleanup);
            window.addEventListener('touchmove', handleTouchMove, { passive: false });
            window.addEventListener('touchend', cleanup);
            window.addEventListener('touchcancel', cleanup);
            window.addEventListener('pointerup', finishDragSuppression);
            window.addEventListener('pointercancel', finishDragSuppression);
            window.addEventListener('touchend', finishDragSuppression);
            window.addEventListener('touchcancel', finishDragSuppression);
          }}
          onClick={() => {
            if (suppressDaisyClickRef.current) return;
            setDaisyBounce((n) => n + 1);
            summonAllPeeking(160);
            onToggleAllDaisies?.();
          }}
          whileHover={reduced ? undefined : { scale: 1.05, y: -2 }}
          whileTap={reduced ? undefined : { scale: 0.92 }}
        >
          <span
            key={daisyBounce}
            className={daisyBounce > 0 ? 'daisy-patch-art daisy-patch-bouncing' : 'daisy-patch-art'}
          >
            <MeadowDaisyPatchArt daisies={resolvedDaisies} />
          </span>
        </motion.button>
      )}
      {state.phase === 2 && (
        <div className="picnic-companions">
          {state.discoveries.map((item) => (
            <button
              key={item}
              type="button"
              className={`companion companion-${item}`}
              aria-label={`和${discoveryNames[item]}玩`}
              onClick={() => {
                stageRef.current?.playDiscovery(item);
                playCompanion(item);
                ambient.notifyCompanionInteraction(item);
                summonAllPeeking(180);
                onDiscover(item);
              }}
            >
              <DiscoveryFriend item={item} playCount={companionPlays[item] ?? 0} />
              {item === 'frog' && (
                <svg
                  className="companion-base companion-puddle"
                  viewBox="0 0 110 38"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="55"
                    cy="21"
                    rx="48"
                    ry="13"
                    fill="#8bcbd7"
                    stroke="#5c949e"
                    strokeWidth="2.4"
                  />
                  <ellipse cx="62" cy="18" rx="28" ry="6" fill="#aee0e8" opacity=".65" />
                  <ellipse
                    cx="55"
                    cy="20"
                    rx="22"
                    ry="8"
                    fill="#7ab96a"
                    stroke="#4b7349"
                    strokeWidth="2"
                  />
                </svg>
              )}
              {item === 'owl' && (
                <svg
                  className="companion-base companion-stump"
                  viewBox="0 0 80 38"
                  aria-hidden="true"
                >
                  <ellipse cx="40" cy="31" rx="30" ry="6" fill="#3a5b37" opacity=".16" />
                  <path
                    d="M20 11h40l6 20H14Z"
                    fill="#a87248"
                    stroke="#6d482e"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                  <ellipse
                    cx="40"
                    cy="11"
                    rx="20"
                    ry="5.5"
                    fill="#e4c193"
                    stroke="#6d482e"
                    strokeWidth="2.2"
                  />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
      {state.weather === 'rain' && state.phase !== 0 && (
        <>
          <svg
            className="rain-overlay"
            viewBox="0 0 1200 520"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {Array.from({ length: 30 }, (_, i) => ({ x: (i * 137) % 1200, y: (i * 83) % 470 }))
              .filter(({ x, y }) => state.phase === 1 || y < 140 || x < 100 || x > 1140)
              .map(({ x, y }, i) => (
                <path
                  key={i}
                  d={`m${x} ${y} -5 15`}
                  stroke="#8baca5"
                  strokeWidth="2"
                  opacity=".35"
                />
              ))}
          </svg>
          {state.phase >= 2 && (
            <>
              <PicnicShelter
                splashNonce={umbrellaSplash}
                animalOffsets={animalOffsets}
                onTap={() => {
                  setUmbrellaSplash((n) => n + 1);
                  onUmbrellaTap?.();
                }}
              />
              {!reduced && <StageUmbrellaCanopy className="stage-canopy" />}
            </>
          )}
        </>
      )}
      {captureStage !== 'idle' && (
        <div
          className={`camera-ceremony camera-ceremony-${captureStage}`}
          aria-live="assertive"
          aria-label="正在拍照留念"
        >
          <div className="camera-viewfinder" aria-hidden="true">
            <span className="vf-corner vf-tl" />
            <span className="vf-corner vf-tr" />
            <span className="vf-corner vf-bl" />
            <span className="vf-corner vf-br" />
            <span className="vf-focus-ring" />
          </div>
          <CameraCountdownBadge stage={captureStage} />
          {captureStage === 'flash' && <div className="camera-flash" aria-hidden="true" />}
        </div>
      )}
    </section>
  );
}
