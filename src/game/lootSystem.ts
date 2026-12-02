import {
  CONSUMABLE_BY_ID,
  EQUIPMENT_BY_ID,
  MATERIAL_BY_ID,
} from './catalog';
import { normalizeHuntingProgress } from './huntingSystem';
import { MONSTER_PART_BLUEPRINTS } from './monsterPartSystem';
import type {
  BattleConfig,
  BrokenPartRecord,
  LootDropItem,
  LootLuckSnapshot,
  LootRarity,
  MissionDef,
  MonsterPartSlot,
  MonsterRigSpecies,
  NinjaProfile,
} from './types';

export type MonsterLootClass =
  | 'mission_enemy'
  | 'small_monster'
  | 'large_boss'
  | 'elder_boss'
  | 'tower_guardian'
  | 'story_boss';

export const RARITY_ORDER: LootRarity[] = [
  'umum',
  'tak_umum',
  'langka',
  'epik',
  'legendaris',
];

export const RARITY_META: Record<
  LootRarity,
  {
    label: string;
    shortLabel: string;
    textColor: string;
    accentColor: string;
    softBg: string;
    borderColor: string;
    rank: number;
  }
> = {
  umum: {
    label: 'Umum',
    shortLabel: 'Umum',
    textColor: '#475569',
    accentColor: '#64748B',
    softBg: '#F1F5F9',
    borderColor: '#CBD5E1',
    rank: 1,
  },
  tak_umum: {
    label: 'Tak Umum',
    shortLabel: 'Tak Umum',
    textColor: '#15803D',
    accentColor: '#16A34A',
    softBg: '#F0FDF4',
    borderColor: '#86EFAC',
    rank: 2,
  },
  langka: {
    label: 'Langka',
    shortLabel: 'Langka',
    textColor: '#1D4ED8',
    accentColor: '#2563EB',
    softBg: '#EFF6FF',
    borderColor: '#93C5FD',
    rank: 3,
  },
  epik: {
    label: 'Epik',
    shortLabel: 'Epik',
    textColor: '#7E22CE',
    accentColor: '#9333EA',
    softBg: '#FAF5FF',
    borderColor: '#D8B4FE',
    rank: 4,
  },
  legendaris: {
    label: 'Legendaris',
    shortLabel: 'Legendaris',
    textColor: '#B45309',
    accentColor: '#D97706',
    softBg: '#FFFBEB',
    borderColor: '#FCD34D',
    rank: 5,
  },
};

export const MONSTER_LOOT_CLASS_LABEL: Record<MonsterLootClass, string> = {
  mission_enemy: 'Musuh Misi',
  small_monster: 'Small Monster',
  large_boss: 'Large Monster Boss',
  elder_boss: 'Apex / Elder Boss',
  tower_guardian: 'Penjaga Menara',
  story_boss: 'Boss Kisah Kage',
};

interface RarityEntrySpec {
  kind: 'material' | 'consumable' | 'scroll';
  itemId: string;
  weight: number;
  minCount: number;
  maxCount: number;
}

type SpeciesRarityPool = Record<LootRarity, RarityEntrySpec[]>;

export interface PartBreakDropSpec {
  slot: MonsterPartSlot;
  partLabel: string;
  materialId: string;
  rarity: LootRarity;
  baseExtraCountChance: number; // Scales with Luck for x2 drop
  rareBonusMaterialId?: string;
}

/**
 * Unique body-part destruction rewards mapped 1-to-1 to every breakable anatomy zone
 * on every Small & Large Monster species.
 */
export const PART_BREAK_LOOT_MAP: Record<
  MonsterRigSpecies,
  Partial<Record<MonsterPartSlot, PartBreakDropSpec>>
> = {
  izuchi_bara: {
    head: {
      slot: 'head',
      partLabel: 'Jambul Bara',
      materialId: 'mat_jambul_bara',
      rarity: 'tak_umum',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_tulang_monster',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Ekor Sabit Rimba',
      materialId: 'mat_sabit_ekor_kadal',
      rarity: 'langka',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_tulang_monster',
    },
  },
  tengu_kecil: {
    head: {
      slot: 'head',
      partLabel: 'Paruh Cadas',
      materialId: 'mat_paruh_cadas',
      rarity: 'tak_umum',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_kulit_sisik',
    },
    body: {
      slot: 'body',
      partLabel: 'Sayap Tebing',
      materialId: 'mat_bulu_batu_tebing',
      rarity: 'langka',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_kulit_sisik',
    },
  },
  serigala_petir: {
    head: {
      slot: 'head',
      partLabel: 'Taring Statis',
      materialId: 'mat_taring_statis',
      rarity: 'tak_umum',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_tulang_monster',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Ekor Cambuk Kilat',
      materialId: 'mat_cambuk_statis',
      rarity: 'langka',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_sisik_orochi',
    },
  },
  magnamaru: {
    head: {
      slot: 'head',
      partLabel: 'Kepala & Moncong Beruang',
      materialId: 'mat_taring_kakibiru',
      rarity: 'langka',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_besi_ginkotsu',
    },
    body: {
      slot: 'body',
      partLabel: 'Zirah Bahu Kaki Biru',
      materialId: 'mat_pelat_bahu_biru',
      rarity: 'langka',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_besi_ginkotsu',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Lengan Cakar Baja',
      materialId: 'mat_cakar_baja_murni',
      rarity: 'epik',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_besi_ginkotsu',
    },
  },
  gosu_haraga: {
    head: {
      slot: 'head',
      partLabel: 'Mahkota Tanduk Kristal',
      materialId: 'mat_tanduk_embun',
      rarity: 'langka',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_besi_ginkotsu',
    },
    body: {
      slot: 'body',
      partLabel: 'Lengan Pelat Embun',
      materialId: 'mat_pelat_es_embun',
      rarity: 'langka',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_besi_ginkotsu',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Punggung Kristal Beku',
      materialId: 'mat_kristal_beku_murni',
      rarity: 'epik',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_ekor_kitsune',
    },
  },
  tamamitsune: {
    head: {
      slot: 'head',
      partLabel: 'Mahkota Sirip Rawa',
      materialId: 'mat_mahkota_lembayung',
      rarity: 'langka',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_ekor_kitsune',
    },
    body: {
      slot: 'body',
      partLabel: 'Sisik Sutra Lembayung',
      materialId: 'mat_sisik_sutra_halus',
      rarity: 'langka',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_ekor_kitsune',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Ekor Kipas Kabut',
      materialId: 'mat_kipas_ekor_kabut',
      rarity: 'epik',
      baseExtraCountChance: 0.2,
      rareBonusMaterialId: 'mat_ekor_kitsune',
    },
  },
  tengu_bishaten: {
    head: {
      slot: 'head',
      partLabel: 'Jambul Malam',
      materialId: 'mat_paruh_bayang',
      rarity: 'langka',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_ekor_kitsune',
    },
    body: {
      slot: 'body',
      partLabel: 'Sayap Sabit Rimba',
      materialId: 'mat_sayap_sabit_rimba',
      rarity: 'epik',
      baseExtraCountChance: 0.2,
      rareBonusMaterialId: 'mat_ekor_kitsune',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Ekor Pengait Gelap',
      materialId: 'mat_ekor_pengait_gelap',
      rarity: 'epik',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_sisik_orochi',
    },
  },
  raijinga: {
    head: {
      slot: 'head',
      partLabel: 'Tanduk Guntur Kembar',
      materialId: 'mat_tanduk_guntur',
      rarity: 'epik',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_sisik_orochi',
    },
    body: {
      slot: 'body',
      partLabel: 'Pelat Bahu Petir',
      materialId: 'mat_surai_petir_emas',
      rarity: 'epik',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_sisik_orochi',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Ekor Pecut Surya',
      materialId: 'mat_pecut_kilat_surya',
      rarity: 'legendaris',
      baseExtraCountChance: 0.16,
      rareBonusMaterialId: 'mat_sisik_orochi',
    },
  },
  naga_merah: {
    head: {
      slot: 'head',
      partLabel: 'Mahkota Tanduk Urat Bumi',
      materialId: 'mat_mahkota_urat_bumi',
      rarity: 'epik',
      baseExtraCountChance: 0.24,
      rareBonusMaterialId: 'mat_topeng_shogun',
    },
    body: {
      slot: 'body',
      partLabel: 'Sayap & Inti Bara',
      materialId: 'mat_sayap_obsidian_bara',
      rarity: 'epik',
      baseExtraCountChance: 0.22,
      rareBonusMaterialId: 'mat_topeng_shogun',
    },
    tail: {
      slot: 'tail',
      partLabel: 'Ekor Pedang Magma',
      materialId: 'mat_bilah_ekor_magma',
      rarity: 'legendaris',
      baseExtraCountChance: 0.18,
      rareBonusMaterialId: 'mat_topeng_shogun',
    },
  },
};

/**
 * Multi-tier Rarity Table item pools per monster species.
 * Every tier contains genuinely distinct materials, supplies, or rare scrolls.
 */
const SPECIES_RARITY_POOLS: Record<MonsterRigSpecies, SpeciesRarityPool> = {
  izuchi_bara: {
    umum: [
      { kind: 'material', itemId: 'mat_tulang_monster', weight: 68, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_hp_kecil', weight: 32, minCount: 1, maxCount: 1 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_tulang_monster', weight: 46, minCount: 2, maxCount: 3 },
      { kind: 'material', itemId: 'mat_jambul_bara', weight: 34, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_cp_kecil', weight: 20, minCount: 1, maxCount: 1 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_sabit_ekor_kadal', weight: 58, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 22, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_hp_sedang', weight: 20, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_besi_ginkotsu', weight: 65, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_penawar', weight: 35, minCount: 1, maxCount: 2 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 100, minCount: 1, maxCount: 1 },
    ],
  },
  tengu_kecil: {
    umum: [
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 70, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_hp_kecil', weight: 30, minCount: 1, maxCount: 1 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 46, minCount: 2, maxCount: 3 },
      { kind: 'material', itemId: 'mat_paruh_cadas', weight: 34, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_penawar', weight: 20, minCount: 1, maxCount: 1 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_bulu_batu_tebing', weight: 56, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_tulang_monster', weight: 24, minCount: 2, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_hp_sedang', weight: 20, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_besi_ginkotsu', weight: 70, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 30, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 100, minCount: 1, maxCount: 1 },
    ],
  },
  serigala_petir: {
    umum: [
      { kind: 'material', itemId: 'mat_tulang_monster', weight: 65, minCount: 2, maxCount: 3 },
      { kind: 'consumable', itemId: 'pot_cp_kecil', weight: 35, minCount: 1, maxCount: 2 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_taring_statis', weight: 46, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 34, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_hp_sedang', weight: 20, minCount: 1, maxCount: 1 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_cambuk_statis', weight: 60, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 40, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_sisik_orochi', weight: 70, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_hp_besar', weight: 30, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 100, minCount: 1, maxCount: 1 },
    ],
  },
  magnamaru: {
    umum: [
      { kind: 'material', itemId: 'mat_besi_ginkotsu', weight: 74, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: 'mat_tulang_monster', weight: 26, minCount: 2, maxCount: 3 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_besi_ginkotsu', weight: 58, minCount: 2, maxCount: 3 },
      { kind: 'consumable', itemId: 'pot_hp_sedang', weight: 24, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_penawar', weight: 18, minCount: 1, maxCount: 1 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_taring_kakibiru', weight: 44, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_pelat_bahu_biru', weight: 40, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 16, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_cakar_baja_murni', weight: 65, minCount: 1, maxCount: 1 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 35, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 60, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: 'mat_cakar_baja_murni', weight: 40, minCount: 2, maxCount: 2 },
    ],
  },
  gosu_haraga: {
    umum: [
      { kind: 'material', itemId: 'mat_besi_ginkotsu', weight: 76, minCount: 2, maxCount: 3 },
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 24, minCount: 2, maxCount: 3 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_besi_ginkotsu', weight: 56, minCount: 2, maxCount: 4 },
      { kind: 'consumable', itemId: 'pot_hp_sedang', weight: 24, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 20, minCount: 1, maxCount: 1 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_tanduk_embun', weight: 45, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_pelat_es_embun', weight: 40, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_hp_besar', weight: 15, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_kristal_beku_murni', weight: 62, minCount: 1, maxCount: 1 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 38, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 58, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: 'mat_kristal_beku_murni', weight: 42, minCount: 2, maxCount: 2 },
    ],
  },
  tamamitsune: {
    umum: [
      { kind: 'material', itemId: 'mat_ekor_kitsune', weight: 76, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 24, minCount: 2, maxCount: 3 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_ekor_kitsune', weight: 58, minCount: 2, maxCount: 3 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 24, minCount: 1, maxCount: 2 },
      { kind: 'consumable', itemId: 'pot_penawar', weight: 18, minCount: 1, maxCount: 2 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_mahkota_lembayung', weight: 44, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_sisik_sutra_halus', weight: 40, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_hp_besar', weight: 16, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_kipas_ekor_kabut', weight: 62, minCount: 1, maxCount: 1 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 38, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 55, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: 'mat_kipas_ekor_kabut', weight: 45, minCount: 2, maxCount: 2 },
    ],
  },
  tengu_bishaten: {
    umum: [
      { kind: 'material', itemId: 'mat_ekor_kitsune', weight: 76, minCount: 2, maxCount: 3 },
      { kind: 'material', itemId: 'mat_kulit_sisik', weight: 24, minCount: 2, maxCount: 4 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_ekor_kitsune', weight: 58, minCount: 2, maxCount: 4 },
      { kind: 'consumable', itemId: 'pot_hp_besar', weight: 22, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 20, minCount: 1, maxCount: 2 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_paruh_bayang', weight: 52, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_sayap_sabit_rimba', weight: 48, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_ekor_pengait_gelap', weight: 60, minCount: 1, maxCount: 1 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 40, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 55, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: 'mat_ekor_pengait_gelap', weight: 45, minCount: 2, maxCount: 2 },
    ],
  },
  raijinga: {
    umum: [
      { kind: 'material', itemId: 'mat_sisik_orochi', weight: 80, minCount: 1, maxCount: 3 },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 20, minCount: 1, maxCount: 2 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_sisik_orochi', weight: 62, minCount: 2, maxCount: 4 },
      { kind: 'consumable', itemId: 'pot_hp_besar', weight: 38, minCount: 1, maxCount: 2 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_tanduk_guntur', weight: 52, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_surai_petir_emas', weight: 48, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_surai_petir_emas', weight: 45, minCount: 1, maxCount: 2 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 55, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'material', itemId: 'mat_pecut_kilat_surya', weight: 65, minCount: 1, maxCount: 1 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 35, minCount: 2, maxCount: 2 },
    ],
  },
  naga_merah: {
    umum: [
      { kind: 'material', itemId: 'mat_topeng_shogun', weight: 78, minCount: 1, maxCount: 3 },
      { kind: 'material', itemId: 'mat_sisik_orochi', weight: 22, minCount: 1, maxCount: 2 },
    ],
    tak_umum: [
      { kind: 'material', itemId: 'mat_topeng_shogun', weight: 62, minCount: 2, maxCount: 4 },
      { kind: 'consumable', itemId: 'pot_hp_besar', weight: 38, minCount: 2, maxCount: 2 },
    ],
    langka: [
      { kind: 'material', itemId: 'mat_mahkota_urat_bumi', weight: 50, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_sayap_obsidian_bara', weight: 50, minCount: 1, maxCount: 1 },
    ],
    epik: [
      { kind: 'material', itemId: 'mat_sayap_obsidian_bara', weight: 46, minCount: 1, maxCount: 2 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 54, minCount: 1, maxCount: 2 },
    ],
    legendaris: [
      { kind: 'material', itemId: 'mat_bilah_ekor_magma', weight: 68, minCount: 1, maxCount: 1 },
      { kind: 'scroll', itemId: 'secret_scroll', weight: 32, minCount: 2, maxCount: 2 },
    ],
  },
};

/**
 * Base rarity weights per monster category BEFORE Player Luck & Star Rank modifiers.
 */
const BASE_RARITY_WEIGHTS: Record<MonsterLootClass, Record<LootRarity, number>> = {
  mission_enemy: { umum: 56, tak_umum: 28, langka: 12, epik: 3.5, legendaris: 0.5 },
  small_monster: { umum: 46, tak_umum: 31, langka: 16, epik: 5.5, legendaris: 1.5 },
  large_boss: { umum: 28, tak_umum: 30, langka: 25, epik: 13, legendaris: 4 },
  elder_boss: { umum: 18, tak_umum: 24, langka: 28, epik: 20, legendaris: 10 },
  tower_guardian: { umum: 24, tak_umum: 28, langka: 26, epik: 16, legendaris: 6 },
  story_boss: { umum: 20, tak_umum: 26, langka: 27, epik: 19, legendaris: 8 },
};

/**
 * Computes Player Luck (`Keberuntungan`) from attributes, Hunter Rank, Pet bond,
 * equipped Crit/Dodge gear, Reincarnation count, and active Pity streak.
 */
export function computePlayerLuck(profile: NinjaProfile): LootLuckSnapshot {
  const hunting = normalizeHuntingProgress(profile);
  const attrLuck = Math.round(profile.attributes.petir * 1.4 + profile.attributes.angin * 0.8);
  const hrLuck = Math.round(Math.max(0, hunting.hunterRank - 1) * 3.5);

  // Equipped gear crit & dodge contribution
  let gearCritDodge = 0;
  const customMap = new Map((profile.customEquipments ?? []).map((e) => [e.id, e]));
  for (const eqId of Object.values(profile.equipped)) {
    const eq = EQUIPMENT_BY_ID[eqId] ?? customMap.get(eqId);
    if (eq) {
      gearCritDodge += (eq.bonusCrit ?? 0) + (eq.bonusDodge ?? 0);
    }
  }
  const gearLuck = Math.round(gearCritDodge * 0.55);

  // Active pet luck aura
  const activePet = profile.ownedPets.find((p) => p.speciesId === profile.activePetSpeciesId);
  const petLuck = activePet
    ? Math.round(
        activePet.level * 0.65 +
          (activePet.evolved ? 8 : 0) +
          (activePet.enhanceLevel ?? 0) * 2.5
      )
    : 0;

  // Reincarnation fortune
  const reincLuck = Math.round((profile.reincarnation?.count ?? 0) * 6);

  // Bad-luck protection (pity streak)
  const pityBonusLuck = Math.min(48, Math.max(0, Math.floor(profile.lootPityStreak ?? 0)) * 6);

  const baseLuck = 10;
  const totalLuck =
    baseLuck + attrLuck + hrLuck + gearLuck + petLuck + reincLuck + pityBonusLuck;

  // Smooth diminishing curve so Luck meaningfully boosts rare tiers without breaking balance
  const rarityShiftPct = Math.round((1 - Math.exp(-totalLuck / 110)) * 100);

  const tierLabel =
    totalLuck >= 120
      ? 'Restu Kage'
      : totalLuck >= 75
      ? 'Sangat Beruntung'
      : totalLuck >= 40
      ? 'Insting Pemburu'
      : 'Standar Shinobi';

  const breakdown = [
    { label: 'Dasar Shinobi', value: baseLuck },
    { label: 'Atribut Petir & Angin', value: attrLuck },
    { label: `Hunter Rank HR ${hunting.hunterRank}`, value: hrLuck },
    { label: 'Bonus Kritis/Hindar Gear', value: gearLuck },
    ...(petLuck > 0 ? [{ label: 'Ikatan Pet Aktif', value: petLuck }] : []),
    ...(reincLuck > 0 ? [{ label: 'Aura Reinkarnasi', value: reincLuck }] : []),
    ...(pityBonusLuck > 0 ? [{ label: 'Pity Keberuntungan', value: pityBonusLuck }] : []),
  ].filter((row) => row.value > 0);

  return {
    totalLuck,
    rarityShiftPct,
    pityBonusLuck,
    tierLabel,
    breakdown,
  };
}

/**
 * Dynamic 5-tier Rarity Table probabilities that shift continuously based on:
 * 1) Monster type/class (mission / small / large / elder / tower / story)
 * 2) Selected Star Rank (★1..★∞)
 * 3) Player Luck score (including active pity streak)
 */
export function getEffectiveRarityProbabilities(
  monsterClass: MonsterLootClass,
  starRank: number,
  totalLuck: number
): Record<LootRarity, number> {
  const base = BASE_RARITY_WEIGHTS[monsterClass];
  const star = Math.max(1, starRank);
  const luckFactor = Math.max(0, totalLuck) / 100; // 0.10 .. 2.0+
  const starFactor = Math.min(2.4, (star - 1) * 0.14);

  const raw: Record<LootRarity, number> = {
    umum: Math.max(4, base.umum * Math.max(0.28, 1 - luckFactor * 0.34 - starFactor * 0.2)),
    tak_umum: base.tak_umum * (1 + luckFactor * 0.08 - starFactor * 0.04),
    langka: base.langka * (1 + luckFactor * 0.42 + starFactor * 0.25),
    epik: base.epik * (1 + luckFactor * 0.78 + starFactor * 0.52),
    legendaris: base.legendaris * (1 + luckFactor * 1.15 + starFactor * 0.85),
  };

  const sum =
    raw.umum + raw.tak_umum + raw.langka + raw.epik + raw.legendaris;

  return {
    umum: raw.umum / sum,
    tak_umum: raw.tak_umum / sum,
    langka: raw.langka / sum,
    epik: raw.epik / sum,
    legendaris: raw.legendaris / sum,
  };
}

function pickWeightedRarity(probs: Record<LootRarity, number>): LootRarity {
  const r = Math.random();
  let acc = 0;
  for (const tier of RARITY_ORDER) {
    acc += probs[tier];
    if (r <= acc) return tier;
  }
  return 'umum';
}

function pickWeightedEntry(entries: RarityEntrySpec[]): RarityEntrySpec {
  const total = entries.reduce((sum, e) => sum + e.weight, 0);
  let r = Math.random() * total;
  for (const e of entries) {
    r -= e.weight;
    if (r <= 0) return e;
  }
  return entries[0];
}

function resolveItemMeta(
  kind: 'material' | 'consumable' | 'scroll',
  itemId: string
): { name: string; color: string; fallbackRarity: LootRarity } {
  if (kind === 'scroll') {
    return {
      name: 'Gulungan Rahasia',
      color: '#9333EA',
      fallbackRarity: 'epik',
    };
  }
  if (kind === 'consumable') {
    const c = CONSUMABLE_BY_ID[itemId];
    return {
      name: c?.name ?? 'Ramuan Pemburu',
      color: '#059669',
      fallbackRarity: itemId.includes('besar') ? 'langka' : 'tak_umum',
    };
  }
  const m = MATERIAL_BY_ID[itemId];
  return {
    name: m?.name ?? itemId,
    color: m?.color ?? '#D97706',
    fallbackRarity: m?.rarity ?? 'umum',
  };
}

export function resolveMonsterLootContext(config: BattleConfig): {
  monsterClass: MonsterLootClass;
  species?: MonsterRigSpecies;
  starRank: number;
  baseRollCount: number;
} {
  const leadBoss = config.enemies.find((e) => e.isBoss) ?? config.enemies[0];
  const species = leadBoss?.monsterRigSpecies;

  if (config.source.type === 'boss') {
    const starRank = config.source.starRank ?? config.source.tier ?? 1;
    if (config.source.huntKind === 'small') {
      return {
        monsterClass: 'small_monster',
        species,
        starRank,
        baseRollCount: starRank >= 6 ? 2 : 1,
      };
    }
    const isElder = species === 'raijinga' || species === 'naga_merah';
    return {
      monsterClass: isElder ? 'elder_boss' : 'large_boss',
      species,
      starRank,
      baseRollCount: starRank >= 6 ? 3 : 2,
    };
  }

  if (config.source.type === 'tower') {
    const floor = config.source.floor;
    return {
      monsterClass: 'tower_guardian',
      species,
      starRank: Math.max(1, Math.ceil(floor / 3)),
      baseRollCount: floor % 5 === 0 ? 2 : 1,
    };
  }

  if (config.source.type === 'story') {
    return {
      monsterClass: 'story_boss',
      species,
      starRank: 2,
      baseRollCount: 2,
    };
  }

  return {
    monsterClass: 'mission_enemy',
    species,
    starRank: 1,
    baseRollCount: 1,
  };
}

function buildMissionRarityPool(config: BattleConfig): SpeciesRarityPool {
  const baseMat = config.dropMaterialId ?? 'mat_tulang_monster';
  const baseRarity = MATERIAL_BY_ID[baseMat]?.rarity ?? 'umum';
  const secondaryMat =
    baseMat === 'mat_topeng_shogun'
      ? 'mat_sisik_orochi'
      : baseMat === 'mat_sisik_orochi'
      ? 'mat_ekor_kitsune'
      : baseMat === 'mat_ekor_kitsune'
      ? 'mat_besi_ginkotsu'
      : 'mat_kulit_sisik';

  return {
    umum: [
      { kind: 'consumable', itemId: 'pot_hp_kecil', weight: 52, minCount: 1, maxCount: 1 },
      { kind: 'material', itemId: 'mat_tulang_monster', weight: 48, minCount: 1, maxCount: 1 },
    ],
    tak_umum: [
      { kind: 'material', itemId: baseMat, weight: 62, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_cp_kecil', weight: 38, minCount: 1, maxCount: 1 },
    ],
    langka: [
      { kind: 'material', itemId: baseMat, weight: 55, minCount: 1, maxCount: 2 },
      { kind: 'material', itemId: secondaryMat, weight: 25, minCount: 1, maxCount: 1 },
      { kind: 'consumable', itemId: 'pot_hp_sedang', weight: 20, minCount: 1, maxCount: 1 },
    ],
    epik: [
      {
        kind: 'material',
        itemId: baseRarity === 'umum' ? 'mat_besi_ginkotsu' : baseMat,
        weight: 60,
        minCount: 2,
        maxCount: 2,
      },
      { kind: 'consumable', itemId: 'pot_cp_besar', weight: 40, minCount: 1, maxCount: 1 },
    ],
    legendaris: [
      { kind: 'scroll', itemId: 'secret_scroll', weight: 100, minCount: 1, maxCount: 1 },
    ],
  };
}

export interface DynamicLootRollResult {
  lootDrops: LootDropItem[];
  droppedMaterials: { materialId: string; count: number }[];
  droppedConsumables: { consumableId: string; count: number }[];
  bonusScrolls: number;
  luckSnapshot: LootLuckSnapshot;
  pityTriggered: boolean;
  nextPityStreak: number;
  monsterClassLabel: string;
}

/**
 * Master dynamic battle loot resolver.
 * Never uses static flat drop rates — always blends:
 * 1) Player Luck (`computePlayerLuck`) + Pity Streak
 * 2) Defeated Monster Class & Star Rank (`getEffectiveRarityProbabilities`)
 * 3) Unique Part-Break Drops for every destroyed boss/monster body part
 */
export function rollDynamicBattleLoot(
  profile: NinjaProfile,
  config: BattleConfig,
  brokenParts: BrokenPartRecord[]
): DynamicLootRollResult {
  const luckSnapshot = computePlayerLuck(profile);
  const ctx = resolveMonsterLootContext(config);
  const probs = getEffectiveRarityProbabilities(
    ctx.monsterClass,
    ctx.starRank,
    luckSnapshot.totalLuck
  );

  const pool: SpeciesRarityPool = ctx.species
    ? SPECIES_RARITY_POOLS[ctx.species]
    : buildMissionRarityPool(config);

  const lootDrops: LootDropItem[] = [];
  let hitHighTier = false;
  let pityTriggered = false;

  // Arena & Exam battles skip wild monster carving (unless a dropMaterialId is explicitly set)
  const shouldRollLoot =
    config.source.type !== 'arena' &&
    config.source.type !== 'exam';

  if (shouldRollLoot) {
    // 1. Dynamic Rarity Table Carve Rolls
    // Mission battles have a dynamic drop trigger chance boosted by Player Luck (never static!)
    const baseMissionTrigger =
      config.source.type === 'mission'
        ? Math.min(
            0.96,
            (config.dropChance ?? 0.45) + luckSnapshot.totalLuck * 0.0045
          )
        : 1.0;

    for (let rollIdx = 0; rollIdx < ctx.baseRollCount; rollIdx++) {
      if (rollIdx === 0 && Math.random() > baseMissionTrigger) continue;

      let rolledRarity = pickWeightedRarity(probs);

      // Pity trigger: if player had >= 5 dry hunts (pityBonusLuck >= 30) on a Boss/Elder hunt,
      // guarantee at least 'epik' on roll 0!
      if (
        rollIdx === 0 &&
        (ctx.monsterClass === 'large_boss' || ctx.monsterClass === 'elder_boss') &&
        (profile.lootPityStreak ?? 0) >= 5 &&
        RARITY_META[rolledRarity].rank < RARITY_META.epik.rank
      ) {
        rolledRarity = probs.legendaris >= 0.14 && Math.random() < 0.35 ? 'legendaris' : 'epik';
        pityTriggered = true;
      }

      if (rolledRarity === 'epik' || rolledRarity === 'legendaris') {
        hitHighTier = true;
      }

      const entries = pool[rolledRarity];
      const chosen = pickWeightedEntry(entries);
      const starBonusQty =
        chosen.kind === 'material' && ctx.starRank >= 3
          ? Math.floor((ctx.starRank - 1) * 0.35)
          : 0;
      const count =
        chosen.minCount +
        Math.floor(Math.random() * (chosen.maxCount - chosen.minCount + 1)) +
        starBonusQty;

      const meta = resolveItemMeta(chosen.kind, chosen.itemId);
      lootDrops.push({
        kind: chosen.kind,
        itemId: chosen.itemId,
        name: meta.name,
        count,
        rarity: rolledRarity,
        sourceTag: 'drop_monster',
        color: meta.color,
      });
    }

    // 2. Ensure core crafting progression material is always represented on Hunting House wins
    if (
      config.source.type === 'boss' &&
      config.dropMaterialId &&
      !lootDrops.some((d) => d.kind === 'material' && d.itemId === config.dropMaterialId)
    ) {
      const coreMeta = resolveItemMeta('material', config.dropMaterialId);
      const minC = Math.max(1, config.dropCountMin ?? 1);
      const maxC = Math.max(minC, config.dropCountMax ?? minC);
      const coreCount = minC + Math.floor(Math.random() * (maxC - minC + 1));
      lootDrops.push({
        kind: 'material',
        itemId: config.dropMaterialId,
        name: coreMeta.name,
        count: coreCount,
        rarity: coreMeta.fallbackRarity,
        sourceTag: 'drop_monster',
        color: coreMeta.color,
      });
    }

    // 3. Luck Bonus Extra Roll (scales dynamically with Player Luck, up to 62% chance)
    const luckExtraRollChance = Math.min(0.62, 0.08 + luckSnapshot.totalLuck * 0.0042);
    if (Math.random() < luckExtraRollChance) {
      // Bonus roll cannot be 'umum' — minimum 'tak_umum'!
      const boostedRarity = pickWeightedRarity({
        umum: 0,
        tak_umum: probs.tak_umum + probs.umum * 0.5,
        langka: probs.langka + probs.umum * 0.32,
        epik: probs.epik + probs.umum * 0.14,
        legendaris: probs.legendaris + probs.umum * 0.04,
      });
      if (boostedRarity === 'epik' || boostedRarity === 'legendaris') {
        hitHighTier = true;
      }
      const chosen = pickWeightedEntry(pool[boostedRarity]);
      const meta = resolveItemMeta(chosen.kind, chosen.itemId);
      lootDrops.push({
        kind: chosen.kind,
        itemId: chosen.itemId,
        name: meta.name,
        count: Math.max(1, chosen.minCount),
        rarity: boostedRarity,
        sourceTag: 'bonus_keberuntungan',
        color: meta.color,
      });
    }

    // 4. UNIQUE PART-BREAK DROPS (1-to-1 per destroyed monster/boss body part!)
    for (const bp of brokenParts) {
      const targetSpecies = bp.species ?? ctx.species;
      const spec = targetSpecies ? PART_BREAK_LOOT_MAP[targetSpecies]?.[bp.slot] : undefined;
      if (spec) {
        const doubleChance = Math.min(
          0.75,
          spec.baseExtraCountChance + luckSnapshot.totalLuck * 0.0035 + (ctx.starRank - 1) * 0.04
        );
        const count = Math.random() < doubleChance ? 2 : 1;
        const meta = resolveItemMeta('material', spec.materialId);
        if (spec.rarity === 'epik' || spec.rarity === 'legendaris') {
          hitHighTier = true;
        }
        lootDrops.push({
          kind: 'material',
          itemId: spec.materialId,
          name: meta.name,
          count,
          rarity: spec.rarity,
          sourceTag: 'pecah_bagian',
          partName: bp.partName || spec.partLabel,
          color: meta.color,
        });

        // Luck-scaled secondary core drop from clean part break
        const secondaryChance = Math.min(0.65, 0.2 + luckSnapshot.totalLuck * 0.003);
        if (spec.rareBonusMaterialId && Math.random() < secondaryChance) {
          const bonusMeta = resolveItemMeta('material', spec.rareBonusMaterialId);
          lootDrops.push({
            kind: 'material',
            itemId: spec.rareBonusMaterialId,
            name: bonusMeta.name,
            count: 1,
            rarity: bonusMeta.fallbackRarity,
            sourceTag: 'pecah_bagian',
            partName: bp.partName || spec.partLabel,
            color: bonusMeta.color,
          });
        }
      } else {
        // Fallback if a non-catalog monster part breaks
        const fallbackMat = config.dropMaterialId ?? 'mat_tulang_monster';
        const fallbackMeta = resolveItemMeta('material', fallbackMat);
        lootDrops.push({
          kind: 'material',
          itemId: fallbackMat,
          name: fallbackMeta.name,
          count: 1,
          rarity: fallbackMeta.fallbackRarity,
          sourceTag: 'pecah_bagian',
          partName: bp.partName,
          color: fallbackMeta.color,
        });
      }
    }
  }

  // Merge identical (kind, itemId, sourceTag, partName) entries while keeping source tags clear
  const mergedDrops: LootDropItem[] = [];
  for (const drop of lootDrops) {
    const existing = mergedDrops.find(
      (d) =>
        d.kind === drop.kind &&
        d.itemId === drop.itemId &&
        d.sourceTag === drop.sourceTag &&
        d.partName === drop.partName
    );
    if (existing) {
      existing.count += drop.count;
    } else {
      mergedDrops.push({ ...drop });
    }
  }

  // Sort highest rarity first, then part-break highlights
  mergedDrops.sort((a, b) => {
    const rankDiff = RARITY_META[b.rarity].rank - RARITY_META[a.rarity].rank;
    if (rankDiff !== 0) return rankDiff;
    if (a.sourceTag === 'pecah_bagian' && b.sourceTag !== 'pecah_bagian') return -1;
    if (b.sourceTag === 'pecah_bagian' && a.sourceTag !== 'pecah_bagian') return 1;
    return 0;
  });

  // Aggregate into profile grant buckets
  const matMap = new Map<string, number>();
  const consMap = new Map<string, number>();
  let bonusScrolls = 0;

  for (const d of mergedDrops) {
    if (d.kind === 'material') {
      matMap.set(d.itemId, (matMap.get(d.itemId) ?? 0) + d.count);
    } else if (d.kind === 'consumable') {
      consMap.set(d.itemId, (consMap.get(d.itemId) ?? 0) + d.count);
    } else if (d.kind === 'scroll') {
      bonusScrolls += d.count;
    }
  }

  const droppedMaterials = Array.from(matMap.entries()).map(([materialId, count]) => ({
    materialId,
    count,
  }));
  const droppedConsumables = Array.from(consMap.entries()).map(([consumableId, count]) => ({
    consumableId,
    count,
  }));

  const prevPity = Math.max(0, Math.floor(profile.lootPityStreak ?? 0));
  const nextPityStreak = !shouldRollLoot
    ? prevPity
    : hitHighTier
    ? 0
    : Math.min(8, prevPity + 1);

  return {
    lootDrops: mergedDrops,
    droppedMaterials,
    droppedConsumables,
    bonusScrolls,
    luckSnapshot,
    pityTriggered,
    nextPityStreak,
    monsterClassLabel: MONSTER_LOOT_CLASS_LABEL[ctx.monsterClass],
  };
}

export interface LootTablePreview {
  luck: LootLuckSnapshot;
  monsterClassLabel: string;
  rarityRates: { rarity: LootRarity; pct: number; sampleNames: string[] }[];
  partBreakDrops: {
    slot: MonsterPartSlot;
    partLabel: string;
    itemName: string;
    rarity: LootRarity;
    doubleChancePct: number;
    color: string;
  }[];
  luckBonusRollPct: number;
}

/**
 * Generates live, player-Luck-responsive Rarity Table & Part-Break previews for
 * Hunting House cards and inspection drawers.
 */
export function previewSpeciesLootTable(
  profile: NinjaProfile,
  species: MonsterRigSpecies,
  huntKind: 'small' | 'large',
  starRank: number
): LootTablePreview {
  const luck = computePlayerLuck(profile);
  const monsterClass: MonsterLootClass =
    huntKind === 'small'
      ? 'small_monster'
      : species === 'raijinga' || species === 'naga_merah'
      ? 'elder_boss'
      : 'large_boss';

  const probs = getEffectiveRarityProbabilities(monsterClass, starRank, luck.totalLuck);
  const pool = SPECIES_RARITY_POOLS[species];

  const rarityRates = RARITY_ORDER.map((rarity) => {
    const sampleNames = pool[rarity].map(
      (entry) => resolveItemMeta(entry.kind, entry.itemId).name
    );
    return {
      rarity,
      pct: Math.round(probs[rarity] * 1000) / 10,
      sampleNames: Array.from(new Set(sampleNames)),
    };
  });

  const bps = MONSTER_PART_BLUEPRINTS[species] ?? [];
  const partMap = PART_BREAK_LOOT_MAP[species] ?? {};
  const partBreakDrops = bps
    .map((bp) => {
      const spec = partMap[bp.slot];
      if (!spec) return null;
      const meta = resolveItemMeta('material', spec.materialId);
      const doubleChancePct = Math.round(
        Math.min(
          0.75,
          spec.baseExtraCountChance + luck.totalLuck * 0.0035 + (starRank - 1) * 0.04
        ) * 100
      );
      return {
        slot: bp.slot,
        partLabel: bp.name,
        itemName: meta.name,
        rarity: spec.rarity,
        doubleChancePct,
        color: meta.color,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const luckBonusRollPct = Math.round(
    Math.min(0.62, 0.08 + luck.totalLuck * 0.0042) * 100
  );

  return {
    luck,
    monsterClassLabel: MONSTER_LOOT_CLASS_LABEL[monsterClass],
    rarityRates,
    partBreakDrops,
    luckBonusRollPct,
  };
}

/**
 * Computes live dynamic drop rate preview for Missions (replaces static mission.dropChance %).
 */
export function previewMissionDropChance(
  profile: NinjaProfile,
  mission: MissionDef
): {
  effectiveTriggerPct: number;
  rarePlusPct: number;
  luckTotal: number;
} {
  const luck = computePlayerLuck(profile);
  const probs = getEffectiveRarityProbabilities('mission_enemy', 1, luck.totalLuck);
  const effectiveTriggerPct = Math.round(
    Math.min(0.96, (mission.dropChance ?? 0.45) + luck.totalLuck * 0.0045) * 100
  );
  const rarePlusPct = Math.round((probs.langka + probs.epik + probs.legendaris) * 100);
  return {
    effectiveTriggerPct,
    rarePlusPct,
    luckTotal: luck.totalLuck,
  };
}
