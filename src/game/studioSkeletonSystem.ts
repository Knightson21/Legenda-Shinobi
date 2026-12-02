import type { Gender } from './types';
import type { PivotMap, RigAnimState, RigPose } from '../components/sprites/shinobiRigEngine';
import {
  RAGDOLL_FOOT_ANCHORS,
  UNIFIED_RAGDOLL_PIVOTS,
  type Vec2,
} from './ragdoll2dEngine';
import {
  STATIC_FULLBODY_LOCKED_POSE,
  type PainterLayerId,
} from './staticFullbodyMaster';
import type { HighlightPartGroup } from './modularShapesLibrary';

/**
 * ============================================================================
 * STUDIO STATIC FULL-BODY SKELETON & RAGDOLL POSE TRANSITION SYSTEM
 * ============================================================================
 * Provides:
 * 1. Explicit 15-bone hierarchical Forward Kinematics (FK) skeleton graph for
 *    the locked 7.0-head 2D 3/4 static full-body sprite master.
 * 2. Canonical Ragdoll Pose Library metadata (Static Master, Segel Bertahan,
 *    Kuda-Kuda Rendah, Lonjakan Pegas, Lompatan Udara, Hantaman Tanah, Kombo).
 * 3. Deterministic Pose Transition State Machine (easing curves, durations,
 *    ballistic vertical arc lift, and sequential martial transition chains).
 */

export type StudioBoneId =
  | 'pelvis'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'rearShoulder'
  | 'rearUpperArm'
  | 'rearForearm'
  | 'leadShoulder'
  | 'leadUpperArm'
  | 'leadForearm'
  | 'rearThigh'
  | 'rearShin'
  | 'leadThigh'
  | 'leadShin';

export interface StudioSkeletonBoneDef {
  id: StudioBoneId;
  label: string;
  parentId: StudioBoneId | null;
  partGroup: HighlightPartGroup;
  painterLayer: PainterLayerId;
  minDeg: number;
  maxDeg: number;
  isCoreSpine?: boolean;
  side: 'center' | 'rear' | 'lead';
}

export const STUDIO_SKELETON_HIERARCHY: StudioSkeletonBoneDef[] = [
  { id: 'pelvis', label: 'Panggul (Root)', parentId: null, partGroup: 'waist', painterLayer: 'waist_cloth', minDeg: -28, maxDeg: 48, isCoreSpine: true, side: 'center' },
  { id: 'spine', label: 'Tulang Punggung', parentId: 'pelvis', partGroup: 'torso', painterLayer: 'torso_chest', minDeg: -28, maxDeg: 48, isCoreSpine: true, side: 'center' },
  { id: 'chest', label: 'Dada Atas', parentId: 'spine', partGroup: 'torso', painterLayer: 'torso_chest', minDeg: -28, maxDeg: 48, isCoreSpine: true, side: 'center' },
  { id: 'neck', label: 'Leher', parentId: 'chest', partGroup: 'head', painterLayer: 'head_face', minDeg: -28, maxDeg: 28, isCoreSpine: true, side: 'center' },
  { id: 'head', label: 'Kepala 3/4', parentId: 'neck', partGroup: 'head', painterLayer: 'head_face', minDeg: -28, maxDeg: 28, isCoreSpine: true, side: 'center' },
  { id: 'rearShoulder', label: 'Bahu Belakang', parentId: 'chest', partGroup: 'rear_arm', painterLayer: 'rear_arm', minDeg: -152, maxDeg: 108, side: 'rear' },
  { id: 'rearUpperArm', label: 'Lengan Atas Belakang', parentId: 'rearShoulder', partGroup: 'rear_arm', painterLayer: 'rear_arm', minDeg: -152, maxDeg: 108, side: 'rear' },
  { id: 'rearForearm', label: 'Lengan Bawah Belakang', parentId: 'rearUpperArm', partGroup: 'rear_arm', painterLayer: 'rear_arm', minDeg: -138, maxDeg: 42, side: 'rear' },
  { id: 'leadShoulder', label: 'Bahu Depan', parentId: 'chest', partGroup: 'lead_arm', painterLayer: 'lead_arm_weapon', minDeg: -158, maxDeg: 108, side: 'lead' },
  { id: 'leadUpperArm', label: 'Lengan Atas Depan', parentId: 'leadShoulder', partGroup: 'lead_arm', painterLayer: 'lead_arm_weapon', minDeg: -158, maxDeg: 108, side: 'lead' },
  { id: 'leadForearm', label: 'Lengan Bawah Depan', parentId: 'leadUpperArm', partGroup: 'weapon', painterLayer: 'lead_arm_weapon', minDeg: -138, maxDeg: 42, side: 'lead' },
  { id: 'rearThigh', label: 'Paha Belakang', parentId: 'pelvis', partGroup: 'rear_leg', painterLayer: 'rear_leg', minDeg: -88, maxDeg: 78, side: 'rear' },
  { id: 'rearShin', label: 'Betis Belakang', parentId: 'rearThigh', partGroup: 'rear_leg', painterLayer: 'rear_leg', minDeg: -28, maxDeg: 132, side: 'rear' },
  { id: 'leadThigh', label: 'Paha Depan', parentId: 'pelvis', partGroup: 'lead_leg', painterLayer: 'lead_leg', minDeg: -88, maxDeg: 78, side: 'lead' },
  { id: 'leadShin', label: 'Betis Depan', parentId: 'leadThigh', partGroup: 'lead_leg', painterLayer: 'lead_leg', minDeg: -28, maxDeg: 132, side: 'lead' },
];

export const STUDIO_BONE_BY_ID: Record<StudioBoneId, StudioSkeletonBoneDef> = Object.fromEntries(
  STUDIO_SKELETON_HIERARCHY.map((b) => [b.id, b])
) as Record<StudioBoneId, StudioSkeletonBoneDef>;

export interface SolvedStudioBone {
  id: StudioBoneId;
  label: string;
  parentId: StudioBoneId | null;
  partGroup: HighlightPartGroup;
  side: 'center' | 'rear' | 'lead';
  start: Vec2;
  end: Vec2;
  localRotDeg: number;
  worldRotDeg: number;
  restLengthPx: number;
  solvedLengthPx: number;
  lengthErrorPx: number;
}

export interface SolvedStudioSkeleton {
  gender: Gender;
  bones: SolvedStudioBone[];
  byId: Record<StudioBoneId, SolvedStudioBone>;
  centerOfMass: Vec2;
  airElevationPx: number;
  maxLengthDriftPx: number;
  isRigidValid: boolean;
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
 * Solves the complete 15-bone Forward Kinematics tree for the Studio static full-body
 * skeleton and verifies strict rigid-body length conservation across all poses.
 */
export function solveStudioSkeleton(
  gender: Gender,
  pose: RigPose,
  customPivots?: PivotMap
): SolvedStudioSkeleton {
  const pivots = customPivots ?? UNIFIED_RAGDOLL_PIVOTS[gender];
  const hx = pose.hipX;
  const hy = pose.hipY;

  const pelvis: Vec2 = { x: pivots.hip[0] + hx, y: pivots.hip[1] + hy };
  const spine: Vec2 = { x: pivots.spine[0] + hx, y: pivots.spine[1] + hy };

  const fromSpine = (px: number, py: number): Vec2 => {
    const r = rotateVec(px - pivots.spine[0], py - pivots.spine[1], pose.torsoRot);
    return { x: spine.x + r.x, y: spine.y + r.y };
  };

  const chest = fromSpine(
    (pivots.spine[0] + pivots.neck[0]) * 0.5 + 0.5,
    (pivots.spine[1] + pivots.neck[1]) * 0.5 - 4
  );
  const neck = fromSpine(pivots.neck[0], pivots.neck[1]);
  const headWorldRot = pose.torsoRot + pose.headRot;
  const headTopVec = rotateVec(0.5, -32, headWorldRot);
  const headCrown: Vec2 = { x: neck.x + headTopVec.x, y: neck.y + headTopVec.y };

  // Rear arm FK
  const rearShoulder = fromSpine(pivots.nearShoulder[0], pivots.nearShoulder[1]);
  const rearUpperRest = {
    x: pivots.nearElbow[0] - pivots.nearShoulder[0],
    y: pivots.nearElbow[1] - pivots.nearShoulder[1],
  };
  const rearLowerRest = {
    x: pivots.nearHand[0] - pivots.nearElbow[0],
    y: pivots.nearHand[1] - pivots.nearElbow[1],
  };
  const rearUpperWorld = pose.torsoRot + pose.nearUpperArmRot;
  const rearLowerWorld = rearUpperWorld + pose.nearLowerArmRot;
  const rearUpperVec = rotateVec(rearUpperRest.x, rearUpperRest.y, rearUpperWorld);
  const rearElbow: Vec2 = { x: rearShoulder.x + rearUpperVec.x, y: rearShoulder.y + rearUpperVec.y };
  const rearLowerVec = rotateVec(rearLowerRest.x, rearLowerRest.y, rearLowerWorld);
  const rearHand: Vec2 = { x: rearElbow.x + rearLowerVec.x, y: rearElbow.y + rearLowerVec.y };

  // Lead arm FK
  const leadShoulder = fromSpine(pivots.farShoulder[0], pivots.farShoulder[1]);
  const leadUpperRest = {
    x: pivots.farElbow[0] - pivots.farShoulder[0],
    y: pivots.farElbow[1] - pivots.farShoulder[1],
  };
  const leadLowerRest = {
    x: pivots.farHand[0] - pivots.farElbow[0],
    y: pivots.farHand[1] - pivots.farElbow[1],
  };
  const leadUpperWorld = pose.torsoRot + pose.farUpperArmRot;
  const leadLowerWorld = leadUpperWorld + pose.farLowerArmRot;
  const leadUpperVec = rotateVec(leadUpperRest.x, leadUpperRest.y, leadUpperWorld);
  const leadElbow: Vec2 = { x: leadShoulder.x + leadUpperVec.x, y: leadShoulder.y + leadUpperVec.y };
  const leadLowerVec = rotateVec(leadLowerRest.x, leadLowerRest.y, leadLowerWorld);
  const leadHand: Vec2 = { x: leadElbow.x + leadLowerVec.x, y: leadElbow.y + leadLowerVec.y };

  // Rear leg FK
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
  const rearKnee: Vec2 = { x: rearHip.x + rearThighVec.x, y: rearHip.y + rearThighVec.y };
  const rearShinWorld = pose.farLegRot + pose.farShinRot;
  const rearShinVec = rotateVec(rearShinRest.x, rearShinRest.y, rearShinWorld);
  const rearFoot: Vec2 = { x: rearKnee.x + rearShinVec.x, y: rearKnee.y + rearShinVec.y };

  // Lead leg FK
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
  const leadKnee: Vec2 = { x: leadHip.x + leadThighVec.x, y: leadHip.y + leadThighVec.y };
  const leadShinWorld = pose.nearLegRot + pose.nearShinRot;
  const leadShinVec = rotateVec(leadShinRest.x, leadShinRest.y, leadShinWorld);
  const leadFoot: Vec2 = { x: leadKnee.x + leadShinVec.x, y: leadKnee.y + leadShinVec.y };

  const restSpineLen = Math.hypot(pivots.spine[0] - pivots.hip[0], pivots.spine[1] - pivots.hip[1]);
  const restChestLen = Math.hypot(
    (pivots.spine[0] + pivots.neck[0]) * 0.5 + 0.5 - pivots.spine[0],
    (pivots.spine[1] + pivots.neck[1]) * 0.5 - 4 - pivots.spine[1]
  );
  const restNeckLen = Math.hypot(
    pivots.neck[0] - ((pivots.spine[0] + pivots.neck[0]) * 0.5 + 0.5),
    pivots.neck[1] - ((pivots.spine[1] + pivots.neck[1]) * 0.5 - 4)
  );
  const restRearClavicle = Math.hypot(
    pivots.nearShoulder[0] - ((pivots.spine[0] + pivots.neck[0]) * 0.5 + 0.5),
    pivots.nearShoulder[1] - ((pivots.spine[1] + pivots.neck[1]) * 0.5 - 4)
  );
  const restLeadClavicle = Math.hypot(
    pivots.farShoulder[0] - ((pivots.spine[0] + pivots.neck[0]) * 0.5 + 0.5),
    pivots.farShoulder[1] - ((pivots.spine[1] + pivots.neck[1]) * 0.5 - 4)
  );

  const makeBone = (
    id: StudioBoneId,
    start: Vec2,
    end: Vec2,
    localRotDeg: number,
    worldRotDeg: number,
    restLengthPx: number
  ): SolvedStudioBone => {
    const def = STUDIO_BONE_BY_ID[id];
    const solvedLengthPx = Math.hypot(end.x - start.x, end.y - start.y);
    return {
      id,
      label: def.label,
      parentId: def.parentId,
      partGroup: def.partGroup,
      side: def.side,
      start,
      end,
      localRotDeg: Number(localRotDeg.toFixed(1)),
      worldRotDeg: Number(worldRotDeg.toFixed(1)),
      restLengthPx: Number(restLengthPx.toFixed(1)),
      solvedLengthPx: Number(solvedLengthPx.toFixed(1)),
      lengthErrorPx: Number(Math.abs(solvedLengthPx - restLengthPx).toFixed(2)),
    };
  };

  const bones: SolvedStudioBone[] = [
    makeBone('pelvis', pelvis, spine, 0, 0, restSpineLen),
    makeBone('spine', spine, chest, pose.torsoRot, pose.torsoRot, restChestLen),
    makeBone('chest', chest, neck, pose.torsoRot, pose.torsoRot, restNeckLen),
    makeBone('neck', neck, { x: (neck.x + headCrown.x) * 0.5, y: (neck.y + headCrown.y) * 0.5 }, pose.headRot, headWorldRot, 16),
    makeBone('head', neck, headCrown, pose.headRot, headWorldRot, Math.hypot(0.5, -32)),
    makeBone('rearShoulder', chest, rearShoulder, pose.torsoRot, pose.torsoRot, restRearClavicle),
    makeBone('rearUpperArm', rearShoulder, rearElbow, pose.nearUpperArmRot, rearUpperWorld, Math.hypot(rearUpperRest.x, rearUpperRest.y)),
    makeBone('rearForearm', rearElbow, rearHand, pose.nearLowerArmRot, rearLowerWorld, Math.hypot(rearLowerRest.x, rearLowerRest.y)),
    makeBone('leadShoulder', chest, leadShoulder, pose.torsoRot, pose.torsoRot, restLeadClavicle),
    makeBone('leadUpperArm', leadShoulder, leadElbow, pose.farUpperArmRot, leadUpperWorld, Math.hypot(leadUpperRest.x, leadUpperRest.y)),
    makeBone('leadForearm', leadElbow, leadHand, pose.farLowerArmRot, leadLowerWorld, Math.hypot(leadLowerRest.x, leadLowerRest.y)),
    makeBone('rearThigh', rearHip, rearKnee, pose.farLegRot, pose.farLegRot, Math.hypot(rearThighRest.x, rearThighRest.y)),
    makeBone('rearShin', rearKnee, rearFoot, pose.farShinRot, rearShinWorld, Math.hypot(rearShinRest.x, rearShinRest.y)),
    makeBone('leadThigh', leadHip, leadKnee, pose.nearLegRot, pose.nearLegRot, Math.hypot(leadThighRest.x, leadThighRest.y)),
    makeBone('leadShin', leadKnee, leadFoot, pose.nearShinRot, leadShinWorld, Math.hypot(leadShinRest.x, leadShinRest.y)),
  ];

  const byId = Object.fromEntries(bones.map((b) => [b.id, b])) as Record<
    StudioBoneId,
    SolvedStudioBone
  >;

  // Weighted biomechanical Center of Mass (pelvis 36%, chest 28%, head 12%, legs 16%, arms 8%)
  const comX =
    pelvis.x * 0.36 +
    chest.x * 0.28 +
    neck.x * 0.12 +
    ((rearKnee.x + leadKnee.x) * 0.5) * 0.16 +
    ((rearElbow.x + leadElbow.x) * 0.5) * 0.08;
  const comY =
    pelvis.y * 0.36 +
    chest.y * 0.28 +
    neck.y * 0.12 +
    ((rearKnee.y + leadKnee.y) * 0.5) * 0.16 +
    ((rearElbow.y + leadElbow.y) * 0.5) * 0.08;

  const lowestFootY = Math.max(rearFoot.y, leadFoot.y);
  const airElevationPx = Number(Math.max(0, RAGDOLL_FOOT_ANCHORS.floorY - lowestFootY).toFixed(1));
  const maxLengthDriftPx = bones.reduce((m, b) => Math.max(m, b.lengthErrorPx), 0);

  return {
    gender,
    bones,
    byId,
    centerOfMass: { x: Number(comX.toFixed(1)), y: Number(comY.toFixed(1)) },
    airElevationPx,
    maxLengthDriftPx: Number(maxLengthDriftPx.toFixed(2)),
    isRigidValid: maxLengthDriftPx <= 0.35,
  };
}

/**
 * ============================================================================
 * STUDIO RAGDOLL POSE LIBRARY & TRANSITION STATE MACHINE
 * ============================================================================
 */

export type PoseTransitionEasing =
  | 'smooth_hermite'
  | 'ease_out'
  | 'snap_spring'
  | 'impact_drop';

export interface PoseTransitionStateInfo {
  active: boolean;
  fromState: RigAnimState | null;
  toState: RigAnimState;
  progress: number;
  durationMs: number;
  easing: PoseTransitionEasing;
}

export interface PoseTransitionSpec {
  from: RigAnimState | '*';
  to: RigAnimState;
  durationMs: number;
  easing: PoseTransitionEasing;
  /** Optional ballistic vertical arc lift (negative = upward hop, positive = grounded dip) */
  arcLiftPx: number;
  /** Subtle extra hair/cape momentum gain across this transition */
  clothWhipGain: number;
  label: string;
}

export type StudioRagdollPoseId = Extract<
  RigAnimState,
  | 'static_fullbody'
  | 'stand'
  | 'idle'
  | 'guard_seal'
  | 'crouch_charge'
  | 'surge_coil'
  | 'aerial_leap'
  | 'ground_slam'
  | 'ragdoll_combo'
>;

export interface RagdollPoseLibraryEntry {
  id: StudioRagdollPoseId;
  name: string;
  shortLabel: string;
  category: 'master' | 'ragdoll' | 'dasar';
  description: string;
  peakVfxNote: string;
  recommendedNext: StudioRagdollPoseId[];
  defaultTransitionMs: number;
  defaultEasing: PoseTransitionEasing;
  /** Canonical static snapshot pose for instant inspection / fallback blending */
  canonicalPose: Partial<RigPose>;
}

export const RAGDOLL_POSE_LIBRARY: RagdollPoseLibraryEntry[] = [
  {
    id: 'static_fullbody',
    name: 'Static Fullbody Master 6.2H',
    shortLabel: 'Static',
    category: 'master',
    description: 'Postur bind netral 3/4 terkunci (nol osilasi) untuk audit proporsi 6.2 kepala klasik Ninja Saga, pivot sendi 1:1, dan pemasangan sprite PNG.',
    peakVfxNote: 'Nonaktif (audit bersih)',
    recommendedNext: ['guard_seal', 'crouch_charge', 'stand', 'idle'],
    defaultTransitionMs: 180,
    defaultEasing: 'smooth_hermite',
    canonicalPose: STATIC_FULLBODY_LOCKED_POSE,
  },
  {
    id: 'guard_seal',
    name: 'Segel Bertahan',
    shortLabel: 'Segel',
    category: 'ragdoll',
    description: 'Kuda-kuda segel tangan depan dada dengan lutut mantap dan bahu terangkat menjaga pusat tubuh.',
    peakVfxNote: 'Cincin segel elemen tipis di puncak rapal',
    recommendedNext: ['crouch_charge', 'surge_coil', 'idle', 'static_fullbody'],
    defaultTransitionMs: 165,
    defaultEasing: 'ease_out',
    canonicalPose: {
      hipX: -2,
      hipY: 10,
      torsoRot: 4,
      headRot: -4,
      farUpperArmRot: -62,
      farLowerArmRot: -88,
      nearUpperArmRot: -48,
      nearLowerArmRot: -94,
      farLegRot: 22,
      farShinRot: 24,
      nearLegRot: -26,
      nearShinRot: 32,
    },
  },
  {
    id: 'crouch_charge',
    name: 'Kuda-Kuda Rendah',
    shortLabel: 'Rendah',
    category: 'ragdoll',
    description: 'Tekukan panggul rendah bertumpu penuh di tanah, mengumpulkan daya pegas sebelum melesat atau melompat.',
    peakVfxNote: 'Busur energi lantai & percikan halus saat kompresi penuh',
    recommendedNext: ['surge_coil', 'aerial_leap', 'guard_seal', 'idle'],
    defaultTransitionMs: 155,
    defaultEasing: 'snap_spring',
    canonicalPose: {
      hipX: -6,
      hipY: 36,
      torsoRot: 28,
      headRot: -20,
      farUpperArmRot: -28,
      farLowerArmRot: -82,
      nearUpperArmRot: 46,
      nearLowerArmRot: -42,
      farLegRot: 48,
      farShinRot: 86,
      nearLegRot: -62,
      nearShinRot: 92,
    },
  },
  {
    id: 'surge_coil',
    name: 'Lonjakan Pegas',
    shortLabel: 'Lonjak',
    category: 'ragdoll',
    description: 'Transisi eksplosif dari kuda-kuda rendah mendorong tubuh condong ke depan siap lepas landas.',
    peakVfxNote: 'Garis kecepatan naik tepat sebelum lepas landas',
    recommendedNext: ['aerial_leap', 'ground_slam', 'crouch_charge', 'idle'],
    defaultTransitionMs: 120,
    defaultEasing: 'snap_spring',
    canonicalPose: {
      hipX: 8,
      hipY: 16,
      torsoRot: 34,
      headRot: -22,
      farUpperArmRot: -84,
      farLowerArmRot: -44,
      nearUpperArmRot: 68,
      nearLowerArmRot: -34,
      farLegRot: 56,
      farShinRot: 36,
      nearLegRot: -46,
      nearShinRot: 62,
    },
  },
  {
    id: 'aerial_leap',
    name: 'Lompatan Udara',
    shortLabel: 'Lompat',
    category: 'ragdoll',
    description: 'Fase melayang tinggi dengan lutut terlipat atletis, tangan depan menggapai, dan bayangan lantai mengecil.',
    peakVfxNote: 'Kilatan & garis kecepatan ringan tepat di puncak lompatan',
    recommendedNext: ['ground_slam', 'crouch_charge', 'idle'],
    defaultTransitionMs: 135,
    defaultEasing: 'ease_out',
    canonicalPose: {
      hipX: 12,
      hipY: -50,
      torsoRot: 18,
      headRot: -12,
      farUpperArmRot: -126,
      farLowerArmRot: -28,
      nearUpperArmRot: 58,
      nearLowerArmRot: -52,
      farLegRot: 34,
      farShinRot: 94,
      nearLegRot: -64,
      nearShinRot: 98,
    },
  },
  {
    id: 'ground_slam',
    name: 'Hantaman Tanah',
    shortLabel: 'Hantam',
    category: 'ragdoll',
    description: 'Pendaratan menukik menghantam lantai dengan tumpuan kaki kokoh dan ayunan lengan puncak.',
    peakVfxNote: 'Kepulan shockwave & bintang benturan di titik hantaman',
    recommendedNext: ['crouch_charge', 'guard_seal', 'idle', 'static_fullbody'],
    defaultTransitionMs: 105,
    defaultEasing: 'impact_drop',
    canonicalPose: {
      hipX: 14,
      hipY: 32,
      torsoRot: 38,
      headRot: -18,
      farUpperArmRot: 48,
      farLowerArmRot: -18,
      nearUpperArmRot: -78,
      nearLowerArmRot: -48,
      farLegRot: 44,
      farShinRot: 78,
      nearLegRot: -56,
      nearShinRot: 84,
    },
  },
  {
    id: 'ragdoll_combo',
    name: 'Kombo Ragdoll Penuh',
    shortLabel: 'Kombo',
    category: 'ragdoll',
    description: 'Rangkaian utuh 5 fase (Segel → Kuda-Kuda → Lonjak → Lompat → Hantam) dalam satu klip 30 FPS mulus.',
    peakVfxNote: 'Efek elemen ringan menyala hanya di tiap titik puncak fase',
    recommendedNext: ['guard_seal', 'static_fullbody', 'idle'],
    defaultTransitionMs: 150,
    defaultEasing: 'smooth_hermite',
    canonicalPose: {
      hipX: 0,
      hipY: 10,
      torsoRot: 12,
      headRot: -8,
    },
  },
  {
    id: 'stand',
    name: 'Berdiri Netral 3/4',
    shortLabel: 'Berdiri',
    category: 'dasar',
    description: 'Berdiri santai 3/4 dengan napas halus 30 FPS dan ayunan rambut/jubah lembut.',
    peakVfxNote: 'Nonaktif',
    recommendedNext: ['idle', 'guard_seal', 'static_fullbody'],
    defaultTransitionMs: 170,
    defaultEasing: 'smooth_hermite',
    canonicalPose: { hipX: 0, hipY: 0, torsoRot: 0, headRot: 0 },
  },
  {
    id: 'idle',
    name: 'Siaga Tempur',
    shortLabel: 'Siaga',
    category: 'dasar',
    description: 'Posisi siaga shinobi 30 FPS siap berpindah cepat ke segel, kuda-kuda, atau serangan.',
    peakVfxNote: 'Nonaktif',
    recommendedNext: ['guard_seal', 'crouch_charge', 'aerial_leap', 'static_fullbody'],
    defaultTransitionMs: 150,
    defaultEasing: 'smooth_hermite',
    canonicalPose: { hipX: 0, hipY: 4, torsoRot: 4, headRot: -2 },
  },
];

export const RAGDOLL_POSE_BY_ID: Partial<Record<RigAnimState, RagdollPoseLibraryEntry>> =
  Object.fromEntries(RAGDOLL_POSE_LIBRARY.map((entry) => [entry.id, entry]));

/**
 * Explicit pairwise transition matrix defining duration, easing, and ballistic arc lift
 * for key martial transitions across the static full-body and ragdoll pose library.
 */
export const POSE_TRANSITION_MATRIX: PoseTransitionSpec[] = [
  // Static Fullbody <-> Ragdoll Pose Library
  { from: 'static_fullbody', to: 'guard_seal', durationMs: 185, easing: 'smooth_hermite', arcLiftPx: 3, clothWhipGain: 1.0, label: 'Static → Segel Bertahan' },
  { from: 'static_fullbody', to: 'crouch_charge', durationMs: 195, easing: 'ease_out', arcLiftPx: 6, clothWhipGain: 1.15, label: 'Static → Kuda-Kuda Rendah' },
  { from: 'static_fullbody', to: 'aerial_leap', durationMs: 170, easing: 'snap_spring', arcLiftPx: -16, clothWhipGain: 1.35, label: 'Static → Lompatan Udara' },
  { from: 'static_fullbody', to: 'ground_slam', durationMs: 160, easing: 'impact_drop', arcLiftPx: -8, clothWhipGain: 1.35, label: 'Static → Hantaman Tanah' },

  // Guard Seal -> Crouch / Surge / Idle
  { from: 'guard_seal', to: 'crouch_charge', durationMs: 145, easing: 'ease_out', arcLiftPx: 5, clothWhipGain: 1.15, label: 'Segel → Kuda-Kuda Rendah' },
  { from: 'guard_seal', to: 'surge_coil', durationMs: 125, easing: 'snap_spring', arcLiftPx: 3, clothWhipGain: 1.25, label: 'Segel → Lonjakan Pegas' },
  { from: 'guard_seal', to: 'idle', durationMs: 165, easing: 'smooth_hermite', arcLiftPx: 0, clothWhipGain: 0.9, label: 'Segel → Siaga' },

  // Crouch Charge -> Surge / Aerial Leap (Ballistic Launch!)
  { from: 'crouch_charge', to: 'surge_coil', durationMs: 115, easing: 'snap_spring', arcLiftPx: -4, clothWhipGain: 1.3, label: 'Kuda-Kuda → Lonjakan Pegas' },
  { from: 'crouch_charge', to: 'aerial_leap', durationMs: 130, easing: 'snap_spring', arcLiftPx: -20, clothWhipGain: 1.5, label: 'Kuda-Kuda → Lompatan Udara' },
  { from: 'crouch_charge', to: 'ground_slam', durationMs: 120, easing: 'impact_drop', arcLiftPx: -10, clothWhipGain: 1.35, label: 'Kuda-Kuda → Hantaman Tanah' },

  // Surge Coil -> Aerial Leap -> Ground Slam
  { from: 'surge_coil', to: 'aerial_leap', durationMs: 110, easing: 'snap_spring', arcLiftPx: -22, clothWhipGain: 1.55, label: 'Lonjakan → Lompatan Udara' },
  { from: 'surge_coil', to: 'ground_slam', durationMs: 115, easing: 'impact_drop', arcLiftPx: -10, clothWhipGain: 1.45, label: 'Lonjakan → Hantaman Tanah' },
  { from: 'aerial_leap', to: 'ground_slam', durationMs: 95, easing: 'impact_drop', arcLiftPx: 14, clothWhipGain: 1.65, label: 'Lompatan Udara → Hantaman Tanah' },

  // Recovery from Ground Slam / Aerial back to Crouch, Guard, Idle, or Static
  { from: 'ground_slam', to: 'crouch_charge', durationMs: 150, easing: 'smooth_hermite', arcLiftPx: 2, clothWhipGain: 1.0, label: 'Hantaman → Kuda-Kuda Rendah' },
  { from: 'ground_slam', to: 'guard_seal', durationMs: 185, easing: 'ease_out', arcLiftPx: -4, clothWhipGain: 1.1, label: 'Hantaman → Segel Bertahan' },
  { from: 'ground_slam', to: 'idle', durationMs: 210, easing: 'ease_out', arcLiftPx: -3, clothWhipGain: 1.0, label: 'Hantaman → Siaga' },
  { from: 'ground_slam', to: 'stand', durationMs: 220, easing: 'smooth_hermite', arcLiftPx: -3, clothWhipGain: 0.9, label: 'Hantaman → Berdiri' },
  { from: 'aerial_leap', to: 'idle', durationMs: 175, easing: 'impact_drop', arcLiftPx: 8, clothWhipGain: 1.25, label: 'Lompatan → Mendarat Siaga' },
];

export function evaluateTransitionCurve(u: number, easing: PoseTransitionEasing): number {
  const t = Math.max(0, Math.min(1, u));
  switch (easing) {
    case 'ease_out': {
      const inv = 1 - t;
      return 1 - inv * inv * inv;
    }
    case 'snap_spring': {
      // Crisp martial overshoot (peaks gently ~1.03 then locks cleanly to 1.0)
      if (t >= 1) return 1;
      const base = 1 - Math.pow(1 - t, 3);
      const spring = Math.sin(t * Math.PI) * 0.045 * (1 - t);
      return Math.min(1.045, base + spring);
    }
    case 'impact_drop': {
      // Accelerates downward into impact, then snaps cleanly into ground lock
      return t < 0.65
        ? Math.pow(t / 0.65, 2.15) * 0.88
        : 0.88 + (1 - Math.pow(1 - (t - 0.65) / 0.35, 2)) * 0.12;
    }
    case 'smooth_hermite':
    default:
      return t * t * (3 - 2 * t);
  }
}

export function resolvePoseTransitionSpec(
  fromState: RigAnimState,
  toState: RigAnimState
): PoseTransitionSpec {
  const exact = POSE_TRANSITION_MATRIX.find(
    (rule) => rule.from === fromState && rule.to === toState
  );
  if (exact) return exact;

  const targetMeta = RAGDOLL_POSE_BY_ID[toState];
  if (toState === 'static_fullbody') {
    return {
      from: fromState,
      to: toState,
      durationMs: 165,
      easing: 'smooth_hermite',
      arcLiftPx: 0,
      clothWhipGain: 0.6,
      label: `${fromState} → Static Master`,
    };
  }
  if (targetMeta) {
    return {
      from: fromState,
      to: toState,
      durationMs: targetMeta.defaultTransitionMs,
      easing: targetMeta.defaultEasing,
      arcLiftPx: toState === 'aerial_leap' ? -14 : toState === 'ground_slam' ? 8 : 0,
      clothWhipGain: targetMeta.category === 'ragdoll' ? 1.25 : 1.0,
      label: `${RAGDOLL_POSE_BY_ID[fromState]?.shortLabel ?? fromState} → ${targetMeta.shortLabel}`,
    };
  }

  return {
    from: fromState,
    to: toState,
    durationMs: toState === 'hit' ? 60 : 120,
    easing: 'smooth_hermite',
    arcLiftPx: 0,
    clothWhipGain: 1.0,
    label: `${fromState} → ${toState}`,
  };
}

export interface StudioTransitionChainStep {
  pose: StudioRagdollPoseId;
  holdMs: number;
}

export interface StudioTransitionChainDef {
  id: string;
  label: string;
  description: string;
  steps: StudioTransitionChainStep[];
}

export const STUDIO_TRANSITION_CHAINS: StudioTransitionChainDef[] = [
  {
    id: 'full_storyboard_chain',
    label: 'Rangkaian Penuh (5 Pose)',
    description: 'Static → Segel → Kuda-Kuda → Lonjak → Lompat → Hantam → Siaga',
    steps: [
      { pose: 'static_fullbody', holdMs: 420 },
      { pose: 'guard_seal', holdMs: 760 },
      { pose: 'crouch_charge', holdMs: 680 },
      { pose: 'surge_coil', holdMs: 520 },
      { pose: 'aerial_leap', holdMs: 780 },
      { pose: 'ground_slam', holdMs: 820 },
      { pose: 'idle', holdMs: 500 },
    ],
  },
  {
    id: 'guard_to_crouch',
    label: 'Segel → Kuda-Kuda',
    description: 'Uji transisi bertahan ke kompresi kuda-kuda rendah & balik',
    steps: [
      { pose: 'guard_seal', holdMs: 760 },
      { pose: 'crouch_charge', holdMs: 760 },
      { pose: 'guard_seal', holdMs: 680 },
    ],
  },
  {
    id: 'leap_to_slam',
    label: 'Kuda-Kuda → Lompat → Hantam',
    description: 'Uji transisi pegas udara & benturan tanah dengan ayunan rambut/jubah',
    steps: [
      { pose: 'crouch_charge', holdMs: 640 },
      { pose: 'aerial_leap', holdMs: 780 },
      { pose: 'ground_slam', holdMs: 860 },
      { pose: 'idle', holdMs: 480 },
    ],
  },
];
