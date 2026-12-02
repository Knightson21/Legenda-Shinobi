import React from 'react';
import { ELEMENT_INFO } from '../../game/catalog';
import type { ElementType } from '../../game/types';
import type { RigAnimState } from './shinobiRigEngine';

interface MonsterHuntStageSpriteProps {
  name: string;
  imageUrl: string;
  element: ElementType;
  animState: RigAnimState;
  hpRatio: number;
  hitFlash?: boolean;
  silhouetteMode?: boolean;
  size?: number;
}

const ELEMENT_GLOW: Record<ElementType, { ring: string; aura: string; badge: string }> = {
  api: { ring: '#EF4444', aura: 'rgba(239,68,68,0.42)', badge: '#DC2626' },
  air: { ring: '#38BDF8', aura: 'rgba(56,189,248,0.42)', badge: '#0284C7' },
  petir: { ring: '#FACC15', aura: 'rgba(250,204,21,0.46)', badge: '#CA8A04' },
  angin: { ring: '#34D399', aura: 'rgba(52,211,153,0.42)', badge: '#059669' },
  tanah: { ring: '#F59E0B', aura: 'rgba(245,158,11,0.42)', badge: '#B45309' },
};

/**
 * Monster Hunter Rise-inspired HD Yokai Boss stage renderer for BattleScreen.
 * Replaces tiny humanoid sheet sprites for Hunting Hall & Story Hunt monsters
 * with dramatic breathing, lunge, hit-flash, Rage (Amukan), and part-break cues.
 */
export const MonsterHuntStageSprite: React.FC<MonsterHuntStageSpriteProps> = ({
  name,
  imageUrl,
  element,
  animState,
  hpRatio,
  hitFlash = false,
  silhouetteMode = false,
  size = 208,
}) => {
  const palette = ELEMENT_GLOW[element];
  const isDead = animState === 'dead';
  const isEnraged = !isDead && hpRatio <= 0.45;
  const isPartBroken = !isDead && hpRatio <= 0.65;
  const isAttack = animState === 'attack' || animState === 'run';
  const isCast = animState === 'cast' || animState === 'anticipation';
  const isHit = animState === 'hit' || hitFlash;

  const width = Math.round(size * 1.12);
  const height = Math.round(size * 0.96);

  const transformStyle = isDead
    ? 'translate3d(10px, 14px, 0) rotate(8deg) scale(0.92)'
    : isAttack
    ? 'translate3d(-24px, -6px, 0) scale(1.08) rotate(-3deg)'
    : isCast
    ? 'translate3d(0, -8px, 0) scale(1.06)'
    : isHit
    ? 'translate3d(12px, -3px, 0) scale(0.97) rotate(3deg)'
    : 'translate3d(0, 0, 0) scale(1)';

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-end select-none ${
        isDead ? 'opacity-45 grayscale' : ''
      }`}
      style={{ width, height }}
    >
      {/* Grounded Monster Shadow + Kamura Elemental Hunting Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full"
        style={{
          width: Math.round(width * 0.94),
          height: 22,
          background:
            'radial-gradient(ellipse at center, rgba(5,8,15,0.82) 0%, rgba(5,8,15,0.22) 68%, transparent 100%)',
        }}
      />
      {!isDead && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-dashed ${
            isEnraged ? 'animate-pulse' : ''
          }`}
          style={{
            width: Math.round(width * 0.96),
            height: 24,
            borderColor: isEnraged ? '#EF4444' : palette.ring,
            boxShadow: `0 0 18px ${isEnraged ? 'rgba(239,68,68,0.68)' : palette.aura}`,
            opacity: isCast || isEnraged ? 0.95 : 0.65,
          }}
        />
      )}

      {/* Rage / Cast Overdrive Aura Halo Behind Monster */}
      {!isDead && (isEnraged || isCast) && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-3xl animate-pulse"
          style={{
            background: `radial-gradient(ellipse at 50% 52%, ${
              isEnraged ? 'rgba(220,38,38,0.44)' : palette.aura
            } 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Main HD Yokai Monster Frame */}
      <div
        className={`relative h-full w-full overflow-hidden rounded-2xl border-2 bg-[#0B1120] transition-transform duration-150 ${
          !isDead && animState === 'idle' ? 'anim-breathe' : ''
        }`}
        style={{
          transform: transformStyle,
          borderColor: isHit
            ? '#FFFFFF'
            : isEnraged
            ? '#EF4444'
            : isCast
            ? '#FDE047'
            : '#D99B26',
          boxShadow: isHit
            ? '0 0 28px rgba(255,255,255,0.9), 0 10px 24px rgba(0,0,0,0.75)'
            : isEnraged
            ? '0 0 26px rgba(239,68,68,0.65), 0 10px 24px rgba(0,0,0,0.78)'
            : `0 0 18px ${palette.aura}, 0 10px 24px rgba(0,0,0,0.75)`,
        }}
      >
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          draggable={false}
          className="h-full w-full object-cover object-center"
          style={{
            transform: 'scaleX(-1)', // Face player team on the left
            filter: silhouetteMode
              ? 'brightness(0)'
              : hitFlash
              ? 'brightness(2.8) contrast(1.4) saturate(0)'
              : isEnraged
              ? 'contrast(1.12) saturate(1.18)'
              : 'contrast(1.06)',
          }}
        />

        {/* Atmospheric Vignette & Elemental Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(180deg, rgba(9,13,22,0.12) 0%, transparent 32%, transparent 66%, rgba(9,13,22,0.78) 100%)`,
          }}
        />

        {/* Top-Left Monster Hunter Status Badges (Amukan / Bagian Retak) */}
        {!isDead && (
          <div className="pointer-events-none absolute left-1.5 top-1.5 flex flex-col gap-1">
            {isEnraged && (
              <span className="rounded bg-[#DC2626]/95 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow">
                AMUKAN!
              </span>
            )}
            {isPartBroken && (
              <span className="rounded bg-[#0F172A]/90 px-1.5 py-0.5 text-[9px] font-bold text-[#FDE047] border border-[#D99B26]/70">
                Bagian Retak
              </span>
            )}
          </div>
        )}

        {/* Bottom-Right Elemental Crest Tag */}
        {!isDead && (
          <div
            className="pointer-events-none absolute bottom-1.5 right-1.5 rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white shadow"
            style={{ backgroundColor: `${palette.badge}E6` }}
          >
            {ELEMENT_INFO[element].name}
          </div>
        )}

        {/* Crisp Impact Katakana Burst on Hit */}
        {hitFlash && !silhouetteMode && (
          <div className="pointer-events-none absolute right-2 top-2 font-display text-xl font-black italic text-[#EF4444] drop-shadow-[0_0_6px_#FFFFFF]">
            ガッ!
          </div>
        )}
      </div>
    </div>
  );
};
