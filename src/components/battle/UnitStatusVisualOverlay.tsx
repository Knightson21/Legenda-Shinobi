import React from 'react';
import type { ActiveStatusEffect } from '../../game/types';

interface UnitStatusVisualOverlayProps {
  statuses: ActiveStatusEffect[];
  isAlive: boolean;
  /** Optional explicit flags for Bestiary preview testing */
  forceStunned?: boolean;
  forceFrozen?: boolean;
  compact?: boolean;
}

/**
 * Renders tactile on-character status animations directly over shinobi & enemy sprites:
 * - Pingsan (Stun): Orbiting 4-point golden dizzy stars + swirling dizzy rings above head + pulsing crimson-indigo mental seal ring + floating label
 * - Beku (Freeze): Translucent faceted cyan ice crystal encasing the unit + frost sparkles
 * - Perisai (Shield): Protective jade-cyan energy barrier arc
 * - Bakar / Racun: Subtle rising ember / toxic droplet aura cues
 */
export const UnitStatusVisualOverlay: React.FC<UnitStatusVisualOverlayProps> = ({
  statuses,
  isAlive,
  forceStunned = false,
  forceFrozen = false,
  compact = false,
}) => {
  if (!isAlive) return null;

  const hasStun = forceStunned || statuses.some((s) => s.type === 'pingsan');
  const hasFreeze = forceFrozen || statuses.some((s) => s.type === 'beku');
  const hasShield = statuses.some((s) => s.type === 'perisai');
  const hasBurn = statuses.some((s) => s.type === 'bakar');
  const hasPoison = statuses.some((s) => s.type === 'racun');

  if (!hasStun && !hasFreeze && !hasShield && !hasBurn && !hasPoison) {
    return null;
  }

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible" aria-hidden="true">
      {/* === STUN (PINGSAN): Dizzy Orbiting Stars + Spiral Halo + Mental Seal Ring === */}
      {hasStun && (
        <>
          {/* Orbiting Dizzy Halo & 3 Golden Stars above the character's head */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 ${
              compact ? '-top-3 w-20 h-10' : '-top-5 w-24 h-12'
            }`}
          >
            <svg viewBox="0 0 110 54" className="h-full w-full overflow-visible">
              {/* Tilted spiral dizzy track */}
              <ellipse
                cx="55"
                cy="28"
                rx="40"
                ry="12"
                fill="none"
                stroke="#FDE047"
                strokeWidth="2"
                strokeDasharray="6 4"
                opacity="0.88"
              />
              <ellipse
                cx="55"
                cy="28"
                rx="28"
                ry="8"
                fill="none"
                stroke="#C084FC"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                opacity="0.78"
              />
            </svg>

            {/* Spinning star orbit ring */}
            <div className="anim-stun-orbit absolute inset-0 flex items-center justify-center">
              <svg viewBox="0 0 110 54" className="h-full w-full overflow-visible">
                {/* Star 1 (Left-Front) */}
                <polygon
                  points="18,22 20.5,27 26,28 20.5,29.5 18,35 15.5,29.5 10,28 15.5,27"
                  fill="#FEF08A"
                  stroke="#92400E"
                  strokeWidth="1.1"
                />
                {/* Star 2 (Top-Center) */}
                <polygon
                  points="55,7 57.5,12.5 63,14 57.5,15.5 55,21 52.5,15.5 47,14 52.5,12.5"
                  fill="#FACC15"
                  stroke="#713F12"
                  strokeWidth="1.1"
                />
                {/* Star 3 (Right-Back) */}
                <polygon
                  points="92,22 94.5,27 100,28 94.5,29.5 92,35 89.5,29.5 84,28 89.5,27"
                  fill="#FDE047"
                  stroke="#92400E"
                  strokeWidth="1.1"
                />
              </svg>
            </div>

            {/* Crisp Stun indicator banner */}
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded border border-[#FACC15]/80 bg-[#1B1229]/92 px-1.5 py-0.5 font-display text-[9px] font-black uppercase tracking-wider text-[#FEF08A] shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
              PINGSAN
            </div>
          </div>

          {/* Pulsing Genjutsu / Mental Seal Ring wrapping torso */}
          <div className="anim-genjutsu-pulse absolute inset-x-1 top-1/2 -translate-y-1/2">
            <svg viewBox="0 0 120 56" className="w-full overflow-visible">
              <ellipse
                cx="60"
                cy="28"
                rx="52"
                ry="16"
                fill="none"
                stroke="#C084FC"
                strokeWidth="2.2"
                strokeDasharray="10 5"
                opacity="0.82"
              />
              <ellipse
                cx="60"
                cy="28"
                rx="44"
                ry="12"
                fill="none"
                stroke="#F43F5E"
                strokeWidth="1.5"
                opacity="0.72"
              />
            </svg>
          </div>
        </>
      )}

      {/* === FREEZE (BEKU): Translucent Faceted Ice Crystal Prison === */}
      {hasFreeze && (
        <div className="anim-freeze-pulse absolute inset-0 flex items-center justify-center">
          <svg viewBox="0 0 120 140" className="h-full w-full overflow-visible">
            <polygon
              points="60,10 100,36 94,118 60,132 24,118 18,38"
              fill="#38BDF8"
              fillOpacity="0.28"
              stroke="#BAE6FD"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polygon
              points="60,10 100,36 60,54 18,38"
              fill="#E0F2FE"
              fillOpacity="0.32"
            />
            <line x1="60" y1="54" x2="60" y2="132" stroke="#E0F2FE" strokeWidth="1.5" opacity="0.6" />
            <polygon points="28,28 31,34 37,35 31,37 28,43 25,37 19,35 25,34" fill="#FFFFFF" opacity="0.9" />
            <polygon points="88,82 90,86 94,87 90,89 88,93 86,89 82,87 86,86" fill="#E0F2FE" opacity="0.85" />
          </svg>
        </div>
      )}

      {/* === SHIELD (PERISAI): Protective Jade-Cyan Energy Arc === */}
      {hasShield && !hasFreeze && (
        <svg viewBox="0 0 120 130" className="absolute inset-0 h-full w-full overflow-visible">
          <ellipse
            cx="60"
            cy="68"
            rx="48"
            ry="54"
            fill="#10B981"
            fillOpacity="0.1"
            stroke="#34D399"
            strokeWidth="2"
            strokeDasharray="14 6"
            opacity="0.78"
          />
        </svg>
      )}

      {/* === BURN / POISON Subtle Corner Auras === */}
      {hasBurn && (
        <svg viewBox="0 0 120 130" className="absolute inset-0 h-full w-full overflow-visible">
          <path
            d="M28 112 C24 102 30 94 34 88 C38 96 40 104 34 114 Z"
            fill="#F97316"
            opacity="0.72"
          />
          <path
            d="M88 106 C84 96 90 90 94 84 C98 92 98 100 92 108 Z"
            fill="#FACC15"
            opacity="0.72"
          />
        </svg>
      )}
      {hasPoison && (
        <svg viewBox="0 0 120 130" className="absolute inset-0 h-full w-full overflow-visible">
          <circle cx="24" cy="54" r="4" fill="#A855F7" opacity="0.65" />
          <circle cx="96" cy="46" r="3.5" fill="#C084FC" opacity="0.65" />
          <circle cx="88" cy="76" r="2.8" fill="#A855F7" opacity="0.58" />
        </svg>
      )}
    </div>
  );
};
