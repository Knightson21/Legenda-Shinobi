import type {
  AppearanceConfig,
  ElementType,
  FaceAccessoryType,
  HeadbandStyle,
} from './types';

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

/** 8 Pilihan Wajah 3/4 Samping Khas Ninja Saga (Pengganti pemilih 7 ekspresi) */
export const FACE_STYLE_CATALOG: FaceStyleOption[] = [
  { id: 0, code: '01', name: 'Tajam Shonen', subtitle: 'Tatapan tegas & percaya diri' },
  { id: 1, code: '02', name: 'Dingin Stoik', subtitle: 'Mata menyipit ala elit' },
  { id: 2, code: '03', name: 'Ceria Semangat', subtitle: 'Mata berbinar & seringai hangat' },
  { id: 3, code: '04', name: 'Garang Liar', subtitle: 'Alis menukik & taring berani' },
  { id: 4, code: '05', name: 'Anggun Kunoichi', subtitle: 'Bulu mata lentik & senyum halus' },
  { id: 5, code: '06', name: 'Senyum Licik', subtitle: 'Kelopak santai penuh siasat' },
  { id: 6, code: '07', name: 'Tatapan Tenang', subtitle: 'Sorot teduh & penuh kendali' },
  { id: 7, code: '08', name: 'Misterius Bayangan', subtitle: 'Bayangan ANBU & sorot tajam' },
];

/** 10 Gaya Rambut 3/4 Anime Modern (0..3 menjaga kompatibilitas simpanan lama) */
export const HAIRSTYLE_CATALOG: HairStyleOption[] = [
  { id: 0, code: '01', name: 'Runcing Shonen', subtitle: 'Duri dinamis klasik' },
  { id: 1, code: '02', name: 'Kuncir Tinggi', subtitle: 'Kuncir kuda melambai' },
  { id: 2, code: '03', name: 'Pendek Acak Liar', subtitle: 'Poni liar energik' },
  { id: 3, code: '04', name: 'Panjang Terurai', subtitle: 'Rambut panjang angin' },
  { id: 4, code: '05', name: 'Poni Samping Dingin', subtitle: 'Sapu samping tertutup' },
  { id: 5, code: '06', name: 'Bob Tajam Kunoichi', subtitle: 'Potongan rahang presisi' },
  { id: 6, code: '07', name: 'Spiky Tinggi Petir', subtitle: 'Jambul menjulang tajam' },
  { id: 7, code: '08', name: 'Belah Tengah Klasik', subtitle: 'Tirai poni seimbang' },
  { id: 8, code: '09', name: 'Kuncir Dua Shinobi', subtitle: 'Kuncir kembar lincah' },
  { id: 9, code: '10', name: 'Sapu Belakang Elit', subtitle: 'Gaya jounin berwibawa' },
];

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

/** 6 Aksesori Wajah 3/4 */
export const FACE_ACCESSORY_CATALOG: FaceAccessoryOption[] = [
  { id: 'tidak_ada', name: 'Tanpa Aksesori', subtitle: 'Wajah bersih alami' },
  { id: 'masker', name: 'Masker Shinobi', subtitle: 'Penutup wajah kain gelap' },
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
  outfitPrimaryColor: '#2C3545',
  outfitAccentColor: '#C82318',
};

export function normalizeAppearance(
  raw?: Partial<AppearanceConfig> | null
): Required<AppearanceConfig> {
  const hairStyleNum =
    typeof raw?.hairStyle === 'number' && raw.hairStyle >= 0 && raw.hairStyle <= 9
      ? Math.floor(raw.hairStyle)
      : 0;
  const faceStyleNum =
    typeof raw?.faceStyle === 'number' && raw.faceStyle >= 0 && raw.faceStyle <= 7
      ? Math.floor(raw.faceStyle)
      : 0;

  return {
    gender: raw?.gender === 'wanita' ? 'wanita' : 'pria',
    hairStyle: hairStyleNum,
    hairColor: raw?.hairColor || DEFAULT_APPEARANCE.hairColor,
    skinColor: raw?.skinColor || DEFAULT_APPEARANCE.skinColor,
    headbandColor: raw?.headbandColor || DEFAULT_APPEARANCE.headbandColor,
    faceStyle: faceStyleNum,
    eyeColor: raw?.eyeColor ?? '',
    faceAccessory: raw?.faceAccessory ?? 'tidak_ada',
    headbandStyle: raw?.headbandStyle ?? 'dahi',
    outfitPrimaryColor: raw?.outfitPrimaryColor || DEFAULT_APPEARANCE.outfitPrimaryColor,
    outfitAccentColor: raw?.outfitAccentColor || DEFAULT_APPEARANCE.outfitAccentColor,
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
