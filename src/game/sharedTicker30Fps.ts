/**
 * ============================================================================
 * SHARED GLOBAL 30 FPS FIXED-TIMESTEP SPRITE ENGINE TICKER
 * ============================================================================
 * Drives all active 2D 3/4 character sprites (Studio, Pose Gallery, Battle) from
 * a single deterministic 30 FPS fixed-timestep accumulator (33.333ms per tick).
 * - Guarantees identical animation cadence across 60Hz, 120Hz, and 144Hz monitors
 * - Caps catch-up steps at 2 per browser frame to prevent spiral-of-death spikes
 * - Automatically pauses its rAF loop when 0 subscribers are active
 */

export const SPRITE_ENGINE_FPS = 30 as const;
export const SPRITE_ENGINE_STEP_MS = 1000 / SPRITE_ENGINE_FPS; // 33.3333ms
export const SPRITE_ENGINE_STEP_SEC = 1 / SPRITE_ENGINE_FPS; // 0.033333s
const MAX_CATCHUP_STEPS = 2;

export interface SharedTick30FpsPayload {
  /** Fixed simulation delta time in milliseconds (always 33.333ms) */
  dtMs: number;
  /** Fixed simulation delta time in seconds (always 1/30s) */
  dtSec: number;
  /** Monotonically increasing 30 FPS global tick index */
  tickIndex: number;
  /** Monotonic simulation clock in seconds */
  clockSec: number;
}

export type SharedTick30FpsListener = (payload: SharedTick30FpsPayload) => void;

class SharedTicker30FpsEngine {
  private listeners = new Set<SharedTick30FpsListener>();
  private rafId: number | null = null;
  private lastTs = 0;
  private accumMs = 0;
  private tickIndex = 0;

  public subscribe(listener: SharedTick30FpsListener): () => void {
    this.listeners.add(listener);
    if (this.rafId === null && typeof window !== 'undefined') {
      this.start();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  }

  public getSubscriberCount(): number {
    return this.listeners.size;
  }

  private start(): void {
    this.lastTs = performance.now();
    this.accumMs = 0;
    const loop = (now: number) => {
      if (this.listeners.size === 0) {
        this.rafId = null;
        return;
      }

      const rawDt = Math.min(100, Math.max(0, now - this.lastTs));
      this.lastTs = now;
      this.accumMs += rawDt;

      let steps = 0;
      while (this.accumMs >= SPRITE_ENGINE_STEP_MS && steps < MAX_CATCHUP_STEPS) {
        this.accumMs -= SPRITE_ENGINE_STEP_MS;
        this.tickIndex += 1;
        steps += 1;

        const payload: SharedTick30FpsPayload = {
          dtMs: SPRITE_ENGINE_STEP_MS,
          dtSec: SPRITE_ENGINE_STEP_SEC,
          tickIndex: this.tickIndex,
          clockSec: this.tickIndex * SPRITE_ENGINE_STEP_SEC,
        };

        // Snapshot iteration so a listener unsubscribing mid-tick stays safe
        this.listeners.forEach((cb) => cb(payload));
      }

      // Prevent excess backlog buildup after background tab switches
      if (this.accumMs > SPRITE_ENGINE_STEP_MS * MAX_CATCHUP_STEPS) {
        this.accumMs = 0;
      }

      this.rafId = window.requestAnimationFrame(loop);
    };

    this.rafId = window.requestAnimationFrame(loop);
  }

  private stop(): void {
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
    }
    this.rafId = null;
    this.accumMs = 0;
  }
}

export const sharedTicker30Fps = new SharedTicker30FpsEngine();
