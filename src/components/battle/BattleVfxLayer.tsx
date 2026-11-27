import React from 'react';
import type { SkillAssetId } from '../../game/assetRegistry';
import type { FloatingText, JutsuCategory, VfxEvent } from '../../game/types';
import { SkillVfxSprite } from '../sprites/SkillAssetComponents';
import { ParticleBurst, type SakugaThemeColor, Shockwave } from '../vfx/SakugaPrimitives';

interface VfxBurstProps {
  category: JutsuCategory | 'heal' | 'slash';
  eventKey: number;
  skillAssetId?: SkillAssetId;
  fromSide?: 'pemain' | 'musuh';
}

function mapCategoryToSakugaTheme(category: JutsuCategory | 'heal' | 'slash'): SakugaThemeColor {
  switch (category) {
    case 'api':
      return 'api';
    case 'air':
      return 'air';
    case 'petir':
      return 'petir';
    case 'angin':
    case 'heal':
      return 'angin';
    case 'tanah':
      return 'tanah';
    case 'bloodline':
      return 'bloodline';
    case 'taijutsu':
      return 'emas';
    default:
      return 'tinta';
  }
}

const LAYER_PALETTE: Record<
  JutsuCategory | 'heal' | 'slash',
  { glow: string; primary: string; secondary: string; core: string; ink: string }
> = {
  api: {
    glow: 'rgba(234, 88, 12, 0.55)',
    primary: '#EA580C',
    secondary: '#F97316',
    core: '#FEF08A',
    ink: '#1E1008',
  },
  air: {
    glow: 'rgba(2, 132, 199, 0.52)',
    primary: '#0284C7',
    secondary: '#38BDF8',
    core: '#E0F2FE',
    ink: '#081826',
  },
  petir: {
    glow: 'rgba(234, 179, 8, 0.58)',
    primary: '#EAB308',
    secondary: '#38BDF8',
    core: '#FFFFFF',
    ink: '#0B1120',
  },
  angin: {
    glow: 'rgba(16, 185, 129, 0.52)',
    primary: '#10B981',
    secondary: '#5EEAD4',
    core: '#ECFDF5',
    ink: '#062019',
  },
  tanah: {
    glow: 'rgba(180, 83, 9, 0.50)',
    primary: '#A16207',
    secondary: '#D97706',
    core: '#FEF3C7',
    ink: '#1C1308',
  },
  taijutsu: {
    glow: 'rgba(225, 29, 72, 0.54)',
    primary: '#E11D48',
    secondary: '#FB7185',
    core: '#FFF1F2',
    ink: '#1E0810',
  },
  bloodline: {
    glow: 'rgba(147, 51, 234, 0.58)',
    primary: '#9333EA',
    secondary: '#DC2626',
    core: '#FCE7F3',
    ink: '#14061E',
  },
  heal: {
    glow: 'rgba(22, 163, 74, 0.48)',
    primary: '#16A34A',
    secondary: '#4ADE80',
    core: '#DCFCE7',
    ink: '#052E16',
  },
  slash: {
    glow: 'rgba(226, 232, 240, 0.45)',
    primary: '#F8FAFC',
    secondary: '#94A3B8',
    core: '#FFFFFF',
    ink: '#0B1120',
  },
};

/**
 * 5-Layer Illustrative Elemental Brush VFX Renderer:
 * L1: Atmospheric Radial Glow
 * L2: Primary Graphic-Ink & Elemental Brush Shape (distinct per element)
 * L3: High-Luminance Energy Core
 * L4: Directional ParticleBurst sparks/debris
 * L5: Kinetic Impact Shockwave Ring
 */
export const VfxBurst: React.FC<VfxBurstProps> = ({
  category,
  eventKey,
  skillAssetId,
  fromSide = 'pemain',
}) => {
  const pal = LAYER_PALETTE[category];
  const theme = mapCategoryToSakugaTheme(category);

  return (
    <>
      {/* Layer 5: Kinetic Impact Shockwave */}
      <Shockwave waveKey={eventKey} theme={theme} size={category === 'slash' ? 104 : 156} />

      {/* Layer 4: Directional Sparks / Droplets / Embers */}
      <ParticleBurst
        burstKey={eventKey}
        theme={theme}
        count={category === 'slash' ? 8 : 14}
        radius={category === 'slash' ? 58 : 84}
        duration={0.48}
      />

      {skillAssetId ? (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
          <div
            aria-hidden="true"
            className="absolute inset-4 rounded-full blur-md"
            style={{
              background: `radial-gradient(circle, ${pal.glow} 0%, transparent 72%)`,
            }}
          />
          <SkillVfxSprite
            skillId={skillAssetId}
            eventKey={eventKey}
            fromSide={fromSide}
            size={196}
            className="relative"
          />
        </div>
      ) : (
        /* Layers 1-3: Atmospheric Glow + Primary Brush Shape + White Energy Core */
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 anim-vfx-burst">
          {/* Layer 1: Atmospheric Light Emission Glow */}
          <div
            aria-hidden="true"
            className="absolute -inset-6 rounded-full blur-md"
            style={{
              background: `radial-gradient(circle, ${pal.glow} 0%, transparent 70%)`,
            }}
          />

          <svg width="156" height="156" viewBox="0 0 156 156" className="relative" aria-hidden="true">
          {category === 'slash' && (
            <g>
              {/* Tapered Graphic-Ink Sword Arc */}
              <path
                d="M16 132 C46 72, 92 34, 142 18 C114 48, 72 86, 30 138 Z"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M28 124 C56 76, 94 44, 134 26"
                stroke={pal.core}
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M20 112 Q64 66 116 34"
                stroke={pal.secondary}
                strokeWidth="2.5"
                strokeDasharray="10 6"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {category === 'air' && (
            <g>
              {/* Illustrative Sweeping Wave Brush Curve (Original Tidal Brush) */}
              <path
                d="M16 114 C28 42, 96 14, 138 52 C112 40, 82 54, 78 78 C102 68, 128 84, 126 114 C94 136, 42 138, 16 114 Z"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M28 106 C42 54, 92 32, 126 56 C100 50, 74 64, 68 88 C92 84, 110 94, 108 112"
                fill="none"
                stroke={pal.secondary}
                strokeWidth="7"
                strokeLinecap="round"
              />
              <path
                d="M36 96 C50 58, 86 42, 114 54"
                fill="none"
                stroke={pal.core}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Foam Droplet Accents */}
              <circle cx="136" cy="44" r="5" fill={pal.core} stroke={pal.ink} strokeWidth="2" />
              <circle cx="122" cy="30" r="3.5" fill={pal.core} />
              <circle cx="34" cy="54" r="4" fill={pal.secondary} stroke={pal.ink} strokeWidth="1.8" />
            </g>
          )}

          {category === 'api' && (
            <g>
              {/* Sweeping Graphic-Ink Flame Vortex Tongues */}
              <path
                d="M78 10 C106 38, 144 48, 136 86 C132 116, 104 142, 74 142 C40 142, 16 116, 22 82 C26 56, 48 44, 52 24 C60 40, 68 30, 78 10 Z"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M78 30 C102 52, 122 68, 116 96 C110 120, 88 130, 68 126 C44 122, 34 100, 42 78 C48 62, 64 56, 78 30 Z"
                fill={pal.secondary}
              />
              <path
                d="M78 52 C92 68, 98 84, 92 102 C86 114, 70 116, 62 104 C54 92, 62 74, 78 52 Z"
                fill={pal.core}
              />
            </g>
          )}

          {category === 'petir' && (
            <g>
              {/* High-Contrast Forked Lightning Fracture */}
              <polygon
                points="90,6 36,74 72,74 52,150 124,64 84,64"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="4.2"
                strokeLinejoin="miter"
              />
              <polygon
                points="86,20 50,70 76,70 64,126 108,68 78,68"
                fill={pal.core}
              />
              {/* Electric Arc Branches */}
              <path
                d="M36 44 L56 58 M122 38 L100 54 M28 108 L58 96 M126 112 L94 94"
                stroke={pal.secondary}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
          )}

          {category === 'angin' && (
            <g>
              {/* Twin Slicing Crescent Gale Ribbons */}
              <path
                d="M22 46 C54 14, 114 20, 138 62 C110 42, 66 44, 38 72 Z"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="3.6"
                strokeLinejoin="round"
              />
              <path
                d="M134 110 C102 142, 42 136, 18 94 C46 114, 90 112, 118 84 Z"
                fill={pal.secondary}
                stroke={pal.ink}
                strokeWidth="3.6"
                strokeLinejoin="round"
              />
              <path
                d="M34 52 C64 28, 104 30, 126 54"
                fill="none"
                stroke={pal.core}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M122 104 C92 128, 52 126, 30 102"
                fill="none"
                stroke={pal.core}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          )}

          {category === 'tanah' && (
            <g>
              {/* Angular Shattering Stone Shards */}
              <polygon
                points="78,12 98,66 138,54 106,96 132,134 78,118 24,134 50,96 18,54 58,66"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="4.2"
                strokeLinejoin="miter"
              />
              <polygon
                points="78,34 94,74 114,76 92,98 78,108 64,98 42,76 62,74"
                fill={pal.secondary}
                stroke={pal.ink}
                strokeWidth="2.5"
              />
              <polygon points="78,54 88,78 78,94 68,78" fill={pal.core} />
            </g>
          )}

          {category === 'bloodline' && (
            <g>
              {/* Crimson-Violet Geometric Seal Cross-Slash */}
              <circle
                cx="78"
                cy="78"
                r="52"
                fill="none"
                stroke={pal.primary}
                strokeWidth="5"
                strokeDasharray="16 8"
              />
              <path
                d="M18 28 L138 128 L124 138 L10 38 Z"
                fill={pal.secondary}
                stroke={pal.ink}
                strokeWidth="3.6"
              />
              <path
                d="M138 28 L18 128 L32 138 L146 38 Z"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="3.6"
              />
              <circle cx="78" cy="78" r="22" fill={pal.core} stroke={pal.ink} strokeWidth="3" />
            </g>
          )}

          {category === 'taijutsu' && (
            <g>
              {/* Explosive Kinetic Impact Starburst */}
              <polygon
                points="78,8 92,48 134,32 106,68 148,88 102,94 114,142 78,108 42,142 54,94 8,88 50,68 22,32 64,48"
                fill={pal.primary}
                stroke={pal.ink}
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
              <circle cx="78" cy="78" r="24" fill={pal.core} />
            </g>
          )}

          {category === 'heal' && (
            <g>
              <circle
                cx="78"
                cy="78"
                r="52"
                fill={pal.primary}
                opacity="0.26"
                stroke={pal.secondary}
                strokeWidth="3"
              />
              <rect
                x="68"
                y="38"
                width="20"
                height="80"
                rx="5"
                fill={pal.core}
                stroke={pal.primary}
                strokeWidth="3.5"
              />
              <rect
                x="38"
                y="68"
                width="80"
                height="20"
                rx="5"
                fill={pal.core}
                stroke={pal.primary}
                strokeWidth="3.5"
              />
            </g>
          )}
          </svg>
        </div>
      )}
    </>
  );
};

interface UnitOverlayProps {
  unitUid: string;
  floats: FloatingText[];
  vfxList: VfxEvent[];
}

export const UnitBattleEffects: React.FC<UnitOverlayProps> = ({ unitUid, floats, vfxList }) => {
  const unitFloats = floats.filter((f) => f.targetUid === unitUid);
  const unitVfx = vfxList.filter((v) => v.targetUid === unitUid);

  return (
    <>
      {unitVfx.map((v, idx) => (
        <VfxBurst
          key={v.id}
          category={v.category}
          eventKey={idx + v.id.length}
          skillAssetId={v.skillAssetId}
          fromSide={v.fromSide}
        />
      ))}
      {unitFloats.map((f, idx) => {
        const toneClass =
          f.tone === 'crit'
            ? 'text-2xl text-[#FEF08A] drop-shadow-[0_2px_0_#991B1B]'
            : f.tone === 'damage'
            ? 'text-xl text-[#FECACA] drop-shadow-[0_2px_0_#450A0A]'
            : f.tone === 'heal'
            ? 'text-lg text-[#86EFAC] drop-shadow-[0_2px_0_#14532D]'
            : f.tone === 'cp'
            ? 'text-base text-[#93C5FD] drop-shadow-[0_2px_0_#1E3A8A]'
            : f.tone === 'dodge'
            ? 'text-base text-[#E2E8F0] drop-shadow-[0_2px_0_#0F172A]'
            : 'text-sm text-[#FDE68A] drop-shadow-[0_2px_0_#1E1612]';

        return (
          <div
            key={f.id}
            style={{ top: `${18 - idx * 14}%` }}
            className={`pointer-events-none absolute left-1/2 z-40 whitespace-nowrap font-display font-extrabold tracking-tight anim-float-damage ${toneClass}`}
          >
            {f.text}
          </div>
        );
      })}
    </>
  );
};
