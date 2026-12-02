import type {
  AppearanceConfig,
  ArmorStyleType,
  ElementType,
  FaceAccessoryType,
  Gender,
  HeadbandStyle,
  HeadgearType,
} from './types';
import {
  resolveNinjaSagaCostumeId,
  resolveNinjaSagaHairId,
} from './ninjaSagaAssetCatalog';

export interface FaceStyleOption {
  id: number;
  code: string;
  name: string;
  subtitle: string;
}

export interface HairStyleOption {
  id: number;
  code: string;
  name: string;
  subtitle: string;
}

export interface SwatchOption {
  hex: string;
  name: string;
}

export interface FaceAccessoryOption {
  id: FaceAccessoryType;
  name: string;
  subtitle: string;
}

export interface HeadbandStyleOption {
  id: HeadbandStyle;
  name: string;
  subtitle: string;
}

export interface HeadgearOption {
  id: HeadgearType;
  name: string;
  subtitle: string;
}

export interface ArmorStyleOption {
  id: ArmorStyleType;
  name: string;
  subtitle: string;
}

/** 8 Pilihan Wajah 3/4 Khusus Shinobi Pria */
export const MALE_FACE_CATALOG: FaceStyleOption[] = [
  { id: 0, code: 'P1', name: 'Tajam Shonen', subtitle: 'Tatapan tegas & percaya diri' },
  { id: 1, code: 'P2', name: 'Dingin Stoik', subtitle: 'Mata menyipit ala elit' },
  { id: 2, code: 'P3', name: 'Ceria Semangat', subtitle: 'Mata cerah & seringai hangat' },
  { id: 3, code: 'P4', name: 'Garang Liar', subtitle: 'Alis menukik & taring berani' },
  { id: 4, code: 'P5', name: 'Tegas Veteran', subtitle: 'Sorot mantap penuh pengalaman' },
  { id: 5, code: 'P6', name: 'Senyum Licik', subtitle: 'Kelopak santai penuh siasat' },
  { id: 6, code: 'P7', name: 'Tatapan Tenang', subtitle: 'Sorot teduh & penuh kendali' },
  { id: 7, code: 'P8', name: 'Misterius Bayangan', subtitle: 'Bayangan ANBU & sorot tajam' },
];

/** 8 Pilihan Wajah 3/4 Khusus Kunoichi Wanita */
export const FEMALE_FACE_CATALOG: FaceStyleOption[] = [
  { id: 0, code: 'W1', name: 'Ceria Berbinar', subtitle: 'Mata bulat berkilau & senyum cerah' },
  { id: 1, code: 'W2', name: 'Anggun Elegan', subtitle: 'Bulu mata lentik & senyum lembut' },
  { id: 2, code: 'W3', name: 'Tajam Tsundere', subtitle: 'Mata kucing menyipit & bibir tegas' },
  { id: 3, code: 'W4', name: 'Lembut Teduh', subtitle: 'Kelopak manis & rona pipi hangat' },
  { id: 4, code: 'W5', name: 'Kunoichi Misterius', subtitle: 'Sorot memikat & tahi lalat manis' },
  { id: 5, code: 'W6', name: 'Genit Menggoda', subtitle: 'Kedipan lincah & seringai manis' },
  { id: 6, code: 'W7', name: 'Fokus Elit', subtitle: 'Alis ramping tegas siap tempur' },
  { id: 7, code: 'W8', name: 'Semangat Sakura', subtitle: 'Kilau bintang & taring mungil ceria' },
];

/** 10 Gaya Rambut 3/4 Khusus Shinobi Pria */
export const MALE_HAIR_CATALOG: HairStyleOption[] = [
  { id: 0, code: 'P01', name: 'Runcing Shonen', subtitle: 'Duri dinamis klasik' },
  { id: 1, code: 'P02', name: 'Kuncir Samurai', subtitle: 'Ikat tinggi ronin tegas' },
  { id: 2, code: 'P03', name: 'Pendek Acak Liar', subtitle: 'Poni liar energik' },
  { id: 3, code: 'P04', name: 'Gondrong Pengembara', subtitle: 'Rambut panjang angin' },
  { id: 4, code: 'P05', name: 'Poni Samping Dingin', subtitle: 'Sapu samping tertutup' },
  { id: 5, code: 'P06', name: 'Potongan Tempur Rapi', subtitle: 'Crop pendek militer shinobi' },
  { id: 6, code: 'P07', name: 'Spiky Tinggi Petir', subtitle: 'Jambul menjulang tajam' },
  { id: 7, code: 'P08', name: 'Belah Tengah Klasik', subtitle: 'Tirai poni seimbang' },
  { id: 8, code: 'P09', name: 'Mohawk Shinobi', subtitle: 'Jambul tengah agresif' },
  { id: 9, code: 'P10', name: 'Sapu Belakang Elit', subtitle: 'Gaya jounin berwibawa' },
];

/** 10 Gaya Rambut 3/4 Khusus Kunoichi Wanita */
export const FEMALE_HAIR_CATALOG: HairStyleOption[] = [
  { id: 0, code: 'W01', name: 'Hime Cut Klasik', subtitle: 'Poni rata & kunci pipi panjang' },
  { id: 1, code: 'W02', name: 'Kuncir Kuda Pita', subtitle: 'Kuncir tinggi panjang berpita' },
  { id: 2, code: 'W03', name: 'Gelombang Sakura', subtitle: 'Rambut panjang bergelombang lembut' },
  { id: 3, code: 'W04', name: 'Kepang Kunoichi', subtitle: 'Kepang tebal menjuntai di bahu' },
  { id: 4, code: 'W05', name: 'Bob Berlapis Manis', subtitle: 'Bob melengkung dengan poni tipis' },
  { id: 5, code: 'W06', name: 'Kuncir Kembar Lincah', subtitle: 'Twin-tails tinggi melambai' },
  { id: 6, code: 'W07', name: 'Sanggul Odango', subtitle: 'Sanggul kembar pita bela diri' },
  { id: 7, code: 'W08', name: 'Poni Tirai Elegan', subtitle: 'Belah lembut & helaian panjang' },
  { id: 8, code: 'W09', name: 'Wolf Cut Lincah', subtitle: 'Lapisan bulu modern kunoichi' },
  { id: 9, code: 'W10', name: 'Sanggul Kanzashi', subtitle: 'Sanggul samping tusuk bunga emas' },
];

/** Legacy default exports preserved for backward compatibility */
export const FACE_STYLE_CATALOG: FaceStyleOption[] = MALE_FACE_CATALOG;
export const HAIRSTYLE_CATALOG: HairStyleOption[] = MALE_HAIR_CATALOG;

export function getFaceStyleCatalog(gender: Gender): FaceStyleOption[] {
  return gender === 'wanita' ? FEMALE_FACE_CATALOG : MALE_FACE_CATALOG;
}

export function getHairStyleCatalog(gender: Gender): HairStyleOption[] {
  return gender === 'wanita' ? FEMALE_HAIR_CATALOG : MALE_HAIR_CATALOG;
}

export function getFaceStyleOption(gender: Gender, id: number): FaceStyleOption {
  const list = getFaceStyleCatalog(gender);
  return list[id] ?? list[0];
}

export function getHairStyleOption(gender: Gender, id: number): HairStyleOption {
  const list = getHairStyleCatalog(gender);
  return list[id] ?? list[0];
}

/** 12 Warna Rambut Anime */
export const HAIR_COLOR_SWATCHES: SwatchOption[] = [
  { hex: '#1E2238', name: 'Biru Arang' },
  { hex: '#0F172A', name: 'Hitam Pekat' },
  { hex: '#881337', name: 'Merah Crimson' },
  { hex: '#1E3A8A', name: 'Biru Malam' },
  { hex: '#D97706', name: 'Pirang Emas' },
  { hex: '#CBD5E1', name: 'Perak Bulan' },
  { hex: '#F8FAFC', name: 'Putih Salju' },
  { hex: '#6B3E26', name: 'Cokelat Kastanye' },
  { hex: '#065F46', name: 'Hijau Giok' },
  { hex: '#5B21B6', name: 'Ungu Lembayung' },
  { hex: '#EA580C', name: 'Oranye Api' },
  { hex: '#DB2777', name: 'Sakura Merah Muda' },
];

/** 10 Warna Mata Bebas (Independen dari Elemen) */
export const EYE_COLOR_SWATCHES: SwatchOption[] = [
  { hex: '#1E293B', name: 'Hitam Onyx' },
  { hex: '#DC2626', name: 'Merah Sharingan' },
  { hex: '#2563EB', name: 'Biru Langit' },
  { hex: '#D97706', name: 'Emas Amber' },
  { hex: '#10B981', name: 'Hijau Zamrud' },
  { hex: '#7C3AED', name: 'Ungu Rinne' },
  { hex: '#94A3B8', name: 'Perak Bulan' },
  { hex: '#06B6D4', name: 'Sian Petir' },
  { hex: '#EA580C', name: 'Oranye Senja' },
  { hex: '#E11D48', name: 'Rubi Merah Muda' },
];

/** 6 Warna Kulit */
export const SKIN_COLOR_SWATCHES: SwatchOption[] = [
  { hex: '#FDE8D7', name: 'Cerahkan' },
  { hex: '#F7D3B0', name: 'Hangat Klasik' },
  { hex: '#E8B892', name: 'Kuning Langsat' },
  { hex: '#D49A70', name: 'Sawo Muda' },
  { hex: '#B77B54', name: 'Sawo Matang' },
  { hex: '#8C583A', name: 'Perunggu' },
];

/** 8 Aksesori Wajah 3/4 (Termasuk Topeng Besi Menpo & Penutup Mata khas musuh elit) */
export const FACE_ACCESSORY_CATALOG: FaceAccessoryOption[] = [
  { id: 'tidak_ada', name: 'Tanpa Aksesori', subtitle: 'Wajah bersih alami' },
  { id: 'masker', name: 'Masker Shinobi', subtitle: 'Penutup wajah kain gelap' },
  { id: 'menpo_besi', name: 'Topeng Besi Menpo', subtitle: 'Pelindung rahang besi samurai' },
  { id: 'pelindung_mata', name: 'Penutup Mata Elit', subtitle: 'Penutup mata shinobi veteran' },
  { id: 'luka_mata', name: 'Bekas Luka Mata', subtitle: 'Sayatan vertikal di mata' },
  { id: 'luka_pipi', name: 'Bekas Luka Pipi', subtitle: 'Goresan silang di pipi' },
  { id: 'tanda_klan', name: 'Tanda Klan', subtitle: 'Garis rubah khas klan' },
  { id: 'perban_hidung', name: 'Perban Hidung', subtitle: 'Plester batang hidung' },
];

/** 4 Gaya Ikat Kepala */
export const HEADBAND_STYLE_CATALOG: HeadbandStyleOption[] = [
  { id: 'dahi', name: 'Dahi Klasik', subtitle: 'Pelat logam miring 3/4' },
  { id: 'miring', name: 'Miring Pemberontak', subtitle: 'Menyerong tajam di kening' },
  { id: 'leher', name: 'Pelindung Leher', subtitle: 'Dikalungkan di leher' },
  { id: 'tanpa', name: 'Tanpa Ikat Kepala', subtitle: 'Tampilkan rambut penuh' },
];

/** 8 Penutup Kepala & Topeng (Ronin, ANBU, Samurai, Bayangan, Oni, Tenno Void, Topi Kage) */
export const HEADGEAR_CATALOG: HeadgearOption[] = [
  { id: 'tidak_ada', name: 'Standar', subtitle: 'Tanpa topi atau helm' },
  { id: 'topi_ronin', name: 'Topi Kasa Ronin', subtitle: 'Topi jerami lebar pengembara' },
  { id: 'topeng_anbu', name: 'Topeng Rubah ANBU', subtitle: 'Topeng porselen pasukan rahasia' },
  { id: 'helm_samurai', name: 'Helm Kabuto Samurai', subtitle: 'Helm zirah bertanduk emas' },
  { id: 'tudung_bayangan', name: 'Tudung Bayangan', subtitle: 'Tudung penyusup serba gelap' },
  { id: 'tanduk_oni', name: 'Tanduk Oni', subtitle: 'Tanduk iblis & ikat besi' },
  { id: 'helm_tenno', name: 'Helm Tenno Void', subtitle: 'Visor biomekanis futuristik bercahaya' },
  { id: 'topi_kage', name: 'Topi Agung Kage', subtitle: 'Topi upacara calon Kage Daun Merah' },
];

/** 6 Gaya Zirah & Lapisan Seragam (Ninja Saga, AQW & Tenno) */
export const ARMOR_STYLE_CATALOG: ArmorStyleOption[] = [
  { id: 'standar', name: 'Seragam Shinobi', subtitle: 'Tunik tempur ringan klasik' },
  { id: 'rompi_jounin', name: 'Rompi Taktis Jounin', subtitle: 'Rompi berlapis kantong gulungan' },
  { id: 'zirah_samurai', name: 'Zirah Samurai', subtitle: 'Pelindung dada & bahu berlapis' },
  { id: 'jubah_anbu', name: 'Zirah Ringan ANBU', subtitle: 'Pelindung dada & sabuk silang elit' },
  { id: 'zirah_tenno', name: 'Zirah Tenno Void', subtitle: 'Pelat biomekanis + selendang energi' },
  { id: 'jubah_kage', name: 'Jubah Agung Kage', subtitle: 'Mantel putih-merah berlapis emas Kage' },
];

/** 8 Warna Bandana / Ikat Kepala */
export const HEADBAND_COLOR_SWATCHES: SwatchOption[] = [
  { hex: '#C82318', name: 'Merah Daun' },
  { hex: '#1E3A8A', name: 'Biru Laut' },
  { hex: '#15803D', name: 'Hijau Rimba' },
  { hex: '#1E293B', name: 'Hitam ANBU' },
  { hex: '#B45309', name: 'Emas Gurun' },
  { hex: '#6D28D9', name: 'Ungu Bayangan' },
  { hex: '#0F766E', name: 'Toska Kabut' },
  { hex: '#E2E8F0', name: 'Putih Awan' },
];

/** 8 Warna Kain Utama Baju Awal */
export const OUTFIT_PRIMARY_SWATCHES: SwatchOption[] = [
  { hex: '#2C3545', name: 'Slate Shinobi' },
  { hex: '#1E2430', name: 'Hitam ANBU' },
  { hex: '#1E3A5F', name: 'Biru Samudra' },
  { hex: '#5E1B24', name: 'Merah Ronin' },
  { hex: '#1B4332', name: 'Hijau Jounin' },
  { hex: '#3B2854', name: 'Ungu Malam' },
  { hex: '#4A3B32', name: 'Cokelat Tanah' },
  { hex: '#C25E28', name: 'Oranye Api' },
];

/** 6 Warna Aksen Kerah & Sabuk Awal */
export const OUTFIT_ACCENT_SWATCHES: SwatchOption[] = [
  { hex: '#C82318', name: 'Merah Darah' },
  { hex: '#D9A74A', name: 'Emas Gulungan' },
  { hex: '#10B981', name: 'Zamrud Angin' },
  { hex: '#2EA8E6', name: 'Sian Chakra' },
  { hex: '#F97316', name: 'Oranye Bara' },
  { hex: '#9333EA', name: 'Ungu Klan' },
];

export const DEFAULT_APPEARANCE: Required<AppearanceConfig> = {
  gender: 'pria',
  hairStyle: 0,
  hairColor: '#1E2238',
  skinColor: '#F7D3B0',
  headbandColor: '#C82318',
  faceStyle: 0,
  eyeColor: '',
  faceAccessory: 'tidak_ada',
  headbandStyle: 'dahi',
  headgear: 'tidak_ada',
  armorStyle: 'standar',
  outfitPrimaryColor: '#2C3545',
  outfitAccentColor: '#C82318',
  ninjaSagaCostumeId: 'set_01_0',
  ninjaSagaHairId: '01_0',
  ninjaSagaShowBackScroll: true,
};

export function normalizeAppearance(
  raw?: Partial<AppearanceConfig> | null
): Required<AppearanceConfig> {
  const gender: Gender = raw?.gender === 'wanita' ? 'wanita' : 'pria';
  const hairStyleNum =
    typeof raw?.hairStyle === 'number' && raw.hairStyle >= 0 && raw.hairStyle <= 9
      ? Math.floor(raw.hairStyle)
      : 0;
  const faceStyleNum =
    typeof raw?.faceStyle === 'number' && raw.faceStyle >= 0 && raw.faceStyle <= 7
      ? Math.floor(raw.faceStyle)
      : 0;

  return {
    gender,
    hairStyle: hairStyleNum,
    hairColor: raw?.hairColor || DEFAULT_APPEARANCE.hairColor,
    skinColor: raw?.skinColor || DEFAULT_APPEARANCE.skinColor,
    headbandColor: raw?.headbandColor || DEFAULT_APPEARANCE.headbandColor,
    faceStyle: faceStyleNum,
    eyeColor: raw?.eyeColor ?? '',
    faceAccessory: raw?.faceAccessory ?? 'tidak_ada',
    headbandStyle: raw?.headbandStyle ?? 'dahi',
    headgear: raw?.headgear ?? 'tidak_ada',
    armorStyle: raw?.armorStyle ?? 'standar',
    outfitPrimaryColor: raw?.outfitPrimaryColor || DEFAULT_APPEARANCE.outfitPrimaryColor,
    outfitAccentColor: raw?.outfitAccentColor || DEFAULT_APPEARANCE.outfitAccentColor,
    ninjaSagaCostumeId: resolveNinjaSagaCostumeId(raw?.ninjaSagaCostumeId, gender),
    ninjaSagaHairId: resolveNinjaSagaHairId(raw?.ninjaSagaHairId, gender, hairStyleNum),
    ninjaSagaShowBackScroll: raw?.ninjaSagaShowBackScroll ?? true,
  };
}

export function getElementDefaultAccent(element: ElementType): string {
  switch (element) {
    case 'api':
      return '#EA580C';
    case 'air':
      return '#2EA8E6';
    case 'petir':
      return '#D9A74A';
    case 'angin':
      return '#10B981';
    case 'tanah':
      return '#B45309';
  }
}
