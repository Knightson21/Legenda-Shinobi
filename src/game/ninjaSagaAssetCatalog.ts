import type { Gender, LootRarity } from './types';

/**
 * ============================================================================
 * NINJA SAGA ORIGINAL SPRITE SHEET ASSET CATALOG
 * ============================================================================
 * Referencing the exact uploaded Ninja Saga original sprite sheets directly:
 * - 18 complete modular costume sets (15–16 articulated PNG parts each)
 * - Original Male (face_01_0) & Female (face_01_1) 3/4 cel-shaded faces
 * - 44 curated iconic hairstyles & masks across 5 hair sheets
 * - 14 animated 6-frame headgears from the animated headgear sheet
 */

export const NINJA_SAGA_SHEET_URLS = {
  costumePreview: '/assets/aistudio/dd99f857-887b-47e0-919c-6a0014cc18e6_062fbb31.png',
  parts1: '/assets/aistudio/7de28d36-ef4b-4891-954d-5931aff6c6b9_fe24cfdd.png',
  parts2: '/assets/aistudio/b1f28fd4-f62a-4f6b-9e40-2fd0a36a4bca_39c9f4e2.png',
  hair1: '/assets/aistudio/2ae7e506-e890-4edd-a9e9-db2991167033_664ae073.png',
  hair2: '/assets/aistudio/d148b3ef-ef59-42ba-8b7d-75b53e443ea2_645430d9.png',
  hair3: '/assets/aistudio/5c2e3133-3474-41eb-b985-778ed5936fb8_84d16e06.png',
  hair4: '/assets/aistudio/27a980f3-1acd-43c9-b326-f807c7fc4e08_3ad00411.png',
  hair5: '/assets/aistudio/121c372c-745c-4a88-8f51-f7a637cb8252_e24eee99.png',
  animHead: '/assets/aistudio/fcd47cce-447c-4bdb-95c8-cd896b54eb8e_605f7722.png',
  faces: '/assets/aistudio/e38f678a-0363-4c6d-8a3a-a8878d7a8f33_b60e5f64.png',
} as const;

export type NinjaSagaSheetKey = keyof typeof NINJA_SAGA_SHEET_URLS;

/** Exact 16-column modular part grid inside parts1 & parts2 (1626x1014) */
export type NinjaSagaBodyPartKey =
  | 'upperBody'
  | 'lowerBody'
  | 'skirt'
  | 'leftUpperArm'
  | 'leftLowerArm'
  | 'leftHand'
  | 'rightUpperArm'
  | 'rightLowerArm'
  | 'rightHand'
  | 'leftUpperLeg'
  | 'leftLowerLeg'
  | 'leftShoe'
  | 'rightUpperLeg'
  | 'rightLowerLeg'
  | 'rightShoe'
  | 'back';

export const NINJA_SAGA_PART_COLUMNS: Record<NinjaSagaBodyPartKey, number> = {
  upperBody: 0,
  lowerBody: 1,
  skirt: 2,
  leftUpperArm: 3,
  leftLowerArm: 4,
  leftHand: 5,
  rightUpperArm: 6,
  rightLowerArm: 7,
  rightHand: 8,
  leftUpperLeg: 9,
  leftLowerLeg: 10,
  leftShoe: 11,
  rightUpperLeg: 12,
  rightLowerLeg: 13,
  rightShoe: 14,
  back: 15,
};

export const NINJA_SAGA_PARTS_GRID = {
  headerHeight: 24,
  labelMarginLeft: 88,
  colWidth: 96,
  rowHeight: 110,
} as const;

export const NINJA_SAGA_PREVIEW_GRID = {
  cellWidth: 190,
  cellHeight: 250,
  padX: 6,
  padTop: 10,
  cropWidth: 178,
  cropHeight: 206,
} as const;

export const NINJA_SAGA_HAIR_GRID = {
  cellWidth: 116,
  cellHeight: 128,
  cropHeight: 111, // excludes bottom label text (e.g. "01_0")
} as const;

export const NINJA_SAGA_ANIM_HEAD_GRID = {
  labelMarginLeft: 70,
  frameWidth: 120,
  rowHeight: 130,
  frameCount: 6,
} as const;

export type NinjaSagaCostumeId =
  | 'set_01_0'
  | 'set_01_1'
  | 'set_02_0'
  | 'set_03_0'
  | 'set_04_0'
  | 'set_05_0'
  | 'set_06_0'
  | 'set_07_0'
  | 'set_08_0'
  | 'set_09_0'
  | 'set_1000_0'
  | 'set_1100_0'
  | 'set_1150_0'
  | 'set_1180_0'
  | 'set_1190_0'
  | 'set_1201_0'
  | 'set_1301_0'
  | 'set_1401_0';

export interface NinjaSagaCostumeDef {
  id: NinjaSagaCostumeId;
  code: string;
  name: string;
  theme: string;
  recommendedGender: Gender | 'unisex';
  rarity: LootRarity;
  partsSheet: 'parts1' | 'parts2';
  partsRow: number;
  previewCol: number;
  previewRow: number;
  hasBackScroll: boolean;
  /** True for coats/long-hakama sets where lowerBody drapes over thighs cleanly */
  isLongCoatLower?: boolean;
}

export const NINJA_SAGA_COSTUMES: NinjaSagaCostumeDef[] = [
  {
    id: 'set_01_0',
    code: 'Set 01',
    name: 'Seragam Genin Klasik',
    theme: 'Tunik hijau pucat, lengan gelap & gulungan punggung',
    recommendedGender: 'pria',
    rarity: 'umum',
    partsSheet: 'parts1',
    partsRow: 0,
    previewCol: 0,
    previewRow: 0,
    hasBackScroll: true,
  },
  {
    id: 'set_01_1',
    code: 'Set 01-F',
    name: 'Seragam Kunoichi Klasik',
    theme: 'Tunik biru malam, syal krem & gulungan punggung',
    recommendedGender: 'wanita',
    rarity: 'umum',
    partsSheet: 'parts1',
    partsRow: 1,
    previewCol: 1,
    previewRow: 0,
    hasBackScroll: true,
  },
  {
    id: 'set_02_0',
    code: 'Set 02',
    name: 'Jaket Penjelajah Petir',
    theme: 'Rompi biru-merah, syal kuning & pelindung siku',
    recommendedGender: 'unisex',
    rarity: 'umum',
    partsSheet: 'parts1',
    partsRow: 2,
    previewCol: 2,
    previewRow: 0,
    hasBackScroll: false,
  },
  {
    id: 'set_03_0',
    code: 'Set 03',
    name: 'Zirah Pelat Baja',
    theme: 'Pelindung dada besi berlapis & pelat lengan biru',
    recommendedGender: 'unisex',
    rarity: 'tak_umum',
    partsSheet: 'parts1',
    partsRow: 3,
    previewCol: 3,
    previewRow: 0,
    hasBackScroll: false,
  },
  {
    id: 'set_04_0',
    code: 'Set 04',
    name: 'Jaket Rimba Ungu',
    theme: 'Jaket taktis ungu-hijau lumut & tas paha',
    recommendedGender: 'unisex',
    rarity: 'tak_umum',
    partsSheet: 'parts1',
    partsRow: 4,
    previewCol: 4,
    previewRow: 0,
    hasBackScroll: false,
  },
  {
    id: 'set_05_0',
    code: 'Set 05',
    name: 'Jubah Kerah Besi',
    theme: 'Tunik biru kabut, mantel bahu pelat & gulungan',
    recommendedGender: 'unisex',
    rarity: 'tak_umum',
    partsSheet: 'parts1',
    partsRow: 5,
    previewCol: 5,
    previewRow: 0,
    hasBackScroll: true,
  },
  {
    id: 'set_06_0',
    code: 'Set 06',
    name: 'Tunik Pengembara Hijau',
    theme: 'Atasan hijau daun, syal ungu & celana cokelat',
    recommendedGender: 'unisex',
    rarity: 'umum',
    partsSheet: 'parts1',
    partsRow: 6,
    previewCol: 0,
    previewRow: 1,
    hasBackScroll: true,
  },
  {
    id: 'set_07_0',
    code: 'Set 07',
    name: 'Baju Harimau Gurun',
    theme: 'Corak harimau merah, syal putih & perban kaki',
    recommendedGender: 'unisex',
    rarity: 'langka',
    partsSheet: 'parts1',
    partsRow: 7,
    previewCol: 1,
    previewRow: 1,
    hasBackScroll: true,
  },
  {
    id: 'set_08_0',
    code: 'Set 08',
    name: 'Jubah Kancing Gading',
    theme: 'Tunik bela diri putih tulang & celana gelap',
    recommendedGender: 'unisex',
    rarity: 'tak_umum',
    partsSheet: 'parts1',
    partsRow: 8,
    previewCol: 2,
    previewRow: 1,
    hasBackScroll: false,
  },
  {
    id: 'set_09_0',
    code: 'Set 09',
    name: 'Rompi Tanpa Lengan',
    theme: 'Kaos biru corak angin, sabuk ungu & gulungan',
    recommendedGender: 'unisex',
    rarity: 'tak_umum',
    partsSheet: 'parts2',
    partsRow: 0,
    previewCol: 3,
    previewRow: 1,
    hasBackScroll: true,
  },
  {
    id: 'set_1000_0',
    code: 'Set 1000',
    name: 'Mantel Elit Tengkorak',
    theme: 'Mantel putih-biru, selempang merah & perisai bahu',
    recommendedGender: 'unisex',
    rarity: 'epik',
    partsSheet: 'parts2',
    partsRow: 1,
    previewCol: 4,
    previewRow: 1,
    hasBackScroll: true,
    isLongCoatLower: true,
  },
  {
    id: 'set_1100_0',
    code: 'Set 1100',
    name: 'Zirah Ksatria Laba-Laba',
    theme: 'Pelat baja putih-indigo dengan perisai bahu laba-laba',
    recommendedGender: 'unisex',
    rarity: 'legendaris',
    partsSheet: 'parts2',
    partsRow: 2,
    previewCol: 5,
    previewRow: 1,
    hasBackScroll: true,
    isLongCoatLower: true,
  },
  {
    id: 'set_1150_0',
    code: 'Set 1150',
    name: 'Zirah Pendekar Api',
    theme: 'Bahu bulu perang, cermin dada & ornamen bara emas',
    recommendedGender: 'unisex',
    rarity: 'legendaris',
    partsSheet: 'parts2',
    partsRow: 3,
    previewCol: 0,
    previewRow: 2,
    hasBackScroll: true,
  },
  {
    id: 'set_1180_0',
    code: 'Set 1180',
    name: 'Jubah Shinobi Gelap',
    theme: 'Kimono penyusup cokelat tua & ikat pinggang kulit',
    recommendedGender: 'unisex',
    rarity: 'langka',
    partsSheet: 'parts2',
    partsRow: 4,
    previewCol: 1,
    previewRow: 2,
    hasBackScroll: true,
  },
  {
    id: 'set_1190_0',
    code: 'Set 1190',
    name: 'Jaket Kage Oranye',
    theme: 'Jaket ikonik oranye menyala berkerah tinggi & sepatu bot',
    recommendedGender: 'unisex',
    rarity: 'epik',
    partsSheet: 'parts2',
    partsRow: 5,
    previewCol: 2,
    previewRow: 2,
    hasBackScroll: true,
  },
  {
    id: 'set_1201_0',
    code: 'Set 1201',
    name: 'Kimono Sakura Bangsawan',
    theme: 'Haori magenta motif awan & hakama lipit hitam',
    recommendedGender: 'unisex',
    rarity: 'epik',
    partsSheet: 'parts2',
    partsRow: 6,
    previewCol: 3,
    previewRow: 2,
    hasBackScroll: true,
    isLongCoatLower: true,
  },
  {
    id: 'set_1301_0',
    code: 'Set 1301',
    name: 'Zirah Merah Bara',
    theme: 'Rompi merah menyala berpinggiran emas & tali pinggang',
    recommendedGender: 'unisex',
    rarity: 'legendaris',
    partsSheet: 'parts2',
    partsRow: 7,
    previewCol: 4,
    previewRow: 2,
    hasBackScroll: true,
  },
  {
    id: 'set_1401_0',
    code: 'Set 1401',
    name: 'Zirah ANBU Bayangan',
    theme: 'Zirah hitam pekat, perisai bahu sian & mantel belah',
    recommendedGender: 'unisex',
    rarity: 'legendaris',
    partsSheet: 'parts2',
    partsRow: 8,
    previewCol: 5,
    previewRow: 2,
    hasBackScroll: false,
    isLongCoatLower: true,
  },
];

export const NINJA_SAGA_COSTUME_BY_ID: Record<NinjaSagaCostumeId, NinjaSagaCostumeDef> =
  Object.fromEntries(NINJA_SAGA_COSTUMES.map((c) => [c.id, c])) as Record<
    NinjaSagaCostumeId,
    NinjaSagaCostumeDef
  >;

export type NinjaSagaHairCategory = 'klasik' | 'kunoichi' | 'topeng' | 'animasi';
export type NinjaSagaFaceOverlayMode = 'full' | 'eyes_only' | 'none';

export interface NinjaSagaHairDef {
  id: string;
  name: string;
  category: NinjaSagaHairCategory;
  recommendedGender: Gender | 'unisex';
  /** Controls how original Ninja Saga facial features overlay on top of the hair cell */
  faceOverlayMode: NinjaSagaFaceOverlayMode;
  /** Static hair cell coordinates on hair1..hair5 */
  staticSheet?: 'hair1' | 'hair2' | 'hair3' | 'hair4' | 'hair5';
  col?: number;
  row?: number;
  /** Animated 6-frame row index on animHead sheet */
  animatedRow?: number;
  /** Playback rate in FPS for 6-frame animated headgears */
  animFps?: number;
  /** Optional scale nudge for oversized hats/helmets/auras */
  scaleBoost?: number;
  /** Optional vertical nudge in rig px (negative = higher) */
  offsetY?: number;
}

/**
 * Curated iconic Ninja Saga hairstyles, masks, hats, and ALL 14 animated 6-frame headgears.
 * Every (sheet, col, row) coordinate maps directly to the 10-column x 6-row grid (116x128/cell)
 * of the uploaded reference sheets.
 */
export const NINJA_SAGA_HAIRS: NinjaSagaHairDef[] = [
  // === RAMBUT KLASIK PRIA & IKONIK ===
  { id: '01_0', name: 'Runcing Shinobi Hitam', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 0, row: 0 },
  { id: '03_0', name: 'Potongan Mangkok Semangat', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 3, row: 0 },
  { id: '04_0', name: 'Gondrong Ikat Biru', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 5, row: 0 },
  { id: '05_0', name: 'Spiky Hijau Muda', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 7, row: 0 },
  { id: '06_0', name: 'Acak Pendek Hitam', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 9, row: 0 },
  { id: '07_0', name: 'Belah Rapi Hitam', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 1, row: 1 },
  { id: '10_0', name: 'Mohawk Cokelat', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 7, row: 1 },
  { id: '11_0', name: 'Panjang Bandana Biru', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 8, row: 1 },
  { id: '12_0', name: 'Poni Gondrong Cokelat', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 0, row: 2 },
  { id: '13_0', name: 'Kuncir Tinggi Strategis', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 2, row: 2 },
  { id: '14_0', name: 'Jambul Tinggi Cokelat', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 4, row: 2 },
  { id: '17_0', name: 'Runcing Merah Crimson', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 0, row: 3 },
  { id: '18_0', name: 'Sapu Atas Pirang', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 2, row: 3 },
  { id: '19_0', name: 'Singa Merah Tembaga', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 4, row: 3 },
  { id: '139_0', name: 'Liar Cokelat Elit', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 8, row: 3 },
  { id: '151_0', name: 'Spiky Toska Ikat Putih', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair1', col: 0, row: 5 },
  { id: '179_0', name: 'Kilat Kuning Pelindung', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair2', col: 4, row: 1 },
  { id: '228_0', name: 'Perak Taring Pelindung', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair3', col: 2, row: 0 },
  { id: '298_0', name: 'Runcing Hitam Bayangan', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair4', col: 6, row: 0 },
  { id: '312_0', name: 'Runcing Emas Ikat Dahi', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'full', staticSheet: 'hair4', col: 9, row: 1 },
  { id: '339_0', name: 'Perak Kacamata Taktis', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'none', staticSheet: 'hair4', col: 0, row: 4 },
  { id: '344_0', name: 'Petapa Emas Ikat Merah', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'none', staticSheet: 'hair4', col: 5, row: 4 },
  { id: '347_0', name: 'Petapa Putih Pelat Besi', category: 'klasik', recommendedGender: 'pria', faceOverlayMode: 'none', staticSheet: 'hair4', col: 8, row: 4 },

  // === RAMBUT KUNOICHI WANITA ===
  { id: '01_1', name: 'Panjang Merah Bando', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 1, row: 0 },
  { id: '02_1', name: 'Hime Cut Hitam Lurus', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 2, row: 0 },
  { id: '03_1', name: 'Poni Rata Panjang', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 4, row: 0 },
  { id: '04_1', name: 'Gelombang Biru Samudra', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 6, row: 0 },
  { id: '05_1', name: 'Kuncir Tinggi Toska', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 8, row: 0 },
  { id: '06_1', name: 'Sanggul Kembar Ungu', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 0, row: 1 },
  { id: '08_1', name: 'Kuncir Panjang Violet', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 4, row: 1 },
  { id: '11_1', name: 'Kuncir Putih Salju', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 9, row: 1 },
  { id: '13_1', name: 'Bob Cokelat Lincah', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 3, row: 2 },
  { id: '14_1', name: 'Kuncir Kuda Merah', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 5, row: 2 },
  { id: '16_1', name: 'Panjang Crimson Emas', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 9, row: 2 },
  { id: '17_1', name: 'Kuncir Kembar Pita', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair1', col: 1, row: 3 },
  { id: '178_0', name: 'Merah Pelindung Dahi', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair2', col: 3, row: 1 },
  { id: '227_0', name: 'Kuncir Pirang Pelindung', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair3', col: 1, row: 0 },
  { id: '333_0', name: 'Bob Sakura Ikat Dahi', category: 'kunoichi', recommendedGender: 'wanita', faceOverlayMode: 'full', staticSheet: 'hair4', col: 5, row: 3 },

  // === TOPENG, HELM & PENYUSUP ===
  { id: '150_0', name: 'Masker Biru Penyusup', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'eyes_only', staticSheet: 'hair1', col: 9, row: 4 },
  { id: '166_0', name: 'Topeng ANBU Biru', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair2', col: 5, row: 0 },
  { id: '168_0', name: 'Kacamata & Masker Perak', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'eyes_only', staticSheet: 'hair2', col: 7, row: 0 },
  { id: '187_0', name: 'Tudung Merah Gelap', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'full', staticSheet: 'hair2', col: 2, row: 2 },
  { id: '243_0', name: 'Topeng Rubah Hitam', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair3', col: 2, row: 1 },
  { id: '283_0', name: 'Topeng Kitsune Merah', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair3', col: 1, row: 5 },
  { id: '294_0', name: 'Topi Kasa Zen Ronin', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair4', col: 2, row: 0, scaleBoost: 1.12, offsetY: -4 },
  { id: '318_0', name: 'Helm Cyber Shinobi', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair4', col: 5, row: 2 },
  { id: '319_0', name: 'Helm Baja Perak', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair4', col: 6, row: 2 },
  { id: '320_0', name: 'Tudung Bayangan Elit', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair4', col: 7, row: 2 },
  { id: '326_0', name: 'Helm Kabuto Samurai', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'full', staticSheet: 'hair4', col: 0, row: 3, scaleBoost: 1.08, offsetY: -2 },
  { id: '346_0', name: 'Topeng Rubah Putih ANBU', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair4', col: 7, row: 4 },
  { id: '375_0', name: 'Kabuto Shogun Hitam', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair5', col: 0, row: 1, scaleBoost: 1.12, offsetY: -3 },
  { id: '377_0', name: 'Topeng Tengu Merah', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'none', staticSheet: 'hair5', col: 2, row: 1 },
  { id: '392_0', name: 'Spiky Hitam Masker', category: 'topeng', recommendedGender: 'unisex', faceOverlayMode: 'eyes_only', staticSheet: 'hair5', col: 1, row: 2 },

  // === 14 HEADGEAR ANIMASI 6-FRAME ===
  { id: '171_0', name: 'Aura Api Emas (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 0, animFps: 10, scaleBoost: 1.28, offsetY: -3 },
  { id: '293_0', name: 'Topi Kasa Tirai Emas (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 1, animFps: 8, scaleBoost: 1.28, offsetY: -4 },
  { id: '301_0', name: 'Visor Merah Emas (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 2, animFps: 8, scaleBoost: 1.15, offsetY: -1 },
  { id: '302_0', name: 'Topi Kasa Bayangan (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 3, animFps: 8, scaleBoost: 1.28, offsetY: -4 },
  { id: '309_0', name: 'Mahkota Bara Dewa (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 4, animFps: 10, scaleBoost: 1.32, offsetY: -5 },
  { id: '349_0', name: 'Topeng Iblis Ungu (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 5, animFps: 9, scaleBoost: 1.16, offsetY: -2 },
  { id: '350_0', name: 'Topeng Kitsune Sian (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 6, animFps: 8, scaleBoost: 1.12, offsetY: -1 },
  { id: '355_0', name: 'Jambul Petir Masker (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 7, animFps: 9, scaleBoost: 1.12, offsetY: -2 },
  { id: '358_0', name: 'Helm Rubah Merah (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 8, animFps: 9, scaleBoost: 1.16, offsetY: -2 },
  { id: '359_0', name: 'Helm Naga Merah (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 9, animFps: 9, scaleBoost: 1.22, offsetY: -2 },
  { id: '360_0', name: 'Topeng Giok Rimba (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 10, animFps: 8, scaleBoost: 1.15, offsetY: -2 },
  { id: '364_0', name: 'Helm Rajawali Emas (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 11, animFps: 9, scaleBoost: 1.16, offsetY: -2 },
  { id: '365_0', name: 'Helm Ksatria Bara (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 12, animFps: 9, scaleBoost: 1.16, offsetY: -2 },
  { id: '388_0', name: 'Helm Mecha Merah (Animasi)', category: 'animasi', recommendedGender: 'unisex', faceOverlayMode: 'none', animatedRow: 13, animFps: 8, scaleBoost: 1.18, offsetY: -2 },
];

export const NINJA_SAGA_HAIR_BY_ID: Record<string, NinjaSagaHairDef> = Object.fromEntries(
  NINJA_SAGA_HAIRS.map((h) => [h.id, h])
);

export function getDefaultNinjaSagaCostume(gender: Gender): NinjaSagaCostumeId {
  return gender === 'wanita' ? 'set_01_1' : 'set_01_0';
}

export function getDefaultNinjaSagaHair(gender: Gender): string {
  return gender === 'wanita' ? '01_1' : '01_0';
}

export function resolveNinjaSagaCostumeId(
  costumeId: string | undefined,
  gender: Gender
): NinjaSagaCostumeId {
  if (costumeId && costumeId in NINJA_SAGA_COSTUME_BY_ID) {
    return costumeId as NinjaSagaCostumeId;
  }
  return getDefaultNinjaSagaCostume(gender);
}

export function resolveNinjaSagaHairId(
  hairId: string | undefined,
  gender: Gender,
  legacyHairStyleIdx?: number
): string {
  if (hairId && hairId in NINJA_SAGA_HAIR_BY_ID) {
    return hairId;
  }
  // Map legacy 0..9 hair index cleanly onto classic Ninja Saga hairstyles
  const maleMap = ['01_0', '13_0', '06_0', '11_0', '12_0', '07_0', '14_0', '17_0', '10_0', '18_0'];
  const femaleMap = ['02_1', '05_1', '01_1', '04_1', '13_1', '17_1', '06_1', '03_1', '14_1', '11_1'];
  if (typeof legacyHairStyleIdx === 'number' && legacyHairStyleIdx >= 0) {
    const arr = gender === 'wanita' ? femaleMap : maleMap;
    return arr[legacyHairStyleIdx % arr.length] ?? getDefaultNinjaSagaHair(gender);
  }
  return getDefaultNinjaSagaHair(gender);
}
