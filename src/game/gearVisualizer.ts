import { SHINOBI_Z_LAYERS } from './equipmentVisualRules';
import type {
  ArmorStyleType,
  EquipmentDef,
  EquipmentSlot,
  Gender,
  GreavesVisualStyle,
  HeadgearType,
  NinjaProfile,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from './types';
import { resolveEquipmentById } from './customEquipmentSystem';
import { getEquipmentPlusLevel } from './reincarnationSystem';

/**
 * Equipment Material / Craft Tier for the 3/4 Cel-Shaded Gear Visualizer.
 * Each tier drives both a procedural SVG cel-shaded texture AND a distinct
 * non-clipping 3/4 silhouette that cleanly replaces the underlying base body part.
 */
export type GearMaterialTier = 'iron' | 'chakra_infused' | 'beast_hide';

export type GearTierOverrideMap = Partial<Record<EquipmentSlot, GearMaterialTier>>;

export interface GearTierVisualSpec {
  id: GearMaterialTier;
  name: string;
  englishLabel: string;
  shortTag: string;
  description: string;
  /** Primary & accent palette tint tokens for UI & fallback cel highlights */
  swatchPrimary: string;
  swatchHighlight: string;
  swatchShadow: string;
  rimStroke: string;
  /** Texture pattern description */
  textureDesc: string;
  /** Silhouette grammar description */
  silhouetteDesc: string;
  /** Pattern overlay opacity tuned for crisp cel-shaded readability */
  patternOpacity: number;
  /** Whether the tier adds a subtle cel rim glow */
  hasEnergyRim: boolean;
}

export const GEAR_MATERIAL_TIERS: GearMaterialTier[] = [
  'iron',
  'chakra_infused',
  'beast_hide',
];

export const GEAR_TIER_SPECS: Record<GearMaterialTier, GearTierVisualSpec> = {
  iron: {
    id: 'iron',
    name: 'Baja Tempa',
    englishLabel: 'Iron',
    shortTag: 'IRON',
    description:
      'Pelat besi tempa bersudut tajam dengan paku keling, kilau baja cel-shaded diagonal, dan tepi bevel kokoh.',
    swatchPrimary: '#64748B',
    swatchHighlight: '#E2E8F0',
    swatchShadow: '#1E293B',
    rimStroke: '#CBD5E1',
    textureDesc: 'Baja sikat diagonal + garis sambungan pelat + paku keling metalik',
    silhouetteDesc: 'Pelat bevel bersudut keras, bahu berlapis, penutup siku/lutut besi',
    patternOpacity: 0.42,
    hasEnergyRim: false,
  },
  chakra_infused: {
    id: 'chakra_infused',
    name: 'Tempa Chakra',
    englishLabel: 'Chakra-Infused',
    shortTag: 'CHAKRA',
    description:
      'Zirah aerodinamis berkanal energi chakra bercahaya, cincin rune melayang, dan kilau kristal tepi.',
    swatchPrimary: '#0EA5E9',
    swatchHighlight: '#7DD3FC',
    swatchShadow: '#0C4A6E',
    rimStroke: '#38BDF8',
    textureDesc: 'Sirkuit kanal chakra diagonal + simpul berlian bercahaya',
    silhouetteDesc: 'Kontur ramping bersegmen, inti kristal menyala, sirip/cincin aura',
    patternOpacity: 0.52,
    hasEnergyRim: true,
  },
  beast_hide: {
    id: 'beast_hide',
    name: 'Kulit Monster',
    englishLabel: 'Beast-Hide',
    shortTag: 'BEAST',
    description:
      'Sisik wyvern bertumpuk, kerah bulu kasar, jahitan kulit liat, dan tonjolan tulang/taring buruan.',
    swatchPrimary: '#92400E',
    swatchHighlight: '#F59E0B',
    swatchShadow: '#451A03',
    rimStroke: '#FBBF24',
    textureDesc: 'Sisik monster tumpang tindih + jahitan kulit + guratan tulang',
    silhouetteDesc: 'Tepi bergerigi organik, kerah bulu, cakar & duri tulang buruan',
    patternOpacity: 0.48,
    hasEnergyRim: false,
  },
};

export interface SlotReplacementSpec {
  slot: EquipmentSlot;
  slotLabel: string;
  basePartReplaced: string;
  replacesBasePart: boolean;
  zLayerOrder: number;
  zLayerName: string;
  perspectiveRule: string;
  antiClippingGuard: string;
}

/**
 * Declarative 3/4 part-replacement and anti-clipping contract for all 5 equipment slots.
 */
export const SLOT_REPLACEMENT_SPECS: Record<EquipmentSlot, SlotReplacementSpec> = {
  kepala: {
    slot: 'kepala',
    slotLabel: 'Kepala',
    basePartReplaced: 'Mahkota Rambut / Bagian Atas Kepala (atau Tiara Terbuka Wanita)',
    replacesBasePart: true,
    zLayerOrder: SHINOBI_Z_LAYERS.L7_LIVING_HEAD_FRONT,
    zLayerName: 'L7_LIVING_HEAD_FRONT (Z-70)',
    perspectiveRule: '3/4 miring kanan dengan offset ubun-ubun & pelipis asimetris',
    antiClippingGuard: 'Aturan oklusi rambut & ikat kepala otomatis + mode Hide Helm',
  },
  badan: {
    slot: 'badan',
    slotLabel: 'Badan',
    basePartReplaced: 'Tunik Kain Dasar & Kerah (Diganti Penuh oleh Zirah Tier)',
    replacesBasePart: true,
    zLayerOrder: SHINOBI_Z_LAYERS.L5_TORSO_ARMOR,
    zLayerName: 'L5_TORSO_ARMOR (Z-50)',
    perspectiveRule: 'V-taper bahu lebar Pria vs pinggang ramping jam-pasir Wanita 3/4',
    antiClippingGuard: 'Mesh kain dasar diganti siluet zirah tier agar tidak tembus tepi',
  },
  vambrace: {
    slot: 'vambrace',
    slotLabel: 'Vambrace',
    basePartReplaced: 'Mesh Lengan Bawah Dasar (Diganti Penuh pada Koordinat Lokal Tulang)',
    replacesBasePart: true,
    zLayerOrder: SHINOBI_Z_LAYERS.L9_LEAD_ARM_VAMBRACE,
    zLayerName: 'L9_LEAD_ARM_VAMBRACE (Z-90)',
    perspectiveRule: 'Mengikuti proyeksi polar tulang siku-pergelangan (dekat & jauh)',
    antiClippingGuard: 'Geometri dikunci di rentang lokal x: -2..len, y: ±(halfW+3.5) bebas tembus siku',
  },
  greaves: {
    slot: 'greaves',
    slotLabel: 'Greaves',
    basePartReplaced: 'Mesh Betis & Sandal Dasar (Diganti Penuh Zirah Betis + Sepatu Perang)',
    replacesBasePart: true,
    zLayerOrder: SHINOBI_Z_LAYERS.L8_LEAD_LEG,
    zLayerName: 'L8_LEAD_LEG (Z-80)',
    perspectiveRule: 'Lutut 3/4 menghadap kanan dengan telapak kaki menapak ground-plane',
    antiClippingGuard: 'Pelindung lutut & ujung sepatu dikunci ke soket lutut/pergelangan kaki',
  },
  senjata: {
    slot: 'senjata',
    slotLabel: 'Senjata',
    basePartReplaced: 'Gagang & Bilah Dasar pada Soket Tangan Depan',
    replacesBasePart: true,
    zLayerOrder: SHINOBI_Z_LAYERS.L10_MAIN_WEAPON_SOCKET,
    zLayerName: 'L10_MAIN_WEAPON_SOCKET (Z-100)',
    perspectiveRule: 'Dipasang tepat di tangan depan di bawah lapisan jari penggenggam (L11)',
    antiClippingGuard: 'Jari grip cap dirender di atas gagang sehingga senjata benar-benar tergenggam',
  },
};

const BEAST_HEAD_STYLES = new Set<HeadgearType>(['tanduk_oni']);
const CHAKRA_HEAD_STYLES = new Set<HeadgearType>(['helm_tenno', 'topi_kage']);
const CHAKRA_ARMOR_STYLES = new Set<ArmorStyleType>(['zirah_tenno', 'jubah_kage']);
const BEAST_VAMBRACE_STYLES = new Set<VambraceVisualStyle>(['cakar_wyvern']);
const CHAKRA_VAMBRACE_STYLES = new Set<VambraceVisualStyle>(['lengan_tenno', 'bracer_kage']);
const BEAST_GREAVES_STYLES = new Set<GreavesVisualStyle>(['sepatu_cakar']);
const CHAKRA_GREAVES_STYLES = new Set<GreavesVisualStyle>(['kaki_tenno', 'sepatu_kage']);
const BEAST_WEAPON_STYLES = new Set<WeaponVisualStyle>(['sabit_gelap', 'tombak_naga']);
const CHAKRA_WEAPON_STYLES = new Set<WeaponVisualStyle>([
  'pedang_api',
  'pedang_petir',
  'kipas_raksasa',
]);

const BEAST_NAME_PATTERN =
  /monster|kaki biru|kadal|wyvern|lembayung|raja bara|cakar|taring|sisik|oni|naga|rimba|pemburu|bulu/i;
const CHAKRA_NAME_PATTERN =
  /chakra|tenno|kage|surya|guntur|petir|api|aura|kuno|legenda|bintang|kilat|mistik/i;

/**
 * Deterministically infers the visual material tier (Iron, Chakra-Infused, Beast-Hide)
 * for any equipped item without requiring any save-file schema migration.
 */
export function resolveEquipmentMaterialTier(
  eq?: EquipmentDef,
  plusLevel = 0
): GearMaterialTier {
  if (!eq) return 'iron';

  // 1. Boss / Monster Hunt crafted sets & beast silhouette models default to Beast-Hide
  //    (unless highly over-infused +5 with elemental chakra aura, where boss sets still stay Beast-Hide
  //    so Monster Hunter armor preserves its iconic hide/scale identity!)
  if (
    eq.source === 'boss' ||
    Boolean(eq.armorSetId) ||
    (eq.visualHeadgear && BEAST_HEAD_STYLES.has(eq.visualHeadgear)) ||
    (eq.visualVambrace && BEAST_VAMBRACE_STYLES.has(eq.visualVambrace)) ||
    (eq.visualGreaves && BEAST_GREAVES_STYLES.has(eq.visualGreaves)) ||
    (eq.visualWeapon && BEAST_WEAPON_STYLES.has(eq.visualWeapon)) ||
    BEAST_NAME_PATTERN.test(eq.name)
  ) {
    return 'beast_hide';
  }

  // 2. High-enhancement (+3 and above), Arena relics, custom aura gear, or Tenno/Kage/Elemental models -> Chakra-Infused
  if (
    plusLevel >= 3 ||
    eq.source === 'arena' ||
    Boolean(eq.customAuraColor) ||
    (eq.catalystTier ?? 0) >= 2 ||
    (eq.visualHeadgear && CHAKRA_HEAD_STYLES.has(eq.visualHeadgear)) ||
    (eq.customArmorStyle && CHAKRA_ARMOR_STYLES.has(eq.customArmorStyle)) ||
    (eq.visualVambrace && CHAKRA_VAMBRACE_STYLES.has(eq.visualVambrace)) ||
    (eq.visualGreaves && CHAKRA_GREAVES_STYLES.has(eq.visualGreaves)) ||
    (eq.visualWeapon && CHAKRA_WEAPON_STYLES.has(eq.visualWeapon)) ||
    CHAKRA_NAME_PATTERN.test(eq.name)
  ) {
    return 'chakra_infused';
  }

  // 3. Default forged Shinobi village metalwork -> Iron
  return 'iron';
}

export interface SlotGearVisualization {
  slot: EquipmentSlot;
  equipment?: EquipmentDef;
  plusLevel: number;
  inferredTier: GearMaterialTier;
  activeTier: GearMaterialTier;
  isOverridden: boolean;
  tierSpec: GearTierVisualSpec;
  replacementSpec: SlotReplacementSpec;
  genderAdaptationNote: string;
}

export function resolveSlotGearVisualization(
  slot: EquipmentSlot,
  eq: EquipmentDef | undefined,
  plusLevel: number,
  gender: Gender,
  overrideTier?: GearMaterialTier
): SlotGearVisualization {
  const inferredTier = resolveEquipmentMaterialTier(eq, plusLevel);
  const activeTier = overrideTier ?? inferredTier;
  const tierSpec = GEAR_TIER_SPECS[activeTier];
  const replacementSpec = SLOT_REPLACEMENT_SPECS[slot];

  let genderAdaptationNote = '';
  if (slot === 'kepala') {
    genderAdaptationNote =
      gender === 'wanita'
        ? 'Varian Wanita: Tiara/mahkota terbuka menampilkan rambut & wajah 3/4'
        : 'Varian Pria: Helm/topeng penuh bertepi tajam ala prajurit';
  } else if (slot === 'badan') {
    genderAdaptationNote =
      gender === 'wanita'
        ? 'Varian Wanita: Pelat dada ramping + pinggang jam-pasir + tasset rok'
        : 'Varian Pria: Zirah bahu lebar V-taper + fauld baja kokoh';
  } else if (slot === 'vambrace') {
    genderAdaptationNote =
      gender === 'wanita'
        ? 'Varian Wanita: Pelindung lengan ramping mengikuti tulang lengan lincah'
        : 'Varian Pria: Bracer tempa lebih lebar & kokoh di sendi siku';
  } else if (slot === 'greaves') {
    genderAdaptationNote =
      gender === 'wanita'
        ? 'Varian Wanita: Greaves ramping tinggi paha-betis dengan tumit lincah'
        : 'Varian Pria: Suneate berat dengan pelindung lutut kotak kokoh';
  } else {
    genderAdaptationNote =
      gender === 'wanita'
        ? 'Varian Wanita: Keseimbangan grip ringan dengan sudut tebasan lincah'
        : 'Varian Pria: Genggaman grounded penuh di soket tangan depan';
  }

  return {
    slot,
    equipment: eq,
    plusLevel,
    inferredTier,
    activeTier,
    isOverridden: Boolean(overrideTier),
    tierSpec,
    replacementSpec,
    genderAdaptationNote,
  };
}

export interface PlayerGearVisualProfile {
  slots: Record<EquipmentSlot, SlotGearVisualization>;
  headgearTier: GearMaterialTier;
  bodyTier: GearMaterialTier;
  vambraceTier: GearMaterialTier;
  greavesTier: GearMaterialTier;
  weaponTier: GearMaterialTier;
  tierCounts: Record<GearMaterialTier, number>;
  dominantTier: GearMaterialTier;
}

export function buildPlayerGearVisualProfile(
  profile: NinjaProfile,
  tierOverrides?: GearTierOverrideMap
): PlayerGearVisualProfile {
  const gender = profile.appearance.gender;
  const orderedSlots: EquipmentSlot[] = ['kepala', 'badan', 'vambrace', 'greaves', 'senjata'];

  const slots = {} as Record<EquipmentSlot, SlotGearVisualization>;
  const tierCounts: Record<GearMaterialTier, number> = {
    iron: 0,
    chakra_infused: 0,
    beast_hide: 0,
  };

  for (const slot of orderedSlots) {
    const eqId = profile.equipped[slot];
    const eq = resolveEquipmentById(profile, eqId);
    const plusLevel = eq ? getEquipmentPlusLevel(profile, eq.id) : 0;
    const vis = resolveSlotGearVisualization(
      slot,
      eq,
      plusLevel,
      gender,
      tierOverrides?.[slot]
    );
    slots[slot] = vis;
    tierCounts[vis.activeTier] += 1;
  }

  let dominantTier: GearMaterialTier = 'iron';
  let maxCount = -1;
  for (const tier of GEAR_MATERIAL_TIERS) {
    if (tierCounts[tier] > maxCount) {
      maxCount = tierCounts[tier];
      dominantTier = tier;
    }
  }

  return {
    slots,
    headgearTier: slots.kepala.activeTier,
    bodyTier: slots.badan.activeTier,
    vambraceTier: slots.vambrace.activeTier,
    greavesTier: slots.greaves.activeTier,
    weaponTier: slots.senjata.activeTier,
    tierCounts,
    dominantTier,
  };
}
