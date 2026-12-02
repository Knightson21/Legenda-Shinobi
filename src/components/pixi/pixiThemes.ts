import { Application } from 'pixi.js';
import type { ElementType, JutsuCategory } from '../../game/types';

export interface PixiElementPalette {
  primary: number;
  secondary: number;
  glow: number;
  core: number;
  hexPrimary: string;
  hexGlow: string;
}

export const PIXI_ELEMENT_PALETTES: Record<
  ElementType | JutsuCategory | 'heal' | 'slash',
  PixiElementPalette
> = {
  api: {
    primary: 0xf97316,
    secondary: 0xdc2626,
    glow: 0xfde047,
    core: 0xffffff,
    hexPrimary: '#F97316',
    hexGlow: '#FDE047',
  },
  air: {
    primary: 0x0ea5e9,
    secondary: 0x0284c7,
    glow: 0x7dd3fc,
    core: 0xffffff,
    hexPrimary: '#0EA5E9',
    hexGlow: '#7DD3FC',
  },
  petir: {
    primary: 0xfacc15,
    secondary: 0x38bdf8,
    glow: 0xfef08a,
    core: 0xffffff,
    hexPrimary: '#FACC15',
    hexGlow: '#FEF08A',
  },
  angin: {
    primary: 0x10b981,
    secondary: 0x14b8a6,
    glow: 0x5eead4,
    core: 0xffffff,
    hexPrimary: '#10B981',
    hexGlow: '#5EEAD4',
  },
  tanah: {
    primary: 0xd97706,
    secondary: 0x92400e,
    glow: 0xfde68a,
    core: 0xfffbeb,
    hexPrimary: '#D97706',
    hexGlow: '#FDE68A',
  },
  bloodline: {
    primary: 0xdc2626,
    secondary: 0x7e22ce,
    glow: 0xfca5a5,
    core: 0xffffff,
    hexPrimary: '#DC2626',
    hexGlow: '#FCA5A5',
  },
  taijutsu: {
    primary: 0xf59e0b,
    secondary: 0xea580c,
    glow: 0xfef08a,
    core: 0xffffff,
    hexPrimary: '#F59E0B',
    hexGlow: '#FEF08A',
  },
  genjutsu: {
    primary: 0x9333ea,
    secondary: 0xdc2626,
    glow: 0xe879f9,
    core: 0xfdf4ff,
    hexPrimary: '#9333EA',
    hexGlow: '#E879F9',
  },
  heal: {
    primary: 0x22c55e,
    secondary: 0x10b981,
    glow: 0x86efac,
    core: 0xf0fdf4,
    hexPrimary: '#22C55E',
    hexGlow: '#86EFAC',
  },
  slash: {
    primary: 0x38bdf8,
    secondary: 0xe2e8f0,
    glow: 0xbae6fd,
    core: 0xffffff,
    hexPrimary: '#38BDF8',
    hexGlow: '#BAE6FD',
  },
};

export function hexStringToNumber(hex?: string, fallback = 0x38bdf8): number {
  if (!hex) return fallback;
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return parseInt(clean, 16);
}

/**
 * Safely mounts a PixiJS v8 Application inside a container element with full
 * React 19 StrictMode cancellation guards and deterministic WebGL cleanup.
 */
export function createManagedPixiApp(
  container: HTMLElement,
  onReady: (app: Application) => (() => void) | void,
  options?: { maxResolution?: number }
): () => void {
  let cancelled = false;
  let initialized = false;
  let app: Application | null = null;
  let cleanupScene: (() => void) | void;
  let resizeObserver: ResizeObserver | null = null;

  const init = async () => {
    const instance = new Application();
    try {
      const width = Math.max(16, container.clientWidth || 320);
      const height = Math.max(16, container.clientHeight || 240);
      const dpr = Math.min(window.devicePixelRatio || 1, options?.maxResolution ?? 2);

      await instance.init({
        width,
        height,
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: dpr,
        preference: 'webgl',
        powerPreference: 'high-performance',
      });

      if (cancelled) {
        instance.destroy(true, { children: true, texture: true });
        return;
      }

      app = instance;
      initialized = true;

      const canvas = instance.canvas;
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.display = 'block';
      container.appendChild(canvas);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver((entries) => {
          if (cancelled || !app) return;
          const entry = entries[0];
          if (!entry) return;
          const w = Math.max(16, Math.round(entry.contentRect.width));
          const h = Math.max(16, Math.round(entry.contentRect.height));
          if (w !== app.renderer.width || h !== app.renderer.height) {
            app.renderer.resize(w, h);
          }
        });
        resizeObserver.observe(container);
      }

      cleanupScene = onReady(instance);
    } catch {
      // Gracefully degrade if WebGL context cannot be created in headless/restricted GPU envs
      if (!cancelled) {
        try {
          instance.destroy(true, { children: true, texture: true });
        } catch {
          // ignore cleanup failure on partial init
        }
      }
    }
  };

  void init();

  return () => {
    cancelled = true;
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (cleanupScene) {
      try {
        cleanupScene();
      } catch {
        // ignore scene cleanup error
      }
      cleanupScene = undefined;
    }
    if (app && initialized) {
      try {
        const canvas = app.canvas;
        if (canvas && canvas.parentNode === container) {
          container.removeChild(canvas);
        }
        app.destroy(true, { children: true, texture: true });
      } catch {
        // ignore destroy race
      }
      app = null;
    }
  };
}
