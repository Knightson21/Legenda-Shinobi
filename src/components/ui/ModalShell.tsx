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
        className={`parchment-panel flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl ${maxWidthClass}`}
      >
        {/* Classic Ninja Saga Walnut Wood & Bronze Scroll Header */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-[#1A120B] bg-gradient-to-b from-[#6B4426] via-[#54341C] to-[#3E2412] px-5 py-3 text-[#FFF7E6] shadow-[inset_0_1px_0_rgba(255,235,195,0.28)]">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="h-8 w-1.5 shrink-0 rounded-full border border-[#1A120B] bg-gradient-to-b from-[#FDE047] via-[#D99B26] to-[#B91C1C]"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#FFF7E6] drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)] truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs font-medium text-[#E7CFA7] truncate">{subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {rightSlot}
            <motion.button
              type="button"
              whileHover={noMotion ? undefined : { scale: 1.07 }}
              whileTap={noMotion ? undefined : { scale: 0.92 }}
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#1A120B] bg-gradient-to-b from-[#E55342] via-[#C93626] to-[#941E12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_2px_4px_rgba(0,0,0,0.4)] transition-all hover:brightness-110 cursor-pointer"
              aria-label="Tutup jendela"
            >
              <X className="h-5 w-5 stroke-[2.75]" />
            </motion.button>
          </div>
        </div>

        {/* Scrollable Warm Ninja Saga Parchment Interior */}
        <div className="shinobi-scroll flex-1 overflow-y-auto bg-gradient-to-b from-[#EFE0C3] to-[#E4CAA0] p-4 sm:p-5 text-[#24160B]">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
};
