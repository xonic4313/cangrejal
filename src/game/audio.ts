import type { TidePhase, WeatherType } from './types';

export interface AmbienceState {
  weather: WeatherType;
  tidePhase: TidePhase;
  tideLevel: number;
  timeOfDay: number;
  isTerrarium: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Dynamic coastal soundscape graph
  private ambienceReady = false;
  private ambienceActive = false;
  private ambienceMaster: GainNode | null = null;
  private wavesFilter: BiquadFilterNode | null = null;
  private wavesGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainGain: GainNode | null = null;
  private gullPanSupported = false;

  private wavePhase = 0;
  private windPhase = 1.4;
  private gullCooldown = 6;
  private lastAmbienceState: AmbienceState = {
    weather: 'DESPEJADO',
    tidePhase: 'MAREA_BAJA',
    tideLevel: 0.16,
    timeOfDay: 0.15,
    isTerrarium: true,
  };

  private getOrCreateContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    return this.getOrCreateContext();
  }

  public unlock() {
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    this.ensureAmbienceGraph(ctx);
    this.syncMasterGain();
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (!muted) {
      const ctx = this.getOrCreateContext();
      if (ctx) this.ensureAmbienceGraph(ctx);
    }
    this.syncMasterGain();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setAmbienceActive(active: boolean) {
    this.ambienceActive = active;
    if (active && !this.muted) {
      const ctx = this.getOrCreateContext();
      if (ctx) this.ensureAmbienceGraph(ctx);
    }
    this.syncMasterGain();
  }

  private syncMasterGain() {
    if (!this.ctx || !this.ambienceMaster) return;
    const target = !this.muted && this.ambienceActive ? 0.92 : 0;
    this.ambienceMaster.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  public suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  public resume() {
    if (!this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Paul Kellet's refined pink noise filter for warm ocean/wind body
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
      b6 = white * 0.115926;
      data[i] = Math.max(-0.95, Math.min(0.95, sample));
    }

    // Seamless circular crossfade at boundaries so looping never clicks
    const fadeSamples = Math.floor(ctx.sampleRate * 0.25);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const endIdx = len - fadeSamples + i;
      const blended = data[i] * t + data[endIdx] * (1 - t);
      data[i] = blended;
      data[endIdx] = blended;
    }
    return buffer;
  }

  private ensureAmbienceGraph(ctx: AudioContext) {
    if (this.ambienceReady) return;
    this.ambienceReady = true;
    this.gullPanSupported = typeof ctx.createStereoPanner === 'function';

    const noiseBuffer = this.createPinkNoiseBuffer(ctx, 6);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.connect(ctx.destination);
    this.ambienceMaster = master;

    // 1. Rolling Coastal Waves / Surf
    const wavesSrc = ctx.createBufferSource();
    wavesSrc.buffer = noiseBuffer;
    wavesSrc.loop = true;

    const wavesFilter = ctx.createBiquadFilter();
    wavesFilter.type = 'lowpass';
    wavesFilter.frequency.setValueAtTime(340, ctx.currentTime);
    wavesFilter.Q.setValueAtTime(0.65, ctx.currentTime);

    const wavesGain = ctx.createGain();
    wavesGain.gain.setValueAtTime(0.06, ctx.currentTime);

    wavesSrc.connect(wavesFilter);
    wavesFilter.connect(wavesGain);
    wavesGain.connect(master);
    wavesSrc.start(ctx.currentTime, 0);

    this.wavesFilter = wavesFilter;
    this.wavesGain = wavesGain;

    // 2. Coastal Breeze / Wind
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(420, ctx.currentTime);
    windFilter.Q.setValueAtTime(1.6, ctx.currentTime);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.025, ctx.currentTime);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start(ctx.currentTime, 1.9);

    this.windFilter = windFilter;
    this.windGain = windGain;

    // 3. Soft Rain / Mist layer (active during TORMENTA_VERANO)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    rainFilter.Q.setValueAtTime(0.75, ctx.currentTime);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0, ctx.currentTime);

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start(ctx.currentTime, 3.7);

    this.rainFilter = rainFilter;
    this.rainGain = rainGain;
  }

  public updateAmbience(dt: number, state: AmbienceState) {
    this.lastAmbienceState = state;
    if (this.muted || !this.ambienceActive) return;

    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    this.ensureAmbienceGraph(ctx);
    if (!this.wavesFilter || !this.wavesGain || !this.windFilter || !this.windGain || !this.rainFilter || !this.rainGain) {
      return;
    }

    const now = ctx.currentTime;
    const roomDamp = state.isTerrarium ? 0.62 : 1.0;

    // Tide & weather influence on wave cadence + surf fullness
    const tideFactor =
      state.tidePhase === 'MAREA_ALTA'
        ? 1.0
        : state.tidePhase === 'MAREA_CRECIENTE'
        ? 0.86
        : state.tidePhase === 'SOL_ALTO'
        ? 0.68
        : 0.52;
    const weatherSurfBoost =
      state.weather === 'MAREA_EXCEPCIONAL'
        ? 1.38
        : state.weather === 'TORMENTA_VERANO'
        ? 1.28
        : state.weather === 'OLA_CALOR'
        ? 0.72
        : 1.0;

    // Wave cycle: ~7.5s calm swell, faster during high surge/storms
    const waveSpeed = 0.78 + tideFactor * 0.25 + (state.weather === 'TORMENTA_VERANO' ? 0.35 : 0);
    this.wavePhase += dt * waveSpeed;
    // Asymmetric swell envelope (gradual crest, gentle retreat)
    const rawSwell = 0.5 - 0.5 * Math.cos(this.wavePhase);
    const swell = Math.pow(rawSwell, 1.45);

    const surfEnergy = (0.45 + 0.55 * Math.max(tideFactor, state.tideLevel)) * weatherSurfBoost * roomDamp;
    const waveCutoff = (180 + swell * 580 * surfEnergy) * (state.isTerrarium ? 0.78 : 1.0);
    const waveAmp = (0.045 + swell * 0.135) * surfEnergy;

    this.wavesFilter.frequency.setTargetAtTime(Math.min(1400, waveCutoff), now, 0.18);
    this.wavesGain.gain.setTargetAtTime(Math.min(0.24, waveAmp), now, 0.18);

    // Coastal wind modulation
    const windStrength =
      state.weather === 'TORMENTA_VERANO'
        ? 1.35
        : state.weather === 'MAREA_EXCEPCIONAL'
        ? 1.05
        : state.weather === 'OLA_CALOR'
        ? 0.58
        : 0.72;
    this.windPhase += dt * (0.45 + windStrength * 0.35);
    const gust = 0.5 + 0.5 * Math.sin(this.windPhase) * 0.7 + 0.3 * Math.sin(this.windPhase * 2.3);
    const windFreq = 320 + gust * 420 * windStrength;
    const windAmp = (0.012 + gust * 0.048) * windStrength * roomDamp;

    this.windFilter.frequency.setTargetAtTime(windFreq, now, 0.25);
    this.windGain.gain.setTargetAtTime(Math.min(0.11, windAmp), now, 0.25);

    // Soft rain / mist bed
    const rainTarget =
      state.weather === 'TORMENTA_VERANO' ? (state.isTerrarium ? 0.028 : 0.075) : 0;
    const rainFreq = state.isTerrarium ? 1650 : 2350;
    this.rainFilter.frequency.setTargetAtTime(rainFreq, now, 0.3);
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.45);

    // Dynamic ambient seagull calls (daytime & calmer tides/weather)
    this.gullCooldown -= dt;
    if (this.gullCooldown <= 0) {
      const isNight = state.timeOfDay >= 0.78 || state.timeOfDay < 0.05;
      if (state.weather === 'TORMENTA_VERANO' || isNight) {
        this.gullCooldown = 12 + Math.random() * 10;
      } else {
        this.playSeagullCall(false);
        const tideFreq = state.tidePhase === 'MAREA_BAJA' || state.tidePhase === 'MAREA_CRECIENTE' ? 0.85 : 1.15;
        this.gullCooldown = (state.isTerrarium ? 22 + Math.random() * 16 : 13 + Math.random() * 14) * tideFreq;
      }
    }
  }

  public playSeagullCall(near = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceActive) return;
    this.ensureAmbienceGraph(ctx);

    const now = ctx.currentTime;
    const state = this.lastAmbienceState;
    const distScale = (state.isTerrarium ? 0.52 : 1.0) * (near ? 1.15 : 0.78);
    const baseGain = 0.036 * distScale;
    const callCount = near ? 3 : Math.random() < 0.6 ? 2 : 1;

    // Optional stereo pan + soft coastal echo
    const pan = (Math.random() * 2 - 1) * 0.65;
    let busOut: AudioNode = this.ambienceMaster ?? ctx.destination;
    if (this.gullPanSupported) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, now);
      panner.connect(busOut);
      busOut = panner;
    }

    const delay = ctx.createDelay(0.5);
    delay.delayTime.setValueAtTime(0.24, now);
    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.26, now);
    delay.connect(echoGain);
    echoGain.connect(busOut);

    let t = now + 0.02;
    for (let i = 0; i < callCount; i++) {
      const dur = i === 0 ? 0.34 : 0.27;
      const startFreq = (near ? 1580 : 1340) + Math.random() * 220 - i * 95;
      const peakFreq = startFreq * 1.26;
      const endFreq = startFreq * 0.72;

      const osc = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      osc.type = 'triangle';
      oscSub.type = 'sine';

      osc.frequency.setValueAtTime(startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(peakFreq, t + dur * 0.28);
      osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

      oscSub.frequency.setValueAtTime(startFreq * 0.5, t);
      oscSub.frequency.exponentialRampToValueAtTime(peakFreq * 0.5, t + dur * 0.28);
      oscSub.frequency.exponentialRampToValueAtTime(endFreq * 0.5, t + dur);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(1650, t);
      formant.Q.setValueAtTime(2.6, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(baseGain * (1 - i * 0.14), t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0005, t + dur);

      osc.connect(formant);
      oscSub.connect(formant);
      formant.connect(env);
      env.connect(busOut);
      env.connect(delay);

      osc.start(t);
      oscSub.start(t);
      osc.stop(t + dur + 0.02);
      oscSub.stop(t + dur + 0.02);

      t += dur + 0.11 + Math.random() * 0.06;
    }
  }

  public playDig(depthFactor = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const duration = 0.09;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.8);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650 + depthFactor * 280, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.08);
    oscGain.gain.setValueAtTime(0.12, now);
    oscGain.gain.exponentialRampToValueAtTime(0.005, now + 0.08);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDiscovery() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.06;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playWarnTap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playMist() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.18;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.25;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(2100, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playDropFood() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.08);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMoltComplete() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playPlant() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, now);
    osc.frequency.exponentialRampToValueAtTime(495, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playPurchase() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playExpandMap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.47);
    });
  }

  public playThunder() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.85;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.3);
      data[i] = (Math.random() * 2 - 1) * env * 0.55;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playPredatorAlert() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.18);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  }

  public playPredatorScare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playPredatorStrike() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.18);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playWaterSplash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const duration = 0.14;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 1.5);
      data[i] = (Math.random() * 2 - 1) * env * 0.26;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(1700, now + duration);
    filter.Q.setValueAtTime(2.0, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.004, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playDecorPlace() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [392.0, 523.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playCourtshipChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [440, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playChestOpen() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'triangle' : 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}

export const soundEngine = new SoundEngine();
