import type { RigAnimState } from '../components/sprites/shinobiRigEngine';
import type { JutsuDef, JutsuDeliveryMode } from './types';

export type JutsuApproachMode =
  | 'melee_run'
  | 'melee_kick'
  | 'melee_slam'
  | 'melee_combo'
  | 'in_place';

export type JutsuSealPose = 'guard_seal' | 'crouch_charge' | 'cast' | 'none';

export interface JutsuChoreographySpec {
  /** Primary body pose executed when unleashing the jutsu */
  rigPose: RigAnimState;
  /** Whether the shinobi dashes up to the enemy (with back-hop return) or casts in place */
  approach: JutsuApproachMode;
  /** Optional quick preparatory hand-seal or stance before unleashing */
  sealPose: JutsuSealPose;
  /** Stage VFX delivery lane in battle */
  stageVfx: JutsuDeliveryMode;
  /** Short Indonesian choreography label for Encyclopedia/battle readability */
  styleLabel: string;
}

/**
 * Complete per-skill animation choreography matrix for all 59 jutsus in JUTSU_CATALOG.
 * Every skill has a tailored combination of approach, preparatory seal, body pose,
 * and stage VFX so no elemental tree feels repetitive.
 */
export const JUTSU_CHOREOGRAPHY_MAP: Record<string, JutsuChoreographySpec> = {
  // === TAIJUTSU (6) ===
  tai_tendangan_daun: {
    rigPose: 'spin_kick',
    approach: 'melee_kick',
    sealPose: 'none',
    stageVfx: 'melee_dash',
    styleLabel: 'Lari Sprint -> Tendangan Putar -> Lompat Mundur',
  },
  tai_seribu_bayangan: {
    rigPose: 'ragdoll_combo',
    approach: 'melee_combo',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Kombo Seribu Bayangan -> Lompat Mundur',
  },
  tai_fokus_cakra: {
    rigPose: 'crouch_charge',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'self_aura',
    styleLabel: 'Kuda-Kuda Fokus -> Ledakan Aura Cakra',
  },
  tai_perisai_cakra_merah: {
    rigPose: 'guard_seal',
    approach: 'in_place',
    sealPose: 'none',
    stageVfx: 'self_aura',
    styleLabel: 'Segel Bertahan -> Kubah Cakra Merah',
  },
  tai_jarum_beracun: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'projectile',
    styleLabel: 'Lemparan Beruntun Jarum Kunai',
  },
  tai_segel_yinyang: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'self_aura',
    styleLabel: 'Segel Yin-Yang Langit Pemulih',
  },

  // === GENJUTSU (4) ===
  gen_tatapan_pusing: {
    rigPose: 'cast',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Segel Jari -> Tatapan Ilusi',
  },
  gen_kawanan_gagak: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Kibasan Jubah -> Kawanan Gagak',
  },
  gen_belenggu_cermin: {
    rigPose: 'guard_seal',
    approach: 'in_place',
    sealPose: 'cast',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Kunci Segel Cermin Mental',
  },
  gen_bulan_merah: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Panggilan Bulan Merah Langit',
  },

  // === ELEMEN API (7) ===
  api_bola_api: {
    rigPose: 'cast',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'projectile',
    styleLabel: 'Segel Harimau -> Semburan Bola Api',
  },
  api_bunga_phoenix: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'projectile',
    styleLabel: 'Rentetan Semburan Bunga Phoenix',
  },
  api_roda_membara: {
    rigPose: 'spin_kick',
    approach: 'melee_kick',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Terjangan Putaran Roda Api -> Lompat Mundur',
  },
  api_naga_membara: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'projectile',
    styleLabel: 'Hantaman Telapak -> Pusaran Naga Api',
  },
  api_sayap_phoenix: {
    rigPose: 'aerial_leap',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'sky_strike',
    styleLabel: 'Lompatan Sayap Phoenix Udara',
  },
  api_ledakan_neraka: {
    rigPose: 'ground_slam',
    approach: 'melee_slam',
    sealPose: 'crouch_charge',
    stageVfx: 'ground_eruption',
    styleLabel: 'Lari -> Hantaman Vulkanik -> Lompat Mundur',
  },
  api_matahari_jounin: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'sky_strike',
    styleLabel: 'Panggilan Surya Kembar dari Langit',
  },

  // === ELEMEN AIR (7) ===
  air_cambuk_air: {
    rigPose: 'attack',
    approach: 'in_place',
    sealPose: 'none',
    stageVfx: 'projectile',
    styleLabel: 'Sabetan Cambuk Tekanan Air',
  },
  air_embun_pemulih: {
    rigPose: 'guard_seal',
    approach: 'in_place',
    sealPose: 'cast',
    stageVfx: 'self_aura',
    styleLabel: 'Segel Embun Pemulih Tim',
  },
  air_kubah_perisai: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'self_aura',
    styleLabel: 'Sentuhan Tanah -> Kubah Perisai Air',
  },
  air_penjara_beku: {
    rigPose: 'cast',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'ground_eruption',
    styleLabel: 'Segel Es -> Kurungan Penjara Beku',
  },
  air_hiu_samudra: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'projectile',
    styleLabel: 'Dorongan Arus -> Rudal Hiu Samudra',
  },
  air_naga_tsunami: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'ground_eruption',
    styleLabel: 'Hantaman Telapak -> Gelombang Naga',
  },
  air_berkah_samudra: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'self_aura',
    styleLabel: 'Doa Langit -> Berkah Samudra Agung',
  },

  // === ELEMEN PETIR (8) ===
  petir_sengatan_kilat: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'none',
    stageVfx: 'projectile',
    styleLabel: 'Sentakan Tangan -> Sengatan Kilat',
  },
  petir_tombak_halilintar: {
    rigPose: 'attack',
    approach: 'melee_run',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Lari Kilat -> Tusukan Tombak -> Lompat Mundur',
  },
  petir_rantai_belenggu: {
    rigPose: 'cast',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'ground_eruption',
    styleLabel: 'Segel Listrik -> Rantai Belenggu',
  },
  petir_seribu_burung: {
    rigPose: 'ragdoll_combo',
    approach: 'melee_combo',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Sprint Ribuan Kilat -> Tusukan Penembus',
  },
  petir_sambaran_langit: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'sky_strike',
    styleLabel: 'Tunjuk Langit -> Sambaran Petir Tunggal',
  },
  petir_badai_langit: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'sky_strike',
    styleLabel: 'Panggilan Guntur -> Pilar Petir Kembar',
  },
  petir_roh_dewa: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'sky_strike',
    styleLabel: 'Segel Tanah -> Kebangkitan Roh Halilintar',
  },
  petir_naga_kirin: {
    rigPose: 'aerial_leap',
    approach: 'in_place',
    sealPose: 'sky_summon' === 'sky_summon' ? 'guard_seal' : 'none',
    stageVfx: 'sky_strike',
    styleLabel: 'Lompatan Awan -> Amukan Naga Kirin',
  },

  // === ELEMEN ANGIN (7) ===
  angin_bilah_topan: {
    rigPose: 'attack',
    approach: 'in_place',
    sealPose: 'none',
    stageVfx: 'projectile',
    styleLabel: 'Sabetan Tajam Bilah Angin',
  },
  angin_pusaran_daun: {
    rigPose: 'spin_kick',
    approach: 'in_place',
    sealPose: 'none',
    stageVfx: 'projectile',
    styleLabel: 'Putaran Tubuh -> Pusaran Angin Kembar',
  },
  angin_shuriken_topan: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'projectile',
    styleLabel: 'Lemparan Penuh Shuriken Badai Cakra',
  },
  angin_tornado_raksasa: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'ground_eruption',
    styleLabel: 'Putaran Langit -> Tornado Raksasa',
  },
  angin_tebasan_badai: {
    rigPose: 'ragdoll_combo',
    approach: 'melee_combo',
    sealPose: 'none',
    stageVfx: 'melee_dash',
    styleLabel: 'Sprint Badai -> Tebasan Beruntun -> Lompat Mundur',
  },
  angin_tarian_badai: {
    rigPose: 'spin_kick',
    approach: 'melee_kick',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Tarian Tendangan Badai -> Lompat Mundur',
  },
  angin_sayap_garuda: {
    rigPose: 'aerial_leap',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'projectile',
    styleLabel: 'Lompatan Garuda -> Tebasan Langit Robek',
  },

  // === ELEMEN TANAH (6) ===
  tanah_pilar_batu: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'ground_eruption',
    styleLabel: 'Hantaman Telapak -> Pilar Batu',
  },
  tanah_dinding_besi: {
    rigPose: 'guard_seal',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'self_aura',
    styleLabel: 'Segel Tanah -> Benteng Dinding Batu',
  },
  tanah_golem_penghancur: {
    rigPose: 'ground_slam',
    approach: 'melee_slam',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Lari Berat -> Tinju Golem -> Lompat Mundur',
  },
  tanah_naga_golem: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'ground_eruption',
    styleLabel: 'Panggilan Lumpur -> Naga Golem',
  },
  tanah_gempa_bumi: {
    rigPose: 'ground_slam',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'ground_eruption',
    styleLabel: 'Hentakan Kaki & Tinju -> Gempa Bumi',
  },
  tanah_meteor_kuno: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'sky_strike',
    styleLabel: 'Segel Langit -> Jatuhan Meteor Kuno',
  },

  // === BLOODLINE (8) ===
  bl_api_hitam: {
    rigPose: 'cast',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Fokus Mata Cakra -> Kobaran Api Hitam',
  },
  bl_ilusi_bulan: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Panggilan Bulan Darah -> Ilusi Total',
  },
  bl_peti_pasir: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'cast',
    stageVfx: 'ground_eruption',
    styleLabel: 'Genggaman Pasir -> Peti Mati Emas',
  },
  bl_tsunami_pasir: {
    rigPose: 'ground_slam',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'ground_eruption',
    styleLabel: 'Hantaman Tanah -> Tsunami Pasir Emas',
  },
  bl_panther_hitam: {
    rigPose: 'ragdoll_combo',
    approach: 'melee_combo',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Serbuan Macan Kilat -> Kombo -> Lompat Mundur',
  },
  bl_gelombang_hitam: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'sky_strike',
    styleLabel: 'Awan Petir Hitam -> Sabetan Langit',
  },
  bl_cermin_es: {
    rigPose: 'guard_seal',
    approach: 'in_place',
    sealPose: 'cast',
    stageVfx: 'ground_eruption',
    styleLabel: 'Segel Kristal -> Cermin Es Abadi',
  },
  bl_badai_salju: {
    rigPose: 'aerial_leap',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'sky_strike',
    styleLabel: 'Lompatan Salju -> Badai Kutub',
  },

  // === KINJUTSU TERLARANG (6) ===
  kin_battojutsu: {
    rigPose: 'attack',
    approach: 'melee_run',
    sealPose: 'crouch_charge',
    stageVfx: 'melee_dash',
    styleLabel: 'Kuda-Kuda Iai -> Sprint Tebasan Kilat -> Lompat Mundur',
  },
  kin_boneka_bayangan: {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'genjutsu_illusion',
    styleLabel: 'Tarikan Benang Cakra -> Boneka Bayangan',
  },
  kin_gelombang_roh: {
    rigPose: 'sky_summon',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'sky_strike',
    styleLabel: 'Panggilan Roh Purba -> Badai Langit',
  },
  kin_phoenix_abadi: {
    rigPose: 'aerial_leap',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'sky_strike',
    styleLabel: 'Terbang Phoenix -> Tukikan Api Abadi',
  },
  kin_tsunami_naga: {
    rigPose: 'palm_slam',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'ground_eruption',
    styleLabel: 'Hantaman Samudra -> Amukan Naga Air',
  },
  kin_segel_yinyang_agung: {
    rigPose: 'guard_seal',
    approach: 'in_place',
    sealPose: 'crouch_charge',
    stageVfx: 'self_aura',
    styleLabel: 'Segel Agung Yin-Yang -> Pemulihan & Perisai',
  },
};

export function getJutsuChoreography(jutsu?: Pick<JutsuDef, 'id' | 'category' | 'deliveryMode' | 'target'> | null): JutsuChoreographySpec {
  if (jutsu && JUTSU_CHOREOGRAPHY_MAP[jutsu.id]) {
    return JUTSU_CHOREOGRAPHY_MAP[jutsu.id];
  }
  if (!jutsu) {
    return {
      rigPose: 'cast',
      approach: 'in_place',
      sealPose: 'guard_seal',
      stageVfx: 'projectile',
      styleLabel: 'Segel Cakra -> Serangan Jurus',
    };
  }
  if (jutsu.target === 'diri' || jutsu.target === 'semua_sekutu' || jutsu.deliveryMode === 'self_aura') {
    return {
      rigPose: 'guard_seal',
      approach: 'in_place',
      sealPose: 'crouch_charge',
      stageVfx: 'self_aura',
      styleLabel: 'Segel Bertahan -> Aura Pemulih',
    };
  }
  if (jutsu.deliveryMode === 'melee_dash' || jutsu.category === 'taijutsu') {
    return {
      rigPose: 'spin_kick',
      approach: 'melee_kick',
      sealPose: 'none',
      stageVfx: 'melee_dash',
      styleLabel: 'Lari Ninja -> Hantaman Jarak Dekat -> Lompat Mundur',
    };
  }
  if (jutsu.deliveryMode === 'sky_strike') {
    return {
      rigPose: 'sky_summon',
      approach: 'in_place',
      sealPose: 'guard_seal',
      stageVfx: 'sky_strike',
      styleLabel: 'Panggilan Langit -> Sambaran Area',
    };
  }
  if (jutsu.deliveryMode === 'ground_eruption') {
    return {
      rigPose: 'palm_slam',
      approach: 'in_place',
      sealPose: 'crouch_charge',
      stageVfx: 'ground_eruption',
      styleLabel: 'Hantaman Telapak -> Letusan Tanah',
    };
  }
  if (jutsu.deliveryMode === 'genjutsu_illusion' || jutsu.category === 'genjutsu') {
    return {
      rigPose: 'cast',
      approach: 'in_place',
      sealPose: 'guard_seal',
      stageVfx: 'genjutsu_illusion',
      styleLabel: 'Segel Ilusi -> Genjutsu',
    };
  }
  return {
    rigPose: 'throw_burst',
    approach: 'in_place',
    sealPose: 'guard_seal',
    stageVfx: 'projectile',
    styleLabel: 'Segel -> Proyektil Elemen',
  };
}
