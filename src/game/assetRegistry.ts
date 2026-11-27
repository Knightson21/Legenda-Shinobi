import type { ElementType, JutsuCategory } from './types';

export type EnemySpriteId =
  | 'ene_01'
  | 'ene_02'
  | 'ene_03'
  | 'ene_04'
  | 'ene_05'
  | 'ene_06'
  | 'ene_07'
  | 'ene_08'
  | 'ene_09'
  | 'ene_10'
  | 'ene_11'
  | 'ene_12'
  | 'ene_100'
  | 'ene_102'
  | 'ene_103'
  | 'ene_104'
  | 'ene_105'
  | 'ene_107'
  | 'ene_108'
  | 'ene_109'
  | 'ene_110'
  | 'ene_111'
  | 'ene_112'
  | 'ene_113'
  | 'ene_114'
  | 'ene_115'
  | 'ene_116'
  | 'ene_117'
  | 'ene_118'
  | 'ene_119';

export type EnemyBestiaryCategory = 'latihan' | 'bandit' | 'shinobi' | 'samurai' | 'boss';

export interface EnemySpriteMeta {
  id: EnemySpriteId;
  sheetUrl: string;
  name: string;
  category: EnemyBestiaryCategory;
  element: ElementType;
  description: string;
  locations: string;
  scale?: number;
  frameRanges?: {
    idle: number[];
    attack: number[];
    hit: number[];
    dead: number[];
  };
}

export const ENEMY_SPRITE_LIST: EnemySpriteMeta[] = [
  {
    id: 'ene_01',
    sheetUrl: '/assets/aistudio/ene_01_be94e115.png',
    name: 'Orang-Orangan Latihan',
    category: 'latihan',
    element: 'tanah',
    description: 'Boneka jerami bertarget merah yang dipakai Genin pemula untuk melatih ketepatan kunai dan jurus.',
    locations: 'Misi Rank D: Latihan Dasar Akademi',
    scale: 1.05,
  },
  {
    id: 'ene_02',
    sheetUrl: '/assets/aistudio/ene_02_ee8b527c.png',
    name: 'Bandit Gada Api',
    category: 'bandit',
    element: 'api',
    description: 'Preman bertubuh kekar dengan gada besi berduri yang memicu ledakan api saat menghantam.',
    locations: 'Misi Rank D: Usir Bandit Gerbang Desa',
    scale: 1.05,
  },
  {
    id: 'ene_03',
    sheetUrl: '/assets/aistudio/ene_03_21ee9a70.png',
    name: 'Jounin Pelarian Zirah Putih',
    category: 'samurai',
    element: 'petir',
    description: 'Mantan pengawal elit berzirah putih yang melancarkan tebasan sabit cepat dan lemparan kunai.',
    locations: 'Ujian Chunin Final & Misi Rank B',
    scale: 1.08,
  },
  {
    id: 'ene_04',
    sheetUrl: '/assets/aistudio/ene_04_32a76dba.png',
    name: 'Shinobi Racun Biru',
    category: 'shinobi',
    element: 'air',
    description: 'Penyusup berseragam biru gelap yang menyemburkan kabut racun ungu mematikan.',
    locations: 'Misi Rank B: Pencuri Gulungan Rahasia',
    scale: 1.02,
  },
  {
    id: 'ene_05',
    sheetUrl: '/assets/aistudio/ene_05_d1430d83.png',
    name: 'Kunoichi Bayangan Hitam',
    category: 'shinobi',
    element: 'angin',
    description: 'Pembunuh senyap berpakaian serba hitam dengan serangan gesit dan hindaran tinggi.',
    locations: 'Ujian Jounin Babak 2 & Arena Perak',
    scale: 1.0,
  },
  {
    id: 'ene_06',
    sheetUrl: '/assets/aistudio/ene_06_cc2610b2.png',
    name: 'Penyamun Cakar Liar',
    category: 'bandit',
    element: 'api',
    description: 'Petarung liar bercakar baja ganda yang menerjang dengan tebasan bertubi-tubi.',
    locations: 'Misi Rank D: Patroli Hutan Bambu',
    scale: 1.04,
  },
  {
    id: 'ene_07',
    sheetUrl: '/assets/aistudio/ene_07_bf5ffcb3.png',
    name: 'Samurai Zirah Merah',
    category: 'samurai',
    element: 'api',
    description: 'Pendekar pedang berzirah merah tua dengan tebasan katana lebar penuh tenaga.',
    locations: 'Misi Rank C: Sapu Markas Samurai Liar',
    scale: 1.08,
  },
  {
    id: 'ene_08',
    sheetUrl: '/assets/aistudio/ene_08_960eb0f8.png',
    name: 'Ronin Topi Jerami',
    category: 'samurai',
    element: 'angin',
    description: 'Pengembara bertopi kasa biru yang mampu melesat cepat bagai angin meninggalkan bayangan.',
    locations: 'Misi Rank C: Sapu Markas Samurai Liar & Arena',
    scale: 1.04,
  },
  {
    id: 'ene_09',
    sheetUrl: '/assets/aistudio/ene_09_af94aa19.png',
    name: 'Kunoichi Bela Diri',
    category: 'shinobi',
    element: 'api',
    description: 'Ahli taijutsu berseragam ungu-merah yang menyerang dengan tendangan kombo beruntun.',
    locations: 'Misi Rank D: Latih Tanding Akademi & Arena',
    scale: 1.04,
  },
  {
    id: 'ene_10',
    sheetUrl: '/assets/aistudio/ene_10_72d68b68.png',
    name: 'Penombak Trisula Air',
    category: 'samurai',
    element: 'air',
    description: 'Ksatria tombak bercabang tiga dari klan kabut yang menguasai serangan ombak.',
    locations: 'Misi Rank A: Serbuan Klan Pedang Kabut',
    scale: 1.06,
  },
  {
    id: 'ene_11',
    sheetUrl: '/assets/aistudio/ene_11_3eec14d9.png',
    name: 'Kunoichi Cakar Merah',
    category: 'shinobi',
    element: 'api',
    description: 'Shinobi berambut merah menyala dengan sepasang sabit lengkung yang menyebabkan pendarahan.',
    locations: 'Misi Rank B: Penjaga Lembah Api & Arena Emas',
    scale: 1.06,
  },
  {
    id: 'ene_12',
    sheetUrl: '/assets/aistudio/ene_12_23e00fac.png',
    name: 'Kunoichi Bilah Senja',
    category: 'shinobi',
    element: 'petir',
    description: 'Petarung lincah berambut oranye bersenjata pedang pendek berkecepatan tinggi.',
    locations: 'Misi Rank A: Duel Kuil Guntur Kuno',
    scale: 1.04,
  },
  {
    id: 'ene_100',
    sheetUrl: '/assets/aistudio/ene_100_834282ea.png',
    name: 'Pemanggil Segel Gelap',
    category: 'boss',
    element: 'api',
    description: 'Panglima arwah berjubah gelap yang merapal lingkaran sihir merah terkutuk di medan perang.',
    locations: 'Rumah Perburuan: Shogun Hantu Merah & Misi Rank S',
    scale: 1.2,
  },
  {
    id: 'ene_102',
    sheetUrl: '/assets/aistudio/ene_102_3cf69b89.png',
    name: 'Boneka Tanuki Kloning',
    category: 'latihan',
    element: 'angin',
    description: 'Boneka latihan berwujud tanuki yang mampu membelah diri dengan kepulan asap jutsu.',
    locations: 'Misi Rank D: Tantangan Boneka Tanuki & Boss Kitsune',
    scale: 1.04,
  },
  {
    id: 'ene_103',
    sheetUrl: '/assets/aistudio/ene_103_cd7646be.png',
    name: 'Genin Shuriken Raksasa',
    category: 'shinobi',
    element: 'angin',
    description: 'Shinobi muda berseragam biru muda yang memanggul shuriken bintang raksasa.',
    locations: 'Misi Rank D: Latih Tanding Murid Akademi & Arena Perunggu',
    scale: 1.04,
  },
  {
    id: 'ene_104',
    sheetUrl: '/assets/aistudio/ene_104_5b6e4497.png',
    name: 'Kunoichi Kunai Biru',
    category: 'shinobi',
    element: 'air',
    description: 'Murid akademi ahli lempar kunai cepat yang terlatih dalam formasi tim 3v3.',
    locations: 'Arena Perunggu & Misi Rank D',
    scale: 1.02,
  },
  {
    id: 'ene_105',
    sheetUrl: '/assets/aistudio/ene_105_a6bf52bf.png',
    name: 'Shinobi Sai Kembar',
    category: 'shinobi',
    element: 'petir',
    description: 'Petarung cepat bersenjata sepasang sai tajam untuk menangkis dan membalas serangan.',
    locations: 'Misi Rank C: Kawal Karavan Rempah & Arena Perak',
    scale: 1.02,
  },
  {
    id: 'ene_107',
    sheetUrl: '/assets/aistudio/ene_107_106f1e67.png',
    name: 'Perampok Gurun Bilah Ganda',
    category: 'bandit',
    element: 'tanah',
    description: 'Penyamun padang pasir bersenjata dua pedang melengkung yang tangguh dalam duel jarak dekat.',
    locations: 'Misi Rank C: Penyergapan Jalur Gurun',
    scale: 1.04,
  },
  {
    id: 'ene_108',
    sheetUrl: '/assets/aistudio/ene_108_3335287c.png',
    name: 'Pengintai Belati Mungil',
    category: 'bandit',
    element: 'angin',
    description: 'Pengintai gesit bertubuh kecil yang sulit mengenai sasaran berkat kelincahannya.',
    locations: 'Misi Rank C: Penyergapan Jalur Gurun & Patroli Hutan',
    scale: 0.96,
  },
  {
    id: 'ene_109',
    sheetUrl: '/assets/aistudio/ene_109_6aaba0af.png',
    name: 'Pembunuh Jubah Cokelat',
    category: 'shinobi',
    element: 'tanah',
    description: 'Ninja pelarian berzirah kulit cokelat yang menyergap dari bayang-bayang pepohonan.',
    locations: 'Misi Rank C: Kawal Karavan Rempah & Ujian Chunin',
    scale: 1.04,
  },
  {
    id: 'ene_110',
    sheetUrl: '/assets/aistudio/ene_110_2c01403d.png',
    name: 'Rogue Daun Sai Hijau',
    category: 'shinobi',
    element: 'angin',
    description: 'Pemberontak berseragam hijau tua dengan tusukan sai berkecepatan tinggi.',
    locations: 'Ujian Chunin Babak 2 & Misi Rank A',
    scale: 1.04,
  },
  {
    id: 'ene_111',
    sheetUrl: '/assets/aistudio/ene_111_afdf3853.png',
    name: 'Kapten Rogue Zirah Hijau',
    category: 'samurai',
    element: 'api',
    description: 'Komandan pasukan pemberontak berpengalaman dengan aura api dan senjata lengkap di punggung.',
    locations: 'Misi Rank A: Benteng Brutal & Ujian Jounin Final',
    scale: 1.12,
  },
  {
    id: 'ene_112',
    sheetUrl: '/assets/aistudio/ene_112_ce435131.png',
    name: 'Bandit Tudung Hijau',
    category: 'bandit',
    element: 'tanah',
    description: 'Penyamun hutan bertudung gelap yang menyerang dengan ayunan sai tajam.',
    locations: 'Misi Rank D: Patroli Hutan Bambu',
    scale: 1.02,
  },
  {
    id: 'ene_113',
    sheetUrl: '/assets/aistudio/ene_113_76c66c6e.png',
    name: 'Brute Gada Kembar',
    category: 'bandit',
    element: 'tanah',
    description: 'Prajurit berat yang mengayunkan dua gada berduri raksasa hingga membelah tanah.',
    locations: 'Misi Rank A: Benteng Brutal Gada Kembar',
    scale: 1.1,
  },
  {
    id: 'ene_114',
    sheetUrl: '/assets/aistudio/ene_114_641cf112.png',
    name: 'Raksasa Flail Petir',
    category: 'boss',
    element: 'petir',
    description: 'Prajurit berserker bermuatan listrik yang menghantamkan bola besi berduri penuh petir.',
    locations: 'Rumah Perburuan: Ginkotsu & Orochi Guntur',
    scale: 1.18,
    frameRanges: {
      idle: [0, 1, 2],
      attack: [3, 4, 5, 13, 14, 15, 16, 17],
      hit: [18, 19, 20, 21],
      dead: [23],
    },
  },
  {
    id: 'ene_115',
    sheetUrl: '/assets/aistudio/ene_115_71418e51.png',
    name: 'Raja Sumo Palu Kembar',
    category: 'boss',
    element: 'tanah',
    description: 'Pegulat raksasa pembawa dua palu perang emas yang mampu mengguncang seluruh arena.',
    locations: 'Rumah Perburuan: Boss Raja Sumo Palu Kembar',
    scale: 1.24,
  },
  {
    id: 'ene_116',
    sheetUrl: '/assets/aistudio/ene_116_d87fca48.png',
    name: 'Boneka Jerami Tempur',
    category: 'latihan',
    element: 'tanah',
    description: 'Orang-orangan latihan tingkat lanjut dengan rangka bambu kokoh untuk uji kombo jurus.',
    locations: 'Misi Rank D: Latihan Dasar Akademi',
    scale: 1.05,
  },
  {
    id: 'ene_117',
    sheetUrl: '/assets/aistudio/ene_117_7f9f359e.png',
    name: 'Shinobi Labu Sabit',
    category: 'boss',
    element: 'api',
    description: 'Roh malam berkepala labu pembawa sabit tajam yang menghembuskan kabut racun hijau.',
    locations: 'Misi Rank B: Festival Labu & Pengawal Raja Labu',
    scale: 1.08,
  },
  {
    id: 'ene_118',
    sheetUrl: '/assets/aistudio/ene_118_15c60822.png',
    name: 'Ninja Labu Bayangan',
    category: 'shinobi',
    element: 'angin',
    description: 'Utusan festival malam bertopeng labu yang bergerak cepat dengan belati terkutuk.',
    locations: 'Misi Rank B: Festival Labu Berhantu',
    scale: 1.04,
  },
  {
    id: 'ene_119',
    sheetUrl: '/assets/aistudio/ene_119_ed0ee593.png',
    name: 'Raja Iblis Labu Malam',
    category: 'boss',
    element: 'api',
    description: 'Entitas iblis mungil berkepala labu yang memanggil labu raksasa meledak dari langit.',
    locations: 'Rumah Perburuan: Boss Raja Labu Malam',
    scale: 1.15,
  },
];

export const ENEMY_SPRITE_BY_ID: Record<EnemySpriteId, EnemySpriteMeta> = Object.fromEntries(
  ENEMY_SPRITE_LIST.map((e) => [e.id, e])
) as Record<EnemySpriteId, EnemySpriteMeta>;

// ==========================================
// 40 SKILL SHEETS (skill_01 .. skill_40)
// ==========================================
export const SKILL_SHEET_1_URL = '/assets/aistudio/ae0e9a24-37b4-429d-a0aa-2c827258d947_e7612eb5.png';
export const SKILL_SHEET_2_URL = '/assets/aistudio/94099549-6203-4d2d-9245-b5721d221d9d_a538060b.png';

export type SkillAssetId =
  | 'skill_01'
  | 'skill_02'
  | 'skill_03'
  | 'skill_04'
  | 'skill_05'
  | 'skill_06'
  | 'skill_07'
  | 'skill_08'
  | 'skill_09'
  | 'skill_10'
  | 'skill_11'
  | 'skill_12'
  | 'skill_13'
  | 'skill_14'
  | 'skill_15'
  | 'skill_16'
  | 'skill_17'
  | 'skill_18'
  | 'skill_19'
  | 'skill_20'
  | 'skill_21'
  | 'skill_22'
  | 'skill_23'
  | 'skill_24'
  | 'skill_25'
  | 'skill_26'
  | 'skill_27'
  | 'skill_28'
  | 'skill_29'
  | 'skill_30'
  | 'skill_31'
  | 'skill_32'
  | 'skill_33'
  | 'skill_34'
  | 'skill_35'
  | 'skill_36'
  | 'skill_37'
  | 'skill_38'
  | 'skill_39'
  | 'skill_40';

export type SkillVfxMotionStyle = 'impact' | 'projectile' | 'pillar' | 'aura' | 'transform';

export interface SkillAssetMeta {
  id: SkillAssetId;
  sheetUrl: string;
  row: number; // 0..19 inside its sheet
  label: string;
  element: JutsuCategory;
  vfxCols: number[]; // active columns 0..7 containing the best VFX frames
  stripStickman: boolean;
  motionStyle: SkillVfxMotionStyle;
}

export const SKILL_ASSET_LIST: SkillAssetMeta[] = [
  // Sheet 1 (skill_01 .. skill_20)
  { id: 'skill_01', sheetUrl: SKILL_SHEET_1_URL, row: 0, label: 'Aliran Petir Tanah', element: 'petir', vfxCols: [2, 3, 4, 5], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_02', sheetUrl: SKILL_SHEET_1_URL, row: 1, label: 'Penyamaran Rubah', element: 'taijutsu', vfxCols: [3, 4, 5, 6], stripStickman: false, motionStyle: 'transform' },
  { id: 'skill_03', sheetUrl: SKILL_SHEET_1_URL, row: 2, label: 'Transformasi Kimono', element: 'taijutsu', vfxCols: [3, 4, 5, 6], stripStickman: false, motionStyle: 'transform' },
  { id: 'skill_04', sheetUrl: SKILL_SHEET_1_URL, row: 3, label: 'Ilusi Pesona', element: 'bloodline', vfxCols: [3, 4, 5, 6], stripStickman: false, motionStyle: 'transform' },
  { id: 'skill_05', sheetUrl: SKILL_SHEET_1_URL, row: 4, label: 'Ledakan Kilat', element: 'petir', vfxCols: [5, 6, 5], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_06', sheetUrl: SKILL_SHEET_1_URL, row: 5, label: 'Pusaran Angin Daun', element: 'angin', vfxCols: [5, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_07', sheetUrl: SKILL_SHEET_1_URL, row: 6, label: 'Longsoran Batu', element: 'tanah', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_08', sheetUrl: SKILL_SHEET_1_URL, row: 7, label: 'Cambuk Naga Air', element: 'air', vfxCols: [5, 5, 6], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_09', sheetUrl: SKILL_SHEET_1_URL, row: 8, label: 'Letusan Geiser Air', element: 'air', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_10', sheetUrl: SKILL_SHEET_1_URL, row: 9, label: 'Bola Api Katon', element: 'api', vfxCols: [5, 6], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_11', sheetUrl: SKILL_SHEET_1_URL, row: 10, label: 'Semburan Napas Api', element: 'api', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_12', sheetUrl: SKILL_SHEET_1_URL, row: 11, label: 'Hantaman Retak Bumi', element: 'tanah', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_13', sheetUrl: SKILL_SHEET_1_URL, row: 12, label: 'Tornado Langit', element: 'angin', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_14', sheetUrl: SKILL_SHEET_1_URL, row: 13, label: 'Tusukan Seribu Kilat', element: 'petir', vfxCols: [2, 3, 4, 5], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_15', sheetUrl: SKILL_SHEET_1_URL, row: 14, label: 'Pilar Petir Kembar', element: 'petir', vfxCols: [4, 5, 6, 7], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_16', sheetUrl: SKILL_SHEET_1_URL, row: 15, label: 'Hembusan Badai Angin', element: 'angin', vfxCols: [5, 7], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_17', sheetUrl: SKILL_SHEET_1_URL, row: 16, label: 'Perisai Putaran Cakra', element: 'angin', vfxCols: [2, 3, 4, 5], stripStickman: true, motionStyle: 'aura' },
  { id: 'skill_18', sheetUrl: SKILL_SHEET_1_URL, row: 17, label: 'Burung Api Phoenix', element: 'api', vfxCols: [3, 4, 5, 6, 7], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_19', sheetUrl: SKILL_SHEET_1_URL, row: 18, label: 'Pilar Pusaran Neraka', element: 'api', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_20', sheetUrl: SKILL_SHEET_1_URL, row: 19, label: 'Roda Api Memutar', element: 'api', vfxCols: [5, 6], stripStickman: true, motionStyle: 'impact' },

  // Sheet 2 (skill_21 .. skill_40)
  { id: 'skill_21', sheetUrl: SKILL_SHEET_2_URL, row: 0, label: 'Sinar Matahari Katon', element: 'api', vfxCols: [3, 4, 3], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_22', sheetUrl: SKILL_SHEET_2_URL, row: 1, label: 'Peluru Tekanan Air', element: 'air', vfxCols: [5, 6], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_23', sheetUrl: SKILL_SHEET_2_URL, row: 2, label: 'Pusaran Tsunami Naga', element: 'air', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_24', sheetUrl: SKILL_SHEET_2_URL, row: 3, label: 'Penjara Bola Air', element: 'air', vfxCols: [3, 4, 5, 6], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_25', sheetUrl: SKILL_SHEET_2_URL, row: 4, label: 'Hiu Pemburu Samudra', element: 'air', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_26', sheetUrl: SKILL_SHEET_2_URL, row: 5, label: 'Tembakan Energi Petir', element: 'petir', vfxCols: [3, 4, 5], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_27', sheetUrl: SKILL_SHEET_2_URL, row: 6, label: 'Roh Dewa Halilintar', element: 'petir', vfxCols: [3, 4, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_28', sheetUrl: SKILL_SHEET_2_URL, row: 7, label: 'Rentetan Bom Api', element: 'api', vfxCols: [3, 4, 5, 6, 7], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_29', sheetUrl: SKILL_SHEET_2_URL, row: 8, label: 'Tornado Kembar Raksasa', element: 'angin', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_30', sheetUrl: SKILL_SHEET_2_URL, row: 9, label: 'Tebasan Badai Beruntun', element: 'angin', vfxCols: [3, 4, 5], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_31', sheetUrl: SKILL_SHEET_2_URL, row: 10, label: 'Pilar Batu Raksasa', element: 'tanah', vfxCols: [3, 4, 5], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_32', sheetUrl: SKILL_SHEET_2_URL, row: 11, label: 'Naga Lumpur Golem', element: 'tanah', vfxCols: [4, 5, 6], stripStickman: true, motionStyle: 'projectile' },
  { id: 'skill_33', sheetUrl: SKILL_SHEET_2_URL, row: 12, label: 'Kubah Perisai Air', element: 'air', vfxCols: [3, 4, 5, 6], stripStickman: true, motionStyle: 'aura' },
  { id: 'skill_34', sheetUrl: SKILL_SHEET_2_URL, row: 13, label: 'Tinju Golem Batu', element: 'tanah', vfxCols: [3, 4, 5], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_35', sheetUrl: SKILL_SHEET_2_URL, row: 14, label: 'Rantai Belenggu Kilat', element: 'petir', vfxCols: [3, 4, 4], stripStickman: true, motionStyle: 'impact' },
  { id: 'skill_36', sheetUrl: SKILL_SHEET_2_URL, row: 15, label: 'Perisai Cakra Merah', element: 'bloodline', vfxCols: [3, 4, 5], stripStickman: true, motionStyle: 'aura' },
  { id: 'skill_37', sheetUrl: SKILL_SHEET_2_URL, row: 16, label: 'Segel Yin-Yang Pemulih', element: 'bloodline', vfxCols: [3, 4, 5, 6], stripStickman: true, motionStyle: 'aura' },
  { id: 'skill_38', sheetUrl: SKILL_SHEET_2_URL, row: 17, label: 'Sambaran Petir Langit', element: 'petir', vfxCols: [3, 4, 3], stripStickman: true, motionStyle: 'pillar' },
  { id: 'skill_39', sheetUrl: SKILL_SHEET_2_URL, row: 18, label: 'Fokus Pemulih Cakra', element: 'taijutsu', vfxCols: [4, 5, 4], stripStickman: true, motionStyle: 'aura' },
  { id: 'skill_40', sheetUrl: SKILL_SHEET_2_URL, row: 19, label: 'Gelombang Pedang Cakra', element: 'angin', vfxCols: [3, 4, 5, 6], stripStickman: true, motionStyle: 'projectile' },
];

export const SKILL_ASSET_BY_ID: Record<SkillAssetId, SkillAssetMeta> = Object.fromEntries(
  SKILL_ASSET_LIST.map((s) => [s.id, s])
) as Record<SkillAssetId, SkillAssetMeta>;
