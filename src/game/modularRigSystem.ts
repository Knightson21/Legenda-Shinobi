import {
  MONSTER_SEGMENT_SPECS,
  type CutoutPartSlotKey,
  type CutoutSheetKey,
  type JointSplitSpec,
  type SubPartRect,
} from '../components/sprites/animeCutoutRigEngine';
import type { MonsterPartSlot } from './types';
import {
  AnatomicMovement,
  anatomicMovement,
  type SolvedLimbArcPoint,
} from './anatomicMovement';

export { AnatomicMovement, anatomicMovement, type SolvedLimbArcPoint };

export type ModularRigSubjectId =
  | 'shinobi'
  | 'kaki_biru'
  | 'tanduk_embun'
  | 'kadal_bara'
  | 'gagak_cadas'
  | 'bayang_rimba'
  | 'musang_kilat'
  | 'lembayung'
  | 'surya_guntur'
  | 'raja_bara';

export type MonsterLocomotionArchetype =
  | 'shinobi'
  | 'heavy_bruiser'
  | 'agile_quadruped'
  | 'serpentine_leviathan'
  | 'raptor_biped'
  | 'winged_predator';

export type JointConnectorKind =
  | 'neck'
  | 'shoulder'
  | 'elbow'
  | 'hip'
  | 'knee'
  | 'wing_shoulder'
  | 'wing_wrist'
  | 'tail_root'
  | 'tail_mid';

export interface AnatomicalNeckStyle {
  texture: 'fur' | 'scales' | 'feathers' | 'crystal' | 'magma';
  baseColor: string;
  shadowColor: string;
  highlightColor: string;
  ruffColor: string;
  ruffHighlight: string;
  /** Width at torso collar end */
  baseWidth: number;
  /** Width at head cranium junction */
  topWidth: number;
  /** Anatomical cervical bridge length */
  length: number;
}

export interface ModularBoneDef {
  id: string;
  label: string;
  parentId: string | null;
  partKey: CutoutPartSlotKey;
  /** Optional secondary sheet override (e.g. wings) */
  sheetOverride?: CutoutSheetKey;
  /** Maps to Monster Hunter Part-Break zone */
  partSlot: MonsterPartSlot;
  /** Attachment socket in PARENT bone local space (relative to parent's pivot = 0,0) */
  socketX: number;
  socketY: number;
  /** Normalized pivot [0..1] inside THIS part's trimmed sprite bounding box */
  anchorU: number;
  anchorV: number;
  /** Rendered sprite dimensions in rig coordinate space */
  width: number;
  height: number;
  flipX?: boolean;
  /** True when extracted via exact normalized sub-rect (renders with exact aspect mapping) */
  isSubSegment?: boolean;
  /** Procedural anatomical neck segment connecting torso collar to head cranium */
  neckStyle?: AnatomicalNeckStyle;
  /** Guides tapered organic joint capsule bridging parent socket to child limb */
  jointKind?: JointConnectorKind;
  /** Rest angle in degrees relative to parent */
  restAngle: number;
  /** Draw order (lower = behind) */
  zIndex: number;
  /** Depth shade factor for far limbs (e.g. 0.78 = recessed in shadow) */
  depthShade?: number;
  /** Soft joint socket bridge fill so extreme bends / ragdoll angles never expose empty seam gaps */
  jointFillColor?: string;
  jointRadius?: number;
  /** Physics & angular limits for Ragdoll / Active Ragdoll simulation */
  minAngle: number;
  maxAngle: number;
  mass: number;
  stiffness: number;
  damping: number;
  /** Whether this bone can be snapped/detached during part-break test */
  detachable?: boolean;
  /** Distance from bone pivot to tip (used for ragdoll inertia & hit testing) */
  boneLength: number;
  /** Angle offset of the visual bone vector relative to local 0° (for skeleton gizmo & physics COM) */
  boneDirDeg: number;
}

export interface ModularRigBlueprint {
  id: ModularRigSubjectId;
  name: string;
  subtitle: string;
  sheetKey: CutoutSheetKey;
  locomotionArchetype: MonsterLocomotionArchetype;
  /** ViewBox coordinate system dimensions */
  stageWidth: number;
  stageHeight: number;
  /** Root anchor position in stage coordinates */
  rootX: number;
  rootY: number;
  /** Floor Y coordinate for grounding & ragdoll bounce */
  floorY: number;
  /** Default facing direction of the raw blueprint ('right' for Shinobi, 'left' for Monsters) */
  facing: 'left' | 'right';
  /** Base silhouette ink color for cel-shading shader */
  inkColor: string;
  /** Shadow tint RGB (0..1) for cel-shading shader */
  shadowTint: [number, number, number];
  /** Rim highlight RGB (0..1) for cel-shading shader */
  rimTint: [number, number, number];
  bones: ModularBoneDef[];
}

export interface BoneCalibrationOverride {
  socketX?: number;
  socketY?: number;
  anchorU?: number;
  anchorV?: number;
  restAngle?: number;
  width?: number;
  height?: number;
}

export type RigCalibrationMap = Partial<
  Record<ModularRigSubjectId, Record<string, BoneCalibrationOverride>>
>;

export interface SolvedBoneTransform {
  def: ModularBoneDef;
  /** World pivot X in stage space */
  worldX: number;
  /** World pivot Y in stage space */
  worldY: number;
  /** World rotation in degrees */
  worldAngle: number;
  /** Parent world pivot X (null for root bone) */
  parentWorldX: number | null;
  /** Parent world pivot Y (null for root bone) */
  parentWorldY: number | null;
  /** Parent world rotation in degrees (0 for root bone) */
  parentWorldAngle: number;
  /** Local rotation delta (degrees relative to restAngle) */
  localAngle: number;
  /** Local sprite box top-left X relative to pivot (-anchorU * width) */
  boxX: number;
  /** Local sprite box top-left Y relative to pivot (-anchorV * height) */
  boxY: number;
  /** Tip position in world space (for gizmo & hitboxes) */
  tipX: number;
  tipY: number;
  /** Whether detached by part-break */
  detached: boolean;
  /** Whether visually cracked/broken */
  broken: boolean;
}

export type RigPoseAngles = Record<string, number>;

export interface ModularRigAnimationSample {
  rootOffsetX: number;
  rootOffsetY: number;
  angles: RigPoseAngles;
}

export type ModularAnimClip =
  | 'idle'
  | 'walk'
  | 'run'
  | 'anticipation'
  | 'attack'
  | 'cast'
  | 'hit'
  | 'stunned'
  | 'dead';

/**
 * Computes exact sub-part width, height, and normalized anchor (anchorU, anchorV)
 * from a deterministic sub-rectangle of the original full limb sprite.
 * Guarantees 0.00px alignment error between proximal and distal bones at rest!
 */
function subPartLayout(
  fullW: number,
  fullH: number,
  rect: SubPartRect,
  rawPivotU: number,
  rawPivotV: number,
  flipX = false
): { width: number; height: number; anchorU: number; anchorV: number } {
  const rw = Math.max(0.05, rect.x1 - rect.x0);
  const rh = Math.max(0.05, rect.y1 - rect.y0);
  const localRawU = (rawPivotU - rect.x0) / rw;
  const localRawV = (rawPivotV - rect.y0) / rh;
  return {
    width: Number((fullW * rw).toFixed(2)),
    height: Number((fullH * rh).toFixed(2)),
    anchorU: Number((flipX ? 1 - localRawU : localRawU).toFixed(4)),
    anchorV: Number(localRawV.toFixed(4)),
  };
}

/**
 * Computes the exact local (socketX, socketY) from a parent's raw pixel pivot
 * to a child's raw joint pivot inside the full limb sprite, accounting for flipX.
 */
function subPartSocket(
  fullW: number,
  fullH: number,
  fromRawU: number,
  fromRawV: number,
  toRawU: number,
  toRawV: number,
  flipX = false
): { socketX: number; socketY: number } {
  const dx = flipX ? (fromRawU - toRawU) * fullW : (toRawU - fromRawU) * fullW;
  const dy = (toRawV - fromRawV) * fullH;
  return {
    socketX: Number(dx.toFixed(2)),
    socketY: Number(dy.toFixed(2)),
  };
}

interface SegmentedChainConfig {
  proximalId: string;
  distalId: string;
  proximalLabel: string;
  distalLabel: string;
  parentId: string;
  proximalPartKey: CutoutPartSlotKey;
  distalPartKey: CutoutPartSlotKey;
  partSlot: MonsterPartSlot;
  distalPartSlot?: MonsterPartSlot;
  socketX: number;
  socketY: number;
  fullW: number;
  fullH: number;
  /** Raw (unflipped) pixel UV of proximal root inside source sprite */
  rootRawU: number;
  rootRawV: number;
  split: JointSplitSpec;
  flipX?: boolean;
  restAngle: number;
  zIndex: number;
  distalZIndex?: number;
  depthShade?: number;
  jointFillColor: string;
  proximalJointRadius: number;
  distalJointRadius: number;
  proximalJointKind: JointConnectorKind;
  distalJointKind: JointConnectorKind;
  proximalLimits: [number, number];
  distalLimits: [number, number];
  proximalMass: number;
  distalMass: number;
  stiffness: number;
  damping: number;
  proximalDetachable?: boolean;
  distalDetachable?: boolean;
  proximalBoneLen: number;
  distalBoneLen: number;
  proximalDirDeg: number;
  distalDirDeg: number;
}

/**
 * Builds a mathematically seamless 2-bone hierarchical limb/wing/tail chain
 * (`parent -> proximal -> distal`) from a shared JointSplitSpec.
 */
function buildSegmentedLimbPair(cfg: SegmentedChainConfig): [ModularBoneDef, ModularBoneDef] {
  const flip = Boolean(cfg.flipX);
  const prox = subPartLayout(
    cfg.fullW,
    cfg.fullH,
    cfg.split.proximalRect,
    cfg.rootRawU,
    cfg.rootRawV,
    flip
  );
  const dist = subPartLayout(
    cfg.fullW,
    cfg.fullH,
    cfg.split.distalRect,
    cfg.split.jointU,
    cfg.split.jointV,
    flip
  );
  const childSock = subPartSocket(
    cfg.fullW,
    cfg.fullH,
    cfg.rootRawU,
    cfg.rootRawV,
    cfg.split.jointU,
    cfg.split.jointV,
    flip
  );

  const proximalBone: ModularBoneDef = {
    id: cfg.proximalId,
    label: cfg.proximalLabel,
    parentId: cfg.parentId,
    partKey: cfg.proximalPartKey,
    partSlot: cfg.partSlot,
    socketX: cfg.socketX,
    socketY: cfg.socketY,
    anchorU: prox.anchorU,
    anchorV: prox.anchorV,
    width: prox.width,
    height: prox.height,
    flipX: cfg.flipX,
    isSubSegment: true,
    jointKind: cfg.proximalJointKind,
    restAngle: cfg.restAngle,
    zIndex: cfg.zIndex,
    depthShade: cfg.depthShade,
    jointFillColor: cfg.jointFillColor,
    jointRadius: cfg.proximalJointRadius,
    minAngle: cfg.proximalLimits[0],
    maxAngle: cfg.proximalLimits[1],
    mass: cfg.proximalMass,
    stiffness: cfg.stiffness,
    damping: cfg.damping,
    detachable: cfg.proximalDetachable ?? false,
    boneLength: cfg.proximalBoneLen,
    boneDirDeg: cfg.proximalDirDeg,
  };

  const distalBone: ModularBoneDef = {
    id: cfg.distalId,
    label: cfg.distalLabel,
    parentId: cfg.proximalId,
    partKey: cfg.distalPartKey,
    partSlot: cfg.distalPartSlot ?? cfg.partSlot,
    socketX: childSock.socketX,
    socketY: childSock.socketY,
    anchorU: dist.anchorU,
    anchorV: dist.anchorV,
    width: dist.width,
    height: dist.height,
    flipX: cfg.flipX,
    isSubSegment: true,
    jointKind: cfg.distalJointKind,
    restAngle: 0,
    zIndex: cfg.distalZIndex ?? cfg.zIndex + 1,
    depthShade: cfg.depthShade,
    jointFillColor: cfg.jointFillColor,
    jointRadius: cfg.distalJointRadius,
    minAngle: cfg.distalLimits[0],
    maxAngle: cfg.distalLimits[1],
    mass: cfg.distalMass,
    stiffness: cfg.stiffness * 0.88,
    damping: cfg.damping * 0.88,
    detachable: cfg.distalDetachable ?? false,
    boneLength: cfg.distalBoneLen,
    boneDirDeg: cfg.distalDirDeg,
  };

  return [proximalBone, distalBone];
}

/**
 * =========================================================================
 * CALIBRATED HIERARCHICAL MODULAR RIG BLUEPRINTS
 * True multi-level bone trees (`torso -> neck -> head`, `torso -> upper -> lower`,
 * `torso -> wingInner -> wingOuter`, `torso -> tailBase -> tailTip`) measured
 * directly against each 2x2 anime sheet so every joint bends organically!
 * =========================================================================
 */
export const SHINOBI_MODULAR_RIG: ModularRigBlueprint = {
  id: 'shinobi',
  name: 'Shinobi Pemburu',
  subtitle: 'Rig 6-Tulang Modular · Kaki & Lengan Independen',
  sheetKey: 'shinobi',
  locomotionArchetype: 'shinobi',
  stageWidth: 210,
  stageHeight: 240,
  rootX: 104,
  rootY: 146,
  floorY: 228,
  facing: 'right',
  inkColor: '#12151E',
  shadowTint: [0.16, 0.2, 0.34],
  rimTint: [1.0, 0.96, 0.88],
  bones: [
    // Z1: Far Arm (mounted at torso's right-back shoulder socket)
    {
      id: 'armFar',
      label: 'Lengan Kiri (Belakang)',
      parentId: 'torso',
      partKey: 'bl',
      partSlot: 'body',
      socketX: 19,
      socketY: -44,
      anchorU: 0.22,
      anchorV: 0.2,
      width: 68,
      height: 54,
      restAngle: -18,
      zIndex: 10,
      depthShade: 0.72,
      jointFillColor: '#1E2738',
      jointRadius: 9,
      minAngle: -85,
      maxAngle: 75,
      mass: 1.0,
      stiffness: 18,
      damping: 3.4,
      detachable: false,
      boneLength: 42,
      boneDirDeg: 35,
    },
    // Z2: Far/Right Leg (front planted stance leg, mounted at pelvis hip-right)
    {
      id: 'legRight',
      label: 'Kaki Depan',
      parentId: 'torso',
      partKey: 'legRight',
      partSlot: 'tail',
      socketX: 6,
      socketY: -2,
      anchorU: 0.22,
      anchorV: 0.1,
      width: 58,
      height: 88,
      restAngle: 0,
      zIndex: 18,
      depthShade: 0.9,
      jointFillColor: '#252F42',
      jointRadius: 11,
      minAngle: -55,
      maxAngle: 55,
      mass: 1.4,
      stiffness: 22,
      damping: 3.8,
      detachable: false,
      boneLength: 74,
      boneDirDeg: 74,
    },
    // Z3: Near/Left Leg (back anchor leg, mounted at pelvis hip-left)
    {
      id: 'legLeft',
      label: 'Kaki Belakang',
      parentId: 'torso',
      partKey: 'legLeft',
      partSlot: 'tail',
      socketX: -4,
      socketY: -2,
      anchorU: 0.76,
      anchorV: 0.1,
      width: 58,
      height: 88,
      restAngle: 0,
      zIndex: 22,
      depthShade: 1.0,
      jointFillColor: '#252F42',
      jointRadius: 11,
      minAngle: -55,
      maxAngle: 55,
      mass: 1.4,
      stiffness: 22,
      damping: 3.8,
      detachable: false,
      boneLength: 74,
      boneDirDeg: 108,
    },
    // Z4: Torso (Root Pelvis pivot at waist bottom center so upper body leans naturally over hips)
    {
      id: 'torso',
      label: 'Tubuh & Zirah Dada',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.54,
      anchorV: 0.92,
      width: 78,
      height: 78,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#2A3448',
      jointRadius: 14,
      minAngle: -45,
      maxAngle: 45,
      mass: 3.2,
      stiffness: 28,
      damping: 4.5,
      detachable: false,
      boneLength: 56,
      boneDirDeg: -88,
    },
    // Z5: Head (neck stump at bottom-center-left of TL locks seamlessly onto torso collar!)
    {
      id: 'head',
      label: 'Kepala & Ikat Kepala',
      parentId: 'torso',
      partKey: 'tl',
      partSlot: 'head',
      socketX: 1,
      socketY: -62,
      anchorU: 0.44,
      anchorV: 0.88,
      width: 74,
      height: 72,
      restAngle: 0,
      zIndex: 40,
      depthShade: 1.0,
      jointFillColor: '#D99B72',
      jointRadius: 9,
      minAngle: -38,
      maxAngle: 42,
      mass: 1.1,
      stiffness: 24,
      damping: 3.6,
      detachable: true,
      boneLength: 42,
      boneDirDeg: -82,
    },
    // Z6: Near Weapon Arm (shoulder pauldron ball-joint at u=0.22,v=0.20 locks onto torso near-left shoulder!)
    {
      id: 'armNear',
      label: 'Lengan Senjata (Depan)',
      parentId: 'torso',
      partKey: 'bl',
      partSlot: 'body',
      socketX: -22,
      socketY: -47,
      anchorU: 0.22,
      anchorV: 0.2,
      width: 78,
      height: 62,
      restAngle: 4,
      zIndex: 50,
      depthShade: 1.0,
      jointFillColor: '#2B364A',
      jointRadius: 10,
      minAngle: -95,
      maxAngle: 80,
      mass: 1.2,
      stiffness: 20,
      damping: 3.2,
      detachable: true,
      boneLength: 50,
      boneDirDeg: 32,
    },
  ],
};

/**
 * KAKI BIRU · BERUANG BAJA RIMBA (12-Bone Hierarchical Modular Rig)
 * True multi-joint hierarchy:
 * - `torso -> neck -> head` (thick muscular cobalt bear neck + golden throat ruff)
 * - `torso -> armNear -> armNearLower` & `torso -> armFar -> armFarLower` (shoulder -> elbow -> steel claw)
 * - `torso -> legNear -> legNearLower` & `torso -> legFar -> legFarLower` (hip -> knee -> grounded paw)
 * - `torso -> tail`
 */
export const KAKI_BIRU_MODULAR_RIG: ModularRigBlueprint = {
  id: 'kaki_biru',
  name: 'Kaki Biru · Beruang Baja Rimba',
  subtitle: 'Rig 12-Tulang Hierarkis · Leher Beruang, Siku Cakar & Lutut Terartikulasi',
  sheetKey: 'kaki_biru',
  locomotionArchetype: 'heavy_bruiser',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 136,
  rootY: 146,
  floorY: 212,
  facing: 'left',
  inkColor: '#0E1320',
  shadowTint: [0.1, 0.16, 0.36],
  rimTint: [0.85, 0.95, 1.0],
  bones: [
    // Far Arm: shoulder -> elbow -> forearm claws
    ...buildSegmentedLimbPair({
      proximalId: 'armFar',
      distalId: 'armFarLower',
      proximalLabel: 'Lengan Atas Kanan',
      distalLabel: 'Cakar Kanan (Belakang)',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      socketX: -39,
      socketY: -36,
      fullW: 78,
      fullH: 82,
      rootRawU: 0.34,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.kaki_biru.arm,
      restAngle: 14,
      zIndex: 9,
      distalZIndex: 10,
      depthShade: 0.7,
      jointFillColor: '#13377A',
      proximalJointRadius: 12,
      distalJointRadius: 10,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-52, 62],
      distalLimits: [-55, 48],
      proximalMass: 1.0,
      distalMass: 0.9,
      stiffness: 19,
      damping: 3.3,
      proximalBoneLen: 30,
      distalBoneLen: 38,
      proximalDirDeg: 62,
      distalDirDeg: 132,
    }),
    // Far Hind Leg: hip -> knee -> paw
    ...buildSegmentedLimbPair({
      proximalId: 'legFar',
      distalId: 'legFarLower',
      proximalLabel: 'Paha Kanan',
      distalLabel: 'Betis Kanan',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: -14,
      socketY: -4,
      fullW: 66,
      fullH: 76,
      rootRawU: 0.54,
      rootRawV: 0.16,
      split: MONSTER_SEGMENT_SPECS.kaki_biru.leg,
      restAngle: 4,
      zIndex: 15,
      distalZIndex: 16,
      depthShade: 0.74,
      jointFillColor: '#143B82',
      proximalJointRadius: 13,
      distalJointRadius: 10,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-38, 38],
      distalLimits: [-42, 42],
      proximalMass: 1.1,
      distalMass: 0.9,
      stiffness: 24,
      damping: 4.0,
      proximalBoneLen: 32,
      distalBoneLen: 30,
      proximalDirDeg: 98,
      distalDirDeg: 88,
    }),
    // Spiky Blue Bear Tail
    {
      id: 'tail',
      label: 'Ekor Berduri',
      parentId: 'torso',
      partKey: 'tailOnly',
      partSlot: 'tail',
      socketX: 30,
      socketY: 2,
      anchorU: 0.14,
      anchorV: 0.38,
      width: 44,
      height: 36,
      jointKind: 'tail_root',
      restAngle: 0,
      zIndex: 19,
      depthShade: 0.9,
      jointFillColor: '#1A4FA8',
      jointRadius: 9,
      minAngle: -45,
      maxAngle: 45,
      mass: 0.6,
      stiffness: 15,
      damping: 2.5,
      detachable: true,
      boneLength: 32,
      boneDirDeg: 24,
    },
    // Near Hind Leg: hip -> knee -> paw
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Paha Kiri',
      distalLabel: 'Betis & Cakar Kaki Kiri',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: 16,
      socketY: -4,
      fullW: 72,
      fullH: 82,
      rootRawU: 0.54,
      rootRawV: 0.16,
      split: MONSTER_SEGMENT_SPECS.kaki_biru.leg,
      restAngle: -3,
      zIndex: 23,
      distalZIndex: 24,
      depthShade: 0.96,
      jointFillColor: '#1A4FA8',
      proximalJointRadius: 14,
      distalJointRadius: 11,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-40, 40],
      distalLimits: [-44, 44],
      proximalMass: 1.2,
      distalMass: 1.0,
      stiffness: 24,
      damping: 4.0,
      proximalBoneLen: 35,
      distalBoneLen: 32,
      proximalDirDeg: 96,
      distalDirDeg: 86,
    }),
    // Torso (Root)
    {
      id: 'torso',
      label: 'Zirah Bahu Kaki Biru',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.52,
      anchorV: 0.88,
      width: 118,
      height: 102,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#1C56B5',
      jointRadius: 18,
      minAngle: -38,
      maxAngle: 38,
      mass: 4.6,
      stiffness: 26,
      damping: 4.4,
      detachable: false,
      boneLength: 62,
      boneDirDeg: -96,
    },
    // Hierarchical Cervical Neck Bridge (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Berotot Beruang',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -8,
      socketY: -50,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 40,
      height: 32,
      jointKind: 'neck',
      neckStyle: {
        texture: 'fur',
        baseColor: '#1B56B8',
        shadowColor: '#11387D',
        highlightColor: '#4F8CF0',
        ruffColor: '#D98E32',
        ruffHighlight: '#F4B75B',
        baseWidth: 36,
        topWidth: 28,
        length: 16,
      },
      restAngle: 0,
      zIndex: 36,
      depthShade: 1.0,
      jointFillColor: '#174A9E',
      jointRadius: 15,
      minAngle: -22,
      maxAngle: 24,
      mass: 1.2,
      stiffness: 26,
      damping: 4.0,
      detachable: false,
      boneLength: 16,
      boneDirDeg: -158,
    },
    // Head attached to `neck` (sits low & grounded at world offset -20, -53 at rest)
    {
      id: 'head',
      label: 'Kepala & Moncong Beruang',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -12,
      socketY: -3,
      anchorU: 0.64,
      anchorV: 0.6,
      width: 82,
      height: 80,
      jointKind: 'neck',
      restAngle: -2,
      zIndex: 42,
      depthShade: 1.0,
      jointFillColor: '#174A9E',
      jointRadius: 15,
      minAngle: -28,
      maxAngle: 32,
      mass: 1.5,
      stiffness: 22,
      damping: 3.4,
      detachable: true,
      boneLength: 48,
      boneDirDeg: 175,
    },
    // Near Claw Arm: shoulder -> elbow -> spiked steel claw forearm
    ...buildSegmentedLimbPair({
      proximalId: 'armNear',
      distalId: 'armNearLower',
      proximalLabel: 'Bahu & Lengan Atas Baja',
      distalLabel: 'Lengan Cakar Baja',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      distalPartSlot: 'tail',
      socketX: 28,
      socketY: -40,
      fullW: 96,
      fullH: 100,
      rootRawU: 0.34,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.kaki_biru.arm,
      restAngle: 6,
      zIndex: 51,
      distalZIndex: 53,
      depthShade: 1.0,
      jointFillColor: '#1E5CC2',
      proximalJointRadius: 15,
      distalJointRadius: 12,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-62, 68],
      distalLimits: [-58, 52],
      proximalMass: 1.3,
      distalMass: 1.1,
      stiffness: 20,
      damping: 3.2,
      proximalDetachable: false,
      distalDetachable: true,
      proximalBoneLen: 38,
      distalBoneLen: 48,
      proximalDirDeg: 58,
      distalDirDeg: 132,
    }),
  ],
};

/**
 * KADAL BARA RIMBA (10-Bone Hierarchical Raptor Rig)
 * - `torso -> neck -> head` (flexible reptilian neck with gyroscopic head stabilization)
 * - `torso -> legNear -> legNearLower` & `torso -> legFar -> legFarLower` (digitigrade raptor knees)
 * - `torso -> tail -> tailTip` (2-segment whipping ember sickle tail)
 * - `torso -> armNear` (snappy raptor foreclaws)
 */
export const KADAL_BARA_MODULAR_RIG: ModularRigBlueprint = {
  id: 'kadal_bara',
  name: 'Kadal Bara Rimba',
  subtitle: 'Rig 10-Tulang Hierarkis · Leher Raptor, Lutut Pegas & Ekor 2-Ruas',
  sheetKey: 'kadal_bara',
  locomotionArchetype: 'raptor_biped',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 132,
  rootY: 146,
  floorY: 210,
  facing: 'left',
  inkColor: '#111612',
  shadowTint: [0.12, 0.24, 0.14],
  rimTint: [1.0, 0.88, 0.62],
  bones: [
    // 2-Segment Ember Sickle Tail (`torso -> tail -> tailTip`)
    ...buildSegmentedLimbPair({
      proximalId: 'tail',
      distalId: 'tailTip',
      proximalLabel: 'Pangkal Ekor Bara',
      distalLabel: 'Ujung Sabit Bara',
      parentId: 'torso',
      proximalPartKey: 'tailBase',
      distalPartKey: 'tailTip',
      partSlot: 'tail',
      socketX: 38,
      socketY: -2,
      fullW: 96,
      fullH: 66,
      rootRawU: 0.9,
      rootRawV: 0.7,
      split: MONSTER_SEGMENT_SPECS.kadal_bara.tail,
      flipX: true,
      restAngle: -6,
      zIndex: 11,
      distalZIndex: 12,
      depthShade: 0.96,
      jointFillColor: '#3B6432',
      proximalJointRadius: 11,
      distalJointRadius: 8,
      proximalJointKind: 'tail_root',
      distalJointKind: 'tail_mid',
      proximalLimits: [-42, 42],
      distalLimits: [-52, 52],
      proximalMass: 0.7,
      distalMass: 0.5,
      stiffness: 18,
      damping: 2.8,
      proximalDetachable: true,
      distalDetachable: true,
      proximalBoneLen: 38,
      distalBoneLen: 42,
      proximalDirDeg: -22,
      distalDirDeg: 18,
    }),
    // Far Raptor Hind Leg (`torso -> legFar -> legFarLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legFar',
      distalId: 'legFarLower',
      proximalLabel: 'Paha Kanan',
      distalLabel: 'Cakar Kaki Kanan',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: -4,
      socketY: 6,
      fullW: 56,
      fullH: 76,
      rootRawU: 0.56,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.kadal_bara.leg,
      restAngle: 6,
      zIndex: 15,
      distalZIndex: 16,
      depthShade: 0.74,
      jointFillColor: '#34582C',
      proximalJointRadius: 10,
      distalJointRadius: 8,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-42, 42],
      distalLimits: [-46, 46],
      proximalMass: 0.8,
      distalMass: 0.6,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 30,
      distalBoneLen: 34,
      proximalDirDeg: 85,
      distalDirDeg: 108,
    }),
    // Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Kadal Bara',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.54,
      anchorV: 0.62,
      width: 108,
      height: 80,
      flipX: true,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#3E6A34',
      jointRadius: 14,
      minAngle: -36,
      maxAngle: 36,
      mass: 2.8,
      stiffness: 26,
      damping: 4.2,
      detachable: false,
      boneLength: 52,
      boneDirDeg: -155,
    },
    // Near Raptor Hind Leg (`torso -> legNear -> legNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Paha Kiri',
      distalLabel: 'Cakar Kaki Kiri',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: 12,
      socketY: 8,
      fullW: 60,
      fullH: 80,
      rootRawU: 0.56,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.kadal_bara.leg,
      restAngle: -4,
      zIndex: 35,
      distalZIndex: 37,
      depthShade: 1.0,
      jointFillColor: '#3E6A34',
      proximalJointRadius: 11,
      distalJointRadius: 8,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-44, 44],
      distalLimits: [-48, 48],
      proximalMass: 0.85,
      distalMass: 0.65,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 32,
      distalBoneLen: 36,
      proximalDirDeg: 85,
      distalDirDeg: 108,
    }),
    // Raptor Forearm
    {
      id: 'armNear',
      label: 'Cakar Depan',
      parentId: 'torso',
      partKey: 'forearmOnly',
      partSlot: 'body',
      socketX: -20,
      socketY: 8,
      anchorU: 0.52,
      anchorV: 0.14,
      width: 34,
      height: 50,
      flipX: true,
      jointKind: 'shoulder',
      restAngle: 12,
      zIndex: 41,
      depthShade: 1.0,
      jointFillColor: '#3E6A34',
      jointRadius: 8,
      minAngle: -55,
      maxAngle: 55,
      mass: 0.6,
      stiffness: 18,
      damping: 3.0,
      detachable: false,
      boneLength: 36,
      boneDirDeg: 118,
    },
    // Reptilian Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Sisik Bara',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -30,
      socketY: -13,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 26,
      height: 28,
      jointKind: 'neck',
      neckStyle: {
        texture: 'scales',
        baseColor: '#48793C',
        shadowColor: '#2B4B24',
        highlightColor: '#78AD5B',
        ruffColor: '#56606B',
        ruffHighlight: '#85919E',
        baseWidth: 22,
        topWidth: 16,
        length: 16,
      },
      restAngle: 0,
      zIndex: 44,
      depthShade: 1.0,
      jointFillColor: '#3E6A34',
      jointRadius: 10,
      minAngle: -30,
      maxAngle: 32,
      mass: 0.7,
      stiffness: 24,
      damping: 3.4,
      detachable: false,
      boneLength: 15,
      boneDirDeg: -138,
    },
    // Raptor Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Kepala Berjambul Bara',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -10,
      socketY: -9,
      anchorU: 0.74,
      anchorV: 0.84,
      width: 82,
      height: 76,
      flipX: true,
      jointKind: 'neck',
      restAngle: 4,
      zIndex: 48,
      depthShade: 1.0,
      jointFillColor: '#3E6A34',
      jointRadius: 10,
      minAngle: -36,
      maxAngle: 38,
      mass: 1.0,
      stiffness: 22,
      damping: 3.3,
      detachable: true,
      boneLength: 48,
      boneDirDeg: 180,
    },
  ],
};

/**
 * LEMBAYUNG SUTRA · SELUANG KABUT (9-Bone Hierarchical Serpentine Rig)
 * - `torso -> neck -> head` (pearlescent scaled serpentine neck sealing torso opening)
 * - `torso -> armNear -> armNearLower` (front finned serpent limb)
 * - `torso -> legNear -> legNearLower` (rear finned serpent limb)
 * - `torso -> tail -> tailTip` (2-segment billowing violet silk fan tail)
 */
export const LEMBAYUNG_MODULAR_RIG: ModularRigBlueprint = {
  id: 'lembayung',
  name: 'Lembayung Sutra · Seluang Kabut',
  subtitle: 'Rig 9-Tulang Hierarkis · Leher Sisik Mutiara & Sirip Sutra 2-Ruas',
  sheetKey: 'lembayung',
  locomotionArchetype: 'serpentine_leviathan',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 132,
  rootY: 136,
  floorY: 212,
  facing: 'left',
  inkColor: '#181024',
  shadowTint: [0.22, 0.14, 0.34],
  rimTint: [1.0, 0.84, 0.98],
  bones: [
    // 2-Segment Silk Fan Tail (`torso -> tail -> tailTip`)
    ...buildSegmentedLimbPair({
      proximalId: 'tail',
      distalId: 'tailTip',
      proximalLabel: 'Pangkal Ekor Sisik',
      distalLabel: 'Kipas Ekor Sutra',
      parentId: 'torso',
      proximalPartKey: 'tailBase',
      distalPartKey: 'tailTip',
      partSlot: 'tail',
      socketX: 48,
      socketY: -8,
      fullW: 104,
      fullH: 108,
      rootRawU: 0.9,
      rootRawV: 0.8,
      split: MONSTER_SEGMENT_SPECS.lembayung.tail,
      flipX: true,
      restAngle: -4,
      zIndex: 13,
      distalZIndex: 14,
      depthShade: 0.98,
      jointFillColor: '#7C4DA6',
      proximalJointRadius: 11,
      distalJointRadius: 9,
      proximalJointKind: 'tail_root',
      distalJointKind: 'tail_mid',
      proximalLimits: [-42, 42],
      distalLimits: [-52, 52],
      proximalMass: 0.7,
      distalMass: 0.6,
      stiffness: 15,
      damping: 2.5,
      proximalDetachable: true,
      distalDetachable: true,
      proximalBoneLen: 40,
      distalBoneLen: 52,
      proximalDirDeg: -26,
      distalDirDeg: -42,
    }),
    // Rear Finned Leg (`torso -> legNear -> legNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Pangkal Tungkai Belakang',
      distalLabel: 'Cakar Sirip Belakang',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: 18,
      socketY: 16,
      fullW: 68,
      fullH: 76,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.lembayung.leg,
      restAngle: -6,
      zIndex: 18,
      distalZIndex: 19,
      depthShade: 0.78,
      jointFillColor: '#5B4B7A',
      proximalJointRadius: 10,
      distalJointRadius: 8,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-42, 42],
      distalLimits: [-46, 46],
      proximalMass: 0.8,
      distalMass: 0.6,
      stiffness: 20,
      damping: 3.3,
      proximalBoneLen: 28,
      distalBoneLen: 34,
      proximalDirDeg: 78,
      distalDirDeg: 116,
    }),
    // Serpentine Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Sutra Kabut',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.5,
      anchorV: 0.56,
      width: 118,
      height: 106,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#6D5594',
      jointRadius: 14,
      minAngle: -32,
      maxAngle: 32,
      mass: 3.4,
      stiffness: 24,
      damping: 4.0,
      detachable: false,
      boneLength: 60,
      boneDirDeg: -145,
    },
    // Front Finned Arm (`torso -> armNear -> armNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'armNear',
      distalId: 'armNearLower',
      proximalLabel: 'Pangkal Tungkai Depan',
      distalLabel: 'Cakar Sirip Depan',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: -24,
      socketY: 14,
      fullW: 72,
      fullH: 80,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.lembayung.leg,
      restAngle: 6,
      zIndex: 37,
      distalZIndex: 39,
      depthShade: 1.0,
      jointFillColor: '#6D5594',
      proximalJointRadius: 11,
      distalJointRadius: 9,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-48, 48],
      distalLimits: [-50, 50],
      proximalMass: 0.85,
      distalMass: 0.65,
      stiffness: 20,
      damping: 3.3,
      proximalBoneLen: 30,
      distalBoneLen: 36,
      proximalDirDeg: 78,
      distalDirDeg: 118,
    }),
    // Serpentine Scaled Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Sisik Sutra',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -40,
      socketY: -22,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 28,
      height: 30,
      jointKind: 'neck',
      neckStyle: {
        texture: 'scales',
        baseColor: '#DDD6FE',
        shadowColor: '#6D5594',
        highlightColor: '#F5F3FF',
        ruffColor: '#C084FC',
        ruffHighlight: '#F0ABFC',
        baseWidth: 24,
        topWidth: 18,
        length: 16,
      },
      restAngle: 0,
      zIndex: 43,
      depthShade: 1.0,
      jointFillColor: '#9D7AD0',
      jointRadius: 12,
      minAngle: -32,
      maxAngle: 32,
      mass: 0.8,
      stiffness: 22,
      damping: 3.2,
      detachable: false,
      boneLength: 15,
      boneDirDeg: -122,
    },
    // Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Kepala & Sirip Mahkota',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -6,
      socketY: -10,
      anchorU: 0.44,
      anchorV: 0.84,
      width: 96,
      height: 86,
      jointKind: 'neck',
      restAngle: 0,
      zIndex: 48,
      depthShade: 1.0,
      jointFillColor: '#C4B5FD',
      jointRadius: 11,
      minAngle: -34,
      maxAngle: 34,
      mass: 1.1,
      stiffness: 22,
      damping: 3.2,
      detachable: true,
      boneLength: 52,
      boneDirDeg: 175,
    },
  ],
};

/**
 * SURYA GUNTUR · HARIMAU PETIR (11-Bone Hierarchical Thunder Tiger Rig)
 * - `torso -> neck -> head` (striped royal-blue feline neck + cream-gold mane ruff)
 * - `torso -> armNear -> armNearLower` & `torso -> armFar -> armFarLower` (elbow -> golden thunder bracer)
 * - `torso -> legNear -> legNearLower` (coiled haunch -> armored hind paw)
 * - `torso -> tail -> tailTip` (2-segment S-curve whipping thunder tail)
 */
export const SURYA_GUNTUR_MODULAR_RIG: ModularRigBlueprint = {
  id: 'surya_guntur',
  name: 'Surya Guntur · Harimau Petir',
  subtitle: 'Rig 11-Tulang Hierarkis · Leher Surai Petir, Siku Cakar & Cambuk 2-Ruas',
  sheetKey: 'surya_guntur',
  locomotionArchetype: 'agile_quadruped',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 134,
  rootY: 148,
  floorY: 212,
  facing: 'left',
  inkColor: '#0C1222',
  shadowTint: [0.1, 0.16, 0.36],
  rimTint: [1.0, 0.94, 0.56],
  bones: [
    // 2-Segment Whipping Thunder Tail (`torso -> tail -> tailTip`)
    ...buildSegmentedLimbPair({
      proximalId: 'tail',
      distalId: 'tailTip',
      proximalLabel: 'Pangkal Ekor Petir',
      distalLabel: 'Bilah Cambuk Petir',
      parentId: 'torso',
      proximalPartKey: 'tailBase',
      distalPartKey: 'tailTip',
      partSlot: 'tail',
      socketX: 30,
      socketY: -10,
      fullW: 100,
      fullH: 98,
      rootRawU: 0.1,
      rootRawV: 0.32,
      split: MONSTER_SEGMENT_SPECS.surya_guntur.tail,
      restAngle: -8,
      zIndex: 9,
      distalZIndex: 10,
      depthShade: 0.95,
      jointFillColor: '#1E3A8A',
      proximalJointRadius: 10,
      distalJointRadius: 8,
      proximalJointKind: 'tail_root',
      distalJointKind: 'tail_mid',
      proximalLimits: [-46, 46],
      distalLimits: [-56, 56],
      proximalMass: 0.65,
      distalMass: 0.45,
      stiffness: 16,
      damping: 2.5,
      proximalDetachable: true,
      distalDetachable: true,
      proximalBoneLen: 52,
      distalBoneLen: 46,
      proximalDirDeg: 42,
      distalDirDeg: -52,
    }),
    // Far Claw Arm (`torso -> armFar -> armFarLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'armFar',
      distalId: 'armFarLower',
      proximalLabel: 'Bahu Kanan (Belakang)',
      distalLabel: 'Cakar Kanan (Belakang)',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      socketX: -34,
      socketY: -30,
      fullW: 82,
      fullH: 86,
      rootRawU: 0.36,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.surya_guntur.arm,
      flipX: true,
      restAngle: 10,
      zIndex: 13,
      distalZIndex: 14,
      depthShade: 0.72,
      jointFillColor: '#172E6E',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-52, 60],
      distalLimits: [-52, 48],
      proximalMass: 1.0,
      distalMass: 0.8,
      stiffness: 20,
      damping: 3.3,
      proximalBoneLen: 30,
      distalBoneLen: 40,
      proximalDirDeg: 95,
      distalDirDeg: 126,
    }),
    // Rear Haunch Leg (`torso -> legNear -> legNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Paha Belakang',
      distalLabel: 'Cakar Belakang',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      socketX: 16,
      socketY: -4,
      fullW: 78,
      fullH: 82,
      rootRawU: 0.36,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.surya_guntur.arm,
      flipX: true,
      restAngle: -10,
      zIndex: 20,
      distalZIndex: 21,
      depthShade: 0.82,
      jointFillColor: '#1A347C',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-40, 40],
      distalLimits: [-46, 46],
      proximalMass: 1.1,
      distalMass: 0.85,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 28,
      distalBoneLen: 38,
      proximalDirDeg: 95,
      distalDirDeg: 118,
    }),
    // Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Surai Petir',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.5,
      anchorV: 0.9,
      width: 114,
      height: 102,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#1E40AF',
      jointRadius: 17,
      minAngle: -36,
      maxAngle: 36,
      mass: 4.0,
      stiffness: 26,
      damping: 4.2,
      detachable: false,
      boneLength: 64,
      boneDirDeg: -92,
    },
    // Thunder Tiger Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Surai Guntur',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -6,
      socketY: -62,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 34,
      height: 30,
      jointKind: 'neck',
      neckStyle: {
        texture: 'fur',
        baseColor: '#2544A8',
        shadowColor: '#14276B',
        highlightColor: '#4F77E8',
        ruffColor: '#FDE68A',
        ruffHighlight: '#FEF9C3',
        baseWidth: 28,
        topWidth: 22,
        length: 16,
      },
      restAngle: 0,
      zIndex: 38,
      depthShade: 1.0,
      jointFillColor: '#1E40AF',
      jointRadius: 13,
      minAngle: -28,
      maxAngle: 28,
      mass: 1.0,
      stiffness: 24,
      damping: 3.5,
      detachable: false,
      boneLength: 15,
      boneDirDeg: -98,
    },
    // Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Kepala & Taring Petir',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -2,
      socketY: -14,
      anchorU: 0.64,
      anchorV: 0.8,
      width: 96,
      height: 92,
      jointKind: 'neck',
      restAngle: -4,
      zIndex: 43,
      depthShade: 1.0,
      jointFillColor: '#1E40AF',
      jointRadius: 13,
      minAngle: -34,
      maxAngle: 36,
      mass: 1.4,
      stiffness: 22,
      damping: 3.4,
      detachable: true,
      boneLength: 54,
      boneDirDeg: 175,
    },
    // Near Lightning Claw Arm (`torso -> armNear -> armNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'armNear',
      distalId: 'armNearLower',
      proximalLabel: 'Bahu & Lengan Atas Petir',
      distalLabel: 'Lengan Cakar Petir',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      socketX: 30,
      socketY: -34,
      fullW: 88,
      fullH: 92,
      rootRawU: 0.36,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.surya_guntur.arm,
      flipX: true,
      restAngle: 4,
      zIndex: 50,
      distalZIndex: 52,
      depthShade: 1.0,
      jointFillColor: '#1E40AF',
      proximalJointRadius: 14,
      distalJointRadius: 11,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-60, 66],
      distalLimits: [-56, 52],
      proximalMass: 1.15,
      distalMass: 0.95,
      stiffness: 20,
      damping: 3.2,
      proximalDetachable: false,
      distalDetachable: true,
      proximalBoneLen: 32,
      distalBoneLen: 44,
      proximalDirDeg: 95,
      distalDirDeg: 128,
    }),
  ],
};

/**
 * RAJA BARA PURBA · NAGA URAT BUMI (9-Bone Hierarchical Elder Dragon Rig)
 * - `torso -> neck -> head` (armored obsidian magma dragon neck)
 * - `torso -> wingNear -> wingNearOuter` & `torso -> wingFar -> wingFarOuter` (2-stage dragon wing beats)
 * - `torso -> tail -> tailTip` (2-segment curved volcanic blade tail)
 */
export const RAJA_BARA_MODULAR_RIG: ModularRigBlueprint = {
  id: 'raja_bara',
  name: 'Raja Bara Purba · Naga Urat Bumi',
  subtitle: 'Rig 9-Tulang Hierarkis · Leher Magma, Sayap 2-Tahap & Bilah Ekor',
  sheetKey: 'raja_bara',
  locomotionArchetype: 'winged_predator',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 132,
  rootY: 168,
  floorY: 214,
  facing: 'left',
  inkColor: '#140A0B',
  shadowTint: [0.24, 0.08, 0.08],
  rimTint: [1.0, 0.72, 0.28],
  bones: [
    // Far Dragon Wing (`torso -> wingFar -> wingFarOuter`)
    ...buildSegmentedLimbPair({
      proximalId: 'wingFar',
      distalId: 'wingFarOuter',
      proximalLabel: 'Pangkal Sayap Kanan',
      distalLabel: 'Membran Sayap Kanan',
      parentId: 'torso',
      proximalPartKey: 'wingInner',
      distalPartKey: 'wingOuter',
      partSlot: 'body',
      socketX: -18,
      socketY: -66,
      fullW: 116,
      fullH: 110,
      rootRawU: 0.9,
      rootRawV: 0.82,
      split: MONSTER_SEGMENT_SPECS.raja_bara.wing,
      flipX: false,
      restAngle: -8,
      zIndex: 9,
      distalZIndex: 10,
      depthShade: 0.72,
      jointFillColor: '#451212',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'wing_shoulder',
      distalJointKind: 'wing_wrist',
      proximalLimits: [-44, 38],
      distalLimits: [-48, 44],
      proximalMass: 1.0,
      distalMass: 0.8,
      stiffness: 18,
      damping: 3.0,
      proximalBoneLen: 58,
      distalBoneLen: 56,
      proximalDirDeg: -130,
      distalDirDeg: 170,
    }),
    // 2-Segment Magma Blade Tail (`torso -> tail -> tailTip`)
    ...buildSegmentedLimbPair({
      proximalId: 'tail',
      distalId: 'tailTip',
      proximalLabel: 'Pangkal Ekor Vulkanik',
      distalLabel: 'Bilah Magma Ekor',
      parentId: 'torso',
      proximalPartKey: 'tailBase',
      distalPartKey: 'tailTip',
      partSlot: 'tail',
      socketX: 28,
      socketY: -22,
      fullW: 102,
      fullH: 104,
      rootRawU: 0.72,
      rootRawV: 0.14,
      split: MONSTER_SEGMENT_SPECS.raja_bara.tail,
      flipX: true,
      restAngle: -6,
      zIndex: 15,
      distalZIndex: 17,
      depthShade: 0.96,
      jointFillColor: '#4C1313',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'tail_root',
      distalJointKind: 'tail_mid',
      proximalLimits: [-42, 42],
      distalLimits: [-50, 50],
      proximalMass: 0.95,
      distalMass: 0.7,
      stiffness: 17,
      damping: 2.8,
      proximalDetachable: true,
      distalDetachable: true,
      proximalBoneLen: 64,
      distalBoneLen: 52,
      proximalDirDeg: 68,
      distalDirDeg: -132,
    }),
    // Magma Core Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Inti Magma',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.5,
      anchorV: 0.92,
      width: 110,
      height: 114,
      flipX: true,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#581515',
      jointRadius: 18,
      minAngle: -32,
      maxAngle: 32,
      mass: 5.0,
      stiffness: 28,
      damping: 4.5,
      detachable: false,
      boneLength: 76,
      boneDirDeg: -92,
    },
    // Near Dragon Wing (`torso -> wingNear -> wingNearOuter`)
    ...buildSegmentedLimbPair({
      proximalId: 'wingNear',
      distalId: 'wingNearOuter',
      proximalLabel: 'Pangkal Sayap Magma',
      distalLabel: 'Membran Sayap Magma',
      parentId: 'torso',
      proximalPartKey: 'wingInner',
      distalPartKey: 'wingOuter',
      partSlot: 'body',
      socketX: 22,
      socketY: -64,
      fullW: 124,
      fullH: 116,
      rootRawU: 0.9,
      rootRawV: 0.82,
      split: MONSTER_SEGMENT_SPECS.raja_bara.wing,
      flipX: true,
      restAngle: 6,
      zIndex: 39,
      distalZIndex: 41,
      depthShade: 1.0,
      jointFillColor: '#581515',
      proximalJointRadius: 13,
      distalJointRadius: 10,
      proximalJointKind: 'wing_shoulder',
      distalJointKind: 'wing_wrist',
      proximalLimits: [-38, 44],
      distalLimits: [-46, 48],
      proximalMass: 1.1,
      distalMass: 0.9,
      stiffness: 18,
      damping: 3.0,
      proximalDetachable: false,
      distalDetachable: true,
      proximalBoneLen: 62,
      distalBoneLen: 60,
      proximalDirDeg: -52,
      distalDirDeg: 10,
    }),
    // Volcanic Dragon Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Zirah Magma',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -8,
      socketY: -78,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 34,
      height: 32,
      jointKind: 'neck',
      neckStyle: {
        texture: 'magma',
        baseColor: '#4A1818',
        shadowColor: '#260B0C',
        highlightColor: '#8A2B24',
        ruffColor: '#F97316',
        ruffHighlight: '#FDE047',
        baseWidth: 28,
        topWidth: 22,
        length: 18,
      },
      restAngle: 0,
      zIndex: 47,
      depthShade: 1.0,
      jointFillColor: '#581515',
      jointRadius: 13,
      minAngle: -28,
      maxAngle: 30,
      mass: 1.2,
      stiffness: 24,
      damping: 3.6,
      detachable: false,
      boneLength: 17,
      boneDirDeg: -104,
    },
    // Dragon Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Mahkota Tanduk Naga',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -4,
      socketY: -16,
      anchorU: 0.62,
      anchorV: 0.86,
      width: 96,
      height: 92,
      flipX: true,
      jointKind: 'neck',
      restAngle: -4,
      zIndex: 52,
      depthShade: 1.0,
      jointFillColor: '#581515',
      jointRadius: 13,
      minAngle: -32,
      maxAngle: 36,
      mass: 1.6,
      stiffness: 22,
      damping: 3.4,
      detachable: true,
      boneLength: 56,
      boneDirDeg: 175,
    },
  ],
};

/**
 * TANDUK EMBUN · RUSA KRISTAL BEKU (12-Bone Hierarchical Crystal Stag Rig)
 * - `torso -> neck -> head` (regal frosted fur neck + ice crystal ruff)
 * - `torso -> armNear -> armNearLower` & `torso -> armFar -> armFarLower` (shoulder -> crystal carpus -> hoof)
 * - `torso -> legNear -> legNearLower` & `torso -> legFar -> legFarLower` (haunch -> stifle -> glacial hoof)
 * - `torso -> tail`
 */
export const TANDUK_EMBUN_MODULAR_RIG: ModularRigBlueprint = {
  id: 'tanduk_embun',
  name: 'Tanduk Embun · Rusa Kristal Beku',
  subtitle: 'Rig 12-Tulang Hierarkis · Leher Kristal, Lutut Rusa & Kuku Glacial',
  sheetKey: 'tanduk_embun',
  locomotionArchetype: 'agile_quadruped',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 136,
  rootY: 148,
  floorY: 212,
  facing: 'left',
  inkColor: '#0E1C2E',
  shadowTint: [0.16, 0.34, 0.52],
  rimTint: [0.92, 0.99, 1.0],
  bones: [
    // Far Crystal Foreleg (`torso -> armFar -> armFarLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'armFar',
      distalId: 'armFarLower',
      proximalLabel: 'Bahu Depan Kanan',
      distalLabel: 'Kuku Depan Kanan',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      socketX: -34,
      socketY: -26,
      fullW: 58,
      fullH: 84,
      rootRawU: 0.54,
      rootRawV: 0.1,
      split: MONSTER_SEGMENT_SPECS.tanduk_embun.arm,
      restAngle: 12,
      zIndex: 9,
      distalZIndex: 10,
      depthShade: 0.72,
      jointFillColor: '#8BC5E8',
      proximalJointRadius: 10,
      distalJointRadius: 8,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-48, 56],
      distalLimits: [-52, 46],
      proximalMass: 0.85,
      distalMass: 0.7,
      stiffness: 20,
      damping: 3.3,
      proximalBoneLen: 28,
      distalBoneLen: 42,
      proximalDirDeg: 80,
      distalDirDeg: 112,
    }),
    // Far Hind Leg (`torso -> legFar -> legFarLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legFar',
      distalId: 'legFarLower',
      proximalLabel: 'Paha Belakang Kanan',
      distalLabel: 'Kuku Belakang Kanan',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: -12,
      socketY: -4,
      fullW: 58,
      fullH: 82,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.tanduk_embun.leg,
      restAngle: 5,
      zIndex: 15,
      distalZIndex: 16,
      depthShade: 0.76,
      jointFillColor: '#8BC5E8',
      proximalJointRadius: 11,
      distalJointRadius: 8,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-38, 38],
      distalLimits: [-44, 44],
      proximalMass: 0.9,
      distalMass: 0.7,
      stiffness: 24,
      damping: 4.0,
      proximalBoneLen: 32,
      distalBoneLen: 34,
      proximalDirDeg: 90,
      distalDirDeg: 96,
    }),
    // Crystal Tail
    {
      id: 'tail',
      label: 'Ekor Kristal Embun',
      parentId: 'torso',
      partKey: 'tailOnly',
      partSlot: 'tail',
      socketX: 30,
      socketY: -4,
      anchorU: 0.14,
      anchorV: 0.68,
      width: 54,
      height: 54,
      jointKind: 'tail_root',
      restAngle: -4,
      zIndex: 19,
      depthShade: 0.94,
      jointFillColor: '#CBEAFE',
      jointRadius: 9,
      minAngle: -45,
      maxAngle: 45,
      mass: 0.7,
      stiffness: 16,
      damping: 2.6,
      detachable: true,
      boneLength: 40,
      boneDirDeg: -22,
    },
    // Near Hind Leg (`torso -> legNear -> legNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Paha Belakang Kiri',
      distalLabel: 'Kuku Belakang Kiri',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: 16,
      socketY: -4,
      fullW: 62,
      fullH: 86,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.tanduk_embun.leg,
      restAngle: -3,
      zIndex: 23,
      distalZIndex: 24,
      depthShade: 0.98,
      jointFillColor: '#A8D8F5',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-40, 40],
      distalLimits: [-44, 44],
      proximalMass: 0.95,
      distalMass: 0.75,
      stiffness: 24,
      damping: 4.0,
      proximalBoneLen: 34,
      distalBoneLen: 36,
      proximalDirDeg: 88,
      distalDirDeg: 95,
    }),
    // Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Kristal Embun',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.48,
      anchorV: 0.92,
      width: 112,
      height: 102,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#B8E1FA',
      jointRadius: 16,
      minAngle: -34,
      maxAngle: 34,
      mass: 4.1,
      stiffness: 26,
      damping: 4.3,
      detachable: false,
      boneLength: 66,
      boneDirDeg: -92,
    },
    // Crystal Stag Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Bulu Embun',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -6,
      socketY: -62,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 32,
      height: 30,
      jointKind: 'neck',
      neckStyle: {
        texture: 'crystal',
        baseColor: '#BCE3FA',
        shadowColor: '#6EAAD6',
        highlightColor: '#F0F9FF',
        ruffColor: '#E0F2FE',
        ruffHighlight: '#FFFFFF',
        baseWidth: 26,
        topWidth: 20,
        length: 16,
      },
      restAngle: 0,
      zIndex: 38,
      depthShade: 1.0,
      jointFillColor: '#B8E1FA',
      jointRadius: 12,
      minAngle: -26,
      maxAngle: 28,
      mass: 0.95,
      stiffness: 24,
      damping: 3.5,
      detachable: false,
      boneLength: 15,
      boneDirDeg: -96,
    },
    // Crystal Antler Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Mahkota Tanduk Kristal',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -2,
      socketY: -14,
      anchorU: 0.56,
      anchorV: 0.88,
      width: 96,
      height: 104,
      jointKind: 'neck',
      restAngle: -2,
      zIndex: 43,
      depthShade: 1.0,
      jointFillColor: '#B8E1FA',
      jointRadius: 12,
      minAngle: -30,
      maxAngle: 34,
      mass: 1.4,
      stiffness: 22,
      damping: 3.4,
      detachable: true,
      boneLength: 56,
      boneDirDeg: 175,
    },
    // Near Crystal Foreleg (`torso -> armNear -> armNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'armNear',
      distalId: 'armNearLower',
      proximalLabel: 'Bahu Pelat Embun',
      distalLabel: 'Lengan Kuku Embun',
      parentId: 'torso',
      proximalPartKey: 'upperArm',
      distalPartKey: 'lowerArm',
      partSlot: 'body',
      socketX: 30,
      socketY: -28,
      fullW: 66,
      fullH: 92,
      rootRawU: 0.54,
      rootRawV: 0.1,
      split: MONSTER_SEGMENT_SPECS.tanduk_embun.arm,
      restAngle: 4,
      zIndex: 51,
      distalZIndex: 53,
      depthShade: 1.0,
      jointFillColor: '#A8D8F5',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'shoulder',
      distalJointKind: 'elbow',
      proximalLimits: [-56, 62],
      distalLimits: [-56, 48],
      proximalMass: 1.0,
      distalMass: 0.85,
      stiffness: 20,
      damping: 3.2,
      proximalDetachable: false,
      distalDetachable: true,
      proximalBoneLen: 32,
      distalBoneLen: 46,
      proximalDirDeg: 78,
      distalDirDeg: 114,
    }),
  ],
};

/**
 * GAGAK CADAS LEMBAH (12-Bone Hierarchical Avian Predator Rig)
 * - `torso -> neck -> head` (feathered slate-ochre avian neck with head stabilization)
 * - `torso -> wingNear -> wingNearOuter` & `torso -> wingFar -> wingFarOuter` (2-stage avian wing flap)
 * - `torso -> legNear -> legNearLower` & `torso -> legFar -> legFarLower` (feathered drumstick -> talon ankle)
 * - `torso -> tail`
 */
export const GAGAK_CADAS_MODULAR_RIG: ModularRigBlueprint = {
  id: 'gagak_cadas',
  name: 'Gagak Cadas Lembah',
  subtitle: 'Rig 12-Tulang Hierarkis · Leher Unggas, Sayap 2-Tahap & Cakar Tebing',
  sheetKey: 'gagak_cadas',
  locomotionArchetype: 'winged_predator',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 132,
  rootY: 142,
  floorY: 210,
  facing: 'left',
  inkColor: '#13161B',
  shadowTint: [0.18, 0.2, 0.24],
  rimTint: [0.98, 0.86, 0.64],
  bones: [
    // Far Rock Wing (`torso -> wingFar -> wingFarOuter`)
    ...buildSegmentedLimbPair({
      proximalId: 'wingFar',
      distalId: 'wingFarOuter',
      proximalLabel: 'Pangkal Sayap Kanan',
      distalLabel: 'Bulu Primer Kanan',
      parentId: 'torso',
      proximalPartKey: 'wingInner',
      distalPartKey: 'wingOuter',
      partSlot: 'body',
      socketX: -20,
      socketY: -42,
      fullW: 102,
      fullH: 86,
      rootRawU: 0.92,
      rootRawV: 0.24,
      split: MONSTER_SEGMENT_SPECS.gagak_cadas.wing,
      flipX: false,
      restAngle: 12,
      zIndex: 9,
      distalZIndex: 10,
      depthShade: 0.72,
      jointFillColor: '#3D444E',
      proximalJointRadius: 10,
      distalJointRadius: 8,
      proximalJointKind: 'wing_shoulder',
      distalJointKind: 'wing_wrist',
      proximalLimits: [-42, 38],
      distalLimits: [-48, 44],
      proximalMass: 0.7,
      distalMass: 0.55,
      stiffness: 18,
      damping: 3.0,
      proximalBoneLen: 44,
      distalBoneLen: 46,
      proximalDirDeg: 176,
      distalDirDeg: 142,
    }),
    // Fan Rock-Feather Tail
    {
      id: 'tail',
      label: 'Ekor Kipas Cadas',
      parentId: 'torso',
      partKey: 'tailOnly',
      partSlot: 'tail',
      socketX: 28,
      socketY: -6,
      anchorU: 0.5,
      anchorV: 0.08,
      width: 52,
      height: 70,
      jointKind: 'tail_root',
      restAngle: -42,
      zIndex: 14,
      depthShade: 0.9,
      jointFillColor: '#3E454F',
      jointRadius: 10,
      minAngle: -40,
      maxAngle: 40,
      mass: 0.8,
      stiffness: 17,
      damping: 2.8,
      detachable: true,
      boneLength: 52,
      boneDirDeg: 45,
    },
    // Far Talon Leg (`torso -> legFar -> legFarLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legFar',
      distalId: 'legFarLower',
      proximalLabel: 'Paha Unggas Kanan',
      distalLabel: 'Cakar Kanan',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: -8,
      socketY: -4,
      fullW: 52,
      fullH: 76,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.gagak_cadas.leg,
      restAngle: 6,
      zIndex: 17,
      distalZIndex: 18,
      depthShade: 0.75,
      jointFillColor: '#383F49',
      proximalJointRadius: 9,
      distalJointRadius: 7,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-38, 38],
      distalLimits: [-44, 44],
      proximalMass: 0.7,
      distalMass: 0.55,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 30,
      distalBoneLen: 32,
      proximalDirDeg: 78,
      distalDirDeg: 112,
    }),
    // Avian Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Unggas Cadas',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.48,
      anchorV: 0.88,
      width: 92,
      height: 86,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#434B56',
      jointRadius: 14,
      minAngle: -34,
      maxAngle: 34,
      mass: 2.6,
      stiffness: 25,
      damping: 4.1,
      detachable: false,
      boneLength: 56,
      boneDirDeg: -96,
    },
    // Near Talon Leg (`torso -> legNear -> legNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Paha Unggas Kiri',
      distalLabel: 'Cakar Kiri',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: 12,
      socketY: -2,
      fullW: 56,
      fullH: 80,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.gagak_cadas.leg,
      restAngle: -4,
      zIndex: 35,
      distalZIndex: 37,
      depthShade: 1.0,
      jointFillColor: '#434B56',
      proximalJointRadius: 10,
      distalJointRadius: 7,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-40, 40],
      distalLimits: [-46, 46],
      proximalMass: 0.75,
      distalMass: 0.6,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 32,
      distalBoneLen: 34,
      proximalDirDeg: 78,
      distalDirDeg: 112,
    }),
    // Near Rock Wing (`torso -> wingNear -> wingNearOuter`)
    ...buildSegmentedLimbPair({
      proximalId: 'wingNear',
      distalId: 'wingNearOuter',
      proximalLabel: 'Pangkal Sayap Tebing',
      distalLabel: 'Bulu Primer Tebing',
      parentId: 'torso',
      proximalPartKey: 'wingInner',
      distalPartKey: 'wingOuter',
      partSlot: 'body',
      socketX: 20,
      socketY: -44,
      fullW: 110,
      fullH: 92,
      rootRawU: 0.92,
      rootRawV: 0.24,
      split: MONSTER_SEGMENT_SPECS.gagak_cadas.wing,
      flipX: true,
      restAngle: -14,
      zIndex: 41,
      distalZIndex: 43,
      depthShade: 1.0,
      jointFillColor: '#48505C',
      proximalJointRadius: 11,
      distalJointRadius: 8,
      proximalJointKind: 'wing_shoulder',
      distalJointKind: 'wing_wrist',
      proximalLimits: [-42, 44],
      distalLimits: [-48, 48],
      proximalMass: 0.8,
      distalMass: 0.65,
      stiffness: 18,
      damping: 3.0,
      proximalDetachable: false,
      distalDetachable: true,
      proximalBoneLen: 48,
      distalBoneLen: 50,
      proximalDirDeg: 4,
      distalDirDeg: 38,
    }),
    // Feathered Avian Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Bulu Cadas',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -9,
      socketY: -52,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 26,
      height: 26,
      jointKind: 'neck',
      neckStyle: {
        texture: 'feathers',
        baseColor: '#545E6A',
        shadowColor: '#2D343D',
        highlightColor: '#8B95A3',
        ruffColor: '#C88236',
        ruffHighlight: '#E6A85C',
        baseWidth: 24,
        topWidth: 18,
        length: 14,
      },
      restAngle: 0,
      zIndex: 46,
      depthShade: 1.0,
      jointFillColor: '#565F6B',
      jointRadius: 10,
      minAngle: -28,
      maxAngle: 30,
      mass: 0.7,
      stiffness: 24,
      damping: 3.5,
      detachable: false,
      boneLength: 14,
      boneDirDeg: -112,
    },
    // Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Paruh Cadas',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -5,
      socketY: -12,
      anchorU: 0.56,
      anchorV: 0.84,
      width: 78,
      height: 74,
      jointKind: 'neck',
      restAngle: 2,
      zIndex: 50,
      depthShade: 1.0,
      jointFillColor: '#565F6B',
      jointRadius: 10,
      minAngle: -32,
      maxAngle: 34,
      mass: 0.95,
      stiffness: 22,
      damping: 3.3,
      detachable: true,
      boneLength: 46,
      boneDirDeg: 180,
    },
  ],
};

/**
 * BAYANG RIMBA · BURUNG HANTU SABIT (13-Bone Hierarchical Canopy Owl Rig)
 * - `torso -> neck -> head` (supple nocturnal owl neck with emerald plumage collar)
 * - `torso -> wingNear -> wingNearOuter` & `torso -> wingFar -> wingFarOuter` (2-stage sickle-feather wings)
 * - `torso -> legNear -> legNearLower` & `torso -> legFar -> legFarLower` (feathered leg -> hooked talons)
 * - `torso -> tail -> tailTip` (2-segment curving nocturnal plume tail)
 */
export const BAYANG_RIMBA_MODULAR_RIG: ModularRigBlueprint = {
  id: 'bayang_rimba',
  name: 'Bayang Rimba · Burung Hantu Sabit',
  subtitle: 'Rig 13-Tulang Hierarkis · Leher Burung Hantu, Sayap Sabit 2-Tahap & Ekor 2-Ruas',
  sheetKey: 'bayang_rimba',
  locomotionArchetype: 'winged_predator',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 132,
  rootY: 146,
  floorY: 212,
  facing: 'left',
  inkColor: '#0B1018',
  shadowTint: [0.08, 0.18, 0.22],
  rimTint: [0.46, 0.98, 0.78],
  bones: [
    // Far Sickle Wing (`torso -> wingFar -> wingFarOuter`)
    ...buildSegmentedLimbPair({
      proximalId: 'wingFar',
      distalId: 'wingFarOuter',
      proximalLabel: 'Pangkal Sayap Kanan',
      distalLabel: 'Bulu Sabit Kanan',
      parentId: 'torso',
      proximalPartKey: 'wingInner',
      distalPartKey: 'wingOuter',
      partSlot: 'body',
      socketX: -28,
      socketY: -46,
      fullW: 118,
      fullH: 108,
      rootRawU: 0.92,
      rootRawV: 0.26,
      split: MONSTER_SEGMENT_SPECS.bayang_rimba.wing,
      flipX: false,
      restAngle: 10,
      zIndex: 9,
      distalZIndex: 10,
      depthShade: 0.72,
      jointFillColor: '#1E2538',
      proximalJointRadius: 12,
      distalJointRadius: 9,
      proximalJointKind: 'wing_shoulder',
      distalJointKind: 'wing_wrist',
      proximalLimits: [-44, 38],
      distalLimits: [-50, 46],
      proximalMass: 0.9,
      distalMass: 0.7,
      stiffness: 18,
      damping: 3.0,
      proximalBoneLen: 52,
      distalBoneLen: 54,
      proximalDirDeg: 178,
      distalDirDeg: 140,
    }),
    // 2-Segment Curved Plume Tail (`torso -> tail -> tailTip`)
    ...buildSegmentedLimbPair({
      proximalId: 'tail',
      distalId: 'tailTip',
      proximalLabel: 'Pangkal Ekor Malam',
      distalLabel: 'Ujung Pengait Gelap',
      parentId: 'torso',
      proximalPartKey: 'tailBase',
      distalPartKey: 'tailTip',
      partSlot: 'tail',
      socketX: 30,
      socketY: -10,
      fullW: 58,
      fullH: 92,
      rootRawU: 0.24,
      rootRawV: 0.08,
      split: MONSTER_SEGMENT_SPECS.bayang_rimba.tail,
      restAngle: -32,
      zIndex: 14,
      distalZIndex: 15,
      depthShade: 0.94,
      jointFillColor: '#1E273B',
      proximalJointRadius: 9,
      distalJointRadius: 7,
      proximalJointKind: 'tail_root',
      distalJointKind: 'tail_mid',
      proximalLimits: [-42, 42],
      distalLimits: [-52, 52],
      proximalMass: 0.6,
      distalMass: 0.45,
      stiffness: 16,
      damping: 2.6,
      proximalDetachable: true,
      distalDetachable: true,
      proximalBoneLen: 42,
      distalBoneLen: 42,
      proximalDirDeg: 58,
      distalDirDeg: 112,
    }),
    // Far Owl Talon Leg (`torso -> legFar -> legFarLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legFar',
      distalId: 'legFarLower',
      proximalLabel: 'Paha Malam Kanan',
      distalLabel: 'Cakar Malam Kanan',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: -12,
      socketY: -4,
      fullW: 56,
      fullH: 78,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.bayang_rimba.leg,
      restAngle: 6,
      zIndex: 17,
      distalZIndex: 18,
      depthShade: 0.74,
      jointFillColor: '#1C2336',
      proximalJointRadius: 10,
      distalJointRadius: 7,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-38, 38],
      distalLimits: [-44, 44],
      proximalMass: 0.8,
      distalMass: 0.6,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 28,
      distalBoneLen: 36,
      proximalDirDeg: 74,
      distalDirDeg: 114,
    }),
    // Owl Mantle Torso (Root)
    {
      id: 'torso',
      label: 'Mantel Bulu Rimba',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.48,
      anchorV: 0.88,
      width: 116,
      height: 96,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#252E44',
      jointRadius: 16,
      minAngle: -34,
      maxAngle: 34,
      mass: 3.8,
      stiffness: 26,
      damping: 4.2,
      detachable: false,
      boneLength: 62,
      boneDirDeg: -92,
    },
    // Near Owl Talon Leg (`torso -> legNear -> legNearLower`)
    ...buildSegmentedLimbPair({
      proximalId: 'legNear',
      distalId: 'legNearLower',
      proximalLabel: 'Paha Malam Kiri',
      distalLabel: 'Cakar Malam Kiri',
      parentId: 'torso',
      proximalPartKey: 'upperLeg',
      distalPartKey: 'lowerLeg',
      partSlot: 'body',
      socketX: 14,
      socketY: -2,
      fullW: 60,
      fullH: 82,
      rootRawU: 0.44,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.bayang_rimba.leg,
      restAngle: -4,
      zIndex: 35,
      distalZIndex: 37,
      depthShade: 1.0,
      jointFillColor: '#252E44',
      proximalJointRadius: 11,
      distalJointRadius: 8,
      proximalJointKind: 'hip',
      distalJointKind: 'knee',
      proximalLimits: [-40, 40],
      distalLimits: [-46, 46],
      proximalMass: 0.85,
      distalMass: 0.65,
      stiffness: 22,
      damping: 3.6,
      proximalBoneLen: 30,
      distalBoneLen: 38,
      proximalDirDeg: 74,
      distalDirDeg: 114,
    }),
    // Near Sickle Wing (`torso -> wingNear -> wingNearOuter`)
    ...buildSegmentedLimbPair({
      proximalId: 'wingNear',
      distalId: 'wingNearOuter',
      proximalLabel: 'Pangkal Sayap Sabit',
      distalLabel: 'Bulu Sabit Rimba',
      parentId: 'torso',
      proximalPartKey: 'wingInner',
      distalPartKey: 'wingOuter',
      partSlot: 'body',
      socketX: 28,
      socketY: -46,
      fullW: 124,
      fullH: 114,
      rootRawU: 0.92,
      rootRawV: 0.26,
      split: MONSTER_SEGMENT_SPECS.bayang_rimba.wing,
      flipX: true,
      restAngle: -10,
      zIndex: 41,
      distalZIndex: 43,
      depthShade: 1.0,
      jointFillColor: '#252E44',
      proximalJointRadius: 13,
      distalJointRadius: 9,
      proximalJointKind: 'wing_shoulder',
      distalJointKind: 'wing_wrist',
      proximalLimits: [-42, 44],
      distalLimits: [-50, 50],
      proximalMass: 1.0,
      distalMass: 0.8,
      stiffness: 18,
      damping: 3.0,
      proximalDetachable: false,
      distalDetachable: true,
      proximalBoneLen: 56,
      distalBoneLen: 58,
      proximalDirDeg: 2,
      distalDirDeg: 40,
    }),
    // Nocturnal Owl Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Bulu Kanopi',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -5,
      socketY: -58,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 28,
      height: 28,
      jointKind: 'neck',
      neckStyle: {
        texture: 'feathers',
        baseColor: '#262F48',
        shadowColor: '#13192B',
        highlightColor: '#435175',
        ruffColor: '#157255',
        ruffHighlight: '#2CC28F',
        baseWidth: 26,
        topWidth: 19,
        length: 16,
      },
      restAngle: 0,
      zIndex: 47,
      depthShade: 1.0,
      jointFillColor: '#252E44',
      jointRadius: 12,
      minAngle: -30,
      maxAngle: 32,
      mass: 0.85,
      stiffness: 24,
      damping: 3.5,
      detachable: false,
      boneLength: 15,
      boneDirDeg: -102,
    },
    // Owl Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Jambul Malam',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -3,
      socketY: -14,
      anchorU: 0.46,
      anchorV: 0.86,
      width: 84,
      height: 92,
      jointKind: 'neck',
      restAngle: -2,
      zIndex: 52,
      depthShade: 1.0,
      jointFillColor: '#252E44',
      jointRadius: 12,
      minAngle: -36,
      maxAngle: 38,
      mass: 1.2,
      stiffness: 22,
      damping: 3.4,
      detachable: true,
      boneLength: 50,
      boneDirDeg: 175,
    },
  ],
};

/**
 * MUSANG KILAT SEMAK (5-Bone Hierarchical Quadruped Rig)
 * - `torso -> neck -> head` (sleek indigo canine neck + golden static cheek tufts sealing neck cut)
 * - `torso -> tail -> tailTip` (2-segment crackling bushy lightning tail)
 */
export const MUSANG_KILAT_MODULAR_RIG: ModularRigBlueprint = {
  id: 'musang_kilat',
  name: 'Musang Kilat Semak',
  subtitle: 'Rig 5-Tulang Hierarkis · Leher Satwa Kilat & Cambuk Ekor 2-Ruas',
  sheetKey: 'musang_kilat',
  locomotionArchetype: 'agile_quadruped',
  stageWidth: 260,
  stageHeight: 230,
  rootX: 134,
  rootY: 198,
  floorY: 212,
  facing: 'left',
  inkColor: '#0E1324',
  shadowTint: [0.14, 0.18, 0.34],
  rimTint: [1.0, 0.92, 0.42],
  bones: [
    // 2-Segment Bushy Thunder Tail (`torso -> tail -> tailTip`)
    ...buildSegmentedLimbPair({
      proximalId: 'tail',
      distalId: 'tailTip',
      proximalLabel: 'Pangkal Ekor Kilat',
      distalLabel: 'Ujung Cambuk Kilat',
      parentId: 'torso',
      proximalPartKey: 'tailBase',
      distalPartKey: 'tailTip',
      partSlot: 'tail',
      socketX: 48,
      socketY: -62,
      fullW: 72,
      fullH: 94,
      rootRawU: 0.16,
      rootRawV: 0.12,
      split: MONSTER_SEGMENT_SPECS.musang_kilat.tail,
      restAngle: -16,
      zIndex: 13,
      distalZIndex: 14,
      depthShade: 0.96,
      jointFillColor: '#2E3654',
      proximalJointRadius: 10,
      distalJointRadius: 8,
      proximalJointKind: 'tail_root',
      distalJointKind: 'tail_mid',
      proximalLimits: [-46, 44],
      distalLimits: [-56, 54],
      proximalMass: 0.55,
      distalMass: 0.4,
      stiffness: 16,
      damping: 2.5,
      proximalDetachable: true,
      distalDetachable: true,
      proximalBoneLen: 44,
      distalBoneLen: 44,
      proximalDirDeg: 45,
      distalDirDeg: 112,
    }),
    // Quadruped Torso (Root)
    {
      id: 'torso',
      label: 'Tubuh Kilat Kuadruped',
      parentId: null,
      partKey: 'tr',
      partSlot: 'body',
      socketX: 0,
      socketY: 0,
      anchorU: 0.5,
      anchorV: 0.92,
      width: 138,
      height: 110,
      restAngle: 0,
      zIndex: 30,
      depthShade: 1.0,
      jointFillColor: '#323B5C',
      jointRadius: 14,
      minAngle: -28,
      maxAngle: 28,
      mass: 2.8,
      stiffness: 26,
      damping: 4.2,
      detachable: false,
      boneLength: 70,
      boneDirDeg: -145,
    },
    // Canine Electric Cervical Neck (`torso -> neck -> head`)
    {
      id: 'neck',
      label: 'Leher Surai Kilat',
      parentId: 'torso',
      partKey: 'neckBridge',
      partSlot: 'body',
      socketX: -34,
      socketY: -64,
      anchorU: 0.5,
      anchorV: 0.85,
      width: 28,
      height: 28,
      jointKind: 'neck',
      neckStyle: {
        texture: 'fur',
        baseColor: '#3D4468',
        shadowColor: '#212640',
        highlightColor: '#6671A3',
        ruffColor: '#FACC15',
        ruffHighlight: '#FEF08A',
        baseWidth: 23,
        topWidth: 18,
        length: 15,
      },
      restAngle: 0,
      zIndex: 43,
      depthShade: 1.0,
      jointFillColor: '#364063',
      jointRadius: 11,
      minAngle: -28,
      maxAngle: 30,
      mass: 0.75,
      stiffness: 24,
      damping: 3.4,
      detachable: false,
      boneLength: 14,
      boneDirDeg: -110,
    },
    // Head (`parentId: 'neck'`)
    {
      id: 'head',
      label: 'Taring Statis',
      parentId: 'neck',
      partKey: 'tl',
      partSlot: 'head',
      socketX: -4,
      socketY: -12,
      anchorU: 0.58,
      anchorV: 0.86,
      width: 86,
      height: 82,
      jointKind: 'neck',
      restAngle: 4,
      zIndex: 48,
      depthShade: 1.0,
      jointFillColor: '#364063',
      jointRadius: 10,
      minAngle: -32,
      maxAngle: 36,
      mass: 1.05,
      stiffness: 22,
      damping: 3.3,
      detachable: true,
      boneLength: 48,
      boneDirDeg: 175,
    },
  ],
};

export const MODULAR_RIG_BLUEPRINTS: Record<ModularRigSubjectId, ModularRigBlueprint> = {
  shinobi: SHINOBI_MODULAR_RIG,
  kaki_biru: KAKI_BIRU_MODULAR_RIG,
  tanduk_embun: TANDUK_EMBUN_MODULAR_RIG,
  kadal_bara: KADAL_BARA_MODULAR_RIG,
  gagak_cadas: GAGAK_CADAS_MODULAR_RIG,
  bayang_rimba: BAYANG_RIMBA_MODULAR_RIG,
  musang_kilat: MUSANG_KILAT_MODULAR_RIG,
  lembayung: LEMBAYUNG_MODULAR_RIG,
  surya_guntur: SURYA_GUNTUR_MODULAR_RIG,
  raja_bara: RAJA_BARA_MODULAR_RIG,
};

export function applyBlueprintCalibration(
  blueprint: ModularRigBlueprint,
  subjectOverrides?: Record<string, BoneCalibrationOverride>
): ModularRigBlueprint {
  if (!subjectOverrides || Object.keys(subjectOverrides).length === 0) {
    return blueprint;
  }
  return {
    ...blueprint,
    bones: blueprint.bones.map((bone) => {
      const ov = subjectOverrides[bone.id];
      if (!ov) return bone;
      return {
        ...bone,
        socketX: ov.socketX ?? bone.socketX,
        socketY: ov.socketY ?? bone.socketY,
        anchorU: ov.anchorU ?? bone.anchorU,
        anchorV: ov.anchorV ?? bone.anchorV,
        restAngle: ov.restAngle ?? bone.restAngle,
        width: ov.width ?? bone.width,
        height: ov.height ?? bone.height,
      };
    }),
  };
}

/**
 * Computes exact Forward-Kinematics world transforms for every bone in a blueprint.
 * Child socket positions are rotated by their parent's worldAngle so joints stay
 * 100% locked with zero separation or drift!
 */
export function solveModularRigFK(
  blueprint: ModularRigBlueprint,
  sample: ModularRigAnimationSample,
  brokenSlots: Partial<Record<MonsterPartSlot, boolean>> = {},
  detachedBoneIds: ReadonlySet<string> = new Set()
): SolvedBoneTransform[] {
  const solvedById = new Map<string, SolvedBoneTransform>();
  const boneMap = new Map(blueprint.bones.map((b) => [b.id, b]));

  const solveOne = (bone: ModularBoneDef): SolvedBoneTransform => {
    const existing = solvedById.get(bone.id);
    if (existing) return existing;

    const deltaDeg = sample.angles[bone.id] ?? 0;
    let worldX = blueprint.rootX + sample.rootOffsetX;
    let worldY = blueprint.rootY + sample.rootOffsetY;
    let worldAngle = bone.restAngle + deltaDeg;
    let parentWorldX: number | null = null;
    let parentWorldY: number | null = null;
    let parentWorldAngle = 0;

    if (bone.parentId) {
      const parentDef = boneMap.get(bone.parentId);
      if (parentDef) {
        const parentSolved = solveOne(parentDef);
        parentWorldX = parentSolved.worldX;
        parentWorldY = parentSolved.worldY;
        parentWorldAngle = parentSolved.worldAngle;
        const rad = (parentSolved.worldAngle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        worldX = parentSolved.worldX + bone.socketX * cos - bone.socketY * sin;
        worldY = parentSolved.worldY + bone.socketX * sin + bone.socketY * cos;
        worldAngle = parentSolved.worldAngle + bone.restAngle + deltaDeg;
      }
    }

    const dirRad = ((worldAngle + bone.boneDirDeg) * Math.PI) / 180;
    const tipX = worldX + Math.cos(dirRad) * bone.boneLength;
    const tipY = worldY + Math.sin(dirRad) * bone.boneLength;

    const result: SolvedBoneTransform = {
      def: bone,
      worldX,
      worldY,
      worldAngle,
      parentWorldX,
      parentWorldY,
      parentWorldAngle,
      localAngle: deltaDeg,
      boxX: -bone.anchorU * bone.width,
      boxY: -bone.anchorV * bone.height,
      tipX,
      tipY,
      detached: detachedBoneIds.has(bone.id),
      broken: Boolean(brokenSlots[bone.partSlot]),
    };
    solvedById.set(bone.id, result);
    return result;
  };

  for (const bone of blueprint.bones) {
    solveOne(bone);
  }

  return blueprint.bones
    .map((b) => solvedById.get(b.id)!)
    .sort((a, b) => a.def.zIndex - b.def.zIndex);
}

/**
 * Computes a clean 3-phase strike curve (windup -> explosive snap -> follow-through)
 * plus a phase-delayed distal whip curve for elbows, outer wings, necks, and tail tips.
 */
function sampleStrikeCurve(cycleRaw: number): number {
  const cycle = ((cycleRaw % 1) + 1) % 1;
  if (cycle < 0.28) {
    return -Math.sin((cycle / 0.28) * (Math.PI / 2));
  }
  if (cycle < 0.52) {
    const p = (cycle - 0.28) / 0.24;
    return -1 + 2.35 * Math.sin(p * (Math.PI / 2));
  }
  const p = (cycle - 0.52) / 0.48;
  return 1.35 * (1 - p) * Math.cos(p * Math.PI * 0.5);
}

/**
 * Shinobi humanoid animation sampler (kept dedicated so Shinobi rig & hair physics
 * stay completely independent from monster locomotion archetypes).
 */
function sampleShinobiAnimation(
  animState: ModularAnimClip,
  t: number
): ModularRigAnimationSample {
  if (animState === 'dead') {
    return {
      rootOffsetX: -14,
      rootOffsetY: 38,
      angles: {
        torso: -74,
        head: 24,
        armNear: 52,
        armFar: -34,
        legLeft: 32,
        legRight: -24,
      },
    };
  }
  if (animState === 'hit') {
    const recoil = Math.sin(t * 24) * 3;
    return {
      rootOffsetX: -10,
      rootOffsetY: -4,
      angles: {
        torso: -14 + recoil,
        head: -18 - recoil,
        armNear: -34,
        armFar: 26,
        legLeft: 10,
        legRight: -10,
      },
    };
  }
  if (animState === 'stunned') {
    const sway = Math.sin(t * 5.2);
    return {
      rootOffsetX: sway * 4,
      rootOffsetY: 5 + Math.abs(sway) * 2.5,
      angles: {
        torso: sway * 7,
        head: 14 + Math.sin(t * 7.8) * 11,
        armNear: 18 + sway * 10,
        armFar: -12 - sway * 8,
        legLeft: -sway * 5,
        legRight: sway * 5,
      },
    };
  }
  if (animState === 'anticipation') {
    const pulse = Math.sin(t * 8);
    return {
      rootOffsetX: -8,
      rootOffsetY: 5 + pulse * 1.2,
      angles: {
        torso: -8,
        head: 6,
        armNear: -38 + pulse * 3,
        armFar: 18,
        legLeft: -12,
        legRight: 14,
      },
    };
  }
  if (animState === 'walk' || animState === 'run') {
    const freq = animState === 'run' ? 9.5 : 5.4;
    const amp = animState === 'run' ? 1.0 : 0.58;
    const s = Math.sin(t * freq);
    return {
      rootOffsetX: amp * 6,
      rootOffsetY: -Math.abs(s) * 4.5 * amp,
      angles: {
        torso: 10 * amp + Math.cos(t * freq) * 2,
        head: -6 * amp,
        armNear: -s * 34 * amp,
        armFar: s * 30 * amp,
        legLeft: s * 28 * amp,
        legRight: -s * 28 * amp,
      },
    };
  }
  if (animState === 'attack') {
    const strike = sampleStrikeCurve(t * 1.65);
    return {
      rootOffsetX: 16 * Math.max(0, strike),
      rootOffsetY: -6 * Math.abs(strike),
      angles: {
        torso: 14 * strike,
        head: -8 * strike,
        armNear: -54 * strike,
        armFar: 28 * strike,
        legLeft: -16 * strike,
        legRight: 18 * strike,
      },
    };
  }
  if (animState === 'cast') {
    const roar = Math.sin(t * 10);
    return {
      rootOffsetX: -4,
      rootOffsetY: -9 + roar * 2.5,
      angles: {
        torso: -8 + roar * 2,
        head: -14 + roar * 4,
        armNear: -42 + roar * 8,
        armFar: -30 - roar * 6,
        legLeft: -8,
        legRight: 8,
      },
    };
  }

  const breath = Math.sin(t * 2.6);
  const follow = Math.sin(t * 2.6 - 0.8);
  const micro = Math.sin(t * 5.2 - 0.4);
  return {
    rootOffsetX: breath * 1.4,
    rootOffsetY: breath * 3.0,
    angles: {
      torso: breath * 2.4,
      head: follow * 4.2,
      armNear: follow * 6.5 + micro * 1.2,
      armFar: -follow * 5.0,
      legLeft: -breath * 2.2,
      legRight: breath * 2.2,
    },
  };
}

/**
 * ARCHETYPE 1: HEAVY BRUISER (Kaki Biru — Muscular Mountain Bear)
 * - Weighty breathing heave with grounded knee counter-compensation (`legLower ≈ -0.9 * legUpper`)
 * - Asymmetric swinging forelimbs with heavy elbow follow-through lag
 * - Muscular cervical neck extension into lowered bear head
 * - Telegraphed 2-stage bear maul (shoulder swings, forearm/claw snaps open ~0.08 cycles later)
 */
function sampleHeavyBruiserAnimation(
  animState: ModularAnimClip,
  t: number
): ModularRigAnimationSample {
  if (animState === 'dead') {
    return {
      rootOffsetX: 16,
      rootOffsetY: 40,
      angles: {
        torso: 72,
        neck: -14,
        head: -18,
        armNear: -42,
        armNearLower: -36,
        armFar: 28,
        armFarLower: 24,
        legNear: 26,
        legNearLower: -28,
        legFar: -18,
        legFarLower: 22,
        tail: 18,
      },
    };
  }

  if (animState === 'hit') {
    const recoil = Math.sin(t * 22) * 3.5;
    return {
      rootOffsetX: 14,
      rootOffsetY: -3,
      angles: {
        torso: 15 + recoil,
        neck: 12 - recoil * 0.6,
        head: 14 - recoil,
        armNear: -28,
        armNearLower: -22 + recoil * 1.4,
        armFar: 22,
        armFarLower: 18 - recoil,
        legNear: -12,
        legNearLower: 14,
        legFar: 10,
        legFarLower: -10,
        tail: -18,
      },
    };
  }

  if (animState === 'stunned') {
    const sway = Math.sin(t * 4.2);
    const lag = Math.sin(t * 4.2 - 0.85);
    return {
      rootOffsetX: sway * 4.5,
      rootOffsetY: 6 + Math.abs(sway) * 2.8,
      angles: {
        torso: sway * 7.5,
        neck: 10 + lag * 6,
        head: 14 + Math.sin(t * 6.4) * 10,
        armNear: 18 + lag * 12,
        armNearLower: 16 + Math.sin(t * 4.2 - 1.5) * 14,
        armFar: -12 - lag * 10,
        armFarLower: -10 - Math.sin(t * 4.2 - 1.5) * 12,
        legNear: -sway * 5.5,
        legNearLower: sway * 5.2,
        legFar: sway * 5.0,
        legFarLower: -sway * 4.8,
        tail: lag * 12,
      },
    };
  }

  if (animState === 'anticipation') {
    const tension = Math.sin(t * 9) * 1.8;
    return {
      rootOffsetX: 11,
      rootOffsetY: 8.5 + tension * 0.4,
      angles: {
        torso: 9 + tension * 0.4,
        neck: 11,
        head: -13 - tension * 0.6,
        armNear: -34 + tension,
        armNearLower: -28 - tension,
        armFar: 18,
        armFarLower: -16,
        legNear: -14,
        legNearLower: 18,
        legFar: 10,
        legFarLower: -8,
        tail: -14,
      },
    };
  }

  if (animState === 'walk' || animState === 'run') {
    const freq = animState === 'run' ? 6.8 : 3.9;
    const amp = animState === 'run' ? 1.0 : 0.62;
    const stride = Math.sin(t * freq);
    const strideCos = Math.cos(t * freq);
    const legLiftNear = Math.max(0, strideCos);
    const legLiftFar = Math.max(0, -strideCos);
    return {
      rootOffsetX: -4 * amp,
      rootOffsetY: Math.abs(stride) * 4.2 * amp,
      angles: {
        torso: -6 * amp + strideCos * 3.5 * amp,
        neck: 5 * amp - strideCos * 2.5 * amp,
        head: -3 * amp - stride * 2.2 * amp,
        armNear: -stride * 24 * amp,
        armNearLower: -14 * amp + Math.sin(t * freq - 0.9) * 18 * amp,
        armFar: stride * 22 * amp,
        armFarLower: -12 * amp - Math.sin(t * freq - 0.9) * 16 * amp,
        legNear: stride * 20 * amp,
        legNearLower: -stride * 12 * amp + legLiftNear * 22 * amp,
        legFar: -stride * 20 * amp,
        legFarLower: stride * 12 * amp + legLiftFar * 22 * amp,
        tail: stride * 10 * amp,
      },
    };
  }

  if (animState === 'attack') {
    const cycle = t * 1.48;
    const strike = sampleStrikeCurve(cycle);
    const elbowWhip = sampleStrikeCurve(cycle - 0.085);
    const forward = Math.max(0, strike);
    return {
      rootOffsetX: -20 * forward + 8 * Math.max(0, -strike),
      rootOffsetY: -5 * Math.abs(strike) + 5 * Math.max(0, -strike),
      angles: {
        torso: -14 * strike,
        neck: -13 * strike,
        head: 9 * strike,
        armNear: 52 * strike,
        armNearLower: 42 * elbowWhip - 14 * Math.max(0, -strike),
        armFar: -30 * strike,
        armFarLower: -24 * elbowWhip,
        legNear: -14 * strike,
        legNearLower: 16 * strike,
        legFar: 15 * strike,
        legFarLower: -14 * strike,
        tail: 22 * elbowWhip,
      },
    };
  }

  if (animState === 'cast') {
    const roar = Math.sin(t * 10.5);
    const roarLag = Math.sin(t * 10.5 - 0.7);
    return {
      rootOffsetX: 6,
      rootOffsetY: -9 + roar * 2.4,
      angles: {
        torso: 11 + roar * 2.4,
        neck: -16 + roar * 3.5,
        head: 20 + roarLag * 4.5,
        armNear: -38 + roar * 9,
        armNearLower: -26 + roarLag * 12,
        armFar: -28 - roar * 7,
        armFarLower: -22 - roarLag * 10,
        legNear: -10,
        legNearLower: 12,
        legFar: 8,
        legFarLower: -8,
        tail: -16 + roarLag * 10,
      },
    };
  }

  // Heavy grounded bear idle: slow chest heave, counter-compensated knees, weighty forearm pendulum
  const breath = Math.sin(t * 2.05);
  const lag1 = Math.sin(t * 2.05 - 0.75);
  const lag2 = Math.sin(t * 2.05 - 1.45);
  const micro = Math.sin(t * 4.1 - 0.4);
  return {
    rootOffsetX: breath * 1.4,
    rootOffsetY: breath * 3.4,
    angles: {
      torso: breath * 2.6,
      neck: -breath * 2.8 + lag1 * 2.4,
      head: lag1 * 3.8 + micro * 0.9,
      armNear: lag1 * 5.6 + micro * 1.0,
      armNearLower: lag2 * 8.2,
      armFar: -lag1 * 4.4,
      armFarLower: -lag2 * 6.4,
      legNear: -breath * 4.2,
      legNearLower: breath * 3.9,
      legFar: breath * 3.4,
      legFarLower: -breath * 3.1,
      tail: lag2 * 9.5,
    },
  };
}

/**
 * ARCHETYPE 2: AGILE QUADRUPED (Tanduk Embun, Surya Guntur, Musang Kilat)
 * - Coiled spring haunch flexion + diagonal limb counter-balance
 * - Grounded hoof/paw knee & elbow counter-compensation at idle
 * - Fluid 2-segment sinusoidal tail whip (`tailTip` lags `tail` by ~0.95 rad with 1.45x gain)
 * - Low crouched predator coil on anticipation -> explosive forward pounce on attack
 */
function sampleAgileQuadrupedAnimation(
  animState: ModularAnimClip,
  t: number
): ModularRigAnimationSample {
  if (animState === 'dead') {
    return {
      rootOffsetX: 14,
      rootOffsetY: 36,
      angles: {
        torso: 66,
        neck: -16,
        head: -20,
        armNear: -44,
        armNearLower: 34,
        armFar: 32,
        armFarLower: -22,
        legNear: 30,
        legNearLower: -34,
        legFar: -20,
        legFarLower: 26,
        tail: 24,
        tailTip: 32,
      },
    };
  }

  if (animState === 'hit') {
    const recoil = Math.sin(t * 25) * 3.5;
    return {
      rootOffsetX: 13,
      rootOffsetY: -5,
      angles: {
        torso: 13 + recoil,
        neck: 14 - recoil * 0.6,
        head: 14 - recoil,
        armNear: -30,
        armNearLower: 22,
        armFar: 22,
        armFarLower: -16,
        legNear: 14,
        legNearLower: -18,
        legFar: -12,
        legFarLower: 14,
        tail: -22,
        tailTip: -30 + recoil * 2,
      },
    };
  }

  if (animState === 'stunned') {
    const sway = Math.sin(t * 5.2);
    const lag = Math.sin(t * 5.2 - 0.9);
    return {
      rootOffsetX: sway * 4,
      rootOffsetY: 5.5 + Math.abs(sway) * 2.5,
      angles: {
        torso: sway * 6.5,
        neck: 12 + lag * 7,
        head: 14 + Math.sin(t * 8.0) * 11,
        armNear: 12 + lag * 10,
        armNearLower: -14 - lag * 12,
        armFar: -10 - lag * 8,
        armFarLower: 12 + lag * 10,
        legNear: -sway * 5,
        legNearLower: sway * 5,
        legFar: sway * 5,
        legFarLower: -sway * 5,
        tail: lag * 14,
        tailTip: Math.sin(t * 5.2 - 1.8) * 22,
      },
    };
  }

  if (animState === 'anticipation') {
    const quiver = Math.sin(t * 15) * 1.8;
    return {
      rootOffsetX: 12,
      rootOffsetY: 10.5 + quiver * 0.35,
      angles: {
        torso: 10,
        neck: 15,
        head: -14 + quiver * 0.6,
        armNear: 16,
        armNearLower: -26,
        armFar: -12,
        armFarLower: 18,
        legNear: -20,
        legNearLower: 28,
        legFar: -14,
        legFarLower: 22,
        tail: -20 + quiver * 1.4,
        tailTip: 28 + Math.sin(t * 15 - 0.9) * 10,
      },
    };
  }

  if (animState === 'walk' || animState === 'run') {
    const freq = animState === 'run' ? 9.2 : 5.2;
    const amp = animState === 'run' ? 1.0 : 0.6;
    const s = Math.sin(t * freq);
    const c = Math.cos(t * freq);
    // Diagonal quadruped trot/gallop: armNear pairs with legFar, armFar pairs with legNear
    return {
      rootOffsetX: -5 * amp,
      rootOffsetY: -Math.abs(c) * 6.5 * amp,
      angles: {
        torso: c * 6.5 * amp,
        neck: -c * 5.5 * amp,
        head: -c * 2.5 * amp,
        armNear: s * 32 * amp,
        armNearLower: -16 * amp - Math.max(0, c) * 26 * amp,
        armFar: -s * 30 * amp,
        armFarLower: -14 * amp - Math.max(0, -c) * 24 * amp,
        legNear: -s * 28 * amp,
        legNearLower: 14 * amp + Math.max(0, -c) * 26 * amp,
        legFar: s * 28 * amp,
        legFarLower: 14 * amp + Math.max(0, c) * 26 * amp,
        tail: -c * 16 * amp,
        tailTip: -Math.cos(t * freq - 0.95) * 26 * amp,
      },
    };
  }

  if (animState === 'attack') {
    const cycle = t * 1.75;
    const strike = sampleStrikeCurve(cycle);
    const whip = sampleStrikeCurve(cycle - 0.08);
    const tailWhip = sampleStrikeCurve(cycle - 0.14);
    const forward = Math.max(0, strike);
    const coil = Math.max(0, -strike);
    return {
      rootOffsetX: -22 * forward + 10 * coil,
      rootOffsetY: -8 * forward + 7 * coil,
      angles: {
        torso: -12 * strike,
        neck: -14 * strike,
        head: 11 * whip,
        armNear: 50 * strike,
        armNearLower: 34 * whip - 28 * coil,
        armFar: -34 * strike,
        armFarLower: -24 * whip,
        legNear: -24 * strike,
        legNearLower: 26 * strike,
        legFar: 22 * strike,
        legFarLower: -20 * strike,
        tail: 24 * whip,
        tailTip: 38 * tailWhip,
      },
    };
  }

  if (animState === 'cast') {
    const surge = Math.sin(t * 11);
    const surgeLag = Math.sin(t * 11 - 0.85);
    return {
      rootOffsetX: 5,
      rootOffsetY: -10 + surge * 2.5,
      angles: {
        torso: 12 + surge * 2.2,
        neck: -18 + surge * 3.5,
        head: 18 + surgeLag * 4,
        armNear: -38 + surge * 10,
        armNearLower: -28 + surgeLag * 12,
        armFar: -24 - surge * 8,
        armFarLower: -18 - surgeLag * 10,
        legNear: -12,
        legNearLower: 14,
        legFar: 10,
        legFarLower: -10,
        tail: -22 + surge * 14,
        tailTip: -18 + surgeLag * 24,
      },
    };
  }

  // Agile quadruped alert idle: springy haunches, regal poised neck, crackling 2-segment tail wave
  const breath = Math.sin(t * 2.85);
  const lag1 = Math.sin(t * 2.85 - 0.7);
  const tail1 = Math.sin(t * 3.1 - 0.5);
  const tail2 = Math.sin(t * 3.1 - 1.45);
  const earMicro = Math.sin(t * 6.2 - 0.3);
  return {
    rootOffsetX: breath * 1.5,
    rootOffsetY: breath * 2.8,
    angles: {
      torso: breath * 2.2,
      neck: -breath * 3.2 + lag1 * 2.0,
      head: lag1 * 3.8 + earMicro * 1.6,
      armNear: lag1 * 5.2,
      armNearLower: -lag1 * 4.8 + Math.sin(t * 2.85 - 1.3) * 3.2,
      armFar: -lag1 * 4.2,
      armFarLower: lag1 * 3.8,
      legNear: -breath * 4.0,
      legNearLower: breath * 3.8,
      legFar: breath * 3.4,
      legFarLower: -breath * 3.2,
      tail: tail1 * 13.5,
      tailTip: tail2 * 21.0,
    },
  };
}

/**
 * ARCHETYPE 3: SERPENTINE LEVIATHAN (Lembayung — Aquatic Ribbon Fox-Dragon)
 * - Continuous traveling S-curve spinal wave propagating `torso -> neck -> head`
 *   and `torso -> tail -> tailTip`
 * - Floating aquatic levitation bob + fluid paddling finned limbs
 * - Whip-like serpentine coil & strike
 */
function sampleSerpentineLeviathanAnimation(
  animState: ModularAnimClip,
  t: number
): ModularRigAnimationSample {
  if (animState === 'dead') {
    return {
      rootOffsetX: 14,
      rootOffsetY: 36,
      angles: {
        torso: 64,
        neck: -22,
        head: -18,
        armNear: -36,
        armFar: 28,
        legNear: 24,
        legFar: -20,
        tail: 28,
        tailTip: 42,
      },
    };
  }

  if (animState === 'hit') {
    const recoil = Math.sin(t * 24) * 4;
    return {
      rootOffsetX: 12,
      rootOffsetY: -6,
      angles: {
        torso: 16 + recoil,
        neck: 18 - recoil,
        head: -12 + recoil,
        armNear: -28,
        armFar: 24,
        legNear: 18,
        legFar: -14,
        tail: -26,
        tailTip: 34 - recoil * 2,
      },
    };
  }

  if (animState === 'stunned') {
    const sway = Math.sin(t * 4.8);
    return {
      rootOffsetX: sway * 5,
      rootOffsetY: 4 + Math.abs(sway) * 3,
      angles: {
        torso: sway * 9,
        neck: Math.sin(t * 4.8 - 0.9) * 14,
        head: 14 + Math.sin(t * 7.2) * 12,
        armNear: 14 + sway * 12,
        armFar: -12 - sway * 10,
        legNear: -sway * 8,
        legFar: sway * 8,
        tail: Math.sin(t * 4.8 - 1.1) * 20,
        tailTip: Math.sin(t * 4.8 - 2.1) * 32,
      },
    };
  }

  if (animState === 'anticipation') {
    const ripple = Math.sin(t * 8.5);
    return {
      rootOffsetX: 14,
      rootOffsetY: 4 + ripple * 2,
      angles: {
        torso: 14 + ripple * 2,
        neck: -18 - ripple * 3,
        head: 12,
        armNear: -24,
        armFar: 18,
        legNear: -14,
        legFar: 14,
        tail: -26 + ripple * 6,
        tailTip: 36 + Math.sin(t * 8.5 - 1.0) * 10,
      },
    };
  }

  if (animState === 'walk' || animState === 'run') {
    const freq = animState === 'run' ? 6.4 : 4.2;
    const amp = animState === 'run' ? 1.0 : 0.65;
    return {
      rootOffsetX: -6 * amp,
      rootOffsetY: Math.sin(t * freq) * 7.5 * amp,
      angles: {
        torso: Math.sin(t * freq) * 8 * amp,
        neck: Math.sin(t * freq - 0.85) * 12 * amp,
        head: -Math.sin(t * freq - 0.85) * 6 * amp,
        armNear: -18 * amp + Math.sin(t * freq - 0.6) * 20 * amp,
        armFar: -14 * amp - Math.sin(t * freq - 0.6) * 18 * amp,
        legNear: 16 * amp + Math.sin(t * freq - 1.1) * 18 * amp,
        legFar: 14 * amp - Math.sin(t * freq - 1.1) * 16 * amp,
        tail: Math.sin(t * freq - 1.0) * 26 * amp,
        tailTip: Math.sin(t * freq - 2.0) * 40 * amp,
      },
    };
  }

  if (animState === 'attack') {
    const cycle = t * 1.65;
    const strike = sampleStrikeCurve(cycle);
    const neckSnap = sampleStrikeCurve(cycle - 0.06);
    const tailSnap = sampleStrikeCurve(cycle - 0.12);
    const tipSnap = sampleStrikeCurve(cycle - 0.2);
    return {
      rootOffsetX: -22 * Math.max(0, strike) + 10 * Math.max(0, -strike),
      rootOffsetY: -9 * Math.abs(strike),
      angles: {
        torso: -14 * strike,
        neck: -18 * neckSnap,
        head: 14 * neckSnap,
        armNear: 42 * strike,
        armFar: -32 * strike,
        legNear: -18 * strike,
        legFar: 18 * strike,
        tail: 32 * tailSnap,
        tailTip: 48 * tipSnap,
      },
    };
  }

  if (animState === 'cast') {
    const wave = t * 6.5;
    return {
      rootOffsetX: 4,
      rootOffsetY: -12 + Math.sin(wave) * 4,
      angles: {
        torso: 10 + Math.sin(wave) * 5,
        neck: -14 + Math.sin(wave - 0.8) * 9,
        head: 12 + Math.sin(wave - 1.5) * 6,
        armNear: -32 + Math.sin(wave - 0.4) * 12,
        armFar: -24 - Math.sin(wave - 0.4) * 10,
        legNear: 12 + Math.sin(wave - 0.9) * 8,
        legFar: -10 - Math.sin(wave - 0.9) * 8,
        tail: Math.sin(wave - 1.0) * 24,
        tailTip: Math.sin(wave - 2.0) * 38,
      },
    };
  }

  // Serpentine Leviathan Idle: hypnotic figure-8 aquatic flow
  const w = t * 2.4;
  const torsoWave = Math.sin(w);
  return {
    rootOffsetX: Math.cos(w * 0.5) * 2.8,
    rootOffsetY: Math.sin(w) * 5.2,
    angles: {
      torso: torsoWave * 4.8,
      neck: Math.sin(w - 0.75) * 8.2,
      head: -torsoWave * 3.2 + Math.sin(w - 1.45) * 5.4,
      armNear: Math.sin(w - 0.6) * 11.0,
      armFar: -Math.sin(w - 0.9) * 9.5,
      legNear: Math.sin(w - 1.1) * 7.5,
      legFar: -Math.sin(w - 1.4) * 6.5,
      tail: Math.sin(w - 0.95) * 18.0,
      tailTip: Math.sin(w - 1.9) * 29.0,
    },
  };
}

/**
 * ARCHETYPE 4: RAPTOR BIPED (Kadal Bara — Theropod Ember Raptor)
 * - Brisk chest bob with GYROSCOPIC HEAD STABILIZATION (`neck` + `head` counter-pitch torso)
 * - Springy digitigrade knee flexion keeping claws grounded
 * - Counter-balancing 2-segment sickle tail whip
 * - Darting theropod S-neck strike
 */
function sampleRaptorBipedAnimation(
  animState: ModularAnimClip,
  t: number
): ModularRigAnimationSample {
  if (animState === 'dead') {
    return {
      rootOffsetX: 15,
      rootOffsetY: 36,
      angles: {
        torso: 68,
        neck: -20,
        head: -22,
        armNear: -34,
        armFar: 26,
        legNear: 32,
        legNearLower: -36,
        legFar: -22,
        legFarLower: 28,
        tail: 26,
        tailTip: 34,
      },
    };
  }

  if (animState === 'hit') {
    const recoil = Math.sin(t * 26) * 3.5;
    return {
      rootOffsetX: 12,
      rootOffsetY: -5,
      angles: {
        torso: 16 + recoil,
        neck: 16 - recoil,
        head: 14 - recoil,
        armNear: -30,
        armFar: 24,
        legNear: -12,
        legNearLower: 18,
        legFar: 12,
        legFarLower: -14,
        tail: -24,
        tailTip: -32,
      },
    };
  }

  if (animState === 'stunned') {
    const sway = Math.sin(t * 5.8);
    return {
      rootOffsetX: sway * 4,
      rootOffsetY: 5 + Math.abs(sway) * 2.5,
      angles: {
        torso: sway * 8,
        neck: 14 + Math.sin(t * 5.8 - 0.8) * 10,
        head: 12 + Math.sin(t * 9.0) * 12,
        armNear: 16 + sway * 10,
        armFar: -12 - sway * 8,
        legNear: -sway * 5,
        legNearLower: sway * 5.5,
        legFar: sway * 5,
        legFarLower: -sway * 5.5,
        tail: -sway * 16,
        tailTip: -Math.sin(t * 5.8 - 1.0) * 24,
      },
    };
  }

  if (animState === 'anticipation') {
    const twitch = Math.sin(t * 16) * 2.0;
    return {
      rootOffsetX: 10,
      rootOffsetY: 9.5,
      angles: {
        torso: -11,
        neck: 20,
        head: -11 + twitch * 0.5,
        armNear: -24,
        armFar: 16,
        legNear: -22,
        legNearLower: 30,
        legFar: -16,
        legFarLower: 24,
        tail: -24 + twitch,
        tailTip: -22 - twitch * 1.4,
      },
    };
  }

  if (animState === 'walk' || animState === 'run') {
    const freq = animState === 'run' ? 10.2 : 6.0;
    const amp = animState === 'run' ? 1.0 : 0.62;
    const s = Math.sin(t * freq);
    const c = Math.cos(t * freq);
    const torsoTilt = -12 * amp + c * 4.5 * amp;
    return {
      rootOffsetX: -5 * amp,
      rootOffsetY: -Math.abs(s) * 5.8 * amp,
      angles: {
        torso: torsoTilt,
        // Gyroscopic stabilization keeps raptor eyes level during sprint
        neck: -torsoTilt * 0.72,
        head: -torsoTilt * 0.25,
        armNear: -s * 18 * amp - 10 * amp,
        armFar: s * 16 * amp - 10 * amp,
        legNear: s * 34 * amp,
        legNearLower: -s * 16 * amp + Math.max(0, c) * 32 * amp,
        legFar: -s * 34 * amp,
        legFarLower: s * 16 * amp + Math.max(0, -c) * 32 * amp,
        tail: -torsoTilt * 0.8 + Math.sin(t * freq - 0.7) * 14 * amp,
        tailTip: Math.sin(t * freq - 1.65) * 26 * amp,
      },
    };
  }

  if (animState === 'attack') {
    const cycle = t * 1.9;
    const strike = sampleStrikeCurve(cycle);
    const neckDart = sampleStrikeCurve(cycle - 0.05);
    const tailWhip = sampleStrikeCurve(cycle - 0.11);
    const tipWhip = sampleStrikeCurve(cycle - 0.19);
    return {
      rootOffsetX: -22 * Math.max(0, strike) + 9 * Math.max(0, -strike),
      rootOffsetY: -7 * Math.abs(strike),
      angles: {
        torso: -16 * strike,
        neck: -24 * neckDart,
        head: 14 * neckDart,
        armNear: 48 * strike,
        armFar: -34 * strike,
        legNear: -24 * strike,
        legNearLower: 28 * strike,
        legFar: 22 * strike,
        legFarLower: -20 * strike,
        tail: 30 * tailWhip,
        tailTip: 44 * tipWhip,
      },
    };
  }

  if (animState === 'cast') {
    const hiss = Math.sin(t * 13);
    return {
      rootOffsetX: 5,
      rootOffsetY: -7 + hiss * 2.2,
      angles: {
        torso: 10 + hiss * 2,
        neck: -18 + hiss * 4,
        head: 16 - hiss * 3,
        armNear: -32 + hiss * 8,
        armFar: -24 - hiss * 6,
        legNear: -12,
        legNearLower: 14,
        legFar: 10,
        legFarLower: -10,
        tail: -20 + hiss * 12,
        tailTip: 18 + Math.sin(t * 13 - 0.9) * 22,
      },
    };
  }

  // Raptor Idle: crisp avian bob + gyroscopic stabilized head + sickle tail counter-balance
  const bob = Math.sin(t * 3.55);
  const torsoAng = bob * 4.2;
  const glance = Math.pow(Math.sin(t * 1.45), 5) * 7.5; // occasional sharp avian head-tick
  return {
    rootOffsetX: bob * 1.2,
    rootOffsetY: bob * 2.9,
    angles: {
      torso: torsoAng,
      neck: -torsoAng * 0.7 + Math.sin(t * 3.55 - 0.5) * 1.8,
      head: -torsoAng * 0.32 + glance,
      armNear: Math.sin(t * 3.55 - 0.7) * 7.5,
      armFar: -Math.sin(t * 3.55 - 0.7) * 6.0,
      legNear: -bob * 5.2,
      legNearLower: bob * 5.6,
      legFar: bob * 4.4,
      legFarLower: -bob * 4.6,
      tail: -torsoAng * 1.55 + Math.sin(t * 3.55 - 0.6) * 8,
      tailTip: Math.sin(t * 3.55 - 1.55) * 18,
    },
  };
}

/**
 * ARCHETYPE 5: WINGED PREDATOR (Gagak Cadas, Bayang Rimba, Raja Bara)
 * - True 2-stage aerodynamic wing beats (`wingOuter` lags `wingInner` by ~0.95 rad,
 *   folding on upstroke and snapping wide on downstroke!)
 * - Heavier volcanic hover heave for `raja_bara` vs perched avian talon grounding for owls/crows
 * - Avian neck stabilization + 2-segment plume tail wave
 */
function sampleWingedPredatorAnimation(
  rigId: ModularRigSubjectId,
  animState: ModularAnimClip,
  t: number
): ModularRigAnimationSample {
  const isDragonBoss = rigId === 'raja_bara';

  if (animState === 'dead') {
    return {
      rootOffsetX: 16,
      rootOffsetY: 38,
      angles: {
        torso: 68,
        neck: -18,
        head: -22,
        wingNear: 36,
        wingNearOuter: 42,
        wingFar: -30,
        wingFarOuter: -36,
        legNear: 28,
        legNearLower: -30,
        legFar: -18,
        legFarLower: 24,
        tail: 26,
        tailTip: 34,
      },
    };
  }

  if (animState === 'hit') {
    const recoil = Math.sin(t * 23) * 3.5;
    return {
      rootOffsetX: 13,
      rootOffsetY: -6,
      angles: {
        torso: 15 + recoil,
        neck: 14 - recoil * 0.7,
        head: 14 - recoil,
        wingNear: -28,
        wingNearOuter: -34 + recoil * 2,
        wingFar: 24,
        wingFarOuter: 30 - recoil * 2,
        legNear: 14,
        legNearLower: -16,
        legFar: -12,
        legFarLower: 14,
        tail: -22,
        tailTip: -28,
      },
    };
  }

  if (animState === 'stunned') {
    const sway = Math.sin(t * 4.8);
    const lag = Math.sin(t * 4.8 - 0.9);
    return {
      rootOffsetX: sway * 4.5,
      rootOffsetY: 5 + Math.abs(sway) * 2.5,
      angles: {
        torso: sway * 7,
        neck: 10 + lag * 7,
        head: 14 + Math.sin(t * 7.5) * 11,
        wingNear: 20 + lag * 12,
        wingNearOuter: 22 + Math.sin(t * 4.8 - 1.7) * 16,
        wingFar: -18 - lag * 10,
        wingFarOuter: -20 - Math.sin(t * 4.8 - 1.7) * 14,
        legNear: -sway * 5,
        legNearLower: sway * 5,
        legFar: sway * 5,
        legFarLower: -sway * 5,
        tail: lag * 14,
        tailTip: Math.sin(t * 4.8 - 1.8) * 22,
      },
    };
  }

  if (animState === 'anticipation') {
    const mantle = Math.sin(t * 9.5);
    return {
      rootOffsetX: 10,
      rootOffsetY: isDragonBoss ? -4 + mantle * 2 : 7 + mantle * 1.4,
      angles: {
        torso: 9,
        neck: 14,
        head: -12,
        wingNear: -32 + mantle * 5,
        wingNearOuter: -36 + Math.sin(t * 9.5 - 0.8) * 8,
        wingFar: 26 - mantle * 4,
        wingFarOuter: 30 - Math.sin(t * 9.5 - 0.8) * 7,
        legNear: -18,
        legNearLower: 24,
        legFar: -12,
        legFarLower: 18,
        tail: -18,
        tailTip: 22,
      },
    };
  }

  if (animState === 'walk' || animState === 'run') {
    const freq = isDragonBoss ? 5.2 : animState === 'run' ? 8.2 : 5.6;
    const flap = Math.sin(t * freq);
    const outerLag = Math.sin(t * freq - 0.95);
    return {
      rootOffsetX: -6,
      rootOffsetY: -6 - flap * (isDragonBoss ? 8 : 6),
      angles: {
        torso: -10 + flap * 4,
        neck: 6 - flap * 3.5,
        head: -3 - flap * 2,
        wingNear: flap * 34,
        wingNearOuter: outerLag * 42,
        wingFar: -flap * 28,
        wingFarOuter: -outerLag * 36,
        legNear: 14 + flap * 10,
        legNearLower: -22 - outerLag * 12,
        legFar: -10 - flap * 8,
        legFarLower: 16 + outerLag * 10,
        tail: -flap * 14,
        tailTip: -outerLag * 24,
      },
    };
  }

  if (animState === 'attack') {
    const cycle = t * (isDragonBoss ? 1.48 : 1.78);
    const strike = sampleStrikeCurve(cycle);
    const outerWhip = sampleStrikeCurve(cycle - 0.09);
    const tailWhip = sampleStrikeCurve(cycle - 0.13);
    return {
      rootOffsetX: -20 * Math.max(0, strike) + 9 * Math.max(0, -strike),
      rootOffsetY: -10 * Math.abs(strike),
      angles: {
        torso: -14 * strike,
        neck: -18 * strike,
        head: 12 * outerWhip,
        wingNear: 38 * strike,
        wingNearOuter: 46 * outerWhip,
        wingFar: -32 * strike,
        wingFarOuter: -38 * outerWhip,
        legNear: -20 * strike,
        legNearLower: 24 * outerWhip,
        legFar: 18 * strike,
        legFarLower: -16 * outerWhip,
        tail: 24 * tailWhip,
        tailTip: 38 * sampleStrikeCurve(cycle - 0.2),
      },
    };
  }

  if (animState === 'cast') {
    const freq = isDragonBoss ? 6.8 : 9.4;
    const flap = Math.sin(t * freq);
    const outer = Math.sin(t * freq - 0.95);
    return {
      rootOffsetX: 5,
      rootOffsetY: -12 - flap * 4.5,
      angles: {
        torso: 12 + flap * 3.5,
        neck: -18 + flap * 4,
        head: 20 - outer * 4,
        wingNear: -10 + flap * 32,
        wingNearOuter: -6 + outer * 42,
        wingFar: 8 - flap * 26,
        wingFarOuter: 6 - outer * 34,
        legNear: -14,
        legNearLower: 18,
        legFar: 12,
        legFarLower: -14,
        tail: -16 + flap * 14,
        tailTip: -14 + outer * 24,
      },
    };
  }

  // Winged Predator Idle: 2-stage aerodynamic wing beat + avian neck stabilization
  const wingFreq = isDragonBoss ? 2.15 : 3.05;
  const wingBeat = Math.sin(t * wingFreq);
  const outerBeat = Math.sin(t * wingFreq - 0.95);
  const torsoPitch = wingBeat * (isDragonBoss ? 3.2 : 2.5);
  const avianTrack = Math.pow(Math.sin(t * 1.35), 5) * 6.5;

  return {
    rootOffsetX: Math.cos(t * wingFreq * 0.5) * (isDragonBoss ? 2.2 : 1.1),
    rootOffsetY: -wingBeat * (isDragonBoss ? 5.2 : 2.8),
    angles: {
      torso: torsoPitch,
      neck: -torsoPitch * 0.65 + Math.sin(t * wingFreq - 0.6) * 2.6,
      head: -torsoPitch * 0.35 + avianTrack,
      wingNear: wingBeat * (isDragonBoss ? 15.5 : 12.5),
      wingNearOuter: outerBeat * (isDragonBoss ? 22.5 : 19.0),
      wingFar: -wingBeat * (isDragonBoss ? 12.5 : 10.5),
      wingFarOuter: -outerBeat * (isDragonBoss ? 18.5 : 15.5),
      legNear: isDragonBoss ? -wingBeat * 3.2 : -wingBeat * 3.8,
      legNearLower: isDragonBoss ? wingBeat * 2.8 : wingBeat * 3.6,
      legFar: wingBeat * 3.0,
      legFarLower: -wingBeat * 2.8,
      tail: Math.sin(t * wingFreq - 0.7) * 11.5,
      tailTip: Math.sin(t * wingFreq - 1.65) * 19.0,
    },
  };
}

/**
 * Smooth, biomechanically distinct keyframe pose sampler for Shinobi and all 5
 * monster locomotion archetypes (used in battle & in the Rig/Ragdoll Lab).
 * Monster arms and legs are refined via `AnatomicMovement` so each limb follows
 * its own smooth spatial motion arc (elliptical/figure-8 idle arcs, grounded
 * foot-lock IK, and 3-stage Cubic Bézier strike crescents).
 */
export function sampleModularRigAnimationWithArcs(
  rigId: ModularRigSubjectId,
  animState: ModularAnimClip,
  timeSec: number,
  tempo = 1.0,
  blueprintOverride?: ModularRigBlueprint
): { sample: ModularRigAnimationSample; solvedLimbs: SolvedLimbArcPoint[] } {
  const t = timeSec * tempo;
  const blueprint = blueprintOverride ?? MODULAR_RIG_BLUEPRINTS[rigId];
  const archetype = blueprint.locomotionArchetype;

  let baseSample: ModularRigAnimationSample;
  switch (archetype) {
    case 'shinobi':
      return { sample: sampleShinobiAnimation(animState, t), solvedLimbs: [] };
    case 'heavy_bruiser':
      baseSample = sampleHeavyBruiserAnimation(animState, t);
      break;
    case 'agile_quadruped':
      baseSample = sampleAgileQuadrupedAnimation(animState, t);
      break;
    case 'serpentine_leviathan':
      baseSample = sampleSerpentineLeviathanAnimation(animState, t);
      break;
    case 'raptor_biped':
      baseSample = sampleRaptorBipedAnimation(animState, t);
      break;
    case 'winged_predator':
    default:
      baseSample = sampleWingedPredatorAnimation(rigId, animState, t);
      break;
  }

  return anatomicMovement.applyToSample(blueprint, animState, t, baseSample);
}

export function sampleModularRigAnimation(
  rigId: ModularRigSubjectId,
  animState: ModularAnimClip,
  timeSec: number,
  tempo = 1.0,
  blueprintOverride?: ModularRigBlueprint
): ModularRigAnimationSample {
  return sampleModularRigAnimationWithArcs(
    rigId,
    animState,
    timeSec,
    tempo,
    blueprintOverride
  ).sample;
}

/**
 * =========================================================================
 * REAL-TIME 2D RAGDOLL & ACTIVE-RAGDOLL PHYSICS ENGINE
 * Supports:
 * - Full limp ragdoll under gravity + floor bounce + joint angle limits
 * - Active Ragdoll (PD spring-damper motors tracking target animation poses)
 * - Hierarchical parent-to-child angular momentum coupling (whip & secondary lag)
 * - Direct pointer grab & fling on any bone
 * - Impulse punch / knockback test
 * - Cascading Part-Break detachment (snapping a proximal bone detaches children!)
 * =========================================================================
 */
export interface RagdollBoneBody {
  id: string;
  angle: number; // local angle offset (when attached) or world angle (when detached)
  angVel: number;
  // Used only when root or detached
  x: number;
  y: number;
  vx: number;
  vy: number;
  detached: boolean;
  broken: boolean;
}

export interface RagdollState {
  subjectId: ModularRigSubjectId;
  rootX: number;
  rootY: number;
  rootVx: number;
  rootVy: number;
  rootAngle: number;
  rootAngVel: number;
  bodies: Record<string, RagdollBoneBody>;
}

export function createRagdollState(blueprint: ModularRigBlueprint): RagdollState {
  const bodies: Record<string, RagdollBoneBody> = {};
  for (const b of blueprint.bones) {
    bodies[b.id] = {
      id: b.id,
      angle: 0,
      angVel: 0,
      x: blueprint.rootX,
      y: blueprint.rootY,
      vx: 0,
      vy: 0,
      detached: false,
      broken: false,
    };
  }
  return {
    subjectId: blueprint.id,
    rootX: blueprint.rootX,
    rootY: blueprint.rootY,
    rootVx: 0,
    rootVy: 0,
    rootAngle: 0,
    rootAngVel: 0,
    bodies,
  };
}

export interface RagdollStepOptions {
  mode: 'ragdoll' | 'active_ragdoll' | 'animation';
  targetSample: ModularRigAnimationSample;
  gravity: number;
  draggedBoneId: string | null;
  dragTargetX: number;
  dragTargetY: number;
}

export function stepRagdollSimulation(
  state: RagdollState,
  blueprint: ModularRigBlueprint,
  dtRaw: number,
  opts: RagdollStepOptions
): SolvedBoneTransform[] {
  const dt = Math.min(0.033, Math.max(0.004, dtRaw));
  const floorY = blueprint.floorY;
  const minX = 32;
  const maxX = blueprint.stageWidth - 32;

  if (opts.mode === 'animation') {
    // Pure kinematic FK driven by animation curves (detached parts still tumble physically!)
    state.rootX = blueprint.rootX + opts.targetSample.rootOffsetX;
    state.rootY = blueprint.rootY + opts.targetSample.rootOffsetY;
    state.rootVx = 0;
    state.rootVy = 0;
    state.rootAngle = opts.targetSample.angles.torso ?? 0;
    state.rootAngVel = 0;

    for (const b of blueprint.bones) {
      const body = state.bodies[b.id];
      if (!body.detached) {
        body.angle = opts.targetSample.angles[b.id] ?? 0;
        body.angVel = 0;
      } else {
        stepDetachedDebris(body, b, dt, opts.gravity, floorY, minX, maxX);
      }
    }
    return buildSolvedFromRagdoll(state, blueprint);
  }

  const isLimp = opts.mode === 'ragdoll';

  // 1. Root body translation & angular dynamics
  if (isLimp) {
    state.rootVy += opts.gravity * dt;
    const tiltFactor = Math.abs(Math.sin((state.rootAngle * Math.PI) / 180));
    const pelvisFloor = floorY - (blueprint.id === 'shinobi' ? 30 : 34) * (1 - tiltFactor * 0.55);

    if (opts.draggedBoneId === 'torso') {
      const dx = opts.dragTargetX - state.rootX;
      const dy = opts.dragTargetY - state.rootY;
      state.rootVx += dx * 24 * dt;
      state.rootVy += dy * 24 * dt;
      state.rootVx *= 0.85;
      state.rootVy *= 0.85;
    }

    state.rootX += state.rootVx * dt;
    state.rootY += state.rootVy * dt;

    if (state.rootY > pelvisFloor) {
      state.rootY = pelvisFloor;
      if (state.rootVy > 40) {
        state.rootVy = -state.rootVy * 0.34;
        state.rootAngVel += state.rootVx * 0.28;
      } else {
        state.rootVy = 0;
      }
      state.rootVx *= Math.pow(0.08, dt);
      const restTilt = state.rootAngle >= 0 ? 78 : -78;
      state.rootAngVel += (restTilt - state.rootAngle) * 3.8 * dt;
      state.rootAngVel *= Math.pow(0.18, dt);
    }

    if (state.rootX < minX) {
      state.rootX = minX;
      state.rootVx = Math.abs(state.rootVx) * 0.5;
    } else if (state.rootX > maxX) {
      state.rootX = maxX;
      state.rootVx = -Math.abs(state.rootVx) * 0.5;
    }

    state.rootAngle += state.rootAngVel * dt;
    state.rootAngle = Math.max(-105, Math.min(105, state.rootAngle));
  } else {
    const targetX = blueprint.rootX + opts.targetSample.rootOffsetX;
    const targetY = blueprint.rootY + opts.targetSample.rootOffsetY;
    const targetAngle = opts.targetSample.angles.torso ?? 0;

    if (opts.draggedBoneId === 'torso') {
      state.rootVx += (opts.dragTargetX - state.rootX) * 32 * dt;
      state.rootVy += (opts.dragTargetY - state.rootY) * 32 * dt;
    } else {
      state.rootVx += ((targetX - state.rootX) * 44 - state.rootVx * 8.5) * dt;
      state.rootVy += ((targetY - state.rootY) * 44 - state.rootVy * 8.5) * dt;
    }

    state.rootX += state.rootVx * dt;
    state.rootY += state.rootVy * dt;
    state.rootAngVel += ((targetAngle - state.rootAngle) * 46 - state.rootAngVel * 7.5) * dt;
    state.rootAngle += state.rootAngVel * dt;
  }

  if (state.bodies.torso) {
    state.bodies.torso.angle = state.rootAngle;
    state.bodies.torso.angVel = state.rootAngVel;
    state.bodies.torso.x = state.rootX;
    state.bodies.torso.y = state.rootY;
  }

  // 2. Child bone angular pendulum + hierarchical parent inertia coupling + PD spring motors
  const preSolved = buildSolvedFromRagdoll(state, blueprint);
  const preMap = new Map(preSolved.map((s) => [s.def.id, s]));

  for (const b of blueprint.bones) {
    if (!b.parentId) continue;
    const body = state.bodies[b.id];
    if (body.detached) {
      stepDetachedDebris(body, b, dt, opts.gravity, floorY, minX, maxX);
      continue;
    }

    const solved = preMap.get(b.id);
    const parentBody = state.bodies[b.parentId];
    let angAcc = 0;

    const worldDirRad = (((solved?.worldAngle ?? 0) + b.boneDirDeg) * Math.PI) / 180;
    const gravityTorque = (opts.gravity / 420) * Math.cos(worldDirRad) * (b.isSubSegment ? 290 : 250);

    // Inertial coupling from root acceleration + parent angular whip (creates natural distal lag!)
    const inertiaTorque =
      (-state.rootVx * Math.sin(worldDirRad) + state.rootVy * Math.cos(worldDirRad)) * 0.42 -
      (parentBody ? parentBody.angVel * (b.isSubSegment ? 0.58 : 0.32) : 0);

    if (isLimp) {
      angAcc += gravityTorque + inertiaTorque - body.angVel * (b.damping * 0.72) - body.angle * 1.4;
    } else {
      const targetLocal = opts.targetSample.angles[b.id] ?? 0;
      const err = targetLocal - body.angle;
      const stiffScale = b.partKey === 'neckBridge' ? 2.6 : 2.2;
      angAcc +=
        err * (b.stiffness * stiffScale) -
        body.angVel * (b.damping * 1.75) +
        gravityTorque * 0.14 +
        inertiaTorque * 0.58;
    }

    if (opts.draggedBoneId === b.id && solved) {
      const desiredWorldDeg =
        (Math.atan2(opts.dragTargetY - solved.worldY, opts.dragTargetX - solved.worldX) * 180) /
          Math.PI -
        b.boneDirDeg;
      let diff = desiredWorldDeg - solved.worldAngle;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      angAcc += diff * 52 - body.angVel * 5;

      const pullDx = opts.dragTargetX - solved.tipX;
      const pullDy = opts.dragTargetY - solved.tipY;
      state.rootVx += pullDx * 6.5 * dt;
      state.rootVy += pullDy * 6.5 * dt;
      state.rootAngVel += (pullDx * -0.18 + pullDy * 0.12) * dt * 12;
    }

    body.angVel += angAcc * dt;
    body.angle += body.angVel * dt;

    const limMin = isLimp ? b.minAngle * 1.35 : b.minAngle;
    const limMax = isLimp ? b.maxAngle * 1.35 : b.maxAngle;
    if (body.angle < limMin) {
      body.angle = limMin;
      if (body.angVel < 0) body.angVel = -body.angVel * 0.32;
    } else if (body.angle > limMax) {
      body.angle = limMax;
      if (body.angVel > 0) body.angVel = -body.angVel * 0.32;
    }
  }

  return buildSolvedFromRagdoll(state, blueprint);
}

function stepDetachedDebris(
  body: RagdollBoneBody,
  def: ModularBoneDef,
  dt: number,
  gravity: number,
  floorY: number,
  minX: number,
  maxX: number
) {
  body.vy += gravity * 1.15 * dt;
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.angle += body.angVel * dt;

  const restY = floorY - Math.min(22, def.height * 0.24);
  if (body.y > restY) {
    body.y = restY;
    if (body.vy > 35) {
      body.vy = -body.vy * 0.42;
      body.angVel = body.angVel * 0.65 + body.vx * 0.4;
    } else {
      body.vy = 0;
      body.angVel *= Math.pow(0.08, dt);
    }
    body.vx *= Math.pow(0.12, dt);
  }
  if (body.x < minX) {
    body.x = minX;
    body.vx = Math.abs(body.vx) * 0.55;
  } else if (body.x > maxX) {
    body.x = maxX;
    body.vx = -Math.abs(body.vx) * 0.55;
  }
}

export function buildSolvedFromRagdoll(
  state: RagdollState,
  blueprint: ModularRigBlueprint
): SolvedBoneTransform[] {
  const angles: RigPoseAngles = {};
  const brokenSlots: Partial<Record<MonsterPartSlot, boolean>> = {};
  const detachedSet = new Set<string>();

  for (const b of blueprint.bones) {
    const body = state.bodies[b.id];
    angles[b.id] = body ? body.angle : 0;
    if (body?.broken) brokenSlots[b.partSlot] = true;
    if (body?.detached) detachedSet.add(b.id);
  }

  const fk = solveModularRigFK(
    blueprint,
    {
      rootOffsetX: state.rootX - blueprint.rootX,
      rootOffsetY: state.rootY - blueprint.rootY,
      angles,
    },
    brokenSlots,
    detachedSet
  );

  return fk.map((item) => {
    const body = state.bodies[item.def.id];
    if (body?.detached) {
      const dirRad = ((body.angle + item.def.boneDirDeg) * Math.PI) / 180;
      return {
        ...item,
        worldX: body.x,
        worldY: body.y,
        worldAngle: body.angle,
        tipX: body.x + Math.cos(dirRad) * item.def.boneLength,
        tipY: body.y + Math.sin(dirRad) * item.def.boneLength,
        detached: true,
        broken: true,
      };
    }
    return item;
  });
}

export function applyRagdollImpulse(
  state: RagdollState,
  blueprint: ModularRigBlueprint,
  dirX: number,
  dirY: number,
  power = 1.0
) {
  state.rootVx += dirX * 260 * power;
  state.rootVy += dirY * 220 * power - 140 * power;
  state.rootAngVel += dirX * 195 * power;

  for (const b of blueprint.bones) {
    const body = state.bodies[b.id];
    if (!body || !b.parentId) continue;
    const jitter = (Math.random() - 0.5) * 180;
    body.angVel += (dirX * 240 + jitter) * power;
  }
}

export function triggerRagdollPartBreak(
  state: RagdollState,
  blueprint: ModularRigBlueprint,
  boneId: string
): boolean {
  const solved = buildSolvedFromRagdoll(state, blueprint);
  const solvedMap = new Map(solved.map((s) => [s.def.id, s]));
  const found = solvedMap.get(boneId);
  const body = state.bodies[boneId];
  if (!found || !body || !found.def.detachable || body.detached) return false;

  const flingDir = blueprint.facing === 'left' ? -1 : 1;

  // Collect boneId + any attached descendant bones so snapping e.g. `tail` also detaches `tailTip`
  const toDetach: string[] = [boneId];
  for (let i = 0; i < toDetach.length; i++) {
    const parent = toDetach[i];
    for (const candidate of blueprint.bones) {
      if (candidate.parentId === parent && !toDetach.includes(candidate.id)) {
        toDetach.push(candidate.id);
      }
    }
  }

  for (let idx = 0; idx < toDetach.length; idx++) {
    const id = toDetach[idx];
    const bBody = state.bodies[id];
    const bSolved = solvedMap.get(id);
    if (!bBody || !bSolved || bBody.detached) continue;

    bBody.detached = true;
    bBody.broken = true;
    bBody.x = bSolved.worldX;
    bBody.y = bSolved.worldY;
    bBody.angle = bSolved.worldAngle;
    const speedScale = 1 + idx * 0.16;
    bBody.vx = flingDir * (145 + Math.random() * 90) * speedScale;
    bBody.vy = -(220 + Math.random() * 95) * (1 + idx * 0.08);
    bBody.angVel = flingDir * (340 + Math.random() * 220) * (idx % 2 === 0 ? 1 : -1.15);
  }

  // Recoil shock into the main body
  state.rootVx -= flingDir * 110;
  state.rootVy -= 65;
  state.rootAngVel -= flingDir * 115;
  return true;
}

export function findHitBoneAtPoint(
  solved: SolvedBoneTransform[],
  px: number,
  py: number
): SolvedBoneTransform | null {
  const testBone = (s: SolvedBoneTransform): boolean => {
    if (s.detached) return false;
    const rad = (-s.worldAngle * Math.PI) / 180;
    const dx = px - s.worldX;
    const dy = py - s.worldY;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    const left = -s.def.anchorU * s.def.width;
    const top = -s.def.anchorV * s.def.height;
    return lx >= left - 6 && lx <= left + s.def.width + 6 && ly >= top - 6 && ly <= top + s.def.height + 6;
  };

  // Prioritize visible sprite bones first (reverse zIndex order), then procedural neck bridges
  for (let i = solved.length - 1; i >= 0; i--) {
    const s = solved[i];
    if (s.def.partKey === 'neckBridge') continue;
    if (testBone(s)) return s;
  }
  for (let i = solved.length - 1; i >= 0; i--) {
    const s = solved[i];
    if (s.def.partKey !== 'neckBridge') continue;
    if (testBone(s)) return s;
  }
  return null;
}
