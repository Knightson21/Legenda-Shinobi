import React, { useEffect, useState } from 'react';
import { CATEGORY_LABELS, ELEMENT_INFO } from '../../game/catalog';
import type { JutsuCategory } from '../../game/types';

export interface HandSealEvent {
  id: string;
  side: 'pemain' | 'musuh';
  category: JutsuCategory;
  jutsuName: string;
  durationMs: number;
}

const SEAL_SEQUENCE = [
  { id: 'tora', name: 'Tora', kanji: '寅' },
  { id: 'mi', name: 'Mi', kanji: '巳' },
  { id: 'tatsu', name: 'Tatsu', kanji: '辰' },
] as const;

function getSealAccent(category: JutsuCategory): { glow: string; rim: string; text: string } {
  if (category === 'taijutsu') {
    return { glow: '#FB7185', rim: '#F43F5E', text: '#FFE4E6' };
  }
  if (category === 'genjutsu') {
    return { glow: '#C084FC', rim: '#F43F5E', text: '#FCE7F3' };
  }
  if (category === 'bloodline') {
    return { glow: '#C084FC', rim: '#9333EA', text: '#F3E8FF' };
  }
  const info = ELEMENT_INFO[category];
  return { glow: info.color, rim: '#FDE047', text: '#FEF9C3' };
}

/**
 * Crisp SVG vector Ninja Saga hand-seal poses (Tora -> Mi -> Tatsu)
 */
const HandSealVector: React.FC<{ sealIdx: number; glowColor: string }> = ({
  sealIdx,
  glowColor,
}) => {
  const ink = '#1A110C';
  const skin = '#F3C7A4';
  const skinShadow = '#D69E76';

  return (
    <svg width="72" height="58" viewBox="0 0 72 58" aria-hidden="true">
      <defs>
        <radialGradient id={`hs_glow_${sealIdx}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="45%" stopColor={glowColor} stopOpacity="0.65" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Luminous Chakra Aura behind Hands */}
      <circle cx="36" cy="30" r="26" fill={`url(#hs_glow_${sealIdx})`} />
      <circle
        cx="36"
        cy="30"
        r="20"
        fill="none"
        stroke="#7DD3FC"
        strokeWidth="1.4"
        strokeDasharray="6 4"
        opacity="0.85"
      />

      {sealIdx === 0 && (
        /* TORA (Tiger): Twin index & middle fingers pointed straight upward, thumbs clasped */
        <g>
          {/* Wrist & Forearm Sleeves */}
          <path d="M12 52 L24 38 L31 44 L22 56 Z" fill="#1E2430" stroke={ink} strokeWidth="1.6" />
          <path d="M60 52 L48 38 L41 44 L50 56 Z" fill="#1E2430" stroke={ink} strokeWidth="1.6" />
          {/* Clasped Lower Palms */}
          <path
            d="M23 36 C22 28, 30 24, 36 26 C42 24, 50 28, 49 36 L44 45 L28 45 Z"
            fill={skin}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M27 38 L45 38 L43 44 L29 44 Z" fill={skinShadow} opacity="0.55" />
          {/* Vertical Twin Index + Middle Fingers (Classic Ninja Seal!) */}
          <rect x="31" y="7" width="5" height="23" rx="2.5" fill={skin} stroke={ink} strokeWidth="1.7" />
          <rect x="36" y="7" width="5" height="23" rx="2.5" fill={skin} stroke={ink} strokeWidth="1.7" />
          {/* Knuckle Interlock Lines */}
          <path d="M25 32 L32 34 M47 32 L40 34" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}

      {sealIdx === 1 && (
        /* MI (Serpent): Interlocked palms pressed tightly together horizontally */
        <g>
          <path d="M10 46 L24 34 L29 42 L18 54 Z" fill="#1E2430" stroke={ink} strokeWidth="1.6" />
          <path d="M62 46 L48 34 L43 42 L54 54 Z" fill="#1E2430" stroke={ink} strokeWidth="1.6" />
          {/* Interlocked Horizontal Fist Core */}
          <rect
            x="20"
            y="22"
            width="32"
            height="20"
            rx="8"
            fill={skin}
            stroke={ink}
            strokeWidth="1.8"
          />
          <path d="M22 32 L50 32 L48 40 L24 40 Z" fill={skinShadow} opacity="0.55" />
          {/* Interlaced Finger Ridges */}
          <path
            d="M27 22 L27 34 M33 21 L33 35 M39 21 L39 35 M45 22 L45 34"
            stroke={ink}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Rising Chakra Spark */}
          <polygon points="36,6 39,14 47,16 39,18 36,24 33,18 25,16 33,14" fill="#E0F2FE" opacity="0.9" />
        </g>
      )}

      {sealIdx === 2 && (
        /* TATSU (Dragon): Palms joined in triangular focus crest with blazing seal glow */
        <g>
          <path d="M12 52 L24 39 L30 45 L20 56 Z" fill="#1E2430" stroke={ink} strokeWidth="1.6" />
          <path d="M60 52 L48 39 L42 45 L52 56 Z" fill="#1E2430" stroke={ink} strokeWidth="1.6" />
          {/* Clenched Left & Right Hands Forming Crest */}
          <path
            d="M20 35 L36 16 L52 35 L44 45 L28 45 Z"
            fill={skin}
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M36 16 L36 45" stroke={ink} strokeWidth="1.6" />
          <path d="M26 30 L35 28 M46 30 L37 28" stroke={skinShadow} strokeWidth="2.0" strokeLinecap="round" />
          {/* Bright Cyan-Gold Chakra Release Spark */}
          <circle cx="36" cy="24" r="6" fill="#FFFFFF" opacity="0.92" />
          <path
            d="M36 8 L36 15 M21 20 L27 23 M51 20 L45 23"
            stroke="#FEF08A"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};

/**
 * Classic Ninja Saga Brown Inset Hand-Seal Cut-In Box.
 * Flashes rapidly near the caster during jutsu hand-seal formation (Tora -> Mi -> Tatsu).
 */
export const HandSealCutInBox: React.FC<{
  sealEvent: HandSealEvent | null;
  inlinePreview?: boolean;
}> = ({ sealEvent, inlinePreview = false }) => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!sealEvent) return;
    setStepIdx(0);
    const stepMs = Math.max(95, Math.floor(sealEvent.durationMs / 3));
    const t1 = window.setTimeout(() => setStepIdx(1), stepMs);
    const t2 = window.setTimeout(() => setStepIdx(2), stepMs * 2);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [sealEvent]);

  if (!sealEvent) return null;

  const currentSeal = SEAL_SEQUENCE[stepIdx] ?? SEAL_SEQUENCE[0];
  const accent = getSealAccent(sealEvent.category);
  const posClass = inlinePreview
    ? 'relative'
    : sealEvent.side === 'pemain'
    ? 'pointer-events-none absolute left-4 top-14 z-40 sm:left-8'
    : 'pointer-events-none absolute right-4 top-14 z-40 sm:right-8';

  return (
    <div className={posClass}>
      <div
        className="flex items-center gap-2.5 overflow-hidden rounded-lg border-2 border-[#D9A74A] bg-gradient-to-b from-[#4A3020] via-[#311E14] to-[#1D110C] px-2.5 py-2 shadow-[0_6px_22px_rgba(0,0,0,0.65)]"
        style={{
          boxShadow: `0 0 18px ${accent.glow}55, inset 0 1px 0 rgba(254,240,138,0.32)`,
        }}
      >
        {/* Classic Brown Framed Hand-Seal Portrait Square */}
        <div className="relative flex h-[60px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded border border-[#9B7542] bg-gradient-to-br from-[#613E27] to-[#24150E]">
          <HandSealVector sealIdx={stepIdx} glowColor={accent.glow} />
          <span className="pointer-events-none absolute bottom-0.5 right-1 font-display text-[11px] font-black text-[#FEF08A] drop-shadow-[0_1px_1px_#000]">
            {currentSeal.kanji}
          </span>
        </div>

        {/* Seal Name & Element Label */}
        <div className="min-w-0 pr-1">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FDE047]">
            <span>Segel {currentSeal.name}</span>
            <span className="text-[#C7A77C]">·</span>
            <span className="text-[#93C5FD]">{CATEGORY_LABELS[sealEvent.category]}</span>
          </div>
          <div className="mt-0.5 max-w-[160px] truncate font-display text-xs font-extrabold text-[#FFFBEB]">
            {sealEvent.jutsuName}
          </div>
          {/* 3-Step Seal Sequence Progress Dots */}
          <div className="mt-1.5 flex items-center gap-1">
            {SEAL_SEQUENCE.map((s, idx) => (
              <span
                key={s.id}
                className={`rounded px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold transition-colors ${
                  idx <= stepIdx
                    ? 'bg-[#D9A74A] text-[#1A110C]'
                    : 'bg-[#1D110C]/80 text-[#9B816A]'
                }`}
              >
                {s.kanji}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Classic Ninja Saga Cyan Chakra Focus Ring (seen around caster right before jutsu launch).
 */
export const ChakraFocusRingSvg: React.FC<{
  accentColor?: string;
  size?: number;
  progress?: number;
}> = ({ accentColor = '#38BDF8', size = 128, progress = 0.5 }) => {
  const pulse = 0.72 + Math.sin(progress * Math.PI) * 0.42;
  const spin = Math.round(progress * 165);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      aria-hidden="true"
      style={{
        transform: `scale(${pulse.toFixed(3)})`,
      }}
    >
      <defs>
        <radialGradient id="chakra_focus_core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="64" cy="64" r="56" fill="url(#chakra_focus_core)" />

      {/* Outer Cyan Expanding Chakra Ring */}
      <g transform={`rotate(${spin} 64 64)`}>
        <circle
          cx="64"
          cy="64"
          r="50"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="4.2"
          strokeDasharray="22 10"
          opacity="0.94"
        />
        <circle
          cx="64"
          cy="64"
          r="42"
          fill="none"
          stroke="#E0F2FE"
          strokeWidth="2.2"
          opacity="0.88"
        />
      </g>

      {/* Inner Counter-Rotating Elemental Seal Ring */}
      <g transform={`rotate(${-spin * 1.2} 64 64)`}>
        <circle
          cx="64"
          cy="64"
          r="33"
          fill="none"
          stroke={accentColor}
          strokeWidth="2.8"
          strokeDasharray="12 8"
          opacity="0.92"
        />
        <polygon
          points="64,18 103,86 25,86"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          opacity="0.72"
        />
        <polygon
          points="64,110 103,42 25,42"
          fill="none"
          stroke="#7DD3FC"
          strokeWidth="1.6"
          opacity="0.72"
        />
      </g>
    </svg>
  );
};
