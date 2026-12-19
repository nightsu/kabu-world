import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AppHeader } from '../../components/AppHeader';
import { CameraCountdownBadge, Icon } from '../../components/Illustrations';
import { appendSticker, pickAutoStickerSlot, type PhotoFrameId } from '../../game/memoryDecor';
import lines from '../../game/voiceLines.json';
import type { AudioController } from '../../hooks/useAudio';
import { AtriumStage } from './AtriumStage';
import { CorridorStage } from './CorridorStage';
import type { ArenaEvent, DustSpotKind } from './cruiseEngine';
import { getAtriumHeading, getElevatorNextLabel, robotChapters, YIELD_VOICE_IDS } from './content';
import { MaintenanceStage } from './MaintenanceStage';
import {
  canAdvanceRobotPhase,
  type ElevatorEvent,
  type MaintenanceTask,
  type ObstacleKind,
  type RobotAction,
  type RobotModel,
} from './model';
import { RobotJourneyArt, RobotStageLoading, type RobotStickerKind } from './RobotArtwork';
import { ROBOT_POSE_PRESETS, type RobotPlacedSticker } from './RobotMemoryCard';
import { RobotMemoryStudio } from './RobotMemoryStudio';
import { RobotRivePool, type RobotRiveStatus } from './RobotRiveActor';
import { useRobot } from './useRobot';
import { WorkstationStage } from './WorkstationStage';

const voiceTextMap = new Map(lines.map((item) => [item.id, item.message]));

function voiceMessage(id: string, fallback: string): string {
  return voiceTextMap.get(id) ?? fallback;
}

function modelVoice(id: string, model: RobotModel) {
  const wide = id + '-wide';
  return model === 'mt1' && voiceTextMap.has(wide) ? wide : id;
}

const PHOTO_PRELOAD_IDS = [
  'photo-count-3',
  'photo-count-2',
  'photo-count-1',
  'photo-cheese',
  'photo-saved',
  'photo-error',
] as const;

const ROBOT_PRELOAD_IDS = [
  ...lines
    .filter((item) => item.id.startsWith('robot-') && !item.id.endsWith('-wide'))
    .map((item) => item.id),
  ...PHOTO_PRELOAD_IDS,
];

type RobotCaptureStage =
  | 'idle'
  | 'countdown-3'
  | 'countdown-2'
  | 'countdown-1'
  | 'cheese'
  | 'flash';

const KID_CHATTER_IDS = [
  'robot-kid-chatter-1',
  'robot-kid-chatter-2',
  'robot-kid-chatter-3',
  'robot-kid-chatter-4',
  'robot-kid-chatter-5',
] as const;

const KID_BLOCK_IDS = [
  'robot-kid-block-1',
  'robot-kid-block-2',
  'robot-kid-block-3',
  'robot-kid-block-4',
] as const;

interface RobotWorldProps {
  audio: AudioController;
  canFullscreen: boolean;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onGoHome: () => void;
}

export default function RobotWorld({
  audio,
  canFullscreen,
  fullscreen,
  onToggleFullscreen,
  onGoHome,
}: RobotWorldProps) {
  const { state, dispatch } = useRobot();
  const reduced = Boolean(useReducedMotion());
  const heading = useRef<HTMLHeadingElement>(null);
  const yieldIndexRef = useRef(0);
  const chatterIndexRef = useRef(0);
  const kidBlockIndexRef = useRef(0);
  const kidDetourCountRef = useRef(0);
  const lastKidTeaseAtRef = useRef(0);
  const pendingRobotReplyRef = useRef<string | null>(null);
  const pendingReplyTimerRef = useRef(0);
  const kidTeaseTimerRef = useRef(0);
  const stickerIdRef = useRef(0);
  const captureTimers = useRef<number[]>([]);
  const isSpeakingRef = useRef(false);
  const speakingRoleRef = useRef<string | undefined>(undefined);
  isSpeakingRef.current = Boolean(audio.speaking);
  speakingRoleRef.current = audio.speaking?.role;

  const [rivePoolStatus, setRivePoolStatus] = useState<RobotRiveStatus>('loading');
  const [feedback, setFeedback] = useState('');
  const [captureStage, setCaptureStage] = useState<RobotCaptureStage>('idle');
  const [photoMode, setPhotoMode] = useState(false);
  const [photoFrame, setPhotoFrame] = useState<PhotoFrameId>('classic');
  const [stickers, setStickers] = useState<RobotPlacedSticker[]>([]);
  const [selectedSticker, setSelectedSticker] = useState<RobotStickerKind | null>(null);
  const [posePreset, setPosePreset] = useState(0);
  const [photoNonce, setPhotoNonce] = useState(0);
  const [saving, setSaving] = useState(false);
  const [isBrakingNow, setIsBrakingNow] = useState(false);
  const [isPausedNow, setIsPausedNow] = useState(false);
  const [kidTeasing, setKidTeasing] = useState(false);

  const chapter = robotChapters[state.phase];
  const headingLabel = state.phase === 2 ? getAtriumHeading(state.floor) : chapter.label;
  const nextLabel = state.phase === 1 ? getElevatorNextLabel(state.floor) : chapter.next;
  const message = feedback || chapter.prompt;
  const date = new Intl.DateTimeFormat('sv-SE').format(new Date()).replaceAll('-', '.');

  const announce = useCallback(
    (id: string) => audio.speakById(modelVoice(id, state.model), { onlyIfIdle: true }),
    [audio, state.model],
  );

  const speakLine = useCallback(
    (id: string, fallback = '') => {
      const recording = modelVoice(id, state.model);
      const msg = voiceMessage(recording, fallback);
      if (msg) setFeedback(msg);
      audio.speakById(recording, { restart: true });
    },
    [audio, state.model],
  );

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [state.phase]);

  const { setAmbient } = audio;
  useEffect(() => {
    setAmbient(state.phase === 2 && !isBrakingNow && !isPausedNow ? 'robotHum' : 'none');
    return () => setAmbient('none');
  }, [setAmbient, isBrakingNow, isPausedNow, state.phase]);

  function clearCaptureTimers() {
    for (const timer of captureTimers.current) window.clearTimeout(timer);
    captureTimers.current = [];
  }

  const clearPendingRobotReply = useCallback(() => {
    pendingRobotReplyRef.current = null;
    if (pendingReplyTimerRef.current) {
      window.clearTimeout(pendingReplyTimerRef.current);
      pendingReplyTimerRef.current = 0;
    }
  }, []);

  const pulseKidTeaseBubble = useCallback((durationMs = 2400) => {
    if (kidTeaseTimerRef.current) window.clearTimeout(kidTeaseTimerRef.current);
    setKidTeasing(true);
    kidTeaseTimerRef.current = window.setTimeout(() => {
      kidTeaseTimerRef.current = 0;
      setKidTeasing(false);
    }, durationMs);
  }, []);

  const triggerKidTease = useCallback(
    (id: string, options: { interrupt: boolean }) => {
      lastKidTeaseAtRef.current = Date.now();
      pulseKidTeaseBubble(2400);
      const msg = voiceMessage(id, '');
      if (options.interrupt) {
        if (msg) setFeedback(msg);
        audio.speakById(id, { restart: true });
      } else if (!isSpeakingRef.current) {
        if (msg) setFeedback(msg);
        audio.speakById(id, { onlyIfIdle: true });
      }
    },
    [audio, pulseKidTeaseBubble],
  );

  useEffect(
    () => () => {
      clearCaptureTimers();
      clearPendingRobotReply();
      if (kidTeaseTimerRef.current) window.clearTimeout(kidTeaseTimerRef.current);
    },
    [clearPendingRobotReply],
  );

  // Two-beat turn-taking: once the blocking kid finishes their mischievous line, Xiaopu replies warmly.
  useEffect(() => {
    if (audio.speaking || !pendingRobotReplyRef.current) return;
    if (state.phase !== 2 || isPausedNow) {
      clearPendingRobotReply();
      return;
    }
    const nextId = pendingRobotReplyRef.current;
    pendingRobotReplyRef.current = null;
    pendingReplyTimerRef.current = window.setTimeout(() => {
      pendingReplyTimerRef.current = 0;
      if (isSpeakingRef.current) return;
      const msg = voiceMessage(nextId, '');
      if (msg) setFeedback(msg);
      audio.speakById(nextId, { onlyIfIdle: true });
    }, 180);
  }, [audio, audio.speaking, clearPendingRobotReply, isPausedNow, state.phase]);

  // Spontaneous toddler chatter while walking behind Xiaopu (never interrupts robot broadcasts).
  useEffect(() => {
    if (state.phase !== 2 || !state.kidFollowing || isBrakingNow || isPausedNow || !audio.enabled)
      return;
    let timer = 0;
    const scheduleNext = () => {
      const delay = 8200 + Math.round(Math.random() * 4200);
      timer = window.setTimeout(() => {
        if (!isSpeakingRef.current && !document.hidden) {
          const id = KID_CHATTER_IDS[chatterIndexRef.current % KID_CHATTER_IDS.length]!;
          chatterIndexRef.current += 1;
          audio.speakById(id, { onlyIfIdle: true });
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
    return () => window.clearTimeout(timer);
  }, [audio, isBrakingNow, isPausedNow, state.kidFollowing, state.phase]);

  function nextYieldVoiceId(): string {
    const id = YIELD_VOICE_IDS[yieldIndexRef.current % YIELD_VOICE_IDS.length]!;
    yieldIndexRef.current += 1;
    return id;
  }

  function handleSelectModel(model: RobotModel) {
    audio.chime();
    audio.preload(ROBOT_PRELOAD_IDS.map((id) => modelVoice(id, model)));
    dispatch({ type: 'SET_MODEL', model });
    speakLine(model === 'cc1' ? 'robot-select-cc1' : 'robot-select-mt1');
  }

  function handleCycleLight() {
    audio.chime();
    dispatch({ type: 'CYCLE_LIGHT' });
  }

  function handleWake() {
    audio.preload(ROBOT_PRELOAD_IDS.map((id) => modelVoice(id, state.model)));
    audio.playSfx('waterFill');
    dispatch({ type: 'WAKE' });
    speakLine('robot-wake');
  }

  function handleTogglePower() {
    const nextAwake = !state.awake;
    audio.preload(ROBOT_PRELOAD_IDS.map((id) => modelVoice(id, state.model)));
    dispatch({ type: 'TOGGLE_AWAKE' });
    if (nextAwake) {
      audio.playSfx('waterFill');
      speakLine('robot-wake');
    } else {
      audio.playSfx('robotBrake');
      speakLine('robot-power-pause');
    }
  }

  function nextKidBlockVoiceId(): string {
    const id = KID_BLOCK_IDS[kidBlockIndexRef.current % KID_BLOCK_IDS.length]!;
    kidBlockIndexRef.current += 1;
    return id;
  }

  function handleToggleRobotPause(paused: boolean) {
    clearPendingRobotReply();
    setIsPausedNow(paused);
    if (paused) {
      setIsBrakingNow(false);
      audio.playSfx('estopSlap');
      speakLine('robot-power-pause');
    } else {
      audio.playSfx('chargeReady');
      speakLine('robot-resume');
    }
  }

  function handleReturnToElevator() {
    const alreadyRodeElevator = state.elevatorEvents.length > 0;
    clearPendingRobotReply();
    setKidTeasing(false);
    audio.playSfx('elevatorDing');
    setIsBrakingNow(false);
    setIsPausedNow(false);
    setFeedback('');
    dispatch({ type: 'BACK' });
    if (!alreadyRodeElevator) {
      speakLine('robot-chapter-1', robotChapters[1]!.prompt);
    }
  }

  function handleElevatorEvent(event: ElevatorEvent) {
    audio.preload(ROBOT_PRELOAD_IDS.map((id) => modelVoice(id, state.model)));
    dispatch({ type: 'ELEVATOR_EVENT', event });
    if (event === 'board1f') {
      audio.playSfx('elevatorDing');
      audio.playSfx('doorSlide');
      setFeedback('嘀！电梯门打开啦，再点二楼按钮出发上楼吧。');
    } else if (event === 'arrive1f') {
      audio.playSfx('elevatorDing');
      speakLine('robot-elevator-1f');
    } else {
      audio.playSfx('elevatorDing');
      speakLine('robot-elevator-2f');
    }
  }

  function handleToggleKidFollow() {
    audio.chime();
    const nextFollowing = !state.kidFollowing;
    dispatch({ type: 'TOGGLE_KID_FOLLOWING' });
    if (nextFollowing) {
      announce('robot-kid-follow');
    }
  }

  function handleSetKidFollow(following: boolean) {
    dispatch({ type: 'SET_KID_FOLLOWING', following });
  }

  function handleKidBlockRobot() {
    clearPendingRobotReply();
    audio.playSfx('giggle');
    triggerKidTease(nextKidBlockVoiceId(), { interrupt: true });
  }

  const handleArenaEvents = useCallback(
    (events: readonly ArenaEvent[]) => {
      for (const evt of events) {
        if (evt.type === 'warning') {
          audio.playSfx('radarBeep');
          if (evt.kind === 'kid' && Date.now() - lastKidTeaseAtRef.current > 3600) {
            triggerKidTease(nextKidBlockVoiceId(), { interrupt: false });
          }
        } else if (evt.type === 'brake') {
          setIsBrakingNow(true);
          audio.playSfx('robotBrake');
          dispatch({ type: 'RECORD_YIELD' });
          if (evt.kind === 'kid') {
            const replyId = modelVoice('robot-yield-kid', state.model);
            if (speakingRoleRef.current === 'kid') {
              pendingRobotReplyRef.current = replyId;
            } else if (Date.now() - lastKidTeaseAtRef.current > 3600 && !isSpeakingRef.current) {
              triggerKidTease(nextKidBlockVoiceId(), { interrupt: false });
              pendingRobotReplyRef.current = replyId;
            } else {
              announce('robot-yield-kid');
            }
          } else {
            announce(nextYieldVoiceId());
          }
        } else if (evt.type === 'detour') {
          setIsBrakingNow(false);
          audio.playSfx('turnSignal');
          if (evt.kind === 'kid') {
            kidDetourCountRef.current += 1;
            if (kidDetourCountRef.current % 2 === 1) {
              triggerKidTease('robot-kid-detour', { interrupt: false });
            } else {
              announce('robot-detour');
            }
          } else {
            announce('robot-detour');
          }
        } else if (evt.type === 'swept') {
          audio.chime();
        }
      }
    },
    [audio, dispatch, announce, state.model, triggerKidTease],
  );

  function handleObstacleCleared(_kind: ObstacleKind) {
    clearPendingRobotReply();
    setKidTeasing(false);
    setIsBrakingNow(false);
    audio.chime();
    announce('robot-yield-cleared');
  }

  function handleTapRobotBody() {
    audio.playSfx('radarBeep');
    announce('robot-tap-body');
  }

  function handleSpeakYieldNow() {
    audio.playSfx('robotBrake');
    dispatch({ type: 'RECORD_YIELD' });
    announce(nextYieldVoiceId());
  }

  function handleSummon() {
    audio.playSfx('radarBeep');
  }

  function handleShopMessSpawned(kind: DustSpotKind) {
    audio.playSfx(kind === 'water' || kind === 'spill' ? 'drink' : 'stamp');
    audio.playSfx('radarBeep');
  }

  function handleDoMaintenance(task: MaintenanceTask) {
    dispatch({ type: 'DO_MAINTENANCE', task });
    if (task === 'drain') {
      audio.playSfx('waterDrain');
      speakLine('robot-maint-drain');
    } else if (task === 'refill') {
      audio.playSfx('waterFill');
      speakLine('robot-maint-refill');
    } else {
      audio.playSfx('turnSignal');
      window.setTimeout(() => audio.playSfx('chargeReady'), 480);
      speakLine('robot-maint-charge');
    }
  }

  function startPhotoCountdown() {
    if (captureStage !== 'idle') return;
    clearCaptureTimers();
    audio.preload([...PHOTO_PRELOAD_IDS, modelVoice('robot-photo-ready', state.model)]);
    const isRetake = photoMode;

    setCaptureStage('countdown-3');
    audio.playSfx('countdown3');
    audio.speakById('photo-count-3', { restart: true });

    captureTimers.current = [
      window.setTimeout(() => {
        setCaptureStage('countdown-2');
        audio.playSfx('countdown2');
        audio.speakById('photo-count-2', { restart: true });
      }, 900),
      window.setTimeout(() => {
        setCaptureStage('countdown-1');
        audio.playSfx('countdown1');
        audio.speakById('photo-count-1', { restart: true });
      }, 1800),
      window.setTimeout(() => {
        setCaptureStage('cheese');
        audio.speakById('photo-cheese', { restart: true });
      }, 2700),
      window.setTimeout(() => {
        setCaptureStage('flash');
        audio.playSfx('shutter');
      }, 3550),
      window.setTimeout(() => {
        captureTimers.current = [];
        setCaptureStage('idle');
        if (isRetake) {
          handleRetake();
        } else {
          setPhotoMode(true);
          setPhotoNonce((n) => n + 1);
          speakLine('robot-photo-ready');
        }
      }, 3900),
    ];
  }

  function move(type: Extract<RobotAction, { type: 'NEXT' | 'BACK' | 'RESET' }>['type']) {
    clearCaptureTimers();
    clearPendingRobotReply();
    setKidTeasing(false);
    setCaptureStage('idle');
    setIsBrakingNow(false);
    setIsPausedNow(false);
    if (type === 'BACK' && state.phase === 3 && photoMode) {
      setPhotoMode(false);
      setFeedback('');
      audio.chime();
      return;
    }
    if (type === 'RESET') {
      setPhotoMode(false);
      setStickers([]);
      setSelectedSticker(null);
      setPhotoFrame('classic');
      setPosePreset(0);
      setPhotoNonce(0);
    }
    if (type === 'NEXT' && state.phase === 2) {
      audio.playSfx('elevatorDing');
    } else {
      audio.chime();
    }
    dispatch({ type });
    setFeedback('');
    setPhotoMode(false);
    const nextPhase =
      type === 'RESET'
        ? 0
        : type === 'NEXT'
          ? Math.min(3, state.phase + 1)
          : Math.max(0, state.phase - 1);
    audio.preload(ROBOT_PRELOAD_IDS.map((id) => modelVoice(id, state.model)));
    speakLine(`robot-chapter-${nextPhase}`, robotChapters[nextPhase]!.prompt);
  }

  function handleStickerButton(kind: RobotStickerKind) {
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

  function handleRetake() {
    const nextPreset = (posePreset + 1) % ROBOT_POSE_PRESETS.length;
    setPosePreset(nextPreset);
    setPhotoNonce((n) => n + 1);
    audio.playSfx('shutter');
    setFeedback(`咔嚓！换成“${ROBOT_POSE_PRESETS[nextPreset]!.label}”再拍一张！`);
  }

  async function handleSavePhoto() {
    setSaving(true);
    try {
      const { exportRobotMemory } = await import('./exportRobotMemory');
      await exportRobotMemory(state, date, {
        frame: photoFrame,
        stickers,
        posePreset,
      });
      setFeedback('纪念照准备好啦！可以在下载的图片里找到它。');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : '纪念照暂时没有保存成功，请再试一次。');
    } finally {
      setSaving(false);
    }
  }

  const canContinue = canAdvanceRobotPhase(state);
  const nextEncouraged =
    (state.phase === 0 && state.awake) ||
    (state.phase === 1 && state.elevatorEvents.includes('arrive2f')) ||
    (state.phase === 2 && canContinue);

  return (
    <div className="app-shell robot-world-shell">
      <AppHeader
        world="robot"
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
              {headingLabel}
            </h1>
          </div>
        </section>
        <div className="play-stage">
          {!reduced && <RobotStageLoading hidden={rivePoolStatus !== 'loading'} />}
          <RobotRivePool disabled={reduced} onStatus={setRivePoolStatus}>
            {captureStage !== 'idle' && (
              <div
                className={`camera-ceremony robot-count-overlay camera-ceremony-${captureStage}`}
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
                {captureStage === 'flash' && <div className="camera-flash" />}
              </div>
            )}
            {state.phase === 0 && (
              <WorkstationStage
                state={state}
                message={message}
                onSelectModel={handleSelectModel}
                onCycleLight={handleCycleLight}
                onWake={handleWake}
                onTogglePower={handleTogglePower}
              />
            )}
            {state.phase === 1 && (
              <CorridorStage
                state={state}
                message={message}
                onTriggerElevator={handleElevatorEvent}
              />
            )}
            {state.phase === 2 && (
              <AtriumStage
                state={state}
                message={message}
                kidTeasing={kidTeasing}
                onToggleKidFollow={handleToggleKidFollow}
                onSetKidFollow={handleSetKidFollow}
                onKidBlockRobot={handleKidBlockRobot}
                onCycleLight={handleCycleLight}
                onArenaEvents={handleArenaEvents}
                onTapRobotBody={handleTapRobotBody}
                onToggleRobotPause={handleToggleRobotPause}
                onReturnToElevator={handleReturnToElevator}
                onSpeakYieldNow={handleSpeakYieldNow}
                onObstacleCleared={handleObstacleCleared}
                onSummon={handleSummon}
                onShopMessSpawned={handleShopMessSpawned}
              />
            )}
            {state.phase === 3 && !photoMode && (
              <MaintenanceStage
                state={state}
                message={message}
                onDoTask={handleDoMaintenance}
                onOpenPhoto={startPhotoCountdown}
              />
            )}
            {state.phase === 3 && photoMode && (
              <RobotMemoryStudio
                state={state}
                date={date}
                frame={photoFrame}
                stickers={stickers}
                selectedSticker={selectedSticker}
                posePreset={posePreset}
                photoNonce={photoNonce}
                saving={saving}
                feedback={feedback}
                onSelectFrame={(next) => {
                  audio.playSfx('stamp');
                  setPhotoFrame(next);
                }}
                onStickerButton={handleStickerButton}
                onStampAt={handleStampAt}
                onClearStickers={() => {
                  audio.chime();
                  setStickers([]);
                  setSelectedSticker(null);
                }}
                onRobotBye={() => {
                  audio.playSfx('radarBeep');
                  speakLine('robot-bye');
                }}
                onRetake={startPhotoCountdown}
                onSave={() => void handleSavePhoto()}
              />
            )}
          </RobotRivePool>
        </div>

        <div className="journey-actions">
          <div className="journey-secondary">
            {state.phase > 0 && (
              <button
                className="picture-button picture-back"
                onClick={() => move('BACK')}
                aria-label={state.phase === 3 && photoMode ? '回去护理机器人' : '回去看看'}
                title={state.phase === 3 && photoMode ? '回去护理机器人' : '回去看看'}
              >
                <Icon name="back" />
                <RobotJourneyArt
                  phase={(state.phase === 3 && photoMode ? 3 : state.phase - 1) as 0 | 1 | 2 | 3}
                />
              </button>
            )}
          </div>
          <div className="next-action">
            <motion.button
              className={`picture-button picture-next ${nextEncouraged ? 'camera-ready-glow' : ''}`}
              disabled={!canContinue || captureStage !== 'idle'}
              aria-label={nextLabel}
              title={nextLabel}
              onClick={() => move(state.phase === 3 ? 'RESET' : 'NEXT')}
              whileTap={{ scale: 0.96 }}
            >
              <RobotJourneyArt phase={state.phase === 3 ? 0 : ((state.phase + 1) as 1 | 2 | 3)} />
              <Icon name={state.phase === 3 ? 'refresh' : state.phase === 2 ? 'camera' : 'arrow'} />
            </motion.button>
          </div>
        </div>
      </main>
    </div>
  );
}
