import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import type {
  BoneCalibrationOverride,
  ModularRigSubjectId,
  RigCalibrationMap,
} from '../../game/modularRigSystem';
import type {
  RigVariantOverrideMap,
  RigVariantPatch,
} from '../../game/shinobiRigVariants';
import type { Gender } from '../../game/types';

export type VfxQuality = 'penuh' | 'ringan' | 'nonaktif';

export type ToastTone = 'sukses' | 'gagal' | 'info' | 'levelup';

export interface DynamicToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  durationMs?: number;
}

interface TransitionState {
  active: boolean;
  label?: string;
  accentColor: string;
}

interface VfxContextValue {
  quality: VfxQuality;
  effectiveQuality: VfxQuality;
  prefersReducedMotion: boolean;
  setQuality: (q: VfxQuality) => void;
  cycleQuality: () => void;
  /** Global visual rig debug overlay (hidden dev tool toggled via Ctrl+Shift+D or Lab Rig) */
  rigDebugOverlay: boolean;
  setRigDebugOverlay: (enabled: boolean) => void;
  toggleRigDebugOverlay: () => void;
  /** Global Hide Helm rule override (hides headgear visually while keeping stats) */
  hideHeadgear: boolean;
  setHideHeadgear: (hidden: boolean) => void;
  toggleHideHeadgear: () => void;
  /** Saved user bone alignment calibration offsets persisted in localStorage */
  rigCalibrations: RigCalibrationMap;
  saveSubjectCalibrations: (
    subjectId: ModularRigSubjectId,
    overrides: Record<string, BoneCalibrationOverride>
  ) => void;
  resetSubjectCalibration: (subjectId: ModularRigSubjectId) => void;
  /** Saved per-gender 3/4 Rig Variant overrides (shoulder/waist offsets, z-order, override intensity) */
  rigVariantOverrides: RigVariantOverrideMap;
  saveRigVariantOverride: (gender: Gender, patch: RigVariantPatch) => void;
  resetRigVariantOverride: (gender: Gender) => void;
  pushToast: (toast: Omit<DynamicToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  triggerTransition: (options: {
    label?: string;
    accentColor?: string;
    onMidpoint: () => void;
  }) => void;
}

const STORAGE_KEY = 'legenda_shinobi_vfx_quality';
const RIG_CALIBRATIONS_STORAGE_KEY = 'legenda_shinobi_rig_calibrations_v1';
const RIG_VARIANTS_STORAGE_KEY = 'legenda_shinobi_rig_variants_v1';
const HIDE_HEADGEAR_STORAGE_KEY = 'legenda_shinobi_hide_headgear_v1';

const VfxContext = createContext<VfxContextValue | null>(null);

export const VFX_QUALITY_LABELS: Record<VfxQuality, string> = {
  penuh: 'Penuh',
  ringan: 'Ringan',
  nonaktif: 'Nonaktif',
};

function useSystemReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export const VfxProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prefersReduced = useSystemReducedMotion();
  const [quality, setQualityState] = useState<VfxQuality>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'penuh' || saved === 'ringan' || saved === 'nonaktif') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'penuh';
  });

  // Always start hidden on session load so players never see debug rig overlays by default
  const [rigDebugOverlay, setRigDebugOverlayState] = useState<boolean>(false);

  const [hideHeadgear, setHideHeadgearState] = useState<boolean>(() => {
    try {
      return localStorage.getItem(HIDE_HEADGEAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [rigCalibrations, setRigCalibrations] = useState<RigCalibrationMap>(() => {
    try {
      const raw = localStorage.getItem(RIG_CALIBRATIONS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed as RigCalibrationMap;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  const [rigVariantOverrides, setRigVariantOverrides] = useState<RigVariantOverrideMap>(() => {
    try {
      const raw = localStorage.getItem(RIG_VARIANTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed as RigVariantOverrideMap;
        }
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  const [toasts, setToasts] = useState<DynamicToastItem[]>([]);
  const [transition, setTransition] = useState<TransitionState>({
    active: false,
    accentColor: '#DC2626',
  });

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const setQuality = useCallback((q: VfxQuality) => {
    setQualityState(q);
    try {
      localStorage.setItem(STORAGE_KEY, q);
    } catch {
      // ignore
    }
  }, []);

  const cycleQuality = useCallback(() => {
    setQualityState((prev) => {
      const next: VfxQuality =
        prev === 'penuh' ? 'ringan' : prev === 'ringan' ? 'nonaktif' : 'penuh';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const setRigDebugOverlay = useCallback((enabled: boolean) => {
    setRigDebugOverlayState(enabled);
  }, []);

  const toggleRigDebugOverlay = useCallback(() => {
    setRigDebugOverlayState((prev) => !prev);
  }, []);

  const setHideHeadgear = useCallback((hidden: boolean) => {
    setHideHeadgearState(hidden);
    try {
      localStorage.setItem(HIDE_HEADGEAR_STORAGE_KEY, String(hidden));
    } catch {
      // ignore
    }
  }, []);

  const toggleHideHeadgear = useCallback(() => {
    setHideHeadgearState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(HIDE_HEADGEAR_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const saveSubjectCalibrations = useCallback(
    (
      subjectId: ModularRigSubjectId,
      overrides: Record<string, BoneCalibrationOverride>
    ) => {
      setRigCalibrations((prev) => {
        const next: RigCalibrationMap = { ...prev };
        if (Object.keys(overrides).length === 0) {
          delete next[subjectId];
        } else {
          next[subjectId] = overrides;
        }
        try {
          localStorage.setItem(RIG_CALIBRATIONS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    []
  );

  const resetSubjectCalibration = useCallback((subjectId: ModularRigSubjectId) => {
    setRigCalibrations((prev) => {
      const next: RigCalibrationMap = { ...prev };
      delete next[subjectId];
      try {
        localStorage.setItem(RIG_CALIBRATIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const saveRigVariantOverride = useCallback((gender: Gender, patch: RigVariantPatch) => {
    setRigVariantOverrides((prev) => {
      const next: RigVariantOverrideMap = { ...prev, [gender]: patch };
      try {
        localStorage.setItem(RIG_VARIANTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const resetRigVariantOverride = useCallback((gender: Gender) => {
    setRigVariantOverrides((prev) => {
      const next: RigVariantOverrideMap = { ...prev };
      delete next[gender];
      try {
        localStorage.setItem(RIG_VARIANTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const effectiveQuality: VfxQuality = prefersReduced ? 'nonaktif' : quality;

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<DynamicToastItem, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const duration = toast.durationMs ?? 3200;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      schedule(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    [schedule]
  );

  const triggerTransition = useCallback(
    ({
      label,
      accentColor = '#DC2626',
      onMidpoint,
    }: {
      label?: string;
      accentColor?: string;
      onMidpoint: () => void;
    }) => {
      if (effectiveQuality === 'nonaktif') {
        onMidpoint();
        return;
      }
      const midMs = effectiveQuality === 'ringan' ? 120 : 185;
      const endMs = effectiveQuality === 'ringan' ? 260 : 380;
      setTransition({ active: true, label, accentColor });
      schedule(() => {
        onMidpoint();
      }, midMs);
      schedule(() => {
        setTransition((prev) => ({ ...prev, active: false }));
      }, endMs);
    },
    [effectiveQuality, schedule]
  );

  const value = useMemo<VfxContextValue>(
    () => ({
      quality,
      effectiveQuality,
      prefersReducedMotion: prefersReduced,
      setQuality,
      cycleQuality,
      rigDebugOverlay,
      setRigDebugOverlay,
      toggleRigDebugOverlay,
      hideHeadgear,
      setHideHeadgear,
      toggleHideHeadgear,
      rigCalibrations,
      saveSubjectCalibrations,
      resetSubjectCalibration,
      rigVariantOverrides,
      saveRigVariantOverride,
      resetRigVariantOverride,
      pushToast,
      dismissToast,
      triggerTransition,
    }),
    [
      quality,
      effectiveQuality,
      prefersReduced,
      setQuality,
      cycleQuality,
      rigDebugOverlay,
      setRigDebugOverlay,
      toggleRigDebugOverlay,
      hideHeadgear,
      setHideHeadgear,
      toggleHideHeadgear,
      rigCalibrations,
      saveSubjectCalibrations,
      resetSubjectCalibration,
      rigVariantOverrides,
      saveRigVariantOverride,
      resetRigVariantOverride,
      pushToast,
      dismissToast,
      triggerTransition,
    ]
  );

  return (
    <VfxContext.Provider value={value}>
      {children}
      <DynamicToastViewport
        toasts={toasts}
        effectiveQuality={effectiveQuality}
        onDismiss={dismissToast}
      />
      <TransitionOverlay
        active={transition.active}
        label={transition.label}
        accentColor={transition.accentColor}
        effectiveQuality={effectiveQuality}
      />
    </VfxContext.Provider>
  );
};

export function useVfx(): VfxContextValue {
  const ctx = useContext(VfxContext);
  if (!ctx) {
    return {
      quality: 'penuh',
      effectiveQuality: 'penuh',
      prefersReducedMotion: false,
      setQuality: () => {},
      cycleQuality: () => {},
      rigDebugOverlay: false,
      setRigDebugOverlay: () => {},
      toggleRigDebugOverlay: () => {},
      hideHeadgear: false,
      setHideHeadgear: () => {},
      toggleHideHeadgear: () => {},
      rigCalibrations: {},
      saveSubjectCalibrations: () => {},
      resetSubjectCalibration: () => {},
      rigVariantOverrides: {},
      saveRigVariantOverride: () => {},
      resetRigVariantOverride: () => {},
      pushToast: () => {},
      dismissToast: () => {},
      triggerTransition: ({ onMidpoint }) => onMidpoint(),
    };
  }
  return ctx;
}

/* ============================================================================
 * 9. DynamicToast — Floating Sakuga notification stack (pointer-events safe)
 * ============================================================================ */
interface DynamicToastViewportProps {
  toasts: DynamicToastItem[];
  effectiveQuality: VfxQuality;
  onDismiss: (id: string) => void;
}

export const DynamicToastViewport: React.FC<DynamicToastViewportProps> = ({
  toasts,
  effectiveQuality,
  onDismiss,
}) => {
  const noMotion = effectiveQuality === 'nonaktif';

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-3 top-3 z-[70] flex w-full max-w-sm flex-col gap-2 sm:right-5 sm:top-5"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const styles =
            t.tone === 'sukses'
              ? {
                  border: 'border-[#16A34A]',
                  bg: 'bg-[#F4F7FB]',
                  accent: '#16A34A',
                  icon: <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />,
                }
              : t.tone === 'gagal'
              ? {
                  border: 'border-[#DC2626]',
                  bg: 'bg-[#FEF2F2]',
                  accent: '#DC2626',
                  icon: <AlertTriangle className="h-4 w-4 text-[#DC2626]" />,
                }
              : t.tone === 'levelup'
              ? {
                  border: 'border-[#EAB308]',
                  bg: 'bg-[#141D2F] text-[#F4F7FB]',
                  accent: '#FACC15',
                  icon: <Sparkles className="h-4 w-4 text-[#FACC15]" />,
                }
              : {
                  border: 'border-[#1E293B]',
                  bg: 'bg-[#F4F7FB]',
                  accent: '#0284C7',
                  icon: <Info className="h-4 w-4 text-[#0284C7]" />,
                };

          return (
            <motion.div
              key={t.id}
              layout={!noMotion}
              initial={
                noMotion
                  ? { opacity: 1 }
                  : { opacity: 0, x: 36, scale: 0.92 }
              }
              animate={
                noMotion
                  ? { opacity: 1 }
                  : t.tone === 'gagal'
                  ? { opacity: 1, x: [0, -6, 6, -3, 0], scale: 1 }
                  : { opacity: 1, x: 0, scale: 1 }
              }
              exit={
                noMotion ? { opacity: 0 } : { opacity: 0, x: 32, scale: 0.94 }
              }
              transition={
                noMotion
                  ? { duration: 0 }
                  : t.tone === 'gagal'
                  ? { type: 'tween', duration: 0.34, ease: 'easeOut' }
                  : { type: 'spring', stiffness: 460, damping: 28, mass: 0.7 }
              }
              className={`pointer-events-auto relative overflow-hidden rounded-xl border-2 px-3.5 py-2.5 shadow-[0_4px_0_rgba(7,11,20,0.45)] ${styles.border} ${styles.bg} ${
                t.tone === 'levelup' ? 'text-[#F4F7FB]' : 'text-[#0F172A]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 shrink-0">{styles.icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-bold leading-snug">
                    {t.title}
                  </div>
                  {t.description && (
                    <div
                      className={`mt-0.5 text-xs ${
                        t.tone === 'levelup' ? 'text-[#CBD5E1]' : 'text-[#475569]'
                      }`}
                    >
                      {t.description}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDismiss(t.id)}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100 cursor-pointer"
                  aria-label="Tutup notifikasi"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Subtle bottom duration progress bar */}
              {!noMotion && (
                <motion.div
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{
                    duration: (t.durationMs ?? 3200) / 1000,
                    ease: 'linear',
                  }}
                  style={{
                    backgroundColor: styles.accent,
                    transformOrigin: 'left',
                  }}
                  className="absolute bottom-0 left-0 right-0 h-0.5 opacity-80"
                />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

/* ============================================================================
 * 12. TransitionOverlay — Fast ink-slash & speed-line cinematic screen wipe
 * ============================================================================ */
export interface TransitionOverlayProps {
  active: boolean;
  label?: string;
  accentColor?: string;
  effectiveQuality?: VfxQuality;
}

export const TransitionOverlay: React.FC<TransitionOverlayProps> = ({
  active,
  label,
  accentColor = '#DC2626',
  effectiveQuality = 'penuh',
}) => {
  if (effectiveQuality === 'nonaktif') return null;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center overflow-hidden bg-[#0B1120]"
          aria-hidden="true"
        >
          {/* Diagonal Ink Slash Wipe */}
          <motion.div
            initial={{ x: '-110%', skewX: -18 }}
            animate={{ x: '0%', skewX: -18 }}
            exit={{ x: '110%', skewX: -18 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            style={{ backgroundColor: accentColor }}
            className="absolute inset-y-0 left-[-15%] w-[130%] opacity-90"
          />

          {/* Speed lines SVG on full quality */}
          {effectiveQuality === 'penuh' && (
            <svg
              viewBox="0 0 800 450"
              className="absolute inset-0 h-full w-full opacity-35"
              preserveAspectRatio="none"
            >
              {[30, 85, 140, 210, 275, 330, 390, 420].map((y, idx) => (
                <line
                  key={y}
                  x1={idx % 2 === 0 ? 0 : 120}
                  y1={y}
                  x2={idx % 2 === 0 ? 680 : 800}
                  y2={y - 18}
                  stroke="#F4F7FB"
                  strokeWidth={idx % 3 === 0 ? 4 : 2}
                />
              ))}
            </svg>
          )}

          {label && (
            <motion.div
              initial={{ scale: 0.86, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.08, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 rounded-xl border-2 border-[#0F172A] bg-[#F4F7FB] px-6 py-2.5 font-display text-lg font-extrabold tracking-tight text-[#0F172A] shadow-[0_4px_0_#070B14]"
            >
              {label}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
