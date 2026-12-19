import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { blanketNames, chapters, foodNames } from '../../game/content';
import type { Animal, Discovery, Food, PicnicAction } from '../../game/model';
import { ANIMALS, favorites } from '../../game/model';
import {
  appendSticker,
  PHOTO_POSE_PRESETS,
  pickAutoStickerSlot,
  type PhotoFrameId,
  type PlacedSticker,
  type StickerKind,
} from '../../game/memoryDecor';
import {
  createDialogueTracker,
  PHASE_PRELOAD_IDS,
  pickAfterEatVoice,
  pickAnimalReaction,
  pickBumpVoice,
  pickDiscoveryReaction,
  pickFeedVoice,
  pickPostureVoice,
  type VoiceChoice,
} from '../../game/dialogue';
import {
  disconnectAnimalHands,
  type AnimalOffset,
  type AnimalOffsets,
  type HandLink,
} from '../../game/picnicPhysics';
import { usePicnic } from '../../hooks/usePicnic';
import type { AudioController } from '../../hooks/useAudio';
import { AppHeader } from '../../components/AppHeader';
import { FoodTray } from '../../components/FoodTray';
import { BasketModal } from '../../components/BasketModal';
import {
  PicnicScene,
  type CaptureStage,
  type PicnicSceneHandle,
  type TouchZone,
} from '../../components/PicnicScene';
import { MemoryStudio } from '../../components/MemoryStudio';
import { DaisyBloomArt, FoodArt, Icon } from '../../components/Illustrations';
import { JourneyArt } from '../../components/JourneyArt';
import type { AnimalReaction, ReactionKind } from '../../components/ReactionBubble';
import type { Puppets, Portraits } from '../../components/AnimalPuppet';
import { preloadStageRiveAssets, type StageController } from '../../components/PicnicStageRive';

interface PicnicWorldProps {
  audio: AudioController;
  canFullscreen: boolean;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onGoHome: () => void;
}

export default function PicnicWorld({
  audio,
  canFullscreen,
  fullscreen,
  onToggleFullscreen,
  onGoHome,
}: PicnicWorldProps) {
  const { state, dispatch } = usePicnic();
  const puppets = useRef<Puppets>({});
  const stageRef = useRef<StageController | null>(null);
  const sceneHandleRef = useRef<PicnicSceneHandle | null>(null);
  const trackerRef = useRef(createDialogueTracker());
  const reactionTimersRef = useRef<Partial<Record<Animal, number>>>({});
  const reactionIdRef = useRef(0);
  const ceremonyTimersRef = useRef<number[]>([]);
  const rainbowTimerRef = useRef(0);
  const stickerIdRef = useRef(0);
  const reduced = Boolean(useReducedMotion());
  const [portraits, setPortraits] = useState<Portraits>({});
  const [stagePhoto, setStagePhoto] = useState<string | undefined>(undefined);
  const [showRainbow, setShowRainbow] = useState(false);
  const [photoRainbow, setPhotoRainbow] = useState(false);
  const [captureStage, setCaptureStage] = useState<CaptureStage>('idle');
  const [retaking, setRetaking] = useState(false);
  const [photoNonce, setPhotoNonce] = useState(0);
  const [posePreset, setPosePreset] = useState(0);
  const [photoFrame, setPhotoFrame] = useState<PhotoFrameId>('classic');
  const [stickers, setStickers] = useState<PlacedSticker[]>([]);
  const [selectedSticker, setSelectedSticker] = useState<StickerKind | null>(null);
  const [feedback, setFeedback] = useState('');
  const [basketOpen, setBasketOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [basketPulseNonce, setBasketPulseNonce] = useState(0);
  const [cameraPulseNonce, setCameraPulseNonce] = useState(0);
  const [reactions, setReactions] = useState<Partial<Record<Animal, AnimalReaction>>>({});
  const [daisies, setDaisies] = useState<Partial<Record<Animal, boolean>>>({});
  const [standingAnimals, setStandingAnimals] = useState<Partial<Record<Animal, boolean>>>({});
  const [animalOffsets, setAnimalOffsets] = useState<AnimalOffsets>({});
  const [handLinks, setHandLinks] = useState<HandLink[]>([]);
  const [mouthProximities, setMouthProximities] = useState<Partial<Record<Animal, number>>>({});
  const [pouringAnimals, setPouringAnimals] = useState<Partial<Record<Animal, boolean>>>({});
  const pourTimersRef = useRef<Partial<Record<Animal, number>>>({});
  const [draggedFood, setDraggedFood] = useState<{ food: Food; x: number; y: number } | null>(null);
  const [draggedPackFood, setDraggedPackFood] = useState<{
    food: Food;
    x: number;
    y: number;
    overBasket: boolean;
  } | null>(null);
  const [draggedDaisy, setDraggedDaisy] = useState<{ x: number; y: number } | null>(null);
  const closeBasket = useCallback(() => setBasketOpen(false), []);
  const { playSfx, playFlyby, stopFlyby } = audio;
  const onFlybyTap = useCallback(() => {
    playSfx('cloudPuff');
  }, [playSfx]);
  const heading = useRef<HTMLHeadingElement>(null);
  const chapter = chapters[state.phase];
  const message = feedback || chapter.prompt;
  const date = new Intl.DateTimeFormat('sv-SE').format(new Date()).replaceAll('-', '.');

  const speakingAnimal: Animal | null =
    audio.speaking?.role === 'rabbit' ||
    audio.speaking?.role === 'bear' ||
    audio.speaking?.role === 'squirrel'
      ? audio.speaking.role
      : null;

  useEffect(() => {
    void preloadStageRiveAssets();
  }, []);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [state.phase]);

  useEffect(() => {
    audio.setAmbient(state.phase === 1 || state.phase === 2 ? state.weather : 'none');
  }, [audio, state.phase, state.weather]);

  useEffect(
    () => () => {
      audio.stopFlyby(0.1);
      audio.setAmbient('none');
    },
    [audio],
  );

  useEffect(
    () => () => {
      for (const timer of Object.values(reactionTimersRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
      for (const timer of Object.values(pourTimersRef.current)) {
        if (timer) window.clearTimeout(timer);
      }
      for (const timer of ceremonyTimersRef.current) {
        window.clearTimeout(timer);
      }
      if (rainbowTimerRef.current) window.clearTimeout(rainbowTimerRef.current);
    },
    [],
  );

  function showReaction(animal: Animal, kind: ReactionKind) {
    const existing = reactionTimersRef.current[animal];
    if (existing) window.clearTimeout(existing);
    reactionIdRef.current += 1;
    const id = reactionIdRef.current;
    setReactions((prev) => ({ ...prev, [animal]: { id, kind } }));
    reactionTimersRef.current[animal] = window.setTimeout(() => {
      setReactions((prev) => {
        if (prev[animal]?.id !== id) return prev;
        const next = { ...prev };
        delete next[animal];
        return next;
      });
    }, 2200);
  }

  function warmPhaseAudio(phase: number) {
    if (phase >= 1) {
      audio.preload(PHASE_PRELOAD_IDS[2] ?? []);
    }
  }

  function say(text: string) {
    setFeedback(text);
    audio.speak(text);
    audio.setAmbient(state.phase === 1 || state.phase === 2 ? state.weather : 'none');
  }

  function sayChoice(choice: VoiceChoice, animal?: Animal) {
    setFeedback(choice.message);
    audio.speakById(choice.id, { restart: true });
    audio.setAmbient(state.phase === 1 || state.phase === 2 ? state.weather : 'none');
    if (choice.cue === 'basket') setBasketPulseNonce((n) => n + 1);
    if (choice.cue === 'camera') setCameraPulseNonce((n) => n + 1);
    if (
      animal &&
      (choice.cue === 'craving' ||
        choice.cue === 'hearts' ||
        choice.cue === 'music' ||
        choice.cue === 'sparkle')
    ) {
      showReaction(animal, choice.cue);
    }
  }

  function clearCeremonyTimers() {
    for (const timer of ceremonyTimersRef.current) {
      window.clearTimeout(timer);
    }
    ceremonyTimersRef.current = [];
  }

  function clearRainbowTimer() {
    if (rainbowTimerRef.current) {
      window.clearTimeout(rainbowTimerRef.current);
      rainbowTimerRef.current = 0;
    }
  }

  function captureStageSnapshots() {
    const unified = stageRef.current?.capturePhoto();
    setStagePhoto(unified);
    const photos: Portraits = {};
    for (const animal of ANIMALS) {
      const portrait = puppets.current[animal]?.snapshot();
      if (portrait) photos[animal] = portrait;
    }
    setPortraits(photos);
  }

  function act(action: PicnicAction) {
    dispatch(action);
    audio.chime();
    warmPhaseAudio(state.phase);
    if (action.type === 'WEATHER') {
      if (
        state.weather === 'rain' &&
        action.weather === 'sun' &&
        (state.phase === 1 || state.phase === 2)
      ) {
        clearRainbowTimer();
        setShowRainbow(true);
        audio.playSfx('rainbow');
        rainbowTimerRef.current = window.setTimeout(() => {
          rainbowTimerRef.current = 0;
          setShowRainbow(false);
        }, 6500);
      } else if (action.weather === 'rain') {
        clearRainbowTimer();
        setShowRainbow(false);
      }
      say(
        action.weather === 'rain'
          ? '滴答滴答，下小雨啦。撑起伞，也可以一起野餐。'
          : '太阳出来啦！小花也抬起了头。',
      );
      audio.setAmbient(state.phase === 1 || state.phase === 2 ? action.weather : 'none');
    }
    if (action.type === 'BLANKET') say(`带上${blanketNames[action.blanket]}的小毯子，真好看！`);
  }

  function onFood(food: Food) {
    audio.chime();
    if (state.phase === 0) {
      dispatch({ type: 'PACK', food });
      say(
        state.packed.includes(food)
          ? `${foodNames[food]}先留在这里。还想带什么呢？`
          : `${foodNames[food]}装好啦！还想带什么呢？`,
      );
    } else {
      warmPhaseAudio(2);
      dispatch({ type: 'SELECT', food });
      setBasketOpen(false);
      setBasketPulseNonce((n) => n + 1);
      say(
        state.selected === food
          ? '没关系，再挑一样喜欢的吧。'
          : `想把${foodNames[food]}分享给谁呢？点点小动物吧。`,
      );
    }
  }

  function onBasketTap() {
    audio.chime();
    if (state.phase === 0) {
      say(
        state.packed.length > 0
          ? '野餐篮装得满满的，可以出发去森林啦！'
          : '野餐篮还是空空的，挑些好吃的装进来吧！',
      );
      return;
    }
    if (state.phase === 2) {
      warmPhaseAudio(2);
      audio.playSfx('basket');
      if (basketOpen) {
        setBasketOpen(false);
        return;
      }
      setBasketOpen(true);
      say('打开野餐篮，看看带了什么好吃的吧！');
    }
  }

  const triggerPourVisual = useCallback((animal: Animal) => {
    const prev = pourTimersRef.current[animal];
    if (prev) window.clearTimeout(prev);
    setPouringAnimals((cur) => ({ ...cur, [animal]: true }));
    pourTimersRef.current[animal] = window.setTimeout(() => {
      pourTimersRef.current[animal] = 0;
      setPouringAnimals((cur) => ({ ...cur, [animal]: false }));
    }, 900);
  }, []);

  const performFeed = useCallback(
    (animal: Animal, food: Food, options?: { highCatch?: boolean }) => {
      setHandLinks((prev) => disconnectAnimalHands(prev, animal));
      const shouldStandAndJump = Boolean(options?.highCatch) || food === favorites[animal];
      if (shouldStandAndJump) {
        setStandingAnimals((prev) => (prev[animal] ? prev : { ...prev, [animal]: true }));
        audio.playSfx('hop');
      }
      setMouthProximities({});
      dispatch({ type: 'FEED', animal });
      audio.chime();
      if (food === 'water') {
        audio.playSfx('waterFill');
        triggerPourVisual(animal);
      } else {
        audio.playSfx('eat');
      }
      sceneHandleRef.current?.notifyFed(animal, food, options);
      warmPhaseAudio(2);
      sayChoice(pickFeedVoice(animal, food), animal);
    },
    [audio, dispatch, triggerPourVisual],
  );

  const handlePlateSnackTap = useCallback(
    (animal: Animal, food: Food) => {
      if (state.phase !== 2) return;
      warmPhaseAudio(2);
      const currentItem = state.served.find((item) => item.animal === animal && item.food === food);
      if (!currentItem) return;
      const isFinished =
        food === 'water' ? currentItem.cupLevel === 'empty' : (currentItem.bites ?? 0) >= 2;
      if (isFinished) {
        audio.chime();
        setBasketPulseNonce((n) => n + 1);
        sayChoice(pickAfterEatVoice(animal), animal);
        return;
      }
      dispatch({ type: 'NIBBLE', animal, food });
      audio.playSfx(food === 'water' ? 'drink' : 'eat');
      const willFinish =
        food === 'water' ? currentItem.cupLevel === 'half' : (currentItem.bites ?? 0) >= 1;
      if (willFinish) {
        setBasketPulseNonce((n) => n + 1);
        sayChoice(pickAfterEatVoice(animal), animal);
      } else {
        sayChoice(pickFeedVoice(animal, food), animal);
      }
    },
    [audio, dispatch, state.phase, state.served],
  );

  const handlePostureChange = useCallback(
    (animal: Animal, standing: boolean, source: 'swipe' | 'walk' | 'sit-tap') => {
      warmPhaseAudio(2);
      setStandingAnimals((prev) => ({ ...prev, [animal]: standing }));
      if (standing) {
        audio.chime();
        audio.playSfx('hop');
        showReaction(animal, 'sparkle');
        if (source === 'swipe') {
          sayChoice(pickPostureVoice(animal, true), animal);
        }
      } else {
        setHandLinks((prev) => disconnectAnimalHands(prev, animal));
        audio.playSfx('step');
        if (source === 'swipe' || source === 'sit-tap') {
          sayChoice(pickPostureVoice(animal, false));
        }
      }
    },
    [audio, state.phase, state.weather],
  );

  const handleBreakHands = useCallback((animal: Animal) => {
    setHandLinks((prev) => disconnectAnimalHands(prev, animal));
  }, []);

  const handleHandLinksChange = useCallback(
    (nextLinks: HandLink[], joinedLinks: HandLink[]) => {
      setHandLinks(nextLinks);
      if (joinedLinks.length > 0) {
        audio.chime();
        const celebrated = new Set<Animal>();
        for (const link of joinedLinks) {
          celebrated.add(link.left);
          celebrated.add(link.right);
        }
        for (const friend of celebrated) {
          showReaction(friend, 'hearts');
        }
      }
    },
    [audio],
  );

  const handleAnimalOffsetChange = useCallback((animal: Animal, offset: AnimalOffset) => {
    setAnimalOffsets((prev) => ({ ...prev, [animal]: offset }));
  }, []);

  const handleAnimalBump = useCallback(
    (_mover: Animal, bumped: Animal) => {
      warmPhaseAudio(2);
      audio.playSfx(bumped === 'bear' ? 'boop' : 'giggle');
      const choice = pickBumpVoice(bumped, trackerRef.current);
      sayChoice(choice, bumped);
    },
    [audio, state.phase, state.weather],
  );

  function onAnimal(animal: Animal, zone: TouchZone) {
    warmPhaseAudio(state.phase);
    if (state.phase === 2 && state.selected) {
      performFeed(animal, state.selected);
      return;
    }
    if (state.phase === 2 && zone === 'wave') {
      setHandLinks((prev) => disconnectAnimalHands(prev, animal));
    }
    if (state.phase === 2 && zone === 'feet') {
      audio.playSfx('giggle');
    } else if (state.phase === 2 && zone === 'special') {
      audio.playSfx(animal === 'bear' ? 'boop' : animal === 'rabbit' ? 'earFlop' : 'tailWhoosh');
    }
    const choice = pickAnimalReaction(animal, zone, state, trackerRef.current);
    sayChoice(choice, state.phase === 2 ? animal : undefined);
  }

  function onDiscover(item: Discovery) {
    dispatch({ type: 'DISCOVER', item });
    audio.chime();
    warmPhaseAudio(state.phase);
    if (state.phase === 2 && item === 'owl') {
      setHandLinks([]);
      setStandingAnimals({ rabbit: true, bear: true, squirrel: true });
      audio.playSfx('hop');
      sceneHandleRef.current?.notifyMeadowDance();
      showReaction('bear', 'music');
    }
    sayChoice(pickDiscoveryReaction(item, state.phase));
  }

  function onUmbrellaTap() {
    audio.playSfx('umbrella');
    warmPhaseAudio(2);
    sayChoice({
      id: 'umbrella-tap',
      message: '雨点落在大伞上，发出叮咚叮咚的好听声音！',
    });
  }

  const giftDaisyToAnimal = useCallback(
    (animal: Animal) => {
      warmPhaseAudio(2);
      audio.chime();
      audio.playSfx('stamp');
      const nextWearing = !daisies[animal];
      setDaisies((prev) => ({ ...prev, [animal]: nextWearing }));
      sceneHandleRef.current?.notifyDaisyGifted(animal, nextWearing);
      if (nextWearing) {
        showReaction(animal, 'sparkle');
      }
      const choice = pickAnimalReaction(
        animal,
        nextWearing ? 'head' : 'wave',
        state,
        trackerRef.current,
      );
      setFeedback(choice.message);
      audio.speakById(choice.id, { restart: true });
      audio.setAmbient(state.phase === 1 || state.phase === 2 ? state.weather : 'none');
    },
    [audio, daisies, state],
  );

  function handleToggleAllDaisies() {
    if (state.phase !== 2) return;
    warmPhaseAudio(2);
    audio.chime();
    audio.playSfx('stamp');
    const allWearing = ANIMALS.every((animal) => Boolean(daisies[animal]));
    const nextValue = !allWearing;
    setDaisies({ rabbit: nextValue, bear: nextValue, squirrel: nextValue });
    sceneHandleRef.current?.notifyAllDaisiesToggled(nextValue);
    if (nextValue) {
      for (const animal of ANIMALS) {
        showReaction(animal, 'sparkle');
      }
    }
    const leadAnimal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)] ?? 'rabbit';
    const choice = pickAnimalReaction(
      leadAnimal,
      nextValue ? 'head' : 'wave',
      state,
      trackerRef.current,
    );
    setFeedback(
      nextValue ? '给好朋友们都戴上了香香的小雏菊花朵，真好看！' : '把小雏菊花朵轻轻放回草地上啦。',
    );
    audio.speakById(choice.id, { restart: true });
  }

  function startDaisyDrag(x: number, y: number) {
    if (state.phase !== 2) return;
    warmPhaseAudio(2);
    setDraggedDaisy({ x, y });
    stageRef.current?.lookAt(x, y, { touch: true });
  }

  function startFoodDrag(food: Food, x: number, y: number, _fromBasket: boolean) {
    if (state.phase !== 2) return;
    warmPhaseAudio(2);
    if (state.selected !== food) {
      dispatch({ type: 'SELECT', food });
      audio.chime();
    }
    setDraggedFood({ food, x, y });
    stageRef.current?.lookAt(x, y, { touch: true });
  }

  function startPackDrag(food: Food, x: number, y: number) {
    if (state.phase !== 0 || state.packed.includes(food)) return;
    setDraggedPackFood({ food, x, y, overBasket: false });
  }

  const activePackFood = draggedPackFood?.food ?? null;
  useEffect(() => {
    if (!activePackFood) return;
    let finished = false;
    document.body.classList.add('food-dragging');

    const isOverBasket = (clientX: number, clientY: number): boolean => {
      const el = document.querySelector<HTMLElement>('.scene-basket');
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return (
        clientX >= rect.left - 24 &&
        clientX <= rect.right + 24 &&
        clientY >= rect.top - 28 &&
        clientY <= rect.bottom + 20
      );
    };

    const updateDrag = (x: number, y: number) => {
      if (finished) return;
      setDraggedPackFood({ food: activePackFood, x, y, overBasket: isOverBasket(x, y) });
    };

    const finishDrag = (x: number, y: number) => {
      if (finished) return;
      finished = true;
      const dropped = isOverBasket(x, y);
      setDraggedPackFood(null);
      if (dropped) {
        dispatch({ type: 'PACK', food: activePackFood });
        setBasketPulseNonce((n) => n + 1);
        audio.chime();
        audio.playSfx('basket');
        const msg = `${foodNames[activePackFood]}装好啦！还想带什么呢？`;
        setFeedback(msg);
        audio.speak(msg);
      }
    };

    const onPointerMove = (event: PointerEvent) => updateDrag(event.clientX, event.clientY);
    const onPointerUp = (event: PointerEvent) => finishDrag(event.clientX, event.clientY);
    const onPointerCancel = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (!finished) {
        finished = true;
        setDraggedPackFood(null);
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      const touch = event.touches[0];
      if (touch) updateDrag(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      finishDrag(touch ? touch.clientX : -1, touch ? touch.clientY : -1);
    };
    const onTouchCancel = () => {
      if (!finished) {
        finished = true;
        setDraggedPackFood(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    return () => {
      document.body.classList.remove('food-dragging');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [activePackFood, audio, dispatch]);

  useEffect(() => {
    if (!draggedFood) return;
    const activeFood = draggedFood.food;
    let finished = false;
    document.body.classList.add('food-dragging');

    const findAnimalDrop = (
      clientX: number,
      clientY: number,
    ): { animal: Animal; highCatch: boolean } | null => {
      for (const animal of ANIMALS) {
        const el = document.querySelector<HTMLElement>(`.animal-${animal}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left - 12 &&
          clientX <= rect.right + 12 &&
          clientY >= rect.top - 48 &&
          clientY <= rect.bottom + 8
        ) {
          const highCatch = clientY <= rect.top + rect.height * 0.35;
          return { animal, highCatch };
        }
      }
      return null;
    };

    const computeProximities = (clientX: number, clientY: number) => {
      const next: Partial<Record<Animal, number>> = {};
      for (const animal of ANIMALS) {
        const el = document.querySelector<HTMLElement>(`.animal-${animal}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.42;
        const dist = Math.hypot(clientX - cx, clientY - cy);
        if (dist < 185) {
          next[animal] = Number(Math.max(0, Math.min(1, 1 - dist / 185)).toFixed(3));
        } else {
          next[animal] = 0;
        }
      }
      setMouthProximities(next);
    };

    computeProximities(draggedFood.x, draggedFood.y);

    const updateDragPoint = (x: number, y: number) => {
      if (finished) return;
      setDraggedFood({ food: activeFood, x, y });
      computeProximities(x, y);
      stageRef.current?.lookAt(x, y, { touch: true });
    };

    const finishDragAt = (x: number, y: number) => {
      if (finished) return;
      finished = true;
      const dropTarget = findAnimalDrop(x, y);
      setDraggedFood(null);
      setMouthProximities({});
      if (dropTarget) {
        performFeed(dropTarget.animal, activeFood, { highCatch: dropTarget.highCatch });
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      updateDragPoint(event.clientX, event.clientY);
    };

    const onPointerUp = (event: PointerEvent) => {
      finishDragAt(event.clientX, event.clientY);
    };

    const onPointerCancel = (event: PointerEvent) => {
      // On iOS/iPadOS Safari, closing the <dialog> mid-drag can emit touch pointercancel
      // while the finger is still down; let touchend/touchcancel own touch completion.
      if (event.pointerType === 'touch') return;
      if (!finished) {
        finished = true;
        setDraggedFood(null);
        setMouthProximities({});
      }
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      const touch = event.touches[0];
      if (touch) updateDragPoint(touch.clientX, touch.clientY);
    };

    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      finishDragAt(touch ? touch.clientX : -1, touch ? touch.clientY : -1);
    };

    const onTouchCancel = () => {
      if (!finished) {
        finished = true;
        setDraggedFood(null);
        setMouthProximities({});
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    return () => {
      document.body.classList.remove('food-dragging');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [draggedFood?.food, performFeed]);

  const draggingDaisy = Boolean(draggedDaisy);
  useEffect(() => {
    if (!draggingDaisy) return;
    let finished = false;
    document.body.classList.add('food-dragging');

    const findAnimalAtPoint = (clientX: number, clientY: number): Animal | null => {
      for (const animal of ANIMALS) {
        const el = document.querySelector<HTMLElement>(`.animal-${animal}`);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left - 10 &&
          clientX <= rect.right + 10 &&
          clientY >= rect.top - 10 &&
          clientY <= rect.bottom + 10
        ) {
          return animal;
        }
      }
      return null;
    };

    const updateDragPoint = (x: number, y: number) => {
      if (finished) return;
      setDraggedDaisy({ x, y });
      stageRef.current?.lookAt(x, y, { touch: true });
    };

    const finishDragAt = (x: number, y: number) => {
      if (finished) return;
      finished = true;
      const targetAnimal = findAnimalAtPoint(x, y);
      setDraggedDaisy(null);
      stageRef.current?.lookAt(null, null);
      if (targetAnimal) {
        giftDaisyToAnimal(targetAnimal);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      updateDragPoint(event.clientX, event.clientY);
    };
    const onPointerUp = (event: PointerEvent) => {
      finishDragAt(event.clientX, event.clientY);
    };
    const onPointerCancel = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (!finished) {
        finished = true;
        setDraggedDaisy(null);
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.cancelable) event.preventDefault();
      const touch = event.touches[0];
      if (touch) updateDragPoint(touch.clientX, touch.clientY);
    };
    const onTouchEnd = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      finishDragAt(touch ? touch.clientX : -1, touch ? touch.clientY : -1);
    };
    const onTouchCancel = () => {
      if (!finished) {
        finished = true;
        setDraggedDaisy(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    return () => {
      document.body.classList.remove('food-dragging');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [draggingDaisy, giftDaisyToAnimal]);

  function move(type: 'NEXT' | 'BACK' | 'RESET') {
    if (captureStage !== 'idle' || retaking) return;
    if (type === 'NEXT' && state.phase === 2) {
      setBasketOpen(false);
      setDraggedFood(null);
      setDraggedPackFood(null);
      setDraggedDaisy(null);
      if (reduced) {
        audio.playSfx('shutter');
        captureStageSnapshots();
        setPhotoRainbow(showRainbow);
        setPhotoNonce((n) => n + 1);
        dispatch({ type });
        setFeedback('');
        warmPhaseAudio(3);
        audio.speak(chapters[3]!.prompt);
        audio.setAmbient('none');
        return;
      }

      clearCeremonyTimers();
      const rainbowAtStart = showRainbow;
      if (rainbowAtStart) {
        clearRainbowTimer();
        rainbowTimerRef.current = window.setTimeout(() => {
          rainbowTimerRef.current = 0;
          setShowRainbow(false);
        }, 4500);
      }
      setCaptureStage('countdown-3');
      audio.playSfx('countdown3');
      audio.speakById('photo-count-3', { restart: true });
      stageRef.current?.lookAt(null, null);
      const preset = PHOTO_POSE_PRESETS[posePreset % PHOTO_POSE_PRESETS.length]!;
      ceremonyTimersRef.current = [
        window.setTimeout(() => {
          setCaptureStage('countdown-2');
          audio.playSfx('countdown2');
          audio.speakById('photo-count-2', { restart: true });
          stageRef.current?.lookAt(null, null);
          for (const animal of ANIMALS) {
            puppets.current[animal]?.play(preset.actions[animal]);
          }
        }, 900),
        window.setTimeout(() => {
          setCaptureStage('countdown-1');
          audio.playSfx('countdown1');
          audio.speakById('photo-count-1', { restart: true });
        }, 1800),
        window.setTimeout(() => {
          setCaptureStage('cheese');
          audio.speakById('photo-cheese', { restart: true });
          stageRef.current?.lookAt(null, null);
          for (const animal of ANIMALS) {
            puppets.current[animal]?.play(preset.actions[animal]);
          }
        }, 2700),
        window.setTimeout(() => {
          setCaptureStage('flash');
          audio.playSfx('shutter');
          captureStageSnapshots();
          setPhotoRainbow(rainbowAtStart);
        }, 3550),
        window.setTimeout(() => {
          setCaptureStage('idle');
          setPhotoNonce((n) => n + 1);
          dispatch({ type: 'NEXT' });
          setFeedback('');
          warmPhaseAudio(3);
          audio.speak(chapters[3]!.prompt);
          audio.setAmbient('none');
        }, 3900),
      ];
      return;
    }

    clearCeremonyTimers();
    setCaptureStage('idle');
    setRetaking(false);
    setSelectedSticker(null);
    if (type === 'BACK' && state.phase === 2) {
      setHandLinks([]);
    }
    if (type === 'BACK' && state.phase <= 1) {
      clearRainbowTimer();
      setShowRainbow(false);
    }
    if (type === 'RESET') {
      clearRainbowTimer();
      setShowRainbow(false);
      setPhotoRainbow(false);
      setStagePhoto(undefined);
      setPortraits({});
      setDaisies({});
      setStandingAnimals({});
      setAnimalOffsets({});
      setHandLinks([]);
      setMouthProximities({});
      setPouringAnimals({});
      setStickers([]);
      setSelectedSticker(null);
      setPhotoFrame('classic');
      setPosePreset(0);
      setPhotoNonce(0);
      trackerRef.current.reset();
    }
    dispatch({ type });
    setBasketOpen(false);
    setDraggedFood(null);
    setDraggedPackFood(null);
    setDraggedDaisy(null);
    setFeedback('');
    audio.chime();
    const nextPhase =
      type === 'RESET'
        ? 0
        : type === 'NEXT'
          ? Math.min(3, state.phase + 1)
          : Math.max(0, state.phase - 1);
    warmPhaseAudio(nextPhase);
    audio.speak(chapters[nextPhase]!.prompt);
    audio.setAmbient(nextPhase === 1 || nextPhase === 2 ? state.weather : 'none');
  }

  function handleRetakePhoto() {
    if (state.phase !== 3 || retaking || captureStage !== 'idle') return;
    const nextPreset = (posePreset + 1) % PHOTO_POSE_PRESETS.length;
    setPosePreset(nextPreset);
    const preset = PHOTO_POSE_PRESETS[nextPreset]!;

    if (reduced) {
      audio.playSfx('shutter');
      captureStageSnapshots();
      setPhotoNonce((n) => n + 1);
      setFeedback(`咔嚓！换成“${preset.label}”再拍一张！`);
      return;
    }

    clearCeremonyTimers();
    setRetaking(true);
    setCaptureStage('cheese');
    audio.playSfx('countdown1');
    audio.speakById('photo-cheese', { restart: true });
    ceremonyTimersRef.current = [
      window.setTimeout(() => {
        stageRef.current?.lookAt(null, null);
        for (const animal of ANIMALS) {
          puppets.current[animal]?.play(preset.actions[animal]);
        }
      }, 90),
      window.setTimeout(() => {
        setCaptureStage('flash');
        audio.playSfx('shutter');
        captureStageSnapshots();
      }, 820),
      window.setTimeout(() => {
        setCaptureStage('idle');
        setRetaking(false);
        setPhotoNonce((n) => n + 1);
        setFeedback(`咔嚓！换成“${preset.label}”又拍好啦！`);
      }, 1140),
    ];
  }

  function handleStickerButton(kind: StickerKind) {
    audio.playSfx('stamp');
    if (selectedSticker === kind) {
      setSelectedSticker(null);
      return;
    }
    setSelectedSticker(kind);
    stickerIdRef.current += 1;
    const id = stickerIdRef.current;
    const slot = pickAutoStickerSlot(id - 1);
    setStickers((prev) => appendSticker(prev, { kind, ...slot }, id));
  }

  function handleStampAt(x: number, y: number) {
    if (!selectedSticker) return;
    audio.playSfx('stamp');
    stickerIdRef.current += 1;
    const id = stickerIdRef.current;
    const rotate = ((id * 11) % 24) - 12;
    setStickers((prev) =>
      appendSticker(prev, { kind: selectedSticker, x, y, rotate, scale: 1 }, id),
    );
  }

  function handleSelectFrame(frame: PhotoFrameId) {
    audio.playSfx('stamp');
    setPhotoFrame(frame);
  }

  function handleClearStickers() {
    audio.chime();
    setStickers([]);
    setSelectedSticker(null);
  }

  function handleAnimalBye(animal: Animal) {
    const choice = pickAnimalReaction(animal, 'wave', state, trackerRef.current);
    sayChoice(choice, animal);
  }

  async function savePhoto() {
    setSaving(true);
    try {
      const { exportMemory } = await import('../../lib/exportMemory');
      await exportMemory(state, date, portraits, stagePhoto, {
        daisies,
        standingAnimals,
        animalOffsets,
        frame: photoFrame,
        stickers,
        showRainbow: photoRainbow,
        posePreset,
      });
      say('纪念照准备好啦！可以在下载的图片里找到它。');
    } catch (error) {
      say(error instanceof Error ? error.message : '纪念照暂时没有保存成功，请再试一次。');
    } finally {
      setSaving(false);
    }
  }

  const canContinue =
    state.phase === 0
      ? state.packed.length > 0
      : state.phase === 2
        ? state.served.length > 0
        : true;

  const remainingFoodsCount = state.packed.filter(
    (food) => !state.served.some((item) => item.food === food),
  ).length;
  const cameraEncouraged =
    state.phase === 2 && remainingFoodsCount === 0 && state.served.length > 0;

  return (
    <div className="app-shell">
      <AppHeader
        world="picnic"
        soundEnabled={audio.enabled}
        canFullscreen={canFullscreen}
        fullscreen={fullscreen}
        onToggleSound={audio.toggle}
        onToggleFullscreen={onToggleFullscreen}
        onGoHome={onGoHome}
      />
      <main>
        <section className="sr-only">
          <div className="intro-copy">
            <h1 ref={heading} tabIndex={-1}>
              {chapter.label}
            </h1>
          </div>
        </section>
        <div className="play-stage">
          {state.phase === 3 && !retaking && (
            <MemoryStudio
              state={state}
              date={date}
              portraits={portraits}
              daisies={daisies}
              standingAnimals={standingAnimals}
              animalOffsets={animalOffsets}
              stagePhoto={stagePhoto}
              frame={photoFrame}
              stickers={stickers}
              selectedSticker={selectedSticker}
              showRainbow={photoRainbow}
              posePreset={posePreset}
              photoNonce={photoNonce}
              retaking={retaking}
              saving={saving}
              feedback={feedback}
              onSelectFrame={handleSelectFrame}
              onStickerButton={handleStickerButton}
              onStampAt={handleStampAt}
              onClearStickers={handleClearStickers}
              onAnimalBye={handleAnimalBye}
              onRetake={handleRetakePhoto}
              onSave={() => void savePhoto()}
            />
          )}
          <PicnicScene
            puppets={puppets.current}
            stageRef={stageRef}
            sceneHandleRef={sceneHandleRef}
            daisies={daisies}
            standingAnimals={standingAnimals}
            animalOffsets={animalOffsets}
            handLinks={handLinks}
            mouthProximities={mouthProximities}
            hidden={state.phase === 3 && !retaking}
            state={state}
            message={message}
            basketOpen={state.phase === 2 && basketOpen}
            basketDropActive={Boolean(draggedPackFood?.overBasket)}
            pouringAnimals={pouringAnimals}
            speakingAnimal={speakingAnimal}
            basketPulseNonce={basketPulseNonce}
            reactions={reactions}
            draggedFood={draggedFood}
            draggedDaisy={draggedDaisy}
            showRainbow={showRainbow}
            captureStage={captureStage}
            onSfx={audio.playSfx}
            onStartDragHeld={(food, x, y) => startFoodDrag(food, x, y, false)}
            onToggleAllDaisies={handleToggleAllDaisies}
            onStartDragDaisy={startDaisyDrag}
            onUmbrellaTap={onUmbrellaTap}
            onFlybyStart={playFlyby}
            onFlybyEnd={stopFlyby}
            onFlybyTap={onFlybyTap}
            onAction={act}
            onAnimal={onAnimal}
            onPostureChange={handlePostureChange}
            onAnimalOffsetChange={handleAnimalOffsetChange}
            onAnimalBump={handleAnimalBump}
            onBreakHands={handleBreakHands}
            onHandLinksChange={handleHandLinksChange}
            onDiscover={onDiscover}
            onBasketTap={onBasketTap}
            onFood={onFood}
            onPlateSnackTap={handlePlateSnackTap}
          />
          {state.phase === 0 && (
            <FoodTray state={state} onFood={onFood} onStartDragPack={startPackDrag} />
          )}
          <BasketModal
            open={state.phase === 2 && basketOpen}
            state={state}
            onSelect={onFood}
            onDragStartFood={(food, x, y) => startFoodDrag(food, x, y, true)}
            onClose={closeBasket}
          />
          {(draggedFood || draggedPackFood) && (
            <div
              className={`food-drag-ghost ${
                draggedFood?.food === 'water' &&
                Object.values(mouthProximities).some((value) => (value ?? 0) > 0.15)
                  ? 'food-drag-pouring'
                  : ''
              }`}
              style={{
                left: (draggedFood ?? draggedPackFood)!.x,
                top: (draggedFood ?? draggedPackFood)!.y,
              }}
              aria-hidden="true"
            >
              <FoodArt food={(draggedFood ?? draggedPackFood)!.food} shadow={false} />
            </div>
          )}
          {draggedDaisy && (
            <div
              className="food-drag-ghost daisy-drag-ghost"
              style={{ left: draggedDaisy.x, top: draggedDaisy.y }}
              aria-hidden="true"
            >
              <DaisyBloomArt shadow={false} />
            </div>
          )}
        </div>
        <div className="journey-actions">
          <div className="journey-secondary">
            {state.phase > 0 && (
              <button
                className="picture-button picture-back"
                onClick={() => move('BACK')}
                aria-label={state.phase === 3 ? '再坐一会儿' : '回去看看'}
                title={state.phase === 3 ? '再坐一会儿' : '回去看看'}
              >
                <Icon name="back" />
                <JourneyArt phase={(state.phase - 1) as 0 | 1 | 2} />
              </button>
            )}
          </div>
          <div className="next-action">
            <motion.button
              key={`next-${cameraPulseNonce}`}
              className={`picture-button picture-next ${cameraEncouraged ? 'camera-ready-glow' : ''} ${cameraPulseNonce > 0 ? 'camera-pulsing' : ''}`}
              disabled={!canContinue || captureStage !== 'idle' || retaking}
              aria-label={chapter.next}
              title={chapter.next}
              onClick={() => move(state.phase === 3 ? 'RESET' : 'NEXT')}
              whileTap={{ scale: 0.96 }}
            >
              <JourneyArt phase={state.phase === 3 ? 0 : ((state.phase + 1) as 1 | 2 | 3)} />
              <Icon name={state.phase === 3 ? 'refresh' : state.phase === 2 ? 'camera' : 'arrow'} />
            </motion.button>
          </div>
        </div>
      </main>
    </div>
  );
}
