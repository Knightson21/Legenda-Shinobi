import React, { useEffect, useRef, useState } from 'react';
import {
  SKILL_ASSET_BY_ID,
  type SkillAssetId,
  type SkillVfxMotionStyle,
} from '../../game/assetRegistry';
import {
  loadSkillIconDataUrl,
  loadSkillVfxFrames,
  type ProcessedSkillVfx,
} from '../../game/spriteSheetProcessor';

interface SkillIconProps {
  skillId?: SkillAssetId;
  size?: number;
  accentColor?: string;
  className?: string;
  alt?: string;
}

export const SkillIcon: React.FC<SkillIconProps> = ({
  skillId,
  size = 40,
  accentColor = '#D9A74A',
  className = '',
  alt,
}) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!skillId) {
      setDataUrl(null);
      return;
    }
    let alive = true;
    loadSkillIconDataUrl(skillId)
      .then((url) => {
        if (alive) setDataUrl(url);
      })
      .catch(() => {
        if (alive) setDataUrl(null);
      });
    return () => {
      alive = false;
    };
  }, [skillId]);

  const meta = skillId ? SKILL_ASSET_BY_ID[skillId] : undefined;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg border bg-[#1A1311] shadow-sm ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: accentColor,
      }}
    >
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={alt ?? meta?.label ?? 'Ikon Jurus'}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center text-[10px] font-extrabold text-[#FDF6E7]"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${accentColor}99, #1A1311 85%)`,
          }}
        >
          {meta ? meta.id.replace('skill_', '') : 'JS'}
        </div>
      )}
    </div>
  );
};

interface SkillVfxSpriteProps {
  skillId: SkillAssetId;
  eventKey?: number | string;
  fromSide?: 'pemain' | 'musuh';
  size?: number;
  loop?: boolean;
  fps?: number;
  motionStyle?: SkillVfxMotionStyle;
  className?: string;
}

export const SkillVfxSprite: React.FC<SkillVfxSpriteProps> = ({
  skillId,
  eventKey = 0,
  fromSide = 'pemain',
  size = 188,
  loop = false,
  fps = 9,
  motionStyle,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [vfx, setVfx] = useState<ProcessedSkillVfx | null>(null);

  useEffect(() => {
    let alive = true;
    loadSkillVfxFrames(skillId)
      .then((res) => {
        if (alive) setVfx(res);
      })
      .catch(() => {
        if (alive) setVfx(null);
      });
    return () => {
      alive = false;
    };
  }, [skillId]);

  const meta = SKILL_ASSET_BY_ID[skillId];
  const resolvedMotion = motionStyle ?? meta?.motionStyle ?? 'impact';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !vfx || vfx.frames.length === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pxSize = Math.round(size * dpr);
    if (canvas.width !== pxSize || canvas.height !== pxSize) {
      canvas.width = pxSize;
      canvas.height = pxSize;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTs = performance.now();
    const durationMs = Math.max(460, (vfx.frames.length / fps) * 1000);

    const draw = (now: number) => {
      const elapsed = now - startTs;
      const progress = loop ? (elapsed % durationMs) / durationMs : Math.min(1, elapsed / durationMs);
      const frameIdx = Math.min(
        vfx.frames.length - 1,
        Math.floor(progress * vfx.frames.length)
      );
      const src = vfx.frames[frameIdx];

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Compute aspect-fit target rectangle
      const scale = Math.min((size * 0.88) / vfx.width, (size * 0.88) / vfx.height);
      const dw = vfx.width * scale;
      const dh = vfx.height * scale;

      // Motion curve based on skill type
      let offsetX = 0;
      let offsetY = 0;
      let dynamicScale = 1;
      let alpha = 1;

      if (!loop) {
        if (resolvedMotion === 'projectile') {
          const dir = fromSide === 'pemain' ? 1 : -1;
          offsetX = (progress - 0.58) * 76 * dir;
          dynamicScale = 0.82 + Math.sin(progress * Math.PI) * 0.28;
        } else if (resolvedMotion === 'pillar') {
          offsetY = (1 - Math.min(1, progress * 2.2)) * 28;
          dynamicScale = 0.78 + Math.sin(progress * Math.PI) * 0.3;
        } else if (resolvedMotion === 'aura' || resolvedMotion === 'transform') {
          dynamicScale = 0.85 + Math.sin(progress * Math.PI) * 0.22;
        } else {
          dynamicScale = 0.75 + Math.sin(progress * Math.PI) * 0.35;
        }
        // Smooth fade-out on final 20%
        if (progress > 0.8) {
          alpha = Math.max(0, (1 - progress) / 0.2);
        }
      }

      ctx.globalAlpha = alpha;
      ctx.translate(size * 0.5 + offsetX, size * 0.5 + offsetY);

      // Skill sheets are authored facing LEFT; flip when player (left side) casts toward right
      if (fromSide === 'pemain' && resolvedMotion === 'projectile') {
        ctx.scale(-dynamicScale, dynamicScale);
      } else {
        ctx.scale(dynamicScale, dynamicScale);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();

      if (loop || progress < 1) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [vfx, eventKey, fromSide, size, loop, fps, resolvedMotion]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
};
