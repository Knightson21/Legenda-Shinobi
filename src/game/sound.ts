// Offline Web Audio API Sound Effects Synthesizer (zero external audio files)

class ShinobiSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('legenda_shinobi_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage errors
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('legenda_shinobi_muted', String(this.muted));
    } catch {
      // ignore
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.12,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(540, 380, 0.06, 'triangle', 0.07);
  }

  public playSlash() {
    this.playTone(680, 140, 0.14, 'sawtooth', 0.11);
    this.playTone(320, 90, 0.12, 'triangle', 0.09, 0.03);
  }

  public playJutsu(element: string) {
    switch (element) {
      case 'api':
        this.playTone(220, 85, 0.34, 'sawtooth', 0.13);
        this.playTone(460, 160, 0.24, 'square', 0.07, 0.05);
        break;
      case 'petir':
        this.playTone(1100, 260, 0.18, 'sawtooth', 0.11);
        this.playTone(900, 140, 0.16, 'square', 0.09, 0.08);
        break;
      case 'air':
        this.playTone(320, 560, 0.22, 'sine', 0.11);
        this.playTone(560, 220, 0.24, 'triangle', 0.09, 0.1);
        break;
      case 'angin':
        this.playTone(740, 320, 0.26, 'sine', 0.1);
        this.playTone(980, 440, 0.18, 'triangle', 0.07, 0.06);
        break;
      case 'tanah':
        this.playTone(140, 55, 0.32, 'sawtooth', 0.15);
        this.playTone(190, 70, 0.24, 'square', 0.09, 0.04);
        break;
      default:
        this.playTone(480, 240, 0.22, 'triangle', 0.11);
        this.playTone(640, 320, 0.18, 'sine', 0.08, 0.06);
        break;
    }
  }

  public playCrit() {
    this.playTone(880, 220, 0.18, 'sawtooth', 0.14);
    this.playTone(1240, 480, 0.2, 'square', 0.1, 0.05);
  }

  public playHeal() {
    this.playTone(440, 660, 0.18, 'sine', 0.1);
    this.playTone(660, 880, 0.22, 'sine', 0.1, 0.1);
  }

  public playDodge() {
    this.playTone(620, 920, 0.12, 'sine', 0.07);
  }

  public playCoin() {
    this.playTone(987, 1318, 0.12, 'triangle', 0.09);
    this.playTone(1318, 1568, 0.16, 'triangle', 0.08, 0.08);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.24, 'triangle', 0.1, idx * 0.11);
    });
  }

  public playDefeat() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.26, 'sawtooth', 0.08, idx * 0.14);
    });
  }

  public playLevelUp() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.22, 'triangle', 0.11, idx * 0.08);
    });
  }
}

export const soundFx = new ShinobiSoundEngine();
