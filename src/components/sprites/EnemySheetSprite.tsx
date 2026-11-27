import React, { useEffect, useRef, useState } from 'react';
import { ENEMY_SPRITE_BY_ID, type EnemySpriteId } from '../../game/assetRegistry';
import { loadEnemySpriteFrames, type ProcessedEnemySheet } from '../../game/spriteSheetProcessor';

export type EnemySpriteAnimState =
  | 'idle'
  | 'anticipation'
  | 'run'
  | 'attack'
  | 'cast'
  | 'hit'
  | 'dodge'
  | 'win'
  | 'dead';

interface EnemySheetSpriteProps {
  spriteId: EnemySpriteId;
  animState?: EnemySpriteAnimState;
  facing?: 'left' | 'right';
  size?: number;
  scaleOverride?: number;
  playbackRate?: number;
  hitFlash?: boolean;
  silhouetteMode?: boolean;
  staticPreview?: boolean;
  className?: string;
}

const DEFAULT_RANGES = {
  idle: [0, 1, 2, 3, 4],
  attack: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  hit: [19, 20, 21, 22],
  dead: [23],
};

export const EnemySheetSprite: React.FC<EnemySheetSpriteProps> = ({
  spriteId,
  animState = 'idle',
  facing = 'left',
  size = 148,
  scaleOverride,
  playbackRate = 1,
  hitFlash = false,
  silhouetteMode = false,
  staticPreview = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sheet, setSheet] = useState<ProcessedEnemySheet | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setFailed(false);
    loadEnemySpriteFrames(spriteId)
      .then((res) => {
        if (alive) setSheet(res);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [spriteId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sheet || sheet.frames.length === 0) return;

    const meta = ENEMY_SPRITE_BY_ID[spriteId];
    const ranges = meta?.frameRanges ?? DEFAULT_RANGES;

    let frameSeq: number[];
    let fps: number;
    let loop = true;

    if (staticPreview) {
      frameSeq = [ranges.idle[0] ?? 0];
      fps = 1;
      loop = false;
    } else if (animState === 'attack' || animState === 'cast' || animState === 'run') {
      frameSeq = ranges.attack;
      fps = 13 * playbackRate;
      loop = true;
    } else if (animState === 'hit') {
      frameSeq = ranges.hit;
      fps = 10 * playbackRate;
      loop = false;
    } else if (animState === 'dead') {
      frameSeq = ranges.dead;
      fps = 6;
      loop = false;
    } else {
      frameSeq = ranges.idle;
      fps = 6.5 * playbackRate;
      loop = true;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(size * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Normalize sprite display scale using its idle bounding box height so tiny sheets (ene_108, ene_100)
    // and big sheets (ene_115, ene_01) both appear proportionally grounded and crisp.
    const metaScale = scaleOverride ?? meta?.scale ?? 1.0;
    const idleH = Math.max(22, sheet.contentBox.h);
    // Target character height ~ 66% of canvas height, clamped cleanly so wide slash frames don't clip
    const rawScale = (size * 0.64 * metaScale) / idleH;
    const drawScale = Math.max(size / sheet.cellW * 0.85, Math.min(size / sheet.cellW * 2.15, rawScale));

    // Anchor foot bottom to ~89% of canvas height and center horizontally around idle bbox center
    const idleCenterX = sheet.contentBox.x + sheet.contentBox.w * 0.5;
    const idleBottomY = sheet.contentBox.y + sheet.contentBox.h;

    const drawFrame = (frameIndex: number) => {
      const clampedIdx = Math.max(0, Math.min(sheet.frames.length - 1, frameIndex));
      const src = sheet.frames[clampedIdx];
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Subtle grounded contact shadow ellipse beneath feet
      if (animState !== 'dead') {
        ctx.save();
        ctx.fillStyle = 'rgba(18, 12, 10, 0.36)';
        ctx.beginPath();
        ctx.ellipse(size * 0.5, size * 0.89, size * 0.27, size * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Enemy sheets naturally face LEFT. Flip horizontally only when facing === 'right'.
      if (facing === 'right') {
        ctx.translate(size, 0);
        ctx.scale(-1, 1);
      }

      const drawW = sheet.cellW * drawScale;
      const drawH = sheet.cellH * drawScale;
      const dx = size * 0.5 - idleCenterX * drawScale;
      const dy = size * 0.89 - idleBottomY * drawScale;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, dx, dy, drawW, drawH);
      ctx.restore();
    };

    if (staticPreview || frameSeq.length <= 1) {
      drawFrame(frameSeq[0] ?? 0);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    let lastShown = -1;

    const tick = (now: number) => {
      const elapsedSec = (now - startTs) / 1000;
      const rawStep = Math.floor(elapsedSec * fps);
      const seqIdx = loop ? rawStep % frameSeq.length : Math.min(frameSeq.length - 1, rawStep);
      const targetFrame = frameSeq[seqIdx] ?? 0;
      if (targetFrame !== lastShown) {
        lastShown = targetFrame;
        drawFrame(targetFrame);
      }
      if (loop || seqIdx < frameSeq.length - 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [sheet, spriteId, animState, facing, size, scaleOverride, playbackRate, staticPreview]);

  const filterStyle = silhouetteMode
    ? 'brightness(0) contrast(1.2)'
    : hitFlash
    ? 'brightness(2.8) saturate(0.25) drop-shadow(0 0 8px rgba(255,255,255,0.9))'
    : animState === 'dead'
    ? 'grayscale(0.9) opacity(0.45)'
    : animState === 'dodge'
    ? 'opacity(0.65) blur(0.6px)'
    : undefined;

  const motionClass =
    animState === 'dodge'
      ? 'anim-dodge'
      : animState === 'hit'
      ? 'anim-hit'
      : '';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${motionClass} ${className}`}
      style={{ width: size, height: size }}
    >
      {failed ? (
        <div className="flex h-full w-full items-center justify-center rounded-xl border border-[#574238] bg-[#241A17]/80 text-[10px] font-bold text-[#D6C3AC]">
          {ENEMY_SPRITE_BY_ID[spriteId]?.name ?? spriteId}
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          style={{
            width: size,
            height: size,
            filter: filterStyle,
            transition: 'filter 90ms ease-out',
          }}
          aria-label={ENEMY_SPRITE_BY_ID[spriteId]?.name ?? 'Musuh'}
        />
      )}
    </div>
  );
};
