import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VoicePlayer, type SpeakingState } from '../lib/VoicePlayer';
import {
  SoundEffects,
  type AircraftKind,
  type AmbientMode,
  type FlybyDirection,
  type SfxKind,
} from '../lib/SoundEffects';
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
  const context = useRef<AudioContext | null>(null);
  const player = useRef<VoicePlayer | null>(null);
  const sfxEngine = useRef<SoundEffects | null>(null);
  const chimeVersion = useRef(0);
  const notes = useRef(new Set<OscillatorNode>());
  const hasInteracted = useRef(false);
  const decodedBuffers = useRef(new Map<string, AudioBuffer>());
  const pendingDecodes = useRef(new Map<string, Promise<AudioBuffer | null>>());

  const ensureVoiceContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null;
    try {
      if (context.current && context.current.state === 'closed') {
        context.current = null;
        decodedBuffers.current.clear();
        pendingDecodes.current.clear();
      }
      context.current ??= new AudioContext();
      if (context.current.state !== 'running') {
        void context.current.resume().catch(() => {});
      }
      return context.current;
    } catch {
      return null;
    }
  }, []);

  const decodeVoiceBuffer = useCallback(
    async (id: string, url: string): Promise<AudioBuffer | null> => {
      const cached = decodedBuffers.current.get(id);
      if (cached) return cached;
      const pending = pendingDecodes.current.get(id);
      if (pending) return pending;
      const audio = ensureVoiceContext();
      if (!audio) return null;
      const job = fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((bytes) => (bytes ? audio.decodeAudioData(bytes) : null))
        .then((buffer) => {
          if (buffer) decodedBuffers.current.set(id, buffer);
          return buffer;
        })
        .catch(() => null)
        .finally(() => {
          pendingDecodes.current.delete(id);
        });
      pendingDecodes.current.set(id, job);
      return job;
    },
    [ensureVoiceContext],
  );

  const playVoiceFallback = useCallback(
    async (id: string, url: string, onEnded: () => void): Promise<(() => void) | null> => {
      const audio = ensureVoiceContext();
      if (!audio) return null;
      try {
        await audio.resume();
        const buffer = await decodeVoiceBuffer(id, url);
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
    [decodeVoiceBuffer, ensureVoiceContext],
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
    sfxEngine.current ??= new SoundEffects();
    return sfxEngine.current;
  }, []);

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
      ensureVoiceContext();
      if (!enabled) return;
      getPlayer().speak(text);
    },
    [enabled, ensureVoiceContext, getPlayer],
  );

  const speakById = useCallback(
    (id: string, options?: { restart?: boolean; onlyIfIdle?: boolean }) => {
      hasInteracted.current = true;
      ensureVoiceContext();
      if (!enabled) return;
      getPlayer().speakById(id, options);
    },
    [enabled, ensureVoiceContext, getPlayer],
  );

  const playSfx = useCallback(
    (kind: SfxKind) => {
      hasInteracted.current = true;
      ensureVoiceContext();
      if (!enabled) return;
      getSfx().play(kind);
    },
    [enabled, ensureVoiceContext, getSfx],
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
      const audio = ensureVoiceContext();
      if (!audio) return;
      const version = chimeVersion.current;
      void audio
        .resume()
        .then(() => {
          if (version !== chimeVersion.current) return;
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
  }, [enabled, ensureVoiceContext]);

  useEffect(
    () => () => {
      player.current?.stop();
      sfxEngine.current?.dispose();
      if (context.current) {
        const closing = context.current;
        context.current = null;
        decodedBuffers.current.clear();
        pendingDecodes.current.clear();
        void closing.close().catch(() => {});
      }
    },
    [],
  );

  const stopVoice = useCallback(() => {
    player.current?.stop();
  }, []);

  const toggle = useCallback(() => {
    hasInteracted.current = true;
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
  }, []);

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
      playSfx,
      setAmbient,
      playFlyby,
      stopFlyby,
      chime,
    }),
    [
      chime,
      enabled,
      ensureVoiceContext,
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
