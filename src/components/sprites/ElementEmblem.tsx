import React from 'react';
import type { JutsuCategory } from '../../game/types';

interface ElementEmblemProps {
  category: JutsuCategory | 'kinjutsu';
  size?: number;
  className?: string;
}

const EMBLEM_COLORS: Record<
  JutsuCategory | 'kinjutsu',
  { bg: string; bgDark: string; ring: string; fg: string; accent: string; label: string }
> = {
  api: {
    bg: '#991B1B',
    bgDark: '#450A0A',
    ring: '#FB923C',
    fg: '#FEF08A',
    accent: '#F97316',
    label: 'Elemen Api',
  },
  air: {
    bg: '#0369A1',
    bgDark: '#082F49',
    ring: '#38BDF8',
    fg: '#E0F2FE',
    accent: '#0EA5E9',
    label: 'Elemen Air',
  },
  petir: {
    bg: '#854D0E',
    bgDark: '#271503',
    ring: '#FACC15',
    fg: '#FEF9C3',
    accent: '#FDE047',
    label: 'Elemen Petir',
  },
  angin: {
    bg: '#047857',
    bgDark: '#022C22',
    ring: '#34D399',
    fg: '#D1FAE5',
    accent: '#10B981',
    label: 'Elemen Angin',
  },
  tanah: {
    bg: '#78350F',
    bgDark: '#271104',
    ring: '#F59E0B',
    fg: '#FDE68A',
    accent: '#D97706',
    label: 'Elemen Tanah',
  },
  taijutsu: {
    bg: '#881337',
    bgDark: '#310412',
    ring: '#FB7185',
    fg: '#FFE4E6',
    accent: '#F43F5E',
    label: 'Taijutsu',
  },
  genjutsu: {
    bg: '#581C87',
    bgDark: '#1E0836',
    ring: '#F43F5E',
    fg: '#FCE7F3',
    accent: '#C084FC',
    label: 'Genjutsu',
  },
  bloodline: {
    bg: '#4C1D95',
    bgDark: '#1E0A42',
    ring: '#C084FC',
    fg: '#F3E8FF',
    accent: '#A855F7',
    label: 'Garis Darah',
  },
  kinjutsu: {
    bg: '#3B0764',
    bgDark: '#130221',
    ring: '#FACC15',
    fg: '#FEF08A',
    accent: '#EAB308',
    label: 'Kinjutsu Terlarang',
  },
};

/**
 * Crisp HD geometric shinobi elemental & school emblem medallion
 * (5 Elements + Taijutsu + Genjutsu + Bloodline + Kinjutsu).
 */
export const ElementEmblem: React.FC<ElementEmblemProps> = ({
  category,
  size = 18,
  className = '',
}) => {
  const pal = EMBLEM_COLORS[category] ?? EMBLEM_COLORS.taijutsu;
  const gradId = `emb_${category}_${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={pal.label}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor={pal.bg} />
          <stop offset="100%" stopColor={pal.bgDark} />
        </radialGradient>
      </defs>

      {/* Outer ink rim & metallic ring */}
      <circle cx="14" cy="14" r="12.6" fill="#090D16" />
      <circle cx="14" cy="14" r="11.4" fill={`url(#${gradId})`} stroke={pal.ring} strokeWidth="1.6" />
      {/* Top specular highlight arc */}
      <path
        d="M7.5 7.8 A 9 9 0 0 1 20.5 7.8"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.24"
        strokeWidth="1.1"
        strokeLinecap="round"
      />

      {category === 'api' && (
        <g>
          <path
            d="M14.6 5.2C17.8 8.8 20.2 11.4 19.6 15.6C19.1 19.2 16.4 21.5 13.5 21.5C10.1 21.5 8 18.8 8.6 15.4C9 12.9 10.9 11.5 11.4 9.4C12.3 11 13.4 9.8 14.6 5.2Z"
            fill={pal.accent}
            stroke="#090D16"
            strokeWidth="0.9"
          />
          <path
            d="M14.2 10.5C15.9 12.8 17 14.4 16.6 16.8C16.2 18.8 14.7 19.9 13.2 19.9C11.5 19.9 10.6 18.4 11 16.6C11.3 15.1 12.8 14 14.2 10.5Z"
            fill={pal.fg}
          />
        </g>
      )}

      {category === 'air' && (
        <g>
          <path
            d="M14 5.5C10.6 10.2 8.2 13 8.2 16.2C8.2 19.4 10.8 21.8 14 21.8C17.2 21.8 19.8 19.4 19.8 16.2C19.8 13 17.4 10.2 14 5.5Z"
            fill={pal.accent}
            stroke="#090D16"
            strokeWidth="0.9"
          />
          <path
            d="M12.2 17.4C11.6 16.1 12 14.4 13.1 12.9C12.8 14.8 13.6 16.2 15 17C14.1 17.7 12.8 18 12.2 17.4Z"
            fill={pal.fg}
          />
        </g>
      )}

      {category === 'petir' && (
        <polygon
          points="15.8,4.8 8.4,14.5 13.4,14.5 11.2,23 19.8,12.6 14.5,12.6"
          fill={pal.fg}
          stroke="#090D16"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      )}

      {category === 'angin' && (
        <g fill="none" stroke={pal.fg} strokeWidth="2.2" strokeLinecap="round">
          <path d="M6.4 11H15.6C17.4 11 18.4 9.9 18.4 8.6C18.4 7.3 17.3 6.4 15.9 6.4" />
          <path d="M5.8 15H18.8C20.5 15 21.6 16.1 21.6 17.4C21.6 18.7 20.5 19.8 19 19.8" />
          <path d="M8.8 18.8H14.6" stroke={pal.ring} strokeWidth="1.8" />
        </g>
      )}

      {category === 'tanah' && (
        <g>
          <polygon
            points="14,5.8 21.2,11.8 18.8,20.4 9.2,20.4 6.8,11.8"
            fill={pal.accent}
            stroke="#090D16"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <polygon points="14,5.8 21.2,11.8 14,13.6 6.8,11.8" fill={pal.fg} opacity="0.88" />
          <path d="M14 13.6 L14 20.4" stroke="#090D16" strokeWidth="1" opacity="0.5" />
        </g>
      )}

      {category === 'taijutsu' && (
        <g>
          <polygon
            points="14,5.2 16.2,10.6 22,9.5 18,14 22,18.5 16.2,17.4 14,22.8 11.8,17.4 6,18.5 10,14 6,9.5 11.8,10.6"
            fill={pal.fg}
            stroke="#090D16"
            strokeWidth="0.85"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="2.6" fill={pal.accent} />
        </g>
      )}

      {category === 'genjutsu' && (
        <g>
          {/* Hypnotic crimson-indigo eye */}
          <path
            d="M4.8 14 C7.8 9.2, 20.2 9.2, 23.2 14 C20.2 18.8, 7.8 18.8, 4.8 14 Z"
            fill="#F43F5E"
            stroke="#090D16"
            strokeWidth="1.1"
          />
          <circle cx="14" cy="14" r="4.2" fill="#991B1B" stroke="#FCE7F3" strokeWidth="0.9" />
          <circle cx="14" cy="14" r="1.8" fill="#090D16" />
          <circle cx="14" cy="10.8" r="0.9" fill="#090D16" />
          <circle cx="16.8" cy="15.5" r="0.9" fill="#090D16" />
          <circle cx="11.2" cy="15.5" r="0.9" fill="#090D16" />
          <circle cx="12.9" cy="12.9" r="0.7" fill="#FFFFFF" />
        </g>
      )}

      {category === 'bloodline' && (
        <g>
          <circle cx="14" cy="14" r="6.4" fill="none" stroke={pal.fg} strokeWidth="1.7" />
          <circle cx="14" cy="14" r="2.6" fill={pal.fg} />
          <circle cx="14" cy="7.8" r="1.4" fill={pal.ring} />
          <circle cx="19.3" cy="17.1" r="1.4" fill={pal.ring} />
          <circle cx="8.7" cy="17.1" r="1.4" fill={pal.ring} />
        </g>
      )}

      {category === 'kinjutsu' && (
        <g>
          <polygon
            points="14,5 16.5,11 22.8,11.3 17.9,15.3 19.4,21.4 14,17.9 8.6,21.4 10.1,15.3 5.2,11.3 11.5,11"
            fill={pal.fg}
            stroke="#090D16"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="2.7" fill={pal.bgDark} stroke={pal.ring} strokeWidth="0.9" />
        </g>
      )}
    </svg>
  );
};
