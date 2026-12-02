import { ENEMY_SPRITE_LIST } from './assetRegistry';
import { BOSS_CATALOG, JUTSU_BY_ID } from './catalog';
import type {
  BattleBackdrop,
  BattleConfig,
  BossDef,
  ElementType,
  EnemyTemplate,
  EquipmentDef,
  NinjaProfile,
  OwnedPet,
  PetSpeciesDef,
  ReincarnationState,
  ReincarnationUpgradeDef,
  ReincarnationUpgradeId,
} from './types';

import { createFreshStoryProgress, normalizeStoryProgress } from './storySystem';
import { normalizeHuntingProgress } from './huntingSystem';

export const REINCARNATION_MIN_LEVEL = 30;
export const PRESTIGE_REQUIRED_RANK = 'Kage' as const;

export function canExecuteKagePrestige(profile: NinjaProfile): boolean {
  const sp = normalizeStoryProgress(profile.storyProgress);
  return (
    profile.rank === 'Kage' ||
    sp.kageCandidateUnlocked ||
    sp.completedChapterIds.includes('story_8')
  );
}

export const REINCARNATION_UPGRADES: ReincarnationUpgradeDef[] = [
  {
    id: 'atk_pct',
    name: 'Kekuatan Dewa',
    subtitle: 'Pengganda Daya Serang Permanen',
    description: 'Meningkatkan seluruh Daya Serang shinobi lintas siklus Reinkarnasi tanpa batas level.',
    perLevelSummary: '+12% Serangan (ATK) / level',
    baseCost: 2,
    costGrowth: 1.32,
    accentColor: '#DC2626',
  },
  {
    id: 'hp_def_pct',
    name: 'Tubuh Abadi',
    subtitle: 'Vitalitas & Pertahanan Tanpa Batas',
    description: 'Memperkokoh tubuh shinobi dengan peningkatan Maks HP dan Pertahanan fisik abadi.',
    perLevelSummary: '+14% Maks HP & +10% Pertahanan / level',
    baseCost: 2,
    costGrowth: 1.32,
    accentColor: '#15803D',
  },
  {
    id: 'cp_crit_pct',
    name: 'Aliran Chakra Suci',
    subtitle: 'Cadangan Chakra & Ketajaman Kritis',
    description: 'Memperluas kapasitas Chakra (CP) secara tak terbatas dan menajamkan peluang serangan kritis.',
    perLevelSummary: '+12% Maks CP & +1.5% Kritis / level',
    baseCost: 2,
    costGrowth: 1.34,
    accentColor: '#0284C7',
  },
  {
    id: 'xp_gold_pct',
    name: 'Berkah Kemakmuran',
    subtitle: 'Percepatan XP & Gold Pertarungan',
    description: 'Menggandakan perolehan XP karakter, XP Pet, dan Gold dari semua misi, Boss, Arena, Menara, dan Dojo.',
    perLevelSummary: '+18% XP & +18% Gold / level',
    baseCost: 3,
    costGrowth: 1.35,
    accentColor: '#D97706',
  },
  {
    id: 'idle_boost_pct',
    name: 'Meditasi Dojo Abadi',
    subtitle: 'Kecepatan & Kapasitas Dojo Offline',
    description: 'Mempercepat latihan Dojo Idle dan memperpanjang batas waktu penyimpanan offline tanpa henti.',
    perLevelSummary: '+15% Kecepatan Dojo & +2 Jam Offline / level',
    baseCost: 3,
    costGrowth: 1.36,
    accentColor: '#0D9488',
  },
  {
    id: 'rebirth_headstart',
    name: 'Warisan Jiwa',
    subtitle: 'Modal Awal Pasca Reinkarnasi',
    description: 'Memberikan tambahan Poin Atribut bebas dan modal Gold setiap kali shinobi terlahir kembali di Lv.1.',
    perLevelSummary: '+5 Poin Atribut & +500 Gold awal / level',
    baseCost: 4,
    costGrowth: 1.4,
    accentColor: '#7E22CE',
  },
];

export const REINCARNATION_UPGRADE_BY_ID: Record<
  ReincarnationUpgradeId,
  ReincarnationUpgradeDef
> = Object.fromEntries(REINCARNATION_UPGRADES.map((u) => [u.id, u])) as Record<
  ReincarnationUpgradeId,
  ReincarnationUpgradeDef
>;

export function createFreshReincarnationState(): ReincarnationState {
  return {
    count: 0,
    jiwaChakra: 0,
    totalJiwaChakraEarned: 0,
    upgrades: {
      atk_pct: 0,
      hp_def_pct: 0,
      cp_crit_pct: 0,
      xp_gold_pct: 0,
      idle_boost_pct: 0,
      rebirth_headstart: 0,
    },
  };
}

export function normalizeReincarnationState(
  raw?: Partial<ReincarnationState> | null
): ReincarnationState {
  const base = createFreshReincarnationState();
  if (!raw) return base;
  return {
    count: Math.max(0, Math.floor(raw.count ?? 0)),
    jiwaChakra: Math.max(0, Math.floor(raw.jiwaChakra ?? 0)),
    totalJiwaChakraEarned: Math.max(0, Math.floor(raw.totalJiwaChakraEarned ?? 0)),
    upgrades: {
      atk_pct: Math.max(0, Math.floor(raw.upgrades?.atk_pct ?? 0)),
      hp_def_pct: Math.max(0, Math.floor(raw.upgrades?.hp_def_pct ?? 0)),
      cp_crit_pct: Math.max(0, Math.floor(raw.upgrades?.cp_crit_pct ?? 0)),
      xp_gold_pct: Math.max(0, Math.floor(raw.upgrades?.xp_gold_pct ?? 0)),
      idle_boost_pct: Math.max(0, Math.floor(raw.upgrades?.idle_boost_pct ?? 0)),
      rebirth_headstart: Math.max(0, Math.floor(raw.upgrades?.rebirth_headstart ?? 0)),
    },
  };
}

export interface ReincarnationAuraStyle {
  tier: 0 | 1 | 2 | 3 | 4;
  title: string;
  auraLabel: string;
  primary: string;
  secondary: string;
  glow: string;
  textColor: string;
}

export function getReincarnationTitle(count: number): string {
  if (count <= 0) return 'Pemburu Fana';
  if (count === 1) return 'Kage Prestige I';
  if (count === 2) return 'Kage Prestige II · Sannin';
  if (count === 3) return 'Kage Prestige III · Langit';
  if (count === 4) return 'Kage Prestige IV · Kaisar';
  if (count === 5) return 'Kage Prestige V · Dewa Pemburu';
  return `Kage Prestige ${count} · Legenda Abadi`;
}

export function getReincarnationAura(count: number): ReincarnationAuraStyle {
  const title = getReincarnationTitle(count);
  if (count <= 0) {
    return {
      tier: 0,
      title,
      auraLabel: 'Belum Terbangkitkan',
      primary: '#94A3B8',
      secondary: '#CBD5E1',
      glow: 'rgba(148,163,184,0.2)',
      textColor: '#94A3B8',
    };
  }
  if (count <= 2) {
    return {
      tier: 1,
      title,
      auraLabel: 'Aura Api Emas',
      primary: '#F59E0B',
      secondary: '#FDE047',
      glow: 'rgba(245,158,11,0.55)',
      textColor: '#FDE047',
    };
  }
  if (count <= 4) {
    return {
      tier: 2,
      title,
      auraLabel: 'Aura Violet Surgawi',
      primary: '#9333EA',
      secondary: '#E9D5FF',
      glow: 'rgba(147,51,234,0.58)',
      textColor: '#E9D5FF',
    };
  }
  if (count <= 7) {
    return {
      tier: 3,
      title,
      auraLabel: 'Aura Merah-Emas Ilahi',
      primary: '#DC2626',
      secondary: '#FACC15',
      glow: 'rgba(220,38,38,0.62)',
      textColor: '#FDE047',
    };
  }
  return {
    tier: 4,
    title,
    auraLabel: 'Halo Enam Jalan Prismatik',
    primary: '#FACC15',
    secondary: '#A855F7',
    glow: 'rgba(250,204,21,0.68)',
    textColor: '#FEF08A',
  };
}

export function getReincarnationUpgradeCost(
  def: ReincarnationUpgradeDef,
  currentLevel: number
): number {
  return Math.max(1, Math.round(def.baseCost * Math.pow(def.costGrowth, currentLevel)));
}

export function getBulkReincarnationUpgradeCost(
  def: ReincarnationUpgradeDef,
  currentLevel: number,
  qty: number
): number {
  let total = 0;
  for (let i = 0; i < qty; i++) {
    total += getReincarnationUpgradeCost(def, currentLevel + i);
  }
  return total;
}

export interface ReincarnationBonuses {
  count: number;
  atkPct: number;
  hpPct: number;
  defPct: number;
  cpPct: number;
  critPct: number;
  xpGoldPct: number;
  idleSpeedPct: number;
  idleExtraHours: number;
  startAttrPoints: number;
  startGold: number;
}

export function getReincarnationBonuses(profile: NinjaProfile): ReincarnationBonuses {
  const r = normalizeReincarnationState(profile.reincarnation);
  // Innate prestige aura blessing: +15% all core stats per reincarnation count!
  const innateAllPct = r.count * 15;
  return {
    count: r.count,
    atkPct: r.upgrades.atk_pct * 12 + innateAllPct,
    hpPct: r.upgrades.hp_def_pct * 14 + innateAllPct,
    defPct: r.upgrades.hp_def_pct * 10 + innateAllPct,
    cpPct: r.upgrades.cp_crit_pct * 12 + innateAllPct,
    critPct: Math.min(30, r.upgrades.cp_crit_pct * 1.5),
    xpGoldPct: r.upgrades.xp_gold_pct * 18 + r.count * 10,
    idleSpeedPct: r.upgrades.idle_boost_pct * 15 + r.count * 8,
    idleExtraHours: r.upgrades.idle_boost_pct * 2,
    startAttrPoints: r.upgrades.rebirth_headstart * 5 + r.count * 3,
    startGold: r.upgrades.rebirth_headstart * 500 + r.count * 250,
  };
}

export interface ReincarnationPayout {
  eligible: boolean;
  fromLevel: number;
  fromTower: number;
  fromMastery: number;
  total: number;
}

export function calculateReincarnationPayout(profile: NinjaProfile): ReincarnationPayout {
  const eligible = canExecuteKagePrestige(profile);
  if (!eligible) {
    return { eligible: false, fromLevel: 0, fromTower: 0, fromMastery: 0, total: 0 };
  }
  const hr = normalizeHuntingProgress(profile).hunterRank;
  const fromLevel = Math.max(12, Math.floor(12 + Math.max(0, profile.level - 15) * 1.2 + hr * 1.4));
  const fromTower = Math.floor((profile.towerBestFloor ?? 0) * 0.65);
  const fromMastery = Math.floor((profile.reincarnation?.count ?? 0) * 3 + 4);
  return {
    eligible: true,
    fromLevel,
    fromTower,
    fromMastery,
    total: fromLevel + fromTower + fromMastery,
  };
}

export function executeReincarnation(profile: NinjaProfile): {
  updated: NinjaProfile;
  jiwaGained: number;
  newCount: number;
  newTitle: string;
} {
  const payout = calculateReincarnationPayout(profile);
  if (!payout.eligible) {
    const r = normalizeReincarnationState(profile.reincarnation);
    return {
      updated: profile,
      jiwaGained: 0,
      newCount: r.count,
      newTitle: getReincarnationTitle(r.count),
    };
  }

  const prevReinc = normalizeReincarnationState(profile.reincarnation);
  const nextReinc: ReincarnationState = {
    count: prevReinc.count + 1,
    jiwaChakra: prevReinc.jiwaChakra + payout.total,
    totalJiwaChakraEarned: prevReinc.totalJiwaChakraEarned + payout.total,
    upgrades: { ...prevReinc.upgrades },
  };

  const starterJutsuMap: Record<ElementType, string> = {
    api: 'api_bola_api',
    air: 'air_cambuk_air',
    petir: 'petir_sengatan_kilat',
    angin: 'angin_bilah_topan',
    tanah: 'tanah_pilar_batu',
  };
  const starterElementJutsu = starterJutsuMap[profile.primaryElement];

  // KEEP permanently: Kinjutsu & Bloodline jutsus (reset regular shop jutsus to starters)
  const keptSpecialJutsus = profile.learnedJutsuIds.filter((jid) => {
    const def = JUTSU_BY_ID[jid];
    if (!def) return false;
    return Boolean(def.isKinjutsu || def.category === 'bloodline');
  });

  const nextLearnedJutsus = Array.from(
    new Set(['tai_tendangan_daun', starterElementJutsu, ...keptSpecialJutsus])
  );
  const nextEquippedJutsus = nextLearnedJutsus.slice(0, 8);

  // KEEP permanently: All Custom Atelier 5-slot equipment & their +∞ enhancements!
  const keptCustomEquipments = Array.isArray(profile.customEquipments)
    ? [...profile.customEquipments]
    : [];
  const keptCustomIds = keptCustomEquipments.map((c) => c.id);
  const starterGearIds = [
    'h_ikat_pemula',
    'b_tunik_pemula',
    'v_balut_pemula',
    'g_sandal_pemula',
    'w_kunai_besi',
  ];
  const nextOwnedEquipmentIds = Array.from(new Set([...starterGearIds, ...keptCustomIds]));

  const keptEnhancements: Record<string, number> = {};
  for (const cid of keptCustomIds) {
    const plus = profile.equipmentEnhancements?.[cid];
    if (plus && plus > 0) {
      keptEnhancements[cid] = plus;
    }
  }

  // Auto-equip previously equipped custom items (or starter 5-slot gear)
  const isCustomId = (id?: string) => Boolean(id && keptCustomIds.includes(id));
  const nextEquipped = {
    kepala: isCustomId(profile.equipped.kepala) ? profile.equipped.kepala : 'h_ikat_pemula',
    badan: isCustomId(profile.equipped.badan) ? profile.equipped.badan : 'b_tunik_pemula',
    vambrace: isCustomId(profile.equipped.vambrace) ? profile.equipped.vambrace : 'v_balut_pemula',
    greaves: isCustomId(profile.equipped.greaves) ? profile.equipped.greaves : 'g_sandal_pemula',
    senjata: isCustomId(profile.equipped.senjata) ? profile.equipped.senjata : 'w_kunai_besi',
  };

  const previewProfileWithNextReinc: NinjaProfile = {
    ...profile,
    reincarnation: nextReinc,
  };
  const nextBonuses = getReincarnationBonuses(previewProfileWithNextReinc);

  // RESET progress back to Misi Pertama (Bab 1, Lv.1, Genin) while KEEPING Kinjutsu, Custom Armor, Pets, Hunter Rank & Prestige Points
  const updated: NinjaProfile = {
    ...profile,
    updatedAt: Date.now(),
    level: 1,
    xp: 0,
    rank: 'Genin',
    gold: 350 + nextBonuses.startGold,
    freeAttributePoints: 3 + nextBonuses.startAttrPoints,
    attributes: {
      api: profile.primaryElement === 'api' ? 2 : 0,
      air: profile.primaryElement === 'air' ? 2 : 0,
      petir: profile.primaryElement === 'petir' ? 2 : 0,
      angin: profile.primaryElement === 'angin' ? 2 : 0,
      tanah: profile.primaryElement === 'tanah' ? 2 : 0,
    },
    learnedJutsuIds: nextLearnedJutsus,
    equippedJutsuIds: nextEquippedJutsus,
    ownedEquipmentIds: nextOwnedEquipmentIds,
    equipped: nextEquipped,
    customEquipments: keptCustomEquipments,
    equipmentEnhancements: keptEnhancements,
    completedMissionIds: [],
    storyProgress: createFreshStoryProgress(),
    examProgress: {
      chuninStage: 0,
      jouninStage: 0,
    },
    idleState: {
      ...profile.idleState,
      activeZoneId: 'idle_boneka',
      lastClaimAt: Date.now(),
    },
    reincarnation: nextReinc,
  };

  return {
    updated,
    jiwaGained: payout.total,
    newCount: nextReinc.count,
    newTitle: getReincarnationTitle(nextReinc.count),
  };
}

// ==========================================
// TEMPA PERLENGKAPAN TANPA BATAS (+1, +2, +3... ∞)
// ==========================================
export function getEquipmentPlusLevel(profile: NinjaProfile, eqId: string): number {
  return Math.max(0, Math.floor(profile.equipmentEnhancements?.[eqId] ?? 0));
}

export function getEquipmentEnhanceCost(eq: EquipmentDef, currentPlus: number): number {
  const base = 220 + Math.max(1, eq.minLevel) * 55 + Math.floor(eq.priceGold * 0.08);
  // Smooth polynomial + gentle exponential curve so +1..+50+ stays rewarding without Infinity overflow
  return Math.round(base * Math.pow(1.22, Math.min(currentPlus, 45)) * (1 + Math.max(0, currentPlus - 45) * 0.28));
}

export function getBulkEquipmentEnhanceCost(
  eq: EquipmentDef,
  currentPlus: number,
  qty: number
): number {
  let total = 0;
  for (let i = 0; i < qty; i++) {
    total += getEquipmentEnhanceCost(eq, currentPlus + i);
  }
  return total;
}

export interface EnhancedEquipmentStats {
  bonusDamage: number;
  bonusMaxHp: number;
  bonusMaxCp: number;
  bonusCrit: number;
  bonusDodge: number;
  bonusSpeed: number;
}

export function getEnhancedEquipmentStats(
  eq: EquipmentDef | undefined,
  plusLevel: number
): EnhancedEquipmentStats {
  if (!eq) {
    return {
      bonusDamage: 0,
      bonusMaxHp: 0,
      bonusMaxCp: 0,
      bonusCrit: 0,
      bonusDodge: 0,
      bonusSpeed: 0,
    };
  }
  const p = Math.max(0, Math.floor(plusLevel));
  if (p === 0) {
    return {
      bonusDamage: eq.bonusDamage,
      bonusMaxHp: eq.bonusMaxHp,
      bonusMaxCp: eq.bonusMaxCp,
      bonusCrit: eq.bonusCrit,
      bonusDodge: eq.bonusDodge,
      bonusSpeed: eq.bonusSpeed,
    };
  }

  const mult = 1 + p * 0.16;
  const flatAtk =
    eq.slot === 'senjata'
      ? p * 4
      : eq.slot === 'vambrace'
      ? p * 3
      : eq.bonusDamage > 0
      ? p * 2
      : 0;
  const flatHp =
    eq.slot === 'badan' ? p * 28 : eq.slot === 'kepala' ? p * 18 : eq.bonusMaxHp > 0 ? p * 14 : 0;
  const flatCp =
    eq.slot === 'kepala' || eq.slot === 'vambrace' ? p * 16 : eq.bonusMaxCp > 0 ? p * 10 : 0;
  const flatSpd =
    eq.slot === 'greaves' ? Math.floor(p * 1.2) : eq.slot === 'vambrace' ? Math.floor(p * 0.7) : Math.floor(p * 0.45);

  return {
    bonusDamage: Math.round(eq.bonusDamage * mult + flatAtk),
    bonusMaxHp: Math.round(eq.bonusMaxHp * mult + flatHp),
    bonusMaxCp: Math.round(eq.bonusMaxCp * mult + flatCp),
    bonusCrit:
      eq.bonusCrit +
      (eq.bonusCrit > 0
        ? Math.min(20, Math.floor(p * (eq.slot === 'vambrace' || eq.slot === 'senjata' ? 0.6 : 0.45)))
        : 0),
    bonusDodge:
      eq.bonusDodge +
      (eq.bonusDodge > 0
        ? Math.min(16, Math.floor(p * (eq.slot === 'greaves' ? 0.55 : 0.35)))
        : 0),
    bonusSpeed: eq.bonusSpeed + flatSpd,
  };
}

export interface EquipmentEnhanceVisualTier {
  tier: 0 | 1 | 2 | 3 | 4;
  label: string;
  auraColor?: string;
  borderColor: string;
  textColor: string;
}

export function getEquipmentEnhanceVisualTier(plusLevel: number): EquipmentEnhanceVisualTier {
  const p = Math.max(0, Math.floor(plusLevel));
  if (p >= 15) {
    return {
      tier: 4,
      label: 'Tempa Ilahi',
      auraColor: '#FACC15',
      borderColor: '#FACC15',
      textColor: '#FEF08A',
    };
  }
  if (p >= 10) {
    return {
      tier: 3,
      label: 'Tempa Surgawi',
      auraColor: '#C084FC',
      borderColor: '#A855F7',
      textColor: '#E9D5FF',
    };
  }
  if (p >= 6) {
    return {
      tier: 2,
      label: 'Tempa Bara Emas',
      auraColor: '#F97316',
      borderColor: '#EA580C',
      textColor: '#FDBA74',
    };
  }
  if (p >= 3) {
    return {
      tier: 1,
      label: 'Tempa Baja Chakra',
      auraColor: '#38BDF8',
      borderColor: '#0284C7',
      textColor: '#7DD3FC',
    };
  }
  return {
    tier: 0,
    label: 'Standar',
    auraColor: undefined,
    borderColor: '#334155',
    textColor: '#CBD5E1',
  };
}

// ==========================================
// TEMPA IKATAN JIWA PET (+1, +2, +3... ∞) & PASIF PEMILIK
// ==========================================
export function getPetEnhanceLevel(pet?: OwnedPet | null): number {
  return Math.max(0, Math.floor(pet?.enhanceLevel ?? 0));
}

export function getPetEnhanceCost(species: PetSpeciesDef, currentEnhance: number): number {
  const base = 320 + Math.max(1, species.minLevel) * 65 + Math.floor(species.priceGold * 0.14);
  return Math.round(
    base * Math.pow(1.26, Math.min(currentEnhance, 35)) * (1 + Math.max(0, currentEnhance - 35) * 0.3)
  );
}

export function getBulkPetEnhanceCost(
  species: PetSpeciesDef,
  currentEnhance: number,
  qty: number
): number {
  let total = 0;
  for (let i = 0; i < qty; i++) {
    total += getPetEnhanceCost(species, currentEnhance + i);
  }
  return total;
}

export interface PetEffectiveStats {
  maxHp: number;
  attack: number;
  defense: number;
  speed: number;
  critChance: number;
  dodgeChance: number;
  idleBonusPercent: number;
  enhanceLevel: number;
}

export function getPetEffectiveStats(
  species: PetSpeciesDef,
  ownedPet?: OwnedPet | null
): PetEffectiveStats {
  const lv = Math.max(1, ownedPet?.level ?? 1);
  const evolved = Boolean(ownedPet?.evolved);
  const enhance = getPetEnhanceLevel(ownedPet);
  const evoMult = evolved ? 1.28 : 1.0;
  const enhMult = 1 + enhance * 0.14;

  const maxHp = Math.round((species.baseHp + (lv - 1) * 26) * evoMult * enhMult + enhance * 22);
  const attack = Math.round((species.baseAttack + (lv - 1) * 5.6) * evoMult * enhMult + enhance * 4);
  const defense = Math.round((8 + lv * 1.7) * evoMult * (1 + enhance * 0.12) + enhance * 2);
  const speed = Math.round(species.baseSpeed + (lv - 1) * 1.15 + (evolved ? 3 : 0) + Math.floor(enhance * 0.8));
  const critChance = Math.min(60, 10 + Math.floor(lv / 2) + (evolved ? 5 : 0) + Math.min(18, enhance));
  const dodgeChance = Math.min(45, 10 + (evolved ? 4 : 0) + Math.min(14, Math.floor(enhance * 0.7)));
  const idleBonusPercent =
    species.idleBonusPercent + (evolved ? 6 : 0) + Math.min(30, enhance * 2);

  return {
    maxHp,
    attack,
    defense,
    speed,
    critChance,
    dodgeChance,
    idleBonusPercent,
    enhanceLevel: enhance,
  };
}

export interface ComputedPetOwnerBonus {
  name: string;
  atkPct: number;
  maxHpPct: number;
  maxCpPct: number;
  defPct: number;
  speedFlat: number;
  critPct: number;
  dodgePct: number;
  summaryText: string;
}

export function getPetOwnerPassiveBonuses(
  species?: PetSpeciesDef | null,
  ownedPet?: OwnedPet | null
): ComputedPetOwnerBonus | null {
  if (!species || !ownedPet || !species.ownerPassive) return null;
  const p = species.ownerPassive;
  const enhance = getPetEnhanceLevel(ownedPet);
  // Scales cleanly with Pet Evolution (+35%) and Bond Enhancement (+12% per +1, up to +180%)
  const scale = (ownedPet.evolved ? 1.35 : 1.0) * (1 + Math.min(15, enhance) * 0.12);

  const atkPct = p.atkPct ? Math.round(p.atkPct * scale) : 0;
  const maxHpPct = p.maxHpPct ? Math.round(p.maxHpPct * scale) : 0;
  const maxCpPct = p.maxCpPct ? Math.round(p.maxCpPct * scale) : 0;
  const defPct = p.defPct ? Math.round(p.defPct * scale) : 0;
  const speedFlat = p.speedFlat ? Math.round(p.speedFlat * scale) : 0;
  const critPct = p.critPct ? Math.round(p.critPct * scale) : 0;
  const dodgePct = p.dodgePct ? Math.round(p.dodgePct * scale) : 0;

  const parts: string[] = [];
  if (atkPct > 0) parts.push(`+${atkPct}% ATK`);
  if (maxHpPct > 0) parts.push(`+${maxHpPct}% HP`);
  if (maxCpPct > 0) parts.push(`+${maxCpPct}% CP`);
  if (defPct > 0) parts.push(`+${defPct}% DEF`);
  if (speedFlat > 0) parts.push(`+${speedFlat} Kecepatan`);
  if (critPct > 0) parts.push(`+${critPct}% Kritis`);
  if (dodgePct > 0) parts.push(`+${dodgePct}% Hindar`);

  return {
    name: p.name,
    atkPct,
    maxHpPct,
    maxCpPct,
    defPct,
    speedFlat,
    critPct,
    dodgePct,
    summaryText: parts.join(' · '),
  };
}

// ==========================================
// MENARA ABADI (ENDLESS TOWER — LANTAI 1..∞)
// ==========================================
const TOWER_JUTSU_POOL: Record<ElementType, string[]> = {
  api: ['api_bola_api', 'api_naga_membara', 'api_ledakan_neraka'],
  air: ['air_cambuk_air', 'air_penjara_beku', 'air_naga_tsunami'],
  petir: ['petir_sengatan_kilat', 'petir_seribu_burung', 'petir_badai_langit'],
  angin: ['angin_bilah_topan', 'angin_shuriken_topan', 'angin_tarian_badai'],
  tanah: ['tanah_pilar_batu', 'tanah_golem_penghancur', 'tanah_gempa_bumi'],
};

const TOWER_BACKDROPS: BattleBackdrop[] = ['forest', 'arena', 'volcano'];

export interface TowerFloorSummary {
  floor: number;
  isBossFloor: boolean;
  recommendedLevel: number;
  backdrop: BattleBackdrop;
  enemies: EnemyTemplate[];
  rewardXp: number;
  rewardGold: number;
  rewardTp: number;
  rewardScrolls: number;
  rewardJiwaChakra: number;
  isFirstMilestone: boolean;
}

export function getTowerFloorSummary(
  rawFloor: number,
  profile: NinjaProfile
): TowerFloorSummary {
  const floor = Math.max(1, Math.floor(rawFloor));
  const isBossFloor = floor % 5 === 0;
  const recommendedLevel = Math.max(1, Math.round(floor * 1.5 + 3));
  const backdrop = isBossFloor
    ? floor % 10 === 0
      ? 'volcano'
      : 'arena'
    : TOWER_BACKDROPS[(floor - 1) % TOWER_BACKDROPS.length];

  // Controlled infinite scaling (linear + smooth exponential)
  const scaleFactor =
    (1 + (floor - 1) * 0.22) * Math.pow(1.065, Math.min(floor - 1, 60)) *
    (floor > 61 ? Math.pow(1.045, floor - 61) : 1);

  const enemies: EnemyTemplate[] = [];
  const highestMilestone = profile.towerHighestMilestoneFloor ?? 0;
  const isFirstMilestone = isBossFloor && floor > highestMilestone;

  if (isBossFloor) {
    const bossIndex = Math.floor(floor / 5 - 1) % BOSS_CATALOG.length;
    const baseBoss = BOSS_CATALOG[bossIndex];
    const bossHp = Math.round(420 * scaleFactor);
    const bossAtk = Math.round(30 * Math.pow(scaleFactor, 0.72));
    const bossDef = Math.round(11 * Math.pow(scaleFactor, 0.65));

    enemies.push({
      ...baseBoss.enemy,
      id: `tower_boss_f${floor}_${baseBoss.id}`,
      name: `${baseBoss.name} [Lt.${floor}]`,
      level: recommendedLevel + 2,
      isBoss: true,
      maxHp: bossHp,
      maxCp: Math.round(240 + floor * 18),
      attack: bossAtk,
      defense: bossDef,
      speed: Math.round(16 + floor * 0.9),
      critChance: Math.min(45, 12 + Math.floor(floor * 0.4)),
      dodgeChance: Math.min(28, 6 + Math.floor(floor * 0.2)),
      hdPortraitUrl: baseBoss.hdPortraitUrl ?? baseBoss.enemy.hdPortraitUrl,
      monsterRigSpecies: baseBoss.enemy.monsterRigSpecies,
      monsterSize: 'large',
      breakablePartLabel: baseBoss.breakablePart,
    });

    // Add 1 elite guard alongside Boss starting from Floor 10
    if (floor >= 10) {
      const sprite = ENEMY_SPRITE_LIST[(floor * 3 + 5) % ENEMY_SPRITE_LIST.length];
      const jutsuPool = TOWER_JUTSU_POOL[sprite.element];
      enemies.push({
        id: `tower_guard_f${floor}`,
        name: `Pengawal ${sprite.name}`,
        level: recommendedLevel,
        element: sprite.element,
        visualType: 'shinobi',
        maxHp: Math.round(bossHp * 0.42),
        maxCp: Math.round(140 + floor * 10),
        attack: Math.round(bossAtk * 0.68),
        defense: Math.round(bossDef * 0.75),
        speed: Math.round(15 + floor * 0.85),
        critChance: 10,
        dodgeChance: 8,
        jutsuIds: [jutsuPool[0], jutsuPool[1]],
        spriteId: sprite.id,
        spriteScale: sprite.scale ?? 1.04,
      });
    }
  } else {
    const squadSize = floor <= 2 ? 1 : floor <= 8 ? 2 : 3;
    for (let i = 0; i < squadSize; i++) {
      const sprite = ENEMY_SPRITE_LIST[(floor * 5 + i * 7) % ENEMY_SPRITE_LIST.length];
      const jutsuPool = TOWER_JUTSU_POOL[sprite.element];
      const tierBias = i === 0 ? 1.12 : 0.92;
      enemies.push({
        id: `tower_mob_f${floor}_${i}`,
        name: `${sprite.name} [Lt.${floor}]`,
        level: recommendedLevel,
        element: sprite.element,
        visualType: 'shinobi',
        maxHp: Math.round((155 / Math.sqrt(squadSize)) * scaleFactor * tierBias * 1.45),
        maxCp: Math.round(110 + floor * 12),
        attack: Math.round(21 * Math.pow(scaleFactor, 0.7) * tierBias),
        defense: Math.round(8 * Math.pow(scaleFactor, 0.62)),
        speed: Math.round(12 + floor * 0.8 + i * 1.5),
        critChance: Math.min(35, 8 + Math.floor(floor * 0.3)),
        dodgeChance: Math.min(24, 5 + Math.floor(floor * 0.15)),
        jutsuIds: floor >= 12 ? jutsuPool.slice(0, 3) : jutsuPool.slice(0, 2),
        spriteId: sprite.id,
        spriteScale: sprite.scale ?? 1.04,
      });
    }
  }

  const rewardMult = isBossFloor ? 1.9 : 1.0;
  const rewardXp = Math.round((140 + floor * 45) * Math.pow(scaleFactor, 0.58) * rewardMult);
  const rewardGold = Math.round((180 + floor * 60) * Math.pow(scaleFactor, 0.56) * rewardMult);
  const rewardTp = Math.round((12 + floor * 3) * rewardMult);
  const rewardScrolls = isFirstMilestone ? 1 : 0;
  const rewardJiwaChakra = isFirstMilestone
    ? 2 + Math.floor(floor / 5)
    : isBossFloor && floor >= 10
    ? 1 + Math.floor(floor / 25)
    : 0;

  return {
    floor,
    isBossFloor,
    recommendedLevel,
    backdrop,
    enemies,
    rewardXp,
    rewardGold,
    rewardTp,
    rewardScrolls,
    rewardJiwaChakra,
    isFirstMilestone,
  };
}

export function buildEndlessTowerBattleConfig(
  floor: number,
  profile: NinjaProfile
): BattleConfig {
  const summary = getTowerFloorSummary(floor, profile);
  return {
    title: summary.isBossFloor
      ? `Menara Abadi · Lantai ${summary.floor} (BOSS)`
      : `Menara Abadi · Lantai ${summary.floor}`,
    subtitle: summary.isBossFloor
      ? 'Penjaga Puncak Lantai Kelipatan 5 — Taklukkan untuk hadiah Gulungan & Jiwa Chakra!'
      : 'Tembus lantai tanpa batas untuk membuktikan kekuatan shinobimu.',
    backdrop: summary.backdrop,
    enemies: summary.enemies,
    allowParty: true,
    allowItems: true,
    canAutoRepeat: true,
    rewardXp: summary.rewardXp,
    rewardGold: summary.rewardGold,
    rewardTp: summary.rewardTp,
    rewardScrolls: summary.rewardScrolls,
    rewardJiwaChakra: summary.rewardJiwaChakra,
    source: { type: 'tower', floor: summary.floor },
  };
}

// ==========================================
// BOSS ASCENSION SCALING (TINGKAT 1, 2, 3... ∞)
// ==========================================
export function getBossClearedTier(profile: NinjaProfile, bossId: string): number {
  const recorded = profile.bossAscensionTiers?.[bossId] ?? 0;
  if (recorded > 0) return recorded;
  return profile.defeatedBossIds.includes(bossId) ? 1 : 0;
}

export function getMaxUnlockedBossTier(profile: NinjaProfile, bossId: string): number {
  return getBossClearedTier(profile, bossId) + 1;
}

export function buildScaledBossBattleConfig(boss: BossDef, rawTier: number): BattleConfig {
  const tier = Math.max(1, Math.floor(rawTier));
  const hpMult = Math.pow(1.62, tier - 1);
  const atkMult = Math.pow(1.36, tier - 1);
  const defMult = Math.pow(1.28, tier - 1);
  const rewardMult = Math.pow(1.55, tier - 1);

  const scaleUnit = (u: EnemyTemplate): EnemyTemplate => ({
    ...u,
    name: tier > 1 ? `${u.name} [Tingkat ${tier}]` : u.name,
    level: u.level + (tier - 1) * 8,
    maxHp: Math.round(u.maxHp * hpMult),
    maxCp: Math.round(u.maxCp * (1 + (tier - 1) * 0.25)),
    attack: Math.round(u.attack * atkMult),
    defense: Math.round(u.defense * defMult),
    speed: Math.round(u.speed + (tier - 1) * 3),
    critChance: Math.min(50, u.critChance + (tier - 1) * 2),
    hdPortraitUrl: u.isBoss ? boss.hdPortraitUrl ?? u.hdPortraitUrl : u.hdPortraitUrl,
    monsterRigSpecies: u.monsterRigSpecies,
    monsterSize: u.isBoss ? 'large' : u.monsterSize,
    breakablePartLabel: u.isBoss ? boss.breakablePart : u.breakablePartLabel,
  });

  const enemies = [scaleUnit(boss.enemy), ...(boss.minions ?? []).map(scaleUnit)];

  return {
    title:
      tier > 1
        ? `Perburuan Boss: ${boss.name} (Tingkat ${tier})`
        : `Perburuan Boss: ${boss.name}`,
    subtitle: boss.description,
    backdrop: boss.backdrop,
    enemies,
    allowParty: true,
    allowItems: true,
    canAutoRepeat: true,
    rewardXp: Math.round(boss.rewardXp * rewardMult),
    rewardGold: Math.round(boss.rewardGold * rewardMult),
    rewardTp: Math.round(boss.rewardTp * Math.pow(1.32, tier - 1)),
    rewardJiwaChakra: tier >= 2 ? Math.max(1, Math.floor((tier - 1) * 2)) : 0,
    dropMaterialId: boss.dropMaterialId,
    dropChance: 1.0,
    dropCountMin: boss.dropCountMin + (tier - 1),
    dropCountMax: boss.dropCountMax + (tier - 1) * 2,
    source: { type: 'boss', bossId: boss.id, tier },
  };
}
