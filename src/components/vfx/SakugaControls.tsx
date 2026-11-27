import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ParticleBurst, type SakugaThemeColor, Shockwave } from './SakugaPrimitives';
import { useVfx } from './VfxContext';

/* ============================================================================
 * 1. SakugaButton — Tactile anticipation press, spring rebound & ink sweep
 * ============================================================================ */
export interface SakugaButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  variant?: 'primary' | 'secondary' | 'cedar' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  sparkOnClick?: boolean;
  sparkTheme?: SakugaThemeColor;
}

export const SakugaButton: React.FC<SakugaButtonProps> = ({
  variant = 'primary',
  size = 'md',
  sparkOnClick = false,
  sparkTheme = 'emas',
  className = '',
  disabled,
  onClick,
  children,
  ...rest
}) => {
  const { effectiveQuality } = useVfx();
  const [burstKey, setBurstKey] = useState(0);
  const noMotion = effectiveQuality === 'nonaktif';

  const variantClasses =
    variant === 'primary'
      ? 'bg-[#DC2626] text-white border-2 border-[#0F172A] hover:bg-[#B91C1C] shadow-[0_3px_0_#070B14]'
      : variant === 'cedar'
      ? 'bg-[#141D2F] text-[#F4F7FB] border-2 border-[#334155] hover:bg-[#1E293B] shadow-[0_3px_0_#070B14]'
      : variant === 'danger'
      ? 'bg-[#B91C1C] text-white border-2 border-[#450A0A] hover:bg-[#991B1B]'
      : variant === 'ghost'
      ? 'bg-transparent text-current border border-transparent hover:bg-black/10'
      : 'bg-[#E6EDF6] text-[#0F172A] border-2 border-[#CBD5E1] hover:bg-[#DCE6F2]';

  const sizeClasses =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs'
      : size === 'lg'
      ? 'px-6 py-3.5 text-base'
      : 'px-4 py-2.5 text-sm';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (sparkOnClick && !noMotion) {
      setBurstKey((k) => k + 1);
    }
    onClick?.(e);
  };

  return (
    <motion.button
      type={rest.type ?? 'button'}
      disabled={disabled}
      onClick={handleClick}
      whileHover={disabled || noMotion ? undefined : { y: -1.5, scale: 1.015 }}
      whileTap={
        disabled || noMotion
          ? undefined
          : { scaleX: 1.04, scaleY: 0.93, y: 1.5 }
      }
      transition={{ type: 'spring', stiffness: 580, damping: 24, mass: 0.5 }}
      className={`relative inline-flex items-center justify-center gap-2 overflow-visible rounded-lg font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706] ${variantClasses} ${sizeClasses} ${className}`}
      {...rest}
    >
      {children}
      {sparkOnClick && burstKey > 0 && (
        <ParticleBurst burstKey={burstKey} theme={sparkTheme} count={7} radius={42} duration={0.38} />
      )}
    </motion.button>
  );
};

/* ============================================================================
 * 2. ImpactButton — Climax CTA with squash-stretch, shockwave & particle burst
 * ============================================================================ */
export interface ImpactButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'> {
  theme?: SakugaThemeColor;
  size?: 'md' | 'lg';
}

export const ImpactButton: React.FC<ImpactButtonProps> = ({
  theme = 'api',
  size = 'md',
  className = '',
  disabled,
  onClick,
  children,
  ...rest
}) => {
  const { effectiveQuality } = useVfx();
  const [triggerKey, setTriggerKey] = useState(0);
  const noMotion = effectiveQuality === 'nonaktif';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!noMotion) {
      setTriggerKey((k) => k + 1);
    }
    onClick?.(e);
  };

  const sizeClass =
    size === 'lg' ? 'px-6 py-3.5 text-base font-display' : 'px-4 py-2.5 text-sm';

  return (
    <motion.button
      type={rest.type ?? 'button'}
      disabled={disabled}
      onClick={handleClick}
      whileHover={disabled || noMotion ? undefined : { scale: 1.025, y: -2 }}
      whileTap={
        disabled || noMotion
          ? undefined
          : { scaleX: 1.07, scaleY: 0.9, y: 2 }
      }
      transition={{ type: 'spring', stiffness: 620, damping: 20, mass: 0.55 }}
      className={`group relative inline-flex items-center justify-center gap-2 overflow-visible rounded-xl border-2 border-[#0F172A] bg-[#DC2626] font-extrabold text-white shadow-[0_4px_0_#070B14] transition-colors hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047] ${sizeClass} ${className}`}
      {...rest}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      {triggerKey > 0 && (
        <>
          <Shockwave waveKey={triggerKey} theme={theme} size={110} />
          <ParticleBurst burstKey={triggerKey} theme={theme} count={11} radius={62} duration={0.46} />
        </>
      )}
    </motion.button>
  );
};

/* ============================================================================
 * 7. MotionCard — Staggered entrance card with subtle spring hover elevation
 * ============================================================================ */
export interface MotionCardProps {
  index?: number;
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const MotionCard: React.FC<MotionCardProps> = ({
  index = 0,
  interactive = true,
  className = '',
  children,
}) => {
  const { effectiveQuality } = useVfx();
  const noMotion = effectiveQuality === 'nonaktif';

  return (
    <motion.div
      initial={noMotion ? false : { opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={
        noMotion || !interactive
          ? undefined
          : { y: -2, transition: { type: 'spring', stiffness: 420, damping: 24 } }
      }
      transition={
        noMotion
          ? { duration: 0 }
          : {
              type: 'spring',
              stiffness: 380,
              damping: 26,
              delay: Math.min(index * 0.045, 0.25),
            }
      }
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ============================================================================
 * 8. AnimatedCounter — Smooth tabular-nums counter with subtle pop on increase
 * ============================================================================ */
export interface AnimatedCounterProps {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  prefix = '',
  suffix = '',
  durationMs = 420,
  className = '',
}) => {
  const { effectiveQuality } = useVfx();
  const [displayVal, setDisplayVal] = useState(value);
  const [pop, setPop] = useState(false);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    if (startVal === value) return;
    prevRef.current = value;

    if (effectiveQuality === 'nonaktif') {
      setDisplayVal(value);
      return;
    }

    if (value > startVal) {
      setPop(true);
      const t = window.setTimeout(() => setPop(false), 240);
      let rafId = 0;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayVal(Math.round(startVal + (value - startVal) * eased));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };
      rafId = requestAnimationFrame(step);
      return () => {
        cancelAnimationFrame(rafId);
        window.clearTimeout(t);
      };
    }

    let rafId = 0;
    const startTime = performance.now();
    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayVal(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, effectiveQuality]);

  return (
    <span
      className={`inline-block font-mono-num transition-transform duration-150 ${
        pop ? 'scale-110' : 'scale-100'
      } ${className}`}
    >
      {prefix}
      {displayVal.toLocaleString('id-ID')}
      {suffix}
    </span>
  );
};

/* ============================================================================
 * 11. AnimatedToggle — Spring switch with squash-stretch thumb & clear label
 * ============================================================================ */
export interface AnimatedToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  activeColor?: string;
  disabled?: boolean;
  className?: string;
}

export const AnimatedToggle: React.FC<AnimatedToggleProps> = ({
  checked,
  onChange,
  label,
  activeColor = '#15803D',
  disabled = false,
  className = '',
}) => {
  const { effectiveQuality } = useVfx();
  const noMotion = effectiveQuality === 'nonaktif';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`inline-flex items-center gap-2.5 rounded-lg border border-[#334155] px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0284C7] ${className}`}
    >
      <span
        style={{ backgroundColor: checked ? activeColor : '#475569' }}
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-[#0F172A] p-0.5 transition-colors"
      >
        <motion.span
          layout={!noMotion}
          transition={
            noMotion
              ? { duration: 0 }
              : {
                  x: { type: 'spring', stiffness: 600, damping: 28 },
                  scaleX: { type: 'tween', duration: 0.24, ease: 'easeOut' },
                  scaleY: { type: 'tween', duration: 0.24, ease: 'easeOut' },
                }
          }
          animate={
            noMotion
              ? { x: checked ? 15 : 0 }
              : {
                  x: checked ? 15 : 0,
                  scaleX: [1, 1.22, 1],
                  scaleY: [1, 0.85, 1],
                }
          }
          className="h-3.5 w-3.5 rounded-full bg-[#F4F7FB] shadow-sm"
        />
      </span>
      <span>{label}</span>
    </button>
  );
};
