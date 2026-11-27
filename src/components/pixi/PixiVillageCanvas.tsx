import React, { useEffect, useRef } from 'react';
import { Container, Graphics } from 'pixi.js';
import { useVfx } from '../vfx/VfxContext';
import { createManagedPixiApp } from './pixiThemes';

interface SakuraPetal {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  scale: number;
}

interface LanternMote {
  gfx: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
  radius: number;
}

interface WindStreak {
  gfx: Graphics;
  x: number;
  y: number;
  speed: number;
  length: number;
  alpha: number;
}

/**
 * PixiJS v8 WebGL Ambient Stage for Desa Daun Merah (VillageHub).
 * Renders drifting sakura petals, warm additive lantern fireflies, and subtle
 * high-altitude wind streaks over the 16:9 village panorama without blocking clicks.
 */
export const PixiVillageCanvas: React.FC<{ className?: string }> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { effectiveQuality, prefersReducedMotion } = useVfx();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || effectiveQuality === 'nonaktif' || prefersReducedMotion) {
      return;
    }

    const density = effectiveQuality === 'ringan' ? 0.45 : 1;

    return createManagedPixiApp(el, (app) => {
      const stage = app.stage;
      const windLayer = new Container();
      const petalLayer = new Container();
      const emberLayer = new Container();
      stage.addChild(windLayer, petalLayer, emberLayer);

      const getW = () => Math.max(100, app.renderer.width);
      const getH = () => Math.max(100, app.renderer.height);

      // 1. Subtle wind ribbons
      const windCount = Math.max(2, Math.round(5 * density));
      const winds: WindStreak[] = [];
      for (let i = 0; i < windCount; i++) {
        const g = new Graphics();
        const len = 70 + Math.random() * 110;
        g.moveTo(0, 0)
          .quadraticCurveTo(len * 0.5, -6, len, 0)
          .stroke({ width: 1.5, color: 0xe2e8f0, alpha: 0.22 });
        g.x = Math.random() * getW();
        g.y = 24 + Math.random() * (getH() * 0.65);
        windLayer.addChild(g);
        winds.push({
          gfx: g,
          x: g.x,
          y: g.y,
          speed: 1.4 + Math.random() * 1.4,
          length: len,
          alpha: 0.14 + Math.random() * 0.16,
        });
      }

      // 2. Drifting Sakura Petals
      const petalCount = Math.max(10, Math.round(28 * density));
      const petalColors = [0xfda4af, 0xfecdd3, 0xfb7185, 0xffe4e6];
      const petals: SakuraPetal[] = [];
      for (let i = 0; i < petalCount; i++) {
        const g = new Graphics();
        const col = petalColors[i % petalColors.length];
        g.moveTo(0, -6)
          .bezierCurveTo(5, -4, 6, 3, 0, 7)
          .bezierCurveTo(-6, 3, -5, -4, 0, -6)
          .fill({ color: col, alpha: 0.88 });
        g.x = Math.random() * getW();
        g.y = Math.random() * getH();
        const scale = 0.55 + Math.random() * 0.8;
        g.scale.set(scale);
        petalLayer.addChild(g);
        petals.push({
          gfx: g,
          x: g.x,
          y: g.y,
          vx: 0.55 + Math.random() * 0.85,
          vy: 0.45 + Math.random() * 0.75,
          rotSpeed: (Math.random() - 0.5) * 0.055,
          swayAmp: 0.35 + Math.random() * 0.65,
          swayFreq: 0.015 + Math.random() * 0.02,
          phase: Math.random() * Math.PI * 2,
          scale,
        });
      }

      // 3. Warm Lantern Embers & Chakra Fireflies (Additive Glow)
      const moteCount = Math.max(10, Math.round(24 * density));
      const motes: LanternMote[] = [];
      for (let i = 0; i < moteCount; i++) {
        const g = new Graphics();
        const radius = 2 + Math.random() * 3.2;
        const isWarm = i % 4 !== 0;
        const outerCol = isWarm ? 0xf59e0b : 0x38bdf8;
        const coreCol = isWarm ? 0xfef08a : 0xe0f2fe;
        g.circle(0, 0, radius * 2.8).fill({ color: outerCol, alpha: 0.16 });
        g.circle(0, 0, radius * 1.4).fill({ color: outerCol, alpha: 0.42 });
        g.circle(0, 0, radius * 0.65).fill({ color: coreCol, alpha: 0.95 });
        g.blendMode = 'add';
        g.x = Math.random() * getW();
        g.y = getH() * (0.28 + Math.random() * 0.72);
        emberLayer.addChild(g);
        motes.push({
          gfx: g,
          x: g.x,
          y: g.y,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -(0.22 + Math.random() * 0.48),
          phase: Math.random() * Math.PI * 2,
          baseAlpha: 0.42 + Math.random() * 0.48,
          radius,
        });
      }

      let elapsed = 0;
      const tick = (ticker: { deltaTime: number }) => {
        const dt = Math.min(2.5, ticker.deltaTime || 1);
        elapsed += dt;
        const w = getW();
        const h = getH();

        for (const ws of winds) {
          ws.x += ws.speed * dt * 2.1;
          if (ws.x > w + 40) {
            ws.x = -ws.length - 30;
            ws.y = 20 + Math.random() * (h * 0.65);
          }
          ws.gfx.x = ws.x;
          ws.gfx.y = ws.y + Math.sin(elapsed * 0.03 + ws.y) * 3;
          ws.gfx.alpha = ws.alpha * (0.65 + 0.35 * Math.sin(elapsed * 0.04 + ws.x * 0.01));
        }

        for (const p of petals) {
          p.phase += p.swayFreq * dt;
          p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dt;
          p.y += (p.vy + Math.cos(p.phase * 0.8) * 0.22) * dt;
          p.gfx.rotation += p.rotSpeed * dt;
          p.gfx.scale.x = p.scale * (0.45 + 0.55 * Math.abs(Math.cos(p.phase * 1.4)));
          if (p.x > w + 24 || p.y > h + 24) {
            if (Math.random() < 0.6) {
              p.x = Math.random() * w;
              p.y = -18;
            } else {
              p.x = -18;
              p.y = Math.random() * (h * 0.7);
            }
          }
          p.gfx.x = p.x;
          p.gfx.y = p.y;
        }

        for (const m of motes) {
          m.phase += 0.04 * dt;
          m.x += (m.vx + Math.sin(m.phase) * 0.25) * dt;
          m.y += m.vy * dt;
          if (m.y < -16) {
            m.y = h + 12;
            m.x = Math.random() * w;
          }
          if (m.x < -16) m.x = w + 12;
          if (m.x > w + 16) m.x = -12;
          m.gfx.x = m.x;
          m.gfx.y = m.y;
          m.gfx.alpha = m.baseAlpha * (0.45 + 0.55 * Math.sin(m.phase * 1.7));
        }
      };

      app.ticker.add(tick);
      return () => {
        app.ticker.remove(tick);
      };
    });
  }, [effectiveQuality, prefersReducedMotion]);

  if (effectiveQuality === 'nonaktif' || prefersReducedMotion) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    />
  );
};
