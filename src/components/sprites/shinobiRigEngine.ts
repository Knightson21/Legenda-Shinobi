import { useEffect, useRef, useState } from 'react';
import type { AppearanceConfig, WeaponVisualStyle } from '../../game/types';
import {
  applyGenderOverride,
  getGenderCadenceScale,
  getGenderClipOverride,
} from '../../game/shinobiRigVariants';
import {
  WindInertia,
  evaluateWindInertiaStateless,
  type WindInertiaChannels,
} from '../../game/windInertia';
import {
  ShinobiTransitionController,
  evaluateWeaponSquashAtFrame,
  getWeaponWeightProfile,
  type WeaponWeightClass,
} from '../../game/weaponWeightSquash';
import {
  applyCombatPostureToPose,
  type CharacterCombatVisualProfile,
} from '../../game/characterCombatVisuals';
import {
  UNIFIED_RAGDOLL_PIVOTS,
  sanitizePoseToRagdoll2D,
} from '../../game/ragdoll2dEngine';
import { sharedTicker30Fps } from '../../game/sharedTicker30Fps';
import type { PoseTransitionStateInfo } from '../../game/studioSkeletonSystem';
import {
  RagdollEngine,
  isRagdollManagedState,
  type RagdollTransitionSnapshot,
} from '../../game/sprite/RagdollEngine';

export { WindInertia, type WindInertiaChannels };
export {
  ShinobiTransitionController,
  getWeaponWeightProfile,
  type WeaponWeightClass,
};
export { RagdollEngine, type RagdollTransitionSnapshot };

type Gender = AppearanceConfig['gender'];

export type RigAnimState =
  | 'static_fullbody'
  | 'stand'
  | 'idle'
  | 'walk'
  | 'anticipation'
  | 'run'
  | 'backhop'
  | 'attack'
  | 'cast'
  | 'spin_kick'
  | 'throw_burst'
  | 'sky_summon'
  | 'palm_slam'
  | 'guard_seal'
  | 'crouch_charge'
  | 'surge_coil'
  | 'aerial_leap'
  | 'ground_slam'
  | 'ragdoll_combo'
  | 'hit'
  | 'stunned'
  | 'dodge'
  | 'win'
  | 'dead';

export type CubicBezierTuple = [number, number, number, number];

export interface RigKeyframe {
  /** Frame index at 24 FPS */
  t: number;
  /** Numeric value (degrees, px, or scale) */
  v: number;
  /** Cubic-bezier easing into this keyframe from the previous keyframe */
  curve?: CubicBezierTuple;
}

export type RigChannelName =
  | 'hipX'
  | 'hipY'
  | 'torsoRot'
  | 'torsoScaleX'
  | 'torsoScaleY'
  | 'headRot'
  | 'farUpperArmRot'
  | 'farLowerArmRot'
  | 'nearUpperArmRot'
  | 'nearLowerArmRot'
  | 'weaponRot'
  | 'farLegRot'
  | 'farShinRot'
  | 'nearLegRot'
  | 'nearShinRot'
  | 'skirtRot'
  | 'scarf1Rot'
  | 'scarf2Rot'
  | 'scarf3Rot'
  | 'hairBackRot'
  | 'ahogeRot'
  | 'smearAlpha'
  | 'smearAngle';

export interface RigClipEvent {
  t: number;
  name: 'hit' | 'vfx_slash' | 'wind_impulse';
  hitstopMs?: number;
}

export interface RigAnimationClip {
  id: RigAnimState;
  label: string;
  fps: 24;
  length: number;
  loop: boolean;
  stepped: RigChannelName[];
  secondary: RigChannelName[];
  hitstopFrame?: number;
  defaultHitstopMs?: number;
  events: RigClipEvent[];
  channels: Partial<Record<RigChannelName, RigKeyframe[]>>;
}

export interface RigPose {
  hipX: number;
  hipY: number;
  torsoRot: number;
  torsoScaleX: number;
  torsoScaleY: number;
  /** Foot-anchored whole-body horizontal squash/stretch scale (volume-conserving) */
  bodyScaleX: number;
  /** Foot-anchored whole-body vertical squash/stretch scale */
  bodyScaleY: number;
  /** Kinetic forward/backward shear tilt (degrees) during wind-up & strike */
  bodySkewX: number;
  /** Directional lead striking arm elongation scale */
  leadArmScaleX: number;
  leadArmScaleY: number;
  /** Active weapon weight class driving squash-and-stretch physics */
  weaponWeightClass?: WeaponWeightClass;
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
  /** Hierarchical mid-length hair sway (root stays locked at 0°) */
  hairMidRot: number;
  /** Hierarchical lower hair tip / ponytail / braid flutter (phase-lagged) */
  hairTipRot: number;
  /** Subtle clamped sway for bangs and cheek-framing tendrils (±4.5°) */
  hairBangsRot: number;
  ahogeRot: number;
  smearAlpha: number;
  smearAngle: number;
  displayFrame: number;
  totalFrames: number;
  isHitstop: boolean;
  /** Synchronized monotonic animation clock (seconds) for 30 FPS eye dynamics & subtle shimmer */
  timeSec?: number;
  /** Elapsed seconds within the active animation state */
  stateTimeSec?: number;
  /** Normalized 0..1 progress within active clip for peak-only elemental VFX windows */
  clipProgress?: number;
  /** Active pose-to-pose transition state telemetry (from/to, easing, progress) */
  transitionState?: PoseTransitionStateInfo;
}

export interface RigPlaybackOptions {
  dualRate?: boolean;
  hitstopMs?: number;
  playbackRate?: number;
  paused?: boolean;
  manualFrame?: number;
  replayKey?: number;
  staticMode?: boolean;
  gender?: Gender;
  /** Enables/disables GenderOverride posture & cadence modulation (default true) */
  genderOverrideEnabled?: boolean;
  /** Override modulation intensity multiplier (0..1.5, default 1.0) */
  genderOverrideIntensity?: number;
  /** Live external horizontal translation (px, e.g. battle dash/knockback) for WindInertia */
  worldOffsetX?: number;
  /** Character facing direction so external horizontal movement maps to headwind direction */
  facing?: 'right' | 'left';
  /** Equipped weapon visual style driving weight-calibrated transitions & squash-and-stretch */
  weaponStyle?: WeaponVisualStyle;
  /** Scales down squash-and-stretch amplitude when prefers-reduced-motion is active */
  reducedMotion?: boolean;
  /** Optional live combat-reactive visual profile driving posture, breathing, and tremor */
  combatProfile?: CharacterCombatVisualProfile;
}

export interface PivotMap {
  hip: [number, number];
  spine: [number, number];
  neck: [number, number];
  /** Lead / front-facing shoulder (reaches forward toward enemy) */
  farShoulder: [number, number];
  farElbow: [number, number];
  farHand: [number, number];
  /** Rear / back-side shoulder (poised at rear flank / offhand) */
  nearShoulder: [number, number];
  nearElbow: [number, number];
  nearHand: [number, number];
  /** Trailing back leg */
  farHip: [number, number];
  farKnee: [number, number];
  /** Forward stepped lead leg */
  nearHip: [number, number];
  nearKnee: [number, number];
  skirt: [number, number];
  scarf1: [number, number];
  scarf2: [number, number];
  scarf3: [number, number];
  hairBack: [number, number];
  ahoge: [number, number];
}

/**
 * Unified 5.7-Head Upright Athletic-Slim 2D Ragdoll Blueprint (210x245, floor y=224).
 * Shared identical upright spine & rigid athletic limb lengths for BOTH Male & Female:
 * - Zero scoliosis / spine hunch (pelvis 102 -> spine 102 -> neck 103)
 * - Clean 5.5–6 head anime ratio (~5.7 heads tall)
 * - Feminine bust & hip contours sculpted in silhouette layers, never via broken bones
 */
export const SHINOBI_PIVOTS: Record<Gender, PivotMap> = UNIFIED_RAGDOLL_PIVOTS;

const PRIMARY_CHANNELS: RigChannelName[] = [
  'hipX',
  'hipY',
  'torsoRot',
  'torsoScaleX',
  'torsoScaleY',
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
  'smearAlpha',
  'smearAngle',
];

const SECONDARY_CHANNELS: RigChannelName[] = [
  'skirtRot',
  'scarf1Rot',
  'scarf2Rot',
  'scarf3Rot',
  'hairBackRot',
  'ahogeRot',
];

/**
 * Classic Ninja Saga Flash-Era 24 FPS Keyframe Choreography:
 * - idle: Athletic combat crouch breathing loop (1.png / 15.png)
 * - anticipation: Coils low & raises weapon(s) high overhead (28.png)
 * - run: Deep horizontal forward Ninja Saga sprint dash with both arms swept behind (44.png)
 * - attack: High overhead wind-up -> explosive lunging slash (72.png / 95.png) + Flash crescent arc (ene_03 / ene_07)
 * - cast: Chakra hand-seal jutsu stance
 * - hit: Sharp recoil knockback + white Flash hit flash & katakana impact SFX (138.png / ene_03)
 * - dodge: Low evasive backstep crouch
 * - win: Triumphant raised weapon pose
 * - dead: Supine knocked-out ground pose with bent knees (165.png)
 */
export const SHINOBI_RIG_CLIPS: Record<RigAnimState, RigAnimationClip> = {
  stand: {
    id: 'stand',
    label: 'Berdiri Tegak 6.2H (24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      // Clean upright 6.2-head Ninja Saga exhibition stance for Studio / Gear / Profile
      hipX: [
        { t: 0, v: 0 },
        { t: 12, v: 0.4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 12, v: -1.4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 12, v: -1.2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 12, v: 1.012, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 1 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 12, v: 1.0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 12, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4 },
      ],
      farLowerArmRot: [
        { t: 0, v: -6 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -6 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -4 },
        { t: 12, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -4 },
        { t: 12, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4 },
      ],
      weaponRot: [
        { t: 0, v: 8 },
        { t: 12, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 8 },
      ],
      // Grounded straight legs on 6.2H pivots (zero crossover!)
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: 0 },
        { t: 24, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 12, v: 0 },
        { t: 24, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: 0 },
        { t: 24, v: 0 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 12, v: 0 },
        { t: 24, v: 0 },
      ],
      skirtRot: [
        { t: 0, v: -2 },
        { t: 12, v: 2.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2 },
      ],
      scarf1Rot: [
        { t: 0, v: -5 },
        { t: 11, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -5 },
      ],
      scarf2Rot: [
        { t: 0, v: 6 },
        { t: 13, v: -7, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 6 },
      ],
      scarf3Rot: [
        { t: 0, v: -7 },
        { t: 15, v: 9, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -7 },
      ],
      hairBackRot: [
        { t: 0, v: -2.5 },
        { t: 12, v: 3.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2.5 },
      ],
      ahogeRot: [
        { t: 0, v: -3 },
        { t: 12, v: 5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -3 },
      ],
    },
  },

  idle: {
    id: 'idle',
    label: 'Kuda-Kuda Tempur Ninja Saga (24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      // Classic Ninja Saga grounded low combat stance (kuda-kuda tempur) with rhythmic breathing
      hipX: [
        { t: 0, v: 1.5 },
        { t: 12, v: 3.0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 1.5 },
      ],
      hipY: [
        { t: 0, v: 10.5 },
        { t: 11, v: 13.8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 10.5 },
      ],
      torsoRot: [
        { t: 0, v: 10.5 },
        { t: 12, v: 13.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 10.5 },
      ],
      torsoScaleY: [
        { t: 0, v: 1.0 },
        { t: 11, v: 0.985, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 1.0 },
      ],
      headRot: [
        { t: 0, v: -8.0 },
        { t: 12, v: -10.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8.0 },
      ],
      // Lead weapon arm raised forward in combat guard
      farUpperArmRot: [
        { t: 0, v: -36 },
        { t: 12, v: -43, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -36 },
      ],
      farLowerArmRot: [
        { t: 0, v: -28 },
        { t: 12, v: -34, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -28 },
      ],
      // Rear guard arm cocked ready near waist/shoulder
      nearUpperArmRot: [
        { t: 0, v: 22 },
        { t: 12, v: 29, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 22 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -48 },
        { t: 12, v: -54, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -48 },
      ],
      weaponRot: [
        { t: 0, v: -12 },
        { t: 12, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -12 },
      ],
      // Lead leg bent forward (negative thigh = forward, positive shin = backward knee flexion)
      nearLegRot: [
        { t: 0, v: -25 },
        { t: 11, v: -29, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -25 },
      ],
      nearShinRot: [
        { t: 0, v: 27 },
        { t: 11, v: 32, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 27 },
      ],
      // Rear leg braced back (positive thigh = rear brace, positive shin = natural knee bend)
      farLegRot: [
        { t: 0, v: 21 },
        { t: 11, v: 24, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 21 },
      ],
      farShinRot: [
        { t: 0, v: 13 },
        { t: 11, v: 16, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 13 },
      ],
      skirtRot: [
        { t: 0, v: 2 },
        { t: 13, v: 6.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 2 },
      ],
      scarf1Rot: [
        { t: 0, v: -6 },
        { t: 10, v: 7, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -6 },
      ],
      scarf2Rot: [
        { t: 0, v: 6 },
        { t: 12, v: -8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 6 },
      ],
      scarf3Rot: [
        { t: 0, v: -7 },
        { t: 14, v: 10, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -7 },
      ],
      hairBackRot: [
        { t: 0, v: -3 },
        { t: 13, v: 4.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -3 },
      ],
      ahogeRot: [
        { t: 0, v: -4 },
        { t: 12, v: 7, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4 },
      ],
    },
  },

  walk: {
    id: 'walk',
    label: 'Jalan Anatomis Anti-Clip (24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      // Strictly anatomical 180-deg alternating gait: negative thigh = forward, positive shin >= 0 (no hyperextension or leg crossover)
      hipX: [
        { t: 0, v: 0 },
        { t: 6, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: 3.5 },
        { t: 6, v: -1.5, curve: [0.35, 0, 0.65, 1] },
        { t: 12, v: 3.5, curve: [0.35, 0, 0.65, 1] },
        { t: 18, v: -1.5, curve: [0.35, 0, 0.65, 1] },
        { t: 24, v: 3.5 },
      ],
      torsoRot: [
        { t: 0, v: 4.5 },
        { t: 6, v: 2.5, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 4.5, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 2.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4.5 },
      ],
      torsoScaleY: [
        { t: 0, v: 0.992 },
        { t: 6, v: 1.008, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 0.992, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 1.008, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0.992 },
      ],
      headRot: [
        { t: 0, v: -3.0 },
        { t: 6, v: -1.5, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -3.0, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -1.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -3.0 },
      ],
      // Natural opposite arm counter-swing
      farUpperArmRot: [
        { t: 0, v: -20 },
        { t: 6, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 22, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -20 },
      ],
      farLowerArmRot: [
        { t: 0, v: -18 },
        { t: 12, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -18 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 22 },
        { t: 6, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -20, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 22 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -6 },
        { t: 12, v: -20, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -6 },
      ],
      weaponRot: [
        { t: 0, v: 6 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 6 },
      ],
      // Near leg: t=0 forward contact (-26°), t=6 stance (0°), t=12 rear push (+24°), t=18 high passing lift (-6°, shin +44°)
      nearLegRot: [
        { t: 0, v: -26 },
        { t: 6, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 24, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -26 },
      ],
      nearShinRot: [
        { t: 0, v: 8 },
        { t: 6, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 20, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 44, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 8 },
      ],
      // Far leg: exact 180-deg opposite phase!
      farLegRot: [
        { t: 0, v: 24 },
        { t: 6, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -26, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 24 },
      ],
      farShinRot: [
        { t: 0, v: 20 },
        { t: 6, v: 44, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 20 },
      ],
      skirtRot: [
        { t: 0, v: 4 },
        { t: 6, v: -3, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 5, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -3, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4 },
      ],
      scarf1Rot: [
        { t: 0, v: -10 },
        { t: 6, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -12, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -10 },
      ],
      scarf2Rot: [
        { t: 0, v: 8 },
        { t: 8, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 16, v: 9, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 8 },
      ],
      scarf3Rot: [
        { t: 0, v: -10 },
        { t: 10, v: 8, curve: [0.42, 0, 0.58, 1] },
        { t: 20, v: -11, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -10 },
      ],
      hairBackRot: [
        { t: 0, v: -6 },
        { t: 6, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -7, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -6 },
      ],
      ahogeRot: [
        { t: 0, v: -8 },
        { t: 6, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8 },
      ],
    },
  },

  anticipation: {
    id: 'anticipation',
    label: 'Antisipasi Serbu (6f)',
    fps: 24,
    length: 6,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 4, v: -10, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -8 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 4, v: 10, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: 11 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 4, v: 18, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: 22 },
      ],
      torsoScaleX: [
        { t: 0, v: 1 },
        { t: 4, v: 1.05 },
        { t: 6, v: 1.04 },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 4, v: 0.94 },
        { t: 6, v: 0.95 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 4, v: -14 },
        { t: 6, v: -16 },
      ],
      // Both arms sweep back ready to dash (44.png prep)
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: 64 },
        { t: 6, v: 78 },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 6, v: 12 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: 34 },
        { t: 6, v: 44 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 6, v: 14 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 6, v: 18 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 6, v: -18 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 6, v: 18 },
      ],
      scarf1Rot: [
        { t: 0, v: -4 },
        { t: 6, v: -28 },
      ],
      scarf2Rot: [
        { t: 0, v: 4 },
        { t: 6, v: -32 },
      ],
      hairBackRot: [
        { t: 0, v: -2 },
        { t: 6, v: -20 },
      ],
    },
  },

  run: {
    id: 'run',
    label: 'Lari Ninja Saga (12f)',
    fps: 24,
    length: 12,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 2, name: 'wind_impulse' }],
    channels: {
      // Iconic Ninja Saga / Naruto Sprint: deep forward torso lean (36 deg), both arms swept straight back, wide anti-clip stride!
      hipX: [
        { t: 0, v: 6 },
        { t: 3, v: 9, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 9, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 6 },
      ],
      hipY: [
        { t: 0, v: 9 },
        { t: 3, v: 1, curve: [0.35, 0, 0.65, 1] },
        { t: 6, v: 9, curve: [0.35, 0, 0.65, 1] },
        { t: 9, v: 1, curve: [0.35, 0, 0.65, 1] },
        { t: 12, v: 9 },
      ],
      torsoRot: [
        { t: 0, v: 35 },
        { t: 3, v: 39, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 35, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 39, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 35 },
      ],
      torsoScaleX: [
        { t: 0, v: 1.015 },
        { t: 6, v: 1.022 },
        { t: 12, v: 1.015 },
      ],
      torsoScaleY: [
        { t: 0, v: 0.988 },
        { t: 6, v: 0.982 },
        { t: 12, v: 0.988 },
      ],
      headRot: [
        { t: 0, v: -23 },
        { t: 6, v: -26, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -23 },
      ],
      // BOTH arms swept dynamically behind back (classic Ninja Saga sprint)
      farUpperArmRot: [
        { t: 0, v: 68 },
        { t: 3, v: 76, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 66, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 76, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 68 },
      ],
      farLowerArmRot: [
        { t: 0, v: 8 },
        { t: 6, v: 14, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 8 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 62 },
        { t: 3, v: 70, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 60, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 70, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 62 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 10 },
        { t: 6, v: 16, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 10 },
      ],
      weaponRot: [
        { t: 0, v: 28 },
        { t: 6, v: 34, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 28 },
      ],
      // Explosive wide 180-deg scissor sprint stride (strictly backward shin flexion >= 0 deg!)
      nearLegRot: [
        { t: 0, v: -48 },
        { t: 3, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 44, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -48 },
      ],
      nearShinRot: [
        { t: 0, v: 22 },
        { t: 3, v: 10, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 58, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 86, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 22 },
      ],
      farLegRot: [
        { t: 0, v: 44 },
        { t: 3, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -48, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 44 },
      ],
      farShinRot: [
        { t: 0, v: 58 },
        { t: 3, v: 86, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 22, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 10, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 58 },
      ],
      skirtRot: [
        { t: 0, v: 26 },
        { t: 6, v: 34, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 26 },
      ],
      scarf1Rot: [
        { t: 0, v: -34 },
        { t: 6, v: -44, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -34 },
      ],
      scarf2Rot: [
        { t: 0, v: -42 },
        { t: 6, v: -52, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -42 },
      ],
      scarf3Rot: [
        { t: 0, v: -46 },
        { t: 6, v: -56, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -46 },
      ],
      hairBackRot: [
        { t: 0, v: -26 },
        { t: 6, v: -34, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -26 },
      ],
      ahogeRot: [
        { t: 0, v: -30 },
        { t: 6, v: -40, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -30 },
      ],
    },
  },

  backhop: {
    id: 'backhop',
    label: 'Lompat Mundur (Back-Hop 14f)',
    fps: 24,
    length: 14,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 2, name: 'wind_impulse' }],
    channels: {
      // Athletic ninja reverse hop: coil -> tucked airborne arc -> crisp kuda-kuda landing!
      hipX: [
        { t: 0, v: 0 },
        { t: 3, v: -6 },
        { t: 8, v: -4 },
        { t: 14, v: 1.5 },
      ],
      hipY: [
        { t: 0, v: 12 },
        { t: 3, v: -16, curve: [0.22, 1, 0.36, 1] },
        { t: 7, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 11, v: 15, curve: [0.55, 0, 1, 0.6] },
        { t: 14, v: 10.5 },
      ],
      torsoRot: [
        { t: 0, v: 12 },
        { t: 4, v: -12, curve: [0.22, 1, 0.36, 1] },
        { t: 8, v: -6 },
        { t: 12, v: 14 },
        { t: 14, v: 10.5 },
      ],
      headRot: [
        { t: 0, v: -8 },
        { t: 5, v: 10 },
        { t: 12, v: -10 },
        { t: 14, v: -8 },
      ],
      farUpperArmRot: [
        { t: 0, v: -24 },
        { t: 5, v: -64, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: -40 },
        { t: 14, v: -36 },
      ],
      farLowerArmRot: [
        { t: 0, v: -22 },
        { t: 5, v: -38 },
        { t: 14, v: -28 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 18 },
        { t: 5, v: 46, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: 28 },
        { t: 14, v: 22 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -44 },
        { t: 5, v: -30 },
        { t: 14, v: -48 },
      ],
      nearLegRot: [
        { t: 0, v: -28 },
        { t: 5, v: -52, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: -30 },
        { t: 14, v: -25 },
      ],
      nearShinRot: [
        { t: 0, v: 32 },
        { t: 5, v: 82, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: 34 },
        { t: 14, v: 27 },
      ],
      farLegRot: [
        { t: 0, v: 24 },
        { t: 5, v: -22, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: 26 },
        { t: 14, v: 21 },
      ],
      farShinRot: [
        { t: 0, v: 16 },
        { t: 5, v: 74, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: 18 },
        { t: 14, v: 13 },
      ],
      skirtRot: [
        { t: 0, v: 4 },
        { t: 6, v: -22 },
        { t: 14, v: 2 },
      ],
      scarf1Rot: [
        { t: 0, v: -6 },
        { t: 6, v: 26 },
        { t: 14, v: -6 },
      ],
    },
  },

  spin_kick: {
    id: 'spin_kick',
    label: 'Tendangan Putar Taijutsu (16f)',
    fps: 24,
    length: 16,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    hitstopFrame: 6,
    defaultHitstopMs: 65,
    events: [
      { t: 4, name: 'vfx_slash' },
      { t: 6, name: 'hit', hitstopMs: 65 },
      { t: 6, name: 'wind_impulse' },
    ],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 3, v: -8 },
        { t: 6, v: 22, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: 18 },
        { t: 16, v: 1.5 },
      ],
      hipY: [
        { t: 0, v: 10 },
        { t: 3, v: 14 },
        { t: 6, v: -18, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: -8 },
        { t: 16, v: 10.5 },
      ],
      torsoRot: [
        { t: 0, v: 10 },
        { t: 3, v: 18 },
        { t: 6, v: -22, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: -14 },
        { t: 16, v: 10.5 },
      ],
      headRot: [
        { t: 0, v: -8 },
        { t: 6, v: 16 },
        { t: 16, v: -8 },
      ],
      farUpperArmRot: [
        { t: 0, v: -36 },
        { t: 6, v: 58, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: -36 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 22 },
        { t: 6, v: -62, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: 22 },
      ],
      // Lead leg lashes high forward (-82 deg) for Konoha Whirlwind / Leaf Kick!
      nearLegRot: [
        { t: 0, v: -25 },
        { t: 3, v: -44 },
        { t: 6, v: -84, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: -72 },
        { t: 16, v: -25 },
      ],
      nearShinRot: [
        { t: 0, v: 27 },
        { t: 3, v: 78 },
        { t: 6, v: 8, curve: [0.22, 1, 0.36, 1] },
        { t: 11, v: 18 },
        { t: 16, v: 27 },
      ],
      farLegRot: [
        { t: 0, v: 21 },
        { t: 6, v: 32 },
        { t: 16, v: 21 },
      ],
      farShinRot: [
        { t: 0, v: 13 },
        { t: 6, v: 46 },
        { t: 16, v: 13 },
      ],
      smearAlpha: [
        { t: 0, v: 0 },
        { t: 4, v: 0.9 },
        { t: 8, v: 0.55 },
        { t: 12, v: 0 },
      ],
      smearAngle: [
        { t: 0, v: -28 },
        { t: 6, v: -12 },
        { t: 12, v: 8 },
      ],
    },
  },

  throw_burst: {
    id: 'throw_burst',
    label: 'Lempar Shuriken / Jarum (14f)',
    fps: 24,
    length: 14,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [
      { t: 5, name: 'vfx_slash' },
      { t: 5, name: 'wind_impulse' },
    ],
    channels: {
      hipX: [
        { t: 0, v: 1.5 },
        { t: 3, v: -8 },
        { t: 6, v: 14, curve: [0.22, 1, 0.36, 1] },
        { t: 14, v: 1.5 },
      ],
      hipY: [
        { t: 0, v: 10.5 },
        { t: 6, v: 14 },
        { t: 14, v: 10.5 },
      ],
      torsoRot: [
        { t: 0, v: 10 },
        { t: 3, v: -12 },
        { t: 6, v: 24, curve: [0.22, 1, 0.36, 1] },
        { t: 14, v: 10.5 },
      ],
      headRot: [
        { t: 0, v: -8 },
        { t: 6, v: -18 },
        { t: 14, v: -8 },
      ],
      farUpperArmRot: [
        { t: 0, v: -36 },
        { t: 3, v: -116 },
        { t: 6, v: -18, curve: [0.22, 1, 0.36, 1] },
        { t: 14, v: -36 },
      ],
      farLowerArmRot: [
        { t: 0, v: -28 },
        { t: 3, v: -58 },
        { t: 6, v: -6 },
        { t: 14, v: -28 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 22 },
        { t: 6, v: 54 },
        { t: 14, v: 22 },
      ],
      nearLegRot: [
        { t: 0, v: -25 },
        { t: 6, v: -38 },
        { t: 14, v: -25 },
      ],
      nearShinRot: [
        { t: 0, v: 27 },
        { t: 6, v: 40 },
        { t: 14, v: 27 },
      ],
      farLegRot: [
        { t: 0, v: 21 },
        { t: 6, v: 34 },
        { t: 14, v: 21 },
      ],
      farShinRot: [
        { t: 0, v: 13 },
        { t: 6, v: 18 },
        { t: 14, v: 13 },
      ],
    },
  },

  sky_summon: {
    id: 'sky_summon',
    label: 'Segel Langit / Pemanggilan (20f)',
    fps: 24,
    length: 20,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 8, name: 'wind_impulse' }],
    channels: {
      hipY: [
        { t: 0, v: 10.5 },
        { t: 6, v: 2 },
        { t: 12, v: -2, curve: [0.22, 1, 0.36, 1] },
        { t: 20, v: 10.5 },
      ],
      torsoRot: [
        { t: 0, v: 10 },
        { t: 8, v: -12, curve: [0.22, 1, 0.36, 1] },
        { t: 14, v: -8 },
        { t: 20, v: 10.5 },
      ],
      headRot: [
        { t: 0, v: -8 },
        { t: 8, v: -16 },
        { t: 14, v: -12 },
        { t: 20, v: -8 },
      ],
      // Both arms sweep high overhead calling lightning/dragons/meteors
      farUpperArmRot: [
        { t: 0, v: -36 },
        { t: 7, v: -142, curve: [0.22, 1, 0.36, 1] },
        { t: 14, v: -128 },
        { t: 20, v: -36 },
      ],
      farLowerArmRot: [
        { t: 0, v: -28 },
        { t: 8, v: -16 },
        { t: 20, v: -28 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 22 },
        { t: 7, v: -126, curve: [0.22, 1, 0.36, 1] },
        { t: 14, v: -112 },
        { t: 20, v: 22 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -48 },
        { t: 8, v: -24 },
        { t: 20, v: -48 },
      ],
      nearLegRot: [
        { t: 0, v: -25 },
        { t: 8, v: -18 },
        { t: 20, v: -25 },
      ],
      nearShinRot: [
        { t: 0, v: 27 },
        { t: 8, v: 18 },
        { t: 20, v: 27 },
      ],
      farLegRot: [
        { t: 0, v: 21 },
        { t: 8, v: 16 },
        { t: 20, v: 21 },
      ],
      farShinRot: [
        { t: 0, v: 13 },
        { t: 8, v: 10 },
        { t: 20, v: 13 },
      ],
      scarf1Rot: [
        { t: 0, v: -6 },
        { t: 9, v: -42 },
        { t: 20, v: -6 },
      ],
    },
  },

  palm_slam: {
    id: 'palm_slam',
    label: 'Hentak Telapak Bumi (18f)',
    fps: 24,
    length: 18,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    hitstopFrame: 7,
    defaultHitstopMs: 65,
    events: [
      { t: 7, name: 'hit', hitstopMs: 65 },
      { t: 7, name: 'wind_impulse' },
    ],
    channels: {
      hipX: [
        { t: 0, v: 1.5 },
        { t: 4, v: -4 },
        { t: 7, v: 12, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: 1.5 },
      ],
      hipY: [
        { t: 0, v: 10.5 },
        { t: 3, v: 2 },
        { t: 7, v: 28, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 26 },
        { t: 18, v: 10.5 },
      ],
      torsoRot: [
        { t: 0, v: 10.5 },
        { t: 3, v: -8 },
        { t: 7, v: 36, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 32 },
        { t: 18, v: 10.5 },
      ],
      headRot: [
        { t: 0, v: -8 },
        { t: 7, v: -20 },
        { t: 18, v: -8 },
      ],
      farUpperArmRot: [
        { t: 0, v: -36 },
        { t: 3, v: -112 },
        { t: 7, v: -12, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: -36 },
      ],
      farLowerArmRot: [
        { t: 0, v: -28 },
        { t: 7, v: -8 },
        { t: 18, v: -28 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 22 },
        { t: 3, v: -88 },
        { t: 7, v: -6, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: 22 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -48 },
        { t: 7, v: -10 },
        { t: 18, v: -48 },
      ],
      nearLegRot: [
        { t: 0, v: -25 },
        { t: 7, v: -48, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: -25 },
      ],
      nearShinRot: [
        { t: 0, v: 27 },
        { t: 7, v: 58, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: 27 },
      ],
      farLegRot: [
        { t: 0, v: 21 },
        { t: 7, v: 38 },
        { t: 18, v: 21 },
      ],
      farShinRot: [
        { t: 0, v: 13 },
        { t: 7, v: 36 },
        { t: 18, v: 13 },
      ],
    },
  },

  attack: {
    id: 'attack',
    label: 'Tebasan Ninja Saga (18f)',
    fps: 24,
    length: 18,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    hitstopFrame: 5,
    defaultHitstopMs: 70,
    events: [
      { t: 3, name: 'vfx_slash' },
      { t: 5, name: 'hit', hitstopMs: 70 },
      { t: 5, name: 'wind_impulse' },
    ],
    channels: {
      // 28.png overhead wind-up -> 95.png deep forward thrust/slash!
      hipX: [
        { t: 0, v: 0 },
        { t: 2, v: -12, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 28, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 30, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 2, v: -5, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 9, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 7, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 2, v: -18, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 26, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 20, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoScaleX: [
        { t: 0, v: 1 },
        { t: 2, v: 0.96, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 1.06, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 1.01 },
        { t: 18, v: 1 },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 2, v: 1.04 },
        { t: 5, v: 0.94 },
        { t: 11, v: 0.99 },
        { t: 18, v: 1 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 2, v: 10 },
        { t: 5, v: -18 },
        { t: 11, v: -12 },
        { t: 18, v: 0 },
      ],
      // Lead arm: high overhead raise (-124 deg, 28.png) -> forward horizontal strike (-42 deg, 95.png)
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 2, v: -126, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: -52, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -32, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 2, v: -28 },
        { t: 5, v: -16 },
        { t: 11, v: -10 },
        { t: 18, v: 0 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 2, v: -46, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 42, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 26, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      // Rear arm counters overhead -> snaps back for balance (28.png -> 95.png)
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 2, v: -138, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 28, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 22 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 2, v: -30 },
        { t: 5, v: 18 },
        { t: 18, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 2, v: -8 },
        { t: 5, v: 18, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 14 },
        { t: 18, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 2, v: 10 },
        { t: 5, v: -14, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -10 },
        { t: 18, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 5, v: 14 },
        { t: 18, v: 0 },
      ],
      // Crisp 2-frame Ninja Saga Flash crescent slash arc
      smearAlpha: [
        { t: 0, v: 0 },
        { t: 2.5, v: 0 },
        { t: 3, v: 0.96 },
        { t: 4, v: 0.9 },
        { t: 5.4, v: 0 },
        { t: 18, v: 0 },
      ],
      smearAngle: [
        { t: 0, v: -36 },
        { t: 3, v: -20 },
        { t: 4, v: 10 },
        { t: 5, v: 22 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 3, v: -14 },
        { t: 7, v: 24, curve: [0.34, 1.56, 0.64, 1] },
        { t: 13, v: 8 },
        { t: 18, v: 0 },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 3, v: 18 },
        { t: 8, v: -34, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: -10 },
        { t: 18, v: 0 },
      ],
      scarf2Rot: [
        { t: 0, v: 0 },
        { t: 4, v: 22 },
        { t: 9, v: -38, curve: [0.34, 1.56, 0.64, 1] },
        { t: 15, v: -12 },
        { t: 18, v: 0 },
      ],
      scarf3Rot: [
        { t: 0, v: 0 },
        { t: 5, v: 24 },
        { t: 10, v: -44, curve: [0.34, 1.56, 0.64, 1] },
        { t: 16, v: -10 },
        { t: 18, v: 0 },
      ],
      hairBackRot: [
        { t: 0, v: 0 },
        { t: 3, v: 14 },
        { t: 7, v: -28, curve: [0.34, 1.56, 0.64, 1] },
        { t: 13, v: -6 },
        { t: 18, v: 0 },
      ],
      ahogeRot: [
        { t: 0, v: 0 },
        { t: 3, v: 20 },
        { t: 8, v: -34, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: 8 },
        { t: 18, v: 0 },
      ],
    },
  },

  cast: {
    id: 'cast',
    label: 'Rapal Jurus (18f)',
    fps: 24,
    length: 18,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    hitstopFrame: 6,
    defaultHitstopMs: 55,
    events: [{ t: 6, name: 'wind_impulse' }],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 3, v: -6 },
        { t: 6, v: 8, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 6 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 3, v: 4 },
        { t: 6, v: -7, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -4 },
        { t: 18, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 3, v: -10 },
        { t: 6, v: 6, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 4 },
        { t: 18, v: 0 },
      ],
      torsoScaleX: [
        { t: 0, v: 1 },
        { t: 3, v: 1.04 },
        { t: 6, v: 0.95 },
        { t: 18, v: 1 },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 3, v: 0.96 },
        { t: 6, v: 1.05 },
        { t: 18, v: 1 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 3, v: 6 },
        { t: 6, v: -6 },
        { t: 18, v: 0 },
      ],
      // Lead arm thrusts upward/forward channeling jutsu (ene_03 frame 73)
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 3, v: -56, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -104, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -88 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 3, v: -44 },
        { t: 6, v: -14 },
        { t: 18, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 3, v: -58, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -72, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -60 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 3, v: -48 },
        { t: 6, v: -36 },
        { t: 18, v: 0 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 6, v: -24 },
        { t: 18, v: 0 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 5, v: -16 },
        { t: 9, v: 20, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0 },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 6, v: -36, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -20 },
        { t: 18, v: 0 },
      ],
      scarf2Rot: [
        { t: 0, v: 0 },
        { t: 8, v: -42, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0 },
      ],
      scarf3Rot: [
        { t: 0, v: 0 },
        { t: 9, v: -46, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0 },
      ],
      hairBackRot: [
        { t: 0, v: 0 },
        { t: 7, v: -30, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0 },
      ],
      ahogeRot: [
        { t: 0, v: 0 },
        { t: 7, v: -34 },
        { t: 18, v: 0 },
      ],
    },
  },

  hit: {
    id: 'hit',
    label: 'Terkena (Hit 14f)',
    fps: 24,
    length: 14,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 2, v: -20, curve: [0.55, 0, 1, 0.6] },
        { t: 7, v: -17 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 2, v: -5 },
        { t: 7, v: 3 },
        { t: 14, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 2, v: -22, curve: [0.55, 0, 1, 0.6] },
        { t: 7, v: -18 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 2, v: -30, curve: [0.55, 0, 1, 0.6] },
        { t: 7, v: -24 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 2, v: -38 },
        { t: 14, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 2, v: 34 },
        { t: 7, v: 26 },
        { t: 14, v: 0 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 4, v: 24, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: 0 },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 4, v: 28, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: 0 },
      ],
      scarf2Rot: [
        { t: 0, v: 0 },
        { t: 5, v: 34 },
        { t: 14, v: 0 },
      ],
      hairBackRot: [
        { t: 0, v: 0 },
        { t: 4, v: 26 },
        { t: 14, v: 0 },
      ],
    },
  },

  dodge: {
    id: 'dodge',
    label: 'Hindar (Dodge 14f)',
    fps: 24,
    length: 14,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 3, v: -28, curve: [0.55, 0, 1, 0.6] },
        { t: 9, v: -25 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 3, v: 14, curve: [0.55, 0, 1, 0.6] },
        { t: 9, v: 12 },
        { t: 14, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 3, v: -18 },
        { t: 9, v: -15 },
        { t: 14, v: 0 },
      ],
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 3, v: -44 },
        { t: 14, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 3, v: -18 },
        { t: 14, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 3, v: 16 },
        { t: 14, v: 0 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 5, v: 26, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: 0 },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 5, v: 32, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: 0 },
      ],
      scarf2Rot: [
        { t: 0, v: 0 },
        { t: 6, v: 38 },
        { t: 14, v: 0 },
      ],
      hairBackRot: [
        { t: 0, v: 0 },
        { t: 5, v: 22 },
        { t: 14, v: 0 },
      ],
    },
  },

  win: {
    id: 'win',
    label: 'Menang (Win 18f)',
    fps: 24,
    length: 18,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipY: [
        { t: 0, v: 0 },
        { t: 4, v: -8, curve: [0.34, 1.56, 0.64, 1] },
        { t: 10, v: -3 },
        { t: 18, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 4, v: -12 },
        { t: 12, v: -10 },
        { t: 18, v: -11 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 4, v: -6 },
        { t: 18, v: -4 },
      ],
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: -136, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -128 },
        { t: 18, v: -132 },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: -14 },
        { t: 18, v: -12 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 4, v: -24 },
        { t: 18, v: -20 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: 18 },
        { t: 18, v: 14 },
      ],
      scarf1Rot: [
        { t: 0, v: -4 },
        { t: 8, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -4 },
      ],
      scarf2Rot: [
        { t: 0, v: 4 },
        { t: 10, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 4 },
      ],
      ahogeRot: [
        { t: 0, v: -4 },
        { t: 6, v: 16 },
        { t: 18, v: -4 },
      ],
    },
  },

  dead: {
    id: 'dead',
    label: 'Kalah (KO 16f)',
    fps: 24,
    length: 16,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      // Exact 165.png supine knocked-out ground pose!
      hipX: [
        { t: 0, v: 0 },
        { t: 5, v: -14 },
        { t: 12, v: -22 },
        { t: 16, v: -22 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 4, v: -16, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 12, v: 64, curve: [0.55, 0, 1, 0.6] },
        { t: 16, v: 64 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 5, v: -42 },
        { t: 12, v: -88, curve: [0.55, 0, 1, 0.6] },
        { t: 16, v: -88 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 5, v: -16 },
        { t: 12, v: -12 },
        { t: 16, v: -12 },
      ],
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 12, v: 48 },
        { t: 16, v: 48 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 12, v: -42 },
        { t: 16, v: -42 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: -42 },
        { t: 16, v: -42 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 12, v: 58 },
        { t: 16, v: 58 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: -24 },
        { t: 16, v: -24 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 12, v: 36 },
        { t: 16, v: 36 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 13, v: 26 },
        { t: 16, v: 26 },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 14, v: 36 },
        { t: 16, v: 36 },
      ],
    },
  },
  stunned: {
    id: 'stunned',
    label: 'Pingsan (Stun)',
    fps: 24,
    length: 28,
    loop: true,
    stepped: ['hipX', 'hipY', 'torsoRot', 'headRot', 'farUpperArmRot', 'nearUpperArmRot'],
    secondary: ['scarf1Rot', 'scarf2Rot', 'hairBackRot', 'skirtRot'],
    events: [],
    channels: {
      hipX: [
        { t: 0, v: -4 },
        { t: 7, v: 5 },
        { t: 14, v: -5 },
        { t: 21, v: 4 },
        { t: 28, v: -4 },
      ],
      hipY: [
        { t: 0, v: 10 },
        { t: 7, v: 13 },
        { t: 14, v: 9 },
        { t: 21, v: 14 },
        { t: 28, v: 10 },
      ],
      torsoRot: [
        { t: 0, v: 10 },
        { t: 7, v: -6 },
        { t: 14, v: 12 },
        { t: 21, v: -5 },
        { t: 28, v: 10 },
      ],
      headRot: [
        { t: 0, v: 22 },
        { t: 7, v: 10 },
        { t: 14, v: 26 },
        { t: 21, v: 12 },
        { t: 28, v: 22 },
      ],
      farUpperArmRot: [
        { t: 0, v: 34 },
        { t: 14, v: 44 },
        { t: 28, v: 34 },
      ],
      farLowerArmRot: [
        { t: 0, v: 26 },
        { t: 14, v: 18 },
        { t: 28, v: 26 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 24 },
        { t: 14, v: 34 },
        { t: 28, v: 24 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 22 },
        { t: 14, v: 14 },
        { t: 28, v: 22 },
      ],
      farLegRot: [
        { t: 0, v: -8 },
        { t: 14, v: -4 },
        { t: 28, v: -8 },
      ],
      farShinRot: [
        { t: 0, v: 18 },
        { t: 14, v: 12 },
        { t: 28, v: 18 },
      ],
      nearLegRot: [
        { t: 0, v: 12 },
        { t: 14, v: 16 },
        { t: 28, v: 12 },
      ],
      nearShinRot: [
        { t: 0, v: -12 },
        { t: 14, v: -18 },
        { t: 28, v: -12 },
      ],
      scarf1Rot: [
        { t: 0, v: -12 },
        { t: 14, v: 14 },
        { t: 28, v: -12 },
      ],
      hairBackRot: [
        { t: 0, v: 8 },
        { t: 14, v: -8 },
        { t: 28, v: 8 },
      ],
    },
  },

  static_fullbody: {
    id: 'static_fullbody',
    label: 'Static Fullbody (Master Terkunci)',
    fps: 24,
    length: 1,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipX: [{ t: 0, v: 0 }],
      hipY: [{ t: 0, v: 0 }],
      torsoRot: [{ t: 0, v: 0 }],
      torsoScaleX: [{ t: 0, v: 1 }],
      torsoScaleY: [{ t: 0, v: 1 }],
      headRot: [{ t: 0, v: 0 }],
      farUpperArmRot: [{ t: 0, v: 4 }],
      farLowerArmRot: [{ t: 0, v: -6 }],
      nearUpperArmRot: [{ t: 0, v: -4 }],
      nearLowerArmRot: [{ t: 0, v: -4 }],
      weaponRot: [{ t: 0, v: 8 }],
      farLegRot: [{ t: 0, v: 0 }],
      farShinRot: [{ t: 0, v: 0 }],
      nearLegRot: [{ t: 0, v: 0 }],
      nearShinRot: [{ t: 0, v: 0 }],
    },
  },

  // POSE 2 (Storyboard): Segel Bertahan — kedua tangan membentuk segel di dada + cincin energi ringan di puncak
  guard_seal: {
    id: 'guard_seal',
    label: 'Segel Bertahan (24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 10, name: 'wind_impulse' }],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 8, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 16, v: -1.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 8, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 16, v: -5.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 9, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 17, v: -3.5 },
        { t: 24, v: 0 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 9, v: 4.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      // Both forearms drawn tightly in front of chest forming a focused defensive seal
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -26, curve: [0.35, 0, 0.65, 1] },
        { t: 17, v: -30 },
        { t: 24, v: 0 },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -112, curve: [0.35, 0, 0.65, 1] },
        { t: 17, v: -116 },
        { t: 24, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -44, curve: [0.35, 0, 0.65, 1] },
        { t: 17, v: -48 },
        { t: 24, v: 0 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -96, curve: [0.35, 0, 0.65, 1] },
        { t: 17, v: -102 },
        { t: 24, v: 0 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 9, v: -22 },
        { t: 24, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 9, v: -8 },
        { t: 24, v: 0 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 9, v: 10 },
        { t: 24, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 9, v: 6 },
        { t: 24, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 9, v: -4 },
        { t: 24, v: 0 },
      ],
    },
  },

  // POSE 3 (Storyboard): Kuda-Kuda Rendah — tubuh merunduk mengumpulkan tenaga dengan percikan ringan
  crouch_charge: {
    id: 'crouch_charge',
    label: 'Kuda-Kuda Rendah (24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 12, name: 'wind_impulse' }],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 7, v: -6, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 17, v: -7 },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 7, v: 32, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: 35, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 7, v: 36, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: 38 },
        { t: 24, v: 0 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 7, v: -22, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: -24 },
        { t: 24, v: 0 },
      ],
      // Lead arm braces forward-down toward floor; rear arm poised back gathering charge
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -28, curve: [0.35, 0, 0.65, 1] },
        { t: 16, v: -24 },
        { t: 24, v: 0 },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -22 },
        { t: 16, v: -26 },
        { t: 24, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: 38, curve: [0.35, 0, 0.65, 1] },
        { t: 16, v: 46 },
        { t: 24, v: 0 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 7, v: -48 },
        { t: 16, v: -54 },
        { t: 24, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 7, v: 38, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: 42 },
        { t: 24, v: 0 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 7, v: 82, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: 88 },
        { t: 24, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 7, v: -54, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: -58 },
        { t: 24, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 7, v: 74, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 16, v: 78 },
        { t: 24, v: 0 },
      ],
    },
  },

  // POSE 4 (Storyboard): Lonjakan Pegas — pegas penuh tepat sebelum lepas landas ke udara
  surge_coil: {
    id: 'surge_coil',
    label: 'Lonjakan Pegas (18f)',
    fps: 24,
    length: 18,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 10, name: 'wind_impulse' }],
    channels: {
      hipX: [
        { t: 0, v: -6 },
        { t: 8, v: -10, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 15, v: 8, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: 10 },
      ],
      hipY: [
        { t: 0, v: 26 },
        { t: 8, v: 36, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 15, v: -14, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: -18 },
      ],
      torsoRot: [
        { t: 0, v: 32 },
        { t: 8, v: 40 },
        { t: 15, v: 12, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: 8 },
      ],
      headRot: [
        { t: 0, v: -18 },
        { t: 8, v: -24 },
        { t: 18, v: -6 },
      ],
      farUpperArmRot: [
        { t: 0, v: -20 },
        { t: 8, v: 58, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 15, v: -96, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: -112 },
      ],
      farLowerArmRot: [
        { t: 0, v: -20 },
        { t: 8, v: -44 },
        { t: 18, v: -22 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 34 },
        { t: 8, v: 74 },
        { t: 18, v: 26 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -42 },
        { t: 8, v: -24 },
        { t: 18, v: -56 },
      ],
      farLegRot: [
        { t: 0, v: 36 },
        { t: 8, v: 46 },
        { t: 18, v: 18 },
      ],
      farShinRot: [
        { t: 0, v: 80 },
        { t: 8, v: 94 },
        { t: 18, v: 22 },
      ],
      nearLegRot: [
        { t: 0, v: -50 },
        { t: 8, v: -62 },
        { t: 18, v: -36 },
      ],
      nearShinRot: [
        { t: 0, v: 72 },
        { t: 8, v: 88 },
        { t: 18, v: 52 },
      ],
    },
  },

  // POSE 5 (Storyboard): Lompatan Udara — melesat tinggi ke udara, lutut depan tertekuk, lengan terangkat penuh!
  aerial_leap: {
    id: 'aerial_leap',
    label: 'Lompatan Udara (24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [
      { t: 9, name: 'vfx_slash' },
      { t: 12, name: 'wind_impulse' },
    ],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 5, v: 6 },
        { t: 12, v: 14, curve: [0.35, 0, 0.65, 1] },
        { t: 19, v: 8 },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: 8 },
        { t: 4, v: 18, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 11, v: -52, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: -46, curve: [0.42, 0, 0.58, 1] },
        { t: 22, v: 6, curve: [0.55, 0, 1, 0.6] },
        { t: 24, v: 8 },
      ],
      torsoRot: [
        { t: 0, v: 6 },
        { t: 4, v: 18 },
        { t: 11, v: -14, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: -6 },
        { t: 24, v: 6 },
      ],
      headRot: [
        { t: 0, v: -4 },
        { t: 11, v: 14, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: 10 },
        { t: 24, v: -4 },
      ],
      // Lead arm thrusts high overhead channeling peak aerial strike (Storyboard frame 5!)
      farUpperArmRot: [
        { t: 0, v: 10 },
        { t: 4, v: 46 },
        { t: 11, v: -146, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: -136 },
        { t: 24, v: 10 },
      ],
      farLowerArmRot: [
        { t: 0, v: -10 },
        { t: 11, v: -18 },
        { t: 16, v: -26 },
        { t: 24, v: -10 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 11, v: 42, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: 52 },
        { t: 24, v: 0 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 11, v: -52 },
        { t: 24, v: 0 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 11, v: -36 },
        { t: 24, v: 0 },
      ],
      // Dynamic mid-air leg tuck: front knee tucked high, rear leg trailing elegantly down
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 11, v: -68, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: -62 },
        { t: 24, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 11, v: 104, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: 98 },
        { t: 24, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 11, v: 24, curve: [0.22, 1, 0.36, 1] },
        { t: 16, v: 30 },
        { t: 24, v: 0 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 11, v: 26 },
        { t: 24, v: 0 },
      ],
    },
  },

  // POSE 6 (Storyboard): Hantaman Tanah — pendaratan satu lutut + hantaman kepalan ke lantai + shockwave puncak!
  ground_slam: {
    id: 'ground_slam',
    label: 'Hantaman Tanah (24f)',
    fps: 24,
    length: 24,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    hitstopFrame: 8,
    defaultHitstopMs: 65,
    events: [
      { t: 7, name: 'vfx_slash' },
      { t: 8, name: 'hit', hitstopMs: 65 },
      { t: 8, name: 'wind_impulse' },
    ],
    channels: {
      hipX: [
        { t: 0, v: 8 },
        { t: 4, v: 14 },
        { t: 8, v: 22, curve: [0.55, 0, 1, 0.6] },
        { t: 16, v: 18 },
        { t: 24, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: -36 },
        { t: 4, v: -14 },
        { t: 8, v: 38, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: 34 },
        { t: 24, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoRot: [
        { t: 0, v: -12 },
        { t: 4, v: 14 },
        { t: 8, v: 44, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: 40 },
        { t: 24, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      headRot: [
        { t: 0, v: 10 },
        { t: 8, v: -22, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: -18 },
        { t: 24, v: 0 },
      ],
      // Lead arm plunges straight down into the floor; rear arm sweeps dramatically back (Storyboard frame 6!)
      farUpperArmRot: [
        { t: 0, v: -136 },
        { t: 4, v: -64 },
        { t: 8, v: -16, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: -12 },
        { t: 24, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: -20 },
        { t: 8, v: -8 },
        { t: 24, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 30 },
        { t: 8, v: 94, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: 84 },
        { t: 24, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: -40 },
        { t: 8, v: -28 },
        { t: 24, v: 0 },
      ],
      weaponRot: [
        { t: 0, v: -28 },
        { t: 8, v: 42 },
        { t: 24, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: -56 },
        { t: 8, v: -58, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: -54 },
        { t: 24, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 92 },
        { t: 8, v: 84 },
        { t: 24, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 22 },
        { t: 8, v: 44, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: 40 },
        { t: 24, v: 0 },
      ],
      farShinRot: [
        { t: 0, v: 24 },
        { t: 8, v: 88, curve: [0.55, 0, 1, 0.6] },
        { t: 15, v: 84 },
        { t: 24, v: 0 },
      ],
      smearAlpha: [
        { t: 0, v: 0 },
        { t: 5.5, v: 0 },
        { t: 7, v: 0.85 },
        { t: 9, v: 0 },
        { t: 24, v: 0 },
      ],
      smearAngle: [
        { t: 0, v: -50 },
        { t: 7, v: 18 },
        { t: 9, v: 36 },
      ],
    },
  },

  // FULL STORYBOARD CHAIN (72f continuous loop): Stance -> Segel -> Kuda-Kuda Rendah -> Lompatan Udara -> Hantaman Tanah -> Pulih
  ragdoll_combo: {
    id: 'ragdoll_combo',
    label: 'Kombo Ragdoll Lengkap (72f)',
    fps: 24,
    length: 72,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [
      { t: 12, name: 'wind_impulse' },
      { t: 42, name: 'vfx_slash' },
      { t: 56, name: 'hit', hitstopMs: 55 },
    ],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 12, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 26, v: -7, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 35, v: -9 },
        { t: 44, v: 12, curve: [0.22, 1, 0.36, 1] },
        { t: 56, v: 22, curve: [0.55, 0, 1, 0.6] },
        { t: 64, v: 16 },
        { t: 72, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 26, v: 32, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 35, v: 36 },
        { t: 44, v: -52, curve: [0.22, 1, 0.36, 1] },
        { t: 50, v: -42 },
        { t: 56, v: 38, curve: [0.55, 0, 1, 0.6] },
        { t: 64, v: 32 },
        { t: 72, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 26, v: 36, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 35, v: 40 },
        { t: 44, v: -14, curve: [0.22, 1, 0.36, 1] },
        { t: 56, v: 44, curve: [0.55, 0, 1, 0.6] },
        { t: 64, v: 36 },
        { t: 72, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 12, v: 4 },
        { t: 26, v: -22 },
        { t: 44, v: 14 },
        { t: 56, v: -22 },
        { t: 72, v: 0 },
      ],
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 12, v: -28, curve: [0.35, 0, 0.65, 1] },
        { t: 26, v: -24 },
        { t: 35, v: 48 },
        { t: 44, v: -146, curve: [0.22, 1, 0.36, 1] },
        { t: 56, v: -14, curve: [0.55, 0, 1, 0.6] },
        { t: 64, v: -12 },
        { t: 72, v: 0 },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 12, v: -112, curve: [0.35, 0, 0.65, 1] },
        { t: 26, v: -24 },
        { t: 44, v: -20 },
        { t: 56, v: -8 },
        { t: 72, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 12, v: -46, curve: [0.35, 0, 0.65, 1] },
        { t: 26, v: 42 },
        { t: 35, v: 70 },
        { t: 44, v: 44 },
        { t: 56, v: 92, curve: [0.55, 0, 1, 0.6] },
        { t: 64, v: 80 },
        { t: 72, v: 0 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 12, v: -98, curve: [0.35, 0, 0.65, 1] },
        { t: 26, v: -48 },
        { t: 44, v: -50 },
        { t: 56, v: -28 },
        { t: 72, v: 0 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 12, v: -20 },
        { t: 44, v: -36 },
        { t: 56, v: 42 },
        { t: 72, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: 6 },
        { t: 26, v: -54 },
        { t: 35, v: -60 },
        { t: 44, v: -68, curve: [0.22, 1, 0.36, 1] },
        { t: 56, v: -58 },
        { t: 64, v: -48 },
        { t: 72, v: 0 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 12, v: -4 },
        { t: 26, v: 76 },
        { t: 44, v: 104, curve: [0.22, 1, 0.36, 1] },
        { t: 56, v: 84 },
        { t: 72, v: 0 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: -8 },
        { t: 26, v: 40 },
        { t: 35, v: 44 },
        { t: 44, v: 26 },
        { t: 56, v: 44 },
        { t: 64, v: 36 },
        { t: 72, v: 0 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 12, v: 10 },
        { t: 26, v: 84 },
        { t: 44, v: 26 },
        { t: 56, v: 88 },
        { t: 72, v: 0 },
      ],
    },
  },
};

export const NEUTRAL_RIG_POSE: RigPose = {
  hipX: 0,
  hipY: 0,
  torsoRot: 0,
  torsoScaleX: 1,
  torsoScaleY: 1,
  bodyScaleX: 1,
  bodyScaleY: 1,
  bodySkewX: 0,
  leadArmScaleX: 1,
  leadArmScaleY: 1,
  weaponWeightClass: 'ringan',
  headRot: 0,
  farUpperArmRot: 0,
  farLowerArmRot: 0,
  nearUpperArmRot: 0,
  nearLowerArmRot: 0,
  weaponRot: 0,
  farLegRot: 0,
  farShinRot: 0,
  nearLegRot: 0,
  nearShinRot: 0,
  skirtRot: 0,
  scarf1Rot: 0,
  scarf2Rot: 0,
  scarf3Rot: 0,
  hairBackRot: 0,
  hairMidRot: 0,
  hairTipRot: 0,
  hairBangsRot: 0,
  ahogeRot: 0,
  smearAlpha: 0,
  smearAngle: 0,
  displayFrame: 0,
  totalFrames: 24,
  isHitstop: false,
};

/** Fast Newton-Raphson solver for CSS-style cubic-bezier(x1, y1, x2, y2) */
function evalCubicBezier(t: number, curve?: CubicBezierTuple): number {
  if (!curve) return t;
  const clamped = Math.max(0, Math.min(1, t));
  const [x1, y1, x2, y2] = curve;
  if (clamped === 0 || clamped === 1) return clamped;

  let u = clamped;
  for (let i = 0; i < 5; i++) {
    const inv = 1 - u;
    const x = 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u;
    const dx = 3 * inv * inv * x1 + 6 * inv * u * (x2 - x1) + 3 * u * u * (1 - x2);
    if (Math.abs(dx) < 1e-5) break;
    u -= (x - clamped) / dx;
    u = Math.max(0, Math.min(1, u));
  }
  const inv = 1 - u;
  return 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u;
}

function sampleChannel(
  keyframes: RigKeyframe[] | undefined,
  frame: number,
  defaultValue: number
): number {
  if (!keyframes || keyframes.length === 0) return defaultValue;
  if (frame <= keyframes[0].t) return keyframes[0].v;
  const last = keyframes[keyframes.length - 1];
  if (frame >= last.t) return last.v;

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (frame >= a.t && frame <= b.t) {
      const span = b.t - a.t;
      if (span <= 0) return b.v;
      const linearT = (frame - a.t) / span;
      const eased = evalCubicBezier(linearT, b.curve);
      return a.v + (b.v - a.v) * eased;
    }
  }
  return last.v;
}

/**
 * Multi-harmonic traveling-wave breeze function combining slow gusts,
 * main ambient wind wave, and crisp tip flutter with progressive phase lag.
 */
export function windWaveAt(tSec: number, phaseOffset: number): number {
  if (tSec <= 0) return 0;
  return (
    Math.sin(tSec * 2.85 - phaseOffset) * 0.76 +
    Math.sin(tSec * 5.95 - phaseOffset * 1.48 + 1.05) * 0.24 +
    Math.sin(tSec * 1.15 - phaseOffset * 0.65 + 2.3) * 0.18
  );
}

export interface TravelingWindChannels {
  skirtOffset: number;
  scarf1Offset: number;
  scarf2Offset: number;
  scarf3Offset: number;
  hairBackOffset: number;
  hairMidOffset: number;
  hairTipOffset: number;
  hairBangsOffset: number;
  ahogeOffset: number;
}

/**
 * Computes phase-lagged secondary motion offsets combining ambient traveling wind,
 * kinematic clip movement inertia, torso/head counter-inertia, and hitstop gusts.
 */
export function sampleTravelingWindChannels(
  tSec: number,
  animState: RigAnimState,
  torsoRot = 0,
  headRot = 0,
  isHitstop = false
): TravelingWindChannels {
  if (animState === 'dead') {
    return {
      skirtOffset: 0,
      scarf1Offset: 0,
      scarf2Offset: 0,
      scarf3Offset: 0,
      hairBackOffset: 0,
      hairMidOffset: 0,
      hairTipOffset: 0,
      hairBangsOffset: 0,
      ahogeOffset: 0,
    };
  }

  // Movement-driven aerodynamic drag (negative streams backward behind 3/4 right-facing character)
  const inertiaDrag =
    animState === 'run'
      ? -10.5
      : animState === 'dodge'
      ? -13.0
      : animState === 'attack'
      ? -8.5
      : animState === 'cast'
      ? -6.5
      : animState === 'walk'
      ? -3.8
      : animState === 'win'
      ? -3.0
      : animState === 'anticipation'
      ? 3.2
      : animState === 'hit'
      ? 8.5
      : animState === 'stunned'
      ? 1.5
      : 0;

  const counterInertia = Math.max(-7, Math.min(7, -(torsoRot * 0.18 + headRot * 0.16)));
  const hitstopGust = isHitstop ? -8.5 : 0;
  // Wind amplitude amplifies slightly during high-energy states (cast, run, win)
  const windAmp =
    animState === 'cast'
      ? 1.45
      : animState === 'run' || animState === 'dodge'
      ? 1.32
      : animState === 'win'
      ? 1.2
      : 1.0;

  return {
    skirtOffset: windWaveAt(tSec, 0.58) * 2.3 * windAmp + inertiaDrag * 0.3,
    scarf1Offset: windWaveAt(tSec, 0.0) * 4.2 * windAmp + inertiaDrag * 0.62 + hitstopGust,
    scarf2Offset: windWaveAt(tSec, 0.82) * 6.4 * windAmp + inertiaDrag * 0.45 + hitstopGust * 1.2,
    scarf3Offset: windWaveAt(tSec, 1.62) * 8.6 * windAmp + inertiaDrag * 0.35 + hitstopGust * 1.4,
    hairBackOffset:
      windWaveAt(tSec, 0.32) * 2.6 * windAmp +
      inertiaDrag * 0.42 +
      counterInertia * 0.45 +
      hitstopGust * 0.45,
    hairMidOffset:
      windWaveAt(tSec, 0.52) * 4.5 * windAmp +
      inertiaDrag * 0.58 +
      counterInertia * 0.65 +
      hitstopGust * 0.55,
    hairTipOffset:
      windWaveAt(tSec, 1.24) * 7.8 * windAmp +
      inertiaDrag * 0.72 +
      counterInertia * 0.5 +
      hitstopGust * 0.85,
    hairBangsOffset:
      windWaveAt(tSec, 0.24) * 2.1 * windAmp +
      inertiaDrag * 0.2 +
      counterInertia * 0.25 +
      hitstopGust * 0.18,
    ahogeOffset: windWaveAt(tSec, 0.38) * 5.8 * windAmp + inertiaDrag * 0.55 + hitstopGust,
  };
}

export function sampleRigPose(
  clip: RigAnimationClip,
  primaryFrame: number,
  secondaryFrame: number,
  options?: {
    dualRate?: boolean;
    isHitstop?: boolean;
    windTimeSec?: number;
    windInertia?: WindInertiaChannels;
    gender?: Gender;
    genderOverrideEnabled?: boolean;
    genderOverrideIntensity?: number;
    weaponStyle?: WeaponVisualStyle;
    reducedMotion?: boolean;
  }
): RigPose {
  // Smooth 30 FPS continuous interpolation (never harsh stepped quantization!)
  const isHitstop = options?.isHitstop ?? false;
  const pT = primaryFrame;
  const sT = secondaryFrame;

  const ch = clip.channels;
  const overrideEnabled = options?.genderOverrideEnabled ?? true;
  const overrideK = overrideEnabled
    ? Math.min(1.5, Math.max(0, options?.genderOverrideIntensity ?? 1))
    : 0;
  const skipLegacyGenderTrack =
    clip.id === 'stand' ||
    clip.id === 'idle' ||
    clip.id === 'walk' ||
    clip.id === 'run' ||
    clip.id === 'backhop' ||
    clip.id === 'spin_kick' ||
    clip.id === 'throw_burst' ||
    clip.id === 'sky_summon' ||
    clip.id === 'palm_slam';
  const genderChannels =
    overrideK > 0.01 && !skipLegacyGenderTrack
      ? getGenderClipOverride(options?.gender, clip.id)
      : undefined;

  const sampleBlended = (name: RigChannelName, t: number, defaultValue: number): number => {
    const baseVal = sampleChannel(ch[name], t, defaultValue);
    const overrideTrack = genderChannels?.[name];
    if (!overrideTrack || overrideK <= 0.01) return baseVal;
    const targetVal = sampleChannel(overrideTrack, t, baseVal);
    return baseVal + (targetVal - baseVal) * overrideK;
  };

  const clampAngle = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const tSec = clip.id === 'dead' ? 0 : (options?.windTimeSec ?? 0);
  const hipX = sampleBlended('hipX', pT, 0);
  const hipY = sampleBlended('hipY', pT, 0);
  const torsoRot = sampleBlended('torsoRot', pT, 0);
  const headRot = sampleBlended('headRot', pT, 0);
  const farUpperArmRot = sampleBlended('farUpperArmRot', pT, 0);
  const weaponRot = sampleBlended('weaponRot', pT, 0);

  // Dynamic volume-conserving squash-and-stretch calibrated to equipped weapon weight
  const progress = clip.length > 0 ? primaryFrame / clip.length : 0;
  const squash = evaluateWeaponSquashAtFrame({
    animState: clip.id,
    progress,
    isHitstop,
    weaponStyle: options?.weaponStyle,
    intensity: options?.reducedMotion ? 0.3 : 1.0,
  });

  let wind: WindInertiaChannels;
  if (options?.windInertia) {
    wind = options.windInertia;
  } else {
    // Analytical finite-difference kinematics for scrubbed / static preview frames
    const hFrame = 0.5;
    const dtStep = hFrame / clip.fps;
    const wrapFrame = (f: number) =>
      clip.loop
        ? ((f % clip.length) + clip.length) % clip.length
        : Math.max(0, Math.min(clip.length, f));
    const fPrev = wrapFrame(primaryFrame - hFrame);
    const fNext = wrapFrame(primaryFrame + hFrame);
    const xPrev = sampleBlended('hipX', fPrev, 0);
    const xCur = sampleBlended('hipX', primaryFrame, 0);
    const xNext = sampleBlended('hipX', fNext, 0);
    const yPrev = sampleBlended('hipY', fPrev, 0);
    const yNext = sampleBlended('hipY', fNext, 0);
    const armPrev =
      sampleBlended('farUpperArmRot', fPrev, 0) + sampleBlended('weaponRot', fPrev, 0) * 0.5;
    const armCur =
      sampleBlended('farUpperArmRot', primaryFrame, 0) +
      sampleBlended('weaponRot', primaryFrame, 0) * 0.5;
    const armNext =
      sampleBlended('farUpperArmRot', fNext, 0) + sampleBlended('weaponRot', fNext, 0) * 0.5;

    const vx = (xNext - xPrev) / (2 * dtStep);
    const vy = (yNext - yPrev) / (2 * dtStep);
    const ax = (xNext - 2 * xCur + xPrev) / (dtStep * dtStep);
    const armAccel = (armNext - 2 * armCur + armPrev) / (dtStep * dtStep);

    wind = evaluateWindInertiaStateless({
      tSec,
      animState: clip.id,
      vx,
      vy,
      ax,
      armAccel,
      torsoRot,
      headRot,
      isHitstop,
    });
  }

  const baseHairBack = sampleBlended('hairBackRot', sT, 0);
  const hairBackRot = baseHairBack + wind.hairBackOffset;
  const hairMidRot = baseHairBack * 0.65 + wind.hairMidOffset;
  const hairTipRot = baseHairBack * 0.9 + wind.hairTipOffset;
  const hairBangsRot = clampAngle(baseHairBack * 0.14 + wind.hairBangsOffset, -4.5, 4.5);

  const rawPose: RigPose = {
    hipX: hipX + squash.hipXOffset * 0.25,
    hipY: hipY + squash.hipYOffset * 0.25,
    torsoRot: torsoRot + squash.torsoRotOffset * 0.2,
    torsoScaleX: sampleBlended('torsoScaleX', pT, 1),
    torsoScaleY: sampleBlended('torsoScaleY', pT, 1),
    bodyScaleX: 1,
    bodyScaleY: 1,
    bodySkewX: 0,
    leadArmScaleX: 1,
    leadArmScaleY: 1,
    weaponWeightClass: squash.weightClass,
    headRot,
    farUpperArmRot: farUpperArmRot + squash.farUpperArmOffset * 0.35,
    farLowerArmRot: sampleBlended('farLowerArmRot', pT, 0) + squash.farLowerArmOffset * 0.35,
    nearUpperArmRot: sampleBlended('nearUpperArmRot', pT, 0),
    nearLowerArmRot: sampleBlended('nearLowerArmRot', pT, 0),
    weaponRot: weaponRot + squash.weaponRotOffset * 0.35,
    farLegRot: sampleBlended('farLegRot', pT, 0) + squash.farLegOffset * 0.35,
    farShinRot: sampleBlended('farShinRot', pT, 0) + squash.farShinOffset * 0.35,
    nearLegRot: sampleBlended('nearLegRot', pT, 0) + squash.nearLegOffset * 0.35,
    nearShinRot: sampleBlended('nearShinRot', pT, 0) + squash.nearShinOffset * 0.35,
    smearAlpha: sampleBlended('smearAlpha', pT, 0),
    smearAngle: sampleBlended('smearAngle', pT, 0),

    skirtRot: sampleBlended('skirtRot', sT, 0) + wind.skirtOffset,
    scarf1Rot: sampleBlended('scarf1Rot', sT, 0) + wind.scarf1Offset,
    scarf2Rot: sampleBlended('scarf2Rot', sT, 0) + wind.scarf2Offset,
    scarf3Rot: sampleBlended('scarf3Rot', sT, 0) + wind.scarf3Offset,
    hairBackRot,
    hairMidRot,
    hairTipRot,
    hairBangsRot,
    ahogeRot: sampleBlended('ahogeRot', sT, 0) + wind.ahogeOffset,

    displayFrame: Math.min(clip.length, Math.max(0, Math.round(pT * 10) / 10)),
    totalFrames: clip.length,
    isHitstop,
    timeSec: tSec,
    stateTimeSec: clip.fps > 0 ? pT / clip.fps : 0,
    clipProgress: clip.length > 0 ? Math.max(0, Math.min(1, pT / clip.length)) : 0,
  };

  return sanitizePoseToRagdoll2D(rawPose, clip.id);
}

export function useShinobiRigPose(
  animState: RigAnimState,
  options: RigPlaybackOptions = {}
): RigPose {
  const {
    dualRate = false,
    hitstopMs,
    playbackRate = 1,
    paused = false,
    manualFrame,
    replayKey = 0,
    staticMode = false,
    gender,
    genderOverrideEnabled = true,
    genderOverrideIntensity = 1,
    worldOffsetX = 0,
    facing = 'right',
    weaponStyle = 'kunai',
    reducedMotion = false,
    combatProfile,
  } = options;

  const clip = SHINOBI_RIG_CLIPS[animState] ?? SHINOBI_RIG_CLIPS.idle;
  const weaponProfile = getWeaponWeightProfile(weaponStyle);
  const cadenceScale = getGenderCadenceScale(
    gender,
    animState,
    genderOverrideEnabled,
    genderOverrideIntensity
  );
  // Modulate strike speed by weapon weight so light weapons feel razor-fast and heavy weapons feel weighty
  const weaponTempoScale = animState === 'attack' ? weaponProfile.attackSpeedScale : 1.0;

  // Persistent WindInertia + Skeletal Transition Controller carry real momentum across clip
  // transitions (idle -> attack -> hitstop -> idle) so poses never snap abruptly.
  const windInertiaRef = useRef<WindInertia | null>(null);
  if (!windInertiaRef.current) {
    windInertiaRef.current = new WindInertia();
  }
  const transitionRef = useRef<ShinobiTransitionController | null>(null);
  if (!transitionRef.current) {
    transitionRef.current = new ShinobiTransitionController();
  }
  const ragdollEngineRef = useRef<RagdollEngine | null>(null);
  if (!ragdollEngineRef.current) {
    ragdollEngineRef.current = new RagdollEngine({
      initialPose: animState === 'static_fullbody' ? 'static_fullbody' : 'idle',
      gender: gender ?? 'pria',
      reducedMotion,
    });
  }
  const prevAnimStateRef = useRef<RigAnimState>(animState);
  const externalMotionRef = useRef({
    worldOffsetX,
    facing,
    weaponStyle,
    reducedMotion,
    combatProfile,
  });
  externalMotionRef.current.worldOffsetX = worldOffsetX;
  externalMotionRef.current.facing = facing;
  externalMotionRef.current.weaponStyle = weaponStyle;
  externalMotionRef.current.reducedMotion = reducedMotion;
  externalMotionRef.current.combatProfile = combatProfile;

  const sampleWithGender = (
    targetClip: RigAnimationClip,
    pFrame: number,
    sFrame: number,
    extra?: { isHitstop?: boolean; windTimeSec?: number; windInertia?: WindInertiaChannels }
  ) =>
    sampleRigPose(targetClip, pFrame, sFrame, {
      dualRate,
      isHitstop: extra?.isHitstop,
      windTimeSec: extra?.windTimeSec,
      windInertia: extra?.windInertia,
      gender,
      genderOverrideEnabled,
      genderOverrideIntensity,
      weaponStyle: externalMotionRef.current.weaponStyle,
      reducedMotion: externalMotionRef.current.reducedMotion,
    });

  const [pose, setPose] = useState<RigPose>(() => {
    if (staticMode) {
      const base =
        animState === 'dead'
          ? sampleWithGender(
              SHINOBI_RIG_CLIPS.dead,
              SHINOBI_RIG_CLIPS.dead.length,
              SHINOBI_RIG_CLIPS.dead.length
            )
          : sampleWithGender(clip, 0, 0);
      return applyCombatPostureToPose(base, combatProfile, animState, 0, true);
    }
    if (paused && typeof manualFrame === 'number') {
      return applyCombatPostureToPose(
        sampleWithGender(clip, manualFrame, manualFrame),
        combatProfile,
        animState,
        0,
        reducedMotion
      );
    }
    return applyCombatPostureToPose(
      sampleWithGender(clip, 0, 0),
      combatProfile,
      animState,
      0,
      reducedMotion
    );
  });

  const clockRef = useRef({
    primaryFrame: 0,
    secondaryFrame: 0,
    hitstopRemainingMs: 0,
    hitstopTriggered: false,
    windTimeSec: 0,
  });

  useEffect(() => {
    clockRef.current = {
      primaryFrame: 0,
      secondaryFrame: 0,
      hitstopRemainingMs: 0,
      hitstopTriggered: false,
      windTimeSec: clockRef.current.windTimeSec,
    };

    const prevAnimState = prevAnimStateRef.current;
    prevAnimStateRef.current = animState;

    const ragdollEngine = ragdollEngineRef.current!;
    ragdollEngine.setGender(gender ?? 'pria');
    ragdollEngine.setReducedMotion(externalMotionRef.current.reducedMotion);

    const useRagdollTransition =
      prevAnimState !== animState &&
      (isRagdollManagedState(prevAnimState) || isRagdollManagedState(animState));

    if (animState === 'dead') {
      windInertiaRef.current?.reset();
      transitionRef.current?.reset();
      ragdollEngine.reset('idle');
    } else if (animState === 'static_fullbody') {
      windInertiaRef.current?.reset();
    } else if (useRagdollTransition) {
      ragdollEngine.transitionTo(animState);
      transitionRef.current?.reset();
    } else {
      transitionRef.current?.beginStateIfChanged(animState, externalMotionRef.current.weaponStyle);
    }

    if (staticMode || animState === 'static_fullbody') {
      const base =
        animState === 'dead'
          ? sampleWithGender(
              SHINOBI_RIG_CLIPS.dead,
              SHINOBI_RIG_CLIPS.dead.length,
              SHINOBI_RIG_CLIPS.dead.length
            )
          : sampleWithGender(clip, 0, 0);
      const lockedPose =
        animState === 'static_fullbody'
          ? sanitizePoseToRagdoll2D(base, 'static_fullbody')
          : applyCombatPostureToPose(
              base,
              externalMotionRef.current.combatProfile,
              animState,
              0,
              true
            );
      if (animState === 'static_fullbody') {
        transitionRef.current?.seedSnapshot('static_fullbody', lockedPose);
        ragdollEngine.seedPose('static_fullbody', lockedPose);
      }
      lockedPose.transitionState = {
        active: false,
        fromState: null,
        toState: animState,
        progress: 1,
        durationMs: 0,
        easing: 'smooth_hermite',
      };
      setPose(lockedPose);
      return;
    }

    if (paused) {
      const holdFrame =
        typeof manualFrame === 'number' ? manualFrame : clockRef.current.primaryFrame;
      setPose(
        applyCombatPostureToPose(
          sampleWithGender(clip, holdFrame, holdFrame),
          externalMotionRef.current.combatProfile,
          animState,
          clockRef.current.windTimeSec,
          externalMotionRef.current.reducedMotion
        )
      );
      return;
    }

    const baseHitstop = hitstopMs ?? clip.defaultHitstopMs ?? 0;
    const effectiveHitstopMs =
      animState === 'attack' && hitstopMs === undefined
        ? Math.round(baseHitstop * weaponProfile.hitstopScale)
        : baseHitstop;

    // Subscribe to Shared Global 30 FPS Fixed-Timestep Engine (exact 33.333ms cadence across all displays!)
    let finishedNonLoop = false;
    const unsubscribe = sharedTicker30Fps.subscribe(({ dtMs: fixedStepMs, dtSec: fixedStepSec }) => {
      if (finishedNonLoop) return;

      const dtMs = fixedStepMs * playbackRate * cadenceScale * weaponTempoScale;
      const dtSec = fixedStepSec * Math.max(0.25, playbackRate);

      const state = clockRef.current;
      state.windTimeSec += fixedStepSec * cadenceScale * Math.max(0.25, playbackRate);

      let isHitstop = false;
      if (state.hitstopRemainingMs > 0) {
        isHitstop = true;
        state.hitstopRemainingMs = Math.max(0, state.hitstopRemainingMs - fixedStepMs * playbackRate);
        state.secondaryFrame += (dtMs / 1000) * clip.fps * 0.3;
      } else {
        const deltaFrames = (dtMs / 1000) * clip.fps;
        const nextPrimary = state.primaryFrame + deltaFrames;

        if (
          !state.hitstopTriggered &&
          effectiveHitstopMs > 0 &&
          typeof clip.hitstopFrame === 'number' &&
          state.primaryFrame < clip.hitstopFrame &&
          nextPrimary >= clip.hitstopFrame
        ) {
          state.primaryFrame = clip.hitstopFrame;
          state.secondaryFrame = clip.hitstopFrame;
          state.hitstopTriggered = true;
          state.hitstopRemainingMs = effectiveHitstopMs;
          isHitstop = true;
        } else {
          state.primaryFrame = nextPrimary;
          state.secondaryFrame += deltaFrames;
        }
      }

      if (clip.loop) {
        if (state.primaryFrame >= clip.length) {
          state.primaryFrame = state.primaryFrame % clip.length;
        }
        if (state.secondaryFrame >= clip.length) {
          state.secondaryFrame = state.secondaryFrame % clip.length;
        }
      } else {
        if (state.primaryFrame > clip.length) state.primaryFrame = clip.length;
        if (state.secondaryFrame > clip.length) state.secondaryFrame = clip.length;
      }

      // Sample continuous kinematics at current 30 FPS step so WindInertia measures smooth 2D velocity
      const kinF = state.primaryFrame;
      const ch = clip.channels;
      const hipXNow = sampleChannel(ch.hipX, kinF, 0);
      const hipYNow = sampleChannel(ch.hipY, kinF, 0);
      const torsoNow = sampleChannel(ch.torsoRot, kinF, 0);
      const headNow = sampleChannel(ch.headRot, kinF, 0);
      const armSweepNow =
        sampleChannel(ch.farUpperArmRot, kinF, 0) +
        sampleChannel(ch.weaponRot, kinF, 0) * 0.5;

      const windInertia = windInertiaRef.current!.step({
        dtSec,
        animState: clip.id,
        hipX: hipXNow,
        hipY: hipYNow,
        torsoRot: torsoNow,
        headRot: headNow,
        armSweepRot: armSweepNow,
        worldOffsetX: externalMotionRef.current.worldOffsetX,
        facing: externalMotionRef.current.facing,
        isHitstop,
      });

      const rawPose = sampleWithGender(clip, state.primaryFrame, state.secondaryFrame, {
        isHitstop,
        windTimeSec: state.windTimeSec,
        windInertia,
      });

      const transitionStepSec = fixedStepSec * Math.max(0.35, playbackRate);
      let blendedPose: RigPose;
      let activeTransitionState: PoseTransitionStateInfo;

      if (ragdollEngine.getTransitionSnapshot().active) {
        const ragdollResult = ragdollEngine.blendIncomingPose(
          rawPose,
          clip.id,
          transitionStepSec,
          externalMotionRef.current.reducedMotion
        );
        blendedPose = ragdollResult.pose;
        activeTransitionState = ragdollResult.transition;
        transitionRef.current!.seedSnapshot(clip.id, blendedPose);
      } else {
        blendedPose = transitionRef.current!.step(
          rawPose,
          transitionStepSec,
          externalMotionRef.current.weaponStyle,
          externalMotionRef.current.reducedMotion
        );
        ragdollEngine.seedPose(clip.id, blendedPose);
        activeTransitionState = transitionRef.current!.getTransitionState(clip.id);
      }

      const finalPose = sanitizePoseToRagdoll2D(
        applyCombatPostureToPose(
          blendedPose,
          externalMotionRef.current.combatProfile,
          clip.id,
          state.windTimeSec,
          externalMotionRef.current.reducedMotion
        ),
        clip.id
      );
      finalPose.timeSec = state.windTimeSec;
      finalPose.stateTimeSec = clip.fps > 0 ? state.primaryFrame / clip.fps : 0;
      finalPose.clipProgress =
        clip.length > 0 ? Math.max(0, Math.min(1, state.primaryFrame / clip.length)) : 0;
      finalPose.transitionState = activeTransitionState;

      // Exact 30 FPS commit (1:1 with fixed ticker — zero jitter or redundant repaints!)
      setPose(finalPose);

      if (
        !clip.loop &&
        state.primaryFrame >= clip.length &&
        state.secondaryFrame >= clip.length &&
        state.hitstopRemainingMs <= 0
      ) {
        finishedNonLoop = true;
      }
    });

    return () => unsubscribe();
  }, [
    animState,
    clip,
    dualRate,
    hitstopMs,
    playbackRate,
    cadenceScale,
    weaponTempoScale,
    weaponProfile.hitstopScale,
    weaponStyle,
    paused,
    manualFrame,
    replayKey,
    staticMode,
    gender,
    genderOverrideEnabled,
    genderOverrideIntensity,
    combatProfile?.stanceMode,
  ]);

  return sanitizePoseToRagdoll2D(
    applyGenderOverride(
      pose,
      animState,
      gender,
      genderOverrideEnabled,
      genderOverrideIntensity
    ),
    animState
  );
}
