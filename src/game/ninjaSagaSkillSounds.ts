/**
 * ============================================================================
 * NINJA SAGA ORIGINAL SKILL SOUND EFFECTS CATALOG (39 AUTHENTIC MP3 CUES)
 * ============================================================================
 * Maps all 39 uploaded Ninja Saga MP3 audio clips directly to specific jutsu IDs,
 * elemental pools, weapon slashes, critical hits, genjutsu flute cues, heals,
 * seals, beast telegraphs, and victory fanfare.
 */

export const NINJA_SAGA_SKILL_MP3 = {
  // Taijutsu & Martial Strikes
  punchThud: '/assets/aistudio/skill_197_snd64_5c635cbd.mp3',
  sealSnap: '/assets/aistudio/skill_338_snd113_1b5a95cb.mp3',
  taiKick: '/assets/aistudio/skill_818_snd66_7a404ea3.mp3',
  taiPop: '/assets/aistudio/skill_818_snd70_ebfc1782.mp3',
  taiHeavy: '/assets/aistudio/skill_853_snd135_910d86b4.mp3',
  taiSnap: '/assets/aistudio/skill_885_snd61_2ba080dd.mp3',
  taiBlunt: '/assets/aistudio/skill_893_snd84_6cd4de0a.mp3',

  // Blade, Kunai & Shuriken Slashes
  bladeWhoosh: '/assets/aistudio/skill_396_snd68_815b0fd9.mp3',
  multiSlice: '/assets/aistudio/skill_496_snd200_f2efb47a.mp3',
  doubleSlash: '/assets/aistudio/skill_496_snd201_95a19dd4.mp3',
  kunaiWhiz: '/assets/aistudio/skill_855_snd86_c60c3f30.mp3',
  stormSlash: '/assets/aistudio/skill_855_snd100_78dbb011.mp3',
  swordClang: '/assets/aistudio/skill_857_snd61_884ff5bb.mp3',
  arcSlash: '/assets/aistudio/skill_893_snd59_7a4f1621.mp3',

  // Fire (Api) & Explosive Blasts
  fireBurstRoar: '/assets/aistudio/skill_492_snd80_db6bae64.mp3',
  fireBoom: '/assets/aistudio/skill_494_snd93_e687b39d.mp3',
  fireExplode: '/assets/aistudio/skill_806_snd87_7877b0a4.mp3',
  fireSwoosh: '/assets/aistudio/skill_807_snd61_bed94010.mp3',
  fireRoar: '/assets/aistudio/skill_853_snd100_06715a4a.mp3',
  fireWave: '/assets/aistudio/skill_855_snd118_be8db7dc.mp3',
  energyDetonate: '/assets/aistudio/skill_978_snd57_5542ae74.mp3',

  // Wind (Angin) & Cyclone
  windGale: '/assets/aistudio/skill_808_snd60_7ff95181.mp3',
  windCyclone: '/assets/aistudio/skill_876_snd62_69affadc.mp3',

  // Water (Air) & Ice Crystal
  waterWave: '/assets/aistudio/skill_492_snd79_6414426e.mp3',
  iceFlashCut: '/assets/aistudio/skill_834_snd94_49c31a2d.mp3',
  iceChimeShatter: '/assets/aistudio/skill_857_snd75_cfb45231.mp3',

  // Lightning (Petir) & Chakra Beam
  thunderSlash: '/assets/aistudio/skill_818_snd82_2b68f649.mp3',
  lightningStrike: '/assets/aistudio/skill_892_snd78_bdfb42f2.mp3',
  lightningBlade: '/assets/aistudio/skill_896_snd60_9a3555f9.mp3',
  chakraBeam: '/assets/aistudio/skill_908_snd73_7e8cb692.mp3',

  // Earth (Tanah) & Heavy Shockwave
  earthQuake: '/assets/aistudio/skill_819_snd104_4f8ec835.mp3',
  earthCharge: '/assets/aistudio/skill_852_snd76_d15aefba.mp3',
  groundSlam: '/assets/aistudio/skill_855_snd114_6d62a77a.mp3',
  subBassBoom: '/assets/aistudio/skill_877_snd85_6ea9d93f.mp3',

  // Genjutsu, Seal, Heal, Aura, Boss Roar & Fanfare
  fanfare: '/assets/aistudio/skill_553_snd61_30abe047.mp3',
  genjutsuFlute: '/assets/aistudio/skill_851_snd76_94ac1691.mp3',
  shrineBell: '/assets/aistudio/skill_857_snd72_033fbb20.mp3',
  beastRoar: '/assets/aistudio/skill_877_snd79_3d0e4bb1.mp3',
  auraSurge: '/assets/aistudio/skill_901_snd260_b288b74b.mp3',
} as const;

export type NinjaSagaSfxKey = keyof typeof NINJA_SAGA_SKILL_MP3;

export interface SkillSoundCueStep {
  key: NinjaSagaSfxKey;
  delayMs?: number;
  volume?: number;
  playbackRate?: number;
}

/** Exact per-skill multi-layer Ninja Saga sound recipes for all 59 jutsus in the catalog (100% unique signatures) */
export const SKILL_ID_SOUND_MAP: Record<string, SkillSoundCueStep[]> = {
  // === TAIJUTSU (6) ===
  tai_tendangan_daun: [
    { key: 'windGale', volume: 0.56, playbackRate: 1.14 },
    { key: 'taiKick', delayMs: 95, volume: 0.74, playbackRate: 1.05 },
  ],
  tai_seribu_bayangan: [
    { key: 'taiPop', volume: 0.58, playbackRate: 1.12 },
    { key: 'multiSlice', delayMs: 110, volume: 0.68, playbackRate: 1.08 },
    { key: 'taiHeavy', delayMs: 250, volume: 0.74, playbackRate: 0.96 },
  ],
  tai_fokus_cakra: [
    { key: 'sealSnap', volume: 0.54, playbackRate: 1.18 },
    { key: 'auraSurge', delayMs: 75, volume: 0.68, playbackRate: 1.06 },
  ],
  tai_perisai_cakra_merah: [
    { key: 'sealSnap', volume: 0.62, playbackRate: 0.94 },
    { key: 'auraSurge', delayMs: 105, volume: 0.68, playbackRate: 0.92 },
    { key: 'shrineBell', delayMs: 220, volume: 0.52, playbackRate: 1.12 },
  ],
  tai_jarum_beracun: [
    { key: 'kunaiWhiz', volume: 0.7, playbackRate: 1.18 },
    { key: 'doubleSlash', delayMs: 120, volume: 0.62, playbackRate: 1.14 },
    { key: 'taiPop', delayMs: 220, volume: 0.5, playbackRate: 1.2 },
  ],
  tai_segel_yinyang: [
    { key: 'shrineBell', volume: 0.66, playbackRate: 0.98 },
    { key: 'taiSnap', delayMs: 150, volume: 0.68, playbackRate: 1.06 },
    { key: 'auraSurge', delayMs: 260, volume: 0.58, playbackRate: 1.08 },
  ],

  // === GENJUTSU (4) ===
  gen_tatapan_pusing: [
    { key: 'genjutsuFlute', volume: 0.7, playbackRate: 1.08 },
    { key: 'taiPop', delayMs: 190, volume: 0.44, playbackRate: 0.88 },
  ],
  gen_kawanan_gagak: [
    { key: 'genjutsuFlute', volume: 0.62, playbackRate: 0.96 },
    { key: 'windGale', delayMs: 135, volume: 0.58, playbackRate: 1.16 },
    { key: 'arcSlash', delayMs: 245, volume: 0.54, playbackRate: 1.12 },
  ],
  gen_belenggu_cermin: [
    { key: 'shrineBell', volume: 0.66, playbackRate: 1.15 },
    { key: 'iceChimeShatter', delayMs: 165, volume: 0.66, playbackRate: 1.06 },
  ],
  gen_bulan_merah: [
    { key: 'genjutsuFlute', volume: 0.72, playbackRate: 0.86 },
    { key: 'subBassBoom', delayMs: 260, volume: 0.68, playbackRate: 0.9 },
  ],

  // === API / FIRE (7) ===
  api_bola_api: [
    { key: 'fireSwoosh', volume: 0.68, playbackRate: 1.06 },
    { key: 'fireExplode', delayMs: 175, volume: 0.66, playbackRate: 1.04 },
  ],
  api_bunga_phoenix: [
    { key: 'fireSwoosh', volume: 0.62, playbackRate: 1.18 },
    { key: 'fireWave', delayMs: 145, volume: 0.68, playbackRate: 1.12 },
    { key: 'fireSwoosh', delayMs: 270, volume: 0.56, playbackRate: 1.22 },
  ],
  api_roda_membara: [
    { key: 'fireRoar', volume: 0.66, playbackRate: 1.1 },
    { key: 'taiBlunt', delayMs: 175, volume: 0.7, playbackRate: 1.02 },
  ],
  api_naga_membara: [
    { key: 'fireBurstRoar', volume: 0.72, playbackRate: 0.96 },
    { key: 'fireBoom', delayMs: 215, volume: 0.74, playbackRate: 0.98 },
  ],
  api_sayap_phoenix: [
    { key: 'windGale', volume: 0.56, playbackRate: 1.05 },
    { key: 'fireWave', delayMs: 95, volume: 0.7, playbackRate: 1.04 },
    { key: 'energyDetonate', delayMs: 230, volume: 0.7, playbackRate: 1.08 },
  ],
  api_ledakan_neraka: [
    { key: 'fireRoar', volume: 0.68, playbackRate: 0.9 },
    { key: 'groundSlam', delayMs: 160, volume: 0.7, playbackRate: 0.94 },
    { key: 'fireBoom', delayMs: 265, volume: 0.78, playbackRate: 0.92 },
  ],
  api_matahari_jounin: [
    { key: 'fireBurstRoar', volume: 0.74, playbackRate: 0.88 },
    { key: 'chakraBeam', delayMs: 140, volume: 0.62, playbackRate: 0.95 },
    { key: 'energyDetonate', delayMs: 280, volume: 0.78, playbackRate: 0.9 },
  ],

  // === AIR / WATER (7) ===
  air_cambuk_air: [
    { key: 'waterWave', volume: 0.66, playbackRate: 1.16 },
    { key: 'bladeWhoosh', delayMs: 135, volume: 0.62, playbackRate: 1.12 },
  ],
  air_embun_pemulih: [
    { key: 'shrineBell', volume: 0.64, playbackRate: 1.08 },
    { key: 'waterWave', delayMs: 115, volume: 0.54, playbackRate: 1.14 },
  ],
  air_kubah_perisai: [
    { key: 'waterWave', volume: 0.62, playbackRate: 0.95 },
    { key: 'auraSurge', delayMs: 130, volume: 0.64, playbackRate: 1.02 },
  ],
  air_penjara_beku: [
    { key: 'waterWave', volume: 0.6, playbackRate: 1.02 },
    { key: 'iceChimeShatter', delayMs: 175, volume: 0.72, playbackRate: 0.96 },
  ],
  air_hiu_samudra: [
    { key: 'waterWave', volume: 0.7, playbackRate: 0.92 },
    { key: 'groundSlam', delayMs: 205, volume: 0.7, playbackRate: 1.04 },
  ],
  air_naga_tsunami: [
    { key: 'waterWave', volume: 0.74, playbackRate: 0.86 },
    { key: 'earthQuake', delayMs: 210, volume: 0.7, playbackRate: 0.94 },
  ],
  air_berkah_samudra: [
    { key: 'shrineBell', volume: 0.66, playbackRate: 1.02 },
    { key: 'waterWave', delayMs: 110, volume: 0.54, playbackRate: 1.08 },
    { key: 'fanfare', delayMs: 210, volume: 0.56, playbackRate: 1.05 },
  ],

  // === PETIR / LIGHTNING (8) ===
  petir_sengatan_kilat: [
    { key: 'lightningStrike', volume: 0.68, playbackRate: 1.18 },
    { key: 'taiSnap', delayMs: 110, volume: 0.56, playbackRate: 1.14 },
  ],
  petir_tombak_halilintar: [
    { key: 'lightningBlade', volume: 0.7, playbackRate: 1.08 },
    { key: 'thunderSlash', delayMs: 145, volume: 0.68, playbackRate: 1.06 },
  ],
  petir_rantai_belenggu: [
    { key: 'sealSnap', volume: 0.62, playbackRate: 1.12 },
    { key: 'lightningStrike', delayMs: 120, volume: 0.68, playbackRate: 1.02 },
    { key: 'swordClang', delayMs: 230, volume: 0.52, playbackRate: 1.16 },
  ],
  petir_seribu_burung: [
    { key: 'chakraBeam', volume: 0.66, playbackRate: 1.14 },
    { key: 'lightningBlade', delayMs: 165, volume: 0.76, playbackRate: 1.04 },
    { key: 'punchThud', delayMs: 260, volume: 0.62, playbackRate: 1.1 },
  ],
  petir_sambaran_langit: [
    { key: 'lightningStrike', volume: 0.74, playbackRate: 0.96 },
    { key: 'fireExplode', delayMs: 195, volume: 0.68, playbackRate: 1.08 },
  ],
  petir_badai_langit: [
    { key: 'lightningStrike', volume: 0.7, playbackRate: 0.92 },
    { key: 'thunderSlash', delayMs: 140, volume: 0.64, playbackRate: 0.98 },
    { key: 'energyDetonate', delayMs: 260, volume: 0.74, playbackRate: 0.96 },
  ],
  petir_roh_dewa: [
    { key: 'chakraBeam', volume: 0.68, playbackRate: 0.9 },
    { key: 'lightningStrike', delayMs: 210, volume: 0.76, playbackRate: 0.9 },
  ],
  petir_naga_kirin: [
    { key: 'beastRoar', volume: 0.68, playbackRate: 0.92 },
    { key: 'lightningStrike', delayMs: 190, volume: 0.8, playbackRate: 0.88 },
    { key: 'fireBoom', delayMs: 350, volume: 0.74, playbackRate: 0.9 },
  ],

  // === ANGIN / WIND (7) ===
  angin_bilah_topan: [
    { key: 'windGale', volume: 0.64, playbackRate: 1.15 },
    { key: 'bladeWhoosh', delayMs: 105, volume: 0.68, playbackRate: 1.1 },
  ],
  angin_pusaran_daun: [
    { key: 'windGale', volume: 0.66, playbackRate: 1.04 },
    { key: 'arcSlash', delayMs: 135, volume: 0.64, playbackRate: 1.08 },
  ],
  angin_shuriken_topan: [
    { key: 'kunaiWhiz', volume: 0.7, playbackRate: 1.08 },
    { key: 'stormSlash', delayMs: 155, volume: 0.74, playbackRate: 1.05 },
  ],
  angin_tornado_raksasa: [
    { key: 'windCyclone', volume: 0.74, playbackRate: 0.92 },
    { key: 'subBassBoom', delayMs: 240, volume: 0.56, playbackRate: 1.02 },
  ],
  angin_tebasan_badai: [
    { key: 'stormSlash', volume: 0.72, playbackRate: 1.12 },
    { key: 'doubleSlash', delayMs: 150, volume: 0.7, playbackRate: 1.08 },
  ],
  angin_tarian_badai: [
    { key: 'windCyclone', volume: 0.64, playbackRate: 1.1 },
    { key: 'multiSlice', delayMs: 185, volume: 0.7, playbackRate: 1.12 },
    { key: 'taiKick', delayMs: 290, volume: 0.62, playbackRate: 1.08 },
  ],
  angin_sayap_garuda: [
    { key: 'windCyclone', volume: 0.7, playbackRate: 0.98 },
    { key: 'arcSlash', delayMs: 145, volume: 0.66, playbackRate: 0.94 },
    { key: 'fireWave', delayMs: 230, volume: 0.66, playbackRate: 1.06 },
  ],

  // === TANAH / EARTH (6) ===
  tanah_pilar_batu: [
    { key: 'earthCharge', volume: 0.64, playbackRate: 1.08 },
    { key: 'groundSlam', delayMs: 155, volume: 0.74, playbackRate: 1.02 },
  ],
  tanah_dinding_besi: [
    { key: 'earthCharge', volume: 0.64, playbackRate: 0.94 },
    { key: 'swordClang', delayMs: 155, volume: 0.68, playbackRate: 0.92 },
  ],
  tanah_golem_penghancur: [
    { key: 'earthQuake', volume: 0.7, playbackRate: 0.96 },
    { key: 'taiHeavy', delayMs: 215, volume: 0.76, playbackRate: 0.9 },
  ],
  tanah_naga_golem: [
    { key: 'beastRoar', volume: 0.64, playbackRate: 0.88 },
    { key: 'earthQuake', delayMs: 195, volume: 0.74, playbackRate: 0.92 },
  ],
  tanah_gempa_bumi: [
    { key: 'earthQuake', volume: 0.74, playbackRate: 0.86 },
    { key: 'subBassBoom', delayMs: 230, volume: 0.78, playbackRate: 0.86 },
  ],
  tanah_meteor_kuno: [
    { key: 'earthCharge', volume: 0.7, playbackRate: 0.86 },
    { key: 'windGale', delayMs: 130, volume: 0.6, playbackRate: 0.85 },
    { key: 'fireBoom', delayMs: 265, volume: 0.8, playbackRate: 0.88 },
  ],

  // === BLOODLINE (8) ===
  bl_api_hitam: [
    { key: 'fireBurstRoar', volume: 0.72, playbackRate: 0.85 },
    { key: 'subBassBoom', delayMs: 200, volume: 0.74, playbackRate: 0.88 },
  ],
  bl_ilusi_bulan: [
    { key: 'genjutsuFlute', volume: 0.72, playbackRate: 0.92 },
    { key: 'shrineBell', delayMs: 240, volume: 0.68, playbackRate: 0.9 },
  ],
  bl_peti_pasir: [
    { key: 'earthQuake', volume: 0.68, playbackRate: 1.06 },
    { key: 'groundSlam', delayMs: 215, volume: 0.74, playbackRate: 0.94 },
  ],
  bl_tsunami_pasir: [
    { key: 'earthCharge', volume: 0.68, playbackRate: 1.02 },
    { key: 'earthQuake', delayMs: 185, volume: 0.76, playbackRate: 0.98 },
    { key: 'windGale', delayMs: 270, volume: 0.56, playbackRate: 0.92 },
  ],
  bl_panther_hitam: [
    { key: 'beastRoar', volume: 0.68, playbackRate: 1.12 },
    { key: 'lightningBlade', delayMs: 185, volume: 0.74, playbackRate: 1.14 },
    { key: 'taiBlunt', delayMs: 290, volume: 0.66, playbackRate: 1.08 },
  ],
  bl_gelombang_hitam: [
    { key: 'chakraBeam', volume: 0.72, playbackRate: 0.88 },
    { key: 'energyDetonate', delayMs: 215, volume: 0.74, playbackRate: 0.92 },
  ],
  bl_cermin_es: [
    { key: 'iceFlashCut', volume: 0.7, playbackRate: 1.08 },
    { key: 'iceChimeShatter', delayMs: 155, volume: 0.74, playbackRate: 1.12 },
  ],
  bl_badai_salju: [
    { key: 'windCyclone', volume: 0.66, playbackRate: 1.06 },
    { key: 'iceChimeShatter', delayMs: 210, volume: 0.72, playbackRate: 1.02 },
  ],

  // === KINJUTSU TERLARANG (6) ===
  kin_battojutsu: [
    { key: 'swordClang', volume: 0.72, playbackRate: 1.14 },
    { key: 'iceFlashCut', delayMs: 105, volume: 0.74, playbackRate: 1.16 },
    { key: 'thunderSlash', delayMs: 215, volume: 0.76, playbackRate: 1.08 },
  ],
  kin_boneka_bayangan: [
    { key: 'genjutsuFlute', volume: 0.68, playbackRate: 1.14 },
    { key: 'sealSnap', delayMs: 210, volume: 0.68, playbackRate: 0.96 },
    { key: 'taiSnap', delayMs: 310, volume: 0.6, playbackRate: 0.92 },
  ],
  kin_gelombang_roh: [
    { key: 'chakraBeam', volume: 0.72, playbackRate: 0.86 },
    { key: 'beastRoar', delayMs: 140, volume: 0.6, playbackRate: 0.96 },
    { key: 'subBassBoom', delayMs: 270, volume: 0.76, playbackRate: 0.88 },
  ],
  kin_phoenix_abadi: [
    { key: 'fireBurstRoar', volume: 0.74, playbackRate: 1.06 },
    { key: 'fireWave', delayMs: 135, volume: 0.68, playbackRate: 1.08 },
    { key: 'fireBoom', delayMs: 255, volume: 0.78, playbackRate: 1.02 },
  ],
  kin_tsunami_naga: [
    { key: 'beastRoar', volume: 0.68, playbackRate: 0.95 },
    { key: 'waterWave', delayMs: 170, volume: 0.76, playbackRate: 0.9 },
    { key: 'groundSlam', delayMs: 310, volume: 0.66, playbackRate: 0.92 },
  ],
  kin_segel_yinyang_agung: [
    { key: 'shrineBell', volume: 0.72, playbackRate: 0.92 },
    { key: 'auraSurge', delayMs: 140, volume: 0.66, playbackRate: 0.96 },
    { key: 'groundSlam', delayMs: 250, volume: 0.74, playbackRate: 0.9 },
  ],
};

/** Element / Category rotating sound pools for any skill without an explicit skillId */
export const ELEMENT_SOUND_POOLS: Record<string, NinjaSagaSfxKey[]> = {
  api: ['fireSwoosh', 'fireRoar', 'fireWave', 'fireBurstRoar', 'fireExplode', 'fireBoom'],
  petir: ['lightningStrike', 'lightningBlade', 'thunderSlash', 'chakraBeam'],
  air: ['waterWave', 'iceFlashCut', 'iceChimeShatter'],
  angin: ['windGale', 'stormSlash', 'windCyclone', 'arcSlash', 'bladeWhoosh'],
  tanah: ['earthQuake', 'groundSlam', 'earthCharge', 'subBassBoom'],
  genjutsu: ['genjutsuFlute', 'shrineBell', 'auraSurge'],
  taijutsu: ['taiKick', 'punchThud', 'taiHeavy', 'taiSnap', 'taiBlunt', 'taiPop'],
  bloodline: ['chakraBeam', 'fireBurstRoar', 'iceFlashCut', 'beastRoar', 'energyDetonate'],
};

export const SLASH_SOUND_POOL: NinjaSagaSfxKey[] = [
  'bladeWhoosh',
  'arcSlash',
  'multiSlice',
  'doubleSlash',
  'kunaiWhiz',
  'swordClang',
];

export const CRIT_SOUND_POOL: NinjaSagaSfxKey[] = [
  'energyDetonate',
  'fireExplode',
  'thunderSlash',
  'taiHeavy',
];
