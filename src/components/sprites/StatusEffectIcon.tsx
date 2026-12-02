import React from 'react';
import type { StatusEffectType } from '../../game/types';

interface StatusEffectIconProps {
  type: StatusEffectType;
  size?: number;
  className?: string;
}

const STATUS_STYLE: Record<
  StatusEffectType,
  { bg: string; border: string; fg: string; accent: string; label: string }
> = {
  bakar: { bg: '#7C2D12', border: '#FB923C', fg: '#FEF08A', accent: '#F97316', label: 'Terbakar' },
  racun: { bg: '#3B0764', border: '#C084FC', fg: '#E9D5FF', accent: '#A855F7', label: 'Racun' },
  pingsan: { bg: '#713F12', border: '#FACC15', fg: '#FEF9C3', accent: '#F59E0B', label: 'Pingsan' },
  beku: { bg: '#0C4A6E', border: '#38BDF8', fg: '#E0F2FE', accent: '#0EA5E9', label: 'Beku' },
  berdarah: { bg: '#7F1D1D', border: '#F87171', fg: '#FEE2E2', accent: '#EF4444', label: 'Berdarah' },
  lemah_serang: { bg: '#4C1D95', border: '#F472B6', fg: '#FCE7F3', accent: '#EC4899', label: 'Serangan Turun' },
  lemah_tahan: { bg: '#78350F', border: '#FBBF24', fg: '#FEF3C7', accent: '#D97706', label: 'Pertahanan Retak' },
  perisai: { bg: '#064E3B', border: '#34D399', fg: '#D1FAE5', accent: '#10B981', label: 'Perisai' },
  tingkat_serang: { bg: '#991B1B', border: '#FBBF24', fg: '#FEF08A', accent: '#F97316', label: 'Serangan Naik' },
  regenerasi: { bg: '#14532D', border: '#4ADE80', fg: '#DCFCE7', accent: '#22C55E', label: 'Regenerasi' },
};

export const STATUS_SHORT_LABEL: Record<StatusEffectType, string> = {
  bakar: 'Bakar',
  racun: 'Racun',
  pingsan: 'Pingsan',
  beku: 'Beku',
  berdarah: 'Darah',
  lemah_serang: 'ATK-',
  lemah_tahan: 'DEF-',
  perisai: 'Perisai',
  tingkat_serang: 'ATK+',
  regenerasi: 'Regen',
};

/**
 * Crisp bespoke HD micro-icons for all 10 combat status effects.
 */
export const StatusEffectIcon: React.FC<StatusEffectIconProps> = ({
  type,
  size = 16,
  className = '',
}) => {
  const st = STATUS_STYLE[type];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={st.label}
    >
      <rect
        x="1"
        y="1"
        width="18"
        height="18"
        rx="4"
        fill={st.bg}
        stroke={st.border}
        strokeWidth="1.4"
      />

      {type === 'bakar' && (
        <path
          d="M10.4 3.6C12.7 6.3 14.3 8.1 13.8 11.1C13.5 13.5 11.7 15.2 9.7 15.2C7.4 15.2 5.9 13.4 6.3 11C6.6 9.3 7.9 8.3 8.3 6.8C9 8 9.6 7.1 10.4 3.6Z"
          fill={st.fg}
        />
      )}

      {type === 'racun' && (
        <g>
          <path
            d="M10 4.2C7.8 7.5 6.3 9.4 6.3 11.8C6.3 14 7.9 15.6 10 15.6C12.1 15.6 13.7 14 13.7 11.8C13.7 9.4 12.2 7.5 10 4.2Z"
            fill={st.accent}
            stroke={st.fg}
            strokeWidth="0.9"
          />
          <circle cx="8.8" cy="11.6" r="1.1" fill={st.fg} />
          <circle cx="11.4" cy="12.7" r="0.8" fill={st.fg} />
        </g>
      )}

      {type === 'pingsan' && (
        <g>
          <ellipse cx="10" cy="10.8" rx="6.2" ry="3.2" fill="none" stroke={st.border} strokeWidth="1.3" strokeDasharray="3 2" />
          <polygon points="10,3.2 11.1,6.1 14.1,6.6 11.1,7.5 10,10.2 8.9,7.5 5.9,6.6 8.9,6.1" fill={st.fg} />
          <circle cx="15" cy="12.5" r="1.3" fill={st.fg} />
          <circle cx="5.2" cy="12.5" r="1.1" fill={st.accent} />
        </g>
      )}

      {type === 'beku' && (
        <g stroke={st.fg} strokeWidth="1.4" strokeLinecap="round">
          <line x1="10" y1="3.8" x2="10" y2="16.2" />
          <line x1="4.6" y1="7" x2="15.4" y2="13" />
          <line x1="15.4" y1="7" x2="4.6" y2="13" />
          <circle cx="10" cy="10" r="2" fill={st.accent} stroke="none" />
        </g>
      )}

      {type === 'berdarah' && (
        <g>
          <path
            d="M8.4 4.5C6.8 7 5.7 8.4 5.7 10.2C5.7 11.8 6.9 13 8.4 13C9.9 13 11.1 11.8 11.1 10.2C11.1 8.4 10 7 8.4 4.5Z"
            fill={st.accent}
            stroke={st.fg}
            strokeWidth="0.8"
          />
          <path
            d="M13 8.5C11.9 10.3 11.2 11.3 11.2 12.6C11.2 13.7 12 14.6 13 14.6C14 14.6 14.8 13.7 14.8 12.6C14.8 11.3 14.1 10.3 13 8.5Z"
            fill={st.fg}
          />
        </g>
      )}

      {type === 'lemah_serang' && (
        <g fill="none" stroke={st.fg} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 6.5 L13.5 13.5" />
          <path d="M13.5 9.2 V13.5 H9.2" />
          <path d="M5.5 12.5 L7.8 10.2" stroke={st.border} strokeWidth="1.3" />
        </g>
      )}

      {type === 'lemah_tahan' && (
        <g>
          <path
            d="M10 4.2 L15 6.2 V10.5 C15 13.4 12.7 15.2 10 16.2 C7.3 15.2 5 13.4 5 10.5 V6.2 Z"
            fill={st.accent}
            stroke={st.fg}
            strokeWidth="1"
          />
          <path d="M10.8 5.8 L8.8 10.2 L11.4 10.8 L9.2 15" fill="none" stroke="#1F120A" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {type === 'perisai' && (
        <path
          d="M10 4 L15.2 6.2 V10.4 C15.2 13.5 12.8 15.4 10 16.4 C7.2 15.4 4.8 13.5 4.8 10.4 V6.2 Z"
          fill={st.accent}
          stroke={st.fg}
          strokeWidth="1.2"
        />
      )}

      {type === 'tingkat_serang' && (
        <g fill="none" stroke={st.fg} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 14 L13.5 6.5" />
          <path d="M8.8 6.5 H13.5 V11.2" />
        </g>
      )}

      {type === 'regenerasi' && (
        <g fill={st.fg}>
          <rect x="8.3" y="4.5" width="3.4" height="11" rx="0.9" />
          <rect x="4.5" y="8.3" width="11" height="3.4" rx="0.9" />
        </g>
      )}
    </svg>
  );
};
