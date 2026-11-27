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
    ownedEquipmentIds: ['w_kunai_besi', 'c_seragam_genin', 'b_kosong'],
    equipped: {
      senjata: 'w_kunai_besi',
      kostum: 'c_seragam_genin',
      punggung: 'b_kosong',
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
  };
}

export function computeNinjaStats(profile: NinjaProfile): ComputedStats {
  const weapon = EQUIPMENT_BY_ID[profile.equipped.senjata];
  const costume = EQUIPMENT_BY_ID[profile.equipped.kostum];
  const back = EQUIPMENT_BY_ID[profile.equipped.punggung];
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;

  const gearDmg = (weapon?.bonusDamage ?? 0) + (costume?.bonusDamage ?? 0) + (back?.bonusDamage ?? 0);
  const gearHp = (weapon?.bonusMaxHp ?? 0) + (costume?.bonusMaxHp ?? 0) + (back?.bonusMaxHp ?? 0);
  const gearCp = (weapon?.bonusMaxCp ?? 0) + (costume?.bonusMaxCp ?? 0) + (back?.bonusMaxCp ?? 0);
  const gearCrit = (weapon?.bonusCrit ?? 0) + (costume?.bonusCrit ?? 0) + (back?.bonusCrit ?? 0);
  const gearDodge = (weapon?.bonusDodge ?? 0) + (costume?.bonusDodge ?? 0) + (back?.bonusDodge ?? 0);
  const gearSpeed = (weapon?.bonusSpeed ?? 0) + (costume?.bonusSpeed ?? 0) + (back?.bonusSpeed ?? 0);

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

  const baseHp = 130 + (profile.level - 1) * 34 + profile.attributes.tanah * 18 + gearHp;
  const maxHp = Math.round(baseHp * (1 + (bloodline?.bonusHpPercent ?? 0) / 100));

  const maxCp = 95 + (profile.level - 1) * 20 + profile.attributes.air * 16 + gearCp;

  const baseAttack = 18 + (profile.level - 1) * 5.2 + profile.attributes.api * 3.8 + gearDmg;
  const attack = Math.round(
    baseAttack * (1 + ((bloodline?.bonusDamagePercent ?? 0) + talentDamagePct) / 100)
  );

  const baseDef = 6 + (profile.level - 1) * 2.1 + profile.attributes.tanah * 1.9;
  const defense = Math.round(baseDef * (1 + talentDefensePct / 100));

  const speed = Math.round(12 + (profile.level - 1) * 1.1 + profile.attributes.angin * 1.4 + gearSpeed);

  const critChance = Math.min(
    65,
    Math.round(7 + profile.attributes.petir * 1.5 + gearCrit + (bloodline?.bonusCritPercent ?? 0))
  );

  const dodgeChance = Math.min(
    45,
    Math.round(5 + profile.attributes.angin * 1.1 + gearDodge + (bloodline?.bonusDodgePercent ?? 0))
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
} {
  const costume = EQUIPMENT_BY_ID[profile.equipped.kostum];
  const isStarterTunic = profile.equipped.kostum === 'c_seragam_genin';
  const primary = isStarterTunic
    ? profile.appearance.outfitPrimaryColor ?? costume?.visualPrimaryColor ?? '#2C3545'
    : costume?.visualPrimaryColor ?? profile.appearance.outfitPrimaryColor ?? '#2C3545';
  const accent = isStarterTunic
    ? profile.appearance.outfitAccentColor ?? costume?.visualAccentColor ?? '#C82318'
    : costume?.visualAccentColor ?? profile.appearance.outfitAccentColor ?? '#C82318';
  return { primary, accent };
}

export function buildPlayerBattleUnit(profile: NinjaProfile): BattleUnit {
  const stats = computeNinjaStats(profile);
  const weapon = EQUIPMENT_BY_ID[profile.equipped.senjata];
  const back = EQUIPMENT_BY_ID[profile.equipped.punggung];
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const outfitColors = resolvePlayerOutfitColors(profile);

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
    appearance: profile.appearance,
    weaponStyle: weapon?.visualWeapon ?? 'kunai',
    outfitPrimary: outfitColors.primary,
    outfitAccent: outfitColors.accent,
    backStyle: back?.visualBack ?? 'tidak_ada',
    bloodlineColor: bloodline?.color,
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
  const evoMult = ownedPet.evolved ? 1.25 : 1.0;
  const maxHp = Math.round((species.baseHp + (ownedPet.level - 1) * 24) * evoMult);
  const attack = Math.round((species.baseAttack + (ownedPet.level - 1) * 5.2) * evoMult);
  const speed = Math.round(species.baseSpeed + (ownedPet.level - 1) * 1.1);

  return {
    uid: `pet_${ownedPet.speciesId}`,
    name: ownedPet.nickname || (ownedPet.evolved ? species.evolvedName : species.name),
    side: 'pemain',
    kind: 'pet',
    level: ownedPet.level,
    element: species.element,
    maxHp,
    hp: maxHp,
    maxCp: 100,
    cp: 100,
    attack,
    defense: Math.round(8 + ownedPet.level * 1.6),
    speed,
    critChance: 10 + Math.floor(ownedPet.level / 2),
    dodgeChance: 10,
    hpRegenPerTurn: 0,
    cpRegenPerTurn: 10,
    jutsuIds: [],
    petSpeciesId: ownedPet.speciesId,
    petEvolved: ownedPet.evolved,
    petLevel: ownedPet.level,
    cooldowns: {},
    statuses: [],
    animState: 'idle',
  };
}

export function buildEnemyBattleUnit(template: EnemyTemplate, index: number): BattleUnit {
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
    materials?: { materialId: string; count: number }[];
  }
): {
  updated: NinjaProfile;
  levelsGained: number;
  petLevelsGained: number;
  petEvolvedNow: boolean;
} {
  let level = profile.level;
  let xp = profile.xp + gains.xp;
  let freeAttr = profile.freeAttributePoints;
  let levelsGained = 0;

  while (xp >= xpForNextLevel(level) && level < 50) {
    xp -= xpForNextLevel(level);
    level += 1;
    freeAttr += 3;
    levelsGained += 1;
  }

  let petLevelsGained = 0;
  let petEvolvedNow = false;
  const ownedPets = profile.ownedPets.map((pet) => {
    if (pet.speciesId !== profile.activePetSpeciesId || !gains.petXp) return pet;
    let pLevel = pet.level;
    let pXp = pet.xp + gains.petXp;
    let evolved = pet.evolved;
    while (pXp >= petXpForNextLevel(pLevel) && pLevel < 30) {
      pXp -= petXpForNextLevel(pLevel);
      pLevel += 1;
      petLevelsGained += 1;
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

  const arenaPoints = profile.arenaPoints + (gains.arenaPoints ?? 0);
  let rank: NinjaRank = profile.rank;
  if (rank === 'Jounin' && arenaPoints >= 500) {
    rank = 'Kage';
  }

  const updated: NinjaProfile = {
    ...profile,
    updatedAt: Date.now(),
    level,
    xp,
    rank,
    freeAttributePoints: freeAttr,
    gold: profile.gold + gains.gold,
    tp: profile.tp + gains.tp,
    arenaTrophies: profile.arenaTrophies + (gains.trophies ?? 0),
    arenaPoints,
    ownedPets,
    materials,
  };

  return { updated, levelsGained, petLevelsGained, petEvolvedNow };
}

// ==========================================
// MESIN IDLE OFFLINE & REAL-TIME
// ==========================================
export interface IdlePreviewResult {
  elapsedSeconds: number;
  cappedSeconds: number;
  maxCapHours: number;
  speedMultiplier: number;
  petBonusPct: number;
  npcBonusPct: number;
  dojoBonusPct: number;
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
  return Math.round(350 * Math.pow(1.65, currentLevel - 1));
}

export function calculateIdlePreview(profile: NinjaProfile, nowMs: number = Date.now()): IdlePreviewResult {
  const zone = IDLE_ZONE_BY_ID[profile.idleState.activeZoneId] ?? IDLE_ZONE_BY_ID.idle_boneka;
  const dojoLv = Math.max(1, Math.min(10, profile.idleState.dojoLevel));

  // Capacity scales from 4h at Lv1 to 12h at Lv10
  const maxCapHours = Math.min(12, 4 + Math.floor((dojoLv - 1) * 0.9));
  const maxCapSeconds = maxCapHours * 3600;

  const elapsedSeconds = Math.max(0, Math.floor((nowMs - profile.idleState.lastClaimAt) / 1000));
  const cappedSeconds = Math.min(elapsedSeconds, maxCapSeconds);

  const dojoBonusPct = (dojoLv - 1) * 18; // +18% per Dojo level
  const activePetSpecies = profile.activePetSpeciesId ? PET_BY_ID[profile.activePetSpeciesId] : null;
  const petBonusPct = activePetSpecies ? activePetSpecies.idleBonusPercent : 0;

  let npcBonusPct = 0;
  for (const npcId of profile.hiredNpcIds) {
    const npc = NPC_BY_ID[npcId];
    if (npc) npcBonusPct += Math.round(npc.idleBonusPercent * 0.5);
  }
  npcBonusPct = Math.min(60, npcBonusPct);

  const speedMultiplier = 1 + (dojoBonusPct + petBonusPct + npcBonusPct) / 100;

  const xpPerMin = Math.round(zone.xpPerMin * speedMultiplier);
  const goldPerMin = Math.round(zone.goldPerMin * speedMultiplier);
  const tpPerMin = Math.round(zone.tpPerMin * speedMultiplier);
  const petXpPerMin = Math.round(zone.petXpPerMin * speedMultiplier);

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

export function loadAllSaveSlots(): SaveSlotsRecord {
  const empty: SaveSlotsRecord = { 0: null, 1: null, 2: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<SaveSlotsRecord>;
    return {
      0: parsed[0] ?? null,
      1: parsed[1] ?? null,
      2: parsed[2] ?? null,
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
      0: candidate[0] && candidate[0].name ? candidate[0] : null,
      1: candidate[1] && candidate[1].name ? candidate[1] : null,
      2: candidate[2] && candidate[2].name ? candidate[2] : null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSlots));
    return { ok: true, slots: nextSlots };
  } catch {
    return { ok: false, error: 'Gagal membaca file JSON cadangan.' };
  }
}
