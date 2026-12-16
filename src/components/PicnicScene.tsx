import { motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Animal, Blanket, Discovery, Food, PicnicAction, PicnicState } from '../game/model';
import { ANIMALS, favorites } from '../game/model';
import { animalNames, blanketNames, discoveryNames, foodNames } from '../game/content';
import { resolveTouchZone, type TouchZone } from '../game/dialogue';
import { useAmbientLife } from '../hooks/useAmbientLife';
import type { AircraftKind, FlybyDirection, SfxKind } from '../lib/SoundEffects';
import {
  AnimalArt,
  BasketArt,
  BlanketArt,
  CameraCountdownBadge,
  FoodArt,
  Icon,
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
import { ServingArt } from './ServingArt';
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

interface Props {
  puppets: Puppets;
  stageRef: RefObject<StageController | null>;
  daisy?: boolean;
  hidden?: boolean;
  state: PicnicState;
  message: string;
  basketOpen?: boolean;
  speakingAnimal?: Animal | null;
  basketPulseNonce?: number;
  reactions?: Partial<Record<Animal, AnimalReaction>>;
  draggedFood?: { food: Food; x: number; y: number } | null;
  showRainbow?: boolean;
  captureStage?: CaptureStage;
  onSfx?: (kind: SfxKind) => void;
  onStartDragHeld?: (food: Food, x: number, y: number) => void;
  onUmbrellaTap?: () => void;
  onFlybyStart?: (kind: AircraftKind, durationSec: number, direction: FlybyDirection) => void;
  onFlybyEnd?: () => void;
  onFlybyTap?: () => void;
  onAction: (action: PicnicAction) => void;
  onAnimal: (animal: Animal, zone: TouchZone) => void;
  onDiscover: (item: Discovery) => void;
  onBasketTap?: () => void;
  onFood?: (food: Food) => void;
}

const discoveries: { item: Discovery; label: string; aria: string }[] = [
  { item: 'butterfly', label: '看看花丛', aria: '找找花丛里的朋友' },
  { item: 'frog', label: '听听池塘', aria: '看看池塘里的朋友' },
  { item: 'owl', label: '敲敲树洞', aria: '敲敲树洞' },
];

export function PicnicScene({
  puppets,
  stageRef,
  daisy = false,
  hidden = false,
  state,
  message,
  basketOpen = false,
  speakingAnimal = null,
  basketPulseNonce = 0,
  reactions = {},
  draggedFood = null,
  showRainbow = false,
  captureStage = 'idle',
  onSfx,
  onStartDragHeld,
  onUmbrellaTap,
  onFlybyStart,
  onFlybyEnd,
  onFlybyTap,
  onAction,
  onAnimal,
  onDiscover,
  onBasketTap,
  onFood,
}: Props) {
  const [plays, setPlays] = useState<Record<string, number>>({});
  const [companionPlays, setCompanionPlays] = useState<Record<string, number>>({});
  const [lastAction, setLastAction] = useState<Record<string, 'greet' | 'eat'>>({});
  const [cardFriendIndex, setCardFriendIndex] = useState(0);
  const [basketBounce, setBasketBounce] = useState(0);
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
  const autoArrivalTimerRef = useRef(0);
  const prevPhaseRef = useRef(state.phase);
  const servedCountRef = useRef(state.served.length);
  servedCountRef.current = state.served.length;
  const sceneRef = useRef<HTMLElement>(null);
  const suppressHeldClickRef = useRef(false);
  const reduced = Boolean(useReducedMotion());
  const displayPhase = state.phase === 3 && !hidden ? 2 : state.phase;
  const animalsVisible = !hidden && state.phase >= 2;
  const hasPeeking = state.phase === 2 && ANIMALS.some((animal) => arrivals[animal] === 'peeking');
  const allSeated = ANIMALS.every((animal) => arrivals[animal] === 'seated');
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
    if (autoArrivalTimerRef.current) {
      window.clearTimeout(autoArrivalTimerRef.current);
      autoArrivalTimerRef.current = 0;
    }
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
      if (autoArrivalTimerRef.current) {
        window.clearTimeout(autoArrivalTimerRef.current);
        autoArrivalTimerRef.current = 0;
      }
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

  const scheduleAutoArrival = useCallback(
    (delayMs = 3500) => {
      if (autoArrivalTimerRef.current) {
        window.clearTimeout(autoArrivalTimerRef.current);
      }
      autoArrivalTimerRef.current = window.setTimeout(() => {
        autoArrivalTimerRef.current = 0;
        summonAllPeeking(650);
      }, delayMs);
    },
    [summonAllPeeking],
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
    scheduleAutoArrival(3500);
    return clearArrivalTimers;
  }, [state.phase, reduced, puppets, clearArrivalTimers, scheduleAutoArrival]);

  useEffect(() => clearArrivalTimers, [clearArrivalTimers]);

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

  function playCompanion(item: Discovery) {
    setCompanionPlays((previous) => ({ ...previous, [item]: (previous[item] ?? 0) + 1 }));
  }

  function triggerAnimalVisuals(animal: Animal, zone: TouchZone, feedingFood: Food | null) {
    const isEating = state.phase === 2 && Boolean(feedingFood);
    const action = isEating
      ? feedingFood === favorites[animal]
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
    ambient.notifyAnimalInteraction(animal, isEating && feedingFood === favorites[animal]);
  }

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
            daisy={daisy}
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
            className={`scene-basket ${basketInviting ? 'basket-inviting' : ''} ${basketOpen ? 'basket-active' : ''}`}
            aria-label={
              state.phase === 0
                ? '看看野餐篮'
                : remainingFoods.length > 0
                  ? '打开野餐篮'
                  : '看看空野餐篮'
            }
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
              <BasketArt liner={state.blanket} foods={remainingFoods} />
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
        const plateContents = servings.map((item) => foodNames[item.food]);
        const arrivalState = state.phase === 2 ? arrivals[animal] : 'seated';
        return (
          <motion.button
            key={animal}
            type="button"
            className={`animal animal-${animal} ${state.selected ? 'ready-to-share' : ''} ${!animalsVisible ? 'animal-parked' : ''}`}
            data-arrival={arrivalState}
            aria-label={animalNames[animal]}
            aria-hidden={!animalsVisible || undefined}
            tabIndex={!animalsVisible ? -1 : undefined}
            onClick={(event) => {
              if (state.phase === 2 && arrivalsRef.current[animal] === 'peeking') {
                if (!state.selected) {
                  summonAnimal(animal, 0, true);
                  scheduleAutoArrival(3500);
                  onAnimal(animal, 'wave');
                  return;
                }
                summonAllPeeking(120);
              }
              const rect = event.currentTarget.getBoundingClientRect();
              const y = (event.clientY - rect.top) / rect.height;
              const x = (event.clientX - rect.left) / rect.width;
              const zone = resolveTouchZone(animal, x, y, event.detail);
              triggerAnimalVisuals(animal, zone, state.selected);
              onAnimal(animal, zone);
            }}
            whileHover={{ y: -5 }}
            whileTap={reduced ? { scale: 0.92 } : undefined}
          >
            {animal === 'squirrel' && <span className="squirrel-tail-hit" aria-hidden="true" />}
            <div className={`animal-gait animal-gait-${arrivalState}`}>
              <div className={plays[animal] ? 'animal-portrait animal-playing' : 'animal-portrait'}>
                <AnimalArt
                  key={plays[animal] ?? 0}
                  animal={animal}
                  happy={state.phase === 3}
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
                    daisy={daisy}
                    speaking={speakingAnimal === animal}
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
            {state.phase === 2 && (
              <span
                className={`serving-plate ${arrivalState === 'seated' ? 'serving-plate-seated' : 'serving-plate-hidden'}`}
                role="img"
                data-animal-plate={animal}
                aria-label={
                  plateContents.length
                    ? `${animalNames[animal]}的餐盘：${plateContents.join('、')}`
                    : `${animalNames[animal]}的小餐盘`
                }
              >
                <ServingArt foods={servings.map((item) => item.food)} />
              </span>
            )}
          </motion.button>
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
