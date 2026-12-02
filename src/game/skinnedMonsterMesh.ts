import kakiBiruFullUrl from '../assets/images/monster_full_kaki_biru_1796015853232.jpg';
import tandukEmbunFullUrl from '../assets/images/monster_full_tanduk_embun_1796015855652.jpg';
import suryaGunturFullUrl from '../assets/images/monster_full_surya_guntur_1796015856409.jpg';
import musangKilatFullUrl from '../assets/images/monster_full_musang_kilat_1796015859881.jpg';
import kadalBaraFullUrl from '../assets/images/monster_full_kadal_bara_1796015859441.jpg';
import gagakCadasFullUrl from '../assets/images/monster_full_gagak_cadas_1796015877651.jpg';
import bayangRimbaFullUrl from '../assets/images/monster_full_bayang_rimba_1796015879802.jpg';
import lembayungFullUrl from '../assets/images/monster_full_lembayung_1796015882235.jpg';
import rajaBaraFullUrl from '../assets/images/monster_full_raja_bara_1796015883529.jpg';

import { MONSTER_DESIGN_DNA } from './monsterDesignSystem';
import {
  applyMatrix2D,
  calculateDeformationMatrix,
  calculateGlobalSquashMatrix,
  deformVertexMultiBoneLBS,
  type AnatomicalZone,
  type DeformationMatrixResult,
} from './skeletalDeformationMatrix';
import type {
  FinalRagdollFallStyle,
  MonsterLocomotionMode,
  MonsterPartSlot,
  MonsterPhase,
  MonsterRigSpecies,
} from './types';

export { calculateDeformationMatrix };

export interface SkinnedBoneDef {
  id: string;
  parentId: string | null;
  partSlot: MonsterPartSlot;
  /** Bind-pose start point in normalized full-image space [0..1] */
  x0: number;
  y0: number;
  /** Bind-pose tip point in normalized full-image space [0..1] */
  x1: number;
  y1: number;
  /** Capsule influence radius (normalized image units) for smooth LBS skinning */
  radius: number;
  /** Weight multiplier to bias fine appendages (wings, tails, head) cleanly */
  weightGain?: number;
}

export interface SolvedSkinnedBone {
  id: string;
  parentId: string | null;
  partSlot: MonsterPartSlot;
  anatomicalZone: AnatomicalZone;
  bindX0: number;
  bindY0: number;
  bindX1: number;
  bindY1: number;
  worldX0: number;
  worldY0: number;
  worldX1: number;
  worldY1: number;
  /** Net world delta rotation relative to bind pose (radians) */
  deltaRad: number;
  /** Local joint bend angle (radians) for muscle-belly flexion deformation */
  localBendRad: number;
  /** Bind-pose axis angle (radians) for bone-aligned muscle stretch */
  restAngleRad: number;
  /** Subtle muscle/breathing stretch scale along bone local frame */
  stretchX: number;
  stretchY: number;
  /** Kinetic anatomical shear along bone axis (radians) */
  shearRad: number;
  /** Precomputed anatomical deformation matrix & muscle-bulge factors */
  deform: DeformationMatrixResult;
}

export interface SkinnedVertex {
  /** Bind-pose coordinates in stage space (400x400) */
  bx: number;
  by: number;
  /** Texture UV in cropped RGBA canvas [0..1] */
  u: number;
  v: number;
  /** Top-4 bone indices and normalized LBS weights */
  b0: number;
  b1: number;
  b2: number;
  b3: number;
  w0: number;
  w1: number;
  w2: number;
  w3: number;
  /** Part-zone weights for GPU shader telegraph & part-break masks: [head, body, tail] */
  pHead: number;
  pBody: number;
  pTail: number;
}

export interface CompiledMonsterMesh {
  species: MonsterRigSpecies;
  locomotionMode: MonsterLocomotionMode;
  textureCanvas: HTMLCanvasElement;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  stageScale: number;
  stageOffsetX: number;
  stageOffsetY: number;
  bones: SkinnedBoneDef[];
  /** Bind bone coords mapped into 400x400 stage space */
  stageBones: {
    id: string;
    parentId: string | null;
    partSlot: MonsterPartSlot;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    restLen: number;
    restAngleRad: number;
  }[];
  vertices: SkinnedVertex[];
  indices: Uint16Array;
}

export const MONSTER_FULL_BODY_URLS: Record<MonsterRigSpecies, string> = {
  magnamaru: kakiBiruFullUrl,
  gosu_haraga: tandukEmbunFullUrl,
  raijinga: suryaGunturFullUrl,
  serigala_petir: musangKilatFullUrl,
  izuchi_bara: kadalBaraFullUrl,
  tengu_kecil: gagakCadasFullUrl,
  tengu_bishaten: bayangRimbaFullUrl,
  tamamitsune: lembayungFullUrl,
  naga_merah: rajaBaraFullUrl,
};

/**
 * Pixel-measured continuous bind-pose skeletons for all 9 full-body monster illustrations.
 * Every bone traces the real animal anatomy (4-legged bear/stag/tiger/ferret,
 * 2-legged raptor/birds with spread wings, serpentine leviathan, 4-legged + 2-winged elder dragon).
 */
export const MONSTER_SKINNED_SKELETONS: Record<MonsterRigSpecies, SkinnedBoneDef[]> = {
  // 1. KAKI BIRU — 4 Kaki Semi-Bipedal Armored Forest Bear
  magnamaru: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.56, y0: 0.44, x1: 0.44, y1: 0.37, radius: 0.17, weightGain: 1.1 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.44, y0: 0.37, x1: 0.31, y1: 0.35, radius: 0.16, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.31, y0: 0.35, x1: 0.23, y1: 0.32, radius: 0.11, weightGain: 1.1 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.23, y0: 0.32, x1: 0.08, y1: 0.36, radius: 0.14, weightGain: 1.4 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.59, y0: 0.46, x1: 0.80, y1: 0.49, radius: 0.16, weightGain: 1.05 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.85, y0: 0.47, x1: 0.94, y1: 0.52, radius: 0.08, weightGain: 1.2 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.50, y0: 0.44, x1: 0.52, y1: 0.67, radius: 0.11, weightGain: 1.25 },
    { id: 'frontLegNearLower', parentId: 'frontLegNear', partSlot: 'body', x0: 0.52, y0: 0.67, x1: 0.43, y1: 0.85, radius: 0.10, weightGain: 1.45 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.31, y0: 0.53, x1: 0.28, y1: 0.72, radius: 0.09, weightGain: 1.2 },
    { id: 'frontLegFarLower', parentId: 'frontLegFar', partSlot: 'body', x0: 0.28, y0: 0.72, x1: 0.21, y1: 0.83, radius: 0.09, weightGain: 1.4 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.79, y0: 0.53, x1: 0.84, y1: 0.71, radius: 0.10, weightGain: 1.25 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.84, y0: 0.71, x1: 0.85, y1: 0.85, radius: 0.09, weightGain: 1.45 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.64, y0: 0.61, x1: 0.64, y1: 0.82, radius: 0.08, weightGain: 1.3 },
  ],

  // 2. TANDUK EMBUN — 4 Kaki Penuh Frost Crystal Stag
  gosu_haraga: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.54, y0: 0.52, x1: 0.42, y1: 0.52, radius: 0.14, weightGain: 1.05 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.42, y0: 0.52, x1: 0.34, y1: 0.44, radius: 0.13, weightGain: 1.1 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.34, y0: 0.44, x1: 0.28, y1: 0.30, radius: 0.10, weightGain: 1.2 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.28, y0: 0.28, x1: 0.16, y1: 0.32, radius: 0.16, weightGain: 1.45 },
    { id: 'antlerCrown', parentId: 'head', partSlot: 'head', x0: 0.29, y0: 0.23, x1: 0.46, y1: 0.09, radius: 0.15, weightGain: 1.55 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.58, y0: 0.51, x1: 0.74, y1: 0.50, radius: 0.14, weightGain: 1.05 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.75, y0: 0.48, x1: 0.85, y1: 0.38, radius: 0.09, weightGain: 1.45 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.42, y0: 0.58, x1: 0.43, y1: 0.78, radius: 0.075, weightGain: 1.35 },
    { id: 'frontLegNearLower', parentId: 'frontLegNear', partSlot: 'body', x0: 0.43, y0: 0.78, x1: 0.43, y1: 0.95, radius: 0.065, weightGain: 1.5 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.34, y0: 0.62, x1: 0.27, y1: 0.74, radius: 0.065, weightGain: 1.35 },
    { id: 'frontLegFarLower', parentId: 'frontLegFar', partSlot: 'body', x0: 0.27, y0: 0.74, x1: 0.36, y1: 0.88, radius: 0.06, weightGain: 1.5 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.71, y0: 0.57, x1: 0.81, y1: 0.76, radius: 0.075, weightGain: 1.35 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.81, y0: 0.76, x1: 0.84, y1: 0.95, radius: 0.065, weightGain: 1.5 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.61, y0: 0.62, x1: 0.69, y1: 0.76, radius: 0.065, weightGain: 1.35 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'tail', x0: 0.69, y0: 0.76, x1: 0.60, y1: 0.92, radius: 0.06, weightGain: 1.5 },
  ],

  // 3. SURYA GUNTUR — 4 Kaki Predator Thunder Tiger
  raijinga: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.56, y0: 0.48, x1: 0.42, y1: 0.45, radius: 0.14, weightGain: 1.05 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.42, y0: 0.45, x1: 0.30, y1: 0.43, radius: 0.14, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.30, y0: 0.43, x1: 0.22, y1: 0.44, radius: 0.11, weightGain: 1.15 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.22, y0: 0.44, x1: 0.08, y1: 0.48, radius: 0.14, weightGain: 1.45 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.62, y0: 0.48, x1: 0.75, y1: 0.47, radius: 0.13, weightGain: 1.05 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.77, y0: 0.45, x1: 0.92, y1: 0.37, radius: 0.085, weightGain: 1.4 },
    { id: 'tail2', parentId: 'tail1', partSlot: 'tail', x0: 0.92, y0: 0.35, x1: 0.79, y1: 0.22, radius: 0.085, weightGain: 1.5 },
    { id: 'tail3', parentId: 'tail2', partSlot: 'tail', x0: 0.79, y0: 0.22, x1: 0.59, y1: 0.29, radius: 0.09, weightGain: 1.55 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.44, y0: 0.50, x1: 0.49, y1: 0.64, radius: 0.085, weightGain: 1.3 },
    { id: 'frontLegNearLower', parentId: 'frontLegNear', partSlot: 'body', x0: 0.49, y0: 0.64, x1: 0.41, y1: 0.77, radius: 0.08, weightGain: 1.45 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.29, y0: 0.55, x1: 0.22, y1: 0.68, radius: 0.075, weightGain: 1.3 },
    { id: 'frontLegFarLower', parentId: 'frontLegFar', partSlot: 'body', x0: 0.22, y0: 0.68, x1: 0.14, y1: 0.74, radius: 0.075, weightGain: 1.45 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.74, y0: 0.54, x1: 0.85, y1: 0.64, radius: 0.085, weightGain: 1.3 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.85, y0: 0.64, x1: 0.87, y1: 0.76, radius: 0.075, weightGain: 1.45 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.60, y0: 0.58, x1: 0.63, y1: 0.68, radius: 0.07, weightGain: 1.3 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'tail', x0: 0.63, y0: 0.68, x1: 0.58, y1: 0.73, radius: 0.065, weightGain: 1.4 },
  ],

  // 4. MUSANG KILAT — 4 Kaki Lincah Electric Wolf-Ferret
  serigala_petir: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.53, y0: 0.38, x1: 0.39, y1: 0.42, radius: 0.12, weightGain: 1.05 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.39, y0: 0.42, x1: 0.29, y1: 0.44, radius: 0.12, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.29, y0: 0.44, x1: 0.21, y1: 0.44, radius: 0.10, weightGain: 1.15 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.21, y0: 0.44, x1: 0.07, y1: 0.51, radius: 0.14, weightGain: 1.45 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.57, y0: 0.39, x1: 0.68, y1: 0.49, radius: 0.11, weightGain: 1.1 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.70, y0: 0.48, x1: 0.88, y1: 0.51, radius: 0.095, weightGain: 1.4 },
    { id: 'tail2', parentId: 'tail1', partSlot: 'tail', x0: 0.89, y0: 0.49, x1: 0.87, y1: 0.31, radius: 0.095, weightGain: 1.5 },
    { id: 'tail3', parentId: 'tail2', partSlot: 'tail', x0: 0.86, y0: 0.31, x1: 0.71, y1: 0.29, radius: 0.09, weightGain: 1.55 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.39, y0: 0.50, x1: 0.44, y1: 0.60, radius: 0.07, weightGain: 1.35 },
    { id: 'frontLegNearLower', parentId: 'frontLegNear', partSlot: 'body', x0: 0.44, y0: 0.60, x1: 0.39, y1: 0.76, radius: 0.07, weightGain: 1.5 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.28, y0: 0.54, x1: 0.25, y1: 0.66, radius: 0.065, weightGain: 1.35 },
    { id: 'frontLegFarLower', parentId: 'frontLegFar', partSlot: 'body', x0: 0.25, y0: 0.66, x1: 0.15, y1: 0.74, radius: 0.065, weightGain: 1.5 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.66, y0: 0.50, x1: 0.72, y1: 0.63, radius: 0.07, weightGain: 1.35 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.72, y0: 0.63, x1: 0.75, y1: 0.76, radius: 0.065, weightGain: 1.5 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.54, y0: 0.52, x1: 0.58, y1: 0.64, radius: 0.065, weightGain: 1.35 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'tail', x0: 0.58, y0: 0.64, x1: 0.51, y1: 0.72, radius: 0.06, weightGain: 1.5 },
  ],

  // 5. KADAL BARA — 2 Kaki Bipedal Ember Raptor
  izuchi_bara: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.48, y0: 0.46, x1: 0.36, y1: 0.45, radius: 0.13, weightGain: 1.1 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.35, y0: 0.45, x1: 0.25, y1: 0.41, radius: 0.12, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.25, y0: 0.41, x1: 0.20, y1: 0.31, radius: 0.095, weightGain: 1.2 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.19, y0: 0.30, x1: 0.05, y1: 0.34, radius: 0.13, weightGain: 1.5 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.54, y0: 0.45, x1: 0.66, y1: 0.42, radius: 0.11, weightGain: 1.1 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.66, y0: 0.42, x1: 0.79, y1: 0.35, radius: 0.085, weightGain: 1.35 },
    { id: 'tail2', parentId: 'tail1', partSlot: 'tail', x0: 0.79, y0: 0.35, x1: 0.90, y1: 0.32, radius: 0.075, weightGain: 1.45 },
    { id: 'tail3', parentId: 'tail2', partSlot: 'tail', x0: 0.90, y0: 0.32, x1: 0.96, y1: 0.35, radius: 0.07, weightGain: 1.55 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.33, y0: 0.49, x1: 0.27, y1: 0.61, radius: 0.06, weightGain: 1.4 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.25, y0: 0.51, x1: 0.21, y1: 0.61, radius: 0.055, weightGain: 1.4 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'body', x0: 0.50, y0: 0.51, x1: 0.56, y1: 0.64, radius: 0.085, weightGain: 1.35 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'body', x0: 0.56, y0: 0.64, x1: 0.65, y1: 0.78, radius: 0.08, weightGain: 1.5 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'body', x0: 0.38, y0: 0.57, x1: 0.42, y1: 0.67, radius: 0.07, weightGain: 1.35 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'body', x0: 0.42, y0: 0.67, x1: 0.33, y1: 0.75, radius: 0.07, weightGain: 1.5 },
  ],

  // 6. GAGAK CADAS — 2 Kaki + 2 Sayap Avian Cliff Raven
  tengu_kecil: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.45, y0: 0.58, x1: 0.34, y1: 0.54, radius: 0.13, weightGain: 1.1 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.34, y0: 0.54, x1: 0.26, y1: 0.50, radius: 0.11, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.26, y0: 0.50, x1: 0.21, y1: 0.48, radius: 0.085, weightGain: 1.2 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.20, y0: 0.48, x1: 0.09, y1: 0.53, radius: 0.11, weightGain: 1.5 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.52, y0: 0.62, x1: 0.65, y1: 0.66, radius: 0.11, weightGain: 1.1 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.65, y0: 0.66, x1: 0.88, y1: 0.65, radius: 0.13, weightGain: 1.45 },
    { id: 'wingNear', parentId: 'chest', partSlot: 'body', x0: 0.41, y0: 0.51, x1: 0.55, y1: 0.31, radius: 0.14, weightGain: 1.35 },
    { id: 'wingNearOuter', parentId: 'wingNear', partSlot: 'body', x0: 0.55, y0: 0.31, x1: 0.87, y1: 0.14, radius: 0.16, weightGain: 1.55 },
    { id: 'wingFar', parentId: 'chest', partSlot: 'body', x0: 0.34, y0: 0.44, x1: 0.35, y1: 0.28, radius: 0.12, weightGain: 1.3 },
    { id: 'wingFarOuter', parentId: 'wingFar', partSlot: 'body', x0: 0.35, y0: 0.28, x1: 0.47, y1: 0.10, radius: 0.14, weightGain: 1.5 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.53, y0: 0.69, x1: 0.57, y1: 0.80, radius: 0.065, weightGain: 1.4 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.57, y0: 0.80, x1: 0.52, y1: 0.92, radius: 0.075, weightGain: 1.55 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.42, y0: 0.69, x1: 0.43, y1: 0.79, radius: 0.06, weightGain: 1.4 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'tail', x0: 0.43, y0: 0.79, x1: 0.36, y1: 0.88, radius: 0.07, weightGain: 1.55 },
  ],

  // 7. BAYANG RIMBA — 2 Kaki + 2 Sayap Nocturnal Crescent Owl
  tengu_bishaten: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.41, y0: 0.58, x1: 0.32, y1: 0.53, radius: 0.12, weightGain: 1.1 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.32, y0: 0.53, x1: 0.26, y1: 0.49, radius: 0.11, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.26, y0: 0.49, x1: 0.24, y1: 0.46, radius: 0.08, weightGain: 1.2 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.23, y0: 0.45, x1: 0.18, y1: 0.40, radius: 0.12, weightGain: 1.55 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.48, y0: 0.63, x1: 0.59, y1: 0.68, radius: 0.10, weightGain: 1.1 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.59, y0: 0.68, x1: 0.76, y1: 0.69, radius: 0.09, weightGain: 1.4 },
    { id: 'tail2', parentId: 'tail1', partSlot: 'tail', x0: 0.76, y0: 0.69, x1: 0.94, y1: 0.76, radius: 0.10, weightGain: 1.55 },
    { id: 'wingNear', parentId: 'chest', partSlot: 'body', x0: 0.43, y0: 0.48, x1: 0.49, y1: 0.28, radius: 0.14, weightGain: 1.35 },
    { id: 'wingNearOuter', parentId: 'wingNear', partSlot: 'body', x0: 0.49, y0: 0.28, x1: 0.87, y1: 0.50, radius: 0.17, weightGain: 1.55 },
    { id: 'wingFar', parentId: 'chest', partSlot: 'body', x0: 0.36, y0: 0.41, x1: 0.26, y1: 0.30, radius: 0.12, weightGain: 1.3 },
    { id: 'wingFarOuter', parentId: 'wingFar', partSlot: 'body', x0: 0.26, y0: 0.30, x1: 0.08, y1: 0.28, radius: 0.12, weightGain: 1.5 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.47, y0: 0.68, x1: 0.49, y1: 0.78, radius: 0.06, weightGain: 1.4 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.49, y0: 0.78, x1: 0.47, y1: 0.87, radius: 0.07, weightGain: 1.55 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.39, y0: 0.68, x1: 0.39, y1: 0.77, radius: 0.055, weightGain: 1.4 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'tail', x0: 0.39, y0: 0.77, x1: 0.33, y1: 0.82, radius: 0.065, weightGain: 1.55 },
  ],

  // 8. LEMBAYUNG SUTRA — Melata 4 Kaki Sirip Serpentine Leviathan
  tamamitsune: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.48, y0: 0.46, x1: 0.35, y1: 0.57, radius: 0.13, weightGain: 1.1 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.33, y0: 0.59, x1: 0.21, y1: 0.56, radius: 0.12, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.21, y0: 0.54, x1: 0.22, y1: 0.35, radius: 0.11, weightGain: 1.25 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.21, y0: 0.33, x1: 0.08, y1: 0.37, radius: 0.14, weightGain: 1.5 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.54, y0: 0.47, x1: 0.66, y1: 0.63, radius: 0.12, weightGain: 1.1 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.68, y0: 0.65, x1: 0.84, y1: 0.61, radius: 0.12, weightGain: 1.3 },
    { id: 'tail2', parentId: 'tail1', partSlot: 'tail', x0: 0.85, y0: 0.59, x1: 0.90, y1: 0.40, radius: 0.14, weightGain: 1.45 },
    { id: 'tail3', parentId: 'tail2', partSlot: 'tail', x0: 0.88, y0: 0.39, x1: 0.78, y1: 0.24, radius: 0.14, weightGain: 1.55 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.29, y0: 0.65, x1: 0.27, y1: 0.79, radius: 0.055, weightGain: 1.45 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.21, y0: 0.66, x1: 0.21, y1: 0.78, radius: 0.05, weightGain: 1.45 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.73, y0: 0.67, x1: 0.79, y1: 0.78, radius: 0.055, weightGain: 1.45 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.66, y0: 0.67, x1: 0.70, y1: 0.77, radius: 0.05, weightGain: 1.45 },
  ],

  // 9. RAJA BARA PURBA — 4 Kaki + 2 Sayap Hexapod Elder Magma Dragon
  naga_merah: [
    { id: 'spineMid', parentId: null, partSlot: 'body', x0: 0.47, y0: 0.65, x1: 0.35, y1: 0.62, radius: 0.13, weightGain: 1.1 },
    { id: 'chest', parentId: 'spineMid', partSlot: 'body', x0: 0.34, y0: 0.61, x1: 0.26, y1: 0.52, radius: 0.13, weightGain: 1.15 },
    { id: 'neck', parentId: 'chest', partSlot: 'head', x0: 0.26, y0: 0.52, x1: 0.23, y1: 0.38, radius: 0.10, weightGain: 1.2 },
    { id: 'head', parentId: 'neck', partSlot: 'head', x0: 0.22, y0: 0.37, x1: 0.09, y1: 0.41, radius: 0.13, weightGain: 1.5 },
    { id: 'spineBase', parentId: 'spineMid', partSlot: 'body', x0: 0.55, y0: 0.65, x1: 0.67, y1: 0.68, radius: 0.12, weightGain: 1.1 },
    { id: 'tail1', parentId: 'spineBase', partSlot: 'tail', x0: 0.68, y0: 0.69, x1: 0.85, y1: 0.77, radius: 0.10, weightGain: 1.35 },
    { id: 'tail2', parentId: 'tail1', partSlot: 'tail', x0: 0.86, y0: 0.76, x1: 0.93, y1: 0.64, radius: 0.095, weightGain: 1.45 },
    { id: 'tail3', parentId: 'tail2', partSlot: 'tail', x0: 0.91, y0: 0.62, x1: 0.76, y1: 0.59, radius: 0.09, weightGain: 1.55 },
    { id: 'wingNear', parentId: 'chest', partSlot: 'body', x0: 0.46, y0: 0.53, x1: 0.53, y1: 0.27, radius: 0.14, weightGain: 1.35 },
    { id: 'wingNearOuter', parentId: 'wingNear', partSlot: 'body', x0: 0.53, y0: 0.27, x1: 0.89, y1: 0.14, radius: 0.19, weightGain: 1.55 },
    { id: 'wingFar', parentId: 'chest', partSlot: 'body', x0: 0.39, y0: 0.48, x1: 0.36, y1: 0.25, radius: 0.13, weightGain: 1.3 },
    { id: 'wingFarOuter', parentId: 'wingFar', partSlot: 'body', x0: 0.36, y0: 0.25, x1: 0.50, y1: 0.09, radius: 0.14, weightGain: 1.5 },
    { id: 'frontLegNear', parentId: 'chest', partSlot: 'body', x0: 0.37, y0: 0.65, x1: 0.40, y1: 0.80, radius: 0.075, weightGain: 1.35 },
    { id: 'frontLegNearLower', parentId: 'frontLegNear', partSlot: 'body', x0: 0.40, y0: 0.80, x1: 0.35, y1: 0.91, radius: 0.07, weightGain: 1.5 },
    { id: 'frontLegFar', parentId: 'chest', partSlot: 'body', x0: 0.24, y0: 0.69, x1: 0.23, y1: 0.81, radius: 0.065, weightGain: 1.35 },
    { id: 'frontLegFarLower', parentId: 'frontLegFar', partSlot: 'body', x0: 0.23, y0: 0.81, x1: 0.18, y1: 0.90, radius: 0.065, weightGain: 1.5 },
    { id: 'hindLegNear', parentId: 'spineBase', partSlot: 'tail', x0: 0.59, y0: 0.69, x1: 0.66, y1: 0.80, radius: 0.075, weightGain: 1.35 },
    { id: 'hindLegNearLower', parentId: 'hindLegNear', partSlot: 'tail', x0: 0.66, y0: 0.80, x1: 0.66, y1: 0.91, radius: 0.07, weightGain: 1.5 },
    { id: 'hindLegFar', parentId: 'spineBase', partSlot: 'tail', x0: 0.49, y0: 0.74, x1: 0.50, y1: 0.83, radius: 0.065, weightGain: 1.3 },
    { id: 'hindLegFarLower', parentId: 'hindLegFar', partSlot: 'tail', x0: 0.50, y0: 0.83, x1: 0.47, y1: 0.90, radius: 0.06, weightGain: 1.45 },
  ],
};

const compiledMeshCache = new Map<MonsterRigSpecies, Promise<CompiledMonsterMesh>>();

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay);
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return Math.hypot(px - bx, py - by);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Edge-seeded flood-fill background remover that strips pure white background cleanly
 * without ever touching interior white fur (Tanduk Embun) or pearlescent scales (Lembayung).
 */
function isolateFullBodyMonsterCanvas(
  img: HTMLImageElement,
  species: MonsterRigSpecies
): {
  canvas: HTMLCanvasElement;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
  srcSize: number;
} {
  const size = 640;
  const work = document.createElement('canvas');
  work.width = size;
  work.height = size;
  const ctx = work.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { canvas: work, cropX: 0, cropY: 0, cropW: size, cropH: size, srcSize: size };
  }

  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);

  const imageData = ctx.getImageData(0, 0, size, size);
  const data = imageData.data;

  // Clean stray ultra-thin ground stroke near very bottom of Raja Bara paws
  if (species === 'naga_merah') {
    const yStart = Math.floor(size * 0.905);
    const yEnd = Math.floor(size * 0.928);
    for (let y = yStart; y <= yEnd; y++) {
      for (let x = 0; x < size; x++) {
        // Only strip outside paw footprint columns
        const inLeftPaw = x > size * 0.13 && x < size * 0.28;
        const inMidPaw = x > size * 0.29 && x < size * 0.54;
        const inRightPaw = x > size * 0.59 && x < size * 0.72;
        if (!inLeftPaw && !inMidPaw && !inRightPaw) {
          const i = (y * size + x) * 4;
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
        }
      }
    }
  }

  const visited = new Uint8Array(size * size);
  const bgMask = new Uint8Array(size * size);
  const queue = new Int32Array(size * size);
  let head = 0;
  let tail = 0;

  const isBgCandidate = (idx: number): boolean => {
    const o = idx * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const sat = max - min;
    const lum = (r + g + b) / 3;
    return lum >= 228 && sat <= 34;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * size + x;
    if (visited[idx]) return;
    if (!isBgCandidate(idx)) return;
    visited[idx] = 1;
    bgMask[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed all 4 outer edges
  for (let x = 0; x < size; x++) {
    enqueue(x, 0);
    enqueue(x, size - 1);
  }
  for (let y = 0; y < size; y++) {
    enqueue(0, y);
    enqueue(size - 1, y);
  }

  // Also seed interior trapped white gaps between separated legs (safe because white fur has blue/grey tint & lower lum)
  const seedPoints: [number, number][] = [
    [0.5, 0.96],
    [0.35, 0.94],
    [0.65, 0.94],
    [0.5, 0.04],
  ];
  for (const [sx, sy] of seedPoints) {
    enqueue(Math.floor(sx * size), Math.floor(sy * size));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % size;
    const y = (idx - x) / size;

    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < size) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < size) enqueue(x, y + 1);
  }

  // Zero alpha on background and softly feather 1px edge fringe to kill white halos
  let minX = size;
  let minY = size;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const o = idx * 4;
      if (bgMask[idx]) {
        data[o + 3] = 0;
        continue;
      }

      // Check 4-neighbors for background contact (anti-alias fringe decontamination)
      const touchesBg =
        (x > 0 && bgMask[idx - 1]) ||
        (x + 1 < size && bgMask[idx + 1]) ||
        (y > 0 && bgMask[idx - size]) ||
        (y + 1 < size && bgMask[idx + size]);

      if (touchesBg) {
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        if (lum > 180) {
          const alphaFrac = Math.max(0, Math.min(1, (242 - lum) / 72));
          data[o + 3] = Math.round(alphaFrac * 255);
          // Slightly darken bright edge fringe toward ink outline
          data[o] = Math.round(data[o] * 0.72);
          data[o + 1] = Math.round(data[o + 1] * 0.72);
          data[o + 2] = Math.round(data[o + 2] * 0.72);
        }
      }

      if (data[o + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  if (maxX <= minX || maxY <= minY) {
    return { canvas: work, cropX: 0, cropY: 0, cropW: size, cropH: size, srcSize: size };
  }

  const pad = 10;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(size - cropX, maxX - minX + pad * 2);
  const cropH = Math.min(size - cropY, maxY - minY + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;
  const cctx = cropped.getContext('2d');
  if (cctx) {
    cctx.drawImage(work, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  }

  return { canvas: cropped, cropX, cropY, cropW, cropH, srcSize: size };
}

/**
 * Compiles the full-body monster RGBA texture + adaptive triangulated mesh + smooth
 * multi-bone LBS weights for continuous stretching deformation ("gambar jelas seperti tertarik").
 */
export function loadCompiledMonsterMesh(
  species: MonsterRigSpecies
): Promise<CompiledMonsterMesh> {
  const existing = compiledMeshCache.get(species);
  if (existing) return existing;

  const task = (async () => {
    const url = MONSTER_FULL_BODY_URLS[species] ?? MONSTER_FULL_BODY_URLS.magnamaru;
    const img = await loadImage(url);
    const { canvas, cropX, cropY, cropW, cropH, srcSize } = isolateFullBodyMonsterCanvas(
      img,
      species
    );

    const dna = MONSTER_DESIGN_DNA[species] ?? MONSTER_DESIGN_DNA.magnamaru;
    const bones = MONSTER_SKINNED_SKELETONS[species] ?? MONSTER_SKINNED_SKELETONS.magnamaru;

    // Fit cropped creature into canonical 400x400 stage space with floor alignment at y = 342
    const targetMaxW = 318;
    const targetMaxH = 304;
    const stageScale = Math.min(targetMaxW / Math.max(1, cropW), targetMaxH / Math.max(1, cropH));
    const drawW = cropW * stageScale;
    const drawH = cropH * stageScale;
    const stageOffsetX = (400 - drawW) * 0.5;
    const stageOffsetY = 342 - drawH;

    // Convert normalized full-image bone coords into stage space (400x400)
    const mapNormToStage = (nx: number, ny: number): [number, number] => {
      const px = nx * srcSize - cropX;
      const py = ny * srcSize - cropY;
      return [stageOffsetX + px * stageScale, stageOffsetY + py * stageScale];
    };

    const stageBones = bones.map((b) => {
      const [x0, y0] = mapNormToStage(b.x0, b.y0);
      const [x1, y1] = mapNormToStage(b.x1, b.y1);
      return {
        id: b.id,
        parentId: b.parentId,
        partSlot: b.partSlot,
        x0,
        y0,
        x1,
        y1,
        restLen: Math.max(4, Math.hypot(x1 - x0, y1 - y0)),
        restAngleRad: Math.atan2(y1 - y0, x1 - x0),
      };
    });

    // Build dense 28x28 adaptive grid mesh over cropped canvas & prune empty transparent cells
    // Higher vertex resolution keeps quadruped knees, biped legs, necks, tails, and wings silky-smooth.
    const cols = 28;
    const rows = 28;
    const cctx = canvas.getContext('2d', { willReadFrequently: true });
    const alphaPixels = cctx ? cctx.getImageData(0, 0, cropW, cropH).data : null;

    // Group bones into anatomical kinematic chains so opposing legs/wings don't pull each other
    // while connected spine/neck/tail/limb segments stretch seamlessly like continuous skin.
    type BoneChainId =
      | 'spine'
      | 'head'
      | 'tail'
      | 'frontNear'
      | 'frontFar'
      | 'hindNear'
      | 'hindFar'
      | 'wingNear'
      | 'wingFar';

    const getBoneChainId = (id: string): BoneChainId => {
      if (id.startsWith('frontLegNear')) return 'frontNear';
      if (id.startsWith('frontLegFar')) return 'frontFar';
      if (id.startsWith('hindLegNear')) return 'hindNear';
      if (id.startsWith('hindLegFar')) return 'hindFar';
      if (id.startsWith('wingNear')) return 'wingNear';
      if (id.startsWith('wingFar')) return 'wingFar';
      if (id.startsWith('tail')) return 'tail';
      if (id === 'neck' || id === 'head' || id === 'antlerCrown') return 'head';
      return 'spine';
    };

    const boneChains: BoneChainId[] = bones.map((b) => getBoneChainId(b.id));
    const boneParentIdx: number[] = bones.map((b) =>
      b.parentId ? bones.findIndex((p) => p.id === b.parentId) : -1
    );

    const areChainsCompatible = (aIdx: number, bIdx: number): boolean => {
      if (aIdx === bIdx) return true;
      if (boneParentIdx[aIdx] === bIdx || boneParentIdx[bIdx] === aIdx) return true;
      const ca = boneChains[aIdx];
      const cb = boneChains[bIdx];
      if (ca === cb) return true;
      // Spine hub blends cleanly into every attached limb, neck, wing, and tail root
      if (ca === 'spine' || cb === 'spine') return true;
      return false;
    };

    const vertices: SkinnedVertex[] = [];
    const stride = cols + 1;

    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const bx = stageOffsetX + u * drawW;
        const by = stageOffsetY + v * drawH;
        const normX = (cropX + u * cropW) / srcSize;
        const normY = (cropY + v * cropH) / srcSize;

        // Pass 1: Compute raw smooth capsule proximity scores against all bones
        const rawScores: { idx: number; w: number; slot: MonsterPartSlot }[] = [];
        let bestIdx = 0;
        let bestW = -1;
        for (let bi = 0; bi < bones.length; bi++) {
          const b = bones[bi];
          const d = pointToSegmentDist(normX, normY, b.x0, b.y0, b.x1, b.y1);
          const rad = Math.max(0.032, b.radius);
          // Smooth Gaussian + inverse-power falloff yields organic elastic stretch across joints
          const normD = d / rad;
          const w =
            ((b.weightGain ?? 1.0) * Math.exp(-normD * normD * 1.95)) / (0.12 + normD * normD);
          if (w > bestW) {
            bestW = w;
            bestIdx = bi;
          }
          rawScores.push({ idx: bi, w, slot: b.partSlot });
        }

        // Pass 2: Attenuate cross-talk between unrelated opposing limbs (e.g. frontNear vs frontFar)
        // while preserving 100% continuous stretch along connected spine-to-limb-to-joint chains.
        for (let bi = 0; bi < rawScores.length; bi++) {
          if (!areChainsCompatible(bestIdx, rawScores[bi].idx)) {
            rawScores[bi].w *= 0.14;
          }
        }

        rawScores.sort((a, b) => b.w - a.w);
        const top = rawScores.slice(0, 4);
        const sumW = top.reduce((acc, s) => acc + s.w, 0) || 1;
        const w0 = (top[0]?.w ?? 1) / sumW;
        const w1 = (top[1]?.w ?? 0) / sumW;
        const w2 = (top[2]?.w ?? 0) / sumW;
        const w3 = (top[3]?.w ?? 0) / sumW;

        let pHead = 0;
        let pBody = 0;
        let pTail = 0;
        for (let k = 0; k < top.length; k++) {
          const wk = (top[k]?.w ?? 0) / sumW;
          if (top[k].slot === 'head') pHead += wk;
          else if (top[k].slot === 'tail') pTail += wk;
          else pBody += wk;
        }

        vertices.push({
          bx,
          by,
          u,
          v,
          b0: top[0]?.idx ?? 0,
          b1: top[1]?.idx ?? 0,
          b2: top[2]?.idx ?? 0,
          b3: top[3]?.idx ?? 0,
          w0,
          w1,
          w2,
          w3,
          pHead,
          pBody,
          pTail,
        });
      }
    }

    const triIndices: number[] = [];
    const cellHasOpaquePixel = (c: number, r: number): boolean => {
      if (!alphaPixels) return true;
      const x0 = Math.floor((c / cols) * cropW);
      const x1 = Math.min(cropW - 1, Math.ceil(((c + 1) / cols) * cropW));
      const y0 = Math.floor((r / rows) * cropH);
      const y1 = Math.min(cropH - 1, Math.ceil(((r + 1) / rows) * cropH));
      const stepX = Math.max(1, Math.floor((x1 - x0) / 4));
      const stepY = Math.max(1, Math.floor((y1 - y0) / 4));
      for (let y = y0; y <= y1; y += stepY) {
        for (let x = x0; x <= x1; x += stepX) {
          if (alphaPixels[(y * cropW + x) * 4 + 3] > 10) return true;
        }
      }
      return false;
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!cellHasOpaquePixel(c, r)) continue;
        const i00 = r * stride + c;
        const i10 = i00 + 1;
        const i01 = (r + 1) * stride + c;
        const i11 = i01 + 1;
        triIndices.push(i00, i10, i11);
        triIndices.push(i00, i11, i01);
      }
    }

    return {
      species,
      locomotionMode: dna.locomotionMode,
      textureCanvas: canvas,
      cropX,
      cropY,
      cropW,
      cropH,
      stageScale,
      stageOffsetX,
      stageOffsetY,
      bones,
      stageBones,
      vertices,
      indices: new Uint16Array(triIndices),
    };
  })();

  compiledMeshCache.set(species, task);
  return task;
}

export interface SkinnedPoseParams {
  animState: string;
  timeSec: number;
  /** Elapsed seconds inside the current attack/cast/hit action (defaults to timeSec) */
  actionTimeSec?: number;
  phase: MonsterPhase;
  telegraphSlot?: MonsterPartSlot | null;
  reducedMotion?: boolean;
  fallStyle?: FinalRagdollFallStyle;
  deadProgress?: number;
}

export interface SkinnedPoseTarget {
  degMap: Record<string, number>;
  stretchXMap: Record<string, number>;
  stretchYMap: Record<string, number>;
  shearRadMap: Record<string, number>;
  rootShiftX: number;
  rootShiftY: number;
  /** Grounded whole-body volume-preserving squash & stretch scales */
  globalSquashX: number;
  globalSquashY: number;
  /** Whole-body kinetic shear tilt (degrees) during lunge, anticipation, hit, and dodge */
  globalSkewDeg: number;
}

export function getMonsterBoneAnatomicalZone(boneId: string): AnatomicalZone {
  if (boneId === 'neck' || boneId === 'head' || boneId === 'antlerCrown') return 'neck_head';
  if (boneId.startsWith('wing')) return 'wing_membrane';
  if (boneId.startsWith('tail')) return 'tail_whip';
  if (boneId.endsWith('Lower')) return 'limb_lower';
  if (boneId.startsWith('frontLeg') || boneId.startsWith('hindLeg')) return 'limb_upper';
  return 'core_spine';
}

/**
 * Computes the target local bone rotations, muscle stretches, kinetic shears,
 * whole-body anatomical squash-and-stretch, and root translation for a given
 * animation state and biological locomotion mode (4-legged quadrupeds,
 * 2-legged raptors, 2-legged winged avians, serpentine leviathan, 4+2 hexapod dragon).
 */
export function evaluateTargetSkinnedPose(
  mesh: CompiledMonsterMesh,
  params: SkinnedPoseParams
): SkinnedPoseTarget {
  const {
    animState,
    timeSec,
    actionTimeSec,
    phase,
    telegraphSlot,
    reducedMotion,
    fallStyle = 'kinetic_knockback',
    deadProgress = 1,
  } = params;
  const tempo = phase === 'critical' ? 1.55 : phase === 'rage' ? 1.28 : 1.0;
  const amp = reducedMotion ? 0.25 : 1.0;
  const t = timeSec * tempo;
  const actT = (actionTimeSec ?? timeSec) * tempo;
  const mode = mesh.locomotionMode;

  const degMap: Record<string, number> = {};
  const stretchXMap: Record<string, number> = {};
  const stretchYMap: Record<string, number> = {};
  const shearRadMap: Record<string, number> = {};
  let rootShiftX = 0;
  let rootShiftY = 0;
  let globalSquashX = 1;
  let globalSquashY = 1;
  let globalSkewDeg = 0;

  const addDeg = (id: string, d: number) => {
    degMap[id] = (degMap[id] ?? 0) + d * amp;
  };
  const setStretch = (id: string, sx: number, sy: number) => {
    stretchXMap[id] = 1 + (sx - 1) * amp;
    stretchYMap[id] = 1 + (sy - 1) * amp;
  };
  const setShear = (id: string, rad: number) => {
    shearRadMap[id] = (shearRadMap[id] ?? 0) + rad * amp;
  };
  const setGlobalSquash = (sy: number, skewDeg = 0, extraX = 0) => {
    const effY = Math.max(0.86, Math.min(1.15, 1 + (sy - 1) * amp));
    const effX = Math.max(0.87, Math.min(1.16, 1 / effY + extraX * amp));
    globalSquashY = effY;
    globalSquashX = effX;
    globalSkewDeg = Math.max(-10, Math.min(10, skewDeg * amp));
  };

  if (animState === 'dead') {
    // Continuous soft-body ragdoll collapse keyed to the last destroyed body part
    const p = Math.max(0, Math.min(1, deadProgress));
    const ease = 1 - Math.pow(1 - p, 3);
    const bounce = p > 0.65 ? Math.sin((p - 0.65) * Math.PI * 3) * (1 - p) * 6 : 0;

    if (fallStyle === 'head_whiplash') {
      rootShiftX = 16 * ease;
      rootShiftY = 44 * ease - Math.abs(bounce);
      degMap.spineMid = 26 * ease;
      degMap.chest = 14 * ease;
      degMap.neck = 32 * ease;
      degMap.head = 38 * ease;
      degMap.spineBase = -12 * ease;
      degMap.tail1 = 18 * ease;
      degMap.tail2 = 24 * ease;
      degMap.frontLegNear = -32 * ease;
      degMap.frontLegNearLower = 34 * ease;
      degMap.hindLegNear = 20 * ease;
      degMap.wingNear = 42 * ease;
      degMap.wingNearOuter = 32 * ease;
    } else if (fallStyle === 'body_crumple') {
      rootShiftX = 4 * ease;
      rootShiftY = 52 * ease - Math.abs(bounce);
      degMap.spineMid = 8 * ease;
      degMap.chest = -16 * ease;
      degMap.neck = -24 * ease;
      degMap.head = -20 * ease;
      degMap.spineBase = 16 * ease;
      degMap.tail1 = 28 * ease;
      degMap.tail2 = 22 * ease;
      degMap.frontLegNear = -40 * ease;
      degMap.frontLegNearLower = 44 * ease;
      degMap.hindLegNear = 36 * ease;
      degMap.hindLegNearLower = -38 * ease;
      degMap.wingNear = 48 * ease;
      degMap.wingNearOuter = 36 * ease;
    } else if (fallStyle === 'tail_topple') {
      rootShiftX = -14 * ease;
      rootShiftY = 46 * ease - Math.abs(bounce);
      degMap.spineMid = -22 * ease;
      degMap.chest = -14 * ease;
      degMap.neck = -16 * ease;
      degMap.head = -12 * ease;
      degMap.spineBase = 18 * ease;
      degMap.tail1 = 36 * ease;
      degMap.tail2 = 42 * ease;
      degMap.tail3 = 30 * ease;
      degMap.frontLegNear = 28 * ease;
      degMap.hindLegNear = -26 * ease;
      degMap.wingNear = -28 * ease;
      degMap.wingNearOuter = 38 * ease;
    } else {
      rootShiftX = 18 * ease;
      rootShiftY = 42 * ease - Math.abs(bounce);
      degMap.spineMid = 18 * ease;
      degMap.chest = -8 * ease;
      degMap.neck = 16 * ease;
      degMap.head = 22 * ease;
      degMap.spineBase = -10 * ease;
      degMap.tail1 = 22 * ease;
      degMap.tail2 = 26 * ease;
      degMap.frontLegNear = -26 * ease;
      degMap.frontLegNearLower = 30 * ease;
      degMap.hindLegNear = 22 * ease;
      degMap.wingNear = 36 * ease;
      degMap.wingNearOuter = 26 * ease;
    }
  } else if (animState === 'hit') {
    const recoil = Math.sin(actT * 18) * 0.45 + 0.55;
    rootShiftX = 10 * amp * recoil;
    rootShiftY = -4 * amp * recoil;
    addDeg('spineMid', 8 * recoil);
    addDeg('chest', 10 * recoil);
    addDeg('neck', 14 * recoil);
    addDeg('head', 18 * recoil);
    addDeg('tail1', -12 * recoil);
    addDeg('wingNear', -16 * recoil);
    addDeg('frontLegNear', -10 * recoil);
    setStretch('spineMid', 0.94, 1.06);
    setShear('spineMid', 0.14 * recoil);
    setShear('chest', 0.12 * recoil);
    setGlobalSquash(1 + 0.08 * recoil, 6.5 * recoil, -0.04 * recoil);
  } else if (animState === 'dodge') {
    const hop = Math.sin(actT * 11) * 0.5 + 0.5;
    rootShiftX = 14 * amp * hop;
    rootShiftY = -10 * amp * hop;
    addDeg('spineMid', 7 * hop);
    addDeg('chest', -6 * hop);
    addDeg('neck', -8 * hop);
    addDeg('frontLegNear', 16 * hop);
    addDeg('frontLegNearLower', -20 * hop);
    addDeg('hindLegNear', -16 * hop);
    addDeg('hindLegNearLower', 18 * hop);
    addDeg('wingNear', -18 * hop);
    addDeg('tail1', 14 * hop);
    setStretch('spineMid', 1 + 0.07 * hop, 1 - 0.05 * hop);
    setShear('spineMid', -0.11 * hop);
    setGlobalSquash(1 + 0.075 * hop, 5.2 * hop);
  } else if (animState === 'stunned') {
    const wobble = Math.sin(t * 4.5);
    rootShiftY = 6 * amp;
    addDeg('spineMid', wobble * 4.5);
    addDeg('neck', 14 + wobble * 9);
    addDeg('head', 18 + Math.sin(t * 6.2) * 12);
    addDeg('tail1', -wobble * 10);
    addDeg('wingNear', 16 + wobble * 7);
    addDeg('frontLegNear', wobble * 5);
    setGlobalSquash(0.955 + wobble * 0.02, wobble * 3.5);
  } else if (animState === 'anticipation') {
    // Coiled predatory crouch / wing draw preparing to launch into attack/cast
    const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
    const coil = 0.8 + 0.2 * pulse;
    rootShiftX = 10 * amp * coil;
    rootShiftY = (mode === 'avian_winged' ? -8 : 8) * amp * coil;
    addDeg('spineMid', (mode === 'quadruped_ursine' ? 14 : 9) * coil);
    addDeg('chest', -7 * coil);
    addDeg('neck', 10 * coil);
    addDeg('head', -10 * coil);
    addDeg('frontLegNear', 18 * coil);
    addDeg('frontLegNearLower', -22 * coil);
    addDeg('frontLegFar', 12 * coil);
    addDeg('hindLegNear', -16 * coil);
    addDeg('hindLegNearLower', 18 * coil);
    addDeg('hindLegFar', -12 * coil);
    addDeg('wingNear', -22 * coil);
    addDeg('wingNearOuter', -18 * coil);
    addDeg('wingFar', 16 * coil);
    addDeg('tail1', -14 * coil);
    addDeg('tail2', -18 * coil);
    setStretch('spineMid', 0.91, 1.09);
    setStretch('chest', 0.93, 1.07);
    setStretch('hindLegNear', 0.92, 1.08);
    setShear('spineMid', 0.11 * coil);
    setGlobalSquash(0.89 - 0.025 * pulse, 5.8 * coil);
  } else if (animState === 'attack' || animState === 'cast') {
    const c = (actT * 1.45) % 1;
    // Windup (0..0.34) -> Explosive Lunge/Strike (0.34..0.66) -> Follow-through Return (0.66..1)
    const windup = c < 0.34 ? Math.sin((c / 0.34) * Math.PI * 0.5) : 0;
    const strike =
      c >= 0.34 && c < 0.66 ? Math.sin(((c - 0.34) / 0.32) * Math.PI) : 0;
    const settle = c >= 0.66 ? Math.cos(((c - 0.66) / 0.34) * Math.PI * 0.5) * 0.3 : 0;

    // Anatomical 3-phase squash-and-stretch envelope for monster attack/cast:
    // Windup compresses & widens muscles -> Strike stretches forward with kinetic shear -> Settle rebounds
    const squashYPhase = 1 - windup * 0.115 - strike * 0.055 + settle * 0.035;
    const stretchExtraX = strike * 0.11 - windup * 0.02;
    const lungeSkewDeg = windup * 6.2 - strike * 8.4 + settle * 2.4;
    setGlobalSquash(squashYPhase, lungeSkewDeg, stretchExtraX);
    setStretch('spineMid', 1 - windup * 0.07 + strike * 0.12, 1 + windup * 0.07 - strike * 0.08);
    setStretch('neck', 1 - windup * 0.06 + strike * 0.13, 1 + windup * 0.05 - strike * 0.07);
    setStretch('chest', 1 - windup * 0.05 + strike * 0.09, 1 + windup * 0.06 - strike * 0.05);
    setShear('spineMid', windup * 0.12 - strike * 0.17);
    setShear('chest', windup * 0.09 - strike * 0.14);
    setShear('frontLegNear', -strike * 0.15);
    setShear('tail1', strike * 0.14);

    if (mode === 'quadruped_ursine') {
      // Kaki Biru: 4-legged bear REARS UP onto hind legs during windup, then slams giant forepaw down
      rootShiftX = (windup * 12 - strike * 22) * amp;
      rootShiftY = (-windup * 18 + strike * 6) * amp;
      addDeg('spineMid', windup * 22 - strike * 16);
      addDeg('chest', windup * 14 - strike * 12);
      addDeg('neck', -windup * 8 - strike * 10);
      addDeg('head', -windup * 10 + strike * 12);
      addDeg('frontLegNear', windup * 34 - strike * 46 + settle * 10);
      addDeg('frontLegNearLower', -windup * 22 + strike * 26);
      addDeg('frontLegFar', windup * 20 - strike * 18);
      addDeg('hindLegNear', -windup * 14 + strike * 12);
      addDeg('hindLegNearLower', windup * 16 - strike * 10);
      setStretch('chest', 1 + windup * 0.05 + strike * 0.06, 1 - strike * 0.04);
    } else if (mode === 'quadruped_cervid') {
      // Tanduk Embun: 4-legged stag drops frost antlers low & drives forward with hoof stomp
      rootShiftX = (windup * 10 - strike * 22) * amp;
      rootShiftY = (windup * 6 - strike * 6) * amp;
      addDeg('spineMid', -windup * 6 + strike * 8);
      addDeg('neck', -windup * 18 + strike * 22);
      addDeg('head', -windup * 16 + strike * 20);
      addDeg('antlerCrown', -windup * 8 + strike * 12);
      addDeg('frontLegNear', windup * 26 - strike * 34);
      addDeg('frontLegNearLower', -windup * 24 + strike * 24);
      addDeg('frontLegFar', -windup * 14 + strike * 20);
      addDeg('hindLegNear', -windup * 12 + strike * 20);
      addDeg('tail1', windup * 14 - strike * 18);
    } else if (mode === 'quadruped_feline' || mode === 'quadruped_canid') {
      // Surya Guntur & Musang Kilat: Coiled 4-legged predator crouch -> elastic pounce & tail whip
      rootShiftX = (windup * 14 - strike * 26) * amp;
      rootShiftY = (windup * 10 - strike * 14) * amp;
      addDeg('spineMid', windup * 10 - strike * 12);
      addDeg('chest', -windup * 8 + strike * 10);
      addDeg('neck', windup * 10 - strike * 14);
      addDeg('head', -windup * 6 - strike * 10);
      addDeg('frontLegNear', windup * 24 - strike * 38);
      addDeg('frontLegNearLower', -windup * 20 + strike * 26);
      addDeg('frontLegFar', windup * 16 - strike * 28);
      addDeg('hindLegNear', -windup * 18 + strike * 26);
      addDeg('hindLegFar', -windup * 14 + strike * 22);
      addDeg('tail1', -windup * 18 + strike * 24);
      addDeg('tail2', -windup * 22 + strike * 30);
      addDeg('tail3', -windup * 18 + strike * 28);
      setStretch('spineMid', 1 - windup * 0.05 + strike * 0.09, 1 + windup * 0.04 - strike * 0.05);
    } else if (mode === 'biped_raptor') {
      // Kadal Bara: 2-legged raptor lunges horizontally with snapping jaw & whipping counter-tail
      rootShiftX = (windup * 12 - strike * 24) * amp;
      rootShiftY = (windup * 8 - strike * 8) * amp;
      addDeg('spineMid', windup * 10 - strike * 16);
      addDeg('neck', windup * 14 - strike * 22);
      addDeg('head', windup * 10 - strike * 16);
      addDeg('frontLegNear', windup * 20 - strike * 34);
      addDeg('frontLegFar', windup * 14 - strike * 24);
      addDeg('hindLegNear', -windup * 16 + strike * 20);
      addDeg('hindLegNearLower', windup * 20 - strike * 18);
      addDeg('hindLegFar', windup * 10 - strike * 16);
      addDeg('tail1', -windup * 14 + strike * 20);
      addDeg('tail2', -windup * 18 + strike * 26);
      addDeg('tail3', -windup * 16 + strike * 24);
      setStretch('spineMid', 1 - windup * 0.04 + strike * 0.08, 1 + windup * 0.03 - strike * 0.04);
    } else if (mode === 'avian_winged') {
      // Gagak Cadas & Bayang Rimba: 2-legged avian flares wings wide & swoops forward
      rootShiftX = (windup * 10 - strike * 22) * amp;
      rootShiftY = (-windup * 14 + strike * 4) * amp;
      addDeg('spineMid', windup * 8 - strike * 12);
      addDeg('neck', windup * 10 - strike * 18);
      addDeg('head', windup * 8 - strike * 14);
      addDeg('wingNear', -windup * 26 + strike * 36);
      addDeg('wingNearOuter', -windup * 22 + strike * 30);
      addDeg('wingFar', windup * 20 - strike * 28);
      addDeg('wingFarOuter', windup * 16 - strike * 22);
      addDeg('hindLegNear', windup * 14 - strike * 22);
      addDeg('hindLegFar', windup * 10 - strike * 14);
      addDeg('tail1', -windup * 16 + strike * 22);
      addDeg('tail2', -windup * 14 + strike * 20);
    } else if (mode === 'serpentine_quad') {
      // Lembayung Sutra: S-wave coils tightly back then whips forward like an aquatic dragon
      rootShiftX = (windup * 14 - strike * 22) * amp;
      rootShiftY = (-windup * 8 + strike * 4) * amp;
      addDeg('spineMid', windup * 14 - strike * 18);
      addDeg('chest', -windup * 14 + strike * 18);
      addDeg('neck', windup * 18 - strike * 24);
      addDeg('head', -windup * 10 - strike * 12);
      addDeg('spineBase', -windup * 12 + strike * 16);
      addDeg('tail1', windup * 16 - strike * 24);
      addDeg('tail2', windup * 22 - strike * 30);
      addDeg('tail3', windup * 20 - strike * 26);
      addDeg('frontLegNear', windup * 16 - strike * 22);
      addDeg('hindLegNear', -windup * 14 + strike * 20);
    } else {
      // Raja Bara Purba (hexapod_dragon): 4 legs brace + giant wings flare + magma roar/sweep
      rootShiftX = (windup * 10 - strike * 18) * amp;
      rootShiftY = (-windup * 10 + strike * 4) * amp;
      addDeg('spineMid', windup * 8 - strike * 10);
      addDeg('chest', windup * 8 - strike * 10);
      addDeg('neck', windup * 16 - strike * 22);
      addDeg('head', windup * 12 - strike * 16);
      addDeg('wingNear', -windup * 24 + strike * 32);
      addDeg('wingNearOuter', -windup * 22 + strike * 28);
      addDeg('wingFar', windup * 18 - strike * 24);
      addDeg('wingFarOuter', windup * 14 - strike * 20);
      addDeg('frontLegNear', windup * 14 - strike * 22);
      addDeg('frontLegFar', -windup * 10 + strike * 14);
      addDeg('tail1', -windup * 14 + strike * 22);
      addDeg('tail2', -windup * 18 + strike * 28);
      addDeg('tail3', -windup * 16 + strike * 24);
    }
  } else if (animState === 'run') {
    // Biologically authentic stance/swing arc cycles for 4-legged and 2-legged locomotion!
    const s = t * 6.4;
    const isQuad =
      mode === 'quadruped_ursine' ||
      mode === 'quadruped_cervid' ||
      mode === 'quadruped_feline' ||
      mode === 'quadruped_canid' ||
      mode === 'hexapod_dragon';

    if (isQuad) {
      // Diagonal 4-legged gallop/trot with smooth stance-push & tucked-knee swing arcs:
      // frontNear pairs diagonally with hindFar; frontFar pairs diagonally with hindNear.
      const swingA = Math.sin(s);
      const swingB = Math.sin(s + Math.PI);
      const kneeLiftA = Math.pow(Math.max(0, Math.cos(s)), 1.35);
      const kneeLiftB = Math.pow(Math.max(0, -Math.cos(s)), 1.35);
      const spineFlex = Math.cos(s * 2) * 0.5 + 0.5;

      rootShiftY = (-3.5 - Math.abs(swingA) * 5.2) * amp;
      addDeg('spineMid', Math.cos(s) * 5.8);
      addDeg('chest', Math.sin(s - 0.45) * 4.8);
      addDeg('spineBase', -Math.sin(s - 0.3) * 4.2);
      addDeg('neck', -Math.cos(s) * 6.2);
      addDeg('head', Math.cos(s - 0.25) * 4.5);
      // Front Near & Front Far (upper sweep + lower knee tuck during forward swing)
      addDeg('frontLegNear', swingA * 22);
      addDeg('frontLegNearLower', -swingA * 8 - kneeLiftA * 24);
      addDeg('frontLegFar', swingB * 22);
      addDeg('frontLegFarLower', -swingB * 8 - kneeLiftB * 24);
      // Hind Near & Hind Far (diagonal pairing with hock extension)
      addDeg('hindLegNear', swingB * 22);
      addDeg('hindLegNearLower', swingB * 10 + kneeLiftB * 20);
      addDeg('hindLegFar', swingA * 22);
      addDeg('hindLegFarLower', swingA * 10 + kneeLiftA * 20);
      // Traveling elastic spine stretch + stride squash/stretch cycle + trailing tail whip
      setStretch('spineMid', 1 + (spineFlex - 0.5) * 0.09, 1 - (spineFlex - 0.5) * 0.06);
      setShear('spineMid', -Math.sin(s) * 0.065);
      setGlobalSquash(1 + Math.abs(swingA) * 0.045 - 0.025, -Math.cos(s) * 2.6);
      addDeg('tail1', Math.sin(s - 0.85) * 14);
      addDeg('tail2', Math.sin(s - 1.55) * 18);
      addDeg('tail3', Math.sin(s - 2.2) * 20);
      if (mode === 'hexapod_dragon') {
        addDeg('wingNear', Math.sin(s) * 22);
        addDeg('wingNearOuter', Math.sin(s - 0.55) * 24);
        addDeg('wingFar', -Math.sin(s) * 18);
        addDeg('wingFarOuter', -Math.sin(s - 0.55) * 20);
      }
    } else if (mode === 'serpentine_quad') {
      // Continuous traveling S-wave spine glide
      const w = t * 5.4;
      rootShiftY = Math.sin(w) * 5 * amp;
      addDeg('head', Math.sin(w) * 10);
      addDeg('neck', Math.sin(w - 0.7) * 12);
      addDeg('chest', Math.sin(w - 1.4) * 12);
      addDeg('spineMid', Math.sin(w - 2.1) * 12);
      addDeg('spineBase', Math.sin(w - 2.8) * 12);
      addDeg('tail1', Math.sin(w - 3.5) * 16);
      addDeg('tail2', Math.sin(w - 4.2) * 20);
      addDeg('tail3', Math.sin(w - 4.9) * 22);
      addDeg('frontLegNear', Math.sin(w - 1.2) * 18);
      addDeg('frontLegFar', Math.sin(w - 1.9) * 16);
      addDeg('hindLegNear', Math.sin(w - 2.8) * 18);
      addDeg('hindLegFar', Math.sin(w - 3.5) * 16);
    } else {
      // 2-legged biped sprint / winged swoop with counter-balanced tail & asymmetrical foot lift
      const stride = Math.sin(s);
      const liftNear = Math.pow(Math.max(0, Math.cos(s)), 1.35);
      const liftFar = Math.pow(Math.max(0, -Math.cos(s)), 1.35);

      rootShiftY = (-3.0 - Math.abs(stride) * 6.5) * amp;
      addDeg('spineMid', -4 + Math.cos(s * 2) * 3.8);
      addDeg('chest', -Math.cos(s * 2) * 2.5);
      addDeg('neck', 4 - Math.cos(s) * 6.5);
      addDeg('head', Math.cos(s - 0.3) * 4.0);
      addDeg('frontLegNear', -stride * 14);
      addDeg('frontLegFar', stride * 14);
      addDeg('hindLegNear', stride * 25);
      addDeg('hindLegNearLower', -stride * 10 - liftNear * 24);
      addDeg('hindLegFar', -stride * 25);
      addDeg('hindLegFarLower', stride * 10 - liftFar * 24);
      addDeg('tail1', Math.sin(s - 0.8) * 12);
      addDeg('tail2', Math.sin(s - 1.4) * 16);
      addDeg('tail3', Math.sin(s - 2.0) * 18);
      setStretch('spineMid', 1 + Math.abs(stride) * 0.065, 1 - Math.abs(stride) * 0.04);
      setShear('spineMid', -stride * 0.06);
      setGlobalSquash(1 + Math.abs(stride) * 0.045 - 0.02, -3.2 + Math.cos(s * 2) * 1.6);
      if (mode === 'avian_winged') {
        addDeg('wingNear', Math.sin(s * 0.9) * 28);
        addDeg('wingNearOuter', Math.sin(s * 0.9 - 0.55) * 26);
        addDeg('wingFar', -Math.sin(s * 0.9) * 22);
        addDeg('wingFarOuter', -Math.sin(s * 0.9 - 0.55) * 20);
      }
    }
  } else {
    // IDLE & WIN — Rich organic continuous breathing & species-accurate stance!
    const breath = Math.sin(t * 2.2);
    const breathLag = Math.sin(t * 2.2 - 0.7);
    const tailWave = Math.sin(t * 2.6 - 1.2);
    const tailWave2 = Math.sin(t * 2.6 - 2.1);
    const tailWave3 = Math.sin(t * 2.6 - 3.0);

    if (mode === 'quadruped_ursine') {
      // Heavy 4-legged bear breathing: humped shoulders expand, paws stay planted
      rootShiftY = breath * 2.4 * amp;
      addDeg('spineMid', breath * 1.8);
      addDeg('chest', -breath * 2.6);
      addDeg('neck', breathLag * 3.2);
      addDeg('head', Math.sin(t * 1.7) * 4.2);
      addDeg('frontLegNear', -breath * 2.4);
      addDeg('frontLegNearLower', breath * 3.0);
      addDeg('frontLegFar', breath * 1.8);
      addDeg('hindLegNear', breath * 1.6);
      addDeg('tail1', tailWave * 6);
      setStretch('chest', 1 + breath * 0.028, 1 + breath * 0.032);
    } else if (mode === 'quadruped_cervid') {
      // Regal 4-legged stag poise: graceful neck sway, crystal antlers glinting, poised front hoof
      rootShiftY = breath * 1.8 * amp;
      addDeg('spineMid', breath * 1.4);
      addDeg('neck', breathLag * 4.2);
      addDeg('head', Math.sin(t * 1.9 - 0.4) * 5.2);
      addDeg('antlerCrown', Math.sin(t * 1.9 - 0.8) * 2.5);
      addDeg('frontLegFar', Math.sin(t * 1.6) * 5.5);
      addDeg('frontLegFarLower', Math.sin(t * 1.6 - 0.5) * 6.5);
      addDeg('frontLegNear', -breath * 1.6);
      addDeg('hindLegNear', breath * 1.4);
      addDeg('tail1', tailWave * 9);
      setStretch('chest', 1 + breath * 0.02, 1 + breath * 0.024);
    } else if (mode === 'quadruped_feline' || mode === 'quadruped_canid') {
      // Predatory 4-legged prowl: elastic chest heave + hypnotic whipping lightning tail
      const rate = mode === 'quadruped_canid' ? 3.2 : 2.5;
      const b = Math.sin(t * rate);
      rootShiftY = b * 2.6 * amp;
      addDeg('spineMid', b * 2.4);
      addDeg('chest', -b * 3.0);
      addDeg('neck', Math.sin(t * rate - 0.6) * 4.5);
      addDeg('head', Math.sin(t * (rate * 0.8)) * 4.8);
      addDeg('frontLegNear', -b * 2.8);
      addDeg('frontLegNearLower', b * 3.2);
      addDeg('frontLegFar', b * 2.2);
      addDeg('hindLegNear', b * 2.0);
      addDeg('tail1', tailWave * 11);
      addDeg('tail2', tailWave2 * 16);
      addDeg('tail3', tailWave3 * 20);
      setStretch('chest', 1 + b * 0.026, 1 + b * 0.028);
    } else if (mode === 'biped_raptor') {
      // 2-legged agile raptor bob: springy digitigrade legs, twitching foreclaws, sweeping tail
      const b = Math.sin(t * 3.3);
      rootShiftY = b * 3.4 * amp;
      addDeg('spineMid', b * 3.2);
      addDeg('chest', -b * 2.5);
      addDeg('neck', Math.sin(t * 3.3 - 0.5) * 6.0);
      addDeg('head', Math.sin(t * 2.4) * 6.5);
      addDeg('frontLegNear', Math.sin(t * 3.8) * 10);
      addDeg('frontLegFar', Math.sin(t * 3.4 + 1.3) * 9);
      addDeg('hindLegNear', -b * 4.2);
      addDeg('hindLegNearLower', b * 5.0);
      addDeg('hindLegFar', -b * 3.6);
      addDeg('tail1', tailWave * 10);
      addDeg('tail2', tailWave2 * 14);
      addDeg('tail3', tailWave3 * 18);
    } else if (mode === 'avian_winged') {
      // 2-legged winged bird: rhythmic aerodynamic wing-mantling + sharp raptor head tilt
      const flap = Math.sin(t * 2.7);
      const flapOuter = Math.sin(t * 2.7 - 0.65);
      rootShiftY = -flap * 4.2 * amp;
      addDeg('spineMid', flap * 2.4);
      addDeg('neck', -flap * 3.5);
      addDeg('head', Math.sin(t * 2.1) * 5.5);
      addDeg('wingNear', flap * 12);
      addDeg('wingNearOuter', flapOuter * 16);
      addDeg('wingFar', -flap * 9);
      addDeg('wingFarOuter', -flapOuter * 12);
      addDeg('hindLegNear', -flap * 4.0);
      addDeg('hindLegFar', -flap * 3.5);
      addDeg('tail1', flapOuter * 9);
      addDeg('tail2', Math.sin(t * 2.7 - 1.2) * 13);
    } else if (mode === 'serpentine_quad') {
      // Continuous traveling S-wave spine undulation + paddling webbed fins
      const w = t * 2.5;
      rootShiftY = Math.sin(w) * 4.5 * amp;
      addDeg('head', Math.sin(w) * 5.5);
      addDeg('neck', Math.sin(w - 0.65) * 7.5);
      addDeg('chest', Math.sin(w - 1.3) * 7.0);
      addDeg('spineMid', Math.sin(w - 1.95) * 7.0);
      addDeg('spineBase', Math.sin(w - 2.6) * 7.5);
      addDeg('tail1', Math.sin(w - 3.25) * 11);
      addDeg('tail2', Math.sin(w - 3.9) * 16);
      addDeg('tail3', Math.sin(w - 4.55) * 20);
      addDeg('frontLegNear', Math.sin(w - 1.1) * 12);
      addDeg('frontLegFar', Math.sin(w - 1.8) * 11);
      addDeg('hindLegNear', Math.sin(w - 2.7) * 12);
      addDeg('hindLegFar', Math.sin(w - 3.4) * 11);
    } else {
      // Raja Bara Purba (hexapod_dragon): 4 legs grounded + majestic magma wing heave + sweeping tail
      const wingCycle = Math.sin(t * 2.0);
      const wingOuter = Math.sin(t * 2.0 - 0.65);
      rootShiftY = breath * 2.2 * amp;
      addDeg('spineMid', breath * 1.8);
      addDeg('chest', -breath * 2.4);
      addDeg('neck', breathLag * 4.5);
      addDeg('head', Math.sin(t * 1.8) * 5.2);
      addDeg('wingNear', wingCycle * 11);
      addDeg('wingNearOuter', wingOuter * 15);
      addDeg('wingFar', -wingCycle * 8.5);
      addDeg('wingFarOuter', -wingOuter * 11);
      addDeg('frontLegNear', -breath * 2.0);
      addDeg('frontLegNearLower', breath * 2.4);
      addDeg('hindLegNear', breath * 1.6);
      addDeg('tail1', tailWave * 9);
      addDeg('tail2', tailWave2 * 13);
      addDeg('tail3', tailWave3 * 16);
      setStretch('chest', 1 + breath * 0.026, 1 + breath * 0.032);
    }
  }

  // TELEGRAPH ORGAN COILING — Distinct physical tension on the charging organ!
  if (telegraphSlot && animState !== 'dead' && animState !== 'hit' && animState !== 'stunned') {
    const tremor = Math.sin(timeSec * 22) * (reducedMotion ? 0.3 : 1.8);
    if (telegraphSlot === 'head') {
      addDeg('neck', 14 + tremor);
      addDeg('head', -12 - tremor * 1.2);
      setStretch('head', 1.06, 1.05);
    } else if (telegraphSlot === 'body') {
      rootShiftY += 5 * amp;
      addDeg('spineMid', 8 + tremor * 0.6);
      addDeg('chest', -10 + tremor * 0.8);
      addDeg('wingNear', -18 + tremor);
      addDeg('wingFar', 14 - tremor);
      setStretch('chest', 1.07, 1.06);
    } else if (telegraphSlot === 'tail') {
      addDeg('spineBase', -10 + tremor * 0.6);
      addDeg('tail1', -20 + tremor * 1.2);
      addDeg('tail2', -26 + tremor * 1.4);
      addDeg('tail3', -22 + tremor * 1.6);
    }
  }

  return {
    degMap,
    stretchXMap,
    stretchYMap,
    shearRadMap,
    rootShiftX,
    rootShiftY,
    globalSquashX,
    globalSquashY,
    globalSkewDeg,
  };
}

export interface SolvedSkinnedMonsterPose {
  bones: SolvedSkinnedBone[];
  rootShiftX: number;
  rootShiftY: number;
  globalSquashX: number;
  globalSquashY: number;
  globalSkewDeg: number;
}

/**
 * Forward-Kinematics hierarchical solver converting local bone angles, muscle stretches,
 * and kinetic shears into continuous world-space bone transforms and anatomical
 * `calculateDeformationMatrix` results in 400x400 stage coordinates.
 */
function solveBonesFromTarget(
  mesh: CompiledMonsterMesh,
  target: SkinnedPoseTarget
): SolvedSkinnedMonsterPose {
  const solvedMap = new Map<string, SolvedSkinnedBone>();
  const solvedList: SolvedSkinnedBone[] = [];

  for (const sb of mesh.stageBones) {
    const localDeltaRad = ((target.degMap[sb.id] ?? 0) * Math.PI) / 180;
    const sx = target.stretchXMap[sb.id] ?? 1;
    const sy = target.stretchYMap[sb.id] ?? 1;
    const shearRad = target.shearRadMap[sb.id] ?? 0;
    const anatomicalZone = getMonsterBoneAnatomicalZone(sb.id);

    let worldX0: number;
    let worldY0: number;
    let parentDeltaRad = 0;

    if (!sb.parentId) {
      worldX0 = sb.x0 + target.rootShiftX;
      worldY0 = sb.y0 + target.rootShiftY;
    } else {
      const parent = solvedMap.get(sb.parentId);
      if (parent) {
        parentDeltaRad = parent.deltaRad;
        // Transform child anchor directly through parent's calculateDeformationMatrix
        // so stretched/sheared parent joints stay 100% seamlessly connected!
        const [px, py] = applyMatrix2D(parent.deform.matrix, sb.x0, sb.y0);
        worldX0 = px;
        worldY0 = py;
      } else {
        worldX0 = sb.x0 + target.rootShiftX;
        worldY0 = sb.y0 + target.rootShiftY;
      }
    }

    const deltaRad = parentDeltaRad + localDeltaRad;
    const deform = calculateDeformationMatrix({
      bindOriginX: sb.x0,
      bindOriginY: sb.y0,
      worldOriginX: worldX0,
      worldOriginY: worldY0,
      restAngleRad: sb.restAngleRad,
      deltaRad,
      squashX: sx,
      squashY: sy,
      shearRad,
      bendAngleRad: localDeltaRad,
      volumeConservation: 0.9,
      anatomicalZone,
      boneLength: sb.restLen,
    });

    const [worldX1, worldY1] = applyMatrix2D(deform.matrix, sb.x1, sb.y1);

    const solved: SolvedSkinnedBone = {
      id: sb.id,
      parentId: sb.parentId,
      partSlot: sb.partSlot,
      anatomicalZone,
      bindX0: sb.x0,
      bindY0: sb.y0,
      bindX1: sb.x1,
      bindY1: sb.y1,
      worldX0,
      worldY0,
      worldX1,
      worldY1,
      deltaRad,
      localBendRad: localDeltaRad,
      restAngleRad: sb.restAngleRad,
      stretchX: deform.effectiveStretchX,
      stretchY: deform.effectiveStretchY,
      shearRad,
      deform,
    };

    solvedMap.set(sb.id, solved);
    solvedList.push(solved);
  }

  return {
    bones: solvedList,
    rootShiftX: target.rootShiftX,
    rootShiftY: target.rootShiftY,
    globalSquashX: target.globalSquashX,
    globalSquashY: target.globalSquashY,
    globalSkewDeg: target.globalSkewDeg,
  };
}

/**
 * Stateless single-frame pose solver (used for static previews and tests).
 */
export function solveSkinnedMonsterPose(
  mesh: CompiledMonsterMesh,
  params: SkinnedPoseParams
): SolvedSkinnedMonsterPose {
  const target = evaluateTargetSkinnedPose(mesh, params);
  return solveBonesFromTarget(mesh, target);
}

/**
 * Stateful frame-delta pose cross-fader that guarantees zero snapping/popping when
 * 4-legged and 2-legged monsters transition between idle, run, anticipation, attack,
 * cast, dodge, hit, stunned, and dead states.
 */
export class SkinnedPoseBlender {
  private currentDeg: Record<string, number> = {};
  private currentStretchX: Record<string, number> = {};
  private currentStretchY: Record<string, number> = {};
  private currentShearRad: Record<string, number> = {};
  private currentRootX = 0;
  private currentRootY = 0;
  private currentGlobalSquashX = 1;
  private currentGlobalSquashY = 1;
  private currentGlobalSkewDeg = 0;
  private initialized = false;
  private lastAnimState = '';
  private actionElapsed = 0;

  public reset(): void {
    this.currentDeg = {};
    this.currentStretchX = {};
    this.currentStretchY = {};
    this.currentShearRad = {};
    this.currentRootX = 0;
    this.currentRootY = 0;
    this.currentGlobalSquashX = 1;
    this.currentGlobalSquashY = 1;
    this.currentGlobalSkewDeg = 0;
    this.initialized = false;
    this.lastAnimState = '';
    this.actionElapsed = 0;
  }

  public step(
    mesh: CompiledMonsterMesh,
    params: SkinnedPoseParams,
    dtSec: number,
    snapInstant = false
  ): SolvedSkinnedMonsterPose {
    const dt = Math.max(0.001, Math.min(0.08, dtSec));

    if (params.animState !== this.lastAnimState) {
      this.lastAnimState = params.animState;
      this.actionElapsed = 0;
    } else {
      this.actionElapsed += dt;
    }

    const target = evaluateTargetSkinnedPose(mesh, {
      ...params,
      actionTimeSec: this.actionElapsed,
    });

    if (!this.initialized || snapInstant) {
      this.currentDeg = { ...target.degMap };
      this.currentStretchX = { ...target.stretchXMap };
      this.currentStretchY = { ...target.stretchYMap };
      this.currentShearRad = { ...target.shearRadMap };
      this.currentRootX = target.rootShiftX;
      this.currentRootY = target.rootShiftY;
      this.currentGlobalSquashX = target.globalSquashX;
      this.currentGlobalSquashY = target.globalSquashY;
      this.currentGlobalSkewDeg = target.globalSkewDeg;
      this.initialized = true;
      return solveBonesFromTarget(mesh, target);
    }

    // Fast, crisp response on impact/strike; silky organic cross-fade on locomotion transitions
    const blendRate =
      params.animState === 'hit'
        ? 22
        : params.animState === 'attack' || params.animState === 'cast' || params.animState === 'dodge'
        ? 16
        : params.animState === 'dead'
        ? 12
        : 10.5;
    const alpha = 1 - Math.exp(-blendRate * dt);

    this.currentRootX += (target.rootShiftX - this.currentRootX) * alpha;
    this.currentRootY += (target.rootShiftY - this.currentRootY) * alpha;
    this.currentGlobalSquashX += (target.globalSquashX - this.currentGlobalSquashX) * alpha;
    this.currentGlobalSquashY += (target.globalSquashY - this.currentGlobalSquashY) * alpha;
    this.currentGlobalSkewDeg += (target.globalSkewDeg - this.currentGlobalSkewDeg) * alpha;

    for (const sb of mesh.stageBones) {
      const id = sb.id;
      const tDeg = target.degMap[id] ?? 0;
      const cDeg = this.currentDeg[id] ?? 0;
      this.currentDeg[id] = cDeg + (tDeg - cDeg) * alpha;

      const tSx = target.stretchXMap[id] ?? 1;
      const cSx = this.currentStretchX[id] ?? 1;
      this.currentStretchX[id] = cSx + (tSx - cSx) * alpha;

      const tSy = target.stretchYMap[id] ?? 1;
      const cSy = this.currentStretchY[id] ?? 1;
      this.currentStretchY[id] = cSy + (tSy - cSy) * alpha;

      const tSh = target.shearRadMap[id] ?? 0;
      const cSh = this.currentShearRad[id] ?? 0;
      this.currentShearRad[id] = cSh + (tSh - cSh) * alpha;
    }

    return solveBonesFromTarget(mesh, {
      degMap: this.currentDeg,
      stretchXMap: this.currentStretchX,
      stretchYMap: this.currentStretchY,
      shearRadMap: this.currentShearRad,
      rootShiftX: this.currentRootX,
      rootShiftY: this.currentRootY,
      globalSquashX: this.currentGlobalSquashX,
      globalSquashY: this.currentGlobalSquashY,
      globalSkewDeg: this.currentGlobalSkewDeg,
    });
  }
}

export interface GlobalMonsterSquashParams {
  squashX: number;
  squashY: number;
  skewDeg: number;
}

/**
 * Evaluates anatomical Linear Blend Skinning (LBS) using `calculateDeformationMatrix`
 * per bone + smooth mid-segment muscle-belly bulge/tendon-pull + floor-anchored global
 * squash-and-stretch across every vertex of the continuous 28x28 triangle mesh.
 * Writes deformed stage-space coordinates `(x, y)` into `outPositions` (length = vertices.length * 2).
 */
export function deformMonsterMeshLBS(
  mesh: CompiledMonsterMesh,
  solvedBones: SolvedSkinnedBone[],
  outPositions: Float32Array,
  globalSquash?: GlobalMonsterSquashParams
): void {
  const nBones = solvedBones.length;
  const boneDeforms: DeformationMatrixResult[] = new Array(nBones);
  for (let i = 0; i < nBones; i++) {
    const b = solvedBones[i];
    // Reuse precomputed anatomical deformation matrix from `calculateDeformationMatrix`
    // (or compute on the fly if caller constructed a partial bone list)
    boneDeforms[i] =
      b.deform ??
      calculateDeformationMatrix({
        bindOriginX: b.bindX0,
        bindOriginY: b.bindY0,
        worldOriginX: b.worldX0,
        worldOriginY: b.worldY0,
        restAngleRad: b.restAngleRad,
        deltaRad: b.deltaRad,
        squashX: b.stretchX,
        squashY: b.stretchY,
        shearRad: b.shearRad ?? 0,
        bendAngleRad: b.localBendRad ?? 0,
        volumeConservation: 0.9,
        anatomicalZone: b.anatomicalZone ?? getMonsterBoneAnatomicalZone(b.id),
        boneLength: Math.max(4, Math.hypot(b.bindX1 - b.bindX0, b.bindY1 - b.bindY0)),
      });
  }

  const hasGlobalSquash =
    globalSquash &&
    (Math.abs(globalSquash.squashX - 1) > 0.002 ||
      Math.abs(globalSquash.squashY - 1) > 0.002 ||
      Math.abs(globalSquash.skewDeg) > 0.05);

  const globalDeformArg = hasGlobalSquash
    ? {
        matrix: calculateGlobalSquashMatrix(
          200,
          342,
          globalSquash.squashX,
          globalSquash.squashY,
          globalSquash.skewDeg
        ),
        floorY: 342,
        bodyHeight: Math.max(120, mesh.cropH * mesh.stageScale),
        // Mid-torso expands organically during vertical squash and narrows tautly during stretch
        muscleBulgeX: Math.max(-0.14, Math.min(0.18, (1 - globalSquash.squashY) * 0.42)),
      }
    : undefined;

  const verts = mesh.vertices;
  for (let i = 0; i < verts.length; i++) {
    const v = verts[i];
    const [x, y] = deformVertexMultiBoneLBS(
      v.bx,
      v.by,
      v.b0,
      v.b1,
      v.b2,
      v.b3,
      v.w0,
      v.w1,
      v.w2,
      v.w3,
      boneDeforms,
      globalDeformArg
    );
    outPositions[i * 2] = x;
    outPositions[i * 2 + 1] = y;
  }
}

export interface MeshShaderUniforms {
  rimRgb: [number, number, number];
  rimStrength: number;
  veinRgb: [number, number, number];
  veinStrength: number;
  contrastBoost: number;
  saturationBoost: number;
  prismaticMix: number;
  timeSec: number;
  hitFlash: boolean;
  silhouetteMode: boolean;
  telegraphSlot: MonsterPartSlot | null;
  brokenMask: [number, number, number]; // [headBroken, bodyBroken, tailBroken]
}

const VERT_SRC = `#version 300 es
precision highp float;
in vec2 aPos;
in vec2 aUv;
in vec3 aPartWeights;

out vec2 vUv;
out vec3 vPartWeights;

void main() {
  vUv = aUv;
  vPartWeights = aPartWeights;
  // Convert 400x400 stage coords to clip space [-1, 1]
  vec2 clip = vec2((aPos.x / 400.0) * 2.0 - 1.0, 1.0 - (aPos.y / 400.0) * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexelSize;
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform vec3 uVeinColor;
uniform float uVeinStrength;
uniform float uContrast;
uniform float uSaturation;
uniform float uPrismatic;
uniform float uTime;
uniform float uHitFlash;
uniform float uSilhouette;
uniform vec3 uTelegraphMask;
uniform vec3 uBrokenMask;

in vec2 vUv;
in vec3 vPartWeights;
out vec4 outColor;

vec3 adjustSat(vec3 c, float s) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(vec3(l), c, s);
}

void main() {
  vec4 tex = texture(uTex, vUv);
  if (tex.a < 0.04) discard;

  if (uSilhouette > 0.5) {
    outColor = vec4(0.06, 0.08, 0.12, tex.a * 0.92);
    return;
  }

  vec3 col = tex.rgb;
  // Contrast & saturation calibration per variant tier
  col = (col - 0.5) * uContrast + 0.5;
  col = adjustSat(col, uSaturation);
  col = clamp(col, 0.0, 1.0);

  // Detect silhouette rim edge in screen/texture space for anime cel rim-lighting
  float aL = texture(uTex, vUv + vec2(-uTexelSize.x * 3.0, 0.0)).a;
  float aR = texture(uTex, vUv + vec2(uTexelSize.x * 3.0, 0.0)).a;
  float aU = texture(uTex, vUv + vec2(0.0, -uTexelSize.y * 3.0)).a;
  float aD = texture(uTex, vUv + vec2(0.0, uTexelSize.y * 3.0)).a;
  float edge = clamp(1.0 - min(min(aL, aR), min(aU, aD)), 0.0, 1.0);
  // Bias rim light toward upper-left key light facing the Shinobi
  float directionalRim = clamp((1.0 - aL) * 0.65 + (1.0 - aU) * 0.65 + edge * 0.35, 0.0, 1.0);
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  // Preserve dark ink lines (lum < 0.14 stays crisp ink)
  float nonInk = smoothstep(0.10, 0.28, lum);

  vec3 rimTint = uRimColor;
  if (uPrismatic > 0.01) {
    vec3 prism = 0.55 + 0.45 * cos(uTime * 2.4 + vUv.xyx * 5.0 + vec3(0.0, 2.1, 4.2));
    rimTint = mix(rimTint, prism, uPrismatic);
  }
  col += rimTint * directionalRim * uRimStrength * 0.68 * nonInk;

  // Flowing elemental chakra veins for Alfa / Tetua / Apex / Legenda & Rage/Critical phases
  if (uVeinStrength > 0.02) {
    float wave = sin((vUv.x * 18.0 + vUv.y * 14.0) - uTime * 3.2) *
                 cos((vUv.x * 11.0 - vUv.y * 17.0) + uTime * 1.9);
    float veinLine = smoothstep(0.66, 0.94, abs(wave));
    float pulse = 0.65 + 0.35 * sin(uTime * 3.8);
    col += uVeinColor * veinLine * uVeinStrength * 0.42 * pulse * nonInk;
  }

  // Localized Organ Telegraph Charge-Up Glow
  float teleWeight = dot(vPartWeights, uTelegraphMask);
  if (teleWeight > 0.05) {
    float telePulse = 0.55 + 0.45 * sin(uTime * 11.0);
    float teleRim = directionalRim * 0.7 + 0.35;
    col = mix(col, mix(uVeinColor, vec3(1.0, 0.96, 0.75), 0.45), teleWeight * telePulse * 0.48 * nonInk);
    col += uVeinColor * teleWeight * teleRim * telePulse * 0.55;
  }

  // Permanent Part-Break Fracture Darkening & Scar Crack Glow
  float brokenWeight = dot(vPartWeights, uBrokenMask);
  if (brokenWeight > 0.12) {
    float crackPattern = smoothstep(0.82, 0.97, abs(sin(vUv.x * 46.0 + vUv.y * 32.0) * cos(vUv.y * 38.0 - vUv.x * 24.0)));
    col *= mix(1.0, 0.76, brokenWeight * 0.75);
    col += uVeinColor * crackPattern * brokenWeight * 0.55;
  }

  // Impact Hit Flash
  if (uHitFlash > 0.5) {
    col = mix(col, vec3(1.0, 0.98, 0.94), 0.78);
  }

  outColor = vec4(clamp(col, 0.0, 1.0), tex.a);
}
`;

/**
 * High-performance WebGL2 renderer for continuously skinned monster meshes with
 * unified elemental cel-shader, telegraph organ masks, and automatic Canvas2D fallback.
 */
export class SkinnedMonsterRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private posBuf: WebGLBuffer | null = null;
  private uvBuf: WebGLBuffer | null = null;
  private partBuf: WebGLBuffer | null = null;
  private idxBuf: WebGLBuffer | null = null;
  private texture: WebGLTexture | null = null;
  private boundMesh: CompiledMonsterMesh | null = null;
  private posScratch: Float32Array | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    try {
      const gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
      });
      if (gl && this.initWebGL(gl)) {
        this.gl = gl;
      }
    } catch {
      this.gl = null;
    }

    if (!this.gl) {
      this.ctx2d = canvas.getContext('2d');
    }
  }

  private initWebGL(gl: WebGL2RenderingContext): boolean {
    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return false;

    const prog = gl.createProgram();
    if (!prog) return false;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return false;
    }

    this.program = prog;
    this.vao = gl.createVertexArray();
    this.posBuf = gl.createBuffer();
    this.uvBuf = gl.createBuffer();
    this.partBuf = gl.createBuffer();
    this.idxBuf = gl.createBuffer();
    this.texture = gl.createTexture();

    const names = [
      'uTex',
      'uTexelSize',
      'uRimColor',
      'uRimStrength',
      'uVeinColor',
      'uVeinStrength',
      'uContrast',
      'uSaturation',
      'uPrismatic',
      'uTime',
      'uHitFlash',
      'uSilhouette',
      'uTelegraphMask',
      'uBrokenMask',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }

  public bindMesh(mesh: CompiledMonsterMesh): void {
    if (this.boundMesh === mesh) return;
    this.boundMesh = mesh;
    this.posScratch = new Float32Array(mesh.vertices.length * 2);

    const gl = this.gl;
    if (!gl || !this.program || !this.vao) return;

    const uvs = new Float32Array(mesh.vertices.length * 2);
    const parts = new Float32Array(mesh.vertices.length * 3);
    for (let i = 0; i < mesh.vertices.length; i++) {
      const v = mesh.vertices[i];
      uvs[i * 2] = v.u;
      uvs[i * 2 + 1] = v.v;
      parts[i * 3] = v.pHead;
      parts[i * 3 + 1] = v.pBody;
      parts[i * 3 + 2] = v.pTail;
    }

    gl.bindVertexArray(this.vao);

    const aPos = gl.getAttribLocation(this.program, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, this.posScratch.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const aUv = gl.getAttribLocation(this.program, 'aUv');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aUv);
    gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

    const aPart = gl.getAttribLocation(this.program, 'aPartWeights');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.partBuf);
    gl.bufferData(gl.ARRAY_BUFFER, parts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aPart);
    gl.vertexAttribPointer(aPart, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      mesh.textureCanvas
    );

    gl.bindVertexArray(null);
  }

  public render(
    mesh: CompiledMonsterMesh,
    solvedBones: SolvedSkinnedBone[],
    u: MeshShaderUniforms,
    globalSquash?: GlobalMonsterSquashParams
  ): Float32Array {
    this.bindMesh(mesh);
    const positions = this.posScratch!;
    deformMonsterMeshLBS(mesh, solvedBones, positions, globalSquash);

    if (this.gl && this.program && this.vao) {
      const gl = this.gl;
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(this.program);
      gl.bindVertexArray(this.vao);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.posBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.uniform1i(this.uniforms.uTex, 0);
      gl.uniform2f(
        this.uniforms.uTexelSize,
        1 / Math.max(1, mesh.cropW),
        1 / Math.max(1, mesh.cropH)
      );
      gl.uniform3f(this.uniforms.uRimColor, u.rimRgb[0], u.rimRgb[1], u.rimRgb[2]);
      gl.uniform1f(this.uniforms.uRimStrength, u.rimStrength);
      gl.uniform3f(this.uniforms.uVeinColor, u.veinRgb[0], u.veinRgb[1], u.veinRgb[2]);
      gl.uniform1f(this.uniforms.uVeinStrength, u.veinStrength);
      gl.uniform1f(this.uniforms.uContrast, u.contrastBoost);
      gl.uniform1f(this.uniforms.uSaturation, u.saturationBoost);
      gl.uniform1f(this.uniforms.uPrismatic, u.prismaticMix);
      gl.uniform1f(this.uniforms.uTime, u.timeSec);
      gl.uniform1f(this.uniforms.uHitFlash, u.hitFlash ? 1 : 0);
      gl.uniform1f(this.uniforms.uSilhouette, u.silhouetteMode ? 1 : 0);
      gl.uniform3f(
        this.uniforms.uTelegraphMask,
        u.telegraphSlot === 'head' ? 1 : 0,
        u.telegraphSlot === 'body' ? 1 : 0,
        u.telegraphSlot === 'tail' ? 1 : 0
      );
      gl.uniform3f(
        this.uniforms.uBrokenMask,
        u.brokenMask[0],
        u.brokenMask[1],
        u.brokenMask[2]
      );

      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
      return positions;
    }

    // Automatic Canvas2D textured-triangle affine skinning fallback (zero-seam + shader parity)
    if (this.ctx2d) {
      const ctx = this.ctx2d;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const sx = w / 400;
      const sy = h / 400;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;

      const verts = mesh.vertices;
      const idx = mesh.indices;
      const tex = mesh.textureCanvas;
      const tw = tex.width;
      const th = tex.height;

      for (let t = 0; t < idx.length; t += 3) {
        const i0 = idx[t];
        const i1 = idx[t + 1];
        const i2 = idx[t + 2];

        const x0 = positions[i0 * 2] * sx;
        const y0 = positions[i0 * 2 + 1] * sy;
        const x1 = positions[i1 * 2] * sx;
        const y1 = positions[i1 * 2 + 1] * sy;
        const x2 = positions[i2 * 2] * sx;
        const y2 = positions[i2 * 2 + 1] * sy;

        const u0 = verts[i0].u * tw;
        const v0 = verts[i0].v * th;
        const u1 = verts[i1].u * tw;
        const v1 = verts[i1].v * th;
        const u2 = verts[i2].u * tw;
        const v2 = verts[i2].v * th;

        const det = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
        if (Math.abs(det) < 1e-4) continue;

        // 0.65px outward expansion eliminates hairline cracks between adjacent 2D affine triangles
        const cx = (x0 + x1 + x2) / 3;
        const cy = (y0 + y1 + y2) / 3;
        const expand = (px: number, py: number): [number, number] => {
          const dx = px - cx;
          const dy = py - cy;
          const len = Math.hypot(dx, dy) || 1;
          return [px + (dx / len) * 0.65, py + (dy / len) * 0.65];
        };
        const [ex0, ey0] = expand(x0, y0);
        const [ex1, ey1] = expand(x1, y1);
        const [ex2, ey2] = expand(x2, y2);

        const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / det;
        const b = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / det;
        const c = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / det;
        const d = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / det;
        const e =
          (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / det;
        const f =
          (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / det;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ex0, ey0);
        ctx.lineTo(ex1, ey1);
        ctx.lineTo(ex2, ey2);
        ctx.closePath();
        ctx.clip();
        ctx.setTransform(a, b, c, d, e, f);
        ctx.drawImage(tex, 0, 0);
        ctx.restore();
      }

      // Visual parity compositing passes on Canvas2D (silhouette, hit flash, telegraph organ pulse)
      if (u.silhouetteMode) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(15, 20, 31, 0.94)';
        ctx.fillRect(0, 0, w, h);
      } else {
        if (u.telegraphSlot) {
          const pulse = 0.22 + 0.16 * Math.sin(u.timeSec * 11);
          const vr = Math.round(u.veinRgb[0] * 255);
          const vg = Math.round(u.veinRgb[1] * 255);
          const vb = Math.round(u.veinRgb[2] * 255);
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = `rgba(${vr}, ${vg}, ${vb}, ${pulse.toFixed(3)})`;
          ctx.fillRect(0, 0, w, h);
        }
        if (u.hitFlash) {
          ctx.globalCompositeOperation = 'source-atop';
          ctx.fillStyle = 'rgba(255, 250, 240, 0.78)';
          ctx.fillRect(0, 0, w, h);
        }
      }
      ctx.restore();
    }

    return positions;
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.texture) gl.deleteTexture(this.texture);
    if (this.posBuf) gl.deleteBuffer(this.posBuf);
    if (this.uvBuf) gl.deleteBuffer(this.uvBuf);
    if (this.partBuf) gl.deleteBuffer(this.partBuf);
    if (this.idxBuf) gl.deleteBuffer(this.idxBuf);
    if (this.vao) gl.deleteVertexArray(this.vao);
    if (this.program) gl.deleteProgram(this.program);
    this.gl = null;
  }
}
