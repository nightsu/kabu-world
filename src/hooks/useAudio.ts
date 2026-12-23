import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VoicePlayer, type SpeakingState } from '../lib/VoicePlayer';
import {
  SoundEffects,
  type AircraftKind,
  type AmbientMode,
  type FlybyDirection,
  type SfxKind,
} from '../lib/SoundEffects';
import { AudioContextManager } from '../lib/audioContextManager';
import { recordingUrls } from '../assets/recordings';

export function useAudio() {
  const [enabled, setEnabled] = useState(() => {
    try {
      return localStorage.getItem('kabu-picnic:sound') !== 'off';
    } catch {
      return true;
    }
  });
  const [speaking, setSpeaking] = useState<SpeakingState | null>(null);
  const managerRef = useRef<AudioContextManager | null>(null);
  const player = useRef<VoicePlayer | null>(null);
  const sfxEngine = useRef<SoundEffects | null>(null);
  const chimeVersion = useRef(0);
  const notes = useRef(new Set<OscillatorNode>());
  const hasInteracted = useRef(false);
  const decodedContextRef = useRef<AudioContext | null>(null);
  const rawVoiceBytes = useRef(new Map<string, ArrayBuffer>());
  const decodedBuffers = useRef(new Map<string, AudioBuffer>());
  const pendingDecodes = useRef(new Map<string, Promise<AudioBuffer | null>>());

  const getManager = useCallback((): AudioContextManager => {
    managerRef.current ??= new AudioContextManager();
    return managerRef.current;
  }, []);

  const syncVoiceBufferContext = useCallback((ctx: AudioContext) => {
    if (decodedContextRef.current && decodedContextRef.current !== ctx) {
      decodedBuffers.current.clear();
      pendingDecodes.current.clear();
    }
    decodedContextRef.current = ctx;
  }, []);

  const ensureVoiceContext = useCallback((): AudioContext | null => {
    const mgr = getManager();
    const ctx = mgr.getContext();
    if (!ctx) return null;
    syncVoiceBufferContext(ctx);
    return ctx;
  }, [getManager, syncVoiceBufferContext]);

  const ensureAudioRunning = useCallback(
    (fromUserGesture = true): Promise<AudioContext | null> => {
      if (fromUserGesture) {
        hasInteracted.current = true;
      }
      return getManager()
        .ensureRunning({ fromUserGesture })
        .then((ctx) => {
          if (ctx) syncVoiceBufferContext(ctx);
          return ctx;
        });
    },
    [getManager, syncVoiceBufferContext],
  );

  const getBusEpoch = useCallback((): number => {
    return getManager().getBusEpoch();
  }, [getManager]);

  const onAudioRecovery = useCallback(
    (listener: (ctx: AudioContext, busEpoch: number) => void): (() => void) => {
      return getManager().onRecovery(listener);
    },
    [getManager],
  );

  const decodeVoiceBuffer = useCallback(
    async (id: string, url: string, targetCtx?: AudioContext): Promise<AudioBuffer | null> => {
      const audio = targetCtx ?? ensureVoiceContext();
      if (!audio) return null;
      syncVoiceBufferContext(audio);

      const cached = decodedBuffers.current.get(id);
      if (cached) return cached;
      const pending = pendingDecodes.current.get(id);
      if (pending) return pending;

      const job = (async () => {
        try {
          let bytes = rawVoiceBytes.current.get(id);
          if (!bytes) {
            const res = await fetch(url);
            if (!res.ok) return null;
            bytes = await res.arrayBuffer();
            rawVoiceBytes.current.set(id, bytes);
          }
          // Slice a copy because WebKit's `decodeAudioData` detaches the input ArrayBuffer!
          const buffer = await audio.decodeAudioData(bytes.slice(0));
          if (buffer && decodedContextRef.current === audio) {
            decodedBuffers.current.set(id, buffer);
          }
          return buffer;
        } catch {
          return null;
        } finally {
          pendingDecodes.current.delete(id);
        }
      })();

      pendingDecodes.current.set(id, job);
      return job;
    },
    [ensureVoiceContext, syncVoiceBufferContext],
  );

  const playVoiceFallback = useCallback(
    async (id: string, url: string, onEnded: () => void): Promise<(() => void) | null> => {
      try {
        const audio = await ensureAudioRunning(false);
        if (!audio) return null;
        const buffer = await decodeVoiceBuffer(id, url, audio);
        if (!buffer) return null;
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        gain.gain.value = 0.85;
        source.buffer = buffer;
        source.connect(gain);
        gain.connect(audio.destination);
        let stopped = false;
        source.onended = () => {
          if (!stopped) onEnded();
        };
        source.start();
        return () => {
          stopped = true;
          source.onended = null;
          try {
            source.stop();
            source.disconnect();
            gain.disconnect();
          } catch {
            /* ignore */
          }
        };
      } catch {
        return null;
      }
    },
    [decodeVoiceBuffer, ensureAudioRunning],
  );

  const getPlayer = useCallback(() => {
    player.current ??= new VoicePlayer(
      (id) => recordingUrls[id]!,
      (url) => new Audio(url),
      (next) => setSpeaking(next),
      playVoiceFallback,
    );
    return player.current;
  }, [playVoiceFallback]);

  const getSfx = useCallback(() => {
    sfxEngine.current ??= new SoundEffects({
      getContext: () => ensureVoiceContext(),
      ensureRunning: () => ensureAudioRunning(false),
    });
    return sfxEngine.current;
  }, [ensureAudioRunning, ensureVoiceContext]);

  const preload = useCallback(
    (ids: readonly string[]) => {
      if (!enabled) return;
      getPlayer().preload(ids);
      // Warm Web Audio buffers for short countdown cues so mobile timers never lose audio.
      if (hasInteracted.current) {
        for (const id of ids) {
          if (id.startsWith('photo-')) {
            const url = recordingUrls[id];
            if (url) void decodeVoiceBuffer(id, url);
          }
        }
      }
    },
    [decodeVoiceBuffer, enabled, getPlayer],
  );

  const speak = useCallback(
    (text: string) => {
      hasInteracted.current = true;
      void ensureAudioRunning(true);
      if (!enabled) return;
      getPlayer().speak(text);
    },
    [enabled, ensureAudioRunning, getPlayer],
  );

  const speakById = useCallback(
    (id: string, options?: { restart?: boolean; onlyIfIdle?: boolean }) => {
      hasInteracted.current = true;
      void ensureAudioRunning(true);
      if (!enabled) return;
      getPlayer().speakById(id, options);
    },
    [enabled, ensureAudioRunning, getPlayer],
  );

  const playSfx = useCallback(
    (kind: SfxKind) => {
      hasInteracted.current = true;
      void ensureAudioRunning(true);
      if (!enabled) return;
      getSfx().play(kind);
    },
    [enabled, ensureAudioRunning, getSfx],
  );

  const setAmbient = useCallback(
    (mode: AmbientMode) => {
      if (!enabled || !hasInteracted.current) {
        sfxEngine.current?.setAmbient('none');
        return;
      }
      getSfx().setAmbient(mode);
    },
    [enabled, getSfx],
  );

  const playFlyby = useCallback(
    (kind: AircraftKind, durationSec: number, direction: FlybyDirection) => {
      if (!enabled || !hasInteracted.current) return;
      getSfx().playFlyby(kind, durationSec, direction);
    },
    [enabled, getSfx],
  );

  const stopFlyby = useCallback((fadeSec = 0.25) => {
    sfxEngine.current?.stopFlyby(fadeSec);
  }, []);

  useEffect(() => {
    sfxEngine.current?.setVoiceDucking(Boolean(speaking));
  }, [speaking]);

  const chime = useCallback(() => {
    hasInteracted.current = true;
    if (!enabled) return;
    chimeVersion.current += 1;
    for (const note of notes.current) note.stop();
    notes.current.clear();
    try {
      const version = chimeVersion.current;
      void ensureAudioRunning(true)
        .then((audio) => {
          if (!audio || version !== chimeVersion.current) return;
          [523.25, 659.25, 783.99].forEach((frequency, i) => {
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            const start = audio.currentTime + i * 0.055;
            notes.current.add(oscillator);
            oscillator.onended = () => notes.current.delete(oscillator);
            oscillator.type = 'sine';
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(0, start);
            gain.gain.linearRampToValueAtTime(0.025, start + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start(start);
            oscillator.stop(start + 0.35);
          });
        })
        .catch(() => {});
    } catch {
      /* Audio is optional; a silent device is still fully playable. */
    }
  }, [enabled, ensureAudioRunning]);

  useEffect(
    () => () => {
      player.current?.stop();
      sfxEngine.current?.dispose();
      decodedBuffers.current.clear();
      pendingDecodes.current.clear();
      decodedContextRef.current = null;
      managerRef.current?.dispose();
      managerRef.current = null;
    },
    [],
  );

  const stopVoice = useCallback(() => {
    player.current?.stop();
  }, []);

  const toggle = useCallback(() => {
    hasInteracted.current = true;
    void ensureAudioRunning(true);
    player.current?.stop();
    sfxEngine.current?.setAmbient('none');
    sfxEngine.current?.stopFlyby(0.15);
    chimeVersion.current += 1;
    for (const note of notes.current) note.stop();
    notes.current.clear();
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kabu-picnic:sound', next ? 'on' : 'off');
      } catch {
        /* optional */
      }
      return next;
    });
  }, [ensureAudioRunning]);

  return useMemo(
    () => ({
      enabled,
      speaking,
      toggle,
      preload,
      speak,
      speakById,
      stopVoice,
      ensureAudioContext: ensureVoiceContext,
      ensureAudioRunning,
      getBusEpoch,
      onAudioRecovery,
      playSfx,
      setAmbient,
      playFlyby,
      stopFlyby,
      chime,
    }),
    [
      chime,
      enabled,
      ensureAudioRunning,
      ensureVoiceContext,
      getBusEpoch,
      onAudioRecovery,
      playFlyby,
      playSfx,
      preload,
      setAmbient,
      speak,
      speakById,
      speaking,
      stopFlyby,
      stopVoice,
      toggle,
    ],
  );
}

export type AudioController = ReturnType<typeof useAudio>;
