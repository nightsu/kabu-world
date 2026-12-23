export type SfxKind =
  | 'eat'
  | 'drink'
  | 'basket'
  | 'umbrella'
  | 'giggle'
  | 'shutter'
  | 'boop'
  | 'earFlop'
  | 'tailWhoosh'
  | 'cloudPuff'
  | 'hop'
  | 'step'
  | 'rainbow'
  | 'countdown1'
  | 'countdown2'
  | 'countdown3'
  | 'stamp'
  | 'radarBeep'
  | 'robotBrake'
  | 'estopSlap'
  | 'turnSignal'
  | 'elevatorDing'
  | 'doorSlide'
  | 'waterFill'
  | 'waterDrain'
  | 'chargeReady';
const CLEANING_GAIN = 0.092;
const CLEANING_GAIN_DURING_SPEECH = 0.024;

export type AmbientMode = 'none' | 'sun' | 'rain' | 'robotHum';
export type AircraftKind = 'airliner' | 'helicopter' | 'blimp';
export type FlybyDirection = 'ltr' | 'rtl';

/**
 * Lightweight procedural storybook SFX & ambient soundscape built on Web Audio.
 * Zero extra asset weight, safe in browsers without AudioContext, strictly respects mute.
 */
export class SoundEffects {
  private context: AudioContext | null = null;
  private readonly getExternalContext?: () => AudioContext | null;
  private readonly ensureExternalRunning?: () => Promise<AudioContext | null>;
  private noiseBuffer: AudioBuffer | null = null;
  private noiseBufferCtx: AudioContext | null = null;
  private cleaningBuffer: AudioBuffer | null = null;
  private cleaningBufferCtx: AudioContext | null = null;
  private ambientMode: AmbientMode = 'none';
  private ambientSource: AudioBufferSourceNode | null = null;
  private ambientGain: GainNode | null = null;
  private birdTimer = 0;
  private flybySession = 0;
  private flybyDuckGain: GainNode | null = null;
  private flybyStop: ((fadeSec?: number) => void) | null = null;
  private voiceDucked = false;

  constructor(options?: {
    getContext?: () => AudioContext | null;
    ensureRunning?: () => Promise<AudioContext | null>;
  }) {
    this.getExternalContext = options?.getContext;
    this.ensureExternalRunning = options?.ensureRunning;
  }

  private ensureContext(): AudioContext | null {
    if (this.getExternalContext) {
      return this.getExternalContext();
    }
    if (typeof window === 'undefined' || typeof AudioContext === 'undefined') return null;
    try {
      if (this.context && (this.context.state as string) === 'closed') {
        this.context = null;
      }
      this.context ??= new AudioContext();
      return this.context;
    } catch {
      return null;
    }
  }

  private ensureRunningContext(): Promise<AudioContext | null> {
    if (this.ensureExternalRunning) {
      return this.ensureExternalRunning();
    }
    const audio = this.ensureContext();
    if (!audio) return Promise.resolve(null);
    return audio
      .resume()
      .then(() => audio)
      .catch(() => null);
  }

  private getNoiseBuffer(audio: AudioContext): AudioBuffer {
    if (
      this.noiseBuffer &&
      this.noiseBufferCtx === audio &&
      this.noiseBuffer.sampleRate === audio.sampleRate
    ) {
      return this.noiseBuffer;
    }
    const length = audio.sampleRate * 2;
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    // Gentle pink-like noise approximation for rain and soft crunches.
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 0.6));
    }
    this.noiseBuffer = buffer;
    this.noiseBufferCtx = audio;
    return buffer;
  }

  play(kind: SfxKind) {
    if (this.ensureExternalRunning) {
      void this.ensureExternalRunning()
        .then((audio) => {
          if (!audio) return;
          this.dispatchPlay(audio, kind);
        })
        .catch(() => {});
      return;
    }
    const audio = this.ensureContext();
    if (!audio) return;
    void audio
      .resume()
      .then(() => {
        this.dispatchPlay(audio, kind);
      })
      .catch(() => {});
  }

  private dispatchPlay(audio: AudioContext, kind: SfxKind) {
    const now = audio.currentTime;
    switch (kind) {
      case 'eat':
        this.playCrunch(audio, now);
        this.playCrunch(audio, now + 0.14, 0.8);
        break;
      case 'drink':
        this.playBubble(audio, now, 360, 610);
        this.playBubble(audio, now + 0.09, 440, 740);
        this.playBubble(audio, now + 0.19, 520, 860);
        break;
      case 'basket':
        this.playWoodTap(audio, now, 280, 0.05);
        this.playWoodTap(audio, now + 0.07, 360, 0.035);
        break;
      case 'umbrella':
        this.playBubble(audio, now, 980, 1480, 0.028);
        this.playBubble(audio, now + 0.08, 780, 1180, 0.022);
        break;
      case 'giggle':
        this.playBubble(audio, now, 660, 920, 0.024);
        this.playBubble(audio, now + 0.08, 760, 1080, 0.022);
        break;
      case 'shutter':
        this.playShutterClick(audio, now, 0.11);
        this.playShutterClick(audio, now + 0.055, 0.095);
        break;
      case 'boop':
        this.playBubble(audio, now, 420, 790, 0.036);
        this.playBubble(audio, now + 0.09, 680, 940, 0.024);
        break;
      case 'earFlop':
        this.playWoodTap(audio, now, 340, 0.032);
        this.playBubble(audio, now + 0.07, 520, 740, 0.022);
        break;
      case 'tailWhoosh':
        this.playCrunch(audio, now, 0.65);
        this.playBubble(audio, now + 0.08, 460, 700, 0.022);
        break;
      case 'cloudPuff':
        this.playCloudPuff(audio, now);
        break;
      case 'hop':
        this.playBubble(audio, now, 390, 620, 0.022);
        this.playBubble(audio, now + 0.11, 460, 720, 0.018);
        break;
      case 'step':
        this.playWoodTap(audio, now, 175, 0.032);
        this.playWoodTap(audio, now + 0.16, 155, 0.028);
        break;
      case 'rainbow':
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          this.playBubble(audio, now + idx * 0.075, freq * 0.98, freq, 0.015);
        });
        break;
      case 'countdown3':
        this.playCountdownTick(audio, now, 523.25, 0.085);
        break;
      case 'countdown2':
        this.playCountdownTick(audio, now, 587.33, 0.092);
        break;
      case 'countdown1':
        this.playCountdownTick(audio, now, 659.25, 0.1);
        break;
      case 'stamp':
        this.playWoodTap(audio, now, 440, 0.03);
        this.playBubble(audio, now + 0.04, 620, 920, 0.022);
        break;
      case 'radarBeep':
        this.playRadarProximityAlert(audio, now);
        break;
      case 'robotBrake':
        this.playRobotServoBrake(audio, now);
        break;
      case 'estopSlap':
        this.playEstopMushroomSlap(audio, now);
        break;
      case 'turnSignal':
        this.playWoodTap(audio, now, 620, 0.022);
        this.playWoodTap(audio, now + 0.18, 620, 0.018);
        break;
      case 'elevatorDing':
        this.playBubble(audio, now, 784, 790, 0.03);
        this.playBubble(audio, now + 0.14, 1046.5, 1052, 0.032);
        break;
      case 'doorSlide':
        this.playCloudPuff(audio, now);
        this.playBubble(audio, now + 0.08, 480, 740, 0.018);
        break;
      case 'waterFill':
        this.playBubble(audio, now, 340, 520, 0.026);
        this.playBubble(audio, now + 0.09, 440, 680, 0.026);
        this.playBubble(audio, now + 0.18, 560, 860, 0.024);
        break;
      case 'waterDrain':
        this.playBubble(audio, now, 620, 380, 0.024);
        this.playBubble(audio, now + 0.1, 460, 290, 0.022);
        break;
      case 'chargeReady':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          this.playBubble(audio, now + idx * 0.08, freq * 0.98, freq, 0.024);
        });
        break;
    }
  }

  setVoiceDucking(ducked: boolean) {
    if (this.voiceDucked === ducked) return;
    this.voiceDucked = ducked;
    const audio = this.getExternalContext ? this.getExternalContext() : this.context;
    if (audio && this.ambientMode === 'robotHum' && this.ambientGain) {
      const volume = this.ambientGain.gain;
      volume.cancelScheduledValues(audio.currentTime);
      volume.setValueAtTime(volume.value, audio.currentTime);
      volume.linearRampToValueAtTime(
        ducked ? CLEANING_GAIN_DURING_SPEECH : CLEANING_GAIN,
        audio.currentTime + 0.25,
      );
    }
    const gain = this.flybyDuckGain;
    if (!audio || !gain) return;
    const now = audio.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(ducked ? 0.3 : 1, now + (ducked ? 0.18 : 0.35));
    } catch {
      /* ignore */
    }
  }

  playFlyby(kind: AircraftKind, durationSec: number, direction: FlybyDirection) {
    this.stopFlyby(0.12);
    const session = ++this.flybySession;
    const safeDuration = Math.max(4, durationSec);
    if (this.ensureExternalRunning) {
      void this.ensureExternalRunning()
        .then((audio) => {
          if (!audio || session !== this.flybySession) return;
          this.startFlybyNodes(audio, session, kind, safeDuration, direction);
        })
        .catch(() => {});
      return;
    }
    const audio = this.ensureContext();
    if (!audio) return;
    void audio
      .resume()
      .then(() => {
        if (session !== this.flybySession) return;
        this.startFlybyNodes(audio, session, kind, safeDuration, direction);
      })
      .catch(() => {});
  }

  stopFlyby(fadeSec = 0.25) {
    this.flybySession += 1;
    const stop = this.flybyStop;
    this.flybyStop = null;
    if (stop) stop(fadeSec);
  }

  setAmbient(mode: AmbientMode) {
    if (this.ambientMode === mode) return;
    this.ambientMode = mode;
    this.stopBirdLoop();
    this.stopAmbientLoop();
    if (mode === 'none') return;

    if (mode === 'rain') {
      void this.ensureRunningContext()
        .then((activeAudio) => {
          if (!activeAudio || this.ambientMode !== 'rain') return;
          this.startRain(activeAudio);
        })
        .catch(() => {});
    } else if (mode === 'robotHum') {
      void this.ensureRunningContext()
        .then((activeAudio) => {
          if (!activeAudio || this.ambientMode !== 'robotHum') return;
          this.startRobotHum(activeAudio);
        })
        .catch(() => {});
    } else if (mode === 'sun') {
      this.scheduleBird();
    }
  }

  private playCrunch(audio: AudioContext, start: number, scale = 1) {
    const source = audio.createBufferSource();
    source.buffer = this.getNoiseBuffer(audio);
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400 * scale;
    filter.Q.value = 1.4;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.055 * scale, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.095);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(start, Math.random() * 0.8, 0.11);
  }

  private playBubble(audio: AudioContext, start: number, f0: number, f1: number, peak = 0.032) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(f1, start + 0.085);
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.11);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.12);
  }

  private playWoodTap(audio: AudioContext, start: number, freq: number, peak: number) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, start + 0.06);
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.085);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.095);
  }

  private playShutterClick(audio: AudioContext, start: number, peak = 0.065) {
    const source = audio.createBufferSource();
    source.buffer = this.getNoiseBuffer(audio);
    const filter = audio.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.036);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(start, Math.random() * 0.5, 0.045);
  }

  private playCountdownTick(audio: AudioContext, start: number, freq: number, peak: number) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.015, start + 0.04);
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.22);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + 0.24);
  }

  /** Crisp dual-tone autonomous mall robot proximity alert chord. */
  private playRadarProximityAlert(audio: AudioContext, start: number) {
    const notes: Array<{ t: number; f1: number; f2: number; peak: number }> = [
      { t: 0, f1: 783.99, f2: 1174.66, peak: 0.024 },
      { t: 0.105, f1: 987.77, f2: 1479.98, peak: 0.026 },
    ];
    for (const n of notes) {
      for (const [idx, freq] of [n.f1, n.f2].entries()) {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, start + n.t);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.02, start + n.t + 0.075);
        gain.gain.setValueAtTime(0.0006, start + n.t);
        gain.gain.linearRampToValueAtTime(idx === 0 ? n.peak : n.peak * 0.62, start + n.t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0006, start + n.t + 0.095);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(start + n.t);
        osc.stop(start + n.t + 0.105);
      }
    }
  }

  /** Authentic commercial scrubber servo deceleration down-sweep + soft pneumatic squeegee lift hiss. */
  private playRobotServoBrake(audio: AudioContext, start: number) {
    // 1. Dual-harmonic servo motor deceleration down-sweep
    const servo = audio.createOscillator();
    const servoSub = audio.createOscillator();
    const servoFilter = audio.createBiquadFilter();
    const servoGain = audio.createGain();

    servo.type = 'triangle';
    servo.frequency.setValueAtTime(420, start);
    servo.frequency.exponentialRampToValueAtTime(118, start + 0.28);

    servoSub.type = 'sine';
    servoSub.frequency.setValueAtTime(210, start);
    servoSub.frequency.exponentialRampToValueAtTime(64, start + 0.28);

    servoFilter.type = 'lowpass';
    servoFilter.frequency.setValueAtTime(1200, start);
    servoFilter.frequency.exponentialRampToValueAtTime(280, start + 0.28);

    servoGain.gain.setValueAtTime(0.0008, start);
    servoGain.gain.linearRampToValueAtTime(0.042, start + 0.02);
    servoGain.gain.exponentialRampToValueAtTime(0.0008, start + 0.31);

    servo.connect(servoFilter);
    servoSub.connect(servoFilter);
    servoFilter.connect(servoGain);
    servoGain.connect(audio.destination);
    servo.start(start);
    servoSub.start(start);
    servo.stop(start + 0.33);
    servoSub.stop(start + 0.33);

    // 2. Soft pneumatic squeegee lift hiss
    const hiss = audio.createBufferSource();
    hiss.buffer = this.getNoiseBuffer(audio);
    const bandpass = audio.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(2400, start + 0.05);
    bandpass.frequency.exponentialRampToValueAtTime(1350, start + 0.24);
    bandpass.Q.value = 1.8;
    const hissGain = audio.createGain();
    hissGain.gain.setValueAtTime(0.0006, start + 0.05);
    hissGain.gain.linearRampToValueAtTime(0.022, start + 0.085);
    hissGain.gain.exponentialRampToValueAtTime(0.0006, start + 0.25);
    hiss.connect(bandpass);
    bandpass.connect(hissGain);
    hissGain.connect(audio.destination);
    hiss.start(start + 0.05, Math.random() * 0.5, 0.22);
  }

  /** Chunky mechanical mushroom-switch click-thud + vacuum turbine spin-down sweep. */
  private playEstopMushroomSlap(audio: AudioContext, start: number) {
    // 1. Low mechanical housing thud + crisp detent click
    this.playWoodTap(audio, start, 165, 0.085);
    this.playShutterClick(audio, start + 0.006, 0.055);

    // 2. Turbine & brush motor spin-down sweep
    const turbine = audio.createOscillator();
    const turbineHarm = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();

    turbine.type = 'sawtooth';
    turbine.frequency.setValueAtTime(360, start + 0.018);
    turbine.frequency.exponentialRampToValueAtTime(72, start + 0.38);

    turbineHarm.type = 'sine';
    turbineHarm.frequency.setValueAtTime(540, start + 0.018);
    turbineHarm.frequency.exponentialRampToValueAtTime(108, start + 0.38);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, start + 0.018);
    filter.frequency.exponentialRampToValueAtTime(190, start + 0.38);

    gain.gain.setValueAtTime(0.0008, start + 0.018);
    gain.gain.linearRampToValueAtTime(0.045, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.4);

    turbine.connect(filter);
    turbineHarm.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    turbine.start(start + 0.018);
    turbineHarm.start(start + 0.018);
    turbine.stop(start + 0.42);
    turbineHarm.stop(start + 0.42);
  }

  private playCloudPuff(audio: AudioContext, start: number) {
    const source = audio.createBufferSource();
    source.buffer = this.getNoiseBuffer(audio);
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    filter.Q.value = 1.1;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0008, start);
    gain.gain.linearRampToValueAtTime(0.022, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.1);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(start, Math.random() * 0.6, 0.12);
    this.playBubble(audio, start + 0.01, 380, 560, 0.014);
  }

  private startFlybyNodes(
    audio: AudioContext,
    session: number,
    kind: AircraftKind,
    durationSec: number,
    direction: FlybyDirection,
  ) {
    const now = audio.currentTime;
    const nodes: AudioNode[] = [];
    const stoppables: Array<{ stop: (when?: number) => void }> = [];

    const source = audio.createBufferSource();
    source.buffer = this.getNoiseBuffer(audio);
    source.loop = true;
    nodes.push(source);
    stoppables.push(source);

    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    nodes.push(filter);

    const envelope = audio.createGain();
    nodes.push(envelope);

    const duckGain = audio.createGain();
    duckGain.gain.setValueAtTime(this.voiceDucked ? 0.3 : 1, now);
    nodes.push(duckGain);
    this.flybyDuckGain = duckGain;

    let tail: AudioNode = envelope;
    if (typeof audio.createStereoPanner === 'function') {
      const panner = audio.createStereoPanner();
      const startPan = direction === 'ltr' ? -0.45 : 0.45;
      panner.pan.setValueAtTime(startPan, now);
      panner.pan.linearRampToValueAtTime(-startPan, now + durationSec);
      envelope.connect(panner);
      tail = panner;
      nodes.push(panner);
    }
    tail.connect(duckGain);
    duckGain.connect(audio.destination);

    let peak = 0.016;
    if (kind === 'airliner') {
      peak = 0.016;
      filter.frequency.setValueAtTime(360, now);
      filter.frequency.linearRampToValueAtTime(210, now + durationSec);
      filter.Q.value = 0.9;
      source.connect(filter);
      filter.connect(envelope);
    } else if (kind === 'helicopter') {
      peak = 0.015;
      filter.frequency.setValueAtTime(420, now);
      filter.Q.value = 1.1;

      const rotorGain = audio.createGain();
      rotorGain.gain.setValueAtTime(0.68, now);
      const lfo = audio.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(7.5, now);
      const lfoDepth = audio.createGain();
      lfoDepth.gain.setValueAtTime(0.28, now);

      lfo.connect(lfoDepth);
      lfoDepth.connect(rotorGain.gain);
      source.connect(filter);
      filter.connect(rotorGain);
      rotorGain.connect(envelope);

      lfo.start(now);
      lfo.stop(now + durationSec + 0.1);
      nodes.push(rotorGain, lfo, lfoDepth);
      stoppables.push(lfo);
    } else {
      peak = 0.011;
      filter.frequency.setValueAtTime(220, now);
      filter.Q.value = 0.7;
      source.connect(filter);
      filter.connect(envelope);

      const hum = audio.createOscillator();
      hum.type = 'sine';
      hum.frequency.setValueAtTime(98, now);
      const humGain = audio.createGain();
      humGain.gain.setValueAtTime(0.0025, now);
      hum.connect(humGain);
      humGain.connect(envelope);
      hum.start(now);
      hum.stop(now + durationSec + 0.1);
      nodes.push(hum, humGain);
      stoppables.push(hum);
    }

    const fadeInEnd = now + durationSec * 0.25;
    const peakAt = now + durationSec * 0.45;
    const fadeOutStart = now + durationSec * 0.7;
    const endAt = now + durationSec;

    envelope.gain.setValueAtTime(0.0004, now);
    envelope.gain.linearRampToValueAtTime(peak * 0.85, fadeInEnd);
    envelope.gain.linearRampToValueAtTime(peak, peakAt);
    envelope.gain.linearRampToValueAtTime(peak * 0.78, fadeOutStart);
    envelope.gain.linearRampToValueAtTime(0.0004, endAt);

    source.start(now);
    source.stop(endAt + 0.08);

    let cleaned = false;
    let stopTimer = 0;
    const cleanupNow = () => {
      if (cleaned) return;
      cleaned = true;
      if (stopTimer) window.clearTimeout(stopTimer);
      for (const item of stoppables) {
        try {
          item.stop();
        } catch {
          /* ignore */
        }
      }
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          /* ignore */
        }
      }
      if (this.flybyDuckGain === duckGain) {
        this.flybyDuckGain = null;
      }
    };

    stopTimer = window.setTimeout(
      () => {
        if (session === this.flybySession) {
          this.flybyStop = null;
        }
        cleanupNow();
      },
      (durationSec + 0.15) * 1000,
    );

    this.flybyStop = (fadeSec = 0.25) => {
      if (cleaned) return;
      if (fadeSec <= 0) {
        cleanupNow();
        return;
      }
      const t = audio.currentTime;
      try {
        envelope.gain.cancelScheduledValues(t);
        envelope.gain.setValueAtTime(Math.max(0.0004, envelope.gain.value), t);
        envelope.gain.linearRampToValueAtTime(0.0004, t + fadeSec);
      } catch {
        cleanupNow();
        return;
      }
      if (stopTimer) window.clearTimeout(stopTimer);
      stopTimer = window.setTimeout(cleanupNow, fadeSec * 1000 + 40);
    };
  }

  /**
   * Rich commercial floor-scrubber turbine hum:
   * Warm low-mid suction drone (110Hz / 165Hz / 330Hz) + gentle filtered airflow + rotary brush pulse.
   */
  private startRobotHum(audio: AudioContext) {
    if (this.ambientSource) return;
    const noise = this.getNoiseBuffer(audio);
    if (
      !this.cleaningBuffer ||
      this.cleaningBufferCtx !== audio ||
      this.cleaningBuffer.sampleRate !== audio.sampleRate
    ) {
      const buffer = audio.createBuffer(1, noise.length, audio.sampleRate);
      const airflow = noise.getChannelData(0);
      const mix = buffer.getChannelData(0);
      for (let i = 0; i < mix.length; i++) {
        const phase = (2 * Math.PI * i) / audio.sampleRate;
        const drone =
          0.16 * Math.sin(110 * phase) +
          0.14 * Math.sin(165 * phase) +
          0.06 * Math.sin(330 * phase);
        const brushSwish = 0.72 + 0.28 * Math.cos(4 * phase);
        mix[i] = Math.max(-1, Math.min(1, drone + airflow[i]! * 0.78 * brushSwish));
      }
      this.cleaningBuffer = buffer;
      this.cleaningBufferCtx = audio;
    }
    const source = audio.createBufferSource();
    source.buffer = this.cleaningBuffer;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1480;
    filter.Q.value = 0.85;
    const gain = audio.createGain();
    const now = audio.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(
      this.voiceDucked ? CLEANING_GAIN_DURING_SPEECH : CLEANING_GAIN,
      now + 0.45,
    );
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(now);
    this.ambientSource = source;
    this.ambientGain = gain;
  }

  private startRain(audio: AudioContext) {
    this.stopAmbientLoop();
    const source = audio.createBufferSource();
    source.buffer = this.getNoiseBuffer(audio);
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    const gain = audio.createGain();
    const now = audio.currentTime;
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.35);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(now);
    this.ambientSource = source;
    this.ambientGain = gain;
  }

  private stopAmbientLoop() {
    if (this.ambientSource) {
      try {
        this.ambientSource.stop();
        this.ambientSource.disconnect();
      } catch {
        /* ignore */
      }
      this.ambientSource = null;
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect();
      } catch {
        /* ignore */
      }
      this.ambientGain = null;
    }
  }

  private scheduleBird() {
    this.stopBirdLoop();
    const delay = 5500 + Math.random() * 5500;
    this.birdTimer = window.setTimeout(() => {
      if (this.ambientMode !== 'sun') return;
      void this.ensureRunningContext()
        .then((audio) => {
          if (!audio || this.ambientMode !== 'sun') return;
          const now = audio.currentTime;
          const base = 2200 + Math.random() * 600;
          this.playBubble(audio, now, base, base * 1.24, 0.009);
          this.playBubble(audio, now + 0.14, base * 1.12, base * 1.38, 0.008);
          this.scheduleBird();
        })
        .catch(() => {});
    }, delay);
  }

  private stopBirdLoop() {
    if (this.birdTimer) {
      window.clearTimeout(this.birdTimer);
      this.birdTimer = 0;
    }
  }

  dispose() {
    this.ambientMode = 'none';
    this.stopFlyby(0);
    this.stopBirdLoop();
    this.stopAmbientLoop();
    if (this.context) {
      void this.context.close().catch(() => {});
      this.context = null;
    }
    this.noiseBuffer = null;
    this.noiseBufferCtx = null;
    this.cleaningBuffer = null;
    this.cleaningBufferCtx = null;
  }
}
