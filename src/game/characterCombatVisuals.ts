import type { ElementType, WeaponVisualStyle } from './types';
import type { RigAnimState, RigPose } from '../components/sprites/shinobiRigEngine';

export type CharacterCombatStanceMode = 'normal' | 'critical' | 'charged' | 'overdrive';

export interface CharacterCombatStateInput {
  /** Current HP ratio 0..1 (undefined = normal non-battle preview) */
  hpRatio?: number;
  /** Current Chakra/CP ratio 0..1 (undefined = normal non-battle preview) */
  chakraRatio?: number;
  /** Active consecutive hit / combat momentum streak (0+) */
  comboCount?: number;
  /** Backwards-compatible low HP flag */
  lowHp?: boolean;
}

export interface CombatPostureModulation {
  hipYOffset: number;
  torsoRotOffset: number;
  headRotOffset: number;
  armDropOffset: number;
  breathAmpScale: number;
  breathSpeedScale: number;
  tremorAmp: number;
}

export interface CharacterCombatVisualProfile {
  stanceMode: CharacterCombatStanceMode;
  isCriticalHp: boolean;
  isChakraCharged: boolean;
  isComboOverdrive: boolean;
  comboTier: 0 | 1 | 2 | 3;
  /** 0..1 living elemental aura strength */
  auraIntensity: number;
  /** 0..1 rim-light boost passed to cel-shading filter */
  rimBoost: number;
  /** Activates anime eye chakra glint flare */
  eyeGlint: boolean;
  eyeGlintIntensity: number;
  /** Activates subtle critical-HP battle scuff & sweat cues */
  battleWear: boolean;
  posture: CombatPostureModulation;
}

export interface ActionAfterimageGhostSpec {
  id: string;
  dx: number;
  dy: number;
  opacity: number;
  scaleX: number;
  scaleY: number;
  tintMode: 'element' | 'core';
}

export type WeaponSlashArchetype = 'precision_twin' | 'katana_crescent' | 'dual_cross' | 'heavy_shockwave';

export interface WeaponSlashTrailSpec {
  archetype: WeaponSlashArchetype;
  /** Outer elemental energy sweep path in 210x245 rig viewBox */
  outerPath: string;
  /** High-contrast razor white inner core path */
  corePath: string;
  /** Optional secondary intersecting or echo arc */
  secondaryPath?: string;
  /** Decorative elemental spark dots / needles along the slash arc */
  sparks: Array<{ x: number; y: number; r: number; streak?: string }>;
  pivotX: number;
  pivotY: number;
}

export interface ElementActionPalette {
  primary: string;
  bright: string;
  core: string;
  dark: string;
  afterimageFilter: string;
}

export const ELEMENT_ACTION_PALETTES: Record<ElementType, ElementActionPalette> = {
  angin: {
    primary: '#10B981',
    bright: '#5EEAD4',
    core: '#ECFDF5',
    dark: '#065F46',
    afterimageFilter: 'hue-rotate(10deg) saturate(1.45) brightness(1.18)',
  },
  api: {
    primary: '#EA580C',
    bright: '#FDBA74',
    core: '#FFF7ED',
    dark: '#9A3412',
    afterimageFilter: 'sepia(0.35) saturate(1.8) brightness(1.14)',
  },
  petir: {
    primary: '#EAB308',
    bright: '#FEF08A',
    core: '#FEFCE8',
    dark: '#854D0E',
    afterimageFilter: 'sepia(0.22) saturate(1.65) brightness(1.24)',
  },
  air: {
    primary: '#0284C7',
    bright: '#7DD3FC',
    core: '#F0F9FF',
    dark: '#075985',
    afterimageFilter: 'saturate(1.5) brightness(1.16)',
  },
  tanah: {
    primary: '#D97706',
    bright: '#FDE68A',
    core: '#FFFBEB',
    dark: '#78350F',
    afterimageFilter: 'sepia(0.32) saturate(1.4) brightness(1.08)',
  },
};

export const DEFAULT_ACTION_PALETTE: ElementActionPalette = {
  primary: '#38BDF8',
  bright: '#BAE6FD',
  core: '#FFFFFF',
  dark: '#0C4A6E',
  afterimageFilter: 'saturate(1.35) brightness(1.15)',
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Resolves live combat vitals (HP ratio, Chakra ratio, Combo streak) into a deterministic
 * character visual profile governing posture, breathing cadence, expression glint, battle wear,
 * cel-shading rim boost, and living elemental aura intensity.
 */
export function resolveCharacterCombatVisualProfile(
  input: CharacterCombatStateInput,
  animState: RigAnimState
): CharacterCombatVisualProfile {
  const isDead = animState === 'dead';
  const hpRatio =
    typeof input.hpRatio === 'number' && Number.isFinite(input.hpRatio)
      ? clamp(input.hpRatio, 0, 1)
      : input.lowHp
      ? 0.22
      : 1;
  const chakraRatio =
    typeof input.chakraRatio === 'number' && Number.isFinite(input.chakraRatio)
      ? clamp(input.chakraRatio, 0, 1)
      : 0.5;
  const comboCount = Math.max(0, Math.floor(input.comboCount ?? 0));

  const isCriticalHp = !isDead && (Boolean(input.lowHp) || (typeof input.hpRatio === 'number' && hpRatio > 0 && hpRatio < 0.3));
  const isChakraCharged = !isDead && typeof input.chakraRatio === 'number' && chakraRatio >= 0.85;
  const isComboOverdrive = !isDead && comboCount >= 2;

  const comboTier: 0 | 1 | 2 | 3 =
    comboCount >= 6 ? 3 : comboCount >= 4 ? 2 : comboCount >= 2 ? 1 : 0;

  let stanceMode: CharacterCombatStanceMode = 'normal';
  if (!isDead) {
    if (isCriticalHp) {
      stanceMode = 'critical';
    } else if (isComboOverdrive) {
      stanceMode = 'overdrive';
    } else if (isChakraCharged) {
      stanceMode = 'charged';
    }
  }

  const actionEnergy =
    animState === 'cast'
      ? 0.52
      : animState === 'attack'
      ? 0.34
      : animState === 'anticipation'
      ? 0.28
      : animState === 'dodge' || animState === 'run'
      ? 0.22
      : 0;

  const chakraAura = isChakraCharged ? 0.58 + (chakraRatio - 0.85) * 1.4 : 0;
  const comboAura = comboTier === 3 ? 0.72 : comboTier === 2 ? 0.54 : comboTier === 1 ? 0.36 : 0;
  const criticalAura = isCriticalHp ? 0.24 : 0;

  const auraIntensity = isDead
    ? 0
    : clamp(Math.max(chakraAura, comboAura, criticalAura) + actionEnergy * 0.55, 0, 1);

  const rimBoost = isDead
    ? 0
    : clamp(
        (isChakraCharged ? 0.42 : 0) +
          comboTier * 0.16 +
          (animState === 'attack' || animState === 'cast' ? 0.28 : 0) +
          (isCriticalHp ? 0.12 : 0),
        0,
        1
      );

  const eyeGlint = !isDead && (isChakraCharged || isComboOverdrive || animState === 'cast' || animState === 'anticipation');
  const eyeGlintIntensity = eyeGlint
    ? clamp(
        0.45 +
          (isChakraCharged ? 0.3 : 0) +
          comboTier * 0.14 +
          (animState === 'cast' ? 0.25 : 0),
        0.4,
        1
      )
    : 0;

  const battleWear = !isDead && (isCriticalHp || animState === 'hit' || animState === 'stunned');

  let posture: CombatPostureModulation = {
    hipYOffset: 0,
    torsoRotOffset: 0,
    headRotOffset: 0,
    armDropOffset: 0,
    breathAmpScale: 1,
    breathSpeedScale: 1,
    tremorAmp: 0,
  };

  if (!isDead) {
    if (stanceMode === 'critical') {
      posture = {
        hipYOffset: 3.4,
        torsoRotOffset: 5.2,
        headRotOffset: 3.6,
        armDropOffset: 5.8,
        breathAmpScale: 1.7,
        breathSpeedScale: 1.48,
        tremorAmp: 0.9,
      };
    } else if (stanceMode === 'overdrive') {
      posture = {
        hipYOffset: 1.4 + comboTier * 0.4,
        torsoRotOffset: 3.0 + comboTier * 0.8,
        headRotOffset: -2.0,
        armDropOffset: -3.2,
        breathAmpScale: 1.24,
        breathSpeedScale: 1.24,
        tremorAmp: 0,
      };
    } else if (stanceMode === 'charged') {
      posture = {
        hipYOffset: -1.4,
        torsoRotOffset: -2.1,
        headRotOffset: -1.8,
        armDropOffset: -2.6,
        breathAmpScale: 1.15,
        breathSpeedScale: 1.12,
        tremorAmp: 0,
      };
    }
  }

  return {
    stanceMode,
    isCriticalHp,
    isChakraCharged,
    isComboOverdrive,
    comboTier,
    auraIntensity,
    rimBoost,
    eyeGlint,
    eyeGlintIntensity,
    battleWear,
    posture,
  };
}

/**
 * Applies smooth combat-reactive posture modulation (critical exhaustion crouch & heave,
 * chakra-charged poised elevation, combo-overdrive forward aggression) onto a sampled RigPose.
 */
export function applyCombatPostureToPose(
  pose: RigPose,
  profile: CharacterCombatVisualProfile | undefined,
  animState: RigAnimState,
  timeSec: number,
  reducedMotion = false
): RigPose {
  if (!profile || animState === 'dead' || animState === 'win') return pose;
  if (profile.stanceMode === 'normal') return pose;

  const p = profile.posture;
  // Blend down posture offset during violent active attack/dodge frames so keyframe silhouettes stay crisp
  const stateWeight =
    animState === 'idle' || animState === 'walk'
      ? 1.0
      : animState === 'anticipation' || animState === 'stunned'
      ? 0.72
      : 0.35;

  const motionScale = reducedMotion ? 0.35 : 1.0;
  const breathPhase = Math.sin(timeSec * 3.1 * p.breathSpeedScale);
  const extraBreathY = (p.breathAmpScale - 1) * breathPhase * 1.45 * stateWeight * motionScale;
  const extraBreathTorso = (p.breathAmpScale - 1) * breathPhase * 1.15 * stateWeight * motionScale;
  const tremorX =
    p.tremorAmp > 0 && !reducedMotion
      ? Math.sin(timeSec * 29) * p.tremorAmp * 0.55 * stateWeight
      : 0;
  const tremorArm =
    p.tremorAmp > 0 && !reducedMotion
      ? Math.cos(timeSec * 24) * p.tremorAmp * 1.2 * stateWeight
      : 0;

  return {
    ...pose,
    hipX: pose.hipX + tremorX,
    hipY: pose.hipY + p.hipYOffset * stateWeight + extraBreathY,
    torsoRot: pose.torsoRot + p.torsoRotOffset * stateWeight + extraBreathTorso,
    headRot: pose.headRot + p.headRotOffset * stateWeight - extraBreathTorso * 0.45,
    farUpperArmRot: pose.farUpperArmRot + p.armDropOffset * stateWeight + tremorArm,
    nearUpperArmRot: pose.nearUpperArmRot + p.armDropOffset * 0.75 * stateWeight - tremorArm * 0.6,
    farLegRot: pose.farLegRot + p.hipYOffset * 0.65 * stateWeight,
    nearLegRot: pose.nearLegRot - p.hipYOffset * 0.65 * stateWeight,
  };
}

/**
 * Selects weapon-calibrated anime slash trail geometry so every weapon family feels
 * unmistakably distinct when swinging (precision kunai streaks, sweeping katana crescent,
 * criss-cross dual blades, or heavy impact shockwave crescent).
 */
export function getWeaponSlashTrailGeometry(weaponStyle: WeaponVisualStyle): WeaponSlashTrailSpec {
  switch (weaponStyle) {
    case 'belati_ganda':
      return {
        archetype: 'dual_cross',
        outerPath:
          'M106 42 C164 56, 198 112, 180 182 C168 128, 144 82, 98 62 Z',
        corePath:
          'M114 48 C160 64, 188 112, 174 170 C166 126, 144 88, 108 66 Z',
        secondaryPath:
          'M184 52 C158 98, 134 134, 96 168 C134 146, 166 110, 194 64 Z',
        sparks: [
          { x: 182, y: 88, r: 3.0, streak: 'M174 80 L198 92' },
          { x: 162, y: 158, r: 2.6, streak: 'M152 150 L176 168' },
          { x: 124, y: 54, r: 2.2 },
        ],
        pivotX: 132,
        pivotY: 116,
      };

    case 'kunai':
      return {
        archetype: 'precision_twin',
        outerPath:
          'M112 52 C170 68, 198 118, 178 176 C172 128, 152 88, 106 68 Z',
        corePath:
          'M118 57 C166 72, 189 116, 174 166 C169 126, 151 92, 114 71 Z',
        secondaryPath:
          'M126 36 C178 52, 208 106, 192 162 C192 114, 168 72, 122 48 Z',
        sparks: [
          { x: 194, y: 108, r: 2.8, streak: 'M182 96 L208 112' },
          { x: 182, y: 146, r: 2.4, streak: 'M172 138 L198 156' },
          { x: 154, y: 60, r: 2.2 },
        ],
        pivotX: 132,
        pivotY: 114,
      };

    case 'kipas_raksasa':
    case 'sabit_gelap':
    case 'tombak_naga':
      return {
        archetype: 'heavy_shockwave',
        outerPath:
          'M100 22 C192 42, 224 128, 178 210 C172 140, 148 80, 88 52 Z',
        corePath:
          'M110 32 C182 52, 208 124, 174 196 C170 138, 148 86, 100 56 Z',
        secondaryPath:
          'M128 18 C206 46, 232 134, 194 214 C212 138, 192 66, 122 30 Z',
        sparks: [
          { x: 206, y: 92, r: 3.8, streak: 'M190 78 L220 96' },
          { x: 202, y: 158, r: 3.4, streak: 'M188 148 L218 172' },
          { x: 158, y: 42, r: 2.8, streak: 'M146 32 L170 46' },
          { x: 168, y: 196, r: 2.6 },
        ],
        pivotX: 124,
        pivotY: 118,
      };

    case 'katana':
    case 'pedang_petir':
    case 'pedang_api':
    default:
      return {
        archetype: 'katana_crescent',
        outerPath:
          'M108 30 C186 48, 214 126, 174 202 C170 136, 148 80, 96 54 Z',
        corePath:
          'M116 38 C178 56, 202 124, 170 190 C168 134, 148 86, 106 58 Z',
        secondaryPath:
          'M132 46 C174 68, 188 122, 162 174 C172 124, 160 80, 126 56 Z',
        sparks: [
          { x: 198, y: 98, r: 3.2, streak: 'M184 88 L212 102' },
          { x: 186, y: 164, r: 2.8, streak: 'M174 156 L200 174' },
          { x: 152, y: 48, r: 2.2 },
        ],
        pivotX: 128,
        pivotY: 118,
      };
  }
}

/**
 * Computes lightweight 2-step anime kinetic afterimage specs behind the live character
 * during high-velocity action frames (attack strike, dodge evade, jutsu cast surge, ninja run).
 */
export function resolveActionAfterimageSpecs(
  animState: RigAnimState,
  pose: RigPose,
  combatProfile: CharacterCombatVisualProfile,
  reducedMotion: boolean
): ActionAfterimageGhostSpec[] {
  if (reducedMotion || animState === 'dead') return [];

  const overdriveBoost = combatProfile.isComboOverdrive ? 0.1 : 0;

  if (animState === 'dodge') {
    return [
      { id: 'ghost_far', dx: -24, dy: -2, opacity: 0.22 + overdriveBoost * 0.5, scaleX: 0.96, scaleY: 1.02, tintMode: 'element' },
      { id: 'ghost_near', dx: -12, dy: -1, opacity: 0.36 + overdriveBoost * 0.6, scaleX: 0.98, scaleY: 1.01, tintMode: 'core' },
    ];
  }

  if (animState === 'attack' && (pose.smearAlpha > 0.08 || pose.isHitstop)) {
    const strength = Math.max(0.55, pose.smearAlpha);
    return [
      { id: 'ghost_far', dx: -20 * strength, dy: 2, opacity: (0.20 + overdriveBoost * 0.7) * strength, scaleX: 0.97, scaleY: 1.02, tintMode: 'element' },
      { id: 'ghost_near', dx: -10 * strength, dy: 1, opacity: (0.34 + overdriveBoost * 0.8) * strength, scaleX: 0.99, scaleY: 1.01, tintMode: 'core' },
    ];
  }

  if (animState === 'cast') {
    return [
      { id: 'ghost_far', dx: -9, dy: -5, opacity: 0.22 + overdriveBoost * 0.6, scaleX: 1.04, scaleY: 1.03, tintMode: 'element' },
      { id: 'ghost_near', dx: 7, dy: -3, opacity: 0.16 + overdriveBoost * 0.4, scaleX: 1.02, scaleY: 1.02, tintMode: 'core' },
    ];
  }

  if (animState === 'run') {
    return [
      { id: 'ghost_far', dx: -22, dy: 1, opacity: 0.20 + overdriveBoost * 0.5, scaleX: 0.95, scaleY: 1.0, tintMode: 'element' },
      { id: 'ghost_near', dx: -11, dy: 0.5, opacity: 0.32 + overdriveBoost * 0.6, scaleX: 0.98, scaleY: 1.0, tintMode: 'core' },
    ];
  }

  if (animState === 'anticipation' && (combatProfile.isChakraCharged || combatProfile.isComboOverdrive)) {
    return [
      { id: 'ghost_charge', dx: -6, dy: -2, opacity: 0.22, scaleX: 1.02, scaleY: 1.02, tintMode: 'element' },
    ];
  }

  return [];
}
