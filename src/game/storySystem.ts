import type {
  BattleBackdrop,
  BattleConfig,
  ElementType,
  EnemyTemplate,
  NinjaProfile,
  NinjaRank,
  StoryChapterKind,
  StoryProgressState,
} from './types';

// ==========================================
// SYARAT PROGRESI UJIAN CHUNIN (LV.20) & JOUNIN (LV.40) + STORY
// ==========================================
export const CHUNIN_REQUIRED_LEVEL = 20;
export const JOUNIN_REQUIRED_LEVEL = 40;

export const CHUNIN_REQUIRED_STORY_IDS = ['story_1', 'story_2', 'story_3'] as const;
export const JOUNIN_REQUIRED_STORY_IDS = ['story_4', 'story_5', 'story_6'] as const;

export const MHR_STORY_BOSS_PORTRAITS = {
  magnamaru: '/src/assets/images/mhr_magnamaru_boss_1795830368672.jpg',
  raijinga: '/src/assets/images/mhr_raijinga_boss_1795830373188.jpg',
  crimsonWyvern: '/src/assets/images/mhr_crimson_wyvern_boss_1795830375178.jpg',
} as const;

// ==========================================
// 12 SEGEL TANGAN SHINOBI (ZODIAK KUJI-IN)
// ==========================================
export interface HandSealDef {
  id: string;
  kanji: string;
  romaji: string;
  indoName: string;
  color: string;
  hint: string;
}

export const HAND_SEALS_CATALOG: HandSealDef[] = [
  { id: 'ne', kanji: '子', romaji: 'Ne', indoName: 'Tikus', color: '#6366F1', hint: 'Jari telunjuk & tengah mengunci cakra bayangan' },
  { id: 'ushi', kanji: '丑', romaji: 'Ushi', indoName: 'Kerbau', color: '#B45309', hint: 'Silangan kokoh pembuka aliran tanah' },
  { id: 'tora', kanji: '寅', romaji: 'Tora', indoName: 'Harimau', color: '#DC2626', hint: 'Segel pamungkas elemen Api & ledakan cakra' },
  { id: 'u', kanji: '卯', romaji: 'U', indoName: 'Kelinci', color: '#10B981', hint: 'Segel kelincahan langkah angin & genjutsu' },
  { id: 'tatsu', kanji: '辰', romaji: 'Tatsu', indoName: 'Naga', color: '#0284C7', hint: 'Jempol terlipat pemanggil arus Naga Air & Petir' },
  { id: 'mi', kanji: '巳', romaji: 'Mi', indoName: 'Ular', color: '#7C3AED', hint: 'Telapak rapat pemfokus aliran cakra murni' },
  { id: 'uma', kanji: '午', romaji: 'Uma', indoName: 'Kuda', color: '#EA580C', hint: 'Segitiga telunjuk pemicu semburan panas' },
  { id: 'hitsuji', kanji: '未', romaji: 'Hitsuji', indoName: 'Domba', color: '#D97706', hint: 'Segel pemusatan batin & pemanggilan klon' },
  { id: 'saru', kanji: '申', romaji: 'Saru', indoName: 'Monyet', color: '#EAB308', hint: 'Kunci telapak pemicu kilat berkecepatan tinggi' },
  { id: 'tori', kanji: '酉', romaji: 'Tori', indoName: 'Ayam', color: '#0D9488', hint: 'Bilah jemari pemotong arus angin tajam' },
  { id: 'inu', kanji: '戌', romaji: 'Inu', indoName: 'Anjing', color: '#475569', hint: 'Genggaman penjaga gerbang & segel es' },
  { id: 'i', kanji: '亥', romaji: 'I', indoName: 'Babi', color: '#9333EA', hint: 'Segel pemanggilan binatang roh & perisai' },
];

export const HAND_SEAL_BY_ID: Record<string, HandSealDef> = Object.fromEntries(
  HAND_SEALS_CATALOG.map((s) => [s.id, s])
);

export interface HandSignRoundSpec {
  jutsuTitle: string;
  description: string;
  sequence: string[]; // IDs from HAND_SEALS_CATALOG
  timeLimitSec: number;
}

export interface PoliticalChoiceSpec {
  label: string;
  summary: string;
  keamananDelta: number;
  rakyatDelta: number;
  aliansiDelta: number;
  councilResponse: string;
}

export interface PoliticalDilemmaSpec {
  id: string;
  speaker: string;
  role: string;
  situation: string;
  choices: PoliticalChoiceSpec[];
}

export interface StoryChapterDef {
  id: string;
  chapterNumber: number;
  act: 1 | 2 | 3;
  actTitle: string;
  title: string;
  subtitle: string;
  kind: StoryChapterKind;
  minLevel: number;
  requiredRank?: NinjaRank;
  prerequisiteChapterId?: string;
  unlockNote?: string;
  narrativeIntro: string;
  narrativeOutro: string;
  rewardXp: number;
  rewardGold: number;
  rewardTp: number;
  rewardReputation: number;
  rewardScrolls?: number;
  rewardJiwaChakra?: number;
  handSignRounds?: HandSignRoundSpec[];
  politicalDilemmas?: PoliticalDilemmaSpec[];
  politicalPassTotal?: number; // minimum sum of 3 meters (start at 50 each = 150)
  huntBattle?: {
    title: string;
    subtitle: string;
    backdrop: BattleBackdrop;
    monsterClass: string;
    weaknessElement: ElementType;
    breakablePart: string;
    enemies: EnemyTemplate[];
  };
}

export const STORY_CHAPTERS: StoryChapterDef[] = [
  // =========================================================
  // BABAK I — PERJALANAN SHINOBI TERPILIH (SYARAT UJIAN CHUNIN)
  // =========================================================
  {
    id: 'story_1',
    chapterNumber: 1,
    act: 1,
    actTitle: 'Babak I · Kebangkitan Shinobi Terpilih',
    title: 'Bab 1: Panggilan Menara Kage & Ujian Segel Dasar',
    subtitle: 'Ujian Hand Sign · Membuktikan Bakat Cakra Pilihan Desa',
    kind: 'hand_sign',
    minLevel: 1,
    unlockNote: 'Terbuka sejak awal · Bagian syarat Ujian Chunin',
    narrativeIntro:
      'Kage Desa Pemburu memanggilmu secara rahasia ke puncak Menara Penjaga Rimba. Aliran Urat Bumi di bawah lembah mulai bergejolak, membuat satwa Rimba Pemburu menyerap chakra liar dan mengamuk. Sebelum dipercaya memimpin ekspedisi dan menjadi penerus Kage, Dewan Penguji menuntut ketepatan Segel Tangan (Hand Sign) murnimu.',
    narrativeOutro:
      'Aliran chakramu menyala stabil tanpa cela! Tetua Penguji mengangguk hormat dan menandai gulungan namamu sebagai Shinobi Penjaga Rimba Pilihan Dewan.',
    rewardXp: 280,
    rewardGold: 450,
    rewardTp: 35,
    rewardReputation: 15,
    handSignRounds: [
      {
        jutsuTitle: 'Segel Pembuka: Lentera Desa Pemburu',
        description: 'Rangkai 3 segel dasar dengan cepat untuk menyalakan lentera penguji.',
        sequence: ['mi', 'hitsuji', 'tora'],
        timeLimitSec: 18,
      },
      {
        jutsuTitle: 'Segel Penangkis: Arus Angin Rimba',
        description: 'Tahan pusaran chakra uji dengan rangkaian 3 segel kelincahan.',
        sequence: ['u', 'tori', 'ne'],
        timeLimitSec: 16,
      },
      {
        jutsuTitle: 'Segel Pengesahan: Sumpah Penjaga Rimba',
        description: 'Rangkai 4 segel harmonis untuk mengunci lencana Shinobi Pemburu Terpilih.',
        sequence: ['tatsu', 'mi', 'uma', 'tora'],
        timeLimitSec: 18,
      },
    ],
  },
  {
    id: 'story_2',
    chapterNumber: 2,
    act: 1,
    actTitle: 'Babak I · Kebangkitan Shinobi Terpilih',
    title: 'Bab 2: Sidang Dewan Tetua & Krisis Perbatasan',
    subtitle: 'Ujian Politik Desa · Menjaga Keseimbangan 3 Pilar Kekuasaan',
    kind: 'politik',
    minLevel: 8,
    prerequisiteChapterId: 'story_1',
    unlockNote: 'Wajib selesai untuk membuka Ujian Chunin',
    narrativeIntro:
      'Menjadi kandidat Kage bukan sekadar kuat di medan perburuan. Di Balai Dewan Tetua Desa Pemburu, tiga faksi berdebat soal lonjakan satwa bermuatan chakra liar di perbatasan, anggaran bengkel senjata, dan utusan desa sekutu. Keputusanmu akan dinilai langsung oleh Dewan!',
    narrativeOutro:
      'Dewan Tetua memuji ketenangan diplomasimu. Meski tiap faksi punya kepentingan sendiri, keputusanmu menjaga Desa Pemburu tetap bersatu!',
    rewardXp: 780,
    rewardGold: 1100,
    rewardTp: 70,
    rewardReputation: 25,
    politicalPassTotal: 165,
    politicalDilemmas: [
      {
        id: 'pol_1_1',
        speaker: 'Tetua Kurosawa',
        role: 'Panglima Pertahanan Desa',
        situation:
          'Jejak cakar monster raksasa ditemukan di Hutan Bambu Utara. Jika kita mengerahkan seluruh pasukan patroli ke hutan, pasar desa akan minim penjagaan malam.',
        choices: [
          {
            label: 'Bentuk Regu Pemburu Gabungan & Pos Jaga Warga',
            summary: 'Bagi tim elit ke hutan dan latih relawan warga menjaga gerbang.',
            keamananDelta: 12,
            rakyatDelta: 8,
            aliansiDelta: 4,
            councilResponse: 'Keputusan seimbang! Pertahanan hutan dan gerbang warga terjaga bersama.',
          },
          {
            label: 'Tarik Semua Pasukan ke Tembok Dalam',
            summary: 'Utamakan keamanan bangsawan dan biarkan jalur dagang ditutup.',
            keamananDelta: 14,
            rakyatDelta: -10,
            aliansiDelta: -6,
            councilResponse: 'Tembok dalam aman, namun pedagang dan petani di luar gerbang mengeluh keras.',
          },
          {
            label: 'Minta Bantuan Pengintai dari Desa Kabut Sekutu',
            summary: 'Tawarkan akses tambang besi dengan imbalan dukungan pasukan pengintai.',
            keamananDelta: 6,
            rakyatDelta: 2,
            aliansiDelta: 14,
            councilResponse: 'Desa sekutu menghargai kepercayaanmu dan langsung mengirim regu pengintai.',
          },
        ],
      },
      {
        id: 'pol_1_2',
        speaker: 'Nyonya Kaede',
        role: 'Ketua Serikat Pedagang & Rakyat',
        situation:
          'Harga ramuan penyembuh dan baja kunai melonjak akibat ancaman monster. Para pandai besi meminta subsidi kas desa, sementara Tetua Anggaran ingin menyimpannya untuk perang.',
        choices: [
          {
            label: 'Subsidi Pandai Besi dengan Syarat Harga Wajar',
            summary: 'Buka kas darurat untuk produksi perlengkapan pemburu & stabilkan harga.',
            keamananDelta: 8,
            rakyatDelta: 14,
            aliansiDelta: 2,
            councilResponse: 'Rakyat bersorak! Harga ramuan turun dan bengkel senjata bekerja penuh.',
          },
          {
            label: 'Sita Paksa Stok Ramuan untuk Militer Saja',
            summary: 'Pastikan shinobi mendapat stok penuh tanpa mempedulikan warga sipil.',
            keamananDelta: 12,
            rakyatDelta: -14,
            aliansiDelta: -2,
            councilResponse: 'Gudang militer penuh, tetapi kepercayaan warga merosot tajam.',
          },
          {
            label: 'Buka Jalur Dagang Baru bersama Desa Sekutu',
            summary: 'Impor herbal penyembuh lewat perjanjian dagang bebas pajak.',
            keamananDelta: 2,
            rakyatDelta: 8,
            aliansiDelta: 12,
            councilResponse: 'Arus pasokan stabil dan hubungan diplomatik dengan desa tetangga menguat.',
          },
        ],
      },
      {
        id: 'pol_1_3',
        speaker: 'Utusan Daimyo',
        role: 'Perwakilan Istana Negeri Api',
        situation:
          'Istana menuntut laporan jujur mengenai kemunculan monster raksasa bermuatan chakra liar di sekitar Rimba Pemburu. Menyembunyikan kabar ini bisa membuat dana desa dicabut, namun mengaku lemah akan mengundang desa musuh.',
        choices: [
          {
            label: 'Laporkan Fakta Lengkap beserta Rencana Perburuan Resmi',
            summary: 'Tunjukkan transparansi dan tekad desa menaklukkan monster sendiri.',
            keamananDelta: 8,
            rakyatDelta: 8,
            aliansiDelta: 12,
            councilResponse: 'Utusan Daimyo terkesan oleh keberanian dan keterbukaan calon Kage ini!',
          },
          {
            label: 'Tutup-Tutupi Insiden demi Reputasi Sesaat',
            summary: 'Klaim perbatasan sepenuhnya damai tanpa gangguan.',
            keamananDelta: -6,
            rakyatDelta: -6,
            aliansiDelta: -12,
            councilResponse: 'Mata-mata istana sudah mencium jejak monster; Dewan menilai langkah ini gegabah.',
          },
          {
            label: 'Undang Pengamat Istana Menyaksikan Perburuan',
            summary: 'Jadikan perburuan monster sebagai panggung pembuktian kekuatan desa.',
            keamananDelta: 6,
            rakyatDelta: 4,
            aliansiDelta: 14,
            councilResponse: 'Langkah politik cerdas! Istana menjanjikan penghargaan besar jika perburuan sukses.',
          },
        ],
      },
    ],
  },
  {
    id: 'story_3',
    chapterNumber: 3,
    act: 1,
    actTitle: 'Babak I · Kebangkitan Shinobi Terpilih',
    title: 'Bab 3: Perburuan Perdana — Kaki Biru Penguasa Lembah',
    subtitle: 'Perburuan Monster Besar Pertama · Syarat Akhir Ujian Chunin',
    kind: 'perburuan',
    minLevel: 15,
    prerequisiteChapterId: 'story_2',
    unlockNote: 'Menyelesaikan Bab 3 membuka akses Ujian Chunin (Min Lv.20)!',
    narrativeIntro:
      'Lonceng darurat Desa Pemburu berdentang! Kaki Biru — Beruang Baja Rimba berlapis pelat tulang biru yang baru saja menyerap getah chakra liar — menerobos perbatasan hutan bambu. Pimpin regu perburuanmu dan tumbangkan monster besar pertamamu!',
    narrativeOutro:
      'Kaki Biru akhirnya roboh dengan cakar bajanya retak! Jalur pasokan hutan kembali aman dan warga Desa Pemburu bersorak meneriakkan namamu. Dewan Tetua resmi merestui kelayakanmu mengikuti Ujian Chunin di Level 20!',
    rewardXp: 1850,
    rewardGold: 2600,
    rewardTp: 140,
    rewardReputation: 35,
    rewardScrolls: 1,
    huntBattle: {
      title: 'Kisah Bab 3 · Perburuan Kaki Biru',
      subtitle: 'Beruang Baja Rimba menerobos Hutan Bambu! Pecahkan Zirah Bahu & Lengan Cakar Birunya!',
      backdrop: 'forest',
      monsterClass: 'Beruang Zirah Rimba · ★1',
      weaknessElement: 'api',
      breakablePart: 'Moncong & Lengan Cakar Biru',
      enemies: [
        {
          id: 'story_boss_magnamaru',
          name: 'Kaki Biru · Penguasa Lembah',
          level: 17,
          element: 'air',
          visualType: 'ginkotsu',
          monsterRigSpecies: 'magnamaru',
          isBoss: true,
          hdPortraitUrl: MHR_STORY_BOSS_PORTRAITS.magnamaru,
          maxHp: 1950,
          maxCp: 620,
          attack: 120,
          defense: 44,
          speed: 25,
          critChance: 15,
          dodgeChance: 8,
          jutsuIds: ['air_naga_tsunami', 'tanah_gempa_bumi', 'tai_seribu_bayangan'],
        },
      ],
    },
  },

  // =========================================================
  // BABAK II — INTRIG KLAN & EKSPEDISI PEMBURU (SYARAT JOUNIN)
  // =========================================================
  {
    id: 'story_4',
    chapterNumber: 4,
    act: 2,
    actTitle: 'Babak II · Ujian Pemimpin & Pemburu Agung',
    title: 'Bab 4: Segel Terlarang Menara Urat Bumi',
    subtitle: 'Ujian Hand Sign Tingkat Lanjut · Menstabilkan Celah Chakra Liar',
    kind: 'hand_sign',
    minLevel: 22,
    requiredRank: 'Chunin',
    prerequisiteChapterId: 'story_3',
    unlockNote: 'Butuh Pangkat Chunin · Bagian syarat Ujian Jounin',
    narrativeIntro:
      'Sebagai Chunin terpilih Desa Pemburu, kamu dikirim ke Menara Segel Kuno yang mulai retak akibat luapan energi Urat Bumi. Hanya shinobi dengan hafalan Hand Sign tingkat tinggi yang mampu merajut kembali segel lima arah sebelum arus chakra liar memicu badai petir di puncak.',
    narrativeOutro:
      'Lingkaran segel emas menutup retakan menara dengan sempurna! Para tetua segel mengaku belum pernah melihat kecepatan jari sepresisi ini sejak era Kage Pertama.',
    rewardXp: 2900,
    rewardGold: 4200,
    rewardTp: 210,
    rewardReputation: 35,
    handSignRounds: [
      {
        jutsuTitle: 'Segel Penahan: Dinding Empat Penjuru',
        description: 'Rangkai 4 segel pelindung secara berurutan tanpa salah.',
        sequence: ['ushi', 'inu', 'tatsu', 'mi'],
        timeLimitSec: 17,
      },
      {
        jutsuTitle: 'Segel Penetral: Arus Kilat Surgawi',
        description: 'Alirkan energi petir liar ke tanah lewat 4 segel cepat.',
        sequence: ['saru', 'tatsu', 'ne', 'tori'],
        timeLimitSec: 16,
      },
      {
        jutsuTitle: 'Segel Agung: Penutup Celah Urat Bumi',
        description: 'Kunci retakan dengan 5 segel tingkat Jounin!',
        sequence: ['i', 'inu', 'tori', 'saru', 'hitsuji'],
        timeLimitSec: 20,
      },
    ],
  },
  {
    id: 'story_5',
    chapterNumber: 5,
    act: 2,
    actTitle: 'Babak II · Ujian Pemimpin & Pemburu Agung',
    title: 'Bab 5: Konklaf Lima Klan & Intrik Kandidat',
    subtitle: 'Ujian Politik Tingkat Tinggi · Merebut Dukungan Mayoritas Klan',
    kind: 'politik',
    minLevel: 28,
    requiredRank: 'Chunin',
    prerequisiteChapterId: 'story_4',
    unlockNote: 'Wajib selesai untuk membuka Ujian Jounin',
    narrativeIntro:
      'Kabar bahwa dirimu diunggulkan sebagai Kandidat Kage memicu manuver politik dari Klan Garis Darah bangsawan dan komandan ANBU. Di Konklaf Lima Klan, setiap kebijakanmu diuji di hadapan para pemimpin paling keras kepala di desa.',
    narrativeOutro:
      'Keempat ketua klan utama berdiri memberi hormat! Suaramu kini diakui di meja politik tertinggi Desa Pemburu.',
    rewardXp: 4200,
    rewardGold: 6200,
    rewardTp: 280,
    rewardReputation: 45,
    politicalPassTotal: 172,
    politicalDilemmas: [
      {
        id: 'pol_2_1',
        speaker: 'Tuan Raiden',
        role: 'Kepala Klan Bangsawan Petir',
        situation:
          'Klan bangsawan menuntut hak monopoli atas material langka hasil perburuan monster demi memperkuat pasukan pribadi klan mereka.',
        choices: [
          {
            label: 'Bagikan Material Berdasarkan Kontribusi Perburuan Terbuka',
            summary: 'Semua shinobi & klan mendapat bagian adil sesuai jasa di lapangan.',
            keamananDelta: 10,
            rakyatDelta: 12,
            aliansiDelta: 6,
            councilResponse: 'Para pemburu desa dan klan menengah mendukung penuh sistem meritokrasi ini!',
          },
          {
            label: 'Serahkan Monopoli ke Klan Bangsawan',
            summary: 'Beli suara politik klan bangsawan dengan mengorbankan pemburu biasa.',
            keamananDelta: -4,
            rakyatDelta: -14,
            aliansiDelta: 8,
            councilResponse: 'Klan bangsawan puas, tetapi moral para pemburu desa anjlok.',
          },
          {
            label: 'Bentuk Bengkel Tempa Bersama Antar-Klan di Bawah Kage',
            summary: 'Satukan ahli tempa setiap klan untuk menciptakan senjata pertahanan desa.',
            keamananDelta: 14,
            rakyatDelta: 6,
            aliansiDelta: 10,
            councilResponse: 'Langkah negarawan sejati! Persenjataan desa melonjak tanpa memicu perpecahan.',
          },
        ],
      },
      {
        id: 'pol_2_2',
        speaker: 'Komandan Kuro',
        role: 'Pemimpin Pasukan Rahasia ANBU',
        situation:
          'Intelijen menemukan mata-mata desa rival menyusup sebagai pedagang pengungsi. Penangkapan brutal bisa merusak aliansi, tetapi pembiaran berisiko membocorkan titik lemah tembok.',
        choices: [
          {
            label: 'Operasi Senyap: Awasi & Umpan Informasi Palsu',
            summary: 'Tangkap diam-diam tanpa menyakiti pengungsi sipil yang tak bersalah.',
            keamananDelta: 14,
            rakyatDelta: 8,
            aliansiDelta: 8,
            councilResponse: 'Komandan ANBU tersenyum tipis: "Siasat layak seorang calon Kage."',
          },
          {
            label: 'Usir Seluruh Pengungsi dari Wilayah Desa',
            summary: 'Tutup gerbang total bagi pendatang luar.',
            keamananDelta: 8,
            rakyatDelta: -12,
            aliansiDelta: -14,
            councilResponse: 'Desa sekutu mengecam pengusiran warga tak bersalah tersebut.',
          },
          {
            label: 'Konfrontasi Terbuka di Hadapan Utusan Desa Rival',
            summary: 'Paksa desa rival mengakui pelanggaran dan bayar kompensasi damai.',
            keamananDelta: 6,
            rakyatDelta: 6,
            aliansiDelta: 12,
            councilResponse: 'Tekanan diplomatikmu memaksa rival mundur dan menghormati kedaulatan desa.',
          },
        ],
      },
      {
        id: 'pol_2_3',
        speaker: 'Tetua Senju',
        role: 'Penasihat Utama Menara Kage',
        situation:
          'Harimau Petir raksasa Surya Guntur telah bersarang di Puncak Badai dan mengganggu jaringan sinyal desa. Bagaimana strategi pengerahan desa yang kamu pilih?',
        choices: [
          {
            label: 'Pimpin Langsung Tim Pemburu Elit ke Puncak Badai',
            summary: 'Buktikan kepemimpinan di garis depan bersama rekan terbaikmu.',
            keamananDelta: 12,
            rakyatDelta: 12,
            aliansiDelta: 8,
            councilResponse: 'Seluruh Balai Dewan bergemuruh mendukung keberanianmu maju di barisan terdepan!',
          },
          {
            label: 'Kirim Pasukan Genin sebagai Umpan Awal',
            summary: 'Hemat tenaga elit meski membahayakan shinobi muda.',
            keamananDelta: -8,
            rakyatDelta: -16,
            aliansiDelta: -8,
            councilResponse: 'Dewan mengecam keras taktik yang mengorbankan generasi muda desa!',
          },
          {
            label: 'Koordinasi Serangan Terpadu dengan Perangkap Elemen Tanah',
            summary: 'Kerahkan tim logistik memasang penangkal petir sebelum perburuan dimulai.',
            keamananDelta: 14,
            rakyatDelta: 6,
            aliansiDelta: 10,
            councilResponse: 'Persiapan matang yang meminimalkan korban dan menjamin kemenangan tim.',
          },
        ],
      },
    ],
  },
  {
    id: 'story_6',
    chapterNumber: 6,
    act: 2,
    actTitle: 'Babak II · Ujian Pemimpin & Pemburu Agung',
    title: 'Bab 6: Ekspedisi Puncak Badai — Surya Guntur',
    subtitle: 'Perburuan Monster Story · Syarat Akhir Ujian Jounin (Min Lv.40)',
    kind: 'perburuan',
    minLevel: 34,
    requiredRank: 'Chunin',
    prerequisiteChapterId: 'story_5',
    unlockNote: 'Menyelesaikan Bab 6 membuka akses Ujian Jounin (Min Lv.40)!',
    narrativeIntro:
      'Petir biru-emas menyambar tanpa henti di Puncak Badai! Surya Guntur — Harimau Petir Puncak yang menyerap luapan chakra badai — mengaum menantang langit. Tumbangkan penguasa guntur ini untuk membuktikan bahwa dirimu pantas mengikuti Ujian Jounin!',
    narrativeOutro:
      'Guntur akhirnya mereda saat Surya Guntur tersungkur! Percikan kilat emas memudar dari surainya yang retak. Kage menandatangani surat rekomendasi resmi: kamu kini memenuhi syarat Story untuk Ujian Jounin di Level 40!',
    rewardXp: 6800,
    rewardGold: 9800,
    rewardTp: 420,
    rewardReputation: 55,
    rewardScrolls: 1,
    rewardJiwaChakra: 2,
    huntBattle: {
      title: 'Kisah Bab 6 · Perburuan Surya Guntur Puncak Badai',
      subtitle: 'Harimau Petir Puncak dalam wujud Badai Penuh! Waspadai sambaran pingsannya!',
      backdrop: 'volcano',
      monsterClass: 'Harimau Petir Puncak · ★4',
      weaknessElement: 'angin',
      breakablePart: 'Taring Petir & Surai Bermuatan',
      enemies: [
        {
          id: 'story_boss_raijinga',
          name: 'Surya Guntur · Puncak Badai',
          level: 37,
          element: 'petir',
          visualType: 'orochi_boss',
          monsterRigSpecies: 'raijinga',
          isBoss: true,
          hdPortraitUrl: MHR_STORY_BOSS_PORTRAITS.raijinga,
          maxHp: 5600,
          maxCp: 1200,
          attack: 265,
          defense: 92,
          speed: 44,
          critChance: 22,
          dodgeChance: 14,
          jutsuIds: ['petir_badai_langit', 'petir_naga_kirin', 'petir_roh_dewa'],
        },
      ],
    },
  },

  // =========================================================
  // BABAK III — KANDIDAT KAGE & GEJOLAK URAT BUMI
  // =========================================================
  {
    id: 'story_7',
    chapterNumber: 7,
    act: 3,
    actTitle: 'Babak III · Jalan Kandidat Kage',
    title: 'Bab 7: Sumpah Kandidat Kage & Segel Lima Elemen',
    subtitle: 'Ujian Gabungan Politik + Hand Sign Agung untuk Jounin',
    kind: 'gabungan',
    minLevel: 40,
    requiredRank: 'Jounin',
    prerequisiteChapterId: 'story_6',
    unlockNote: 'Khusus Jounin · Ujian Gabungan Politik & Segel 5 Elemen',
    narrativeIntro:
      'Sebagai Jounin baru yang telah menaklukkan Puncak Badai, kamu berdiri di hadapan Sidang Paripurna Desa Pemburu. Sebelum menerima Jubah Kandidat Kage, kamu harus meredakan krisis koalisi lima desa sekaligus merapal Segel Agung Lima Elemen tanpa kesalahan!',
    narrativeOutro:
      'Suara bulat Dewan dan kilau lima elemen menyatu di puncak menara! Tinggal satu rintangan terakhir sebelum namamu diabadikan sebagai Kandidat Kage sejati.',
    rewardXp: 9500,
    rewardGold: 14000,
    rewardTp: 580,
    rewardReputation: 70,
    rewardScrolls: 2,
    politicalPassTotal: 170,
    politicalDilemmas: [
      {
        id: 'pol_3_1',
        speaker: 'Kage Desa Pemburu',
        role: 'Pemimpin Tertinggi Desa',
        situation:
          'Raja Bara Purba terbangun dari tidur panjang di kawah Urat Bumi dan mendekati seluruh lembah. Desa-desa tetangga saling curiga siapa yang akan memimpin aliansi pertahanan.',
        choices: [
          {
            label: 'Ajukan Dewan Komando Bersama & Pimpin Barisan Penyerang',
            summary: 'Hargai martabat semua desa sambil mengambil risiko terberat di depan.',
            keamananDelta: 14,
            rakyatDelta: 12,
            aliansiDelta: 16,
            councilResponse: 'Semua utusan desa bangkit bertepuk tangan — inilah jiwa seorang Kage!',
          },
          {
            label: 'Tuntut Seluruh Desa Tunduk Mutlak pada Desa Pemburu',
            summary: 'Paksakan komando tunggal dengan ancaman militer.',
            keamananDelta: 6,
            rakyatDelta: -6,
            aliansiDelta: -16,
            councilResponse: 'Beberapa utusan hampir meninggalkan ruangan karena sikap arogan tersebut.',
          },
        ],
      },
      {
        id: 'pol_3_2',
        speaker: 'Kepala Medis & Evakuasi',
        role: 'Pelindung Warga Sipil',
        situation:
          'Abu vulkanik mulai turun ke desa. Kita bisa menyalurkan cakra pelindung ke kubah evakuasi warga atau memusatkannya untuk senjata meriam cakra di benteng.',
        choices: [
          {
            label: 'Prioritaskan Kubah Evakuasi Warga & Andalkan Regu Pemburu Elit',
            summary: 'Keselamatan warga adalah harga mati; biar pemburu elit menjatuhkan naga.',
            keamananDelta: 10,
            rakyatDelta: 18,
            aliansiDelta: 10,
            councilResponse: 'Warga menangis haru; tekad seluruh shinobi berkobar dua kali lipat!',
          },
          {
            label: 'Korbankan Kubah Warga demi Meriam Cakra Penuh',
            summary: 'Utamakan daya hancur walau penduduk terpapar abu panas.',
            keamananDelta: 10,
            rakyatDelta: -18,
            aliansiDelta: -8,
            councilResponse: 'Kage menggeleng tegas: "Desa bukanlah batu benteng, melainkan rakyatnya!"',
          },
        ],
      },
    ],
    handSignRounds: [
      {
        jutsuTitle: 'Segel Agung Kandidat Kage: Harmoni Lima Elemen',
        description: 'Rangkai 5 segel sakral untuk menyatukan cakra Api, Air, Petir, Angin, dan Tanah!',
        sequence: ['tora', 'tatsu', 'saru', 'tori', 'ushi'],
        timeLimitSec: 20,
      },
    ],
  },
  {
    id: 'story_8',
    chapterNumber: 8,
    act: 3,
    actTitle: 'Babak III · Jalan Kandidat Kage',
    title: 'Bab 8: Gejolak Urat Bumi — Raja Bara Purba',
    subtitle: 'Perburuan Klimaks Penjaga Rimba · Pengukuhan Kandidat Kage',
    kind: 'perburuan',
    minLevel: 44,
    requiredRank: 'Jounin',
    prerequisiteChapterId: 'story_7',
    unlockNote: 'Menyelesaikan Bab 8 mengukuhkan gelar resmi Kandidat Kage!',
    narrativeIntro:
      'Langit di atas Desa Pemburu memerah membara! Raja Bara Purba — Naga Urat Bumi yang memicu gejolak chakra liar di seluruh Rimba Pemburu — menukik turun dengan sayap magma menyala. Tumbangkan sang Naga Purba di hadapan seluruh aliansi untuk dinobatkan sebagai Kandidat Kage!',
    narrativeOutro:
      'Raungan terakhir Raja Bara Purba sirna bersama tenangnya aliran Urat Bumi dan terbitnya fajar keemasan! Di alun-alun Desa Pemburu, Kage menyematkan lencana resmi KANDIDAT KAGE di bahumu. Namamu kini terukir dalam sejarah Legenda Shinobi!',
    rewardXp: 16500,
    rewardGold: 24000,
    rewardTp: 900,
    rewardReputation: 120,
    rewardScrolls: 3,
    rewardJiwaChakra: 5,
    huntBattle: {
      title: 'Kisah Bab 8 · Raja Bara Purba (Klimaks)',
      subtitle: 'Naga Urat Bumi Penguasa Kawah! Pecahkan Mahkota Tanduk & Sayap Magmanya!',
      backdrop: 'volcano',
      monsterClass: 'Naga Urat Bumi · ★5',
      weaknessElement: 'air',
      breakablePart: 'Mahkota Tanduk & Sayap Magma',
      enemies: [
        {
          id: 'story_boss_crimson_wyvern',
          name: 'Raja Bara Purba · Naga Urat Bumi',
          level: 46,
          element: 'api',
          visualType: 'shogun_boss',
          monsterRigSpecies: 'naga_merah',
          isBoss: true,
          hdPortraitUrl: MHR_STORY_BOSS_PORTRAITS.crimsonWyvern,
          maxHp: 9400,
          maxCp: 1800,
          attack: 360,
          defense: 122,
          speed: 52,
          critChance: 26,
          dodgeChance: 15,
          jutsuIds: ['api_matahari_jounin', 'tanah_meteor_kuno', 'api_ledakan_neraka', 'tai_segel_yinyang'],
        },
      ],
    },
  },
];

export const STORY_CHAPTER_BY_ID: Record<string, StoryChapterDef> = Object.fromEntries(
  STORY_CHAPTERS.map((c) => [c.id, c])
);

export function createFreshStoryProgress(): StoryProgressState {
  return {
    completedChapterIds: [],
    kageReputation: 0,
    councilScore: 0,
    handSignBestStreak: 0,
    kageCandidateUnlocked: false,
  };
}

export function normalizeStoryProgress(
  raw?: Partial<StoryProgressState> | null
): StoryProgressState {
  const base = createFreshStoryProgress();
  if (!raw) return base;
  const completed = Array.isArray(raw.completedChapterIds)
    ? Array.from(new Set(raw.completedChapterIds.filter((id) => Boolean(STORY_CHAPTER_BY_ID[id]))))
    : [];
  return {
    completedChapterIds: completed,
    kageReputation: Math.max(0, Math.floor(raw.kageReputation ?? 0)),
    councilScore: Math.max(0, Math.floor(raw.councilScore ?? 0)),
    handSignBestStreak: Math.max(0, Math.floor(raw.handSignBestStreak ?? 0)),
    kageCandidateUnlocked: Boolean(raw.kageCandidateUnlocked || completed.includes('story_8')),
  };
}

export function hasCompletedChuninStory(profile: NinjaProfile): boolean {
  const sp = normalizeStoryProgress(profile.storyProgress);
  return CHUNIN_REQUIRED_STORY_IDS.every((id) => sp.completedChapterIds.includes(id));
}

export function hasCompletedJouninStory(profile: NinjaProfile): boolean {
  const sp = normalizeStoryProgress(profile.storyProgress);
  return JOUNIN_REQUIRED_STORY_IDS.every((id) => sp.completedChapterIds.includes(id));
}

export function getChuninStoryProgressCount(profile: NinjaProfile): { done: number; total: number } {
  const sp = normalizeStoryProgress(profile.storyProgress);
  const done = CHUNIN_REQUIRED_STORY_IDS.filter((id) => sp.completedChapterIds.includes(id)).length;
  return { done, total: CHUNIN_REQUIRED_STORY_IDS.length };
}

export function getJouninStoryProgressCount(profile: NinjaProfile): { done: number; total: number } {
  const sp = normalizeStoryProgress(profile.storyProgress);
  const done = JOUNIN_REQUIRED_STORY_IDS.filter((id) => sp.completedChapterIds.includes(id)).length;
  return { done, total: JOUNIN_REQUIRED_STORY_IDS.length };
}

export function isStoryChapterUnlocked(
  chapter: StoryChapterDef,
  profile: NinjaProfile,
  hasRankFn: (current: NinjaRank, req?: NinjaRank) => boolean
): { unlocked: boolean; reason?: string } {
  const sp = normalizeStoryProgress(profile.storyProgress);
  if (chapter.prerequisiteChapterId && !sp.completedChapterIds.includes(chapter.prerequisiteChapterId)) {
    const prev = STORY_CHAPTER_BY_ID[chapter.prerequisiteChapterId];
    return {
      unlocked: false,
      reason: `Selesaikan ${prev ? prev.title : 'bab sebelumnya'} terlebih dahulu`,
    };
  }
  if (chapter.requiredRank && !hasRankFn(profile.rank, chapter.requiredRank)) {
    return {
      unlocked: false,
      reason: `Butuh Pangkat ${chapter.requiredRank}`,
    };
  }
  if (profile.level < chapter.minLevel) {
    return {
      unlocked: false,
      reason: `Butuh Level ${chapter.minLevel}`,
    };
  }
  return { unlocked: true };
}

export function getNextStoryChapter(profile: NinjaProfile): StoryChapterDef | null {
  const sp = normalizeStoryProgress(profile.storyProgress);
  return STORY_CHAPTERS.find((c) => !sp.completedChapterIds.includes(c.id)) ?? null;
}

export function buildStoryHuntBattleConfig(chapter: StoryChapterDef): BattleConfig | null {
  if (!chapter.huntBattle) return null;
  const storyRigMap: Record<string, { species: 'magnamaru' | 'raijinga' | 'naga_merah'; part: string }> = {
    story_3: { species: 'magnamaru', part: 'Moncong & Lengan Cakar Biru' },
    story_6: { species: 'raijinga', part: 'Taring Petir & Surai Bermuatan' },
    story_8: { species: 'naga_merah', part: 'Mahkota Tanduk & Sayap Magma' },
  };
  const rigInfo = storyRigMap[chapter.id];
  const enrichedEnemies = chapter.huntBattle.enemies.map((e) =>
    e.isBoss && rigInfo
      ? {
          ...e,
          monsterRigSpecies: e.monsterRigSpecies ?? rigInfo.species,
          monsterSize: 'large' as const,
          breakablePartLabel: e.breakablePartLabel ?? rigInfo.part,
        }
      : e
  );
  return {
    title: chapter.huntBattle.title,
    subtitle: chapter.huntBattle.subtitle,
    backdrop: chapter.huntBattle.backdrop,
    enemies: enrichedEnemies,
    allowParty: true,
    allowItems: true,
    canAutoRepeat: false,
    rewardXp: chapter.rewardXp,
    rewardGold: chapter.rewardGold,
    rewardTp: chapter.rewardTp,
    rewardScrolls: chapter.rewardScrolls ?? 0,
    rewardJiwaChakra: chapter.rewardJiwaChakra ?? 0,
    source: { type: 'story', chapterId: chapter.id },
  };
}
