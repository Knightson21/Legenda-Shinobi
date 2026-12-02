import type {
  BattleBackdrop,
  BattleConfig,
  BossDef,
  ElementType,
  EnemyTemplate,
  HuntingProgressState,
  MonsterRigSpecies,
  NinjaProfile,
} from './types';

export interface StarRankMeta {
  star: number;
  /** Number of filled stars within the 1..5 visual cycle */
  filledCount: number;
  /** 0 = ★1-5 (Emas), 1 = ★6-10 (Merah), 2 = ★11-15 (Ungu), 3 = ★16-20 (Biru Apex), 4+ = ★21+ (Prismatik ∞) */
  colorBandIndex: number;
  tierName: string;
  starColor: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  isPrismatic: boolean;
}

const STAR_BANDS: {
  tierName: string;
  starColor: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
}[] = [
  {
    tierName: 'Rank Rendah',
    starColor: '#F59E0B', // Emas klasik (★1–★5)
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    borderColor: '#D97706',
  },
  {
    tierName: 'Rank Tinggi',
    starColor: '#EF4444', // Merah Delima (★6–★10)
    badgeBg: '#FEE2E2',
    badgeText: '#991B1B',
    borderColor: '#DC2626',
  },
  {
    tierName: 'Rank Master',
    starColor: '#A855F7', // Ungu Mistis (★11–★15)
    badgeBg: '#F3E8FF',
    badgeText: '#6B21A8',
    borderColor: '#9333EA',
  },
  {
    tierName: 'Rank Apex',
    starColor: '#0EA5E9', // Biru Safir (★16–★20)
    badgeBg: '#E0F2FE',
    badgeText: '#075985',
    borderColor: '#0284C7',
  },
  {
    tierName: 'Rank Legenda ∞',
    starColor: '#EAB308', // Emas-Violet Prismatik (★21+)
    badgeBg: '#1E1B4B',
    badgeText: '#FDE047',
    borderColor: '#A855F7',
  },
];

/**
 * Computes the unlimited color-tiered star rank metadata:
 * ★1–★5 (Emas) -> ★6–★10 (Merah) -> ★11–★15 (Ungu) -> ★16–★20 (Biru Apex) -> ★21+ (Prismatik ∞).
 */
export function getStarRankMeta(rawStar: number): StarRankMeta {
  const star = Math.max(1, Math.floor(rawStar));
  const colorBandIndex = Math.floor((star - 1) / 5);
  const filledCount = ((star - 1) % 5) + 1;
  const band = STAR_BANDS[Math.min(colorBandIndex, STAR_BANDS.length - 1)];
  const cycleExtra = colorBandIndex >= 4 ? ` · Siklus ${colorBandIndex - 3}` : '';

  return {
    star,
    filledCount,
    colorBandIndex,
    tierName: `${band.tierName}${cycleExtra}`,
    starColor: band.starColor,
    badgeBg: band.badgeBg,
    badgeText: band.badgeText,
    borderColor: band.borderColor,
    isPrismatic: colorBandIndex >= 4,
  };
}

export function getBossRigSpecies(bossId: string): MonsterRigSpecies {
  switch (bossId) {
    case 'boss_ginkotsu':
      return 'magnamaru';
    case 'boss_sumo':
      return 'gosu_haraga';
    case 'boss_kitsune':
      return 'tamamitsune';
    case 'boss_labu':
      return 'tengu_bishaten';
    case 'boss_orochi':
      return 'raijinga';
    case 'boss_shogun':
      return 'naga_merah';
    default:
      return 'magnamaru';
  }
}

export interface SmallMonsterHuntDef {
  id: string;
  name: string;
  monsterClass: string;
  minLevel: number;
  element: ElementType;
  weaknessElement: ElementType;
  breakablePart: string;
  rigSpecies: MonsterRigSpecies;
  description: string;
  backdrop: BattleBackdrop;
  baseEnemies: EnemyTemplate[];
  rewardXp: number;
  rewardGold: number;
  rewardTp: number;
  dropMaterialId: string;
  dropCountMin: number;
  dropCountMax: number;
}

export const SMALL_MONSTER_CATALOG: SmallMonsterHuntDef[] = [
  {
    id: 'small_izuchi',
    name: 'Kawanan Kadal Bara Rimba',
    monsterClass: 'Small Monster · Reptil Bara Rimba',
    minLevel: 3,
    element: 'api',
    weaknessElement: 'air',
    breakablePart: 'Jambul Bara & Ekor Sabit',
    rigSpecies: 'izuchi_bara',
    description:
      'Kawanan reptil pemburu gesit berjambul bara yang menghisap uap chakra hangat di pinggir Rimba Pemburu. Target latihan pertama untuk mengumpulkan Tulang Satwa Rimba.',
    backdrop: 'forest',
    baseEnemies: [
      {
        id: 'e_small_izuchi_alpha',
        name: 'Kadal Bara Pemimpin',
        level: 4,
        element: 'api',
        visualType: 'ginkotsu',
        monsterRigSpecies: 'izuchi_bara',
        monsterSize: 'small',
        breakablePartLabel: 'Ekor Sabit Rimba',
        maxHp: 310,
        maxCp: 160,
        attack: 30,
        defense: 11,
        speed: 17,
        critChance: 9,
        dodgeChance: 7,
        jutsuIds: ['api_bola_api', 'tai_serangan_beruntun'],
      },
      {
        id: 'e_small_izuchi_pack',
        name: 'Kadal Bara Muda',
        level: 3,
        element: 'api',
        visualType: 'ginkotsu',
        monsterRigSpecies: 'izuchi_bara',
        monsterSize: 'small',
        breakablePartLabel: 'Jambul Bara',
        maxHp: 210,
        maxCp: 120,
        attack: 23,
        defense: 8,
        speed: 16,
        critChance: 7,
        dodgeChance: 6,
        jutsuIds: ['tai_tendangan_daun', 'api_bola_api'],
      },
    ],
    rewardXp: 240,
    rewardGold: 380,
    rewardTp: 32,
    dropMaterialId: 'mat_tulang_monster',
    dropCountMin: 1,
    dropCountMax: 2,
  },
  {
    id: 'small_tengu',
    name: 'Kawanan Gagak Cadas Lembah',
    monsterClass: 'Small Monster · Unggas Tebing',
    minLevel: 6,
    element: 'tanah',
    weaknessElement: 'angin',
    breakablePart: 'Paruh Cadas & Sayap Tebing',
    rigSpecies: 'tengu_kecil',
    description:
      'Satwa bersayap berbulu keras seperti batu yang bersarang di tebing perbatasan Desa Pemburu. Lapisan sisiknya menjadi bahan Sisik Rimba Liar untuk zirah pemula.',
    backdrop: 'volcano',
    baseEnemies: [
      {
        id: 'e_small_tengu_1',
        name: 'Gagak Cadas Alfa',
        level: 7,
        element: 'tanah',
        visualType: 'ginkotsu',
        monsterRigSpecies: 'tengu_kecil',
        monsterSize: 'small',
        breakablePartLabel: 'Paruh Cadas',
        maxHp: 440,
        maxCp: 190,
        attack: 38,
        defense: 18,
        speed: 16,
        critChance: 10,
        dodgeChance: 6,
        jutsuIds: ['tanah_pilar_batu', 'tanah_lemparan_batu'],
      },
      {
        id: 'e_small_tengu_2',
        name: 'Gagak Cadas Pengintai',
        level: 6,
        element: 'angin',
        visualType: 'ginkotsu',
        monsterRigSpecies: 'tengu_kecil',
        monsterSize: 'small',
        breakablePartLabel: 'Sayap Tebing',
        maxHp: 320,
        maxCp: 150,
        attack: 31,
        defense: 14,
        speed: 19,
        critChance: 9,
        dodgeChance: 8,
        jutsuIds: ['angin_bilah_topan', 'tai_serangan_beruntun'],
      },
    ],
    rewardXp: 420,
    rewardGold: 620,
    rewardTp: 48,
    dropMaterialId: 'mat_kulit_sisik',
    dropCountMin: 1,
    dropCountMax: 2,
  },
  {
    id: 'small_serigala',
    name: 'Kawanan Musang Kilat Semak',
    monsterClass: 'Small Monster · Satwa Petir',
    minLevel: 10,
    element: 'petir',
    weaknessElement: 'tanah',
    breakablePart: 'Taring Statis & Ekor Kilat',
    rigSpecies: 'serigala_petir',
    description:
      'Satwa pemburu lincah bermuatan listrik statis yang hidup di sekitar aliran chakra puncak bukit. Sering muncul sebagai pertanda kedatangan Surya Guntur.',
    backdrop: 'arena',
    baseEnemies: [
      {
        id: 'e_small_serigala_1',
        name: 'Musang Kilat Pemimpin',
        level: 11,
        element: 'petir',
        visualType: 'orochi_boss',
        monsterRigSpecies: 'serigala_petir',
        monsterSize: 'small',
        breakablePartLabel: 'Taring Statis',
        maxHp: 620,
        maxCp: 240,
        attack: 52,
        defense: 20,
        speed: 24,
        critChance: 14,
        dodgeChance: 10,
        jutsuIds: ['petir_sengatan_kilat', 'petir_rantai_kilat'],
      },
      {
        id: 'e_small_serigala_2',
        name: 'Musang Kilat Semak',
        level: 10,
        element: 'petir',
        visualType: 'orochi_boss',
        monsterRigSpecies: 'serigala_petir',
        monsterSize: 'small',
        breakablePartLabel: 'Ekor Cambuk Kilat',
        maxHp: 460,
        maxCp: 190,
        attack: 44,
        defense: 16,
        speed: 22,
        critChance: 12,
        dodgeChance: 9,
        jutsuIds: ['petir_sengatan_kilat', 'tai_tendangan_daun'],
      },
    ],
    rewardXp: 640,
    rewardGold: 920,
    rewardTp: 68,
    dropMaterialId: 'mat_tulang_monster',
    dropCountMin: 2,
    dropCountMax: 3,
  },
];

export function createFreshHuntingProgress(): HuntingProgressState {
  return {
    hunterRank: 1,
    hunterXp: 0,
    clearedStars: {},
  };
}

export function hunterXpForNextRank(hr: number): number {
  return Math.round(120 * Math.pow(Math.max(1, hr), 1.38));
}

export function normalizeHuntingProgress(
  profile: Pick<NinjaProfile, 'huntingProgress' | 'bossAscensionTiers' | 'defeatedBossIds'>
): HuntingProgressState {
  const raw = profile.huntingProgress;
  const clearedStars: Record<string, number> = { ...(raw?.clearedStars ?? {}) };

  // Migrate legacy bossAscensionTiers & defeatedBossIds seamlessly
  if (profile.bossAscensionTiers) {
    for (const [bossId, tier] of Object.entries(profile.bossAscensionTiers)) {
      if ((tier ?? 0) > (clearedStars[bossId] ?? 0)) {
        clearedStars[bossId] = tier;
      }
    }
  }
  if (Array.isArray(profile.defeatedBossIds)) {
    for (const bossId of profile.defeatedBossIds) {
      if ((clearedStars[bossId] ?? 0) < 1) {
        clearedStars[bossId] = 1;
      }
    }
  }

  return {
    hunterRank: Math.max(1, Math.floor(raw?.hunterRank ?? 1)),
    hunterXp: Math.max(0, Math.floor(raw?.hunterXp ?? 0)),
    clearedStars,
  };
}

export function getHuntClearedStar(profile: NinjaProfile, huntId: string): number {
  const hp = normalizeHuntingProgress(profile);
  return hp.clearedStars[huntId] ?? 0;
}

export function getMaxUnlockedHuntStar(profile: NinjaProfile, huntId: string): number {
  return getHuntClearedStar(profile, huntId) + 1;
}

export function awardHuntingVictory(
  profile: NinjaProfile,
  huntId: string,
  starRank: number,
  huntKind: 'small' | 'large'
): {
  nextHunting: HuntingProgressState;
  hunterXpGained: number;
  hunterRankUpTo?: number;
} {
  const curr = normalizeHuntingProgress(profile);
  const star = Math.max(1, Math.floor(starRank));
  const baseHrXp = huntKind === 'small' ? 55 : 130;
  const hunterXpGained = Math.round(baseHrXp * (1 + (star - 1) * 0.45));

  let hunterRank = curr.hunterRank;
  let hunterXp = curr.hunterXp + hunterXpGained;
  let rankedUp = false;

  while (hunterXp >= hunterXpForNextRank(hunterRank)) {
    hunterXp -= hunterXpForNextRank(hunterRank);
    hunterRank += 1;
    rankedUp = true;
  }

  return {
    nextHunting: {
      hunterRank,
      hunterXp,
      clearedStars: {
        ...curr.clearedStars,
        [huntId]: Math.max(curr.clearedStars[huntId] ?? 0, star),
      },
    },
    hunterXpGained,
    hunterRankUpTo: rankedUp ? hunterRank : undefined,
  };
}

/**
 * Unlimited star scaling curve:
 * Gentle within ★1–★5 (Low Rank), steeper jump into ★6–★10 (High Rank Merah),
 * and smooth infinite growth across ★11–★15 (Master Ungu), ★16–★20 (Apex Biru), and ★21+ (∞).
 */
function getStarMultipliers(rawStar: number) {
  const star = Math.max(1, Math.floor(rawStar));
  const band = Math.floor((star - 1) / 5);
  const step = star - 1;
  const bandBonus = 1 + band * 0.28;

  const hpMult = Math.pow(1.42, Math.min(step, 20)) * (step > 20 ? Math.pow(1.24, step - 20) : 1) * bandBonus;
  const atkMult = Math.pow(1.24, Math.min(step, 20)) * (step > 20 ? Math.pow(1.15, step - 20) : 1) * (1 + band * 0.14);
  const defMult = Math.pow(1.2, Math.min(step, 20)) * (step > 20 ? Math.pow(1.12, step - 20) : 1);
  const rewardMult = Math.pow(1.38, Math.min(step, 20)) * (step > 20 ? Math.pow(1.2, step - 20) : 1) * (1 + band * 0.2);

  return { star, band, hpMult, atkMult, defMult, rewardMult };
}

export function buildSmallMonsterHuntConfig(
  small: SmallMonsterHuntDef,
  rawStar: number
): BattleConfig {
  const { star, band, hpMult, atkMult, defMult, rewardMult } = getStarMultipliers(rawStar);
  const meta = getStarRankMeta(star);

  const variantTier =
    star >= 21 ? 'legenda' : star >= 16 ? 'apex' : star >= 11 ? 'tetua' : star >= 6 ? 'alfa' : 'standar';

  const enemies: EnemyTemplate[] = small.baseEnemies.map((u) => ({
    ...u,
    name: star > 1 ? `${u.name} [★${star}]` : u.name,
    level: u.level + (star - 1) * 4,
    maxHp: Math.round(u.maxHp * hpMult),
    maxCp: Math.round(u.maxCp * (1 + (star - 1) * 0.18)),
    attack: Math.round(u.attack * atkMult),
    defense: Math.round(u.defense * defMult),
    speed: Math.round(u.speed + (star - 1) * 2),
    critChance: Math.min(45, u.critChance + (star - 1) * 1.5),
    monsterRigSpecies: u.monsterRigSpecies ?? small.rigSpecies,
    monsterSize: 'small',
    breakablePartLabel: u.breakablePartLabel ?? small.breakablePart,
    starRank: star,
    variantTier,
  }));

  return {
    title: `Small Monster · ${small.name} (★${star})`,
    subtitle: `${meta.tierName} · ${small.description}`,
    backdrop: small.backdrop,
    enemies,
    allowParty: true,
    allowItems: true,
    canAutoRepeat: true,
    rewardXp: Math.round(small.rewardXp * rewardMult),
    rewardGold: Math.round(small.rewardGold * rewardMult),
    rewardTp: Math.round(small.rewardTp * Math.pow(1.22, star - 1)),
    rewardJiwaChakra: star >= 6 ? Math.max(1, band) : 0,
    dropMaterialId: small.dropMaterialId,
    dropChance: 1.0,
    dropCountMin: small.dropCountMin + Math.floor((star - 1) / 2),
    dropCountMax: small.dropCountMax + Math.floor((star - 1) * 0.8),
    source: { type: 'boss', bossId: small.id, tier: star, huntKind: 'small', starRank: star },
  };
}

export function buildLargeMonsterHuntConfig(boss: BossDef, rawStar: number): BattleConfig {
  const { star, band, hpMult, atkMult, defMult, rewardMult } = getStarMultipliers(rawStar);
  const meta = getStarRankMeta(star);
  const rigSpecies = getBossRigSpecies(boss.id);
  const variantTier =
    star >= 21 ? 'legenda' : star >= 16 ? 'apex' : star >= 11 ? 'tetua' : star >= 6 ? 'alfa' : 'standar';

  const scaleUnit = (u: EnemyTemplate): EnemyTemplate => ({
    ...u,
    name: `★${star} ${u.name}`,
    level: u.level + (star - 1) * 6,
    maxHp: Math.round(u.maxHp * hpMult),
    maxCp: Math.round(u.maxCp * (1 + (star - 1) * 0.22)),
    attack: Math.round(u.attack * atkMult),
    defense: Math.round(u.defense * defMult),
    speed: Math.round(u.speed + (star - 1) * 2.5),
    critChance: Math.min(55, u.critChance + (star - 1) * 2),
    hdPortraitUrl: u.isBoss ? boss.hdPortraitUrl ?? u.hdPortraitUrl : u.hdPortraitUrl,
    monsterRigSpecies: u.isBoss ? rigSpecies : u.monsterRigSpecies,
    monsterSize: u.isBoss ? 'large' : 'small',
    breakablePartLabel: u.isBoss ? boss.breakablePart ?? 'Tanduk & Zirah' : undefined,
    starRank: star,
    variantTier,
  });

  const enemies = [scaleUnit(boss.enemy), ...(boss.minions ?? []).map(scaleUnit)];

  return {
    title: `Large Monster · ${boss.name} (★${star})`,
    subtitle: `${meta.tierName} · Pecahkan ${boss.breakablePart ?? 'bagian tubuhnya'} untuk menjatuhkan material langka!`,
    backdrop: boss.backdrop,
    enemies,
    allowParty: true,
    allowItems: true,
    canAutoRepeat: true,
    rewardXp: Math.round(boss.rewardXp * rewardMult),
    rewardGold: Math.round(boss.rewardGold * rewardMult),
    rewardTp: Math.round(boss.rewardTp * Math.pow(1.26, star - 1)),
    rewardJiwaChakra: star >= 6 ? Math.max(1, (star - 4) + band * 2) : star >= 3 ? 1 : 0,
    dropMaterialId: boss.dropMaterialId,
    dropChance: 1.0,
    dropCountMin: boss.dropCountMin + Math.floor((star - 1) * 0.7),
    dropCountMax: boss.dropCountMax + Math.floor((star - 1) * 1.25),
    source: { type: 'boss', bossId: boss.id, tier: star, huntKind: 'large', starRank: star },
  };
}
