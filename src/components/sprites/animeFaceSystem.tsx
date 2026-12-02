import React, { useEffect, useState } from 'react';
import { normalizeAppearance } from '../../game/customization';
import { resolveHeadgearVisualRule } from '../../game/equipmentVisualRules';
import type { CharacterCombatStanceMode } from '../../game/characterCombatVisuals';
import { buildPainterlyCharacterPalette } from '../../game/painterlyCharacterPalette';
import type { AppearanceConfig, ElementType } from '../../game/types';
import type { GearMaterialTier } from '../../game/gearVisualizer';
import { useVfx } from '../vfx/VfxContext';
import type { RigAnimState } from './shinobiRigEngine';
import type { EyeDynamics2DState } from '../../game/eyeDynamics2D';
import type { StudioLightAngle } from '../../game/shinobi3dTypes';

export type AnimeExpression =
  | 'netral'
  | 'serius'
  | 'marah'
  | 'terkejut'
  | 'terluka'
  | 'senang'
  | 'lelah'
  | 'fokus';

export const ANIME_EXPRESSION_LABELS: Record<AnimeExpression, string> = {
  netral: 'Netral',
  serius: 'Tegas',
  marah: 'Marah',
  terkejut: 'Terkejut',
  terluka: 'Terluka',
  senang: 'Menyeringai',
  lelah: 'Lelah',
  fokus: 'Fokus',
};

export interface ModularExpressionItem {
  id: AnimeExpression;
  keyNum: number;
  label: string;
  studioTag: string;
  sampleQuote: string;
}

export const ANIME_EXPRESSION_LIST: ModularExpressionItem[] = [
  {
    id: 'netral',
    keyNum: 1,
    label: 'Netral',
    studioTag: 'Neutral',
    sampleQuote: 'Angin sore di halaman kuil terasa tenang... tapi latihan tidak boleh berhenti.',
  },
  {
    id: 'serius',
    keyNum: 2,
    label: 'Tegas',
    studioTag: 'Determined',
    sampleQuote: 'Chakra musuh di depan tidak biasa. Tetap waspada dan jaga kuda-kuda!',
  },
  {
    id: 'marah',
    keyNum: 3,
    label: 'Marah',
    studioTag: 'Angry',
    sampleQuote: 'Jangan pernah meremehkan tekad seorang Shinobi! Rasakan tebasanku!',
  },
  {
    id: 'terkejut',
    keyNum: 4,
    label: 'Terkejut',
    studioTag: 'Shocked',
    sampleQuote: 'Mustahil! Kecepatan jurusnya melampaui bayanganku sendiri!',
  },
  {
    id: 'terluka',
    keyNum: 5,
    label: 'Terluka',
    studioTag: 'Pain',
    sampleQuote: 'Ugh... serangan tadi cukup telak, tapi aku masih sanggup berdiri!',
  },
  {
    id: 'senang',
    keyNum: 6,
    label: 'Menyeringai',
    studioTag: 'Smirk',
    sampleQuote: 'Heh, cuma segitu kemampuanmu? Sekarang giliran jurus andalanku!',
  },
  {
    id: 'lelah',
    keyNum: 7,
    label: 'Lelah',
    studioTag: 'Exhausted',
    sampleQuote: 'Hah... hah... chakraku hampir habis, tapi aku tidak akan mundur selangkah pun...',
  },
];

export function expressionFromAnimState(
  animState: RigAnimState,
  lowHp = false,
  combatMode?: CharacterCombatStanceMode
): AnimeExpression {
  switch (animState) {
    case 'attack':
    case 'ground_slam':
      return 'marah';
    case 'run':
    case 'anticipation':
    case 'cast':
    case 'guard_seal':
    case 'crouch_charge':
    case 'surge_coil':
    case 'aerial_leap':
    case 'ragdoll_combo':
      return 'fokus';
    case 'hit':
    case 'stunned':
    case 'dead':
      return 'terluka';
    case 'dodge':
    case 'win':
      return 'senang';
    case 'static_fullbody':
    case 'stand':
    case 'walk':
      return lowHp || combatMode === 'critical' ? 'lelah' : 'netral';
    case 'idle':
    default:
      if (lowHp || combatMode === 'critical') return 'lelah';
      if (combatMode === 'charged') return 'fokus';
      if (combatMode === 'overdrive') return 'serius';
      return 'serius';
  }
}

export const ANIME_ELEMENT_PALETTE: Record<
  ElementType,
  {
    irisTop: string;
    irisMid: string;
    irisGlow: string;
    trim: string;
    rim: string;
    bgFrom: string;
    bgTo: string;
  }
> = {
  angin: {
    irisTop: '#064E3B',
    irisMid: '#10B981',
    irisGlow: '#A7F3D0',
    trim: '#10B981',
    rim: '#5EEAD4',
    bgFrom: '#064E3B',
    bgTo: '#0F172A',
  },
  api: {
    irisTop: '#7C2D12',
    irisMid: '#EA580C',
    irisGlow: '#FDE68A',
    trim: '#EA580C',
    rim: '#FDBA74',
    bgFrom: '#7C2D12',
    bgTo: '#141D2F',
  },
  petir: {
    irisTop: '#713F12',
    irisMid: '#EAB308',
    irisGlow: '#FEF9C3',
    trim: '#EAB308',
    rim: '#FEF08A',
    bgFrom: '#713F12',
    bgTo: '#0F172A',
  },
  air: {
    irisTop: '#1E1B4B',
    irisMid: '#2563EB',
    irisGlow: '#7DD3FC',
    trim: '#0284C7',
    rim: '#7DD3FC',
    bgFrom: '#0C4A6E',
    bgTo: '#0F172A',
  },
  tanah: {
    irisTop: '#78350F',
    irisMid: '#D97706',
    irisGlow: '#FDE68A',
    trim: '#B45309',
    rim: '#FCD34D',
    bgFrom: '#78350F',
    bgTo: '#141D2F',
  },
};

/** Crisp Classic Ninja Saga Flash Vector Ink Outline */
export const SHINOBI_INK = '#111318';

export function shiftHexColor(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, n));
  const r = clamp(parseInt(clean.slice(0, 2), 16) + delta);
  const g = clamp(parseInt(clean.slice(2, 4), 16) + delta);
  const b = clamp(parseInt(clean.slice(4, 6), 16) + delta);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function useAutoBlink(enabled: boolean): boolean {
  const [blinking, setBlinking] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setBlinking(false);
      return;
    }

    let blinkTimer = 0;
    const periodMs = 3100 + Math.floor(Math.random() * 800);
    const intervalId = window.setInterval(() => {
      setBlinking(true);
      blinkTimer = window.setTimeout(() => {
        setBlinking(false);
      }, 115);
    }, periodMs);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(blinkTimer);
    };
  }, [enabled]);

  return blinking;
}

export type PupilTremorTier = 'none' | 'idle' | 'combat' | 'intense';

export interface PupilTremorConfig {
  active: boolean;
  tier: PupilTremorTier;
  /** Horizontal micro-jitter amplitude in SVG head-space units (calibrated for 6-head proportions) */
  jitterX: number;
  /** Vertical micro-jitter amplitude in SVG head-space units (calibrated for 6-head proportions) */
  jitterY: number;
  /** Keyframe cycle duration in seconds */
  durationSec: number;
}

/**
 * Resolves 6-head proportion-calibrated 'anime-tremor' pupil jitter intensity
 * across idle micro-tension, combat readiness, and high-intensity peaks.
 */
export function resolvePupilTremorConfig(params: {
  canAnimate: boolean;
  expression: AnimeExpression;
  animState?: RigAnimState;
  combatMode?: CharacterCombatStanceMode;
  detailLevel?: 'rig' | 'hd';
  headScale?: number;
}): PupilTremorConfig {
  const {
    canAnimate,
    expression,
    animState,
    combatMode,
    detailLevel = 'rig',
    headScale,
  } = params;

  if (!canAnimate || animState === 'dead') {
    return { active: false, tier: 'none', jitterX: 0, jitterY: 0, durationSec: 0 };
  }

  const isPeakExpr = expression === 'marah' || expression === 'terkejut';
  const isCombatExpr = expression === 'fokus' || expression === 'terluka';
  const isPeakAnim =
    animState === 'attack' ||
    animState === 'cast' ||
    animState === 'hit' ||
    animState === 'stunned';
  const isCombatAnim =
    animState === 'anticipation' || animState === 'run' || animState === 'dodge';
  const isIntenseStance = combatMode === 'overdrive' || combatMode === 'critical';
  const isChargedStance = combatMode === 'charged';

  let tier: PupilTremorTier = 'idle';
  if (isPeakExpr || isPeakAnim || (isIntenseStance && (isCombatAnim || isCombatExpr))) {
    tier = 'intense';
  } else if (isCombatAnim || isCombatExpr || isChargedStance || isIntenseStance) {
    tier = 'combat';
  } else {
    tier = 'idle';
  }

  // Calibrate amplitude for the 6-head adult proportion (compact 0.72–0.74 headScale vs 1.0 HD bust)
  const resolvedScale = headScale ?? (detailLevel === 'hd' ? 1 : 0.73);
  const proportionFactor = Math.max(0.72, Math.min(1.08, 0.73 / Math.max(0.55, resolvedScale)));
  const hdDamping = detailLevel === 'hd' ? 0.86 : 1;
  const scaleMult = proportionFactor * hdDamping;

  if (tier === 'intense') {
    return {
      active: true,
      tier,
      jitterX: Number((0.48 * scaleMult).toFixed(3)),
      jitterY: Number((0.35 * scaleMult).toFixed(3)),
      durationSec: 0.088,
    };
  }
  if (tier === 'combat') {
    return {
      active: true,
      tier,
      jitterX: Number((0.31 * scaleMult).toFixed(3)),
      jitterY: Number((0.23 * scaleMult).toFixed(3)),
      durationSec: 0.125,
    };
  }
  // Idle stance: delicate Ufotable/Kimetsu living micro-tremor inside the gemstone iris
  return {
    active: true,
    tier: 'idle',
    jitterX: Number((0.15 * scaleMult).toFixed(3)),
    jitterY: Number((0.11 * scaleMult).toFixed(3)),
    durationSec: 0.24,
  };
}

export interface AnimeHeadSvgProps {
  uid: string;
  appearance: AppearanceConfig;
  element?: ElementType;
  bloodlineColor?: string;
  expression: AnimeExpression;
  /** Active skeletal rig animation state (used to tune idle vs combat pupil tremor) */
  animState?: RigAnimState;
  /** Combat stance intensity (normal / critical / charged / overdrive) */
  combatMode?: CharacterCombatStanceMode;
  /** Active 6-head proportion head scale so pupil jitter stays optically calibrated */
  headScale?: number;
  scarf1Rot?: number;
  hairBackRot?: number;
  /** Hierarchical mid-hair sway angle (root stays locked at 0°) */
  hairMidRot?: number;
  /** Hierarchical hair tip / ponytail / braid / ribbon flutter angle */
  hairTipRot?: number;
  /** Clamped subtle wind sway for bangs & cheek-framing tendrils (±4.5°) */
  hairBangsRot?: number;
  ahogeRot?: number;
  hairBackPivot?: [number, number];
  ahogePivot?: [number, number];
  detailLevel?: 'rig' | 'hd';
  disableAutoBlink?: boolean;
  /** Optional explicit override for Hide Helm (defaults to global VfxContext hideHeadgear) */
  hideHeadgear?: boolean;
  /** Optional custom Atelier / equipment colors for equipped headgear */
  headgearPrimaryColor?: string;
  headgearAccentColor?: string;
  headgearAuraColor?: string;
  headgearTier?: GearMaterialTier;
  /** Activates anime 4-point chakra star glint & luminous iris aura */
  eyeGlint?: boolean;
  /** 0..1 intensity scalar for chakra eye glint */
  eyeGlintIntensity?: number;
  /** Activates critical-HP battle scuff & sweat grit overlay */
  battleWear?: boolean;
  /** Suppresses vector back-hair silhouette when PaintedPuppetBackHair provides the flowing back hair */
  hideVectorBackHair?: boolean;
  /** Optional 30 FPS procedural eye dynamics (gaze parallax, continuous blink, corneal shine shimmer) */
  eyeDynamics?: EyeDynamics2DState;
  /** Optional studio key light direction for smooth Genshin directional facial cel-shading */
  studioLightAngle?: StudioLightAngle;
}

/**
 * True 3/4 Right-Facing Ninja Saga Anime Head Rig (Kaze-Shinobi Warm Ink #1E1614 + 2-Step Cel Shading).
 * Enforces declarative Headgear Occlusion Rules (hairBackMode, hairTopMode, bangsMode, ahogeVisible,
 * faceMode, headbandVisible), root-locked hierarchical hair & wind physics, and global Hide Helm toggle.
 */
export const AnimeHeadSvg: React.FC<AnimeHeadSvgProps> = ({
  uid,
  appearance,
  element,
  bloodlineColor,
  expression,
  animState,
  combatMode,
  headScale,
  scarf1Rot = 0,
  hairBackRot = 0,
  hairMidRot,
  hairTipRot,
  hairBangsRot,
  ahogeRot = 0,
  hairBackPivot = [82, 36],
  ahogePivot = [88, 14],
  detailLevel = 'rig',
  disableAutoBlink = false,
  hideHeadgear: hideHeadgearProp,
  headgearPrimaryColor,
  headgearAccentColor,
  headgearAuraColor,
  headgearTier,
  eyeGlint = false,
  eyeGlintIntensity = 0,
  battleWear = false,
  hideVectorBackHair = false,
  eyeDynamics,
  studioLightAngle,
}) => {
  const { effectiveQuality, prefersReducedMotion, hideHeadgear: globalHideHeadgear } = useVfx();
  const canAnimateFace =
    !disableAutoBlink && effectiveQuality !== 'nonaktif' && !prefersReducedMotion;
  const isBlinking = useAutoBlink(!eyeDynamics && canAnimateFace && expression !== 'terluka');

  const norm = normalizeAppearance(appearance);
  const skin = norm.skinColor;
  const hair = norm.hairColor;
  const band = norm.headbandColor;
  const isFemale = norm.gender === 'wanita';
  const isHd = detailLevel === 'hd';
  const faceStyle = norm.faceStyle; // 0..7
  const hairStyle = norm.hairStyle; // 0..9
  const accessory = norm.faceAccessory;
  const headbandStyle = norm.headbandStyle;
  const resolvedHideHelm = hideHeadgearProp ?? globalHideHeadgear;
  const { effectiveHeadgear: headgear, rule: headRule } = resolveHeadgearVisualRule(
    norm.headgear,
    resolvedHideHelm,
    norm.gender
  );
  const hgPrim = headgearPrimaryColor;
  const hgAcc = headgearAccentColor;
  const hgAura = headgearAuraColor;
  const coversLowerFace =
    accessory === 'masker' ||
    accessory === 'menpo_besi' ||
    headRule.faceMode === 'masked' ||
    headRule.faceMode === 'visor';

  const elPal = element ? ANIME_ELEMENT_PALETTE[element] : null;
  const rimColor = elPal ? elPal.rim : '#FFE08A';

  // Semi-realistic painterly palette & material-tinted thin colored lineart
  const painterly = buildPainterlyCharacterPalette({
    skinColor: skin,
    bodyPrim: norm.outfitPrimaryColor,
    bodyAcc: band,
    hairColor: hair,
    rimColor,
    element,
  });
  const ink = painterly.hairInk;
  const skinInk = painterly.skinInk;
  const eyeInk = painterly.eyeInk;
  const skinShadow = painterly.skinShadow;
  const hairDark = painterly.hairRoot;
  const hairTip = painterly.hairDipTip;

  // Free eye color priority: Custom Eye Color -> Bloodline -> Element -> Deep Onyx
  const customEye = norm.eyeColor?.trim();
  const irisTop = customEye
    ? shiftHexColor(customEye, -55)
    : bloodlineColor
    ? '#2A0810'
    : elPal
    ? elPal.irisTop
    : '#1E1B4B';
  const irisMid = customEye || bloodlineColor || (elPal ? elPal.irisMid : '#2563EB');
  const irisGlow = customEye
    ? shiftHexColor(customEye, 78)
    : bloodlineColor
    ? '#FCA5A5'
    : elPal
    ? elPal.irisGlow
    : '#7DD3FC';

  const irisGradId = `iris_${uid}`;
  const skinGradId = `sking_${uid}`;
  const neckGradId = `neckg_${uid}`;
  const scleraGradId = `sclerag_${uid}`;
  const sssBlushGradId = `sssb_${uid}`;
  const hairOmbreId = `hombre_${uid}`;
  const hairSheenId = `hsheen_${uid}`;
  const plateGradId = `plate_${uid}`;
  const hgGoldGradId = `hggold_${uid}`;
  const hgSteelGradId = `hgsteel_${uid}`;
  const hgLacquerGradId = `hglacq_${uid}`;
  const gloomGradId = `gloom_${uid}`;
  const sweatGradId = `sweat_${uid}`;

  const [hbX, hbY] = hairBackPivot;
  const [ahX, ahY] = ahogePivot;
  void hbX;
  void hbY;

  // Hierarchical wind & secondary hair rotation channels (with graceful fallbacks)
  const resolvedMidRot = hairMidRot ?? hairBackRot * 0.75;
  const resolvedTipRot = hairTipRot ?? hairBackRot * 1.18;
  const resolvedBangsRot = Math.max(
    -4.5,
    Math.min(4.5, hairBangsRot ?? hairBackRot * 0.16)
  );

  // Combat reaction flags layered on top of chosen 3/4 Face Style
  const isHurt = expression === 'terluka';
  const isAngry = expression === 'marah';
  const isFocus = expression === 'fokus';
  const isShocked = expression === 'terkejut';
  const isExhausted = expression === 'lelah';
  const isWinSmirk = expression === 'senang';

  const pupilTremor = resolvePupilTremorConfig({
    canAnimate: canAnimateFace,
    expression,
    animState,
    combatMode,
    detailLevel,
    headScale,
  });
  const isTremor = pupilTremor.active;
  const gloomOpacity =
    (!isFemale && faceStyle === 7)
      ? 0.72
      : isExhausted
      ? 0.72
      : isAngry
      ? 0.52
      : 0;
  const showSweat = isShocked || isHurt || isExhausted;

  // Face-style baseline eye height & lid droop (gender-separated 8 Male vs 8 Female styles)
  const styleLidOffset = isFemale
    ? faceStyle === 0
      ? -0.9 // W1: Ceria Berbinar (large sparkling)
      : faceStyle === 1
      ? 0.6 // W2: Anggun Elegan
      : faceStyle === 2
      ? 1.5 // W3: Tajam Tsundere (sharp cat-eye)
      : faceStyle === 3
      ? 0.3 // W4: Lembut Teduh (soft tareme)
      : faceStyle === 4
      ? 2.2 // W5: Kunoichi Misterius (alluring half-lid)
      : faceStyle === 5
      ? 0.2 // W6: Genit Menggoda (playful wink far eye)
      : faceStyle === 6
      ? 1.3 // W7: Fokus Elit (sharp battle gaze)
      : -1.1 // W8: Semangat Sakura (extra bright)
    : faceStyle === 1
    ? 2.2 // P2: Dingin Stoik
    : faceStyle === 2
    ? -0.7 // P3: Ceria Semangat
    : faceStyle === 3
    ? 1.5 // P4: Garang Liar
    : faceStyle === 4
    ? 1.2 // P5: Tegas Veteran
    : faceStyle === 5
    ? 2.5 // P6: Senyum Licik
    : faceStyle === 6
    ? 1.4 // P7: Tatapan Tenang
    : faceStyle === 7
    ? 1.8 // P8: Misterius Bayangan
    : 0.7; // P1: Tajam Shonen

  const reactionLidDelta = isShocked
    ? -1.6
    : isExhausted
    ? 2.2
    : isAngry
    ? 0.9
    : isFocus
    ? 0.7
    : 0;

  const baseOpenLid = Math.max(-1.4, styleLidOffset + reactionLidDelta);
  const lidOffsetY = eyeDynamics
    ? baseOpenLid + (10.8 - baseOpenLid) * eyeDynamics.blinkAmount
    : isBlinking
    ? 10.6
    : baseOpenLid;
  const isEffectivelyBlinking = eyeDynamics ? eyeDynamics.blinkAmount > 0.78 : isBlinking;

  // =========================================================================
  // 3/4 ASYMMETRIC PERSPECTIVE EYES (Near-Left Wide + Far-Right Foreshortened)
  // =========================================================================
  const render34Eye = (which: 'near' | 'far') => {
    const isNear = which === 'near';
    // Near eye (left side facing viewer) vs Far eye (right side wrapping 3/4 curve)
    const cx = isNear ? 84.4 : 103.1;
    const irisCx = isNear ? 85.4 : 103.7; // gaze locks forward right!

    // Wincing 3/4 Pain Eyes (> <)
    if (isHurt) {
      const d = isNear
        ? 'M77.5 47.4 L89.5 51.4 L78.2 55.2'
        : 'M107.4 47.6 L99.4 51.2 L106.8 54.6';
      return (
        <g key={which}>
          <path
            d={d}
            fill="none"
            stroke={ink}
            strokeWidth={isHd ? 2.5 : 2.25}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );
    }

    // Female W6 ("Genit Menggoda"): Playful winking far eye when not angry/shocked/focused
    if (isFemale && faceStyle === 5 && !isNear && !isAngry && !isShocked && !isFocus && !isExhausted) {
      return (
        <g key={which}>
          <path
            d="M98.8 50.8 Q103.4 46.8 107.8 50.4"
            fill="none"
            stroke={ink}
            strokeWidth={isHd ? 2.35 : 2.1}
            strokeLinecap="round"
          />
          <path
            d="M107.4 49.8 L109.6 48.2"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinecap="round"
          />
        </g>
      );
    }

    const sleekFemale = isFemale;
    const femaleCatEye = isFemale && (faceStyle === 2 || faceStyle === 6);
    const femaleTareme = isFemale && (faceStyle === 3 || faceStyle === 1);
    const femaleStarGlint = isFemale && (faceStyle === 0 || faceStyle === 7);
    const fierceShape =
      (!isFemale && (isAngry || faceStyle === 3 || faceStyle === 0 || isFocus)) ||
      (isFemale && (isAngry || faceStyle === 2 || faceStyle === 6));
    const wideBright =
      (isFemale && !femaleCatEye && faceStyle !== 4) ||
      (!isFemale && faceStyle === 2) ||
      isShocked;

    const halfW = isNear ? (isFemale ? 7.3 : 6.4) : isFemale ? 4.65 : 4.0;
    const leftX = cx - halfW;
    const rightX = cx + halfW;

    // Sword x Staff contrast: Female = tall luminous expressive anime eyes; Male = sharp sleek shonen gaze
    const eyeTopY = isFemale
      ? femaleCatEye
        ? 46.0
        : faceStyle === 4
        ? 46.3
        : 44.8
      : wideBright
      ? 46.2
      : 47.6;
    const eyeBotY = isFemale
      ? femaleCatEye
        ? 54.6
        : 55.6
      : wideBright
      ? 55.0
      : 53.4;
    const midY = (eyeTopY + eyeBotY) / 2 + 0.15;

    // Slight inward tilt toward nose bridge (x=96.5), modulated by Tareme (gentle droop) vs Tsurime (cat-eye lift)
    const outerDrop = isNear
      ? femaleCatEye
        ? 0.25
        : femaleTareme
        ? 2.25
        : fierceShape
        ? 0.35
        : isFemale
        ? 1.55
        : 1.0
      : femaleCatEye
      ? 0.15
      : femaleTareme
      ? 2.0
      : fierceShape
      ? 0.2
      : isFemale
      ? 1.35
      : 0.9;
    const innerDrop = femaleTareme ? 0.95 : fierceShape ? 2.45 : isFemale ? 1.35 : 1.75;
    const topLeftY = isNear ? eyeTopY + outerDrop : eyeTopY + innerDrop;
    const topRightY = isNear ? eyeTopY + innerDrop : eyeTopY + outerDrop;

    const scleraPath = `M${leftX} ${topLeftY} Q${cx} ${eyeTopY - (isFemale ? 2.1 : wideBright ? 1.4 : 0.5)} ${rightX} ${topRightY} L${rightX - (isNear ? 0.45 : 0.25)} ${eyeBotY - 0.5} Q${cx} ${eyeBotY + (isWinSmirk ? -0.4 : isFemale ? 0.8 : 0.3)} ${leftX + (isNear ? 0.85 : 0.35)} ${eyeBotY - 0.6} Z`;

    const upperLashPath = isNear
      ? `M${leftX - (isFemale ? 3.1 : 1.1)} ${topLeftY - (isFemale ? 0.95 : 0.35)} Q${cx - 0.4} ${eyeTopY - (isFemale ? 3.05 : wideBright ? 2.1 : 1.2)} ${rightX + 0.55} ${topRightY - 0.25} L${rightX - 0.15} ${topRightY + (isFemale ? 1.4 : 1.05)} Q${cx} ${eyeTopY + (isFemale ? 0.2 : 0.5)} ${leftX + 0.45} ${topLeftY + (isFemale ? 1.85 : 1.25)} Z`
      : `M${leftX - 0.3} ${topLeftY - 0.1} Q${cx + 0.3} ${eyeTopY - (isFemale ? 2.5 : wideBright ? 1.8 : 1.05)} ${rightX + (isFemale ? 2.25 : 0.8)} ${topRightY - (isFemale ? 1.0 : 0.5)} L${rightX - 0.15} ${topRightY + (isFemale ? 1.45 : 1.1)} Q${cx} ${eyeTopY + (isFemale ? 0.2 : 0.5)} ${leftX + 0.2} ${topLeftY + 1.0} Z`;

    const irisRx = isNear
      ? isShocked
        ? 2.35
        : isFemale
        ? femaleStarGlint
          ? 3.95
          : 3.75
        : wideBright
        ? 3.4
        : 3.0
      : isShocked
      ? 1.8
      : isFemale
      ? femaleStarGlint
        ? 2.8
        : 2.65
      : wideBright
      ? 2.45
      : 2.15;
    const irisRy = isShocked ? 2.6 : isFemale ? (femaleStarGlint ? 4.55 : 4.35) : wideBright ? 3.7 : 3.2;
    const pupilR = (isShocked ? 0.9 : isAngry || (!isFemale && faceStyle === 3) ? 1.2 : isFemale ? 1.7 : 1.45) * (isNear ? 1 : 0.85);
    const irisCy = midY + (isExhausted ? 0.55 : 0.05);

    const eyeClipId = `eclip_${uid}_${which}`;
    const lidMinX = leftX - 2.5;
    const lidW = rightX - leftX + 5;
    const lidH = 12.5;

    // 3-Depth Optical Parallax when 30 FPS procedural eyeDynamics is supplied:
    // Layer 1 (Iris): tracks gaze within foreshortened 3/4 socket
    // Layer 2 (Pupil): +16% deeper concave parallax & expression-aware dilation
    // Layer 3 (Corneal Shine): floats on curved eye surface with studio light azimuth + twinkle
    const useProceduralEye = Boolean(eyeDynamics);
    const gazeMaxX = isNear ? 2.15 : 1.45;
    const gazeMaxY = 1.25;
    const irisShiftX = eyeDynamics ? eyeDynamics.gazeX * gazeMaxX : 0;
    const irisShiftY = eyeDynamics ? eyeDynamics.gazeY * gazeMaxY : 0;
    const pupilLocalX = eyeDynamics ? irisShiftX * 0.16 : 0;
    const pupilLocalY = eyeDynamics ? irisShiftY * 0.16 : 0;
    const effectivePupilR = pupilR * (eyeDynamics ? eyeDynamics.pupilDilation : 1);
    const causticShiftX = eyeDynamics ? -eyeDynamics.shineShiftX * 0.32 : 0;

    // Corneal catchlights sit on the front surface, so they partially lag behind iris rotation
    // while sliding smoothly with studioLightAngle and head rotation!
    const shineOffsetX = eyeDynamics
      ? eyeDynamics.shineShiftX * (isNear ? 1.12 : 0.76) +
        eyeDynamics.shineJitterX * (isNear ? 1 : 0.75) -
        irisShiftX * 0.5
      : 0;
    const shineOffsetY = eyeDynamics
      ? eyeDynamics.shineShiftY * 0.72 +
        eyeDynamics.shineJitterY -
        irisShiftY * 0.5
      : 0;
    const shinePulse = eyeDynamics ? eyeDynamics.shinePulse : 1;
    const starTwinkle = eyeDynamics ? eyeDynamics.starTwinkle : 0.9;
    const tearGleam = eyeDynamics ? eyeDynamics.tearGleam : 0.58;

    return (
      <g key={which}>
        <defs>
          <clipPath id={eyeClipId}>
            <path d={scleraPath} />
          </clipPath>
        </defs>

        {/* Soft Painterly Luminous Sclera (Cool Upper Lid Shade -> Crisp Ivory White) */}
        <path d={scleraPath} fill={`url(#${scleraGradId})`} />

        <g clipPath={`url(#${eyeClipId})`}>
          {/* Soft Cool-Lavender Upper Sclera Cast Shadow */}
          <rect
            x={lidMinX}
            y={eyeTopY - 3}
            width={lidW}
            height={fierceShape ? 4.5 : 3.7}
            fill="#64748B"
            opacity={eyeDynamics ? (0.3 + eyeDynamics.blinkAmount * 0.22).toFixed(2) : '0.30'}
          />

          <g
            className={!useProceduralEye && canAnimateFace && !isExhausted ? 'anime-pupil-saccade' : undefined}
            transform={
              useProceduralEye
                ? `translate(${irisShiftX.toFixed(2)}, ${irisShiftY.toFixed(2)})`
                : undefined
            }
          >
          <g
            className={isTremor ? 'anime-pupil-group anime-tremor' : 'anime-pupil-group'}
            data-tremor-tier={pupilTremor.tier}
            style={
              isTremor
                ? ({
                    '--pupil-jitter-x': `${(pupilTremor.jitterX * (isNear ? 1 : 0.78)).toFixed(3)}px`,
                    '--pupil-jitter-y': `${(pupilTremor.jitterY * (isNear ? 1 : 0.9)).toFixed(3)}px`,
                    '--pupil-tremor-duration': `${pupilTremor.durationSec}s`,
                  } as React.CSSProperties)
                : undefined
            }
          >
            {/* Genshin / Ufotable 4-Layer Gemstone Iris */}
            <ellipse
              cx={irisCx}
              cy={irisCy}
              rx={irisRx}
              ry={irisRy}
              fill={`url(#${irisGradId})`}
              stroke={eyeInk}
              strokeWidth="1.25"
            />
            {/* Delicate Radial Gemstone Iris Filaments */}
            <g stroke={irisGlow} strokeWidth="0.48" opacity="0.48" strokeLinecap="round">
              <line x1={irisCx - irisRx * 0.72} y1={irisCy - irisRy * 0.1} x2={irisCx - irisRx * 0.28} y2={irisCy} />
              <line x1={irisCx + irisRx * 0.72} y1={irisCy - irisRy * 0.1} x2={irisCx + irisRx * 0.28} y2={irisCy} />
              <line x1={irisCx - irisRx * 0.48} y1={irisCy + irisRy * 0.62} x2={irisCx - irisRx * 0.18} y2={irisCy + irisRy * 0.2} />
              <line x1={irisCx + irisRx * 0.48} y1={irisCy + irisRy * 0.62} x2={irisCx + irisRx * 0.18} y2={irisCy + irisRy * 0.2} />
            </g>
            {/* Signature Luminous Lower Gemstone Caustic Crescent (Refracts opposite light angle) */}
            <g transform={useProceduralEye ? `translate(${causticShiftX.toFixed(2)}, 0)` : undefined}>
              <path
                d={`M${irisCx - irisRx * 0.72} ${irisCy + irisRy * 0.22} Q${irisCx} ${irisCy + irisRy * 1.02} ${irisCx + irisRx * 0.72} ${irisCy + irisRy * 0.22} Q${irisCx} ${irisCy + irisRy * 0.56} ${irisCx - irisRx * 0.72} ${irisCy + irisRy * 0.22} Z`}
                fill={irisGlow}
                opacity={isExhausted ? 0.36 : faceStyle === 7 || isFocus ? 1 : 0.92}
              />
              {/* Translucent Inner Pearl Rim Arc */}
              {!isExhausted && (
                <path
                  d={`M${irisCx - irisRx * 0.52} ${irisCy + irisRy * 0.52} Q${irisCx} ${irisCy + irisRy * 0.86} ${irisCx + irisRx * 0.52} ${irisCy + irisRy * 0.52}`}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="0.76"
                  strokeLinecap="round"
                  opacity={(0.74 * Math.min(1.15, shinePulse)).toFixed(2)}
                />
              )}
            </g>
            {/* Deep Concave Jewel Core Pupil with 1.16x Parallax & Expression Dilation */}
            <circle
              cx={(irisCx + pupilLocalX).toFixed(2)}
              cy={(irisCy + pupilLocalY).toFixed(2)}
              r={effectivePupilR.toFixed(2)}
              fill="#0B0912"
              stroke={irisGlow}
              strokeWidth="0.4"
              strokeOpacity="0.62"
            />

            {/* Upper Lid Iris Cast Shadow Band (Deep Top Depth) */}
            <rect
              x={irisCx - irisRx - 1}
              y={eyeTopY - 2 - irisShiftY * 0.65}
              width={irisRx * 2 + 2}
              height={fierceShape ? 4.8 : 3.9}
              fill={eyeInk}
              opacity="0.36"
            />

            {/* Dynamic Corneal Specular Eye Shine + Soft Bloom + 4-Point Genshin Star Glint + Wet Tear-Line */}
            {!isExhausted && (
              <g
                className={!useProceduralEye && canAnimateFace ? 'anime-eye-shine-dynamic' : undefined}
                transform={
                  useProceduralEye
                    ? `translate(${shineOffsetX.toFixed(2)}, ${shineOffsetY.toFixed(2)})`
                    : undefined
                }
              >
                {/* Soft Corneal Gloss Halo */}
                <ellipse
                  cx={irisCx - irisRx * 0.38}
                  cy={irisCy - irisRy * 0.34}
                  rx={(isNear ? (wideBright ? 2.15 : 1.82) : 1.38) * shinePulse}
                  ry={(isNear ? (wideBright ? 1.85 : 1.56) : 1.24) * shinePulse}
                  fill="#FFFFFF"
                  opacity="0.28"
                />
                {/* Primary Slanted Corneal Key Catchlight */}
                <ellipse
                  cx={irisCx - irisRx * 0.38}
                  cy={irisCy - irisRy * 0.34}
                  rx={(isNear ? (wideBright ? 1.52 : 1.26) : 0.96) * Math.min(1.14, shinePulse)}
                  ry={(isNear ? (wideBright ? 1.28 : 1.08) : 0.86) * Math.min(1.14, shinePulse)}
                  fill="#FFFFFF"
                  opacity="0.98"
                />
                {/* Secondary Opposite Corneal Droplet */}
                <circle
                  cx={irisCx + irisRx * 0.36}
                  cy={irisCy + irisRy * 0.38}
                  r={(isNear ? 0.74 : 0.52) * Math.min(1.12, shinePulse)}
                  fill="#FFFFFF"
                  opacity="0.95"
                />
                {/* Living 4-Point Genshin Impact Star Twinkle */}
                {isNear && (
                  <g
                    transform={
                      useProceduralEye
                        ? `translate(${(irisCx + irisRx * 0.28).toFixed(2)}, ${(irisCy - irisRy * 0.32).toFixed(2)}) scale(${(0.84 + starTwinkle * 0.24).toFixed(2)}) translate(${(-(irisCx + irisRx * 0.28)).toFixed(2)}, ${(-(irisCy - irisRy * 0.32)).toFixed(2)})`
                        : undefined
                    }
                  >
                    <path
                      className={!useProceduralEye && canAnimateFace ? 'anime-eye-star-twinkle' : undefined}
                      d={`M${irisCx + irisRx * 0.28} ${irisCy - irisRy * 0.58} L${irisCx + irisRx * 0.34} ${irisCy - irisRy * 0.38} L${irisCx + irisRx * 0.50} ${irisCy - irisRy * 0.32} L${irisCx + irisRx * 0.34} ${irisCy - irisRy * 0.26} L${irisCx + irisRx * 0.28} ${irisCy - irisRy * 0.08} L${irisCx + irisRx * 0.22} ${irisCy - irisRy * 0.26} L${irisCx + irisRx * 0.06} ${irisCy - irisRy * 0.32} L${irisCx + irisRx * 0.22} ${irisCy - irisRy * 0.38} Z`}
                      fill="#FFFFFF"
                      opacity={Math.min(1, starTwinkle).toFixed(2)}
                    />
                  </g>
                )}
              </g>
            )}
          </g>
          </g>

          {/* Delicate Watery Lower Tear-Line Specular Gleam (Anchored to Lower Socket Rim) */}
          {!isExhausted && (
            <path
              d={`M${cx - halfW * 0.56} ${eyeBotY - 1.1} Q${cx} ${eyeBotY - 0.3} ${cx + halfW * 0.54} ${eyeBotY - 1.15}`}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="0.62"
              strokeLinecap="round"
              opacity={tearGleam.toFixed(2)}
            />
          )}

          {/* Clipped Sliding Upper Eyelid (30 FPS Direct Sweep when eyeDynamics active) */}
          <g
            className={!useProceduralEye && canAnimateFace ? 'anime-eyelid-slide' : undefined}
            transform={useProceduralEye ? `translate(0, ${lidOffsetY.toFixed(2)})` : undefined}
            style={!useProceduralEye ? { transform: `translateY(${lidOffsetY}px)` } : undefined}
          >
            <rect x={lidMinX} y={eyeTopY - lidH + 0.5} width={lidW} height={lidH} fill={`url(#${skinGradId})`} />
            <line
              x1={lidMinX}
              y1={eyeTopY + 0.5}
              x2={lidMinX + lidW}
              y2={eyeTopY + 0.5}
              stroke={eyeInk}
              strokeWidth={isEffectivelyBlinking ? 2.15 : 1.4}
            />
          </g>
        </g>

        {/* Bold Calligraphic Kimetsu-Style Upper Eyelash + Subtle Warm Lash Arch Accent */}
        <path d={upperLashPath} fill={eyeInk} />
        <path
          d={`M${leftX + 1.8} ${eyeTopY - 0.5} Q${cx} ${eyeTopY - 1.7} ${rightX - 1.6} ${eyeTopY + 0.2}`}
          fill="none"
          stroke={painterly.hairDipTip}
          strokeWidth="0.62"
          opacity="0.46"
          strokeLinecap="round"
        />

        {/* Calligraphic Winged Eyelash Flicks (Tapered Ufotable Sweep) */}
        {sleekFemale && (
          <g>
            <path
              d={
                isNear
                  ? `M${leftX - 2.1} ${topLeftY - 0.1} L${leftX - 4.8} ${topLeftY - 2.1} M${leftX - 1.2} ${topLeftY + 1.4} L${leftX - 3.4} ${topLeftY + 0.5}`
                  : `M${rightX + 1.4} ${topRightY - 0.1} L${rightX + 3.4} ${topRightY - 1.8} M${rightX + 0.9} ${topRightY + 1.3} L${rightX + 2.4} ${topRightY + 0.4}`
              }
              stroke={eyeInk}
              strokeWidth={isHd ? 1.55 : 1.35}
              strokeLinecap="round"
            />
            {isFemale && (
              <path
                d={
                  isNear
                    ? `M${leftX + 0.4} ${eyeBotY - 0.9} L${leftX - 1.3} ${eyeBotY + 0.4}`
                    : `M${rightX - 0.4} ${eyeBotY - 0.8} L${rightX + 1.0} ${eyeBotY + 0.3}`
                }
                stroke={eyeInk}
                strokeWidth="0.95"
                strokeLinecap="round"
                opacity="0.76"
              />
            )}
          </g>
        )}

        {/* Refined Double-Eyelid Crease (Futae) in Warm Skin-Tinted Lineart */}
        <path
          d={`M${leftX + 1.2} ${eyeTopY - 1.4} Q${cx} ${eyeTopY - (wideBright ? 3.3 : 2.2)} ${rightX - 1.0} ${eyeTopY + 0.3}`}
          fill="none"
          stroke={skinInk}
          strokeWidth="0.75"
          opacity="0.68"
          strokeLinecap="round"
        />

        {/* Delicate Lower Eyelid Rim & Subtle Warm Under-Eye Contour */}
        <path
          d={`M${leftX + 1.3} ${eyeBotY - 0.6} Q${cx} ${eyeBotY + 0.45} ${rightX - 1.2} ${eyeBotY - 0.5}`}
          fill="none"
          stroke={skinInk}
          strokeWidth={isHd ? 0.95 : 0.85}
          opacity="0.78"
          strokeLinecap="round"
        />
        <path
          d={`M${leftX + 2.4} ${eyeBotY + 0.9} Q${cx} ${eyeBotY + 1.7} ${rightX - 2.2} ${eyeBotY + 0.9}`}
          fill="none"
          stroke={painterly.skinSss}
          strokeWidth="0.8"
          opacity="0.42"
          strokeLinecap="round"
        />
      </g>
    );
  };

  // =========================================================================
  // 3/4 ASYMMETRIC EYEBROWS (Face Style Identity + Battle Reaction Override)
  // =========================================================================
  const render34Eyebrows = () => {
    const sw = isFemale ? (isHd ? 1.45 : 1.32) : faceStyle === 4 ? 1.7 : isHd ? 2.65 : 2.45;

    // Transient battle overrides
    if (isAngry) {
      return (
        <g>
          <path d="M75.5 41.2 L91.8 46.8" stroke={ink} strokeWidth={sw + 0.35} strokeLinecap="round" />
          <path d="M108.5 41.8 L98.5 46.6" stroke={ink} strokeWidth={sw + 0.2} strokeLinecap="round" />
          <path d="M93.6 45.2 L94.2 47.6 M96.6 45.2 L96.2 47.5" stroke={ink} strokeWidth="0.95" opacity="0.65" />
        </g>
      );
    }
    if (isHurt || isExhausted) {
      return (
        <g>
          <path d="M76.5 45.4 Q83.5 42.6 90.8 41.4" fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
          <path d="M108.2 44.8 Q103.5 42.4 98.8 41.4" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
        </g>
      );
    }
    if (isShocked) {
      return (
        <g>
          <path d="M76.5 42.0 Q83.5 37.8 90.8 41.0" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
          <path d="M108.0 41.8 Q103.5 38.2 98.8 41.0" fill="none" stroke={ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
        </g>
      );
    }
    if (isFocus) {
      return (
        <g>
          <path d="M75.8 42.2 L91.2 45.8" stroke={ink} strokeWidth={sw + 0.15} strokeLinecap="round" />
          <path d="M108.4 42.4 L98.6 45.6" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
        </g>
      );
    }

    // Gender-Separated 8 Female vs 8 Male Eyebrows in 3/4 Perspective
    if (isFemale) {
      switch (faceStyle) {
        case 0: // W1: Ceria Berbinar (upbeat arched)
          return (
            <g>
              <path d="M76.6 41.8 Q83.8 38.8 90.8 41.8" fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
              <path d="M107.8 41.4 Q103.4 39.2 98.8 41.8" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
            </g>
          );
        case 1: // W2: Anggun Elegan (graceful high slender arch)
          return (
            <g>
              <path d="M76.6 42.8 Q84.2 39.8 91.0 42.4" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
              <path d="M107.8 42.4 Q103.5 40.2 98.8 42.4" fill="none" stroke={ink} strokeWidth={sw * 0.86} strokeLinecap="round" />
            </g>
          );
        case 2: // W3: Tajam Tsundere (steep feisty slanted brows)
          return (
            <g>
              <path d="M76.2 41.2 L91.4 45.2" stroke={ink} strokeWidth={sw + 0.2} strokeLinecap="round" />
              <path d="M108.2 41.5 L98.6 45.0" stroke={ink} strokeWidth={sw + 0.1} strokeLinecap="round" />
            </g>
          );
        case 3: // W4: Lembut Teduh (soft gentle worried/sweet curve)
          return (
            <g>
              <path d="M76.8 44.0 Q83.8 41.6 90.6 41.4" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
              <path d="M107.8 43.6 Q103.4 41.8 98.8 41.4" fill="none" stroke={ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
            </g>
          );
        case 4: // W5: Kunoichi Misterius (sleek composed line)
          return (
            <g>
              <path d="M76.4 43.2 Q84.0 42.2 91.0 43.8" fill="none" stroke={ink} strokeWidth={sw * 0.95} strokeLinecap="round" />
              <path d="M108.0 43.0 Q103.4 42.2 98.8 43.6" fill="none" stroke={ink} strokeWidth={sw * 0.88} strokeLinecap="round" />
            </g>
          );
        case 5: // W6: Genit Menggoda (playful asymmetric lifted brow over wink)
          return (
            <g>
              <path d="M76.6 42.6 Q83.8 40.2 90.8 42.6" fill="none" stroke={ink} strokeWidth={sw * 0.95} strokeLinecap="round" />
              <path d="M108.0 40.8 Q103.4 38.8 98.6 41.8" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
            </g>
          );
        case 6: // W7: Fokus Elit (resolute battle kunoichi)
          return (
            <g>
              <path d="M76.0 42.0 L91.2 44.6" stroke={ink} strokeWidth={sw + 0.15} strokeLinecap="round" />
              <path d="M108.2 42.2 L98.6 44.5" stroke={ink} strokeWidth={sw + 0.05} strokeLinecap="round" />
            </g>
          );
        case 7: // W8: Semangat Sakura (bright expressive curve)
        default:
          return (
            <g>
              <path d="M76.5 41.5 Q83.8 38.4 91.0 41.6" fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
              <path d="M107.8 41.2 Q103.4 39.0 98.8 41.6" fill="none" stroke={ink} strokeWidth={sw * 0.9} strokeLinecap="round" />
            </g>
          );
      }
    }

    // 8 Male Face Style Eyebrows in 3/4 perspective
    switch (faceStyle) {
      case 1: // P2: Dingin Stoik (flat cool brows)
        return (
          <g>
            <path d="M76.4 43.4 L90.8 44.4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.2 43.4 L98.8 44.3" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
      case 2: // P3: Ceria Semangat (lifted upbeat brows)
        return (
          <g>
            <path d="M76.5 42.2 Q83.6 39.4 90.8 42.0" fill="none" stroke={ink} strokeWidth={sw * 0.95} strokeLinecap="round" />
            <path d="M107.8 41.8 Q103.2 39.6 98.8 42.0" fill="none" stroke={ink} strokeWidth={sw * 0.88} strokeLinecap="round" />
          </g>
        );
      case 3: // P4: Garang Liar (fierce steep brows)
        return (
          <g>
            <path d="M75.4 41.4 L91.6 46.4" stroke={ink} strokeWidth={sw + 0.3} strokeLinecap="round" />
            <path d="M108.5 41.8 L98.6 46.2" stroke={ink} strokeWidth={sw + 0.1} strokeLinecap="round" />
          </g>
        );
      case 4: // P5: Tegas Veteran (thick resolute veteran brows)
        return (
          <g>
            <path d="M75.6 42.6 L91.2 44.6" stroke={ink} strokeWidth={sw + 0.35} strokeLinecap="round" />
            <path d="M108.4 42.6 L98.6 44.4" stroke={ink} strokeWidth={sw + 0.2} strokeLinecap="round" />
          </g>
        );
      case 5: // P6: Senyum Licik (asymmetric confident raised brow)
        return (
          <g>
            <path d="M76.4 43.6 Q83.5 41.8 91.0 44.4" fill="none" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.2 41.2 Q103.5 39.6 98.6 43.2" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
      case 6: // P7: Tatapan Tenang (calm relaxed curve)
        return (
          <g>
            <path d="M76.8 43.2 Q84.0 42.0 90.6 43.2" fill="none" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
            <path d="M107.6 43.0 Q103.2 42.0 98.8 43.2" fill="none" stroke={ink} strokeWidth={sw * 0.85} strokeLinecap="round" />
          </g>
        );
      case 7: // P8: Misterius Bayangan (sharp low shadow brow)
        return (
          <g>
            <path d="M76.0 42.8 L91.2 45.4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.4 42.8 L98.6 45.2" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
      case 0: // P1: Tajam Shonen (classic Ninja Saga determined brow)
      default:
        return (
          <g>
            <path d="M76.0 42.2 L91.2 45.4" stroke={ink} strokeWidth={sw} strokeLinecap="round" />
            <path d="M108.3 42.4 L98.6 45.2" stroke={ink} strokeWidth={sw * 0.92} strokeLinecap="round" />
          </g>
        );
    }
  };

  // =========================================================================
  // 3/4 SHIFTED MOUTH (Centered under nose at x=95.5; hidden if wearing Mask)
  // =========================================================================
  const render34Mouth = () => {
    if (coversLowerFace) return null;

    if (isAngry) {
      return (
        <g>
          <path
            d="M89.2 63.0 Q95.6 61.2 101.2 63.0 L100.2 67.6 Q95.4 68.8 90.2 67.4 Z"
            fill="#7F1D1D"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <path d="M90.3 63.2 Q95.5 62.4 100.4 63.2 L99.9 64.8 L90.8 64.8 Z" fill="#FFFFFF" />
          <path d="M92.0 66.8 Q95.5 65.5 98.8 66.8 Q95.5 68.1 92.0 66.8 Z" fill="#FB7185" opacity="0.85" />
        </g>
      );
    }
    if (isHurt) {
      return (
        <g>
          <path
            d="M89.6 63.8 Q95.5 62.4 100.8 63.8 L100.0 66.5 Q95.4 65.8 90.4 66.5 Z"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          <line x1="93.2" y1="63.3" x2="93.2" y2="66.1" stroke={ink} strokeWidth="0.85" opacity="0.58" />
          <line x1="96.2" y1="63.2" x2="96.2" y2="66.0" stroke={ink} strokeWidth="0.85" opacity="0.58" />
          <line x1="98.6" y1="63.4" x2="98.6" y2="66.0" stroke={ink} strokeWidth="0.85" opacity="0.58" />
        </g>
      );
    }
    if (isShocked) {
      return (
        <g>
          <ellipse cx="95.6" cy="64.8" rx="2.9" ry="3.4" fill="#7F1D1D" stroke={ink} strokeWidth="1.45" />
          <ellipse cx="95.6" cy="66.3" rx="1.6" ry="1.0" fill="#FB7185" opacity="0.72" />
        </g>
      );
    }
    if (isExhausted) {
      return (
        <path
          d="M91.4 65.2 Q95.6 63.0 99.6 65.2 Q95.6 66.8 91.4 65.2 Z"
          fill="#7F1D1D"
          stroke={ink}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      );
    }
    if (isWinSmirk) {
      return (
        <g>
          <path
            d="M89.5 64.2 Q96.0 66.5 101.6 61.6"
            fill="none"
            stroke={ink}
            strokeWidth="1.85"
            strokeLinecap="round"
          />
          <path d="M93.5 67.3 Q95.8 68.0 97.6 67.1" fill="none" stroke={ink} strokeWidth="0.85" opacity="0.4" />
        </g>
      );
    }

    // 8 Dedicated Female (Kunoichi) vs 8 Male (Shinobi) Mouths in 3/4 Perspective
    if (isFemale) {
      switch (faceStyle) {
        case 1: // W2: Anggun Elegan (poised gentle rose-tinted smile)
          return (
            <g>
              <path d="M91.4 63.8 Q95.7 65.8 100.0 63.2" fill="none" stroke={ink} strokeWidth="1.45" strokeLinecap="round" />
              <path d="M93.4 65.3 Q95.7 66.2 98.0 65.2" fill="none" stroke="#F43F5E" strokeWidth="1.45" opacity="0.52" strokeLinecap="round" />
            </g>
          );
        case 2: // W3: Tajam Tsundere (confident pouty slight curve)
          return (
            <g>
              <path d="M91.6 64.5 Q95.6 63.5 99.6 64.3" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
              <path d="M93.8 66.3 Q95.6 66.8 97.4 66.3" fill="none" stroke="#FB7185" strokeWidth="1.15" opacity="0.48" strokeLinecap="round" />
            </g>
          );
        case 3: // W4: Lembut Teduh (warm serene soft smile)
          return (
            <g>
              <path d="M91.6 63.8 Q95.7 66.4 99.8 63.5" fill="none" stroke={ink} strokeWidth="1.42" strokeLinecap="round" />
              <path d="M93.9 66.2 Q95.7 66.9 97.5 66.2" fill="none" stroke="#FB7185" strokeWidth="1.2" opacity="0.46" strokeLinecap="round" />
            </g>
          );
        case 4: // W5: Kunoichi Misterius (composed cool rose-glossed line)
          return (
            <g>
              <path d="M92.0 64.2 Q95.8 64.5 99.5 63.6" fill="none" stroke={ink} strokeWidth="1.45" strokeLinecap="round" />
              <path d="M93.6 65.7 Q95.8 66.4 98.0 65.6" fill="none" stroke="#E11D48" strokeWidth="1.45" opacity="0.46" strokeLinecap="round" />
            </g>
          );
        case 5: // W6: Genit Menggoda (playful cat-grin ω)
          return (
            <g>
              <path
                d="M90.4 63.6 Q93.1 66.0 95.5 64.0 Q97.9 66.0 100.6 63.2"
                fill="none"
                stroke={ink}
                strokeWidth="1.55"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M94.2 66.4 Q95.6 67.1 97.1 66.4" fill="none" stroke="#FB7185" strokeWidth="1.1" opacity="0.5" strokeLinecap="round" />
            </g>
          );
        case 6: // W7: Fokus Elit (poised cool slight smirk)
          return (
            <g>
              <path d="M91.2 64.2 Q95.9 65.2 100.4 62.6" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
              <path d="M93.8 66.4 Q95.8 67.0 97.6 66.3" fill="none" stroke="#F43F5E" strokeWidth="1.1" opacity="0.42" strokeLinecap="round" />
            </g>
          );
        case 7: // W8: Semangat Sakura (bright energetic smile with tiny cute fang)
          return (
            <g>
              <path
                d="M90.4 63.1 Q95.6 64.6 100.6 62.6 Q99.3 67.2 95.4 67.2 Q91.7 67.1 90.4 63.1 Z"
                fill="#BE123C"
                stroke={ink}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <path d="M92.4 66.4 Q95.5 65.1 98.4 66.4 Q95.5 67.4 92.4 66.4 Z" fill="#FDA4AF" opacity="0.9" />
              <polygon points="97.4,63.3 99.0,62.8 98.3,64.8" fill="#FFFFFF" />
            </g>
          );
        case 0: // W1: Ceria Berbinar (sweet rosy open anime smile)
        default:
          return (
            <g>
              <path
                d="M90.8 63.2 Q95.6 64.8 100.4 62.9 Q99.1 66.8 95.5 66.9 Q92.0 66.8 90.8 63.2 Z"
                fill="#E11D48"
                stroke={ink}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <path d="M91.6 63.5 Q95.6 64.4 99.6 63.3 L99.1 64.5 L92.1 64.5 Z" fill="#FFFFFF" />
              <path d="M93.0 66.2 Q95.5 65.3 98.0 66.2" fill="none" stroke="#FDA4AF" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          );
      }
    }

    // 8 Dedicated Male (Shinobi) Mouths in 3/4 Perspective
    switch (faceStyle) {
      case 1: // P2: Dingin Stoik
      case 7: // P8: Misterius Bayangan
        return (
          <g>
            <path d="M91.4 64.4 Q95.6 64.1 99.5 64.0" fill="none" stroke={ink} strokeWidth="1.65" strokeLinecap="round" />
            <path d="M93.8 66.8 Q95.6 67.2 97.4 66.7" fill="none" stroke={ink} strokeWidth="0.8" opacity="0.36" />
          </g>
        );
      case 2: // P3: Ceria Semangat (energetic open shonen smile)
        return (
          <g>
            <path
              d="M89.8 63.2 Q95.6 64.8 101.2 62.6 Q99.6 67.8 95.4 67.8 Q91.2 67.6 89.8 63.2 Z"
              fill="#9F1239"
              stroke={ink}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path d="M90.6 63.5 Q95.6 64.5 100.4 63.2 L99.8 64.8 L91.2 64.8 Z" fill="#FFFFFF" />
          </g>
        );
      case 3: // P4: Garang Liar (feral grinning fang)
        return (
          <g>
            <path
              d="M89.0 64.4 Q95.6 66.6 101.8 61.8"
              fill="none"
              stroke={ink}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
            <polygon points="97.4,64.2 99.4,63.3 98.6,66.0" fill="#FFFFFF" stroke={ink} strokeWidth="0.9" />
          </g>
        );
      case 4: // P5: Tegas Veteran (firm weathered straight set mouth)
        return (
          <g>
            <path d="M90.0 64.6 Q95.4 63.8 100.4 64.4" fill="none" stroke={ink} strokeWidth="1.85" strokeLinecap="round" />
            <path d="M93.2 67.0 Q95.5 67.4 97.8 66.9" fill="none" stroke={ink} strokeWidth="0.95" opacity="0.45" />
          </g>
        );
      case 5: // P6: Senyum Licik (sideways cocky smirk)
        return (
          <g>
            <path d="M89.6 64.4 Q95.8 66.0 101.8 61.5" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M88.8 63.6 L90.2 64.8" stroke={ink} strokeWidth="1.1" strokeLinecap="round" opacity="0.7" />
          </g>
        );
      case 6: // P7: Tatapan Tenang
        return (
          <path d="M91.2 64.2 Q95.6 65.2 99.8 63.8" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
        );
      case 0: // P1: Tajam Shonen (classic confident Ninja Saga slight smirk)
      default:
        return (
          <g>
            <path d="M90.4 64.4 Q95.8 65.2 100.8 62.9" fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" />
            <path d="M93.6 66.8 Q95.6 67.4 97.6 66.8" fill="none" stroke={ink} strokeWidth="0.8" opacity="0.38" />
          </g>
        );
    }
  };

  // =========================================================================
  // 6 FACE ACCESSORIES IN 3/4 PERSPECTIVE
  // =========================================================================
  const renderFaceAccessory = () => {
    switch (accessory) {
      case 'masker':
        return (
          <g>
            {/* Half-face Shinobi Cloth Mask wrapping 3/4 nose bridge & jawline */}
            <path
              d="M69.2 54.5 Q83.5 57.6 98.4 55.2 Q105.2 54.6 109.2 54.8 L106.4 64.5 L96.4 74.8 L76.2 67.2 L70.2 57.5 Z"
              fill="#1E2433"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            {/* 2-Step Cel Shadow on Back Half of Mask */}
            <path
              d="M69.6 55.2 Q76.5 57.0 82.0 57.4 L82.8 69.8 L76.2 67.2 L70.2 57.5 Z"
              fill="#111622"
              opacity="0.78"
            />
            {/* Crisp Cloth Nose-Bridge Highlight Fold */}
            <path
              d="M84.0 59.5 Q94.5 60.8 104.2 58.2"
              fill="none"
              stroke="#64748B"
              strokeWidth="1.25"
              opacity="0.55"
              strokeLinecap="round"
            />
            <path
              d="M86.0 64.8 Q95.2 66.2 103.0 63.4"
              fill="none"
              stroke="#090D16"
              strokeWidth="1.15"
              opacity="0.6"
              strokeLinecap="round"
            />
          </g>
        );
      case 'luka_mata':
        return (
          <g>
            <path
              d="M82.4 40.6 L85.8 60.2"
              stroke="#991B1B"
              strokeWidth="2.0"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M81.5 45.4 L85.2 44.8 M82.6 56.2 L86.4 55.6"
              stroke="#7F1D1D"
              strokeWidth="1.0"
              strokeLinecap="round"
              opacity="0.78"
            />
          </g>
        );
      case 'luka_pipi':
        return (
          <g stroke="#991B1B" strokeLinecap="round" opacity="0.86">
            <path d="M74.4 56.2 L82.8 62.6" strokeWidth="1.9" />
            <path d="M81.6 55.6 L75.4 63.0" strokeWidth="1.75" />
          </g>
        );
      case 'tanda_klan':
        return (
          <g stroke="#7C2D12" strokeWidth="1.35" strokeLinecap="round" opacity="0.78">
            {/* Near cheek clan whiskers/marks */}
            <path d="M75.0 56.6 L82.4 57.6" />
            <path d="M74.6 59.2 L82.0 60.0" />
            <path d="M75.4 61.8 L81.8 62.4" />
            {/* Far cheek foreshortened clan marks */}
            <path d="M103.2 57.4 L108.0 56.8" />
            <path d="M103.0 59.8 L107.4 59.2" />
            <path d="M102.6 62.0 L106.4 61.6" />
          </g>
        );
      case 'perban_hidung':
        return (
          <g>
            <path
              d="M88.5 55.2 L103.8 53.2 L104.5 57.4 L89.2 59.4 Z"
              fill="#F8FAFC"
              stroke={ink}
              strokeWidth="1.35"
              strokeLinejoin="round"
            />
            <rect
              x="94.4"
              y="54.2"
              width="4.4"
              height="3.8"
              rx="0.6"
              transform="rotate(-7 96.6 56.1)"
              fill="#E2E8F0"
            />
          </g>
        );
      case 'menpo_besi':
        return (
          <g>
            {/* Armored Samurai Forged Steel Menpo Half-Mask with Maki-e Gold Fangs */}
            <path
              d="M69.0 54.0 Q84.0 57.5 98.8 54.8 Q105.6 54.0 109.6 54.6 L107.0 65.2 L96.4 75.5 L75.6 67.6 L69.8 57.5 Z"
              fill={`url(#${hgSteelGradId})`}
              stroke={painterly.metalInk}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            <path
              d="M69.6 54.8 L83.0 57.4 L83.4 70.6 L75.6 67.6 L69.8 57.5 Z"
              fill="#1E293B"
              opacity="0.62"
            />
            {/* Metallic cheek ridge & engraved gold samurai mouth-guard fangs */}
            <path
              d="M84.0 59.0 L105.0 57.6 M86.5 64.2 L104.0 62.6"
              stroke="#E2E8F0"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.78"
            />
            <path
              d="M89.2 66.8 L92.0 63.6 L95.0 66.8 L98.0 63.5 L100.8 66.4"
              fill="none"
              stroke={`url(#${hgGoldGradId})`}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <circle cx="77.2" cy="61.5" r="1.25" fill={`url(#${hgGoldGradId})`} stroke={painterly.goldInk} strokeWidth="0.7" />
          </g>
        );
      case 'pelindung_mata':
        return (
          <g>
            {/* Diagonal Tactical Shinobi Eyepatch over Near Eye with Gold Stud */}
            <path
              d="M68.4 43.2 L106.2 46.2"
              stroke={painterly.clothInk}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M74.8 44.5 Q84.2 42.6 92.2 46.2 L90.6 56.2 Q82.5 58.6 74.6 54.2 Z"
              fill={`url(#${hgLacquerGradId})`}
              stroke={painterly.metalInk}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path d="M77.4 46.6 L89.4 48.2" stroke={`url(#${hgGoldGradId})`} strokeWidth="1.05" opacity="0.72" />
            <circle cx="88.0" cy="51.2" r="1.25" fill={`url(#${hgGoldGradId})`} stroke={painterly.goldInk} strokeWidth="0.7" />
          </g>
        );
      case 'tidak_ada':
      default:
        return null;
    }
  };

  // =========================================================================
  // ENEMY-INSPIRED HEADGEAR (Back Layer & Front Layer)
  // =========================================================================
  const renderHeadgearBack = () => {
    if (headgear === 'tudung_bayangan') {
      return (
        <path
          d="M55 44 C52 14, 118 10, 120 44 L116 78 L62 78 Z"
          fill={shiftHexColor(norm.outfitPrimaryColor, -18)}
          stroke={painterly.clothInk}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      );
    }
    if (headgear === 'topi_ronin') {
      return (
        <ellipse
          cx="90"
          cy="34"
          rx="58"
          ry="13"
          fill={hgPrim ? shiftHexColor(hgPrim, -34) : '#7C532E'}
          stroke={painterly.goldInk}
          strokeWidth="1.55"
        />
      );
    }
    if (headgear === 'helm_samurai') {
      const samFill = hgPrim ? shiftHexColor(hgPrim, -12) : `url(#${hgLacquerGradId})`;
      const samTrim = hgAcc ?? `url(#${hgGoldGradId})`;
      return (
        <g>
          {/* Tiered Samurai Shikoro Neck-Guard Plates with Odoshi Lacing */}
          <path
            d="M54 44 L66 44 L68 74 L48 70 Z"
            fill={samFill}
            stroke={painterly.metalInk}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          <line x1="52" y1="53" x2="66" y2="53" stroke={samTrim} strokeWidth="1.9" />
          <line x1="50" y1="62" x2="67" y2="62" stroke={samTrim} strokeWidth="1.9" />
          <line x1="50" y1="68.5" x2="67.5" y2="71.5" stroke={`url(#${hgGoldGradId})`} strokeWidth="1.15" opacity="0.82" />
        </g>
      );
    }
    if (headgear === 'helm_tenno') {
      const tennoDark = hgPrim ? shiftHexColor(hgPrim, -46) : `url(#${hgSteelGradId})`;
      const tennoGlow = hgAura ?? irisGlow;
      if (isFemale) {
        return (
          <g>
            {/* Female Valkyrie Floating Back Energy Halo */}
            <ellipse
              cx="84"
              cy="22"
              rx="32"
              ry="9"
              transform="rotate(-12 84 22)"
              fill="none"
              stroke={tennoGlow}
              strokeWidth="2.8"
              opacity="0.88"
            />
            <ellipse
              cx="84"
              cy="22"
              rx="32"
              ry="9"
              transform="rotate(-12 84 22)"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.1"
            />
          </g>
        );
      }
      return (
        <g>
          {/* Swept Tenno Void Aerodynamic Crest Fin */}
          <path
            d="M72 20 C56 12, 42 15, 36 22 C49 23, 59 29, 64 40 Z"
            fill={tennoDark}
            stroke={painterly.metalInk}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M66 23 C54 18, 46 19, 41 22"
            fill="none"
            stroke={tennoGlow}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (headgear === 'topi_kage') {
      return (
        <ellipse
          cx="90"
          cy={isFemale ? 31 : 34}
          rx={isFemale ? 56 : 62}
          ry={isFemale ? 12 : 14}
          fill={hgPrim ? shiftHexColor(hgPrim, -26) : '#881337'}
          stroke={painterly.goldInk}
          strokeWidth="1.6"
        />
      );
    }
    return null;
  };

  const renderHeadgearFront = () => {
    const hgRibbonRot = Math.max(-18, Math.min(18, resolvedMidRot * 0.78));
    const goldUrl = `url(#${hgGoldGradId})`;
    const steelUrl = `url(#${hgSteelGradId})`;
    const lacqUrl = `url(#${hgLacquerGradId})`;

    switch (headgear) {
      case 'topi_ronin': {
        const kasaFill = hgPrim ?? '#DFB86B';
        const kasaShadow = shiftHexColor(kasaFill, -32);
        const kasaTrim = hgAcc ?? band;
        return (
          <g>
            {/* Iconic Wide Woven Straw Ronin Kasa Hat with Gold Brim Trim & Swaying Silk Ribbons */}
            <path
              d={
                isFemale
                  ? 'M34 33 C55 15, 77 6, 90 5 C105 6, 126 15, 146 33 C122 39, 58 39, 34 33 Z'
                  : 'M30 35 C52 16, 76 6, 90 5 C106 6, 128 16, 150 35 C124 41, 56 41, 30 35 Z'
              }
              fill={kasaFill}
              stroke={painterly.goldInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M90 6 C106 7, 127 17, 146 33 C124 38, 104 39, 88 38 Z"
              fill={kasaShadow}
              opacity="0.58"
            />
            <g stroke={shiftHexColor(kasaFill, -52)} strokeWidth="1.05" opacity="0.62">
              <line x1="90" y1="7" x2="48" y2="34" />
              <line x1="90" y1="7" x2="68" y2="36" />
              <line x1="90" y1="7" x2="90" y2="37" />
              <line x1="90" y1="7" x2="112" y2="36" />
              <line x1="90" y1="7" x2="132" y2="34" />
            </g>
            <path
              d="M72 15 Q90 19 108 15"
              fill="none"
              stroke={kasaTrim}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M36 33.5 Q90 39 144 33.5"
              fill="none"
              stroke={goldUrl}
              strokeWidth="1.35"
              opacity="0.82"
              strokeLinecap="round"
            />
            <circle cx="90" cy="6" r="4.0" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.25" />
            <path d="M38 31 Q72 27 106 30" fill="none" stroke="#FEF3C7" strokeWidth="1.4" opacity="0.65" />
            {isFemale ? (
              <g>
                {/* Wind-Swaying Crimson Silk Kasa Ribbons */}
                <g transform={`rotate(${hgRibbonRot.toFixed(1)} 67 36)`}>
                  <path
                    d="M64 36 C54 49, 48 64, 42 78 L50 76 C56 64, 62 50, 69 38 Z"
                    fill={kasaTrim}
                    stroke={painterly.clothInk}
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M68 38 C63 51, 61 63, 57 74 L63 72 C67 62, 70 50, 73 39 Z"
                    fill={shiftHexColor(kasaTrim, 24)}
                    stroke={painterly.clothInk}
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                  />
                  <path d="M66 40 C60 52, 54 64, 47 75" fill="none" stroke={goldUrl} strokeWidth="0.85" opacity="0.72" />
                </g>
                <circle cx="67" cy="36" r="4.0" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.2" />
              </g>
            ) : (
              <path
                d="M74 38 L78 68 Q88 76 99 71 L104 38"
                fill="none"
                stroke={kasaTrim}
                strokeWidth="1.8"
                opacity="0.85"
              />
            )}
          </g>
        );
      }
      case 'topeng_anbu': {
        const maskFill = hgPrim ?? '#F8FAFC';
        const maskShadow = shiftHexColor(maskFill, -28);
        const maskMark = hgAcc ?? '#DC2626';
        if (isFemale) {
          // Open-Face Female Variant: Tilted Side Kitsune Porcelain Temple Mask + Wind-Swaying Bell Tassel
          return (
            <g>
              <g transform="translate(68, 25) rotate(-28) scale(0.62)">
                <path d="M-12 -14 L-18 -32 L-1 -20 Z" fill={maskFill} stroke={painterly.metalInk} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M-11 -17 L-15 -27 L-4 -20 Z" fill={maskMark} />
                <path d="M6 -20 L20 -32 L18 -13 Z" fill={maskFill} stroke={painterly.metalInk} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M8 -20 L16 -27 L16 -15 Z" fill={maskMark} />
                <path
                  d="M-16 -14 Q3 -22 20 -13 L20 5 L12 18 L2 24 L-11 16 L-17 4 Z"
                  fill={maskFill}
                  stroke={painterly.metalInk}
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path d="M-10 -2 L1 -1 L-1 4 L-10 3 Z" fill="#0F172A" />
                <path d="M7 -1 L16 -2 L15 3 L7 4 Z" fill="#0F172A" />
                <path d="M-11 8 L-2 10 M8 10 L15 8" stroke={maskMark} strokeWidth="2.4" strokeLinecap="round" />
                <path d="M0 -14 L2 -6 L5 -14" fill="none" stroke={goldUrl} strokeWidth="2.2" strokeLinejoin="round" />
              </g>
              {/* Wind-Swaying Crimson Silk Cord & Gold Suzu Bell Tassel */}
              <g transform={`rotate(${(hgRibbonRot * 0.9).toFixed(1)} 60 32)`}>
                <path d="M60 32 C56 44, 54 55, 51 66" fill="none" stroke={maskMark} strokeWidth="2.0" strokeLinecap="round" />
                <circle cx="58" cy="40" r="3.1" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.05" />
                <path d="M51 64 L47 73 L55 72 Z" fill={maskMark} stroke={painterly.clothInk} strokeWidth="1.05" strokeLinejoin="round" />
              </g>
            </g>
          );
        }
        return (
          <g>
            {/* Male Variant: Classic Full-Face ANBU Porcelain Fox Mask with Gold Filigree Rim */}
            <path
              d="M70 35 L66 15 L83 28 Z"
              fill={maskFill}
              stroke={painterly.metalInk}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            <path d="M71 31 L69 20 L79 28 Z" fill={maskMark} />
            <path
              d="M96 27 L111 15 L110 35 Z"
              fill={maskFill}
              stroke={painterly.metalInk}
              strokeWidth="1.55"
              strokeLinejoin="round"
            />
            <path d="M99 28 L108 20 L108 32 Z" fill={maskMark} />
            <path
              d="M68 34 Q90 25 111 35 L112 52 L106 66 L96 75 L76 68 L68 53 Z"
              fill={maskFill}
              stroke={painterly.metalInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M69 36 L77 35 L78 68 L76 68 L69 53 Z"
              fill={maskShadow}
              opacity="0.68"
            />
            <path d="M75 47 L90 50 L87 54 L76 52 Z" fill="#0F172A" stroke={painterly.metalInk} strokeWidth="1.05" />
            <path d="M98 50 L109 47 L108 52 L99 54 Z" fill="#0F172A" stroke={painterly.metalInk} strokeWidth="1.05" />
            <circle cx="83" cy="51" r="1.5" fill={hgAura ?? irisGlow} />
            <circle cx="103.5" cy="50.5" r="1.3" fill={hgAura ?? irisGlow} />
            <path d="M74 56 L84 59 M75 60 L83 62" stroke={maskMark} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M101 58 L108 56 M101 62 L107 60" stroke={maskMark} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M93 33 L96 42 L99 33" fill="none" stroke={goldUrl} strokeWidth="1.9" strokeLinejoin="round" />
            <path d="M91 64 Q95.5 67 100 63.5" fill="none" stroke={maskMark} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      }
      case 'helm_samurai': {
        const kabutoFill = hgPrim ?? lacqUrl;
        const kabutoAcc = hgAcc ?? goldUrl;
        if (isFemale) {
          // Open-Face Female Variant: Ornate Maki-e Gold Crescent Maedate Tiara + Swaying Kanzashi Ribbon
          return (
            <g>
              {/* Sculpted Gold & Lacquer Forehead Tiara Band */}
              <path
                d="M65 36 Q90 27 111 35 L109 40 Q90 33 67 41 Z"
                fill={kabutoFill}
                stroke={painterly.metalInk}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path d="M68 37 Q90 30 109 37" fill="none" stroke={kabutoAcc} strokeWidth="1.9" strokeLinecap="round" />
              {/* Sweeping Gilded Samurai Crescent Maedate */}
              <path
                d="M93 33 C82 26, 75 15, 76 5 C82 14, 88 21, 95 27 C102 21, 108 14, 112 6 C112 16, 106 26, 97 33 Z"
                fill={kabutoAcc}
                stroke={painterly.goldInk}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <circle cx="95" cy="30" r="4.3" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.25" />
              <circle cx="95" cy="30" r="1.8" fill="#DC2626" />
              {/* Ornamental Kanzashi Hairpin + Wind-Swaying Crimson Ribbon behind ear */}
              <line x1="65" y1="36" x2="49" y2="23" stroke={goldUrl} strokeWidth="2.2" strokeLinecap="round" />
              <g transform={`rotate(${(hgRibbonRot * 0.85).toFixed(1)} 51 28)`}>
                <path d="M51 29 C46 40, 44 50, 40 60" fill="none" stroke="#DC2626" strokeWidth="1.9" strokeLinecap="round" />
                <path d="M51 29 C48 39, 47 47, 45 55" fill="none" stroke={goldUrl} strokeWidth="0.9" strokeLinecap="round" opacity="0.78" />
              </g>
              <circle cx="51" cy="25" r="3.8" fill="#DC2626" stroke={painterly.goldInk} strokeWidth="1.15" />
              <circle cx="51" cy="25" r="1.45" fill={goldUrl} />
            </g>
          );
        }
        return (
          <g>
            {/* Male Variant: Lacquered Steel Samurai Kabuto Dome with Forged Ridges & Gold Kuwagata */}
            <path
              d="M60 39 C60 12, 117 12, 116 39 L120 43 Q90 36 58 43 Z"
              fill={kabutoFill}
              stroke={painterly.metalInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path d="M74 18 Q80 28 79 38 M92 15 Q96 26 95 37 M106 20 Q108 29 107 37" fill="none" stroke="#CBD5E1" strokeWidth="1.25" opacity="0.52" />
            <path
              d="M62 37 Q90 31 116 37 L115 43 Q90 37 63 43 Z"
              fill={band}
              stroke={painterly.metalInk}
              strokeWidth="1.4"
            />
            <path d="M64 38 Q90 33 114 38" fill="none" stroke={goldUrl} strokeWidth="1.1" opacity="0.82" />
            <path
              d="M93 34 C81 26, 73 14, 72 2 C79 12, 86 21, 95 28 C104 21, 111 12, 116 3 C115 15, 108 26, 97 34 Z"
              fill={kabutoAcc}
              stroke={painterly.goldInk}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <circle cx="95" cy="31" r="4.6" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.35" />
            <circle cx="95" cy="31" r="1.8" fill="#DC2626" />
          </g>
        );
      }
      case 'tudung_bayangan': {
        const hoodFill = hgPrim ?? norm.outfitPrimaryColor;
        const hoodTrim = hgAcc ?? band;
        if (isFemale) {
          // Open-Face Female Variant: Draped Silk Cowl with Gold Trim & Filigree Hair Clasp
          return (
            <g>
              <path
                d="M55 48 C52 13, 116 11, 119 42 L114 50 C112 33, 103 22, 88 22 C73 22, 65 34, 65 54 L68 72 L56 72 Z"
                fill={hoodFill}
                stroke={painterly.clothInk}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path
                d="M66 68 C64 52, 65 34, 74 26 C84 19, 102 20, 112 31 L115 44"
                fill="none"
                stroke={hoodTrim}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M67 64 C65 50, 66 35, 74 28 C84 21, 101 22, 110 32"
                fill="none"
                stroke={goldUrl}
                strokeWidth="0.95"
                opacity="0.72"
                strokeLinecap="round"
              />
              {/* Gold Filigree Hair Clasp at Temple */}
              <polygon points="65,33 72,30 70,38 63,39" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.05" strokeLinejoin="round" />
            </g>
          );
        }
        return (
          <g>
            {/* Male Variant: Deep Face-Shadowing Assassin Hood with Gold-Stitched Rim */}
            <path
              d="M57 48 C54 13, 117 11, 119 46 L112 72 L106 68 C110 53, 111 40, 107 32 C98 25, 79 25, 71 34 C66 44, 67 59, 73 72 L61 74 Z"
              fill={hoodFill}
              stroke={painterly.clothInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M72 68 C67 56, 66 43, 71 34 C79 25, 98 25, 107 32 C111 40, 110 52, 106 64"
              fill="none"
              stroke={hoodTrim}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M70 36 Q90 43 109 36 L108 44 Q90 49 71 44 Z"
              fill="#090D16"
              opacity="0.52"
            />
          </g>
        );
      }
      case 'tanduk_oni': {
        const oniBand = hgPrim ?? lacqUrl;
        const oniTip = hgAcc ?? '#DC2626';
        if (isFemale) {
          // Open-Face Female Variant: Sleek Demon Horn Circlet + Wind-Swaying Gold Suzu Bell Tassels
          return (
            <g>
              <path
                d="M66 34 Q90 27 111 34"
                fill="none"
                stroke={oniBand}
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path d="M68 33.5 Q90 27.5 109 33.5" fill="none" stroke={goldUrl} strokeWidth="1.4" strokeLinecap="round" />
              {/* Sleek Swept Oni Horns */}
              <path
                d="M75 31 C68 21, 68 11, 76 5 C75 13, 78 21, 82 30 Z"
                fill={oniTip}
                stroke={painterly.goldInk}
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              <path d="M74 12 L76 6 L77 14 Z" fill="#FEF08A" opacity="0.82" />
              <path
                d="M101 30 C107 20, 111 11, 107 5 C104 13, 100 20, 95 29 Z"
                fill={oniTip}
                stroke={painterly.goldInk}
                strokeWidth="1.45"
                strokeLinejoin="round"
              />
              {/* Forehead Gem & Wind-Swaying Side Suzu Gold Bell Tassels */}
              <polygon points="92,26 95,30 92,34 89,30" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.05" />
              <g transform={`rotate(${(hgRibbonRot * 0.85).toFixed(1)} 67 39)`}>
                <circle cx="67" cy="39" r="3.3" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="1.05" />
                <path d="M67 42 L64 56 M67 42 L68 55" stroke={oniTip} strokeWidth="1.55" strokeLinecap="round" />
              </g>
            </g>
          );
        }
        return (
          <g>
            {/* Male Variant: Forged Iron Studded Brow Band + Twin Curved Oni Demon Horns */}
            <path
              d="M66 35 Q90 30 111 35 L110 40 Q90 36 67 40 Z"
              fill={oniBand}
              stroke={painterly.metalInk}
              strokeWidth="1.45"
            />
            <path
              d="M74 34 C67 24, 64 13, 72 4 C72 13, 76 21, 82 32 Z"
              fill="#F1F5F9"
              stroke={painterly.metalInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M71 12 L73 4 L75 14 Z" fill={oniTip} />
            <path
              d="M101 32 C107 22, 113 13, 111 4 C106 12, 101 20, 95 31 Z"
              fill="#F1F5F9"
              stroke={painterly.metalInk}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M108 13 L111 4 L112 13 Z" fill={oniTip} />
            <circle cx="91" cy="35.5" r="2.2" fill={goldUrl} stroke={painterly.goldInk} strokeWidth="0.95" />
          </g>
        );
      }
      case 'helm_tenno': {
        const tennoFill = hgPrim ?? steelUrl;
        const tennoTrim = hgAcc ?? goldUrl;
        const tennoVisor = hgAura ?? irisGlow;
        if (isFemale) {
          // Open-Face Female Variant: Valkyrie Gold Circlet + Forged Swept Ear-Fins + Halo Gem
          return (
            <g>
              <path
                d="M65 36 Q90 27 111 36"
                fill="none"
                stroke={tennoFill}
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <path d="M67 35.5 Q90 28 109 35.5" fill="none" stroke={tennoTrim} strokeWidth="1.9" strokeLinecap="round" />
              {/* Central Floating Energy Gem */}
              <polygon
                points="94,25 99,31 94,37 89,31"
                fill={tennoVisor}
                stroke="#FFFFFF"
                strokeWidth="1.25"
              />
              {/* Aerodynamic Side Forged Ear-Fin */}
              <path
                d="M68 48 L52 34 L58 29 L71 42 Z"
                fill={tennoFill}
                stroke={painterly.metalInk}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              <path d="M56 34 L67 43" stroke={tennoVisor} strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="68" cy="48" r="3.8" fill={tennoTrim} stroke={painterly.goldInk} strokeWidth="1.2" />
              <circle cx="68" cy="48" r="1.7" fill={tennoVisor} />
            </g>
          );
        }
        return (
          <g>
            {/* Male Variant: Tenno Void Enclosed Forged Steel & Gold Helmet */}
            <path
              d="M63 45 C62 15, 92 7, 113 22 C119 32, 118 52, 110 66 L96 76 L73 70 C65 62, 63 54, 63 45 Z"
              fill={tennoFill}
              stroke={painterly.metalInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M64 46 C64 24, 80 14, 96 14 C86 24, 82 40, 84 68 L73 70 C65 62, 64 54, 64 46 Z"
              fill={hgPrim ? shiftHexColor(hgPrim, -68) : lacqUrl}
              stroke={painterly.metalInk}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M84 14 Q99 17 110 29"
              fill="none"
              stroke={tennoTrim}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M78 65 L95 72 L108 62"
              fill="none"
              stroke={tennoTrim}
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              d="M75 43 L112 40 L108 49 L77 50 Z"
              fill="#090D16"
              stroke={painterly.metalInk}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M79 45.5 L108 43.2"
              fill="none"
              stroke={tennoVisor}
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            <path
              d="M81 45.2 L105 43.3"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <path
              d="M95 10 L105 26 L92 35 L86 24 Z"
              fill={band}
              stroke={painterly.goldInk}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>
        );
      }
      case 'topi_kage': {
        const kageFill = hgPrim ?? '#DC2626';
        const kageTrim = hgAcc ?? goldUrl;
        return (
          <g transform={isFemale ? 'translate(0, -3) rotate(-6 90 30)' : undefined}>
            {/* Ceremonial Wide-Brimmed Kage Hat with Gold Filigree Rim & Swaying Silk Ribbons */}
            <path
              d={
                isFemale
                  ? 'M32 34 C54 16, 77 5, 91 4 C105 5, 128 16, 148 34 C120 41, 60 41, 32 34 Z'
                  : 'M26 35 C50 15, 76 4, 91 3 C106 4, 132 15, 154 35 C124 43, 56 43, 26 35 Z'
              }
              fill={kageFill}
              stroke={painterly.goldInk}
              strokeWidth="1.65"
              strokeLinejoin="round"
            />
            <path
              d="M46 25 C64 13, 80 6, 91 5 C102 6, 118 13, 134 25 C112 30, 68 30, 46 25 Z"
              fill="#F8FAFC"
              stroke={painterly.clothInk}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M34 33 Q90 39 146 33"
              fill="none"
              stroke={kageTrim}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <rect
              x="81"
              y="14"
              width="20"
              height="18"
              rx="3"
              fill="#F8FAFC"
              stroke={painterly.goldInk}
              strokeWidth="1.4"
            />
            <text
              x="91"
              y="28"
              textAnchor="middle"
              fontSize="13"
              fontWeight="900"
              fill="#DC2626"
            >
              影
            </text>
            {isFemale ? (
              <g>
                <g transform={`rotate(${hgRibbonRot.toFixed(1)} 59 36)`}>
                  <path
                    d="M54 36 C46 50, 40 66, 36 80 L45 78 C50 64, 55 50, 61 38 Z"
                    fill="#F8FAFC"
                    stroke={painterly.clothInk}
                    strokeWidth="1.25"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M60 38 C56 51, 53 64, 49 76 L56 75 C60 63, 64 50, 66 39 Z"
                    fill={kageFill}
                    stroke={painterly.clothInk}
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                  />
                  <path d="M57 40 C51 53, 45 66, 40 77" fill="none" stroke={goldUrl} strokeWidth="0.9" opacity="0.72" />
                </g>
                <circle cx="59" cy="36" r="4.0" fill={kageTrim} stroke={painterly.goldInk} strokeWidth="1.15" />
              </g>
            ) : (
              <g transform={`rotate(${(hgRibbonRot * 0.55).toFixed(1)} 56 38)`}>
                <path
                  d="M52 38 L46 66 L58 63 L63 39 Z"
                  fill="#F8FAFC"
                  stroke={painterly.clothInk}
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                />
                <path d="M47 64 L57.5 61.5" stroke={goldUrl} strokeWidth="1.2" opacity="0.82" />
              </g>
            )}
          </g>
        );
      }
      case 'tidak_ada':
      default: {
        // Even on starter headband/open-hair headgear, show refined tier forehead ornament if overridden in Gear Visualizer
        if (!headgearTier || resolvedHideHelm) return null;
        if (headgearTier === 'iron') {
          return (
            <g>
              <path
                d="M68 35 Q90 30 110 35 L109 39.5 Q90 35.5 69 39.5 Z"
                fill={lacqUrl}
                stroke={painterly.metalInk}
                strokeWidth="1.35"
              />
              <rect x="82" y="31.5" width="18" height="6.8" rx="1.6" fill={steelUrl} stroke={painterly.metalInk} strokeWidth="1.15" />
              <circle cx="84.5" cy="34.9" r="1.05" fill={goldUrl} />
              <circle cx="97.5" cy="34.9" r="1.05" fill={goldUrl} />
            </g>
          );
        }
        if (headgearTier === 'chakra_infused') {
          const glow = hgAura ?? irisGlow;
          return (
            <g>
              <path
                d="M67 35 Q90 29 110 35"
                fill="none"
                stroke={glow}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <polygon
                points="92,27 96.5,32.5 92,38 87.5,32.5"
                fill={glow}
                stroke="#FFFFFF"
                strokeWidth="1.15"
              />
            </g>
          );
        }
        // beast_hide open-hair twin bone fang circlet
        return (
          <g>
            <path d="M67 35 Q90 29 110 35" fill="none" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
            <path
              d="M75 32 C70 23, 71 15, 76 10 C76 17, 78 23, 81 31 Z"
              fill="#FEF3C7"
              stroke={painterly.goldInk}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M101 31 C106 23, 108 15, 104 10 C102 17, 100 23, 96 30 Z"
              fill="#FEF3C7"
              stroke={painterly.goldInk}
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
          </g>
        );
      }
    }
  };

  const renderHeadgearTierFlourish = () => {
    if (!headgearTier || resolvedHideHelm || headgear === 'tidak_ada') return null;
    const tierGlow = hgAura ?? irisGlow;
    if (headgearTier === 'iron') {
      return (
        <g pointerEvents="none">
          {/* Forged Steel Specular Ridge + Brow Rivets */}
          <path
            d="M74 34 Q91 30 107 34"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="1.65"
            strokeLinecap="round"
            opacity="0.82"
          />
          <circle cx="77" cy="35" r="1.2" fill="#E2E8F0" stroke={ink} strokeWidth="0.7" />
          <circle cx="104" cy="35" r="1.2" fill="#E2E8F0" stroke={ink} strokeWidth="0.7" />
        </g>
      );
    }
    if (headgearTier === 'chakra_infused') {
      return (
        <g pointerEvents="none">
          {/* Luminous Chakra Forehead Seal & Energy Crest Arc */}
          <path
            d="M72 28 Q91 20 110 28"
            fill="none"
            stroke={tierGlow}
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          <polygon
            points="92,24 96,29 92,34 88,29"
            fill={tierGlow}
            stroke="#FFFFFF"
            strokeWidth="1.2"
          />
        </g>
      );
    }
    // beast_hide: Bone crest fangs + fur brow accent (never clips face/eyes)
    return (
      <g pointerEvents="none">
        <path
          d="M68 35 L72 30 L77 34 L82 29 L87 33 L93 28 L99 33 L105 29 L110 34"
          fill="none"
          stroke="#FEF3C7"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <polygon
          points="73,26 67,13 78,22"
          fill="#FEF3C7"
          stroke={ink}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <polygon
          points="105,25 113,13 102,21"
          fill="#FEF3C7"
          stroke={ink}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
      </g>
    );
  };

  // =========================================================================
  // 10+10 GENDER-SEPARATED 3/4 ANIME HAIRSTYLES — HIERARCHICAL BACK HAIR MASS
  // Root/scalp base stays LOCKED (0° rotation) behind skull & nape so hair
  // NEVER detaches; mid-strands and flowing tips ripple with phase-lagged wind.
  // =========================================================================
  const renderBackHair = (swayScale = 1) => {
    const mid = Math.max(-22, Math.min(22, resolvedMidRot * swayScale));
    const tip = Math.max(-30, Math.min(30, resolvedTipRot * swayScale));
    const tipDelta = Math.max(-18, Math.min(18, (tip - mid * 0.48) * 0.85));

    // Shared locked upper nape root anchor behind skull/neck (zero detachment!)
    const lockedNapeCap = (
      <path
        d="M61 33 C56 46, 58 60, 66 67 L107 64 L112 40 Z"
        fill={`url(#${hairOmbreId})`}
        stroke={ink}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    );

    if (isFemale) {
      switch (hairStyle) {
        case 0: // W01: Hime Cut Klasik (locked scalp root + flowing articulated waist curtain)
          return (
            <g>
              {lockedNapeCap}
              <g transform={`rotate(${(mid * 0.62).toFixed(2)} 82 50)`}>
                <path
                  d="M60 46 C53 60, 49 74, 49 88 L108 82 L111 48 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M62 56 L61 84 M84 60 L84 82" fill="none" stroke={ink} strokeWidth="1.2" opacity="0.32" />
                <g transform={`rotate(${(tipDelta * 0.78).toFixed(2)} 78 78)`}>
                  <path
                    d="M50 76 C47 90, 46 102, 48 113 L68 109 L86 113 L106 105 L108 76 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path d="M61 82 L60 105 M84 82 L84 107" fill="none" stroke={ink} strokeWidth="1.2" opacity="0.32" />
                </g>
              </g>
            </g>
          );
        case 1: // W02: Kuncir Kuda Pita (locked ribbon knot + high ponytail pivoting at exact tie)
          return (
            <g>
              {lockedNapeCap}
              {/* Flowing Ponytail anchored strictly at Ribbon Tie Pivot (64.5, 29.5) */}
              <g transform={`rotate(${(mid * 0.88).toFixed(2)} 64.5 29.5)`}>
                <path
                  d="M68 28 C46 7, 23 20, 22 58 C31 54, 42 56, 52 60 C58 49, 64 41, 72 37 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M58 24 C43 20, 32 34, 30 52" fill="none" stroke="#FFFFFF" strokeWidth="1.65" opacity="0.3" strokeLinecap="round" />
                {/* Lower Ponytail Tip Flutter Segment */}
                <g transform={`rotate(${(tipDelta * 0.92).toFixed(2)} 37 54)`}>
                  <path
                    d="M23 50 C20 62, 21 69, 23 76 C31 65, 36 80, 46 95 C52 78, 54 64, 52 54 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
              {/* Flowing Silk Ribbon Streamer Tail pivoting from knot */}
              <g transform={`rotate(${(tip * 0.86).toFixed(2)} 63 32)`}>
                <path
                  d="M62 32 C54 44, 48 52, 46 61 L53 58 C57 48, 61 40, 65 33 Z"
                  fill={band}
                  stroke={ink}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </g>
              {/* Locked Butterfly Ribbon Bow Knot (0° — stays fixed to crown) */}
              <path d="M63 26 C53 16, 48 26, 56 32 L64 30 Z" fill={band} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M66 28 C75 18, 79 26, 72 33 L64 30 Z" fill={band} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
              <circle cx="64.5" cy="29.5" r="3.4" fill="#FDE047" stroke={ink} strokeWidth="1.4" />
            </g>
          );
        case 2: // W03: Gelombang Sakura (locked scalp + articulated romantic cascading waves)
          return (
            <g>
              {lockedNapeCap}
              <g transform={`rotate(${(mid * 0.68).toFixed(2)} 80 50)`}>
                <path
                  d="M60 44 C48 56, 52 68, 45 81 L109 80 C113 66, 113 54, 111 44 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M56 54 Q50 67 55 79 M78 60 Q74 71 78 80" fill="none" stroke={ink} strokeWidth="1.2" opacity="0.34" />
                <g transform={`rotate(${(tipDelta * 0.88).toFixed(2)} 76 76)`}>
                  <path
                    d="M46 74 C38 88, 44 104, 56 109 C64 101, 69 110, 81 107 C92 104, 102 98, 109 84 L108 74 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path d="M54 82 Q50 94 58 103 M78 82 Q75 91 81 100" fill="none" stroke={ink} strokeWidth="1.2" opacity="0.34" />
                </g>
              </g>
            </g>
          );
        case 3: // W04: Kepang Kunoichi (locked nape + 2-segment swinging woven braid)
          return (
            <g>
              <path
                d="M62 36 C56 52, 58 66, 68 72 L106 66 L112 40 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              {/* Upper Woven Braid Segment pivoted cleanly at nape anchor (65, 42) */}
              <g transform={`rotate(${(mid * 0.78).toFixed(2)} 65 42)`}>
                <path
                  d="M63 40 C50 48, 44 62, 49 76 L59 77 C64 64, 66 52, 68 42 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M51 54 L61 58 M48 68 L59 72" stroke={ink} strokeWidth="1.5" strokeLinecap="round" opacity="0.72" />
                {/* Lower Braid Tail & Tie pivoted at mid-braid (54, 74) */}
                <g transform={`rotate(${(tipDelta * 0.85).toFixed(2)} 54 74)`}>
                  <path
                    d="M49 72 C44 82, 46 92, 52 102 L48 113 L58 106 C62 94, 62 84, 59 73 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path d="M47 82 L58 86 M49 94 L59 96" stroke={ink} strokeWidth="1.5" strokeLinecap="round" opacity="0.72" />
                  <rect x="48" y="99" width="11" height="4.5" rx="2" fill={band} stroke={ink} strokeWidth="1.5" />
                </g>
              </g>
            </g>
          );
        case 4: // W05: Bob Berlapis Manis (locked crown + gentle chin-bob hem sway)
          return (
            <g>
              {lockedNapeCap}
              <g transform={`rotate(${(mid * 0.34).toFixed(2)} 84 46)`}>
                <path
                  d="M59 44 C52 57, 55 72, 68 76 Q86 78 108 69 C114 59, 114 50, 112 43 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          );
        case 5: // W06: Kuncir Kembar Lincah (locked nape & ribbon knots + twin articulated tails)
          return (
            <g>
              {lockedNapeCap}
              {/* Rear near twin-tail anchored at (62, 34) */}
              <g transform={`rotate(${(mid * 0.85).toFixed(2)} 62 34)`}>
                <path
                  d="M63 31 C44 30, 31 48, 30 68 L56 66 C60 54, 64 44, 67 38 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <g transform={`rotate(${(tipDelta * 0.88).toFixed(2)} 43 62)`}>
                  <path
                    d="M31 60 C29 73, 30 85, 33 95 L44 85 L48 98 C54 84, 57 72, 56 60 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
              <path d="M58 29 C50 22, 48 31, 56 35 Z" fill={band} stroke={ink} strokeWidth="1.6" />
              <circle cx="62" cy="34" r="4.2" fill={band} stroke={ink} strokeWidth="1.8" />
              {/* Far twin-tail peeking behind right anchored at (109, 36) */}
              <g transform={`rotate(${(mid * 0.68 + tipDelta * 0.42).toFixed(2)} 109 36)`}>
                <path
                  d="M107 34 C120 42, 125 64, 117 88 L110 78 L106 88 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
              <circle cx="109" cy="36" r="3.4" fill={band} stroke={ink} strokeWidth="1.6" />
            </g>
          );
        case 6: // W07: Sanggul Odango (pinned rigid buns + lively ribbon streamers)
          return (
            <g>
              {/* Flowing Ribbon Streamers from Rear Bun pivoted cleanly at (56, 33) */}
              <g transform={`rotate(${(tip * 0.92).toFixed(2)} 56 33)`}>
                <path
                  d="M54 32 C42 46, 36 62, 39 79 L46 73 C46 58, 50 45, 58 34 Z"
                  fill={band}
                  stroke={ink}
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </g>
              {/* Locked Rear Odango Bun (0°) */}
              <circle cx="57" cy="27" r="10.5" fill={`url(#${hairOmbreId})`} stroke={ink} strokeWidth="1.6" />
              <path d="M51 22 Q57 27 64 31 M50 29 Q57 25 63 22" fill="none" stroke={band} strokeWidth="1.6" />
              {/* Locked Far Odango Bun peeking on right */}
              <circle cx="111" cy="28" r="8.2" fill={`url(#${hairOmbreId})`} stroke={ink} strokeWidth="1.6" />
              <path d="M106 25 Q111 28 117 30" fill="none" stroke={band} strokeWidth="2.0" />
              {/* Locked Neat Nape */}
              <path d="M62 38 C58 54, 62 66, 72 70 L106 66 L112 40 Z" fill={`url(#${hairOmbreId})`} stroke={ink} strokeWidth="1.6" />
            </g>
          );
        case 7: // W08: Poni Tirai Elegan (locked nape + 2-tier sleek straight flow)
          return (
            <g>
              {lockedNapeCap}
              <g transform={`rotate(${(mid * 0.64).toFixed(2)} 82 52)`}>
                <path
                  d="M60 46 C54 60, 52 72, 54 82 L109 78 L111 46 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <g transform={`rotate(${(tipDelta * 0.82).toFixed(2)} 78 75)`}>
                  <path
                    d="M53 74 C52 86, 53 96, 56 105 L70 97 L82 105 L98 97 L108 82 L109 74 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            </g>
          );
        case 8: // W09: Wolf Cut Lincah (locked nape + agile feathered neck-flaring shag layers)
          return (
            <g>
              {lockedNapeCap}
              <g transform={`rotate(${(mid * 0.56).toFixed(2)} 80 50)`}>
                <path
                  d="M62 42 L47 52 L57 58 L45 73 L61 74 L55 88 L72 80 L84 89 L96 78 L111 82 L109 64 L115 52 L111 42 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          );
        case 9: // W10: Sanggul Kanzashi (locked chignon bun & hairpin + swaying crimson silk tassel)
        default:
          return (
            <g>
              {/* Hanging Crimson Tassel pivoted cleanly from blossom pin (43, 29) */}
              <g transform={`rotate(${(tip * 1.05).toFixed(2)} 43 29)`}>
                <path d="M43 29 L39 49 M43 29 L44 51" stroke={band} strokeWidth="1.9" strokeLinecap="round" />
                <circle cx="41.5" cy="49.5" r="2.1" fill="#FACC15" stroke={ink} strokeWidth="1" />
              </g>
              {/* Locked Gold Kanzashi Hairpin Rod + Blossom */}
              <line x1="40" y1="22" x2="72" y2="44" stroke="#FACC15" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="43" cy="24" r="4.5" fill={band} stroke={ink} strokeWidth="1.5" />
              <circle cx="43" cy="24" r="1.8" fill="#FEF08A" />
              {/* Locked Chignon Bun */}
              <ellipse cx="57" cy="36" rx="11.5" ry="10" fill={`url(#${hairOmbreId})`} stroke={ink} strokeWidth="1.6" />
              {/* Locked Neat Low Nape */}
              <path d="M62 39 C58 54, 62 66, 72 70 L106 66 L112 40 Z" fill={`url(#${hairOmbreId})`} stroke={ink} strokeWidth="1.6" />
            </g>
          );
      }
    }

    // 10 Male Shinobi Hairstyles — Root-Locked Hierarchical Back Hair Mass
    switch (hairStyle) {
      case 0: // P01: Runcing Shonen (locked nape + gently reactive spiky rear tips)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.34).toFixed(2)} 76 46)`}>
              <path
                d="M66 38 L48 44 L59 51 L48 61 L64 60 L61 70 L76 62 L106 62 L114 54 L109 40 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      case 1: // P02: Kuncir Samurai (locked nape & topknot band + 2-segment warrior ponytail)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.85).toFixed(2)} 65 30)`}>
              <path
                d="M68 29 C50 13, 30 22, 29 48 L56 50 C60 44, 65 40, 71 38 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <g transform={`rotate(${(tipDelta * 0.85).toFixed(2)} 42 46)`}>
                <path
                  d="M30 42 C28 50, 29 55, 30 60 C38 52, 44 62, 52 72 C55 59, 58 51, 56 44 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </g>
            </g>
            <rect
              x="60"
              y="25"
              width="9"
              height="9"
              rx="2.5"
              transform="rotate(-24 64 29)"
              fill={band}
              stroke={ink}
              strokeWidth="2.1"
            />
          </g>
        );
      case 2: // P03: Pendek Acak Liar (locked nape + soft messy tip flutter)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.3).toFixed(2)} 76 48)`}>
              <path
                d="M64 42 L52 52 L62 55 L56 66 L72 64 L107 62 L113 44 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      case 3: // P04: Gondrong Pengembara (locked upper ronin nape + 2-tier rugged flowing locks)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.64).toFixed(2)} 80 52)`}>
              <path
                d="M60 46 C51 58, 48 68, 50 78 L108 75 L112 46 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <g transform={`rotate(${(tipDelta * 0.84).toFixed(2)} 75 74)`}>
                <path
                  d="M50 72 C48 82, 49 90, 54 99 L66 89 L72 100 L85 93 L96 97 L105 80 L108 72 Z"
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path d="M58 72 Q55 82 59 92" fill="none" stroke={ink} strokeWidth="1.25" opacity="0.38" />
              </g>
            </g>
          </g>
        );
      case 4: // P05: Poni Samping Dingin (locked nape + cool lower tips)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.44).toFixed(2)} 78 50)`}>
              <path
                d="M61 44 C54 56, 54 68, 62 79 L72 70 L78 76 L104 66 L112 44 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      case 5: // P06: Potongan Tempur Rapi (tight military crop — virtually locked)
        return (
          <path
            d="M64 38 C60 48, 61 56, 68 62 L106 60 L112 40 Z"
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        );
      case 6: // P07: Spiky Tinggi Petir (locked nape + dramatic rear lightning spikes)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.36).toFixed(2)} 74 48)`}>
              <path
                d="M64 38 L44 36 L56 49 L45 58 L62 61 L59 71 L78 65 L108 60 L114 40 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      case 7: // P08: Belah Tengah Klasik (locked nape + medium shoulder-grazing tips)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.42).toFixed(2)} 78 50)`}>
              <path
                d="M61 44 C56 56, 58 68, 66 76 L78 68 L106 66 L112 44 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      case 8: // P09: Mohawk Shinobi (locked nape + subtle rear fin)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.24).toFixed(2)} 68 42)`}>
              <path
                d="M65 34 L50 22 L62 32 L54 44 L65 48 L67 62 L106 60 L112 40 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      case 9: // P10: Sapu Belakang Elit (locked nape + wind-swept rear spikes)
        return (
          <g>
            {lockedNapeCap}
            <g transform={`rotate(${(mid * 0.36).toFixed(2)} 70 44)`}>
              <path
                d="M64 34 L46 28 L55 40 L45 49 L60 54 L56 66 L74 63 L106 60 L112 38 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </g>
          </g>
        );
      default:
        return null;
    }
  };

  // =========================================================================
  // 10+10 GENDER-SEPARATED 3/4 ANIME HAIRSTYLES — FRONT BANGS & CROWN
  // =========================================================================
  const renderFrontHair = () => {
    if (isFemale) {
      switch (hairStyle) {
        case 0: // W01: Hime Cut Klasik (blunt straight bangs + long cheek-framing sidelocks)
          return (
            <g>
              <path
                d="M61 42 C60 16, 78 12, 93 13 C108 14, 117 24, 115 43 L112 72 L106 70 L106 43 L100 44 L97 38 L94 44 L86 44 L83 38 L80 44 L74 44 L73 78 L63 75 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 25 L83 22 L93 25 L103 22 L109 26 L102 29 L91 28 L76 29 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 1: // W02: Kuncir Kuda Pita (soft arched bangs + framing ear wisps)
          return (
            <g>
              <path
                d="M62 41 C61 17, 79 12, 94 13 C109 15, 117 25, 114 42 L110 56 L105 49 L105 37 L98 46 L92 35 L85 47 L78 36 L73 49 L70 68 L62 56 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 23 L82 19 L91 23 L101 19 L107 24 L102 27 L90 25 L77 27 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 2: // W03: Gelombang Sakura (romantic curved bangs + wavy cheek tendrils)
          return (
            <g>
              <path
                d="M61 42 C60 16, 78 11, 94 13 C109 15, 117 25, 115 44 C116 55, 113 66, 108 74 L104 64 L105 40 C100 35, 95 44, 90 46 C86 38, 81 36, 76 47 C74 58, 72 72, 65 77 L61 62 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M71 23 Q85 18 96 24 Q103 19 109 25 L103 28 Q92 25 75 28 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 3: // W04: Kepang Kunoichi (soft side-swept bangs + delicate side curl)
          return (
            <g>
              <path
                d="M62 41 C61 16, 79 12, 95 13 C110 15, 117 25, 114 43 L110 54 L106 42 L99 35 L90 49 L85 37 L77 49 L72 64 L64 58 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 24 Q88 18 106 25 L101 28 Q88 24 75 28 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 4: // W05: Bob Berlapis Manis (rounded layered bob with wispy bangs + hairpin)
          return (
            <g>
              <path
                d="M61 42 C60 17, 78 12, 93 13 C108 14, 117 24, 114 44 C114 55, 110 64, 104 68 L103 55 L105 40 L99 45 L94 36 L88 46 L82 37 L76 46 L73 68 C66 66, 61 56, 61 42 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M71 24 L82 20 L92 24 L102 20 L108 25 L102 28 L91 27 L76 28 Z" fill={`url(#${hairSheenId})`} />
              {/* Cute Side Hairpin Clip */}
              <rect x="69" y="33" width="8.5" height="3.2" rx="1.4" transform="rotate(-14 73 34)" fill={band} stroke={ink} strokeWidth="1.2" />
            </g>
          );
        case 5: // W06: Kuncir Kembar Lincah (framing airy bangs + temple locks)
          return (
            <g>
              <path
                d="M62 41 C61 17, 78 13, 93 14 C108 15, 116 25, 114 42 L110 56 L105 47 L105 36 L98 46 L92 35 L85 47 L78 36 L73 48 L70 66 L62 55 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M73 24 L83 20 L92 24 L102 20 L108 25 L102 28 L92 26 L78 28 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 6: // W07: Sanggul Odango (neat martial-arts forehead arch + side tendrils)
          return (
            <g>
              <path
                d="M62 41 C61 17, 78 13, 93 14 C108 15, 116 25, 114 42 L111 58 L106 49 L105 37 L96 42 L89 35 L81 43 L74 37 L71 64 L63 54 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 24 Q88 19 106 24 L101 27 Q88 23 76 27 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 7: // W08: Poni Tirai Elegan (graceful long curtain-parted bangs)
          return (
            <g>
              <path
                d="M61 43 C60 17, 76 12, 92 13 C108 14, 117 24, 115 44 L112 68 L106 58 L106 38 C102 35, 97 38, 94 46 C91 38, 85 35, 78 46 L74 72 L65 69 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 24 Q84 19 94 24 Q102 19 109 25 L103 28 Q94 25 76 28 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 8: // W09: Wolf Cut Lincah (agile feathered bangs + wispy cheek layers)
          return (
            <g>
              <path
                d="M62 43 L56 30 L65 22 L73 12 L90 13 C105 13, 115 22, 116 39 L112 58 L106 48 L105 37 L97 50 L91 36 L83 51 L77 38 L71 66 L63 57 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 23 L82 18 L92 23 L102 19 L109 24 L102 27 L91 26 L77 27 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
        case 9: // W10: Sanggul Kanzashi (refined diagonal sweep + delicate temple curl)
        default:
          return (
            <g>
              <path
                d="M62 42 C61 17, 79 12, 95 13 C110 15, 117 25, 114 42 L110 52 L106 38 C98 34, 88 38, 79 48 L74 40 L71 65 L63 54 Z"
                fill={`url(#${hairOmbreId})`}
                stroke={ink}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M72 23 Q89 17 107 24 L102 27 Q89 22 75 26 Z" fill={`url(#${hairSheenId})`} />
            </g>
          );
      }
    }

    // 10 Male Shinobi Hairstyles — Front Bangs & Crown
    switch (hairStyle) {
      case 0: // P01: Runcing Shonen
        return (
          <g>
            <path
              d="M64 41 L51 30 L62 25 L57 12 L75 18 L85 5 L94 17 L107 9 L109 22 L122 19 L115 32 L119 42 L111 45 L107 35 L102 47 L96 34 L89 49 L82 35 L75 49 L70 39 L67 59 L62 51 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M72 24 L80 19 L86 24 L94 18 L101 24 L109 20 L106 27 L95 24 L85 28 L76 25 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 1: // P02: Kuncir Samurai
        return (
          <g>
            <path
              d="M63 40 C62 17, 79 12, 95 14 C109 16, 117 26, 114 42 L109 35 L105 46 L98 34 L91 46 L84 35 L76 48 L71 38 L68 58 L62 50 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M72 23 L81 19 L89 23 L98 19 L106 23 L103 27 L91 25 L77 27 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 2: // P03: Pendek Acak Liar
        return (
          <g>
            <path
              d="M63 44 L55 32 L64 25 L66 13 L80 19 L91 9 L98 20 L111 15 L112 28 L120 35 L113 46 L108 37 L103 50 L97 36 L90 52 L83 37 L76 52 L71 39 L67 58 L62 50 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M71 26 L81 21 L90 25 L99 20 L107 26 L100 29 L89 28 L77 29 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 3: // P04: Gondrong Pengembara
        return (
          <g>
            <path
              d="M62 42 C61 17, 78 13, 93 14 C107 15, 116 23, 115 43 L113 62 L107 54 L106 40 L100 33 L92 45 L83 34 L75 42 L72 64 L64 58 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M72 23 L82 19 L92 23 L101 19 L109 24 L104 28 L91 26 L77 28 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 4: // P05: Poni Samping Dingin
        return (
          <g>
            <path
              d="M62 42 C61 16, 79 11, 96 13 C111 15, 118 25, 115 42 L110 47 L107 35 L95 54 L89 39 L80 56 L73 41 L68 62 L61 52 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M72 24 Q88 18 106 25 Q92 27 75 28 Z" fill={`url(#${hairSheenId})`} />
          </g>
        );
      case 5: // P06: Potongan Tempur Rapi (short tactical military buzz-crop)
        return (
          <g>
            <path
              d="M63 40 C63 18, 78 14, 93 14 C107 14, 115 23, 114 39 L108 34 L101 38 L94 33 L86 38 L78 34 L72 40 L68 50 L62 45 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M73 23 Q89 19 105 24 L101 27 Q89 23 76 26 Z" fill={`url(#${hairSheenId})`} />
          </g>
        );
      case 6: // P07: Spiky Tinggi Petir
        return (
          <g>
            <path
              d="M63 42 L53 26 L64 20 L65 5 L79 14 L90 1 L99 14 L114 4 L112 22 L124 23 L115 36 L112 46 L106 36 L100 48 L94 35 L86 49 L79 36 L72 48 L67 56 L62 49 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M73 21 L82 15 L91 20 L100 15 L109 21 L103 25 L91 23 L78 25 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 7: // P08: Belah Tengah Klasik
        return (
          <g>
            <path
              d="M62 43 C60 18, 76 12, 92 13 C108 14, 117 24, 115 44 L111 58 L106 50 L106 38 C102 36, 98 38, 95 45 C92 38, 86 35, 79 44 L75 60 L66 61 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M72 24 Q84 19 94 24 Q102 19 109 25 L103 28 Q94 25 76 28 Z"
              fill={`url(#${hairSheenId})`}
            />
          </g>
        );
      case 8: // P09: Mohawk Shinobi (tall central ridge spikes + close-cropped temple)
        return (
          <g>
            <path
              d="M64 38 L66 26 L60 16 L76 14 L84 2 L95 12 L106 4 L109 18 L119 20 L114 35 L109 41 L103 33 L95 40 L87 32 L78 39 L71 36 L67 48 L63 44 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M76 17 L85 11 L95 17 L105 12 L103 21 L86 21 Z" fill={`url(#${hairSheenId})`} />
          </g>
        );
      case 9: // P10: Sapu Belakang Elit
        return (
          <g>
            <path
              d="M63 41 L51 28 L61 20 L69 10 L86 11 C102 11, 115 19, 115 36 L112 43 L107 34 L103 44 L97 32 L85 33 L76 47 L71 38 L66 56 L61 48 Z"
              fill={`url(#${hairOmbreId})`}
              stroke={ink}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M71 20 Q88 15 107 22 L103 26 Q88 21 73 24 Z" fill={`url(#${hairSheenId})`} />
          </g>
        );
      default:
        return null;
    }
  };

  return (
    <g className={isTremor ? 'anime-tremor' : undefined}>
      <defs>
        {/* 4-Stop Kimetsu Gemstone Iris Gradient */}
        <linearGradient id={irisGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={shiftHexColor(irisTop, -26)} />
          <stop offset="30%" stopColor={irisTop} />
          <stop offset="68%" stopColor={irisMid} />
          <stop offset="100%" stopColor={irisGlow} />
        </linearGradient>

        {/* Painterly Directional 3/4 Skin Gradient (Responds smoothly to Studio Light Angle) */}
        <linearGradient
          id={skinGradId}
          x1={studioLightAngle === 'kiri' ? '12%' : studioLightAngle === 'depan' ? '56%' : '88%'}
          y1="10%"
          x2={studioLightAngle === 'kiri' ? '88%' : studioLightAngle === 'depan' ? '44%' : '14%'}
          y2="90%"
        >
          <stop offset="0%" stopColor={painterly.skinHighlight} />
          <stop offset="48%" stopColor={painterly.skinBase} />
          <stop offset="80%" stopColor={painterly.skinSss} />
          <stop offset="100%" stopColor={painterly.skinShadow} />
        </linearGradient>

        {/* Painterly Neck Vertical Gradient */}
        <linearGradient id={neckGradId} x1="40%" y1="0%" x2="60%" y2="100%">
          <stop offset="0%" stopColor={painterly.skinShadow} />
          <stop offset="42%" stopColor={painterly.skinBase} />
          <stop offset="100%" stopColor={painterly.skinHighlight} />
        </linearGradient>

        {/* Soft Sclera Gradient */}
        <linearGradient id={scleraGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#DCE4F0" />
          <stop offset="34%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>

        {/* Subsurface Scattering (SSS) Soft Warm Cheek & Nose-Tip Glow */}
        <radialGradient id={sssBlushGradId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={painterly.skinBlush} stopOpacity="0.46" />
          <stop offset="62%" stopColor={painterly.skinSss} stopOpacity="0.18" />
          <stop offset="100%" stopColor={painterly.skinSss} stopOpacity="0" />
        </radialGradient>

        {/* Kimetsu no Yaiba 4-Stop Dip-Dye Ombre Hair Gradient */}
        <linearGradient id={hairOmbreId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={painterly.hairRoot} />
          <stop offset="42%" stopColor={painterly.hairBase} />
          <stop offset="74%" stopColor={painterly.hairMid} />
          <stop offset="100%" stopColor={painterly.hairDipTip} />
        </linearGradient>

        {/* Silky Multi-Stop Translucent Anime Hair Halo Ribbon */}
        <linearGradient id={hairSheenId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="28%" stopColor={painterly.hairSheen} stopOpacity="0.48" />
          <stop offset="52%" stopColor="#FFFFFF" stopOpacity="0.62" />
          <stop offset="76%" stopColor={rimColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
        </linearGradient>

        <linearGradient id={plateGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="48%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>

        {/* Mastercraft Headgear Maki-e Gold, Forged Steel & Lacquer Gradients */}
        <linearGradient id={hgGoldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={painterly.goldLight} />
          <stop offset="48%" stopColor={painterly.goldBase} />
          <stop offset="100%" stopColor={painterly.goldDeep} />
        </linearGradient>

        <linearGradient id={hgSteelGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={painterly.forgedSteelLight} />
          <stop offset="52%" stopColor={painterly.forgedSteelMid} />
          <stop offset="100%" stopColor={painterly.forgedSteelDark} />
        </linearGradient>

        <linearGradient id={hgLacquerGradId} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#3B4254" />
          <stop offset="42%" stopColor="#1E2433" />
          <stop offset="100%" stopColor="#0E131F" />
        </linearGradient>

        <linearGradient id={gloomGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#140D18" stopOpacity="0.90" />
          <stop offset="55%" stopColor="#1E1B4B" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0" />
        </linearGradient>

        <linearGradient id={sweatGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="55%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>

        {/* Rule-Driven Hair Clipping Masks for Flattened Hat Crowns & Short Helmet Bangs */}
        <clipPath id={`hair_flat_${uid}`}>
          <rect x="44" y="29" width="84" height="58" />
        </clipPath>
        <clipPath id={`hair_bangs_${uid}`}>
          <rect x="54" y="34" width="66" height="46" />
        </clipPath>
      </defs>

      {/* Headband Flowing Cloth Tails (Phase-Lagged Traveling Wind) */}
      {headRule.headbandVisible && (headbandStyle === 'dahi' || headbandStyle === 'miring') && (
        <g>
          <g transform={`rotate(${(scarf1Rot * 0.68).toFixed(2)} 65 40)`}>
            <path
              d="M65 37 Q44 31 30 44 Q45 50 65 43 Z"
              fill={band}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M58 40 Q45 38 36 44" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.24" />
          </g>
          <g transform={`rotate(${(scarf1Rot * 0.45 + resolvedTipRot * 0.52).toFixed(2)} 65 43)`}>
            <path
              d="M65 42 Q45 51 37 64 Q52 59 67 46 Z"
              fill={shiftHexColor(band, -22)}
              stroke={ink}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}

      {/* Back Headgear Layer (Hood Back / Kasa Rim / Samurai Neck Plates) */}
      {headRule.backLayerRequired && renderHeadgearBack()}

      {/* Back Hair Mass (Rule-Driven: full | tucked | hidden) — Root Locked at 0°, Articulated Mid & Tip Wind */}
      {!hideVectorBackHair && headRule.hairBackMode === 'full' && <g>{renderBackHair(1)}</g>}
      {!hideVectorBackHair && headRule.hairBackMode === 'tucked' && (
        <g transform="translate(4, 5) scale(0.86, 0.80)">{renderBackHair(0.42)}</g>
      )}

      {/* 3/4 Semi-Realistic Sculpted Neck, Tendons & Chin Cast Shadow */}
      <path
        d={isFemale ? 'M82.4 64 L93.4 65 L95.0 85 L81.0 85 Z' : 'M79.2 63 L95.6 64 L97.8 84 L77.6 84 Z'}
        fill={`url(#${neckGradId})`}
        stroke={skinInk}
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <path
        d={isFemale ? 'M82.4 66 Q88.8 75 93.4 67 L94.2 76 Q88 80 81.8 75 Z' : 'M79.2 66 Q88 76 95.6 67 L96.4 76 Q87.5 80.5 78.6 75 Z'}
        fill={painterly.skinShadow}
        opacity="0.72"
      />
      {/* Deep Chin-to-Neck Ambient Occlusion & Subtle Sternocleidomastoid Tendon Line */}
      <path
        d={isFemale ? 'M82.8 68.5 Q88.8 74.8 93.2 69.2 Q88.5 76.8 82.4 71.8 Z' : 'M80.0 68.4 Q88 75.5 95.2 69.4 Q87.8 78.2 79.4 72.0 Z'}
        fill={painterly.skinDeepShadow}
        opacity="0.48"
      />
      <path
        d={isFemale ? 'M85.2 74.8 L88.4 82.8' : 'M83.2 74.2 L87.8 82.8 M92.2 74.6 L90.8 82.4'}
        fill="none"
        stroke={skinInk}
        strokeWidth="0.72"
        opacity="0.34"
        strokeLinecap="round"
      />

      {/* Neck Headband Protector ('leher' style) */}
      {headbandStyle === 'leher' && (
        <g>
          <path
            d="M76.5 72 Q88.5 78.5 100.5 72.5 L101.8 79.5 Q88.5 85.5 75.5 79.5 Z"
            fill={band}
            stroke={painterly.accentInk}
            strokeWidth="1.55"
          />
          <rect
            x="87.5"
            y="74.2"
            width="13.5"
            height="6.4"
            rx="1.5"
            transform="rotate(-5 94 77.4)"
            fill={`url(#${plateGradId})`}
            stroke={painterly.metalInk}
            strokeWidth="1.25"
          />
        </g>
      )}

      {/* SINGLE REAR EAR ON LEFT (Painterly Warm Rim + Inner Cartilage Fold) */}
      <g>
        <path
          d="M69.4 46.2 C64.2 46.0, 64.4 56.2, 70.0 57.4"
          fill={`url(#${skinGradId})`}
          stroke={skinInk}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        <ellipse cx="67.5" cy="52.4" rx="2.2" ry="3.2" fill={painterly.skinSss} opacity="0.34" />
        <path d="M67.0 49.6 Q68.0 52.8 69.5 53.8" fill="none" stroke={skinInk} strokeWidth="0.85" opacity="0.62" />
      </g>

      {/* ===== SEMI-REALISTIC 3/4 RIGHT-FACING ANIME HEAD SILHOUETTE (Tinted Thin Lineart) ===== */}
      <path
        d={
          isFemale
            ? 'M68.8 38 C68.8 19.8, 108.0 20.6, 108.4 38.5 L108.0 45.2 L109.0 53.0 C107.6 62.4, 102.0 70.2, 95.8 74.0 C85.8 71.4, 75.4 64.4, 70.6 54.4 Z'
            : 'M67.8 38 C67.8 19.2, 109.0 20.0, 109.2 38.5 L108.5 45.6 L109.8 53.6 L105.2 64.4 L96.2 74.6 L77.2 66.8 L69.8 54.5 Z'
        }
        fill={`url(#${skinGradId})`}
        stroke={skinInk}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />

      {/* Soft Painterly Back-Left Jaw Shadow + Under-Bangs Ambient Shade */}
      <path
        d={
          isFemale
            ? 'M69.5 40 L70.8 54.2 C75.4 64.0, 85.4 70.8, 95.2 73.4 C84.8 68.6, 77.8 60.6, 75.8 49.5 L75.2 40 Z'
            : 'M68.5 39.5 L70.0 54.2 L77.2 66.2 L95.4 73.8 C84.2 67.8, 77.6 60.0, 75.8 49.2 L75.0 39.5 Z'
        }
        fill={painterly.skinShadow}
        opacity="0.46"
      />
      <path
        d="M69.6 39.5 Q89.5 44.5 108.4 39.5 L107.8 44.6 Q89.5 48.0 70.6 44.3 Z"
        fill={painterly.skinDeepShadow}
        opacity="0.18"
      />

      {/* Dramatic Forehead Shadow Band (Misterius Bayangan / Angry / Exhausted) */}
      {gloomOpacity > 0 && (
        <path
          d="M68.4 38 C68.4 22, 109.0 22, 109.0 38.5 L108.6 53.5 Q89 56.5 70.2 53.2 Z"
          fill={`url(#${gloomGradId})`}
          opacity={gloomOpacity}
        />
      )}

      {/* Soft Painterly Subsurface Scattering (SSS) Cheek & Nose-Bridge Warmth */}
      {!coversLowerFace && (
        <g pointerEvents="none" opacity={isFemale ? 0.78 : 0.42}>
          <ellipse cx="80.2" cy="57.8" rx={isFemale ? 6.2 : 5.0} ry={isFemale ? 3.2 : 2.4} fill={`url(#${sssBlushGradId})`} />
          <ellipse cx="104.2" cy="57.2" rx={isFemale ? 4.4 : 3.6} ry={isFemale ? 2.5 : 1.9} fill={`url(#${sssBlushGradId})`} />
          <ellipse cx="97.8" cy="57.4" rx="2.6" ry="1.6" fill={`url(#${sssBlushGradId})`} opacity="0.55" />
        </g>
      )}

      {/* Painterly Cheekbone & Forward Jawline Rim Highlight */}
      <path
        d="M107.2 49.2 Q107.5 56.4 103.2 63.6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.25"
        opacity="0.58"
        strokeLinecap="round"
      />
      <path
        d={isFemale ? 'M102.4 64.6 Q99.4 69.5 95.8 72.2' : 'M103.8 64.8 L96.2 72.8'}
        fill="none"
        stroke={rimColor}
        strokeWidth="1.1"
        opacity="0.48"
        strokeLinecap="round"
      />

      {/* Expressive Cheek Blush Accents + Delicate Anime Hatching */}
      {(isFemale || faceStyle === 2 || isWinSmirk) && !coversLowerFace && (
        <g opacity={isFemale ? (faceStyle === 3 || faceStyle === 7 ? 0.46 : 0.34) : isWinSmirk ? 0.24 : 0.14}>
          <ellipse cx="79.4" cy="57.8" rx={isFemale ? 4.2 : 3.4} ry={isFemale ? 1.8 : 1.3} fill={painterly.skinBlush} />
          <ellipse cx="104.2" cy="57.4" rx={isFemale ? 2.9 : 2.2} ry={isFemale ? 1.4 : 1.0} fill={painterly.skinBlush} />
          {isFemale && (
            <g stroke="#E11D48" strokeWidth="0.65" strokeLinecap="round" opacity="0.52">
              <line x1="77.6" y1="57.2" x2="76.9" y2="58.5" />
              <line x1="79.6" y1="57.1" x2="78.9" y2="58.4" />
              <line x1="103.5" y1="56.8" x2="102.8" y2="58.0" />
            </g>
          )}
        </g>
      )}

      {/* Signature Kunoichi Beauty Mark Mole (Female Face Style W5: Kunoichi Misterius) */}
      {isFemale && faceStyle === 4 && !coversLowerFace && (
        <circle cx="80.6" cy="57.2" r="0.9" fill={eyeInk} opacity="0.86" />
      )}

      {/* Battle Scuff Marks & Critical-HP Grit Wear */}
      {(isHurt || battleWear) && (
        <g stroke="#991B1B" strokeWidth="0.95" strokeLinecap="round" opacity={isHurt ? 0.84 : 0.66}>
          <line x1="74.2" y1="57.8" x2="79.5" y2="56.4" />
          <line x1="75.2" y1="60.2" x2="80.4" y2="58.8" />
          {battleWear && !coversLowerFace && (
            <>
              <ellipse cx="77.2" cy="59.0" rx="4.2" ry="1.8" fill="#7C2D12" stroke="none" opacity="0.22" />
              <line x1="101.8" y1="58.8" x2="105.6" y2="57.8" stroke="#7F1D1D" strokeWidth="0.9" />
            </>
          )}
        </g>
      )}

      {/* Focus / Misterius / Combat-Reactive Eye Chakra Glint */}
      {(isFocus || faceStyle === 7 || eyeGlint) && (
        <g opacity={Math.min(0.82, Math.max(0.46, eyeGlintIntensity || 0.48))}>
          <ellipse cx="85.2" cy="51.0" rx="6.8" ry="3.1" fill={irisGlow} />
          <ellipse cx="103.4" cy="50.8" rx="4.6" ry="2.6" fill={irisGlow} />
        </g>
      )}

      {/* 3/4 Perspective Kimetsu-Style Eyes (Near Left + Far Right) */}
      {render34Eye('near')}
      {render34Eye('far')}

      {/* Crisp Anime 4-Point Chakra Star Glint Flare (Chakra Charged / Overdrive / Cast) */}
      {eyeGlint && !isBlinking && (
        <g pointerEvents="none" opacity={Math.min(0.95, Math.max(0.55, eyeGlintIntensity))}>
          <path
            d="M85.2 44.2 L86.3 49.9 L92.8 51.0 L86.3 52.1 L85.2 57.6 L84.1 52.1 L77.6 51.0 L84.1 49.9 Z"
            fill="#FFFFFF"
            stroke={irisGlow}
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
          <line x1="75.4" y1="51.0" x2="95.0" y2="51.0" stroke={irisGlow} strokeWidth="1.0" strokeLinecap="round" opacity="0.86" />
          <path
            d="M103.4 46.8 L104.2 50.0 L107.8 50.8 L104.2 51.6 L103.4 54.8 L102.6 51.6 L99.0 50.8 L102.6 50.0 Z"
            fill="#FFFFFF"
            opacity="0.85"
          />
        </g>
      )}

      {/* 3/4 Eyebrows */}
      {render34Eyebrows()}

      {/* Semi-Realistic Sculpted 3/4 Anime Nose Bridge (Soft Shadow Plane + Delicate Specular Tip) */}
      {!coversLowerFace && (
        <g>
          <polygon
            points={isFemale ? '96.6,53.8 98.8,57.5 95.8,58.4' : '96.0,52.8 99.4,57.8 95.2,58.8'}
            fill={painterly.skinShadow}
            opacity={isFemale ? '0.42' : '0.60'}
          />
          <path
            d={isFemale ? 'M96.8 54.2 L98.6 57.5 L97.1 58.2' : 'M96.2 52.6 L99.5 57.7 L96.5 59.1'}
            fill="none"
            stroke={skinInk}
            strokeWidth={isFemale ? 0.92 : 1.18}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.84"
          />
          <circle cx={isFemale ? 98.1 : 98.8} cy={isFemale ? 57.0 : 57.1} r="0.62" fill="#FFFFFF" opacity="0.65" />
        </g>
      )}

      {/* Semi-Realistic Sculpted Lip Plane & Lower-Lip Specular Sheen */}
      {!coversLowerFace && !isAngry && !isHurt && !isShocked && (
        <g pointerEvents="none">
          <ellipse
            cx="95.5"
            cy="65.2"
            rx={isFemale ? 3.5 : 3.0}
            ry={isFemale ? 1.4 : 0.95}
            fill={isFemale ? painterly.skinBlush : painterly.skinSss}
            opacity={isFemale ? '0.42' : '0.24'}
          />
          <path
            d={isFemale ? 'M94.2 65.8 Q95.6 66.2 97.0 65.7' : 'M94.5 66.2 Q95.6 66.6 96.8 66.1'}
            fill="none"
            stroke={isFemale ? '#FFFFFF' : painterly.skinShadow}
            strokeWidth={isFemale ? '0.72' : '0.8'}
            strokeLinecap="round"
            opacity={isFemale ? '0.68' : '0.42'}
          />
        </g>
      )}

      {/* 3/4 Mouth */}
      {render34Mouth()}

      {/* 6 Face Accessories (Masker, Scars, Clan Marks, Nose Bandage) */}
      {renderFaceAccessory()}

      {/* Sweat Drop for Shocked/Pain/Exhausted/Critical Battle Wear */}
      {(showSweat || battleWear) && (
        <g>
          <path
            d="M73.5 44.5 C75.7 48.2, 76.0 52.0, 73.5 52.8 C71.0 52.0, 71.3 48.2, 73.5 44.5 Z"
            fill={`url(#${sweatGradId})`}
            stroke={ink}
            strokeWidth="1.05"
          />
          <circle cx="72.9" cy="49.8" r="0.8" fill="#FFFFFF" opacity="0.95" />
        </g>
      )}

      {/* Headband ('dahi' Classic 3/4 or 'miring' Rebellious Slanted) — Governed by Headgear Rule */}
      {headRule.headbandVisible && headbandStyle === 'dahi' && (
        <g>
          <path
            d="M65.8 34.4 Q90 29.2 110.8 34.4 L110.0 42.2 Q90 37.2 66.8 42.2 Z"
            fill={band}
            stroke={painterly.accentInk}
            strokeWidth="1.55"
          />
          <rect
            x="84.5"
            y="32.4"
            width="21.5"
            height="8.6"
            rx="1.8"
            transform="rotate(2.5 95 36.7)"
            fill={`url(#${plateGradId})`}
            stroke={painterly.metalInk}
            strokeWidth="1.35"
          />
          <polygon points="88,33.4 92,33.6 89.2,40.4 85.8,40.2" fill="#FFFFFF" opacity="0.68" />
          <circle cx="87.4" cy="36.6" r="0.85" fill={painterly.metalInk} />
          <circle cx="103.2" cy="37.2" r="0.85" fill={painterly.metalInk} />
          <path
            d="M93.5 35.4 Q96.6 34.5 97.6 37.2 Q95.6 39.5 92.8 38.4"
            fill="none"
            stroke={painterly.metalInk}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        </g>
      )}

      {headRule.headbandVisible && headbandStyle === 'miring' && (
        <g transform="rotate(8 90 38)">
          <path
            d="M65.5 34.0 Q90 29.5 111.5 34.5 L110.5 42.0 Q90 37.2 66.5 41.8 Z"
            fill={band}
            stroke={painterly.accentInk}
            strokeWidth="1.55"
          />
          <rect
            x="84.5"
            y="32.4"
            width="21.0"
            height="8.4"
            rx="1.8"
            fill={`url(#${plateGradId})`}
            stroke={painterly.metalInk}
            strokeWidth="1.35"
          />
          <path d="M91.5 36.6 L99.5 36.6" stroke={painterly.metalInk} strokeWidth="1.45" strokeLinecap="round" />
        </g>
      )}

      {/* Shadow Hood Face Shadow Mask (eyes_only mode) */}
      {headRule.faceMode === 'eyes_only' && (
        <g>
          <path
            d="M70 55 Q90 61 108 55 L104 71 L95 75 L76 68 Z"
            fill="#0B1120"
            opacity="0.76"
          />
          <ellipse cx="85.2" cy="51.2" rx="4.4" ry="2.2" fill={hgAura ?? irisGlow} opacity="0.55" />
          <ellipse cx="103.2" cy="50.8" rx="3.4" ry="1.9" fill={hgAura ?? irisGlow} opacity="0.55" />
        </g>
      )}

      {/* 10 Layered 3/4 Front Hairstyles — Crown Locked at 0°, Subtle Wind-Reactive Bangs & Tendrils */}
      {headRule.hairTopMode === 'full' && headRule.bangsMode === 'full' && (
        <g>
          {renderFrontHair()}
          {/* Reactive Forehead Bangs & Face-Framing Side Locks (Root anchored at hairline/temples) */}
          {(isFemale || hairStyle !== 5) && (
            <g pointerEvents="none">
              {/* Rear Cheek-Framing Lock swaying gently with breeze */}
              <g transform={`rotate(${(resolvedBangsRot * 1.45).toFixed(2)} 68 41)`}>
                <path
                  d={
                    isFemale
                      ? 'M68 40 C66 52, 65 64, 67 74 C70 66, 72 55, 72 42 Z'
                      : 'M67 41 C65 49, 64 56, 66 62 C69 57, 70 50, 71 42 Z'
                  }
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.85"
                  strokeLinejoin="round"
                />
              </g>
              {/* Subtle Center Bangs Tip Flutter */}
              <g transform={`rotate(${(resolvedBangsRot * 0.85).toFixed(2)} 89 31)`}>
                <path
                  d={
                    isFemale
                      ? 'M83 31 L86 45 L91 34 L95 44 L98 32 Z'
                      : 'M82 31 L87 47 L92 34 L97 45 L100 32 Z'
                  }
                  fill={`url(#${hairOmbreId})`}
                  stroke={ink}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  opacity="0.92"
                />
              </g>
              {/* Forward Temple Wisp */}
              {isFemale && (
                <g transform={`rotate(${(resolvedBangsRot * 1.25).toFixed(2)} 109 41)`}>
                  <path
                    d="M108 40 C110 49, 111 58, 108 66 C113 60, 114 50, 112 40 Z"
                    fill={`url(#${hairOmbreId})`}
                    stroke={ink}
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                </g>
              )}
            </g>
          )}
        </g>
      )}
      {headRule.hairTopMode === 'flattened' && (
        <g clipPath={`url(#hair_flat_${uid})`}>{renderFrontHair()}</g>
      )}
      {headRule.hairTopMode === 'hidden' && headRule.bangsMode === 'short' && (
        <g clipPath={`url(#hair_bangs_${uid})`}>{renderFrontHair()}</g>
      )}
      {headRule.hairTopMode === 'full' && headRule.bangsMode === 'short' && (
        <g>{renderFrontHair()}</g>
      )}

      {/* Wind-Reactive Ahoge Crest (Governed strictly by Headgear Occlusion Rule) */}
      {headRule.ahogeVisible && hairStyle !== 5 && hairStyle !== 9 && (
        <g transform={`rotate(${ahogeRot.toFixed(2)} ${ahX} ${ahY})`}>
          <path
            d={`M${ahX - 3} ${ahY + 2} Q${ahX - 8} ${ahY - 9} ${ahX + 6} ${ahY - 12} Q${ahX} ${ahY - 4} ${ahX + 3} ${ahY + 2} Z`}
            fill={`url(#${hairOmbreId})`}
            stroke={ink}
            strokeWidth="1.95"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Front Headgear Layer (Ronin Hat, ANBU Mask, Samurai Kabuto, Shadow Hood, Oni Horns, Tenno, Kage) */}
      {(headRule.frontLayerRequired || Boolean(headgearTier)) && renderHeadgearFront()}
      {renderHeadgearTierFlourish()}
    </g>
  );
};

export interface ModularAnimeFaceSvgProps {
  uid: string;
  appearance: AppearanceConfig;
  element?: ElementType;
  bloodlineColor?: string;
  expression: AnimeExpression;
  size?: number;
  disableAutoBlink?: boolean;
  eyeDynamics?: EyeDynamics2DState;
  studioLightAngle?: StudioLightAngle;
  svgRef?: React.Ref<SVGSVGElement>;
  className?: string;
}

/**
 * Standalone 256x256 Transparent 3/4 Ninja Saga Head & Collar SVG (for Studio & PNG Sprite Sheet Export).
 */
export const ModularAnimeFaceSvg: React.FC<ModularAnimeFaceSvgProps> = ({
  uid,
  appearance,
  element = 'air',
  bloodlineColor,
  expression,
  size = 256,
  disableAutoBlink = false,
  eyeDynamics,
  studioLightAngle,
  svgRef,
  className = '',
}) => {
  const norm = normalizeAppearance(appearance);
  const pal = ANIME_ELEMENT_PALETTE[element];
  const isFemale = norm.gender === 'wanita';
  const painterly = buildPainterlyCharacterPalette({
    skinColor: norm.skinColor,
    bodyPrim: norm.outfitPrimaryColor,
    bodyAcc: norm.outfitAccentColor || pal.trim,
    hairColor: norm.hairColor,
    rimColor: pal.rim,
    element,
  });
  const collarPrimGradId = `mcol_p_${uid}`;
  const collarAccGradId = `mcol_a_${uid}`;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      className={className}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={collarPrimGradId} x1="0.88" y1="0.08" x2="0.12" y2="0.95">
          <stop offset="0%" stopColor={painterly.clothHighlight} />
          <stop offset="46%" stopColor={painterly.clothBase} />
          <stop offset="84%" stopColor={painterly.clothShadow} />
          <stop offset="100%" stopColor={painterly.clothBounce} />
        </linearGradient>
        <linearGradient id={collarAccGradId} x1="0.85" y1="0.1" x2="0.15" y2="0.92">
          <stop offset="0%" stopColor={painterly.accHighlight} />
          <stop offset="52%" stopColor={painterly.accBase} />
          <stop offset="100%" stopColor={painterly.accShadow} />
        </linearGradient>
      </defs>

      {/* 3/4 Angled Semi-Realistic Shinobi Shoulders & Collar */}
      <g>
        <path
          d={
            isFemale
              ? 'M62 206 C72 190, 98 184, 126 184 C154 184, 178 191, 186 208 L194 252 L54 252 Z'
              : 'M48 208 C62 188, 94 182, 128 182 C160 182, 186 190, 198 208 L208 252 L40 252 Z'
          }
          fill={`url(#${collarPrimGradId})`}
          stroke={painterly.clothInk}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d={
            isFemale
              ? 'M82 188 Q128 208 168 188 L174 212 Q128 232 76 212 Z'
              : 'M74 186 Q128 208 174 186 L180 212 Q128 234 68 212 Z'
          }
          fill={`url(#${collarAccGradId})`}
          stroke={painterly.accentInk}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect
          x="122"
          y="202"
          width="20"
          height="14"
          rx="3"
          fill="#D9A74A"
          stroke={painterly.metalInk}
          strokeWidth="1.65"
        />
      </g>

      {/* Scaled High-Detail 3/4 Ninja Saga Head Centered Inside 256x256 */}
      <g transform="translate(128, 184) scale(2.35) translate(-90, -76)">
        <AnimeHeadSvg
          uid={uid}
          appearance={norm}
          element={element}
          bloodlineColor={bloodlineColor}
          expression={expression}
          detailLevel="hd"
          disableAutoBlink={disableAutoBlink}
          eyeDynamics={eyeDynamics}
          studioLightAngle={studioLightAngle}
        />
      </g>
    </svg>
  );
};

/**
 * Serializes 7 SVG nodes into a single transparent 1792x256 PNG data URL.
 */
export async function composeModularSpriteSheetPng(
  svgNodes: (SVGSVGElement | null)[]
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  const validCount = svgNodes.filter(Boolean).length;
  if (validCount < 7) return null;

  const frameSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = frameSize * 7;
  canvas.height = frameSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const serializer = new XMLSerializer();

  const drawFrame = (svgEl: SVGSVGElement, index: number) =>
    new Promise<void>((resolve) => {
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(frameSize));
      clone.setAttribute('height', String(frameSize));
      const markup = serializer.serializeToString(clone);
      const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, index * frameSize, 0, frameSize, frameSize);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });

  for (let i = 0; i < 7; i++) {
    const node = svgNodes[i];
    if (node) {
      await drawFrame(node, i);
    }
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
  };
}
