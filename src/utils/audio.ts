import { AUDIO_SAFE_MAX, AUDIO_SAFE_MIN } from './physics';

class AcousticAudioEngine {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private toneActive = false;

  private bellInterval: number | null = null;
  private bellPressure = 1.0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isSafeToneRange(freq: number): boolean {
    return freq >= AUDIO_SAFE_MIN && freq <= AUDIO_SAFE_MAX;
  }

  public startTone(frequency: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopTone();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const clampedFreq = Math.max(AUDIO_SAFE_MIN, Math.min(AUDIO_SAFE_MAX, frequency));
    osc.frequency.setValueAtTime(clampedFreq, ctx.currentTime);

    const targetGain = this.isSafeToneRange(frequency) ? this.safeGainForFreq(clampedFreq) : 0;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, targetGain), ctx.currentTime + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();

    this.osc = osc;
    this.gain = gain;
    this.toneActive = true;
  }

  public updateToneFrequency(frequency: number): void {
    if (!this.toneActive || !this.ctx || !this.osc || !this.gain) return;
    const now = this.ctx.currentTime;
    if (this.isSafeToneRange(frequency)) {
      this.osc.frequency.setTargetAtTime(frequency, now, 0.025);
      this.gain.gain.setTargetAtTime(this.safeGainForFreq(frequency), now, 0.03);
    } else {
      this.gain.gain.setTargetAtTime(0.0001, now, 0.03);
    }
  }

  public stopTone(): void {
    if (this.ctx && this.gain && this.osc) {
      const now = this.ctx.currentTime;
      try {
        this.gain.gain.cancelScheduledValues(now);
        this.gain.gain.setTargetAtTime(0.0001, now, 0.02);
        const oscRef = this.osc;
        window.setTimeout(() => {
          try {
            oscRef.stop();
            oscRef.disconnect();
          } catch {
            // already stopped
          }
        }, 70);
      } catch {
        // ignore audio node cleanup errors
      }
    }
    this.osc = null;
    this.gain = null;
    this.toneActive = false;
  }

  /**
   * Equal-loudness gentle attenuation so higher frequencies (2-8 kHz) never sound harsh.
   */
  private safeGainForFreq(freq: number): number {
    if (freq > 3500) return 0.055;
    if (freq > 1500) return 0.085;
    return 0.12;
  }

  // --- Module 3 Electric Bell Jar Ringing Synth ---

  public startBellRinging(pressureAtm: number): void {
    this.bellPressure = pressureAtm;
    this.ensureContext();
    if (this.bellInterval !== null) return;

    this.triggerBellStrike();
    this.bellInterval = window.setInterval(() => {
      this.triggerBellStrike();
    }, 240);
  }

  public updateBellPressure(pressureAtm: number): void {
    this.bellPressure = Math.max(0, Math.min(1, pressureAtm));
  }

  public stopBellRinging(): void {
    if (this.bellInterval !== null) {
      window.clearInterval(this.bellInterval);
      this.bellInterval = null;
    }
  }

  private triggerBellStrike(): void {
    if (!this.ctx || this.bellPressure <= 0.015) return;
    const now = this.ctx.currentTime;
    const vol = Math.pow(this.bellPressure, 1.35) * 0.09;
    if (vol < 0.001) return;

    // Two subtle metallic partials for a classic school electric bell chime
    const partials = [1480, 2960];
    partials.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const partialGain = idx === 0 ? vol : vol * 0.4;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(partialGain, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    });
  }

  public stopAll(): void {
    this.stopTone();
    this.stopBellRinging();
  }
}

export const acousticAudio = new AcousticAudioEngine();
