// Synthesized audio for Tilt World. Everything is generated at runtime via
// WebAudio — no asset pipeline. Browsers gate AudioContext behind a user
// gesture; ensureStarted() must be called from a click/tap handler before
// any sound will play.
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private outputLevel = 0.7;
  private ambientEnabled = false;
  private ambientOutput: GainNode | null = null;

  // Continuous voices.
  private rollGain: GainNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;

  // Reusable noise buffer for rolling sound + impact bursts.
  private noiseBuffer: AudioBuffer | null = null;

  async ensureStarted(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || (window as unknown as {
      webkitAudioContext: typeof AudioContext
    }).webkitAudioContext;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.outputLevel;
    this.master.connect(this.ctx.destination);

    this.noiseBuffer = this.makeNoiseBuffer(2.0);
    this.startRollingVoice();
    this.startAmbientPad();
  }

  setOutput(muted: boolean, volume: number): void {
    this.outputLevel = muted ? 0 : volume;
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.linearRampToValueAtTime(this.outputLevel, t + 0.08);
  }

  setAmbience(enabled: boolean): void {
    this.ambientEnabled = enabled;
    if (this.ctx && this.ambientOutput) {
      this.ambientOutput.gain.setTargetAtTime(Number(enabled), this.ctx.currentTime, 0.04);
    }
  }

  // Drive the rolling-noise voice from the marble's speed (m/s).
  setRollSpeed(speed: number): void {
    if (!this.ctx || !this.rollGain || !this.rollFilter) return;
    const t = this.ctx.currentTime;
    const norm = Math.min(1, speed / 7);
    this.rollGain.gain.cancelScheduledValues(t);
    this.rollGain.gain.linearRampToValueAtTime(norm * 0.18, t + 0.08);
    this.rollFilter.frequency.cancelScheduledValues(t);
    this.rollFilter.frequency.linearRampToValueAtTime(450 + norm * 1100, t + 0.12);
  }

  // Short low thud whose loudness scales with impact magnitude.
  playImpact(magnitude: number): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const norm = Math.min(1, magnitude / 200);
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220 + norm * 220;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0, t);
    gain.gain.linearRampToValueAtTime(0.35 * (0.4 + norm * 0.6), t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
    src.stop(t + 0.22);
  }

  // Bell-like chime for collectibles.
  playCollect(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const fundamentals = [880, 1320]; // A5, E6 — perfect fifth
    for (let i = 0; i < fundamentals.length; i++) {
      const f = fundamentals[i];
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0, t);
      gain.gain.linearRampToValueAtTime(0.18 / (i + 1), t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(gain).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.75);
    }
  }

  // Punchy upward chirp for jump pads.
  playPad(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.15);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0, t);
    gain.gain.linearRampToValueAtTime(0.28, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  // Triumphant chord on goal entry.
  playWin(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [392, 523.25, 659.25, 783.99]; // G4, C5, E5, G5
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      const gain = ctx.createGain();
      const start = t + i * 0.06;
      gain.gain.setValueAtTime(0.0, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 1.2);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + 1.3);
    }
  }

  // Soft UI tick for menu interactions (currently unused but exposed).
  playUITick(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  // -------- internal voice setup --------

  private makeNoiseBuffer(seconds: number): AudioBuffer {
    if (!this.ctx) throw new Error('AudioContext not ready');
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private startRollingVoice(): void {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    this.rollFilter = this.ctx.createBiquadFilter();
    this.rollFilter.type = 'bandpass';
    this.rollFilter.frequency.value = 600;
    this.rollFilter.Q.value = 1.4;
    this.rollGain = this.ctx.createGain();
    this.rollGain.gain.value = 0.0;
    src.connect(this.rollFilter).connect(this.rollGain).connect(this.master);
    src.start();
  }

  private startAmbientPad(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0.04;
    this.ambientOutput = ctx.createGain();
    this.ambientOutput.gain.value = Number(this.ambientEnabled);
    this.ambientGain.connect(this.ambientOutput).connect(this.master);

    // Two low oscillators with slight detune to make a slow chorus pad.
    const root = 65.41;            // C2
    const fifth = 97.99;           // G2
    for (const f of [root, root * 1.005, fifth, fifth * 0.997]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.5;
      osc.connect(g).connect(this.ambientGain);
      osc.start();
    }
    // Subtle LFO shimmer on the master ambient gain.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(this.ambientGain.gain);
    lfo.start();
  }
}
