import type {
  AppearanceConfig,
  ArmorStyleType,
  BackVisualStyle,
  FaceAccessoryType,
  Gender,
  GreavesVisualStyle,
  HeadgearType,
  LootRarity,
  VambraceVisualStyle,
  WeaponVisualStyle,
} from './types';
import type { GearMaterialTier } from './gearVisualizer';

/**
 * =============================================================================
 * NINJA PEMBURU — MODULAR CHARACTER CUSTOMIZATION & EQUIPMENT REGISTRY
 * Data-driven layered equipment architecture supporting independent mix-and-match
 * slots, 8 original armor families, per-slot dye/material finishes, dynamic
 * 15-layer rendering metadata, and saveable appearance presets.
 * =============================================================================
 */

export type ModularSlotId =
  | 'kepala'
  | 'wajah'
  | 'bahu'
  | 'dada'
  | 'lengan'
  | 'pinggang'
  | 'kaki'
  | 'punggung'
  | 'senjata'
  | 'aura';

export type MaterialFinishType =
  | 'metallic'
  | 'fabric'
  | 'leather'
  | 'matte'
  | 'glossy'
  | 'emissive';

export type ArmorFamilyId =
  | 'shadow_assassin'
  | 'wind_guardian'
  | 'thunder_ronin'
  | 'crimson_hunter'
  | 'forest_stalker'
  | 'dragon_slayer'
  | 'phantom_ninja'
  | 'ancient_shinobi';

export type ShoulderVisualStyle =
  | 'tidak_ada'
  | 'pelat_shinobi'
  | 'bahu_samurai'
  | 'mantel_bulu'
  | 'sirip_angin'
  | 'tanduk_naga'
  | 'segel_kuno';

export type WaistVisualStyle =
  | 'standar'
  | 'obi_ekor'
  | 'tasset_baja'
  | 'sabuk_pemburu'
  | 'jubah_belah'
  | 'rumbai_petir';

export type CosmeticAuraStyle =
  | 'tidak_ada'
  | 'bayangan'
  | 'angin_halus'
  | 'kilat_ronin'
  | 'bara_merah'
  | 'daun_rimba'
  | 'api_naga'
  | 'kabut_hantu'
  | 'segel_kuno';

export interface ModularSlotSpec {
  id: ModularSlotId;
  label: string;
  shortLabel: string;
  category: 'Kepala' | 'Tubuh Atas' | 'Lengan' | 'Tubuh Bawah' | 'Tambahan';
  visualLayer: number;
  attachmentPoint: string;
  supportsDye: boolean;
  supportsFinish: boolean;
}

export const MODULAR_SLOT_ORDER: ModularSlotId[] = [
  'kepala',
  'wajah',
  'bahu',
  'dada',
  'lengan',
  'pinggang',
  'kaki',
  'punggung',
  'senjata',
  'aura',
];

export const MODULAR_SLOT_SPECS: Record<ModularSlotId, ModularSlotSpec> = {
  kepala: {
    id: 'kepala',
    label: 'Pelindung Kepala',
    shortLabel: 'Kepala',
    category: 'Kepala',
    visualLayer: 11,
    attachmentPoint: 'head_crown_socket',
    supportsDye: true,
    supportsFinish: true,
  },
  wajah: {
    id: 'wajah',
    label: 'Topeng & Wajah',
    shortLabel: 'Wajah',
    category: 'Kepala',
    visualLayer: 12,
    attachmentPoint: 'face_bridge_socket',
    supportsDye: false,
    supportsFinish: false,
  },
  bahu: {
    id: 'bahu',
    label: 'Zirah Bahu (Kiri & Kanan)',
    shortLabel: 'Bahu',
    category: 'Tubuh Atas',
    visualLayer: 9,
    attachmentPoint: 'shoulder_pauldron_socket_lr',
    supportsDye: true,
    supportsFinish: true,
  },
  dada: {
    id: 'dada',
    label: 'Zirah Dada & Tunik',
    shortLabel: 'Dada',
    category: 'Tubuh Atas',
    visualLayer: 8,
    attachmentPoint: 'spine_torso_socket',
    supportsDye: true,
    supportsFinish: true,
  },
  lengan: {
    id: 'lengan',
    label: 'Lengan & Sarung Tangan',
    shortLabel: 'Lengan',
    category: 'Lengan',
    visualLayer: 10,
    attachmentPoint: 'forearm_wrist_socket_lr',
    supportsDye: true,
    supportsFinish: true,
  },
  pinggang: {
    id: 'pinggang',
    label: 'Pinggang, Sabuk & Ekor Jubah',
    shortLabel: 'Pinggang',
    category: 'Tubuh Bawah',
    visualLayer: 7,
    attachmentPoint: 'pelvis_skirt_socket',
    supportsDye: true,
    supportsFinish: true,
  },
  kaki: {
    id: 'kaki',
    label: 'Pelindung Betis & Sepatu',
    shortLabel: 'Kaki',
    category: 'Tubuh Bawah',
    visualLayer: 6,
    attachmentPoint: 'knee_ankle_socket_lr',
    supportsDye: true,
    supportsFinish: true,
  },
  punggung: {
    id: 'punggung',
    label: 'Jubah, Syal & Punggung',
    shortLabel: 'Punggung',
    category: 'Tambahan',
    visualLayer: 1,
    attachmentPoint: 'back_spine_mount',
    supportsDye: true,
    supportsFinish: true,
  },
  senjata: {
    id: 'senjata',
    label: 'Senjata Utama',
    shortLabel: 'Senjata',
    category: 'Tambahan',
    visualLayer: 13,
    attachmentPoint: 'lead_hand_weapon_socket',
    supportsDye: true,
    supportsFinish: true,
  },
  aura: {
    id: 'aura',
    label: 'Aura & Efek Kosmetik',
    shortLabel: 'Aura',
    category: 'Tambahan',
    visualLayer: 15,
    attachmentPoint: 'character_ground_aura_origin',
    supportsDye: true,
    supportsFinish: false,
  },
};

export interface MaterialFinishSpec {
  id: MaterialFinishType;
  label: string;
  description: string;
  specularOpacity: number;
  sheenColor: string;
  saturationFilter: number;
  contrastFilter: number;
  emissiveBoost: boolean;
}

export const MATERIAL_FINISH_LIST: MaterialFinishType[] = [
  'metallic',
  'fabric',
  'leather',
  'matte',
  'glossy',
  'emissive',
];

export const MATERIAL_FINISH_SPECS: Record<MaterialFinishType, MaterialFinishSpec> = {
  metallic: {
    id: 'metallic',
    label: 'Metalik',
    description: 'Kilau baja tempa diagonal dengan pantulan tepi tajam.',
    specularOpacity: 0.68,
    sheenColor: '#F8FAFC',
    saturationFilter: 1.05,
    contrastFilter: 1.12,
    emissiveBoost: false,
  },
  fabric: {
    id: 'fabric',
    label: 'Kain Tenun',
    description: 'Tekstur sutra dan haori tenun lembut dengan lipatan kain alami.',
    specularOpacity: 0.22,
    sheenColor: '#F1F5F9',
    saturationFilter: 1.0,
    contrastFilter: 0.98,
    emissiveBoost: false,
  },
  leather: {
    id: 'leather',
    label: 'Kulit Liat',
    description: 'Permukaan kulit pemburu semi-doff dengan kilau hangat halus.',
    specularOpacity: 0.34,
    sheenColor: '#FDE68A',
    saturationFilter: 1.04,
    contrastFilter: 1.04,
    emissiveBoost: false,
  },
  matte: {
    id: 'matte',
    label: 'Matte',
    description: 'Finishing gelap anti-pantulan khas penyusup bayangan.',
    specularOpacity: 0.08,
    sheenColor: '#94A3B8',
    saturationFilter: 0.88,
    contrastFilter: 0.95,
    emissiveBoost: false,
  },
  glossy: {
    id: 'glossy',
    label: 'Pernis Kilap',
    description: 'Lapisan pernis urushi mengilap dengan highlight putih tegas.',
    specularOpacity: 0.82,
    sheenColor: '#FFFFFF',
    saturationFilter: 1.12,
    contrastFilter: 1.1,
    emissiveBoost: false,
  },
  emissive: {
    id: 'emissive',
    label: 'Bercahaya',
    description: 'Garis tepi dialiri energi chakra menyala penuh aura.',
    specularOpacity: 0.72,
    sheenColor: '#FEF08A',
    saturationFilter: 1.18,
    contrastFilter: 1.08,
    emissiveBoost: true,
  },
};

export interface ArmorFamilySet {
  id: ArmorFamilyId;
  name: string;
  tagline: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  defaultFinish: MaterialFinishType;
  rarity: LootRarity;
}

export const ARMOR_FAMILY_SETS: ArmorFamilySet[] = [
  {
    id: 'shadow_assassin',
    name: 'Shadow Assassin',
    tagline: 'Siluet ramping serba gelap beraksen ungu-perak untuk serangan senyap.',
    primaryColor: '#171C28',
    secondaryColor: '#312E81',
    accentColor: '#A78BFA',
    defaultFinish: 'matte',
    rarity: 'langka',
  },
  {
    id: 'wind_guardian',
    name: 'Wind Guardian',
    tagline: 'Haori pirus dan pelat aerodinamis putih-giok berhembus ringan.',
    primaryColor: '#0F4C5C',
    secondaryColor: '#E2E8F0',
    accentColor: '#38BDF8',
    defaultFinish: 'fabric',
    rarity: 'langka',
  },
  {
    id: 'thunder_ronin',
    name: 'Thunder Ronin',
    tagline: 'Zirah pengembara biru malam berukir emas petir dan rumbai kilat.',
    primaryColor: '#1E293B',
    secondaryColor: '#1D4ED8',
    accentColor: '#FACC15',
    defaultFinish: 'metallic',
    rarity: 'epik',
  },
  {
    id: 'crimson_hunter',
    name: 'Crimson Hunter',
    tagline: 'Zirah pemburu merah tua berlapis kulit monster dan gesper kuningan.',
    primaryColor: '#7F1D1D',
    secondaryColor: '#292524',
    accentColor: '#F59E0B',
    defaultFinish: 'leather',
    rarity: 'epik',
  },
  {
    id: 'forest_stalker',
    name: 'Forest Stalker',
    tagline: 'Perlengkapan pengintai rimba hijau lumut berjahitan kulit alami.',
    primaryColor: '#14532D',
    secondaryColor: '#3F2E21',
    accentColor: '#84CC16',
    defaultFinish: 'leather',
    rarity: 'tak_umum',
  },
  {
    id: 'dragon_slayer',
    name: 'Dragon Slayer',
    tagline: 'Pelat sisik naga obsidian dengan tanduk tajam dan bara keemasan.',
    primaryColor: '#1C1917',
    secondaryColor: '#991B1B',
    accentColor: '#FB923C',
    defaultFinish: 'metallic',
    rarity: 'legendaris',
  },
  {
    id: 'phantom_ninja',
    name: 'Phantom Ninja',
    tagline: 'Kain kabut indigo tembus cahaya dengan topeng arwah dan tepi neon.',
    primaryColor: '#1E1B4B',
    secondaryColor: '#4C1D95',
    accentColor: '#E879F9',
    defaultFinish: 'emissive',
    rarity: 'epik',
  },
  {
    id: 'ancient_shinobi',
    name: 'Ancient Shinobi',
    tagline: 'Busana perang kuno gading-obsidian berukir segel emas pusaka.',
    primaryColor: '#27272A',
    secondaryColor: '#F5F5F4',
    accentColor: '#D97706',
    defaultFinish: 'glossy',
    rarity: 'legendaris',
  },
];

export const ARMOR_FAMILY_BY_ID: Record<ArmorFamilyId, ArmorFamilySet> = Object.fromEntries(
  ARMOR_FAMILY_SETS.map((f) => [f.id, f])
) as Record<ArmorFamilyId, ArmorFamilySet>;

export const RARITY_DISPLAY: Record<
  LootRarity,
  { label: string; color: string; rankOrder: number }
> = {
  umum: { label: 'Umum', color: '#475569', rankOrder: 1 },
  tak_umum: { label: 'Tak Umum', color: '#15803D', rankOrder: 2 },
  langka: { label: 'Langka', color: '#0369A1', rankOrder: 3 },
  epik: { label: 'Epik', color: '#7E22CE', rankOrder: 4 },
  legendaris: { label: 'Legendaris', color: '#B45309', rankOrder: 5 },
};

export interface ModularEquipmentItem {
  equipmentId: string;
  equipmentName: string;
  slot: ModularSlotId;
  category: ModularSlotSpec['category'];
  armorSetId: ArmorFamilyId;
  rarity: LootRarity;
  materialType: MaterialFinishType;
  defaultColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  visualLayer: number;
  attachmentPoint: string;
  animationCompatible: boolean;
  genderCompatibility: 'all' | Gender;
  description: string;
  /** Concrete visual style payloads consumed by the 3/4 modular rig renderer */
  headgearStyle?: HeadgearType;
  faceAccessoryStyle?: FaceAccessoryType;
  shoulderStyle?: ShoulderVisualStyle;
  armorStyle?: ArmorStyleType;
  vambraceStyle?: VambraceVisualStyle;
  waistStyle?: WaistVisualStyle;
  greavesStyle?: GreavesVisualStyle;
  backStyle?: BackVisualStyle;
  weaponStyle?: WeaponVisualStyle;
  auraStyle?: CosmeticAuraStyle;
  materialTierHint?: GearMaterialTier;
}

export interface SlotMaterialOverride {
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  finish?: MaterialFinishType;
  emissiveIntensity?: number;
}

export interface AppearancePreset {
  presetId: string;
  name: string;
  createdAt: number;
  appearance: AppearanceConfig;
  layeredSlots: Partial<Record<ModularSlotId, string>>;
  slotOverrides: Partial<Record<ModularSlotId, SlotMaterialOverride>>;
}

export interface ModularLoadoutState {
  enabled: boolean;
  layeredSlots: Partial<Record<ModularSlotId, string>>;
  slotOverrides: Partial<Record<ModularSlotId, SlotMaterialOverride>>;
  savedPresets: AppearancePreset[];
  activePresetId?: string | null;
}

export interface ResolvedModularLayerVisuals {
  shoulderStyle: ShoulderVisualStyle;
  shoulderPrimary: string;
  shoulderSecondary: string;
  shoulderAccent: string;
  shoulderFinish: MaterialFinishType;
  waistStyle: WaistVisualStyle;
  waistPrimary: string;
  waistSecondary: string;
  waistAccent: string;
  waistFinish: MaterialFinishType;
  chestFinish: MaterialFinishType;
  armsFinish: MaterialFinishType;
  legsFinish: MaterialFinishType;
  headFinish: MaterialFinishType;
  backFinish: MaterialFinishType;
  weaponFinish: MaterialFinishType;
  auraStyle: CosmeticAuraStyle;
  auraPrimary: string;
  auraAccent: string;
  /** True if waist slot has its own modular item or custom dye override */
  hasCustomWaist: boolean;
  /** True if shoulder slot has an equipped modular shoulder piece */
  hasCustomShoulder: boolean;
  /** Active family piece counts across all equipped layered slots */
  activeFamilyCounts: Partial<Record<ArmorFamilyId, number>>;
}

function makeItem(
  base: Omit<
    ModularEquipmentItem,
    'category' | 'visualLayer' | 'attachmentPoint' | 'animationCompatible' | 'genderCompatibility'
  > & { genderCompatibility?: 'all' | Gender }
): ModularEquipmentItem {
  const slotSpec = MODULAR_SLOT_SPECS[base.slot];
  return {
    ...base,
    category: slotSpec.category,
    visualLayer: slotSpec.visualLayer,
    attachmentPoint: slotSpec.attachmentPoint,
    animationCompatible: true,
    genderCompatibility: base.genderCompatibility ?? 'all',
  };
}

/**
 * Complete Data-Driven Modular Catalog (8 Original Families × 10 Independent Slots = 70+ Mix-and-Match Pieces).
 */
export const MODULAR_EQUIPMENT_CATALOG: ModularEquipmentItem[] = [
  // ==================== 1. KEPALA (HEAD ARMOR / HEADGEAR) ====================
  makeItem({
    equipmentId: 'mod_head_shadow_hood',
    equipmentName: 'Tudung Pengintai Shadow Assassin',
    slot: 'kepala',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    headgearStyle: 'tudung_bayangan',
    description: 'Tudung kain gelap berlapis sutera penyusup dengan aksen benang perak.',
  }),
  makeItem({
    equipmentId: 'mod_head_wind_kasa',
    equipmentName: 'Caping Badai Wind Guardian',
    slot: 'kepala',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    headgearStyle: 'topi_ronin',
    description: 'Topi kasa ringan berbingkai pirus yang membelah angin saat berlari.',
  }),
  makeItem({
    equipmentId: 'mod_head_thunder_kabuto',
    equipmentName: 'Kabuto Kilat Thunder Ronin',
    slot: 'kepala',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    headgearStyle: 'helm_samurai',
    materialTierHint: 'iron',
    description: 'Helm baja biru gelap dengan jambul sabit emas tempaan tradisional.',
  }),
  makeItem({
    equipmentId: 'mod_head_crimson_anbu',
    equipmentName: 'Topeng Pemburu Crimson Hunter',
    slot: 'kepala',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'glossy',
    defaultColors: { primary: '#7F1D1D', secondary: '#F8FAFC', accent: '#F59E0B' },
    headgearStyle: 'topeng_anbu',
    description: 'Topeng porselen merah tua dengan ukiran taring pemburu monster.',
  }),
  makeItem({
    equipmentId: 'mod_head_forest_kasa',
    equipmentName: 'Topi Anyam Forest Stalker',
    slot: 'kepala',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'leather',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    headgearStyle: 'topi_ronin',
    description: 'Penutup kepala ringan bermotif daun rimba untuk penyamaran sempurna.',
  }),
  makeItem({
    equipmentId: 'mod_head_dragon_horns',
    equipmentName: 'Mahkota Tanduk Dragon Slayer',
    slot: 'kepala',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    headgearStyle: 'tanduk_oni',
    materialTierHint: 'beast_hide',
    description: 'Tanduk tempa dari sisik naga tua yang memancarkan aura intimidasi.',
  }),
  makeItem({
    equipmentId: 'mod_head_phantom_visor',
    equipmentName: 'Helm Visor Phantom Ninja',
    slot: 'kepala',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    headgearStyle: 'helm_tenno',
    materialTierHint: 'chakra_infused',
    description: 'Pelindung kepala bervisor chakra ungu yang menyala dalam gelap.',
  }),
  makeItem({
    equipmentId: 'mod_head_ancient_crown',
    equipmentName: 'Topi Agung Ancient Shinobi',
    slot: 'kepala',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    headgearStyle: 'topi_kage',
    materialTierHint: 'chakra_infused',
    description: 'Penutup kepala kehormatan klan kuno dengan tatahan emas murni.',
  }),

  // ==================== 2. WAJAH (MASKS & FACE ACCESSORIES) ====================
  makeItem({
    equipmentId: 'mod_face_shadow_mask',
    equipmentName: 'Masker Kain Shadow Assassin',
    slot: 'wajah',
    armorSetId: 'shadow_assassin',
    rarity: 'umum',
    materialType: 'fabric',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    faceAccessoryStyle: 'masker',
    description: 'Masker kain berlapis penutup wajah bawah khas shinobi bayangan.',
  }),
  makeItem({
    equipmentId: 'mod_face_thunder_menpo',
    equipmentName: 'Menpo Baja Thunder Ronin',
    slot: 'wajah',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    faceAccessoryStyle: 'menpo_besi',
    description: 'Pelindung rahang besi tempa bergaya samurai dengan paku keling emas.',
  }),
  makeItem({
    equipmentId: 'mod_face_crimson_scar',
    equipmentName: 'Luka Pemburu Crimson Hunter',
    slot: 'wajah',
    armorSetId: 'crimson_hunter',
    rarity: 'tak_umum',
    materialType: 'matte',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    faceAccessoryStyle: 'luka_mata',
    description: 'Goresan bekas pertempuran monster besar melintasi pelipis.',
  }),
  makeItem({
    equipmentId: 'mod_face_phantom_eyepatch',
    equipmentName: 'Penutup Mata Phantom Ninja',
    slot: 'wajah',
    armorSetId: 'phantom_ninja',
    rarity: 'langka',
    materialType: 'leather',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    faceAccessoryStyle: 'pelindung_mata',
    description: 'Penutup mata tersegel untuk menstabilkan chakra ilusi tingkat tinggi.',
  }),
  makeItem({
    equipmentId: 'mod_face_ancient_mark',
    equipmentName: 'Segel Klan Ancient Shinobi',
    slot: 'wajah',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'emissive',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    faceAccessoryStyle: 'tanda_klan',
    description: 'Rajahan segel garis keturunan kuno yang mempertegas tatapan mata.',
  }),
  makeItem({
    equipmentId: 'mod_face_forest_bandage',
    equipmentName: 'Perban Pengintai Forest Stalker',
    slot: 'wajah',
    armorSetId: 'forest_stalker',
    rarity: 'umum',
    materialType: 'fabric',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    faceAccessoryStyle: 'perban_hidung',
    description: 'Perban lapangan praktis untuk perjalanan berburu berhari-hari.',
  }),

  // ==================== 3. BAHU (INDEPENDENT SHOULDER ARMOR) ====================
  makeItem({
    equipmentId: 'mod_shoulder_shadow_plate',
    equipmentName: 'Pelat Bahu Shadow Assassin',
    slot: 'bahu',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#1E2436', secondary: '#312E81', accent: '#A78BFA' },
    shoulderStyle: 'pelat_shinobi',
    description: 'Pelat bahu ramping rendah gesekan yang tidak menghambat ayunan belati.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_wind_fins',
    equipmentName: 'Sirip Angin Wind Guardian',
    slot: 'bahu',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'glossy',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    shoulderStyle: 'sirip_angin',
    description: 'Pauldron bersirip aerodinamis berlapis pernis putih dan bilah pirus.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_thunder_sode',
    equipmentName: 'Sode Berlapis Thunder Ronin',
    slot: 'bahu',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    shoulderStyle: 'bahu_samurai',
    description: 'Susunan tiga lapis pelat bahu samurai dengan tali pengikat emas.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_crimson_fur',
    equipmentName: 'Mantel Bulu Crimson Hunter',
    slot: 'bahu',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'leather',
    defaultColors: { primary: '#7F1D1D', secondary: '#FEF3C7', accent: '#F59E0B' },
    shoulderStyle: 'mantel_bulu',
    description: 'Pelindung bahu berlapis kulit wyvern dan bulu lebat berikat rantai.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_forest_guard',
    equipmentName: 'Bahu Kulit Forest Stalker',
    slot: 'bahu',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'leather',
    defaultColors: { primary: '#14532D', secondary: '#573D28', accent: '#84CC16' },
    shoulderStyle: 'pelat_shinobi',
    description: 'Lapisan kulit lentur hijau tua dengan jahitan tulang ringan.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_dragon_fang',
    equipmentName: 'Tanduk Bahu Dragon Slayer',
    slot: 'bahu',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    shoulderStyle: 'tanduk_naga',
    description: 'Pauldron berduri taring naga obsidian yang menyala saat menghantam.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_phantom_sigil',
    equipmentName: 'Pelindung Kabut Phantom Ninja',
    slot: 'bahu',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    shoulderStyle: 'sirip_angin',
    description: 'Sayap bahu tipis berpendar energi ungu yang melayang mengikuti gerak.',
  }),
  makeItem({
    equipmentId: 'mod_shoulder_ancient_seal',
    equipmentName: 'Pauldron Pusaka Ancient Shinobi',
    slot: 'bahu',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    shoulderStyle: 'segel_kuno',
    description: 'Bahu berlapis emas berukir lambang klan kuno dengan rumbai sutra.',
  }),

  // ==================== 4. DADA (CHEST ARMOR & INNER CLOTHING) ====================
  makeItem({
    equipmentId: 'mod_chest_shadow_cloak',
    equipmentName: 'Mantel Gelap Shadow Assassin',
    slot: 'dada',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    armorStyle: 'jubah_anbu',
    description: 'Tunik berlapis pelindung dada ringkas untuk mobilitas tinggi.',
  }),
  makeItem({
    equipmentId: 'mod_chest_wind_haori',
    equipmentName: 'Haori Pirus Wind Guardian',
    slot: 'dada',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    armorStyle: 'jubah_kage',
    description: 'Haori sutra berlapis putih-pirus dengan pola ombak dan kerah tinggi.',
  }),
  makeItem({
    equipmentId: 'mod_chest_thunder_do',
    equipmentName: 'Zirah Dada Thunder Ronin',
    slot: 'dada',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    armorStyle: 'zirah_samurai',
    materialTierHint: 'iron',
    description: 'Pelat dada samurai baja biru dengan ukiran kilat keemasan.',
  }),
  makeItem({
    equipmentId: 'mod_chest_crimson_vest',
    equipmentName: 'Zirah Pemburu Crimson Hunter',
    slot: 'dada',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'leather',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    armorStyle: 'rompi_jounin',
    materialTierHint: 'beast_hide',
    description: 'Rompi tempur merah darah bertatahkan pelat kulit dan sabuk amunisi.',
  }),
  makeItem({
    equipmentId: 'mod_chest_forest_tunic',
    equipmentName: 'Tunik Rimba Forest Stalker',
    slot: 'dada',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'fabric',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    armorStyle: 'standar',
    description: 'Pakaian shinobi kanvas hijau tua yang tahan goresan semak dan cakar.',
  }),
  makeItem({
    equipmentId: 'mod_chest_dragon_cuirass',
    equipmentName: 'Cuirass Sisik Dragon Slayer',
    slot: 'dada',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    armorStyle: 'zirah_samurai',
    materialTierHint: 'beast_hide',
    description: 'Zirah dada berat dari sisik naga hitam dengan inti bara menyala.',
  }),
  makeItem({
    equipmentId: 'mod_chest_phantom_suit',
    equipmentName: 'Zirah Chakra Phantom Ninja',
    slot: 'dada',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    armorStyle: 'zirah_tenno',
    materialTierHint: 'chakra_infused',
    description: 'Zirah aerodinamis berkanal energi ungu dengan kontur ramping.',
  }),
  makeItem({
    equipmentId: 'mod_chest_ancient_haori',
    equipmentName: 'Jubah Agung Ancient Shinobi',
    slot: 'dada',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    armorStyle: 'jubah_kage',
    materialTierHint: 'chakra_infused',
    description: 'Jubah haori upacara perang kuno berlapis kain sutra dan emas.',
  }),

  // ==================== 5. LENGAN (ARMS & GLOVES) ====================
  makeItem({
    equipmentId: 'mod_arms_shadow_wrap',
    equipmentName: 'Balut Bayangan Shadow Assassin',
    slot: 'lengan',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    vambraceStyle: 'balut_kain',
    description: 'Sarung lengan hitam pekat dengan pelat pergelangan tipis.',
  }),
  makeItem({
    equipmentId: 'mod_arms_wind_bracer',
    equipmentName: 'Bracer Angin Wind Guardian',
    slot: 'lengan',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    vambraceStyle: 'bracer_kage',
    description: 'Pelindung lengan ringan dengan segel pirus pengarah aliran angin.',
  }),
  makeItem({
    equipmentId: 'mod_arms_thunder_kote',
    equipmentName: 'Kote Baja Thunder Ronin',
    slot: 'lengan',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    vambraceStyle: 'sarung_samurai',
    materialTierHint: 'iron',
    description: 'Kote berlapis baja biru tua dengan pengunci emas di punggung tangan.',
  }),
  makeItem({
    equipmentId: 'mod_arms_crimson_claws',
    equipmentName: 'Sarung Cakar Crimson Hunter',
    slot: 'lengan',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'leather',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    vambraceStyle: 'cakar_wyvern',
    materialTierHint: 'beast_hide',
    description: 'Vambrace kulit merah tua dilengkapi taring baja penangkis serangan.',
  }),
  makeItem({
    equipmentId: 'mod_arms_forest_vambrace',
    equipmentName: 'Vambrace Rimba Forest Stalker',
    slot: 'lengan',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'leather',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    vambraceStyle: 'pelat_shinobi',
    description: 'Pelindung lengan bawah kulit hijau dengan pelat pelindung siku.',
  }),
  makeItem({
    equipmentId: 'mod_arms_dragon_gauntlet',
    equipmentName: 'Gauntlet Sisik Dragon Slayer',
    slot: 'lengan',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    vambraceStyle: 'cakar_wyvern',
    materialTierHint: 'beast_hide',
    description: 'Sarung tangan tempur bersisik naga gelap dengan tepi membara.',
  }),
  makeItem({
    equipmentId: 'mod_arms_phantom_bracer',
    equipmentName: 'Vambrace Energi Phantom Ninja',
    slot: 'lengan',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    vambraceStyle: 'lengan_tenno',
    materialTierHint: 'chakra_infused',
    description: 'Pelindung lengan bercahaya dengan cincin kanal chakra ungu.',
  }),
  makeItem({
    equipmentId: 'mod_arms_ancient_bracer',
    equipmentName: 'Bracer Pusaka Ancient Shinobi',
    slot: 'lengan',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    vambraceStyle: 'bracer_kage',
    materialTierHint: 'chakra_infused',
    description: 'Pelindung lengan berlapis pernis hitam dan ukiran emas halus.',
  }),

  // ==================== 6. PINGGANG (INDEPENDENT WAIST, BELT & COATTAILS) ====================
  makeItem({
    equipmentId: 'mod_waist_shadow_split',
    equipmentName: 'Ekor Jubah Shadow Assassin',
    slot: 'pinggang',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    waistStyle: 'jubah_belah',
    description: 'Ekor jubah terbelah panjang ringan yang berkibar cepat saat menerjang.',
  }),
  makeItem({
    equipmentId: 'mod_waist_wind_obi',
    equipmentName: 'Obi Sutra Wind Guardian',
    slot: 'pinggang',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    waistStyle: 'obi_ekor',
    description: 'Ikat pinggang obi berlapis sutra putih dengan pita ekor berkibar.',
  }),
  makeItem({
    equipmentId: 'mod_waist_thunder_tasset',
    equipmentName: 'Tasset Petir Thunder Ronin',
    slot: 'pinggang',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    waistStyle: 'rumbai_petir',
    description: 'Pelat pinggang bersegmen dengan rumbai emas berkilau di sisi paha.',
  }),
  makeItem({
    equipmentId: 'mod_waist_crimson_belt',
    equipmentName: 'Sabuk Pemburu Crimson Hunter',
    slot: 'pinggang',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'leather',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    waistStyle: 'sabuk_pemburu',
    description: 'Sabuk kulit tebal lengkap dengan kantong kunai, gesper kuningan & jubah sisi.',
  }),
  makeItem({
    equipmentId: 'mod_waist_forest_sash',
    equipmentName: 'Sabuk Rimba Forest Stalker',
    slot: 'pinggang',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'leather',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    waistStyle: 'sabuk_pemburu',
    description: 'Sabuk lapangan praktis warna lumut dengan penutup paha berjahitan kulit.',
  }),
  makeItem({
    equipmentId: 'mod_waist_dragon_plates',
    equipmentName: 'Tasset Sisik Dragon Slayer',
    slot: 'pinggang',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    waistStyle: 'tasset_baja',
    description: 'Pelat pinggang baja hitam bertumpuk dengan lis bara merah-emas.',
  }),
  makeItem({
    equipmentId: 'mod_waist_phantom_tails',
    equipmentName: 'Rumbai Kabut Phantom Ninja',
    slot: 'pinggang',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    waistStyle: 'jubah_belah',
    description: 'Ekor kain ungu berpendar tipis yang memudar seperti kabut malam.',
  }),
  makeItem({
    equipmentId: 'mod_waist_ancient_obi',
    equipmentName: 'Obi Pusaka Ancient Shinobi',
    slot: 'pinggang',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    waistStyle: 'obi_ekor',
    description: 'Sabuk obi gading-hitam berbordir benang emas murni khas bangsawan shinobi.',
  }),

  // ==================== 7. KAKI (LEGS, SHIN GUARDS & BOOTS) ====================
  makeItem({
    equipmentId: 'mod_legs_shadow_boots',
    equipmentName: 'Sepatu Senyap Shadow Assassin',
    slot: 'kaki',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    greavesStyle: 'pelindung_betis',
    description: 'Pelindung betis tinggi anti-suara dengan sol fleksibel pemanjat dinding.',
  }),
  makeItem({
    equipmentId: 'mod_legs_wind_greaves',
    equipmentName: 'Greaves Angin Wind Guardian',
    slot: 'kaki',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    greavesStyle: 'sepatu_kage',
    description: 'Sepatu perang ringan pirus-putih untuk loncatan tinggi dan pendaratan halus.',
  }),
  makeItem({
    equipmentId: 'mod_legs_thunder_suneate',
    equipmentName: 'Suneate Baja Thunder Ronin',
    slot: 'kaki',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    greavesStyle: 'greaves_samurai',
    materialTierHint: 'iron',
    description: 'Pelindung tulang kering baja biru dengan pelat lutut berlapis emas.',
  }),
  makeItem({
    equipmentId: 'mod_legs_crimson_claws',
    equipmentName: 'Sepatu Cakar Crimson Hunter',
    slot: 'kaki',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'leather',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    greavesStyle: 'sepatu_cakar',
    materialTierHint: 'beast_hide',
    description: 'Sepatu pemburu kulit merah dengan cengkeraman cakar baja di ujung kaki.',
  }),
  makeItem({
    equipmentId: 'mod_legs_forest_sandals',
    equipmentName: 'Sandal Pengintai Forest Stalker',
    slot: 'kaki',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'leather',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    greavesStyle: 'sandal_shinobi',
    description: 'Sandal shinobi berlilit kulit hijau untuk pijakan mantap di akar hutan.',
  }),
  makeItem({
    equipmentId: 'mod_legs_dragon_greaves',
    equipmentName: 'Greaves Sisik Dragon Slayer',
    slot: 'kaki',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    greavesStyle: 'sepatu_cakar',
    materialTierHint: 'beast_hide',
    description: 'Zirah kaki sisik naga hitam dengan pelindung lutut bertaring emas.',
  }),
  makeItem({
    equipmentId: 'mod_legs_phantom_striders',
    equipmentName: 'Sepatu Energi Phantom Ninja',
    slot: 'kaki',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#4C1D95', accent: '#E879F9' },
    greavesStyle: 'kaki_tenno',
    materialTierHint: 'chakra_infused',
    description: 'Greaves ramping berkanal cahaya ungu untuk langkah bayangan secepat kilat.',
  }),
  makeItem({
    equipmentId: 'mod_legs_ancient_boots',
    equipmentName: 'Sepatu Agung Ancient Shinobi',
    slot: 'kaki',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    greavesStyle: 'sepatu_kage',
    materialTierHint: 'chakra_infused',
    description: 'Sepatu perang berlapis pernis hitam dan ornamen ukiran emas klasik.',
  }),

  // ==================== 8. PUNGGUNG (CAPE, SCARF, SCROLL, BACK WEAPON) ====================
  makeItem({
    equipmentId: 'mod_back_shadow_cloak',
    equipmentName: 'Jubah Malam Shadow Assassin',
    slot: 'punggung',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'matte',
    defaultColors: { primary: '#171C28', secondary: '#312E81', accent: '#A78BFA' },
    backStyle: 'jubah_angin',
    description: 'Jubah punggung gelap terbelah yang melambai dramatis ditiup angin.',
  }),
  makeItem({
    equipmentId: 'mod_back_wind_mantle',
    equipmentName: 'Mantel Badai Wind Guardian',
    slot: 'punggung',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    backStyle: 'jubah_angin',
    description: 'Jubah sutra biru-putih ringan dengan pinggiran emas tenunan.',
  }),
  makeItem({
    equipmentId: 'mod_back_thunder_ring',
    equipmentName: 'Cincin Guntur Thunder Ronin',
    slot: 'punggung',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E293B', secondary: '#1D4ED8', accent: '#FACC15' },
    backStyle: 'cincin_petir',
    description: 'Cincin gendang petir melayang di punggung dengan kilatan listrik emas.',
  }),
  makeItem({
    equipmentId: 'mod_back_crimson_blade',
    equipmentName: 'Pedang Punggung Crimson Hunter',
    slot: 'punggung',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    backStyle: 'pedang_punggung',
    description: 'Sarung pedang besar cadangan terikat miring di punggung pemburu.',
  }),
  makeItem({
    equipmentId: 'mod_back_forest_scroll',
    equipmentName: 'Gulungan Rimba Forest Stalker',
    slot: 'punggung',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'fabric',
    defaultColors: { primary: '#14532D', secondary: '#FEF3C7', accent: '#84CC16' },
    backStyle: 'gulungan',
    description: 'Gulungan jurus besar terikat erat di punggung lengkap dengan pita berkibar.',
  }),
  makeItem({
    equipmentId: 'mod_back_dragon_wings',
    equipmentName: 'Sayap Bara Dragon Slayer',
    slot: 'punggung',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'emissive',
    defaultColors: { primary: '#991B1B', secondary: '#1C1917', accent: '#FB923C' },
    backStyle: 'sayap_api',
    description: 'Sayap energi api naga yang mengembang megah di belakang bahu.',
  }),
  makeItem({
    equipmentId: 'mod_back_ancient_scroll',
    equipmentName: 'Gulungan Pusaka Ancient Shinobi',
    slot: 'punggung',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'glossy',
    defaultColors: { primary: '#27272A', secondary: '#F5F5F4', accent: '#D97706' },
    backStyle: 'gulungan',
    description: 'Gulungan kinjutsu berlapis pernis hitam dan tutup kuningan emas murni.',
  }),

  // ==================== 9. SENJATA (MAIN WEAPON TRANSMOG) ====================
  makeItem({
    equipmentId: 'mod_wpn_shadow_daggers',
    equipmentName: 'Belati Kembar Shadow Assassin',
    slot: 'senjata',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'metallic',
    defaultColors: { primary: '#1E2436', secondary: '#312E81', accent: '#A78BFA' },
    weaponStyle: 'belati_ganda',
    description: 'Sepasang belati tempa hitam-ungu untuk tebasan silang secepat bayangan.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_wind_fan',
    equipmentName: 'Kipas Badai Wind Guardian',
    slot: 'senjata',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'fabric',
    defaultColors: { primary: '#0F4C5C', secondary: '#E2E8F0', accent: '#38BDF8' },
    weaponStyle: 'kipas_raksasa',
    materialTierHint: 'chakra_infused',
    description: 'Kipas perang lipat raksasa berbilah baja pirus pemanggil topan.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_thunder_katana',
    equipmentName: 'Katana Guntur Thunder Ronin',
    slot: 'senjata',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E293B', secondary: '#38BDF8', accent: '#FACC15' },
    weaponStyle: 'pedang_petir',
    materialTierHint: 'chakra_infused',
    description: 'Katana tempa berlapis hamon biru petir dengan tsuba ukiran emas.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_crimson_scythe',
    equipmentName: 'Sabit Darah Crimson Hunter',
    slot: 'senjata',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'metallic',
    defaultColors: { primary: '#7F1D1D', secondary: '#292524', accent: '#F59E0B' },
    weaponStyle: 'sabit_gelap',
    materialTierHint: 'beast_hide',
    description: 'Sabit berbilah taring monster merah tua dengan jangkauan tebasan lebar.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_forest_kunai',
    equipmentName: 'Kunai Pemburu Forest Stalker',
    slot: 'senjata',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'metallic',
    defaultColors: { primary: '#14532D', secondary: '#3F2E21', accent: '#84CC16' },
    weaponStyle: 'kunai',
    description: 'Kunai tempa seimbang berlilit gagang kulit hijau lumut.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_dragon_spear',
    equipmentName: 'Tombak Taring Dragon Slayer',
    slot: 'senjata',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'metallic',
    defaultColors: { primary: '#1C1917', secondary: '#991B1B', accent: '#FB923C' },
    weaponStyle: 'tombak_naga',
    materialTierHint: 'beast_hide',
    description: 'Tombak panjang bertaring naga obsidian yang menembus zirah monster.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_phantom_blade',
    equipmentName: 'Pedang Arwah Phantom Ninja',
    slot: 'senjata',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#1E1B4B', secondary: '#C084FC', accent: '#E879F9' },
    weaponStyle: 'katana',
    materialTierHint: 'chakra_infused',
    description: 'Katana berbilah ungu menyala yang meninggalkan jejak kabut arwah.',
  }),
  makeItem({
    equipmentId: 'mod_wpn_ancient_flame',
    equipmentName: 'Pedang Surya Ancient Shinobi',
    slot: 'senjata',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'emissive',
    defaultColors: { primary: '#27272A', secondary: '#F59E0B', accent: '#FEF08A' },
    weaponStyle: 'pedang_api',
    materialTierHint: 'chakra_infused',
    description: 'Pedang pusaka kuno dengan bilah bara keemasan dan sarung emas.',
  }),

  // ==================== 10. AURA (COSMETIC AURAS) ====================
  makeItem({
    equipmentId: 'mod_aura_shadow',
    equipmentName: 'Kabut Bayangan Shadow Assassin',
    slot: 'aura',
    armorSetId: 'shadow_assassin',
    rarity: 'langka',
    materialType: 'emissive',
    defaultColors: { primary: '#312E81', secondary: '#171C28', accent: '#A78BFA' },
    auraStyle: 'bayangan',
    description: 'Aliran asap gelap dan serpihan ungu yang melingkari siluet tubuh.',
  }),
  makeItem({
    equipmentId: 'mod_aura_wind',
    equipmentName: 'Pusaran Angin Wind Guardian',
    slot: 'aura',
    armorSetId: 'wind_guardian',
    rarity: 'langka',
    materialType: 'emissive',
    defaultColors: { primary: '#0EA5E9', secondary: '#E0F2FE', accent: '#38BDF8' },
    auraStyle: 'angin_halus',
    description: 'Garis angin melingkar lembut yang menari di sekitar bahu dan kaki.',
  }),
  makeItem({
    equipmentId: 'mod_aura_thunder',
    equipmentName: 'Percikan Kilat Thunder Ronin',
    slot: 'aura',
    armorSetId: 'thunder_ronin',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#2563EB', secondary: '#FACC15', accent: '#FEF08A' },
    auraStyle: 'kilat_ronin',
    description: 'Sengatan listrik emas-biru yang memercik tajam di sekitar tubuh.',
  }),
  makeItem({
    equipmentId: 'mod_aura_crimson',
    equipmentName: 'Bara Pemburu Crimson Hunter',
    slot: 'aura',
    armorSetId: 'crimson_hunter',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#DC2626', secondary: '#7F1D1D', accent: '#F59E0B' },
    auraStyle: 'bara_merah',
    description: 'Pijar api merah-oranye menyala lembut di belakang kaki dan bahu.',
  }),
  makeItem({
    equipmentId: 'mod_aura_forest',
    equipmentName: 'Kelopak Rimba Forest Stalker',
    slot: 'aura',
    armorSetId: 'forest_stalker',
    rarity: 'tak_umum',
    materialType: 'emissive',
    defaultColors: { primary: '#16A34A', secondary: '#14532D', accent: '#A3E635' },
    auraStyle: 'daun_rimba',
    description: 'Daun-daun rimba bercahaya lembut yang berputar tertiup angin.',
  }),
  makeItem({
    equipmentId: 'mod_aura_dragon',
    equipmentName: 'Amarah Naga Dragon Slayer',
    slot: 'aura',
    armorSetId: 'dragon_slayer',
    rarity: 'legendaris',
    materialType: 'emissive',
    defaultColors: { primary: '#EA580C', secondary: '#991B1B', accent: '#FDE047' },
    auraStyle: 'api_naga',
    description: 'Lidah api naga emas-merah yang membumbung gagah di belakang tubuh.',
  }),
  makeItem({
    equipmentId: 'mod_aura_phantom',
    equipmentName: 'Cincin Arwah Phantom Ninja',
    slot: 'aura',
    armorSetId: 'phantom_ninja',
    rarity: 'epik',
    materialType: 'emissive',
    defaultColors: { primary: '#9333EA', secondary: '#4C1D95', accent: '#F0ABFC' },
    auraStyle: 'kabut_hantu',
    description: 'Pendar arwah magenta dan bola cahaya chakra mengorbit tenang.',
  }),
  makeItem({
    equipmentId: 'mod_aura_ancient',
    equipmentName: 'Lingkaran Segel Ancient Shinobi',
    slot: 'aura',
    armorSetId: 'ancient_shinobi',
    rarity: 'legendaris',
    materialType: 'emissive',
    defaultColors: { primary: '#D97706', secondary: '#78350F', accent: '#FEF08A' },
    auraStyle: 'segel_kuno',
    description: 'Lingkaran segel emas kuno berotasi lembut di belakang punggung.',
  }),
];

export const MODULAR_ITEM_BY_ID: Record<string, ModularEquipmentItem> = Object.fromEntries(
  MODULAR_EQUIPMENT_CATALOG.map((item) => [item.equipmentId, item])
);

export const MODULAR_DYE_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Obsidian', hex: '#171C28' },
  { name: 'Baja Biru', hex: '#1E293B' },
  { name: 'Gading Kertas', hex: '#F5F4EF' },
  { name: 'Merah Tua', hex: '#7F1D1D' },
  { name: 'Vermilion', hex: '#DC2626' },
  { name: 'Emas Tempa', hex: '#D97706' },
  { name: 'Kuning Kilat', hex: '#FACC15' },
  { name: 'Hijau Rimba', hex: '#14532D' },
  { name: 'Giok Pirus', hex: '#0F4C5C' },
  { name: 'Biru Langit', hex: '#0284C7' },
  { name: 'Indigo Malam', hex: '#312E81' },
  { name: 'Ungu Arwah', hex: '#7E22CE' },
  { name: 'Sakura', hex: '#BE185D' },
  { name: 'Kulit Cokelat', hex: '#573D28' },
];

export function createEmptyModularLoadout(): ModularLoadoutState {
  return {
    enabled: true,
    layeredSlots: {},
    slotOverrides: {},
    savedPresets: [],
    activePresetId: null,
  };
}

export function normalizeModularLoadout(
  raw?: Partial<ModularLoadoutState> | null
): ModularLoadoutState {
  if (!raw) return createEmptyModularLoadout();
  return {
    enabled: raw.enabled ?? true,
    layeredSlots: { ...(raw.layeredSlots ?? {}) },
    slotOverrides: { ...(raw.slotOverrides ?? {}) },
    savedPresets: Array.isArray(raw.savedPresets) ? raw.savedPresets : [],
    activePresetId: raw.activePresetId ?? null,
  };
}

export function getItemsForModularSlot(slot: ModularSlotId): ModularEquipmentItem[] {
  return MODULAR_EQUIPMENT_CATALOG.filter((item) => item.slot === slot);
}

/**
 * Equips all available modular pieces from a single Armor Family set at once.
 */
export function applyFamilySetToLoadout(
  current: ModularLoadoutState,
  familyId: ArmorFamilyId
): ModularLoadoutState {
  const nextSlots: Partial<Record<ModularSlotId, string>> = { ...current.layeredSlots };
  const nextOverrides: Partial<Record<ModularSlotId, SlotMaterialOverride>> = {
    ...current.slotOverrides,
  };
  for (const item of MODULAR_EQUIPMENT_CATALOG) {
    if (item.armorSetId === familyId) {
      nextSlots[item.slot] = item.equipmentId;
      // Clear stale manual dye overrides so the chosen family's signature palette shines cleanly
      delete nextOverrides[item.slot];
    }
  }
  return {
    ...current,
    enabled: true,
    layeredSlots: nextSlots,
    slotOverrides: nextOverrides,
    activePresetId: null,
  };
}

/**
 * Generates an intentional Monster Hunter-style cross-family mix-and-match loadout.
 */
export function generateRandomMixMatchLoadout(
  current: ModularLoadoutState
): ModularLoadoutState {
  const nextSlots: Partial<Record<ModularSlotId, string>> = {};
  for (const slot of MODULAR_SLOT_ORDER) {
    const candidates = getItemsForModularSlot(slot);
    if (candidates.length === 0) continue;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    nextSlots[slot] = pick.equipmentId;
  }
  return {
    ...current,
    enabled: true,
    layeredSlots: nextSlots,
    slotOverrides: {},
    activePresetId: null,
  };
}

export function createAppearancePreset(
  name: string,
  appearance: AppearanceConfig,
  loadout: ModularLoadoutState
): AppearancePreset {
  return {
    presetId: `preset_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    createdAt: Date.now(),
    appearance: { ...appearance },
    layeredSlots: { ...loadout.layeredSlots },
    slotOverrides: JSON.parse(JSON.stringify(loadout.slotOverrides ?? {})),
  };
}

/**
 * Computes active armor family piece counts across equipped modular layered slots.
 */
export function computeActiveModularFamilyCounts(
  loadout?: ModularLoadoutState | null
): Partial<Record<ArmorFamilyId, number>> {
  const counts: Partial<Record<ArmorFamilyId, number>> = {};
  if (!loadout?.enabled) return counts;
  for (const slot of MODULAR_SLOT_ORDER) {
    const id = loadout.layeredSlots[slot];
    if (!id) continue;
    const item = MODULAR_ITEM_BY_ID[id];
    if (!item) continue;
    counts[item.armorSetId] = (counts[item.armorSetId] ?? 0) + 1;
  }
  return counts;
}

/**
 * Resolves the bone-ready, per-slot isolated modular layer visuals from a player's
 * ModularLoadoutState, ensuring changing colors/finishes on one slot never bleeds into another.
 */
export function resolveModularLayerVisuals(
  loadout: ModularLoadoutState | undefined,
  fallbackBodyPrimary: string,
  fallbackBodyAccent: string
): ResolvedModularLayerVisuals {
  const norm = normalizeModularLoadout(loadout);
  const active = norm.enabled;

  const getItem = (slot: ModularSlotId): ModularEquipmentItem | undefined => {
    if (!active) return undefined;
    const id = norm.layeredSlots[slot];
    return id ? MODULAR_ITEM_BY_ID[id] : undefined;
  };
  const getOvr = (slot: ModularSlotId): SlotMaterialOverride | undefined =>
    active ? norm.slotOverrides[slot] : undefined;

  const headItem = getItem('kepala');
  const shoulderItem = getItem('bahu');
  const chestItem = getItem('dada');
  const armsItem = getItem('lengan');
  const waistItem = getItem('pinggang');
  const legsItem = getItem('kaki');
  const backItem = getItem('punggung');
  const weaponItem = getItem('senjata');
  const auraItem = getItem('aura');

  const headOvr = getOvr('kepala');
  const shoulderOvr = getOvr('bahu');
  const chestOvr = getOvr('dada');
  const armsOvr = getOvr('lengan');
  const waistOvr = getOvr('pinggang');
  const legsOvr = getOvr('kaki');
  const backOvr = getOvr('punggung');
  const weaponOvr = getOvr('senjata');
  const auraOvr = getOvr('aura');

  const hasCustomShoulder = Boolean(shoulderItem && shoulderItem.shoulderStyle !== 'tidak_ada');
  const hasCustomWaist = Boolean(
    waistItem ||
      waistOvr?.primaryColor ||
      waistOvr?.secondaryColor ||
      waistOvr?.accentColor ||
      waistOvr?.finish
  );

  return {
    shoulderStyle: shoulderItem?.shoulderStyle ?? 'tidak_ada',
    shoulderPrimary:
      shoulderOvr?.primaryColor ?? shoulderItem?.defaultColors.primary ?? fallbackBodyPrimary,
    shoulderSecondary:
      shoulderOvr?.secondaryColor ?? shoulderItem?.defaultColors.secondary ?? '#1E293B',
    shoulderAccent:
      shoulderOvr?.accentColor ?? shoulderItem?.defaultColors.accent ?? fallbackBodyAccent,
    shoulderFinish: shoulderOvr?.finish ?? shoulderItem?.materialType ?? 'metallic',

    waistStyle: waistItem?.waistStyle ?? 'standar',
    waistPrimary:
      waistOvr?.primaryColor ?? waistItem?.defaultColors.primary ?? fallbackBodyPrimary,
    waistSecondary:
      waistOvr?.secondaryColor ?? waistItem?.defaultColors.secondary ?? fallbackBodyAccent,
    waistAccent:
      waistOvr?.accentColor ?? waistItem?.defaultColors.accent ?? fallbackBodyAccent,
    waistFinish: waistOvr?.finish ?? waistItem?.materialType ?? 'fabric',

    chestFinish: chestOvr?.finish ?? chestItem?.materialType ?? 'fabric',
    armsFinish: armsOvr?.finish ?? armsItem?.materialType ?? 'metallic',
    legsFinish: legsOvr?.finish ?? legsItem?.materialType ?? 'leather',
    headFinish: headOvr?.finish ?? headItem?.materialType ?? 'metallic',
    backFinish: backOvr?.finish ?? backItem?.materialType ?? 'fabric',
    weaponFinish: weaponOvr?.finish ?? weaponItem?.materialType ?? 'metallic',

    auraStyle: auraItem?.auraStyle ?? 'tidak_ada',
    auraPrimary: auraOvr?.primaryColor ?? auraItem?.defaultColors.primary ?? '#38BDF8',
    auraAccent: auraOvr?.accentColor ?? auraItem?.defaultColors.accent ?? '#FDE047',

    hasCustomWaist,
    hasCustomShoulder,
    activeFamilyCounts: computeActiveModularFamilyCounts(norm),
  };
}
