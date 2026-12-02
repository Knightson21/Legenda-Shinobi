import React from 'react';
import {
  ARMOR_VISUAL_RULES,
  GREAVES_VISUAL_RULES,
  VAMBRACE_VISUAL_RULES,
  WEAPON_GRIP_RULES,
} from '../../game/equipmentVisualRules';
import type {
  BoneCalibrationOverride,
  ModularBoneDef,
  ModularRigBlueprint,
  SolvedBoneTransform,
} from '../../game/modularRigSystem';
import type {
  ArmorStyleType,
  BackVisualStyle,
  GreavesVisualStyle,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from '../../game/types';
import type { GearMaterialTier } from '../../game/gearVisualizer';
import {
  getGearTierPatternOpacity,
  getGearTierPatternUrl,
  getGearTierSheenUrl,
} from './GearVisualizerDefs';
import { SHINOBI_INK, shiftHexColor } from './animeFaceSystem';
import type { PivotMap, RigPose } from './shinobiRigEngine';
import {
  deformLocalLimbContour,
  type DeformationMatrixResult,
} from '../../game/skeletalDeformationMatrix';
import type { PainterlyCharacterPalette } from '../../game/painterlyCharacterPalette';
import {
  MATERIAL_FINISH_SPECS,
  type MaterialFinishType,
  type ResolvedModularLayerVisuals,
} from '../../game/modularEquipmentSystem';

const INK = SHINOBI_INK;

export interface Shinobi34VisualCtx {
  uid: string;
  isFemale: boolean;
  skinColor: string;
  armorStyle: ArmorStyleType;
  vambraceStyle: VambraceVisualStyle;
  greavesStyle: GreavesVisualStyle;
  weaponStyle: WeaponVisualStyle;
  backStyle: BackVisualStyle;
  headgearTier?: GearMaterialTier;
  bodyTier?: GearMaterialTier;
  vambraceTier?: GearMaterialTier;
  greavesTier?: GearMaterialTier;
  weaponTier?: GearMaterialTier;
  bodyPrim: string;
  bodyAcc: string;
  bodyAura?: string;
  vambPrim: string;
  vambAcc: string;
  vambAura?: string;
  greavePrim: string;
  greaveAcc: string;
  greaveAura?: string;
  weaponPrim?: string;
  weaponAcc?: string;
  weaponAura?: string;
  backPrim?: string;
  backAcc?: string;
  backAura?: string;
  rimColor: string;
  chakraGradUrl: string;
  isDead: boolean;
  silhouetteMode: boolean;
  /** Semi-realistic painterly palette & material-tinted colored lineart inks */
  palette: PainterlyCharacterPalette;
  skinGradUrl: string;
  clothPrimGradUrl: string;
  clothAccGradUrl: string;
  vambGradUrl: string;
  greaveGradUrl: string;
  /** Mastercraft forged steel, Maki-e gold, lacquer sheen & woven haori pattern URLs */
  haoriPatternUrl: string;
  forgedSteelUrl: string;
  goldFiligreeUrl: string;
  lacquerSheenUrl: string;
  /** Hierarchical traveling-wave cloth physics channels from rig pose */
  clothWave: { w1: number; w2: number; w3: number; torsoLean: number };
  /** True only when motion VFX are permitted (respects reducedMotion, staticPreview, quality) */
  canAnimateVfx: boolean;
  /** True during upright neutral standing / walking poses for relaxed open-finger hand anatomy */
  isOpenHandPose?: boolean;
  /** Independent Monster Hunter-style modular layered armor, per-slot dyes & surface finishes */
  modular?: ResolvedModularLayerVisuals;
}

/**
 * Helper to compute exact segment length & angle (deg) from origin (0,0) to (dx, dy)
 * so every articulated limb aligns 1-to-1 with SHINOBI_PIVOTS.
 */
function segmentPolar(dx: number, dy: number): { len: number; deg: number } {
  const len = Math.hypot(dx, dy);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { len, deg };
}

/**
 * =============================================================================
 * LAYER 1 & 2: BACK GEAR, CLOAKS & 3-SEGMENT FLOWING SCARF (3/4 View)
 * Mounted inside Torso local space (origin = spine pivot).
 * =============================================================================
 */
export const Shinobi34BackAccessories: React.FC<{
  ctx: Shinobi34VisualCtx;
  pose: RigPose;
  pivots: PivotMap;
}> = ({ ctx, pose, pivots }) => {
  const {
    backStyle,
    armorStyle,
    backPrim,
    backAcc,
    backAura,
    rimColor,
    isDead,
    silhouetteMode,
    palette,
    clothAccGradUrl,
    haoriPatternUrl,
    goldFiligreeUrl,
    lacquerSheenUrl,
    clothWave,
    canAnimateVfx,
  } = ctx;
  const [sx, sy] = pivots.spine;
  const [sc1x, sc1y] = pivots.scarf1;
  const [sc2x, sc2y] = pivots.scarf2;
  const [sc3x, sc3y] = pivots.scarf3;

  const s1x = sc1x - sx;
  const s1y = sc1y - sy;
  const s2dx = sc2x - sc1x;
  const s2dy = sc2y - sc1y;
  const s3dx = sc3x - sc2x;
  const s3dy = sc3y - sc2y;

  const scarfDark = palette.accShadow;
  const clothInk = palette.clothInk;
  const metalInk = palette.metalInk;
  const goldInk = palette.goldInk;
  const accInk = palette.accentInk;

  // Clamped 2-segment traveling-wave cloth physics angles for capes & scroll ribbons
  const capeUpperWind = Math.max(-22, Math.min(22, clothWave.w1 * 0.44 + clothWave.torsoLean * 0.14));
  const capeLowerWind = Math.max(-28, Math.min(28, clothWave.w2 * 0.62 + clothWave.w3 * 0.34));
  const ribbonWindA = Math.max(-24, Math.min(24, clothWave.w2 * 0.56 + clothWave.w3 * 0.36));
  const ribbonWindB = Math.max(-28, Math.min(28, clothWave.w2 * 0.42 + clothWave.w3 * 0.62));

  return (
    <g>
      {backStyle === 'gulungan' && (
        <g transform="translate(-22, -26) rotate(-28)">
          <g transform={`rotate(${ribbonWindA.toFixed(1)} -6 15)`}>
            <path d="M-8 14 C-18 26, -24 38, -20 50 L-13 46 C-15 36, -11 26, -4 16 Z" fill={clothAccGradUrl} stroke={accInk} strokeWidth="1.3" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-9 18 C-16 28, -19 38, -16 46" fill="none" stroke={goldFiligreeUrl} strokeWidth="0.9" opacity="0.82" />}
          </g>
          <g transform={`rotate(${ribbonWindB.toFixed(1)} -3 16)`}>
            <path d="M-4 15 C-10 27, -12 37, -8 46 L-3 43 C-6 35, -5 26, 0 17 Z" fill={scarfDark} stroke={accInk} strokeWidth="1.2" strokeLinejoin="round" />
          </g>
          <rect x="-9.5" y="-35" width="19" height="70" rx="6.5" fill={backPrim ?? '#B91C1C'} stroke={clothInk} strokeWidth="1.5" />
          {!silhouetteMode && (
            <>
              <rect x="-9.5" y="-35" width="19" height="70" rx="6.5" fill={haoriPatternUrl} opacity="0.52" />
              <rect x="-9.5" y="-35" width="6.2" height="70" rx="3" fill={shiftHexColor(backPrim ?? '#B91C1C', -40)} opacity="0.62" />
              <rect x="-9.5" y="-35" width="19" height="70" rx="6.5" fill={lacquerSheenUrl} opacity="0.6" />
            </>
          )}
          <rect x="-9" y="-12" width="18" height="24" fill="#FEF3C7" stroke={clothInk} strokeWidth="1.2" />
          <path d="M-5 -5 H5 M0 -8 V6 M-4 3 Q0 7 4 3" fill="none" stroke={backPrim ?? '#991B1B'} strokeWidth="1.55" strokeLinecap="round" />
          <rect x="-12.5" y="-39" width="25" height="9" rx="3" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.35" />
          <rect x="-12.5" y="30" width="25" height="9" rx="3" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.35" />
          {!silhouetteMode && (
            <>
              <line x1="-10" y1="-34.5" x2="10" y2="-34.5" stroke="#FEF9C3" strokeWidth="1.05" opacity="0.8" />
              <line x1="-10" y1="34.5" x2="10" y2="34.5" stroke="#FEF9C3" strokeWidth="1.05" opacity="0.8" />
            </>
          )}
          <rect x="-15" y="-36.5" width="3.2" height="4" rx="1" fill="#78350F" stroke={goldInk} strokeWidth="1.15" />
          <rect x="11.8" y="-36.5" width="3.2" height="4" rx="1" fill="#78350F" stroke={goldInk} strokeWidth="1.15" />
          <rect x="-15" y="32.5" width="3.2" height="4" rx="1" fill="#78350F" stroke={goldInk} strokeWidth="1.15" />
          <rect x="11.8" y="32.5" width="3.2" height="4" rx="1" fill="#78350F" stroke={goldInk} strokeWidth="1.15" />
          <line x1="-9.5" y1="-12" x2="9.5" y2="-12" stroke={goldFiligreeUrl} strokeWidth="2.1" />
          <line x1="-9.5" y1="12" x2="9.5" y2="12" stroke={goldFiligreeUrl} strokeWidth="2.1" />
        </g>
      )}

      {backStyle === 'pedang_punggung' && (
        <g>
          <g transform="translate(-18, -32) rotate(-32)">
            <rect x="-4" y="-36" width="8" height="76" rx="2.2" fill={backPrim ?? '#1E293B'} stroke={metalInk} strokeWidth="1.45" />
            {!silhouetteMode && (
              <>
                <rect x="-4" y="-36" width="8" height="76" rx="2.2" fill={lacquerSheenUrl} opacity="0.65" />
                <line x1="1.6" y1="-34" x2="1.6" y2="33" stroke="#FFFFFF" strokeWidth="1.15" opacity="0.34" strokeLinecap="round" />
              </>
            )}
            <rect x="-4.4" y="33" width="8.8" height="7" rx="1.6" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.25" />
            <rect x="-4.6" y="-22" width="9.2" height="6.2" rx="1.2" fill={clothAccGradUrl} stroke={accInk} strokeWidth="1.15" />
            <path d="M-4.2 -19 L4.2 -19" stroke={goldFiligreeUrl} strokeWidth="0.95" />
            <rect x="-10.2" y="-41" width="20.4" height="5.5" rx="2" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.35" />
            <rect x="-3.5" y="-62" width="7" height="21" rx="1.6" fill="#0F172A" stroke={metalInk} strokeWidth="1.35" />
            <path d="M-3 -58 L3 -54 M3 -58 L-3 -54 M-3 -51 L3 -47 M3 -51 L-3 -47 M-3 -45 L3 -42" stroke={goldFiligreeUrl} strokeWidth="1.15" />
            <rect x="-3.9" y="-64.2" width="7.8" height="3.2" rx="1" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.1" />
          </g>
          <g transform="translate(8, -30) rotate(22)">
            <rect x="-3.8" y="-34" width="7.6" height="72" rx="2" fill={backPrim ? shiftHexColor(backPrim, -26) : '#0F172A'} stroke={metalInk} strokeWidth="1.45" />
            {!silhouetteMode && <rect x="-3.8" y="-34" width="7.6" height="72" rx="2" fill={lacquerSheenUrl} opacity="0.55" />}
            <rect x="-4.2" y="31" width="8.4" height="6.5" rx="1.4" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.2" />
            <rect x="-9" y="-39" width="18" height="5" rx="1.7" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.3" />
            <rect x="-3.2" y="-58" width="6.4" height="19" rx="1.5" fill="#1E293B" stroke={metalInk} strokeWidth="1.3" />
            <path d="M-2.8 -54 L2.8 -50 M-2.8 -47 L2.8 -43" stroke={goldFiligreeUrl} strokeWidth="1.05" />
          </g>
        </g>
      )}

      {backStyle === 'jubah_angin' && (
        <g transform={`translate(-10, -44) rotate(${capeUpperWind.toFixed(2)})`}>
          <path d="M2 0 C-26 12, -46 34, -50 62 L-8 54 L10 8 Z" fill={backPrim ?? '#15803D'} stroke={clothInk} strokeWidth="1.5" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d="M2 0 C-26 12, -46 34, -50 62 L-8 54 L10 8 Z" fill={haoriPatternUrl} opacity="0.82" />
              <path d="M-4 8 C-24 22, -38 38, -42 58 L-50 61 C-46 34, -26 12, 2 0 Z" fill={shiftHexColor(backPrim ?? '#15803D', -38)} opacity="0.62" />
              <path d="M4 4 C-4 22, -7 38, -9 52" fill="none" stroke={rimColor} strokeWidth="1.25" opacity="0.55" strokeLinecap="round" />
            </>
          )}
          <g transform={`translate(-28, 55) rotate(${capeLowerWind.toFixed(2)})`}>
            <path d="M-21 -2 C-26 18, -28 38, -26 56 L-9 46 L1 60 L13 44 L23 52 L21 -4 Z" fill={backPrim ?? '#15803D'} stroke={clothInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && (
              <>
                <path d="M-21 -2 C-26 18, -28 38, -26 56 L-9 46 L1 60 L13 44 L23 52 L21 -4 Z" fill={haoriPatternUrl} opacity="0.82" />
                <path d="M-14 0 C-18 18, -19 36, -16 50 L-26 56 C-28 38, -26 18, -21 -2 Z" fill={shiftHexColor(backPrim ?? '#15803D', -40)} opacity="0.65" />
              </>
            )}
            <path d="M-25 50 L-9 41 L1 54 L13 39 L22 46" fill="none" stroke={goldFiligreeUrl} strokeWidth="2.1" strokeLinejoin="round" />
            <path d="M-4 14 C-12 12, -14 22, -6 26 C2 30, 6 20, -2 18" fill="none" stroke={backAcc ?? '#86EFAC'} strokeWidth="1.8" strokeLinecap="round" opacity="0.86" />
          </g>
        </g>
      )}

      {backStyle === 'sayap_api' && (
        <g>
          <g transform={`rotate(${(capeUpperWind * 0.28).toFixed(2)} -14 -34)`}>
            <path d="M-14 -38 C-44 -78, -86 -54, -74 -16 C-62 -24, -56 -10, -44 -14 C-34 -22, -24 -16, -14 -22 Z" fill={backPrim ?? '#EA580C'} stroke="#7C2D12" strokeWidth="1.55" strokeLinejoin="round" />
            <path d="M-17 -35 C-42 -63, -72 -46, -62 -18 C-50 -25, -36 -20, -17 -24 Z" fill={backAcc ?? '#FACC15'} opacity="0.88" />
            <path d="M-22 -31 C-38 -48, -55 -37, -48 -21 Z" fill="#FEF9C3" opacity="0.92" />
            <path d="M-26 -29 C-36 -38, -44 -32, -40 -23 Z" fill="#FFFFFF" opacity="0.72" />
          </g>
          <g transform={`rotate(${(-capeUpperWind * 0.24).toFixed(2)} 12 -36)`}>
            <path d="M12 -40 C42 -76, 78 -52, 66 -16 C54 -24, 48 -12, 36 -16 C28 -22, 20 -18, 12 -24 Z" fill={backPrim ? shiftHexColor(backPrim, -18) : '#DC2626'} stroke="#7C2D12" strokeWidth="1.55" strokeLinejoin="round" />
            <path d="M15 -37 C38 -60, 62 -43, 53 -18 C43 -24, 29 -20, 15 -26 Z" fill={backAcc ?? '#F59E0B'} opacity="0.86" />
            <path d="M19 -33 C34 -46, 48 -36, 42 -21 Z" fill="#FEF9C3" opacity="0.85" />
          </g>
          {!isDead && !silhouetteMode && (
            <g className={canAnimateVfx ? 'anim-chakra-glow' : undefined}>
              <circle cx="-74" cy="-46" r="2.8" fill="#FEF08A" />
              <circle cx="68" cy="-44" r="2.4" fill="#FDBA74" />
              <circle cx="-54" cy="-64" r="2.0" fill="#F97316" />
              <circle cx="48" cy="-60" r="1.8" fill="#FEF9C3" />
            </g>
          )}
        </g>
      )}

      {backStyle === 'cincin_petir' && (
        <g transform="translate(-2, -38)">
          {!isDead && !silhouetteMode && (
            <circle cx="0" cy="0" r="46" fill="none" stroke={backAura ?? '#38BDF8'} strokeWidth="6.5" opacity="0.24" className={canAnimateVfx ? 'anim-blade-aura-pulse' : undefined} />
          )}
          <circle cx="0" cy="0" r="44" fill="none" stroke={goldFiligreeUrl} strokeWidth="3.2" strokeDasharray="12 5" />
          <path d="M-38 -20 L-30 -32 L-34 -35 L-18 -42 M18 -42 L30 -34 L27 -30 L38 -20" fill="none" stroke="#E0F2FE" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          {[
            [-41, -14],
            [-26, -36],
            [0, -44],
            [26, -36],
            [41, -14],
          ].map(([dx, dy], idx) => (
            <g key={idx} transform={`translate(${dx}, ${dy})`}>
              <circle cx="0" cy="0" r="6.8" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.4" />
              <circle cx="0" cy="0" r="4.4" fill="#FEF3C7" stroke={goldInk} strokeWidth="0.95" />
              <circle cx="0" cy="-1.2" r="1.4" fill={metalInk} />
              <path d="M0 -1.2 Q2.4 0.5 0.6 2.4" fill="none" stroke={metalInk} strokeWidth="1.2" strokeLinecap="round" />
            </g>
          ))}
        </g>
      )}

      {armorStyle === 'zirah_tenno' && (
        <g transform={`translate(-10, -44) rotate(${capeUpperWind.toFixed(2)})`}>
          <path d="M4 -2 C-26 14, -46 38, -50 64 L-6 54 C-2 36, 3 20, 10 6 Z" fill={rimColor} opacity="0.82" stroke={metalInk} strokeWidth="1.4" strokeLinejoin="round" />
          {!silhouetteMode && <path d="M-3 10 C-24 24, -36 42, -39 58 L-8 50 Z" fill="#FFFFFF" opacity="0.26" />}
          <g transform={`translate(-28, 58) rotate(${capeLowerWind.toFixed(2)})`}>
            <path d="M-21 -1 C-28 22, -33 44, -34 62 L-8 42 L6 64 C13 38, 17 18, 22 -4 Z" fill={rimColor} opacity="0.80" stroke={metalInk} strokeWidth="1.4" strokeLinejoin="round" />
            {!silhouetteMode && (
              <>
                <path d="M-14 4 C-20 22, -23 38, -22 50 L-8 38 L3 54 C8 34, 12 18, 16 2 Z" fill="#FFFFFF" opacity="0.30" />
                <path d="M-12 2 L-8 38 M4 0 L5 52" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.25" opacity="0.8" />
              </>
            )}
          </g>
        </g>
      )}

      {armorStyle === 'jubah_kage' && (
        <g transform={`translate(-12, -46) rotate(${(capeUpperWind * 0.88).toFixed(2)})`}>
          <path d="M5 -2 C-26 16, -46 42, -48 68 L3 62 L13 8 Z" fill="#F8FAFC" stroke={clothInk} strokeWidth="1.5" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d="M5 -2 C-26 16, -46 42, -48 68 L3 62 L13 8 Z" fill={haoriPatternUrl} opacity="0.24" />
              <path d="M-6 12 C-24 28, -36 46, -38 66 L-48 68 C-46 42, -26 16, 2 2 Z" fill="#CBD5E1" opacity="0.54" />
            </>
          )}
          <g transform={`translate(-22, 64) rotate(${capeLowerWind.toFixed(2)})`}>
            <path d="M-25 -1 C-32 22, -35 44, -34 64 L-17 53 L-4 66 L8 51 L23 62 L26 -3 Z" fill="#F8FAFC" stroke={clothInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && (
              <>
                <path d="M-25 -1 C-32 22, -35 44, -34 64 L-17 53 L-4 66 L8 51 L23 62 L26 -3 Z" fill={haoriPatternUrl} opacity="0.24" />
                <path d="M-16 2 C-22 22, -24 40, -23 54 L-33 61 C-35 44, -32 22, -25 -1 Z" fill="#CBD5E1" opacity="0.52" />
              </>
            )}
            <path d="M-34 64 L-25 38 L-17 53 L-9 32 L-4 66 L4 36 L8 51 L18 34 L23 62 L8 51 L-4 66 L-17 53 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.15" strokeLinejoin="round" />
            <path d="M-32 60 L-25 42 L-17 56 L-9 36 L-4 62 L4 40 L8 54 L18 38 L22 58" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.45" opacity="0.9" />
          </g>
        </g>
      )}

      {/* 3-Segment Flowing Ninja Scarf Tail anchored cleanly behind collar */}
      <g transform={`translate(${s1x.toFixed(1)}, ${s1y.toFixed(1)}) rotate(${pose.scarf1Rot.toFixed(2)})`}>
        <path
          d={`M2 -4 C${(s2dx * 0.45).toFixed(1)} -5, ${(s2dx * 0.85).toFixed(1)} ${(s2dy - 3).toFixed(1)}, ${(s2dx - 2).toFixed(1)} ${(s2dy + 2).toFixed(1)} L${(s2dx + 4).toFixed(1)} ${(s2dy + 9).toFixed(1)} C${(s2dx * 0.5).toFixed(1)} ${(s2dy + 7).toFixed(1)}, -2 5, 4 3 Z`}
          fill={clothAccGradUrl}
          stroke={accInk}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {!silhouetteMode && (
          <path d={`M1 -1.5 Q${(s2dx * 0.5).toFixed(1)} ${(s2dy * 0.4).toFixed(1)} ${(s2dx - 1).toFixed(1)} ${(s2dy + 3.5).toFixed(1)}`} fill="none" stroke={goldFiligreeUrl} strokeWidth="0.85" opacity="0.65" />
        )}
        <g transform={`translate(${s2dx.toFixed(1)}, ${s2dy.toFixed(1)}) rotate(${pose.scarf2Rot.toFixed(2)})`}>
          <path
            d={`M2 -3 C${(s3dx * 0.5).toFixed(1)} ${(s3dy * 0.3 - 3).toFixed(1)}, ${(s3dx * 0.9).toFixed(1)} ${(s3dy - 4).toFixed(1)}, ${s3dx.toFixed(1)} ${s3dy.toFixed(1)} L${(s3dx + 6).toFixed(1)} ${(s3dy + 7).toFixed(1)} C${(s3dx * 0.45).toFixed(1)} ${(s3dy * 0.65 + 6).toFixed(1)}, -1 6, 4 4 Z`}
            fill={scarfDark}
            stroke={accInk}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <g transform={`translate(${s3dx.toFixed(1)}, ${s3dy.toFixed(1)}) rotate(${pose.scarf3Rot.toFixed(2)})`}>
            <path d="M2 -2 C-8 2, -16 10, -22 16 L-12 18 C-4 14, 2 8, 5 4 Z" fill={clothAccGradUrl} stroke={accInk} strokeWidth="1.3" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-14 14 L-19 16.5" stroke={goldFiligreeUrl} strokeWidth="1.15" strokeLinecap="round" opacity="0.8" />}
          </g>
        </g>
      </g>
    </g>
  );
};

/**
 * =============================================================================
 * LAYER 5B: INDEPENDENT 3/4 WAIST SKIRT / FAULDS / OBI SLOT
 * Drawn in Spine local space so Rig Variant z-order can layer it behind leadLeg
 * (Male armored hakama over faulds) or in front of leadLeg (Female pleated skirt
 * & obi sash draping cleanly over thigh-highs without clipping).
 * =============================================================================
 */
export const Shinobi34WaistSkirt: React.FC<{
  ctx: Shinobi34VisualCtx;
  pose: RigPose;
  pivots: PivotMap;
}> = ({ ctx, pose, pivots }) => {
  const {
    isFemale,
    armorStyle,
    bodyAcc,
    bodyAura,
    rimColor,
    palette,
    clothPrimGradUrl,
    clothAccGradUrl,
    haoriPatternUrl,
    goldFiligreeUrl,
    lacquerSheenUrl,
    silhouetteMode,
    bodyTier,
  } = ctx;
  const armorRule = ARMOR_VISUAL_RULES[armorStyle];
  const primDark = palette.clothShadow;
  const accDark = palette.accShadow;
  const clothInk = palette.clothInk;
  const accInk = palette.accentInk;
  const metalInk = palette.metalInk;

  const [sx, sy] = pivots.spine;
  const [skx, sky] = [pivots.skirt[0] - sx, pivots.skirt[1] - sy];
  const showHaoriWeave = !silhouetteMode && !bodyTier;
  const tailLag = Math.max(-16, Math.min(16, ctx.clothWave.w2 * 0.42 + pose.skirtRot * 0.45));
  const mod = ctx.modular;

  // Independent Modular Waist, Belt & Coattail Renderer (isolated from Chest dye & armor style)
  if (mod?.hasCustomWaist) {
    const wPrim = mod.waistPrimary;
    const wPrimDark = shiftHexColor(wPrim, -34);
    const wPrimLight = shiftHexColor(wPrim, 28);
    const wSec = mod.waistSecondary;
    const wAcc = mod.waistAccent;
    const wStyle = mod.waistStyle;
    const wInk = silhouetteMode ? INK : shiftHexColor(wPrim, -68);
    const wFinishStyle = silhouetteMode
      ? undefined
      : getMaterialFinishFilterStyle(mod.waistFinish, wAcc);
    const tailW = isFemale ? 1 : 1.12;

    return (
      <g
        style={wFinishStyle}
        transform={`translate(${skx.toFixed(1)}, ${sky.toFixed(1)}) rotate(${Math.max(
          -18,
          Math.min(18, pose.skirtRot * 0.62)
        ).toFixed(2)})`}
      >
        {/* Rear Split Trailing Coattail (phase-lagged wind cloth) */}
        <g transform={`rotate(${(tailLag * 0.56).toFixed(2)} -10 2)`}>
          <path
            d={
              wStyle === 'jubah_belah'
                ? `M${(-16 * tailW).toFixed(1)} 0 C${(-25 * tailW).toFixed(1)} 18, ${(-33 * tailW).toFixed(1)} 40, ${(-39 * tailW).toFixed(1)} 60 L${(-22 * tailW).toFixed(1)} 52 C${(-18 * tailW).toFixed(1)} 35, ${(-14 * tailW).toFixed(1)} 18, ${(-10 * tailW).toFixed(1)} 2 Z`
                : `M${(-15 * tailW).toFixed(1)} 0 C${(-22 * tailW).toFixed(1)} 16, ${(-28 * tailW).toFixed(1)} 34, ${(-33 * tailW).toFixed(1)} 50 L${(-18 * tailW).toFixed(1)} 44 C${(-15 * tailW).toFixed(1)} 29, ${(-12 * tailW).toFixed(1)} 16, ${(-9 * tailW).toFixed(1)} 2 Z`
            }
            fill={wPrimDark}
            stroke={wInk}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {!silhouetteMode && (
            <path
              d={
                wStyle === 'jubah_belah'
                  ? `M${(-37 * tailW).toFixed(1)} 57 L${(-22.5 * tailW).toFixed(1)} 50`
                  : `M${(-31.5 * tailW).toFixed(1)} 48 L${(-18.5 * tailW).toFixed(1)} 42.5`
              }
              stroke={wAcc}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </g>

        {/* Front Split Trailing Coattail */}
        <g transform={`rotate(${(tailLag * 0.36).toFixed(2)} 10 2)`}>
          <path
            d={
              wStyle === 'jubah_belah'
                ? `M${(12 * tailW).toFixed(1)} 0 C${(19 * tailW).toFixed(1)} 17, ${(25 * tailW).toFixed(1)} 37, ${(30 * tailW).toFixed(1)} 56 L${(16 * tailW).toFixed(1)} 50 C${(13 * tailW).toFixed(1)} 33, ${(10 * tailW).toFixed(1)} 17, ${(7 * tailW).toFixed(1)} 2 Z`
                : `M${(11 * tailW).toFixed(1)} 0 C${(17 * tailW).toFixed(1)} 14, ${(22 * tailW).toFixed(1)} 31, ${(26 * tailW).toFixed(1)} 46 L${(14 * tailW).toFixed(1)} 42 C${(11 * tailW).toFixed(1)} 28, ${(9 * tailW).toFixed(1)} 15, ${(6 * tailW).toFixed(1)} 2 Z`
            }
            fill={wPrim}
            stroke={wInk}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {!silhouetteMode && (
            <>
              <path
                d={
                  wStyle === 'jubah_belah'
                    ? `M${(16.5 * tailW).toFixed(1)} 48.5 L${(28.5 * tailW).toFixed(1)} 54`
                    : `M${(14.5 * tailW).toFixed(1)} 40.5 L${(25 * tailW).toFixed(1)} 44.5`
                }
                stroke={wAcc}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d={`M${(11.5 * tailW).toFixed(1)} 6 C${(16 * tailW).toFixed(1)} 18, ${(20 * tailW).toFixed(1)} 30, ${(23 * tailW).toFixed(1)} 41`}
                fill="none"
                stroke={wPrimLight}
                strokeWidth="1.15"
                opacity="0.65"
                strokeLinecap="round"
              />
            </>
          )}
        </g>

        {/* Waist Armor Silhouette Variants */}
        {wStyle === 'tasset_baja' ? (
          <g>
            {/* Multi-plate Dragon/Samurai Steel Waist Tassets */}
            <path d="M-19 -4 L-6 -3 L-9 22 L-24 19 Z" fill={wPrimDark} stroke={wInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M-6 -3 L7 -3 L9 24 L-7 24 Z" fill={wPrim} stroke={wInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M7 -3 L19 -4 L24 19 L10 22 Z" fill={wPrim} stroke={wInk} strokeWidth="1.4" strokeLinejoin="round" />
            {!silhouetteMode && (
              <>
                <path d="M-22 10 L-8 11 M-6 12 L8 12 M9 11 L22 10" stroke={wSec} strokeWidth="2.1" />
                <path d="M-23 17 L-8 19 M-6 21 L8 21 M10 19 L23 17" stroke={wAcc} strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
          </g>
        ) : wStyle === 'rumbai_petir' ? (
          <g>
            {/* Thunder Ronin Segmented Faulds + Hanging Gold Tassels */}
            <path d="M-18 -4 L18 -4 L23 16 L11 21 L0 16 L-11 21 L-23 16 Z" fill={wPrim} stroke={wInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M-15 6 L15 6 L19 14 L0 12 L-19 14 Z" fill={wSec} stroke={wInk} strokeWidth="1.15" />
            {!silhouetteMode && (
              <>
                <path d="M-18 14 L-15 24 M-8 16 L-6 26 M8 16 L6 26 M18 14 L15 24" stroke={wAcc} strokeWidth="2.1" strokeLinecap="round" />
                <circle cx="0" cy="4" r="3.4" fill={wAcc} stroke={wInk} strokeWidth="1.1" />
              </>
            )}
          </g>
        ) : wStyle === 'sabuk_pemburu' ? (
          <g>
            {/* Hunter Utility Belt + Leather Side Skirt + Twin Pouches */}
            <path d="M-18 -4 L18 -4 C23 7, 25 16, 23 23 L10 18 L0 22 L-10 18 L-23 23 C-25 16, -23 7, -18 -4 Z" fill={wPrim} stroke={wInk} strokeWidth="1.4" strokeLinejoin="round" />
            <rect x="-18" y="-3" width="36" height="7" rx="2.5" fill={wSec} stroke={wInk} strokeWidth="1.35" />
            <rect x="-5" y="-3.5" width="10" height="8" rx="1.8" fill={wAcc} stroke={wInk} strokeWidth="1.15" />
            <rect x="-16" y="3" width="7.5" height="9" rx="2" fill={wPrimDark} stroke={wInk} strokeWidth="1.2" />
            <rect x="9.5" y="3" width="7.5" height="9" rx="2" fill={wPrimDark} stroke={wInk} strokeWidth="1.2" />
            {!silhouetteMode && (
              <path d="M-15 6.5 H-9.5 M10.5 6.5 H16" stroke={wAcc} strokeWidth="1.3" strokeLinecap="round" />
            )}
          </g>
        ) : wStyle === 'obi_ekor' ? (
          <g>
            {/* Ceremonial Layered Silk Obi + Hanging Front Brocade Flap */}
            <path d="M-17 -4 L17 -4 C22 6, 24 16, 22 22 L8 18 L0 25 L-8 18 L-22 22 C-24 16, -22 6, -17 -4 Z" fill={wPrim} stroke={wInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M-16 -2 Q0 3 16 -2 L17 6 Q0 10 -17 6 Z" fill={wSec} stroke={wInk} strokeWidth="1.3" />
            <path d="M-6 5 L6 5 L4 24 L0 28 L-4 24 Z" fill={wSec} stroke={wInk} strokeWidth="1.25" strokeLinejoin="round" />
            {!silhouetteMode && (
              <>
                <path d="M-16 2 Q0 6 16 2" fill="none" stroke={wAcc} strokeWidth="1.9" strokeLinecap="round" />
                <path d="M-3.5 19 L0 23 L3.5 19" fill="none" stroke={wAcc} strokeWidth="1.5" strokeLinecap="round" />
              </>
            )}
          </g>
        ) : (
          <g>
            {/* Split Coat / Custom Dyed Standard Shinobi Skirt + Belt */}
            <path d="M-17 -4 L17 -4 C22 6, 24 15, 22 21 L9 17 L0 21 L-9 17 L-22 21 C-24 15, -22 6, -17 -4 Z" fill={wPrim} stroke={wInk} strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M-16 -2 Q0 3 16 -2 L17 4.5 Q0 8.5 -17 4.5 Z" fill={wSec} stroke={wInk} strokeWidth="1.2" />
            {!silhouetteMode && (
              <path d="M-19 15 Q0 19 19 15" fill="none" stroke={wAcc} strokeWidth="1.6" strokeLinecap="round" />
            )}
          </g>
        )}
      </g>
    );
  }

  return (
    <g
      transform={`translate(${skx.toFixed(1)}, ${sky.toFixed(1)}) rotate(${Math.max(
        -18,
        Math.min(18, pose.skirtRot * 0.62)
      ).toFixed(2)})`}
    >
      {/* Flowing Split-Tail Haori / Kimono Trailing Coattails (Modern Action-Anime Silhouette) */}
      <g transform={`rotate(${(tailLag * 0.52).toFixed(2)} -10 2)`}>
        <path
          d={
            isFemale
              ? 'M-15 0 C-22 16, -29 36, -34 54 L-19 48 C-16 32, -13 18, -9 3 Z'
              : 'M-21 0 C-27 18, -33 38, -37 56 L-21 50 C-18 33, -15 18, -11 2 Z'
          }
          fill={primDark}
          stroke={clothInk}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {showHaoriWeave && (
          <path
            d={
              isFemale
                ? 'M-15 0 C-22 16, -29 36, -34 54 L-19 48 C-16 32, -13 18, -9 3 Z'
                : 'M-21 0 C-27 18, -33 38, -37 56 L-21 50 C-18 33, -15 18, -11 2 Z'
            }
            fill={haoriPatternUrl}
            opacity="0.58"
          />
        )}
        {!silhouetteMode && (
          <>
            <path
              d={isFemale ? 'M-33 52 L-19.5 46.8' : 'M-36 54 L-21.5 48.8'}
              stroke={goldFiligreeUrl}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d={isFemale ? 'M-16 14 C-21 28, -24 39, -27 49' : 'M-21 15 C-25 29, -28 40, -30 50'}
              fill="none"
              stroke={palette.clothDeepShadow}
              strokeWidth="0.9"
              opacity="0.55"
            />
          </>
        )}
      </g>
      <g transform={`rotate(${(tailLag * 0.34).toFixed(2)} 10 2)`}>
        <path
          d={
            isFemale
              ? 'M11 0 C17 15, 22 33, 26 49 L14 45 C12 30, 9 16, 6 2 Z'
              : 'M14 0 C21 16, 26 35, 31 53 L17 48 C14 31, 11 16, 8 2 Z'
          }
          fill={clothPrimGradUrl}
          stroke={clothInk}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {showHaoriWeave && (
          <path
            d={
              isFemale
                ? 'M11 0 C17 15, 22 33, 26 49 L14 45 C12 30, 9 16, 6 2 Z'
                : 'M14 0 C21 16, 26 35, 31 53 L17 48 C14 31, 11 16, 8 2 Z'
            }
            fill={haoriPatternUrl}
            opacity="0.68"
          />
        )}
        {!silhouetteMode && (
          <>
            <path
              d={isFemale ? 'M14.5 43.8 L25.2 47.6' : 'M17.5 46.8 L30.2 51.6'}
              stroke={goldFiligreeUrl}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d={isFemale ? 'M11 6 C15 18, 19 31, 22.5 43' : 'M14 6 C19 19, 23 33, 27 46'}
              fill="none"
              stroke={palette.clothHighlight}
              strokeWidth="1.05"
              opacity="0.62"
              strokeLinecap="round"
            />
          </>
        )}
      </g>

      {isFemale ? (
        armorStyle === 'zirah_samurai' ? (
          <g>
            <path d="M-15 -4 L13 -4 C21 6, 26 16, 27 24 L14 21 L6 25 L-4 21 L-16 25 L-26 20 C-23 11, -19 3, -15 -4 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.4" strokeLinejoin="round" />
            {showHaoriWeave && <path d="M-15 -4 L13 -4 C21 6, 26 16, 27 24 L14 21 L6 25 L-4 21 L-16 25 L-26 20 C-23 11, -19 3, -15 -4 Z" fill={haoriPatternUrl} opacity="0.72" />}
            <path d="M-23 14 Q0 19 25 16" fill="none" stroke={bodyAcc} strokeWidth="2.3" />
            <path d="M-25 19 Q0 24 26 21" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.75" />
            <path d="M-8 -3 L-11 22 M3 -3 L4 23 M11 -3 L16 21" stroke={metalInk} strokeWidth="0.95" opacity="0.58" />
          </g>
        ) : armorStyle === 'jubah_kage' ? (
          <g>
            <path d="M-15 -4 L13 -4 C22 8, 28 20, 29 30 L16 24 L8 31 L-3 24 L-15 30 L-26 22 C-22 12, -19 4, -15 -4 Z" fill="#F8FAFC" stroke={clothInk} strokeWidth="1.4" strokeLinejoin="round" />
            {showHaoriWeave && <path d="M-15 -4 L13 -4 C22 8, 28 20, 29 30 L16 24 L8 31 L-3 24 L-15 30 L-26 22 C-22 12, -19 4, -15 -4 Z" fill={haoriPatternUrl} opacity="0.24" />}
            <path d="M-25 22 L-17 14 L-11 24 L-3 13 L5 24 L14 14 L22 24 L29 30 L16 24 L8 31 L-3 24 L-15 30 Z" fill="#DC2626" />
            <path d="M-19 10 Q0 15 21 11" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.7" />
          </g>
        ) : armorStyle === 'zirah_tenno' ? (
          <g>
            <path d="M-15 -4 L-4 -3 L-9 20 L-25 17 C-22 8, -19 2, -15 -4 Z" fill={primDark} stroke={metalInk} strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M3 -4 L14 -4 C20 4, 24 12, 24 19 L8 18 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M-21 12 L-10 14 M9 12 L21 13" stroke={bodyAura ?? rimColor} strokeWidth="2.0" strokeLinecap="round" />
            <path d="M-20 15.5 L-11 17 M10 15.5 L20 16" stroke={goldFiligreeUrl} strokeWidth="1.1" strokeLinecap="round" />
          </g>
        ) : armorStyle === 'jubah_anbu' ? (
          <g>
            <path d="M-15 -4 L12 -4 L15 11 L2 8 L-5 24 L-26 19 C-22 10, -19 3, -15 -4 Z" fill={primDark} stroke={clothInk} strokeWidth="1.4" strokeLinejoin="round" />
            {showHaoriWeave && <path d="M-15 -4 L12 -4 L15 11 L2 8 L-5 24 L-26 19 C-22 10, -19 3, -15 -4 Z" fill={haoriPatternUrl} opacity="0.65" />}
            <path d="M-24 16 L-6 20 M2 5 L14 8" stroke={bodyAcc} strokeWidth="2.0" strokeLinecap="round" />
            <path d="M-22 13.5 L-7 17" stroke={goldFiligreeUrl} strokeWidth="1.0" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <path d="M-15 -5 C-27 -13, -32 -3, -24 5 L-13 0 Z" fill={clothAccGradUrl} stroke={accInk} strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M-16 0 C-25 8, -29 18, -26 26 L-19 23 C-18 15, -16 8, -13 2 Z" fill={accDark} stroke={accInk} strokeWidth="1.25" strokeLinejoin="round" />
            <path d="M-14 -4 L13 -4 C20 4, 24 12, 25 20 L11 19 L7 9 L2 21 L-23 19 C-21 11, -18 3, -14 -4 Z" fill={clothPrimGradUrl} stroke={clothInk} strokeWidth="1.4" strokeLinejoin="round" />
            {showHaoriWeave && <path d="M-14 -4 L13 -4 C20 4, 24 12, 25 20 L11 19 L7 9 L2 21 L-23 19 C-21 11, -18 3, -14 -4 Z" fill={haoriPatternUrl} opacity="0.78" />}
            <path d="M-21 15 L1 17 M11 15 L23 16" stroke={bodyAcc} strokeWidth="2.0" strokeLinecap="round" />
            <path d="M-21 17.5 L1 19.2 M11.5 17.5 L23 18.2" stroke={goldFiligreeUrl} strokeWidth="1.0" strokeLinecap="round" opacity="0.88" />
            <line x1="-10" y1="-3" x2="-13" y2="18" stroke={clothInk} strokeWidth="0.9" opacity="0.5" />
            <line x1="-2" y1="-3" x2="-3" y2="19" stroke={clothInk} strokeWidth="0.9" opacity="0.5" />
          </g>
        )
      ) : armorRule.skirtMode === 'faulds' ? (
        <g>
          <path d="M-22 -4 L-7 -2 L-11 20 L-27 16 Z" fill={primDark} stroke={metalInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && <path d="M-22 -4 L-7 -2 L-11 20 L-27 16 Z" fill={lacquerSheenUrl} opacity="0.52" />}
          <line x1="-24" y1="6" x2="-9" y2="8" stroke={bodyAcc} strokeWidth="2.1" />
          <line x1="-25" y1="12" x2="-10" y2="14" stroke={goldFiligreeUrl} strokeWidth="1.5" />
          <path d="M-4 -2 L16 -3 L22 18 L-6 21 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && <path d="M-4 -2 L16 -3 L22 18 L-6 21 Z" fill={lacquerSheenUrl} opacity="0.56" />}
          <line x1="-4" y1="8" x2="18" y2="7" stroke={bodyAcc} strokeWidth="2.2" />
          <line x1="-5" y1="14" x2="20" y2="13" stroke={goldFiligreeUrl} strokeWidth="1.5" />
        </g>
      ) : armorRule.skirtMode === 'coat_split' ? (
        <g>
          <path d="M-22 -3 L19 -4 L26 24 L12 18 L5 26 L-8 18 L-18 25 L-26 15 Z" fill="#F8FAFC" stroke={clothInk} strokeWidth="1.45" strokeLinejoin="round" />
          {showHaoriWeave && <path d="M-22 -3 L19 -4 L26 24 L12 18 L5 26 L-8 18 L-18 25 L-26 15 Z" fill={haoriPatternUrl} opacity="0.24" />}
          <path d="M-24 16 L-16 8 L-8 18 L2 9 L12 18 L20 11 L26 24 L12 18 L5 26 L-8 18 L-18 25 Z" fill="#DC2626" />
          <path d="M-22 14 L-16 10 L-8 19 L2 11 L12 19 L20 13 L24 22" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.2" opacity="0.88" />
        </g>
      ) : armorRule.skirtMode === 'sleek_wrap' ? (
        <g>
          <path d="M-21 -3 L18 -3 L22 16 L5 11 L-2 18 L-23 14 Z" fill={primDark} stroke={clothInk} strokeWidth="1.4" strokeLinejoin="round" />
          {showHaoriWeave && <path d="M-21 -3 L18 -3 L22 16 L5 11 L-2 18 L-23 14 Z" fill={haoriPatternUrl} opacity="0.62" />}
          <path d="M-19 8 L19 7" stroke={bodyAura ?? bodyAcc} strokeWidth="1.9" />
          <path d="M-19 11.2 L19 10.2" stroke={goldFiligreeUrl} strokeWidth="1.0" opacity="0.82" />
        </g>
      ) : (
        <g>
          <path d="M-21 -3 L19 -4 L23 16 L6 13 L2 5 L-3 16 L-24 14 Z" fill={clothPrimGradUrl} stroke={clothInk} strokeWidth="1.45" strokeLinejoin="round" />
          {showHaoriWeave && <path d="M-21 -3 L19 -4 L23 16 L6 13 L2 5 L-3 16 L-24 14 Z" fill={haoriPatternUrl} opacity="0.78" />}
          <path d="M-21 -3 L-9 -2 L-11 15 L-24 14 Z" fill={primDark} opacity="0.58" />
          <path d="M-22 11.5 L-4 13.2 M7 10.5 L21 13" stroke={goldFiligreeUrl} strokeWidth="1.1" strokeLinecap="round" opacity="0.82" />
        </g>
      )}

      {/* Gear Visualizer Tier Waist/Tasset Replacement Accent (strictly within waist-skirt bounds) */}
      {ctx.bodyTier && !ctx.silhouetteMode && (
        <g pointerEvents="none">
          {ctx.bodyTier === 'iron' && (
            <g>
              {/* Riveted Iron Kusazuri Fauld Lames */}
              <path
                d={
                  ctx.isFemale
                    ? 'M-19 -2 L-4 -1 L-7 15 L-22 12 Z M2 -1 L18 -2 L21 13 L1 16 Z'
                    : 'M-22 -3 L-4 -2 L-8 17 L-25 14 Z M1 -2 L19 -3 L23 16 L-1 18 Z'
                }
                fill={getGearTierPatternUrl('iron', ctx.uid)}
                opacity={getGearTierPatternOpacity('iron')}
              />
              <path
                d={ctx.isFemale ? 'M-19 5 L-5 6 M3 6 L19 5' : 'M-22 6 L-6 7 M2 7 L20 6'}
                stroke="#E2E8F0"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.82"
              />
              <circle cx={ctx.isFemale ? -14 : -17} cy="2" r="1.15" fill="#CBD5E1" stroke={INK} strokeWidth="0.65" />
              <circle cx={ctx.isFemale ? 12 : 14} cy="2" r="1.15" fill="#CBD5E1" stroke={INK} strokeWidth="0.65" />
            </g>
          )}
          {ctx.bodyTier === 'chakra_infused' && (
            <g>
              {/* Glowing Chakra Conduit Hem Trim */}
              <path
                d={
                  ctx.isFemale
                    ? 'M-20 13 Q-10 17 -2 15 M4 15 Q13 17 22 12'
                    : 'M-23 14 Q-12 19 -2 17 M3 17 Q14 19 23 14'
                }
                fill="none"
                stroke={ctx.bodyAura ?? ctx.rimColor}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                d={
                  ctx.isFemale
                    ? 'M-19 13 Q-10 17 -3 15 M5 15 Q13 17 21 12'
                    : 'M-22 14 Q-12 19 -3 17 M4 17 Q14 19 22 14'
                }
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="0.95"
                strokeLinecap="round"
              />
            </g>
          )}
          {ctx.bodyTier === 'beast_hide' && (
            <g>
              {/* Jagged Monster-Hide Pelt & Scale Waist Tassets */}
              <path
                d={
                  ctx.isFemale
                    ? 'M-20 -2 L19 -2 L22 12 L15 17 L9 12 L2 18 L-6 12 L-14 17 L-22 11 Z'
                    : 'M-23 -3 L21 -3 L24 14 L16 20 L8 14 L0 21 L-9 14 L-17 19 L-25 13 Z'
                }
                fill={getGearTierPatternUrl('beast_hide', ctx.uid)}
                opacity={getGearTierPatternOpacity('beast_hide') + 0.14}
              />
              {/* Shaggy Pelt Edge Fur Trim */}
              <path
                d={
                  ctx.isFemale
                    ? 'M-19 10 L-14 15 L-9 10 L-3 15 L3 10 L9 15 L15 10 L20 14'
                    : 'M-22 11 L-16 17 L-10 11 L-3 18 L4 11 L11 17 L17 11 L22 16'
                }
                fill="none"
                stroke="#FDE68A"
                strokeWidth="1.65"
                strokeLinejoin="round"
              />
            </g>
          )}
        </g>
      )}
      {/* HD Painterly Cloth Pleat AO, Reflected Bounce & Forward Hem Rim Highlight */}
      {!ctx.silhouetteMode && (
        <g pointerEvents="none">
          <path
            d={ctx.isFemale ? 'M-15 -3 Q0 1 13 -3 L14 2 Q0 5 -16 2 Z' : 'M-21 -3 Q0 1 19 -3 L20 2 Q0 6 -22 2 Z'}
            fill={ctx.palette.clothDeepShadow}
            opacity="0.34"
          />
          <path
            d={ctx.isFemale ? 'M14 -2 C19 5, 22 12, 23 18' : 'M17 -2 C20 5, 21 11, 21 16'}
            fill="none"
            stroke={rimColor}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.52"
          />
        </g>
      )}
    </g>
  );
};

/**
 * =============================================================================
 * LAYER 5: FULL 3/4 TORSO & BODY ARMOR REPLACEMENT
 * Drawn in Spine local space: Spine = (0, 0), Neck ≈ (+10, -52), Pelvis ≈ (-3, +12).
 * Completely swaps silhouette for all 6 armor styles (no overlapping base suit!).
 * =============================================================================
 */
export const Shinobi34Torso: React.FC<{
  ctx: Shinobi34VisualCtx;
  pose: RigPose;
  pivots: PivotMap;
  hideWaistSkirt?: boolean;
  deform?: DeformationMatrixResult;
}> = ({ ctx, pose, pivots, hideWaistSkirt = false, deform }) => {
  const {
    uid,
    isFemale,
    armorStyle,
    bodyTier,
    bodyAcc,
    bodyAura,
    rimColor,
    silhouetteMode,
    palette,
    clothPrimGradUrl,
    clothAccGradUrl,
    skinGradUrl,
    haoriPatternUrl,
    forgedSteelUrl,
    goldFiligreeUrl,
    lacquerSheenUrl,
  } = ctx;
  const primDark = palette.clothShadow;
  const primLight = palette.clothHighlight;
  const accDark = palette.accShadow;
  const accLight = palette.accHighlight;
  const lineInk = palette.clothInk;
  const metalInk = palette.metalInk;
  const goldInk = palette.goldInk;

  const [sx, sy] = pivots.spine;
  const nx = pivots.neck[0] - sx;
  const ny = pivots.neck[1] - sy;

  // Anatomical mid-torso ribcage bulge & longitudinal tendon pull from calculateDeformationMatrix:
  // Swells latissimus/ribcage slightly on compression squash and streamlines tautly on lunge stretch
  // while keeping neck (top) and pelvis (bottom) anchors locked cleanly.
  const bX = (deform?.muscleBulge ?? 0) * (isFemale ? 4.4 : 6.0);
  const pY = (deform?.tendonPull ?? 0) * 5.0;
  const f = (v: number) => v.toFixed(1);

  // Semi-Realistic 6-Head Adult Anime 3/4 Torso Silhouette:
  // Pria = Refined athletic swordsman V-taper (broad sculpted shoulders tapering smoothly into trim waist)
  // Wanita = Graceful elongated hourglass with subtle collar/shoulder slope and refined waist-to-hip curve
  const torsoPath =
    bodyTier === 'iron'
      ? isFemale
        ? `M${f(-11 - bX * 0.45)} -44 L-3 -51 L11 -50 L${f(18 + bX * 0.55)} -40 L${f(20 + bX * 0.85)} ${f(-23 - pY * 0.4)} L${f(12 + bX * 0.35)} -12 L11 7 L-11 7 L${f(-10 - bX * 0.35)} -11 L${f(-14 - bX * 0.85)} ${f(-24 - pY * 0.4)} Z`
        : `M${f(-22 - bX * 0.5)} -47 L-9 -55 L16 -54 L${f(26 + bX * 0.6)} -40 L${f(24 + bX * 0.9)} ${f(-22 - pY * 0.45)} L${f(16 + bX * 0.4)} -4 L15 8 L-16 9 L${f(-21 - bX * 0.45)} -8 L${f(-24 - bX * 0.9)} ${f(-26 - pY * 0.45)} Z`
      : bodyTier === 'chakra_infused'
      ? isFemale
        ? `M${f(-10 - bX * 0.4)} -44 C-5 -51, 10 -52, ${f(17 + bX * 0.5)} -41 C${f(22 + bX * 0.9)} ${f(-32 - pY * 0.4)}, ${f(20 + bX * 0.85)} ${f(-20 - pY * 0.3)}, ${f(13 + bX * 0.35)} -12 C9 -8, 9 -2, 11 7 L-11 7 C-9 -2, -9 -10, ${f(-13 - bX * 0.8)} ${f(-21 - pY * 0.35)} C${f(-15 - bX * 0.9)} ${f(-30 - pY * 0.4)}, -13 -38, ${f(-10 - bX * 0.4)} -44 Z`
        : `M${f(-20 - bX * 0.45)} -47 C-10 -56, 16 -57, ${f(25 + bX * 0.55)} -42 C${f(27 + bX * 0.9)} ${f(-24 - pY * 0.45)}, ${f(20 + bX * 0.55)} -6, 14 8 L-15 9 C${f(-19 - bX * 0.55)} -7, ${f(-23 - bX * 0.9)} ${f(-25 - pY * 0.45)}, ${f(-20 - bX * 0.45)} -47 Z`
      : bodyTier === 'beast_hide'
      ? isFemale
        ? `M${f(-12 - bX * 0.45)} -45 L-4 -52 L11 -51 L${f(18 + bX * 0.55)} -41 L${f(21 + bX * 0.85)} ${f(-27 - pY * 0.4)} L${f(14 + bX * 0.4)} -13 L11 7 L-12 7 L${f(-11 - bX * 0.35)} -11 L${f(-15 - bX * 0.85)} ${f(-25 - pY * 0.4)} Z`
        : `M${f(-23 - bX * 0.5)} -48 L-11 -56 L17 -56 L${f(27 + bX * 0.6)} -42 L${f(25 + bX * 0.9)} ${f(-22 - pY * 0.45)} L${f(16 + bX * 0.4)} -4 L15 9 L-16 9 L${f(-22 - bX * 0.45)} -9 L${f(-25 - bX * 0.9)} ${f(-28 - pY * 0.45)} Z`
      : isFemale
      ? `M${f(-10 - bX * 0.4)} -43 C-5 -51, 10 -52, ${f(16 + bX * 0.5)} -40 C${f(21 + bX * 0.9)} ${f(-31 - pY * 0.4)}, ${f(21 + bX * 0.85)} ${f(-21 - pY * 0.3)}, ${f(13 + bX * 0.35)} -13 C9 -9, 9 -2, 11 7 L-11 7 C-9 -3, -9 -11, ${f(-13 - bX * 0.8)} ${f(-21 - pY * 0.35)} C${f(-14 - bX * 0.9)} ${f(-30 - pY * 0.4)}, -13 -37, ${f(-10 - bX * 0.4)} -43 Z`
      : `M${f(-20 - bX * 0.45)} -46 C-10 -55, 15 -56, ${f(25 + bX * 0.55)} -41 C${f(26 + bX * 0.9)} ${f(-24 - pY * 0.45)}, ${f(20 + bX * 0.55)} -5, 14 8 L-15 9 C${f(-20 - bX * 0.55)} -7, ${f(-24 - bX * 0.9)} ${f(-25 - pY * 0.45)}, ${f(-20 - bX * 0.45)} -46 Z`;

  const shadowBandPath = isFemale
    ? `M${f(-10 - bX * 0.4)} -43 C${f(-12 - bX * 0.55)} ${f(-30 - pY * 0.35)}, ${f(-11 - bX * 0.45)} -18, -8 -10 C-6 -4, -6 1, -6 7 L-11 7 C-9 -3, -9 -11, ${f(-13 - bX * 0.8)} ${f(-21 - pY * 0.35)} C${f(-14 - bX * 0.9)} ${f(-30 - pY * 0.4)}, -13 -37, ${f(-10 - bX * 0.4)} -43 Z`
    : `M${f(-20 - bX * 0.45)} -46 C${f(-15 - bX * 0.5)} ${f(-24 - pY * 0.4)}, -13 -6, -10 9 L-15 9 C${f(-20 - bX * 0.55)} -7, ${f(-24 - bX * 0.9)} ${f(-25 - pY * 0.45)}, ${f(-20 - bX * 0.45)} -46 Z`;

  const replacesBaseTorso = armorStyle !== 'standar' || Boolean(bodyTier);

  return (
    <g>
      {!hideWaistSkirt && <Shinobi34WaistSkirt ctx={ctx} pose={pose} pivots={pivots} />}

      {/* Painterly Directional 3/4 Chest & Cuirass Silhouette (Thin Tinted Colored Lineart) */}
      <path d={torsoPath} fill={clothPrimGradUrl} stroke={lineInk} strokeWidth="1.5" strokeLinejoin="round" />
      {/* Traditional Woven Haori Motif clipped cleanly inside torsoPath */}
      {!silhouetteMode && !bodyTier && (
        <path d={torsoPath} fill={haoriPatternUrl} opacity="0.82" pointerEvents="none" />
      )}
      {/* Scoped Gear Visualizer Material Texture clipped strictly inside torsoPath */}
      {bodyTier && !silhouetteMode && (
        <>
          <path
            d={torsoPath}
            fill={getGearTierPatternUrl(bodyTier, uid)}
            opacity={getGearTierPatternOpacity(bodyTier)}
            pointerEvents="none"
          />
          <path
            d={torsoPath}
            fill={getGearTierSheenUrl(bodyTier, uid)}
            opacity="0.78"
            pointerEvents="none"
          />
        </>
      )}
      {/* Painterly Cool Ambient Flank Shadow + Soft Reflected Bounce Rim */}
      <path d={shadowBandPath} fill={primDark} opacity={replacesBaseTorso ? '0.52' : '0.58'} />
      {!silhouetteMode && (
        <>
          {/* Under-Collar & Clavicle Ambient Occlusion Shadow */}
          <path
            d={
              isFemale
                ? `M${nx - 10} ${ny + 7} Q${nx} ${ny + 18} ${nx + 10} ${ny + 6} L${nx + 11} ${ny + 13} Q${nx} ${ny + 22} ${nx - 11} ${ny + 13} Z`
                : `M${nx - 16} ${ny + 8} Q${nx} ${ny + 22} ${nx + 15} ${ny + 8} L${nx + 17} ${ny + 16} Q${nx} ${ny + 27} ${nx - 17} ${ny + 16} Z`
            }
            fill={palette.clothDeepShadow}
            opacity="0.34"
          />
          {/* Subtle Reflected Rim Bounce on Rear Shadow Edge */}
          <path
            d={isFemale ? 'M-11 -35 C-13 -24, -12 -14, -9 -2' : 'M-20 -38 C-22 -24, -19 -10, -14 4'}
            fill="none"
            stroke={palette.clothBounce}
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.58"
          />
          {/* Dynamic Cloth Tension Fold Lines shifting subtly with skeletal tendonPull / muscleBulge */}
          <path
            d={
              isFemale
                ? `M${f(-7 - bX * 0.25)} ${f(-18 + pY * 0.25)} Q${f(1 + bX * 0.2)} ${f(-13 + pY * 0.15)} ${f(9 + bX * 0.2)} ${f(-16 - pY * 0.2)} M${f(-8 - bX * 0.2)} ${f(-8 + pY * 0.2)} Q0 ${f(-4 + pY * 0.12)} 8 -7`
                : `M${f(-13 - bX * 0.3)} ${f(-20 + pY * 0.3)} Q${f(0 + bX * 0.25)} ${f(-13 + pY * 0.2)} ${f(14 + bX * 0.25)} ${f(-18 - pY * 0.25)} M${f(-12 - bX * 0.2)} ${f(-8 + pY * 0.2)} Q2 ${f(-3 + pY * 0.15)} 14 -7`
            }
            fill="none"
            stroke={primDark}
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.56"
          />
        </>
      )}
      {/* Sculpted Female Bust Under-Shadow & Specular Highlight vs Male Pectoral Plane + Forward Rim Edge */}
      {isFemale ? (
        <g>
          <path
            d="M2 -20 Q11 -14 19 -19"
            fill="none"
            stroke={primDark}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.84"
          />
          <path
            d="M11 -34 C17 -29, 19 -23, 15 -18"
            fill="none"
            stroke={primLight}
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.76"
          />
          {!silhouetteMode && (
            <path
              d="M16 -36 C21 -28, 21 -20, 14 -14"
              fill="none"
              stroke={rimColor}
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.52"
            />
          )}
        </g>
      ) : (
        <g>
          <path
            d="M17 -42 C23 -28, 21 -14, 15 -2"
            fill="none"
            stroke={primLight}
            strokeWidth="2.35"
            strokeLinecap="round"
            opacity="0.62"
          />
          {!silhouetteMode && (
            <path
              d="M23 -38 C26 -24, 21 -11, 16 1"
              fill="none"
              stroke={rimColor}
              strokeWidth="1.35"
              strokeLinecap="round"
              opacity="0.48"
            />
          )}
        </g>
      )}

      {/* ===== ARMOR-STYLE SPECIFIC 3/4 SCULPTED DETAILS (FULL MALE vs FEMALE VARIANTS) ===== */}
      {armorStyle === 'standar' &&
        (isFemale ? (
          // Female Kunoichi Fitted Sleeveless Kimono-Corset + Mesh Neckline + Wide Silk Obi
          <g>
            {/* Open Collarbone / Sculpted Neckline with Subtle Clavicle Shadow */}
            <path
              d={`M${nx - 8} ${ny + 2} L${nx + 1} ${ny + 18} L${nx + 9} ${ny + 2} Z`}
              fill={skinGradUrl}
              stroke={palette.skinInk}
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            {!silhouetteMode && (
              <path
                d={`M${nx - 5} ${ny + 7} Q${nx} ${ny + 9.4} ${nx + 5.5} ${ny + 7}`}
                fill="none"
                stroke={palette.skinInk}
                strokeWidth="0.72"
                opacity="0.45"
                strokeLinecap="round"
              />
            )}
            <path d="M-5 -37 L9 -11 M15 -35 L4 -20" stroke={bodyAcc} strokeWidth="2.1" strokeLinecap="round" />
            {!silhouetteMode && <path d="M-6 -35 L8 -10 M16 -33 L6 -19" stroke={goldFiligreeUrl} strokeWidth="0.95" strokeLinecap="round" opacity="0.85" />}
            <path d="M-11 -12 Q1 -8 12 -12 L13 3 Q1 7 -12 3 Z" fill={clothAccGradUrl} stroke={palette.accentInk} strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M-7 -7 L9 -7 M-8 -2 L10 -2" stroke={goldFiligreeUrl} strokeWidth="1.15" opacity="0.88" />
          </g>
        ) : (
          <g>
            <path d={`M${nx - 12} ${ny + 2} L${nx + 2} ${ny + 22} L${nx + 12} ${ny + 2} Z`} fill="#141A26" stroke={lineInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M-12 -42 L15 -10 M19 -41 L4 -22" stroke={bodyAcc} strokeWidth="2.4" strokeLinecap="round" />
            {!silhouetteMode && <path d="M-13 -40 L14 -8" stroke={goldFiligreeUrl} strokeWidth="1.05" strokeLinecap="round" opacity="0.82" />}
            <path d="M-17 -37 L17 -4" stroke="#1E2430" strokeWidth="4.4" strokeLinecap="round" />
            <path d="M-17 -37 L17 -4" stroke={goldFiligreeUrl} strokeWidth="1.2" strokeDasharray="2.8 4.2" />
          </g>
        ))}

      {armorStyle === 'rompi_jounin' &&
        (isFemale ? (
          <g>
            <path d="M-13 -41 L-2 -45 L6 -35 L15 -43 L20 -33 C21 -24, 18 -16, 12 -12 L-12 -12 C-14 -21, -15 -31, -13 -41 Z" fill={clothPrimGradUrl} stroke={lineInk} strokeWidth="1.45" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-13 -41 L-2 -45 L6 -35 L15 -43 L20 -33 C21 -24, 18 -16, 12 -12 L-12 -12 C-14 -21, -15 -31, -13 -41 Z" fill={haoriPatternUrl} opacity="0.58" />}
            <path d="M5 -35 L4 -12" stroke={lineInk} strokeWidth="1.35" />
            <rect x="-10" y="-23" width="8.5" height="9" rx="1.8" fill={primDark} stroke={lineInk} strokeWidth="1.2" />
            <rect x="6" y="-23" width="8" height="9" rx="1.8" fill={primDark} stroke={lineInk} strokeWidth="1.2" />
            <line x1="-9.2" y1="-19" x2="-2.2" y2="-19" stroke={goldFiligreeUrl} strokeWidth="1.15" />
            <line x1="6.8" y1="-19" x2="13.2" y2="-19" stroke={goldFiligreeUrl} strokeWidth="1.15" />
            <path d="M-11 -12 L12 -12 L13 3 L-12 3 Z" fill="#141A26" stroke={lineInk} strokeWidth="1.3" />
            <path d="M-12 -8 L13 -3" stroke={bodyAcc} strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="5" cy="-5" r="2.6" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.1" />
          </g>
        ) : (
          <g>
            <path d="M-22 -45 L-5 -49 L7 -37 L21 -47 L28 -36 L21 0 L-19 1 Z" fill={clothPrimGradUrl} stroke={lineInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-22 -45 L-5 -49 L7 -37 L21 -47 L28 -36 L21 0 L-19 1 Z" fill={haoriPatternUrl} opacity="0.52" />}
            <path d="M5 -37 L4 0" stroke={lineInk} strokeWidth="1.45" />
            <rect x="-15" y="-23" width="12.5" height="15" rx="2" fill={primDark} stroke={lineInk} strokeWidth="1.3" />
            <line x1="-15" y1="-16" x2="-2.5" y2="-16" stroke={bodyAcc} strokeWidth="1.7" />
            <circle cx="-8.8" cy="-16" r="1.25" fill={goldFiligreeUrl} />
            <rect x="7" y="-23" width="11.5" height="15" rx="2" fill={primDark} stroke={lineInk} strokeWidth="1.3" />
            <line x1="7" y1="-16" x2="18.5" y2="-16" stroke={bodyAcc} strokeWidth="1.7" />
            <circle cx="12.8" cy="-16" r="1.25" fill={goldFiligreeUrl} />
            <path d="M-25 -39 L-12 -47 L-9 -33 L-23 -29 Z" fill={primLight} stroke={lineInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M14 -46 L29 -39 L26 -28 L14 -33 Z" fill={primLight} stroke={lineInk} strokeWidth="1.4" strokeLinejoin="round" />
          </g>
        ))}

      {armorStyle === 'jubah_anbu' &&
        (isFemale ? (
          <g>
            <path d="M-12 -36 L17 -37 C21 -28, 19 -18, 12 -11 L-11 -11 C-14 -20, -14 -28, -12 -36 Z" fill={primLight} stroke={metalInk} strokeWidth="1.45" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-12 -36 L17 -37 C21 -28, 19 -18, 12 -11 L-11 -11 C-14 -20, -14 -28, -12 -36 Z" fill={lacquerSheenUrl} opacity="0.52" />}
            <path d="M-11 -35 L-3 -35 L-5 -11 L-11 -11 Z" fill={primDark} opacity="0.52" />
            <path d="M-11 -22 Q3 -17 16 -23" fill="none" stroke={bodyAcc} strokeWidth="2.3" />
            <polygon points="4,-25 8,-20 4,-15 0,-20" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.15" />
            <path d="M-11 -11 L12 -11 L13 2 L-12 2 Z" fill="#111827" stroke={lineInk} strokeWidth="1.35" />
            <path d="M-11 -5 Q1 -1 12 -5" fill="none" stroke={bodyAcc} strokeWidth="2.1" />
          </g>
        ) : (
          <g>
            <path d="M-19 -40 L23 -41 L18 -7 L-16 -7 Z" fill={primLight} stroke={metalInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-19 -40 L23 -41 L18 -7 L-16 -7 Z" fill={lacquerSheenUrl} opacity="0.55" />}
            <path d="M-18 -39 L-7 -39 L-8 -7 L-16 -7 Z" fill={primDark} opacity="0.55" />
            <line x1="-18" y1="-27" x2="21" y2="-27" stroke={bodyAcc} strokeWidth="2.5" />
            <rect x="0" y="-31" width="9" height="9" rx="1.5" fill="#1E293B" stroke={goldFiligreeUrl} strokeWidth="1.35" />
            <path d="M-15 -17 L18 -17" stroke={metalInk} strokeWidth="1.3" opacity="0.62" />
          </g>
        ))}

      {armorStyle === 'zirah_samurai' &&
        (isFemale ? (
          <g>
            <path d="M-12 -38 C-4 -43, 12 -43, 18 -36 C22 -27, 20 -18, 12 -12 L-11 -12 C-14 -21, -14 -30, -12 -38 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-12 -38 C-4 -43, 12 -43, 18 -36 C22 -27, 20 -18, 12 -12 L-11 -12 C-14 -21, -14 -30, -12 -38 Z" fill={lacquerSheenUrl} opacity="0.58" />}
            <path d="M-11 -29 Q4 -23 18 -29" fill="none" stroke={goldFiligreeUrl} strokeWidth="2.2" />
            <path d="M-11 -19 Q4 -14 15 -20" fill="none" stroke={bodyAcc} strokeWidth="2.2" strokeDasharray="4 2" />
            <path d="M-11 -12 L12 -12 L13 2 L-12 2 Z" fill={clothAccGradUrl} stroke={palette.accentInk} strokeWidth="1.4" />
            <path d="M-10 -5 L11 -5" stroke={goldFiligreeUrl} strokeWidth="1.8" />
            <path d="M-19 -34 C-16 -44, -7 -43, -4 -35 L-8 -26 L-18 -27 Z" fill={primDark} stroke={goldFiligreeUrl} strokeWidth="1.55" strokeLinejoin="round" />
            <path d="M10 -39 C15 -45, 23 -42, 24 -32 L19 -24 L10 -28 Z" fill={primLight} stroke={goldFiligreeUrl} strokeWidth="1.55" strokeLinejoin="round" />
          </g>
        ) : (
          <g>
            <path d="M-21 -43 L25 -43 L21 -3 L-18 -2 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.55" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-21 -43 L25 -43 L21 -3 L-18 -2 Z" fill={lacquerSheenUrl} opacity="0.6" />}
            <path d="M-20 -31 Q4 -26 24 -32" fill="none" stroke={bodyAcc} strokeWidth="2.6" />
            <path d="M-18 -31 Q4 -26 22 -32" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.15" strokeDasharray="3 4" />
            <path d="M-20 -20 Q4 -16 23 -21" fill="none" stroke={bodyAcc} strokeWidth="2.6" />
            <path d="M-18 -20 Q4 -16 21 -21" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.15" strokeDasharray="3 4" />
            <path d="M-19 -11 Q4 -8 21 -12" fill="none" stroke={goldFiligreeUrl} strokeWidth="2.1" />
            <path d="M-32 -36 C-28 -51, -11 -51, -6 -38 L-12 -19 L-31 -22 Z" fill={primDark} stroke={metalInk} strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="-30" y1="-31" x2="-9" y2="-33" stroke={bodyAcc} strokeWidth="2.3" />
            <line x1="-29" y1="-25" x2="-11" y2="-27" stroke={goldFiligreeUrl} strokeWidth="1.75" />
            <path d="M13 -44 C22 -53, 35 -48, 36 -32 L28 -18 L13 -24 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M13 -44 C22 -53, 35 -48, 36 -32 L28 -18 L13 -24 Z" fill={lacquerSheenUrl} opacity="0.58" />}
            <line x1="15" y1="-34" x2="34" y2="-31" stroke={bodyAcc} strokeWidth="2.3" />
            <line x1="14" y1="-27" x2="31" y2="-24" stroke={goldFiligreeUrl} strokeWidth="1.75" />
          </g>
        ))}

      {armorStyle === 'zirah_tenno' &&
        (isFemale ? (
          <g>
            <path d="M-12 -39 L4 -33 L18 -38 C22 -28, 19 -18, 12 -11 L13 2 L-12 2 L-11 -11 C-14 -20, -14 -30, -12 -39 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.45" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-12 -39 L4 -33 L18 -38 C22 -28, 19 -18, 12 -11 L13 2 L-12 2 L-11 -11 C-14 -20, -14 -30, -12 -39 Z" fill={lacquerSheenUrl} opacity="0.56" />}
            <path d="M-11 -26 L5 -19 L17 -25" fill="none" stroke={goldFiligreeUrl} strokeWidth="2.2" strokeLinecap="round" />
            <polygon points="5,-30 10,-22 5,-14 0,-22" fill={bodyAura ?? rimColor} stroke="#FFFFFF" strokeWidth="1.25" />
            <path d="M-13 -37 L-26 -46 L-21 -34 Z" fill={bodyAura ?? rimColor} stroke={goldFiligreeUrl} strokeWidth="1.35" opacity="0.92" />
            <path d="M16 -38 L28 -47 L23 -34 Z" fill={bodyAura ?? rimColor} stroke={goldFiligreeUrl} strokeWidth="1.35" opacity="0.92" />
          </g>
        ) : (
          <g>
            <path d="M-21 -44 L4 -36 L27 -42 L20 -3 L-18 -2 Z" fill={clothPrimGradUrl} stroke={metalInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-21 -44 L4 -36 L27 -42 L20 -3 L-18 -2 Z" fill={lacquerSheenUrl} opacity="0.6" />}
            <path d="M-19 -29 L4 -20 L24 -28" fill="none" stroke={goldFiligreeUrl} strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="4,-33 11,-23 4,-13 -3,-23" fill={bodyAura ?? rimColor} stroke="#FFFFFF" strokeWidth="1.3" />
            <path d="M-31 -37 C-25 -52, -9 -49, -5 -37 L-14 -22 L-30 -27 Z" fill={primDark} stroke={goldFiligreeUrl} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M13 -43 C21 -54, 35 -47, 35 -32 L26 -20 L14 -26 Z" fill={primLight} stroke={goldFiligreeUrl} strokeWidth="1.75" strokeLinejoin="round" />
          </g>
        ))}

      {armorStyle === 'jubah_kage' &&
        (isFemale ? (
          <g>
            <path d="M-13 -40 Q3 -45 19 -38 C22 -28, 19 -17, 12 -10 L13 3 L-12 3 L-11 -10 C-14 -19, -15 -30, -13 -40 Z" fill="#F8FAFC" stroke={lineInk} strokeWidth="1.45" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-13 -40 Q3 -45 19 -38 C22 -28, 19 -17, 12 -10 L13 3 L-12 3 L-11 -10 C-14 -19, -15 -30, -13 -40 Z" fill={haoriPatternUrl} opacity="0.22" />}
            <path d="M-11 -39 Q4 -31 17 -37 L14 -24 Q4 -18 -9 -25 Z" fill={clothAccGradUrl} stroke={palette.accentInk} strokeWidth="1.35" strokeLinejoin="round" />
            <path d="M-10 -24 Q4 -18 14 -23" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.3" />
            <path d="M-11 -10 Q1 -6 12 -10 L13 -1 Q1 3 -12 -1 Z" fill={clothAccGradUrl} stroke={palette.accentInk} strokeWidth="1.3" />
            <circle cx="4" cy="-5" r="4.0" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.25" />
          </g>
        ) : (
          <g>
            <path d="M-23 -45 Q2 -50 27 -41 L22 -1 L-20 0 Z" fill="#F8FAFC" stroke={lineInk} strokeWidth="1.5" strokeLinejoin="round" />
            {!silhouetteMode && <path d="M-23 -45 Q2 -50 27 -41 L22 -1 L-20 0 Z" fill={haoriPatternUrl} opacity="0.22" />}
            <path d="M-19 -44 Q4 -34 25 -41 L20 -26 Q4 -19 -16 -27 Z" fill={clothAccGradUrl} stroke={palette.accentInk} strokeWidth="1.4" strokeLinejoin="round" />
            <path d="M-16 -27 Q4 -19 20 -26" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.45" />
            <circle cx="5" cy="-29" r="4.6" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="1.3" />
          </g>
        ))}

      {/* ===== GEAR VISUALIZER TIER SILHOUETTE & MATERIAL ARCHITECTURE (TORSO) ===== */}
      {bodyTier && !silhouetteMode && (
        <g pointerEvents="none">
          {bodyTier === 'iron' && (
            <g>
              <path
                d={isFemale ? 'M-9 -35 L15 -34 L18 -21 L7 -14 L-9 -20 Z' : 'M-18 -40 L22 -38 L23 -21 L6 -13 L-18 -20 Z'}
                fill={forgedSteelUrl}
                opacity="0.72"
                stroke={metalInk}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <path
                d={isFemale ? 'M-9 -35 L15 -34 L18 -21 L7 -14 L-9 -20 Z' : 'M-18 -40 L22 -38 L23 -21 L6 -13 L-18 -20 Z'}
                fill={getGearTierPatternUrl('iron', uid)}
                opacity="0.58"
              />
              <path d={isFemale ? 'M-6 -31 L14 -30 M-7 -24 L15 -23' : 'M-14 -34 L19 -33 M-15 -25 L20 -24'} stroke="#F8FAFC" strokeWidth="1.35" strokeLinecap="round" opacity="0.82" />
              <circle cx={isFemale ? -6 : -13} cy={isFemale ? -32 : -36} r="1.25" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="0.65" />
              <circle cx={isFemale ? 12 : 17} cy={isFemale ? -31 : -35} r="1.25" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="0.65" />
              <circle cx={6} cy={isFemale ? -17 : -16} r="1.5" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="0.7" />
            </g>
          )}
          {bodyTier === 'chakra_infused' && (
            <g>
              {/* Sleek Chakra-Infused Conduit Channels + Glowing Sternum Core */}
              <path
                d={
                  isFemale
                    ? 'M-9 -33 L4 -24 L16 -32 M-7 -18 L4 -22 L14 -18'
                    : 'M-17 -37 L5 -25 L22 -35 M-14 -17 L5 -22 L19 -17'
                }
                fill="none"
                stroke={bodyAura ?? rimColor}
                strokeWidth="2.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={
                  isFemale
                    ? 'M-8 -33 L4 -24 L15 -32'
                    : 'M-16 -37 L5 -25 L21 -35'
                }
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="0.95"
                strokeLinecap="round"
              />
              {/* Crystalline Chakra Diamond Reactor on Chest */}
              <polygon
                points={
                  isFemale
                    ? '4,-30 8.5,-24 4,-18 -0.5,-24'
                    : '5,-32 10.5,-25 5,-18 -0.5,-25'
                }
                fill={bodyAura ?? rimColor}
                stroke="#FFFFFF"
                strokeWidth="1.25"
                strokeLinejoin="round"
              />
              {/* Luminous Rim Edge Accent */}
              <path
                d={isFemale ? 'M15 -36 C21 -29, 20 -20, 13 -14' : 'M25 -38 C28 -24, 21 -9, 15 4'}
                fill="none"
                stroke={bodyAura ?? rimColor}
                strokeWidth="1.8"
                strokeLinecap="round"
                opacity="0.85"
              />
            </g>
          )}
          {bodyTier === 'beast_hide' && (
            <g>
              {/* Monster-Hide Layered Scale Breastplate + Bone Rib Ridges */}
              <path
                d={
                  isFemale
                    ? 'M-10 -31 Q2 -26 16 -31 M-11 -23 Q2 -18 17 -23'
                    : 'M-19 -34 Q3 -27 23 -33 M-20 -24 Q3 -17 22 -23'
                }
                fill="none"
                stroke="#FEF3C7"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d={
                  isFemale
                    ? 'M-10 -31 Q2 -26 16 -31 M-11 -23 Q2 -18 17 -23'
                    : 'M-19 -34 Q3 -27 23 -33 M-20 -24 Q3 -17 22 -23'
                }
                fill="none"
                stroke={INK}
                strokeWidth="0.85"
                strokeDasharray="3 3"
              />
              {/* Shaggy Monster Fur Collar Mantle replacing plain scarf edges */}
              <path
                d={
                  isFemale
                    ? `M${nx - 14} ${ny + 2} L${nx - 17} ${ny + 11} L${nx - 10} ${ny + 10} L${nx - 5} ${ny + 16} L${nx + 1} ${ny + 12} L${nx + 7} ${ny + 16} L${nx + 12} ${ny + 10} L${nx + 17} ${ny + 11} L${nx + 13} ${ny + 2} Q${nx} ${ny + 7} ${nx - 14} ${ny + 2} Z`
                    : `M${nx - 21} ${ny + 2} L${nx - 25} ${ny + 13} L${nx - 15} ${ny + 11} L${nx - 8} ${ny + 19} L${nx + 1} ${ny + 14} L${nx + 10} ${ny + 19} L${nx + 17} ${ny + 12} L${nx + 24} ${ny + 12} L${nx + 18} ${ny + 2} Q${nx} ${ny + 9} ${nx - 21} ${ny + 2} Z`
                }
                fill="#FEF3C7"
                stroke={INK}
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path
                d={`M${nx - 12} ${ny + 9} L${nx - 6} ${ny + 14} M${nx + 4} ${ny + 10} L${nx + 9} ${ny + 14}`}
                stroke="#92400E"
                strokeWidth="1.35"
                strokeLinecap="round"
                opacity="0.7"
              />
            </g>
          )}
        </g>
      )}

      {/* Wrapped Shinobi Collar / Scarf Ring locking Neck to Torso (suppressed by Beast-Hide fur mantle to avoid clipping) */}
      {bodyTier !== 'beast_hide' && (
        <>
          <path
            d={
              isFemale
                ? `M${nx - 10} ${ny + 2} Q${nx} ${ny + 10} ${nx + 10} ${ny + 1} L${nx + 11} ${ny + 8} Q${nx} ${ny + 15} ${nx - 11} ${ny + 9} Z`
                : `M${nx - 15} ${ny + 2} Q${nx} ${ny + 12} ${nx + 14} ${ny + 1} L${nx + 16} ${ny + 10} Q${nx} ${ny + 19} ${nx - 16} ${ny + 11} Z`
            }
            fill={clothAccGradUrl}
            stroke={palette.accentInk}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d={`M${nx - 9} ${ny + 8} Q${nx} ${ny + 13} ${nx + 9} ${ny + 7}`}
            fill="none"
            stroke={accDark}
            strokeWidth="1.2"
          />
        </>
      )}

      {/* Waist Obi Under-Shadow AO + Painterly Obi Sash + Specular Trim + Kunai Hip Pouch */}
      {!silhouetteMode && (
        <path
          d={
            isFemale
              ? 'M-12 6 Q1 10 13 5 L13 10 Q1 14 -12 10 Z'
              : 'M-17 7 Q1 13 18 6 L18 12 Q1 17 -17 12 Z'
          }
          fill={palette.clothDeepShadow}
          opacity="0.32"
        />
      )}
      <path
        d={
          isFemale
            ? 'M-12 0 Q1 4 12 -1 L13 8 Q1 12 -12 8 Z'
            : 'M-17 0 Q1 6 17 -1 L18 10 Q1 15 -17 10 Z'
        }
        fill={clothAccGradUrl}
        stroke={palette.accentInk}
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      {!silhouetteMode && (
        <>
          <path d={isFemale ? 'M-11 2 Q1 5.5 12 1' : 'M-17 2.2 Q1 7.5 18 1.2'} fill="none" stroke={accLight} strokeWidth="1.35" strokeLinecap="round" opacity="0.7" />
          <path d={isFemale ? 'M-12 6.2 Q1 9.5 13 5.5' : 'M-18 7.6 Q1 12.2 19 6.8'} fill="none" stroke={accDark} strokeWidth="1.45" strokeLinecap="round" opacity="0.72" />
          <path d={isFemale ? 'M-11 4.2 Q1 7.8 12.5 3.6' : 'M-16.5 5.2 Q1 10.2 17.5 4.4'} fill="none" stroke={goldFiligreeUrl} strokeWidth="1.5" strokeDasharray="3.2 1.8" strokeLinecap="round" />
          <circle cx={isFemale ? 4.8 : 6.2} cy={isFemale ? 5.6 : 7.6} r={isFemale ? 2.15 : 2.5} fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="0.95" />
          <circle cx={isFemale ? 4.3 : 5.6} cy={isFemale ? 5.0 : 6.9} r="0.75" fill="#FEF9C3" />
        </>
      )}
      <rect x={isFemale ? -9 : -13} y="1" width={isFemale ? 8.5 : 11} height={isFemale ? 8.5 : 10.5} rx="2.5" fill="#1E293B" stroke={metalInk} strokeWidth="1.35" />
      <line x1={isFemale ? -8 : -12} y1="5" x2={isFemale ? -1.5 : -3} y2="5" stroke={goldFiligreeUrl} strokeWidth="1.45" />
      {!silhouetteMode && (
        <rect x={isFemale ? -6.2 : -9.4} y="3.7" width="3.2" height="2.6" rx="0.6" fill={goldFiligreeUrl} stroke={goldInk} strokeWidth="0.75" />
      )}
    </g>
  );
};

/**
 * =============================================================================
 * LAYER 4 & 9: ARTICULATED 3/4 UPPER ARM + FULL-REPLACEMENT VAMBRACE FOREARM
 * =============================================================================
 */
export const Shinobi34UpperArm: React.FC<{
  ctx: Shinobi34VisualCtx;
  dx: number;
  dy: number;
  deform?: DeformationMatrixResult;
}> = ({ ctx, dx, dy, deform }) => {
  const { isFemale, skinColor, armorStyle, bodyPrim, bodyAcc, palette, skinGradUrl, clothPrimGradUrl } = ctx;
  const { len, deg } = segmentPolar(dx, dy);
  // Sleeker 6-head adult anime upper-arm gauge
  const halfW = isFemale ? 4.4 : 7.0;
  const primDark = palette.clothShadow;
  const skinDark = palette.skinShadow;
  const clothInk = palette.clothInk;
  const skinInk = palette.skinInk;

  const sleevelessFemale =
    isFemale && (armorStyle === 'standar' || armorStyle === 'jubah_anbu' || armorStyle === 'zirah_samurai');

  const endW = halfW * (sleevelessFemale ? 0.8 : 0.78);
  const c = deformLocalLimbContour(len, halfW, endW, deform);
  const armPath = `M-2 ${(-halfW).toFixed(2)} Q${c.midX.toFixed(1)} ${c.topMidY.toFixed(2)} ${(len + 2).toFixed(1)} ${(-endW).toFixed(2)} L${(len + 2).toFixed(1)} ${endW.toFixed(2)} Q${c.midX.toFixed(1)} ${c.botMidY.toFixed(2)} -2 ${halfW.toFixed(2)} Z`;
  const armShadowPath = `M0 ${(halfW * 0.14).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.18).toFixed(1)} L${len.toFixed(1)} ${(endW * 0.95).toFixed(1)} Q${c.midX.toFixed(1)} ${(c.botMidY * 0.96).toFixed(2)} 0 ${(halfW * 0.92).toFixed(1)} Z`;

  return (
    <g transform={`rotate(${deg.toFixed(2)})`}>
      {sleevelessFemale ? (
        <g>
          {/* Graceful Painterly Bare Upper Arm + Cap-Sleeve Shoulder Trim */}
          <circle cx="0" cy="0" r={halfW + 0.4} fill={skinGradUrl} stroke={skinInk} strokeWidth="1.35" />
          <path
            d={armPath}
            fill={skinGradUrl}
            stroke={skinInk}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path
            d={armShadowPath}
            fill={skinDark}
            opacity="0.46"
          />
          {/* Short Decorative Shoulder Cap Sleeve + Ribbon Band */}
          <path
            d={`M-3 ${-(halfW + 0.8)} L${(len * 0.34).toFixed(1)} ${-(halfW + 0.4)} L${(len * 0.34).toFixed(1)} ${(halfW + 0.4)} L-3 ${(halfW + 0.8)} Z`}
            fill={clothPrimGradUrl}
            stroke={clothInk}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <line x1={len * 0.33} y1={-(halfW + 0.4)} x2={len * 0.33} y2={halfW + 0.4} stroke={bodyAcc} strokeWidth="1.8" />
          <circle cx={len.toFixed(1)} cy="0" r={halfW * 0.76} fill={skinColor} stroke={skinInk} strokeWidth="1.15" />
          {/* Specular Bicep Ridge & Elbow Crease */}
          {!ctx.silhouetteMode && (
            <>
              <path
                d={`M${(len * 0.36).toFixed(1)} ${(-halfW * 0.56).toFixed(1)} Q${c.midX.toFixed(1)} ${(c.topMidY * 0.52).toFixed(1)} ${(len * 0.86).toFixed(1)} ${(-endW * 0.48).toFixed(1)}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.05"
                strokeLinecap="round"
                opacity="0.48"
              />
              <path
                d={`M${(len * 0.84).toFixed(1)} ${(endW * 0.15).toFixed(1)} Q${(len * 0.94).toFixed(1)} ${(endW * 0.45).toFixed(1)} ${(len * 0.82).toFixed(1)} ${(endW * 0.68).toFixed(1)}`}
                fill="none"
                stroke={skinDark}
                strokeWidth="1.0"
                strokeLinecap="round"
                opacity="0.65"
              />
            </>
          )}
        </g>
      ) : (
        <g>
          {/* Full Painterly Martial Sleeve / Athletic 6-Head Upper Arm */}
          <circle cx="0" cy="0" r={halfW + 0.7} fill={clothPrimGradUrl} stroke={clothInk} strokeWidth="1.45" />
          <path
            d={armPath}
            fill={clothPrimGradUrl}
            stroke={clothInk}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d={armShadowPath}
            fill={primDark}
            opacity="0.56"
          />
          {/* Shoulder Armpit AO, Upper Sleeve Rim Highlight & Elbow Drape Fold */}
          {!ctx.silhouetteMode && (
            <>
              <path
                d={`M0 ${(halfW * 0.25).toFixed(1)} Q${(len * 0.16).toFixed(1)} ${(halfW * 0.72).toFixed(1)} ${(len * 0.28).toFixed(1)} ${(halfW * 0.88).toFixed(1)} L0 ${(halfW * 0.95).toFixed(1)} Z`}
                fill={palette.clothDeepShadow}
                opacity="0.30"
              />
              <path
                d={`M${(len * 0.12).toFixed(1)} ${(-halfW * 0.62).toFixed(1)} Q${c.midX.toFixed(1)} ${(c.topMidY * 0.62).toFixed(1)} ${(len * 0.84).toFixed(1)} ${(-endW * 0.56).toFixed(1)}`}
                fill="none"
                stroke={palette.clothHighlight}
                strokeWidth="1.45"
                strokeLinecap="round"
                opacity="0.66"
              />
              <path
                d={`M${(len * 0.68).toFixed(1)} ${(-endW * 0.45).toFixed(1)} Q${(len * 0.78).toFixed(1)} 0 ${(len * 0.66).toFixed(1)} ${(endW * 0.52).toFixed(1)}`}
                fill="none"
                stroke={clothInk}
                strokeWidth="0.95"
                strokeLinecap="round"
                opacity="0.42"
              />
            </>
          )}
          <circle cx={len.toFixed(1)} cy="0" r={halfW * 0.76} fill={primDark} stroke={clothInk} strokeWidth="1.25" />
        </g>
      )}
      {/* Gear Visualizer Tier Shoulder Pauldron Architecture (locked cleanly to shoulder socket 0,0) */}
      {ctx.bodyTier && !ctx.silhouetteMode && (
        <g pointerEvents="none">
          {ctx.bodyTier === 'iron' && (
            <g>
              <path d={`M-4 ${-(halfW + 2.2)} L${(len * 0.42).toFixed(1)} ${-(halfW + 1.4)} L${(len * 0.48).toFixed(1)} ${(halfW + 1.4)} L-4 ${(halfW + 2.2)} Z`} fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.4" strokeLinejoin="round" />
              <path d={`M-4 ${-(halfW + 2.2)} L${(len * 0.42).toFixed(1)} ${-(halfW + 1.4)} L${(len * 0.48).toFixed(1)} ${(halfW + 1.4)} L-4 ${(halfW + 2.2)} Z`} fill={getGearTierPatternUrl('iron', ctx.uid)} opacity={getGearTierPatternOpacity('iron')} />
              <line x1={len * 0.24} y1={-(halfW + 1.5)} x2={len * 0.24} y2={halfW + 1.5} stroke={ctx.goldFiligreeUrl} strokeWidth="1.5" />
              <circle cx={len * 0.12} cy="0" r="1.25" fill={ctx.goldFiligreeUrl} stroke={palette.goldInk} strokeWidth="0.65" />
            </g>
          )}
          {ctx.bodyTier === 'chakra_infused' && (
            <g>
              <path d={`M-4 ${-(halfW + 2.0)} Q${(len * 0.22).toFixed(1)} ${-(halfW + 3.2)} ${(len * 0.46).toFixed(1)} ${-(halfW + 0.6)} L${(len * 0.36).toFixed(1)} ${(halfW + 1.2)} L-4 ${(halfW + 1.6)} Z`} fill={bodyPrim} stroke={palette.metalInk} strokeWidth="1.4" strokeLinejoin="round" />
              <path d={`M-2 ${-(halfW + 0.6)} L${(len * 0.38).toFixed(1)} ${-(halfW * 0.4)}`} stroke={ctx.bodyAura ?? ctx.rimColor} strokeWidth="2.1" strokeLinecap="round" />
              <circle cx={len * 0.14} cy="0" r="1.8" fill={ctx.bodyAura ?? ctx.rimColor} stroke="#FFFFFF" strokeWidth="0.8" />
            </g>
          )}
          {ctx.bodyTier === 'beast_hide' && (
            <g>
              <path d={`M-5 ${-(halfW + 2.5)} L${(len * 0.45).toFixed(1)} ${-(halfW + 1.8)} L${(len * 0.38).toFixed(1)} 0 L${(len * 0.46).toFixed(1)} ${(halfW + 1.6)} L-5 ${(halfW + 2.2)} Z`} fill={bodyPrim} stroke={palette.clothInk} strokeWidth="1.45" strokeLinejoin="round" />
              <path d={`M-5 ${-(halfW + 2.5)} L${(len * 0.45).toFixed(1)} ${-(halfW + 1.8)} L${(len * 0.38).toFixed(1)} 0 L${(len * 0.46).toFixed(1)} ${(halfW + 1.6)} L-5 ${(halfW + 2.2)} Z`} fill={getGearTierPatternUrl('beast_hide', ctx.uid)} opacity={getGearTierPatternOpacity('beast_hide') + 0.12} />
              <polygon points={`${len * 0.1},${-halfW - 2.0} ${len * 0.34},${-halfW - (isFemale ? 5.2 : 7.0)} ${len * 0.38},${-halfW - 1.0}`} fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.25" strokeLinejoin="round" />
            </g>
          )}
        </g>
      )}
    </g>
  );
};

export const Shinobi34ForearmVambrace: React.FC<{
  ctx: Shinobi34VisualCtx;
  dx: number;
  dy: number;
  deform?: DeformationMatrixResult;
}> = ({ ctx, dx, dy, deform }) => {
  const { uid, isFemale, skinColor, vambraceStyle, vambraceTier, vambPrim, vambAcc, vambAura, rimColor, silhouetteMode, palette, vambGradUrl, skinGradUrl } = ctx;
  const { len, deg } = segmentPolar(dx, dy);
  const vRule = VAMBRACE_VISUAL_RULES[vambraceStyle];
  // Sleeker 6-head forearm gauge
  const halfW = isFemale ? 3.9 : 6.0;
  const vDark = palette.vambShadow;
  const vLight = palette.vambHighlight;
  const vInk = palette.vambInk;

  // When a Gear Visualizer material tier is active, it cleanly REPLACES the base forearm
  // within strict bone-local socket bounds (x: -2..len, y: ±(halfW + 3.4)) for zero clipping.
  const useTierReplacement = Boolean(vambraceTier);

  // Anatomical mid-forearm muscle belly curves computed from calculateDeformationMatrix
  const cIron = deformLocalLimbContour(len, halfW + 1.1, halfW * 0.84, deform);
  const ironPath = `M-2 ${(-(halfW + 1.1)).toFixed(2)} Q${cIron.midX.toFixed(1)} ${cIron.topMidY.toFixed(2)} ${len.toFixed(1)} ${(-(halfW * 0.84)).toFixed(2)} L${len.toFixed(1)} ${(halfW * 0.84).toFixed(2)} Q${cIron.midX.toFixed(1)} ${cIron.botMidY.toFixed(2)} -2 ${(halfW + 1.1).toFixed(2)} Z`;

  const cChakra = deformLocalLimbContour(len, halfW + 0.7, halfW * 0.84, deform);
  const chakraPath = `M-2 ${(-(halfW + 0.7)).toFixed(2)} Q${cChakra.midX.toFixed(1)} ${(cChakra.topMidY - 0.5).toFixed(2)} ${len.toFixed(1)} ${(-(halfW * 0.84)).toFixed(2)} L${len.toFixed(1)} ${(halfW * 0.84).toFixed(2)} Q${cChakra.midX.toFixed(1)} ${(cChakra.botMidY + 0.5).toFixed(2)} -2 ${(halfW + 0.7).toFixed(2)} Z`;

  const beastStartW = halfW + (isFemale ? 0.9 : 1.3);
  const cBeast = deformLocalLimbContour(len, beastStartW, halfW * 0.9, deform);
  const beastPath = `M-2 ${(-beastStartW).toFixed(2)} Q${cBeast.midX.toFixed(1)} ${cBeast.topMidY.toFixed(2)} ${len.toFixed(1)} ${(-(halfW * 0.9)).toFixed(2)} L${len.toFixed(1)} ${(halfW * 0.9).toFixed(2)} Q${cBeast.midX.toFixed(1)} ${cBeast.botMidY.toFixed(2)} -2 ${beastStartW.toFixed(2)} Z`;

  const cCloth = deformLocalLimbContour(len, halfW, halfW * 0.74, deform);
  const clothPath = `M-2 ${(-halfW).toFixed(2)} Q${cCloth.midX.toFixed(1)} ${cCloth.topMidY.toFixed(2)} ${len.toFixed(1)} ${(-(halfW * 0.74)).toFixed(2)} L${len.toFixed(1)} ${(halfW * 0.74).toFixed(2)} Q${cCloth.midX.toFixed(1)} ${cCloth.botMidY.toFixed(2)} -2 ${halfW.toFixed(2)} Z`;

  const cGuard = deformLocalLimbContour(len, halfW + 0.8, halfW * 0.9, deform);
  const guardPath = `M-2 ${(-(halfW + 0.8)).toFixed(2)} Q${cGuard.midX.toFixed(1)} ${cGuard.topMidY.toFixed(2)} ${len.toFixed(1)} ${(-(halfW * 0.9)).toFixed(2)} L${len.toFixed(1)} ${(halfW * 0.9).toFixed(2)} Q${cGuard.midX.toFixed(1)} ${cGuard.botMidY.toFixed(2)} -2 ${(halfW + 0.8).toFixed(2)} Z`;

  return (
    <g transform={`rotate(${deg.toFixed(2)})`}>
      {useTierReplacement && vambraceTier === 'iron' ? (
        <g>
          <path d={ironPath} fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d={ironPath} fill={getGearTierPatternUrl('iron', uid)} opacity={getGearTierPatternOpacity('iron') + 0.08} />
              <path d={`M0 ${(halfW * 0.1).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.14).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.82).toFixed(1)} Q${cIron.midX.toFixed(1)} ${(cIron.botMidY * 0.96).toFixed(2)} 0 ${(halfW + 0.8).toFixed(1)} Z`} fill={vDark} opacity="0.54" />
              <line x1={len * 0.14} y1={-halfW * 0.56} x2={len * 0.88} y2={-halfW * 0.45} stroke="#F8FAFC" strokeWidth="1.75" strokeLinecap="round" opacity="0.88" />
              <line x1={len * 0.42} y1={-(halfW + 0.7)} x2={len * 0.42} y2={halfW + 0.7} stroke={ctx.goldFiligreeUrl} strokeWidth="2.1" />
              <circle cx={len * 0.24} cy="0" r="1.25" fill={ctx.goldFiligreeUrl} stroke={palette.goldInk} strokeWidth="0.65" />
              <circle cx={len * 0.72} cy="0" r="1.35" fill={ctx.goldFiligreeUrl} stroke={palette.goldInk} strokeWidth="0.65" />
            </>
          )}
          <polygon points={`-4,${-halfW * 0.6} 2,${-(halfW + 2.2)} 7,${-halfW * 0.4} 2,${halfW * 0.5}`} fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.35" strokeLinejoin="round" />
        </g>
      ) : useTierReplacement && vambraceTier === 'chakra_infused' ? (
        <g>
          <path d={chakraPath} fill={vambGradUrl} stroke={palette.metalInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d={chakraPath} fill={getGearTierPatternUrl('chakra_infused', uid)} opacity={getGearTierPatternOpacity('chakra_infused') + 0.12} />
              <path d={`M${len * 0.1} 0 L${len * 0.86} 0`} stroke={vambAura ?? rimColor} strokeWidth="2.8" strokeLinecap="round" />
              <path d={`M${len * 0.14} 0 L${len * 0.82} 0`} stroke="#FFFFFF" strokeWidth="1.15" strokeLinecap="round" />
              <line x1={len * 0.24} y1={-(halfW + 2.1)} x2={len * 0.24} y2={halfW + 2.1} stroke={vambAura ?? rimColor} strokeWidth="2.0" strokeLinecap="round" />
              <line x1={len * 0.76} y1={-(halfW + 1.6)} x2={len * 0.76} y2={halfW + 1.6} stroke={ctx.goldFiligreeUrl} strokeWidth="1.8" strokeLinecap="round" />
              <polygon points={`${len * 0.5},-2.6 ${len * 0.5 + 3.2},0 ${len * 0.5},2.6 ${len * 0.5 - 3.2},0`} fill="#FFFFFF" stroke={vambAura ?? rimColor} strokeWidth="1.1" />
            </>
          )}
        </g>
      ) : useTierReplacement && vambraceTier === 'beast_hide' ? (
        <g>
          <path d={beastPath} fill={vambGradUrl} stroke={vInk} strokeWidth="1.5" strokeLinejoin="round" />
          {!silhouetteMode && <path d={beastPath} fill={getGearTierPatternUrl('beast_hide', uid)} opacity={getGearTierPatternOpacity('beast_hide') + 0.16} />}
          <path d={`M-3 ${-(halfW + 2.0)} L${(len * 0.22).toFixed(1)} ${-(halfW + 1.5)} L${(len * 0.14).toFixed(1)} 0 L${(len * 0.22).toFixed(1)} ${(halfW + 1.5)} L-3 ${(halfW + 2.0)} Z`} fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points={`${len * 0.24},${-halfW - 0.8} ${len * 0.52},${-halfW - (isFemale ? 5.6 : 7.8)} ${len * 0.58},${-halfW * 0.85}`} fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.25" strokeLinejoin="round" />
          <polygon points={`${len * 0.56},${-halfW - 0.5} ${len * 0.84},${-halfW - (isFemale ? 4.8 : 6.6)} ${len * 0.9},${-halfW * 0.8}`} fill={vambAcc} stroke={palette.goldInk} strokeWidth="1.25" strokeLinejoin="round" />
          <path d={`M${len * 0.32} ${-halfW * 0.7} L${len * 0.48} ${halfW * 0.7} M${len * 0.62} ${-halfW * 0.65} L${len * 0.76} ${halfW * 0.65}`} stroke={ctx.goldFiligreeUrl} strokeWidth="1.55" strokeLinecap="round" />
        </g>
      ) : (
        /* Fallback Legacy Vambrace Style Rendering with Painterly Gradients & Thin Tinted Lineart */
        vRule.forearmSilhouette === 'cloth_wrap' ? (
          isFemale ? (
            <g>
              <path
                d={clothPath}
                fill={vambGradUrl}
                stroke={vInk}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {!silhouetteMode && (
                <>
                  <path
                    d={`M0 ${(halfW * 0.14).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.12).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.72).toFixed(1)} Q${cCloth.midX.toFixed(1)} ${(cCloth.botMidY * 0.95).toFixed(2)} 0 ${(halfW * 0.94).toFixed(1)} Z`}
                    fill="#0F172A"
                    opacity="0.54"
                  />
                  <line x1={len * 0.22} y1={-halfW * 0.56} x2={len * 0.84} y2={-halfW * 0.42} stroke="#CBD5E1" strokeWidth="1.05" strokeLinecap="round" opacity="0.58" />
                  <path d={`M${len * 0.42} ${-halfW * 0.72} L${len * 0.52} ${halfW * 0.72} M${len * 0.68} ${-halfW * 0.65} L${len * 0.78} ${halfW * 0.65}`} stroke={vInk} strokeWidth="0.85" opacity="0.48" />
                </>
              )}
              <line x1={len * 0.16} y1={-halfW} x2={len * 0.16} y2={halfW} stroke={vambAcc} strokeWidth="2.1" />
            </g>
          ) : (
            <g>
              <path
                d={clothPath}
                fill={skinGradUrl}
                stroke={palette.skinInk}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path
                d={`M${(len * 0.24).toFixed(1)} ${-(halfW * 0.96)} Q${cCloth.midX.toFixed(1)} ${(cCloth.topMidY * 0.96).toFixed(2)} ${(len * 0.92).toFixed(1)} ${-(halfW * 0.76)} L${(len * 0.92).toFixed(1)} ${(halfW * 0.76)} Q${cCloth.midX.toFixed(1)} ${(cCloth.botMidY * 0.96).toFixed(2)} ${(len * 0.24).toFixed(1)} ${(halfW * 0.96)} Z`}
                fill="#E2E8F0"
                stroke={palette.metalInk}
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              {!silhouetteMode && (
                <>
                  {/* Bandage Wrap Crossings & Underside Shading */}
                  <path
                    d={`M${(len * 0.26).toFixed(1)} ${(halfW * 0.18).toFixed(1)} L${(len * 0.9).toFixed(1)} ${(halfW * 0.16).toFixed(1)} L${(len * 0.9).toFixed(1)} ${(halfW * 0.74).toFixed(1)} L${(len * 0.26).toFixed(1)} ${(halfW * 0.92).toFixed(1)} Z`}
                    fill="#94A3B8"
                    opacity="0.52"
                  />
                  <path
                    d={`M${len * 0.36} ${-halfW * 0.82} L${len * 0.48} ${halfW * 0.8} M${len * 0.58} ${-halfW * 0.78} L${len * 0.70} ${halfW * 0.74} M${len * 0.78} ${-halfW * 0.7} L${len * 0.86} ${halfW * 0.68}`}
                    stroke="#64748B"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    opacity="0.68"
                  />
                </>
              )}
            </g>
          )
        ) : (
          <g>
            <path
              d={guardPath}
              fill={vambGradUrl}
              stroke={vInk}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            {!silhouetteMode && (
              <>
                <path
                  d={`M0 ${(halfW * 0.12).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.16).toFixed(1)} L${len.toFixed(1)} ${(halfW * 0.84).toFixed(1)} Q${cGuard.midX.toFixed(1)} ${(cGuard.botMidY * 0.95).toFixed(2)} 0 ${(halfW + 0.6).toFixed(1)} Z`}
                  fill={vDark}
                  opacity="0.54"
                />
                <line x1={len * 0.14} y1={-halfW * 0.58} x2={len * 0.86} y2={-halfW * 0.48} stroke={vLight} strokeWidth="1.45" strokeLinecap="round" opacity="0.74" />
              </>
            )}
            <line x1={len * 0.42} y1={-halfW} x2={len * 0.42} y2={halfW} stroke={vambAcc} strokeWidth="2.1" />
          </g>
        )
      )}

      {/* Tapered Wrist Transition Joint at (len, 0) */}
      <ellipse
        cx={len.toFixed(1)}
        cy="0"
        rx={halfW * 0.72}
        ry={halfW * 0.66}
        fill={vRule.hasHandGuard || useTierReplacement ? vambPrim : skinColor}
        stroke={vRule.hasHandGuard || useTierReplacement ? vInk : palette.skinInk}
        strokeWidth="1.15"
      />
    </g>
  );
};

/**
 * =============================================================================
 * ANATOMICALLY CONSTRUCTED 5-FINGER OPEN ANIME HAND (Rear Unarmed / Stand Pose)
 * Features distinct thumb, four gracefully tapered fingers, and subtle palm cel shadow.
 * =============================================================================
 */
export const Shinobi34OpenHand: React.FC<{
  ctx: Shinobi34VisualCtx;
  isRear?: boolean;
}> = ({ ctx, isRear = false }) => {
  const { isFemale, vambraceStyle, vambPrim, skinGradUrl, palette, silhouetteMode } = ctx;
  const vRule = VAMBRACE_VISUAL_RULES[vambraceStyle];
  const fill = vRule.hasHandGuard ? vambPrim : skinGradUrl;
  const ink = vRule.hasHandGuard ? palette.vambInk : palette.skinInk;
  const sc = isFemale ? 0.92 : 1.05;

  return (
    <g transform={`scale(${sc.toFixed(2)}) ${isRear ? 'scale(1, -1)' : ''}`}>
      {/* Sculpted Palm + Articulated Thumb + Tapered Index/Middle/Ring/Pinky Silhouette */}
      <path
        d="M-3.5 -3.4 L2.6 -4.0 C4.8 -4.0, 7.6 -3.5, 9.8 -2.8 C10.3 -2.5, 10.1 -1.7, 9.2 -1.6 L4.6 -1.5 L10.6 -0.8 C11.1 -0.5, 11.0 0.3, 10.0 0.5 L4.8 0.4 L9.8 1.5 C10.2 1.8, 10.0 2.5, 9.1 2.6 L4.4 2.1 L7.8 3.3 C8.1 3.6, 7.7 4.2, 6.8 4.2 L1.6 3.5 C-1.4 3.4, -3.5 2.4, -4.0 0.6 Z"
        fill={fill}
        stroke={ink}
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Opposing Sculpted Thumb */}
      <path
        d="M-2.2 -3.1 C0.2 -5.4, 3.0 -6.2, 4.8 -5.4 C5.4 -5.0, 5.0 -4.0, 3.8 -3.7 L1.0 -2.8"
        fill={fill}
        stroke={ink}
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Cel-Shaded Palm Crease & Finger Separation Lines */}
      {!silhouetteMode && (
        <>
          <path
            d="M-2.4 0.8 C0.5 1.8, 3.2 2.2, 5.2 2.0 L1.8 3.2 C-1.0 3.1, -2.8 2.2, -3.4 0.8 Z"
            fill={vRule.hasHandGuard ? palette.vambShadow : palette.skinShadow}
            opacity="0.48"
          />
          <path
            d="M3.6 -1.5 L7.8 -1.4 M3.8 0.4 L8.4 0.5 M3.6 2.0 L7.0 2.4"
            stroke={ink}
            strokeWidth="0.65"
            strokeLinecap="round"
            opacity="0.58"
          />
        </>
      )}
    </g>
  );
};

/**
 * =============================================================================
 * LAYER 11: ARTICULATED KNUCKLE-WRAPPED HAND GRIP CAP + RING GEMSTONE
 * Renders OVER weapon hilt with distinct wrapped fingers & thumb knuckle!
 * =============================================================================
 */
export const Shinobi34HandGripCap: React.FC<{
  ctx: Shinobi34VisualCtx;
  ringColor?: string;
}> = ({ ctx, ringColor }) => {
  const { isFemale, vambraceStyle, vambPrim, vambAcc, skinGradUrl, silhouetteMode, palette, goldFiligreeUrl } = ctx;
  const vRule = VAMBRACE_VISUAL_RULES[vambraceStyle];
  const gloveFill = vRule.hasHandGuard ? vambPrim : '#1E2430';
  const fingerFill = vRule.hasHandGuard ? vambPrim : skinGradUrl;
  const fingerInk = vRule.hasHandGuard ? palette.vambInk : palette.skinInk;
  const sc = isFemale ? 0.92 : 1.04;

  return (
    <g transform={`scale(${sc.toFixed(2)})`}>
      {/* Sculpted Back-of-Hand & Fingerless Shinobi Glove Base */}
      <path
        d="M-4.6 -4.0 C0.6 -5.2, 4.4 -3.2, 5.2 -0.6 C5.6 1.8, 4.4 4.8, 1.4 5.2 C-1.6 5.4, -4.4 4.2, -4.8 2.2 Z"
        fill={gloveFill}
        stroke={palette.vambInk}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Four Articulated Wrapped Fingers Gripping Hilt */}
      <path
        d="M0.4 -3.6 C3.4 -3.8, 5.4 -2.8, 5.2 -1.4 C5.6 -0.2, 5.4 1.0, 4.8 1.6 C5.0 2.8, 4.0 4.0, 2.2 4.3 L-0.6 3.8 Z"
        fill={fingerFill}
        stroke={fingerInk}
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Crisp Finger Knuckle Separation Lines */}
      <path
        d="M0.6 -1.5 L4.8 -1.2 M0.6 0.4 L5.0 0.6 M0.4 2.2 L4.2 2.4"
        stroke={fingerInk}
        strokeWidth="0.72"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Wrapped Thumb Clamping Top Edge */}
      <path
        d="M-2.2 -3.8 C0.4 -5.4, 3.6 -5.0, 4.4 -3.3 C3.2 -2.4, 0.4 -2.2, -1.6 -2.6 Z"
        fill={fingerFill}
        stroke={fingerInk}
        strokeWidth="1.0"
        strokeLinejoin="round"
      />
      {/* Back-of-Hand Metal Guard Plate / Gold Trim */}
      {vRule.hasHandGuard && !silhouetteMode && (
        <path d="M-3.5 -2.4 L-3.5 2.6" stroke={vambAcc ?? goldFiligreeUrl} strokeWidth="1.25" strokeLinecap="round" />
      )}
      {ringColor && !silhouetteMode && (
        <g>
          <circle cx="1.6" cy="-0.8" r="4.2" fill={ringColor} opacity="0.34" />
          <circle cx="1.6" cy="-0.8" r="2.0" fill={ringColor} stroke={palette.goldInk} strokeWidth="0.85" />
          <circle cx="1.0" cy="-1.4" r="0.7" fill="#FFFFFF" />
        </g>
      )}
    </g>
  );
};

/**
 * =============================================================================
 * LAYER 3 & 8: ARTICULATED 3/4 THIGH + FULL-REPLACEMENT SHIN/GREAVES
 * =============================================================================
 */
export const Shinobi34Thigh: React.FC<{
  ctx: Shinobi34VisualCtx;
  dx: number;
  dy: number;
  showHolster?: boolean;
  deform?: DeformationMatrixResult;
}> = ({ ctx, dx, dy, showHolster = false, deform }) => {
  const { isFemale, bodyAcc, greavePrim, greaveAcc, palette, skinGradUrl, clothPrimGradUrl, greaveGradUrl } = ctx;
  const { len, deg } = segmentPolar(dx, dy);
  // Sleek 7.2-head elongated slender anime thigh proportions
  const topW = isFemale ? 6.5 : 8.8;
  const kneeW = isFemale ? 4.3 : 6.2;
  const pantsDark = palette.clothShadow;
  const skinDark = palette.skinShadow;
  const clothInk = palette.clothInk;
  const skinInk = palette.skinInk;

  // Anatomical quadriceps/hamstring curve driven by calculateDeformationMatrix
  const c = deformLocalLimbContour(len, topW, kneeW, deform);
  const quadTopY = isFemale ? c.topMidY * 1.07 : c.topMidY * 1.1;
  const quadBotY = isFemale ? c.botMidY * 1.02 : c.botMidY * 1.05;

  return (
    <g transform={`rotate(${deg.toFixed(2)})`}>
      {isFemale ? (
        // 7.2-Head Slender Modern Anime Kunoichi Thigh (Cel-Shaded Skin + Sculpted Gold-Cuffed Thigh-High Stockings)
        <g>
          <circle cx="0" cy="0" r={topW * 0.86} fill="#141A26" stroke={clothInk} strokeWidth="1.25" />
          <path
            d={`M-2 ${-topW} Q${c.midX.toFixed(1)} ${quadTopY.toFixed(2)} ${(len + 2).toFixed(1)} ${-kneeW} L${(len + 2).toFixed(1)} ${kneeW} Q${c.midX.toFixed(1)} ${quadBotY.toFixed(2)} -2 ${topW} Z`}
            fill={skinGradUrl}
            stroke={skinInk}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d={`M0 ${(topW * 0.16).toFixed(1)} L${len.toFixed(1)} ${(kneeW * 0.14).toFixed(1)} L${len.toFixed(1)} ${(kneeW * 0.88).toFixed(1)} Q${c.midX.toFixed(1)} ${(quadBotY * 0.94).toFixed(2)} 0 ${(topW * 0.9).toFixed(1)} Z`}
            fill={skinDark}
            opacity="0.46"
          />
          <path
            d={`M-2 ${-topW} L${(len * 0.28).toFixed(1)} ${-(topW * 0.92)} L${(len * 0.28).toFixed(1)} ${(topW * 0.92)} L-2 ${topW} Z`}
            fill="#141A26"
            stroke={clothInk}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Sculpted V-Notched Thigh-High Stocking Cuff with Gold Filigree Embroidery */}
          <path
            d={`M${(len * 0.62).toFixed(1)} ${-(kneeW * 1.24)} L${(len * 0.69).toFixed(1)} 0 L${(len * 0.62).toFixed(1)} ${(kneeW * 1.24)} L${(len + 2).toFixed(1)} ${kneeW} L${(len + 2).toFixed(1)} ${-kneeW} Z`}
            fill={greaveGradUrl}
            stroke={palette.greaveInk}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d={`M${(len * 0.62).toFixed(1)} ${-(kneeW * 1.22)} L${(len * 0.69).toFixed(1)} 0 L${(len * 0.62).toFixed(1)} ${(kneeW * 1.22)}`}
            fill="none"
            stroke={ctx.goldFiligreeUrl}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <line x1={len * 0.68} y1={-(kneeW * 1.12)} x2={len * 0.68} y2={kneeW * 1.12} stroke={greaveAcc} strokeWidth="1.25" opacity="0.82" />
          {showHolster && (
            <g>
              <line x1={len * 0.52} y1={-(topW * 0.82)} x2={len * 0.52} y2={topW * 0.82} stroke={bodyAcc} strokeWidth="2.2" />
              <rect
                x={len * 0.44}
                y={-(topW * 1.06)}
                width={len * 0.18}
                height={5.2}
                rx="1.6"
                fill="#1E293B"
                stroke={clothInk}
                strokeWidth="1.2"
              />
            </g>
          )}
          {/* Hip-Socket Cast AO + Quadriceps Specular Highlight Strip */}
          {!ctx.silhouetteMode && (
            <>
              <path
                d={`M-1 ${(-topW * 0.9).toFixed(1)} L${(len * 0.24).toFixed(1)} ${(-topW * 0.85).toFixed(1)} L${(len * 0.18).toFixed(1)} ${(topW * 0.85).toFixed(1)} L-1 ${(topW * 0.9).toFixed(1)} Z`}
                fill={palette.clothDeepShadow}
                opacity="0.28"
              />
              <path
                d={`M${(len * 0.34).toFixed(1)} ${(-topW * 0.48).toFixed(1)} Q${(len * 0.54).toFixed(1)} ${(quadTopY * 0.5).toFixed(1)} ${(len * 0.69).toFixed(1)} ${(-kneeW * 0.56).toFixed(1)}`}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.25"
                strokeLinecap="round"
                opacity="0.52"
              />
            </>
          )}
          <circle cx={len.toFixed(1)} cy="0" r={kneeW * 0.9} fill={greavePrim} stroke={palette.greaveInk} strokeWidth="1.2" />
        </g>
      ) : (
        // Male 6-Head Painterly Shinobi Hakama / Athletic Pants Thigh
        <g>
          <circle cx="0" cy="0" r={topW * 0.88} fill={clothPrimGradUrl} stroke={clothInk} strokeWidth="1.45" />
          <path
            d={`M-2 ${-topW} Q${c.midX.toFixed(1)} ${quadTopY.toFixed(2)} ${(len + 2).toFixed(1)} ${-kneeW} L${(len + 2).toFixed(1)} ${kneeW} Q${c.midX.toFixed(1)} ${quadBotY.toFixed(2)} -2 ${topW} Z`}
            fill={clothPrimGradUrl}
            stroke={clothInk}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d={`M0 ${(topW * 0.16).toFixed(1)} L${len.toFixed(1)} ${(kneeW * 0.12).toFixed(1)} L${len.toFixed(1)} ${(kneeW * 0.92).toFixed(1)} Q${c.midX.toFixed(1)} ${(quadBotY * 0.94).toFixed(2)} 0 ${(topW * 0.92).toFixed(1)} Z`}
            fill={pantsDark}
            opacity="0.58"
          />
          {/* Hip-Socket AO, Quad Highlight Ridge & Hakama Drapery Fold Lines */}
          {!ctx.silhouetteMode && (
            <>
              <path
                d={`M-1 ${(-topW * 0.92).toFixed(1)} L${(len * 0.25).toFixed(1)} ${(-topW * 0.84).toFixed(1)} L${(len * 0.18).toFixed(1)} ${(topW * 0.86).toFixed(1)} L-1 ${(topW * 0.92).toFixed(1)} Z`}
                fill={palette.clothDeepShadow}
                opacity="0.30"
              />
              <path
                d={`M${(len * 0.16).toFixed(1)} ${(-topW * 0.58).toFixed(1)} Q${c.midX.toFixed(1)} ${(quadTopY * 0.56).toFixed(1)} ${(len * 0.86).toFixed(1)} ${(-kneeW * 0.52).toFixed(1)}`}
                fill="none"
                stroke={palette.clothHighlight}
                strokeWidth="1.4"
                strokeLinecap="round"
                opacity="0.58"
              />
              <path
                d={`M${(len * 0.22).toFixed(1)} ${(topW * 0.05).toFixed(1)} Q${(len * 0.52).toFixed(1)} ${(topW * 0.28).toFixed(1)} ${(len * 0.8).toFixed(1)} ${(kneeW * 0.04).toFixed(1)}`}
                fill="none"
                stroke={clothInk}
                strokeWidth="0.95"
                strokeLinecap="round"
                opacity="0.38"
              />
            </>
          )}
          {showHolster && (
            <g>
              <rect
                x={len * 0.34}
                y={-(topW * 0.88)}
                width={len * 0.24}
                height={topW * 1.76}
                rx="1.8"
                fill="#F1F5F9"
                stroke={palette.metalInk}
                strokeWidth="1.25"
              />
              <rect
                x={len * 0.37}
                y={-(topW * 1.12)}
                width={len * 0.2}
                height={6.2}
                rx="2"
                fill="#1E293B"
                stroke={clothInk}
                strokeWidth="1.25"
              />
              <line x1={len * 0.42} y1={-topW * 0.8} x2={len * 0.42} y2={topW * 0.8} stroke={bodyAcc} strokeWidth="1.35" />
            </g>
          )}
          <circle cx={len.toFixed(1)} cy="0" r={kneeW * 0.92} fill={pantsDark} stroke={clothInk} strokeWidth="1.25" />
        </g>
      )}
    </g>
  );
};

export const Shinobi34ShinGreave: React.FC<{
  ctx: Shinobi34VisualCtx;
  dx: number;
  dy: number;
  isLead: boolean;
  deform?: DeformationMatrixResult;
}> = ({ ctx, dx, dy, isLead, deform }) => {
  const { uid, isFemale, skinColor, greavesStyle, greavesTier, greavePrim, greaveAcc, greaveAura, rimColor, silhouetteMode, palette, greaveGradUrl } = ctx;
  const { len, deg } = segmentPolar(dx, dy);
  const gRule = GREAVES_VISUAL_RULES[greavesStyle];
  // Sleek 7.2-head elongated slender calf & refined ankle taper
  const topW = isFemale ? 4.3 : 6.1;
  const ankleW = isFemale ? 2.7 : 4.2;
  const gDark = palette.greaveShadow;
  const gLight = palette.greaveHighlight;
  const gInk = palette.greaveInk;

  // Foot orientation stays planted horizontally forward (+X in world)
  const footCounterRot = -deg;
  const useTierReplacement = Boolean(greavesTier);

  // Anatomical calf-muscle contour driven by calculateDeformationMatrix
  const ironTop = topW + (isFemale ? 0.6 : 1.2);
  const ironAnk = ankleW + (isFemale ? 0.5 : 1.1);
  const cIron = deformLocalLimbContour(len - 2, ironTop, ironAnk, deform);
  const shinIronPath = `M-2 ${(-ironTop).toFixed(2)} Q${cIron.midX.toFixed(1)} ${cIron.topMidY.toFixed(2)} ${(len - 2).toFixed(1)} ${(-ironAnk).toFixed(2)} L${(len - 2).toFixed(1)} ${ironAnk.toFixed(2)} Q${cIron.midX.toFixed(1)} ${cIron.botMidY.toFixed(2)} -2 ${ironTop.toFixed(2)} Z`;

  const chakraTop = topW + (isFemale ? 0.5 : 1.0);
  const chakraAnk = ankleW + (isFemale ? 0.5 : 0.9);
  const cChakra = deformLocalLimbContour(len - 2, chakraTop, chakraAnk, deform);
  const shinChakraPath = `M-2 ${(-chakraTop).toFixed(2)} Q${cChakra.midX.toFixed(1)} ${cChakra.topMidY.toFixed(2)} ${(len - 2).toFixed(1)} ${(-chakraAnk).toFixed(2)} L${(len - 2).toFixed(1)} ${chakraAnk.toFixed(2)} Q${cChakra.midX.toFixed(1)} ${cChakra.botMidY.toFixed(2)} -2 ${chakraTop.toFixed(2)} Z`;

  const beastTop = topW + (isFemale ? 0.6 : 1.2);
  const beastAnk = ankleW + (isFemale ? 0.6 : 1.1);
  const cBeast = deformLocalLimbContour(len - 2, beastTop, beastAnk, deform);
  const shinBeastPath = `M-2 ${(-beastTop).toFixed(2)} Q${cBeast.midX.toFixed(1)} ${cBeast.topMidY.toFixed(2)} ${(len - 2).toFixed(1)} ${(-beastAnk).toFixed(2)} L${(len - 2).toFixed(1)} ${beastAnk.toFixed(2)} Q${cBeast.midX.toFixed(1)} ${cBeast.botMidY.toFixed(2)} -2 ${beastTop.toFixed(2)} Z`;

  const cBase = deformLocalLimbContour(len - 3, topW, ankleW, deform);
  const shinBasePath = `M-2 ${(-topW).toFixed(2)} Q${cBase.midX.toFixed(1)} ${cBase.topMidY.toFixed(2)} ${(len - 3).toFixed(1)} ${(-ankleW).toFixed(2)} L${(len - 3).toFixed(1)} ${ankleW.toFixed(2)} Q${cBase.midX.toFixed(1)} ${cBase.botMidY.toFixed(2)} -2 ${topW.toFixed(2)} Z`;

  return (
    <g transform={`rotate(${deg.toFixed(2)})`}>
      {useTierReplacement && greavesTier === 'iron' ? (
        <g>
          <path d={shinIronPath} fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d={shinIronPath} fill={getGearTierPatternUrl('iron', uid)} opacity={getGearTierPatternOpacity('iron') + 0.08} />
              <path d={`M0 ${(topW * 0.14).toFixed(1)} L${(len - 2).toFixed(1)} ${(ankleW * 0.18).toFixed(1)} L${(len - 2).toFixed(1)} ${(ankleW + 0.6).toFixed(1)} Q${cIron.midX.toFixed(1)} ${(cIron.botMidY * 0.95).toFixed(2)} 0 ${(topW + 0.6).toFixed(1)} Z`} fill={gDark} opacity="0.56" />
              <line x1={len * 0.16} y1={-topW * 0.54} x2={len * 0.84} y2={-ankleW * 0.44} stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" opacity="0.88" />
              <line x1={len * 0.4} y1={-topW * 0.94} x2={len * 0.4} y2={topW * 0.9} stroke={ctx.goldFiligreeUrl} strokeWidth="2.1" />
              <line x1={len * 0.7} y1={-ankleW * 1.1} x2={len * 0.7} y2={ankleW * 1.1} stroke={greaveAcc} strokeWidth="1.75" />
            </>
          )}
          <polygon points={`-3,${-topW * 0.95} ${topW * 0.95},${-topW * 0.25} ${topW * 0.55},${topW * 0.88} -3,${topW * 0.72}`} fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="2" cy="0" r="1.4" fill={ctx.goldFiligreeUrl} stroke={palette.goldInk} strokeWidth="0.65" />
        </g>
      ) : useTierReplacement && greavesTier === 'chakra_infused' ? (
        <g>
          <path d={shinChakraPath} fill={greaveGradUrl} stroke={palette.metalInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d={shinChakraPath} fill={getGearTierPatternUrl('chakra_infused', uid)} opacity={getGearTierPatternOpacity('chakra_infused') + 0.12} />
              <path d={`M${len * 0.16} 0 L${len * 0.84} 0`} stroke={greaveAura ?? rimColor} strokeWidth="2.6" strokeLinecap="round" />
              <path d={`M${len * 0.2} 0 L${len * 0.8} 0`} stroke="#FFFFFF" strokeWidth="1.05" strokeLinecap="round" />
              <line x1={len * 0.66} y1={-(ankleW + 1.8)} x2={len * 0.66} y2={ankleW + 1.8} stroke={ctx.goldFiligreeUrl} strokeWidth="1.8" strokeLinecap="round" />
            </>
          )}
          <polygon points={`1,${-topW * 1.12} ${topW * 1.08},0 1,${topW * 0.98} ${-topW * 0.8},0`} fill={greaveAura ?? rimColor} stroke="#FFFFFF" strokeWidth="1.35" strokeLinejoin="round" />
        </g>
      ) : useTierReplacement && greavesTier === 'beast_hide' ? (
        <g>
          <path d={shinBeastPath} fill={greaveGradUrl} stroke={gInk} strokeWidth="1.5" strokeLinejoin="round" />
          {!silhouetteMode && <path d={shinBeastPath} fill={getGearTierPatternUrl('beast_hide', uid)} opacity={getGearTierPatternOpacity('beast_hide') + 0.16} />}
          <path d={`M-4 ${-(topW + 1.8)} L${(len * 0.24).toFixed(1)} ${-(topW + 1.1)} L${(len * 0.16).toFixed(1)} 0 L${(len * 0.24).toFixed(1)} ${(topW + 1.1)} L-4 ${(topW + 1.8)} Z`} fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points={`${len * 0.24},${-topW - 0.6} ${len * 0.56},${-topW - (isFemale ? 5.2 : 7.4)} ${len * 0.64},${-topW * 0.55}`} fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.25" strokeLinejoin="round" />
          <path d={`M${len * 0.36} ${-topW * 0.72} L${len * 0.52} ${topW * 0.68}`} stroke={ctx.goldFiligreeUrl} strokeWidth="1.75" strokeLinecap="round" />
        </g>
      ) : (
        /* Fallback Legacy Greaves Rendering with Painterly Shading, Shinbone Specular & Thin Colored Lineart */
        <g>
          <path
            d={shinBasePath}
            fill={gRule.shinSilhouette === 'shinobi_sandal' ? (isFemale ? greaveGradUrl : '#E2E8F0') : greaveGradUrl}
            stroke={gInk}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {!silhouetteMode && (
            <>
              <path
                d={`M0 ${(topW * 0.14).toFixed(1)} L${(len - 3).toFixed(1)} ${(ankleW * 0.16).toFixed(1)} L${(len - 3).toFixed(1)} ${(ankleW * 0.92).toFixed(1)} Q${cBase.midX.toFixed(1)} ${(cBase.botMidY * 0.95).toFixed(2)} 0 ${(topW * 0.94).toFixed(1)} Z`}
                fill={gRule.shinSilhouette === 'shinobi_sandal' ? (isFemale ? '#0F172A' : '#94A3B8') : gDark}
                opacity="0.54"
              />
              {/* Under-Knee AO & Shinbone Specular Highlight */}
              <path
                d={`M-1 ${(-topW * 0.88).toFixed(1)} L${(len * 0.18).toFixed(1)} ${(-topW * 0.8).toFixed(1)} L${(len * 0.14).toFixed(1)} ${(topW * 0.84).toFixed(1)} L-1 ${(topW * 0.88).toFixed(1)} Z`}
                fill={palette.clothDeepShadow}
                opacity="0.28"
              />
              <line
                x1={len * 0.16}
                y1={-topW * 0.54}
                x2={len * 0.82}
                y2={-ankleW * 0.44}
                stroke={gRule.shinSilhouette === 'shinobi_sandal' ? '#FFFFFF' : gLight}
                strokeWidth="1.35"
                strokeLinecap="round"
                opacity={gRule.shinSilhouette === 'shinobi_sandal' ? 0.55 : 0.76}
              />
              <path
                d={`M${len * 0.58} ${-ankleW * 1.05} L${len * 0.68} ${ankleW * 1.05} M${len * 0.76} ${-ankleW * 0.95} L${len * 0.84} ${ankleW * 0.95}`}
                stroke={gInk}
                strokeWidth="0.9"
                opacity="0.5"
              />
            </>
          )}
          <line x1={len * 0.38} y1={-topW * 0.85} x2={len * 0.38} y2={topW * 0.85} stroke={greaveAcc} strokeWidth="1.95" />
        </g>
      )}

      {/* Planted 3/4 Shinobi Foot: Grounded Tier War-Boot (Female Agile Heel vs Male Broad Sabaton) */}
      <g transform={`translate(${len.toFixed(1)}, 0) rotate(${footCounterRot.toFixed(2)})`}>
        {isFemale ? (
          <g>
            <path d={isLead ? 'M-7 -5 L4 -5 L15 2 L14 6.5 L2 6.5 L-2 4.5 L-4 7 L-8 7 Z' : 'M-7 -5 L4 -5 L13 2 L12 6.5 L1 6.5 L-2 4.5 L-4 7 L-8 7 Z'} fill={!useTierReplacement && gRule.shinSilhouette === 'shinobi_sandal' ? '#1E2430' : greaveGradUrl} stroke={gInk} strokeWidth="1.45" strokeLinejoin="round" />
            {greavesTier === 'iron' && <path d="M5 -3.5 L14.5 2 L13.5 6 L4 6 Z" fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.15" opacity="0.92" />}
            {greavesTier === 'chakra_infused' && (
              <>
                <path d="M3 -1.5 L13 2" stroke={greaveAura ?? rimColor} strokeWidth="2.2" strokeLinecap="round" />
                <polygon points="-7,2 -13,0 -7,5.5" fill={greaveAura ?? rimColor} stroke="#FFFFFF" strokeWidth="0.9" />
              </>
            )}
            {(greavesTier === 'beast_hide' || gRule.shinSilhouette === 'dragon_claw') && (
              <polygon points="12,1.5 19.5,4.2 13,6.6" fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.2" strokeLinejoin="round" />
            )}
            {greavesTier !== 'chakra_infused' && <path d="M3 -1.5 L13 2" stroke={ctx.goldFiligreeUrl} strokeWidth="1.75" strokeLinecap="round" />}
          </g>
        ) : !useTierReplacement && gRule.shinSilhouette === 'shinobi_sandal' ? (
          <g>
            <path d={isLead ? 'M-9 -5 L7 -5 L19 2 L19 7.5 L-11 7.5 Z' : 'M-10 -5 L7 -5 L17 2 L17 7.5 L-11 7.5 Z'} fill="#1E293B" stroke={gInk} strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M10 1 L18 2 L18 6.5 L9 6.5 Z" fill={skinColor} stroke={palette.skinInk} strokeWidth="1.2" />
            <line x1="-10" y1="7" x2="19" y2="7" stroke="#0F172A" strokeWidth="2.1" />
          </g>
        ) : (
          <g>
            <path d={isLead ? 'M-10 -6.5 L7 -6.5 L21 1 L20 7.5 L-12 7.5 Z' : 'M-10 -6.5 L7 -6.5 L18 1 L18 7.5 L-12 7.5 Z'} fill={greaveGradUrl} stroke={palette.metalInk} strokeWidth="1.5" strokeLinejoin="round" />
            {greavesTier === 'iron' && <path d="M7 -5 L20.5 1 L19.5 7 L7 7 Z" fill={ctx.forgedSteelUrl} stroke={palette.metalInk} strokeWidth="1.2" opacity="0.92" />}
            {greavesTier === 'chakra_infused' && (
              <>
                <path d="M4 -2 L18 2" stroke={greaveAura ?? rimColor} strokeWidth="2.5" strokeLinecap="round" />
                <polygon points="-10,1 -17,-1 -11,6" fill={greaveAura ?? rimColor} stroke="#FFFFFF" strokeWidth="1.0" />
              </>
            )}
            {(greavesTier === 'beast_hide' || gRule.shinSilhouette === 'dragon_claw') && (
              <polygon points="17,1 25.5,4.2 18,7.5" fill="#FEF3C7" stroke={palette.goldInk} strokeWidth="1.25" strokeLinejoin="round" />
            )}
            {greavesTier !== 'chakra_infused' && <path d="M5 -2 L18 2" stroke={ctx.goldFiligreeUrl} strokeWidth="2.1" strokeLinecap="round" />}
            {!silhouetteMode && <path d="M6 -4.4 L17 0.2" fill="none" stroke="#FFFFFF" strokeWidth="1.15" strokeLinecap="round" opacity="0.52" />}
          </g>
        )}
      </g>
    </g>
  );
};

/**
 * =============================================================================
 * LAYER 10 (and LAYER 4 Offhand): RULE-DRIVEN 3/4 WEAPONS
 * Uses WEAPON_GRIP_RULES for exact gripOffset, restAngleDeg, bladeScale & dualOffhand.
 * =============================================================================
 */
export const Shinobi34Weapon: React.FC<{
  ctx: Shinobi34VisualCtx;
  weaponRot: number;
  isOffhand?: boolean;
}> = ({ ctx, weaponRot, isOffhand = false }) => {
  const {
    weaponStyle,
    weaponPrim,
    weaponAcc,
    bodyAcc,
    chakraGradUrl,
    forgedSteelUrl,
    goldFiligreeUrl,
    lacquerSheenUrl,
    clothWave,
    canAnimateVfx,
    palette,
    silhouetteMode,
    isDead,
  } = ctx;
  const rule = WEAPON_GRIP_RULES[weaponStyle];

  if (isOffhand && !rule.dualOffhand) return null;

  const ox = isOffhand ? (rule.offhandOffsetX ?? 0) : rule.gripOffsetX;
  const oy = isOffhand ? (rule.offhandOffsetY ?? 0) : rule.gripOffsetY;
  const baseAngle = isOffhand ? (rule.offhandAngleDeg ?? -140) : rule.restAngleDeg;
  const rot = baseAngle + weaponRot * (isOffhand ? -0.35 : 0.65);

  const mInk = palette.metalInk;
  const gInk = palette.goldInk;
  const cInk = palette.clothInk;
  const showVfx = !isDead && !silhouetteMode;
  const auraCls = canAnimateVfx ? 'anim-blade-aura-pulse' : undefined;
  const sheenCls = canAnimateVfx ? 'anim-blade-sheen' : undefined;
  const tasselSwing = Math.max(-24, Math.min(24, clothWave.w2 * 0.56 + clothWave.w3 * 0.44));

  const renderBlade = () => {
    switch (weaponStyle) {
      case 'kunai': {
        const bladeFill = weaponPrim ?? forgedSteelUrl;
        const bladeDark = shiftHexColor(weaponPrim ?? '#94A3B8', -42);
        const wrap = weaponAcc ?? '#B91C1C';
        return (
          <g>
            {showVfx && ctx.weaponAura && (
              <ellipse cx="22" cy="0" rx="23" ry="9.5" fill={chakraGradUrl} className={auraCls} />
            )}
            {/* Physics-Driven Flowing Crimson Ring Tassel */}
            <g transform={`rotate(${tasselSwing.toFixed(1)} -17 0)`}>
              <path
                d="M-17 0 C-23 -4.2, -29 -2.2, -33.5 3.2 C-27 4.4, -22 3.2, -17 1.2 Z"
                fill={wrap}
                stroke={cInk}
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <path d="M-19 0.4 C-24 1.6, -28 2.4, -31.5 2.8" fill="none" stroke={goldFiligreeUrl} strokeWidth="0.85" opacity="0.78" />
            </g>
            {/* Forged Pommel Ring */}
            <circle cx="-13" cy="0" r="4.5" fill="none" stroke={forgedSteelUrl} strokeWidth="2.5" />
            <circle cx="-13" cy="0" r="4.5" fill="none" stroke={mInk} strokeWidth="1.05" />
            {/* Silk-Wrapped Grip with Gold End Caps */}
            <rect x="-9" y="-2.7" width="13.5" height="5.4" rx="1.4" fill={wrap} stroke={cInk} strokeWidth="1.35" />
            <path d="M-6.5 -2.5 L-4 2.5 M-2.2 -2.5 L0.3 2.5 M2 -2.5 L3.8 1.5" stroke={gInk} strokeWidth="1.05" opacity="0.68" />
            <rect x="2.8" y="-3.3" width="2.2" height="6.6" rx="0.6" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="0.95" />
            {/* Forged Diamond Tamahagane Blade + Mirror Edge + Sheen */}
            <polygon
              points="4.5,-3.2 16,-7.8 39.5,0 16,7.8 4.5,3.2"
              fill={bladeFill}
              stroke={mInk}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <polygon points="4.5,0 16,0 38.5,0 16,7.2 4.5,3.0" fill={bladeDark} opacity="0.46" />
            <polygon points="6.2,-2.2 16,-6.0 36,0 16,0" fill="#FFFFFF" opacity="0.72" />
            <line x1="6" y1="0" x2="35" y2="0" stroke={mInk} strokeWidth="0.95" opacity="0.52" />
            {showVfx && (
              <polygon
                points="14,-5.4 22,-3.8 19,2.8 11,1.4"
                fill="#FFFFFF"
                opacity="0.62"
                className={sheenCls}
              />
            )}
          </g>
        );
      }
      case 'katana': {
        const bladeFill = weaponPrim ?? forgedSteelUrl;
        const bladeDark = shiftHexColor(weaponPrim ?? '#94A3B8', -42);
        const guardFill = weaponAcc ?? goldFiligreeUrl;
        return (
          <g>
            {showVfx && (
              <>
                <ellipse cx="48" cy="-0.5" rx="43" ry="11.5" fill={chakraGradUrl} className={auraCls} />
                <path
                  d="M14 -4.5 Q50 -8.2 88 -2.8 Q50 5.4 14 4.2 Z"
                  fill="none"
                  stroke={ctx.weaponAura ?? ctx.rimColor}
                  strokeWidth="1.2"
                  opacity="0.45"
                  className={auraCls}
                />
              </>
            )}
            {/* Gold Kashira Pommel + Diamond Tsuka-Ito Silk Grip */}
            <rect x="-19.5" y="-3.2" width="3.8" height="6.4" rx="1.2" fill={guardFill} stroke={gInk} strokeWidth="1.15" />
            <rect x="-16" y="-2.9" width="20" height="5.8" rx="1.2" fill="#0F172A" stroke={mInk} strokeWidth="1.35" />
            <path
              d="M-14 -2.5 L-10 2.5 M-10 -2.5 L-14 2.5 M-7 -2.5 L-3 2.5 M-3 -2.5 L-7 2.5 M0 -2.5 L3.2 2.2"
              stroke={guardFill}
              strokeWidth="1.15"
            />
            {/* Ornate Filigree Tsuba Guard + Etched Gold Habaki Collar */}
            <rect x="3.4" y="-8.6" width="4.8" height="17.2" rx="2.0" fill={guardFill} stroke={gInk} strokeWidth="1.3" />
            <circle cx="5.8" cy="-5.2" r="1.15" fill="#1E293B" opacity="0.65" />
            <circle cx="5.8" cy="5.2" r="1.15" fill="#1E293B" opacity="0.65" />
            <rect x="8.2" y="-3.8" width="4.4" height="7.6" rx="0.8" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="1.1" />
            {/* Forged Curved Nichirin / Katana Blade with Shinogi Ridge & Wavy Hamon */}
            <path
              d="M12 -3.6 Q48 -6.8 87 -2.4 L74.5 3.8 Q42 2.4 12 3.4 Z"
              fill={bladeFill}
              stroke={mInk}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path d="M12 -3.4 Q48 -6.4 83 -2.4 L78 -0.8 Q46 -3.8 12 -1.2 Z" fill={bladeDark} opacity="0.46" />
            <path d="M13 -1.2 Q47 -3.4 81 -1.6 L73.5 2.3 Q44 1.0 13 2.2 Z" fill="#FFFFFF" opacity="0.78" />
            {/* Wavy Tempered Hamon Pattern */}
            <path
              d="M15 0.6 Q21 -0.8 27 0.8 T39 0.5 T51 0.8 T63 0.4 T74 0.5"
              fill="none"
              stroke={weaponAcc ?? '#FEF3C7'}
              strokeWidth="1.1"
              opacity="0.72"
            />
            <path d="M13 -1.1 Q47 -3.4 82 -1.9" fill="none" stroke={mInk} strokeWidth="0.7" opacity="0.42" />
            {showVfx && (
              <polygon
                points="28,-5.2 44,-5.4 39,2.8 23,2.6"
                fill="#FFFFFF"
                opacity="0.66"
                className={sheenCls}
              />
            )}
          </g>
        );
      }
      case 'belati_ganda': {
        const bladeFill = weaponPrim ?? forgedSteelUrl;
        const bladeDark = shiftHexColor(weaponPrim ?? '#94A3B8', -46);
        const guardFill = weaponAcc ?? goldFiligreeUrl;
        return (
          <g>
            {showVfx && (
              <ellipse cx="27" cy="-1.5" rx="28" ry="10" fill={chakraGradUrl} className={auraCls} />
            )}
            <circle cx="-14" cy="0" r="3.4" fill="none" stroke={guardFill} strokeWidth="2.0" />
            <rect x="-11.5" y="-2.6" width="17.5" height="5.2" rx="1.2" fill="#0F172A" stroke={mInk} strokeWidth="1.3" />
            <path d="M-8.5 -2.3 L-5.5 2.3 M-3 -2.3 L0 2.3 M2 -2.3 L4.5 2.3" stroke={guardFill} strokeWidth="1.15" />
            {/* Angled Filigree Shinobi Guard */}
            <polygon points="5.5,-7.2 10.6,-5 10.6,5 5.5,7.2" fill={guardFill} stroke={gInk} strokeWidth="1.25" strokeLinejoin="round" />
            {/* Forged Twin-Tanto / Wakizashi Blade */}
            <path
              d="M10.5 -3.6 L40.5 -6.3 L52.5 -0.8 L39.5 4.5 L10.5 3.2 Z"
              fill={bladeFill}
              stroke={mInk}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path d="M11 0 L48.5 -0.8 L39.5 4.0 L11 2.8 Z" fill={bladeDark} opacity="0.46" />
            <path d="M13 -2.2 L38 -4.5 L47.5 -1 L36 -0.2 L13 -0.6 Z" fill="#FFFFFF" opacity="0.78" />
            <path d="M14 0.8 Q22 -0.3 30 0.9 T44 0.1" fill="none" stroke={guardFill} strokeWidth="1.05" opacity="0.72" />
            {showVfx && (
              <polygon
                points="20,-4.5 31,-5.0 27,3.0 16,2.5"
                fill="#FFFFFF"
                opacity="0.62"
                className={sheenCls}
              />
            )}
          </g>
        );
      }
      case 'kipas_raksasa': {
        const fanFill = weaponPrim ?? forgedSteelUrl;
        const fanDark = shiftHexColor(weaponPrim ?? '#94A3B8', -38);
        const trim = weaponAcc ?? bodyAcc;
        return (
          <g>
            {showVfx && (
              <circle cx="32" cy="0" r="35" fill={chakraGradUrl} className={auraCls} />
            )}
            {/* Physics-Driven War-Fan Ring Tassel */}
            <g transform={`rotate(${tasselSwing.toFixed(1)} -23 0)`}>
              <path
                d="M-24 0 C-30 -5, -35.5 -2.2, -39 4.2 C-32.5 4.5, -27 3.2, -23 1 Z"
                fill={trim}
                stroke={cInk}
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
            </g>
            <circle cx="-21" cy="0" r="3.6" fill="none" stroke={goldFiligreeUrl} strokeWidth="2.0" />
            <rect x="-18" y="-3.2" width="32" height="6.4" rx="1.6" fill={lacquerSheenUrl} stroke={mInk} strokeWidth="1.4" />
            <path d="M-12 -3 L-9 3 M-4 -3 L-1 3 M4 -3 L7 3" stroke={goldFiligreeUrl} strokeWidth="1.25" />
            {/* Iconic Giant Shinobi War-Fan (Tessen / Gunbai) */}
            <g transform="translate(12, 0)">
              <path
                d="M0 0 L20 -30 C36 -28, 48 -14, 48 0 C48 14, 36 28, 20 30 Z"
                fill={fanFill}
                stroke={mInk}
                strokeWidth="1.55"
                strokeLinejoin="round"
              />
              {/* Inner Gold-Traced Fan Rim & Shadow Fold */}
              <path d="M18 -27 C33 -25, 44 -12, 44 0 C44 12, 33 25, 18 27" fill="none" stroke={trim} strokeWidth="3.0" />
              <path d="M19 -25.5 C32 -23.5, 42 -11, 42 0 C42 11, 32 23.5, 19 25.5" fill="none" stroke={goldFiligreeUrl} strokeWidth="1.05" opacity="0.82" />
              <path d="M0 0 L20 30 C35 28, 47 14, 47 0 Z" fill={fanDark} opacity="0.34" />
              {/* Forged Iron Ribbing Lines */}
              <line x1="2" y1="0" x2="36" y2="-19" stroke={mInk} strokeWidth="1.15" opacity="0.58" />
              <line x1="2" y1="0" x2="45" y2="0" stroke={mInk} strokeWidth="1.15" opacity="0.58" />
              <line x1="2" y1="0" x2="36" y2="19" stroke={mInk} strokeWidth="1.15" opacity="0.58" />
              {/* Three Swirling Tomoe Wind Crests */}
              <circle cx="24" cy="-12" r="4.2" fill={trim} stroke={gInk} strokeWidth="1.15" />
              <circle cx="32" cy="0" r="4.8" fill={trim} stroke={gInk} strokeWidth="1.15" />
              <circle cx="24" cy="12" r="4.2" fill={trim} stroke={gInk} strokeWidth="1.15" />
              {/* Ornate Pivot Boss */}
              <circle cx="4" cy="0" r="5" fill={lacquerSheenUrl} stroke={gInk} strokeWidth="1.35" />
              <circle cx="4" cy="0" r="2.2" fill={goldFiligreeUrl} />
              {showVfx && (
                <polygon
                  points="14,-18 28,-22 22,18 8,14"
                  fill="#FFFFFF"
                  opacity="0.42"
                  className={sheenCls}
                />
              )}
            </g>
          </g>
        );
      }
      case 'sabit_gelap': {
        const bladeFill = weaponPrim ?? '#DC2626';
        const bladeDark = shiftHexColor(bladeFill, -44);
        const accent = weaponAcc ?? goldFiligreeUrl;
        return (
          <g>
            {showVfx && (
              <ellipse cx="34" cy="-16" rx="34" ry="16" fill={chakraGradUrl} className={auraCls} />
            )}
            {/* Physics-Driven Dangling Kusari Chain Links */}
            <g transform={`rotate(${(tasselSwing * 0.72).toFixed(1)} -18 3)`}>
              <path
                d="M-18 3 C-22 12, -16 18, -10 14"
                fill="none"
                stroke={forgedSteelUrl}
                strokeWidth="2.1"
                strokeDasharray="3 2"
              />
            </g>
            {/* Lacquered Ebony Pole + Gold Collar */}
            <rect x="-22" y="-3.0" width="72" height="6.0" rx="1.8" fill={lacquerSheenUrl} stroke={mInk} strokeWidth="1.45" />
            <rect x="34" y="-4.5" width="13" height="9" rx="2" fill={accent} stroke={gInk} strokeWidth="1.3" />
            {/* Triple-Tier Serrated Blood Scythe Blade */}
            <path
              d="M46 -2.5 C64 -34, 24 -50, 2 -27 C18 -29, 26 -24, 30 -18 L24 -16 C33 -14, 38 -8, 39 0 Z"
              fill={bladeFill}
              stroke={mInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M44 -4 C57 -27, 28 -40, 10 -25 C25 -25, 34 -18, 38 -3 Z" fill={bladeDark} opacity="0.42" />
            <path
              d="M43 -5 C57 -28, 28 -43, 8 -27"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.55"
              opacity="0.82"
              strokeLinecap="round"
            />
            <circle cx="41" cy="0" r="2.4" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="1.0" />
            {showVfx && (
              <path
                d="M40 -8 C48 -22, 34 -33, 20 -30"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                opacity="0.62"
                strokeLinecap="round"
                className={sheenCls}
              />
            )}
          </g>
        );
      }
      case 'pedang_api': {
        const bladeFill = weaponPrim ?? '#F97316';
        const bladeDark = shiftHexColor(bladeFill, -36);
        const core = weaponAcc ?? '#FEF08A';
        return (
          <g>
            {showVfx && (
              <ellipse cx="48" cy="0" rx="45" ry="15" fill={chakraGradUrl} className={auraCls} />
            )}
            {/* Gold-Filigree Pommel & Lacquer Grip */}
            <circle cx="-17" cy="0" r="3.8" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="1.25" />
            <rect x="-15" y="-3.0" width="19" height="6.0" rx="1.2" fill="#451A03" stroke={gInk} strokeWidth="1.35" />
            <path d="M-12 -2.6 L-9 2.6 M-6 -2.6 L-3 2.6 M0 -2.6 L2.6 2.6" stroke={goldFiligreeUrl} strokeWidth="1.05" opacity="0.8" />
            {/* Flame-Winged Gold Crossguard */}
            <path
              d="M3 -11.5 L11 -6 L11 6 L3 11.5 L7 0 Z"
              fill={goldFiligreeUrl}
              stroke={gInk}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            {/* Molten Broad Greatsword Blade */}
            <path
              d="M9 -5.4 L28 -6.6 L36 -4.6 L68 -6.4 L88.5 0 L68 6.4 L36 4.6 L28 6.6 L9 5.4 Z"
              fill={bladeFill}
              stroke={mInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M10 0 L86 0 L68 5.8 L9 4.8 Z" fill={bladeDark} opacity="0.42" />
            {/* Glowing Magma Core & Pulsing Flame Tongues */}
            <path d="M15 -2.2 L64 -2.2 L76 0 L64 2.2 L15 2.2 Z" fill={core} />
            <path d="M22 -0.8 L62 -0.8 L69 0 L62 0.8 L22 0.8 Z" fill="#FFFFFF" opacity="0.9" />
            {showVfx && (
              <>
                <path
                  d="M26 -6 Q34 -13.5 42 -6 M50 -6 Q58 -12.5 66 -5 M40 6 Q48 12.5 56 5"
                  fill="none"
                  stroke={core}
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  opacity="0.88"
                  className={auraCls}
                />
                <polygon
                  points="32,-5.6 48,-5.6 43,5.4 27,5.4"
                  fill="#FFFFFF"
                  opacity="0.56"
                  className={sheenCls}
                />
              </>
            )}
          </g>
        );
      }
      case 'pedang_petir': {
        const bladeFill = weaponPrim ?? '#38BDF8';
        const guardFill = weaponAcc ?? goldFiligreeUrl;
        return (
          <g>
            {showVfx && (
              <ellipse cx="48" cy="0" rx="45" ry="15" fill={chakraGradUrl} className={auraCls} />
            )}
            <circle cx="-17" cy="0" r="3.6" fill={guardFill} stroke={gInk} strokeWidth="1.2" />
            <rect x="-15" y="-2.9" width="19" height="5.8" rx="1.2" fill="#1E3A8A" stroke={mInk} strokeWidth="1.35" />
            {/* Twin-Prong Raijin Gold Guard */}
            <path
              d="M3 -10.8 L12 -5.5 L9 0 L12 5.5 L3 10.8 L6 0 Z"
              fill={guardFill}
              stroke={gInk}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            {/* Jagged Thunder-Forged Blade */}
            <path
              d="M9 -3.6 L30 -8.2 L26 -1.4 L50 -7.0 L45 0 L86.5 -2.6 L58 6.8 L61 1.2 L33 6.8 L37 1.2 L9 3.6 Z"
              fill={bladeFill}
              stroke={mInk}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            {/* White-Hot Plasma Core + Crackling Arcs */}
            <path
              d="M13 -0.6 L32 -3 L46 -1 L78 -1.8"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              opacity="0.94"
              strokeLinecap="round"
            />
            {showVfx && (
              <>
                <path
                  d="M22 -7 L34 -12.5 L40 -7 M46 6 L56 11.5 L66 5"
                  fill="none"
                  stroke="#FEF08A"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={auraCls}
                />
                <polygon
                  points="32,-5.2 46,-5.8 41,4.8 27,4.8"
                  fill="#FFFFFF"
                  opacity="0.62"
                  className={sheenCls}
                />
              </>
            )}
          </g>
        );
      }
      case 'tombak_naga': {
        const tipFill = weaponPrim ?? goldFiligreeUrl;
        const tipDark = shiftHexColor(weaponPrim ?? '#D97706', -42);
        const shaft = weaponAcc ?? '#7F1D1D';
        return (
          <g>
            {showVfx && (
              <ellipse cx="68" cy="0" rx="34" ry="14" fill={chakraGradUrl} className={auraCls} />
            )}
            {/* Gold-Banded Lacquer Dragon Pole Shaft */}
            <rect x="-36" y="-2.9" width="90" height="5.8" rx="1.6" fill={shaft} stroke={mInk} strokeWidth="1.45" />
            <rect x="-26" y="-3.4" width="4.6" height="6.8" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="0.95" />
            <rect x="14" y="-3.4" width="4.6" height="6.8" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="0.95" />
            {/* Physics-Driven Flowing Crimson War Tassel */}
            <g transform={`rotate(${(tasselSwing * 0.78).toFixed(1)} 50 0)`}>
              <path
                d="M51 3 C46 13.5, 38 17.5, 29.5 16.5 C36.5 11.2, 42 7.2, 47 3 Z"
                fill="#DC2626"
                stroke={cInk}
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
              <path
                d="M51 -3 C46 -11.5, 40 -14.5, 33.5 -13.5 C40 -9, 44 -6, 48 -3 Z"
                fill="#EF4444"
                stroke={cInk}
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
            </g>
            {/* Golden Dragon-Jaw Collar & Crescent Side Wings */}
            <path
              d="M47 -9.8 L57 -4.6 L57 4.6 L47 9.8 L52 0 Z"
              fill={goldFiligreeUrl}
              stroke={gInk}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            {/* Imperial Forged Dragon Spearhead */}
            <polygon
              points="54,-9.5 93,0 54,9.5 61,0"
              fill={tipFill}
              stroke={mInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <polygon points="54,0 91.5,0 54,9.2 61,0" fill={tipDark} opacity="0.45" />
            <polygon points="55,-8.4 89,0 61,0" fill="#FEF9C3" opacity="0.78" />
            {showVfx && (
              <polygon
                points="62,-6.2 76,-3.4 72,3.4 58,1.8"
                fill="#FFFFFF"
                opacity="0.62"
                className={sheenCls}
              />
            )}
          </g>
        );
      }
    }
  };

  const renderWeaponTierOverlay = () => {
    if (!ctx.weaponTier || silhouetteMode) return null;
    const wGlow = ctx.weaponAura ?? ctx.rimColor;
    if (ctx.weaponTier === 'iron') {
      return (
        <g pointerEvents="none">
          {/* Forged Tamahagane Fuller Groove + Gold-Rimmed Crossguard Rivets */}
          <line x1="14" y1="0" x2="43" y2="-1" stroke="#F8FAFC" strokeWidth="1.45" strokeLinecap="round" opacity="0.82" />
          <line x1="14" y1="1.5" x2="40" y2="0.7" stroke={mInk} strokeWidth="0.9" opacity="0.52" />
          <circle cx="6" cy="-4.6" r="1.25" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="0.65" />
          <circle cx="6" cy="4.6" r="1.25" fill={goldFiligreeUrl} stroke={gInk} strokeWidth="0.65" />
        </g>
      );
    }
    if (ctx.weaponTier === 'chakra_infused') {
      return (
        <g pointerEvents="none">
          {/* Layered Pulsing Chakra Blade Core + Orbital Rune Sparks */}
          {showVfx && (
            <ellipse cx="38" cy="0" rx="32" ry="9.5" fill={wGlow} opacity="0.24" className={auraCls} />
          )}
          <path d="M12 0 L50 -1.2" stroke={wGlow} strokeWidth="2.8" strokeLinecap="round" opacity="0.9" />
          <path d="M15 0 L47 -1.0" stroke="#FFFFFF" strokeWidth="1.15" strokeLinecap="round" />
          <polygon points="24,-8.6 27,-5.6 24,-2.6 21,-5.6" fill="#FFFFFF" stroke={wGlow} strokeWidth="0.9" className={auraCls} />
          <polygon points="44,4.5 46.8,7.2 44,9.9 41.2,7.2" fill="#FFFFFF" stroke={wGlow} strokeWidth="0.9" className={auraCls} />
        </g>
      );
    }
    // beast_hide: Serrated dorsal monster fangs + fur-wrapped bone pommel
    return (
      <g pointerEvents="none">
        <polygon points="16,-3.8 21,-9.2 25,-4.0" fill="#FEF3C7" stroke={gInk} strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="29,-4.2 35,-9.6 38,-4.2" fill="#FEF3C7" stroke={gInk} strokeWidth="1.1" strokeLinejoin="round" />
        <polygon points="42,-4.0 48,-8.4 50,-3.6" fill="#FEF3C7" stroke={gInk} strokeWidth="1.05" strokeLinejoin="round" />
        <path
          d="M-16 -3.8 L-10 -5.2 L-12 0 L-10 5.2 L-16 3.8 Z"
          fill="#FEF3C7"
          stroke={gInk}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  return (
    <g transform={`translate(${ox}, ${oy}) rotate(${rot.toFixed(2)}) scale(${rule.bladeScale})`}>
      {renderBlade()}
      {renderWeaponTierOverlay()}
    </g>
  );
};

/**
 * =============================================================================
 * 12-JOINT ARTICULATED 3/4 FK SOLVER FOR RIG DEBUG OVERLAY
 * Computes exact world positions & rotation angles of every 3/4 Shinobi joint
 * so RigDebugSvgOverlay locks 1-to-1 onto the live articulated character.
 * =============================================================================
 */
function rotateVec(x: number, y: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c];
}

export function buildShinobi34DebugSkeleton(
  pivots: PivotMap,
  pose: RigPose,
  calibrations?: Record<string, BoneCalibrationOverride>
): { blueprint: ModularRigBlueprint; solvedBones: SolvedBoneTransform[] } {
  const cal = (id: string) => calibrations?.[id];

  const hipX = pivots.hip[0] + pose.hipX + (cal('torso')?.socketX ?? 0);
  const hipY = pivots.hip[1] + pose.hipY + (cal('torso')?.socketY ?? 0);

  // Spine root inside hip
  const [spDx, spDy] = [pivots.spine[0] - pivots.hip[0], pivots.spine[1] - pivots.hip[1]];
  const spineX = hipX + spDx;
  const spineY = hipY + spDy;
  const torsoAngle = pose.torsoRot + (cal('torso')?.restAngle ?? 0);

  // Helper to transform point in spine local space -> world space
  const fromSpine = (px: number, py: number): [number, number] => {
    const lx = (px - pivots.spine[0]) * pose.torsoScaleX;
    const ly = (py - pivots.spine[1]) * pose.torsoScaleY;
    const [rx, ry] = rotateVec(lx, ly, torsoAngle);
    return [spineX + rx, spineY + ry];
  };

  const [neckX, neckY] = fromSpine(
    pivots.neck[0] + (cal('head')?.socketX ?? 0),
    pivots.neck[1] + (cal('head')?.socketY ?? 0)
  );
  const headWorldAngle = torsoAngle + pose.headRot + (cal('head')?.restAngle ?? 0);

  // Lead Arm (farShoulder -> farElbow -> farHand)
  const [lShX, lShY] = fromSpine(
    pivots.farShoulder[0] + (cal('armNear')?.socketX ?? 0),
    pivots.farShoulder[1] + (cal('armNear')?.socketY ?? 0)
  );
  const lUpperAngle = torsoAngle + pose.farUpperArmRot + (cal('armNear')?.restAngle ?? 0);
  const [lElDx, lElDy] = rotateVec(
    pivots.farElbow[0] - pivots.farShoulder[0],
    pivots.farElbow[1] - pivots.farShoulder[1],
    lUpperAngle
  );
  const lElX = lShX + lElDx;
  const lElY = lShY + lElDy;
  const lLowerAngle = lUpperAngle + pose.farLowerArmRot;
  const [lHaDx, lHaDy] = rotateVec(
    pivots.farHand[0] - pivots.farElbow[0],
    pivots.farHand[1] - pivots.farElbow[1],
    lLowerAngle
  );
  const lHaX = lElX + lHaDx;
  const lHaY = lElY + lHaDy;

  // Rear Arm (nearShoulder -> nearElbow -> nearHand)
  const [rShX, rShY] = fromSpine(
    pivots.nearShoulder[0] + (cal('armFar')?.socketX ?? 0),
    pivots.nearShoulder[1] + (cal('armFar')?.socketY ?? 0)
  );
  const rUpperAngle = torsoAngle + pose.nearUpperArmRot + (cal('armFar')?.restAngle ?? 0);
  const [rElDx, rElDy] = rotateVec(
    pivots.nearElbow[0] - pivots.nearShoulder[0],
    pivots.nearElbow[1] - pivots.nearShoulder[1],
    rUpperAngle
  );
  const rElX = rShX + rElDx;
  const rElY = rShY + rElDy;
  const rLowerAngle = rUpperAngle + pose.nearLowerArmRot;
  const [rHaDx, rHaDy] = rotateVec(
    pivots.nearHand[0] - pivots.nearElbow[0],
    pivots.nearHand[1] - pivots.nearElbow[1],
    rLowerAngle
  );
  const rHaX = rElX + rHaDx;
  const rHaY = rElY + rHaDy;

  // Lead Leg (nearHip -> nearKnee -> leadFoot)
  const lHipX = pivots.nearHip[0] + pose.hipX + (cal('legRight')?.socketX ?? 0);
  const lHipY = pivots.nearHip[1] + pose.hipY + (cal('legRight')?.socketY ?? 0);
  const lLegAngle = pose.nearLegRot + (cal('legRight')?.restAngle ?? 0);
  const [lKnDx, lKnDy] = rotateVec(
    pivots.nearKnee[0] - pivots.nearHip[0],
    pivots.nearKnee[1] - pivots.nearHip[1],
    lLegAngle
  );
  const lKnX = lHipX + lKnDx;
  const lKnY = lHipY + lKnDy;
  const lShinAngle = lLegAngle + pose.nearShinRot;
  const [lFtDx, lFtDy] = rotateVec(146 - pivots.nearKnee[0], 224 - pivots.nearKnee[1], lShinAngle);
  const lFtX = lKnX + lFtDx;
  const lFtY = lKnY + lFtDy;

  // Trailing Leg (farHip -> farKnee -> trailingFoot)
  const rHipX = pivots.farHip[0] + pose.hipX + (cal('legLeft')?.socketX ?? 0);
  const rHipY = pivots.farHip[1] + pose.hipY + (cal('legLeft')?.socketY ?? 0);
  const rLegAngle = pose.farLegRot + (cal('legLeft')?.restAngle ?? 0);
  const [rKnDx, rKnDy] = rotateVec(
    pivots.farKnee[0] - pivots.farHip[0],
    pivots.farKnee[1] - pivots.farHip[1],
    rLegAngle
  );
  const rKnX = rHipX + rKnDx;
  const rKnY = rHipY + rKnDy;
  const rShinAngle = rLegAngle + pose.farShinRot;
  const [rFtDx, rFtDy] = rotateVec(54 - pivots.farKnee[0], 224 - pivots.farKnee[1], rShinAngle);
  const rFtX = rKnX + rFtDx;
  const rFtY = rKnY + rFtDy;

  const makeBone = (
    id: string,
    label: string,
    parentId: string | null,
    wx: number,
    wy: number,
    pwx: number | null,
    pwy: number | null,
    wAng: number,
    pAng: number,
    lAng: number,
    tx: number,
    ty: number,
    w: number,
    h: number,
    minAngle: number,
    maxAngle: number
  ): SolvedBoneTransform => {
    const def: ModularBoneDef = {
      id,
      label,
      parentId,
      partKey: 'tl',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.5,
      anchorV: 0.5,
      width: w,
      height: h,
      restAngle: 0,
      zIndex: 10,
      minAngle,
      maxAngle,
      mass: 1,
      stiffness: 18,
      damping: 4,
      boneLength: Math.hypot(tx - wx, ty - wy),
      boneDirDeg: (Math.atan2(ty - wy, tx - wx) * 180) / Math.PI - wAng,
    };
    return {
      def,
      worldX: wx,
      worldY: wy,
      worldAngle: wAng,
      parentWorldX: pwx,
      parentWorldY: pwy,
      parentWorldAngle: pAng,
      localAngle: lAng,
      boxX: -w * 0.5,
      boxY: -h * 0.5,
      tipX: tx,
      tipY: ty,
      detached: false,
      broken: false,
    };
  };

  const solvedBones: SolvedBoneTransform[] = [
    makeBone('torso', 'Torso 3/4', null, spineX, spineY, null, null, torsoAngle, 0, pose.torsoRot, neckX, neckY, 44, 58, -32, 32),
    makeBone('head', 'Kepala 3/4', 'torso', neckX, neckY, spineX, spineY, headWorldAngle, torsoAngle, pose.headRot, neckX + 4, neckY - 46, 52, 56, -28, 28),
    makeBone('armNear', 'Bahu Depan', 'torso', lShX, lShY, spineX, spineY, lUpperAngle, torsoAngle, pose.farUpperArmRot, lElX, lElY, 20, 32, -85, 85),
    makeBone('forearmNear', 'Siku Depan', 'armNear', lElX, lElY, lShX, lShY, lLowerAngle, lUpperAngle, pose.farLowerArmRot, lHaX, lHaY, 16, 28, -95, 75),
    makeBone('armFar', 'Bahu Belakang', 'torso', rShX, rShY, spineX, spineY, rUpperAngle, torsoAngle, pose.nearUpperArmRot, rElX, rElY, 20, 32, -85, 85),
    makeBone('forearmFar', 'Siku Belakang', 'armFar', rElX, rElY, rShX, rShY, rLowerAngle, rUpperAngle, pose.nearLowerArmRot, rHaX, rHaY, 16, 28, -95, 75),
    makeBone('legRight', 'Paha Depan', 'torso', lHipX, lHipY, spineX, spineY, lLegAngle, 0, pose.nearLegRot, lKnX, lKnY, 24, 42, -55, 55),
    makeBone('shinRight', 'Lutut Depan', 'legRight', lKnX, lKnY, lHipX, lHipY, lShinAngle, lLegAngle, pose.nearShinRot, lFtX, lFtY, 18, 46, -65, 65),
    makeBone('legLeft', 'Paha Belakang', 'torso', rHipX, rHipY, spineX, spineY, rLegAngle, 0, pose.farLegRot, rKnX, rKnY, 24, 40, -55, 55),
    makeBone('shinLeft', 'Lutut Belakang', 'legLeft', rKnX, rKnY, rHipX, rHipY, rShinAngle, rLegAngle, pose.farShinRot, rFtX, rFtY, 18, 46, -65, 65),
  ];

  const blueprint: ModularRigBlueprint = {
    id: 'shinobi',
    name: 'Shinobi 3/4 View',
    subtitle: 'Rig Semi-Realistis Anime 6 Kepala (Painterly)',
    sheetKey: 'shinobi',
    locomotionArchetype: 'shinobi',
    stageWidth: 210,
    stageHeight: 245,
    rootX: pivots.hip[0],
    rootY: pivots.hip[1],
    floorY: 228,
    facing: 'right',
    inkColor: INK,
    shadowTint: [0.16, 0.2, 0.34],
    rimTint: [1.0, 0.96, 0.88],
    bones: solvedBones.map((s) => s.def),
  };

  return { blueprint, solvedBones };
}

/**
 * =============================================================================
 * PER-SLOT MATERIAL FINISH SHADER HELPER
 * Applies optical material treatments (Metallic, Fabric, Leather, Matte, Glossy,
 * Emissive) strictly to an individual equipment slot without affecting others.
 * =============================================================================
 */
export function getMaterialFinishFilterStyle(
  finish?: MaterialFinishType,
  accentColor?: string
): React.CSSProperties | undefined {
  if (!finish) return undefined;
  const spec = MATERIAL_FINISH_SPECS[finish];
  if (!spec) return undefined;
  switch (finish) {
    case 'metallic':
      return { filter: 'contrast(1.13) saturate(1.06) brightness(1.04)' };
    case 'glossy':
      return { filter: 'contrast(1.14) saturate(1.15) brightness(1.06)' };
    case 'leather':
      return { filter: 'contrast(1.05) saturate(1.04) sepia(0.08)' };
    case 'matte':
      return { filter: 'contrast(0.95) saturate(0.84) brightness(0.94)' };
    case 'emissive':
      return {
        filter: `contrast(1.08) saturate(1.18) drop-shadow(0 0 3.2px ${accentColor ?? '#FACC15'})`,
      };
    case 'fabric':
    default:
      return undefined;
  }
}

/**
 * =============================================================================
 * MODULAR INDEPENDENT SHOULDER ARMOR (LEFT & RIGHT PAULDRON SOCKETS)
 * Mounted directly inside `leadUpperArm` & `rearUpperArm` bone local space at (0,0)
 * so shoulder armor rotates seamlessly with every skeletal & combat animation frame.
 * =============================================================================
 */
export const Shinobi34ShoulderArmor: React.FC<{
  ctx: Shinobi34VisualCtx;
  isRear?: boolean;
}> = ({ ctx, isRear = false }) => {
  const mod = ctx.modular;
  if (!mod || !mod.hasCustomShoulder || mod.shoulderStyle === 'tidak_ada') {
    return null;
  }

  const { isFemale, silhouetteMode, lacquerSheenUrl } = ctx;
  const prim = mod.shoulderPrimary;
  const primDark = shiftHexColor(prim, -34);
  const primLight = shiftHexColor(prim, 34);
  const sec = mod.shoulderSecondary;
  const acc = mod.shoulderAccent;
  const lineInk = silhouetteMode ? INK : shiftHexColor(prim, -68);
  const scale = (isFemale ? 0.86 : 1.0) * (isRear ? 0.92 : 1.0);
  const finishStyle = silhouetteMode
    ? undefined
    : getMaterialFinishFilterStyle(mod.shoulderFinish, acc);
  const showSpec =
    !silhouetteMode &&
    (mod.shoulderFinish === 'metallic' ||
      mod.shoulderFinish === 'glossy' ||
      mod.shoulderFinish === 'emissive');

  return (
    <g
      style={finishStyle}
      transform={`translate(${isRear ? -1.5 : 0.5}, -2.5) scale(${scale.toFixed(2)})`}
    >
      {mod.shoulderStyle === 'pelat_shinobi' && (
        <g>
          <path
            d="M-11 -6 C-7 -12, 6 -12, 11 -5 L13 5 C6 9, -6 9, -12 4 Z"
            fill={prim}
            stroke={lineInk}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path d="M-10 1 C-4 5, 5 5, 11 1 L12 5 C6 8.5, -6 8.5, -11 4 Z" fill={primDark} opacity="0.65" />
          {!silhouetteMode && (
            <>
              <path d="M-9 -2 Q0 -6 9 -2" fill="none" stroke={acc} strokeWidth="1.7" strokeLinecap="round" />
              <circle cx="-5.5" cy="1" r="1.2" fill={sec} stroke={lineInk} strokeWidth="0.6" />
              <circle cx="5.5" cy="1" r="1.2" fill={sec} stroke={lineInk} strokeWidth="0.6" />
              {showSpec && (
                <path d="M-7 -6 Q0 -9.5 7 -5.5" fill="none" stroke="#FFFFFF" strokeWidth="1.35" opacity="0.78" strokeLinecap="round" />
              )}
            </>
          )}
        </g>
      )}

      {mod.shoulderStyle === 'bahu_samurai' && (
        <g>
          {/* 3-Tier Layered Samurai Sode Plates */}
          <path d="M-13 6 L13 6 L11 13 L-11 13 Z" fill={primDark} stroke={lineInk} strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M-14 -1 L14 -1 L12.5 7 L-12.5 7 Z" fill={prim} stroke={lineInk} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M-13 -9 C-5 -13, 5 -13, 13 -9 L14 0 L-14 0 Z" fill={primLight} stroke={lineInk} strokeWidth="1.45" strokeLinejoin="round" />
          {!silhouetteMode && (
            <>
              <path d="M-12 -1 H12 M-11 6 H11" stroke={acc} strokeWidth="1.6" strokeLinecap="round" />
              <path d="M-6 -6 V11 M0 -7 V11 M6 -6 V11" stroke={sec} strokeWidth="1.2" opacity="0.82" />
              {showSpec && <rect x="-12" y="-9" width="24" height="10" rx="3" fill={lacquerSheenUrl} opacity="0.55" />}
            </>
          )}
        </g>
      )}

      {mod.shoulderStyle === 'mantel_bulu' && (
        <g>
          {/* Hunter Beast-Fur & Leather Pauldron Mantle */}
          <path
            d="M-14 -5 L-9 -12 L-2 -10 L3 -13 L9 -9 L14 -4 L16 5 L10 9 L5 6 L0 11 L-6 6 L-12 9 L-15 3 Z"
            fill={sec}
            stroke={lineInk}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M-9 -6 C-4 -10, 4 -10, 9 -5 L10 3 C4 6, -4 6, -10 3 Z"
            fill={prim}
            stroke={lineInk}
            strokeWidth="1.35"
          />
          {!silhouetteMode && (
            <>
              <path d="M-7 -2 Q0 -5 7 -2" fill="none" stroke={acc} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M-11 2 L-8 6 M8 2 L11 6" stroke={primDark} strokeWidth="1.2" strokeLinecap="round" />
            </>
          )}
        </g>
      )}

      {mod.shoulderStyle === 'sirip_angin' && (
        <g>
          {/* Sleek Swept Aerodynamic Winged Pauldron */}
          <path
            d="M-15 -11 C-5 -14, 7 -11, 13 -4 L15 4 C7 7, -4 6, -12 3 L-18 -5 Z"
            fill={prim}
            stroke={lineInk}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path d="M-14 -9 L-6 -7 L10 -2 L12 2 L-9 0 Z" fill={sec} opacity="0.85" />
          {!silhouetteMode && (
            <>
              <path d="M-15 -10 C-4 -11, 6 -8, 12 -3" fill="none" stroke={acc} strokeWidth="1.85" strokeLinecap="round" />
              {showSpec && (
                <path d="M-12 -6 L8 -1" fill="none" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.82" strokeLinecap="round" />
              )}
            </>
          )}
        </g>
      )}

      {mod.shoulderStyle === 'tanduk_naga' && (
        <g>
          {/* Dragon Slayer Obsidian Plate + Curved Fang Horn */}
          <path
            d="M-12 -6 C-6 -12, 6 -12, 12 -5 L14 6 L4 9 L-7 8 L-14 4 Z"
            fill={prim}
            stroke={lineInk}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M-9 -9 C-16 -16, -14 -23, -5 -24 C-9 -19, -8 -14, -2 -11 Z"
            fill={sec}
            stroke={lineInk}
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {!silhouetteMode && (
            <>
              <path d="M-10 -2 L0 -6 L11 -1 L8 5 L-8 4 Z" fill={primDark} opacity="0.72" />
              <path d="M-11 2 Q0 6 12 2" fill="none" stroke={acc} strokeWidth="1.85" strokeLinecap="round" />
              <path d="M-11 -13 C-12 -17, -10 -20, -6 -22" fill="none" stroke={acc} strokeWidth="1.2" strokeLinecap="round" />
            </>
          )}
        </g>
      )}

      {mod.shoulderStyle === 'segel_kuno' && (
        <g>
          {/* Ancient Shinobi Royal Crest Pauldron with Gold Trim & Tassel */}
          <path
            d="M-13 -7 C-6 -13, 6 -13, 13 -7 L14 4 C7 9, -7 9, -14 4 Z"
            fill={prim}
            stroke={lineInk}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path
            d="M-11 -5 C-5 -10, 5 -10, 11 -5 L11.5 2.5 C5 6.5, -5 6.5, -11.5 2.5 Z"
            fill="none"
            stroke={acc}
            strokeWidth="1.75"
          />
          {!silhouetteMode && (
            <>
              <circle cx="0" cy="-2" r="3.4" fill={sec} stroke={acc} strokeWidth="1.25" />
              <circle cx="0" cy="-2" r="1.2" fill={acc} />
              <path d="M-4 7 L-5 14 M4 7 L5 14" stroke={acc} strokeWidth="1.5" strokeLinecap="round" />
            </>
          )}
        </g>
      )}
    </g>
  );
};

/**
 * =============================================================================
 * MODULAR COSMETIC AURA LAYER (8 ORIGINAL FAMILY AURAS)
 * =============================================================================
 */
export const Shinobi34CosmeticAura: React.FC<{
  ctx: Shinobi34VisualCtx;
}> = ({ ctx }) => {
  const mod = ctx.modular;
  if (
    !mod ||
    mod.auraStyle === 'tidak_ada' ||
    ctx.silhouetteMode ||
    ctx.isDead
  ) {
    return null;
  }

  const prim = mod.auraPrimary;
  const acc = mod.auraAccent;
  const animCls = ctx.canAnimateVfx ? 'anim-chakra-glow' : undefined;

  return (
    <g className={animCls} style={{ pointerEvents: 'none' }}>
      {mod.auraStyle === 'bayangan' && (
        <g opacity="0.72">
          <path d="M52 214 C40 172, 52 126, 74 96 C62 132, 62 174, 72 212 Z" fill={prim} opacity="0.48" />
          <path d="M156 214 C168 170, 158 124, 136 92 C148 130, 148 172, 138 212 Z" fill={prim} opacity="0.46" />
          <circle cx="58" cy="112" r="2.8" fill={acc} opacity="0.82" />
          <circle cx="152" cy="100" r="2.4" fill={acc} opacity="0.8" />
          <circle cx="72" cy="76" r="2.0" fill={acc} opacity="0.7" />
        </g>
      )}

      {mod.auraStyle === 'angin_halus' && (
        <g fill="none" strokeLinecap="round" opacity="0.78">
          <path d="M46 190 C36 140, 62 90, 108 62 C78 96, 62 142, 70 186" stroke={prim} strokeWidth="2.5" />
          <path d="M162 194 C172 146, 150 96, 114 64" stroke={acc} strokeWidth="2.0" strokeDasharray="16 8" />
          <ellipse cx="105" cy="218" rx="48" ry="8" stroke={acc} strokeWidth="1.5" opacity="0.65" />
        </g>
      )}

      {mod.auraStyle === 'kilat_ronin' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.88">
          <path d="M56 202 L44 166 L62 146 L48 110 L70 82" stroke={acc} strokeWidth="2.4" />
          <path d="M152 198 L166 158 L146 140 L162 102 L140 76" stroke={prim} strokeWidth="2.2" />
          <path d="M74 64 L98 52 L94 64 L126 48" stroke={acc} strokeWidth="1.8" />
        </g>
      )}

      {mod.auraStyle === 'bara_merah' && (
        <g opacity="0.75">
          <path d="M62 214 C46 178, 58 136, 76 110 C70 144, 78 170, 84 202 Z" fill={prim} opacity="0.55" />
          <path d="M148 214 C164 174, 152 132, 134 104 C140 138, 132 168, 126 202 Z" fill={acc} opacity="0.52" />
          <circle cx="56" cy="96" r="2.6" fill={acc} />
          <circle cx="152" cy="88" r="2.3" fill={acc} />
          <circle cx="104" cy="52" r="2.1" fill={prim} />
        </g>
      )}

      {mod.auraStyle === 'daun_rimba' && (
        <g opacity="0.82">
          <path d="M50 184 C44 134, 74 92, 114 70" fill="none" stroke={prim} strokeWidth="1.8" strokeDasharray="10 8" />
          <path d="M56 146 Q62 138 68 144 Q62 150 56 146 Z" fill={acc} />
          <path d="M148 122 Q156 114 161 121 Q154 127 148 122 Z" fill={acc} />
          <path d="M76 84 Q83 77 89 83 Q82 88 76 84 Z" fill={prim} />
          <path d="M138 176 Q145 169 150 175 Q143 181 138 176 Z" fill={acc} />
        </g>
      )}

      {mod.auraStyle === 'api_naga' && (
        <g opacity="0.82">
          <path
            d="M52 218 C34 170, 50 116, 86 78 C70 120, 74 166, 86 212 Z"
            fill={prim}
            opacity="0.52"
          />
          <path
            d="M158 218 C176 168, 160 114, 124 74 C140 118, 136 164, 124 212 Z"
            fill={prim}
            opacity="0.5"
          />
          <path
            d="M66 214 C56 176, 68 134, 92 104 C84 138, 86 172, 92 210 Z"
            fill={acc}
            opacity="0.46"
          />
          <path
            d="M144 214 C154 174, 142 132, 118 100 C126 136, 124 170, 118 210 Z"
            fill={acc}
            opacity="0.44"
          />
        </g>
      )}

      {mod.auraStyle === 'kabut_hantu' && (
        <g opacity="0.78">
          <ellipse cx="105" cy="138" rx="54" ry="74" fill="none" stroke={prim} strokeWidth="2.0" strokeDasharray="14 10" opacity="0.62" />
          <circle cx="56" cy="120" r="5.5" fill={prim} opacity="0.45" />
          <circle cx="56" cy="120" r="2.6" fill={acc} />
          <circle cx="154" cy="108" r="5" fill={prim} opacity="0.45" />
          <circle cx="154" cy="108" r="2.4" fill={acc} />
          <circle cx="146" cy="176" r="4.5" fill={prim} opacity="0.42" />
          <circle cx="146" cy="176" r="2.0" fill={acc} />
        </g>
      )}

      {mod.auraStyle === 'segel_kuno' && (
        <g fill="none" opacity="0.76">
          <circle cx="105" cy="118" r="50" stroke={prim} strokeWidth="2.0" strokeDasharray="12 5" />
          <circle cx="105" cy="118" r="42" stroke={acc} strokeWidth="1.2" opacity="0.82" />
          <polygon
            points="105,68 148,143 62,143"
            stroke={acc}
            strokeWidth="1.1"
            opacity="0.52"
          />
          <polygon
            points="105,168 148,93 62,93"
            stroke={prim}
            strokeWidth="1.1"
            opacity="0.52"
          />
        </g>
      )}
    </g>
  );
};

