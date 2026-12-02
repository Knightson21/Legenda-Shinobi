import React from 'react';
import { GEAR_TIER_SPECS, type GearMaterialTier } from '../../game/gearVisualizer';
import type { HaoriPatternKind } from '../../game/painterlyCharacterPalette';

export interface GearVisualizerDefsProps {
  /** Unique per-instance SVG prefix from React useId() */
  uid: string;
  /** Primary chakra/element highlight tint used for Chakra-Infused circuits */
  chakraGlowColor?: string;
  /** Secondary beast bone/hide highlight tint */
  beastAccentColor?: string;
  /** Harmonious stroke tint for traditional Japanese haori cloth patterns */
  haoriStrokeColor?: string;
  /** Harmonious fill tint for alternating haori checker/scale patterns */
  haoriFillColor?: string;
}

export function getGearTierPatternId(tier: GearMaterialTier, uid: string): string {
  return `gv_pat_${tier}_${uid}`;
}

export function getGearTierPatternUrl(tier: GearMaterialTier, uid: string): string {
  return `url(#${getGearTierPatternId(tier, uid)})`;
}

export function getGearTierSheenId(tier: GearMaterialTier, uid: string): string {
  return `gv_sheen_${tier}_${uid}`;
}

export function getGearTierSheenUrl(tier: GearMaterialTier, uid: string): string {
  return `url(#${getGearTierSheenId(tier, uid)})`;
}

export function getGearTierPatternOpacity(tier: GearMaterialTier): number {
  return GEAR_TIER_SPECS[tier].patternOpacity;
}

export function getHaoriPatternUrl(kind: HaoriPatternKind, uid: string): string {
  return `url(#gv_haori_${kind}_${uid})`;
}

export function getForgedSteelUrl(uid: string): string {
  return `url(#gv_steel_${uid})`;
}

export function getGoldFiligreeUrl(uid: string): string {
  return `url(#gv_gold_${uid})`;
}

export function getLacquerSheenUrl(uid: string): string {
  return `url(#gv_lacquer_${uid})`;
}

/**
 * Scoped SVG <defs> library for forged Japanese mastercraft materials (Tamahagane steel,
 * Maki-e gold filigree, lacquered armor sheen), 4 traditional Haori textile weaves
 * (Asanoha, Seigaiha, Ichimatsu, Uroko), and the 3 Gear Visualizer material tiers.
 */
export const GearVisualizerDefs: React.FC<GearVisualizerDefsProps> = ({
  uid,
  chakraGlowColor = '#38BDF8',
  beastAccentColor = '#F59E0B',
  haoriStrokeColor = '#FDE68A',
  haoriFillColor = '#0F172A',
}) => {
  const ironPatId = getGearTierPatternId('iron', uid);
  const chakraPatId = getGearTierPatternId('chakra_infused', uid);
  const beastPatId = getGearTierPatternId('beast_hide', uid);

  const ironSheenId = getGearTierSheenId('iron', uid);
  const chakraSheenId = getGearTierSheenId('chakra_infused', uid);
  const beastSheenId = getGearTierSheenId('beast_hide', uid);

  return (
    <>
      {/* ================================================================= */}
      {/* TRADITIONAL JAPANESE MASTERCRAFT METALLICS (Tamahagane & Maki-e)  */}
      {/* ================================================================= */}
      <linearGradient id={`gv_steel_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="22%" stopColor="#E2E8F0" />
        <stop offset="52%" stopColor="#94A3B8" />
        <stop offset="78%" stopColor="#475569" />
        <stop offset="100%" stopColor="#1E293B" />
      </linearGradient>

      <linearGradient id={`gv_gold_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF9C3" />
        <stop offset="30%" stopColor="#FACC15" />
        <stop offset="68%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>

      <linearGradient id={`gv_lacquer_${uid}`} x1="88%" y1="6%" x2="12%" y2="94%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.44" />
        <stop offset="24%" stopColor="#FEF3C7" stopOpacity="0.16" />
        <stop offset="58%" stopColor="#0F172A" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#090D16" stopOpacity="0.42" />
      </linearGradient>

      {/* ================================================================= */}
      {/* 4 TRADITIONAL KIMETSU / EDO HAORI FABRIC WEAVE PATTERNS           */}
      {/* ================================================================= */}
      {/* 1. Asanoha (Hemp-Leaf Geometric Star Lattice) */}
      <pattern id={`gv_haori_asanoha_${uid}`} width="12" height="12" patternUnits="userSpaceOnUse">
        <path
          d="M6 0 L12 6 L6 12 L0 6 Z M6 0 V12 M0 6 H12 M0 0 L12 12 M12 0 L0 12"
          fill="none"
          stroke={haoriStrokeColor}
          strokeWidth="0.55"
          opacity="0.34"
        />
        <circle cx="6" cy="6" r="0.65" fill={haoriStrokeColor} opacity="0.38" />
      </pattern>

      {/* 2. Seigaiha (Concentric Edo Ocean Wave Arcs) */}
      <pattern id={`gv_haori_seigaiha_${uid}`} width="14" height="10" patternUnits="userSpaceOnUse">
        <path
          d="M0 10 A7 7 0 0 1 14 10 M2.5 10 A4.5 4.5 0 0 1 11.5 10 M-7 5 A7 7 0 0 1 7 5 M7 5 A7 7 0 0 1 21 5 M-4.5 5 A4.5 4.5 0 0 1 4.5 5 M9.5 5 A4.5 4.5 0 0 1 18.5 5"
          fill="none"
          stroke={haoriStrokeColor}
          strokeWidth="0.65"
          opacity="0.34"
        />
      </pattern>

      {/* 3. Ichimatsu (Classic Woven Checkered Haori Grid) */}
      <pattern id={`gv_haori_ichimatsu_${uid}`} width="10" height="10" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="5" height="5" fill={haoriFillColor} opacity="0.32" />
        <rect x="5" y="5" width="5" height="5" fill={haoriFillColor} opacity="0.32" />
        <path
          d="M5 0 V10 M0 5 H10"
          stroke={haoriStrokeColor}
          strokeWidth="0.38"
          opacity="0.24"
        />
      </pattern>

      {/* 4. Uroko (Dragon / Flame Scale Triangles) */}
      <pattern id={`gv_haori_uroko_${uid}`} width="12" height="10" patternUnits="userSpaceOnUse">
        <polygon points="6,1 11.5,9.5 0.5,9.5" fill={haoriFillColor} opacity="0.26" />
        <polygon
          points="6,1 11.5,9.5 0.5,9.5"
          fill="none"
          stroke={haoriStrokeColor}
          strokeWidth="0.55"
          opacity="0.34"
        />
      </pattern>

      {/* ================================================================= */}
      {/* TIER 1: IRON (Baja Tempa) — Folded Damascus Steel + Gold Rivets   */}
      {/* ================================================================= */}
      <pattern
        id={ironPatId}
        width="12"
        height="12"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-24)"
      >
        <rect x="0" y="0" width="12" height="2.2" fill="#F8FAFC" opacity="0.46" />
        <path d="M0 4.6 Q3 3.8 6 4.6 T12 4.6" fill="none" stroke="#E2E8F0" strokeWidth="0.85" opacity="0.38" />
        <line x1="0" y1="8.6" x2="12" y2="8.6" stroke="#0F172A" strokeWidth="1.05" opacity="0.44" />
        <circle cx="3" cy="10.4" r="0.95" fill="#FDE68A" stroke="#451A03" strokeWidth="0.5" opacity="0.82" />
        <circle cx="9" cy="10.4" r="0.95" fill="#FDE68A" stroke="#451A03" strokeWidth="0.5" opacity="0.82" />
      </pattern>

      <linearGradient id={ironSheenId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
        <stop offset="32%" stopColor="#E2E8F0" stopOpacity="0.18" />
        <stop offset="56%" stopColor="#1E293B" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#090D16" stopOpacity="0.38" />
      </linearGradient>

      {/* ================================================================= */}
      {/* TIER 2: CHAKRA-INFUSED (Tempa Chakra) — Luminous Conduit Circuits */}
      {/* ================================================================= */}
      <pattern
        id={chakraPatId}
        width="14"
        height="14"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(28)"
      >
        <path
          d="M0 7 H14 M7 0 V14"
          stroke={chakraGlowColor}
          strokeWidth="0.85"
          opacity="0.34"
        />
        <path
          d="M0 14 L7 7 L14 14 M0 0 L7 7 L14 0"
          fill="none"
          stroke={chakraGlowColor}
          strokeWidth="1.2"
          opacity="0.62"
        />
        <polygon
          points="7,4.8 9.2,7 7,9.2 4.8,7"
          fill="#FFFFFF"
          stroke={chakraGlowColor}
          strokeWidth="0.7"
          opacity="0.9"
        />
      </pattern>

      <linearGradient id={chakraSheenId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
        <stop offset="28%" stopColor={chakraGlowColor} stopOpacity="0.32" />
        <stop offset="68%" stopColor="#0F172A" stopOpacity="0.12" />
        <stop offset="100%" stopColor={chakraGlowColor} stopOpacity="0.42" />
      </linearGradient>

      {/* ================================================================= */}
      {/* TIER 3: BEAST-HIDE (Kulit Monster) — Overlapping Wyvern Scales    */}
      {/* ================================================================= */}
      <pattern
        id={beastPatId}
        width="12"
        height="10"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0 5 Q3 9.2 6 5 Q9 9.2 12 5"
          fill="none"
          stroke="#1E1614"
          strokeWidth="1.25"
          opacity="0.58"
        />
        <path
          d="M0.8 4.4 Q3 7.6 5.2 4.4 M6.8 4.4 Q9 7.6 11.2 4.4"
          fill="none"
          stroke={beastAccentColor}
          strokeWidth="0.85"
          opacity="0.45"
        />
        <path
          d="M-3 10 Q0 14.2 3 10 M3 10 Q6 14.2 9 10 M9 10 Q12 14.2 15 10"
          fill="none"
          stroke="#1E1614"
          strokeWidth="1.15"
          opacity="0.52"
        />
        <line x1="3" y1="2.2" x2="3" y2="5.6" stroke="#FEF3C7" strokeWidth="0.65" opacity="0.36" />
        <line x1="9" y1="2.2" x2="9" y2="5.6" stroke="#FEF3C7" strokeWidth="0.65" opacity="0.36" />
      </pattern>

      <linearGradient id={beastSheenId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.3" />
        <stop offset="40%" stopColor={beastAccentColor} stopOpacity="0.14" />
        <stop offset="72%" stopColor="#1E1614" stopOpacity="0.18" />
        <stop offset="100%" stopColor="#090D16" stopOpacity="0.44" />
      </linearGradient>
    </>
  );
};
