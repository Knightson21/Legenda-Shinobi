import type { WeaponVisualStyle } from './types';
import type { RigAnimState } from '../components/sprites/shinobiRigEngine';
import {
  evaluateTransitionCurve,
  resolvePoseTransitionSpec,
  type PoseTransitionEasing,
  type PoseTransitionStateInfo,
} from './studioSkeletonSystem';

export type WeaponWeightClass = 'ringan' | 'sedang' | 'berat';

export interface WeaponWeightProfile {
  style: WeaponVisualStyle;
  weightClass: WeaponWeightClass;
  label: string;
  /** Illustrative mass in kg for consistent physical scaling */
  weightKg: number;
  /** Normalized weight factor (~0.55 light .. ~1.45 heavy) */
  weightFactor: number;
  /** Skeletal cross-fade transition duration (seconds) when entering/exiting attack */
  blendDurationSec: number;
  /** Playback tempo multiplier for attack clip (light = snappier, heavy = deliberate) */
  attackSpeedScale: number;
  /** Hitstop duration multiplier on strike contact */
  hitstopScale: number;
  /** Vertical squash scaleY (< 1) at wind-up apex (scaleX = 1 / scaleY) */
  anticipationSquashY: number;
  /** Horizontal lunge stretch scaleX (> 1) at strike release (scaleY = 1 / scaleX) */
  releaseStretchX: number;
  /** Directional lead-arm elongation during strike arc */
  armStretchMax: number;
  /** Kinetic forward shear angle (deg) on lunge release */
  shearDegMax: number;
  /** Extra downward crouch hip drop (px) during anticipation wind-up */
  windupHipDropPx: number;
  /** Extra overhead/back coil (deg) applied to lead arm & torso on heavy wind-up */
  windupArmPullDeg: number;
  /** Damped follow-through squash/stretch bounce amplitude */
  settleOscillationAmp: number;
  /** Spring damping coefficient on recovery settle */
  settleDamping: number;
}

/**
 * Deterministic physical weight profiles for all 8 Shinobi weapon visual archetypes.
 * Governs idle-to-attack skeletal transition timing, anticipation crouch squash,
 * strike release elongation, hitstop shockwave, and follow-through recovery settle.
 */
export const WEAPON_WEIGHT_PROFILES: Record<WeaponVisualStyle, WeaponWeightProfile> = {
  // === RINGAN (Light & Agile) ===
  kunai: {
    style: 'kunai',
    weightClass: 'ringan',
    label: 'Ringan',
    weightKg: 0.45,
    weightFactor: 0.58,
    blendDurationSec: 0.075,
    attackSpeedScale: 1.12,
    hitstopScale: 0.82,
    anticipationSquashY: 0.945,
    releaseStretchX: 1.095,
    armStretchMax: 1.07,
    shearDegMax: 4.6,
    windupHipDropPx: 1.8,
    windupArmPullDeg: -3.5,
    settleOscillationAmp: 0.024,
    settleDamping: 13.0,
  },
  belati_ganda: {
    style: 'belati_ganda',
    weightClass: 'ringan',
    label: 'Ringan',
    weightKg: 0.9,
    weightFactor: 0.66,
    blendDurationSec: 0.082,
    attackSpeedScale: 1.09,
    hitstopScale: 0.88,
    anticipationSquashY: 0.932,
    releaseStretchX: 1.11,
    armStretchMax: 1.085,
    shearDegMax: 5.4,
    windupHipDropPx: 2.4,
    windupArmPullDeg: -5.0,
    settleOscillationAmp: 0.028,
    settleDamping: 12.2,
  },

  // === SEDANG (Balanced Kenjutsu) ===
  katana: {
    style: 'katana',
    weightClass: 'sedang',
    label: 'Sedang',
    weightKg: 2.2,
    weightFactor: 0.95,
    blendDurationSec: 0.108,
    attackSpeedScale: 1.0,
    hitstopScale: 1.0,
    anticipationSquashY: 0.895,
    releaseStretchX: 1.145,
    armStretchMax: 1.115,
    shearDegMax: 7.4,
    windupHipDropPx: 4.2,
    windupArmPullDeg: -9.5,
    settleOscillationAmp: 0.042,
    settleDamping: 10.0,
  },
  pedang_petir: {
    style: 'pedang_petir',
    weightClass: 'sedang',
    label: 'Sedang',
    weightKg: 2.6,
    weightFactor: 1.02,
    blendDurationSec: 0.102,
    attackSpeedScale: 1.03,
    hitstopScale: 1.05,
    anticipationSquashY: 0.885,
    releaseStretchX: 1.16,
    armStretchMax: 1.125,
    shearDegMax: 8.2,
    windupHipDropPx: 4.6,
    windupArmPullDeg: -10.5,
    settleOscillationAmp: 0.046,
    settleDamping: 9.8,
  },
  pedang_api: {
    style: 'pedang_api',
    weightClass: 'sedang',
    label: 'Sedang',
    weightKg: 3.8,
    weightFactor: 1.12,
    blendDurationSec: 0.122,
    attackSpeedScale: 0.96,
    hitstopScale: 1.12,
    anticipationSquashY: 0.87,
    releaseStretchX: 1.172,
    armStretchMax: 1.135,
    shearDegMax: 8.8,
    windupHipDropPx: 5.2,
    windupArmPullDeg: -13.0,
    settleOscillationAmp: 0.052,
    settleDamping: 9.0,
  },

  // === BERAT (Heavy War Arms) ===
  sabit_gelap: {
    style: 'sabit_gelap',
    weightClass: 'berat',
    label: 'Berat',
    weightKg: 7.4,
    weightFactor: 1.28,
    blendDurationSec: 0.142,
    attackSpeedScale: 0.9,
    hitstopScale: 1.24,
    anticipationSquashY: 0.842,
    releaseStretchX: 1.198,
    armStretchMax: 1.155,
    shearDegMax: 10.0,
    windupHipDropPx: 6.4,
    windupArmPullDeg: -17.5,
    settleOscillationAmp: 0.064,
    settleDamping: 8.0,
  },
  tombak_naga: {
    style: 'tombak_naga',
    weightClass: 'berat',
    label: 'Berat',
    weightKg: 8.8,
    weightFactor: 1.33,
    blendDurationSec: 0.148,
    attackSpeedScale: 0.88,
    hitstopScale: 1.28,
    anticipationSquashY: 0.832,
    releaseStretchX: 1.212,
    armStretchMax: 1.168,
    shearDegMax: 10.6,
    windupHipDropPx: 6.8,
    windupArmPullDeg: -19.0,
    settleOscillationAmp: 0.068,
    settleDamping: 7.6,
  },
  kipas_raksasa: {
    style: 'kipas_raksasa',
    weightClass: 'berat',
    label: 'Berat',
    weightKg: 13.5,
    weightFactor: 1.44,
    blendDurationSec: 0.162,
    attackSpeedScale: 0.84,
    hitstopScale: 1.38,
    anticipationSquashY: 0.812,
    releaseStretchX: 1.232,
    armStretchMax: 1.182,
    shearDegMax: 11.6,
    windupHipDropPx: 7.8,
    windupArmPullDeg: -22.5,
    settleOscillationAmp: 0.076,
    settleDamping: 7.0,
  },
};

export function getWeaponWeightProfile(style?: WeaponVisualStyle): WeaponWeightProfile {
  return WEAPON_WEIGHT_PROFILES[style ?? 'kunai'] ?? WEAPON_WEIGHT_PROFILES.kunai;
}

export interface WeaponSquashDeformation {
  /** Foot-anchored whole-body horizontal scale (volume-conserving with bodyScaleY) */
  bodyScaleX: number;
  /** Foot-anchored whole-body vertical scale */
  bodyScaleY: number;
  /** Forward kinetic shear tilt (degrees) during lunge & impact */
  bodySkewX: number;
  /** Complementary upper-torso squash/stretch multipliers */
  torsoScaleMultX: number;
  torsoScaleMultY: number;
  /** Directional lead striking arm stretch multipliers */
  leadArmScaleX: number;
  leadArmScaleY: number;
  /** Weighted skeletal channel offsets added smoothly during wind-up / strike / settle */
  hipXOffset: number;
  hipYOffset: number;
  torsoRotOffset: number;
  farUpperArmOffset: number;
  farLowerArmOffset: number;
  weaponRotOffset: number;
  nearLegOffset: number;
  nearShinOffset: number;
  farLegOffset: number;
  farShinOffset: number;
  weightClass: WeaponWeightClass;
}

const IDENTITY_DEFORM: WeaponSquashDeformation = {
  bodyScaleX: 1,
  bodyScaleY: 1,
  bodySkewX: 0,
  torsoScaleMultX: 1,
  torsoScaleMultY: 1,
  leadArmScaleX: 1,
  leadArmScaleY: 1,
  hipXOffset: 0,
  hipYOffset: 0,
  torsoRotOffset: 0,
  farUpperArmOffset: 0,
  farLowerArmOffset: 0,
  weaponRotOffset: 0,
  nearLegOffset: 0,
  nearShinOffset: 0,
  farLegOffset: 0,
  farShinOffset: 0,
  weightClass: 'ringan',
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates volume-preserving squash-and-stretch deformation for a single normalized
 * animation progress `u ∈ [0..1]`, tuned directly to the equipped weapon's weight profile.
 *
 * - `attack`: 3-phase dynamic curve
 *     1) Anticipation Wind-Up Squash (`u ∈ [0..0.24]`): compress vertically into planted feet,
 *        coil hips/knees/shoulder back heavier for heavier weapons.
 *     2) Explosive Release Stretch (`u ∈ [0.24..0.46]`): snap forward into horizontal lunge
 *        stretch + lead-arm elongation + kinetic forward shear; crisp impact squash on hitstop.
 *     3) Weighted Follow-Through & Damped Settle (`u ∈ [0.46..1.0]`): absorb weapon momentum
 *        with an underdamped spring bounce back to neutral guard.
 * - `anticipation`: steady coiled crouch proportional to weapon weight.
 * - `cast`: milder chakra-gathering compression -> upward release stretch.
 */
export function evaluateWeaponSquashAtFrame(params: {
  animState: string;
  progress: number;
  isHitstop?: boolean;
  weaponStyle?: WeaponVisualStyle;
  intensity?: number;
}): WeaponSquashDeformation {
  const { animState, progress, isHitstop = false, weaponStyle, intensity = 1 } = params;
  const profile = getWeaponWeightProfile(weaponStyle);
  const k = clamp(intensity, 0, 1.4);

  if (k <= 0.01 || animState === 'dead') {
    return { ...IDENTITY_DEFORM, weightClass: profile.weightClass };
  }

  const u = clamp(progress, 0, 1);

  if (animState === 'attack') {
    // Phase 1: Wind-up anticipation squash (peaks around u = 0.13 .. 0.17, matching attack frame ~2-3)
    const windupRise = smoothstep(0.0, 0.13, u);
    const windupFall = 1 - smoothstep(0.16, 0.27, u);
    const windupEnv = windupRise * windupFall;

    // Phase 2: Release strike stretch (peaks around u = 0.26 .. 0.34, matching attack frame ~4-6)
    const strikeRise = smoothstep(0.18, 0.28, u);
    const strikeFall = 1 - smoothstep(0.35, 0.56, u);
    const strikeEnv = strikeRise * strikeFall;

    // Phase 3: Weighted follow-through overshoot & damped settle (u = 0.45 .. 1.0)
    const settleProgress = clamp((u - 0.44) / 0.56, 0, 1);
    const settleEnvelope =
      settleProgress > 0
        ? Math.exp(-profile.settleDamping * settleProgress * 0.58) *
          Math.sin(settleProgress * Math.PI * 2.35) *
          (1 - smoothstep(0.84, 1.0, u))
        : 0;

    // Hitstop impact micro-compression shockwave (feels heavier with heavy weapons)
    const impactPulse = isHitstop ? 0.55 * profile.weightFactor : 0;

    // Compute volume-preserving body scale:
    // Wind-up compresses Y (<1) and widens X (>1); Release stretches X (>1) and narrows Y (<1) slightly
    // while leaning forward with dynamic shear!
    const squashDeltaY = (profile.anticipationSquashY - 1) * windupEnv * k; // negative
    const stretchDeltaX = (profile.releaseStretchX - 1) * strikeEnv * k; // positive
    const settleDeltaY = -profile.settleOscillationAmp * settleEnvelope * k;
    const hitstopSquashY = -0.042 * impactPulse * k;

    // Combine Y compression (windup + hitstop + settle) and X stretch (release)
    // Maintain strict area preservation (scaleX * scaleY ≈ 1)
    let bodyScaleY = 1 + squashDeltaY + hitstopSquashY + settleDeltaY - stretchDeltaX * 0.62;
    bodyScaleY = clamp(bodyScaleY, 0.76, 1.18);
    let bodyScaleX = 1 / bodyScaleY;
    // Slight directional horizontal reach boost at release apex
    bodyScaleX = clamp(bodyScaleX + stretchDeltaX * 0.24, 0.84, 1.28);

    // Kinetic forward/backward shear (leaning back on heavy wind-up, driving forward on strike)
    const bodySkewX = clamp(
      (-profile.shearDegMax * 0.58 * windupEnv +
        profile.shearDegMax * strikeEnv +
        settleEnvelope * profile.shearDegMax * 0.22) *
        k,
      -12,
      14
    );

    // Complementary torso compression/extension (keeps torso supple relative to legs)
    const torsoScaleMultY = clamp(
      1 + squashDeltaY * 0.42 + stretchDeltaX * 0.35 - impactPulse * 0.025 * k,
      0.86,
      1.16
    );
    const torsoScaleMultX = clamp(1 / torsoScaleMultY, 0.86, 1.16);

    // Lead striking arm directional stretch during explosive slash/thrust
    const armElongation = (profile.armStretchMax - 1) * (strikeEnv * 0.95 + impactPulse * 0.25) * k;
    const leadArmScaleX = clamp(1 + armElongation, 0.92, 1.22);
    const leadArmScaleY = clamp(1 / Math.sqrt(leadArmScaleX), 0.88, 1.06);

    // Weight-driven skeletal coil offsets (heavy weapons pull further back & drop hips deeper)
    const hipYOffset = (profile.windupHipDropPx * windupEnv + impactPulse * 2.2) * k;
    const hipXOffset =
      (-profile.weightFactor * 4.5 * windupEnv + profile.weightFactor * 4.2 * strikeEnv) * k;
    const torsoRotOffset =
      (profile.windupArmPullDeg * 0.42 * windupEnv + profile.weightFactor * 5.2 * strikeEnv) * k;
    const farUpperArmOffset =
      (profile.windupArmPullDeg * windupEnv + profile.weightFactor * 6.5 * strikeEnv) * k;
    const farLowerArmOffset = (profile.windupArmPullDeg * 0.45 * windupEnv) * k;
    const weaponRotOffset =
      (profile.windupArmPullDeg * 0.65 * windupEnv + profile.weightFactor * 9.0 * strikeEnv) * k;

    // Grounded knee flexion countering hip drop so feet stay planted
    const kneeFlex = profile.weightFactor * 7.5 * windupEnv * k;

    return {
      bodyScaleX,
      bodyScaleY,
      bodySkewX,
      torsoScaleMultX,
      torsoScaleMultY,
      leadArmScaleX,
      leadArmScaleY,
      hipXOffset,
      hipYOffset,
      torsoRotOffset,
      farUpperArmOffset,
      farLowerArmOffset,
      weaponRotOffset,
      nearLegOffset: -kneeFlex * 0.7,
      nearShinOffset: kneeFlex * 1.05,
      farLegOffset: kneeFlex * 0.55,
      farShinOffset: -kneeFlex * 0.65,
      weightClass: profile.weightClass,
    };
  }

  if (animState === 'anticipation') {
    // Sustained weighted crouch preparing for strike
    const pulse = 0.85 + 0.15 * Math.sin(u * Math.PI * 2);
    const squashY = clamp(1 + (profile.anticipationSquashY - 1) * 0.72 * pulse * k, 0.82, 1.0);
    const squashX = clamp(1 / squashY, 1.0, 1.22);
    return {
      ...IDENTITY_DEFORM,
      bodyScaleX: squashX,
      bodyScaleY: squashY,
      bodySkewX: -profile.shearDegMax * 0.42 * pulse * k,
      torsoScaleMultX: 1 + (squashX - 1) * 0.35,
      torsoScaleMultY: 1 + (squashY - 1) * 0.35,
      hipYOffset: profile.windupHipDropPx * 0.75 * pulse * k,
      hipXOffset: -profile.weightFactor * 3.2 * pulse * k,
      torsoRotOffset: profile.windupArmPullDeg * 0.35 * pulse * k,
      farUpperArmOffset: profile.windupArmPullDeg * 0.55 * pulse * k,
      weaponRotOffset: profile.windupArmPullDeg * 0.4 * pulse * k,
      weightClass: profile.weightClass,
    };
  }

  if (animState === 'cast') {
    // Subtler chakra-channeling squash -> upward release stretch
    const gatherEnv = smoothstep(0, 0.2, u) * (1 - smoothstep(0.22, 0.36, u));
    const castEnv = smoothstep(0.26, 0.38, u) * (1 - smoothstep(0.48, 0.78, u));
    const scaleY = clamp(1 - 0.055 * gatherEnv * k + 0.068 * castEnv * k, 0.9, 1.1);
    const scaleX = clamp(1 / scaleY, 0.91, 1.11);
    return {
      ...IDENTITY_DEFORM,
      bodyScaleX: scaleX,
      bodyScaleY: scaleY,
      bodySkewX: (-2.5 * gatherEnv + 3.2 * castEnv) * k,
      torsoScaleMultX: 1 + (scaleX - 1) * 0.4,
      torsoScaleMultY: 1 + (scaleY - 1) * 0.4,
      leadArmScaleX: 1 + 0.05 * castEnv * k,
      leadArmScaleY: 1 - 0.025 * castEnv * k,
      hipYOffset: (2.2 * gatherEnv - 1.8 * castEnv) * k,
      weightClass: profile.weightClass,
    };
  }

  return { ...IDENTITY_DEFORM, weightClass: profile.weightClass };
}

export interface BlendableSkeletalPose {
  hipX: number;
  hipY: number;
  torsoRot: number;
  torsoScaleX: number;
  torsoScaleY: number;
  bodyScaleX: number;
  bodyScaleY: number;
  bodySkewX: number;
  leadArmScaleX: number;
  leadArmScaleY: number;
  headRot: number;
  farUpperArmRot: number;
  farLowerArmRot: number;
  nearUpperArmRot: number;
  nearLowerArmRot: number;
  weaponRot: number;
  farLegRot: number;
  farShinRot: number;
  nearLegRot: number;
  nearShinRot: number;
  skirtRot: number;
  scarf1Rot: number;
  scarf2Rot: number;
  scarf3Rot: number;
  hairBackRot: number;
  hairMidRot: number;
  hairTipRot: number;
  hairBangsRot: number;
  ahogeRot: number;
}

const BLEND_KEYS: (keyof BlendableSkeletalPose)[] = [
  'hipX',
  'hipY',
  'torsoRot',
  'torsoScaleX',
  'torsoScaleY',
  'bodyScaleX',
  'bodyScaleY',
  'bodySkewX',
  'leadArmScaleX',
  'leadArmScaleY',
  'headRot',
  'farUpperArmRot',
  'farLowerArmRot',
  'nearUpperArmRot',
  'nearLowerArmRot',
  'weaponRot',
  'farLegRot',
  'farShinRot',
  'nearLegRot',
  'nearShinRot',
  'skirtRot',
  'scarf1Rot',
  'scarf2Rot',
  'scarf3Rot',
  'hairBackRot',
  'hairMidRot',
  'hairTipRot',
  'hairBangsRot',
  'ahogeRot',
];

/**
 * Stateful Skeletal Transition Controller for Player & Shinobi Characters.
 *
 * Eliminates abrupt pose popping between animation clips (especially `idle` -> `attack`
 * and `attack` -> `idle`) by cross-fading all skeletal bone channels from the outgoing
 * snapshot while injecting a dynamic weapon-weight squash-and-stretch impulse right
 * across the transition boundary.
 */
export class ShinobiTransitionController {
  private lastState: RigAnimState | null = null;
  private fromState: RigAnimState | null = null;
  private lastOutputPose: BlendableSkeletalPose | null = null;
  private outgoingSnapshot: BlendableSkeletalPose | null = null;
  private transitionElapsedSec = 0;
  private transitionDurationSec = 0;
  private transitionEasing: PoseTransitionEasing = 'smooth_hermite';
  private transitionArcLiftPx = 0;
  /** Extra boundary impulse when entering/exiting attack or transitioning across ragdoll poses */
  private transitionMode: 'none' | 'enter_attack' | 'exit_attack' | 'ragdoll_pose' | 'general' =
    'none';
  private activeProfile: WeaponWeightProfile = WEAPON_WEIGHT_PROFILES.kunai;

  public reset(): void {
    this.lastState = null;
    this.fromState = null;
    this.lastOutputPose = null;
    this.outgoingSnapshot = null;
    this.transitionElapsedSec = 0;
    this.transitionDurationSec = 0;
    this.transitionEasing = 'smooth_hermite';
    this.transitionArcLiftPx = 0;
    this.transitionMode = 'none';
  }

  /** Seeds a static/locked pose snapshot (e.g. static_fullbody) so the next pose blends smoothly out of it */
  public seedSnapshot(state: RigAnimState, pose: BlendableSkeletalPose): void {
    this.lastState = state;
    this.fromState = null;
    this.lastOutputPose = this.extractBlendable(pose);
    this.outgoingSnapshot = null;
    this.transitionElapsedSec = 0;
    this.transitionDurationSec = 0;
    this.transitionEasing = 'smooth_hermite';
    this.transitionArcLiftPx = 0;
    this.transitionMode = 'none';
  }

  public getTransitionState(fallbackToState: RigAnimState): PoseTransitionStateInfo {
    const active = Boolean(this.outgoingSnapshot && this.transitionDurationSec > 0);
    const progress = active
      ? clamp(this.transitionElapsedSec / Math.max(1e-4, this.transitionDurationSec), 0, 1)
      : 1;
    return {
      active,
      fromState: active ? this.fromState : null,
      toState: this.lastState ?? fallbackToState,
      progress: Number(progress.toFixed(3)),
      durationMs: Math.round(this.transitionDurationSec * 1000),
      easing: this.transitionEasing,
    };
  }

  public beginStateIfChanged(nextState: RigAnimState, weaponStyle?: WeaponVisualStyle): void {
    const profile = getWeaponWeightProfile(weaponStyle);
    this.activeProfile = profile;

    if (this.lastState === null) {
      this.lastState = nextState;
      return;
    }
    if (this.lastState === nextState) return;

    const prevState = this.lastState;
    this.fromState = prevState;
    this.lastState = nextState;

    if (!this.lastOutputPose || nextState === 'dead') {
      this.outgoingSnapshot = null;
      this.transitionDurationSec = 0;
      this.transitionArcLiftPx = 0;
      this.transitionMode = 'none';
      return;
    }

    // Snapshot outgoing bone channels so the new clip blends seamlessly without snapping
    this.outgoingSnapshot = { ...this.lastOutputPose };
    this.transitionElapsedSec = 0;

    const isRagdollLibraryPose = (s: RigAnimState): boolean =>
      s === 'static_fullbody' ||
      s === 'guard_seal' ||
      s === 'crouch_charge' ||
      s === 'surge_coil' ||
      s === 'aerial_leap' ||
      s === 'ground_slam' ||
      s === 'ragdoll_combo';

    const isEnteringStrike =
      (nextState === 'attack' || nextState === 'cast') &&
      (prevState === 'idle' ||
        prevState === 'walk' ||
        prevState === 'run' ||
        prevState === 'anticipation');
    const isExitingStrike =
      (prevState === 'attack' || prevState === 'cast' || prevState === 'anticipation') &&
      (nextState === 'idle' || nextState === 'walk' || nextState === 'run');

    if (isRagdollLibraryPose(prevState) || isRagdollLibraryPose(nextState)) {
      const spec = resolvePoseTransitionSpec(prevState, nextState);
      this.transitionMode = 'ragdoll_pose';
      this.transitionDurationSec = Math.max(0.06, spec.durationMs / 1000);
      this.transitionEasing = spec.easing;
      this.transitionArcLiftPx = spec.arcLiftPx;
    } else if (isEnteringStrike) {
      this.transitionMode = 'enter_attack';
      this.transitionDurationSec = profile.blendDurationSec;
      this.transitionEasing = 'smooth_hermite';
      this.transitionArcLiftPx = 0;
    } else if (isExitingStrike) {
      this.transitionMode = 'exit_attack';
      // Heavy weapons take noticeably longer to settle their follow-through inertia into idle
      this.transitionDurationSec = profile.blendDurationSec * 1.45;
      this.transitionEasing = 'ease_out';
      this.transitionArcLiftPx = 0;
    } else {
      this.transitionMode = 'general';
      this.transitionDurationSec = nextState === 'hit' ? 0.055 : 0.11;
      this.transitionEasing = 'smooth_hermite';
      this.transitionArcLiftPx = 0;
    }
  }

  public step<T extends BlendableSkeletalPose>(
    incomingPose: T,
    dtSec: number,
    weaponStyle?: WeaponVisualStyle,
    reducedMotion = false
  ): T {
    const profile = getWeaponWeightProfile(weaponStyle);
    this.activeProfile = profile;
    const dt = clamp(dtSec, 0.001, 0.08);

    if (!this.outgoingSnapshot || this.transitionDurationSec <= 0) {
      this.lastOutputPose = this.extractBlendable(incomingPose);
      return incomingPose;
    }

    this.transitionElapsedSec += dt;
    const rawU = clamp(this.transitionElapsedSec / this.transitionDurationSec, 0, 1);
    const alpha = evaluateTransitionCurve(rawU, this.transitionEasing);

    const out: T = { ...incomingPose };
    const snap = this.outgoingSnapshot;
    for (let i = 0; i < BLEND_KEYS.length; i++) {
      const k = BLEND_KEYS[i];
      out[k] = (snap[k] + (incomingPose[k] - snap[k]) * alpha) as T[typeof k];
    }

    // Inject crisp volume-preserving boundary squash/stretch across transitions
    const motionGain = reducedMotion ? 0.25 : 1.0;
    if (this.transitionMode === 'ragdoll_pose' && Math.abs(this.transitionArcLiftPx) > 0.1) {
      // Ballistic arc lift (e.g. upward spring hop into aerial_leap or downward drive into ground_slam)
      const arcBell = Math.sin(rawU * Math.PI);
      out.hipY += this.transitionArcLiftPx * arcBell * motionGain;
    } else if (this.transitionMode === 'enter_attack') {
      // Elastic anticipation dip right as the shinobi shifts weight out of idle into wind-up
      const bell = Math.sin(rawU * Math.PI);
      const extraSquashY = (profile.anticipationSquashY - 1) * 0.42 * bell * motionGain;
      const nextY = clamp(out.bodyScaleY + extraSquashY, 0.76, 1.18);
      const nextX = clamp(1 / nextY, 0.84, 1.28);
      out.bodyScaleY = nextY;
      out.bodyScaleX = nextX;
      out.hipY += profile.windupHipDropPx * 0.45 * bell * motionGain;
      out.bodySkewX = clamp(
        out.bodySkewX - profile.shearDegMax * 0.35 * bell * motionGain,
        -12,
        14
      );
    } else if (this.transitionMode === 'exit_attack') {
      // Damped weight-absorption bounce when returning from strike back into idle guard
      const settleWave =
        Math.exp(-profile.settleDamping * rawU * 0.5) * Math.sin(rawU * Math.PI * 1.5);
      const deltaY = -profile.settleOscillationAmp * 0.85 * settleWave * motionGain;
      const nextY = clamp(out.bodyScaleY + deltaY, 0.84, 1.14);
      const nextX = clamp(1 / nextY, 0.88, 1.2);
      out.bodyScaleY = nextY;
      out.bodyScaleX = nextX;
      out.hipY += Math.max(0, -deltaY * 18) * motionGain;
    }

    if (rawU >= 1) {
      this.outgoingSnapshot = null;
      this.transitionDurationSec = 0;
      this.transitionArcLiftPx = 0;
      this.transitionMode = 'none';
    }

    this.lastOutputPose = this.extractBlendable(out);
    return out;
  }

  private extractBlendable(p: BlendableSkeletalPose): BlendableSkeletalPose {
    return {
      hipX: p.hipX,
      hipY: p.hipY,
      torsoRot: p.torsoRot,
      torsoScaleX: p.torsoScaleX,
      torsoScaleY: p.torsoScaleY,
      bodyScaleX: p.bodyScaleX,
      bodyScaleY: p.bodyScaleY,
      bodySkewX: p.bodySkewX,
      leadArmScaleX: p.leadArmScaleX,
      leadArmScaleY: p.leadArmScaleY,
      headRot: p.headRot,
      farUpperArmRot: p.farUpperArmRot,
      farLowerArmRot: p.farLowerArmRot,
      nearUpperArmRot: p.nearUpperArmRot,
      nearLowerArmRot: p.nearLowerArmRot,
      weaponRot: p.weaponRot,
      farLegRot: p.farLegRot,
      farShinRot: p.farShinRot,
      nearLegRot: p.nearLegRot,
      nearShinRot: p.nearShinRot,
      skirtRot: p.skirtRot,
      scarf1Rot: p.scarf1Rot,
      scarf2Rot: p.scarf2Rot,
      scarf3Rot: p.scarf3Rot,
      hairBackRot: p.hairBackRot,
      hairMidRot: p.hairMidRot,
      hairTipRot: p.hairTipRot,
      hairBangsRot: p.hairBangsRot,
      ahogeRot: p.ahogeRot,
    };
  }
}
