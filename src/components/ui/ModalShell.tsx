import React from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { soundFx } from '../../game/sound';
import { useVfx } from '../vfx/VfxContext';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  rightSlot,
  children,
  maxWidthClass = 'max-w-5xl',
}) => {
  const { effectiveQuality } = useVfx();
  const noMotion = effectiveQuality === 'nonaktif';

  return (
    <motion.div
      initial={noMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <motion.div
        initial={noMotion ? false : { opacity: 0, scale: 0.94, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={
          noMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 460, damping: 28, mass: 0.65 }
        }
        className={`parchment-panel flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl ${maxWidthClass}`}
      >
        {/* Top Deep Navy Blueprint Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#1E293B] bg-[#141D2F] px-5 py-3.5 text-[#F4F7FB]">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold tracking-tight text-[#F4F7FB] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#94A3B8] truncate">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {rightSlot}
            <motion.button
              type="button"
              whileHover={noMotion ? undefined : { scale: 1.06 }}
              whileTap={noMotion ? undefined : { scale: 0.92 }}
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#334155] bg-[#1E293B] text-[#F4F7FB] transition-colors hover:bg-[#DC2626] hover:border-[#DC2626] cursor-pointer"
              aria-label="Tutup jendela"
            >
              <X className="h-5 w-5" />
            </motion.button>
          </div>
        </div>

        {/* Scrollable Blueprint Body */}
        <div className="shinobi-scroll flex-1 overflow-y-auto bg-[#F4F7FB] p-5 sm:p-6">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
};
