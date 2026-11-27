import React, { useEffect, useRef } from 'react';
import { Container, Graphics } from 'pixi.js';
import type { ElementType } from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import {
  createManagedPixiApp,
  hexStringToNumber,
  PIXI_ELEMENT_PALETTES,
} from './pixiThemes';

interface AuraMote {
  gfx: Graphics;
  angle: number;
  radiusX: number;
  height: number;
  speedY: number;
  orbitSpeed: number;
  phase: number;
  baseAlpha: number;
}

export interface PixiCharacterAuraCanvasProps {
  element?: ElementType;
  bloodlineColor?: string;
  intensity?: 'halus' | 'sedang' | 'kuat';
  className?: string;
}

/**
 * PixiJS v8 WebGL Elemental Character Aura Stage.
 * Renders a pulsing ground chakra seal ring + rising additive elemental
 * motes/sparks behind transparent Full-Body Anime Rigs in CharacterCreate,
 * ProfileModal, and RigStudioPanel.
 */
export const PixiCharacterAuraCanvas: React.FC<PixiCharacterAuraCanvasProps> = ({
  element = 'angin',
  bloodlineColor,
  intensity = 'sedang',
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { effectiveQuality, prefersReducedMotion } = useVfx();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || effectiveQuality === 'nonaktif' || prefersReducedMotion) {
      return;
    }

    const pal = PIXI_ELEMENT_PALETTES[element];
    const accentHex = bloodlineColor ? hexStringToNumber(bloodlineColor, pal.primary) : pal.primary;
    const density =
      (effectiveQuality === 'ringan' ? 0.5 : 1) *
      (intensity === 'kuat' ? 1.25 : intensity === 'halus' ? 0.65 : 1);

    return createManagedPixiApp(el, (app) => {
      const ringLayer = new Container();
      const particleLayer = new Container();
      app.stage.addChild(ringLayer, particleLayer);

      const glowAura = new Graphics();
      glowAura.blendMode = 'add';
      ringLayer.addChild(glowAura);

      const sealRing = new Graphics();
      ringLayer.addChild(sealRing);

      const moteCount = Math.max(10, Math.round(24 * density));
      const motes: AuraMote[] = [];

      for (let i = 0; i < moteCount; i++) {
        const g = new Graphics();
        const r = 1.8 + Math.random() * 3.0;
        const useAccent = i % 3 === 0;
        const c1 = useAccent ? accentHex : pal.primary;
        const c2 = pal.glow;

        if (element === 'petir' && i % 2 === 0) {
          g.moveTo(-4, -5).lineTo(2, -1).lineTo(-2, 1).lineTo(4, 6).stroke({
            width: 1.8,
            color: pal.glow,
            alpha: 0.9,
          });
        } else if (element === 'angin' && i % 3 === 0) {
          g.moveTo(-5, 0)
            .quadraticCurveTo(0, -3.5, 6, 0)
            .quadraticCurveTo(0, 3.5, -5, 0)
            .fill({ color: c2, alpha: 0.8 });
        } else {
          g.circle(0, 0, r * 2.5).fill({ color: c1, alpha: 0.18 });
          g.circle(0, 0, r * 1.25).fill({ color: c1, alpha: 0.55 });
          g.circle(0, 0, r * 0.55).fill({ color: pal.core, alpha: 0.95 });
        }

        g.blendMode = 'add';
        particleLayer.addChild(g);

        motes.push({
          gfx: g,
          angle: Math.random() * Math.PI * 2,
          radiusX: 0.12 + Math.random() * 0.3,
          height: Math.random(),
          speedY: 0.004 + Math.random() * 0.007,
          orbitSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.012 + Math.random() * 0.022),
          phase: Math.random() * Math.PI * 2,
          baseAlpha: 0.45 + Math.random() * 0.5,
        });
      }

      let t = 0;
      const tick = (ticker: { deltaTime: number }) => {
        const dt = Math.min(2.5, ticker.deltaTime || 1);
        t += 0.03 * dt;

        const w = app.renderer.width;
        const h = app.renderer.height;
        const cx = w * 0.5;
        const groundY = h * 0.84;
        const rx = Math.min(w * 0.36, 118);
        const ry = Math.max(12, rx * 0.22);

        // Redraw soft radial ground aura & orbiting chakra ring
        glowAura.clear();
        const pulse = 0.88 + 0.12 * Math.sin(t * 2.2);
        glowAura
          .ellipse(cx, groundY, rx * 1.15 * pulse, ry * 1.45 * pulse)
          .fill({ color: accentHex, alpha: 0.14 })
          .ellipse(cx, h * 0.5, rx * 0.95 * pulse, h * 0.32 * pulse)
          .fill({ color: pal.primary, alpha: 0.07 });

        sealRing.clear();
        sealRing
          .ellipse(cx, groundY, rx, ry)
          .stroke({ width: 2, color: accentHex, alpha: 0.52 })
          .ellipse(cx, groundY, rx * 0.72, ry * 0.72)
          .stroke({ width: 1.2, color: pal.glow, alpha: 0.45 });

        // 4 orbiting rune nodes along ground ellipse
        for (let k = 0; k < 4; k++) {
          const ang = t * 0.9 + (k * Math.PI) / 2;
          const nx = cx + Math.cos(ang) * rx;
          const ny = groundY + Math.sin(ang) * ry;
          sealRing.circle(nx, ny, 3.2).fill({ color: pal.glow, alpha: 0.85 });
        }

        // Update rising swirling elemental particles
        for (const m of motes) {
          m.height += m.speedY * dt;
          m.angle += m.orbitSpeed * dt;
          if (m.height > 1) {
            m.height = 0;
            m.angle = Math.random() * Math.PI * 2;
          }
          const spread = w * m.radiusX * (0.7 + 0.45 * (1 - m.height));
          m.gfx.x = cx + Math.cos(m.angle) * spread;
          m.gfx.y = groundY - m.height * (h * 0.72);
          m.gfx.rotation += 0.04 * dt;

          // Fade in at bottom, fade out at top
          const env = Math.sin(m.height * Math.PI);
          m.gfx.alpha = m.baseAlpha * env * (0.7 + 0.3 * Math.sin(t * 3 + m.phase));
        }
      };

      app.ticker.add(tick);
      return () => {
        app.ticker.remove(tick);
      };
    });
  }, [element, bloodlineColor, intensity, effectiveQuality, prefersReducedMotion]);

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
