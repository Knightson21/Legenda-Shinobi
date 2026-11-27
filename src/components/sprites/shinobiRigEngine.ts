import { useEffect, useRef, useState } from 'react';
import type { AppearanceConfig } from '../../game/types';

type Gender = AppearanceConfig['gender'];

export type RigAnimState =
  | 'idle'
  | 'anticipation'
  | 'run'
  | 'attack'
  | 'cast'
  | 'hit'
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
  /** Channels stepped at 24 fps when dual-rate mode is enabled */
  stepped: RigChannelName[];
  /** Secondary channels sampled smoothly at 60 fps with natural lag */
  secondary: RigChannelName[];
  /** Hitstop trigger frame (if any) */
  hitstopFrame?: number;
  /** Default hitstop duration in ms [USULAN: 60-80ms] */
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
  ahogeRot: number;
  smearAlpha: number;
  smearAngle: number;
  /** Runtime diagnostics for Rig Studio */
  displayFrame: number;
  totalFrames: number;
  isHitstop: boolean;
}

export interface RigPlaybackOptions {
  /** Dual-rate: primary 24 fps stepped, secondary 60 fps smooth (default true) */
  dualRate?: boolean;
  /** Hitstop duration in ms at impact frame (default 70ms; 0 disables) */
  hitstopMs?: number;
  /** Playback speed multiplier (default 1) */
  playbackRate?: number;
  /** Pause live playback (for Studio frame scrubbing) */
  paused?: boolean;
  /** Manual frame scrub value (0..length) when paused */
  manualFrame?: number;
  /** Increment to replay non-looping clip from frame 0 */
  replayKey?: number;
  /** Force static pose (for portraits / reduced motion) */
  staticMode?: boolean;
}

export interface PivotMap {
  hip: [number, number];
  spine: [number, number];
  neck: [number, number];
  farShoulder: [number, number];
  farElbow: [number, number];
  nearShoulder: [number, number];
  nearElbow: [number, number];
  nearHand: [number, number];
  farHip: [number, number];
  farKnee: [number, number];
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
 * Anatomical joint pivots in 180x264 5-Head Blueprint Space.
 * Head = ~46px (1.0 H), Torso = ~78px (1.7 H), Legs = ~106px (2.3 H).
 * Female (Kunoichi) has narrower shoulders, cinched higher waist, curvier hip stance.
 */
export const SHINOBI_PIVOTS: Record<Gender, PivotMap> = {
  pria: {
    hip: [90, 148],
    spine: [90, 136],
    neck: [90, 79],
    farShoulder: [66, 88],
    farElbow: [55, 118],
    nearShoulder: [114, 88],
    nearElbow: [125, 118],
    nearHand: [132, 148],
    farHip: [78, 152],
    farKnee: [70, 198],
    nearHip: [102, 152],
    nearKnee: [110, 198],
    skirt: [90, 145],
    scarf1: [72, 83],
    scarf2: [49, 89],
    scarf3: [30, 108],
    hairBack: [82, 42],
    ahoge: [91, 17],
  },
  wanita: {
    hip: [90, 146],
    spine: [90, 133],
    neck: [90, 81],
    farShoulder: [72, 90],
    farElbow: [62, 118],
    nearShoulder: [108, 90],
    nearElbow: [118, 118],
    nearHand: [124, 146],
    farHip: [80, 150],
    farKnee: [74, 198],
    nearHip: [100, 150],
    nearKnee: [106, 198],
    skirt: [90, 143],
    scarf1: [74, 85],
    scarf2: [52, 91],
    scarf3: [33, 110],
    hairBack: [84, 42],
    ahoge: [90, 17],
  },
};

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
 * Structured 24 FPS Keyframe Clips adapted directly from:
 * "Analisis Referensi Animasi & Rig 2D — Ren Kurogane"
 * - Standby: 24f (1000ms) subtle breathing loop [TERUKUR 3.2]
 * - Attack: Real-time snappy 18f (750ms) — Anticipation f0-2 (83ms), Strike f2-5 (125ms) + Smear,
 *           Hitstop 70ms at f5 (primary=0, secondary=0.3), Follow-through f5-11 (overshoot + 2-3f lag),
 *           Short Recovery f11-18 (7 frames) [USULAN 4.1 + User Choice]
 * - Hit: Knockback + Head snap +38° [TERUKUR 3.2]
 * - Dodge: Snappy crouch/lean pop [TERUKUR 3.2]
 */
export const SHINOBI_RIG_CLIPS: Record<RigAnimState, RigAnimationClip> = {
  idle: {
    id: 'idle',
    label: 'Siaga (Standby 24f)',
    fps: 24,
    length: 24,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipY: [
        { t: 0, v: 0 },
        { t: 11, v: -3.2, curve: [0.42, 0, 0.58, 1] },
        { t: 21, v: 0.4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 12, v: 1.4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0, curve: [0.42, 0, 0.58, 1] },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 11, v: 1.015, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 1, curve: [0.42, 0, 0.58, 1] },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 12, v: -1.6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0, curve: [0.42, 0, 0.58, 1] },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 12, v: 11, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4, curve: [0.42, 0, 0.58, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: -8 },
        { t: 12, v: -14, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8, curve: [0.42, 0, 0.58, 1] },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 12, v: -13, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -6, curve: [0.42, 0, 0.58, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: -10 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -10, curve: [0.42, 0, 0.58, 1] },
      ],
      weaponRot: [
        { t: 0, v: -4 },
        { t: 12, v: 3, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4, curve: [0.42, 0, 0.58, 1] },
      ],
      skirtRot: [
        { t: 0, v: -1.5 },
        { t: 13, v: 2.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -1.5, curve: [0.42, 0, 0.58, 1] },
      ],
      scarf1Rot: [
        { t: 0, v: -4 },
        { t: 10, v: 7, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4, curve: [0.42, 0, 0.58, 1] },
      ],
      scarf2Rot: [
        { t: 0, v: 5 },
        { t: 12, v: -9, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 5, curve: [0.42, 0, 0.58, 1] },
      ],
      scarf3Rot: [
        { t: 0, v: -6 },
        { t: 14, v: 11, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -6, curve: [0.42, 0, 0.58, 1] },
      ],
      hairBackRot: [
        { t: 0, v: -2 },
        { t: 13, v: 3.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2, curve: [0.42, 0, 0.58, 1] },
      ],
      ahogeRot: [
        { t: 0, v: -4 },
        { t: 12, v: 8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4, curve: [0.42, 0, 0.58, 1] },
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
        { t: 4, v: -12, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -10 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 4, v: 11, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: 12 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 4, v: 18, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: 22 },
      ],
      torsoScaleX: [
        { t: 0, v: 1 },
        { t: 4, v: 1.06 },
        { t: 6, v: 1.05 },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 4, v: 0.93 },
        { t: 6, v: 0.94 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 4, v: -14 },
        { t: 6, v: -16 },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 4, v: 42 },
        { t: 6, v: 52 },
      ],
      farLowerArmRot: [
        { t: 0, v: -8 },
        { t: 4, v: 6 },
        { t: 6, v: 8 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 4, v: 48 },
        { t: 6, v: 58 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -10 },
        { t: 4, v: 4 },
        { t: 6, v: 8 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 4, v: 28 },
        { t: 6, v: 32 },
      ],
      farShinRot: [
        { t: 0, v: 0 },
        { t: 4, v: 24 },
        { t: 6, v: 26 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 4, v: -30 },
        { t: 6, v: -34 },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 4, v: 28 },
        { t: 6, v: 32 },
      ],
      scarf1Rot: [
        { t: 0, v: -4 },
        { t: 6, v: -26 },
      ],
      scarf2Rot: [
        { t: 0, v: 4 },
        { t: 6, v: -30 },
      ],
      hairBackRot: [
        { t: 0, v: -2 },
        { t: 6, v: -20 },
      ],
    },
  },

  run: {
    id: 'run',
    label: 'Naruto Ninja Run (12f)',
    fps: 24,
    length: 12,
    loop: true,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [{ t: 2, name: 'wind_impulse' }],
    channels: {
      hipX: [
        { t: 0, v: 8 },
        { t: 6, v: 11 },
        { t: 12, v: 8 },
      ],
      hipY: [
        { t: 0, v: 8 },
        { t: 3, v: 14, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 7, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 14, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 8 },
      ],
      // Iconic sharp forward Naruto Ninja Run lean (+38 deg)
      torsoRot: [
        { t: 0, v: 37 },
        { t: 6, v: 41, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 37 },
      ],
      torsoScaleX: [
        { t: 0, v: 1.03 },
        { t: 6, v: 1.04 },
        { t: 12, v: 1.03 },
      ],
      torsoScaleY: [
        { t: 0, v: 0.97 },
        { t: 6, v: 0.96 },
        { t: 12, v: 0.97 },
      ],
      // Head counters lean (-25 deg) so eyes glare straight ahead
      headRot: [
        { t: 0, v: -24 },
        { t: 6, v: -27, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -24 },
      ],
      // BOTH ARMS SWEPT STRAIGHT BACK BEHIND TORSO!
      farUpperArmRot: [
        { t: 0, v: 64 },
        { t: 6, v: 70, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 64 },
      ],
      farLowerArmRot: [
        { t: 0, v: 10 },
        { t: 6, v: 14 },
        { t: 12, v: 10 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 70 },
        { t: 6, v: 78, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 70 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 12 },
        { t: 6, v: 16 },
        { t: 12, v: 12 },
      ],
      weaponRot: [
        { t: 0, v: 26 },
        { t: 6, v: 32 },
        { t: 12, v: 26 },
      ],
      // Rapid alternating high-stride sprint legs
      farLegRot: [
        { t: 0, v: -42 },
        { t: 3, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 46, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -42 },
      ],
      farShinRot: [
        { t: 0, v: 26 },
        { t: 3, v: 54 },
        { t: 6, v: 18 },
        { t: 9, v: 48 },
        { t: 12, v: 26 },
      ],
      nearLegRot: [
        { t: 0, v: 46 },
        { t: 3, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -42, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 46 },
      ],
      nearShinRot: [
        { t: 0, v: 18 },
        { t: 3, v: 48 },
        { t: 6, v: 26 },
        { t: 9, v: 54 },
        { t: 12, v: 18 },
      ],
      // Scarf & hair streaming nearly horizontally backward
      skirtRot: [
        { t: 0, v: 26 },
        { t: 6, v: 34 },
        { t: 12, v: 26 },
      ],
      scarf1Rot: [
        { t: 0, v: -36 },
        { t: 6, v: -44 },
        { t: 12, v: -36 },
      ],
      scarf2Rot: [
        { t: 0, v: -42 },
        { t: 6, v: -52 },
        { t: 12, v: -42 },
      ],
      scarf3Rot: [
        { t: 0, v: -46 },
        { t: 6, v: -56 },
        { t: 12, v: -46 },
      ],
      hairBackRot: [
        { t: 0, v: -28 },
        { t: 6, v: -36 },
        { t: 12, v: -28 },
      ],
      ahogeRot: [
        { t: 0, v: -32 },
        { t: 6, v: -42 },
        { t: 12, v: -32 },
      ],
    },
  },

  attack: {
    id: 'attack',
    label: 'Serang Cepat (18f + Hitstop)',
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
      hipX: [
        { t: 0, v: 0 },
        { t: 2, v: -11, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 26, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 30, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 2, v: 4, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: -3, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 2, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 2, v: -13, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 18, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 12, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      // Light Squash & Stretch 6–8% on strike [USULAN 4.2]
      torsoScaleX: [
        { t: 0, v: 1 },
        { t: 2, v: 0.95, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 1.07, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 1.01, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 1, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 2, v: 1.05, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 0.93, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 0.99, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 1, curve: [0.37, 0, 0.63, 1] },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 2, v: 7, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: -11, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -6, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      // Near arm windback (-118°) -> violent slash (+78°) -> overshoot -> fast 7f recovery
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 2, v: -118, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 64, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 36, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -6, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: -10 },
        { t: 2, v: -44, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 26, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 18, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -10, curve: [0.37, 0, 0.63, 1] },
      ],
      weaponRot: [
        { t: 0, v: -4 },
        { t: 2, v: -52, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 58, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 34, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -4, curve: [0.37, 0, 0.63, 1] },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 2, v: -28, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 46, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 34, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 4, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: -8 },
        { t: 2, v: -22 },
        { t: 5, v: 14 },
        { t: 18, v: -8 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 2, v: -10 },
        { t: 5, v: 18, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 15 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 2, v: 12 },
        { t: 5, v: -18, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -14 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      nearShinRot: [
        { t: 0, v: 0 },
        { t: 5, v: 16 },
        { t: 18, v: 0 },
      ],
      // 2-frame weapon smear at f3–f4 [USULAN 4.2]
      smearAlpha: [
        { t: 0, v: 0 },
        { t: 2.5, v: 0 },
        { t: 3, v: 0.92 },
        { t: 4, v: 0.85 },
        { t: 5.2, v: 0 },
        { t: 18, v: 0 },
      ],
      smearAngle: [
        { t: 0, v: -40 },
        { t: 3, v: -26 },
        { t: 4, v: 12 },
        { t: 5, v: 26 },
      ],
      // Secondary overlapping action with 2–3 frame lag after f5 impact
      skirtRot: [
        { t: 0, v: 0 },
        { t: 3, v: -14, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 7, v: 24, curve: [0.34, 1.56, 0.64, 1] },
        { t: 13, v: 8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 3, v: 18, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 8, v: -34, curve: [0.34, 1.56, 0.64, 1] },
        { t: 14, v: -10, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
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
    label: 'Jurus / Segel (18f)',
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
        { t: 6, v: 10, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 8 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 3, v: 5 },
        { t: 6, v: -8, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -5 },
        { t: 18, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 3, v: -8 },
        { t: 6, v: 9, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 6 },
        { t: 18, v: 0 },
      ],
      torsoScaleX: [
        { t: 0, v: 1 },
        { t: 3, v: 1.05 },
        { t: 6, v: 0.94 },
        { t: 18, v: 1 },
      ],
      torsoScaleY: [
        { t: 0, v: 1 },
        { t: 3, v: 0.95 },
        { t: 6, v: 1.07 },
        { t: 18, v: 1 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 3, v: 6 },
        { t: 6, v: -8 },
        { t: 18, v: 0 },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 3, v: -46, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -76, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -62 },
        { t: 18, v: 4, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: -8 },
        { t: 3, v: -52 },
        { t: 6, v: -16 },
        { t: 18, v: -8 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 3, v: -64, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -94, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -78 },
        { t: 18, v: -6, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: -10 },
        { t: 3, v: -55 },
        { t: 6, v: -18 },
        { t: 18, v: -10 },
      ],
      weaponRot: [
        { t: 0, v: -4 },
        { t: 6, v: -28 },
        { t: 18, v: -4 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 5, v: -18 },
        { t: 9, v: 22, curve: [0.34, 1.56, 0.64, 1] },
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
        { t: 7, v: -32, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0 },
      ],
      ahogeRot: [
        { t: 0, v: 0 },
        { t: 7, v: -36 },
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
        { t: 7, v: -18 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 2, v: -4 },
        { t: 7, v: 3 },
        { t: 14, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 2, v: -18, curve: [0.55, 0, 1, 0.6] },
        { t: 7, v: -15 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      // Head snap back +38° echoing [TERUKUR] +41.6°
      headRot: [
        { t: 0, v: 0 },
        { t: 2, v: -34, curve: [0.55, 0, 1, 0.6] },
        { t: 7, v: -28 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 2, v: 28 },
        { t: 7, v: 22 },
        { t: 14, v: -6 },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 2, v: -32 },
        { t: 14, v: 4 },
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
        { t: 9, v: -26 },
        { t: 14, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 3, v: 12, curve: [0.55, 0, 1, 0.6] },
        { t: 9, v: 10 },
        { t: 14, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 3, v: -16 },
        { t: 9, v: -14 },
        { t: 14, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 3, v: -46 },
        { t: 14, v: -6 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 3, v: -20 },
        { t: 14, v: 0 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 3, v: 20 },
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
        { t: 4, v: -9, curve: [0.34, 1.56, 0.64, 1] },
        { t: 10, v: -3 },
        { t: 18, v: 0 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 4, v: -6 },
        { t: 12, v: -4 },
        { t: 18, v: 0 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 4, v: -8 },
        { t: 12, v: -6 },
        { t: 18, v: 0 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 4, v: -136, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -128 },
        { t: 18, v: -132 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -10 },
        { t: 4, v: -20 },
        { t: 18, v: -18 },
      ],
      weaponRot: [
        { t: 0, v: -4 },
        { t: 4, v: -26 },
        { t: 18, v: -22 },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 4, v: 24 },
        { t: 18, v: 20 },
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
        { t: 6, v: 18 },
        { t: 18, v: -4 },
      ],
    },
  },

  dead: {
    id: 'dead',
    label: 'Kalah (Dead 16f)',
    fps: 24,
    length: 16,
    loop: false,
    stepped: PRIMARY_CHANNELS,
    secondary: SECONDARY_CHANNELS,
    events: [],
    channels: {
      hipX: [
        { t: 0, v: 0 },
        { t: 5, v: -16 },
        { t: 12, v: -24 },
        { t: 16, v: -24 },
      ],
      hipY: [
        { t: 0, v: 0 },
        { t: 4, v: -14, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 12, v: 48, curve: [0.55, 0, 1, 0.6] },
        { t: 16, v: 48 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 5, v: -36 },
        { t: 12, v: -78, curve: [0.55, 0, 1, 0.6] },
        { t: 16, v: -78 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 5, v: -24 },
        { t: 12, v: -18 },
        { t: 16, v: -18 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -6 },
        { t: 12, v: 64 },
        { t: 16, v: 64 },
      ],
      farUpperArmRot: [
        { t: 0, v: 4 },
        { t: 12, v: -52 },
        { t: 16, v: -52 },
      ],
      farLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: 26 },
        { t: 16, v: 26 },
      ],
      nearLegRot: [
        { t: 0, v: 0 },
        { t: 12, v: -18 },
        { t: 16, v: -18 },
      ],
      skirtRot: [
        { t: 0, v: 0 },
        { t: 13, v: 32 },
        { t: 16, v: 32 },
      ],
      scarf1Rot: [
        { t: 0, v: 0 },
        { t: 14, v: 42 },
        { t: 16, v: 42 },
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
  headRot: 0,
  farUpperArmRot: 4,
  farLowerArmRot: -8,
  nearUpperArmRot: -6,
  nearLowerArmRot: -10,
  weaponRot: -4,
  farLegRot: 0,
  farShinRot: 0,
  nearLegRot: 0,
  nearShinRot: 0,
  skirtRot: 0,
  scarf1Rot: 0,
  scarf2Rot: 0,
  scarf3Rot: 0,
  hairBackRot: 0,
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
 * Dual-Rate Rig Pose Sampler:
 * - Primary channels use stepped 24 fps (`Math.floor(primaryFrame)`) when `dualRate` is true.
 * - Secondary channels (`skirt`, `scarf_1..3`, `hair_back`, `ahoge`) use smooth 60 fps float time
 *   plus optional wind gust oscillation during hitstop/impact.
 */
export function sampleRigPose(
  clip: RigAnimationClip,
  primaryFrame: number,
  secondaryFrame: number,
  options?: { dualRate?: boolean; isHitstop?: boolean; windTimeSec?: number }
): RigPose {
  const dualRate = options?.dualRate ?? true;
  const isHitstop = options?.isHitstop ?? false;
  const pT = dualRate ? Math.floor(primaryFrame) : primaryFrame;
  const sT = secondaryFrame;

  const ch = clip.channels;
  // Subtle continuous wind flutter on secondary bones during hitstop/standby
  const windWave = options?.windTimeSec ? Math.sin(options.windTimeSec * 4.2) : 0;
  const hitstopGust = isHitstop ? -8 : 0;

  return {
    hipX: sampleChannel(ch.hipX, pT, 0),
    hipY: sampleChannel(ch.hipY, pT, 0),
    torsoRot: sampleChannel(ch.torsoRot, pT, 0),
    torsoScaleX: sampleChannel(ch.torsoScaleX, pT, 1),
    torsoScaleY: sampleChannel(ch.torsoScaleY, pT, 1),
    headRot: sampleChannel(ch.headRot, pT, 0),
    farUpperArmRot: sampleChannel(ch.farUpperArmRot, pT, 4),
    farLowerArmRot: sampleChannel(ch.farLowerArmRot, pT, -8),
    nearUpperArmRot: sampleChannel(ch.nearUpperArmRot, pT, -6),
    nearLowerArmRot: sampleChannel(ch.nearLowerArmRot, pT, -10),
    weaponRot: sampleChannel(ch.weaponRot, pT, -4),
    farLegRot: sampleChannel(ch.farLegRot, pT, 0),
    farShinRot: sampleChannel(ch.farShinRot, pT, 0),
    nearLegRot: sampleChannel(ch.nearLegRot, pT, 0),
    nearShinRot: sampleChannel(ch.nearShinRot, pT, 0),
    smearAlpha: sampleChannel(ch.smearAlpha, pT, 0),
    smearAngle: sampleChannel(ch.smearAngle, pT, 0),

    // Secondary bones sampled smoothly at 60 fps
    skirtRot: sampleChannel(ch.skirtRot, sT, 0) + windWave * 1.4,
    scarf1Rot: sampleChannel(ch.scarf1Rot, sT, 0) + windWave * 3.5 + hitstopGust,
    scarf2Rot: sampleChannel(ch.scarf2Rot, sT, 0) + windWave * 5.2 + hitstopGust * 1.2,
    scarf3Rot: sampleChannel(ch.scarf3Rot, sT, 0) + windWave * 6.8 + hitstopGust * 1.4,
    hairBackRot: sampleChannel(ch.hairBackRot, sT, 0) + windWave * 2.2 + hitstopGust * 0.6,
    ahogeRot: sampleChannel(ch.ahogeRot, sT, 0) + windWave * 4.5 + hitstopGust,

    displayFrame: Math.min(clip.length, Math.max(0, Math.round(pT * 10) / 10)),
    totalFrames: clip.length,
    isHitstop,
  };
}

/**
 * React hook driving the Dual-Rate Skeletal Rig Sampler with explicit Hitstop support:
 * - During Hitstop: primary timeScale = 0, secondary timeScale = 0.3 [USULAN 4.1 & 4.4]
 * - Zero rAF overhead when staticMode is true (portraits, disabled VFX, reduced motion).
 */
export function useShinobiRigPose(
  animState: RigAnimState,
  options: RigPlaybackOptions = {}
): RigPose {
  const {
    dualRate = true,
    hitstopMs,
    playbackRate = 1,
    paused = false,
    manualFrame,
    replayKey = 0,
    staticMode = false,
  } = options;

  const clip = SHINOBI_RIG_CLIPS[animState] ?? SHINOBI_RIG_CLIPS.idle;

  const [pose, setPose] = useState<RigPose>(() => {
    if (staticMode) {
      return animState === 'dead'
        ? sampleRigPose(SHINOBI_RIG_CLIPS.dead, SHINOBI_RIG_CLIPS.dead.length, SHINOBI_RIG_CLIPS.dead.length, { dualRate })
        : { ...NEUTRAL_RIG_POSE, totalFrames: clip.length };
    }
    if (paused && typeof manualFrame === 'number') {
      return sampleRigPose(clip, manualFrame, manualFrame, { dualRate });
    }
    return sampleRigPose(clip, 0, 0, { dualRate });
  });

  const clockRef = useRef({
    primaryFrame: 0,
    secondaryFrame: 0,
    hitstopRemainingMs: 0,
    hitstopTriggered: false,
    windTimeSec: 0,
  });

  // Reset timeline whenever clip or replayKey changes
  useEffect(() => {
    clockRef.current = {
      primaryFrame: 0,
      secondaryFrame: 0,
      hitstopRemainingMs: 0,
      hitstopTriggered: false,
      windTimeSec: 0,
    };

    if (staticMode) {
      if (animState === 'dead') {
        const d = SHINOBI_RIG_CLIPS.dead;
        setPose(sampleRigPose(d, d.length, d.length, { dualRate }));
      } else {
        setPose({ ...NEUTRAL_RIG_POSE, totalFrames: clip.length });
      }
      return;
    }

    if (paused && typeof manualFrame === 'number') {
      setPose(sampleRigPose(clip, manualFrame, manualFrame, { dualRate }));
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    const effectiveHitstopMs = hitstopMs ?? clip.defaultHitstopMs ?? 0;

    const tick = (now: number) => {
      const rawDtMs = Math.min(50, Math.max(0, now - lastTs));
      lastTs = now;
      const dtMs = rawDtMs * playbackRate;

      const state = clockRef.current;
      state.windTimeSec += rawDtMs / 1000;

      // Hitstop controller: primary freezes (0.0), secondary continues at 0.3 [USULAN 4.4]
      let isHitstop = false;
      if (state.hitstopRemainingMs > 0) {
        isHitstop = true;
        state.hitstopRemainingMs = Math.max(0, state.hitstopRemainingMs - rawDtMs);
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

      setPose(
        sampleRigPose(clip, state.primaryFrame, state.secondaryFrame, {
          dualRate,
          isHitstop,
          windTimeSec: state.windTimeSec,
        })
      );

      // Keep running for loops or until non-loop finishes settling
      if (clip.loop || state.primaryFrame < clip.length || state.secondaryFrame < clip.length || state.hitstopRemainingMs > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animState, clip, dualRate, hitstopMs, playbackRate, paused, manualFrame, replayKey, staticMode]);

  return pose;
}
