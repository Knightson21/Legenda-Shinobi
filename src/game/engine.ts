import {
  BLOODLINE_BY_ID,
  ELEMENT_INFO,
  EQUIPMENT_BY_ID,
  IDLE_ZONE_BY_ID,
  NPC_BY_ID,
  PET_BY_ID,
  RANK_ORDER,
  TALENT_CATALOG,
} from './catalog';
import type {
  AppearanceConfig,
  BattleUnit,
  ComputedStats,
  ElementType,
  EnemyTemplate,
  NinjaProfile,
  NinjaRank,
  OwnedPet,
} from './types';
import { createFreshDailyState, normalizeDailyState } from './dailySystem';
import {
  createFreshReincarnationState,
  getEnhancedEquipmentStats,
  getEquipmentEnhanceVisualTier,
  getEquipmentPlusLevel,
  getPetEffectiveStats,
  getPetOwnerPassiveBonuses,
  getReincarnationBonuses,
  normalizeReincarnationState,
} from './reincarnationSystem';
import { createFreshStoryProgress, normalizeStoryProgress } from './storySystem';
import { createFreshHuntingProgress, normalizeHuntingProgress } from './huntingSystem';
import { getEquippedGearPassiveBonuses, resolveEquipmentById } from './customEquipmentSystem';
import {
  createMonsterBodyParts,
  inferMonsterRigSpeciesFromVisual,
} from './monsterPartSystem';
import {
  buildPlayerGearVisualProfile,
  type GearTierOverrideMap,
} from './gearVisualizer';

const STORAGE_KEY = 'legenda_shinobi_offline_saves_v1';

export function xpForNextLevel(level: number): number {
  return Math.floor(100 * Math.pow(level, 1.48));
}

export function petXpForNextLevel(level: number): number {
  return Math.floor(75 * Math.pow(level, 1.38));
}

export function hasRequiredRank(current: NinjaRank, required?: NinjaRank): boolean {
  if (!required) return true;
  return RANK_ORDER[current] >= RANK_ORDER[required];
}

export function getElementalMultiplier(attacker: ElementType, defender: ElementType): number {
  if (ELEMENT_INFO[attacker].strongAgainst === defender) return 1.2;
  if (ELEMENT_INFO[defender].strongAgainst === attacker) return 0.9;
  return 1.0;
}

export function createNewNinjaProfile(
  slotId: number,
  name: string,
  primaryElement: ElementType,
  appearance: AppearanceConfig
): NinjaProfile {
  const starterJutsuMap: Record<ElementType, string> = {
    api: 'api_bola_api',
    air: 'air_cambuk_air',
    petir: 'petir_sengatan_kilat',
    angin: 'angin_bilah_topan',
    tanah: 'tanah_pilar_batu',
  };

  const starterElementJutsu = starterJutsuMap[primaryElement];
  const now = Date.now();

  return {
    slotId,
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
    appearance,
    primaryElement,
    rank: 'Genin',
    level: 1,
    xp: 0,
    gold: 350,
    tp: 20,
    arenaPoints: 0,
    arenaTrophies: 0,
    arenaWins: 0,
    freeAttributePoints: 3,
    attributes: {
      api: primaryElement === 'api' ? 2 : 0,
      air: primaryElement === 'air' ? 2 : 0,
      petir: primaryElement === 'petir' ? 2 : 0,
      angin: primaryElement === 'angin' ? 2 : 0,
      tanah: primaryElement === 'tanah' ? 2 : 0,
    },
    learnedJutsuIds: ['tai_tendangan_daun', starterElementJutsu],
    equippedJutsuIds: ['tai_tendangan_daun', starterElementJutsu],
    ownedEquipmentIds: [
      'h_ikat_pemula',
      'b_tunik_pemula',
      'v_balut_pemula',
      'g_sandal_pemula',
      'w_kunai_besi',
    ],
    equipped: {
      kepala: 'h_ikat_pemula',
      badan: 'b_tunik_pemula',
      vambrace: 'v_balut_pemula',
      greaves: 'g_sandal_pemula',
      senjata: 'w_kunai_besi',
    },
    consumables: {
      pot_hp_kecil: 4,
      pot_cp_kecil: 3,
      pot_penawar: 1,
    },
    materials: {},
    hiredNpcIds: [],
    activeNpcIds: [],
    ownedPets: [],
    activePetSpeciesId: null,
    bloodlineId: null,
    talentLevels: {},
    completedMissionIds: [],
    defeatedBossIds: [],
    examProgress: {
      chuninStage: 0,
      jouninStage: 0,
    },
    idleState: {
      activeZoneId: 'idle_boneka',
      lastClaimAt: now,
      dojoLevel: 1,
      autoBattleEnabled: false,
      battleSpeed: 1,
    },
    secretScrolls: 1,
    dailyState: createFreshDailyState(),
    reincarnation: createFreshReincarnationState(),
    equipmentEnhancements: {},
    towerBestFloor: 0,
    towerCurrentFloor: 1,
    towerHighestMilestoneFloor: 0,
    bossAscensionTiers: {},
    storyProgress: createFreshStoryProgress(),
    huntingProgress: createFreshHuntingProgress(),
    customEquipments: [],
  };
}

export function computeNinjaStats(profile: NinjaProfile): ComputedStats {
  // Simplified 2-slot equipment: Baju (badan) & Senjata (senjata) only
  const body = resolveEquipmentById(profile, profile.equipped.badan);
  const weapon = resolveEquipmentById(profile, profile.equipped.senjata);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const reinc = getReincarnationBonuses(profile);
  const gearPassives = getEquippedGearPassiveBonuses(profile);

  const bodyStats = getEnhancedEquipmentStats(body, body ? getEquipmentPlusLevel(profile, body.id) : 0);
  const weaponStats = getEnhancedEquipmentStats(
    weapon,
    weapon ? getEquipmentPlusLevel(profile, weapon.id) : 0
  );

  const gearDmg = bodyStats.bonusDamage + weaponStats.bonusDamage;
  const gearHp = bodyStats.bonusMaxHp + weaponStats.bonusMaxHp;
  const gearCp = bodyStats.bonusMaxCp + weaponStats.bonusMaxCp;
  const gearCrit = bodyStats.bonusCrit + weaponStats.bonusCrit;
  const gearDodge = bodyStats.bonusDodge + weaponStats.bonusDodge;
  const gearSpeed = bodyStats.bonusSpeed + weaponStats.bonusSpeed;

  let talentDamagePct = 0;
  let talentHpRegenPct = 0;
  let talentDefensePct = 0;
  let talentCpRegenPct = 0;

  for (const t of TALENT_CATALOG) {
    const lv = profile.talentLevels[t.id] ?? 0;
    if (lv <= 0) continue;
    if (t.statKey === 'damagePct') talentDamagePct += lv * t.perLevelValue;
    if (t.statKey === 'hpRegenPct') talentHpRegenPct += lv * t.perLevelValue;
    if (t.statKey === 'defensePct') talentDefensePct += lv * t.perLevelValue;
    if (t.statKey === 'cpRegenPct') talentCpRegenPct += lv * t.perLevelValue;
  }

  const activeOwnedPet = profile.activePetSpeciesId
    ? profile.ownedPets.find((p) => p.speciesId === profile.activePetSpeciesId) ?? null
    : null;
  const activePetSpecies = activeOwnedPet ? PET_BY_ID[activeOwnedPet.speciesId] ?? null : null;
  const petOwnerBonus = getPetOwnerPassiveBonuses(activePetSpecies, activeOwnedPet);

  const baseHp = 130 + (profile.level - 1) * 34 + profile.attributes.tanah * 18 + gearHp;
  const maxHp = Math.round(
    baseHp *
      (1 + ((bloodline?.bonusHpPercent ?? 0) + gearPassives.maxHpPct + (petOwnerBonus?.maxHpPct ?? 0)) / 100) *
      (1 + reinc.hpPct / 100)
  );

  const baseCp = 95 + (profile.level - 1) * 20 + profile.attributes.air * 16 + gearCp;
  const maxCp = Math.round(
    baseCp *
      (1 + (gearPassives.maxCpPct + (petOwnerBonus?.maxCpPct ?? 0)) / 100) *
      (1 + reinc.cpPct / 100)
  );

  const baseAttack = 18 + (profile.level - 1) * 5.2 + profile.attributes.api * 3.8 + gearDmg;
  const attack = Math.round(
    baseAttack *
      (1 +
        ((bloodline?.bonusDamagePercent ?? 0) +
          talentDamagePct +
          gearPassives.damagePct +
          (petOwnerBonus?.atkPct ?? 0)) /
          100) *
      (1 + reinc.atkPct / 100)
  );

  const baseDef = 6 + (profile.level - 1) * 2.1 + profile.attributes.tanah * 1.9;
  const defense = Math.round(
    baseDef *
      (1 + (talentDefensePct + gearPassives.defensePct + (petOwnerBonus?.defPct ?? 0)) / 100) *
      (1 + reinc.defPct / 100)
  );

  const speed = Math.round(
    12 +
      (profile.level - 1) * 1.1 +
      profile.attributes.angin * 1.4 +
      gearSpeed +
      (petOwnerBonus?.speedFlat ?? 0)
  );

  const critChance = Math.min(
    85,
    Math.round(
      7 +
        profile.attributes.petir * 1.5 +
        gearCrit +
        gearPassives.critPct +
        (petOwnerBonus?.critPct ?? 0) +
        (bloodline?.bonusCritPercent ?? 0) +
        reinc.critPct
    )
  );

  const dodgeChance = Math.min(
    60,
    Math.round(
      5 +
        profile.attributes.angin * 1.1 +
        gearDodge +
        gearPassives.dodgePct +
        (petOwnerBonus?.dodgePct ?? 0) +
        (bloodline?.bonusDodgePercent ?? 0)
    )
  );

  const hpRegenPerTurn = Math.round((maxHp * talentHpRegenPct) / 100);
  const cpRegenPerTurn = Math.round(
    (maxCp * (3 + profile.attributes.air * 0.25 + talentCpRegenPct)) / 100
  );

  return {
    maxHp,
    maxCp,
    attack,
    defense,
    speed,
    critChance,
    dodgeChance,
    hpRegenPerTurn,
    cpRegenPerTurn,
  };
}

export function resolvePlayerOutfitColors(profile: NinjaProfile): {
  primary: string;
  accent: string;
  auraColor?: string;
  armorStyleOverride?: AppearanceConfig['armorStyle'];
} {
  const body = resolveEquipmentById(profile, profile.equipped.badan);
  const isStarterTunic = profile.equipped.badan === 'b_tunik_pemula';
  const primary = isStarterTunic
    ? profile.appearance.outfitPrimaryColor ?? body?.visualPrimaryColor ?? '#2C3545'
    : body?.visualPrimaryColor ?? profile.appearance.outfitPrimaryColor ?? '#2C3545';
  const accent = isStarterTunic
    ? profile.appearance.outfitAccentColor ?? body?.visualAccentColor ?? '#C82318'
    : body?.visualAccentColor ?? profile.appearance.outfitAccentColor ?? '#C82318';
  return {
    primary,
    accent,
    auraColor: body?.customAuraColor,
    armorStyleOverride: isStarterTunic ? profile.appearance.armorStyle : body?.customArmorStyle,
  };
}

export function resolvePlayerEquipmentVisuals(
  profile: NinjaProfile,
  tierOverrides?: GearTierOverrideMap
) {
  // Simplified 2-slot Ninja Saga visuals: Baju (badan) & Senjata (senjata) only.
  // Legacy headgear, vambrace, greaves, back capes, and 10-slot modular overlays are
  // intentionally omitted so the 18 Ninja Saga PNG costumes animate cleanly without clipping.
  const body = resolveEquipmentById(profile, profile.equipped.badan);
  const weapon = resolveEquipmentById(profile, profile.equipped.senjata);
  const outfit = resolvePlayerOutfitColors(profile);
  const gearProfile = buildPlayerGearVisualProfile(profile, tierOverrides);

  const resolvedArmorStyle = outfit.armorStyleOverride ?? profile.appearance.armorStyle;
  const resolvedOutfitPrimary = outfit.primary;
  const resolvedOutfitAccent = outfit.accent;

  const appearance: AppearanceConfig = {
    ...profile.appearance,
    headgear: 'tidak_ada',
    armorStyle: resolvedArmorStyle,
  };

  const bodyTierAura = body
    ? getEquipmentEnhanceVisualTier(getEquipmentPlusLevel(profile, body.id)).auraColor
    : undefined;
  const weaponTierAura = weapon
    ? getEquipmentEnhanceVisualTier(getEquipmentPlusLevel(profile, weapon.id)).auraColor
    : undefined;

  const resolvedBodyAura = outfit.auraColor ?? bodyTierAura;
  const resolvedWeaponPrimary = weapon?.visualPrimaryColor;
  const resolvedWeaponAccent = weapon?.visualAccentColor;
  const resolvedWeaponAura = weapon?.customAuraColor ?? weaponTierAura;

  return {
    appearance,
    headgearStyleOverride: 'tidak_ada' as const,
    headgearPrimaryColor: undefined,
    headgearAccentColor: undefined,
    headgearAuraColor: undefined,
    headgearTier: undefined,
    outfitPrimary: resolvedOutfitPrimary,
    outfitAccent: resolvedOutfitAccent,
    outfitAuraColor: resolvedBodyAura,
    bodyTier: tierOverrides?.badan ?? gearProfile.bodyTier,
    armorStyleOverride: resolvedArmorStyle,
    vambraceStyle: 'balut_kain' as const,
    vambracePrimaryColor: undefined,
    vambraceAccentColor: undefined,
    vambraceAuraColor: undefined,
    vambraceTier: undefined,
    greavesStyle: 'sandal_shinobi' as const,
    greavesPrimaryColor: undefined,
    greavesAccentColor: undefined,
    greavesAuraColor: undefined,
    greavesTier: undefined,
    weaponStyle: weapon?.visualWeapon ?? 'kunai',
    weaponPrimaryColor: resolvedWeaponPrimary,
    weaponAccentColor: resolvedWeaponAccent,
    weaponAuraColor: resolvedWeaponAura,
    weaponTier: tierOverrides?.senjata ?? gearProfile.weaponTier,
    backStyle: 'tidak_ada' as const,
    backPrimaryColor: undefined,
    backAccentColor: undefined,
    backAuraColor: undefined,
    modularVisuals: undefined,
    gearProfile,
    head: undefined,
    body,
    vambrace: undefined,
    greaves: undefined,
    weapon,
  };
}

export function buildPlayerBattleUnit(profile: NinjaProfile): BattleUnit {
  const stats = computeNinjaStats(profile);
  const vis = resolvePlayerEquipmentVisuals(profile);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const gearPassives = getEquippedGearPassiveBonuses(profile);

  return {
    uid: 'player',
    name: profile.name,
    side: 'pemain',
    kind: 'player',
    level: profile.level,
    element: profile.primaryElement,
    maxHp: stats.maxHp,
    hp: stats.maxHp,
    maxCp: stats.maxCp,
    cp: stats.maxCp,
    attack: stats.attack,
    defense: stats.defense,
    speed: stats.speed,
    critChance: stats.critChance,
    dodgeChance: stats.dodgeChance,
    hpRegenPerTurn: stats.hpRegenPerTurn,
    cpRegenPerTurn: stats.cpRegenPerTurn,
    jutsuIds: [...profile.equippedJutsuIds],
    cooldowns: {},
    statuses: [],
    animState: 'idle',
    appearance: vis.appearance,
    headgearStyleOverride: vis.headgearStyleOverride,
    headgearPrimaryColor: vis.headgearPrimaryColor,
    headgearAccentColor: vis.headgearAccentColor,
    headgearAuraColor: vis.headgearAuraColor,
    headgearTier: vis.headgearTier,
    outfitPrimary: vis.outfitPrimary,
    outfitAccent: vis.outfitAccent,
    outfitAuraColor: vis.outfitAuraColor,
    bodyTier: vis.bodyTier,
    armorStyleOverride: vis.armorStyleOverride,
    vambraceStyle: vis.vambraceStyle,
    vambracePrimaryColor: vis.vambracePrimaryColor,
    vambraceAccentColor: vis.vambraceAccentColor,
    vambraceAuraColor: vis.vambraceAuraColor,
    vambraceTier: vis.vambraceTier,
    greavesStyle: vis.greavesStyle,
    greavesPrimaryColor: vis.greavesPrimaryColor,
    greavesAccentColor: vis.greavesAccentColor,
    greavesAuraColor: vis.greavesAuraColor,
    greavesTier: vis.greavesTier,
    weaponStyle: vis.weaponStyle,
    weaponPrimaryColor: vis.weaponPrimaryColor,
    weaponAccentColor: vis.weaponAccentColor,
    weaponAuraColor: vis.weaponAuraColor,
    weaponTier: vis.weaponTier,
    backStyle: vis.backStyle,
    backPrimaryColor: vis.backPrimaryColor,
    backAccentColor: vis.backAccentColor,
    backAuraColor: vis.backAuraColor,
    modularVisuals: vis.modularVisuals,
    bloodlineColor: bloodline?.color,
    reincarnationCount: profile.reincarnation?.count ?? 0,
    bonusMonsterDamagePct: gearPassives.monsterDamagePct,
  };
}

export function buildNpcBattleUnit(npcId: string, playerLevel: number): BattleUnit | null {
  const npc = NPC_BY_ID[npcId];
  if (!npc) return null;
  const lv = Math.max(npc.minLevel, playerLevel);
  const maxHp = Math.round(115 + (lv - 1) * 32 + (npc.role === 'Pelindung' ? lv * 10 : 0));
  const maxCp = Math.round(100 + (lv - 1) * 20);
  const attack = Math.round(20 + (lv - 1) * 5.8 + (npc.role === 'Penyerang' ? lv * 1.4 : 0));
  const defense = Math.round(8 + (lv - 1) * 2.2 + (npc.role === 'Pelindung' ? lv * 1.2 : 0));
  const speed = Math.round(13 + (lv - 1) * 1.2 + (npc.role === 'Cepat' ? 7 : 0));

  return {
    uid: `npc_${npc.id}`,
    name: npc.name,
    side: 'pemain',
    kind: 'npc',
    level: lv,
    element: npc.element,
    maxHp,
    hp: maxHp,
    maxCp,
    cp: maxCp,
    attack,
    defense,
    speed,
    critChance: npc.role === 'Pelumpuh' ? 16 : 10,
    dodgeChance: npc.role === 'Cepat' ? 14 : 8,
    hpRegenPerTurn: 0,
    cpRegenPerTurn: Math.round(maxCp * 0.06),
    jutsuIds: [...npc.jutsuIds],
    cooldowns: {},
    statuses: [],
    animState: 'idle',
    appearance: npc.appearance,
    weaponStyle: npc.weaponStyle,
    outfitPrimary: npc.outfitPrimary,
    outfitAccent: npc.outfitAccent,
    backStyle: npc.backStyle,
  };
}

export function buildPetBattleUnit(ownedPet: OwnedPet): BattleUnit | null {
  const species = PET_BY_ID[ownedPet.speciesId];
  if (!species) return null;
  const eff = getPetEffectiveStats(species, ownedPet);
  const baseName = ownedPet.nickname || (ownedPet.evolved ? species.evolvedName : species.name);
  const displayName = eff.enhanceLevel > 0 ? `${baseName} +${eff.enhanceLevel}` : baseName;

  return {
    uid: `pet_${ownedPet.speciesId}`,
    name: displayName,
    side: 'pemain',
    kind: 'pet',
    level: ownedPet.level,
    element: species.element,
    maxHp: eff.maxHp,
    hp: eff.maxHp,
    maxCp: 100,
    cp: 100,
    attack: eff.attack,
    defense: eff.defense,
    speed: eff.speed,
    critChance: eff.critChance,
    dodgeChance: eff.dodgeChance,
    hpRegenPerTurn: 0,
    cpRegenPerTurn: 10,
    jutsuIds: [],
    petSpeciesId: ownedPet.speciesId,
    petEvolved: ownedPet.evolved,
    petLevel: ownedPet.level,
    petEnhanceLevel: eff.enhanceLevel,
    cooldowns: {},
    statuses: [],
    animState: 'idle',
  };
}

export function buildEnemyBattleUnit(template: EnemyTemplate, index: number): BattleUnit {
  const rigSpecies =
    template.monsterRigSpecies ??
    inferMonsterRigSpeciesFromVisual(template.visualType, template.isBoss);
  const bodyParts = rigSpecies ? createMonsterBodyParts(rigSpecies, template.maxHp) : undefined;

  return {
    uid: `enemy_${template.id}_${index}`,
    name: template.name,
    side: 'musuh',
    kind: template.isBoss ? 'boss' : 'enemy',
    level: template.level,
    element: template.element,
    maxHp: template.maxHp,
    hp: template.maxHp,
    maxCp: template.maxCp,
    cp: template.maxCp,
    attack: template.attack,
    defense: template.defense,
    speed: template.speed,
    critChance: template.critChance,
    dodgeChance: template.dodgeChance,
    hpRegenPerTurn: 0,
    cpRegenPerTurn: Math.round(template.maxCp * 0.06),
    jutsuIds: [...template.jutsuIds],
    cooldowns: {},
    statuses: [],
    animState: 'idle',
    enemyVisualType: template.visualType,
    spriteId: template.spriteId,
    spriteScale: template.spriteScale,
    hdPortraitUrl: template.hdPortraitUrl,
    monsterRigSpecies: rigSpecies,
    monsterSize: template.monsterSize ?? (template.isBoss ? 'large' : rigSpecies ? 'small' : undefined),
    breakablePartLabel: template.breakablePartLabel ?? bodyParts?.[0]?.name,
    bodyParts,
    focusedPartSlot: bodyParts?.[0]?.slot,
    monsterPhase: 'normal',
    recentBreakSlot: null,
    starRank: template.starRank ?? 1,
    variantTier: template.variantTier ?? 'standar',
    activeTelegraph: null,
    appearance: template.appearance ?? {
      gender: 'pria',
      hairStyle: (index * 3 + 2) % 10,
      hairColor: index % 2 === 0 ? '#1F2937' : '#3B1D2A',
      skinColor: '#EBC2A1',
      headbandColor: '#991B1B',
      faceStyle: (index * 2 + 3) % 8,
      faceAccessory: index % 2 === 0 ? 'masker' : 'luka_pipi',
      headbandStyle: index % 3 === 0 ? 'miring' : 'dahi',
    },
    weaponStyle: template.weaponStyle ?? 'katana',
    outfitPrimary: template.outfitPrimary ?? '#252329',
    outfitAccent: template.outfitAccent ?? '#B81D24',
    backStyle: 'tidak_ada',
  };
}

export function applyXpAndRewards(
  profile: NinjaProfile,
  gains: {
    xp: number;
    petXp?: number;
    gold: number;
    tp: number;
    trophies?: number;
    arenaPoints?: number;
    jiwaChakra?: number;
    scrolls?: number;
    skipReincarnationBonus?: boolean;
    materials?: { materialId: string; count: number }[];
    consumables?: { consumableId: string; count: number }[];
  }
): {
  updated: NinjaProfile;
  levelsGained: number;
  petLevelsGained: number;
  petEvolvedNow: boolean;
  effectiveXp: number;
  effectivePetXp: number;
  effectiveGold: number;
} {
  const reinc = getReincarnationBonuses(profile);
  const mult = gains.skipReincarnationBonus ? 1 : 1 + reinc.xpGoldPct / 100;
  const effectiveXp = Math.round(gains.xp * mult);
  const effectivePetXp = gains.petXp ? Math.round(gains.petXp * mult) : 0;
  const effectiveGold = Math.round(gains.gold * mult);

  let level = profile.level;
  let xp = profile.xp + effectiveXp;
  let freeAttr = profile.freeAttributePoints;
  let levelsGained = 0;

  // Unlimited character level progression (safe guard up to 500 level-ups per reward tick)
  while (xp >= xpForNextLevel(level) && levelsGained < 500) {
    xp -= xpForNextLevel(level);
    level += 1;
    freeAttr += 3;
    levelsGained += 1;
  }

  let petLevelsGained = 0;
  let petEvolvedNow = false;
  const ownedPets = profile.ownedPets.map((pet) => {
    if (pet.speciesId !== profile.activePetSpeciesId || !effectivePetXp) return pet;
    let pLevel = pet.level;
    let pXp = pet.xp + effectivePetXp;
    let evolved = pet.evolved;
    let pGained = 0;
    // Unlimited Pet level progression
    while (pXp >= petXpForNextLevel(pLevel) && pGained < 500) {
      pXp -= petXpForNextLevel(pLevel);
      pLevel += 1;
      petLevelsGained += 1;
      pGained += 1;
      if (pLevel >= 10 && !evolved) {
        evolved = true;
        petEvolvedNow = true;
      }
    }
    return { ...pet, level: pLevel, xp: pXp, evolved };
  });

  const materials = { ...profile.materials };
  for (const drop of gains.materials ?? []) {
    materials[drop.materialId] = (materials[drop.materialId] ?? 0) + drop.count;
  }

  const consumables = { ...profile.consumables };
  for (const drop of gains.consumables ?? []) {
    consumables[drop.consumableId] = (consumables[drop.consumableId] ?? 0) + drop.count;
  }

  const arenaPoints = profile.arenaPoints + (gains.arenaPoints ?? 0);
  let rank: NinjaRank = profile.rank;
  if (rank === 'Jounin' && arenaPoints >= 500) {
    rank = 'Kage';
  }

  const currentReinc = normalizeReincarnationState(profile.reincarnation);
  const jiwaGain = Math.max(0, Math.floor(gains.jiwaChakra ?? 0));
  const nextReinc =
    jiwaGain > 0
      ? {
          ...currentReinc,
          jiwaChakra: currentReinc.jiwaChakra + jiwaGain,
          totalJiwaChakraEarned: currentReinc.totalJiwaChakraEarned + jiwaGain,
        }
      : currentReinc;

  const updated: NinjaProfile = {
    ...profile,
    updatedAt: Date.now(),
    level,
    xp,
    rank,
    freeAttributePoints: freeAttr,
    gold: profile.gold + effectiveGold,
    tp: profile.tp + gains.tp,
    secretScrolls: (profile.secretScrolls ?? 0) + Math.max(0, Math.floor(gains.scrolls ?? 0)),
    arenaTrophies: profile.arenaTrophies + (gains.trophies ?? 0),
    arenaPoints,
    ownedPets,
    consumables,
    materials,
    reincarnation: nextReinc,
  };

  return {
    updated,
    levelsGained,
    petLevelsGained,
    petEvolvedNow,
    effectiveXp,
    effectivePetXp,
    effectiveGold,
  };
}

// ==========================================
// MESIN IDLE OFFLINE & REAL-TIME (UNLIMITED DOJO)
// ==========================================
export interface IdlePreviewResult {
  elapsedSeconds: number;
  cappedSeconds: number;
  maxCapHours: number;
  speedMultiplier: number;
  petBonusPct: number;
  npcBonusPct: number;
  dojoBonusPct: number;
  reincarnationBonusPct: number;
  xpPerMin: number;
  goldPerMin: number;
  tpPerMin: number;
  petXpPerMin: number;
  pendingXp: number;
  pendingGold: number;
  pendingTp: number;
  pendingPetXp: number;
  pendingMaterial: { materialId: string; count: number } | null;
}

export function getDojoUpgradeCost(currentLevel: number): number {
  const lv = Math.max(1, Math.floor(currentLevel));
  if (lv <= 10) {
    return Math.round(350 * Math.pow(1.65, lv - 1));
  }
  const lv10Base = Math.round(350 * Math.pow(1.65, 9));
  return Math.round(lv10Base * Math.pow(1.36, Math.min(lv - 10, 40)) * (1 + Math.max(0, lv - 50) * 0.35));
}

export function calculateIdlePreview(profile: NinjaProfile, nowMs: number = Date.now()): IdlePreviewResult {
  const zone = IDLE_ZONE_BY_ID[profile.idleState.activeZoneId] ?? IDLE_ZONE_BY_ID.idle_boneka;
  const dojoLv = Math.max(1, Math.floor(profile.idleState.dojoLevel));
  const reinc = getReincarnationBonuses(profile);

  // Unlimited capacity: starts at 4h, +1h per 2 Dojo levels + Reincarnation Tree offline hours
  const maxCapHours = 4 + Math.floor((dojoLv - 1) * 0.85) + reinc.idleExtraHours;
  const maxCapSeconds = maxCapHours * 3600;

  const elapsedSeconds = Math.max(0, Math.floor((nowMs - profile.idleState.lastClaimAt) / 1000));
  const cappedSeconds = Math.min(elapsedSeconds, maxCapSeconds);

  const dojoBonusPct = (dojoLv - 1) * 18; // +18% per Dojo level (unlimited!)
  const activePetSpecies = profile.activePetSpeciesId ? PET_BY_ID[profile.activePetSpeciesId] : null;
  const activeOwnedPet = profile.activePetSpeciesId
    ? profile.ownedPets.find((p) => p.speciesId === profile.activePetSpeciesId) ?? null
    : null;
  const petBonusPct = activePetSpecies
    ? getPetEffectiveStats(activePetSpecies, activeOwnedPet).idleBonusPercent
    : 0;

  let npcBonusPct = 0;
  for (const npcId of profile.hiredNpcIds) {
    const npc = NPC_BY_ID[npcId];
    if (npc) npcBonusPct += Math.round(npc.idleBonusPercent * 0.5);
  }
  npcBonusPct = Math.min(80, npcBonusPct);

  const reincarnationBonusPct = reinc.idleSpeedPct;
  const speedMultiplier =
    1 + (dojoBonusPct + petBonusPct + npcBonusPct + reincarnationBonusPct) / 100;
  const xpGoldMult = 1 + reinc.xpGoldPct / 100;

  const xpPerMin = Math.round(zone.xpPerMin * speedMultiplier * xpGoldMult);
  const goldPerMin = Math.round(zone.goldPerMin * speedMultiplier * xpGoldMult);
  const tpPerMin = Math.round(zone.tpPerMin * speedMultiplier);
  const petXpPerMin = Math.round(zone.petXpPerMin * speedMultiplier * xpGoldMult);

  const minutes = cappedSeconds / 60;
  const pendingXp = Math.floor(minutes * xpPerMin);
  const pendingGold = Math.floor(minutes * goldPerMin);
  const pendingTp = Math.floor(minutes * tpPerMin);
  const pendingPetXp = profile.activePetSpeciesId ? Math.floor(minutes * petXpPerMin) : 0;

  let pendingMaterial: { materialId: string; count: number } | null = null;
  if (zone.bonusMaterialId && zone.materialDropMinutes && minutes >= zone.materialDropMinutes) {
    const count = Math.floor(minutes / zone.materialDropMinutes);
    if (count > 0) {
      pendingMaterial = { materialId: zone.bonusMaterialId, count };
    }
  }

  return {
    elapsedSeconds,
    cappedSeconds,
    maxCapHours,
    speedMultiplier,
    petBonusPct,
    npcBonusPct,
    dojoBonusPct,
    reincarnationBonusPct,
    xpPerMin,
    goldPerMin,
    tpPerMin,
    petXpPerMin,
    pendingXp,
    pendingGold,
    pendingTp,
    pendingPetXp,
    pendingMaterial,
  };
}

export function formatDurationId(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}j ${mins}m ${secs}d`;
  if (mins > 0) return `${mins}m ${secs}d`;
  return `${secs}d`;
}

// ==========================================
// PENYIMPANAN LOCALSTORAGE (3 SLOT OFFLINE)
// ==========================================
export type SaveSlotsRecord = Record<number, NinjaProfile | null>;

const LEGACY_HENGE_TO_GENJUTSU: Record<string, string> = {
  tai_penyamaran_rubah: 'gen_tatapan_pusing',
  tai_transformasi_sumo: 'gen_kawanan_gagak',
  tai_ilusi_pesona: 'gen_belenggu_cermin',
};

function migrateJutsuIdList(ids: string[] | undefined): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const rawId of ids) {
    const mapped = LEGACY_HENGE_TO_GENJUTSU[rawId] ?? rawId;
    if (!seen.has(mapped)) {
      seen.add(mapped);
      out.push(mapped);
    }
  }
  return out;
}

const LEGACY_BODY_ID_MAP: Record<string, string> = {
  c_seragam_genin: 'b_tunik_pemula',
  c_rompi_chunin: 'b_rompi_chunin',
  c_jubah_anbu: 'b_jubah_anbu',
  c_jubah_kage: 'b_jubah_kage',
  c_small_zirah_sisik: 'b_set_sisik',
  c_boss_zirah_kitsune: 'b_set_tamamitsune',
  c_boss_zirah_shogun: 'b_set_naga',
};

function hydrateProfile(p: NinjaProfile | null | undefined): NinjaProfile | null {
  if (!p || !p.name) return null;

  const customEquipments = Array.isArray(p.customEquipments)
    ? p.customEquipments.map((ceq) => {
        const legacySlot = ceq.slot as string;
        if (legacySlot === 'kostum') return { ...ceq, slot: 'badan' as const };
        if (legacySlot === 'punggung') return { ...ceq, slot: 'greaves' as const, visualGreaves: 'sepatu_kage' as const };
        if (legacySlot === 'cincin') return { ...ceq, slot: 'vambrace' as const, visualVambrace: 'bracer_kage' as const };
        return ceq;
      })
    : [];
  const customIdSet = new Set(customEquipments.map((c) => c.id));

  const starterIds = [
    'h_ikat_pemula',
    'b_tunik_pemula',
    'v_balut_pemula',
    'g_sandal_pemula',
    'w_kunai_besi',
  ];
  const rawOwned = Array.isArray(p.ownedEquipmentIds) ? p.ownedEquipmentIds : [];
  const migratedOwned = new Set<string>(starterIds);
  for (const id of rawOwned) {
    const mapped = LEGACY_BODY_ID_MAP[id] ?? id;
    if (EQUIPMENT_BY_ID[mapped] || customIdSet.has(mapped)) {
      migratedOwned.add(mapped);
    }
  }

  const rawEq = (p.equipped ?? {}) as Record<string, string | undefined>;
  const validOrDefault = (candidate: string | undefined, slot: 'kepala' | 'badan' | 'vambrace' | 'greaves' | 'senjata', fallback: string) => {
    if (!candidate) return fallback;
    const mapped = LEGACY_BODY_ID_MAP[candidate] ?? candidate;
    const def = EQUIPMENT_BY_ID[mapped] ?? customEquipments.find((c) => c.id === mapped);
    if (def && def.slot === slot) {
      migratedOwned.add(mapped);
      return mapped;
    }
    return fallback;
  };

  return {
    ...p,
    learnedJutsuIds: migrateJutsuIdList(p.learnedJutsuIds),
    equippedJutsuIds: migrateJutsuIdList(p.equippedJutsuIds),
    ownedEquipmentIds: Array.from(migratedOwned),
    equipped: {
      kepala: validOrDefault(rawEq.kepala, 'kepala', 'h_ikat_pemula'),
      badan: validOrDefault(rawEq.badan ?? rawEq.kostum, 'badan', 'b_tunik_pemula'),
      vambrace: validOrDefault(rawEq.vambrace, 'vambrace', 'v_balut_pemula'),
      greaves: validOrDefault(rawEq.greaves, 'greaves', 'g_sandal_pemula'),
      senjata: validOrDefault(rawEq.senjata, 'senjata', 'w_kunai_besi'),
    },
    ownedPets: Array.isArray(p.ownedPets)
      ? p.ownedPets.map((pet) => ({
          ...pet,
          enhanceLevel: Math.max(0, Math.floor(pet.enhanceLevel ?? 0)),
        }))
      : [],
    secretScrolls: p.secretScrolls ?? 1,
    dailyState: normalizeDailyState(p.dailyState),
    reincarnation: normalizeReincarnationState(p.reincarnation),
    equipmentEnhancements: p.equipmentEnhancements ?? {},
    towerBestFloor: Math.max(0, Math.floor(p.towerBestFloor ?? 0)),
    towerCurrentFloor: Math.max(1, Math.floor(p.towerCurrentFloor ?? 1)),
    towerHighestMilestoneFloor: Math.max(0, Math.floor(p.towerHighestMilestoneFloor ?? 0)),
    bossAscensionTiers: p.bossAscensionTiers ?? {},
    storyProgress: normalizeStoryProgress(p.storyProgress),
    huntingProgress: normalizeHuntingProgress(p),
    customEquipments,
  };
}

export function loadAllSaveSlots(): SaveSlotsRecord {
  const empty: SaveSlotsRecord = { 0: null, 1: null, 2: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<SaveSlotsRecord>;
    return {
      0: hydrateProfile(parsed[0]),
      1: hydrateProfile(parsed[1]),
      2: hydrateProfile(parsed[2]),
    };
  } catch {
    return empty;
  }
}

export function saveProfileToSlot(profile: NinjaProfile): SaveSlotsRecord {
  const slots = loadAllSaveSlots();
  slots[profile.slotId] = { ...profile, updatedAt: Date.now() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  } catch {
    // ignore quota errors
  }
  return slots;
}

export function deleteSaveSlot(slotId: number): SaveSlotsRecord {
  const slots = loadAllSaveSlots();
  slots[slotId] = null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  } catch {
    // ignore
  }
  return slots;
}

export function exportAllSavesJson(): string {
  const slots = loadAllSaveSlots();
  return JSON.stringify({ version: 1, exportedAt: Date.now(), slots }, null, 2);
}

export function importAllSavesJson(jsonText: string): { ok: boolean; slots?: SaveSlotsRecord; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    const candidate = parsed?.slots ?? parsed;
    if (typeof candidate !== 'object' || candidate === null) {
      return { ok: false, error: 'Format file cadangan tidak valid.' };
    }
    const nextSlots: SaveSlotsRecord = {
      0: hydrateProfile(candidate[0]),
      1: hydrateProfile(candidate[1]),
      2: hydrateProfile(candidate[2]),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSlots));
    return { ok: true, slots: nextSlots };
  } catch {
    return { ok: false, error: 'Gagal membaca file JSON cadangan.' };
  }
}
