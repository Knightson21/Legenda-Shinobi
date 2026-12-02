import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { useVfx } from './VfxContext';

export type SakugaThemeColor =
  | 'api'
  | 'air'
  | 'petir'
  | 'angin'
  | 'tanah'
  | 'genjutsu'
  | 'bloodline'
  | 'emas'
  | 'tinta';

export const SAKUGA_PALETTES: Record<
  SakugaThemeColor,
  { primary: string; secondary: string; core: string }
> = {
  api: { primary: '#EA580C', secondary: '#DC2626', core: '#FEF08A' },
  air: { primary: '#2563EB', secondary: '#0284C7', core: '#BAE6FD' },
  petir: { primary: '#EAB308', secondary: '#38BDF8', core: '#FFFFFF' },
  angin: { primary: '#16A34A', secondary: '#4ADE80', core: '#DCFCE7' },
  tanah: { primary: '#A16207', secondary: '#78350F', core: '#FDE68A' },
  genjutsu: { primary: '#9333EA', secondary: '#DC2626', core: '#F5D0FE' },
  bloodline: { primary: '#9333EA', secondary: '#DC2626', core: '#FCA5A5' },
  emas: { primary: '#D97706', secondary: '#F59E0B', core: '#FEF08A' },
  tinta: { primary: '#251B15', secondary: '#5C4A3E', core: '#F6EFE2' },
};

/* ============================================================================
 * 3. ParticleBurst — Short-lived SVG/DOM Sakuga particle burst (pointer-safe)
 * ============================================================================ */
export interface ParticleBurstProps {
  /** Incrementing trigger key to replay the burst */
  burstKey: number;
  theme?: SakugaThemeColor;
  count?: number;
  radius?: number;
  duration?: number;
  className?: string;
}

export const ParticleBurst: React.FC<ParticleBurstProps> = ({
  burstKey,
  theme = 'api',
  count = 12,
  radius = 68,
  duration = 0.52,
  className = '',
}) => {
  const { effectiveQuality } = useVfx();

  const particles = useMemo(() => {
    if (burstKey <= 0 || effectiveQuality === 'nonaktif') return [];
    const actualCount =
      effectiveQuality === 'ringan' ? Math.max(5, Math.round(count * 0.5)) : count;
    const pal = SAKUGA_PALETTES[theme];

    return Array.from({ length: actualCount }, (_, i) => {
      const angle = (Math.PI * 2 * i) / actualCount + ((burstKey * 17 + i * 31) % 10) * 0.04;
      const dist = radius * (0.62 + (((i * 37 + burstKey * 13) % 100) / 100) * 0.52);
      const size = 6 + ((i * 7) % 7);
      const color = i % 3 === 0 ? pal.core : i % 2 === 0 ? pal.primary : pal.secondary;
      const shape: 'spark' | 'shard' | 'dot' =
        i % 3 === 0 ? 'spark' : i % 2 === 0 ? 'shard' : 'dot';
      return {
        id: `${burstKey}_${i}`,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist,
        rot: Math.round((angle * 180) / Math.PI),
        size,
        color,
        shape,
      };
    });
  }, [burstKey, count, radius, theme, effectiveQuality]);

  if (burstKey <= 0 || effectiveQuality === 'nonaktif') return null;

  return (
    <div
      className={`pointer-events-none absolute left-1/2 top-1/2 z-40 ${className}`}
      aria-hidden="true"
    >
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ x: 0, y: 0, scale: 1.15, opacity: 1, rotate: p.rot }}
          animate={{ x: p.tx, y: p.ty, scale: 0.15, opacity: 0, rotate: p.rot + 45 }}
          transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
          className="absolute -translate-x-1/2 -translate-y-1/2"
        >
          {p.shape === 'spark' ? (
            <svg width={p.size * 2} height={p.size} viewBox="0 0 20 10">
              <polygon
                points="0,5 12,1 20,5 12,9"
                fill={p.color}
                stroke="#1E1612"
                strokeWidth="1.4"
              />
            </svg>
          ) : p.shape === 'shard' ? (
            <div
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              className="rotate-45 border border-[#1E1612]"
            />
          ) : (
            <div
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              className="rounded-full border border-[#1E1612]"
            />
          )}
        </motion.div>
      ))}
    </div>
  );
};

/* ============================================================================
 * 5. Shockwave — Expanding ink-outlined anime shockwave ring
 * ============================================================================ */
export interface ShockwaveProps {
  waveKey: number;
  theme?: SakugaThemeColor;
  size?: number;
  className?: string;
}

export const Shockwave: React.FC<ShockwaveProps> = ({
  waveKey,
  theme = 'api',
  size = 132,
  className = '',
}) => {
  const { effectiveQuality } = useVfx();
  if (waveKey <= 0 || effectiveQuality === 'nonaktif') return null;

  const pal = SAKUGA_PALETTES[theme];

  return (
    <div
      key={waveKey}
      style={{ width: size, height: size }}
      className={`pointer-events-none absolute left-1/2 top-1/2 z-30 sakuga-shockwave ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke={pal.primary}
          strokeWidth="6"
          strokeDasharray="24 8 12 6"
        />
        <circle
          cx="60"
          cy="60"
          r="38"
          fill="none"
          stroke={pal.core}
          strokeWidth="3"
          opacity="0.9"
        />
      </svg>
    </div>
  );
};

/* ============================================================================
 * 4. EnergyEffect — Ambient elemental energy rings / sparks for key focal areas
 * ============================================================================ */
export interface EnergyEffectProps {
  theme?: SakugaThemeColor;
  active?: boolean;
  intensity?: 'halus' | 'sedang' | 'kuat';
  className?: string;
  children?: React.ReactNode;
}

export const EnergyEffect: React.FC<EnergyEffectProps> = ({
  theme = 'api',
  active = true,
  intensity = 'sedang',
  className = '',
  children,
}) => {
  const { effectiveQuality } = useVfx();
  const pal = SAKUGA_PALETTES[theme];

  const showAura = active && effectiveQuality !== 'nonaktif';
  const showSparks = showAura && effectiveQuality === 'penuh' && intensity !== 'halus';
  const opacityScale =
    intensity === 'halus' ? 0.25 : intensity === 'kuat' ? 0.62 : 0.4;

  return (
    <div className={`relative ${className}`}>
      {showAura && (
        <div
          aria-hidden="true"
          style={{
            boxShadow: `0 0 ${intensity === 'kuat' ? 28 : 16}px ${pal.primary}`,
            opacity: opacityScale,
          }}
          className="pointer-events-none absolute -inset-1 rounded-xl sakuga-energy-pulse"
        />
      )}
      {showSparks && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none absolute -inset-2 h-[calc(100%+16px)] w-[calc(100%+16px)] opacity-75"
        >
          <path
            d="M12 24 L20 12 L24 22"
            fill="none"
            stroke={pal.core}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M106 92 L98 106 L94 96"
            fill="none"
            stroke={pal.primary}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="104" cy="20" r="3" fill={pal.core} />
          <circle cx="16" cy="100" r="2.5" fill={pal.primary} />
        </svg>
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
};

/* ============================================================================
 * 6. ScreenShake — Controlled damped shake container (never shifts layout)
 * ============================================================================ */
export interface ScreenShakeProps {
  /** Incrementing trigger number to fire a single controlled shake */
  shakeKey: number;
  intensity?: 'ringan' | 'sedang' | 'kuat';
  className?: string;
  children: React.ReactNode;
}

export const ScreenShake: React.FC<ScreenShakeProps> = ({
  shakeKey,
  intensity = 'sedang',
  className = '',
  children,
}) => {
  const { effectiveQuality } = useVfx();
  const disabled = effectiveQuality === 'nonaktif' || shakeKey <= 0;

  const amp =
    effectiveQuality === 'ringan'
      ? intensity === 'kuat'
        ? 4
        : 2
      : intensity === 'kuat'
      ? 10
      : intensity === 'sedang'
      ? 6
      : 3;

  return (
    <motion.div
      key={disabled ? 'static' : `shake_${shakeKey}`}
      initial={disabled ? false : { x: 0, y: 0 }}
      animate={
        disabled
          ? { x: 0, y: 0 }
          : {
              x: [0, -amp, amp * 0.9, -amp * 0.65, amp * 0.4, 0],
              y: [0, amp * 0.5, -amp * 0.45, amp * 0.25, 0, 0],
            }
      }
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ============================================================================
 * ImpactFrame — Brief anime high-contrast flash & radial speed lines (90-140ms)
 * ============================================================================ */
export interface ImpactFrameProps {
  impactKey: number;
  theme?: SakugaThemeColor;
  label?: string;
}

export const ImpactFrame: React.FC<ImpactFrameProps> = ({
  impactKey,
  theme = 'api',
  label,
}) => {
  const { effectiveQuality } = useVfx();
  if (impactKey <= 0 || effectiveQuality !== 'penuh') return null;

  const pal = SAKUGA_PALETTES[theme];

  return (
    <div
      key={impactKey}
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      aria-hidden="true"
    >
      {/* Brief high-contrast anime flash */}
      <div
        style={{ backgroundColor: pal.core }}
        className="absolute inset-0 mix-blend-overlay sakuga-impact-flash"
      />
      {/* Radial Manga Speed Lines */}
      <svg
        viewBox="0 0 800 450"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full sakuga-speed-lines"
      >
        {Array.from({ length: 18 }, (_, i) => {
          const angle = (Math.PI * 2 * i) / 18;
          const x1 = 400 + Math.cos(angle) * 210;
          const y1 = 225 + Math.sin(angle) * 140;
          const x2 = 400 + Math.cos(angle) * 480;
          const y2 = 225 + Math.sin(angle) * 320;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={i % 2 === 0 ? '#1C1917' : pal.primary}
              strokeWidth={i % 3 === 0 ? 5 : 2.5}
              opacity="0.82"
            />
          );
        })}
      </svg>
      {label && (
        <motion.div
          initial={{ scale: 0.7, opacity: 0, rotate: -6 }}
          animate={{ scale: 1.05, opacity: [0, 1, 1, 0], rotate: -3 }}
          transition={{ duration: 0.42, ease: 'easeOut' }}
          className="absolute left-1/2 top-8 -translate-x-1/2 rounded-lg border-2 border-[#1E1612] bg-[#FDE047] px-4 py-1 font-display text-sm font-extrabold tracking-wide text-[#1E1612] shadow-[0_3px_0_#1E1612]"
        >
          {label}
        </motion.div>
      )}
    </div>
  );
};

/* ============================================================================
 * 10. LoadingVFX — Rotating shinobi chakra seal & shuriken loading indicator
 * ============================================================================ */
export interface LoadingVFXProps {
  label?: string;
  size?: number;
  theme?: SakugaThemeColor;
}

export const LoadingVFX: React.FC<LoadingVFXProps> = ({
  label = 'Memusatkan Chakra...',
  size = 44,
  theme = 'api',
}) => {
  const { effectiveQuality } = useVfx();
  const pal = SAKUGA_PALETTES[theme];

  return (
    <div className="inline-flex items-center gap-3">
      <div
        style={{ width: size, height: size }}
        className={`relative inline-flex items-center justify-center ${
          effectiveQuality === 'nonaktif' ? '' : 'sakuga-spin-seal'
        }`}
      >
        <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true">
          <circle
            cx="30"
            cy="30"
            r="25"
            fill="none"
            stroke={pal.primary}
            strokeWidth="3.5"
            strokeDasharray="16 10"
          />
          {/* 4-point Shinobi Shuriken Core */}
          <polygon
            points="30,8 35,25 52,30 35,35 30,52 25,35 8,30 25,25"
            fill="#2A211B"
            stroke="#1E1612"
            strokeWidth="2.2"
          />
          <circle cx="30" cy="30" r="5" fill={pal.core} stroke="#1E1612" strokeWidth="2" />
        </svg>
      </div>
      {label && (
        <span className="font-display text-sm font-bold text-current">{label}</span>
      )}
    </div>
  );
};
