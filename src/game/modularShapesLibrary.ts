import type { ElementType } from './types';
import type { PainterLayerId } from './staticFullbodyMaster';
import type { RigAnimState } from '../components/sprites/shinobiRigEngine';

/**
 * ============================================================================
 * TAHAP 2 — MODULAR SHAPES LIBRARY (ANATOMI CUTOUT + ACTION VFX VECTOR SHAPES)
 * ============================================================================
 * Organizes all 45 Flash-style cutout & FX vector shapes uploaded by the user:
 *  - 18 Anatomical Cutout Shape Descriptors (modeled on assets 1..37) mapped 1:1
 *    to our customizable 10-slot 2D 3/4 character rig & pivot coordinates.
 *  - 26 Action VFX Vector Shapes (assets 39..64) categorized for light peak-only
 *    jurus effects that auto-tint cleanly to the character's active element.
 */

export type AnatomyShapeGroup = 'kepala' | 'torso' | 'lengan' | 'kaki' | 'senjata_kain';
export type ActionVfxCategory =
  | 'burst_star'
  | 'slash_crescent'
  | 'speed_streaks'
  | 'shockwave_plume'
  | 'spark_scatter'
  | 'katakana_impact';

export type HighlightPartGroup =
  | 'all'
  | 'head'
  | 'hair'
  | 'torso'
  | 'waist'
  | 'rear_arm'
  | 'lead_arm'
  | 'rear_leg'
  | 'lead_leg'
  | 'weapon'
  | 'cape_scarf';

export interface CutoutAnatomyShapeDescriptor {
  id: string;
  label: string;
  group: AnatomyShapeGroup;
  highlightGroup: HighlightPartGroup;
  layerId: PainterLayerId;
  pivotName: string;
  /** Equipment slot(s) bound to this anatomical cutout shape */
  boundSlotLabel: string;
  /** Reference Flash cutout SVG asset uploaded by the user */
  referenceSvgUrl: string;
  referenceCode: string;
}

export interface ActionVfxShapeDescriptor {
  id: string;
  code: string;
  label: string;
  category: ActionVfxCategory;
  svgUrl: string;
  /** Anchor zone on the 210x266 character stage */
  anchor: 'chest' | 'hand' | 'floor' | 'air' | 'impact';
  baseScale: number;
  baseRotationDeg: number;
}

export const CUTOUT_ANATOMY_SHAPES: CutoutAnatomyShapeDescriptor[] = [
  {
    id: 'hair_back_strands',
    label: 'Rambut Belakang & Helai',
    group: 'kepala',
    highlightGroup: 'hair',
    layerId: 'back_hair_cape',
    pivotName: 'hairBack (88, 46)',
    boundSlotLabel: 'Gaya & Warna Rambut',
    referenceSvgUrl: '/assets/aistudio/1_78b76da5.svg',
    referenceCode: 'SVG #01',
  },
  {
    id: 'head_face_mask',
    label: 'Kepala 3/4 & Wajah Dinamis',
    group: 'kepala',
    highlightGroup: 'head',
    layerId: 'head_face',
    pivotName: 'neck (103, 66)',
    boundSlotLabel: 'Kepala · Mata 30fps · Aksesori Wajah',
    referenceSvgUrl: '/assets/aistudio/25_7477baf4.svg',
    referenceCode: 'SVG #25',
  },
  {
    id: 'torso_chest_neck',
    label: 'Torso 3/4 & Leher',
    group: 'torso',
    highlightGroup: 'torso',
    layerId: 'torso_chest',
    pivotName: 'spine (102, 114)',
    boundSlotLabel: 'Zirah Dada · Warna Kain & Logam',
    referenceSvgUrl: '/assets/aistudio/23_d5ff2d77.svg',
    referenceCode: 'SVG #23',
  },
  {
    id: 'pelvis_hip_obi',
    label: 'Panggul, Obi & Rok/Hakama',
    group: 'torso',
    highlightGroup: 'waist',
    layerId: 'waist_cloth',
    pivotName: 'hip (102, 125)',
    boundSlotLabel: 'Pinggang · Sabuk & Lipatan Kain',
    referenceSvgUrl: '/assets/aistudio/21_563bccdc.svg',
    referenceCode: 'SVG #21',
  },
  {
    id: 'rear_upper_arm',
    label: 'Lengan Atas Belakang',
    group: 'lengan',
    highlightGroup: 'rear_arm',
    layerId: 'rear_arm',
    pivotName: 'nearShoulder (91, 75)',
    boundSlotLabel: 'Pelindung Bahu Kiri',
    referenceSvgUrl: '/assets/aistudio/19_a1a6a260.svg',
    referenceCode: 'SVG #19',
  },
  {
    id: 'rear_forearm_wrap',
    label: 'Lengan Bawah Belakang & Balutan',
    group: 'lengan',
    highlightGroup: 'rear_arm',
    layerId: 'rear_arm',
    pivotName: 'nearElbow (84, 109)',
    boundSlotLabel: 'Vambrace Kiri',
    referenceSvgUrl: '/assets/aistudio/17_2b216e74.svg',
    referenceCode: 'SVG #17',
  },
  {
    id: 'rear_hand_open',
    label: 'Tangan Belakang (Terbuka/Segel)',
    group: 'lengan',
    highlightGroup: 'rear_arm',
    layerId: 'rear_arm',
    pivotName: 'nearHand (89, 141)',
    boundSlotLabel: 'Tangan Kiri / Segel',
    referenceSvgUrl: '/assets/aistudio/15_ed93b9c4.svg',
    referenceCode: 'SVG #15',
  },
  {
    id: 'lead_upper_arm',
    label: 'Lengan Atas Depan',
    group: 'lengan',
    highlightGroup: 'lead_arm',
    layerId: 'lead_arm_weapon',
    pivotName: 'farShoulder (113, 74)',
    boundSlotLabel: 'Pelindung Bahu Kanan',
    referenceSvgUrl: '/assets/aistudio/27_9cee3563.svg',
    referenceCode: 'SVG #27',
  },
  {
    id: 'lead_forearm_grip',
    label: 'Lengan Bawah Depan & Pergelangan',
    group: 'lengan',
    highlightGroup: 'lead_arm',
    layerId: 'lead_arm_weapon',
    pivotName: 'farElbow (118, 108)',
    boundSlotLabel: 'Vambrace Kanan',
    referenceSvgUrl: '/assets/aistudio/31_5e9d9063.svg',
    referenceCode: 'SVG #31',
  },
  {
    id: 'lead_bandage_guard',
    label: 'Pelindung Balutan & Genggaman',
    group: 'lengan',
    highlightGroup: 'lead_arm',
    layerId: 'lead_arm_weapon',
    pivotName: 'farHand (125, 141)',
    boundSlotLabel: 'Sarung Tangan & Cincin',
    referenceSvgUrl: '/assets/aistudio/33_174a5380.svg',
    referenceCode: 'SVG #33',
  },
  {
    id: 'rear_thigh',
    label: 'Paha Belakang',
    group: 'kaki',
    highlightGroup: 'rear_leg',
    layerId: 'rear_leg',
    pivotName: 'farHip (96, 126)',
    boundSlotLabel: 'Celana / Pelindung Paha Kiri',
    referenceSvgUrl: '/assets/aistudio/5_e10ccbb4.svg',
    referenceCode: 'SVG #05',
  },
  {
    id: 'rear_shin_wrap',
    label: 'Betis Belakang & Greave',
    group: 'kaki',
    highlightGroup: 'rear_leg',
    layerId: 'rear_leg',
    pivotName: 'farKnee (91, 186)',
    boundSlotLabel: 'Greaves Kiri',
    referenceSvgUrl: '/assets/aistudio/7_567f538b.svg',
    referenceCode: 'SVG #07',
  },
  {
    id: 'rear_foot_sandal',
    label: 'Telapak & Sandal Belakang',
    group: 'kaki',
    highlightGroup: 'rear_leg',
    layerId: 'rear_leg',
    pivotName: 'rearFoot (85, 248)',
    boundSlotLabel: 'Sandal Shinobi Kiri',
    referenceSvgUrl: '/assets/aistudio/3_5d1709cf.svg',
    referenceCode: 'SVG #03',
  },
  {
    id: 'lead_thigh',
    label: 'Paha Depan + Holster Kunai',
    group: 'kaki',
    highlightGroup: 'lead_leg',
    layerId: 'lead_leg',
    pivotName: 'nearHip (109, 125)',
    boundSlotLabel: 'Paha Kanan & Kantong Kunai',
    referenceSvgUrl: '/assets/aistudio/11_19a0970f.svg',
    referenceCode: 'SVG #11',
  },
  {
    id: 'lead_shin_wrap',
    label: 'Betis Depan & Balutan',
    group: 'kaki',
    highlightGroup: 'lead_leg',
    layerId: 'lead_leg',
    pivotName: 'nearKnee (115, 186)',
    boundSlotLabel: 'Greaves Kanan',
    referenceSvgUrl: '/assets/aistudio/13_374386e5.svg',
    referenceCode: 'SVG #13',
  },
  {
    id: 'lead_foot_sandal',
    label: 'Telapak & Sandal Depan',
    group: 'kaki',
    highlightGroup: 'lead_leg',
    layerId: 'lead_leg',
    pivotName: 'leadFoot (120, 248)',
    boundSlotLabel: 'Sandal Shinobi Kanan',
    referenceSvgUrl: '/assets/aistudio/9_4a449a9d.svg',
    referenceCode: 'SVG #09',
  },
  {
    id: 'weapon_blade_slot',
    label: 'Senjata Utama (Kunai/Katana)',
    group: 'senjata_kain',
    highlightGroup: 'weapon',
    layerId: 'lead_arm_weapon',
    pivotName: 'farHand (125, 141)',
    boundSlotLabel: 'Slot Senjata & Aura Bilah',
    referenceSvgUrl: '/assets/aistudio/29_7ee52f67.svg',
    referenceCode: 'SVG #29',
  },
  {
    id: 'cape_scarf_chain',
    label: 'Jubah & Syal 3-Segmen (Fisika)',
    group: 'senjata_kain',
    highlightGroup: 'cape_scarf',
    layerId: 'back_hair_cape',
    pivotName: 'scarf1→3 (96, 70)',
    boundSlotLabel: 'Punggung · Jubah & Syal Terinterpolasi',
    referenceSvgUrl: '/assets/aistudio/35_08ff528c.svg',
    referenceCode: 'SVG #35',
  },
];

export const ACTION_VFX_SHAPES: ActionVfxShapeDescriptor[] = [
  // Radial Burst Stars
  { id: 'vfx_burst_37', code: '#37', label: 'Bintang Benturan Inti', category: 'burst_star', svgUrl: '/assets/aistudio/37_a169f290.svg', anchor: 'impact', baseScale: 0.56, baseRotationDeg: 0 },
  { id: 'vfx_burst_39', code: '#39', label: 'Bintang Ledakan Tajam A', category: 'burst_star', svgUrl: '/assets/aistudio/39_5c753b75.svg', anchor: 'hand', baseScale: 0.52, baseRotationDeg: -10 },
  { id: 'vfx_burst_41', code: '#41', label: 'Bintang Ledakan Tajam B', category: 'burst_star', svgUrl: '/assets/aistudio/41_1017b29c.svg', anchor: 'hand', baseScale: 0.56, baseRotationDeg: 8 },
  { id: 'vfx_burst_43', code: '#43', label: 'Kilatan Puncak Energi', category: 'burst_star', svgUrl: '/assets/aistudio/43_f9587f5d.svg', anchor: 'impact', baseScale: 0.58, baseRotationDeg: 14 },
  { id: 'vfx_burst_60', code: '#60', label: 'Bintang Hantaman Cepat', category: 'katakana_impact', svgUrl: '/assets/aistudio/60_7505611c.svg', anchor: 'impact', baseScale: 0.52, baseRotationDeg: -8 },

  // Crescent Slash Smears
  { id: 'vfx_slash_40', code: '#40', label: 'Tebasan Bulan Sabit I', category: 'slash_crescent', svgUrl: '/assets/aistudio/40_e94fe8a4.svg', anchor: 'hand', baseScale: 0.64, baseRotationDeg: -12 },
  { id: 'vfx_slash_42', code: '#42', label: 'Tebasan Bulan Sabit II', category: 'slash_crescent', svgUrl: '/assets/aistudio/42_fe3c6c25.svg', anchor: 'hand', baseScale: 0.68, baseRotationDeg: 4 },
  { id: 'vfx_slash_44', code: '#44', label: 'Tebasan Lengkung Lebar', category: 'slash_crescent', svgUrl: '/assets/aistudio/44_1020dcd3.svg', anchor: 'hand', baseScale: 0.7, baseRotationDeg: 10 },
  { id: 'vfx_slash_45', code: '#45', label: 'Tebasan Udara Melingkar', category: 'slash_crescent', svgUrl: '/assets/aistudio/45_263740fc.svg', anchor: 'air', baseScale: 0.66, baseRotationDeg: -18 },
  { id: 'vfx_slash_46', code: '#46', label: 'Busur Sabetan Cepat', category: 'slash_crescent', svgUrl: '/assets/aistudio/46_004d73ba.svg', anchor: 'air', baseScale: 0.62, baseRotationDeg: -6 },
  { id: 'vfx_slash_47', code: '#47', label: 'Sisa Sabetan Akhir', category: 'slash_crescent', svgUrl: '/assets/aistudio/47_ac00fbbf.svg', anchor: 'hand', baseScale: 0.58, baseRotationDeg: 14 },

  // Speed & Motion Streaks
  { id: 'vfx_streak_48', code: '#48', label: 'Garis Kecepatan Diagonal A', category: 'speed_streaks', svgUrl: '/assets/aistudio/48_14d04de4.svg', anchor: 'air', baseScale: 0.62, baseRotationDeg: -14 },
  { id: 'vfx_streak_49', code: '#49', label: 'Garis Kecepatan Diagonal B', category: 'speed_streaks', svgUrl: '/assets/aistudio/49_ded445cf.svg', anchor: 'air', baseScale: 0.64, baseRotationDeg: -8 },
  { id: 'vfx_streak_50', code: '#50', label: 'Garis Dorongan Lompat', category: 'speed_streaks', svgUrl: '/assets/aistudio/50_ea5a8532.svg', anchor: 'air', baseScale: 0.62, baseRotationDeg: -22 },
  { id: 'vfx_streak_51', code: '#51', label: 'Garis Hembusan Angin', category: 'speed_streaks', svgUrl: '/assets/aistudio/51_ab020540.svg', anchor: 'chest', baseScale: 0.58, baseRotationDeg: 0 },
  { id: 'vfx_streak_52', code: '#52', label: 'Garis Aliran Lonjakan', category: 'speed_streaks', svgUrl: '/assets/aistudio/52_e80ce741.svg', anchor: 'air', baseScale: 0.6, baseRotationDeg: -16 },

  // Scattering Sparks & Debris
  { id: 'vfx_spark_53', code: '#53', label: 'Percikan Energi Halus I', category: 'spark_scatter', svgUrl: '/assets/aistudio/53_64d9a2d3.svg', anchor: 'floor', baseScale: 0.56, baseRotationDeg: 0 },
  { id: 'vfx_spark_54', code: '#54', label: 'Percikan Energi Halus II', category: 'spark_scatter', svgUrl: '/assets/aistudio/54_2ae9150e.svg', anchor: 'floor', baseScale: 0.58, baseRotationDeg: 6 },
  { id: 'vfx_spark_55', code: '#55', label: 'Percikan Debu Hantaman', category: 'spark_scatter', svgUrl: '/assets/aistudio/55_54c227ed.svg', anchor: 'floor', baseScale: 0.6, baseRotationDeg: -4 },

  // Explosive Ground / Air Shockwave Plumes
  { id: 'vfx_plume_56', code: '#56', label: 'Kepulan Shockwave Lantai I', category: 'shockwave_plume', svgUrl: '/assets/aistudio/56_bdcfa1de.svg', anchor: 'floor', baseScale: 0.52, baseRotationDeg: 0 },
  { id: 'vfx_plume_57', code: '#57', label: 'Kepulan Shockwave Lantai II', category: 'shockwave_plume', svgUrl: '/assets/aistudio/57_966b6ff1.svg', anchor: 'floor', baseScale: 0.56, baseRotationDeg: 0 },
  { id: 'vfx_plume_58', code: '#58', label: 'Ledakan Hantaman Tanah', category: 'shockwave_plume', svgUrl: '/assets/aistudio/58_7128cd83.svg', anchor: 'floor', baseScale: 0.58, baseRotationDeg: 0 },
  { id: 'vfx_plume_59', code: '#59', label: 'Gelombang Kejut Melebar', category: 'shockwave_plume', svgUrl: '/assets/aistudio/59_0a5e13fb.svg', anchor: 'floor', baseScale: 0.6, baseRotationDeg: 0 },
  { id: 'vfx_plume_61', code: '#61', label: 'Semburan Energi Atas I', category: 'shockwave_plume', svgUrl: '/assets/aistudio/61_682dc3fc.svg', anchor: 'air', baseScale: 0.52, baseRotationDeg: 0 },
  { id: 'vfx_plume_62', code: '#62', label: 'Semburan Energi Atas II', category: 'shockwave_plume', svgUrl: '/assets/aistudio/62_c1cfb738.svg', anchor: 'air', baseScale: 0.54, baseRotationDeg: 0 },
  { id: 'vfx_plume_63', code: '#63', label: 'Kepulan Dampak Akhir I', category: 'shockwave_plume', svgUrl: '/assets/aistudio/63_9d44bdf6.svg', anchor: 'floor', baseScale: 0.54, baseRotationDeg: 0 },
  { id: 'vfx_plume_64', code: '#64', label: 'Kepulan Dampak Akhir II', category: 'shockwave_plume', svgUrl: '/assets/aistudio/64_03367a31.svg', anchor: 'floor', baseScale: 0.52, baseRotationDeg: 0 },
];

export const ACTION_VFX_BY_ID: Record<string, ActionVfxShapeDescriptor> = Object.fromEntries(
  ACTION_VFX_SHAPES.map((s) => [s.id, s])
);

export const VFX_ELEMENT_TINT: Record<
  ElementType,
  { rgbMatrix: [number, number, number]; coreHex: string; glowHex: string }
> = {
  angin: { rgbMatrix: [0.22, 0.92, 0.68], coreHex: '#A7F3D0', glowHex: '#10B981' },
  api: { rgbMatrix: [0.99, 0.54, 0.22], coreHex: '#FED7AA', glowHex: '#EA580C' },
  petir: { rgbMatrix: [0.98, 0.84, 0.26], coreHex: '#FEF08A', glowHex: '#EAB308' },
  air: { rgbMatrix: [0.28, 0.78, 0.99], coreHex: '#BAE6FD', glowHex: '#0284C7' },
  tanah: { rgbMatrix: [0.92, 0.68, 0.28], coreHex: '#FDE68A', glowHex: '#D97706' },
};

export const DEFAULT_VFX_TINT = {
  rgbMatrix: [0.35, 0.82, 0.99] as [number, number, number],
  coreHex: '#E0F2FE',
  glowHex: '#38BDF8',
};

export interface PeakJurusVfxFrame {
  /** Whether any light peak VFX should display on this frame */
  active: boolean;
  /** Ring overlay for guard_seal peak */
  ringAlpha: number;
  ringRadius: number;
  ringCx: number;
  ringCy: number;
  /** Light ground floor arc for crouch_charge / surge_coil */
  groundArcAlpha: number;
  /** Selected uploaded SVG vector VFX shape (tinted to character element) */
  svgUrl?: string;
  svgX: number;
  svgY: number;
  svgW: number;
  svgH: number;
  svgOpacity: number;
  svgRotationDeg: number;
  /** Optional secondary spark/star accent */
  accentSvgUrl?: string;
  accentX?: number;
  accentY?: number;
  accentSize?: number;
  accentOpacity?: number;
}

const INACTIVE_PEAK_VFX: PeakJurusVfxFrame = {
  active: false,
  ringAlpha: 0,
  ringRadius: 0,
  ringCx: 103,
  ringCy: 84,
  groundArcAlpha: 0,
  svgX: 0,
  svgY: 0,
  svgW: 0,
  svgH: 0,
  svgOpacity: 0,
  svgRotationDeg: 0,
};

/**
 * Evaluates light, peak-only elemental Action VFX using the uploaded SVG vector shapes.
 * Respects user preference: "Efek energi ringan hanya saat puncak jurus" — zero permanent clutter!
 */
export function resolvePeakJurusVfx(
  animState: RigAnimState,
  progress: number,
  hipX: number,
  hipY: number
): PeakJurusVfxFrame {
  const p = Math.max(0, Math.min(1, progress));

  if (animState === 'guard_seal') {
    // Light crisp chakra barrier ring ONLY during peak hand-seal window (0.28..0.82)
    if (p < 0.22 || p > 0.88) return INACTIVE_PEAK_VFX;
    const peak = Math.sin(((p - 0.22) / 0.66) * Math.PI);
    return {
      active: peak > 0.08,
      ringAlpha: Number((peak * 0.68).toFixed(2)),
      ringRadius: 43 + peak * 5,
      ringCx: 103 + hipX,
      ringCy: 82 + hipY,
      groundArcAlpha: 0,
      svgUrl: peak > 0.55 ? '/assets/aistudio/53_64d9a2d3.svg' : undefined,
      svgX: 60 + hipX,
      svgY: 44 + hipY,
      svgW: 86,
      svgH: 86,
      svgOpacity: Number((Math.max(0, peak - 0.45) * 0.52).toFixed(2)),
      svgRotationDeg: -8,
    };
  }

  if (animState === 'crouch_charge') {
    // Subtle ground gather wave & sparks right at peak compression (0.35..0.85)
    if (p < 0.32 || p > 0.88) return INACTIVE_PEAK_VFX;
    const peak = Math.sin(((p - 0.32) / 0.56) * Math.PI);
    const frameSvg =
      p < 0.58 ? '/assets/aistudio/53_64d9a2d3.svg' : '/assets/aistudio/54_2ae9150e.svg';
    return {
      active: peak > 0.1,
      ringAlpha: 0,
      ringRadius: 0,
      ringCx: 103,
      ringCy: 84,
      groundArcAlpha: Number((peak * 0.52).toFixed(2)),
      svgUrl: frameSvg,
      svgX: 52 + hipX,
      svgY: 162,
      svgW: 112,
      svgH: 94,
      svgOpacity: Number((peak * 0.52).toFixed(2)),
      svgRotationDeg: 0,
    };
  }

  if (animState === 'surge_coil') {
    // Rising kinetic streaks right before launch (0.35..0.92)
    if (p < 0.32 || p > 0.94) return INACTIVE_PEAK_VFX;
    const peak = Math.sin(((p - 0.32) / 0.62) * Math.PI);
    const frameSvg =
      p < 0.62 ? '/assets/aistudio/52_e80ce741.svg' : '/assets/aistudio/61_682dc3fc.svg';
    return {
      active: peak > 0.1,
      ringAlpha: 0,
      ringRadius: 0,
      ringCx: 103,
      ringCy: 84,
      groundArcAlpha: Number((peak * 0.48).toFixed(2)),
      svgUrl: frameSvg,
      svgX: 46 + hipX,
      svgY: 96 + hipY * 0.5,
      svgW: 124,
      svgH: 120,
      svgOpacity: Number((peak * 0.55).toFixed(2)),
      svgRotationDeg: -12,
    };
  }

  if (animState === 'aerial_leap') {
    // Mid-air peak surge burst & light speed lines at apex (0.28..0.78)
    if (p < 0.25 || p > 0.82) return INACTIVE_PEAK_VFX;
    const peak = Math.sin(((p - 0.25) / 0.57) * Math.PI);
    const mainSvg =
      p < 0.52 ? '/assets/aistudio/48_14d04de4.svg' : '/assets/aistudio/45_263740fc.svg';
    return {
      active: peak > 0.1,
      ringAlpha: 0,
      ringRadius: 0,
      ringCx: 103,
      ringCy: 84,
      groundArcAlpha: 0,
      svgUrl: mainSvg,
      svgX: 44 + hipX,
      svgY: 36 + hipY,
      svgW: 132,
      svgH: 118,
      svgOpacity: Number((peak * 0.62).toFixed(2)),
      svgRotationDeg: -16,
      accentSvgUrl: '/assets/aistudio/39_5c753b75.svg',
      accentX: 98 + hipX,
      accentY: 40 + hipY,
      accentSize: 64,
      accentOpacity: Number((peak * 0.66).toFixed(2)),
    };
  }

  if (animState === 'ground_slam') {
    // Crisp ground impact shockwave plume & burst star strictly during impact peak (0.26..0.76)
    if (p < 0.24 || p > 0.78) return INACTIVE_PEAK_VFX;
    const peak = Math.sin(((p - 0.24) / 0.54) * Math.PI);
    const plumeSvg =
      p < 0.44
        ? '/assets/aistudio/56_bdcfa1de.svg'
        : p < 0.6
        ? '/assets/aistudio/58_7128cd83.svg'
        : '/assets/aistudio/63_9d44bdf6.svg';
    return {
      active: peak > 0.08,
      ringAlpha: 0,
      ringRadius: 0,
      ringCx: 103,
      ringCy: 84,
      groundArcAlpha: Number((peak * 0.64).toFixed(2)),
      svgUrl: plumeSvg,
      svgX: 54 + hipX,
      svgY: 144,
      svgW: 122,
      svgH: 114,
      svgOpacity: Number((peak * 0.66).toFixed(2)),
      svgRotationDeg: 0,
      accentSvgUrl: p < 0.52 ? '/assets/aistudio/60_7505611c.svg' : '/assets/aistudio/43_f9587f5d.svg',
      accentX: 104 + hipX,
      accentY: 178,
      accentSize: 56,
      accentOpacity: Number((peak * 0.72).toFixed(2)),
    };
  }

  if (animState === 'ragdoll_combo') {
    // Continuous storyboard combo: light peaks at guard ring (0.10..0.24), aerial apex (0.50..0.68), and ground slam (0.72..0.88)
    if (p >= 0.08 && p <= 0.25) {
      return resolvePeakJurusVfx('guard_seal', (p - 0.08) / 0.17, hipX, hipY);
    }
    if (p >= 0.28 && p <= 0.46) {
      return resolvePeakJurusVfx('crouch_charge', (p - 0.28) / 0.18, hipX, hipY);
    }
    if (p >= 0.5 && p <= 0.68) {
      return resolvePeakJurusVfx('aerial_leap', (p - 0.5) / 0.18, hipX, hipY);
    }
    if (p >= 0.7 && p <= 0.89) {
      return resolvePeakJurusVfx('ground_slam', (p - 0.7) / 0.19, hipX, hipY);
    }
  }

  return INACTIVE_PEAK_VFX;
}
