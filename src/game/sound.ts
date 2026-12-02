// Hybrid Ninja Saga Authentic MP3 + Offline Web Audio API Sound Engine
import {
  CRIT_SOUND_POOL,
  ELEMENT_SOUND_POOLS,
  NINJA_SAGA_SKILL_MP3,
  SKILL_ID_SOUND_MAP,
  SLASH_SOUND_POOL,
  type NinjaSagaSfxKey,
} from './ninjaSagaSkillSounds';

class ShinobiSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private audioCache = new Map<string, HTMLAudioElement[]>();
  private poolIdx = new Map<string, number>();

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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Plays an authentic uploaded Ninja Saga MP3 skill sound clip using a lightweight
   * overlapping HTMLAudioElement pool so fast multi-hit combos never clip or stutter.
   */
  public playSkillClip(key: NinjaSagaSfxKey, volume = 0.65, delayMs = 0, playbackRate = 1) {
    if (this.muted || typeof window === 'undefined' || typeof Audio === 'undefined') return;
    const url = NINJA_SAGA_SKILL_MP3[key];
    if (!url) return;

    const trigger = () => {
      if (this.muted) return;
      let pool = this.audioCache.get(url);
      if (!pool) {
        pool = [];
        this.audioCache.set(url, pool);
      }

      // Reuse an idle audio node or spawn up to 4 concurrent voices per clip
      let el = pool.find((a) => a.paused || a.ended);
      if (!el) {
        if (pool.length < 4) {
          el = new Audio(url);
          el.preload = 'auto';
          pool.push(el);
        } else {
          el = pool[0];
        }
      }

      try {
        el.currentTime = 0;
        el.volume = Math.max(0, Math.min(1, volume));
        el.playbackRate = Math.max(0.65, Math.min(1.5, playbackRate));
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // Silently ignore autoplay block before first gesture
          });
        }
      } catch {
        // ignore audio errors
      }
    };

    if (delayMs > 0) {
      window.setTimeout(trigger, delayMs);
    } else {
      trigger();
    }
  }

  private nextFromPool(poolKey: string, items: NinjaSagaSfxKey[]): NinjaSagaSfxKey {
    const idx = this.poolIdx.get(poolKey) ?? 0;
    this.poolIdx.set(poolKey, (idx + 1) % items.length);
    return items[idx % items.length];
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
    this.playTone(540, 380, 0.055, 'triangle', 0.065);
  }

  public playSlash() {
    const key = this.nextFromPool('slash', SLASH_SOUND_POOL);
    this.playSkillClip(key, 0.62);
  }

  /**
   * Plays the authentic Ninja Saga MP3 skill sequence for a jutsu.
   * When `skillId` is supplied, uses its exact multi-stage signature recipe;
   * otherwise cycles cleanly through the element/category MP3 pool.
   */
  public playJutsu(element: string, skillId?: string) {
    if (skillId && SKILL_ID_SOUND_MAP[skillId]) {
      for (const step of SKILL_ID_SOUND_MAP[skillId]) {
        this.playSkillClip(
          step.key,
          step.volume ?? 0.68,
          step.delayMs ?? 0,
          step.playbackRate ?? 1
        );
      }
      return;
    }

    const pool = ELEMENT_SOUND_POOLS[element] ?? ELEMENT_SOUND_POOLS.taijutsu;
    const key = this.nextFromPool(`el_${element}`, pool);
    this.playSkillClip(key, 0.68);
  }

  public playSprintDash() {
    this.playSkillClip('windGale', 0.34, 0, 1.24);
  }

  public playBackhop() {
    this.playSkillClip('windGale', 0.28, 0, 1.32);
  }

  public playStun() {
    this.playSkillClip('sealSnap', 0.64);
    this.playSkillClip('shrineBell', 0.48, 80);
  }

  public playCrit() {
    const key = this.nextFromPool('crit', CRIT_SOUND_POOL);
    this.playSkillClip(key, 0.74);
  }

  public playHeal() {
    this.playSkillClip('shrineBell', 0.56);
    this.playSkillClip('auraSurge', 0.52, 90);
  }

  public playDodge() {
    this.playSkillClip('windGale', 0.45);
  }

  public playCoin() {
    this.playTone(987, 1318, 0.11, 'triangle', 0.09);
    this.playTone(1318, 1568, 0.15, 'triangle', 0.08, 0.08);
  }

  public playVictory() {
    this.playSkillClip('fanfare', 0.72);
  }

  public playDefeat() {
    this.playSkillClip('subBassBoom', 0.55);
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.96, 0.24, 'sawtooth', 0.07, idx * 0.14);
    });
  }

  public playLevelUp() {
    this.playSkillClip('fanfare', 0.66);
  }

  /** Menacing beast/chakra roar when a boss monster telegraphs a heavy organ attack */
  public playTelegraphCharge() {
    this.playSkillClip('beastRoar', 0.68);
  }

  /** Sharp steel clash + explosive shockwave when breaking a charging organ interrupts a telegraph */
  public playTelegraphInterrupt() {
    this.playSkillClip('swordClang', 0.72);
    this.playSkillClip('groundSlam', 0.68, 90);
  }
}

export const soundFx = new ShinobiSoundEngine();
