import React, { useId } from 'react';
import type { EnemySpriteId } from '../../game/assetRegistry';
import type {
  AppearanceConfig,
  BackVisualStyle,
  ElementType,
  WeaponVisualStyle,
} from '../../game/types';
import { useVfx } from '../vfx/VfxContext';
import { ShinobiSprite } from './ShinobiSprite';
import { SHINOBI_INK } from './animeFaceSystem';
import { useShinobiRigPose, type RigAnimState } from './shinobiRigEngine';

export interface HdEnemyVectorRigProps {
  spriteId: EnemySpriteId;
  animState?: RigAnimState;
  facing?: 'left' | 'right';
  size?: number;
  scaleOverride?: number;
  playbackRate?: number;
  hitFlash?: boolean;
  silhouetteMode?: boolean;
  staticPreview?: boolean;
  className?: string;
}

interface HumanoidEnemyBlueprint {
  appearance: AppearanceConfig;
  element: ElementType;
  outfitPrimary: string;
  outfitAccent: string;
  weaponStyle: WeaponVisualStyle;
  backStyle: BackVisualStyle;
  bloodlineColor?: string;
  scale?: number;
  /** Optional subtle visual aura badge / body build tweak */
  bodyScaleX?: number;
  bodyScaleY?: number;
}

/**
 * 21 Humanoid Enemies built directly on the Unified Authentic Ninja Saga 4.5-Head Flash Vector Rig.
 * Guarantees 100% artstyle harmony with Player Customization & NPC Allies while preserving every
 * enemy's iconic silhouette, headgear, armor, color palette, and weapon from the reference sheets.
 */
const HUMANOID_ENEMY_BLUEPRINTS: Partial<Record<EnemySpriteId, HumanoidEnemyBlueprint>> = {
  // Bandit Gada Api (matches ene_02.png: dark green vest, orange sash, spiked weapon)
  ene_02: {
    appearance: {
      gender: 'pria',
      hairStyle: 2,
      hairColor: '#5C3A21',
      skinColor: '#D49A70',
      headbandColor: '#EA580C',
      faceStyle: 3,
      eyeColor: '#EA580C',
      faceAccessory: 'luka_pipi',
      headbandStyle: 'miring',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'api',
    outfitPrimary: '#1E4D2B',
    outfitAccent: '#EA580C',
    weaponStyle: 'pedang_api',
    backStyle: 'tidak_ada',
    bodyScaleX: 1.08,
    scale: 1.04,
  },
  // Jounin Pelarian Zirah Putih (matches ene_03.png: white tunic, black inner shirt, red waist straps, kunai)
  ene_03: {
    appearance: {
      gender: 'pria',
      hairStyle: 9,
      hairColor: '#334155',
      skinColor: '#F3C7A4',
      headbandColor: '#475569',
      faceStyle: 1,
      eyeColor: '#EAB308',
      faceAccessory: 'masker',
      headbandStyle: 'dahi',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'petir',
    outfitPrimary: '#ECEFF4',
    outfitAccent: '#B91C1C',
    weaponStyle: 'kunai',
    backStyle: 'tidak_ada',
    scale: 1.05,
  },
  // Shinobi Racun Biru
  ene_04: {
    appearance: {
      gender: 'pria',
      hairStyle: 4,
      hairColor: '#1E1B4B',
      skinColor: '#E8B892',
      headbandColor: '#7E22CE',
      faceStyle: 7,
      eyeColor: '#A855F7',
      faceAccessory: 'masker',
      headbandStyle: 'tanpa',
      headgear: 'tudung_bayangan',
      armorStyle: 'jubah_anbu',
    },
    element: 'air',
    outfitPrimary: '#1E3A5F',
    outfitAccent: '#7E22CE',
    weaponStyle: 'belati_ganda',
    backStyle: 'gulungan',
    bloodlineColor: '#9333EA',
  },
  // Kunoichi Bayangan Hitam
  ene_05: {
    appearance: {
      gender: 'wanita',
      hairStyle: 1,
      hairColor: '#0F172A',
      skinColor: '#FDE8D7',
      headbandColor: '#DC2626',
      faceStyle: 1,
      eyeColor: '#DC2626',
      faceAccessory: 'masker',
      headbandStyle: 'dahi',
      headgear: 'tidak_ada',
      armorStyle: 'jubah_anbu',
    },
    element: 'angin',
    outfitPrimary: '#181C26',
    outfitAccent: '#DC2626',
    weaponStyle: 'belati_ganda',
    backStyle: 'tidak_ada',
  },
  // Penyamun Cakar Liar
  ene_06: {
    appearance: {
      gender: 'pria',
      hairStyle: 6,
      hairColor: '#7C2D12',
      skinColor: '#D49A70',
      headbandColor: '#B45309',
      faceStyle: 3,
      eyeColor: '#F97316',
      faceAccessory: 'luka_mata',
      headbandStyle: 'miring',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'api',
    outfitPrimary: '#452C1E',
    outfitAccent: '#DC2626',
    weaponStyle: 'belati_ganda',
    backStyle: 'tidak_ada',
    bodyScaleX: 1.05,
  },
  // Samurai Zirah Merah
  ene_07: {
    appearance: {
      gender: 'pria',
      hairStyle: 9,
      hairColor: '#1E2238',
      skinColor: '#E8B892',
      headbandColor: '#B91C1C',
      faceStyle: 0,
      eyeColor: '#D97706',
      faceAccessory: 'menpo_besi',
      headbandStyle: 'tanpa',
      headgear: 'helm_samurai',
      armorStyle: 'zirah_samurai',
    },
    element: 'api',
    outfitPrimary: '#7F1D1D',
    outfitAccent: '#F59E0B',
    weaponStyle: 'katana',
    backStyle: 'pedang_punggung',
    scale: 1.08,
  },
  // Ronin Topi Jerami
  ene_08: {
    appearance: {
      gender: 'pria',
      hairStyle: 4,
      hairColor: '#1E293B',
      skinColor: '#F7D3B0',
      headbandColor: '#0284C7',
      faceStyle: 6,
      eyeColor: '#38BDF8',
      faceAccessory: 'tidak_ada',
      headbandStyle: 'tanpa',
      headgear: 'topi_ronin',
      armorStyle: 'standar',
    },
    element: 'angin',
    outfitPrimary: '#1E3A5F',
    outfitAccent: '#0EA5E9',
    weaponStyle: 'katana',
    backStyle: 'jubah_angin',
    scale: 1.05,
  },
  // Kunoichi Bela Diri
  ene_09: {
    appearance: {
      gender: 'wanita',
      hairStyle: 8,
      hairColor: '#3B0764',
      skinColor: '#F7D3B0',
      headbandColor: '#DC2626',
      faceStyle: 2,
      eyeColor: '#E11D48',
      faceAccessory: 'perban_hidung',
      headbandStyle: 'dahi',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'api',
    outfitPrimary: '#581C87',
    outfitAccent: '#DC2626',
    weaponStyle: 'kunai',
    backStyle: 'tidak_ada',
  },
  // Penombak Trisula Air
  ene_10: {
    appearance: {
      gender: 'pria',
      hairStyle: 7,
      hairColor: '#0C4A6E',
      skinColor: '#E8B892',
      headbandColor: '#0284C7',
      faceStyle: 1,
      eyeColor: '#38BDF8',
      faceAccessory: 'pelindung_mata',
      headbandStyle: 'dahi',
      headgear: 'helm_samurai',
      armorStyle: 'jubah_anbu',
    },
    element: 'air',
    outfitPrimary: '#0F3C5E',
    outfitAccent: '#38BDF8',
    weaponStyle: 'tombak_naga',
    backStyle: 'gulungan',
    scale: 1.07,
  },
  // Kunoichi Cakar Merah
  ene_11: {
    appearance: {
      gender: 'wanita',
      hairStyle: 3,
      hairColor: '#B91C1C',
      skinColor: '#FDE8D7',
      headbandColor: '#1E293B',
      faceStyle: 5,
      eyeColor: '#F59E0B',
      faceAccessory: 'tanda_klan',
      headbandStyle: 'miring',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'api',
    outfitPrimary: '#5E1B24',
    outfitAccent: '#F97316',
    weaponStyle: 'sabit_gelap',
    backStyle: 'sayap_api',
    scale: 1.05,
  },
  // Kunoichi Bilah Senja
  ene_12: {
    appearance: {
      gender: 'wanita',
      hairStyle: 5,
      hairColor: '#EA580C',
      skinColor: '#F7D3B0',
      headbandColor: '#CA8A04',
      faceStyle: 4,
      eyeColor: '#EAB308',
      faceAccessory: 'tidak_ada',
      headbandStyle: 'leher',
      headgear: 'topeng_anbu',
      armorStyle: 'rompi_jounin',
    },
    element: 'petir',
    outfitPrimary: '#292524',
    outfitAccent: '#F59E0B',
    weaponStyle: 'pedang_petir',
    backStyle: 'cincin_petir',
    scale: 1.04,
  },
  // Genin Shuriken Raksasa
  ene_103: {
    appearance: {
      gender: 'pria',
      hairStyle: 0,
      hairColor: '#1E3A8A',
      skinColor: '#F7D3B0',
      headbandColor: '#2563EB',
      faceStyle: 2,
      eyeColor: '#2563EB',
      faceAccessory: 'perban_hidung',
      headbandStyle: 'dahi',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'angin',
    outfitPrimary: '#2563EB',
    outfitAccent: '#38BDF8',
    weaponStyle: 'kipas_raksasa',
    backStyle: 'gulungan',
  },
  // Kunoichi Kunai Biru
  ene_104: {
    appearance: {
      gender: 'wanita',
      hairStyle: 8,
      hairColor: '#1D4ED8',
      skinColor: '#FDE8D7',
      headbandColor: '#0284C7',
      faceStyle: 4,
      eyeColor: '#06B6D4',
      faceAccessory: 'tidak_ada',
      headbandStyle: 'dahi',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'air',
    outfitPrimary: '#1E3A8A',
    outfitAccent: '#60A5FA',
    weaponStyle: 'kunai',
    backStyle: 'tidak_ada',
  },
  // Shinobi Sai Kembar
  ene_105: {
    appearance: {
      gender: 'pria',
      hairStyle: 6,
      hairColor: '#0F172A',
      skinColor: '#E8B892',
      headbandColor: '#CA8A04',
      faceStyle: 0,
      eyeColor: '#FACC15',
      faceAccessory: 'masker',
      headbandStyle: 'dahi',
      headgear: 'tidak_ada',
      armorStyle: 'rompi_jounin',
    },
    element: 'petir',
    outfitPrimary: '#1E293B',
    outfitAccent: '#EAB308',
    weaponStyle: 'belati_ganda',
    backStyle: 'tidak_ada',
  },
  // Perampok Gurun Bilah Ganda
  ene_107: {
    appearance: {
      gender: 'pria',
      hairStyle: 2,
      hairColor: '#451A03',
      skinColor: '#B77B54',
      headbandColor: '#D97706',
      faceStyle: 5,
      eyeColor: '#D97706',
      faceAccessory: 'masker',
      headbandStyle: 'tanpa',
      headgear: 'tudung_bayangan',
      armorStyle: 'standar',
    },
    element: 'tanah',
    outfitPrimary: '#78350F',
    outfitAccent: '#F59E0B',
    weaponStyle: 'belati_ganda',
    backStyle: 'pedang_punggung',
  },
  // Pengintai Belati Mungil
  ene_108: {
    appearance: {
      gender: 'pria',
      hairStyle: 2,
      hairColor: '#365314',
      skinColor: '#E8B892',
      headbandColor: '#15803D',
      faceStyle: 5,
      eyeColor: '#10B981',
      faceAccessory: 'luka_pipi',
      headbandStyle: 'miring',
      headgear: 'tidak_ada',
      armorStyle: 'standar',
    },
    element: 'angin',
    outfitPrimary: '#3F4E26',
    outfitAccent: '#84CC16',
    weaponStyle: 'kunai',
    backStyle: 'tidak_ada',
    scale: 0.92,
  },
  // Pembunuh Jubah Cokelat
  ene_109: {
    appearance: {
      gender: 'pria',
      hairStyle: 4,
      hairColor: '#292524',
      skinColor: '#D49A70',
      headbandColor: '#92400E',
      faceStyle: 7,
      eyeColor: '#F59E0B',
      faceAccessory: 'masker',
      headbandStyle: 'dahi',
      headgear: 'topeng_anbu',
      armorStyle: 'standar',
    },
    element: 'tanah',
    outfitPrimary: '#573B26',
    outfitAccent: '#B45309',
    weaponStyle: 'katana',
    backStyle: 'jubah_angin',
  },
  // Rogue Daun Sai Hijau
  ene_110: {
    appearance: {
      gender: 'pria',
      hairStyle: 0,
      hairColor: '#064E3B',
      skinColor: '#F7D3B0',
      headbandColor: '#15803D',
      faceStyle: 1,
      eyeColor: '#10B981',
      faceAccessory: 'luka_mata',
      headbandStyle: 'miring',
      headgear: 'tidak_ada',
      armorStyle: 'rompi_jounin',
    },
    element: 'angin',
    outfitPrimary: '#14532D',
    outfitAccent: '#22C55E',
    weaponStyle: 'belati_ganda',
    backStyle: 'tidak_ada',
  },
  // Kapten Rogue Zirah Hijau / Boss Orochi Panglima Guntur
  ene_111: {
    appearance: {
      gender: 'pria',
      hairStyle: 9,
      hairColor: '#0F172A',
      skinColor: '#D49A70',
      headbandColor: '#15803D',
      faceStyle: 3,
      eyeColor: '#FACC15',
      faceAccessory: 'menpo_besi',
      headbandStyle: 'tanpa',
      headgear: 'helm_samurai',
      armorStyle: 'zirah_samurai',
    },
    element: 'petir',
    outfitPrimary: '#064E3B',
    outfitAccent: '#FACC15',
    weaponStyle: 'pedang_petir',
    backStyle: 'cincin_petir',
    bloodlineColor: '#EAB308',
    scale: 1.14,
  },
  // Bandit Tudung Hijau
  ene_112: {
    appearance: {
      gender: 'pria',
      hairStyle: 2,
      hairColor: '#1C1917',
      skinColor: '#D49A70',
      headbandColor: '#166534',
      faceStyle: 7,
      eyeColor: '#4ADE80',
      faceAccessory: 'pelindung_mata',
      headbandStyle: 'tanpa',
      headgear: 'tudung_bayangan',
      armorStyle: 'standar',
    },
    element: 'tanah',
    outfitPrimary: '#1E3F20',
    outfitAccent: '#65A30D',
    weaponStyle: 'belati_ganda',
    backStyle: 'tidak_ada',
  },
  // Brute Gada Kembar
  ene_113: {
    appearance: {
      gender: 'pria',
      hairStyle: 6,
      hairColor: '#292524',
      skinColor: '#B77B54',
      headbandColor: '#991B1B',
      faceStyle: 3,
      eyeColor: '#DC2626',
      faceAccessory: 'luka_pipi',
      headbandStyle: 'tanpa',
      headgear: 'tanduk_oni',
      armorStyle: 'zirah_samurai',
    },
    element: 'tanah',
    outfitPrimary: '#3F2E26',
    outfitAccent: '#D97706',
    weaponStyle: 'pedang_api',
    backStyle: 'gulungan',
    bodyScaleX: 1.16,
    scale: 1.1,
  },
};

/**
 * Unified HD Classic Ninja Saga Compact Vector Enemy Rig (All 30 EnemySpriteIds).
 * - 21 Humanoid Shinobi/Samurai/Bandit/Ronin enemies use the exact same compact vector rig
 *   as the player for seamless artstyle cohesion.
 * - 9 Special Creatures/Bosses/Training Dummies (ene_01, ene_116, ene_102, ene_100, ene_114,
 *   ene_115, ene_117, ene_118, ene_119) render bespoke razor-sharp cel-shaded vector rigs with
 *   warm-ink #1E1614 outlines, full skeletal battle motion, hitFlash, and silhouetteMode.
 */
export const HdEnemyVectorRig: React.FC<HdEnemyVectorRigProps> = ({
  spriteId,
  animState = 'idle',
  facing = 'left',
  size = 148,
  scaleOverride,
  playbackRate = 1,
  hitFlash = false,
  silhouetteMode = false,
  staticPreview = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const { effectiveQuality, prefersReducedMotion } = useVfx();
  const isStatic = staticPreview || effectiveQuality === 'nonaktif' || prefersReducedMotion;

  const humanoid = HUMANOID_ENEMY_BLUEPRINTS[spriteId];

  // Always call pose hook unconditionally so hooks order never changes
  const pose = useShinobiRigPose(animState, {
    staticMode: isStatic,
    playbackRate,
  });

  if (humanoid) {
    const finalScale = scaleOverride ?? humanoid.scale ?? 1.0;
    const renderSize = Math.round(size * Math.min(1.22, Math.max(0.84, finalScale)));
    const sx = humanoid.bodyScaleX ?? 1;
    const sy = humanoid.bodyScaleY ?? 1;
    const isHumanoidAttack = animState === 'attack' || animState === 'cast';
    const isPoison = spriteId === 'ene_04';
    const isFireMace = spriteId === 'ene_02';
    const isWaterSpear = spriteId === 'ene_10';
    const isBruteSlam = spriteId === 'ene_113';
    const isShadowDash = spriteId === 'ene_05' || spriteId === 'ene_08';

    return (
      <div
        className={`relative inline-flex items-end justify-center select-none ${className}`}
        style={{
          width: size,
          height: size,
        }}
      >
        {/* Per-Enemy Signature Attack VFX Layer for Humanoid Enemies */}
        {isHumanoidAttack && !silhouetteMode && (
          <svg
            viewBox="0 0 200 200"
            width={size}
            height={size}
            className="pointer-events-none absolute inset-0 z-20 overflow-visible"
            style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
            aria-hidden="true"
          >
            {isPoison && (
              <g opacity="0.88">
                <circle cx="152" cy="86" r="22" fill="#A855F7" stroke="#581C87" strokeWidth="2.4" />
                <circle cx="174" cy="78" r="18" fill="#C084FC" stroke="#581C87" strokeWidth="2" />
                <circle cx="168" cy="102" r="15" fill="#9333EA" />
              </g>
            )}
            {isFireMace && (
              <g>
                <path d="M138 144 C156 106, 186 112, 192 146 C174 162, 148 164, 138 144 Z" fill="#F97316" stroke="#18110D" strokeWidth="2.4" />
                <path d="M150 144 C162 122, 178 124, 182 144 Z" fill="#FEF08A" />
              </g>
            )}
            {isWaterSpear && (
              <g>
                <path d="M126 56 C176 68, 196 116, 162 162 C170 124, 156 88, 120 72 Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2.4" />
                <path d="M134 64 C168 78, 182 114, 160 150" fill="none" stroke="#E0F2FE" strokeWidth="3.2" strokeLinecap="round" />
              </g>
            )}
            {isBruteSlam && (
              <g>
                <path d="M126 172 L152 136 L162 156 L192 128 L178 176 Z" fill="#FFFFFF" stroke="#18110D" strokeWidth="2.4" strokeLinejoin="round" />
              </g>
            )}
            {isShadowDash && (
              <g opacity="0.65">
                <line x1="18" y1="68" x2="74" y2="68" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
                <line x1="8" y1="98" x2="66" y2="98" stroke="#E2E8F0" strokeWidth="5" strokeLinecap="round" />
                <line x1="22" y1="128" x2="72" y2="128" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
              </g>
            )}
          </svg>
        )}

        <div
          style={{
            transform: sx !== 1 || sy !== 1 ? `scale(${sx}, ${sy})` : undefined,
            transformOrigin: 'bottom center',
          }}
        >
          <ShinobiSprite
            appearance={humanoid.appearance}
            element={humanoid.element}
            outfitPrimary={humanoid.outfitPrimary}
            outfitAccent={humanoid.outfitAccent}
            weaponStyle={humanoid.weaponStyle}
            backStyle={humanoid.backStyle}
            bloodlineColor={humanoid.bloodlineColor}
            facing={facing}
            animState={animState}
            size={renderSize}
            staticPreview={staticPreview}
            forceRig
            hitFlash={hitFlash}
            silhouetteMode={silhouetteMode}
            rigOptions={{ playbackRate }}
          />
        </div>
      </div>
    );
  }

  // ===== 9 BESPOKE AUTHENTIC NINJA SAGA FLASH VECTOR RIGS (Matched to ene_01/114/115/117/118/119 sheets) =====
  const ink = SHINOBI_INK;
  const isDead = animState === 'dead';
  const isAttack = animState === 'attack' || animState === 'cast';
  const isHit = animState === 'hit';
  const bobY = isStatic ? 0 : pose.hipY * 0.7;
  const leanX = isStatic ? 0 : pose.hipX * 0.85;
  const tiltDeg = isStatic ? 0 : isHit ? -14 : pose.torsoRot * 0.62;
  const armSwing = isStatic ? 0 : pose.farUpperArmRot * 0.68;
  const filterAttr = silhouetteMode
    ? `url(#es_sil_${uid})`
    : hitFlash
    ? `url(#es_hit_${uid})`
    : undefined;

  const renderSpecialRig = () => {
    switch (spriteId) {
      // -------------------------------------------------------------
      // TRAINING DUMMIES (ene_01.png & ene_116.png: green bamboo post, 3 red bullseye targets, breaks into 3 straw pieces on KO!)
      // -------------------------------------------------------------
      case 'ene_01':
      case 'ene_116': {
        const armored = spriteId === 'ene_116';
        if (isDead) {
          // Authentic ene_01 frame 161/169 KO: broken into 3 scattered straw pieces on the ground
          return (
            <g>
              {/* Broken Bamboo Stub */}
              <rect x="95" y="164" width="10" height="22" rx="2" fill="#65A30D" stroke={ink} strokeWidth="2.0" />
              {/* Piece 1: Upper Torso Straw Bundle with Bullseye */}
              <g transform="translate(56, 152) rotate(-28)">
                <rect x="-18" y="-12" width="36" height="24" rx="5" fill="#D9BC82" stroke={ink} strokeWidth="1.9" />
                <circle cx="0" cy="0" r="9" fill="#FFFFFF" stroke={ink} strokeWidth="1.4" />
                <circle cx="0" cy="0" r="5.5" fill="#DC2626" />
                <circle cx="0" cy="0" r="2.2" fill="#FFFFFF" />
              </g>
              {/* Piece 2: Head Straw Ball with Target */}
              <g transform="translate(106, 166) rotate(18)">
                <circle cx="0" cy="0" r="14" fill="#E2C78F" stroke={ink} strokeWidth="1.9" />
                <circle cx="0" cy="0" r="8.5" fill="#FFFFFF" stroke={ink} strokeWidth="1.3" />
                <circle cx="0" cy="0" r="5" fill="#DC2626" />
              </g>
              {/* Piece 3: Lower Straw Leg Bundle */}
              <g transform="translate(148, 168) rotate(24)">
                <path d="M-20 -8 L20 -10 L18 10 L-18 8 Z" fill="#C9A86A" stroke={ink} strokeWidth="1.9" />
                <line x1="-10" y1="-8" x2="-10" y2="8" stroke="#452C1E" strokeWidth="2" />
              </g>
            </g>
          );
        }

        return (
          <g transform={`translate(${leanX * 0.35}, 0) rotate(${tiltDeg * 1.15} 100 184)`}>
            {/* Green Segmented Bamboo Support Pole */}
            <rect x="95" y="138" width="10" height="48" rx="3" fill="#65A30D" stroke={ink} strokeWidth="2.0" />
            <line x1="95" y1="154" x2="105" y2="154" stroke="#3F6212" strokeWidth="2.2" />
            <line x1="95" y1="170" x2="105" y2="170" stroke="#3F6212" strokeWidth="2.2" />
            {/* Straw Bundle Arms (Horizontal) */}
            <path d="M54 88 L146 88 L144 100 L56 100 Z" fill="#D4B475" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <line x1="64" y1="88" x2="64" y2="100" stroke="#452C1E" strokeWidth="2.4" />
            <line x1="136" y1="88" x2="136" y2="100" stroke="#452C1E" strokeWidth="2.4" />
            {/* Tied Straw Leg Bundles */}
            <path d="M78 136 L74 166 L94 164 L96 138 Z" fill="#C9A86A" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M104 138 L106 164 L126 166 L122 136 Z" fill="#B89558" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            {/* Straw Scarecrow Body */}
            <path d="M74 78 L126 78 L124 146 L76 146 Z" fill="#D9BC82" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M104 79 L125 79 L123 145 L102 145 Z" fill="#B59356" opacity="0.55" />
            {/* Straw Grain & Neck Tie */}
            <path d="M84 82 L82 142 M94 82 L94 142 M114 82 L116 142" stroke="#8C6D3B" strokeWidth="1.1" opacity="0.65" />
            <path d="M82 76 Q100 84 118 76" fill="none" stroke="#27272A" strokeWidth="3.2" />
            {/* Straw Tied Head & Top Knot Tuft */}
            <path d="M90 36 L110 36 L106 46 L94 46 Z" fill="#D9BC82" stroke={ink} strokeWidth="1.8" />
            <circle cx="100" cy="60" r="18" fill="#E2C78F" stroke={ink} strokeWidth="2.0" />
            {/* 3 Iconic Ninja Saga Red-White Bullseye Targets */}
            {[
              { cx: 100, cy: 60, r: 12 },
              { cx: 114, cy: 96, r: 11 },
              { cx: 95, cy: 118, r: 15 },
            ].map((t, idx) => (
              <g key={idx}>
                <circle cx={t.cx} cy={t.cy} r={t.r} fill="#FFFFFF" stroke={ink} strokeWidth="1.65" />
                <circle cx={t.cx} cy={t.cy} r={t.r * 0.68} fill="#DC2626" stroke={ink} strokeWidth="1.1" />
                <circle cx={t.cx} cy={t.cy} r={t.r * 0.36} fill="#FFFFFF" />
                <circle cx={t.cx} cy={t.cy} r={t.r * 0.16} fill="#DC2626" />
              </g>
            ))}
            {/* Embedded Kunai & Bamboo Shoulder Guards for Armored Training Dummy (ene_116) */}
            {armored && (
              <g>
                <path d="M62 84 L78 80 L76 106 L60 102 Z" fill="#3F6212" stroke={ink} strokeWidth="1.9" />
                <g transform="translate(120, 62) rotate(-22)">
                  <polygon points="0,-3.5 18,0 0,3.5" fill="#CBD5E1" stroke={ink} strokeWidth="1.6" />
                  <rect x="-9" y="-1.8" width="9" height="3.6" fill="#181C26" stroke={ink} strokeWidth="1.3" />
                </g>
              </g>
            )}
          </g>
        );
      }

      // -------------------------------------------------------------
      // BONEKA TANUKI KLONING (ene_102 catalog alignment: straw tanuki doll with chest bullseye + kage bunshin smoke poof!)
      // -------------------------------------------------------------
      case 'ene_102': {
        return (
          <g transform={`translate(${leanX}, ${bobY}) rotate(${tiltDeg * 0.55} 100 132)`}>
            {/* Kage Bunshin Clone Smoke Poof Cloud on Attack/Cast */}
            {isAttack && !isDead && (
              <g opacity="0.92">
                <circle cx="48" cy="112" r="24" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2.2" />
                <circle cx="34" cy="96" r="18" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.8" />
                <circle cx="152" cy="108" r="22" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="2.2" />
                <circle cx="164" cy="92" r="16" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.8" />
              </g>
            )}
            {/* Striped Bushy Tanuki Straw Tail */}
            <path
              d="M78 142 C34 140, 22 104, 44 82 C62 96, 68 118, 84 134 Z"
              fill="#B47B46"
              stroke={ink}
              strokeWidth="2.0"
              strokeLinejoin="round"
            />
            <path d="M40 94 L62 108 M44 114 L68 124" stroke="#452C1E" strokeWidth="4.2" strokeLinecap="round" />
            {/* Tanuki Puppet Stubby Legs */}
            <path d="M80 148 L72 182 L90 182 L96 150 Z" fill="#925F34" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M104 150 L110 182 L128 182 L120 148 Z" fill="#925F34" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            {/* Rounded Tanuki Straw-Doll Belly & Crimson Leaf Sash */}
            <ellipse cx="100" cy="118" rx="34" ry="38" fill="#C9965B" stroke={ink} strokeWidth="2.1" />
            <ellipse cx="100" cy="122" rx="24" ry="26" fill="#EAD4AD" stroke={ink} strokeWidth="1.5" />
            <path d="M68 134 Q100 144 132 134 L130 144 Q100 152 70 144 Z" fill="#DC2626" stroke={ink} strokeWidth="1.8" />
            {/* Iconic Chest Red-White Bullseye Target on Tanuki Doll */}
            <circle cx="100" cy="116" r="14" fill="#FFFFFF" stroke={ink} strokeWidth="1.7" />
            <circle cx="100" cy="116" r="9.5" fill="#DC2626" />
            <circle cx="100" cy="116" r="5" fill="#FFFFFF" />
            <circle cx="100" cy="116" r="2.2" fill="#DC2626" />
            {/* Puppet Arms */}
            <g transform={`rotate(${-armSwing * 0.6} 70 102)`}>
              <path d="M70 96 L48 112 L56 122 L76 108 Z" fill="#B47B46" stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
            </g>
            <g transform={`rotate(${armSwing * 0.85} 130 102)`}>
              <path d="M130 96 L154 110 L146 122 L124 108 Z" fill="#B47B46" stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
              {/* Wooden Practice Kunai in Tanuki Paw */}
              <polygon points="152,110 174,104 156,120" fill="#CBD5E1" stroke={ink} strokeWidth="1.6" />
            </g>
            {/* Tanuki Head, Round Ears, Green Leaf Charm & Dark Bandit Eye Patches */}
            <g transform={`rotate(${pose.headRot * 0.6} 100 76)`}>
              <circle cx="76" cy="40" r="11" fill="#925F34" stroke={ink} strokeWidth="2.0" />
              <circle cx="76" cy="40" r="5.5" fill="#EAD4AD" />
              <circle cx="124" cy="40" r="11" fill="#925F34" stroke={ink} strokeWidth="2.0" />
              <circle cx="124" cy="40" r="5.5" fill="#EAD4AD" />
              <ellipse cx="100" cy="62" rx="27" ry="22" fill="#C9965B" stroke={ink} strokeWidth="2.0" />
              {/* Green Transformation Leaf on Forehead */}
              <path d="M98 42 C92 26, 114 24, 110 42 Z" fill="#16A34A" stroke={ink} strokeWidth="1.6" />
              {/* Dark Tanuki Eye Mask Patches */}
              <ellipse cx="87" cy="60" rx="10" ry="7.5" fill="#3B2314" stroke={ink} strokeWidth="1.5" />
              <ellipse cx="113" cy="60" rx="10" ry="7.5" fill="#3B2314" stroke={ink} strokeWidth="1.5" />
              <circle cx="88" cy="60" r="2.6" fill="#FDE047" />
              <circle cx="112" cy="60" r="2.6" fill="#FDE047" />
              {/* Tanuki Snout & Grin */}
              <ellipse cx="100" cy="70" rx="10" ry="6.5" fill="#F4E3C5" stroke={ink} strokeWidth="1.5" />
              <circle cx="100" cy="67" r="3" fill={ink} />
              <path d="M94 73 Q100 77 106 73" fill="none" stroke={ink} strokeWidth="1.7" />
            </g>
          </g>
        );
      }

      // -------------------------------------------------------------
      // GINKOTSU RAKSASA FLAIL PETIR (ene_114.png exact reference: black-cream warrior + dual spiked flails + lightning!)
      // -------------------------------------------------------------
      case 'ene_114': {
        const renderSpikedBall = (cx: number, cy: number, r = 16) => (
          <g transform={`translate(${cx}, ${cy})`}>
            <circle cx="0" cy="0" r={r} fill="#CBD5E1" stroke={ink} strokeWidth="1.9" />
            <circle cx="-4" cy="-4" r={r * 0.35} fill="#F8FAFC" opacity="0.8" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <polygon
                key={deg}
                points={`0,${-r - 7} -3.5,${-r + 1} 3.5,${-r + 1}`}
                transform={`rotate(${deg})`}
                fill="#E2E8F0"
                stroke={ink}
                strokeWidth="1.4"
              />
            ))}
          </g>
        );
        return (
          <g transform={`translate(${leanX}, ${bobY}) rotate(${tiltDeg * 0.5} 100 135)`}>
            {/* Electric Storm Crackles (ene_114 frame 105/121) */}
            {!isDead && (
              <path
                d="M28 54 L46 70 L36 86 L54 104 M162 42 L148 64 L162 80 L144 102"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.6"
                strokeLinecap="round"
                className={isStatic ? undefined : 'anim-chakra-glow'}
              />
            )}
            {/* Rear Flail Weapon */}
            <g transform={`rotate(${-armSwing * 0.6} 70 92)`}>
              <line x1="76" y1="88" x2="108" y2="48" stroke="#334155" strokeWidth="4" />
              {renderSpikedBall(112, 44, 15)}
            </g>
            {/* Wide Braced Black & Cream-Banded Warrior Legs */}
            <path d="M74 134 L56 184 L80 184 L92 140 Z" fill="#181C26" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M58 176 L80 176 L80 184 L54 184 Z" fill="#C4A478" stroke={ink} strokeWidth="1.7" />
            <path d="M108 140 L122 184 L146 184 L132 134 Z" fill="#181C26" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M122 176 L148 176 L148 184 L122 184 Z" fill="#C4A478" stroke={ink} strokeWidth="1.7" />
            {/* Forward-Hunched Black & Cream Banded Muscular Torso (exact ene_114.png!) */}
            <path d="M62 82 L134 78 L128 142 L68 142 Z" fill="#181C26" stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
            {/* Cream/Tan Diagonal Armor Straps & Waist Sash */}
            <path d="M68 84 L124 128 L116 138 L64 94 Z" fill="#E6D2B5" stroke={ink} strokeWidth="1.65" />
            <rect x="66" y="128" width="64" height="12" rx="3" fill="#E6D2B5" stroke={ink} strokeWidth="1.8" />
            <rect x="92" y="126" width="12" height="15" rx="2" fill="#DC2626" stroke={ink} strokeWidth="1.6" />
            {/* Muscular Tan Shoulders & Head */}
            <circle cx="114" cy="70" r="19" fill="#D9A87E" stroke={ink} strokeWidth="2.0" />
            <path d="M96 64 Q114 48 132 64 L126 56 L102 56 Z" fill="#181C26" stroke={ink} strokeWidth="1.8" />
            <path d="M104 68 L116 72 M126 68 L118 72" stroke={ink} strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="110" cy="73" r="2.2" fill="#38BDF8" />
            <circle cx="123" cy="73" r="2.2" fill="#38BDF8" />
            {/* Front Flail Arm Reaching Forward-Down (exact ene_114.png pose!) */}
            <g transform={`rotate(${armSwing * 0.85} 122 96)`}>
              <path d="M116 90 L146 116 L136 126 L108 102 Z" fill="#D9A87E" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
              <line x1="142" y1="120" x2={isAttack ? 178 : 168} y2={isAttack ? 96 : 146} stroke="#334155" strokeWidth="4.2" strokeDasharray="5 3" />
              {renderSpikedBall(isAttack ? 180 : 170, isAttack ? 92 : 150, 17)}
            </g>
          </g>
        );
      }

      // -------------------------------------------------------------
      // RAJA SUMO PALU KEMBAR (ene_115.png exact reference: bare-chested tan sumo, white shorts, red sash, twin long golden spherical mallets!)
      // -------------------------------------------------------------
      case 'ene_115': {
        return (
          <g transform={`translate(${leanX}, ${bobY}) rotate(${tiltDeg * 0.45} 100 136)`}>
            {/* Wide Planted Sumo Legs with Black Shin Wraps */}
            <path d="M72 138 L52 184 L74 184 L88 144 Z" fill="#181C26" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M112 144 L126 184 L148 184 L128 138 Z" fill="#181C26" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M48 179 L76 179 L76 185 L48 185 Z" fill="#D99B66" stroke={ink} strokeWidth="1.7" />
            <path d="M124 179 L152 179 L152 185 L124 185 Z" fill="#D99B66" stroke={ink} strokeWidth="1.7" />
            {/* White Sumo Combat Shorts + Red Obi Sash (exact ene_115.png!) */}
            <path d="M68 124 L134 124 L142 160 L114 156 L100 144 L86 156 L60 160 Z" fill="#F8FAFC" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M68 122 Q100 132 134 122 L132 136 Q100 144 70 136 Z" fill="#DC2626" stroke={ink} strokeWidth="1.9" />
            <path d="M96 134 L90 164 L100 160 L106 134 Z" fill="#DC2626" stroke={ink} strokeWidth="1.7" />
            {/* Bare-Chested Broad Muscular Tan Sumo Torso + Black Diagonal Harness */}
            <path d="M64 74 C76 62, 126 62, 138 74 L134 128 L68 128 Z" fill="#D99B66" stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M104 68 L136 74 L132 126 L102 126 Z" fill="#BA7B47" opacity="0.5" />
            <path d="M72 72 L126 124" stroke="#181C26" strokeWidth="6.5" strokeLinecap="round" />
            {/* Rear Arm & Long-Handled Golden Spherical Mallet */}
            <g transform={`rotate(${-armSwing * 0.7} 74 90)`}>
              <path d="M66 84 L90 112 L78 122 L56 96 Z" fill="#D99B66" stroke={ink} strokeWidth="2.0" />
              <line x1="84" y1="116" x2="146" y2="144" stroke="#78350F" strokeWidth="4.2" strokeLinecap="round" />
              <circle cx="152" cy="148" r="17" fill="#E6D598" stroke={ink} strokeWidth="2.1" />
              <circle cx="147" cy="143" r="6" fill="#FEF9C3" opacity="0.75" />
            </g>
            {/* Sumo Head & Classic Topknot */}
            <circle cx="108" cy="64" r="19" fill="#D99B66" stroke={ink} strokeWidth="2.0" />
            <ellipse cx="102" cy="43" rx="8" ry="6" fill="#181C26" stroke={ink} strokeWidth="1.8" />
            <path d="M96 60 L108 64 M122 60 L112 64" stroke={ink} strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="102" cy="66" r="2.1" fill={ink} />
            <circle cx="117" cy="66" r="2.1" fill={ink} />
            <path d="M102 74 Q110 71 118 74" fill="none" stroke={ink} strokeWidth="2.0" />
            {/* Front Arm & Long-Handled Golden Spherical Mallet (exact ene_115.png!) */}
            <g transform={`rotate(${armSwing * 0.9} 126 92)`}>
              <path d="M120 86 L146 112 L134 122 L110 98 Z" fill="#D99B66" stroke={ink} strokeWidth="2.0" />
              <rect x="128" y="96" width="14" height="10" rx="2" transform="rotate(38 135 101)" fill="#181C26" stroke={ink} strokeWidth="1.5" />
              <line x1="138" y1="114" x2={isAttack ? 186 : 178} y2={isAttack ? 78 : 132} stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx={isAttack ? 188 : 182} cy={isAttack ? 74 : 136} r="18" fill="#E6D598" stroke={ink} strokeWidth="2.1" />
              <circle cx={isAttack ? 183 : 177} cy={isAttack ? 69 : 131} r="6.5" fill="#FEF9C3" opacity="0.8" />
            </g>
          </g>
        );
      }

      // -------------------------------------------------------------
      // SHOGUN HANTU MERAH / PEMANGGIL SEGEL GELAP (ene_100)
      // -------------------------------------------------------------
      case 'ene_100': {
        return (
          <g transform={`translate(${leanX}, ${bobY - 6}) rotate(${tiltDeg * 0.45} 100 120)`}>
            {!isDead && (
              <g className={isStatic ? undefined : 'anim-chakra-glow'}>
                <circle
                  cx="100"
                  cy="96"
                  r="60"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="3.2"
                  strokeDasharray="13 7"
                  opacity="0.88"
                />
                <circle cx="100" cy="96" r="44" fill="#7F1D1D" opacity="0.2" stroke="#F87171" strokeWidth="1.8" />
                <polygon
                  points="100,42 146,122 54,122"
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2.0"
                  opacity="0.72"
                />
              </g>
            )}
            <path
              d="M66 84 L134 84 L146 180 L122 164 L104 184 L86 164 L56 178 Z"
              fill="#181420"
              stroke={ink}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path d="M68 82 L132 82 L126 142 L74 142 Z" fill="#7F1D1D" stroke={ink} strokeWidth="2.0" />
            <line x1="72" y1="100" x2="128" y2="100" stroke="#FACC15" strokeWidth="2.1" />
            <line x1="74" y1="118" x2="126" y2="118" stroke="#FACC15" strokeWidth="2.1" />
            <path d="M46 82 L74 76 L70 110 L42 104 Z" fill="#991B1B" stroke={ink} strokeWidth="2.0" />
            <path d="M154 82 L126 76 L130 110 L158 104 Z" fill="#991B1B" stroke={ink} strokeWidth="2.0" />
            <g transform={`rotate(${pose.headRot * 0.5} 100 76)`}>
              <path d="M72 48 L128 48 L124 80 L100 88 L76 80 Z" fill="#0F172A" stroke={ink} strokeWidth="2.0" />
              <polygon points="82,58 96,62 84,65" fill="#EF4444" />
              <polygon points="118,58 104,62 116,65" fill="#EF4444" />
              <path d="M84 74 L92 69 L100 74 L108 69 L116 74" fill="none" stroke="#FACC15" strokeWidth="2.1" />
              <path d="M64 48 C66 18, 134 18, 136 48 Z" fill="#1E2433" stroke={ink} strokeWidth="2.1" />
              <path
                d="M96 42 C78 30, 68 14, 66 -2 C76 12, 86 24, 100 34 C114 24, 124 12, 134 -2 C132 14, 122 30, 104 42 Z"
                fill="#F59E0B"
                stroke={ink}
                strokeWidth="2.0"
                strokeLinejoin="round"
              />
              <circle cx="100" cy="36" r="5.5" fill="#FDE047" stroke={ink} strokeWidth="1.8" />
            </g>
            <g transform={`rotate(${armSwing * 0.9} 136 96)`}>
              <path d="M142 104 L182 32 L188 38 L152 112 Z" fill="#DC2626" stroke={ink} strokeWidth="2.0" />
              <line x1="149" y1="100" x2="181" y2="40" stroke="#FEF08A" strokeWidth="1.8" />
            </g>
          </g>
        );
      }

      // -------------------------------------------------------------
      // PUMPKIN FESTIVAL SHINOBIS & KING (ene_117 / ene_118 / ene_119 exact reference sheets!)
      // -------------------------------------------------------------
      case 'ene_117':
      case 'ene_118':
      case 'ene_119':
      default: {
        const isKing = spriteId === 'ene_119';
        const isScythe = spriteId === 'ene_117';
        return (
          <g transform={`translate(${leanX}, ${bobY}) rotate(${tiltDeg * 0.55} 100 132)`}>
            {/* Summoned Floating Giant Jack-o'-Lantern for Pumpkin Trickster King (ene_119 frame 183!) */}
            {isKing && !isDead && (
              <g className={isStatic ? undefined : 'anim-chakra-glow'}>
                <ellipse cx="42" cy="70" rx="18" ry="15" fill="#F97316" stroke={ink} strokeWidth="1.9" />
                <path d="M38 55 Q42 46 48 48 L45 56 Z" fill="#15803D" stroke={ink} strokeWidth="1.5" />
                <polygon points="32,66 40,70 34,73" fill="#181C26" />
                <polygon points="52,66 44,70 50,73" fill="#181C26" />
              </g>
            )}
            {/* Wide Shinobi Legs (Black suit + Green leafy shin wraps + Orange boots, exact ene_117/118!) */}
            <path d="M84 140 L64 182 L80 182 L96 144 Z" fill="#161922" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M68 164 L82 164 L80 176 L66 176 Z" fill={isKing ? '#181C26' : '#15803D'} stroke={ink} strokeWidth="1.6" />
            <path d="M62 176 L82 176 L83 184 L60 184 Z" fill={isKing ? '#181C26' : '#F97316'} stroke={ink} strokeWidth="1.7" />
            <path d="M106 144 L122 182 L138 182 L120 140 Z" fill="#161922" stroke={ink} strokeWidth="2.0" strokeLinejoin="round" />
            <path d="M118 164 L134 164 L136 176 L120 176 Z" fill={isKing ? '#181C26' : '#15803D'} stroke={ink} strokeWidth="1.6" />
            <path d="M120 176 L142 176 L144 184 L120 184 Z" fill={isKing ? '#181C26' : '#F97316'} stroke={ink} strokeWidth="1.7" />
            {/* Sleek Black Pumpkin Shinobi Torso + Leaf Collar / Red Collar & Yellow Waist Belt */}
            <path
              d="M74 84 L126 84 L122 146 L78 146 Z"
              fill="#161922"
              stroke={ink}
              strokeWidth="2.0"
              strokeLinejoin="round"
            />
            <path
              d="M72 86 L100 100 L128 86 L118 76 L82 76 Z"
              fill={isKing ? '#DC2626' : '#15803D'}
              stroke={ink}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <rect x="76" y="126" width="48" height="10" rx="2.5" fill={isKing ? '#DC2626' : '#EAB308'} stroke={ink} strokeWidth="1.75" />
            {/* Glowing Carved Jack-o'-Lantern Head */}
            <g transform={`rotate(${pose.headRot * 0.6} 100 76)`}>
              <ellipse cx="100" cy="54" rx="26" ry="22" fill="#F97316" stroke={ink} strokeWidth="2.0" />
              <path d="M85 34 Q79 54 85 74 M115 34 Q121 54 115 74" fill="none" stroke="#C2410C" strokeWidth="1.8" />
              {/* Green Leafy Pumpkin Stem */}
              <path d="M96 33 Q100 18 109 20 L105 33 Z" fill="#15803D" stroke={ink} strokeWidth="1.8" />
              <path d="M86 35 L98 31 L114 35" fill="none" stroke="#22C55E" strokeWidth="2.4" strokeLinecap="round" />
              {/* Fierce Glowing Eyes & Jagged Grin */}
              <polygon points="83,47 95,52 85,56" fill="#FEF08A" stroke={ink} strokeWidth="1.4" />
              <polygon points="117,47 105,52 115,56" fill="#FEF08A" stroke={ink} strokeWidth="1.4" />
              <path
                d="M84 63 L90 67 L95 62 L100 68 L105 62 L110 67 L116 63 L111 70 L89 70 Z"
                fill="#FEF08A"
                stroke={ink}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </g>
            {/* Weapon Arm: Bone-Curved Scythe (117), Curved Bone Blades (118), or White Gloved Trickster Claws (119) */}
            <g transform={`rotate(${armSwing * 0.85} 126 98)`}>
              {isScythe ? (
                <g>
                  <rect x="134" y="42" width="6.5" height="104" rx="2.5" fill="#E2E8F0" stroke={ink} strokeWidth="1.8" />
                  <path
                    d="M138 44 C174 36, 186 72, 166 102 C170 76, 160 58, 138 56 Z"
                    fill="#F8FAFC"
                    stroke={ink}
                    strokeWidth="2.0"
                    strokeLinejoin="round"
                  />
                </g>
              ) : isKing ? (
                <g>
                  <path d="M122 94 L152 108 L146 118 L118 104 Z" fill="#161922" stroke={ink} strokeWidth="1.85" />
                  <circle cx="152" cy="113" r="8.5" fill="#F8FAFC" stroke={ink} strokeWidth="1.85" />
                </g>
              ) : (
                <g>
                  <polygon points="130,98 168,88 154,110" fill="#F8FAFC" stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
                  <polygon points="130,110 164,122 144,124" fill="#CBD5E1" stroke={ink} strokeWidth="1.85" strokeLinejoin="round" />
                </g>
              )}
            </g>
            {/* Signature Attack VFX for Pumpkin Trio: Purple Poison Breath (117), Flash Slash (118), Giant Falling Jack-o'-Lantern Bomb (119) */}
            {isAttack && !isDead && (
              <g>
                {isScythe && (
                  <g opacity="0.9">
                    <circle cx="152" cy="70" r="20" fill="#A855F7" stroke="#581C87" strokeWidth="2" />
                    <circle cx="174" cy="64" r="16" fill="#C084FC" stroke="#581C87" strokeWidth="1.8" />
                    <circle cx="164" cy="84" r="14" fill="#9333EA" />
                  </g>
                )}
                {isKing && (
                  <g>
                    <ellipse cx="164" cy="144" rx="28" ry="22" fill="#F97316" stroke={ink} strokeWidth="2.4" />
                    <path d="M158 122 Q164 108 172 112 L168 124 Z" fill="#15803D" stroke={ink} strokeWidth="1.8" />
                    <polygon points="150,138 160,144 152,148" fill="#FEF08A" />
                    <polygon points="178,138 168,144 176,148" fill="#FEF08A" />
                    <circle cx="144" cy="166" r="11" fill="#94A3B8" opacity="0.7" />
                    <circle cx="182" cy="166" r="10" fill="#94A3B8" opacity="0.7" />
                  </g>
                )}
                {!isScythe && !isKing && (
                  <path
                    d="M142 54 L182 96 L154 114 L188 148 L138 126 Z"
                    fill="#FFFFFF"
                    stroke={ink}
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                )}
              </g>
            )}
          </g>
        );
      }
    }
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${
        isDead ? 'opacity-50 grayscale' : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        style={{
          transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          overflow: 'visible',
        }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`es_shadow_${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#090C12" stopOpacity="0.62" />
            <stop offset="70%" stopColor="#090C12" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#090C12" stopOpacity="0" />
          </radialGradient>
          <filter id={`es_sil_${uid}`}>
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.067  0 0 0 0 0.075  0 0 0 0 0.094  0 0 0 1 0"
            />
          </filter>
          {/* Authentic Classic Ninja Saga Pure-White Impact Silhouette */}
          <filter id={`es_hit_${uid}`}>
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"
            />
          </filter>
        </defs>

        {/* Soft Feathered Ground Shadow */}
        {!isDead && (
          <ellipse cx="100" cy="186" rx="48" ry="10" fill={`url(#es_shadow_${uid})`} />
        )}

        <g filter={filterAttr}>{renderSpecialRig()}</g>

        {/* Authentic Ninja Saga Katakana Hit SFX Pop */}
        {hitFlash && !silhouetteMode && (
          <g style={{ pointerEvents: 'none' }} transform="translate(76, 12) rotate(-10)">
            <text
              x="4"
              y="26"
              fontSize="24"
              fontWeight="900"
              fontStyle="italic"
              fill="#EF4444"
              stroke="#FFFFFF"
              strokeWidth="4"
              paintOrder="stroke"
            >
              ガッ
            </text>
            <text
              x="4"
              y="26"
              fontSize="24"
              fontWeight="900"
              fontStyle="italic"
              fill="#EF4444"
              stroke={ink}
              strokeWidth="1.5"
              paintOrder="stroke"
            >
              ガッ
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
