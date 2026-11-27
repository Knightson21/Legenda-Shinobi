import React, { useEffect, useRef } from 'react';
import { Container, Graphics, Rectangle, Sprite, Texture } from 'pixi.js';
import type { ElementType } from '../../game/types';
import { createManagedPixiApp, PIXI_ELEMENT_PALETTES } from './pixiThemes';

export interface PixiSpriteSheetPreviewProps {
  /** Data URL of the generated 1792x256 (7 x 256px) transparent PNG sprite sheet */
  sheetDataUrl: string | null;
  /** Currently inspected expression index (0..6) when paused */
  frameIndex: number;
  /** Whether PixiJS cycles automatically through all 7 expression frames */
  autoPlay: boolean;
  /** Playback speed in frames per second */
  fps: number;
  /** Elemental glow aura rendered behind the WebGL Sprite */
  element: ElementType;
  /** Enable additive WebGL elemental particles around the sprite */
  showGlowAura: boolean;
  onFrameChange?: (idx: number) => void;
  className?: string;
}

/**
 * Live PixiJS v8 WebGL Sprite Sheet Player.
 * Loads the exported 1792x256 transparent PNG sprite sheet directly into a
 * PixiJS Texture source, slices it into 7 crisp 256x256 frame Textures, and
 * renders them on WebGL with GPU additive elemental particles.
 */
export const PixiSpriteSheetPreview: React.FC<PixiSpriteSheetPreviewProps> = ({
  sheetDataUrl,
  frameIndex,
  autoPlay,
  fps,
  element,
  showGlowAura,
  onFrameChange,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    frameIndex,
    autoPlay,
    fps,
    showGlowAura,
    onFrameChange,
  });
  stateRef.current = { frameIndex, autoPlay, fps, showGlowAura, onFrameChange };

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !sheetDataUrl) return;

    const pal = PIXI_ELEMENT_PALETTES[element];
    let cancelled = false;
    let imgCleanup: (() => void) | null = null;
    let pixiCleanup: (() => void) | null = null;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;

      pixiCleanup = createManagedPixiApp(el, (app) => {
        const bgLayer = new Container();
        const spriteLayer = new Container();
        const fgLayer = new Container();
        app.stage.addChild(bgLayer, spriteLayer, fgLayer);

        // Slice the 1792x256 canvas/image into 7 crisp 256x256 PixiJS Textures
        const baseTex = Texture.from(img);
        const frameW = Math.floor(img.width / 7) || 256;
        const frameH = img.height || 256;
        const frames: Texture[] = [];
        for (let i = 0; i < 7; i++) {
          frames.push(
            new Texture({
              source: baseTex.source,
              frame: new Rectangle(i * frameW, 0, frameW, frameH),
            })
          );
        }

        const sprite = new Sprite(frames[stateRef.current.frameIndex % 7] ?? frames[0]);
        sprite.anchor.set(0.5);
        spriteLayer.addChild(sprite);

        const glowDisc = new Graphics();
        glowDisc.blendMode = 'add';
        bgLayer.addChild(glowDisc);

        // Additive elemental sparkles around the WebGL Sprite
        const sparks: {
          g: Graphics;
          ang: number;
          dist: number;
          spd: number;
          phase: number;
        }[] = [];
        for (let i = 0; i < 18; i++) {
          const g = new Graphics();
          const r = 1.6 + Math.random() * 2.5;
          g.circle(0, 0, r * 2.4).fill({ color: pal.primary, alpha: 0.24 });
          g.circle(0, 0, r * 0.85).fill({ color: pal.glow, alpha: 0.92 });
          g.blendMode = 'add';
          fgLayer.addChild(g);
          sparks.push({
            g,
            ang: (i / 18) * Math.PI * 2,
            dist: 58 + Math.random() * 44,
            spd: (i % 2 === 0 ? 1 : -1) * (0.012 + Math.random() * 0.018),
            phase: Math.random() * Math.PI * 2,
          });
        }

        let t = 0;
        let accumMs = 0;
        let currentIdx = stateRef.current.frameIndex % 7;

        const tick = (ticker: { deltaMS: number; deltaTime: number }) => {
          const dt = Math.min(2.5, ticker.deltaTime || 1);
          const dms = Math.min(80, ticker.deltaMS || 16.67);
          t += 0.04 * dt;

          const w = app.renderer.width;
          const h = app.renderer.height;
          const cx = w * 0.5;
          const cy = h * 0.5;
          const fitScale = Math.min((w * 0.88) / frameW, (h * 0.88) / frameH);

          // Advance frame when autoPlay is enabled
          const st = stateRef.current;
          if (st.autoPlay) {
            accumMs += dms;
            const intervalMs = 1000 / Math.max(0.5, st.fps);
            if (accumMs >= intervalMs) {
              accumMs %= intervalMs;
              currentIdx = (currentIdx + 1) % 7;
              sprite.texture = frames[currentIdx];
              st.onFrameChange?.(currentIdx);
            }
          } else {
            const desired = ((st.frameIndex % 7) + 7) % 7;
            if (currentIdx !== desired) {
              currentIdx = desired;
              sprite.texture = frames[currentIdx];
            }
          }

          // Subtle breathing & dramatic micro-shake on Angry (2) / Shocked (3)
          const isIntense = currentIdx === 2 || currentIdx === 3;
          const jitterX = isIntense ? (Math.random() - 0.5) * 1.8 : 0;
          const jitterY = isIntense ? (Math.random() - 0.5) * 1.4 : Math.sin(t * 1.4) * 2.5;
          sprite.x = cx + jitterX;
          sprite.y = cy + jitterY;
          sprite.scale.set(fitScale);

          glowDisc.clear();
          fgLayer.visible = st.showGlowAura;
          if (st.showGlowAura) {
            const pulse = 0.92 + 0.08 * Math.sin(t * 2.2);
            const rOuter = Math.min(w, h) * 0.42 * pulse;
            glowDisc
              .circle(cx, cy, rOuter)
              .fill({ color: pal.primary, alpha: 0.16 })
              .circle(cx, cy, rOuter * 0.62)
              .fill({ color: pal.glow, alpha: 0.12 });

            for (const sp of sparks) {
              sp.ang += sp.spd * dt;
              const rad = sp.dist * (Math.min(w, h) / 240);
              sp.g.x = cx + Math.cos(sp.ang) * rad;
              sp.g.y = cy + Math.sin(sp.ang) * rad * 0.85;
              sp.g.alpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.8 + sp.phase));
            }
          }
        };

        app.ticker.add(tick);
        return () => {
          app.ticker.remove(tick);
          frames.forEach((f) => f.destroy(false));
          baseTex.destroy(true);
        };
      });
    };
    img.src = sheetDataUrl;
    imgCleanup = () => {
      img.onload = null;
    };

    return () => {
      cancelled = true;
      imgCleanup?.();
      pixiCleanup?.();
    };
  }, [sheetDataUrl, element]);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full overflow-hidden ${className}`}
    />
  );
};
