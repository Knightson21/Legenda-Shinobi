import React from 'react';
import { SKILL_ASSET_BY_ID, type SkillAssetId } from '../../game/assetRegistry';
import type { FloatingText, JutsuCategory, JutsuDeliveryMode, VfxEvent } from '../../game/types';
import { ParticleBurst, type SakugaThemeColor, Shockwave } from '../vfx/SakugaPrimitives';

interface VfxBurstProps {
  category: JutsuCategory | 'heal' | 'slash';
  eventKey: number;
  skillAssetId?: SkillAssetId;
  deliveryMode?: JutsuDeliveryMode;
  fromSide?: 'pemain' | 'musuh';
  katakanaSfx?: string;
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
    case 'genjutsu':
      return 'genjutsu';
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
  genjutsu: {
    glow: 'rgba(168, 85, 247, 0.62)',
    primary: '#9333EA',
    secondary: '#F43F5E',
    core: '#FCE7F3',
    ink: '#160726',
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
 * Pure HD vector signature overlays for specific iconic skills (zero blurry PNG crops).
 */
const SignatureSkillVectorOverlay: React.FC<{
  skillAssetId?: SkillAssetId;
  category: JutsuCategory | 'heal' | 'slash';
  fromSide: 'pemain' | 'musuh';
}> = ({ skillAssetId, category, fromSide }) => {
  const flip = fromSide === 'musuh' ? 'scaleX(-1)' : undefined;
  const ink = '#090D16';

  switch (skillAssetId) {
    // Genjutsu: Tatapan Segel Pusing (crimson hypnotic eye burst)
    case 'skill_02':
      return (
        <svg width="172" height="172" viewBox="0 0 172 172" className="relative">
          <circle cx="86" cy="86" r="68" fill="none" stroke="#C084FC" strokeWidth="3.5" strokeDasharray="14 8" />
          <path d="M18 86 C46 42, 126 42, 154 86 C126 130, 46 130, 18 86 Z" fill="#E11D48" stroke={ink} strokeWidth="3.5" />
          <circle cx="86" cy="86" r="26" fill="#9F1239" stroke="#FCE7F3" strokeWidth="2.2" />
          <circle cx="86" cy="86" r="10" fill={ink} />
          <circle cx="86" cy="67" r="4" fill={ink} />
          <circle cx="102" cy="96" r="4" fill={ink} />
          <circle cx="70" cy="96" r="4" fill={ink} />
          <circle cx="81" cy="81" r="3" fill="#FFFFFF" />
        </svg>
      );

    // Genjutsu: Kawanan Gagak Bayangan (crimson moon + flock of dark crows)
    case 'skill_03':
      return (
        <svg width="176" height="176" viewBox="0 0 176 176" className="relative">
          <circle cx="88" cy="88" r="54" fill="#BE123C" fillOpacity="0.65" stroke="#FDA4AF" strokeWidth="3" />
          <path d="M22 62 Q48 44 74 64 Q56 62 46 76 Q38 64 22 62 Z" fill={ink} stroke="#C084FC" strokeWidth="1.4" />
          <path d="M100 46 Q128 32 154 54 Q134 52 122 68 Q116 54 100 46 Z" fill={ink} stroke="#C084FC" strokeWidth="1.4" />
          <path d="M52 114 Q88 92 126 116 Q104 114 90 134 Q78 116 52 114 Z" fill={ink} stroke="#F43F5E" strokeWidth="1.6" />
        </svg>
      );

    // Genjutsu: Belenggu Cermin Mental (shattered amethyst mirror & mental seal)
    case 'skill_04':
      return (
        <svg width="176" height="176" viewBox="0 0 176 176" className="relative">
          <polygon points="88,18 152,56 138,144 38,144 24,56" fill="#4C1D95" fillOpacity="0.72" stroke="#E879F9" strokeWidth="3.5" />
          <path d="M88 18 L88 144 M24 56 L138 144 M152 56 L38 144" stroke="#FCE7F3" strokeWidth="2.4" />
          <circle cx="88" cy="86" r="22" fill="#9F1239" stroke="#FFFFFF" strokeWidth="2.5" />
          <circle cx="88" cy="86" r="8" fill={ink} />
        </svg>
      );

    // Phoenix Firebird Wings (skill_18)
    case 'skill_18':
      return (
        <svg width="184" height="184" viewBox="0 0 190 190" style={{ transform: flip }} className="relative">
          <path d="M95 72 C56 20, 14 34, 16 74 C36 62, 54 78, 72 96 C46 98, 28 118, 42 138 C64 124, 80 116, 95 112 C110 116, 126 124, 148 138 C162 118, 144 98, 118 96 C136 78, 154 62, 174 74 C176 34, 134 20, 95 72 Z" fill="#F97316" stroke={ink} strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M95 52 C80 76, 80 108, 95 138 C110 108, 110 76, 95 52 Z" fill="#FEF08A" stroke="#DC2626" strokeWidth="2.2" />
        </svg>
      );

    // Water Prison Sphere (skill_24) & Water Shield Dome (skill_33)
    case 'skill_24':
    case 'skill_33':
      return (
        <svg width="174" height="174" viewBox="0 0 178 178" className="relative">
          <circle cx="89" cy="89" r="64" fill="rgba(56,189,248,0.32)" stroke="#38BDF8" strokeWidth="4.5" />
          <circle cx="89" cy="89" r="54" fill="none" stroke="#E0F2FE" strokeWidth="2.2" strokeDasharray="16 10" />
          <path d="M52 58 C64 42, 92 38, 112 46" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity="0.85" />
          <circle cx="56" cy="112" r="6" fill="#E0F2FE" opacity="0.85" />
          <circle cx="122" cy="70" r="4.5" fill="#FFFFFF" opacity="0.9" />
        </svg>
      );

    // Water Shark Impact (skill_25)
    case 'skill_25':
      return (
        <svg width="178" height="178" viewBox="0 0 184 184" style={{ transform: flip }} className="relative">
          <path d="M22 108 C52 54, 122 44, 166 84 C144 96, 134 114, 116 122 L126 144 L96 124 C70 130, 44 126, 22 108 Z" fill="#0284C7" stroke={ink} strokeWidth="3.4" strokeLinejoin="round" />
          <path d="M76 58 L98 28 L108 62 Z" fill="#38BDF8" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M132 82 L156 84 L138 96 L152 100 L128 106 Z" fill="#FFFFFF" stroke={ink} strokeWidth="1.8" />
          <circle cx="132" cy="76" r="4" fill="#FEF08A" />
        </svg>
      );

    // Raijin Thunder Spirit Drums (skill_27)
    case 'skill_27':
      return (
        <svg width="182" height="182" viewBox="0 0 188 188" className="relative">
          <circle cx="94" cy="94" r="66" fill="none" stroke="#FACC15" strokeWidth="3.5" strokeDasharray="10 8" />
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 94 94)`}>
              <circle cx="94" cy="24" r="10" fill="#FDE047" stroke={ink} strokeWidth="2.2" />
              <circle cx="94" cy="24" r="4" fill="#DC2626" />
            </g>
          ))}
          <polygon points="104,34 62,96 92,96 76,154 128,88 98,88" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.6" />
        </svg>
      );

    // Lightning Chains (skill_35)
    case 'skill_35':
      return (
        <svg width="174" height="174" viewBox="0 0 174 174" className="relative">
          <path d="M22 36 L152 138 M152 36 L22 138" stroke="#FACC15" strokeWidth="8" strokeLinecap="round" strokeDasharray="16 8" />
          <path d="M22 36 L152 138 M152 36 L22 138" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeDasharray="16 8" />
          <circle cx="87" cy="87" r="24" fill="#0C4A6E" stroke="#38BDF8" strokeWidth="4" />
          <polygon points="91,68 74,90 86,90 80,108 100,84 88,84" fill="#FEF08A" />
        </svg>
      );

    // Earth Golem & Mud Fist (skill_32, skill_34)
    case 'skill_32':
    case 'skill_34':
      return (
        <svg width="176" height="176" viewBox="0 0 184 184" className="relative">
          <path d="M36 146 L52 72 L78 52 L114 54 L138 78 L146 146 Z" fill="#92400E" stroke={ink} strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M56 78 L78 62 L110 64 L126 84 L120 132 L62 132 Z" fill="#B45309" />
          <polygon points="72,84 86,90 74,95" fill="#FEF08A" />
          <polygon points="112,84 98,90 110,95" fill="#FEF08A" />
          <path d="M18 148 L52 134 L92 152 L134 134 L166 148" fill="none" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    // Red Chakra Shield Dome (skill_36)
    case 'skill_36':
      return (
        <svg width="174" height="174" viewBox="0 0 180 180" className="relative">
          <circle cx="90" cy="90" r="66" fill="rgba(220,38,38,0.24)" stroke="#EF4444" strokeWidth="5" />
          <circle cx="90" cy="90" r="54" fill="none" stroke="#FCA5A5" strokeWidth="2.4" strokeDasharray="14 8" />
          <polygon points="90,32 138,118 42,118" fill="none" stroke="#FEF08A" strokeWidth="2.2" opacity="0.85" />
        </svg>
      );

    // Yin-Yang Restoration Seal (skill_37)
    case 'skill_37':
      return (
        <svg width="170" height="170" viewBox="0 0 176 176" className="relative">
          <circle cx="88" cy="88" r="58" fill="#F8FAFC" stroke={ink} strokeWidth="4" />
          <path d="M88 30 A58 58 0 0 1 88 146 A29 29 0 0 1 88 88 A29 29 0 0 0 88 30 Z" fill="#1E1B24" />
          <circle cx="88" cy="59" r="9" fill="#1E1B24" />
          <circle cx="88" cy="117" r="9" fill="#F8FAFC" />
          <circle cx="88" cy="88" r="68" fill="none" stroke="#4ADE80" strokeWidth="3" strokeDasharray="12 8" />
        </svg>
      );

    // Speed Surge +SP Utility (skill_39)
    case 'skill_39':
      return (
        <svg width="170" height="170" viewBox="0 0 176 176" className="relative">
          <circle cx="88" cy="88" r="56" fill="rgba(56,189,248,0.2)" stroke="#38BDF8" strokeWidth="3.5" strokeDasharray="16 8" />
          <path d="M44 128 L72 48 M88 136 L108 38 M124 128 L142 54" stroke="#7DD3FC" strokeWidth="4" strokeLinecap="round" />
          <text x="88" y="96" textAnchor="middle" fontSize="26" fontWeight="900" fill="#FEF08A" stroke={ink} strokeWidth="3.5" paintOrder="stroke">
            +SP
          </text>
        </svg>
      );

    // Twin Wind Tornado (skill_13, skill_29)
    case 'skill_13':
    case 'skill_29':
      return (
        <svg width="178" height="178" viewBox="0 0 184 184" className="relative">
          <path d="M36 36 C96 22, 148 36, 142 54 C134 72, 46 66, 52 84 C58 102, 134 98, 124 116 C114 134, 66 132, 74 148 L92 162" fill="none" stroke="#10B981" strokeWidth="10" strokeLinecap="round" opacity="0.88" />
          <path d="M44 40 C98 28, 140 40, 134 54 C126 68, 54 66, 60 84 C66 98, 124 98, 116 114 C108 128, 72 130, 80 144" fill="none" stroke="#ECFDF5" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    // Wind Storm Dome Shield (skill_17)
    case 'skill_17':
      return (
        <svg width="174" height="174" viewBox="0 0 174 174" className="relative">
          <circle cx="87" cy="87" r="64" fill="rgba(16,185,129,0.2)" stroke="#34D399" strokeWidth="5" strokeDasharray="18 8" />
          <circle cx="87" cy="87" r="46" fill="none" stroke="#D1FAE5" strokeWidth="2.5" />
        </svg>
      );

    default:
      break;
  }

  // Pure HD Elemental / School Brush Impact fallback (replaces all legacy PNG crops)
  const pal = LAYER_PALETTE[category] ?? LAYER_PALETTE.slash;
  return (
    <svg width="156" height="156" viewBox="0 0 156 156" className="relative" aria-hidden="true">
      {category === 'slash' && (
        <g>
          <path d="M16 132 C46 72, 92 34, 142 18 C114 48, 72 86, 30 138 Z" fill={pal.primary} stroke={pal.ink} strokeWidth="4" strokeLinejoin="round" />
          <path d="M28 124 C56 76, 94 44, 134 26" stroke={pal.core} strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M20 112 Q64 66 116 34" stroke={pal.secondary} strokeWidth="2.5" strokeDasharray="10 6" strokeLinecap="round" fill="none" />
        </g>
      )}
      {category === 'air' && (
        <g>
          <path d="M16 114 C28 42, 96 14, 138 52 C112 40, 82 54, 78 78 C102 68, 128 84, 126 114 C94 136, 42 138, 16 114 Z" fill={pal.primary} stroke={pal.ink} strokeWidth="4" strokeLinejoin="round" />
          <path d="M28 106 C42 54, 92 32, 126 56 C100 50, 74 64, 68 88 C92 84, 110 94, 108 112" fill="none" stroke={pal.secondary} strokeWidth="7" strokeLinecap="round" />
          <path d="M36 96 C50 58, 86 42, 114 54" fill="none" stroke={pal.core} strokeWidth="4.2" strokeLinecap="round" />
        </g>
      )}
      {category === 'api' && (
        <g>
          <path d="M78 10 C106 38, 144 48, 136 86 C132 116, 104 142, 74 142 C40 142, 16 116, 22 82 C26 56, 48 44, 52 24 C60 40, 68 30, 78 10 Z" fill={pal.primary} stroke={pal.ink} strokeWidth="4" strokeLinejoin="round" />
          <path d="M78 30 C102 52, 122 68, 116 96 C110 120, 88 130, 68 126 C44 122, 34 100, 42 78 C48 62, 64 56, 78 30 Z" fill={pal.secondary} />
          <path d="M78 52 C92 68, 98 84, 92 102 C86 114, 70 116, 62 104 C54 92, 62 74, 78 52 Z" fill={pal.core} />
        </g>
      )}
      {category === 'petir' && (
        <g>
          <polygon points="90,6 36,74 72,74 52,150 124,64 84,64" fill={pal.primary} stroke={pal.ink} strokeWidth="4.2" strokeLinejoin="miter" />
          <polygon points="86,20 50,70 76,70 64,126 108,68 78,68" fill={pal.core} />
          <path d="M36 44 L56 58 M122 38 L100 54 M28 108 L58 96 M126 112 L94 94" stroke={pal.secondary} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {category === 'angin' && (
        <g>
          <path d="M22 46 C54 14, 114 20, 138 62 C110 42, 66 44, 38 72 Z" fill={pal.primary} stroke={pal.ink} strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M134 110 C102 142, 42 136, 18 94 C46 114, 90 112, 118 84 Z" fill={pal.secondary} stroke={pal.ink} strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M34 52 C64 28, 104 30, 126 54" fill="none" stroke={pal.core} strokeWidth="4" strokeLinecap="round" />
          <path d="M122 104 C92 128, 52 126, 30 102" fill="none" stroke={pal.core} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {category === 'tanah' && (
        <g>
          <polygon points="78,12 98,66 138,54 106,96 132,134 78,118 24,134 50,96 18,54 58,66" fill={pal.primary} stroke={pal.ink} strokeWidth="4.2" strokeLinejoin="miter" />
          <polygon points="78,34 94,74 114,76 92,98 78,108 64,98 42,76 62,74" fill={pal.secondary} stroke={pal.ink} strokeWidth="2.5" />
          <polygon points="78,54 88,78 78,94 68,78" fill={pal.core} />
        </g>
      )}
      {category === 'genjutsu' && (
        <g>
          <circle cx="78" cy="78" r="56" fill="none" stroke={pal.primary} strokeWidth="4.5" strokeDasharray="14 8" />
          <path d="M22 78 C46 42, 110 42, 134 78 C110 114, 46 114, 22 78 Z" fill={pal.secondary} stroke={pal.ink} strokeWidth="3.2" />
          <circle cx="78" cy="78" r="18" fill={pal.primary} stroke={pal.core} strokeWidth="2" />
          <circle cx="78" cy="78" r="7" fill={pal.ink} />
        </g>
      )}
      {category === 'bloodline' && (
        <g>
          <circle cx="78" cy="78" r="52" fill="none" stroke={pal.primary} strokeWidth="5" strokeDasharray="16 8" />
          <path d="M18 28 L138 128 L124 138 L10 38 Z" fill={pal.secondary} stroke={pal.ink} strokeWidth="3.6" />
          <path d="M138 28 L18 128 L32 138 L146 38 Z" fill={pal.primary} stroke={pal.ink} strokeWidth="3.6" />
          <circle cx="78" cy="78" r="22" fill={pal.core} stroke={pal.ink} strokeWidth="3" />
        </g>
      )}
      {category === 'taijutsu' && (
        <g>
          <polygon points="78,8 92,48 134,32 106,68 148,88 102,94 114,142 78,108 42,142 54,94 8,88 50,68 22,32 64,48" fill={pal.primary} stroke={pal.ink} strokeWidth="3.8" strokeLinejoin="round" />
          <circle cx="78" cy="78" r="24" fill={pal.core} />
        </g>
      )}
      {category === 'heal' && (
        <g>
          <circle cx="78" cy="78" r="52" fill={pal.primary} opacity="0.26" stroke={pal.secondary} strokeWidth="3" />
          <rect x="68" y="38" width="20" height="80" rx="5" fill={pal.core} stroke={pal.primary} strokeWidth="3.5" />
          <rect x="38" y="68" width="80" height="20" rx="5" fill={pal.core} stroke={pal.primary} strokeWidth="3.5" />
        </g>
      )}
    </svg>
  );
};

/**
 * Pure HD Multi-Layer Elemental & Genjutsu VFX Renderer (zero blurry PNG crops).
 */
export const VfxBurst: React.FC<VfxBurstProps> = ({
  category,
  eventKey,
  skillAssetId,
  fromSide = 'pemain',
  katakanaSfx,
}) => {
  const pal = LAYER_PALETTE[category] ?? LAYER_PALETTE.slash;
  const theme = mapCategoryToSakugaTheme(category);
  const resolvedKatakana =
    katakanaSfx ??
    (skillAssetId ? SKILL_ASSET_BY_ID[skillAssetId]?.katakanaSfx : undefined) ??
    (category === 'slash' ? 'シャッ' : category === 'heal' ? undefined : category === 'genjutsu' ? 'ギラッ' : 'ゴッ');

  return (
    <>
      <Shockwave waveKey={eventKey} theme={theme} size={category === 'slash' ? 104 : 156} />

      <ParticleBurst
        burstKey={eventKey}
        theme={theme}
        count={category === 'slash' ? 8 : 14}
        radius={category === 'slash' ? 58 : 84}
        duration={0.48}
      />

      <div className="pointer-events-none absolute left-1/2 top-1/2 z-30 anim-vfx-burst">
        <div
          aria-hidden="true"
          className="absolute -inset-6 rounded-full blur-md"
          style={{
            background: `radial-gradient(circle, ${pal.glow} 0%, transparent 70%)`,
          }}
        />
        <SignatureSkillVectorOverlay
          skillAssetId={skillAssetId}
          category={category}
          fromSide={fromSide}
        />
      </div>

      {resolvedKatakana && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[12%] z-40 -translate-x-1/2 anim-float-damage"
        >
          <span
            className="inline-block -rotate-6 font-display text-2xl font-black italic tracking-tighter"
            style={{
              color:
                category === 'petir'
                  ? '#FEF08A'
                  : category === 'air'
                  ? '#7DD3FC'
                  : category === 'genjutsu'
                  ? '#F472B6'
                  : '#EF4444',
              textShadow:
                '2px 2px 0 #090D16, -2px -2px 0 #FFFFFF, 2px -2px 0 #FFFFFF, -2px 2px 0 #FFFFFF',
            }}
          >
            {resolvedKatakana}
          </span>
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
          deliveryMode={v.deliveryMode}
          fromSide={v.fromSide}
          katakanaSfx={v.katakanaSfx}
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
            : 'text-sm text-[#FDE68A] drop-shadow-[0_2px_0_#090D16]';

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
