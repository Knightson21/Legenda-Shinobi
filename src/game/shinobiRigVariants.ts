import type { Gender } from './types';
import type {
  PivotMap,
  RigAnimState,
  RigChannelName,
  RigKeyframe,
  RigPose,
} from '../components/sprites/shinobiRigEngine';

/**
 * =============================================================================
 * SHINOBI 3/4-VIEW RIG VARIANT & GENDER OVERRIDE ENGINE
 * =============================================================================
 * Formalizes distinct anatomical proportions, 3/4 perspective bone offsets
 * (shoulders, waist/spine, hips, neck), dynamic 3/4 depth z-order slots,
 * and full-clip GenderOverride animation modulation (Grounded Male vs Agile Female).
 */

export type RigDepthSlotKey =
  | 'backGear'
  | 'trailingLeg'
  | 'rearArm'
  | 'torso'
  | 'waistSkirt'
  | 'head'
  | 'leadLeg'
  | 'leadArm';

export interface RigDepthSlotMeta {
  key: RigDepthSlotKey;
  label: string;
  roleHint: string;
}

export const RIG_DEPTH_SLOT_META: Record<RigDepthSlotKey, RigDepthSlotMeta> = {
  backGear: {
    key: 'backGear',
    label: 'Aksesori Punggung & Syal',
    roleHint: 'Jubah, gulungan, syal 3-segmen',
  },
  trailingLeg: {
    key: 'trailingLeg',
    label: 'Kaki Belakang (Jauh)',
    roleHint: 'Tungkai belakang berbayang 3/4',
  },
  rearArm: {
    key: 'rearArm',
    label: 'Lengan Belakang (Jauh)',
    roleHint: 'Bahu & lengan penyimbang belakang',
  },
  torso: {
    key: 'torso',
    label: 'Torso & Zirah Dada',
    roleHint: 'Kerangka dada, kerah & bahu armor',
  },
  waistSkirt: {
    key: 'waistSkirt',
    label: 'Pinggang, Obi & Rok Tempur',
    roleHint: 'Faulds pria / rok lipat kunoichi',
  },
  head: {
    key: 'head',
    label: 'Kepala, Wajah & Rambut',
    roleHint: 'Wajah 3/4, rambut & helm/tiara',
  },
  leadLeg: {
    key: 'leadLeg',
    label: 'Kaki Depan (Dekat)',
    roleHint: 'Paha depan, sarung kunai & greaves',
  },
  leadArm: {
    key: 'leadArm',
    label: 'Lengan Senjata (Depan)',
    roleHint: 'Lengan utama, senjata & grip tangan',
  },
};

export interface RigVariantBoneOffsets {
  /** Lead / front-facing shoulder bone offset in 3/4 view (px) */
  shoulderLeadX: number;
  shoulderLeadY: number;
  /** Rear / back-side shoulder bone offset in 3/4 view (px) */
  shoulderRearX: number;
  shoulderRearY: number;
  /** Waist / spine pivot offset in 3/4 view (px) */
  waistX: number;
  waistY: number;
  /** Pelvis / hip root offset in 3/4 view (px) */
  hipX: number;
  hipY: number;
  /** Neck pivot offset in 3/4 view (px) */
  neckX: number;
  neckY: number;
}

export interface RigVariantProportion {
  /** Horizontal chest/torso silhouette scale multiplier */
  torsoWidthScale: number;
  /** Head scale multiplier in 3/4 view */
  headScale: number;
  /** Waist skirt / faulds vertical offset relative to hip */
  waistDropY: number;
}

export interface RigVariantConfig {
  gender: Gender;
  label: string;
  postureTag: string;
  description: string;
  boneOffsets: RigVariantBoneOffsets;
  proportion: RigVariantProportion;
  /** Numeric draw order per 3/4 depth slot (lower draws behind, higher draws in front) */
  zOrder: Record<RigDepthSlotKey, number>;
  /** Master GenderOverride animation modulation strength (0..1.5, default 1.0) */
  overrideIntensity: number;
}

export interface RigVariantPatch {
  boneOffsets?: Partial<RigVariantBoneOffsets>;
  proportion?: Partial<RigVariantProportion>;
  zOrder?: Partial<Record<RigDepthSlotKey, number>>;
  overrideIntensity?: number;
}

export type RigVariantOverrideMap = Partial<Record<Gender, RigVariantPatch>>;

/**
 * Default 3/4-View Rig Variants:
 * - PRIA: Broader V-taper shoulder bone offset, lower/heavier waist & hip anchor,
 *   faulds tucked behind lead armored thigh (leadLeg z=60 > waistSkirt z=45).
 * - WANITA: Narrower inward-sloped shoulder bone offset, higher/cinched waist & hip,
 *   pleated kunoichi battle skirt draped cleanly OVER top of lead thigh
 *   (waistSkirt z=62 > leadLeg z=55) so 3/4 hourglass hips & thigh-high gaps never clip.
 */
export const DEFAULT_RIG_VARIANTS: Record<Gender, RigVariantConfig> = {
  pria: {
    gender: 'pria',
    label: 'Varian Pria (Atletis Tegak)',
    postureTag: 'Tegak · Proporsi 5.7 Kepala · Atletis Langsing',
    description:
      'Kerangka Ragdoll 2D tegak 5.7 kepala yang identik dengan bahu atletis V-taper, tulang punggung lurus tanpa bungkuk, serta animasi anime halus 30 FPS.',
    boneOffsets: {
      shoulderLeadX: 0,
      shoulderLeadY: 0,
      shoulderRearX: 0,
      shoulderRearY: 0,
      waistX: 0,
      waistY: 0,
      hipX: 0,
      hipY: 0,
      neckX: 0,
      neckY: 0,
    },
    proportion: {
      torsoWidthScale: 0.95,
      headScale: 0.72,
      waistDropY: 0,
    },
    zOrder: {
      backGear: 10,
      trailingLeg: 20,
      rearArm: 30,
      torso: 40,
      waistSkirt: 46,
      head: 52,
      leadLeg: 60,
      leadArm: 70,
    },
    overrideIntensity: 0.75,
  },
  wanita: {
    gender: 'wanita',
    label: 'Varian Wanita (Atletis Feminim)',
    postureTag: 'Tegak · Proporsi 5.7 Kepala · Kontur Dada & Pinggul',
    description:
      'Menggunakan kerangka Ragdoll 2D tegak 5.7 kepala yang sama dengan pahatan kontur dada dan pinggul feminim alami, serta animasi anime halus 30 FPS.',
    boneOffsets: {
      shoulderLeadX: 0,
      shoulderLeadY: 0,
      shoulderRearX: 0,
      shoulderRearY: 0,
      waistX: 0,
      waistY: 0,
      hipX: 0,
      hipY: 0,
      neckX: 0,
      neckY: 0,
    },
    proportion: {
      torsoWidthScale: 0.92,
      headScale: 0.72,
      waistDropY: 0,
    },
    zOrder: {
      backGear: 10,
      trailingLeg: 20,
      rearArm: 30,
      torso: 40,
      head: 50,
      leadLeg: 56,
      waistSkirt: 63,
      leadArm: 70,
    },
    overrideIntensity: 0.75,
  },
};

/**
 * Merges base gender RigVariantConfig with any saved or live-draft calibration patches.
 */
export function resolveRigVariant(
  gender: Gender,
  overrides?: RigVariantOverrideMap | null,
  directPatch?: RigVariantPatch | null
): RigVariantConfig {
  const base = DEFAULT_RIG_VARIANTS[gender];
  const saved = overrides?.[gender];

  return {
    ...base,
    boneOffsets: {
      ...base.boneOffsets,
      ...(saved?.boneOffsets ?? {}),
      ...(directPatch?.boneOffsets ?? {}),
    },
    proportion: {
      ...base.proportion,
      ...(saved?.proportion ?? {}),
      ...(directPatch?.proportion ?? {}),
    },
    zOrder: {
      ...base.zOrder,
      ...(saved?.zOrder ?? {}),
      ...(directPatch?.zOrder ?? {}),
    },
    overrideIntensity:
      directPatch?.overrideIntensity ??
      saved?.overrideIntensity ??
      base.overrideIntensity,
  };
}

/**
 * Applies Rig Variant shoulder, waist, hip, and neck offsets directly to a base PivotMap
 * while propagating rigid segment deltas cleanly to child elbow/hand/knee/skirt anchors
 * so both the 3/4 vector rig and the 10-joint Debug Overlay stay locked 1-to-1.
 */
export function applyVariantOffsetsToPivots(
  base: PivotMap,
  variant: RigVariantConfig
): PivotMap {
  const o = variant.boneOffsets;
  const wDrop = variant.proportion.waistDropY;

  return {
    hip: [base.hip[0] + o.hipX, base.hip[1] + o.hipY],
    spine: [base.spine[0] + o.waistX, base.spine[1] + o.waistY],
    neck: [base.neck[0] + o.waistX + o.neckX, base.neck[1] + o.waistY + o.neckY],

    farShoulder: [
      base.farShoulder[0] + o.waistX + o.shoulderLeadX,
      base.farShoulder[1] + o.waistY + o.shoulderLeadY,
    ],
    farElbow: [
      base.farElbow[0] + o.waistX + o.shoulderLeadX,
      base.farElbow[1] + o.waistY + o.shoulderLeadY,
    ],
    farHand: [
      base.farHand[0] + o.waistX + o.shoulderLeadX,
      base.farHand[1] + o.waistY + o.shoulderLeadY,
    ],

    nearShoulder: [
      base.nearShoulder[0] + o.waistX + o.shoulderRearX,
      base.nearShoulder[1] + o.waistY + o.shoulderRearY,
    ],
    nearElbow: [
      base.nearElbow[0] + o.waistX + o.shoulderRearX,
      base.nearElbow[1] + o.waistY + o.shoulderRearY,
    ],
    nearHand: [
      base.nearHand[0] + o.waistX + o.shoulderRearX,
      base.nearHand[1] + o.waistY + o.shoulderRearY,
    ],

    farHip: [base.farHip[0] + o.hipX, base.farHip[1] + o.hipY],
    farKnee: [base.farKnee[0] + o.hipX * 0.5, base.farKnee[1] + o.hipY * 0.4],
    nearHip: [base.nearHip[0] + o.hipX, base.nearHip[1] + o.hipY],
    nearKnee: [base.nearKnee[0] + o.hipX * 0.5, base.nearKnee[1] + o.hipY * 0.4],

    skirt: [base.skirt[0] + o.waistX, base.skirt[1] + o.waistY + wDrop],
    scarf1: [base.scarf1[0] + o.waistX, base.scarf1[1] + o.waistY],
    scarf2: [base.scarf2[0] + o.waistX, base.scarf2[1] + o.waistY],
    scarf3: [base.scarf3[0] + o.waistX, base.scarf3[1] + o.waistY],
    hairBack: [base.hairBack[0], base.hairBack[1]],
    ahoge: [base.ahoge[0], base.ahoge[1]],
  };
}

/**
 * Returns the 8 depth slots sorted back-to-front by the active Rig Variant's zOrder.
 */
export function getSortedRigDepthSlots(variant: RigVariantConfig): RigDepthSlotKey[] {
  const keys: RigDepthSlotKey[] = [
    'backGear',
    'trailingLeg',
    'rearArm',
    'torso',
    'waistSkirt',
    'head',
    'leadLeg',
    'leadArm',
  ];
  return keys.sort((a, b) => variant.zOrder[a] - variant.zOrder[b]);
}

/**
 * =============================================================================
 * FULL-CLIP GENDER OVERRIDE ANIMATION SYSTEM
 * =============================================================================
 * Modulates cadence (playback speed), gravity center (hipY), torso posture lean,
 * arm counter-poise, stride amplitude, and secondary cloth/hair dynamics across
 * every single animation state (idle, walk, run, anticipation, attack, cast,
 * dodge, hit, stunned, win, dead).
 */

export type GenderClipChannelMap = Partial<Record<RigChannelName, RigKeyframe[]>>;

/**
 * Human-readable posture summary shown in Lab Rig for each core GenderOverride set.
 */
export const GENDER_OVERRIDE_STATE_SUMMARIES: Partial<
  Record<RigAnimState, { pria: string; wanita: string }>
> = {
  stand: {
    pria: 'Berdiri netral 3/4 tegap · bahu rileks',
    wanita: 'Berdiri netral 3/4 anggun · postur jenjang',
  },
  idle: {
    pria: 'Siaga kokoh rendah · bahu tegap',
    wanita: 'Siaga ringan tegak · pegas lincah',
  },
  walk: {
    pria: 'Jalan tegap mantap (tanpa kuda-kuda)',
    wanita: 'Langkah ringan anggun (tanpa kuda-kuda)',
  },
  run: {
    pria: 'Sprint atletis bertenaga (tanpa kuda-kuda)',
    wanita: 'Dash lincah ringan (tanpa kuda-kuda)',
  },
  attack: {
    pria: 'Tebasan berat menapak penuh',
    wanita: 'Sabetan akrobatik melompat lincah',
  },
  cast: {
    pria: 'Rapal cakra kuda-kuda kokoh',
    wanita: 'Rapal cakra melayang anggun',
  },
  win: {
    pria: 'Selebrasi tegap angkat senjata',
    wanita: 'Lompatan menang ceria & luwes',
  },
};

/**
 * =============================================================================
 * DEDICATED PER-GENDER ANIMATION OVERRIDE SETS (Idle, Walk, Run, Attack, Cast, Win)
 * =============================================================================
 * - Walk & Run explicitly cancel the combat kuda-kuda bind stance:
 *   Male lead thigh bind is ~47° (straight vertical = nearLegRot +43°, nearShinRot -35°),
 *   Male rear thigh bind is ~112° (straight vertical = farLegRot -22°, farShinRot -4°).
 *   Female lead thigh bind is ~56° (straight vertical = nearLegRot +34°, nearShinRot -19°),
 *   Female rear thigh bind is ~108° (straight vertical = farLegRot -18°, farShinRot -14°).
 *   Hips lift cleanly (-10 to -16px) so feet plant accurately on the ground shadow.
 * - Male (Pria) emphasizes GROUNDED martial weight: lower gravity center, firm planted heels,
 *   deliberate stride, driving athletic sprint arm pump, committed heavy slash & resolute victory.
 * - Female (Wanita) emphasizes AGILE kunoichi dynamism: lifted springy hips, upright poised torso,
 *   brisk light footwork, airy flight phase in run, acrobatic hop-slash, elevated mystic cast & joyful win.
 */
export const GENDER_CLIP_OVERRIDES: Record<
  Gender,
  Partial<Record<RigAnimState, GenderClipChannelMap>>
> = {
  pria: {
    // PRIA IDLE: Grounded, planted low warrior stance with deep calm martial breathing
    idle: {
      hipX: [
        { t: 0, v: 0 },
        { t: 12, v: 0.8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: 3.2 },
        { t: 12, v: 1.0, curve: [0.42, 0, 0.58, 1] },
        { t: 22, v: 3.8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 3.2 },
      ],
      torsoRot: [
        { t: 0, v: 3.2 },
        { t: 12, v: 1.4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 3.2 },
      ],
      headRot: [
        { t: 0, v: -2.2 },
        { t: 12, v: -0.6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2.2 },
      ],
      farUpperArmRot: [
        { t: 0, v: 5 },
        { t: 12, v: 1, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 5 },
      ],
      farLowerArmRot: [
        { t: 0, v: 4 },
        { t: 12, v: 7, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 6 },
        { t: 12, v: 11, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 6 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 4 },
        { t: 12, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4 },
      ],
      weaponRot: [
        { t: 0, v: 3 },
        { t: 12, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 3 },
      ],
      nearLegRot: [
        { t: 0, v: -2.5 },
        { t: 12, v: -0.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2.5 },
      ],
      nearShinRot: [
        { t: 0, v: 3.5 },
        { t: 12, v: 1.2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 3.5 },
      ],
      farLegRot: [
        { t: 0, v: 2.0 },
        { t: 12, v: 0.8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 2.0 },
      ],
      farShinRot: [
        { t: 0, v: -1.5 },
        { t: 12, v: -0.5 },
        { t: 24, v: -1.5 },
      ],
    },

    // PRIA WALK (24f): Upright grounded warrior stride — ZERO kuda-kuda!
    walk: {
      hipX: [
        { t: 0, v: 0 },
        { t: 6, v: 1.2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 1.2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 0 },
      ],
      hipY: [
        { t: 0, v: -8.5 },
        { t: 3, v: -7.0, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -11.2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -8.5, curve: [0.42, 0, 0.58, 1] },
        { t: 15, v: -7.0, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -11.2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8.5 },
      ],
      torsoRot: [
        { t: 0, v: 3.5 },
        { t: 6, v: 2.0, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 3.8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 2.0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 3.5 },
      ],
      headRot: [
        { t: 0, v: -2.2 },
        { t: 6, v: -1.0, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -2.4, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -1.0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2.2 },
      ],
      // Natural arms hanging beside torso & counter-swinging opposite legs
      farUpperArmRot: [
        { t: 0, v: 44 },
        { t: 6, v: 28, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 12, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 29, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 44 },
      ],
      farLowerArmRot: [
        { t: 0, v: -8 },
        { t: 6, v: -16, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -22, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -14, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -44 },
        { t: 6, v: -26, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -44 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -10 },
        { t: 6, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 18, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -10 },
      ],
      weaponRot: [
        { t: 0, v: 10 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 10 },
      ],
      // Upright Lead Leg: Contact forward -> Mid-stance vertical -> Push-off back -> Passing knee bend
      nearLegRot: [
        { t: 0, v: 20 },
        { t: 6, v: 42, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 61, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 30, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 20 },
      ],
      nearShinRot: [
        { t: 0, v: -31 },
        { t: 6, v: -33, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -19, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -31 },
      ],
      // Upright Trailing Leg (180° opposite phase)
      farLegRot: [
        { t: 0, v: -2 },
        { t: 6, v: -34, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -45, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -22, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -2 },
      ],
      farShinRot: [
        { t: 0, v: 12 },
        { t: 6, v: 36, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 0, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -3, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 12 },
      ],
    },

    // PRIA RUN (12f): Powerful upright athletic sprint — ZERO kuda-kuda crouch!
    run: {
      hipX: [
        { t: 0, v: 4 },
        { t: 6, v: 6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 4 },
      ],
      hipY: [
        { t: 0, v: -8 },
        { t: 3, v: -14, curve: [0.35, 0, 0.65, 1] },
        { t: 6, v: -8, curve: [0.35, 0, 0.65, 1] },
        { t: 9, v: -14, curve: [0.35, 0, 0.65, 1] },
        { t: 12, v: -8 },
      ],
      torsoRot: [
        { t: 0, v: 16 },
        { t: 3, v: 19, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 16, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 19, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 16 },
      ],
      headRot: [
        { t: 0, v: -13 },
        { t: 6, v: -15, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -13 },
      ],
      // Grounded powerful sprint arm pump (bent elbows pumping back & forth)
      farUpperArmRot: [
        { t: 0, v: 56 },
        { t: 3, v: 22, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -12, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 24, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 56 },
      ],
      farLowerArmRot: [
        { t: 0, v: -44 },
        { t: 6, v: -58, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -44 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -54 },
        { t: 3, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 18, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -54 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -42 },
        { t: 6, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -42 },
      ],
      weaponRot: [
        { t: 0, v: 14 },
        { t: 6, v: -6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 14 },
      ],
      // Clean upright sprint leg cycle directly under hips
      nearLegRot: [
        { t: 0, v: 8 },
        { t: 3, v: 40, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 74, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 36, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 8 },
      ],
      nearShinRot: [
        { t: 0, v: -16 },
        { t: 3, v: -26, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -12, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 26, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -16 },
      ],
      farLegRot: [
        { t: 0, v: 10 },
        { t: 3, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -56, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 10 },
      ],
      farShinRot: [
        { t: 0, v: 18 },
        { t: 3, v: 56, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 16, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 18 },
      ],
    },

    // PRIA ATTACK (18f): Heavy grounded full-body cleave with deep planted lunge
    attack: {
      hipX: [
        { t: 0, v: 0 },
        { t: 2, v: -14, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 32, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 34, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 3 },
        { t: 2, v: 0, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 12, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 10, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 3, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoRot: [
        { t: 0, v: 3 },
        { t: 2, v: -16, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 32, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 25, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 3, curve: [0.37, 0, 0.63, 1] },
      ],
      headRot: [
        { t: 0, v: -2 },
        { t: 2, v: 8 },
        { t: 5, v: -22 },
        { t: 11, v: -16 },
        { t: 18, v: -2 },
      ],
      farUpperArmRot: [
        { t: 0, v: 5 },
        { t: 2, v: -132, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: -38, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -20, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 5, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: 4 },
        { t: 2, v: -34 },
        { t: 5, v: -8 },
        { t: 11, v: -4 },
        { t: 18, v: 4 },
      ],
      weaponRot: [
        { t: 0, v: 3 },
        { t: 2, v: -52, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 48, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 32, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 3, curve: [0.37, 0, 0.63, 1] },
      ],
      nearUpperArmRot: [
        { t: 0, v: 6 },
        { t: 2, v: -116, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 34, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 26 },
        { t: 18, v: 6, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLegRot: [
        { t: 0, v: -2 },
        { t: 2, v: 8 },
        { t: 5, v: -18, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -14 },
        { t: 18, v: -2 },
      ],
      nearShinRot: [
        { t: 0, v: 3 },
        { t: 5, v: 20 },
        { t: 18, v: 3 },
      ],
      farLegRot: [
        { t: 0, v: 2 },
        { t: 2, v: -6 },
        { t: 5, v: 24, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 18 },
        { t: 18, v: 2 },
      ],
    },

    // PRIA CAST (18f): Firmly rooted chakra stance, powerful forward thrust release
    cast: {
      hipX: [
        { t: 0, v: 0 },
        { t: 3, v: -7 },
        { t: 6, v: 10, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 8 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: 3 },
        { t: 3, v: 8 },
        { t: 6, v: 4, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: 5 },
        { t: 18, v: 3 },
      ],
      torsoRot: [
        { t: 0, v: 3 },
        { t: 3, v: -6 },
        { t: 6, v: 12, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 9 },
        { t: 18, v: 3 },
      ],
      headRot: [
        { t: 0, v: -2 },
        { t: 3, v: 4 },
        { t: 6, v: -10 },
        { t: 18, v: -2 },
      ],
      farUpperArmRot: [
        { t: 0, v: 5 },
        { t: 3, v: -46, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -88, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -78 },
        { t: 18, v: 5, curve: [0.37, 0, 0.63, 1] },
      ],
      nearUpperArmRot: [
        { t: 0, v: 6 },
        { t: 3, v: -52, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -62, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -54 },
        { t: 18, v: 6, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLegRot: [
        { t: 0, v: -2 },
        { t: 6, v: -8 },
        { t: 18, v: -2 },
      ],
      farLegRot: [
        { t: 0, v: 2 },
        { t: 6, v: 10 },
        { t: 18, v: 2 },
      ],
    },

    // PRIA WIN (18f): Grounded tall heroic stand raising weapon proudly skyward
    win: {
      hipY: [
        { t: 0, v: -4 },
        { t: 4, v: -10, curve: [0.34, 1.56, 0.64, 1] },
        { t: 10, v: -7 },
        { t: 18, v: -8 },
      ],
      torsoRot: [
        { t: 0, v: 0 },
        { t: 4, v: -8 },
        { t: 12, v: -6 },
        { t: 18, v: -7 },
      ],
      headRot: [
        { t: 0, v: 0 },
        { t: 4, v: -4 },
        { t: 18, v: -3 },
      ],
      farUpperArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: -130, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -124 },
        { t: 18, v: -126 },
      ],
      farLowerArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: -10 },
        { t: 18, v: -8 },
      ],
      weaponRot: [
        { t: 0, v: 0 },
        { t: 4, v: -18 },
        { t: 18, v: -16 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: 22 },
        { t: 18, v: 18 },
      ],
      nearLowerArmRot: [
        { t: 0, v: 0 },
        { t: 4, v: -34 },
        { t: 18, v: -30 },
      ],
      // Steps cleanly upright out of crouch into broad heroic stance
      nearLegRot: [
        { t: 0, v: 10 },
        { t: 4, v: 24, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 22 },
      ],
      nearShinRot: [
        { t: 0, v: -8 },
        { t: 4, v: -20 },
        { t: 18, v: -18 },
      ],
      farLegRot: [
        { t: 0, v: -6 },
        { t: 4, v: -14 },
        { t: 18, v: -12 },
      ],
    },
  },

  wanita: {
    // WANITA IDLE: Upright, springy agile kunoichi poise with lively bounce & graceful guard
    idle: {
      hipX: [
        { t: 0, v: -0.6 },
        { t: 12, v: 1.0, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -0.6 },
      ],
      hipY: [
        { t: 0, v: -4.5 },
        { t: 6, v: -8.6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -4.8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -8.4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4.5 },
      ],
      torsoRot: [
        { t: 0, v: -4.5 },
        { t: 12, v: -7.2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -4.5 },
      ],
      headRot: [
        { t: 0, v: 3.2 },
        { t: 12, v: 5.5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 3.2 },
      ],
      farUpperArmRot: [
        { t: 0, v: -8 },
        { t: 12, v: -16, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8 },
      ],
      farLowerArmRot: [
        { t: 0, v: -10 },
        { t: 12, v: -4, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -10 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -16 },
        { t: 12, v: -8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -16 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -16 },
        { t: 12, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -16 },
      ],
      weaponRot: [
        { t: 0, v: -5 },
        { t: 12, v: -11, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -5 },
      ],
      // Narrower, light-on-her-toes agile guard legs
      nearLegRot: [
        { t: 0, v: 13 },
        { t: 12, v: 16, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 13 },
      ],
      nearShinRot: [
        { t: 0, v: -9 },
        { t: 12, v: -12, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -9 },
      ],
      farLegRot: [
        { t: 0, v: -8 },
        { t: 12, v: -5, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -8 },
      ],
      farShinRot: [
        { t: 0, v: -4 },
        { t: 12, v: -6 },
        { t: 24, v: -4 },
      ],
    },

    // WANITA WALK (24f): Upright agile, springy graceful stride — ZERO kuda-kuda!
    walk: {
      hipX: [
        { t: 0, v: -1.4 },
        { t: 6, v: 1.8, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -1.4, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 1.8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -1.4 },
      ],
      hipY: [
        { t: 0, v: -10.0 },
        { t: 6, v: -15.6, curve: [0.35, 0, 0.65, 1] },
        { t: 12, v: -10.0, curve: [0.35, 0, 0.65, 1] },
        { t: 18, v: -15.6, curve: [0.35, 0, 0.65, 1] },
        { t: 24, v: -10.0 },
      ],
      torsoRot: [
        { t: 0, v: -1.2 },
        { t: 6, v: -3.6, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -1.0, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -3.8, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -1.2 },
      ],
      headRot: [
        { t: 0, v: 1.8 },
        { t: 6, v: 4.2, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 1.8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 4.2, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 1.8 },
      ],
      // Graceful poised natural arm swing beside waist
      farUpperArmRot: [
        { t: 0, v: 42 },
        { t: 6, v: 26, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 8, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 26, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 42 },
      ],
      farLowerArmRot: [
        { t: 0, v: -16 },
        { t: 6, v: -26, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -34, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -16 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -56 },
        { t: 6, v: -38, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -38, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -56 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -38 },
        { t: 6, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -38 },
      ],
      weaponRot: [
        { t: 0, v: 4 },
        { t: 12, v: -10, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4 },
      ],
      // Upright Female Lead Leg (bind thigh 56° -> vertical at +34°)
      nearLegRot: [
        { t: 0, v: 12 },
        { t: 6, v: 34, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 55, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 22, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 12 },
      ],
      nearShinRot: [
        { t: 0, v: -15 },
        { t: 6, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -2, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: 24, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: -15 },
      ],
      // Upright Female Trailing Leg (bind thigh 108° -> vertical at -18°)
      farLegRot: [
        { t: 0, v: 2 },
        { t: 6, v: -28, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -41, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -18, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 2 },
      ],
      farShinRot: [
        { t: 0, v: 4 },
        { t: 6, v: 28, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -12, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -14, curve: [0.42, 0, 0.58, 1] },
        { t: 24, v: 4 },
      ],
    },

    // WANITA RUN (12f): Light, bouncy agile kunoichi dash — ZERO kuda-kuda crouch!
    run: {
      hipX: [
        { t: 0, v: 3 },
        { t: 6, v: 5, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 3 },
      ],
      hipY: [
        { t: 0, v: -10 },
        { t: 3, v: -19, curve: [0.35, 0, 0.65, 1] },
        { t: 6, v: -10, curve: [0.35, 0, 0.65, 1] },
        { t: 9, v: -19, curve: [0.35, 0, 0.65, 1] },
        { t: 12, v: -10 },
      ],
      torsoRot: [
        { t: 0, v: 10 },
        { t: 3, v: 14, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 10, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 14, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 10 },
      ],
      headRot: [
        { t: 0, v: -7 },
        { t: 6, v: -10, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -7 },
      ],
      // Agile aerodynamic semi-swept kunoichi dash arms (graceful & light)
      farUpperArmRot: [
        { t: 0, v: 64 },
        { t: 6, v: 46, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 64 },
      ],
      farLowerArmRot: [
        { t: 0, v: -12 },
        { t: 6, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -12 },
      ],
      nearUpperArmRot: [
        { t: 0, v: 8 },
        { t: 6, v: 26, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 8 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -18 },
        { t: 6, v: -8, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -18 },
      ],
      weaponRot: [
        { t: 0, v: 18 },
        { t: 6, v: 8, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 18 },
      ],
      // Swift upright bouncy female stride (high knee drive + airy heel kick)
      nearLegRot: [
        { t: 0, v: -2 },
        { t: 3, v: 32, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 66, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 28, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: -2 },
      ],
      nearShinRot: [
        { t: 0, v: 2 },
        { t: 3, v: -12, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 12, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: 46, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 2 },
      ],
      farLegRot: [
        { t: 0, v: 16 },
        { t: 3, v: -24, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: -52, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: -20, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 16 },
      ],
      farShinRot: [
        { t: 0, v: 18 },
        { t: 3, v: 52, curve: [0.42, 0, 0.58, 1] },
        { t: 6, v: 4, curve: [0.42, 0, 0.58, 1] },
        { t: 9, v: -10, curve: [0.42, 0, 0.58, 1] },
        { t: 12, v: 18 },
      ],
    },

    // WANITA ATTACK (18f): Agile darting leap-slash with sweeping acrobatic counter-arm
    attack: {
      hipX: [
        { t: 0, v: 0 },
        { t: 2, v: -10, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 26, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 22, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: -4.5 },
        { t: 2, v: -10, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: -13, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -3, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -4.5, curve: [0.37, 0, 0.63, 1] },
      ],
      torsoRot: [
        { t: 0, v: -4.5 },
        { t: 2, v: -22, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 16, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 10, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -4.5, curve: [0.37, 0, 0.63, 1] },
      ],
      headRot: [
        { t: 0, v: 3.2 },
        { t: 2, v: 14 },
        { t: 5, v: -10 },
        { t: 11, v: -4 },
        { t: 18, v: 3.2 },
      ],
      farUpperArmRot: [
        { t: 0, v: -8 },
        { t: 2, v: -142, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: -64, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: -44, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -8, curve: [0.37, 0, 0.63, 1] },
      ],
      farLowerArmRot: [
        { t: 0, v: -10 },
        { t: 2, v: -24 },
        { t: 5, v: -22 },
        { t: 11, v: -16 },
        { t: 18, v: -10 },
      ],
      weaponRot: [
        { t: 0, v: -5 },
        { t: 2, v: -44, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 34, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 18, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: -5, curve: [0.37, 0, 0.63, 1] },
      ],
      // Expressive high acrobatic rear counter-arm
      nearUpperArmRot: [
        { t: 0, v: -16 },
        { t: 2, v: -152, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 5, v: 46, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 30 },
        { t: 18, v: -16, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLowerArmRot: [
        { t: 0, v: -16 },
        { t: 2, v: -36 },
        { t: 5, v: -14 },
        { t: 18, v: -16 },
      ],
      // Agile airborne tucked lead leg & trailing sweep leg
      nearLegRot: [
        { t: 0, v: 13 },
        { t: 2, v: 4 },
        { t: 5, v: -12, curve: [0.55, 0, 1, 0.6] },
        { t: 11, v: 10 },
        { t: 18, v: 13 },
      ],
      nearShinRot: [
        { t: 0, v: -9 },
        { t: 5, v: 32 },
        { t: 18, v: -9 },
      ],
      farLegRot: [
        { t: 0, v: -8 },
        { t: 5, v: 22, curve: [0.55, 0, 1, 0.6] },
        { t: 18, v: -8 },
      ],
    },

    // WANITA CAST (18f): Elevated agile mystic channeling with graceful soaring flourish
    cast: {
      hipX: [
        { t: 0, v: 0 },
        { t: 3, v: -5 },
        { t: 6, v: 6, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: 4 },
        { t: 18, v: 0, curve: [0.37, 0, 0.63, 1] },
      ],
      hipY: [
        { t: 0, v: -4.5 },
        { t: 3, v: -2 },
        { t: 6, v: -16, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -13 },
        { t: 18, v: -4.5 },
      ],
      torsoRot: [
        { t: 0, v: -4.5 },
        { t: 3, v: -14 },
        { t: 6, v: -3, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -4 },
        { t: 18, v: -4.5 },
      ],
      headRot: [
        { t: 0, v: 3.2 },
        { t: 3, v: 9 },
        { t: 6, v: 1 },
        { t: 18, v: 3.2 },
      ],
      farUpperArmRot: [
        { t: 0, v: -8 },
        { t: 3, v: -66, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -118, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -102 },
        { t: 18, v: -8, curve: [0.37, 0, 0.63, 1] },
      ],
      nearUpperArmRot: [
        { t: 0, v: -16 },
        { t: 3, v: -72, curve: [0.25, 0.46, 0.45, 0.94] },
        { t: 6, v: -96, curve: [0.55, 0, 1, 0.6] },
        { t: 12, v: -84 },
        { t: 18, v: -16, curve: [0.37, 0, 0.63, 1] },
      ],
      nearLegRot: [
        { t: 0, v: 13 },
        { t: 6, v: 26 },
        { t: 18, v: 13 },
      ],
      nearShinRot: [
        { t: 0, v: -9 },
        { t: 6, v: -12 },
        { t: 18, v: -9 },
      ],
      farLegRot: [
        { t: 0, v: -8 },
        { t: 6, v: -12 },
        { t: 18, v: -8 },
      ],
    },

    // WANITA WIN (18f): Joyful springy victory hop with graceful flourish & tilted smile
    win: {
      hipY: [
        { t: 0, v: -6 },
        { t: 4, v: -20, curve: [0.34, 1.56, 0.64, 1] },
        { t: 10, v: -10, curve: [0.42, 0, 0.58, 1] },
        { t: 14, v: -14, curve: [0.42, 0, 0.58, 1] },
        { t: 18, v: -10 },
      ],
      torsoRot: [
        { t: 0, v: -4 },
        { t: 4, v: -15 },
        { t: 12, v: -11 },
        { t: 18, v: -13 },
      ],
      headRot: [
        { t: 0, v: 3 },
        { t: 4, v: 10 },
        { t: 12, v: 7 },
        { t: 18, v: 9 },
      ],
      farUpperArmRot: [
        { t: 0, v: -8 },
        { t: 4, v: -146, curve: [0.34, 1.56, 0.64, 1] },
        { t: 12, v: -136 },
        { t: 18, v: -142 },
      ],
      farLowerArmRot: [
        { t: 0, v: -10 },
        { t: 4, v: -24 },
        { t: 18, v: -20 },
      ],
      weaponRot: [
        { t: 0, v: -5 },
        { t: 4, v: -34 },
        { t: 18, v: -28 },
      ],
      nearUpperArmRot: [
        { t: 0, v: -16 },
        { t: 4, v: -28 },
        { t: 18, v: -22 },
      ],
      nearLowerArmRot: [
        { t: 0, v: -16 },
        { t: 4, v: -36 },
        { t: 18, v: -30 },
      ],
      // Neat upright kunoichi victory legs with cute playful rear heel lift on jump peak
      nearLegRot: [
        { t: 0, v: 18 },
        { t: 4, v: 30, curve: [0.34, 1.56, 0.64, 1] },
        { t: 18, v: 26 },
      ],
      nearShinRot: [
        { t: 0, v: -14 },
        { t: 4, v: -18 },
        { t: 18, v: -16 },
      ],
      farLegRot: [
        { t: 0, v: -12 },
        { t: 4, v: 4 },
        { t: 18, v: -14 },
      ],
      farShinRot: [
        { t: 0, v: -8 },
        { t: 4, v: 36 },
        { t: 18, v: -10 },
      ],
    },
  },
};

export function getGenderClipOverride(
  gender: Gender | undefined,
  animState: RigAnimState
): GenderClipChannelMap | undefined {
  if (!gender) return undefined;
  return GENDER_CLIP_OVERRIDES[gender]?.[animState];
}

export interface GenderAnimOverrideRule {
  /** Multiplier on animation playback speed (Male < 1 = heavy/deliberate; Female > 1 = snappy/agile) */
  cadenceScale: number;
  hipXBias: number;
  hipYBias: number;
  /** Multiplier on vertical bounce amplitude */
  hipBobScale: number;
  torsoRotBias: number;
  headRotBias: number;
  farUpperArmBias: number;
  farLowerArmBias: number;
  nearUpperArmBias: number;
  nearLowerArmBias: number;
  weaponRotBias: number;
  farLegBias: number;
  farShinBias: number;
  nearLegBias: number;
  nearShinBias: number;
  /** Multiplies leg swing excursion around 0° */
  strideScale: number;
  /** Multiplies secondary cloth/hair/skirt swing responsiveness */
  secondarySwingScale: number;
  /** Optional cyclic bounce/sway harmonic layered on idle/walk loops */
  cyclicBounceAmp?: number;
  cyclicHipSwayAmp?: number;
  cyclicArmWaveAmp?: number;
}

const NEUTRAL_OVERRIDE: GenderAnimOverrideRule = {
  cadenceScale: 1,
  hipXBias: 0,
  hipYBias: 0,
  hipBobScale: 1,
  torsoRotBias: 0,
  headRotBias: 0,
  farUpperArmBias: 0,
  farLowerArmBias: 0,
  nearUpperArmBias: 0,
  nearLowerArmBias: 0,
  weaponRotBias: 0,
  farLegBias: 0,
  farShinBias: 0,
  nearLegBias: 0,
  nearShinBias: 0,
  strideScale: 1,
  secondarySwingScale: 1,
};

/**
 * Cadence, secondary physics responsiveness, and posture modulation rules.
 * Note: For the 6 bespoke states (idle, walk, run, attack, cast, win), bone angles
 * are authored directly in GENDER_CLIP_OVERRIDES to avoid double-biasing, while
 * cadenceScale & secondarySwingScale remain active across all 11 clips.
 */
export const GENDER_ANIM_OVERRIDES: Record<Gender, Record<RigAnimState, GenderAnimOverrideRule>> = {
  pria: {
    stand: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.92,
      secondarySwingScale: 0.9,
    },
    idle: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.9,
      secondarySwingScale: 0.88,
    },
    walk: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.9,
      secondarySwingScale: 0.85,
    },
    run: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.96,
      secondarySwingScale: 0.94,
    },
    backhop: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.98,
      secondarySwingScale: 1.0,
    },
    spin_kick: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.96,
      secondarySwingScale: 1.02,
    },
    throw_burst: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.0,
      secondarySwingScale: 0.95,
    },
    sky_summon: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.95,
      secondarySwingScale: 1.04,
    },
    palm_slam: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.94,
      secondarySwingScale: 1.0,
    },
    anticipation: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.92,
      hipYBias: 3.0,
      torsoRotBias: 3.5,
      farUpperArmBias: 5.0,
      nearLegBias: 3.0,
      secondarySwingScale: 0.9,
    },
    attack: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.93,
      secondarySwingScale: 0.95,
    },
    cast: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.93,
      secondarySwingScale: 0.92,
    },
    dodge: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.95,
      hipYBias: 2.8,
      torsoRotBias: 3.0,
      secondarySwingScale: 0.92,
    },
    hit: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.96,
      hipYBias: 1.2,
      torsoRotBias: 1.5,
      secondarySwingScale: 0.92,
    },
    stunned: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.92,
      hipYBias: 2.5,
      torsoRotBias: 3.2,
      secondarySwingScale: 0.88,
    },
    win: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.94,
      secondarySwingScale: 0.95,
    },
    static_fullbody: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.0,
      secondarySwingScale: 0,
    },
    guard_seal: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.94,
      secondarySwingScale: 0.92,
    },
    crouch_charge: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.93,
      secondarySwingScale: 0.95,
    },
    surge_coil: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.95,
      secondarySwingScale: 0.98,
    },
    aerial_leap: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.96,
      secondarySwingScale: 1.02,
    },
    ground_slam: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.94,
      secondarySwingScale: 1.0,
    },
    ragdoll_combo: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 0.95,
      secondarySwingScale: 0.98,
    },
    dead: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.0,
    },
  },

  wanita: {
    stand: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.08,
      secondarySwingScale: 1.35,
    },
    idle: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.4,
    },
    walk: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.16,
      secondarySwingScale: 1.5,
    },
    run: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.15,
      secondarySwingScale: 1.48,
    },
    backhop: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.45,
    },
    spin_kick: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.14,
      secondarySwingScale: 1.5,
    },
    throw_burst: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.42,
    },
    sky_summon: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.08,
      secondarySwingScale: 1.5,
    },
    palm_slam: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.1,
      secondarySwingScale: 1.44,
    },
    anticipation: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      hipYBias: -3.2,
      torsoRotBias: -4.5,
      headRotBias: 2.8,
      farUpperArmBias: -8.5,
      nearUpperArmBias: -13.0,
      secondarySwingScale: 1.38,
    },
    attack: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.15,
      secondarySwingScale: 1.46,
    },
    cast: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.45,
    },
    dodge: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.16,
      hipYBias: -4.5,
      torsoRotBias: -5.5,
      headRotBias: 3.4,
      nearUpperArmBias: -14.0,
      secondarySwingScale: 1.48,
    },
    hit: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.06,
      hipYBias: -1.6,
      torsoRotBias: -2.4,
      secondarySwingScale: 1.3,
    },
    stunned: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.08,
      hipYBias: -2.0,
      torsoRotBias: -3.4,
      secondarySwingScale: 1.25,
    },
    win: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.52,
    },
    static_fullbody: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.0,
      secondarySwingScale: 0,
    },
    guard_seal: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.08,
      secondarySwingScale: 1.36,
    },
    crouch_charge: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.1,
      secondarySwingScale: 1.42,
    },
    surge_coil: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.46,
    },
    aerial_leap: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.14,
      secondarySwingScale: 1.52,
    },
    ground_slam: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.1,
      secondarySwingScale: 1.45,
    },
    ragdoll_combo: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.12,
      secondarySwingScale: 1.48,
    },
    dead: {
      ...NEUTRAL_OVERRIDE,
      cadenceScale: 1.0,
    },
  },
};

export function getGenderCadenceScale(
  gender: Gender | undefined,
  animState: RigAnimState,
  enabled = true,
  intensity = 1
): number {
  if (!gender || !enabled || intensity <= 0.01) return 1;
  const baseScale = GENDER_ANIM_OVERRIDES[gender][animState]?.cadenceScale ?? 1;
  return 1 + (baseScale - 1) * Math.min(1.5, Math.max(0, intensity));
}

/**
 * Applies secondary GenderOverride modulation cleanly across all animation clips.
 */
export function applyGenderOverride(
  pose: RigPose,
  animState: RigAnimState,
  gender: Gender | undefined,
  enabled = true,
  intensity = 1
): RigPose {
  if (!gender || !enabled || intensity <= 0.01 || animState === 'dead') {
    return pose;
  }

  const rule = GENDER_ANIM_OVERRIDES[gender][animState];
  if (!rule) return pose;

  const k = Math.min(1.5, Math.max(0, intensity));
  const phase = pose.totalFrames > 0 ? (pose.displayFrame / pose.totalFrames) * Math.PI * 2 : 0;

  const bounceWave = rule.cyclicBounceAmp ? -Math.abs(Math.sin(phase)) * rule.cyclicBounceAmp * k : 0;
  const swayWave = rule.cyclicHipSwayAmp ? Math.sin(phase) * rule.cyclicHipSwayAmp * k : 0;
  const armWave = rule.cyclicArmWaveAmp ? Math.sin(phase) * rule.cyclicArmWaveAmp * k : 0;

  const lerpScale = (val: number, scale: number) => val * (1 + (scale - 1) * k);

  return {
    ...pose,
    hipX: pose.hipX + rule.hipXBias * k + swayWave,
    hipY: lerpScale(pose.hipY, rule.hipBobScale) + rule.hipYBias * k + bounceWave,
    torsoRot: pose.torsoRot + rule.torsoRotBias * k,
    headRot: pose.headRot + rule.headRotBias * k,
    farUpperArmRot: pose.farUpperArmRot + rule.farUpperArmBias * k + armWave,
    farLowerArmRot: pose.farLowerArmRot + rule.farLowerArmBias * k,
    nearUpperArmRot: pose.nearUpperArmRot + rule.nearUpperArmBias * k - armWave,
    nearLowerArmRot: pose.nearLowerArmRot + rule.nearLowerArmBias * k,
    weaponRot: pose.weaponRot + rule.weaponRotBias * k,
    farLegRot: lerpScale(pose.farLegRot, rule.strideScale) + rule.farLegBias * k,
    farShinRot: lerpScale(pose.farShinRot, rule.strideScale) + rule.farShinBias * k,
    nearLegRot: lerpScale(pose.nearLegRot, rule.strideScale) + rule.nearLegBias * k,
    nearShinRot: lerpScale(pose.nearShinRot, rule.strideScale) + rule.nearShinBias * k,
    skirtRot: lerpScale(pose.skirtRot, rule.secondarySwingScale),
    scarf1Rot: lerpScale(pose.scarf1Rot, rule.secondarySwingScale),
    scarf2Rot: lerpScale(pose.scarf2Rot, rule.secondarySwingScale),
    scarf3Rot: lerpScale(pose.scarf3Rot, rule.secondarySwingScale),
    hairBackRot: lerpScale(pose.hairBackRot, rule.secondarySwingScale),
    hairMidRot: lerpScale(pose.hairMidRot, rule.secondarySwingScale),
    hairTipRot: lerpScale(pose.hairTipRot, rule.secondarySwingScale),
    hairBangsRot: Math.max(
      -4.8,
      Math.min(4.8, lerpScale(pose.hairBangsRot, Math.min(1.25, rule.secondarySwingScale)))
    ),
    ahogeRot: lerpScale(pose.ahogeRot, rule.secondarySwingScale),
  };
}
