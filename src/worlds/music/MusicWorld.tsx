import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { AppHeader } from '../../components/AppHeader';
import type { AudioController } from '../../hooks/useAudio';
import { PianoEngine, type AccompanimentProgress } from '../../lib/PianoEngine';
import {
  INSTRUMENTS,
  KEY_BY_ID,
  MUSIC_CHEER_VOICE_IDS,
  SONGS,
  SONG_BY_ID,
  TIMBRES,
  TIMBRE_BY_ID,
  WHITE_KEYS,
  getKeyNormalizedPitch,
  type KeyId,
  type SongId,
  type TimbreId,
} from './songs';
import {
  getSongProgress,
  getTargetKey,
  getTargetRepeatCount,
  initialMusicState,
  updateMusicState,
} from './model';
import {
  ChordModeIcon,
  DemoPlayIcon,
  DrumModeIcon,
  FreePlayIcon,
  ReplayIcon,
  SongIcon,
  TimbreIcon,
} from './MusicArtwork';
import {
  MusicStageRive,
  preloadMusicRiveAssets,
  type MusicStageController,
} from './MusicStageRive';
import { PianoKeyboard } from './PianoKeyboard';

interface MusicWorldProps {
  audio: AudioController;
  canFullscreen: boolean;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onGoHome: () => void;
}

export default function MusicWorld({
  audio,
  canFullscreen,
  fullscreen,
  onToggleFullscreen,
  onGoHome,
}: MusicWorldProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [state, dispatch] = useReducer(updateMusicState, undefined, initialMusicState);
  const [lastHit, setLastHit] = useState<{ whiteIndex: number; side: 'left' | 'right' } | null>(
    null,
  );
  const [accompaniment, setAccompaniment] = useState<AccompanimentProgress | null>(null);
  const hitTimerRef = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const engineRef = useRef<PianoEngine | null>(null);
  const stageRef = useRef<MusicStageController | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const triggerConsolePulse = useCallback((key: KeyId) => {
    const spec = KEY_BY_ID[key];
    const side = spec.whiteIndex < 5 ? 'left' : 'right';
    setLastHit({ whiteIndex: spec.whiteIndex, side });
    if (hitTimerRef.current) window.clearTimeout(hitTimerRef.current);
    hitTimerRef.current = window.setTimeout(() => {
      hitTimerRef.current = 0;
      setLastHit(null);
    }, 240);
  }, []);

  const ensureEngine = useCallback((): PianoEngine => {
    engineRef.current ??= new PianoEngine(() => audio.ensureAudioContext(), {
      ensureRunning: () => audio.ensureAudioRunning(true),
      getBusEpoch: () => audio.getBusEpoch(),
    });
    return engineRef.current;
  }, [audio]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    audio.setAmbient('none');
    void preloadMusicRiveAssets().catch(() => undefined);
    audio.preload(['music-enter', ...MUSIC_CHEER_VOICE_IDS]);
    audio.speakById('music-enter', { restart: true });

    const engine = ensureEngine();
    engine.setAccompanimentListener((progress) => {
      setAccompaniment(progress);
    });
    engine.setDrumHitListener((event) => {
      stageRef.current?.notifyDrumHit(event.piece);
    });
    engine.setEnabled(audio.enabled);
    if (audio.enabled) {
      void engine.preloadSamples();
    }

    const unsubscribeRecovery = audio.onAudioRecovery(() => {
      if (!engineRef.current) return;
      engineRef.current.refreshBus();
    });

    return () => {
      unsubscribeRecovery();
      if (hitTimerRef.current) window.clearTimeout(hitTimerRef.current);
      engine.setAccompanimentListener(null);
      engine.setDrumHitListener(null);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const engine = ensureEngine();
    engine.setEnabled(audio.enabled);
    if (!audio.enabled) {
      dispatch({ type: 'STOP_DEMO' });
    } else {
      void engine.preloadSamples();
    }
  }, [audio.enabled, ensureEngine]);

  // Trigger cheerful voice praise when a song is completed
  const prevCelebCount = useRef(0);
  useEffect(() => {
    if (state.celebrationCount === prevCelebCount.current) return;
    prevCelebCount.current = state.celebrationCount;
    if (state.drumMode) {
      engineRef.current?.playCelebrationFill();
    }
    const cheerId =
      MUSIC_CHEER_VOICE_IDS[(state.celebrationCount - 1) % MUSIC_CHEER_VOICE_IDS.length]!;
    audio.speakById(cheerId, { restart: true });
    stageRef.current?.triggerCelebration();
  }, [state.celebrationCount, state.drumMode, audio]);

  const handleNoteOn = useCallback(
    (
      key: KeyId,
      meta: { clientX: number | null; clientY: number | null; fromGlissando: boolean },
    ) => {
      const current = stateRef.current;
      const engine = ensureEngine();
      if (current.demoPlaying) {
        engine.stopDemo();
      }
      void engine.preloadSamples();
      const activeSong = current.selectedSongId ? SONG_BY_ID[current.selectedSongId] : null;
      const songArpStepMs = activeSong ? ((60 / activeSong.bpm) * 1000) / 2 : undefined;
      const activeChordEntry =
        activeSong && current.mode === 'guided' && current.chordMode
          ? activeSong.chords[current.stepIndex]
          : null;
      const activeMelodyEntry =
        activeSong && current.mode === 'guided' && !current.chordMode && !current.celebrating
          ? activeSong.notes[current.stepIndex]
          : null;
      const melodyDrumHint: 'accent' | 'pulse' | 'phraseEnd' | 'none' | undefined =
        !current.chordMode && current.mode === 'guided' && activeSong && !current.celebrating
          ? activeMelodyEntry?.key !== key
            ? 'none'
            : activeMelodyEntry.beats >= 2 || current.stepIndex === activeSong.notes.length - 1
              ? 'phraseEnd'
              : current.stepIndex % 4 === 0
                ? 'accent'
                : 'pulse'
          : undefined;
      const barSteps = activeChordEntry
        ? activeChordEntry.beats <= 1
          ? 2
          : activeChordEntry.beats <= 2
            ? 4
            : activeChordEntry.beats === 3
              ? 6
              : 8
        : 8;
      const isMatchingChordEntry = activeChordEntry?.key === key;
      engine.noteOn(key, current.timbre, {
        fromGlissando: meta.fromGlissando,
        chordMode: current.chordMode,
        drumEnabled: current.drumMode,
        melodyDrumHint,
        rhythmPreset:
          (isMatchingChordEntry && activeChordEntry?.presetOverride) ||
          activeSong?.rhythmPreset ||
          'folk',
        arpeggioStepMs: songArpStepMs,
        arpeggioSteps: barSteps,
        leadNotes: isMatchingChordEntry ? activeChordEntry.lead : undefined,
      });
      dispatch({ type: 'PRESS_KEY', key });
      triggerConsolePulse(key);
      stageRef.current?.notifyNoteHit(getKeyNormalizedPitch(key), meta.clientX, meta.clientY);
    },
    [ensureEngine, triggerConsolePulse],
  );

  const handleNoteOff = useCallback((key: KeyId) => {
    engineRef.current?.noteOff(key);
  }, []);

  const handleSelectSong = useCallback(
    (songId: SongId) => {
      const current = stateRef.current;
      const engine = ensureEngine();
      engine.stopDemo();
      engine.stopAll(0.03);
      const togglingOff =
        current.mode === 'guided' && current.selectedSongId === songId && !current.celebrating;
      dispatch({ type: 'SELECT_SONG', songId });
      if (togglingOff) {
        audio.speakById('music-free', { restart: true });
      } else {
        audio.speakById(SONG_BY_ID[songId].voiceId, { restart: true });
      }
    },
    [audio, ensureEngine],
  );

  const handleFreeMode = useCallback(() => {
    const engine = ensureEngine();
    engine.stopDemo();
    engine.stopAll(0.03);
    dispatch({ type: 'SET_FREE_MODE' });
    audio.speakById('music-free', { restart: true });
  }, [audio, ensureEngine]);

  const handleSelectTimbre = useCallback(
    (timbre: TimbreId) => {
      const engine = ensureEngine();
      engine.stopAll(0.03);
      dispatch({ type: 'SET_TIMBRE', timbre });
      const timbreSpec = TIMBRES.find((t) => t.id === timbre);
      if (timbreSpec) {
        audio.speakById(timbreSpec.voiceId, { restart: true });
      }
    },
    [audio, ensureEngine],
  );

  const handleToggleChordMode = useCallback(() => {
    const current = stateRef.current;
    const engine = ensureEngine();
    engine.stopDemo();
    engine.stopAll(0.03);
    const nextEnabled = !current.chordMode;
    dispatch({ type: 'TOGGLE_CHORD_MODE' });
    audio.speakById(nextEnabled ? 'music-chord-on' : 'music-chord-off', { restart: true });
  }, [audio, ensureEngine]);

  const handleToggleDrumMode = useCallback(() => {
    const current = stateRef.current;
    const engine = ensureEngine();
    const nextEnabled = !current.drumMode;
    if (current.demoPlaying) {
      engine.stopDemo();
      engine.stopAll(0.03);
      dispatch({ type: 'STOP_DEMO' });
    } else if (!nextEnabled) {
      engine.stopAll(0.05);
    }
    dispatch({ type: 'TOGGLE_DRUM_MODE' });
    if (nextEnabled) {
      engine.playCelebrationFill();
    }
    audio.speakById(nextEnabled ? 'music-drum-on' : 'music-drum-off', { restart: true });
  }, [audio, ensureEngine]);

  const handleToggleDemo = useCallback(() => {
    const current = stateRef.current;
    if (!current.selectedSongId) return;
    const engine = ensureEngine();
    if (current.demoPlaying) {
      engine.stopDemo();
      engine.stopAll(0.03);
      dispatch({ type: 'STOP_DEMO' });
      return;
    }

    audio.stopVoice();
    void engine.preloadSamples();
    dispatch({ type: 'START_DEMO' });
    const song = SONG_BY_ID[current.selectedSongId];
    engine.playDemo(
      song,
      current.timbre,
      {
        onNoteOn: (key) => {
          dispatch({ type: 'DEMO_NOTE', key });
          triggerConsolePulse(key);
          stageRef.current?.notifyNoteHit(getKeyNormalizedPitch(key), null, null);
        },
        onNoteOff: () => {
          dispatch({ type: 'DEMO_NOTE', key: null });
        },
        onComplete: () => {
          dispatch({ type: 'STOP_DEMO' });
        },
      },
      { chordMode: current.chordMode, drumEnabled: current.drumMode },
    );
  }, [audio, ensureEngine, triggerConsolePulse]);

  const handleReplaySong = useCallback(() => {
    const engine = ensureEngine();
    engine.stopDemo();
    engine.stopAll(0.03);
    dispatch({ type: 'REPLAY_SONG' });
  }, [ensureEngine]);

  const targetKey = getTargetKey(state);
  const targetRepeatCount = getTargetRepeatCount(state);
  const targetStepId =
    state.mode === 'guided' && state.selectedSongId
      ? `${state.selectedSongId}:${state.chordMode ? 'chord' : 'melody'}:${state.stepIndex}`
      : 'free:0';
  const progress = getSongProgress(state);
  const speakingRole = audio.speaking?.id.includes('rabbit')
    ? 'rabbit'
    : audio.speaking?.id.includes('bear')
      ? 'bear'
      : audio.speaking?.id.includes('squirrel')
        ? 'squirrel'
        : null;

  return (
    <div className="app-shell music-world-shell" data-music-mode={state.mode}>
      <AppHeader
        world="music"
        soundEnabled={audio.enabled}
        canFullscreen={canFullscreen}
        fullscreen={fullscreen}
        onToggleSound={audio.toggle}
        onToggleFullscreen={onToggleFullscreen}
        onGoHome={() => {
          engineRef.current?.stopDemo();
          engineRef.current?.stopAll(0.02);
          audio.stopVoice();
          onGoHome();
        }}
      />

      <main className="music-main">
        <h1 ref={headingRef} tabIndex={-1} className="sr-only">
          卡布的小电子琴音乐世界
        </h1>

        {/* Top Pictorial Control Dock (zero visible text) */}
        <section className="music-dock" aria-label="乐器与歌曲选择">
          {/* V2 instrument switcher slot (hidden while V1 has only 1 instrument) */}
          {INSTRUMENTS.length > 1 && <div className="music-instrument-slot" />}

          {/* Free play + 6 pictorial song cards */}
          <div className="music-song-strip" role="group" aria-label="选歌跟弹">
            <button
              type="button"
              className={`music-pill music-pill-free ${state.mode === 'free' ? 'is-active' : ''}`}
              onClick={handleFreeMode}
              aria-label="自由弹琴"
              aria-pressed={state.mode === 'free'}
              data-song-btn="free"
            >
              <FreePlayIcon />
            </button>

            {SONGS.map((song) => {
              const active = state.mode === 'guided' && state.selectedSongId === song.id;
              return (
                <button
                  key={song.id}
                  type="button"
                  className={`music-pill music-pill-song ${active ? 'is-active' : ''}`}
                  style={{ '--pill-accent': song.accent } as React.CSSProperties}
                  onClick={() => handleSelectSong(song.id)}
                  aria-label={song.label}
                  aria-pressed={active}
                  data-song-btn={song.id}
                >
                  <SongIcon songId={song.id} />
                </button>
              );
            })}
          </div>

          {/* 4 Timbres + Chord mode + Demo button */}
          <div className="music-utility-strip">
            <div className="music-timbre-group" role="group" aria-label="切换音色">
              {TIMBRES.map((t) => {
                const active = state.timbre === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`music-pill music-pill-timbre ${active ? 'is-active' : ''}`}
                    style={{ '--pill-accent': t.accent } as React.CSSProperties}
                    onClick={() => handleSelectTimbre(t.id)}
                    aria-label={t.label}
                    aria-pressed={active}
                    data-timbre-btn={t.id}
                  >
                    <TimbreIcon timbre={t.id} />
                  </button>
                );
              })}

              <span className="music-group-divider" aria-hidden="true" />

              <button
                type="button"
                className={`music-pill music-pill-chord ${state.chordMode ? 'is-active' : ''}`}
                style={{ '--pill-accent': '#63A9C7' } as React.CSSProperties}
                onClick={handleToggleChordMode}
                aria-label={state.chordMode ? '关闭和弦弹唱模式' : '开启和弦弹唱模式'}
                aria-pressed={state.chordMode}
                data-chord-btn
              >
                <ChordModeIcon />
              </button>

              <button
                type="button"
                className={`music-pill music-pill-drum ${state.drumMode ? 'is-active' : ''}`}
                style={{ '--pill-accent': '#E07A5F' } as React.CSSProperties}
                onClick={handleToggleDrumMode}
                aria-label={state.drumMode ? '关闭小鼓伴奏' : '开启小鼓伴奏'}
                aria-pressed={state.drumMode}
                data-drum-btn
              >
                <DrumModeIcon />
              </button>
            </div>

            {/* Fixed demo button slot (always occupies space so the dock never shifts horizontally) */}
            <button
              type="button"
              className={`music-pill music-pill-demo ${state.demoPlaying ? 'is-active' : ''} ${state.mode === 'guided' && state.selectedSongId ? '' : 'is-hidden'}`}
              onClick={handleToggleDemo}
              disabled={!(state.mode === 'guided' && state.selectedSongId)}
              aria-hidden={!(state.mode === 'guided' && state.selectedSongId)}
              tabIndex={state.mode === 'guided' && state.selectedSongId ? 0 : -1}
              aria-label={state.demoPlaying ? '停止示范' : '听一遍示范'}
              aria-pressed={state.demoPlaying}
              data-demo-btn
            >
              <DemoPlayIcon playing={state.demoPlaying} />
            </button>

            {state.celebrating && (
              <button
                type="button"
                className="music-pill music-pill-replay"
                onClick={handleReplaySong}
                aria-label="再弹一遍"
                data-replay-btn
              >
                <ReplayIcon />
              </button>
            )}
          </div>
        </section>

        {/* Middle Rive Concert Stage + Bandmates */}
        <section className="music-stage-wrap" aria-label="森林音乐舞台">
          <MusicStageRive
            timbre={state.timbre}
            drumMode={state.drumMode}
            isPlaying={state.demoPlaying}
            isDemoMode={state.demoPlaying}
            isCelebrating={state.celebrating}
            celebrationCount={state.celebrationCount}
            speakingRole={speakingRole}
            reducedMotion={reducedMotion}
            controllerRef={stageRef}
          />
        </section>

        {/* Bottom Storybook Wooden Piano Cabinet + 18-Key Multi-Touch Keyboard */}
        <section
          className="music-keyboard-wrap piano-cabinet"
          style={{ '--timbre-accent': TIMBRE_BY_ID[state.timbre].accent } as React.CSSProperties}
        >
          {/* Dedicated Wooden Fallboard Console with Speakers, LED Display, and Velvet Felt Strip */}
          <div className="piano-console" aria-hidden="true">
            <div className="piano-console-bevel" />
            <div className="piano-console-inner">
              <div
                className={`piano-speaker-grille piano-speaker-left ${lastHit?.side === 'left' ? 'is-pulsing' : ''}`}
              >
                <span className="piano-speaker-ring" />
              </div>

              <div className="piano-led-window">
                <div className="piano-led-bars">
                  {WHITE_KEYS.map((k, idx) => {
                    const isLit = lastHit?.whiteIndex === idx;
                    const isGoal = targetKey === k.id;
                    return (
                      <span
                        key={k.id}
                        className={`piano-led-pip ${isLit ? 'is-lit' : ''} ${isGoal ? 'is-goal' : ''}`}
                        style={{ '--pip-color': k.rainbowColor } as React.CSSProperties}
                      />
                    );
                  })}
                </div>
                {state.mode === 'guided' && progress.total > 0 && (
                  <div
                    className="music-progress-track"
                    data-progress-current={progress.current}
                    data-progress-total={progress.total}
                  >
                    <div
                      className="music-progress-fill"
                      style={{ width: `${(progress.current / progress.total) * 100}%` }}
                    />
                  </div>
                )}
              </div>

              <div
                className={`piano-speaker-grille piano-speaker-right ${lastHit?.side === 'right' ? 'is-pulsing' : ''}`}
              >
                <span className="piano-speaker-ring" />
              </div>
            </div>
            {/* Classic burgundy piano keybed felt strip + overhang lip */}
            <div className="piano-felt-strip" />
          </div>

          {/* Wooden Cheek Blocks framing the 18 keys */}
          <div className="piano-keybed-frame">
            <div className="piano-cheek piano-cheek-left" aria-hidden="true" />
            <PianoKeyboard
              targetKey={targetKey}
              targetStepId={targetStepId}
              targetRepeatCount={targetRepeatCount}
              demoActiveKey={state.demoActiveKey}
              chordMode={state.chordMode}
              accompaniment={accompaniment}
              reducedMotion={reducedMotion}
              onNoteOn={handleNoteOn}
              onNoteOff={handleNoteOff}
              onUnlockAudio={() => {
                void audio.ensureAudioRunning(true);
              }}
            />
            <div className="piano-cheek piano-cheek-right" aria-hidden="true" />
          </div>
          <div className="piano-front-rail" aria-hidden="true" />
        </section>
      </main>
    </div>
  );
}
