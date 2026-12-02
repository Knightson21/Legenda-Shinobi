import type { Gender } from './types';
import type { PivotMap, RigAnimState, RigPose } from '../components/sprites/shinobiRigEngine';

/**
 * ============================================================================
 * 2D RIGID-BODY RAGDOLL ENGINE (UNIFIED 5.7-HEAD ATHLETIC SLIM UPRIGHT BASE)
 * ============================================================================
 * Establishes a strictly upright, anatomically proportioned 5.5–6 head (5.7H)
 * 2D ragdoll foundation shared by BOTH Male and Female characters:
 * - Zero scoliosis / spine hunch: plumb vertical alignment (pelvis -> lumbar -> chest -> neck)
 * - Zero monster stretching: rigid segment lengths preserved across all 30 FPS poses
 * - Anatomical revolute joint angle limits (elbows, knees, spine, neck)
 * - Distinct athletic-slim Male V-taper vs Feminine bust & hip contour sculpting
 */

export type PuppetRenderMode = 'ragdoll' | 'hybrid' | 'anime';

export interface HybridPartMask {
  head: boolean;
  torso: boolean;
  arms: boolean;
  legs: boolean;
  cloth: boolean;
}

export const DEFAULT_HYBRID_PART_MASK: HybridPartMask = {
  head: true,
  torso: true,
  arms: false,
  legs: false,
  cloth: false,
};

export const ALL_ANIME_PART_MASK: HybridPartMask = {
  head: true,
  torso: true,
  arms: true,
  legs: true,
  cloth: true,
};

export const ALL_RAGDOLL_PART_MASK: HybridPartMask = {
  head: false,
  torso: false,
  arms: false,
  legs: false,
  cloth: false,
};

export interface RagdollJointLimits {
  /** Spine upright rotation bounds (degrees) during standing/combat states */
  spineStandMinDeg: number;
  spineStandMaxDeg: number;
  /** Spine rotation bounds during dynamic lunge/run states */
  spineActionMinDeg: number;
  spineActionMaxDeg: number;
  /** Head tilt bounds relative to torso */
  headMinDeg: number;
  headMaxDeg: number;
  /** Upper arm swing bounds */
  upperArmMinDeg: number;
  upperArmMaxDeg: number;
  /** Forearm / elbow flexion bounds */
  forearmMinDeg: number;
  forearmMaxDeg: number;
  /** Thigh swing bounds */
  thighMinDeg: number;
  thighMaxDeg: number;
  /** Knee / shin flexion bounds */
  shinMinDeg: number;
  shinMaxDeg: number;
  /** Strict anti-monster stretch ceiling (micro breathing only: ±2.5%) */
  maxScaleDeviation: number;
}

export const RAGDOLL_JOINT_LIMITS: RagdollJointLimits = {
  spineStandMinDeg: -8,
  spineStandMaxDeg: 9,
  spineActionMinDeg: -14,
  spineActionMaxDeg: 18,
  headMinDeg: -15,
  headMaxDeg: 14,
  upperArmMinDeg: -138,
  upperArmMaxDeg: 88,
  forearmMinDeg: -125,
  forearmMaxDeg: 32,
  thighMinDeg: -68,
  thighMaxDeg: 62,
  shinMinDeg: -18,
  shinMaxDeg: 118,
  maxScaleDeviation: 0.025,
};

export interface RagdollSilhouetteProfile {
  id: 'male_athletic_slim' | 'female_athletic_feminine';
  label: string;
  headHeightPx: number;
  totalHeightPx: number;
  headToBodyRatio: number;
  shoulderHalfWidth: number;
  ribcageHalfWidth: number;
  waistHalfWidth: number;
  hipHalfWidth: number;
  /** Subtle feminine chest contour forward projection (0 for male, +4.2px for female 3/4 view) */
  bustForwardProjection: number;
  /** Feminine hip/pelvis lateral flare multiplier */
  hipCurveFlare: number;
  upperArmRadius: number;
  forearmRadius: number;
  thighRadius: number;
  shinRadius: number;
}

/**
 * Classic 6.2-Head Sleek Ninja Saga Proportions (210x266 canvas, floor y=248):
 * Total upright height ~198px (head ~32px -> exact 6.2 heads tall), calibrated 1:1
 * against classic Ninja Saga full-body proportions (lean shoulders, sleek head, long legs).
 */
export const RAGDOLL_SILHOUETTE_PROFILES: Record<Gender, RagdollSilhouetteProfile> = {
  pria: {
    id: 'male_athletic_slim',
    label: 'Klasik Ninja Saga Pria (6.2 Kepala)',
    headHeightPx: 32,
    totalHeightPx: 198,
    headToBodyRatio: 6.2,
    shoulderHalfWidth: 14.5,
    ribcageHalfWidth: 12.6,
    waistHalfWidth: 9.8,
    hipHalfWidth: 11.2,
    bustForwardProjection: 0,
    hipCurveFlare: 1.0,
    upperArmRadius: 5.0,
    forearmRadius: 4.2,
    thighRadius: 7.0,
    shinRadius: 5.2,
  },
  wanita: {
    id: 'female_athletic_feminine',
    label: 'Klasik Ninja Saga Wanita (6.2 Kepala)',
    headHeightPx: 32,
    totalHeightPx: 198,
    headToBodyRatio: 6.2,
    shoulderHalfWidth: 12.2,
    ribcageHalfWidth: 10.6,
    waistHalfWidth: 8.4,
    hipHalfWidth: 11.8,
    bustForwardProjection: 3.2,
    hipCurveFlare: 1.12,
    upperArmRadius: 4.3,
    forearmRadius: 3.7,
    thighRadius: 6.4,
    shinRadius: 4.7,
  },
};

/**
 * UNIFIED 6.2-HEAD CLASSIC NINJA SAGA PIVOTS (210x266 canvas, floor y=248).
 * Plumb upright spine: pelvis (103, 144) -> spine (103, 134) -> neck (103, 84) -> crown (50).
 * Arms & legs match the lean 6.2H Ninja Saga full-body proportions at 0.86x body / 0.54x head scale.
 */
export const UNIFIED_RAGDOLL_PIVOTS: Record<Gender, PivotMap> = {
  pria: {
    hip: [103, 144],
    spine: [103, 134],
    neck: [103, 84],
    // Lead (front-right in 3/4) arm
    farShoulder: [115, 97],
    farElbow: [122, 127],
    farHand: [129, 156],
    // Rear (near-camera left side in 3/4 where Ninja Saga pauldrons sit) arm
    nearShoulder: [90, 97],
    nearElbow: [83, 127],
    nearHand: [86, 156],
    // Sleek 6.2-head athletic stance (feet planted cleanly on floor y=248)
    farHip: [96, 150],
    farKnee: [90, 196],
    nearHip: [110, 150],
    nearKnee: [116, 196],
    skirt: [103, 144],
    scarf1: [96, 89],
    scarf2: [78, 102],
    scarf3: [58, 124],
    hairBack: [92, 64],
    ahoge: [98, 48],
  },
  wanita: {
    hip: [103, 144],
    spine: [103, 134],
    neck: [103, 84],
    farShoulder: [113, 97],
    farElbow: [120, 127],
    farHand: [126, 156],
    nearShoulder: [92, 97],
    nearElbow: [85, 127],
    nearHand: [88, 156],
    farHip: [96, 150],
    farKnee: [91, 196],
    nearHip: [110, 150],
    nearKnee: [115, 196],
    skirt: [103, 144],
    scarf1: [96, 89],
    scarf2: [78, 102],
    scarf3: [58, 124],
    hairBack: [92, 64],
    ahoge: [98, 48],
  },
};

/** Fixed upright standing foot X anchors on floor y=248 for 6.2-head Ninja Saga proportions */
export const RAGDOLL_FOOT_ANCHORS = {
  rearFootX: 83,
  leadFootX: 123,
  floorY: 248,
} as const;

export const RAGDOLL_TARGET_FPS = 30 as const;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Enforces rigid-body 2D Ragdoll anatomical constraints on any sampled RigPose:
 * 1. Straightens hunched/scoliosis torso lean into healthy upright athletic posture
 * 2. Locks bone scales to rigid tolerances (zero monster stretching or skewing!)
 * 3. Counter-stabilizes head gaze so the 3/4 face remains proud and balanced
 * 4. Clamps limb angles within natural human revolute joint limits
 */
export function sanitizePoseToRagdoll2D(
  pose: RigPose,
  animState: RigAnimState
): RigPose {
  if (animState === 'static_fullbody') {
    return {
      ...pose,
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
      headRot: 0,
      farUpperArmRot: 4,
      farLowerArmRot: -6,
      nearUpperArmRot: -4,
      nearLowerArmRot: -4,
      weaponRot: 8,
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
    };
  }

  const isDead = animState === 'dead';
  const isHit = animState === 'hit';
  const isAcrobaticRagdoll =
    animState === 'backhop' ||
    animState === 'spin_kick' ||
    animState === 'throw_burst' ||
    animState === 'sky_summon' ||
    animState === 'palm_slam' ||
    animState === 'guard_seal' ||
    animState === 'crouch_charge' ||
    animState === 'surge_coil' ||
    animState === 'aerial_leap' ||
    animState === 'ground_slam' ||
    animState === 'ragdoll_combo';
  const isDynamicAction =
    animState === 'run' ||
    animState === 'attack' ||
    animState === 'anticipation' ||
    animState === 'dodge';

  if (isDead) {
    return {
      ...pose,
      torsoScaleX: 1,
      torsoScaleY: 1,
      bodyScaleX: 1,
      bodyScaleY: 1,
      bodySkewX: 0,
      leadArmScaleX: 1,
      leadArmScaleY: 1,
    };
  }

  // Acrobatic & Expressive Skill Pose Envelope (rigid bone lengths locked ±2.5%, full martial articulation!)
  if (isAcrobaticRagdoll) {
    const dev = RAGDOLL_JOINT_LIMITS.maxScaleDeviation;
    return {
      ...pose,
      hipX: clamp(pose.hipX, -28, 30),
      hipY: clamp(pose.hipY, -62, 46),
      torsoRot: clamp(pose.torsoRot, -28, 48),
      torsoScaleX: clamp(1 + (pose.torsoScaleX - 1) * 0.35, 1 - dev, 1 + dev),
      torsoScaleY: clamp(1 + (pose.torsoScaleY - 1) * 0.35, 1 - dev, 1 + dev),
      bodyScaleX: 1,
      bodyScaleY: 1,
      bodySkewX: 0,
      leadArmScaleX: 1,
      leadArmScaleY: 1,
      headRot: clamp(pose.headRot, -28, 28),
      farUpperArmRot: clamp(pose.farUpperArmRot, -158, 108),
      farLowerArmRot: clamp(pose.farLowerArmRot, -138, 42),
      nearUpperArmRot: clamp(pose.nearUpperArmRot, -152, 108),
      nearLowerArmRot: clamp(pose.nearLowerArmRot, -138, 42),
      farLegRot: clamp(pose.farLegRot, -88, 78),
      farShinRot: clamp(pose.farShinRot, 0, 132),
      nearLegRot: clamp(pose.nearLegRot, -88, 78),
      nearShinRot: clamp(pose.nearShinRot, 0, 132),
    };
  }

  // Mode-specific posture envelope:
  // - stand/win: crisp upright 6.2H studio/gear presentation
  // - idle: authentic grounded Ninja Saga combat kuda-kuda (no damping!)
  // - walk: anatomical anti-clip gait (knees bend strictly backward >= 0 deg)
  // - run: authentic Ninja Saga forward-leaning sprint (torso up to 42 deg, both arms swept back)
  let torsoRot = pose.torsoRot;
  let hipY = pose.hipY;

  if (animState === 'stand' || animState === 'win') {
    torsoRot = clamp(torsoRot * 0.5, -5, 5);
    hipY = clamp(hipY * 0.4, -4, 3);
  } else if (animState === 'idle') {
    torsoRot = clamp(torsoRot, -6, 18);
    hipY = clamp(hipY, -4, 18);
  } else if (animState === 'walk') {
    torsoRot = clamp(torsoRot, -4, 10);
    hipY = clamp(hipY, -4, 8);
  } else if (animState === 'cast') {
    torsoRot = clamp(torsoRot * 0.72, -12, 16);
    hipY = clamp(hipY * 0.78, -6, 14);
  } else if (animState === 'run') {
    torsoRot = clamp(torsoRot, 14, 42);
    hipY = clamp(hipY, -6, 16);
  } else if (isHit || animState === 'stunned') {
    torsoRot = clamp(torsoRot * 0.65, -18, 14);
    hipY = clamp(hipY * 0.65, -6, 10);
  } else if (isDynamicAction) {
    torsoRot = clamp(torsoRot * 0.85, -22, 32);
    hipY = clamp(hipY * 0.85, -10, 18);
  }

  // Natural head horizon stabilization: keeps gaze sharp toward opponent without over-damping sprint/combat lean
  const stabilizedHeadRot =
    animState === 'run' || animState === 'idle' || animState === 'walk'
      ? clamp(pose.headRot, -28, 18)
      : clamp(
          pose.headRot * 0.72 - torsoRot * 0.2,
          RAGDOLL_JOINT_LIMITS.headMinDeg,
          RAGDOLL_JOINT_LIMITS.headMaxDeg
        );

  // Subtle breathing-only torso scale (max ±2.5%), ZERO monster body stretch or shear!
  const dev = RAGDOLL_JOINT_LIMITS.maxScaleDeviation;
  const torsoScaleX = clamp(1 + (pose.torsoScaleX - 1) * 0.25, 1 - dev, 1 + dev);
  const torsoScaleY = clamp(1 + (pose.torsoScaleY - 1) * 0.25, 1 - dev, 1 + dev);

  // Anatomical leg & arm limits: knees strictly bend backward (shinMin = 0) on walk/run/idle so legs NEVER clip or invert!
  const legScale = animState === 'stand' ? 0.5 : 1.0;
  const shinFloor =
    animState === 'walk' || animState === 'run' || animState === 'idle'
      ? 0
      : RAGDOLL_JOINT_LIMITS.shinMinDeg;
  const farLegRot = clamp(
    pose.farLegRot * legScale,
    RAGDOLL_JOINT_LIMITS.thighMinDeg,
    RAGDOLL_JOINT_LIMITS.thighMaxDeg
  );
  const nearLegRot = clamp(
    pose.nearLegRot * legScale,
    RAGDOLL_JOINT_LIMITS.thighMinDeg,
    RAGDOLL_JOINT_LIMITS.thighMaxDeg
  );
  const farShinRot = clamp(
    pose.farShinRot * legScale,
    shinFloor,
    RAGDOLL_JOINT_LIMITS.shinMaxDeg
  );
  const nearShinRot = clamp(
    pose.nearShinRot * legScale,
    shinFloor,
    RAGDOLL_JOINT_LIMITS.shinMaxDeg
  );

  const armScale = animState === 'stand' ? 0.75 : 1.0;
  const farUpperArmRot = clamp(
    pose.farUpperArmRot * armScale,
    RAGDOLL_JOINT_LIMITS.upperArmMinDeg,
    RAGDOLL_JOINT_LIMITS.upperArmMaxDeg
  );
  const farLowerArmRot = clamp(
    pose.farLowerArmRot * armScale,
    RAGDOLL_JOINT_LIMITS.forearmMinDeg,
    RAGDOLL_JOINT_LIMITS.forearmMaxDeg
  );
  const nearUpperArmRot = clamp(
    pose.nearUpperArmRot * armScale,
    RAGDOLL_JOINT_LIMITS.upperArmMinDeg,
    RAGDOLL_JOINT_LIMITS.upperArmMaxDeg
  );
  const nearLowerArmRot = clamp(
    pose.nearLowerArmRot * (animState === 'stand' ? 0.45 : 0.88),
    RAGDOLL_JOINT_LIMITS.forearmMinDeg,
    RAGDOLL_JOINT_LIMITS.forearmMaxDeg
  );

  return {
    ...pose,
    hipX: clamp(pose.hipX * 0.72, -16, 18),
    hipY,
    torsoRot,
    torsoScaleX,
    torsoScaleY,
    // Strictly rigid outer body envelope: ZERO monster stretch, ZERO spinal shear!
    bodyScaleX: 1,
    bodyScaleY: 1,
    bodySkewX: 0,
    leadArmScaleX: 1,
    leadArmScaleY: 1,
    headRot: stabilizedHeadRot,
    farUpperArmRot,
    farLowerArmRot,
    nearUpperArmRot,
    nearLowerArmRot,
    farLegRot,
    farShinRot,
    nearLegRot,
    nearShinRot,
  };
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface SolvedRagdoll2DFrame {
  gender: Gender;
  profile: RagdollSilhouetteProfile;
  torsoRotDeg: number;
  headRotDeg: number;
  /** World-space rigid FK joint positions in 210x245 SVG coordinate space */
  joints: {
    pelvis: Vec2;
    spine: Vec2;
    chest: Vec2;
    neck: Vec2;
    headCenter: Vec2;
    headCrown: Vec2;
    rearShoulder: Vec2;
    rearElbow: Vec2;
    rearHand: Vec2;
    leadShoulder: Vec2;
    leadElbow: Vec2;
    leadHand: Vec2;
    rearHip: Vec2;
    rearKnee: Vec2;
    rearFoot: Vec2;
    leadHip: Vec2;
    leadKnee: Vec2;
    leadFoot: Vec2;
  };
  /** Constant rigid bone lengths (px) verified per frame */
  lengths: {
    spineLen: number;
    upperArmLen: number;
    forearmLen: number;
    thighLen: number;
    shinLen: number;
  };
}

function rotateVec(dx: number, dy: number, deg: number): Vec2 {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
  };
}

/**
 * Solves exact rigid-body 2D Ragdoll Forward Kinematics from the active 30 FPS pose.
 * Guarantees constant segment lengths (zero rubbery stretching) so both the 2D Ragdoll
 * mannequin and semi-3D anime replacement parts align 1:1 on every frame!
 */
export function solveRagdoll2DFrame(
  pivots: PivotMap,
  pose: RigPose,
  gender: Gender
): SolvedRagdoll2DFrame {
  const profile = RAGDOLL_SILHOUETTE_PROFILES[gender];
  const hx = pose.hipX;
  const hy = pose.hipY;

  const pelvis: Vec2 = { x: pivots.hip[0] + hx, y: pivots.hip[1] + hy };
  const spine: Vec2 = { x: pivots.spine[0] + hx, y: pivots.spine[1] + hy };

  const toWorldFromSpine = (px: number, py: number): Vec2 => {
    const r = rotateVec(px - pivots.spine[0], py - pivots.spine[1], pose.torsoRot);
    return { x: spine.x + r.x, y: spine.y + r.y };
  };

  const neck = toWorldFromSpine(pivots.neck[0], pivots.neck[1]);
  const chest = toWorldFromSpine(
    (pivots.spine[0] + pivots.neck[0]) * 0.5 + 0.5,
    (pivots.spine[1] + pivots.neck[1]) * 0.5 - 4
  );

  const headWorldRot = pose.torsoRot + pose.headRot;
  const headCenterOffset = rotateVec(1.2, -18.5, headWorldRot);
  const headCenter: Vec2 = {
    x: neck.x + headCenterOffset.x,
    y: neck.y + headCenterOffset.y,
  };
  const headCrownOffset = rotateVec(0.5, -36.5, headWorldRot);
  const headCrown: Vec2 = {
    x: neck.x + headCrownOffset.x,
    y: neck.y + headCrownOffset.y,
  };

  // Lead (front-right in 3/4) arm rigid FK chain
  const leadShoulder = toWorldFromSpine(pivots.farShoulder[0], pivots.farShoulder[1]);
  const leadUpperRest = {
    x: pivots.farElbow[0] - pivots.farShoulder[0],
    y: pivots.farElbow[1] - pivots.farShoulder[1],
  };
  const leadLowerRest = {
    x: pivots.farHand[0] - pivots.farElbow[0],
    y: pivots.farHand[1] - pivots.farElbow[1],
  };
  const leadUpperRot = pose.torsoRot + pose.farUpperArmRot;
  const leadLowerRot = leadUpperRot + pose.farLowerArmRot;
  const leadUpperVec = rotateVec(leadUpperRest.x, leadUpperRest.y, leadUpperRot);
  const leadElbow: Vec2 = {
    x: leadShoulder.x + leadUpperVec.x,
    y: leadShoulder.y + leadUpperVec.y,
  };
  const leadLowerVec = rotateVec(leadLowerRest.x, leadLowerRest.y, leadLowerRot);
  const leadHand: Vec2 = {
    x: leadElbow.x + leadLowerVec.x,
    y: leadElbow.y + leadLowerVec.y,
  };

  // Rear (back-left in 3/4) arm rigid FK chain
  const rearShoulder = toWorldFromSpine(pivots.nearShoulder[0], pivots.nearShoulder[1]);
  const rearUpperRest = {
    x: pivots.nearElbow[0] - pivots.nearShoulder[0],
    y: pivots.nearElbow[1] - pivots.nearShoulder[1],
  };
  const rearLowerRest = {
    x: pivots.nearHand[0] - pivots.nearElbow[0],
    y: pivots.nearHand[1] - pivots.nearElbow[1],
  };
  const rearUpperRot = pose.torsoRot + pose.nearUpperArmRot;
  const rearLowerRot = rearUpperRot + pose.nearLowerArmRot;
  const rearUpperVec = rotateVec(rearUpperRest.x, rearUpperRest.y, rearUpperRot);
  const rearElbow: Vec2 = {
    x: rearShoulder.x + rearUpperVec.x,
    y: rearShoulder.y + rearUpperVec.y,
  };
  const rearLowerVec = rotateVec(rearLowerRest.x, rearLowerRest.y, rearLowerRot);
  const rearHand: Vec2 = {
    x: rearElbow.x + rearLowerVec.x,
    y: rearElbow.y + rearLowerVec.y,
  };

  // Trailing (far/rear) leg rigid FK chain
  const rearHip: Vec2 = { x: pivots.farHip[0] + hx, y: pivots.farHip[1] + hy };
  const rearThighRest = {
    x: pivots.farKnee[0] - pivots.farHip[0],
    y: pivots.farKnee[1] - pivots.farHip[1],
  };
  const rearShinRest = {
    x: RAGDOLL_FOOT_ANCHORS.rearFootX - pivots.farKnee[0],
    y: RAGDOLL_FOOT_ANCHORS.floorY - pivots.farKnee[1],
  };
  const rearThighVec = rotateVec(rearThighRest.x, rearThighRest.y, pose.farLegRot);
  const rearKnee: Vec2 = {
    x: rearHip.x + rearThighVec.x,
    y: rearHip.y + rearThighVec.y,
  };
  const rearShinVec = rotateVec(
    rearShinRest.x,
    rearShinRest.y,
    pose.farLegRot + pose.farShinRot
  );
  const rearFoot: Vec2 = {
    x: rearKnee.x + rearShinVec.x,
    y: rearKnee.y + rearShinVec.y,
  };

  // Lead (near/front) leg rigid FK chain
  const leadHip: Vec2 = { x: pivots.nearHip[0] + hx, y: pivots.nearHip[1] + hy };
  const leadThighRest = {
    x: pivots.nearKnee[0] - pivots.nearHip[0],
    y: pivots.nearKnee[1] - pivots.nearHip[1],
  };
  const leadShinRest = {
    x: RAGDOLL_FOOT_ANCHORS.leadFootX - pivots.nearKnee[0],
    y: RAGDOLL_FOOT_ANCHORS.floorY - pivots.nearKnee[1],
  };
  const leadThighVec = rotateVec(leadThighRest.x, leadThighRest.y, pose.nearLegRot);
  const leadKnee: Vec2 = {
    x: leadHip.x + leadThighVec.x,
    y: leadHip.y + leadThighVec.y,
  };
  const leadShinVec = rotateVec(
    leadShinRest.x,
    leadShinRest.y,
    pose.nearLegRot + pose.nearShinRot
  );
  const leadFoot: Vec2 = {
    x: leadKnee.x + leadShinVec.x,
    y: leadKnee.y + leadShinVec.y,
  };

  return {
    gender,
    profile,
    torsoRotDeg: pose.torsoRot,
    headRotDeg: headWorldRot,
    joints: {
      pelvis,
      spine,
      chest,
      neck,
      headCenter,
      headCrown,
      rearShoulder,
      rearElbow,
      rearHand,
      leadShoulder,
      leadElbow,
      leadHand,
      rearHip,
      rearKnee,
      rearFoot,
      leadHip,
      leadKnee,
      leadFoot,
    },
    lengths: {
      spineLen: Math.hypot(pivots.neck[0] - pivots.spine[0], pivots.neck[1] - pivots.spine[1]),
      upperArmLen: Math.hypot(leadUpperRest.x, leadUpperRest.y),
      forearmLen: Math.hypot(leadLowerRest.x, leadLowerRest.y),
      thighLen: Math.hypot(leadThighRest.x, leadThighRest.y),
      shinLen: Math.hypot(leadShinRest.x, leadShinRest.y),
    },
  };
}
