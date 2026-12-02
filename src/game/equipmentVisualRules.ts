import type {
  ArmorStyleType,
  Gender,
  GreavesVisualStyle,
  HeadgearType,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from './types';

/**
 * =============================================================================
 * SHINOBI 3/4-VIEW EQUIPMENT VISUAL RULE ENGINE
 * Deterministic rules governing:
 *   1. Gender-aware Headgear hair/face/headband occlusion & Hide Helm override
 *      (Male: full-coverage helmets/masks; Female: Monster Hunter open-face tiaras/circlets)
 *   2. 13-layer 3/4 perspective Z-order depth stack
 *   3. Full body-part replacement specs for Torso, Vambraces & Greaves
 *   4. Weapon grip sockets, hand wrap styles & dual-wield offhand mounting
 * =============================================================================
 */

export type HairBackMode = 'full' | 'tucked' | 'hidden';
export type HairTopMode = 'full' | 'flattened' | 'hidden';
export type BangsMode = 'full' | 'short' | 'hidden';
export type HeadFaceMode = 'visible' | 'eyes_only' | 'visor' | 'masked';

export interface HeadgearVisualRule {
  hairBackMode: HairBackMode;
  hairTopMode: HairTopMode;
  bangsMode: BangsMode;
  ahogeVisible: boolean;
  faceMode: HeadFaceMode;
  headbandVisible: boolean;
  backLayerRequired: boolean;
  frontLayerRequired: boolean;
  ruleSummary: string;
}

export const HEADGEAR_VISUAL_RULES: Record<HeadgearType, HeadgearVisualRule> = {
  tidak_ada: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: true,
    backLayerRequired: false,
    frontLayerRequired: false,
    ruleSummary: 'Varian Pria · Rambut & wajah penuh',
  },
  topi_ronin: {
    hairBackMode: 'full',
    hairTopMode: 'flattened',
    bangsMode: 'full',
    ahogeVisible: false,
    faceMode: 'visible',
    headbandVisible: true,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Topi Kasa lebar, rambut atas rapi',
  },
  topi_kage: {
    hairBackMode: 'full',
    hairTopMode: 'flattened',
    bangsMode: 'full',
    ahogeVisible: false,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Topi Kage seremonial penuh',
  },
  tanduk_oni: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: false,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Tanduk Oni berat & pelat besi dahi',
  },
  topeng_anbu: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'short',
    ahogeVisible: true,
    faceMode: 'masked',
    headbandVisible: false,
    backLayerRequired: false,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Topeng ANBU penuh menutup wajah',
  },
  tudung_bayangan: {
    hairBackMode: 'hidden',
    hairTopMode: 'hidden',
    bangsMode: 'short',
    ahogeVisible: false,
    faceMode: 'eyes_only',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Tudung gelap tertutup, mata menyala',
  },
  helm_samurai: {
    hairBackMode: 'tucked',
    hairTopMode: 'hidden',
    bangsMode: 'short',
    ahogeVisible: false,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Helm Kabuto penuh & pelindung leher',
  },
  helm_tenno: {
    hairBackMode: 'hidden',
    hairTopMode: 'hidden',
    bangsMode: 'hidden',
    ahogeVisible: false,
    faceMode: 'visor',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Pria · Helm Tenno tertutup dengan visor energi',
  },
};

/**
 * Monster Hunter-Inspired Female Headgear Visual Rules:
 * Heavy helmets & full masks transform into ornate open-face tiaras, horn circlets,
 * tilted side kitsune masks, draped silk cowls, and floating energy halos so the
 * female character's expressive anime eyes and hairstyle always shine.
 */
export const HEADGEAR_VISUAL_RULES_FEMALE: Record<HeadgearType, HeadgearVisualRule> = {
  tidak_ada: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: true,
    backLayerRequired: false,
    frontLayerRequired: false,
    ruleSummary: 'Varian Wanita · Rambut & wajah ekspresif penuh',
  },
  topi_ronin: {
    hairBackMode: 'full',
    hairTopMode: 'flattened',
    bangsMode: 'full',
    ahogeVisible: false,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Topi Kasa berpita sutra, poni & wajah penuh',
  },
  topi_kage: {
    hairBackMode: 'full',
    hairTopMode: 'flattened',
    bangsMode: 'full',
    ahogeVisible: false,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Topi Kage elegan berpita emas, wajah tampil',
  },
  tanduk_oni: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: false,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Mahkota Tanduk Oni & lonceng suzu, wajah terbuka',
  },
  topeng_anbu: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: false,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Topeng Kitsune samping di pelipis, wajah terbuka',
  },
  tudung_bayangan: {
    hairBackMode: 'full',
    hairTopMode: 'flattened',
    bangsMode: 'full',
    ahogeVisible: false,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Tudung Sutra terbuka berjepit emas, wajah & poni tampil',
  },
  helm_samurai: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: false,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Tiara Bulan Sabit Kabuto, rambut & wajah penuh',
  },
  helm_tenno: {
    hairBackMode: 'full',
    hairTopMode: 'full',
    bangsMode: 'full',
    ahogeVisible: true,
    faceMode: 'visible',
    headbandVisible: false,
    backLayerRequired: true,
    frontLayerRequired: true,
    ruleSummary: 'Varian Wanita · Mahkota Halo Energi & sirip telinga, wajah tampil',
  },
};

export interface ResolvedHeadgearVisual {
  effectiveHeadgear: HeadgearType;
  equippedHeadgear: HeadgearType;
  rule: HeadgearVisualRule;
  isHiddenByUser: boolean;
}

export function resolveHeadgearVisualRule(
  headgear: HeadgearType | undefined,
  hideHeadgear: boolean,
  gender: Gender = 'pria'
): ResolvedHeadgearVisual {
  const equipped: HeadgearType = headgear ?? 'tidak_ada';
  const isHiddenByUser = hideHeadgear && equipped !== 'tidak_ada';
  const effectiveHeadgear: HeadgearType = isHiddenByUser ? 'tidak_ada' : equipped;
  const table = gender === 'wanita' ? HEADGEAR_VISUAL_RULES_FEMALE : HEADGEAR_VISUAL_RULES;
  return {
    effectiveHeadgear,
    equippedHeadgear: equipped,
    rule: table[effectiveHeadgear],
    isHiddenByUser,
  };
}

/**
 * Deterministic 13-layer Z-Order contract for 3/4 right-facing Shinobi anatomy.
 * Guarantees weapons never clip behind forearms, hand fingers wrap over hilts,
 * and rear limbs always recess cleanly behind torso and lead limbs.
 */
export const SHINOBI_Z_LAYERS = {
  L0_SHADOW_AURA: 0,
  L1_BACK_GEAR_CLOAK: 10,
  L2_SCARF_TAIL: 20,
  L3_TRAILING_LEG: 30,
  L4_REAR_ARM_OFFHAND: 40,
  L5_TORSO_ARMOR: 50,
  L6_HEAD_BACK: 60,
  L7_LIVING_HEAD_FRONT: 70,
  L8_LEAD_LEG: 80,
  L9_LEAD_ARM_VAMBRACE: 90,
  L10_MAIN_WEAPON_SOCKET: 100,
  L11_HAND_GRIP_CAP_RING: 110,
  L12_VFX_SMEAR_HIT: 120,
  L13_RIG_DEBUG_OVERLAY: 130,
} as const;

export type WeaponHandWrapStyle =
  | 'fist_hilt'
  | 'reverse_grip'
  | 'open_palm_fan'
  | 'polearm_grip';

export interface WeaponGripRule {
  gripOffsetX: number;
  gripOffsetY: number;
  restAngleDeg: number;
  handWrapStyle: WeaponHandWrapStyle;
  dualOffhand: boolean;
  offhandAngleDeg?: number;
  offhandOffsetX?: number;
  offhandOffsetY?: number;
  bladeScale: number;
}

export const WEAPON_GRIP_RULES: Record<WeaponVisualStyle, WeaponGripRule> = {
  kunai: {
    gripOffsetX: 2,
    gripOffsetY: 1,
    restAngleDeg: 18,
    handWrapStyle: 'reverse_grip',
    dualOffhand: false,
    bladeScale: 1.0,
  },
  katana: {
    gripOffsetX: 2,
    gripOffsetY: 0,
    restAngleDeg: -26,
    handWrapStyle: 'fist_hilt',
    dualOffhand: false,
    bladeScale: 1.05,
  },
  belati_ganda: {
    gripOffsetX: 1,
    gripOffsetY: 1,
    restAngleDeg: 156,
    handWrapStyle: 'reverse_grip',
    dualOffhand: true,
    offhandAngleDeg: -142,
    offhandOffsetX: -1,
    offhandOffsetY: 1,
    bladeScale: 1.0,
  },
  kipas_raksasa: {
    gripOffsetX: 3,
    gripOffsetY: -1,
    restAngleDeg: -16,
    handWrapStyle: 'open_palm_fan',
    dualOffhand: false,
    bladeScale: 1.04,
  },
  sabit_gelap: {
    gripOffsetX: 2,
    gripOffsetY: 0,
    restAngleDeg: -22,
    handWrapStyle: 'polearm_grip',
    dualOffhand: false,
    bladeScale: 1.04,
  },
  pedang_api: {
    gripOffsetX: 2,
    gripOffsetY: 0,
    restAngleDeg: -24,
    handWrapStyle: 'fist_hilt',
    dualOffhand: false,
    bladeScale: 1.06,
  },
  pedang_petir: {
    gripOffsetX: 2,
    gripOffsetY: 0,
    restAngleDeg: -24,
    handWrapStyle: 'fist_hilt',
    dualOffhand: false,
    bladeScale: 1.06,
  },
  tombak_naga: {
    gripOffsetX: 1,
    gripOffsetY: 1,
    restAngleDeg: -20,
    handWrapStyle: 'polearm_grip',
    dualOffhand: false,
    bladeScale: 1.05,
  },
};

export interface ArmorVisualRule {
  hasPauldrons: boolean;
  pauldronScale: number;
  hasHighCollar: boolean;
  hasBackCape: boolean;
  skirtMode: 'tunic' | 'faulds' | 'coat_split' | 'sleek_wrap';
  replacesBaseTorso: true;
}

export const ARMOR_VISUAL_RULES: Record<ArmorStyleType, ArmorVisualRule> = {
  standar: {
    hasPauldrons: false,
    pauldronScale: 0,
    hasHighCollar: true,
    hasBackCape: false,
    skirtMode: 'tunic',
    replacesBaseTorso: true,
  },
  rompi_jounin: {
    hasPauldrons: true,
    pauldronScale: 0.78,
    hasHighCollar: true,
    hasBackCape: false,
    skirtMode: 'tunic',
    replacesBaseTorso: true,
  },
  jubah_anbu: {
    hasPauldrons: false,
    pauldronScale: 0,
    hasHighCollar: true,
    hasBackCape: false,
    skirtMode: 'sleek_wrap',
    replacesBaseTorso: true,
  },
  zirah_samurai: {
    hasPauldrons: true,
    pauldronScale: 1.12,
    hasHighCollar: true,
    hasBackCape: false,
    skirtMode: 'faulds',
    replacesBaseTorso: true,
  },
  zirah_tenno: {
    hasPauldrons: true,
    pauldronScale: 1.05,
    hasHighCollar: true,
    hasBackCape: true,
    skirtMode: 'sleek_wrap',
    replacesBaseTorso: true,
  },
  jubah_kage: {
    hasPauldrons: true,
    pauldronScale: 0.85,
    hasHighCollar: true,
    hasBackCape: true,
    skirtMode: 'coat_split',
    replacesBaseTorso: true,
  },
};

export interface VambraceVisualRule {
  forearmSilhouette: 'cloth_wrap' | 'plate_guard' | 'anbu_sleeve' | 'wyvern_claw' | 'tenno_gauntlet';
  hasHandGuard: boolean;
  replacesForearmCompletely: true;
}

export const VAMBRACE_VISUAL_RULES: Record<VambraceVisualStyle, VambraceVisualRule> = {
  balut_kain: {
    forearmSilhouette: 'cloth_wrap',
    hasHandGuard: false,
    replacesForearmCompletely: true,
  },
  pelat_shinobi: {
    forearmSilhouette: 'anbu_sleeve',
    hasHandGuard: true,
    replacesForearmCompletely: true,
  },
  sarung_samurai: {
    forearmSilhouette: 'plate_guard',
    hasHandGuard: true,
    replacesForearmCompletely: true,
  },
  cakar_wyvern: {
    forearmSilhouette: 'wyvern_claw',
    hasHandGuard: true,
    replacesForearmCompletely: true,
  },
  lengan_tenno: {
    forearmSilhouette: 'tenno_gauntlet',
    hasHandGuard: true,
    replacesForearmCompletely: true,
  },
  bracer_kage: {
    forearmSilhouette: 'plate_guard',
    hasHandGuard: true,
    replacesForearmCompletely: true,
  },
};

export interface GreavesVisualRule {
  shinSilhouette: 'shinobi_sandal' | 'steel_greave' | 'anbu_boot' | 'dragon_claw' | 'tenno_greave';
  hasKneeGuard: boolean;
  replacesShinCompletely: true;
}

export const GREAVES_VISUAL_RULES: Record<GreavesVisualStyle, GreavesVisualRule> = {
  sandal_shinobi: {
    shinSilhouette: 'shinobi_sandal',
    hasKneeGuard: false,
    replacesShinCompletely: true,
  },
  pelindung_betis: {
    shinSilhouette: 'anbu_boot',
    hasKneeGuard: true,
    replacesShinCompletely: true,
  },
  greaves_samurai: {
    shinSilhouette: 'steel_greave',
    hasKneeGuard: true,
    replacesShinCompletely: true,
  },
  sepatu_cakar: {
    shinSilhouette: 'dragon_claw',
    hasKneeGuard: true,
    replacesShinCompletely: true,
  },
  kaki_tenno: {
    shinSilhouette: 'tenno_greave',
    hasKneeGuard: true,
    replacesShinCompletely: true,
  },
  sepatu_kage: {
    shinSilhouette: 'steel_greave',
    hasKneeGuard: true,
    replacesShinCompletely: true,
  },
};
