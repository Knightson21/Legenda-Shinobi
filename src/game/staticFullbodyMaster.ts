import type { Gender } from './types';
import {
  RAGDOLL_FOOT_ANCHORS,
  RAGDOLL_SILHOUETTE_PROFILES,
  UNIFIED_RAGDOLL_PIVOTS,
  type RagdollSilhouetteProfile,
} from './ragdoll2dEngine';
import type { PivotMap, RigPose } from '../components/sprites/shinobiRigEngine';

/**
 * ============================================================================
 * TAHAP 1 — STATIC FULLBODY 2D 3/4 MASTER SPECIFICATION (7.0-HEAD GENSHIN BASE)
 * ============================================================================
 * Defines the locked, zero-oscillation neutral fullbody master blueprint used to
 * validate silhouette, 7.0-head vertical proportions, 1:1 revolute joint pivots,
 * and painter's Z-order layering before any 30 FPS animation or cloth physics runs.
 */

export type PainterLayerId =
  | 'ground_shadow'
  | 'back_aura'
  | 'back_hair_cape'
  | 'rear_arm'
  | 'rear_leg'
  | 'waist_cloth'
  | 'lead_leg'
  | 'torso_chest'
  | 'head_face'
  | 'lead_arm_weapon'
  | 'peak_vfx';

export interface StaticFullbodyLayerSpec {
  id: PainterLayerId;
  zIndex: number;
  label: string;
  role: string;
}

export interface StaticFullbodyMasterSpec {
  canvasWidth: number;
  canvasHeight: number;
  floorY: number;
  headCrownY: number;
  headUnitPx: number;
  targetHeadsTall: number;
  painterLayers: StaticFullbodyLayerSpec[];
}

export const STATIC_FULLBODY_MASTER_SPEC: StaticFullbodyMasterSpec = {
  canvasWidth: 210,
  canvasHeight: 266,
  floorY: RAGDOLL_FOOT_ANCHORS.floorY,
  headCrownY: 50,
  headUnitPx: 32,
  targetHeadsTall: 6.2,
  painterLayers: [
    { id: 'ground_shadow', zIndex: 0, label: 'Bayangan Lantai', role: 'Kontak lantai dinamis terhadap elevasi' },
    { id: 'back_aura', zIndex: 1, label: 'Aura Belakang', role: 'Aura reinkarnasi & efek kosmetik belakang' },
    { id: 'back_hair_cape', zIndex: 2, label: 'Rambut Belakang & Jubah', role: 'Siluet rambut panjang, jubah, dan 3 segmen syal' },
    { id: 'rear_arm', zIndex: 3, label: 'Lengan Belakang', role: 'Bahu belakang, lengan atas/bawah, dan tangan kiri' },
    { id: 'rear_leg', zIndex: 4, label: 'Kaki Belakang', role: 'Paha belakang, betis/greave, dan sandal belakang' },
    { id: 'waist_cloth', zIndex: 5, label: 'Pinggang & Obi', role: 'Sabuk obi, lipatan hakama/rok, dan pelindung pinggul' },
    { id: 'lead_leg', zIndex: 6, label: 'Kaki Depan', role: 'Paha depan, holster kunai, betis, dan pijakan depan' },
    { id: 'torso_chest', zIndex: 7, label: 'Torso & Leher', role: 'Dada 3/4, kerah, zirah badan, dan garis tinta utama' },
    { id: 'head_face', zIndex: 8, label: 'Kepala & Wajah', role: 'Wajah 3/4, mata anime 30fps, poni, dan pelindung kepala' },
    { id: 'lead_arm_weapon', zIndex: 9, label: 'Lengan Depan & Senjata', role: 'Bahu depan, vambrace, genggaman tangan, dan senjata' },
    { id: 'peak_vfx', zIndex: 10, label: 'Action VFX Puncak', role: 'Bentuk vektor energi elemen ringan khusus puncak jurus' },
  ],
};

/**
 * Strictly locked Static Fullbody pose (zero breathing oscillation, zero cloth sway,
 * 1.0 rigid bone scales) so every joint pivot and equipment attachment can be audited cleanly.
 */
export const STATIC_FULLBODY_LOCKED_POSE: RigPose = {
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
  smearAngle: 0,
  displayFrame: 0,
  totalFrames: 1,
  isHitstop: false,
  timeSec: 0,
  stateTimeSec: 0,
};

export interface StaticFullbodyAuditMetrics {
  gender: Gender;
  profile: RagdollSilhouetteProfile;
  pivots: PivotMap;
  spineLenPx: number;
  upperArmLenPx: number;
  forearmLenPx: number;
  thighLenPx: number;
  shinLenPx: number;
  totalHeightPx: number;
  headsRatio: number;
}

export function computeStaticFullbodyAudit(gender: Gender): StaticFullbodyAuditMetrics {
  const pivots = UNIFIED_RAGDOLL_PIVOTS[gender];
  const profile = RAGDOLL_SILHOUETTE_PROFILES[gender];
  const spineLenPx = Math.hypot(
    pivots.neck[0] - pivots.spine[0],
    pivots.neck[1] - pivots.spine[1]
  );
  const upperArmLenPx = Math.hypot(
    pivots.farElbow[0] - pivots.farShoulder[0],
    pivots.farElbow[1] - pivots.farShoulder[1]
  );
  const forearmLenPx = Math.hypot(
    pivots.farHand[0] - pivots.farElbow[0],
    pivots.farHand[1] - pivots.farElbow[1]
  );
  const thighLenPx = Math.hypot(
    pivots.nearKnee[0] - pivots.nearHip[0],
    pivots.nearKnee[1] - pivots.nearHip[1]
  );
  const shinLenPx = Math.hypot(
    RAGDOLL_FOOT_ANCHORS.leadFootX - pivots.nearKnee[0],
    RAGDOLL_FOOT_ANCHORS.floorY - pivots.nearKnee[1]
  );
  const totalHeightPx = STATIC_FULLBODY_MASTER_SPEC.floorY - STATIC_FULLBODY_MASTER_SPEC.headCrownY;
  const headsRatio = Number((totalHeightPx / profile.headHeightPx).toFixed(2));

  return {
    gender,
    profile,
    pivots,
    spineLenPx: Number(spineLenPx.toFixed(1)),
    upperArmLenPx: Number(upperArmLenPx.toFixed(1)),
    forearmLenPx: Number(forearmLenPx.toFixed(1)),
    thighLenPx: Number(thighLenPx.toFixed(1)),
    shinLenPx: Number(shinLenPx.toFixed(1)),
    totalHeightPx,
    headsRatio,
  };
}
