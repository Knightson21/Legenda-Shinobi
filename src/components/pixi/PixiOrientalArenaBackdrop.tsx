import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { ArenaTimeTheme } from '../../game/types';
import { useVfx } from '../vfx/VfxContext';

export interface OrientalArenaBackdropHandle {
  triggerLightningSky: () => void;
}

export interface PixiOrientalArenaBackdropProps {
  theme: ArenaTimeTheme;
  backdropUrl?: string;
  className?: string;
}

interface ThemePalette {
  skyTop: string;
  skyMid: string;
  skyBot: string;
  sunCore: string;
  sunHalo: string;
  cloud: string;
  mtnFar: string;
  mtnMid: string;
  mist: string;
  pagoda: string;
  torii: string;
  toriiDark: string;
  groundBase: string;
  groundLine: string;
  ringColor: string;
  ambientKind: 'petal' | 'firefly' | 'ember';
}

const ARENA_THEMES: Record<ArenaTimeTheme, ThemePalette> = {
  sunset: {
    skyTop: '#291D3D',
    skyMid: '#984756',
    skyBot: '#F2A96B',
    sunCore: '#FFF5CF',
    sunHalo: 'rgba(255, 210, 128, 0.36)',
    cloud: 'rgba(255, 224, 192, 0.22)',
    mtnFar: '#5D3C5C',
    mtnMid: '#3C2840',
    mist: 'rgba(247, 186, 134, 0.28)',
    pagoda: '#231826',
    torii: '#B83328',
    toriiDark: '#731E18',
    groundBase: '#4B4449',
    groundLine: '#312B30',
    ringColor: 'rgba(217, 167, 74, 0.38)',
    ambientKind: 'petal',
  },
  dusk: {
    skyTop: '#0A1326',
    skyMid: '#1C3554',
    skyBot: '#39607A',
    sunCore: '#E8F7FF',
    sunHalo: 'rgba(130, 215, 255, 0.28)',
    cloud: 'rgba(176, 224, 250, 0.14)',
    mtnFar: '#16283E',
    mtnMid: '#0E1C2D',
    mist: 'rgba(110, 185, 215, 0.22)',
    pagoda: '#09111B',
    torii: '#8A2825',
    toriiDark: '#4D1514',
    groundBase: '#2F3845',
    groundLine: '#1D242E',
    ringColor: 'rgba(94, 234, 212, 0.32)',
    ambientKind: 'firefly',
  },
  crimson: {
    skyTop: '#16070F',
    skyMid: '#591321',
    skyBot: '#B8362B',
    sunCore: '#FFD4BA',
    sunHalo: 'rgba(255, 76, 56, 0.42)',
    cloud: 'rgba(255, 146, 118, 0.16)',
    mtnFar: '#3B111C',
    mtnMid: '#240A12',
    mist: 'rgba(235, 92, 58, 0.25)',
    pagoda: '#15060B',
    torii: '#8F1E18',
    toriiDark: '#4F0E0B',
    groundBase: '#3A282B',
    groundLine: '#211517',
    ringColor: 'rgba(251, 146, 60, 0.38)',
    ambientKind: 'ember',
  },
};

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  phase: number;
}

const W = 1280;
const H = 720;
const HORIZON = 448;

function drawPagoda(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;

  // 3 stacked pagoda tiers with curved eaves
  const tiers = [
    { y: -18, w: 64, h: 18, roofW: 92 },
    { y: -44, w: 50, h: 16, roofW: 76 },
    { y: -68, w: 36, h: 15, roofW: 60 },
  ];
  for (const t of tiers) {
    ctx.fillRect(-t.w / 2, t.y, t.w, t.h);
    // Glowing tiny lantern window
    ctx.fillStyle = 'rgba(255, 212, 112, 0.45)';
    ctx.fillRect(-5, t.y + 4, 10, 7);
    ctx.fillStyle = color;
    // Curved eave roof
    ctx.beginPath();
    ctx.moveTo(-t.roofW / 2, t.y + 2);
    ctx.quadraticCurveTo(-t.roofW * 0.22, t.y - 4, 0, t.y - 14);
    ctx.quadraticCurveTo(t.roofW * 0.22, t.y - 4, t.roofW / 2, t.y + 2);
    ctx.lineTo(t.w / 2 + 4, t.y + 5);
    ctx.lineTo(-t.w / 2 - 4, t.y + 5);
    ctx.closePath();
    ctx.fill();
  }
  // Spire
  ctx.fillRect(-2.5, -104, 5, 26);
  ctx.beginPath();
  ctx.arc(0, -104, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawToriiGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  pal: ThemePalette
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale, scale);

  const ink = '#1E1614';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;

  // Stone pillar bases
  ctx.fillStyle = '#2B2427';
  ctx.fillRect(-74, -18, 22, 18);
  ctx.fillRect(52, -18, 22, 18);

  // Main vermilion pillars
  ctx.fillStyle = pal.torii;
  ctx.fillRect(-70, -162, 14, 146);
  ctx.fillRect(56, -162, 14, 146);
  ctx.strokeRect(-70, -162, 14, 146);
  ctx.strokeRect(56, -162, 14, 146);

  // Pillar shadow edge
  ctx.fillStyle = pal.toriiDark;
  ctx.fillRect(-61, -162, 5, 146);
  ctx.fillRect(65, -162, 5, 146);

  // Lower crossbeam (Nuki)
  ctx.fillStyle = pal.torii;
  ctx.fillRect(-94, -130, 188, 12);
  ctx.strokeRect(-94, -130, 188, 12);

  // Center tablet (Gakuzuka)
  ctx.fillStyle = '#1E1614';
  ctx.fillRect(-14, -158, 28, 32);
  ctx.strokeStyle = '#D9A74A';
  ctx.lineWidth = 2;
  ctx.strokeRect(-11, -155, 22, 26);

  // Curved upper lintel (Kasagi)
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.fillStyle = pal.torii;
  ctx.beginPath();
  ctx.moveTo(-116, -172);
  ctx.quadraticCurveTo(0, -152, 116, -172);
  ctx.lineTo(106, -154);
  ctx.quadraticCurveTo(0, -142, -106, -154);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark tiled roof cap on Kasagi
  ctx.fillStyle = '#1E1614';
  ctx.beginPath();
  ctx.moveTo(-120, -176);
  ctx.quadraticCurveTo(0, -156, 120, -176);
  ctx.lineTo(116, -168);
  ctx.quadraticCurveTo(0, -150, -116, -168);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Hand-Painted Flash-Era Oriental Courtyard Arena Backdrop (Kaze-Shinobi Craftsmanship).
 * Supports 3 live-switchable time-of-day palettes (Senja Emas, Malam Bambu, Bulan Merah),
 * layered misty mountains, pagodas, framing vermilion Torii gate, perspective stone tile floor,
 * drifting ambient sakura petals / fireflies / embers, and lightning sky flash on Petir Jutsu.
 */
export const PixiOrientalArenaBackdrop = forwardRef<
  OrientalArenaBackdropHandle,
  PixiOrientalArenaBackdropProps
>(({ theme, backdropUrl, className = '' }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { effectiveQuality, prefersReducedMotion } = useVfx();
  const skyDarkenRef = useRef(0);
  const skyFlashRef = useRef(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [backdropUrl]);

  const useImageBackdrop = Boolean(backdropUrl) && !imgFailed;

  useImperativeHandle(
    ref,
    () => ({
      triggerLightningSky: () => {
        skyDarkenRef.current = 0.72;
        skyFlashRef.current = 0.85;
      },
    }),
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pal = ARENA_THEMES[theme];
    const staticOnly = effectiveQuality === 'nonaktif' || prefersReducedMotion;
    const count = effectiveQuality === 'ringan' ? 16 : 34;

    const ambients: AmbientParticle[] = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx:
        pal.ambientKind === 'petal'
          ? -(0.7 + Math.random() * 1.1)
          : pal.ambientKind === 'ember'
          ? (Math.random() - 0.5) * 0.8
          : (Math.random() - 0.5) * 0.55,
      vy:
        pal.ambientKind === 'petal'
          ? 0.45 + Math.random() * 0.75
          : pal.ambientKind === 'ember'
          ? -(0.9 + Math.random() * 1.4)
          : (Math.random() - 0.5) * 0.4,
      size:
        pal.ambientKind === 'petal'
          ? 5 + Math.random() * 5
          : pal.ambientKind === 'ember'
          ? 2.2 + Math.random() * 3.2
          : 2.5 + Math.random() * 3.2,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.05,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let time = 0;

    const renderFrame = (animate: boolean) => {
      if (animate) time += 0.016;

      if (useImageBackdrop) {
        ctx.clearRect(0, 0, W, H);
      } else {
        // Fallback procedural Flash-era Oriental courtyard
        const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON);
        skyGrad.addColorStop(0, pal.skyTop);
        skyGrad.addColorStop(0.56, pal.skyMid);
        skyGrad.addColorStop(1, pal.skyBot);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, W, HORIZON + 8);

        const orbX = theme === 'dusk' ? 930 : 640;
        const orbY = theme === 'dusk' ? 150 : 210;
        const orbR = theme === 'crimson' ? 104 : theme === 'sunset' ? 88 : 54;

        const halo = ctx.createRadialGradient(orbX, orbY, orbR * 0.4, orbX, orbY, orbR * 3.2);
        halo.addColorStop(0, pal.sunHalo);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, HORIZON);

        ctx.fillStyle = pal.sunCore;
        ctx.beginPath();
        ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.cloud;
        for (let i = 0; i < 5; i++) {
          const cx = ((i * 310 + time * (10 + i * 2.5)) % (W + 320)) - 160;
          const cy = 92 + (i % 3) * 58;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 130 + (i % 2) * 35, 19, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = pal.mtnFar;
        ctx.beginPath();
        ctx.moveTo(0, HORIZON);
        ctx.lineTo(0, 316);
        ctx.quadraticCurveTo(160, 224, 340, 298);
        ctx.quadraticCurveTo(510, 206, 680, 292);
        ctx.quadraticCurveTo(880, 198, 1080, 286);
        ctx.quadraticCurveTo(1180, 250, W, 304);
        ctx.lineTo(W, HORIZON);
        ctx.closePath();
        ctx.fill();

        const mistGrad = ctx.createLinearGradient(0, 270, 0, HORIZON);
        mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
        mistGrad.addColorStop(1, pal.mist);
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, 270, W, HORIZON - 270);

        ctx.fillStyle = pal.mtnMid;
        ctx.beginPath();
        ctx.moveTo(0, HORIZON);
        ctx.lineTo(0, 368);
        ctx.quadraticCurveTo(190, 304, 410, 376);
        ctx.quadraticCurveTo(640, 336, 870, 370);
        ctx.quadraticCurveTo(1090, 298, W, 360);
        ctx.lineTo(W, HORIZON);
        ctx.closePath();
        ctx.fill();

        drawPagoda(ctx, 210, HORIZON - 24, 1.05, pal.pagoda);
        drawPagoda(ctx, 1075, HORIZON - 18, 0.92, pal.pagoda);
        drawToriiGate(ctx, 640, HORIZON + 4, 1.18, pal);

        ctx.fillStyle = '#251F24';
        ctx.fillRect(0, HORIZON - 14, W, 18);
        ctx.fillStyle = '#3B3338';
        ctx.fillRect(0, HORIZON - 16, W, 5);
        for (const lx of [430, 850]) {
          ctx.fillStyle = '#2A2328';
          ctx.fillRect(lx - 8, HORIZON - 46, 16, 36);
          ctx.fillStyle = '#FCD34D';
          ctx.fillRect(lx - 5, HORIZON - 40, 10, 10);
          const lg = ctx.createRadialGradient(lx, HORIZON - 35, 2, lx, HORIZON - 35, 34);
          lg.addColorStop(0, 'rgba(252, 211, 77, 0.45)');
          lg.addColorStop(1, 'rgba(252, 211, 77, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(lx, HORIZON - 35, 34, 0, Math.PI * 2);
          ctx.fill();
        }

        const groundGrad = ctx.createLinearGradient(0, HORIZON, 0, H);
        groundGrad.addColorStop(0, pal.groundLine);
        groundGrad.addColorStop(0.18, pal.groundBase);
        groundGrad.addColorStop(1, '#1B171A');
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, HORIZON, W, H - HORIZON);

        ctx.strokeStyle = pal.groundLine;
        ctx.lineWidth = 2;
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(640 + i * 56, HORIZON);
          ctx.lineTo(640 + i * 165, H);
          ctx.stroke();
        }
        const rows = [HORIZON + 22, HORIZON + 54, HORIZON + 96, HORIZON + 150, HORIZON + 216];
        for (const ry of rows) {
          ctx.beginPath();
          ctx.moveTo(0, ry);
          ctx.lineTo(W, ry);
          ctx.stroke();
        }
      }

      // Subtle Ornate Arena Floor Duel Circle Accent
      ctx.save();
      ctx.translate(640, 588);
      ctx.scale(1, 0.25);
      ctx.strokeStyle = pal.ringColor;
      ctx.lineWidth = useImageBackdrop ? 5 : 8;
      ctx.beginPath();
      ctx.arc(0, 0, 345, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.setLineDash([24, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, 295, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Petir Jutsu Atmospheric Sky Darken & Flash
      if (skyDarkenRef.current > 0.01) {
        ctx.fillStyle = `rgba(6, 10, 24, ${skyDarkenRef.current.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        skyDarkenRef.current *= 0.91;
      }
      if (skyFlashRef.current > 0.01) {
        ctx.fillStyle = `rgba(218, 245, 255, ${(skyFlashRef.current * 0.45).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
        skyFlashRef.current *= 0.78;
      }

      // Ambient Sakura Petals / Fireflies / Rising Embers
      for (const p of ambients) {
        if (animate) {
          p.phase += 0.04;
          p.x += p.vx + (pal.ambientKind === 'petal' ? Math.sin(p.phase) * 0.45 : 0);
          p.y += p.vy + (pal.ambientKind === 'firefly' ? Math.cos(p.phase) * 0.35 : 0);
          p.angle += p.spin;
          if (p.x < -20) p.x = W + 20;
          if (p.x > W + 20) p.x = -20;
          if (p.y > H + 20) p.y = -20;
          if (p.y < -20) p.y = H + 20;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        if (pal.ambientKind === 'petal') {
          ctx.rotate(p.angle);
          ctx.fillStyle = 'rgba(255, 198, 214, 0.88)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (pal.ambientKind === 'firefly') {
          const glowA = 0.35 + 0.55 * Math.abs(Math.sin(p.phase));
          ctx.fillStyle = `rgba(140, 255, 198, ${glowA.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const glowA = 0.45 + 0.45 * Math.abs(Math.sin(p.phase));
          ctx.fillStyle = `rgba(255, 118, 48, ${glowA.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 1.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    if (staticOnly) {
      renderFrame(false);
      return;
    }

    const loop = () => {
      renderFrame(true);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [theme, effectiveQuality, prefersReducedMotion, useImageBackdrop]);

  const themeOverlayStyle =
    theme === 'dusk'
      ? 'linear-gradient(180deg, rgba(10, 20, 42, 0.34) 0%, rgba(18, 40, 62, 0.14) 58%, rgba(10, 14, 24, 0.38) 100%)'
      : theme === 'crimson'
      ? 'linear-gradient(180deg, rgba(44, 8, 16, 0.30) 0%, rgba(120, 28, 22, 0.14) 58%, rgba(22, 10, 12, 0.38) 100%)'
      : 'linear-gradient(180deg, rgba(42, 22, 18, 0.14) 0%, rgba(217, 138, 62, 0.08) 55%, rgba(18, 12, 10, 0.30) 100%)';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-hidden ${className}`}
    >
      {useImageBackdrop && backdropUrl && (
        <>
          <img
            src={backdropUrl}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
            draggable={false}
          />
          <div className="absolute inset-0" style={{ background: themeOverlayStyle }} />
        </>
      )}
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
});

PixiOrientalArenaBackdrop.displayName = 'PixiOrientalArenaBackdrop';
