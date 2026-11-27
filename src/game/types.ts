import type { EnemySpriteId, SkillAssetId } from './assetRegistry';

export type ElementType = 'api' | 'air' | 'petir' | 'angin' | 'tanah';
export type JutsuCategory = ElementType | 'taijutsu' | 'bloodline';
export type NinjaRank = 'Genin' | 'Chunin' | 'Jounin' | 'Kage';

export type StatusEffectType =
  | 'bakar'
  | 'racun'
  | 'pingsan'
  | 'beku'
  | 'perisai'
  | 'lemah_serang'
  | 'lemah_tahan'
  | 'regenerasi'
  | 'berdarah'
  | 'tingkat_serang';

export interface ActiveStatusEffect {
  type: StatusEffectType;
  label: string;
  remainingTurns: number;
  value: number; // % or flat value depending on type
}

export interface JutsuEffectSpec {
  type: StatusEffectType;
  chance: number; // 0 to 1
  duration: number;
  value: number;
}

export interface JutsuDef {
  id: string;
  name: string;
  category: JutsuCategory;
  description: string;
  minLevel: number;
  requiredRank?: NinjaRank;
  priceGold: number;
  priceTp?: number;
  cpCost: number;
  cooldown: number;
  target: 'satu_musuh' | 'semua_musuh' | 'diri' | 'semua_sekutu';
  damageMultiplier: number; // 0 for pure buff/heal
  healPercent?: number; // % of max HP
  lifestealPercent?: number; // % of damage healed
  cpRestorePercent?: number;
  effect?: JutsuEffectSpec;
  bloodlineId?: string;
  skillAssetId?: SkillAssetId;
}

export type EquipmentSlot = 'senjata' | 'kostum' | 'punggung';
export type WeaponVisualStyle =
  | 'kunai'
  | 'katana'
  | 'belati_ganda'
  | 'kipas_raksasa'
  | 'sabit_gelap'
  | 'pedang_petir'
  | 'pedang_api'
  | 'tombak_naga';

export type BackVisualStyle =
  | 'tidak_ada'
  | 'gulungan'
  | 'pedang_punggung'
  | 'jubah_angin'
  | 'sayap_api'
  | 'cincin_petir';

export interface EquipmentDef {
  id: string;
  name: string;
  slot: EquipmentSlot;
  minLevel: number;
  priceGold: number;
  priceTrophies?: number;
  craftRecipe?: { materialId: string; count: number }[];
  source: 'toko' | 'boss' | 'arena';
  description: string;
  bonusDamage: number;
  bonusMaxHp: number;
  bonusMaxCp: number;
  bonusCrit: number; // percentage points
  bonusDodge: number; // percentage points
  bonusSpeed: number;
  visualWeapon?: WeaponVisualStyle;
  visualPrimaryColor?: string;
  visualAccentColor?: string;
  visualBack?: BackVisualStyle;
}

export interface ConsumableDef {
  id: string;
  name: string;
  description: string;
  priceGold: number;
  kind: 'heal_hp' | 'heal_cp' | 'cure_status';
  amount: number; // flat HP/CP or 100 for full cure
}

export interface MaterialDef {
  id: string;
  name: string;
  description: string;
  bossName: string;
  color: string;
}

export type FaceAccessoryType =
  | 'tidak_ada'
  | 'masker'
  | 'luka_mata'
  | 'luka_pipi'
  | 'tanda_klan'
  | 'perban_hidung';

export type HeadbandStyle = 'dahi' | 'miring' | 'leher' | 'tanpa';

export type ArenaTimeTheme = 'sunset' | 'dusk' | 'crimson';

export interface AppearanceConfig {
  gender: 'pria' | 'wanita';
  hairStyle: number; // 0..9
  hairColor: string;
  skinColor: string;
  headbandColor: string;
  faceStyle?: number; // 0..7 (8 Pilihan Wajah 3/4 Ninja Saga)
  eyeColor?: string; // Warna mata bebas (opsional; fallback ke elemen)
  faceAccessory?: FaceAccessoryType;
  headbandStyle?: HeadbandStyle;
  outfitPrimaryColor?: string;
  outfitAccentColor?: string;
}

export interface AttributePoints {
  api: number; // Damage & Attack
  air: number; // Max CP & CP Regen
  petir: number; // Crit & Accuracy
  angin: number; // Dodge & Speed
  tanah: number; // Max HP & Defense
}

export interface PetSkillDef {
  id: string;
  name: string;
  unlockLevel: number;
  description: string;
  cooldown: number;
  damageMultiplier: number;
  target: 'satu_musuh' | 'semua_musuh' | 'pemilik';
  healPercent?: number;
  effect?: JutsuEffectSpec;
}

export type PetVisualType = 'anjing' | 'rubah' | 'elang' | 'kurakura' | 'kucing';

export interface PetSpeciesDef {
  id: string;
  name: string;
  evolvedName: string;
  element: ElementType;
  visualType: PetVisualType;
  primaryColor: string;
  accentColor: string;
  priceGold: number;
  minLevel: number;
  description: string;
  baseHp: number;
  baseAttack: number;
  baseSpeed: number;
  idleBonusPercent: number;
  skills: PetSkillDef[];
}

export interface OwnedPet {
  speciesId: string;
  nickname: string;
  level: number;
  xp: number;
  evolved: boolean;
}

export interface NpcAllyDef {
  id: string;
  name: string;
  title: string;
  element: ElementType;
  role: 'Penyerang' | 'Penyembuh' | 'Pelumpuh' | 'Pelindung' | 'Cepat';
  minLevel: number;
  hireCostGold: number;
  description: string;
  appearance: AppearanceConfig;
  weaponStyle: WeaponVisualStyle;
  outfitPrimary: string;
  outfitAccent: string;
  backStyle: BackVisualStyle;
  jutsuIds: string[];
  idleBonusPercent: number;
}

export type EnemyVisualType =
  | 'shinobi'
  | 'bandit'
  | 'samurai'
  | 'ginkotsu'
  | 'kitsune_boss'
  | 'orochi_boss'
  | 'shogun_boss';

export interface EnemyTemplate {
  id: string;
  name: string;
  level: number;
  element: ElementType;
  visualType: EnemyVisualType;
  isBoss?: boolean;
  maxHp: number;
  maxCp: number;
  attack: number;
  defense: number;
  speed: number;
  critChance: number;
  dodgeChance: number;
  jutsuIds: string[];
  appearance?: AppearanceConfig;
  weaponStyle?: WeaponVisualStyle;
  outfitPrimary?: string;
  outfitAccent?: string;
  spriteId?: EnemySpriteId;
  spriteScale?: number;
}

export type BattleBackdrop = 'forest' | 'volcano' | 'arena';

export interface MissionDef {
  id: string;
  rank: 'D' | 'C' | 'B' | 'A' | 'S';
  title: string;
  minLevel: number;
  requiredRank?: NinjaRank;
  description: string;
  backdrop: BattleBackdrop;
  enemies: EnemyTemplate[];
  rewardXp: number;
  rewardGold: number;
  rewardTp: number;
  dropMaterialId?: string;
  dropChance?: number;
}

export interface BossDef {
  id: string;
  name: string;
  title: string;
  minLevel: number;
  description: string;
  backdrop: BattleBackdrop;
  enemy: EnemyTemplate;
  minions?: EnemyTemplate[];
  rewardXp: number;
  rewardGold: number;
  rewardTp: number;
  dropMaterialId: string;
  dropCountMin: number;
  dropCountMax: number;
}

export interface BloodlineDef {
  id: string;
  name: string;
  subtitle: string;
  color: string;
  unlockCostGold: number;
  unlockCostTp: number;
  passiveSummary: string;
  bonusDamagePercent: number;
  bonusDodgePercent: number;
  bonusCritPercent: number;
  bonusHpPercent: number;
  jutsuIds: string[];
}

export interface TalentDef {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCostTp: number;
  baseCostGold: number;
  perLevelBonusText: string;
  statKey: 'damagePct' | 'hpRegenPct' | 'defensePct' | 'cpRegenPct';
  perLevelValue: number;
}

export interface IdleZoneDef {
  id: string;
  name: string;
  description: string;
  minLevel: number;
  requiredRank?: NinjaRank;
  xpPerMin: number;
  goldPerMin: number;
  tpPerMin: number;
  petXpPerMin: number;
  bonusMaterialId?: string;
  materialDropMinutes?: number; // 1 drop chance every N minutes
}

export interface IdleTrainingState {
  activeZoneId: string;
  lastClaimAt: number;
  dojoLevel: number; // 1..10
  autoBattleEnabled: boolean;
  battleSpeed: 1 | 2;
}

export interface ArenaOpponentDef {
  id: string;
  name: string;
  tier: 'Perunggu' | 'Perak' | 'Emas' | 'Kage';
  minPoints: number;
  level: number;
  team1v1: EnemyTemplate[];
  team3v3: EnemyTemplate[];
  rewardPoints: number;
  rewardTrophies: number;
  rewardGold: number;
  rewardXp: number;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface NinjaProfile {
  slotId: number;
  name: string;
  createdAt: number;
  updatedAt: number;
  appearance: AppearanceConfig;
  primaryElement: ElementType;
  rank: NinjaRank;
  level: number;
  xp: number;
  gold: number;
  tp: number;
  arenaPoints: number;
  arenaTrophies: number;
  arenaWins: number;
  freeAttributePoints: number;
  attributes: AttributePoints;
  learnedJutsuIds: string[];
  equippedJutsuIds: string[];
  ownedEquipmentIds: string[];
  equipped: {
    senjata: string;
    kostum: string;
    punggung: string;
  };
  consumables: Record<string, number>;
  materials: Record<string, number>;
  hiredNpcIds: string[];
  activeNpcIds: string[]; // up to 2
  ownedPets: OwnedPet[];
  activePetSpeciesId: string | null;
  bloodlineId: string | null;
  talentLevels: Record<string, number>;
  completedMissionIds: string[];
  defeatedBossIds: string[];
  examProgress: {
    chuninStage: number; // 0 = not started, 1 = quiz done, 2 = wave done, 3 = complete
    jouninStage: number; // 0..3
  };
  idleState: IdleTrainingState;
}

export interface ComputedStats {
  maxHp: number;
  maxCp: number;
  attack: number;
  defense: number;
  speed: number;
  critChance: number;
  dodgeChance: number;
  hpRegenPerTurn: number;
  cpRegenPerTurn: number;
}

export interface BattleUnit {
  uid: string;
  name: string;
  side: 'pemain' | 'musuh';
  kind: 'player' | 'npc' | 'pet' | 'enemy' | 'boss';
  level: number;
  element: ElementType;
  maxHp: number;
  hp: number;
  maxCp: number;
  cp: number;
  attack: number;
  defense: number;
  speed: number;
  critChance: number;
  dodgeChance: number;
  hpRegenPerTurn: number;
  cpRegenPerTurn: number;
  jutsuIds: string[];
  petSpeciesId?: string;
  petEvolved?: boolean;
  petLevel?: number;
  cooldowns: Record<string, number>;
  statuses: ActiveStatusEffect[];
  animState: 'idle' | 'anticipation' | 'run' | 'attack' | 'cast' | 'hit' | 'dodge' | 'win' | 'dead';
  // Visual fields
  appearance?: AppearanceConfig;
  weaponStyle?: WeaponVisualStyle;
  outfitPrimary?: string;
  outfitAccent?: string;
  backStyle?: BackVisualStyle;
  bloodlineColor?: string;
  enemyVisualType?: EnemyVisualType;
  spriteId?: EnemySpriteId;
  spriteScale?: number;
}

export type BattleSourceKind =
  | { type: 'mission'; missionId: string }
  | { type: 'boss'; bossId: string }
  | { type: 'arena'; opponentId: string; mode: '1v1' | '3v3' }
  | { type: 'exam'; examKind: 'chunin' | 'jounin'; stage: 2 | 3 };

export interface BattleConfig {
  title: string;
  subtitle: string;
  backdrop: BattleBackdrop;
  enemies: EnemyTemplate[];
  allowParty: boolean;
  allowItems: boolean;
  canAutoRepeat: boolean;
  rewardXp: number;
  rewardGold: number;
  rewardTp: number;
  rewardTrophies?: number;
  rewardArenaPoints?: number;
  dropMaterialId?: string;
  dropChance?: number;
  dropCountMin?: number;
  dropCountMax?: number;
  source: BattleSourceKind;
}

export interface BattleResultSummary {
  won: boolean;
  xpGained: number;
  petXpGained: number;
  goldGained: number;
  tpGained: number;
  trophiesGained: number;
  arenaPointsGained: number;
  levelsGained: number;
  petLevelsGained: number;
  petEvolvedNow: boolean;
  droppedMaterials: { materialId: string; count: number }[];
  examPromotedTo?: NinjaRank;
  examStageCleared?: number;
}

export interface FloatingText {
  id: string;
  targetUid: string;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'cp' | 'status' | 'dodge';
}

export interface VfxEvent {
  id: string;
  targetUid: string;
  category: JutsuCategory | 'heal' | 'slash';
  skillAssetId?: SkillAssetId;
  fromSide?: 'pemain' | 'musuh';
}

export type VillageBuildingId =
  | 'misi'
  | 'dojo_idle'
  | 'akademi'
  | 'toko'
  | 'rekrut'
  | 'pet'
  | 'perburuan'
  | 'ujian'
  | 'arena'
  | 'bakat'
  | 'profil';
