import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  BLACK_KEYS,
  KEY_BY_DESKTOP,
  KEY_BY_ID,
  WHITE_KEYS,
  WHITE_KEY_COUNT,
  getChordKeys,
  type KeyId,
} from './songs';
import {
  BLACK_KEY_HEIGHT_RATIO,
  KeyPressTracker,
  getBlackKeyWidthRatio,
  resolveKeyAtPoint,
} from './model';
import { TargetKeyStar } from './MusicArtwork';
import type { AccompanimentProgress } from '../../lib/PianoEngine';

interface TrailDot {
  id: number;
  x: number;
  y: number;
  color: string;
}

interface HitBurst {
  id: number;
  key: KeyId;
}

const PROMPT_BREATH_MS = 220;

interface PianoKeyboardProps {
  targetKey: KeyId | null;
  targetStepId: string;
  targetRepeatCount: number;
  demoActiveKey: KeyId | null;
  chordMode: boolean;
  accompaniment: AccompanimentProgress | null;
  reducedMotion: boolean;
  onNoteOn: (
    key: KeyId,
    meta: { clientX: number | null; clientY: number | null; fromGlissando: boolean },
  ) => void;
  onNoteOff: (key: KeyId) => void;
}

export function PianoKeyboard({
  targetKey,
  targetStepId,
  targetRepeatCount,
  demoActiveKey,
  chordMode,
  accompaniment,
  reducedMotion,
  onNoteOn,
  onNoteOff,
}: PianoKeyboardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackerRef = useRef(new KeyPressTracker());
  const trailIdRef = useRef(1);
  const burstIdRef = useRef(1);
  const breathTimerRef = useRef(0);
  const prevStepRef = useRef<{ stepId: string; key: KeyId | null }>({
    stepId: targetStepId,
    key: targetKey,
  });
  const [activeKeys, setActiveKeys] = useState<ReadonlySet<KeyId>>(() => new Set());
  const [isNarrowPortrait, setIsNarrowPortrait] = useState(false);
  const [trailDots, setTrailDots] = useState<TrailDot[]>([]);
  const [hitBursts, setHitBursts] = useState<HitBurst[]>([]);
  const [visualTargetKey, setVisualTargetKey] = useState<KeyId | null>(targetKey);
  const [visualTargetStepId, setVisualTargetStepId] = useState<string>(targetStepId);
  const [visualRepeatCount, setVisualRepeatCount] = useState<number>(targetRepeatCount);

  // When a guided step advances, burst the old star and breathe ~220ms before lighting the next prompt
  // so repeated notes (e.g. E4 -> E4) have a clear "pop -> blink -> drop in" rhythm without blocking input.
  useEffect(() => {
    const prev = prevStepRef.current;
    prevStepRef.current = { stepId: targetStepId, key: targetKey };

    if (breathTimerRef.current) {
      window.clearTimeout(breathTimerRef.current);
      breathTimerRef.current = 0;
    }

    const prevParts = prev.stepId.split(':');
    const nextParts = targetStepId.split(':');
    const prevTrack = prevParts.slice(0, -1).join(':');
    const nextTrack = nextParts.slice(0, -1).join(':');
    const prevIdx = Number(prevParts.at(-1) ?? -1);
    const nextIdx = Number(nextParts.at(-1) ?? -1);
    const isStepAdvance = Boolean(
      prev.key && prevTrack && prevTrack === nextTrack && nextIdx > prevIdx,
    );

    if (!isStepAdvance || reducedMotion) {
      setVisualTargetKey(targetKey);
      setVisualTargetStepId(targetStepId);
      setVisualRepeatCount(targetRepeatCount);
      return;
    }

    // Pop a celebratory burst on the key that was just hit correctly
    const burstId = burstIdRef.current++;
    const hitKey = prev.key!;
    setHitBursts((list) => [...list.slice(-4), { id: burstId, key: hitKey }]);
    window.setTimeout(() => {
      setHitBursts((list) => list.filter((item) => item.id !== burstId));
    }, 460);

    const isSameKeyRepeat = prev.key === targetKey;

    if (!isSameKeyRepeat) {
      // Different key: show immediately so the next star fades in smoothly without an awkward vanish-then-pop delay
      setVisualTargetKey(targetKey);
      setVisualTargetStepId(targetStepId);
      setVisualRepeatCount(targetRepeatCount);
      return;
    }

    // Same-key repeat: briefly dim prompt so repeated notes visibly extinguish and re-ignite
    setVisualTargetKey(null);
    if (!targetKey) {
      setVisualTargetStepId(targetStepId);
      setVisualRepeatCount(0);
      return;
    }

    breathTimerRef.current = window.setTimeout(() => {
      breathTimerRef.current = 0;
      setVisualTargetKey(targetKey);
      setVisualTargetStepId(targetStepId);
      setVisualRepeatCount(targetRepeatCount);
    }, PROMPT_BREATH_MS);
  }, [targetKey, targetStepId, targetRepeatCount, reducedMotion]);

  useEffect(
    () => () => {
      if (breathTimerRef.current) window.clearTimeout(breathTimerRef.current);
    },
    [],
  );

  const syncActiveKeys = useCallback(() => {
    setActiveKeys(new Set(trackerRef.current.getActiveKeys()));
  }, []);

  const releaseAllKeys = useCallback(() => {
    const released = trackerRef.current.releaseAll();
    if (released.length === 0) return;
    for (const key of released) {
      onNoteOff(key);
    }
    syncActiveKeys();
  }, [onNoteOff, syncActiveKeys]);

  // Measure narrow portrait state for anti-mispress black key geometry
  useEffect(() => {
    const updateWidth = () => {
      const w = containerRef.current?.clientWidth ?? window.innerWidth;
      setIsNarrowPortrait(w <= 480);
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    const ro =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(updateWidth)
        : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    return () => {
      window.removeEventListener('resize', updateWidth);
      ro?.disconnect();
    };
  }, []);

  // Emergency cleanup on blur / visibilitychange / unmount so notes never stick
  useEffect(() => {
    const onBlur = () => releaseAllKeys();
    const onVisibility = () => {
      if (document.hidden) releaseAllKeys();
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      releaseAllKeys();
    };
  }, [releaseAllKeys]);

  // Desktop keyboard mapping (a w s e d f t g y h j i k o l p ; ')
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const keyId = KEY_BY_DESKTOP[e.key.toLowerCase()];
      if (!keyId) return;
      e.preventDefault();
      const source = `kb:${e.key.toLowerCase()}`;
      const { noteOn, noteOff } = trackerRef.current.press(source, keyId);
      if (noteOff) onNoteOff(noteOff);
      if (noteOn) {
        const rect = containerRef.current?.getBoundingClientRect();
        const spec = KEY_BY_ID[noteOn];
        const cx = rect
          ? rect.left + ((spec.whiteIndex + 0.5) / WHITE_KEY_COUNT) * rect.width
          : null;
        const cy = rect ? rect.top + rect.height * 0.65 : null;
        onNoteOn(noteOn, { clientX: cx, clientY: cy, fromGlissando: false });
      }
      syncActiveKeys();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const keyId = KEY_BY_DESKTOP[e.key.toLowerCase()];
      if (!keyId) return;
      const source = `kb:${e.key.toLowerCase()}`;
      const released = trackerRef.current.release(source);
      if (released) onNoteOff(released);
      syncActiveKeys();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onNoteOn, onNoteOff, syncActiveKeys]);

  const spawnTrail = useCallback(
    (clientX: number, clientY: number, keyId: KeyId) => {
      if (reducedMotion || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const id = trailIdRef.current++;
      const color = KEY_BY_ID[keyId].rainbowColor;
      setTrailDots((prev) => [...prev.slice(-14), { id, x, y, color }]);
      window.setTimeout(() => {
        setTrailDots((prev) => prev.filter((d) => d.id !== id));
      }, 460);
    },
    [reducedMotion],
  );

  const handlePointerAt = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>, fromGlissando: boolean) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const source = `ptr:${e.pointerId}`;
      const prevKey = trackerRef.current.getSourceKey(source);
      const hit = resolveKeyAtPoint(
        e.clientX,
        e.clientY,
        rect,
        isNarrowPortrait,
        fromGlissando ? prevKey : null,
      );

      if (!hit) {
        const released = trackerRef.current.release(source);
        if (released) {
          onNoteOff(released);
          syncActiveKeys();
        }
        return;
      }

      const { noteOn, noteOff } = trackerRef.current.press(source, hit);
      if (noteOff) onNoteOff(noteOff);
      if (noteOn) {
        onNoteOn(noteOn, {
          clientX: e.clientX,
          clientY: e.clientY,
          fromGlissando,
        });
        if (fromGlissando) {
          spawnTrail(e.clientX, e.clientY, noteOn);
        }
      } else if (fromGlissando && hit !== prevKey) {
        spawnTrail(e.clientX, e.clientY, hit);
      }
      if (noteOn || noteOff) syncActiveKeys();
    },
    [isNarrowPortrait, onNoteOff, onNoteOn, spawnTrail, syncActiveKeys],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button > 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore if synthetic event has no active pointer */
    }
    handlePointerAt(e, false);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const source = `ptr:${e.pointerId}`;
    // Only glissando for pointers currently pressed down
    if (!trackerRef.current.getSourceKey(source) && e.buttons === 0) return;
    handlePointerAt(e, true);
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const source = `ptr:${e.pointerId}`;
    const released = trackerRef.current.release(source);
    if (released) {
      onNoteOff(released);
      syncActiveKeys();
    }
  };

  const blackWidthPct = (getBlackKeyWidthRatio(isNarrowPortrait) / WHITE_KEY_COUNT) * 100;
  const blackHeightPct = BLACK_KEY_HEIGHT_RATIO * 100;

  // In chord mode, light up companion chord tones gently so children can see the full chord
  const companionKeys = new Set<KeyId>();
  const chordRoots = new Set<KeyId>(activeKeys);
  if (chordMode && accompaniment) {
    chordRoots.add(accompaniment.rootKey);
  }
  if (chordMode && chordRoots.size > 0) {
    for (const root of chordRoots) {
      for (const note of getChordKeys(root)) {
        if (!chordRoots.has(note)) companionKeys.add(note);
      }
    }
  }

  // While a chord bar is still playing (before its final eighth-note), show the next target key
  // as a soft "preview" star so kids know where to move next without cutting the current bar short.
  // On the last step or when the bar finishes, the star pops bright ("press now!").
  const isWaitingBarFinish = Boolean(chordMode && accompaniment && !accompaniment.isLastStep);

  return (
    <div
      ref={containerRef}
      className={`piano-keyboard ${isNarrowPortrait ? 'is-narrow' : ''} ${chordMode ? 'is-chord-mode' : ''}`}
      data-piano-keyboard
      data-chord-mode={chordMode ? 'true' : 'false'}
      role="group"
      aria-label="十八键小电子琴"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={handlePointerEnd}
    >
      {/* 11 White Keys */}
      <div className="piano-white-layer">
        {WHITE_KEYS.map((key) => {
          const pressed = activeKeys.has(key.id) || demoActiveKey === key.id;
          const isAccompRoot = Boolean(chordMode && accompaniment?.rootKey === key.id);
          const isChordCompanion = !pressed && !isAccompRoot && companionKeys.has(key.id);
          const isLogicalTarget = targetKey === key.id;
          const isVisualTarget = visualTargetKey === key.id;
          const isTargetPreview = isVisualTarget && isWaitingBarFinish;
          const isTargetReady = isVisualTarget && !isWaitingBarFinish;
          const keyBursts = hitBursts.filter((b) => b.key === key.id);
          return (
            <div
              key={key.id}
              role="button"
              tabIndex={-1}
              aria-label={key.label}
              aria-pressed={pressed}
              data-key-id={key.id}
              data-key-type="white"
              data-active={pressed ? 'true' : 'false'}
              data-accompaniment={isAccompRoot ? 'true' : 'false'}
              data-chord-companion={isChordCompanion ? 'true' : 'false'}
              data-target={isLogicalTarget ? 'true' : 'false'}
              data-target-phase={
                isVisualTarget ? (isTargetPreview ? 'preview' : 'ready') : undefined
              }
              className={`piano-key piano-key-white ${pressed ? 'is-pressed' : ''} ${isAccompRoot ? 'is-accompaniment' : ''} ${isChordCompanion ? 'is-chord-companion' : ''} ${isTargetReady ? 'is-target' : ''} ${isTargetPreview ? 'is-target-preview' : ''}`}
              style={
                {
                  '--key-rainbow': key.rainbowColor,
                  '--key-glow': key.rainbowGlow,
                } as React.CSSProperties
              }
            >
              {keyBursts.map((burst) => (
                <span key={burst.id} className="piano-hit-burst" aria-hidden="true">
                  <span className="piano-hit-ring" />
                  <span className="piano-hit-star">
                    <TargetKeyStar />
                  </span>
                </span>
              ))}
              {isAccompRoot && accompaniment && (
                <span
                  className="piano-beat-dots"
                  data-beat-current={accompaniment.currentBeat}
                  data-beat-total={accompaniment.totalBeats}
                  aria-hidden="true"
                >
                  {Array.from({ length: accompaniment.totalBeats }, (_, idx) => {
                    const beatNum = idx + 1;
                    const filled = beatNum <= accompaniment.currentBeat;
                    const active = beatNum === accompaniment.currentBeat;
                    return (
                      <span
                        key={idx}
                        className={`piano-beat-dot ${filled ? 'is-filled' : ''} ${active ? 'is-current' : ''}`}
                      />
                    );
                  })}
                </span>
              )}
              {isVisualTarget && (
                <span
                  key={visualTargetStepId}
                  className={`piano-target-badge ${isTargetPreview ? 'is-preview' : 'is-ready'}`}
                  aria-hidden="true"
                >
                  <span className="piano-target-star-wrap">
                    <TargetKeyStar />
                  </span>
                  {visualRepeatCount > 1 && !chordMode && (
                    <span className="piano-repeat-dots" data-repeat-count={visualRepeatCount}>
                      {Array.from({ length: Math.min(visualRepeatCount, 4) }, (_, idx) => (
                        <span key={idx} className="piano-repeat-dot" />
                      ))}
                    </span>
                  )}
                </span>
              )}
              <span
                className={`piano-key-mark ${chordMode ? 'is-chord-mark' : 'is-jianpu-mark'}`}
                data-key-mark={chordMode ? key.chordLabel : key.jianpu}
                aria-hidden="true"
              >
                {chordMode ? (
                  <span className="piano-key-chord">{key.chordLabel}</span>
                ) : (
                  <span className="piano-key-jianpu">
                    {key.jianpuOctave === 1 && <span className="piano-octave-dot is-high" />}
                    <span className="piano-jianpu-digit">{key.jianpu}</span>
                    {key.jianpuOctave === -1 && <span className="piano-octave-dot is-low" />}
                  </span>
                )}
              </span>
              <span className="piano-rainbow-strip" aria-hidden="true" />
            </div>
          );
        })}
      </div>

      {/* 7 Black Keys */}
      <div className="piano-black-layer">
        {BLACK_KEYS.map((key) => {
          const pressed = activeKeys.has(key.id) || demoActiveKey === key.id;
          const isChordCompanion = !pressed && companionKeys.has(key.id);
          const isTarget = targetKey === key.id;
          const centerPct = ((key.blackCenterWhiteUnits ?? 0) / WHITE_KEY_COUNT) * 100;
          return (
            <div
              key={key.id}
              role="button"
              tabIndex={-1}
              aria-label={key.label}
              aria-pressed={pressed}
              data-key-id={key.id}
              data-key-type="black"
              data-active={pressed ? 'true' : 'false'}
              data-chord-companion={isChordCompanion ? 'true' : 'false'}
              data-target={isTarget ? 'true' : 'false'}
              className={`piano-key piano-key-black ${pressed ? 'is-pressed' : ''} ${isChordCompanion ? 'is-chord-companion' : ''} ${isTarget ? 'is-target' : ''}`}
              style={{
                left: `${centerPct - blackWidthPct / 2}%`,
                width: `${blackWidthPct}%`,
                height: `${blackHeightPct}%`,
              }}
            />
          );
        })}
      </div>

      {/* Glissando Rainbow Trail Overlay */}
      {trailDots.length > 0 && (
        <div className="piano-trail-layer" data-piano-trail aria-hidden="true">
          {trailDots.map((dot) => (
            <span
              key={dot.id}
              className="piano-trail-dot"
              style={{
                left: `${dot.x}px`,
                top: `${dot.y}px`,
                backgroundColor: dot.color,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
