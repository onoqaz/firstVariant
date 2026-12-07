export interface LoopAudioParams {
  enabled: boolean;
  starterActive: boolean;
  starterRpm: number;
  engineRunning: boolean;
  fanRunning: boolean;
}

export class CarSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private starterOsc: OscillatorNode | null = null;
  private starterGain: GainNode | null = null;
  private fanSource: AudioBufferSourceNode | null = null;
  private fanGain: GainNode | null = null;
  private loopInitialized = false;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return null;
        this.ctx = new Ctx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.25;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.loopInitialized && this.masterGain) {
        this.initLoopNodes(this.ctx, this.masterGain);
        this.loopInitialized = true;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private initLoopNodes(ctx: AudioContext, master: GainNode): void {
    // Engine idle rumble (sawtooth -> lowpass filter)
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 180;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 54;
    this.engineOsc.connect(engFilter);
    engFilter.connect(this.engineGain);
    this.engineGain.connect(master);
    this.engineOsc.start();

    // Starter cranking rhythm
    const stFilter = ctx.createBiquadFilter();
    stFilter.type = 'bandpass';
    stFilter.frequency.value = 210;
    this.starterGain = ctx.createGain();
    this.starterGain.gain.value = 0;
    this.starterOsc = ctx.createOscillator();
    this.starterOsc.type = 'triangle';
    this.starterOsc.frequency.value = 68;
    this.starterOsc.connect(stFilter);
    stFilter.connect(this.starterGain);
    this.starterGain.connect(master);
    this.starterOsc.start();

    // Radiator fan air noise
    const bufSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const fanFilter = ctx.createBiquadFilter();
    fanFilter.type = 'bandpass';
    fanFilter.frequency.value = 460;
    fanFilter.Q.value = 1.4;
    this.fanGain = ctx.createGain();
    this.fanGain.gain.value = 0;
    this.fanSource = ctx.createBufferSource();
    this.fanSource.buffer = buffer;
    this.fanSource.loop = true;
    this.fanSource.connect(fanFilter);
    fanFilter.connect(this.fanGain);
    this.fanGain.connect(master);
    this.fanSource.start();
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next && this.ctx) {
      this.silenceAll();
    } else if (next) {
      this.ensureContext();
    }
  }

  private silenceAll(): void {
    try {
      const now = this.ctx?.currentTime ?? 0;
      if (this.engineGain) this.engineGain.gain.setTargetAtTime(0, now, 0.04);
      if (this.starterGain) this.starterGain.gain.setTargetAtTime(0, now, 0.04);
      if (this.fanGain) this.fanGain.gain.setTargetAtTime(0, now, 0.04);
    } catch {
      // ignore audio teardown errors
    }
  }

  public updateLoop(params: LoopAudioParams): void {
    this.enabled = params.enabled;
    if (!params.enabled) {
      this.silenceAll();
      return;
    }
    // Only update loop if context is already created or running (unlock occurs on user click)
    if (!this.ctx || !this.loopInitialized) return;
    try {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      const now = this.ctx.currentTime;

      if (params.engineRunning) {
        this.engineOsc?.frequency.setTargetAtTime(56, now, 0.06);
        this.engineGain?.gain.setTargetAtTime(0.32, now, 0.08);
      } else {
        this.engineGain?.gain.setTargetAtTime(0, now, 0.06);
      }

      if (params.starterActive && !params.engineRunning) {
        const rpmFactor = Math.max(0.25, Math.min(1.2, params.starterRpm / 220));
        const cadenceHz = 2.2 + rpmFactor * 4.2;
        const pulse = 0.5 + 0.5 * Math.sin(now * Math.PI * 2 * cadenceHz);
        this.starterOsc?.frequency.setTargetAtTime(42 + rpmFactor * 46 + pulse * 18, now, 0.03);
        this.starterGain?.gain.setTargetAtTime(0.14 + pulse * 0.24, now, 0.03);
      } else {
        this.starterGain?.gain.setTargetAtTime(0, now, 0.05);
      }

      this.fanGain?.gain.setTargetAtTime(params.fanRunning ? 0.16 : 0, now, 0.12);
    } catch {
      // ignore
    }
  }

  public playRelayClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.03);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // ignore
    }
  }

  public playProbeBeep(high = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(high ? 2450 : 1850, now);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      // ignore
    }
  }

  public playFuelPumpPrime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(285, now + 0.15);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.95);
    } catch {
      // ignore
    }
  }

  public playDisasterPop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);
      gain.gain.setValueAtTime(0.55, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // ignore
    }
  }

  public dispose(): void {
    this.silenceAll();
    try {
      this.engineOsc?.stop();
      this.starterOsc?.stop();
      this.fanSource?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.loopInitialized = false;
  }
}
