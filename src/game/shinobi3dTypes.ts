import type * as THREE from 'three';
import type {
  AppearanceConfig,
  BackVisualStyle,
  ElementType,
  GreavesVisualStyle,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from './types';
import type { GearMaterialTier } from './gearVisualizer';
import type { ResolvedModularLayerVisuals } from './modularEquipmentSystem';
import type { AnimeExpression } from '../components/sprites/animeFaceSystem';
import type { RigAnimState } from '../components/sprites/shinobiRigEngine';

export type Shinobi3DViewMode = 'anime' | 'skeleton';
export type StudioLightAngle = 'kiri' | 'depan' | 'kanan';

export interface Shinobi3DVisualSpec {
  appearance: AppearanceConfig;
  outfitPrimary: string;
  outfitAccent: string;
  weaponStyle: WeaponVisualStyle;
  backStyle: BackVisualStyle;
  bloodlineColor?: string;
  element?: ElementType;
  vambraceStyle: VambraceVisualStyle;
  vambracePrimary: string;
  vambraceAccent: string;
  greavesStyle: GreavesVisualStyle;
  greavesPrimary: string;
  greavesAccent: string;
  headgearPrimary?: string;
  headgearAccent?: string;
  weaponPrimary?: string;
  weaponAccent?: string;
  weaponAura?: string;
  backPrimary?: string;
  backAccent?: string;
  outfitAura?: string;
  ringColor?: string;
  headgearTier?: GearMaterialTier;
  bodyTier?: GearMaterialTier;
  vambraceTier?: GearMaterialTier;
  greavesTier?: GearMaterialTier;
  weaponTier?: GearMaterialTier;
  modularVisuals?: ResolvedModularLayerVisuals;
  hideHeadgear: boolean;
  reincarnationCount: number;
  expression: AnimeExpression;
  silhouetteMode: boolean;
  hitFlash: boolean;
  isDead: boolean;
  viewMode: Shinobi3DViewMode;
  studioLightAngle?: StudioLightAngle;
  hpRatio?: number;
  chakraRatio?: number;
  comboCount?: number;
}

export interface Shinobi3DBones {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  clavicleL: THREE.Group;
  shoulderL: THREE.Group;
  upperArmL: THREE.Group;
  forearmL: THREE.Group;
  handL: THREE.Group;
  thumbL: THREE.Group;
  fingersL: THREE.Group;
  weaponSocketL: THREE.Group;
  clavicleR: THREE.Group;
  shoulderR: THREE.Group;
  upperArmR: THREE.Group;
  forearmR: THREE.Group;
  handR: THREE.Group;
  thumbR: THREE.Group;
  fingersR: THREE.Group;
  weaponSocketR: THREE.Group;
  hipL: THREE.Group;
  thighL: THREE.Group;
  shinL: THREE.Group;
  footL: THREE.Group;
  hipR: THREE.Group;
  thighR: THREE.Group;
  shinR: THREE.Group;
  footR: THREE.Group;
  hairBack1: THREE.Group;
  hairBack2: THREE.Group;
  cape1: THREE.Group;
  cape2: THREE.Group;
  scarf1: THREE.Group;
  scarf2: THREE.Group;
  slashArc: THREE.Mesh;
  chakraRing: THREE.Group;
  groundShadow: THREE.Mesh;
  skeletonOverlay: THREE.Group;
}

export interface Shinobi3DEyeState {
  blinkAmount: number;
  gazeX: number;
  gazeY: number;
  pupilDilation: number;
  shineShiftX: number;
  shineShiftY: number;
  shinePulse: number;
  shineJitterX: number;
  shineJitterY: number;
}

export interface Shinobi3DRigInstance {
  root: THREE.Group;
  bones: Shinobi3DBones;
  specKey: string;
  isFemale: boolean;
  faceCanvas: HTMLCanvasElement;
  faceTexture: THREE.CanvasTexture;
  updateFaceAnimation: (eyeState: Shinobi3DEyeState, expression: AnimeExpression) => void;
  updateFaceLightAzimuth: (lightWorldDir: THREE.Vector3) => number;
  dispose: () => void;
}

export interface Shinobi3DAnimParams {
  animState: RigAnimState;
  timeSec: number;
  stateTimeSec: number;
  facing: 'right' | 'left';
  isFemale: boolean;
  weaponStyle: WeaponVisualStyle;
  isStatic: boolean;
  worldOffsetX: number;
  portraitOnly?: boolean;
  expression?: AnimeExpression;
  lightAzimuth?: number;
  pointerGazeX?: number;
  pointerGazeY?: number;
  pointerGazeWeight?: number;
}

export interface GenderBodyMetrics {
  headRatioLabel: string;
  headUnit: number;
  totalHeight: number;
  ankleY: number;
  kneeY: number;
  hipY: number;
  pelvisY: number;
  waistY: number;
  chestY: number;
  shoulderY: number;
  shoulderX: number;
  hipX: number;
  neckY: number;
  headPivotY: number;
  headCenterY: number;
  crownY: number;
  thighLen: number;
  shinLen: number;
  upperArmLen: number;
  forearmLen: number;
}

/**
 * Tall Anime Female Base (~7.3 Heads, Raiden-archetype: long graceful legs, slender cinched waist,
 * sculpted feminine bust & hips, refined neck & oval-V anime head, subtle heeled tabi stance).
 */
export const SHINOBI_3D_FEMALE_METRICS: GenderBodyMetrics = {
  headRatioLabel: '7.3H',
  headUnit: 0.242,
  totalHeight: 1.765,
  ankleY: 0.112,
  kneeY: 0.532,
  hipY: 0.972,
  pelvisY: 1.022,
  waistY: 1.182,
  chestY: 1.362,
  shoulderY: 1.448,
  shoulderX: 0.146,
  hipX: 0.094,
  neckY: 1.482,
  headPivotY: 1.552,
  headCenterY: 1.655,
  crownY: 1.765,
  thighLen: 0.44,
  shinLen: 0.42,
  upperArmLen: 0.295,
  forearmLen: 0.272,
};

/**
 * Tall Anime Male Base (~7.4 Heads, Zhongli-archetype: tall lean-muscular heroic build,
 * broad tailored shoulders, V-taper waist, long athletic legs, sharp chiseled jawline).
 */
export const SHINOBI_3D_MALE_METRICS: GenderBodyMetrics = {
  headRatioLabel: '7.4H',
  headUnit: 0.254,
  totalHeight: 1.88,
  ankleY: 0.102,
  kneeY: 0.547,
  hipY: 1.007,
  pelvisY: 1.062,
  waistY: 1.238,
  chestY: 1.442,
  shoulderY: 1.545,
  shoulderX: 0.212,
  hipX: 0.102,
  neckY: 1.585,
  headPivotY: 1.654,
  headCenterY: 1.764,
  crownY: 1.88,
  thighLen: 0.46,
  shinLen: 0.445,
  upperArmLen: 0.326,
  forearmLen: 0.296,
};

export function getShinobi3DMetrics(isFemale: boolean): GenderBodyMetrics {
  return isFemale ? SHINOBI_3D_FEMALE_METRICS : SHINOBI_3D_MALE_METRICS;
}
