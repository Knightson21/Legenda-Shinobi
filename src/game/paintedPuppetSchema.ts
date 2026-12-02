import type { ModularSlotId } from './modularEquipmentSystem';
import type { PuppetAtlasId, PuppetPartKey } from './puppetAtlasEngine';
import type { RigAnimState, RigPose } from '../components/sprites/shinobiRigEngine';
import {
  RAGDOLL_JOINT_LIMITS,
  RAGDOLL_SILHOUETTE_PROFILES,
  type RagdollJointLimits,
  type RagdollSilhouetteProfile,
} from './ragdoll2dEngine';

/**
 * ============================================================================
 * PAINTED PUPPET 3/4 HYBRID RIG SCHEMA (Spine 4.2-Inspired Industry Standard)
 * ============================================================================
 * Research-backed 2.5D Three-Quarter (3/4) Skeletal Data Specification linking
 * painted 2D anime sprite parts (head, torso, limbs, flowing cloth, modular
 * equipment sockets) to a 22-bone Forward Kinematics (FK) tree evaluated at
 * 60 FPS with:
 * - 3/4 Centerline Shift & Asymmetric Shoulder/Hip Placement
 * - Near vs Far Perspective Depth Scaling & Atmospheric Darkening
 * - Rotation-Driven Limb Foreshortening with Volume Conservation
 * - Spine 4.2 Physics Constraints (Spring-Damper Cloth & Hair Inertia)
 * - Strict Back-to-Front 3/4 Slot Draw Order & Rumah 10-Slot Modular Bindings
 */

export type BoneDepthSide = 'far' | 'center' | 'near';
export type BoneInheritMode = 'normal' | 'onlyTranslation' | 'noRotationOrReflection' | 'noScale';
export type SlotBlendMode = 'normal' | 'additive' | 'multiply' | 'screen';

export interface PuppetSkeletonMeta {
  schemaVersion: '2.0.0-ragdoll30-semi3d';
  archetype: PuppetAtlasId;
  viewAngle: 'three_quarter_right';
  fps: 30;
  canvas: {
    width: number;
    height: number;
    floorY: number;
  };
  headToBodyRatio: number;
  centerlineShiftX: number;
  atlasLayout: {
    cols: number;
    rows: number;
    cellInsetPx: number;
  };
}

export interface Perspective34Config {
  /** Nominal body yaw angle in degrees (32° = classic 3/4 anime action stance) */
  yawDeg: number;
  /** Horizontal centerline offset (+X toward facing direction) for sternum/pelvis */
  centerlineShiftX: number;
  /** Horizontal foreshortening scale on torso chest (cos(yaw) ≈ 0.84..0.87) */
  torsoHorizontalScale: number;
  /** Subtle ribcage shear/twist angle (degrees) aligning chest planes to 3/4 view */
  torsoSkewXDeg: number;
  /** Perspective depth compression multiplier for far/background limbs (0.85..0.90) */
  farSideDepthScale: number;
  /** Foreground presence scale for near limbs (1.02..1.06) */
  nearSideDepthScale: number;
  /** Atmospheric shadow multiplier on far limbs (0.80..0.88) */
  farSideBrightness: number;
  /** Strength of rotation-driven limb foreshortening (0..0.38) */
  foreshorteningIntensity: number;
  /** Asymmetric 3/4 shoulder socket offsets in torso-local space */
  shoulderAsymmetry: {
    farOffsetX: number;
    farOffsetY: number;
    nearOffsetX: number;
    nearOffsetY: number;
  };
  /** Asymmetric 3/4 hip socket offsets in hip-local space */
  hipAsymmetry: {
    farOffsetX: number;
    farOffsetY: number;
    nearOffsetX: number;
    nearOffsetY: number;
  };
}

export interface PuppetFkBoneDef {
  name: string;
  parent: string | null;
  x: number;
  y: number;
  length: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  shearX: number;
  shearY: number;
  inherit: BoneInheritMode;
  depthSide: BoneDepthSide;
  perspectiveScale: number;
  /** Optional joint bleed cap radius (px) to eliminate tears at extreme angles */
  jointCapRadius?: number;
}

export interface PuppetSlotDef {
  name: string;
  bone: string;
  drawOrder: number;
  depthLayer:
    | 'aura_back'
    | 'back_cloth'
    | 'far_limb'
    | 'torso_core'
    | 'waist_layer'
    | 'head_34'
    | 'near_limb'
    | 'weapon_vfx';
  color: string;
  brightness: number;
  blend: SlotBlendMode;
  attachment: string;
  modularSlotId?: ModularSlotId;
}

export interface PuppetSkinAttachmentDef {
  type: 'painted_region' | 'living_head_34' | 'modular_socket';
  partKey?: PuppetPartKey;
  pivotX: number;
  pivotY: number;
  widthScale: number;
  bleedTopPx: number;
  bleedBottomPx: number;
  anchorOffsetX: number;
  anchorOffsetY: number;
  supportsLiveDye: boolean;
  /** True when part rotates dynamically with bone polar angle - 90° */
  alignToBoneAxis?: boolean;
}

export interface PuppetPhysicsConstraintDef {
  name: string;
  bone: string;
  order: number;
  mass: number;
  inertia: number;
  damping: number;
  gravityScale: number;
  windInfluence: number;
  maxAngleDeg: number;
}

export interface PuppetForeshorteningConstraintDef {
  name: string;
  bone: string;
  depthSide: 'far' | 'near';
  /** Angle in degrees where limb points most directly toward/away from camera */
  cameraAxisDeg: number;
  /** Maximum length compression ratio (e.g. 0.16 = up to 16% shorter) */
  maxLengthCompression: number;
  /** Volume-conservation width expansion factor when compressed */
  volumeWidthGain: number;
}

export interface PuppetTransformConstraintDef {
  name: string;
  sourceBone: string;
  targetBone: string;
  rotateMix: number;
  translateMix: number;
  scaleMix: number;
  shearMix: number;
}

export interface PuppetAnimationEventDef {
  timeSec: number;
  name: 'hit' | 'vfx_slash' | 'wind_impulse' | 'footstep';
  payload?: string;
}

export interface PuppetAnimationKeyframe {
  timeSec: number;
  rotation?: number;
  x?: number;
  y?: number;
  scaleX?: number;
  scaleY?: number;
  curve?: 'linear' | 'stepped' | [number, number, number, number];
}

export interface PuppetAnimationClipJson {
  fps: 30;
  loop: boolean;
  durationSec: number;
  bones: Record<string, PuppetAnimationKeyframe[]>;
  drawOrderSwaps?: Array<{ timeSec: number; slot: string; offset: number }>;
  events: PuppetAnimationEventDef[];
}

export interface PaintedPuppetRigJson {
  skeleton: PuppetSkeletonMeta;
  ragdoll: {
    jointLimits: RagdollJointLimits;
    silhouette: RagdollSilhouetteProfile;
  };
  perspective34: Perspective34Config;
  bones: PuppetFkBoneDef[];
  slots: PuppetSlotDef[];
  skins: Record<string, Record<string, PuppetSkinAttachmentDef>>;
  constraints: {
    physics: PuppetPhysicsConstraintDef[];
    foreshortening: PuppetForeshorteningConstraintDef[];
    transform: PuppetTransformConstraintDef[];
  };
  animations: Partial<Record<RigAnimState, PuppetAnimationClipJson>>;
}

export interface PuppetSchemaValidationResult {
  valid: boolean;
  boneCount: number;
  slotCount: number;
  constraintCount: number;
  animationCount: number;
  issues: string[];
}

export interface Evaluated34PerspectiveRuntime {
  torsoScaleX: number;
  torsoSkewXDeg: number;
  torsoShiftX: number;
  farDepthScale: number;
  nearDepthScale: number;
  farBrightnessFilter: string;
  farShoulderNudgeX: number;
  nearShoulderNudgeX: number;
  farArmForeshortening: { lengthScale: number; widthScale: number };
  nearArmForeshortening: { lengthScale: number; widthScale: number };
  farLegForeshortening: { lengthScale: number; widthScale: number };
  nearLegForeshortening: { lengthScale: number; widthScale: number };
  headShiftX: number;
}

// ============================================================================
// ARCHETYPE BUILDER (Spine 4.2-Compliant 22-Bone 3/4 FK Rig Definitions)
// ============================================================================

const PERSPECTIVE_34_BY_ARCHETYPE: Record<PuppetAtlasId, Perspective34Config> = {
  male_shinobi: {
    yawDeg: 28,
    centerlineShiftX: 1.0,
    torsoHorizontalScale: 0.96,
    torsoSkewXDeg: 0,
    farSideDepthScale: 0.92,
    nearSideDepthScale: 1.02,
    farSideBrightness: 0.86,
    foreshorteningIntensity: 0.06,
    shoulderAsymmetry: {
      farOffsetX: -11,
      farOffsetY: -40,
      nearOffsetX: 11,
      nearOffsetY: -40,
    },
    hipAsymmetry: {
      farOffsetX: -6,
      farOffsetY: 1,
      nearOffsetX: 7,
      nearOffsetY: 0,
    },
  },
  female_kunoichi: {
    yawDeg: 28,
    centerlineShiftX: 1.0,
    torsoHorizontalScale: 0.95,
    torsoSkewXDeg: 0,
    farSideDepthScale: 0.92,
    nearSideDepthScale: 1.02,
    farSideBrightness: 0.87,
    foreshorteningIntensity: 0.06,
    shoulderAsymmetry: {
      farOffsetX: -9,
      farOffsetY: -39,
      nearOffsetX: 9,
      nearOffsetY: -39,
    },
    hipAsymmetry: {
      farOffsetX: -6,
      farOffsetY: 1,
      nearOffsetX: 7,
      nearOffsetY: 0,
    },
  },
  enemy_shinobi: {
    yawDeg: 28,
    centerlineShiftX: 1.0,
    torsoHorizontalScale: 0.96,
    torsoSkewXDeg: 0,
    farSideDepthScale: 0.92,
    nearSideDepthScale: 1.02,
    farSideBrightness: 0.85,
    foreshorteningIntensity: 0.06,
    shoulderAsymmetry: {
      farOffsetX: -11,
      farOffsetY: -40,
      nearOffsetX: 11,
      nearOffsetY: -40,
    },
    hipAsymmetry: {
      farOffsetX: -6,
      farOffsetY: 1,
      nearOffsetX: 7,
      nearOffsetY: 0,
    },
  },
  enemy_kunoichi: {
    yawDeg: 28,
    centerlineShiftX: 1.0,
    torsoHorizontalScale: 0.95,
    torsoSkewXDeg: 0,
    farSideDepthScale: 0.92,
    nearSideDepthScale: 1.02,
    farSideBrightness: 0.86,
    foreshorteningIntensity: 0.06,
    shoulderAsymmetry: {
      farOffsetX: -9,
      farOffsetY: -39,
      nearOffsetX: 9,
      nearOffsetY: -39,
    },
    hipAsymmetry: {
      farOffsetX: -6,
      farOffsetY: 1,
      nearOffsetX: 7,
      nearOffsetY: 0,
    },
  },
};

function buildStandardBones(
  archetype: PuppetAtlasId,
  p34: Perspective34Config
): PuppetFkBoneDef[] {
  const isFemale = archetype === 'female_kunoichi' || archetype === 'enemy_kunoichi';
  const farS = p34.farSideDepthScale;
  const nearS = p34.nearSideDepthScale;

  return [
    {
      name: 'root',
      parent: null,
      x: 104,
      y: 224,
      length: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    {
      name: 'hip',
      parent: 'root',
      x: (isFemale ? -4 : -5) + p34.centerlineShiftX * 0.4,
      y: isFemale ? -103 : -99,
      length: 12,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    {
      name: 'spine_lower',
      parent: 'hip',
      x: 2,
      y: -10,
      length: 28,
      rotation: 0,
      scaleX: p34.torsoHorizontalScale,
      scaleY: 1,
      shearX: p34.torsoSkewXDeg * 0.45,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    {
      name: 'spine_upper',
      parent: 'spine_lower',
      x: p34.centerlineShiftX * 0.6,
      y: -28,
      length: 30,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: p34.torsoSkewXDeg * 0.55,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    {
      name: 'neck',
      parent: 'spine_upper',
      x: isFemale ? 4 : 6,
      y: isFemale ? -29 : -31,
      length: 11,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    {
      name: 'head_34',
      parent: 'neck',
      x: 2,
      y: -10,
      length: 31,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    {
      name: 'hair_back',
      parent: 'head_34',
      x: -14,
      y: -14,
      length: 62,
      rotation: 12,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: 0.96,
    },
    {
      name: 'coat_tail',
      parent: 'hip',
      x: -4,
      y: 2,
      length: 76,
      rotation: 4,
      scaleX: p34.torsoHorizontalScale,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: 0.94,
    },
    {
      name: 'waist_drape',
      parent: 'hip',
      x: p34.centerlineShiftX * 0.35,
      y: -2,
      length: 34,
      rotation: 0,
      scaleX: p34.torsoHorizontalScale,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'center',
      perspectiveScale: 1,
    },
    // ---- FAR (BACKGROUND) ARM CHAIN ----
    {
      name: 'shoulder_far',
      parent: 'spine_upper',
      x: p34.shoulderAsymmetry.farOffsetX,
      y: p34.shoulderAsymmetry.farOffsetY + 28,
      length: 8,
      rotation: 0,
      scaleX: farS,
      scaleY: farS,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: farS,
      jointCapRadius: isFemale ? 5.0 : 6.2,
    },
    {
      name: 'arm_upper_far',
      parent: 'shoulder_far',
      x: 0,
      y: 0,
      length: isFemale ? 33 : 36,
      rotation: 24,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: farS,
      jointCapRadius: isFemale ? 4.8 : 5.8,
    },
    {
      name: 'arm_lower_far',
      parent: 'arm_upper_far',
      x: -14,
      y: 30,
      length: isFemale ? 29 : 31,
      rotation: -14,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: farS,
      jointCapRadius: isFemale ? 4.2 : 5.2,
    },
    {
      name: 'hand_far',
      parent: 'arm_lower_far',
      x: -7,
      y: 27,
      length: 10,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: farS,
    },
    // ---- FAR (BACKGROUND) LEG CHAIN ----
    {
      name: 'thigh_far',
      parent: 'hip',
      x: p34.hipAsymmetry.farOffsetX,
      y: p34.hipAsymmetry.farOffsetY,
      length: 51,
      rotation: 16,
      scaleX: farS,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: farS,
      jointCapRadius: isFemale ? 5.8 : 7.2,
    },
    {
      name: 'shin_far',
      parent: 'thigh_far',
      x: -14,
      y: 50,
      length: 52,
      rotation: 8,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'far',
      perspectiveScale: farS,
      jointCapRadius: isFemale ? 5.0 : 6.2,
    },
    // ---- NEAR (FOREGROUND) LEG CHAIN ----
    {
      name: 'thigh_near',
      parent: 'hip',
      x: p34.hipAsymmetry.nearOffsetX,
      y: p34.hipAsymmetry.nearOffsetY,
      length: 53,
      rotation: -24,
      scaleX: nearS,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: nearS,
      jointCapRadius: isFemale ? 6.2 : 7.8,
    },
    {
      name: 'shin_near',
      parent: 'thigh_near',
      x: 26,
      y: 48,
      length: 53,
      rotation: -10,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: nearS,
      jointCapRadius: isFemale ? 5.4 : 6.6,
    },
    // ---- NEAR (FOREGROUND) ARM & WEAPON SOCKET CHAIN ----
    {
      name: 'shoulder_near',
      parent: 'spine_upper',
      x: p34.shoulderAsymmetry.nearOffsetX,
      y: p34.shoulderAsymmetry.nearOffsetY + 28,
      length: 8,
      rotation: 0,
      scaleX: nearS,
      scaleY: nearS,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: nearS,
      jointCapRadius: isFemale ? 5.4 : 6.8,
    },
    {
      name: 'arm_upper_near',
      parent: 'shoulder_near',
      x: 0,
      y: 0,
      length: isFemale ? 35 : 38,
      rotation: -28,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: nearS,
      jointCapRadius: isFemale ? 5.2 : 6.4,
    },
    {
      name: 'arm_lower_near',
      parent: 'arm_upper_near',
      x: 18,
      y: 33,
      length: isFemale ? 30 : 33,
      rotation: -24,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: nearS,
      jointCapRadius: isFemale ? 4.5 : 5.6,
    },
    {
      name: 'hand_near',
      parent: 'arm_lower_near',
      x: 14,
      y: 29,
      length: 10,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: nearS,
    },
    {
      name: 'weapon_socket',
      parent: 'hand_near',
      x: 0,
      y: 0,
      length: 62,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      shearX: 0,
      shearY: 0,
      inherit: 'normal',
      depthSide: 'near',
      perspectiveScale: 1,
    },
  ];
}

function buildStandardSlots(p34: Perspective34Config): PuppetSlotDef[] {
  const farBright = p34.farSideBrightness;
  return [
    {
      name: 'slot_cosmetic_aura',
      bone: 'root',
      drawOrder: 0,
      depthLayer: 'aura_back',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'additive',
      attachment: 'cosmetic_aura_socket',
      modularSlotId: 'aura',
    },
    {
      name: 'slot_back_gear',
      bone: 'spine_upper',
      drawOrder: 1,
      depthLayer: 'back_cloth',
      color: 'FFFFFFFF',
      brightness: 0.96,
      blend: 'normal',
      attachment: 'back_gear_socket',
      modularSlotId: 'punggung',
    },
    {
      name: 'slot_coat_tail',
      bone: 'coat_tail',
      drawOrder: 2,
      depthLayer: 'back_cloth',
      color: 'FFFFFFFF',
      brightness: 0.94,
      blend: 'normal',
      attachment: 'painted_coat_tail',
      modularSlotId: 'dada',
    },
    {
      name: 'slot_thigh_far',
      bone: 'thigh_far',
      drawOrder: 3,
      depthLayer: 'far_limb',
      color: 'DDE2ECFF',
      brightness: farBright,
      blend: 'normal',
      attachment: 'painted_thigh_far',
      modularSlotId: 'kaki',
    },
    {
      name: 'slot_shin_far',
      bone: 'shin_far',
      drawOrder: 4,
      depthLayer: 'far_limb',
      color: 'DDE2ECFF',
      brightness: farBright,
      blend: 'normal',
      attachment: 'painted_shin_far',
      modularSlotId: 'kaki',
    },
    {
      name: 'slot_arm_upper_far',
      bone: 'arm_upper_far',
      drawOrder: 5,
      depthLayer: 'far_limb',
      color: 'E0E5EEFF',
      brightness: farBright + 0.02,
      blend: 'normal',
      attachment: 'painted_upper_arm_far',
      modularSlotId: 'lengan',
    },
    {
      name: 'slot_pauldron_far',
      bone: 'shoulder_far',
      drawOrder: 6,
      depthLayer: 'far_limb',
      color: 'E0E5EEFF',
      brightness: farBright + 0.02,
      blend: 'normal',
      attachment: 'painted_pauldron_far',
      modularSlotId: 'bahu',
    },
    {
      name: 'slot_arm_lower_far',
      bone: 'arm_lower_far',
      drawOrder: 7,
      depthLayer: 'far_limb',
      color: 'E0E5EEFF',
      brightness: farBright + 0.02,
      blend: 'normal',
      attachment: 'painted_forearm_far',
      modularSlotId: 'lengan',
    },
    {
      name: 'slot_torso_34',
      bone: 'spine_upper',
      drawOrder: 8,
      depthLayer: 'torso_core',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_torso_34',
      modularSlotId: 'dada',
    },
    {
      name: 'slot_waist_drape',
      bone: 'waist_drape',
      drawOrder: 9,
      depthLayer: 'waist_layer',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_waist_drape',
      modularSlotId: 'pinggang',
    },
    {
      name: 'slot_hair_back',
      bone: 'hair_back',
      drawOrder: 10,
      depthLayer: 'head_34',
      color: 'FFFFFFFF',
      brightness: 0.96,
      blend: 'normal',
      attachment: 'painted_hair_back',
      modularSlotId: 'kepala',
    },
    {
      name: 'slot_head_face_34',
      bone: 'head_34',
      drawOrder: 11,
      depthLayer: 'head_34',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'living_anime_head_34',
      modularSlotId: 'wajah',
    },
    {
      name: 'slot_thigh_near',
      bone: 'thigh_near',
      drawOrder: 12,
      depthLayer: 'near_limb',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_thigh_near',
      modularSlotId: 'kaki',
    },
    {
      name: 'slot_shin_near',
      bone: 'shin_near',
      drawOrder: 13,
      depthLayer: 'near_limb',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_shin_near',
      modularSlotId: 'kaki',
    },
    {
      name: 'slot_arm_upper_near',
      bone: 'arm_upper_near',
      drawOrder: 14,
      depthLayer: 'near_limb',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_upper_arm_near',
      modularSlotId: 'lengan',
    },
    {
      name: 'slot_pauldron_near',
      bone: 'shoulder_near',
      drawOrder: 15,
      depthLayer: 'near_limb',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_pauldron_near',
      modularSlotId: 'bahu',
    },
    {
      name: 'slot_arm_lower_near',
      bone: 'arm_lower_near',
      drawOrder: 16,
      depthLayer: 'near_limb',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'painted_forearm_near',
      modularSlotId: 'lengan',
    },
    {
      name: 'slot_weapon_lead',
      bone: 'weapon_socket',
      drawOrder: 17,
      depthLayer: 'weapon_vfx',
      color: 'FFFFFFFF',
      brightness: 1,
      blend: 'normal',
      attachment: 'modular_weapon_socket',
      modularSlotId: 'senjata',
    },
  ];
}

function buildArchetypeSkin(archetype: PuppetAtlasId): Record<string, PuppetSkinAttachmentDef> {
  const isFemale = archetype === 'female_kunoichi' || archetype === 'enemy_kunoichi';
  const isKimonoSleeve = archetype === 'female_kunoichi';

  return {
    slot_cosmetic_aura: {
      type: 'modular_socket',
      pivotX: 0.5,
      pivotY: 0.9,
      widthScale: 1,
      bleedTopPx: 0,
      bleedBottomPx: 0,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
    },
    slot_back_gear: {
      type: 'modular_socket',
      pivotX: 0.5,
      pivotY: 0.15,
      widthScale: 1,
      bleedTopPx: 0,
      bleedBottomPx: 0,
      anchorOffsetX: -4,
      anchorOffsetY: -36,
      supportsLiveDye: true,
    },
    slot_coat_tail: {
      type: 'painted_region',
      partKey: 'coatTail',
      pivotX: 0.54,
      pivotY: 0.06,
      widthScale: isFemale ? 1.0 : 1.02,
      bleedTopPx: 6,
      bleedBottomPx: 2,
      anchorOffsetX: -2,
      anchorOffsetY: 0,
      supportsLiveDye: true,
    },
    slot_thigh_far: {
      type: 'painted_region',
      partKey: 'thigh',
      pivotX: 0.5,
      pivotY: 0.08,
      widthScale: isFemale ? 0.94 : 1.0,
      bleedTopPx: 5,
      bleedBottomPx: 6,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_shin_far: {
      type: 'painted_region',
      partKey: 'shinBoot',
      pivotX: 0.44,
      pivotY: 0.1,
      widthScale: isFemale ? 1.0 : 1.04,
      bleedTopPx: 6,
      bleedBottomPx: 3,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_arm_upper_far: {
      type: 'painted_region',
      partKey: 'upperArm',
      pivotX: 0.5,
      pivotY: 0.1,
      widthScale: isKimonoSleeve ? 1.18 : 0.98,
      bleedTopPx: 5,
      bleedBottomPx: 5,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_pauldron_far: {
      type: 'painted_region',
      partKey: 'pauldron',
      pivotX: 0.5,
      pivotY: 0.35,
      widthScale: 0.86,
      bleedTopPx: 2,
      bleedBottomPx: 2,
      anchorOffsetX: -2,
      anchorOffsetY: -6,
      supportsLiveDye: true,
    },
    slot_arm_lower_far: {
      type: 'painted_region',
      partKey: 'forearm',
      pivotX: 0.5,
      pivotY: 0.1,
      widthScale: isKimonoSleeve ? 1.32 : 0.96,
      bleedTopPx: 5,
      bleedBottomPx: 5,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_torso_34: {
      type: 'painted_region',
      partKey: 'torso',
      pivotX: 0.48,
      pivotY: 0.08,
      widthScale: 1.0,
      bleedTopPx: 6,
      bleedBottomPx: 6,
      anchorOffsetX: isFemale ? 2 : 3,
      anchorOffsetY: isFemale ? -6 : -5,
      supportsLiveDye: true,
    },
    slot_waist_drape: {
      type: 'painted_region',
      partKey: 'waistDrape',
      pivotX: 0.5,
      pivotY: 0.14,
      widthScale: 1.0,
      bleedTopPx: 5,
      bleedBottomPx: 2,
      anchorOffsetX: isFemale ? -2 : 2,
      anchorOffsetY: -3,
      supportsLiveDye: true,
    },
    slot_hair_back: {
      type: 'painted_region',
      partKey: 'backHair',
      pivotX: 0.65,
      pivotY: 0.1,
      widthScale: 1.0,
      bleedTopPx: 4,
      bleedBottomPx: 2,
      anchorOffsetX: isFemale ? -15 : -17,
      anchorOffsetY: -44,
      supportsLiveDye: true,
    },
    slot_head_face_34: {
      type: 'living_head_34',
      pivotX: 0.5,
      pivotY: 0.85,
      widthScale: 1.0,
      bleedTopPx: 0,
      bleedBottomPx: 0,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
    },
    slot_thigh_near: {
      type: 'painted_region',
      partKey: 'thigh',
      pivotX: 0.5,
      pivotY: 0.08,
      widthScale: isFemale ? 0.99 : 1.06,
      bleedTopPx: 5,
      bleedBottomPx: 6,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_shin_near: {
      type: 'painted_region',
      partKey: 'shinBoot',
      pivotX: 0.44,
      pivotY: 0.1,
      widthScale: isFemale ? 1.06 : 1.1,
      bleedTopPx: 6,
      bleedBottomPx: 3,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_arm_upper_near: {
      type: 'painted_region',
      partKey: 'upperArm',
      pivotX: 0.5,
      pivotY: 0.1,
      widthScale: isKimonoSleeve ? 1.26 : 1.05,
      bleedTopPx: 5,
      bleedBottomPx: 5,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_pauldron_near: {
      type: 'painted_region',
      partKey: 'pauldron',
      pivotX: 0.5,
      pivotY: 0.35,
      widthScale: 1.02,
      bleedTopPx: 2,
      bleedBottomPx: 2,
      anchorOffsetX: 2,
      anchorOffsetY: -7,
      supportsLiveDye: true,
    },
    slot_arm_lower_near: {
      type: 'painted_region',
      partKey: 'forearm',
      pivotX: 0.5,
      pivotY: 0.1,
      widthScale: isKimonoSleeve ? 1.4 : 1.04,
      bleedTopPx: 5,
      bleedBottomPx: 5,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
      alignToBoneAxis: true,
    },
    slot_weapon_lead: {
      type: 'modular_socket',
      partKey: 'weapon',
      pivotX: 0.5,
      pivotY: 0.85,
      widthScale: 1.0,
      bleedTopPx: 0,
      bleedBottomPx: 0,
      anchorOffsetX: 0,
      anchorOffsetY: 0,
      supportsLiveDye: true,
    },
  };
}

function buildStandardConstraints(
  p34: Perspective34Config
): PaintedPuppetRigJson['constraints'] {
  const maxComp = Number((p34.foreshorteningIntensity * 0.72).toFixed(3));
  return {
    physics: [
      {
        name: 'phys_coat_tail',
        bone: 'coat_tail',
        order: 0,
        mass: 1.15,
        inertia: 0.72,
        damping: 0.34,
        gravityScale: 0.9,
        windInfluence: 0.85,
        maxAngleDeg: 38,
      },
      {
        name: 'phys_hair_back',
        bone: 'hair_back',
        order: 1,
        mass: 0.65,
        inertia: 0.82,
        damping: 0.28,
        gravityScale: 0.78,
        windInfluence: 1.05,
        maxAngleDeg: 44,
      },
      {
        name: 'phys_waist_drape',
        bone: 'waist_drape',
        order: 2,
        mass: 0.9,
        inertia: 0.55,
        damping: 0.42,
        gravityScale: 0.95,
        windInfluence: 0.52,
        maxAngleDeg: 24,
      },
    ],
    foreshortening: [
      {
        name: 'fs_arm_upper_near',
        bone: 'arm_upper_near',
        depthSide: 'near',
        cameraAxisDeg: 18,
        maxLengthCompression: maxComp,
        volumeWidthGain: 0.45,
      },
      {
        name: 'fs_arm_lower_near',
        bone: 'arm_lower_near',
        depthSide: 'near',
        cameraAxisDeg: 12,
        maxLengthCompression: maxComp,
        volumeWidthGain: 0.42,
      },
      {
        name: 'fs_arm_upper_far',
        bone: 'arm_upper_far',
        depthSide: 'far',
        cameraAxisDeg: -22,
        maxLengthCompression: Number((maxComp * 0.9).toFixed(3)),
        volumeWidthGain: 0.38,
      },
      {
        name: 'fs_thigh_near',
        bone: 'thigh_near',
        depthSide: 'near',
        cameraAxisDeg: -14,
        maxLengthCompression: Number((maxComp * 0.65).toFixed(3)),
        volumeWidthGain: 0.32,
      },
      {
        name: 'fs_thigh_far',
        bone: 'thigh_far',
        depthSide: 'far',
        cameraAxisDeg: 24,
        maxLengthCompression: Number((maxComp * 0.65).toFixed(3)),
        volumeWidthGain: 0.3,
      },
    ],
    transform: [
      {
        name: 'tr_shoulder_far_torso_twist',
        sourceBone: 'spine_upper',
        targetBone: 'shoulder_far',
        rotateMix: 0.35,
        translateMix: 0.22,
        scaleMix: 0,
        shearMix: 0.25,
      },
      {
        name: 'tr_shoulder_near_torso_twist',
        sourceBone: 'spine_upper',
        targetBone: 'shoulder_near',
        rotateMix: 0.25,
        translateMix: 0.18,
        scaleMix: 0,
        shearMix: 0.15,
      },
    ],
  };
}

function buildStandardAnimations(): PaintedPuppetRigJson['animations'] {
  return {
    stand: {
      fps: 30,
      loop: true,
      durationSec: 2.0,
      bones: {
        hip: [
          { timeSec: 0, y: 0, curve: [0.42, 0, 0.58, 1] },
          { timeSec: 1.0, y: -1.4, curve: [0.42, 0, 0.58, 1] },
          { timeSec: 2.0, y: 0 },
        ],
        spine_upper: [
          { timeSec: 0, rotation: 0 },
          { timeSec: 1.0, rotation: 1.2 },
          { timeSec: 2.0, rotation: 0 },
        ],
      },
      events: [],
    },
    idle: {
      fps: 30,
      loop: true,
      durationSec: 1.5,
      bones: {
        hip: [
          { timeSec: 0, y: 0, curve: [0.4, 0, 0.6, 1] },
          { timeSec: 0.75, y: 2.4, curve: [0.4, 0, 0.6, 1] },
          { timeSec: 1.5, y: 0 },
        ],
        arm_upper_near: [
          { timeSec: 0, rotation: -4 },
          { timeSec: 0.75, rotation: 3 },
          { timeSec: 1.5, rotation: -4 },
        ],
      },
      events: [],
    },
    walk: {
      fps: 30,
      loop: true,
      durationSec: 0.85,
      bones: {
        hip: [
          { timeSec: 0, y: 0 },
          { timeSec: 0.21, y: -2.8 },
          { timeSec: 0.42, y: 0.6 },
          { timeSec: 0.64, y: -2.8 },
          { timeSec: 0.85, y: 0 },
        ],
        thigh_near: [
          { timeSec: 0, rotation: -18 },
          { timeSec: 0.42, rotation: 18 },
          { timeSec: 0.85, rotation: -18 },
        ],
        thigh_far: [
          { timeSec: 0, rotation: 18 },
          { timeSec: 0.42, rotation: -18 },
          { timeSec: 0.85, rotation: 18 },
        ],
      },
      events: [
        { timeSec: 0.21, name: 'footstep', payload: 'near' },
        { timeSec: 0.64, name: 'footstep', payload: 'far' },
      ],
    },
    run: {
      fps: 30,
      loop: true,
      durationSec: 0.5,
      bones: {
        spine_upper: [
          { timeSec: 0, rotation: 14 },
          { timeSec: 0.25, rotation: 17 },
          { timeSec: 0.5, rotation: 14 },
        ],
        thigh_near: [
          { timeSec: 0, rotation: -38 },
          { timeSec: 0.25, rotation: 36 },
          { timeSec: 0.5, rotation: -38 },
        ],
        thigh_far: [
          { timeSec: 0, rotation: 36 },
          { timeSec: 0.25, rotation: -38 },
          { timeSec: 0.5, rotation: 36 },
        ],
      },
      events: [
        { timeSec: 0.12, name: 'footstep', payload: 'near' },
        { timeSec: 0.37, name: 'footstep', payload: 'far' },
        { timeSec: 0.12, name: 'wind_impulse', payload: 'dash' },
      ],
    },
    attack: {
      fps: 30,
      loop: false,
      durationSec: 0.62,
      bones: {
        spine_upper: [
          { timeSec: 0, rotation: -12, curve: [0.2, 0.8, 0.3, 1] },
          { timeSec: 0.18, rotation: -18, curve: 'stepped' },
          { timeSec: 0.3, rotation: 22, curve: [0.15, 0.9, 0.25, 1] },
          { timeSec: 0.62, rotation: 2 },
        ],
        arm_upper_near: [
          { timeSec: 0, rotation: -45 },
          { timeSec: 0.18, rotation: -108 },
          { timeSec: 0.3, rotation: 48 },
          { timeSec: 0.62, rotation: -6 },
        ],
        weapon_socket: [
          { timeSec: 0, rotation: -20 },
          { timeSec: 0.18, rotation: -52 },
          { timeSec: 0.3, rotation: 64 },
          { timeSec: 0.62, rotation: 0 },
        ],
      },
      drawOrderSwaps: [
        { timeSec: 0.14, slot: 'slot_weapon_lead', offset: 1 },
        { timeSec: 0.48, slot: 'slot_weapon_lead', offset: 0 },
      ],
      events: [
        { timeSec: 0.26, name: 'vfx_slash', payload: 'arc_primary' },
        { timeSec: 0.3, name: 'hit', payload: 'impact_heavy' },
      ],
    },
    cast: {
      fps: 30,
      loop: false,
      durationSec: 0.8,
      bones: {
        spine_upper: [
          { timeSec: 0, rotation: -6 },
          { timeSec: 0.35, rotation: 10 },
          { timeSec: 0.8, rotation: 0 },
        ],
        arm_upper_near: [
          { timeSec: 0, rotation: -25 },
          { timeSec: 0.35, rotation: -78 },
          { timeSec: 0.8, rotation: -12 },
        ],
      },
      events: [{ timeSec: 0.35, name: 'vfx_slash', payload: 'chakra_release' }],
    },
    hit: {
      fps: 30,
      loop: false,
      durationSec: 0.38,
      bones: {
        hip: [
          { timeSec: 0, x: 0 },
          { timeSec: 0.1, x: -12 },
          { timeSec: 0.38, x: 0 },
        ],
        spine_upper: [
          { timeSec: 0, rotation: 0 },
          { timeSec: 0.1, rotation: -18 },
          { timeSec: 0.38, rotation: 0 },
        ],
      },
      events: [{ timeSec: 0.04, name: 'hit', payload: 'recoil' }],
    },
    dodge: {
      fps: 30,
      loop: false,
      durationSec: 0.42,
      bones: {
        hip: [
          { timeSec: 0, x: 0, y: 0 },
          { timeSec: 0.16, x: -18, y: 8 },
          { timeSec: 0.42, x: 0, y: 0 },
        ],
      },
      events: [{ timeSec: 0.08, name: 'wind_impulse', payload: 'evade' }],
    },
    win: {
      fps: 30,
      loop: true,
      durationSec: 1.6,
      bones: {
        spine_upper: [
          { timeSec: 0, rotation: -4 },
          { timeSec: 0.8, rotation: -7 },
          { timeSec: 1.6, rotation: -4 },
        ],
      },
      events: [],
    },
    dead: {
      fps: 30,
      loop: false,
      durationSec: 0.7,
      bones: {
        hip: [
          { timeSec: 0, y: 0 },
          { timeSec: 0.7, y: 38 },
        ],
        spine_upper: [
          { timeSec: 0, rotation: 0 },
          { timeSec: 0.7, rotation: -46 },
        ],
      },
      events: [],
    },
  };
}

const SCHEMA_CACHE = new Map<PuppetAtlasId, PaintedPuppetRigJson>();

export function getPaintedPuppetRigSchema(archetype: PuppetAtlasId): PaintedPuppetRigJson {
  const cached = SCHEMA_CACHE.get(archetype);
  if (cached) return cached;

  const p34 = PERSPECTIVE_34_BY_ARCHETYPE[archetype];
  const isFemale = archetype === 'female_kunoichi' || archetype === 'enemy_kunoichi';
  const schema: PaintedPuppetRigJson = {
    skeleton: {
      schemaVersion: '2.0.0-ragdoll30-semi3d',
      archetype,
      viewAngle: 'three_quarter_right',
      fps: 30,
      canvas: { width: 210, height: 245, floorY: 224 },
      headToBodyRatio: 5.7,
      centerlineShiftX: p34.centerlineShiftX,
      atlasLayout: {
        cols: 4,
        rows: 2,
        cellInsetPx: 6,
      },
    },
    ragdoll: {
      jointLimits: RAGDOLL_JOINT_LIMITS,
      silhouette: RAGDOLL_SILHOUETTE_PROFILES[isFemale ? 'wanita' : 'pria'],
    },
    perspective34: p34,
    bones: buildStandardBones(archetype, p34),
    slots: buildStandardSlots(p34),
    skins: {
      [archetype]: buildArchetypeSkin(archetype),
    },
    constraints: buildStandardConstraints(p34),
    animations: buildStandardAnimations(),
  };

  SCHEMA_CACHE.set(archetype, schema);
  return schema;
}

// ============================================================================
// RUNTIME 3/4 PERSPECTIVE & ANTI-STRETCH RIGID EVALUATOR (30 FPS)
// ============================================================================

function computeForeshorteningForAngle(
  angleDeg: number,
  cameraAxisDeg: number,
  maxCompression: number,
  volumeWidthGain: number
): { lengthScale: number; widthScale: number } {
  // Subtle rigid-body depth cue (capped within ±3% to prevent monster stretching/squashing)
  const deltaRad = ((angleDeg - cameraAxisDeg) * Math.PI) / 180;
  const align = Math.max(0, Math.cos(deltaRad));
  const compression = Math.min(0.03, align * align * maxCompression);
  const lengthScale = Math.max(0.97, Math.min(1.03, 1 - compression));
  const widthScale = Math.max(0.97, Math.min(1.03, 1 + compression * volumeWidthGain));
  return {
    lengthScale: Number(lengthScale.toFixed(3)),
    widthScale: Number(widthScale.toFixed(3)),
  };
}

/**
 * Evaluates live 30 FPS upright 3/4 perspective transforms from the Ragdoll-first schema
 * with ZERO spinal skew and strict rigid-body anti-stretch tolerances.
 */
export function evaluate34PerspectiveRuntime(
  schema: PaintedPuppetRigJson,
  pose: RigPose
): Evaluated34PerspectiveRuntime {
  const p34 = schema.perspective34;
  const intensity = Math.min(0.08, p34.foreshorteningIntensity);
  const maxArmComp = intensity * 0.5;
  const maxLegComp = intensity * 0.35;

  // ZERO spinal skew (prevents scoliosis / hunched appearance!)
  const dynamicSkew = 0;
  const dynamicTorsoScaleX = Number(
    Math.max(0.92, Math.min(1.0, p34.torsoHorizontalScale)).toFixed(3)
  );

  // Subtle clean shoulder socket seating without distorting torso width
  const farShoulderNudgeX = 1.5;
  const nearShoulderNudgeX = -0.5;

  return {
    torsoScaleX: dynamicTorsoScaleX,
    torsoSkewXDeg: dynamicSkew,
    torsoShiftX: p34.centerlineShiftX,
    farDepthScale: p34.farSideDepthScale,
    nearDepthScale: p34.nearSideDepthScale,
    farBrightnessFilter: `brightness(${p34.farSideBrightness}) saturate(0.94)`,
    farShoulderNudgeX,
    nearShoulderNudgeX,
    farArmForeshortening: computeForeshorteningForAngle(
      pose.nearUpperArmRot,
      -22,
      maxArmComp * 0.85,
      0.25
    ),
    nearArmForeshortening: computeForeshorteningForAngle(
      pose.farUpperArmRot,
      18,
      maxArmComp,
      0.28
    ),
    farLegForeshortening: computeForeshorteningForAngle(
      pose.farLegRot,
      24,
      maxLegComp,
      0.22
    ),
    nearLegForeshortening: computeForeshorteningForAngle(
      pose.nearLegRot,
      -14,
      maxLegComp,
      0.24
    ),
    headShiftX: Number((p34.centerlineShiftX * 0.3).toFixed(2)),
  };
}

// ============================================================================
// SCHEMA VALIDATOR & JSON SERIALIZER (For Rumah Studio Rig JSON Inspector)
// ============================================================================

export function validatePaintedPuppetRigJson(
  schema: PaintedPuppetRigJson
): PuppetSchemaValidationResult {
  const issues: string[] = [];
  const boneSet = new Set<string>();

  for (const b of schema.bones) {
    if (boneSet.has(b.name)) {
      issues.push(`Duplikat tulang: ${b.name}`);
    }
    boneSet.add(b.name);
  }
  for (const b of schema.bones) {
    if (b.parent !== null && !boneSet.has(b.parent)) {
      issues.push(`Parent tidak ditemukan untuk ${b.name}: ${b.parent}`);
    }
  }

  const slotSet = new Set<string>();
  for (const s of schema.slots) {
    slotSet.add(s.name);
    if (!boneSet.has(s.bone)) {
      issues.push(`Slot ${s.name} menunjuk tulang tidak dikenal: ${s.bone}`);
    }
  }

  const skinMap = schema.skins[schema.skeleton.archetype];
  if (!skinMap) {
    issues.push(`Skin default untuk ${schema.skeleton.archetype} tidak ditemukan.`);
  } else {
    for (const s of schema.slots) {
      if (!skinMap[s.name]) {
        issues.push(`Skin tidak memiliki attachment untuk slot ${s.name}`);
      }
    }
  }

  for (const ph of schema.constraints.physics) {
    if (!boneSet.has(ph.bone)) issues.push(`Physics target hilang: ${ph.bone}`);
  }
  for (const fs of schema.constraints.foreshortening) {
    if (!boneSet.has(fs.bone)) issues.push(`Foreshortening target hilang: ${fs.bone}`);
  }
  for (const tr of schema.constraints.transform) {
    if (!boneSet.has(tr.sourceBone) || !boneSet.has(tr.targetBone)) {
      issues.push(`Transform constraint tidak valid: ${tr.name}`);
    }
  }

  const constraintCount =
    schema.constraints.physics.length +
    schema.constraints.foreshortening.length +
    schema.constraints.transform.length;

  return {
    valid: issues.length === 0,
    boneCount: schema.bones.length,
    slotCount: schema.slots.length,
    constraintCount,
    animationCount: Object.keys(schema.animations).length,
    issues,
  };
}

export function serializePaintedPuppetRigJson(schema: PaintedPuppetRigJson): string {
  return JSON.stringify(schema, null, 2);
}
