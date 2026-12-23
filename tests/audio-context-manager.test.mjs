import { describe, expect, it, vi } from 'vite-plus/test';
import { AudioContextManager } from '../src/lib/audioContextManager';

function createFakeWindow({ width = 1024, height = 768 } = {}) {
  const winListeners = new Map();
  const docListeners = new Map();
  const audioSession = { type: 'ambient' };

  const doc = {
    hidden: false,
    addEventListener: vi.fn((type, fn) => {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    }),
    removeEventListener: vi.fn((type, fn) => {
      docListeners.get(type)?.delete(fn);
    }),
    emit(type) {
      for (const fn of docListeners.get(type) ?? []) fn();
    },
  };

  const win = {
    innerWidth: width,
    innerHeight: height,
    document: doc,
    navigator: { audioSession },
    screen: { orientation: { addEventListener: vi.fn(), removeEventListener: vi.fn() } },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    addEventListener: vi.fn((type, fn) => {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    }),
    removeEventListener: vi.fn((type, fn) => {
      winListeners.get(type)?.delete(fn);
    }),
    emit(type) {
      for (const fn of winListeners.get(type) ?? []) fn();
    },
  };

  return { win, doc, audioSession };
}

function createControllableContext({
  state = 'running',
  currentTime = 0,
  autoAdvanceClock = true,
} = {}) {
  const stateListeners = new Set();
  const warmupStarts = [];

  const ctx = {
    state,
    sampleRate: 48000,
    _time: currentTime,
    get currentTime() {
      if (autoAdvanceClock && this.state === 'running') {
        this._time += 0.02;
      }
      return this._time;
    },
    destination: {},
    resume: vi.fn(async () => {
      ctx.state = 'running';
    }),
    close: vi.fn(async () => {
      ctx.state = 'closed';
    }),
    createBuffer: vi.fn(() => ({})),
    createBufferSource: vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn((when) => warmupStarts.push(when)),
    })),
    addEventListener: vi.fn((type, fn) => {
      if (type === 'statechange') stateListeners.add(fn);
    }),
    emitStateChange(nextState) {
      ctx.state = nextState;
      for (const fn of stateListeners) fn();
    },
    warmupStarts,
  };

  return ctx;
}

describe('AudioContextManager (iPadOS FaceTime & rotation resilience)', () => {
  it('configures navigator.audioSession.type = "playback" for iOS/iPadOS 17+', () => {
    const { win, audioSession } = createFakeWindow();
    const ctx = createControllableContext();
    const mgr = new AudioContextManager({
      targetWindow: win,
      createContext: () => ctx,
    });

    expect(mgr.getContext()).toBe(ctx);
    expect(audioSession.type).toBe('playback');
    mgr.dispose();
  });

  it('recreates AudioContext when FaceTime leaves old context wedged in "interrupted" on resume timeout', async () => {
    const { win } = createFakeWindow();
    const first = createControllableContext({ state: 'running' });
    const second = createControllableContext({ state: 'running' });
    const contexts = [first, second];
    let createdIdx = 0;

    const mgr = new AudioContextManager({
      targetWindow: win,
      createContext: () => contexts[createdIdx++],
      resumeTimeoutMs: 25,
      clockProbeMs: 15,
    });

    expect(mgr.getContext()).toBe(first);

    // Simulate FaceTime call interrupting WebKit AudioContext and wedging resume() forever
    first.emitStateChange('interrupted');
    first.resume = vi.fn(() => new Promise(() => {}));

    const recovered = await mgr.ensureRunning({ fromUserGesture: true });
    expect(first.close).toHaveBeenCalledTimes(1);
    expect(recovered).toBe(second);
    expect(second.warmupStarts.length).toBeGreaterThanOrEqual(1);

    mgr.dispose();
  });

  it('detects zombie "running" context with frozen currentTime after FaceTime and replaces it', async () => {
    const { win } = createFakeWindow();
    const zombie = createControllableContext({
      state: 'running',
      currentTime: 12.5,
      autoAdvanceClock: false,
    });
    const healthy = createControllableContext({
      state: 'running',
      currentTime: 0,
      autoAdvanceClock: true,
    });
    const contexts = [zombie, healthy];
    let idx = 0;

    const mgr = new AudioContextManager({
      targetWindow: win,
      createContext: () => contexts[idx++],
      resumeTimeoutMs: 25,
      clockProbeMs: 15,
    });

    expect(mgr.getContext()).toBe(zombie);

    // Simulate FaceTime interruption -> WebKit transitions back to 'running' but clock is frozen
    zombie.emitStateChange('interrupted');
    zombie.emitStateChange('running');

    await mgr.ensureRunning({ fromUserGesture: true });
    await new Promise((r) => setTimeout(r, 35));

    expect(zombie.close).toHaveBeenCalledTimes(1);
    expect(mgr.getContext()).toBe(healthy);

    mgr.dispose();
  });

  it('unlocks interrupted context on capture-phase touchend (bypassing pointerdown preventDefault) and refreshes bus on iPad rotation', async () => {
    const { win } = createFakeWindow({ width: 1024, height: 768 });
    const ctx = createControllableContext({ state: 'running' });
    const recoveryEvents = [];

    const mgr = new AudioContextManager({
      targetWindow: win,
      createContext: () => ctx,
      resumeTimeoutMs: 30,
      clockProbeMs: 15,
    });
    mgr.onRecovery((recoveredCtx, epoch) => {
      recoveryEvents.push({ recoveredCtx, epoch });
    });

    await mgr.ensureRunning({ fromUserGesture: true });

    // 1. FaceTime / Siri interrupts context -> child taps piano key -> touchend fires globally
    ctx.emitStateChange('interrupted');
    win.emit('touchend');
    await new Promise((r) => setTimeout(r, 15));
    expect(ctx.resume).toHaveBeenCalledTimes(1);
    expect(ctx.state).toBe('running');

    // 2. iPad rotates from Landscape (1024x768) to Portrait (768x1024)
    const epochBeforeRotate = mgr.getBusEpoch();
    win.innerWidth = 768;
    win.innerHeight = 1024;
    win.emit('resize');
    await new Promise((r) => setTimeout(r, 150));

    expect(mgr.getBusEpoch()).toBeGreaterThan(epochBeforeRotate);
    expect(recoveryEvents.length).toBeGreaterThanOrEqual(2);

    mgr.dispose();
  });
});
