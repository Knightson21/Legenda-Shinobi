export type EvidenceTag =
  | 'VERIFIED FACT'
  | 'VISUAL OBSERVATION'
  | 'TECHNICAL INTERPRETATION'
  | 'HYPOTHESIS';

export const EVIDENCE_TAG_META: Record<
  EvidenceTag,
  { label: string; color: string; desc: string }
> = {
  'VERIFIED FACT': {
    label: 'VERIFIED FACT',
    color: '#15803D',
    desc: 'Terdokumentasi langsung dari wawancara staf, buku resmi, atau catatan mangaka.',
  },
  'VISUAL OBSERVATION': {
    label: 'VISUAL OBSERVATION',
    color: '#0284C7',
    desc: 'Teramati langsung pada frame/adegan anime yang dirilis tanpa mengklaim detail internal.',
  },
  'TECHNICAL INTERPRETATION': {
    label: 'TECHNICAL INTERPRETATION',
    color: '#B45309',
    desc: 'Rekonstruksi teknis berdasarkan standar produksi hybrid 2D/3D dan prinsip animasi.',
  },
  HYPOTHESIS: {
    label: 'HYPOTHESIS',
    color: '#7E22CE',
    desc: 'Hipotesis arsitektur atau adaptasi konsep untuk mesin game 2D berbasis JavaScript.',
  },
};

export interface StyleLibraryFolder {
  code: string;
  folder: string;
  title: string;
  selectedForGame: boolean;
  items: {
    name: string;
    selected: boolean;
    summary: string;
    application: string;
  }[];
}

export const ANIME_STYLE_LIBRARY_FOLDERS: StyleLibraryFolder[] = [
  {
    code: '01',
    folder: '01_CLASSIC_ANIME',
    title: 'Klasik & Akar Estetika',
    selectedForGame: false,
    items: [
      {
        name: 'Retro_80s_90s',
        selected: false,
        summary: 'Grain seluloid lembut, palet muted, dan proporsi realistis era OVA.',
        application: 'Referensi historis kontras bayangan; tidak dipakai sebagai gaya utama.',
      },
      {
        name: 'Traditional_Ninja',
        selected: true,
        summary: 'Siluet shinobi klasik (ikat kepala pelat logam, perban paha, syal panjang, gulungan).',
        application: 'Dipertahankan sebagai DNA kostum & atribut asli Legenda Shinobi.',
      },
      {
        name: 'Classic_Shonen',
        selected: false,
        summary: 'Pose heroik ikonik dan garis aksi tegas ala shonen awal 2000-an.',
        application: 'Diperbarui ke proporsi Modern Shonen yang lebih tajam & ramping.',
      },
    ],
  },
  {
    code: '02',
    folder: '02_MODERN_ANIME',
    title: 'Modern Shonen & Sakuga (Pilar Utama)',
    selectedForGame: true,
    items: [
      {
        name: 'Modern_Shonen',
        selected: true,
        summary: 'Mata tajam berlapis refleksi ganda, rahang tegas, siluet kostum presisi dan bersih.',
        application: 'Identitas inti seluruh potret Bust-Up HD dan ilustrasi Full-Body Legenda Shinobi.',
      },
      {
        name: 'Sakuga_Action',
        selected: true,
        summary: 'Key pose ekstrem, dual-rate timing (24fps primary / 60fps secondary), smear & impact frame.',
        application: 'Diterapkan pada rig dual-rate, hitstop 70ms, dan animasi jurus 2.5D.',
      },
      {
        name: 'Semi_Realistic',
        selected: false,
        summary: 'Render kulit dan anatomi mendekati realisme lukis.',
        application: 'Dihindari agar karakter tetap terbaca tajam di skala arena 2D.',
      },
    ],
  },
  {
    code: '03',
    folder: '03_FANTASY',
    title: 'Fantasi & Mitologi',
    selectedForGame: false,
    items: [
      {
        name: 'High_Fantasy',
        selected: false,
        summary: 'Ornamen armor megah dan sihir bercahaya terang ala RPG Barat.',
        application: 'Dibatasi hanya pada aksesori pangkat tinggi agar tema shinobi murni.',
      },
      {
        name: 'Dark_Fantasy',
        selected: true,
        summary: 'Atmosfer malam kontras tinggi (#0B1120) untuk menonjolkan kilau jurus elemen.',
        application: 'Dipakai pada latar belakang arena malam & rim lighting Boss.',
      },
      {
        name: 'Gothic_Fantasy',
        selected: false,
        summary: 'Arsitektur gotik Eropa dan motif kelam.',
        application: 'Tidak digunakan; diganti arsitektur desa shinobi tradisional.',
      },
      {
        name: 'Japanese_Mythology',
        selected: true,
        summary: 'Motif sapuan kuas tinta (sumi-e), awan bergulung, dan segel energi elemen.',
        application: 'Menjadi bahasa visual 5-Layer Elemental Brush VFX pada pertarungan.',
      },
    ],
  },
  {
    code: '04',
    folder: '04_GAME_ART_STYLE',
    title: 'Gaya Produksi Game (Splash Art)',
    selectedForGame: true,
    items: [
      {
        name: 'MMORPG',
        selected: false,
        summary: 'Detail armor ultra-padat untuk model 3D jarak dekat.',
        application: 'Disederhanakan agar siluet 2D terbaca dalam <200ms saat bertarung.',
      },
      {
        name: 'Fighting_Game',
        selected: true,
        summary: 'Kejelasan pose serang, antisipasi cepat, hitstop tegas, dan recovery pendek (7f).',
        application: 'Diimplementasikan pada kurva serangan 18 frame di shinobiRigEngine.',
      },
      {
        name: 'Chibi_SD',
        selected: false,
        summary: 'Proporsi 2–3 kepala bergaya imut.',
        application: 'Diganti penuh ke proporsi atletis 5.5–6 kepala.',
      },
      {
        name: 'Character_Splash_Art',
        selected: true,
        summary: 'Ilustrasi studio resolusi tinggi untuk Full-Body, Bust-Up dialog, dan Cut-In 16:9.',
        application: 'Mode default "Studio Anime HD" di seluruh menu, profil, dan arena.',
      },
    ],
  },
  {
    code: '05',
    folder: '05_RENDERING',
    title: 'Teknik Rendering (Cel + Graphic Ink)',
    selectedForGame: true,
    items: [
      {
        name: 'Cel_Shading',
        selected: true,
        summary: 'Bayangan 2-nada tegas (hard shadow terminator) + rim light elemen kontras tinggi.',
        application: 'Standar utama shading karakter agar pop terhadap latar arena.',
      },
      {
        name: 'Soft_Shading',
        selected: false,
        summary: 'Gradasi lembut menyerupai airbrush.',
        application: 'Hanya dipakai tipis untuk glow atmosferik di belakang karakter.',
      },
      {
        name: 'Hard_Shading',
        selected: true,
        summary: 'Blok bayangan hitam pekat pada lipatan kain dan bawah dagu saat momen klimaks.',
        application: 'Diterapkan pada Cut-In 16:9 dan ekspresi Marah/Serius.',
      },
      {
        name: 'Painterly',
        selected: false,
        summary: 'Sapuan kuas minyak tanpa garis tepi.',
        application: 'Dikhususkan untuk latar belakang arena agar terpisah dari karakter.',
      },
      {
        name: 'Graphic_Ink',
        selected: true,
        summary: 'Garis tepi kuas tinta hitam meruncing (tapered line weight) & percikan tinta VFX.',
        application: 'Aksen utama pada outline karakter, smear bilah, dan jurus elemen.',
      },
    ],
  },
  {
    code: '06',
    folder: '06_ANIMATION',
    title: 'Siklus Animasi & Sakuga VFX',
    selectedForGame: true,
    items: [
      {
        name: 'Idle',
        selected: true,
        summary: 'Napas siklikal dengan syal & rambut tertiup halus (secondary motion 60fps).',
        application: 'Aktif di layar karakter, hub desa, dan jeda giliran arena.',
      },
      {
        name: 'Walk_Run',
        selected: true,
        summary: 'Condong ke depan (shinobi lean) dengan fase lunge cepat menuju lawan.',
        application: 'Terintegrasi dalam transisi lunge serangan & dodge afterimage.',
      },
      {
        name: 'Attack',
        selected: true,
        summary: 'Antisipasi 2f -> Strike + Smear 3f -> Hitstop 70ms -> Follow-through -> Recovery 7f.',
        application: 'Kurva standar serangan senjata & dapat diuji frame-by-frame di Rig Studio.',
      },
      {
        name: 'Skill',
        selected: true,
        summary: 'Aura chakra naik, 2D Cinematic Camera zoom, dan banner 16:9 Jutsu Cut-In.',
        application: 'Otomatis aktif pada jurus kuat, jurus AoE, dan Garis Darah.',
      },
      {
        name: 'Sakuga_VFX',
        selected: true,
        summary: '5-Layer Elemental Brush VFX + ImpactFrame + ScreenShake teredam.',
        application: 'Seluruh 5 elemen + Taijutsu + Garis Darah + Tebasan Senjata.',
      },
    ],
  },
  {
    code: '07',
    folder: '07_ORIGINAL_ART_DIRECTION',
    title: 'Arahan Seni Original Legenda Shinobi',
    selectedForGame: true,
    items: [
      {
        name: 'Character_Design',
        selected: true,
        summary: 'Kontras tegas Shinobi Pria (V-taper, celana tempur) vs Kunoichi Wanita (ramping, rok belah samping, perban paha).',
        application: 'Tersedia dalam 6 aset HD studio + rig hierarkis vektor penuh.',
      },
      {
        name: 'Color_Palette',
        selected: true,
        summary: 'Deep Midnight Navy (#0B1120) + Crimson Seal (#DC2626) + Gold Rank (#FACC15) + 5 aksen elemen.',
        application: 'Konsisten antara UI, karakter, rim light, dan color grading kamera.',
      },
      {
        name: 'Anatomy',
        selected: true,
        summary: 'Proporsi heroik 5.5–6 kepala, kepala bersih untuk 7 ekspresi dialog visual novel.',
        application: 'Siap dipakai langsung untuk sistem Story pada tahap berikutnya.',
      },
      {
        name: 'Equipment',
        selected: true,
        summary: 'Kunai chakra, katana, belati ganda, kipas raksasa, pelindung tulang kering, ikat kepala.',
        application: 'Tercermin pada ilustrasi & 2-layer anti-clipping grip pada rig vektor.',
      },
      {
        name: 'Production_Guidelines',
        selected: true,
        summary: 'Offline-first, zero external URL, fallback otomatis ke SVG, GPU compositor-only, prefers-reduced-motion.',
        application: 'Standar QA aktif untuk seluruh rilis Legenda Shinobi.',
      },
    ],
  },
];

export interface AnimationTechniqueItem {
  id: number;
  name: string;
  evidence: EvidenceTag;
  definition: string;
  visualFunction: string;
  application: string;
  exampleScene: string;
  game2dPotential: string;
  layerSource: 'Frame-by-Frame 2D' | 'Efek Digital / Compositing' | 'Gerakan Kamera' | 'Hybrid';
}

export const ANIMATION_TECHNIQUES_15: AnimationTechniqueItem[] = [
  {
    id: 1,
    name: 'Key Animation (Genga)',
    evidence: 'VERIFIED FACT',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Gambar kunci pose ekstrem (golden poses) yang menentukan siluet, arah gerak, dan ritme aksi.',
    visualFunction: 'Mengunci keterbacaan aksi pada kecepatan tinggi agar mata penonton langsung menangkap niat serangan.',
    application: 'Supervisor animasi (seperti Akira Matsushima) menjaga konsistensi model sheet pada pose kunci meski kamera bergerak cepat.',
    exampleScene: 'Pose kuda-kuda rendah Zenitsu sebelum melesat dan tebasan berputar Tanjiro di Ep. 19.',
    game2dPotential: 'Disimpan sebagai keyframe 24fps stepped pada mesin rig (SHINOBI_RIG_CLIPS) atau key spritesheet.',
  },
  {
    id: 2,
    name: 'In-Between Animation (Douga)',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Frame perantara di antara key poses untuk mengatur kelancaran atau kekasaran transisi gerak.',
    visualFunction: 'Mengontrol rasa kecepatan: sedikit in-between di tengah ayunan menciptakan akselerasi eksplosif.',
    application: 'Banyak in-between di fase persiapan (ease-in) dan sangat sedikit saat tebasan melewati pusat layar.',
    exampleScene: 'Ayunan pedang Rengoku yang melecut seketika setelah ancang-ancang padat melawan Akaza.',
    game2dPotential: 'Diatur lewat kurva interpolasi non-linear (cubic/exponential easing) atau stepped sampling 12–24fps.',
  },
  {
    id: 3,
    name: 'Timing & Spacing',
    evidence: 'TECHNICAL INTERPRETATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Timing adalah durasi aksi dalam jumlah frame; spacing adalah jarak perpindahan antar frame.',
    visualFunction: 'Membedakan serangan berat (spacing rapat lalu loncat jauh) dari kombo lincah (ritme sinkopasi cepat).',
    application: 'Mengombinasikan "on twos" (12fps) untuk pose tegas dengan "on ones" (24fps) saat benturan dan rotasi kamera.',
    exampleScene: 'Duel jarak dekat Tengen Uzui vs Gyutaro dengan kontras jeda tajam dan ledakan tempo tinggi.',
    game2dPotential: 'Dual-Rate Sampler: Primary body 24fps stepped + Secondary cloth/hair 60fps smooth.',
  },
  {
    id: 4,
    name: 'Anticipation (Antisipasi)',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Gerakan menarik mundur atau merendahkan pusat gravitasi sesaat sebelum aksi utama dilepaskan.',
    visualFunction: 'Memberi sinyal visual terbaca (telegraph) sekaligus menyimpan energi potensial sebelum ledakan gerak.',
    application: 'Bahunya ditarik, lutut menekuk, senjata turun sejajar pinggul selama 2–4 frame padat.',
    exampleScene: 'Fase menghirup napas & menurunkan kuda-kuda sebelum Thunderclap and Flash.',
    game2dPotential: 'Fase f0–f2 pada klip serangan 18f; juga memberi telegraph yang adil saat Boss hendak mengeluarkan jurus.',
  },
  {
    id: 5,
    name: 'Follow-Through',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Kelanjutan gerak anggota tubuh, senjata, dan kain setelah titik benturan utama tercapai.',
    visualFunction: 'Menghilangkan kesan kaku/robotik dan menegaskan inersia momentum tebasan.',
    application: 'Bilah senjata terus melintasi tubuh hingga sisi berlawanan sementara bahu berputar mengikuti torsi.',
    exampleScene: 'Ujung haori kotak-kotak dan anting yang terus melambai setelah Tanjiro menyelesaikan tebasan.',
    game2dPotential: 'Fase f6–f11 setelah Hitstop 70ms sebelum masuk recovery pendek 7 frame.',
  },
  {
    id: 6,
    name: 'Overlapping Action',
    evidence: 'TECHNICAL INTERPRETATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Bagian tubuh berbeda mencapai puncak geraknya pada waktu berbeda (keterlambatan fase 2–3 frame).',
    visualFunction: 'Menghasilkan kesan hidup dan bobot kain/rambut yang realistis meski tubuh inti sudah berhenti.',
    application: 'Torso berhenti pada Hitstop, namun syal, rambut kuncir, dan rok tempur masih berayun terlambat 2–3 frame.',
    exampleScene: 'Pita Obi Daki dan rambut panjang Nezuko yang tetap bergelombang di jeda antar benturan.',
    game2dPotential: 'Sudah aktif di shinobiRigEngine.ts: hitstop menahan primary (0x) sementara secondary tetap bergerak (0.3x).',
  },
  {
    id: 7,
    name: 'Squash & Stretch',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Kompresi (squash) saat menekan/mendarat dan peregangan (stretch) saat melesat cepat.',
    visualFunction: 'Menyampaikan elastisitas tumbukan dan kekuatan dorongan kaki tanpa memecah proporsi permanen.',
    application: 'Digunakan secara terkendali (subtle) pada pendaratan, lompatan, dan dampak ledakan agar estetika modern tetap terjaga.',
    exampleScene: 'Kompresi lutut Akaza saat menghentak tanah sebelum meluncurkan gelombang kejut.',
    game2dPotential: 'Diterapkan via scaleX/scaleY di torsoTransform & SakugaButton anticipation press.',
  },
  {
    id: 8,
    name: 'Smear Frames',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Peregangan siluet bilah senjata atau lengan menjadi busur lebar selama 1–2 frame berkecepatan puncak.',
    visualFunction: 'Menjembatani jarak tempuh sudut lebar (>120°) dalam satu frame tanpa terlihat putus-putus.',
    application: 'Bilah pedang berubah menjadi sapuan busur tinta-energi tajam dengan tepi kuas dinamis.',
    exampleScene: 'Lintasan pedang ganda Tengen saat membelah rentetan sabit darah Gyutaro.',
    game2dPotential: 'Layer SVG smear busur pada f3–f4 yang aktif di ShinobiSprite (baik mode Anime HD maupun Rig Vektor).',
  },
  {
    id: 9,
    name: 'Impact Frames',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Hybrid',
    definition: '1–3 frame berdurasi sangat singkat (~60–110ms) dengan kontras hitam-putih atau inversi warna ekstrem saat tumbukan.',
    visualFunction: 'Menciptakan puncak kejutan visual (punch) yang membuat serangan terasa menghancurkan.',
    application: 'Dipicu tepat di momen kontak kritis: latar belakang direduksi menjadi garis tinta atau kilatan monokrom.',
    exampleScene: 'Benturan klimaks tebasan api Hinokami Kagura melawan benang Rui dan ledakan klimaks Tengen vs Gyutaro.',
    game2dPotential: 'Komponen ImpactFrame.tsx + Hitstop 70ms khusus pada Critical Hit dan Signature Jutsu.',
  },
  {
    id: 10,
    name: 'Speed Lines (Garis Aksi)',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Efek Digital / Compositing',
    definition: 'Garis paralel atau radial berkecepatan tinggi di tepi layar atau di belakang karakter.',
    visualFunction: 'Mengarahkan fokus mata ke titik tumbukan dan melipatgandakan persepsi kecepatan lintas ruang.',
    application: 'Ditambahkan di tahap compositing 2D/2.5D dengan variasi ketebalan dan opasitas bergantian tiap frame.',
    exampleScene: 'Lari kilat Zenitsu di koridor rumah laba-laba dan serbuan udara melawan Daki.',
    game2dPotential: 'SVG speed lines ringan di JutsuCutInOverlay, TransitionOverlay, dan ImpactFrame.',
  },
  {
    id: 11,
    name: 'Motion Blur',
    evidence: 'TECHNICAL INTERPRETATION',
    layerSource: 'Efek Digital / Compositing',
    definition: 'Pengaburan terarah secara digital sepanjang vektor gerak kamera atau objek latar cepat.',
    visualFunction: 'Menyatukan gerak kamera 3D cepat dengan latar dan partikel tanpa membuat mata lelah akibat strobing.',
    application: 'Diterapkan selektif di tahap compositing (directional/radial blur) sementara wajah karakter tetap tajam.',
    exampleScene: 'Pergerakan kamera dolly cepat melintasi atap Distrik Hiburan saat kejar-kejaran malam.',
    game2dPotential: 'Gunakan sangat hemat (hanya blur ringan pada afterimage/glow) demi menjaga 60fps di browser.',
  },
  {
    id: 12,
    name: 'Afterimages (Bayangan Sisa)',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Hybrid',
    definition: 'Salinan siluet semi-transparan berwarna dingin/kontras yang tertinggal di posisi sebelumnya.',
    visualFunction: 'Menunjukkan kecepatan gerak yang melampaui tangkapan mata biasa (dash/hindaran ekstrem).',
    application: '2–3 siluet beropasitas menurun (0.45 -> 0.2 -> 0) dengan tint elemen di belakang jalur dash.',
    exampleScene: 'Gerakan menghindar berkecepatan tinggi dan langkah kilat berturut-turut di udara.',
    game2dPotential: 'Sudah terpasang pada animState "dodge" di ShinobiSprite (ghost afterimage ber-tint cyan).',
  },
  {
    id: 13,
    name: 'Dynamic Posing & Line of Action',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Penataan seluruh tulang belakang, anggota tubuh, dan senjata mengikuti satu kurva C atau S dominan.',
    visualFunction: 'Membuat karakter terlihat penuh tenaga bahkan pada frame diam (freeze-frame readability).',
    application: 'Sudut bahu dan pinggul selalu berlawanan arah (contrapposto ekstrem) dengan siluet luar tidak bertumpuk.',
    exampleScene: 'Pose mengayun diagonal Tanjiro di udara dan kuda-kuda rendah Rengoku.',
    game2dPotential: 'Diterapkan pada ilustrasi Full-Body HD & key pose rotasi torso/hip di rig vektor.',
  },
  {
    id: 14,
    name: 'Animation Deformation (Foreshortening)',
    evidence: 'VISUAL OBSERVATION',
    layerSource: 'Frame-by-Frame 2D',
    definition: 'Distorsi perspektif ekstrem di mana senjata atau tinju yang mengarah ke kamera diperbesar secara dramatis.',
    visualFunction: 'Menciptakan kedalaman ruang 3D di bidang 2D dan memperbesar skala ancaman serangan.',
    application: 'Tangan/ujung pedang digambar 1.5–2x lebih besar dari proporsi anatomi normal selama 2–4 frame puncak.',
    exampleScene: 'Tusukan langsung ke lensa kamera oleh Akaza dan tebasan depan Tanjiro.',
    game2dPotential: 'Simulasi via scale + skew singkat pada smear senjata & kamera zoom 1.06x.',
  },
  {
    id: 15,
    name: 'Character Weight & Momentum',
    evidence: 'TECHNICAL INTERPRETATION',
    layerSource: 'Hybrid',
    definition: 'Kesan massa fisik yang terlihat dari cara karakter menapak, terhenti, memantul, atau menyeret tanah.',
    visualFunction: 'Menjadikan pertarungan terasa nyata dan berisiko, bukan sekadar gambar melayang tanpa gravitasi.',
    application: 'Kombinasi waktu pendaratan, debu/kerikil saat kaki menjejak, dan guncangan kamera mikro saat mendarat.',
    exampleScene: 'Hentakan kaki Rengoku yang meretakkan tanah sebelum teknik kesembilan dan hempasan Akaza.',
    game2dPotential: 'Kombinasi ground shadow dinamis, ScreenShake ringan saat boss menghantam, dan debu shockwave.',
  },
];

export interface BreathingStyleStudy {
  name: string;
  originalElementLink: string;
  evidence: EvidenceTag;
  shapeLanguage: string;
  motionLanguage: string;
  colorPalette: string[];
  particleBehavior: string;
  energyFlow: string;
  directionalMovement: string;
  trailBehavior: string;
  glowLighting: string;
  impactBehavior: string;
  dissolveTransition: string;
  productionNote: string;
}

export const BREATHING_STYLES_8: BreathingStyleStudy[] = [
  {
    name: 'Water Breathing (Pernapasan Air)',
    originalElementLink: 'Elemen Air (Legenda Shinobi)',
    evidence: 'VERIFIED FACT',
    shapeLanguage: 'Kurva ombak bergulung, spiral buih, dan garis tepi tebal bergaya cukil kayu ukiyo-e.',
    motionLanguage: 'Mengalir berkesinambungan, melingkar, adaptif mengikuti ayunan pedang tanpa patah.',
    colorPalette: ['#0284C7', '#38BDF8', '#E0F2FE', '#081826'],
    particleBehavior: 'Percikan tetesan air dan buih putih yang terlempar tangensial dari puncak kurva.',
    energyFlow: 'Laminar lalu berpusar (vortex) di ujung lintasan tebasan.',
    directionalMovement: 'Busur melingkar lebar, spiral 360°, dan gelombang jatuh dari atas.',
    trailBehavior: 'Pita lebar berlapis garis tinta interior yang mengikuti jalur 3D bilah pedang.',
    glowLighting: 'Refleksi biru-cyan dingin lembut pada tepi pakaian dan wajah (rim light).',
    impactBehavior: 'Hantaman memecah menjadi semburan kabut air dan cincin riak.',
    dissolveTransition: 'Menipis menjadi butiran embun halus dan riak transparan.',
    productionNote:
      'VERIFIED FACT (Wawancara Produser Yūma Takahashi & staf ufotable): Terinspirasi ukiyo-e/Hokusai; gelombang utama digambar tangan 2D di atas jalur ruang/kamera 3D.',
  },
  {
    name: 'Flame Breathing (Pernapasan Api)',
    originalElementLink: 'Elemen Api (Legenda Shinobi)',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Lidah api menyapu tajam berlapis kurva meruncing dengan outline tinta gelap kontras.',
    motionLanguage: 'Eksplosif, gagah, menyapu lurus atau melingkar penuh tenaga panas.',
    colorPalette: ['#DC2626', '#F97316', '#FEF08A', '#1E1008'],
    particleBehavior: 'Bara api (embers) naik ke atas oleh konveksi panas + percikan pijar padat.',
    energyFlow: 'Ekspansif keluar dari inti putih-kuning menuju lidah oranye-merah pekat.',
    directionalMovement: 'Garis tebasan tegas horizontal, busur naik, dan dorongan maju penuh.',
    trailBehavior: 'Jejak api tebal bergelombang dengan inti bercahaya terang yang tertinggal sejenak.',
    glowLighting: 'Cahaya oranye-emas hangat intens yang menerangi seluruh panggung malam (bloom kuat).',
    impactBehavior: 'Ledakan kubah api, gelombang tekanan udara panas, dan scorch flash.',
    dissolveTransition: 'Pecah menjadi lidah kecil yang terangkat ke atas lalu lenyap menjadi abu bercahaya.',
    productionNote:
      'VISUAL OBSERVATION: Menggabungkan bentuk lidah api 2D bergaya tinta kuas dengan multi-pass bloom & bara partikel digital.',
  },
  {
    name: 'Thunder Breathing (Pernapasan Petir)',
    originalElementLink: 'Elemen Petir (Legenda Shinobi)',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Sudut patah tajam (zigzag fraktal), garis vektor lancip, dan percabangan listrik tipis.',
    motionLanguage: 'Instan, staccato, nyaris tanpa in-between (diam penuh -> ledakan kilat sekejap).',
    colorPalette: ['#EAB308', '#FEF08A', '#38BDF8', '#FFFFFF'],
    particleBehavior: 'Percikan bunga api listrik berkecepatan tinggi yang melompat acak di sekitar jalur.',
    energyFlow: 'Terkonsentrasi penuh di otot kaki lalu dilepaskan dalam satu garis tegangan tinggi.',
    directionalMovement: 'Garis lurus pemotong ruang atau pantulan zigzag ekstrem antar dinding.',
    trailBehavior: 'Jejak pita petir kuning-putih bercabang yang berkedip tajam lalu retak hilang.',
    glowLighting: 'Kilatan overexposure singkat putih-kuning-biru yang membalik kontras bayangan sekitar.',
    impactBehavior: 'Ledakan sonik dan kilatan impact frame kontras tinggi sesaat setelah melewati target.',
    dissolveTransition: 'Bercabang cepat menjadi arus statis tipis sebelum padam mendadak.',
    productionNote:
      'VISUAL OBSERVATION: Mengandalkan kontras waktu (antisipasi diam panjang vs ledakan 2–3 frame) + kamera whip-pan.',
  },
  {
    name: 'Insect Breathing (Pernapasan Serangga)',
    originalElementLink: 'Inspirasi Status Racun / Kecepatan Ringan',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Siluet sayap kupu-kupu halus, garis tusukan jarum ramping, dan pola jaring tipis.',
    motionLanguage: 'Ringan, melayang tidak terduga, berkecepatan tusuk beruntun (fencing-like).',
    colorPalette: ['#9333EA', '#C084FC', '#2DD4BF', '#F8FAFC'],
    particleBehavior: 'Kupu-kupu berpendar dan serbuk berkilau yang melayang pelan di udara malam.',
    energyFlow: 'Tersebar anggun di sekitar jalur lompatan, memusat di ujung bilah ramping.',
    directionalMovement: 'Lintasan melengkung ringan di udara lalu tusukan lurus presisi.',
    trailBehavior: 'Pita tipis bercahaya ungu-toska dengan jejak kupu-kupu menyusul di belakang.',
    glowLighting: 'Pendar pastel ungu-cyan lembut dengan kontras latar malam pekat.',
    impactBehavior: 'Tusukan titik fokus kecil tanpa ledakan besar, diikuti kilau racun menyebar.',
    dissolveTransition: 'Pecah menjadi kawanan kupu-kupu kecil yang menghilang pelan.',
    productionNote:
      'VISUAL OBSERVATION: Memisahkan karakter gerak ringan (sedikit screen shake, fokus pada elegansi partikel & presisi titik).',
  },
  {
    name: 'Sound Breathing (Pernapasan Suara)',
    originalElementLink: 'Inspirasi Taijutsu Ledakan & Shockwave',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Cincin gelombang kejut konsentris, percikan kembang api geometris, dan retakan radial.',
    motionLanguage: 'Ritmis, perkusif, penuh ledakan beruntun dengan putaran bilah ganda.',
    colorPalette: ['#F59E0B', '#EF4444', '#FEF08A', '#0F172A'],
    particleBehavior: 'Percikan bubuk mesiu, serpihan kayu/atap, dan asap tebal bervolume.',
    energyFlow: 'Memancar radial dari setiap titik ledakan tumbukan bilah.',
    directionalMovement: 'Putaran rantai lebar dan benturan ke segala arah.',
    trailBehavior: 'Cincin api-asap beruntun disertai garis kilat ledakan di sekitar lintasan bilah.',
    glowLighting: 'Flash oranye-emas berulang yang menerangi asap tebal secara volumetrik.',
    impactBehavior: 'Ledakan kembang api besar + shockwave udara + getaran kamera kuat.',
    dissolveTransition: 'Berubah menjadi kepulan asap gelap berpinggir cahaya hangat.',
    productionNote:
      'VISUAL OBSERVATION: Di sini ledakan bubuk mesiu adalah efek fisik nyata dalam cerita, berbeda dari metafora visual elemen lain.',
  },
  {
    name: 'Wind Breathing (Pernapasan Angin)',
    originalElementLink: 'Elemen Angin (Legenda Shinobi)',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Sabit badai bergerigi tajam, pusaran topan bertepi tipis, dan goresan angin berlapis.',
    motionLanguage: 'Agresif, tak kenal ampun, berpusar kencang dan mencabik area luas.',
    colorPalette: ['#10B981', '#5EEAD4', '#ECFDF5', '#062019'],
    particleBehavior: 'Debu terangkat, potongan daun/serpihan, dan garis angin tipis melesat cepat.',
    energyFlow: 'Pusaran hisap lalu hempasan menyebar keluar (centrifugal).',
    directionalMovement: 'Tebasan silang cepat, kolom topan vertikal, dan sapuan cakar angin.',
    trailBehavior: 'Pita hijau-zamrud bergerigi dengan tepi tajam seperti bilah udara.',
    glowLighting: 'Rim light hijau-toska tajam yang memotong kegelapan latar.',
    impactBehavior: 'Goresan silang beruntun pada tanah/dinding disertai hembusan debu meluas.',
    dissolveTransition: 'Merenggang cepat menjadi garis aliran udara tipis sebelum lenyap.',
    productionNote:
      'VISUAL OBSERVATION: Mengutamakan ketajaman kontur dan banyak lapisan tipis berkecepatan tinggi.',
  },
  {
    name: 'Mist Breathing (Pernapasan Kabut)',
    originalElementLink: 'Inspirasi Hindaran & Ilusi Kecepatan',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Gumpalan kabut lembut berlapis tepi tipis tanpa sudut kasar, kontras dengan tebasan lurus.',
    motionLanguage: 'Perubahan ritme drastis: sangat lambat saat mengecoh lalu sangat cepat saat menebas.',
    colorPalette: ['#E2E8F0', '#94A3B8', '#BAE6FD', '#1E293B'],
    particleBehavior: 'Lapisan kabut tipis melayang lambat dan uap lembut menyelimuti panggung.',
    energyFlow: 'Menyebar tenang memenuhi ruang lalu terbelah seketika oleh gerakan pedang.',
    directionalMovement: 'Gerak menyamping tak terduga dengan jarak pandang tersamar.',
    trailBehavior: 'Awan kabut pucat yang mengaburkan siluet tubuh diikuti satu garis tebasan bersih.',
    glowLighting: 'Difusi cahaya dingin ber-kontras rendah yang tiba-tiba dipecah kilatan bilah.',
    impactBehavior: 'Tebasan sunyi berpresisi tinggi dengan kabut terbelah dua.',
    dissolveTransition: 'Memudar halus lewat penurunan opasitas berlapis (alpha feathering).',
    productionNote:
      'TECHNICAL INTERPRETATION: Di game 2D dapat dicapai lewat 2–3 lapisan gradient kabut parallax + afterimage.',
  },
  {
    name: 'Stone Breathing (Pernapasan Batu)',
    originalElementLink: 'Elemen Tanah (Legenda Shinobi)',
    evidence: 'VISUAL OBSERVATION',
    shapeLanguage: 'Poligon retakan berat, bongkahan batu bersudut tegas, dan rantai masif.',
    motionLanguage: 'Berbobot besar, menghentak kuat, dengan inersia ayunan rantai yang sangat terasa.',
    colorPalette: ['#A16207', '#D97706', '#FEF3C7', '#1C1308'],
    particleBehavior: 'Pecahan kerikil padat, bongkahan batu memantul, dan awan debu berat.',
    energyFlow: 'Terpusat di titik hantaman gravitasi lalu menjalar sebagai retakan lantai.',
    directionalMovement: 'Hantaman vertikal dari atas, sapuan bandul rantai berat, dan dorongan bumi.',
    trailBehavior: 'Jejak debu padat dan percikan gesekan logam-batu sepanjang lintasan rantai.',
    glowLighting: 'Kontras bayangan keras dan aksen amber-emas pada celah retakan.',
    impactBehavior: 'Kawah retakan tanah, shockwave berat, dan guncangan kamera berdurasi lebih lama.',
    dissolveTransition: 'Serpihan jatuh mengikuti gravitasi sementara debu turun perlahan.',
    productionNote:
      'VISUAL OBSERVATION: Fokus utama pada bobot fisik, pecahan debris solid, dan kamera low-angle.',
  },
];

export interface VfxLayerSpec {
  effectName: string;
  evidence: EvidenceTag;
  totalDuration: string;
  layers: {
    order: number;
    layerName: string;
    appearAt: string;
    relDuration: string;
    role: string;
  }[];
}

export const VFX_LAYER_BREAKDOWNS_8: VfxLayerSpec[] = [
  {
    effectName: '1. Sword Slash (Tebasan Bilah)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~220–320 ms (6–8f @24fps)',
    layers: [
      { order: 1, layerName: 'Atmospheric Rim Glow', appearAt: 't=0%', relDuration: '70%', role: 'Memisahkan busur bilah dari latar gelap.' },
      { order: 2, layerName: 'Primary Brush Arc (Graphic Ink)', appearAt: 't=0%', relDuration: '65%', role: 'Membentuk kurva tebasan meruncing yang terbaca instan.' },
      { order: 3, layerName: 'Bright White Energy Core', appearAt: 't=5%', relDuration: '45%', role: 'Memberi titik puncak ketajaman & luminansi bilah.' },
      { order: 4, layerName: 'Dry-Brush Secondary Trail', appearAt: 't=15%', relDuration: '75%', role: 'Memberi tekstur sapuan tinta & sisa inersia.' },
      { order: 5, layerName: 'Sparks & Impact Cross', appearAt: 't=25%', relDuration: '60%', role: 'Mengonfirmasi kontak fisik pada titik benturan.' },
    ],
  },
  {
    effectName: '2. Water Flow (Aliran Gelombang Air)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~420–560 ms',
    layers: [
      { order: 1, layerName: 'Deep Aqua Atmospheric Backglow', appearAt: 't=0%', relDuration: '85%', role: 'Menciptakan kedalaman dingin di sekitar lintasan.' },
      { order: 2, layerName: 'Primary Wave Silhouette (Ink Outline)', appearAt: 't=0%', relDuration: '80%', role: 'Bentuk gelombang bergulung kontras tinggi.' },
      { order: 3, layerName: 'Interior Foam Ribbons & Highlight', appearAt: 't=10%', relDuration: '75%', role: 'Menunjukkan arah aliran & pusaran air di dalam bentuk.' },
      { order: 4, layerName: 'Tangential Droplet Particles', appearAt: 't=20%', relDuration: '80%', role: 'Memecah siluet agar terasa cair & berkecepatan tinggi.' },
      { order: 5, layerName: 'Mist Dissolve & Ripple Ring', appearAt: 't=55%', relDuration: '45%', role: 'Transisi menghilang yang lembut tanpa potongan kasar.' },
    ],
  },
  {
    effectName: '3. Flame Trail (Jejak Api)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~450–600 ms',
    layers: [
      { order: 1, layerName: 'Warm Bloom / Light Emission', appearAt: 't=0%', relDuration: '90%', role: 'Memancarkan cahaya panas ke karakter & latar.' },
      { order: 2, layerName: 'Outer Crimson Flame Tongues', appearAt: 't=0%', relDuration: '80%', role: 'Membentuk siluet kobaran api bergaya tinta.' },
      { order: 3, layerName: 'Mid Orange Body Layer', appearAt: 't=5%', relDuration: '70%', role: 'Membangun gradien suhu 2-nada ala cel shading.' },
      { order: 4, layerName: 'Incandescent Yellow-White Core', appearAt: 't=8%', relDuration: '45%', role: 'Menegaskan pusat energi terpanas di lintasan.' },
      { order: 5, layerName: 'Rising Embers & Heat Smoke', appearAt: 't=25%', relDuration: '75%', role: 'Bara naik ke atas untuk menandai konveksi & sisa panas.' },
    ],
  },
  {
    effectName: '4. Lightning Strike (Sambaran Petir)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~280–400 ms',
    layers: [
      { order: 1, layerName: 'Screen Flash / Exposure Pop', appearAt: 't=0%', relDuration: '20%', role: 'Kejutan visual instan (1–2 frame kontras).' },
      { order: 2, layerName: 'Primary Jagged Bolt Silhouette', appearAt: 't=0%', relDuration: '55%', role: 'Garis fraktal tajam pemotong ruang.' },
      { order: 3, layerName: 'Pure White High-Voltage Core', appearAt: 't=0%', relDuration: '40%', role: 'Luminansi puncak agar petir terasa menyilaukan.' },
      { order: 4, layerName: 'Cyan Secondary Arc Branches', appearAt: 't=10%', relDuration: '65%', role: 'Percabangan listrik sekunder untuk detail dinamis.' },
      { order: 5, layerName: 'Ground Scorch & Electric Sparks', appearAt: 't=20%', relDuration: '80%', role: 'Menjangkarkan sambaran pada posisi target.' },
    ],
  },
  {
    effectName: '5. Explosion (Ledakan)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~520–720 ms',
    layers: [
      { order: 1, layerName: 'Compression Flash / Impact Frame', appearAt: 't=0%', relDuration: '15%', role: 'Kontraksi singkat sebelum ekspansi masif.' },
      { order: 2, layerName: 'Core Fireball Dome', appearAt: 't=10%', relDuration: '50%', role: 'Volume ledakan utama dengan inti putih-kuning.' },
      { order: 3, layerName: 'Shockwave Pressure Ring', appearAt: 't=12%', relDuration: '45%', role: 'Mengomunikasikan radius daya dorong.' },
      { order: 4, layerName: 'Directional Debris & Sparks', appearAt: 't=15%', relDuration: '85%', role: 'Serpihan cepat untuk menunjukkan gaya hancur.' },
      { order: 5, layerName: 'Volumetric Ink Smoke Plume', appearAt: 't=30%', relDuration: '70%', role: 'Sisa kepulan gelap yang memudar perlahan.' },
    ],
  },
  {
    effectName: '6. Energy Burst (Ledakan Chakra)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~380–500 ms',
    layers: [
      { order: 1, layerName: 'Atmospheric Vignette Tint', appearAt: 't=0%', relDuration: '85%', role: 'Mengubah suhu warna panggung sejenak.' },
      { order: 2, layerName: 'Radial Starburst / Seal Geometry', appearAt: 't=0%', relDuration: '60%', role: 'Identitas visual pelepasan chakra atau Garis Darah.' },
      { order: 3, layerName: 'Pure White Focal Core', appearAt: 't=5%', relDuration: '35%', role: 'Menarik pandangan tepat ke pusat ledakan.' },
      { order: 4, layerName: 'Outward Energy Streaks', appearAt: 't=10%', relDuration: '70%', role: 'Garis kecepatan energi keluar secara radial.' },
      { order: 5, layerName: 'Double Concentric Shockwave', appearAt: 't=15%', relDuration: '65%', role: 'Gema energi kedua untuk kesan daya besar.' },
    ],
  },
  {
    effectName: '7. Shockwave (Gelombang Kejut)',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: '~300–420 ms',
    layers: [
      { order: 1, layerName: 'Inner Vacuum Flash', appearAt: 't=0%', relDuration: '25%', role: 'Kontras pusat sebelum cincin melebar.' },
      { order: 2, layerName: 'Primary Bold Ink Ring', appearAt: 't=0%', relDuration: '75%', role: 'Cincin ekspansi utama dengan ease-out cepat.' },
      { order: 3, layerName: 'Secondary Thin Echo Ring', appearAt: 't=18%', relDuration: '82%', role: 'Menambah kedalaman waktu dan skala dorongan.' },
      { order: 4, layerName: 'Ground Dust Kick-Up', appearAt: 't=10%', relDuration: '75%', role: 'Menghubungkan gelombang udara dengan lantai arena.' },
    ],
  },
  {
    effectName: '8. Magical / Chakra Aura',
    evidence: 'TECHNICAL INTERPRETATION',
    totalDuration: 'Siklikal (Looping 900–1400 ms)',
    layers: [
      { order: 1, layerName: 'Ambient Color Glow Halo', appearAt: 't=0%', relDuration: '100% loop', role: 'Menyinari kontur karakter secara kontinu.' },
      { order: 2, layerName: 'Rising Layered Flame/Wind Wisps', appearAt: 't=0%', relDuration: '100% loop', role: 'Gerak naik tak terputus yang menandakan konsentrasi energi.' },
      { order: 3, layerName: 'Rim Light Edge Highlight', appearAt: 't=0%', relDuration: '100% loop', role: 'Menyatu dengan siluet karakter (compositing key).' },
      { order: 4, layerName: 'Floating Micro Sparks', appearAt: 't=0%', relDuration: '100% loop', role: 'Detail halus yang hidup tanpa mengganggu keterbacaan.' },
    ],
  },
];

export interface PipelineStage {
  step: string;
  title: string;
  evidence: EvidenceTag;
  details: string;
}

export const HYBRID_PIPELINE_STAGES: PipelineStage[] = [
  {
    step: '01',
    title: 'Storyboard & Animatic + Pre-Production Digital Team',
    evidence: 'VERIFIED FACT',
    details:
      'Di ufotable, tim Digital/Fotografi (dipimpin Yūichi Terao) dilibatkan sejak pra-produksi & storyboard, bukan sekadar pascaproduksi akhir.',
  },
  {
    step: '02',
    title: '3D Environment Layout & Virtual Camera Blocking',
    evidence: 'TECHNICAL INTERPRETATION',
    details:
      'Set kompleks (hutan, kereta, atap kota) dan lintasan kamera 3D (dolly/orbit) diblok di lingkungan 3D agar perspektif konsisten sebelum animasi 2D digambar.',
  },
  {
    step: '03',
    title: '2D Key Animation (Genga) & Chief Supervision',
    evidence: 'VERIFIED FACT',
    details:
      'Karakter dan elemen utama (seperti ombak Water Breathing) digambar tangan 2D mengikuti kamera 3D, dijaga konsistensi model-sheet-nya oleh Chief Animation Director.',
  },
  {
    step: '04',
    title: 'Clean-Up, Cel Color & Material Passes',
    evidence: 'TECHNICAL INTERPRETATION',
    details:
      'Pewarnaan cel 2-nada bersih dengan pemisahan layer bayangan, highlight, dan matte karakter agar bisa diberi rim-light terpisah saat compositing.',
  },
  {
    step: '05',
    title: 'Hybrid VFX Integration (2D Hand-Drawn FX + 3D/Particle Passes)',
    evidence: 'TECHNICAL INTERPRETATION',
    details:
      'Sapuan kuas 2D digabungkan dengan partikel, asap, cahaya volumetrik, dan pass kedalaman (Z-depth) agar efek membungkus tubuh karakter secara ruang.',
  },
  {
    step: '06',
    title: 'Digital Compositing, Lighting, DoF & Color Grading (Final Frame)',
    evidence: 'VERIFIED FACT',
    details:
      'Tim Fotografi menyatukan seluruh elemen lewat rim lighting, pantulan cahaya elemen ke wajah/pakaian, depth of field, motion blur selektif, dan color grading.',
  },
];

export interface CameraTechniqueItem {
  name: string;
  evidence: EvidenceTag;
  cinematicRole: string;
  game2dImplementation: string;
}

export const CAMERA_TECHNIQUES_11: CameraTechniqueItem[] = [
  {
    name: 'Tracking Shot',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Mengikuti pelari/penyerang sejajar arah gerak sehingga kecepatan tempuh terasa langsung.',
    game2dImplementation: 'Lerp posisi X/Y kamera mengikuti unit aktif (`camX += (targetX - camX) * 0.14`).',
  },
  {
    name: 'Orbit Camera',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Memutar sudut pandang mengelilingi duel untuk menonjolkan skala ruang 360°.',
    game2dImplementation: 'Simulasi 2.5D di game 2D: geser lapisan parallax latar berlawanan arah + flip sudut Cut-In.',
  },
  {
    name: 'Dolly Movement (Push-In / Pull-Out)',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Mendorong kamera masuk ke wajah saat antisipasi lalu menarik keluar saat ledakan area.',
    game2dImplementation: 'Aktif di BattleScreen.tsx: `scale(1.06)` + pan ke caster saat jurus signature dilancarkan.',
  },
  {
    name: 'Whip Pan',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Geseran horizontal ultra-cepat antar dua petarung yang memotong jeda ruang.',
    game2dImplementation: 'Transisi cepat 120–180ms + SVG diagonal speed lines (TransitionOverlay & Cut-In).',
  },
  {
    name: 'Low-Angle Shot',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Melihat ke atas ke arah karakter untuk memberi kesan gagah, dominan, dan masif (Boss).',
    game2dImplementation: 'Skala sprite Boss lebih besar (166px), posisikan horizon latar rendah, dan vignette bawah.',
  },
  {
    name: 'High-Angle Shot',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Menampilkan luas arena, posisi taktis seluruh tim, atau keterdesakan karakter.',
    game2dImplementation: 'Framing panggung penuh 16:9 dengan garis perspektif tanah yang jelas antara tim kiri & kanan.',
  },
  {
    name: 'Dynamic Perspective',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Sudut miring (Dutch angle) atau garis diagonal tajam untuk meningkatkan ketegangan instan.',
    game2dImplementation: 'Strip miring `-rotate-2` pada JutsuCutInOverlay & kemiringan dinamis pada pose serang.',
  },
  {
    name: 'Camera Shake',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Getaran teredam singkat untuk menerjemahkan berat tumbukan menjadi sensasi kinetik.',
    game2dImplementation: 'Komponen ScreenShake.tsx (ringan/sedang/kuat) menggunakan GPU transform tanpa layout shift.',
  },
  {
    name: 'Zoom (Impact Punch)',
    evidence: 'VISUAL OBSERVATION',
    cinematicRole: 'Zoom cepat 4–8% tepat pada frame benturan lalu kembali normal dengan redaman pegas.',
    game2dImplementation: 'Dipicu bersamaan dengan Hitstop 70ms & ImpactFrame pada Critical Hit.',
  },
  {
    name: 'Parallax Layering',
    evidence: 'TECHNICAL INTERPRETATION',
    cinematicRole: 'Memisahkan latar jauh, panggung tengah, karakter, dan partikel depan pada kecepatan geser berbeda.',
    game2dImplementation: 'Layer latar belakang, scrim atmosfer, unit panggung, VFX depan, dan overlay Cut-In terpisah.',
  },
  {
    name: 'Depth Composition (DoF & Atmosfer)',
    evidence: 'VERIFIED FACT',
    cinematicRole: 'Memisahkan figur fokus dari latar lewat kontras pencahayaan, kabut jarak, dan blur tipis latar.',
    game2dImplementation: 'Vignette atmosfer elemen + rim light karakter agar siluet selalu tajam di atas latar arena.',
  },
];

export interface SceneBreakdownStudy {
  title: string;
  arc: string;
  evidence: EvidenceTag;
  noteHonesty: string;
  dimensions: {
    composition: string;
    characterMovement: string;
    cameraMovement: string;
    timing: string;
    vfx: string;
    lighting: string;
    compositing: string;
    impact: string;
    transition: string;
    emotionalDelivery: string;
  };
}

export const SCENE_BREAKDOWNS_6: SceneBreakdownStudy[] = [
  {
    title: '1. Tanjiro vs Rui (Klimaks Hutan Natagumo)',
    arc: 'Episode 19 — Transisi Water ke Hinokami Kagura',
    evidence: 'VERIFIED FACT',
    noteHonesty: 'Analisis berbasis observasi visual adegan & kredit animator terdokumentasi (Masayuki Kunihiro, Nozomu Abe); tanpa klaim timestamp/frame mentah yang tidak terverifikasi.',
    dimensions: {
      composition: 'Hutan malam gelap dengan garis benang merah tajam membentuk jaring perspektif menuju pusat.',
      characterMovement: 'Gerak melingkar kontinu memotong benang demi benang tanpa memutus momentum tubuh.',
      cameraMovement: 'Tracking shot rendah mengikuti lari melompat & rotasi kamera mengikuti busur api.',
      timing: 'Tempo membangun perlahan lewat kilas balik lalu meledak cepat dengan aksen jeda dramatis.',
      vfx: 'Peralihan dramatis dari gulungan ombak biru ke sapuan api oranye-merah pekat & bara berterbangan.',
      lighting: 'Kegelapan hutan tiba-tiba diterangi cahaya api hangat + kilau merah Blood Demon Art.',
      compositing: 'Pantulan cahaya api di wajah, rambut, dan asap latar menyatukan karakter dengan VFX.',
      impact: 'Ledakan kontras saat benang terputus, diperkuat musik vokal dan kilatan cahaya panas.',
      transition: 'Transisi visual mulus dari memori tarian api langsung ke posisi ayunan pedang nyata.',
      emotionalDelivery: 'Puncak tekad melindungi saudara; warna hangat api menaklukkan atmosfer dingin malam.',
    },
  },
  {
    title: '2. Tanjiro vs Daki (Atap Distrik Hiburan)',
    arc: 'Entertainment District Arc — Duel Malam Berkecepatan Tinggi',
    evidence: 'VISUAL OBSERVATION',
    noteHonesty: 'Observasi estetika & koreografi adegan yang dirilis tanpa fabrikasi nomor frame.',
    dimensions: {
      composition: 'Garis atap genteng diagonal dan pita Obi melingkar membingkai duel vertikal.',
      characterMovement: 'Tebasan agresif jarak dekat dengan tekanan maju terus-menerus tanpa celah.',
      cameraMovement: 'Dolly cepat menyusuri atap & sudut miring (Dutch angle) saat emosi memuncak.',
      timing: 'Serangan beruntun tempo tinggi dengan jeda tarikan napas singkat yang menegangkan.',
      vfx: 'Jejak api intens kontras terhadap pita Obi bergelombang tajam yang membelah bangunan.',
      lighting: 'Lentera malam distrik berpadu cahaya api merah-oranye yang memantul di mata.',
      compositing: 'Debu kayu hancur dan kabut malam diberi back-lighting hangat untuk kedalaman ruang.',
      impact: 'Getaran berat saat bangunan terbelah dan tatapan close-up penuh intensitas.',
      transition: 'Potongan aksi mengikuti arah lintasan pita Obi langsung ke respons tebasan.',
      emotionalDelivery: 'Intensitas amarah dan batas ketahanan fisik yang terasa mencekam.',
    },
  },
  {
    title: '3. Tengen Uzui vs Gyutaro (Duel Klimaks Distrik Hiburan)',
    arc: 'Entertainment District Arc — Puncak Sakuga Hybrid',
    evidence: 'VERIFIED FACT',
    noteHonesty: 'Kredit kunci terdokumentasi melibatkan animator seperti Nozomu Abe, Masayuki Kunihiro, dan Kazuhiro Miwa; analisis teknis berbasis observasi visual.',
    dimensions: {
      composition: 'Ruang kota terbakar penuh puing, dua petarung terus bergeser melintasi bidang 3D.',
      characterMovement: 'Pertukaran parrying ultra-cepat satu tangan vs sabit ganda dengan perputaran konstan.',
      cameraMovement: 'Orbit dinamis, whip pan agresif, dan tracking shot menembus asap & reruntuhan.',
      timing: 'Staccato cepat penuh benturan rapat lalu dipecah ledakan skala besar.',
      vfx: 'Percikan api benturan logam, sabit darah merah pekat, ledakan mesiu, dan cincin shockwave.',
      lighting: 'Panggung dikuasai cahaya api kebakaran yang memaksa siluet hitam kontras tinggi.',
      compositing: 'Lapisan asap volumetrik, partikel bara padat, bloom ekstrem, dan motion blur terarah.',
      impact: 'Rangkaian impact frame cepat + guncangan kamera kuat tiap benturan puncak.',
      transition: 'Match-cut arah gerakan antar tebasan membuat seluruh duel terasa satu nafas panjang.',
      emotionalDelivery: 'Sensasi pertarungan hidup-mati penuh adrenalin tanpa ruang bernapas.',
    },
  },
  {
    title: '4. Rengoku vs Akaza (Mugen Train)',
    arc: 'Mugen Train — Benturan Api vs Seni Bela Diri',
    evidence: 'VISUAL OBSERVATION',
    noteHonesty: 'Analisis struktur visual film/episode yang dirilis tanpa mengklaim waktu milidetik internal.',
    dimensions: {
      composition: 'Bidang tanah terbuka di bawah cahaya fajar mendekat; kontras dua kuda-kuda berlawanan.',
      characterMovement: 'Kuda-kuda kokoh penuh bobot; adu pukulan gelombang kejut melawan tebasan pedang.',
      cameraMovement: 'Low-angle heroik saat kuda-kuda + zoom-out lebar untuk memperlihatkan skala ledakan.',
      timing: 'Kontras tajam antara momen hening fokus sebelum jurus dan hantaman berat beruntun.',
      vfx: 'Api berkobar masif berbenturan dengan cincin gelombang kejut biru-putih dan retakan tanah.',
      lighting: 'Peralihan dramatis dari malam biru pekat menuju cahaya fajar keemasan di akhir duel.',
      compositing: 'Cahaya api dan debu tanah pekat melapisi latar depan & belakang karakter.',
      impact: 'Gelombang tekanan menghempaskan tanah dan rumput di radius luas saat benturan puncak.',
      transition: 'Fokus close-up mata -> tarik lebar skala panggung -> ledakan tumbukan.',
      emotionalDelivery: 'Kebanggaan, pengorbanan, dan keagungan tekad yang menyentuh.',
    },
  },
  {
    title: '5. Tanjiro vs Hantengu (Desa Penempa Pedang)',
    arc: 'Swordsmith Village Arc — Skala Naga & Petir',
    evidence: 'VISUAL OBSERVATION',
    noteHonesty: 'Analisis visual atas kombinasi makhluk 3D/2D, pencahayaan malam, dan gerak kamera.',
    dimensions: {
      composition: 'Skala vertikal ekstrem antara petarung kecil melawan struktur naga kayu raksasa.',
      characterMovement: 'Lompatan akrobatik antar permukaan bergerak dengan ayunan panjang.',
      cameraMovement: 'Tracking melayang tinggi & dolly mundur untuk menampilkan skala raksasa.',
      timing: 'Pacing bergelombang antara menghindar serangan area dan serangan balik serentak.',
      vfx: 'Kombinasi petir, gelombang suara, api bilah merah menyala, dan serpihan kayu besar.',
      lighting: 'Kontras tinggi antara sinar bulan dingin, kilatan petir, dan nyala bilah merah.',
      compositing: 'Integrasi elemen 3D bertekstur gelap dengan highlight 2D terang & kabut hutan.',
      impact: 'Tebasan panjang beruntun dengan percikan pijar yang menerangi seluruh malam.',
      transition: 'Kamera mengikuti jalur naga menuju posisi karakter tanpa memutus orientasi ruang.',
      emotionalDelivery: 'Tekanan kewalahan menghadapi skala raksasa yang dijawab dengan tekad pantang mundur.',
    },
  },
  {
    title: '6. Zenitsu — Thunder Breathing (Hekireki Issen)',
    arc: 'Beberapa Episode Kunci — Arketipe Serangan Instan',
    evidence: 'VISUAL OBSERVATION',
    noteHonesty: 'Observasi struktur visual teknik cepat satu-tebasan sebagai referensi jurus Petir 2D.',
    dimensions: {
      composition: 'Garis perspektif kuat (koridor/ruang lurus) yang mengarahkan mata langsung ke target.',
      characterMovement: 'Kuda-kuda diam nyaris beku -> ledakan gerak satu garis lurus yang nyaris tak terlihat.',
      cameraMovement: 'Close-up kaki menjejak -> whip-pan ultra cepat -> diam di belakang target.',
      timing: 'Contoh buku teks kontras timing: antisipasi panjang padat melawan eksekusi sekejap mata.',
      vfx: 'Pita petir kuning-putih bercabang, loncatan percikan listrik, dan pecahan lantai di titik tolak.',
      lighting: 'Kilatan overexposure singkat yang mengubah seluruh ruangan menjadi siluet kontras.',
      compositing: 'Glow petir tajam, chromatic/light flare terkendali, dan debu terbang tertinggal.',
      impact: 'Ledakan bunyi guntur & tumbukan yang terasa sepersekian detik setelah ia melewati lawan.',
      transition: 'Cut tajam dari keheningan suara langsung ke kilatan penuh layar.',
      emotionalDelivery: 'Transformasi drastis dari ketakutan menjadi ketajaman fokus absolut.',
    },
  },
];

export interface JsTechEvalRow {
  tech: string;
  role: string;
  pros: string;
  cons: string;
  verdict: string;
}

export const JS_TECH_EVAL_9: JsTechEvalRow[] = [
  {
    tech: 'HTML5 Canvas 2D',
    role: 'Rendering 2D procedural & partikel padat',
    pros: 'Ringan, nol dependency, kontrol penuh per-pixel & blend mode.',
    cons: 'Perlu manajemen loop/layer manual; teks & UI interaktif kurang ideal.',
    verdict: 'Cocok untuk VFX partikel intensif ratusan butir.',
  },
  {
    tech: 'PixiJS (WebGL 2D)',
    role: 'Engine 2D GPU berkecepatan tinggi',
    pros: 'Batching ribuan sprite, shader filter & glow native 60fps.',
    cons: 'Bundle tambahan besar; overkill untuk RPG turn-based berbasis DOM.',
    verdict: 'Direkomendasikan jika skala berkembang ke action side-scroller real-time.',
  },
  {
    tech: 'Motion (React) + CSS GPU',
    role: 'UI Sakuga, Cut-In, Camera & Micro-VFX',
    pros: 'Sudah terpasang, compositor-only (transform/opacity), deklaratif di React.',
    cons: 'Tidak cocok untuk ribuan partikel simultan.',
    verdict: 'PILIHAN UTAMA di Legenda Shinobi untuk UI, Kamera 2D, dan Cut-In.',
  },
  {
    tech: 'GSAP',
    role: 'Imperative Timeline Orchestration',
    pros: 'Timeline sangat presisi untuk sekuens multi-langkah.',
    cons: 'Lisensi komersial plugin tertentu & tumpang tindih dengan Motion.',
    verdict: 'Opsional; pola timeline sudah ditangani engine rAF & Motion.',
  },
  {
    tech: 'WebGL / Custom GLSL Shaders',
    role: 'Distorsi panas, bloom sejati, rim-light dinamis',
    pros: 'Kualitas compositing paling mendekati anime studio.',
    cons: 'Kompleksitas tinggi & manajemen context loss di perangkat rendah.',
    verdict: 'Tahap lanjutan untuk post-processing arena.',
  },
  {
    tech: 'Three.js',
    role: '2.5D/3D Hybrid Stage & Orbit Camera',
    pros: 'Kamera 3D sejati & panggung latar 3D seperti prinsip hybrid.',
    cons: 'Overhead memori & aset 3D jauh di luar kebutuhan RPG 2D ringan.',
    verdict: 'Tidak diperlukan sekarang; kamera 2.5D GPU CSS sudah optimal.',
  },
  {
    tech: 'Spine 2D / DragonBones',
    role: 'Skeletal Mesh Deformation 2D',
    pros: 'Deformasi kain/rambut sangat mulus dengan memori tekstur kecil.',
    cons: 'Butuh editor berbayar/eksternal & runtime khusus.',
    verdict: 'Prinsip hierarki tulang sudah diadaptasi ke shinobiRigEngine.ts.',
  },
  {
    tech: 'Sprite Animation (Flipbook)',
    role: 'Frame-by-frame Sakuga Slash & Elemental FX',
    pros: 'Bentuk kuas 100% artistik tanpa batas prosedural.',
    cons: 'Ukuran file gambar besar jika terlalu banyak frame resolusi tinggi.',
    verdict: 'Hibrida ideal: Ilustrasi HD + SVG/flipbook ringan untuk slash.',
  },
  {
    tech: 'Procedural Particle & SVG Brush',
    role: '5-Layer Elemental Brush VFX di browser',
    pros: 'Ukuran kilobyte, tajam di layar Retina/4K, pewarnaan elemen instan.',
    cons: 'Perlu disiplin jumlah node agar tetap 60fps.',
    verdict: 'DITERAPKAN AKTIF pada BattleVfxLayer.tsx (5-Layer Brush VFX).',
  },
];

export interface AssetSpecRow {
  category: string;
  assetName: string;
  canvasSize: string;
  framesFps: string;
  duration: string;
  pivotAnchor: string;
  layersFormat: string;
  loopMode: string;
  naming: string;
}

export const ORIGINAL_ASSET_SPECS: AssetSpecRow[] = [
  {
    category: 'Character Animation',
    assetName: 'Shinobi Full-Body Idle / Attack / Cast',
    canvasSize: '768 × 1024 (3:4 HD) / 180 × 264 SVG',
    framesFps: '18f @24fps Primary · 60fps Secondary',
    duration: '750 ms (Attack + 70ms Hitstop)',
    pivotAnchor: 'Ground Center (50%, 95%) · Hip Root',
    layersFormat: 'HD WebP/JPG + Layered SVG Rig Fallback',
    loopMode: 'Idle: Loop · Attack/Cast: One-Shot',
    naming: 'chr_{gender}_{pose}_{variant}_hd',
  },
  {
    category: 'Character Bust-Up & Cut-In',
    assetName: '7-Mood Story Portrait & 16:9 Cut-In',
    canvasSize: '1024 × 1024 (1:1) · 1280 × 720 (16:9)',
    framesFps: 'Static HD + 60fps Mood/Camera FX',
    duration: 'Cut-In 420–650 ms · Dialog Persistent',
    pivotAnchor: 'Eye-Line Upper Third (50%, 34%)',
    layersFormat: 'HD Artwork + Mood Lighting + Graphic-Ink SVG',
    loopMode: 'Cut-In: One-Shot · Bust-Up: Breathing Loop',
    naming: 'prt_{gender}_{mood} · cutin_{gender}_{el}',
  },
  {
    category: 'Sword VFX',
    assetName: 'Graphic-Ink Smear & Impact Slash',
    canvasSize: '256 × 256 (SVG / Flipbook)',
    framesFps: '6–8f @24fps (Smear peak 2f)',
    duration: '240–320 ms',
    pivotAnchor: 'Weapon Grip Pivot / Target Center',
    layersFormat: '5-Layer: Glow -> Ink Arc -> White Core -> Sparks -> Shockwave',
    loopMode: 'One-Shot',
    naming: 'vfx_slash_{style}_01',
  },
  {
    category: 'Elemental VFX',
    assetName: '5 Elemen (Api, Air, Petir, Angin, Tanah) + Garis Darah',
    canvasSize: '320 × 320 (SVG Vector + Particles)',
    framesFps: '10–14f @24fps + 60fps Particles',
    duration: '420–560 ms',
    pivotAnchor: 'Target Center (50%, 50%)',
    layersFormat: '5-Layer Illustrative Brush Stack (BattleVfxLayer)',
    loopMode: 'One-Shot (Aura: Loop)',
    naming: 'vfx_elem_{element}_{tier}',
  },
  {
    category: 'Environmental & Cinematic',
    assetName: '2D Camera Zoom, Vignette, ImpactFrame, Shake',
    canvasSize: 'Viewport Responsive (16:9 Stage)',
    framesFps: '60fps GPU Compositor (transform/opacity)',
    duration: 'ImpactFrame 110ms · Camera Focus 520–820ms',
    pivotAnchor: 'Stage Center / Active Caster Side',
    layersFormat: 'CSS GPU Transform + Atmospheric Radial Scrim',
    loopMode: 'Triggered Event (Reduced-Motion Safe)',
    naming: 'cam_{action}_{side} · fx_impact_{element}',
  },
];

export const JS_ARCHITECTURE_PSEUDOCODE = `// Arsitektur Reusable 2D Cinematic Combat VFX & Camera (Legenda Shinobi)
class CinematicActionDirector {
  triggerSignatureJutsu(actor, jutsu, targets) {
    // 1. Cut-In 16:9 + 2D Cinematic Camera Dolly-In (compositor-only GPU)
    this.camera.focus({ side: actor.side, zoom: 1.06, durationMs: 650 });
    this.cutIn.play({ asset: HD_CUTIN[actor.gender], element: jutsu.element });

    // 2. Dual-Rate Animation Clip (24fps stepped primary / 60fps smooth secondary)
    this.rig.play(actor.uid, 'cast', { primaryFps: 24, secondaryFps: 60 });

    // 3. Impact Beat: Hitstop 70ms + 5-Layer Elemental Brush VFX + ScreenShake
    this.timeline.at(340, () => {
      this.hitstop.freeze({ primaryScale: 0, secondaryScale: 0.3, ms: 70 });
      this.impactFrame.flash({ theme: jutsu.element, durationMs: 110 });
      this.camera.shake(jutsu.isCrit ? 'kuat' : 'sedang');
      targets.forEach((t) => this.vfxPool.spawn5LayerBrush(t.uid, jutsu.category));
    });
  }
}`;

export const PRODUCTION_WORKFLOW_6 = [
  {
    phase: 'Fase 1 — Identitas & Referensi Gaya',
    desc: 'Tetapkan kombinasi ANIME_ART_STYLE_LIBRARY (Modern Shonen + Sakuga Action + Splash Art + Cel Shading + Graphic Ink) dan palet warna 5 elemen.',
  },
  {
    phase: 'Fase 2 — Desain Karakter & Aset HD Studio',
    desc: 'Produksi aset konsisten per gender (Full-Body 3:4, Bust-Up 1:1 untuk 7 ekspresi, dan Cut-In 16:9) sekaligus menjaga siluet kontras Pria vs Kunoichi.',
  },
  {
    phase: 'Fase 3 — Sistem Rig Dual-Rate & Fallback Vektor',
    desc: 'Siapkan rig hierarkis 24/60fps dengan 2-layer anti-clipping grip & fallback otomatis (Zero-Broken-Image) agar kustomisasi penuh tetap berjalan.',
  },
  {
    phase: 'Fase 4 — 5-Layer Elemental Brush VFX',
    desc: 'Susun setiap jurus dari 5 lapisan: Atmospheric Glow -> Primary Brush Shape -> White Energy Core -> Directional Particles -> Impact Shockwave.',
  },
  {
    phase: 'Fase 5 — 2D Cinematic Camera & Compositing',
    desc: 'Sinkronkan zoom kamera, color-grade vignette elemen, Hitstop 70ms, ImpactFrame 110ms, dan ScreenShake teredam dalam satu orkestrasi waktu.',
  },
  {
    phase: 'Fase 6 — QA Performa, Offline & Aksesibilitas',
    desc: 'Pastikan bundle 100% offline via Vite ES import, properti GPU transform/opacity saja, pembersihan timer otomatis, dan kepatuhan prefers-reduced-motion.',
  },
];

export interface ResearchSourceItem {
  title: string;
  publisher: string;
  url: string;
  evidenceUsed: string;
}

export const RESEARCH_SOURCES: ResearchSourceItem[] = [
  {
    title: 'Demon Slayer: Kimetsu no Yaiba Producer Yūma Takahashi Interview',
    publisher: 'Anime News Network (ANN)',
    url: 'https://www.animenewsnetwork.com/interview/2019-09-25/demon-slayer-kimetsu-no-yaiba-producer-yuma-takahashi/.151492',
    evidenceUsed: 'VERIFIED FACT: Inspirasi ukiyo-e untuk Water Breathing, peran gambar tangan 2D di atas kamera 3D, dan kolaborasi tim Digital ufotable.',
  },
  {
    title: 'ufotable Digital Team & Director of Photography Yūichi Terao Production Studies',
    publisher: 'Sakuga Blog',
    url: 'https://blog.sakugabooru.com/',
    evidenceUsed: 'VERIFIED FACT: Keterlibatan tim Digital sejak pra-produksi/storyboard, integrasi lighting/rim-light, serta kredit animator utama (Masayuki Kunihiro, Nozomu Abe, Kazuhiro Miwa).',
  },
  {
    title: 'Kimetsu no Yaiba Manga Volume 17 — Author Note (Koyoharu Gotouge)',
    publisher: 'Shueisha / VIZ Media',
    url: 'https://www.viz.com/demon-slayer-kimetsu-no-yaiba',
    evidenceUsed: 'VERIFIED FACT: Penjelasan bahwa efek visual Breathing Styles adalah representasi artistik yang dirasakan pengamat, berbeda dari Blood Demon Arts yang mematerialkan unsur supernatural.',
  },
  {
    title: 'Analisis Referensi Animasi & Rig 2D — Ren Kurogane (Dokumen Internal Proyek)',
    publisher: 'Legenda Shinobi R&D',
    url: '#internal-pdf',
    evidenceUsed: 'TERUKUR/INFERENSI/USULAN: Base timeline 24fps, anti-clipping 2-layer weapon grip, Dual-Rate 24/60fps, Hitstop 70ms (0x/0.3x), dan recovery cepat 7 frame.',
  },
];
