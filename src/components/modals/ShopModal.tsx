import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Hammer,
  Layers,
  Paintbrush,
  RotateCcw,
  Shuffle,
  Skull,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLOODLINE_BY_ID,
  CONSUMABLE_CATALOG,
  EQUIPMENT_CATALOG,
  MATERIAL_BY_ID,
  MATERIAL_CATALOG,
} from '../../game/catalog';
import {
  CUSTOM_ARMOR_MODELS,
  CUSTOM_COLOR_SWATCHES,
  CUSTOM_FORGE_CATALYSTS,
  CUSTOM_GREAVES_MODELS,
  CUSTOM_HEAD_MODELS,
  CUSTOM_VAMBRACE_MODELS,
  CUSTOM_WEAPON_MODELS,
  OUTLANDERS_PASSIVE_SKILLS,
  SLOT_LABELS,
  buildCustomEquipmentDef,
  getEquippedGearPassiveBonuses,
  previewCustomEquipmentStats,
  resolveEquipmentById,
  type CustomDesignDraft,
  type CustomDesignSlot,
} from '../../game/customEquipmentSystem';
import { computeNinjaStats, resolvePlayerEquipmentVisuals } from '../../game/engine';
import { resolveHeadgearVisualRule } from '../../game/equipmentVisualRules';
import {
  getBulkEquipmentEnhanceCost,
  getEnhancedEquipmentStats,
  getEquipmentEnhanceVisualTier,
  getEquipmentPlusLevel,
} from '../../game/reincarnationSystem';
import { soundFx } from '../../game/sound';
import type { ConsumableDef, EquipmentDef, EquipmentSlot, NinjaProfile } from '../../game/types';
import type { GearTierOverrideMap } from '../../game/gearVisualizer';
import { GearVisualizerPanel } from './GearVisualizerPanel';
import { EquipmentItemIcon } from '../sprites/EquipmentItemIcon';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, ImpactButton, MotionCard, SakugaButton, useVfx } from '../vfx';

interface ShopModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

type WorkshopSection = 'beli' | 'monster' | 'atelier' | 'tempa' | 'visualizer';
type ClassicBuyTab = EquipmentSlot | 'item';

const ORDERED_SLOTS: EquipmentSlot[] = ['badan', 'senjata'];

const RANDOM_NAMES: Record<CustomDesignSlot, string[]> = {
  kepala: [
    'Topeng Rimba Bara',
    'Mahkota Tanduk Pemburu',
    'Helm Baja Kaki Biru',
    'Tudung Bayangan Malam',
    'Ikat Kepala Raja Bara',
  ],
  badan: [
    'Zirah Sisik Rimba',
    'Mantel Penjaga Rimba',
    'Haori Desa Pemburu',
    'Rompi Taktis Rimba',
    'Zirah Surya Guntur',
  ],
  vambrace: [
    'Vambrace Cakar Kaki Biru',
    'Pelindung Lengan Guntur',
    'Bracer Sisik Kadal Bara',
    'Sarung Tangan Kage',
    'Cakar Besi Pemburu',
  ],
  greaves: [
    'Greaves Langkah Surya',
    'Pelindung Kaki Raja Bara',
    'Sepatu Zirah Pemburu',
    'Bantalan Cakar Rimba',
    'Sandal Taktis Shinobi',
  ],
  senjata: [
    'Katana Cakar Kaki Biru',
    'Bilah Kilat Surya',
    'Pedang Raja Bara',
    'Sabit Bayang Rimba',
    'Tombak Petir Penjaga',
  ],
};

export const ShopModal: React.FC<ShopModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const {
    pushToast,
    hideHeadgear,
    toggleHideHeadgear,
  } = useVfx();
  const [section, setSection] = useState<WorkshopSection>('beli');
  const [buyTab, setBuyTab] = useState<ClassicBuyTab>('senjata');
  const [monsterSlotFilter, setMonsterSlotFilter] = useState<'semua' | EquipmentSlot>('semua');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [previewPose, setPreviewPose] = useState<'stand' | 'idle' | 'attack' | 'cast'>('stand');
  const [shopPreviewPose, setShopPreviewPose] = useState<'stand' | 'idle' | 'run' | 'attack' | 'cast'>('stand');
  const [previewEquipped, setPreviewEquipped] = useState<Partial<Record<EquipmentSlot, string>>>({});
  const [previewTierOverrides, setPreviewTierOverrides] = useState<GearTierOverrideMap>({});
  const [previewConsumable, setPreviewConsumable] = useState<ConsumableDef | null>(null);
  const [confirmDeleteCustomId, setConfirmDeleteCustomId] = useState<string | null>(null);

  const [draft, setDraft] = useState<CustomDesignDraft>({
    name: 'Katana Taring Pemburu',
    slot: 'senjata',
    headModel: 'tanduk_oni',
    armorModel: 'zirah_samurai',
    vambraceModel: 'cakar_wyvern',
    greavesModel: 'sepatu_cakar',
    weaponModel: 'katana',
    primaryColor: '#1E293B',
    accentColor: '#DC2626',
    auraColor: '#FACC15',
    catalystTier: 1,
    passiveSkillId: OUTLANDERS_PASSIVE_SKILLS[0].id,
  });

  const shopEquipment = EQUIPMENT_CATALOG.filter(
    (e) => e.source === 'toko' && e.slot === buyTab && e.priceGold > 0
  );
  const monsterForgeGear = EQUIPMENT_CATALOG.filter(
    (e) =>
      e.source === 'boss' &&
      (e.slot === 'badan' || e.slot === 'senjata') &&
      (monsterSlotFilter === 'semua' || e.slot === monsterSlotFilter)
  );

  // Mix-and-match 5-slot virtual preview computation (does NOT mutate real profile)
  const previewCount = Object.keys(previewEquipped).length;

  const virtualPreviewProfile: NinjaProfile = useMemo(
    () => ({
      ...profile,
      equipped: {
        kepala: previewEquipped.kepala ?? profile.equipped.kepala,
        badan: previewEquipped.badan ?? profile.equipped.badan,
        vambrace: previewEquipped.vambrace ?? profile.equipped.vambrace,
        greaves: previewEquipped.greaves ?? profile.equipped.greaves,
        senjata: previewEquipped.senjata ?? profile.equipped.senjata,
      },
    }),
    [profile, previewEquipped]
  );

  const baseStats = useMemo(() => computeNinjaStats(profile), [profile]);
  const previewStats = useMemo(
    () => computeNinjaStats(virtualPreviewProfile),
    [virtualPreviewProfile]
  );
  const previewGearVisuals = useMemo(
    () => resolvePlayerEquipmentVisuals(virtualPreviewProfile, previewTierOverrides),
    [virtualPreviewProfile, previewTierOverrides]
  );
  const previewPassives = useMemo(
    () => getEquippedGearPassiveBonuses(virtualPreviewProfile),
    [virtualPreviewProfile]
  );

  const previewUnownedGoldCost = useMemo(() => {
    let total = 0;
    for (const slot of ORDERED_SLOTS) {
      const id = previewEquipped[slot];
      if (!id || profile.ownedEquipmentIds.includes(id)) continue;
      const eq = resolveEquipmentById(profile, id);
      if (eq) total += eq.priceGold;
    }
    return total;
  }, [previewEquipped, profile]);

  const togglePreviewEquip = (eq: EquipmentDef) => {
    soundFx.playClick();
    setPreviewConsumable(null);
    setPreviewEquipped((prev) => {
      if (prev[eq.slot] === eq.id) {
        const next = { ...prev };
        delete next[eq.slot];
        return next;
      }
      return {
        ...prev,
        [eq.slot]: eq.id,
      };
    });
  };

  const clearPreviewSlot = (slot: EquipmentSlot) => {
    soundFx.playClick();
    setPreviewEquipped((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  };

  const resetAllPreview = () => {
    soundFx.playClick();
    setPreviewEquipped({});
    setPreviewConsumable(null);
  };

  const buyEquipment = (eq: EquipmentDef) => {
    if (profile.ownedEquipmentIds.includes(eq.id)) return;
    if (profile.gold < eq.priceGold || profile.level < eq.minLevel) return;
    soundFx.playCoin();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - eq.priceGold,
      ownedEquipmentIds: [...profile.ownedEquipmentIds, eq.id],
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setPreviewEquipped((prev) => {
      if (prev[eq.slot] !== eq.id) return prev;
      const next = { ...prev };
      delete next[eq.slot];
      return next;
    });
    setFeedback(`Berhasil membeli dan memasang ${eq.name}!`);
    pushToast({
      title: 'Pembelian Berhasil',
      description: `${eq.name} dibeli dan langsung dipasang.`,
      tone: 'sukses',
    });
  };

  const craftMonsterEquipment = (eq: EquipmentDef) => {
    if (profile.ownedEquipmentIds.includes(eq.id)) return;
    if (profile.gold < eq.priceGold) return;
    const recipe = eq.craftRecipe ?? [];
    if (!recipe.every((r) => (profile.materials[r.materialId] ?? 0) >= r.count)) return;

    const nextMaterials = { ...profile.materials };
    for (const r of recipe) {
      nextMaterials[r.materialId] = (nextMaterials[r.materialId] ?? 0) - r.count;
    }

    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - eq.priceGold,
      materials: nextMaterials,
      ownedEquipmentIds: [...profile.ownedEquipmentIds, eq.id],
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setPreviewEquipped((prev) => {
      if (prev[eq.slot] !== eq.id) return prev;
      const next = { ...prev };
      delete next[eq.slot];
      return next;
    });
    setFeedback(`Set Monster ${eq.name} berhasil ditempa dan dipakai!`);
    pushToast({
      title: 'Penempaan Monster Berhasil!',
      description: `${eq.name} kini terpasang dengan skill pasif aktif.`,
      tone: 'levelup',
    });
  };

  const equipOwned = (eq: EquipmentDef) => {
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setPreviewEquipped((prev) => {
      if (prev[eq.slot] !== eq.id) return prev;
      const next = { ...prev };
      delete next[eq.slot];
      return next;
    });
    setFeedback(`${eq.name} kini dipakai.`);
    pushToast({
      title: 'Perlengkapan Dipasang',
      description: `${eq.name} kini aktif dipakai.`,
      tone: 'info',
    });
  };

  const deleteCustomEquipment = (customId: string) => {
    const eq = profile.customEquipments?.find((c) => c.id === customId);
    if (!eq) return;
    if (profile.equipped[eq.slot] === customId) return;
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      ownedEquipmentIds: profile.ownedEquipmentIds.filter((id) => id !== customId),
      customEquipments: (profile.customEquipments ?? []).filter((c) => c.id !== customId),
    });
    setConfirmDeleteCustomId(null);
    setFeedback(`Desain kustom "${eq.name}" dibongkar dari rak bengkel.`);
  };

  const buyConsumable = (item: ConsumableDef, qty: number) => {
    const total = item.priceGold * qty;
    if (profile.gold < total) return;
    soundFx.playCoin();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - total,
      consumables: {
        ...profile.consumables,
        [item.id]: (profile.consumables[item.id] ?? 0) + qty,
      },
    });
    setFeedback(`Membeli ${qty}x ${item.name}.`);
    pushToast({
      title: 'Item Ditambahkan',
      description: `Berhasil membeli ${qty}x ${item.name}.`,
      tone: 'sukses',
    });
  };

  const enhanceEquipment = (eq: EquipmentDef, qty: number) => {
    const currentPlus = getEquipmentPlusLevel(profile, eq.id);
    const totalCost = getBulkEquipmentEnhanceCost(eq, currentPlus, qty);
    if (profile.gold < totalCost) return;
    const nextPlus = currentPlus + qty;
    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - totalCost,
      equipmentEnhancements: {
        ...(profile.equipmentEnhancements ?? {}),
        [eq.id]: nextPlus,
      },
    });
    setFeedback(`${eq.name} berhasil ditempa menjadi +${nextPlus}!`);
    pushToast({
      title: `Tempa Berhasil: ${eq.name} +${nextPlus}`,
      description: eq.isCustom
        ? 'Karya kustom & tingkat tempanya tersimpan permanen saat Prestige Kage.'
        : 'Stat perlengkapan meningkat secara permanen untuk siklus ini.',
      tone: 'levelup',
    });
  };

  // Custom Atelier calculations
  const customPreview = previewCustomEquipmentStats(draft);
  const catalyst = customPreview.catalyst;
  const hasCustomMats = catalyst.materials.every(
    (m) => (profile.materials[m.materialId] ?? 0) >= m.count
  );
  const meetsCustomLv = profile.level >= catalyst.minLevel;
  const canForgeCustom =
    meetsCustomLv && hasCustomMats && profile.gold >= catalyst.goldCost && draft.name.trim().length > 0;

  const handleForgeCustomDesign = () => {
    if (!canForgeCustom) return;
    const created = buildCustomEquipmentDef(draft);
    const nextMaterials = { ...profile.materials };
    for (const m of catalyst.materials) {
      nextMaterials[m.materialId] = (nextMaterials[m.materialId] ?? 0) - m.count;
    }

    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - catalyst.goldCost,
      materials: nextMaterials,
      customEquipments: [created, ...(profile.customEquipments ?? [])],
      ownedEquipmentIds: [...profile.ownedEquipmentIds, created.id],
      equipped: {
        ...profile.equipped,
        [created.slot]: created.id,
      },
    });

    setFeedback(`Karya Kustom "${created.name}" berhasil ditempa dan langsung terpasang!`);
    pushToast({
      title: 'Karya Atelier Selesai!',
      description: `${created.name} (${created.passiveSkill?.name ?? 'Kustom'}) kini dipakai.`,
      tone: 'levelup',
    });
  };

  const randomizeDraftName = (slot: CustomDesignSlot) => {
    const pool = RANDOM_NAMES[slot];
    const picked = pool[Math.floor(Math.random() * pool.length)];
    soundFx.playClick();
    setDraft((d) => ({ ...d, name: picked }));
  };

  const gearVisuals = resolvePlayerEquipmentVisuals(profile);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;

  const forgeableOwnedGear = profile.ownedEquipmentIds
    .map((id) => resolveEquipmentById(profile, id))
    .filter(
      (eq): eq is EquipmentDef =>
        eq !== undefined && (eq.slot === 'badan' || eq.slot === 'senjata')
    );

  // Reusable Sticky Side Fitting Room Panel for Toko Desa & Tempa Set Monster
  const renderFittingRoomPanel = () => {
    const statRows = [
      { label: 'Serangan (ATK)', base: baseStats.attack, next: previewStats.attack, suffix: '' },
      { label: 'Maks HP', base: baseStats.maxHp, next: previewStats.maxHp, suffix: '' },
      { label: 'Maks CP', base: baseStats.maxCp, next: previewStats.maxCp, suffix: '' },
      { label: 'Pertahanan', base: baseStats.defense, next: previewStats.defense, suffix: '' },
      { label: 'Peluang Kritis', base: baseStats.critChance, next: previewStats.critChance, suffix: '%' },
      { label: 'Peluang Hindar', base: baseStats.dodgeChance, next: previewStats.dodgeChance, suffix: '%' },
      { label: 'Kecepatan', base: baseStats.speed, next: previewStats.speed, suffix: '' },
    ];

    return (
      <aside className="rounded-xl border-2 border-[#1E293B] bg-[#0F172A] p-4 text-[#F5F7FA] lg:sticky lg:top-0 lg:self-start">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#FACC15]">
              Ruang Pas Baju &amp; Senjata
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              {previewCount > 0
                ? `Mencoba ${previewCount} slot kombinasi baju & senjata`
                : 'Klik "Coba" pada item di kiri untuk melihat tampilan & selisih stat'}
            </p>
          </div>
          {previewCount > 0 && (
            <button
              type="button"
              onClick={resetAllPreview}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#475569] bg-[#1E293B] px-2.5 py-1 text-[11px] font-bold text-[#F8FAFC] hover:border-[#FACC15] hover:text-[#FACC15] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {/* Live Character Rig Stage + Pose Controls */}
        <div className="mt-3 rounded-xl border border-[#334155] bg-gradient-to-b from-[#1B263B]/90 to-[#090D16] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#CBD5E1]">
              {profile.name} · Lv.{profile.level}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex flex-wrap rounded-lg border border-[#334155] bg-[#0F172A] p-0.5">
                {(
                  [
                    { id: 'stand', label: 'Tegak' },
                    { id: 'idle', label: 'Kuda-Kuda' },
                    { id: 'run', label: 'Lari' },
                    { id: 'attack', label: 'Serang' },
                    { id: 'cast', label: 'Jurus' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setShopPreviewPose(p.id);
                    }}
                    className={`rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                      shopPreviewPose === p.id
                        ? 'bg-[#DC2626] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-1 flex flex-col items-center justify-center py-2">
            <ShinobiSprite
              appearance={previewGearVisuals.appearance}
              element={profile.primaryElement}
              outfitPrimary={previewGearVisuals.outfitPrimary}
              outfitAccent={previewGearVisuals.outfitAccent}
              outfitAuraColor={previewGearVisuals.outfitAuraColor}
              headgearPrimaryColor={previewGearVisuals.headgearPrimaryColor}
              headgearAccentColor={previewGearVisuals.headgearAccentColor}
              headgearAuraColor={previewGearVisuals.headgearAuraColor}
              headgearTier={previewGearVisuals.headgearTier}
              bodyTier={previewGearVisuals.bodyTier}
              vambraceStyle={previewGearVisuals.vambraceStyle}
              vambracePrimaryColor={previewGearVisuals.vambracePrimaryColor}
              vambraceAccentColor={previewGearVisuals.vambraceAccentColor}
              vambraceAuraColor={previewGearVisuals.vambraceAuraColor}
              vambraceTier={previewGearVisuals.vambraceTier}
              greavesStyle={previewGearVisuals.greavesStyle}
              greavesPrimaryColor={previewGearVisuals.greavesPrimaryColor}
              greavesAccentColor={previewGearVisuals.greavesAccentColor}
              greavesAuraColor={previewGearVisuals.greavesAuraColor}
              greavesTier={previewGearVisuals.greavesTier}
              weaponStyle={previewGearVisuals.weaponStyle}
              weaponPrimaryColor={previewGearVisuals.weaponPrimaryColor}
              weaponAccentColor={previewGearVisuals.weaponAccentColor}
              weaponAuraColor={previewGearVisuals.weaponAuraColor}
              weaponTier={previewGearVisuals.weaponTier}
              bloodlineColor={bloodline?.color}
              reincarnationCount={profile.reincarnation?.count ?? 0}
              animState={shopPreviewPose}
              size={172}
            />
            <p className="mt-1 text-center text-[11px] text-[#94A3B8]">
              Fokus 2-Slot Klasik Ninja Saga: Baju &amp; Senjata
            </p>
          </div>
        </div>

        {/* Consumable Preview Card (when checking a potion/scroll) */}
        {previewConsumable && (
          <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#38BDF8]/50 bg-[#142033] p-2.5 text-xs">
            <EquipmentItemIcon consumable={previewConsumable} size={42} />
            <div className="min-w-0 flex-1">
              <div className="font-bold text-[#F8FAFC] truncate">{previewConsumable.name}</div>
              <div className="text-[11px] text-[#7DD3FC]">
                {previewConsumable.kind === 'heal_hp'
                  ? `Pulihkan +${previewConsumable.amount} HP (${Math.min(
                      100,
                      Math.round((previewConsumable.amount / Math.max(1, baseStats.maxHp)) * 100)
                    )}% dari Maks HP)`
                  : previewConsumable.kind === 'heal_cp'
                  ? `Pulihkan +${previewConsumable.amount} CP (${Math.min(
                      100,
                      Math.round((previewConsumable.amount / Math.max(1, baseStats.maxCp)) * 100)
                    )}% dari Maks CP)`
                  : 'Menyembuhkan seluruh efek status negatif saat bertarung'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewConsumable(null)}
              aria-label="Tutup pratinjau ramuan"
              className="rounded p-1 text-[#94A3B8] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* 5-Slot Mix-and-Match Loadout List */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#CBD5E1]">
            <span>Kombinasi 5 Slot</span>
            {previewUnownedGoldCost > 0 && (
              <span className="font-mono-num text-[#FACC15]">
                Estimasi: {previewUnownedGoldCost.toLocaleString('id-ID')} Gold
              </span>
            )}
          </div>
          {ORDERED_SLOTS.map((slot) => {
            const previewId = previewEquipped[slot];
            const activeId = previewId ?? profile.equipped[slot];
            const eq = resolveEquipmentById(profile, activeId);
            const isTrying = Boolean(previewId);

            return (
              <div
                key={slot}
                className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-xs ${
                  isTrying
                    ? 'border-[#FACC15]/70 bg-[#1E293B]'
                    : 'border-[#273248] bg-[#141D2F]/80'
                }`}
              >
                <EquipmentItemIcon
                  equipment={eq}
                  plusLevel={eq ? getEquipmentPlusLevel(profile, eq.id) : 0}
                  size={34}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] text-[#94A3B8]">
                    <span className="font-bold text-[#CBD5E1]">{SLOT_LABELS[slot]}</span>
                    <span aria-hidden="true">·</span>
                    <span className={isTrying ? 'font-bold text-[#FACC15]' : 'text-[#64748B]'}>
                      {isTrying ? 'Pratinjau' : 'Dipakai'}
                    </span>
                  </div>
                  <div className="truncate text-xs font-bold text-[#F8FAFC]">
                    {eq?.name ?? 'Kosong'}
                  </div>
                </div>
                {isTrying && (
                  <button
                    type="button"
                    onClick={() => clearPreviewSlot(slot)}
                    aria-label={`Hapus pratinjau ${SLOT_LABELS[slot]}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#475569] bg-[#0F172A] text-[#CBD5E1] hover:border-[#F87171] hover:text-[#F87171] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Live Stat Delta Comparison */}
        <div className="mt-3 rounded-lg border border-[#334155] bg-[#141D2F] p-3">
          <div className="text-xs font-bold text-[#FACC15]">Perbandingan Stat Karakter</div>
          <div className="mt-2 space-y-1.5 font-mono-num text-xs">
            {statRows.map((row) => {
              const delta = row.next - row.base;
              return (
                <div key={row.label} className="flex items-center justify-between gap-2">
                  <span className="text-[#94A3B8]">{row.label}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-[#F8FAFC]">
                      {row.next.toLocaleString('id-ID')}
                      {row.suffix}
                    </span>
                    {delta !== 0 && (
                      <span
                        className={`text-[11px] font-extrabold ${
                          delta > 0 ? 'text-[#4ADE80]' : 'text-[#F87171]'
                        }`}
                      >
                        ({delta > 0 ? `+${delta}` : delta}
                        {row.suffix})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {previewPassives.activeSetBonuses.length > 0 && (
            <div className="mt-2.5 border-t border-[#334155] pt-2 text-[11px]">
              <div className="font-bold text-[#C084FC]">Bonus Set Monster Aktif:</div>
              {previewPassives.activeSetBonuses.map((sb) => (
                <div key={sb.setId} className="mt-0.5 text-[#E2E8F0]">
                  <strong>
                    {sb.setName} ({sb.piecesEquipped}/5):
                  </strong>{' '}
                  {sb.summary}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    );
  };

  return (
    <ModalShell
      title="Toko, Bengkel Set Monster & Atelier Baju-Senjata"
      subtitle="Beli, coba pakai (Preview Equip) Baju & Senjata, tempa set monster, desain kustom, dan tempa +∞."
      maxWidthClass="max-w-6xl"
      onClose={onClose}
      rightSlot={
        <div className="font-mono-num text-sm font-bold text-[#FDE047] whitespace-nowrap">
          <AnimatedCounter value={profile.gold} suffix=" Gold" />
        </div>
      }
    >
      {feedback && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {feedback}
        </div>
      )}

      {/* 4 Unified Workshop Pillars */}
      <div className="flex flex-wrap gap-2 border-b border-[#CBD5E1] pb-4">
        {(
          [
            { id: 'beli', label: 'Toko Desa', icon: Store },
            { id: 'monster', label: 'Tempa Set Monster', icon: Skull },
            { id: 'atelier', label: 'Atelier Desain Kustom', icon: Paintbrush },
            { id: 'tempa', label: 'Tempa +∞ Pandai Besi', icon: Hammer },
          ] as { id: WorkshopSection; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((s) => {
          const Icon = s.icon;
          const active = section === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setSection(s.id);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? s.id === 'atelier'
                    ? 'border-[#D97706] bg-[#991B1B] text-[#FEF08A]'
                    : s.id === 'tempa'
                    ? 'border-[#FACC15] bg-[#B45309] text-[#FEF9C3]'
                    : s.id === 'visualizer'
                    ? 'border-[#38BDF8] bg-[#0C4A6E] text-[#E0F2FE]'
                    : 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                  : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {s.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: CLASSIC VILLAGE SHOP + STICKY 5-SLOT PREVIEW EQUIP */}
      {section === 'beli' && (
        <div className="mt-4">
          <div className="flex flex-wrap gap-1.5 pb-4">
            {(
              [
                { id: 'senjata', label: 'Senjata' },
                { id: 'badan', label: 'Baju' },
                { id: 'item', label: 'Ramuan' },
              ] as { id: ClassicBuyTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setBuyTab(t.id);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  buyTab === t.id
                    ? 'bg-[#1E293B] text-[#FACC15]'
                    : 'bg-[#E6EDF6] text-[#334155] hover:bg-[#DCE6F2]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT: Item Cards with Bespoke SVG Icons */}
            <div className="lg:col-span-7">
              {buyTab === 'item' ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {CONSUMABLE_CATALOG.map((item, idx) => {
                    const owned = profile.consumables[item.id] ?? 0;
                    const isPreviewing = previewConsumable?.id === item.id;
                    return (
                      <MotionCard
                        key={item.id}
                        index={idx}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          isPreviewing
                            ? 'border-[#0284C7] bg-[#F0F9FF]'
                            : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        <div>
                          <div className="flex items-start gap-3">
                            <EquipmentItemIcon consumable={item} size={54} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
                                <span className="font-mono-num font-bold text-[#B45309]">
                                  {item.priceGold} Gold
                                </span>
                                <span className="font-mono-num font-bold">Stok: {owned}</span>
                              </div>
                              <h3 className="mt-0.5 font-display text-sm font-bold text-[#0F172A]">
                                {item.name}
                              </h3>
                              <p className="mt-0.5 text-xs text-[#475569]">{item.description}</p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-[#E6EDF6] pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              soundFx.playClick();
                              setPreviewConsumable((curr) => (curr?.id === item.id ? null : item));
                            }}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              isPreviewing
                                ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E6EDF6]'
                            }`}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {isPreviewing ? 'Dicek' : 'Cek'}
                          </button>
                          <SakugaButton
                            variant="primary"
                            size="sm"
                            sparkOnClick
                            sparkTheme="emas"
                            disabled={profile.gold < item.priceGold}
                            onClick={() => buyConsumable(item, 1)}
                            className="flex-1 whitespace-nowrap"
                          >
                            Beli 1
                          </SakugaButton>
                          <SakugaButton
                            variant="cedar"
                            size="sm"
                            sparkOnClick
                            sparkTheme="emas"
                            disabled={profile.gold < item.priceGold * 5}
                            onClick={() => buyConsumable(item, 5)}
                            className="flex-1 whitespace-nowrap"
                          >
                            Beli 5
                          </SakugaButton>
                        </div>
                      </MotionCard>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {shopEquipment.map((eq, idx) => {
                    const owned = profile.ownedEquipmentIds.includes(eq.id);
                    const equipped = profile.equipped[eq.slot] === eq.id;
                    const isPreviewing = previewEquipped[eq.slot] === eq.id;
                    const meetsLv = profile.level >= eq.minLevel;

                    return (
                      <MotionCard
                        key={eq.id}
                        index={idx}
                        className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                          isPreviewing
                            ? 'border-[#D99B26] bg-[#FFFBEB]/85'
                            : equipped
                            ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                            : 'border-[#CBD5E1] bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <EquipmentItemIcon
                            equipment={eq}
                            plusLevel={owned ? getEquipmentPlusLevel(profile, eq.id) : 0}
                            size={58}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                              <span className="font-mono-num">
                                Min Lv.{eq.minLevel}
                                {eq.catalogCode ? ` · ${eq.catalogCode}` : ''}
                                {equipped ? ' · Sedang Dipakai' : owned ? ' · Dimiliki' : ''}
                              </span>
                              <span className="font-mono-num font-bold text-[#B45309]">
                                {eq.priceGold.toLocaleString('id-ID')} Gold
                              </span>
                            </div>
                            <h3 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                              {eq.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#475569]">{eq.description}</p>

                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#15803D]">
                              {eq.bonusDamage > 0 && <span>+{eq.bonusDamage} ATK</span>}
                              {eq.bonusMaxHp > 0 && <span>+{eq.bonusMaxHp} HP</span>}
                              {eq.bonusMaxCp > 0 && <span>+{eq.bonusMaxCp} CP</span>}
                              {eq.bonusCrit > 0 && <span>+{eq.bonusCrit}% Kritis</span>}
                              {eq.bonusDodge > 0 && <span>+{eq.bonusDodge}% Hindar</span>}
                              {eq.bonusSpeed > 0 && <span>+{eq.bonusSpeed} Cepat</span>}
                            </div>

                            {eq.passiveSkill && (
                              <div className="mt-1.5 text-[11px] text-[#334155]">
                                <span className="font-extrabold text-[#7E22CE]">
                                  Pasif · {eq.passiveSkill.name}:
                                </span>{' '}
                                {eq.passiveSkill.description}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                          <button
                            type="button"
                            onClick={() => togglePreviewEquip(eq)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                              isPreviewing
                                ? 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                                : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#D99B26] hover:bg-[#FFFBEB]'
                            }`}
                          >
                            {isPreviewing ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                Sedang Dicoba
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" />
                                Preview Equip
                              </>
                            )}
                          </button>

                          <div className="flex items-center gap-2">
                            {owned ? (
                              equipped ? (
                                <span className="text-xs font-bold text-[#15803D]">
                                  Sedang Dipakai
                                </span>
                              ) : (
                                <SakugaButton
                                  variant="cedar"
                                  size="sm"
                                  onClick={() => equipOwned(eq)}
                                >
                                  Pakai
                                </SakugaButton>
                              )
                            ) : (
                              <>
                                {!meetsLv && (
                                  <span className="text-xs text-[#64748B]">
                                    Terbuka Lv.{eq.minLevel}
                                  </span>
                                )}
                                <SakugaButton
                                  variant="primary"
                                  size="sm"
                                  sparkOnClick
                                  sparkTheme="emas"
                                  disabled={!meetsLv || profile.gold < eq.priceGold}
                                  onClick={() => buyEquipment(eq)}
                                >
                                  Beli &amp; Pakai
                                </SakugaButton>
                              </>
                            )}
                          </div>
                        </div>
                      </MotionCard>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT: Persistent Sticky 5-Slot Fitting Room */}
            <div className="lg:sticky lg:top-0 lg:col-span-5 lg:self-start">
              {renderFittingRoomPanel()}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: MONSTER SET FORGING + STICKY 5-SLOT PREVIEW EQUIP */}
      {section === 'monster' && (
        <div className="mt-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-xs text-[#1E293B]">
            <span className="font-bold text-[#0F172A]">Stok Material Buruan:</span>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {MATERIAL_CATALOG.filter((m) => !m.partSlot).map((m) => (
                <span key={m.id}>
                  {m.name}:{' '}
                  <strong className="font-mono-num text-[#B45309]">
                    {profile.materials[m.id] ?? 0}
                  </strong>
                </span>
              ))}
            </div>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'semua', label: 'Semua' },
                  { id: 'badan', label: 'Baju' },
                  { id: 'senjata', label: 'Senjata' },
                ] as { id: 'semua' | EquipmentSlot; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setMonsterSlotFilter(f.id);
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                    monsterSlotFilter === f.id
                      ? 'bg-[#1E293B] text-[#FACC15]'
                      : 'bg-[#E6EDF6] text-[#334155] hover:bg-[#DCE6F2]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-[#7E22CE]">
              Bonus Set: 2 Bagian (+10% HP, +8% ATK) · 4 Bagian (+15% vs Monster, +8% Kritis, +12% DEF) · 5 Bagian (+12% CP, +6% Hindar, +10% vs Monster)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT: Monster Forge Gear Cards with SVG Icons & Preview Equip */}
            <div className="grid grid-cols-1 gap-3 lg:col-span-7">
              {monsterForgeGear.map((eq, idx) => {
                const owned = profile.ownedEquipmentIds.includes(eq.id);
                const equipped = profile.equipped[eq.slot] === eq.id;
                const isPreviewing = previewEquipped[eq.slot] === eq.id;
                const recipe = eq.craftRecipe ?? [];
                const hasMaterials = recipe.every(
                  (r) => (profile.materials[r.materialId] ?? 0) >= r.count
                );
                const canCraft = !owned && profile.gold >= eq.priceGold && hasMaterials;

                return (
                  <MotionCard
                    key={eq.id}
                    index={idx}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      isPreviewing
                        ? 'border-[#D99B26] bg-[#FFFBEB]/85'
                        : equipped
                        ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                        : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-start gap-3.5">
                        <EquipmentItemIcon
                          equipment={eq}
                          plusLevel={owned ? getEquipmentPlusLevel(profile, eq.id) : 0}
                          size={58}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                            <span className="font-bold">
                              {SLOT_LABELS[eq.slot]}
                              {eq.armorSetName ? ` · ${eq.armorSetName}` : ''} · Min Lv.{eq.minLevel}
                            </span>
                            <span className="font-mono-num font-bold text-[#B45309]">
                              {eq.priceGold.toLocaleString('id-ID')} Gold
                            </span>
                          </div>
                          <h3 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                            {eq.name}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#475569]">{eq.description}</p>

                          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#15803D]">
                            {eq.bonusDamage > 0 && <span>+{eq.bonusDamage} ATK</span>}
                            {eq.bonusMaxHp > 0 && <span>+{eq.bonusMaxHp} HP</span>}
                            {eq.bonusMaxCp > 0 && <span>+{eq.bonusMaxCp} CP</span>}
                            {eq.bonusCrit > 0 && <span>+{eq.bonusCrit}% Kritis</span>}
                            {eq.bonusDodge > 0 && <span>+{eq.bonusDodge}% Hindar</span>}
                            {eq.bonusSpeed > 0 && <span>+{eq.bonusSpeed} Cepat</span>}
                          </div>
                        </div>
                      </div>

                      {eq.passiveSkill && (
                        <div className="mt-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] text-[#334155]">
                          <span className="font-extrabold text-[#7E22CE]">
                            Pasif · {eq.passiveSkill.name}:
                          </span>{' '}
                          {eq.passiveSkill.description}
                        </div>
                      )}

                      <div className="mt-2 text-xs text-[#1E293B]">
                        Bahan:{' '}
                        {recipe.map((r) => {
                          const have = profile.materials[r.materialId] ?? 0;
                          const ok = have >= r.count;
                          return (
                            <span
                              key={r.materialId}
                              className={`mr-3 font-semibold ${ok ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}
                            >
                              {MATERIAL_BY_ID[r.materialId]?.name} ({have}/{r.count})
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                      <button
                        type="button"
                        onClick={() => togglePreviewEquip(eq)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          isPreviewing
                            ? 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:border-[#D99B26] hover:bg-[#FFFBEB]'
                        }`}
                      >
                        {isPreviewing ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Sedang Dicoba
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Preview Equip
                          </>
                        )}
                      </button>

                      <div className="flex items-center gap-2">
                        {owned ? (
                          equipped ? (
                            <span className="text-xs font-bold text-[#15803D]">
                              Sedang Dipakai
                            </span>
                          ) : (
                            <SakugaButton variant="cedar" size="sm" onClick={() => equipOwned(eq)}>
                              Pakai
                            </SakugaButton>
                          )
                        ) : (
                          <ImpactButton
                            theme="emas"
                            disabled={!canCraft}
                            onClick={() => craftMonsterEquipment(eq)}
                            className="px-4 py-1.5 text-xs whitespace-nowrap"
                          >
                            Tempa &amp; Pakai
                          </ImpactButton>
                        )}
                      </div>
                    </div>
                  </MotionCard>
                );
              })}
            </div>

            {/* RIGHT: Persistent Sticky 5-Slot Fitting Room */}
            <div className="lg:sticky lg:top-0 lg:col-span-5 lg:self-start">
              {renderFittingRoomPanel()}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: OUTLANDERS CUSTOM EQUIPMENT ATELIER */}
      {section === 'atelier' && (
        <div className="mt-4 space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* LEFT: Live ShinobiSprite Preview + Stats + Forge CTA */}
            <div className="flex flex-col justify-between rounded-xl border-2 border-[#1E293B] bg-[#0F172A] p-4 text-[#F5F7FA] lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#FACC15]">
                    Pratinjau Langsung Atelier
                  </span>
                  <div className="flex rounded-lg border border-[#334155] bg-[#1E293B] p-0.5">
                    {(
                      [
                        { id: 'stand', label: 'Tegak' },
                        { id: 'idle', label: 'Kuda-Kuda' },
                        { id: 'attack', label: 'Serang' },
                        { id: 'cast', label: 'Jurus' },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setPreviewPose(p.id);
                        }}
                        className={`rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                          previewPose === p.id
                            ? 'bg-[#DC2626] text-white'
                            : 'text-[#CBD5E1] hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Character Rig Stage */}
                <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-[#334155] bg-gradient-to-b from-[#1E293B]/90 to-[#090D16] py-5">
                  <ShinobiSprite
                    appearance={{
                      ...gearVisuals.appearance,
                      armorStyle:
                        draft.slot === 'badan' ? draft.armorModel : gearVisuals.appearance.armorStyle,
                      headgear:
                        draft.slot === 'kepala' ? draft.headModel : gearVisuals.appearance.headgear,
                    }}
                    element={profile.primaryElement}
                    outfitPrimary={draft.slot === 'badan' ? draft.primaryColor : gearVisuals.outfitPrimary}
                    outfitAccent={draft.slot === 'badan' ? draft.accentColor : gearVisuals.outfitAccent}
                    outfitAuraColor={draft.slot === 'badan' ? draft.auraColor : gearVisuals.outfitAuraColor}
                    headgearPrimaryColor={
                      draft.slot === 'kepala' ? draft.primaryColor : gearVisuals.headgearPrimaryColor
                    }
                    headgearAccentColor={
                      draft.slot === 'kepala' ? draft.accentColor : gearVisuals.headgearAccentColor
                    }
                    headgearAuraColor={
                      draft.slot === 'kepala' ? draft.auraColor : gearVisuals.headgearAuraColor
                    }
                    vambraceStyle={
                      draft.slot === 'vambrace' ? draft.vambraceModel : gearVisuals.vambraceStyle
                    }
                    vambracePrimaryColor={
                      draft.slot === 'vambrace'
                        ? draft.primaryColor
                        : gearVisuals.vambracePrimaryColor
                    }
                    vambraceAccentColor={
                      draft.slot === 'vambrace'
                        ? draft.accentColor
                        : gearVisuals.vambraceAccentColor
                    }
                    vambraceAuraColor={
                      draft.slot === 'vambrace' ? draft.auraColor : gearVisuals.vambraceAuraColor
                    }
                    greavesStyle={
                      draft.slot === 'greaves' ? draft.greavesModel : gearVisuals.greavesStyle
                    }
                    greavesPrimaryColor={
                      draft.slot === 'greaves'
                        ? draft.primaryColor
                        : gearVisuals.greavesPrimaryColor
                    }
                    greavesAccentColor={
                      draft.slot === 'greaves'
                        ? draft.accentColor
                        : gearVisuals.greavesAccentColor
                    }
                    greavesAuraColor={
                      draft.slot === 'greaves' ? draft.auraColor : gearVisuals.greavesAuraColor
                    }
                    weaponStyle={
                      draft.slot === 'senjata' ? draft.weaponModel : gearVisuals.weaponStyle
                    }
                    weaponPrimaryColor={
                      draft.slot === 'senjata'
                        ? draft.primaryColor
                        : gearVisuals.weaponPrimaryColor
                    }
                    weaponAccentColor={
                      draft.slot === 'senjata'
                        ? draft.accentColor
                        : gearVisuals.weaponAccentColor
                    }
                    weaponAuraColor={
                      draft.slot === 'senjata' ? draft.auraColor : gearVisuals.weaponAuraColor
                    }
                    bloodlineColor={bloodline?.color}
                    reincarnationCount={profile.reincarnation?.count ?? 0}
                    animState={previewPose}
                    size={196}
                  />
                  <div className="mt-2 text-center">
                    <div className="font-display text-base font-extrabold text-white">
                      {draft.name.trim() || 'Nama Karya Kustom'}
                    </div>
                    <div className="text-[11px] font-semibold text-[#94A3B8]">
                      Slot {SLOT_LABELS[draft.slot]} · {catalyst.name} · Disimpan Saat Prestige
                    </div>
                  </div>
                </div>

                {/* Preview Stats Card */}
                <div className="mt-3 rounded-lg border border-[#334155] bg-[#141D2F] p-3 text-xs">
                  <div className="font-bold text-[#FACC15]">Estimasi Stat &amp; Pasif</div>
                  <div className="mt-2 grid grid-cols-3 gap-2 font-mono-num text-[11px]">
                    <div>
                      <span className="text-[#94A3B8]">ATK</span>{' '}
                      <strong className="text-[#86EFAC]">+{customPreview.bonusDamage}</strong>
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">HP</span>{' '}
                      <strong className="text-[#86EFAC]">+{customPreview.bonusMaxHp}</strong>
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">CP</span>{' '}
                      <strong className="text-[#86EFAC]">+{customPreview.bonusMaxCp}</strong>
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">Kritis</span>{' '}
                      <strong className="text-[#FDE047]">+{customPreview.bonusCrit}%</strong>
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">Hindar</span>{' '}
                      <strong className="text-[#38BDF8]">+{customPreview.bonusDodge}%</strong>
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">Cepat</span>{' '}
                      <strong className="text-[#E9D5FF]">+{customPreview.bonusSpeed}</strong>
                    </div>
                  </div>
                  <div className="mt-2 border-t border-[#334155] pt-2 text-[11px] text-[#E2E8F0]">
                    <span className="font-bold text-[#C084FC]">
                      Pasif {customPreview.passiveSkill.name}:
                    </span>{' '}
                    {customPreview.passiveSkill.description}
                  </div>
                </div>
              </div>

              {/* Cost & Forge CTA */}
              <div className="mt-4 border-t border-[#334155] pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#CBD5E1]">
                    Biaya:{' '}
                    <strong
                      className={`font-mono-num ${
                        profile.gold >= catalyst.goldCost ? 'text-[#FACC15]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {catalyst.goldCost.toLocaleString('id-ID')} Gold
                    </strong>
                  </span>
                  <span className="font-mono-num text-[11px] text-[#94A3B8]">
                    Min Lv.{catalyst.minLevel}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  {catalyst.materials.map((m) => {
                    const have = profile.materials[m.materialId] ?? 0;
                    const ok = have >= m.count;
                    return (
                      <span
                        key={m.materialId}
                        className={`font-semibold ${ok ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'}`}
                      >
                        {MATERIAL_BY_ID[m.materialId]?.name} ({have}/{m.count})
                      </span>
                    );
                  })}
                </div>

                <ImpactButton
                  theme="emas"
                  disabled={!canForgeCustom}
                  onClick={handleForgeCustomDesign}
                  className="mt-3 w-full text-xs"
                >
                  <Sparkles className="h-4 w-4" />
                  {!meetsCustomLv
                    ? `Butuh Level ${catalyst.minLevel}`
                    : !hasCustomMats
                    ? 'Material Monster Belum Cukup'
                    : profile.gold < catalyst.goldCost
                    ? 'Gold Tidak Cukup'
                    : 'Tempa & Pasang Desain Kustom'}
                </ImpactButton>
              </div>
            </div>

            {/* RIGHT: Design Controls */}
            <div className="space-y-4 rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-7">
              {/* 1. Slot & Name */}
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-[#0F172A]">
                    1. Pilih Slot Equipment (Baju / Senjata)
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'badan', label: 'Baju' },
                        { id: 'senjata', label: 'Senjata' },
                      ] as { id: CustomDesignSlot; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({
                            ...d,
                            slot: s.id,
                            name: RANDOM_NAMES[s.id][0],
                          }));
                        }}
                        className={`rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                          draft.slot === s.id
                            ? 'border-[#DC2626] bg-[#DC2626] text-white'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#0F172A]" htmlFor="custom-gear-name">
                    2. Nama Karya Kustom
                  </label>
                  <div className="mt-1.5 flex gap-1.5">
                    <input
                      id="custom-gear-name"
                      type="text"
                      maxLength={32}
                      value={draft.name}
                      onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                      placeholder="Masukkan nama perlengkapan..."
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#DC2626] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => randomizeDraftName(draft.slot)}
                      title="Acak Nama"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] px-2.5 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-[#DCE6F2] cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Silhouette Model Picker */}
              <div>
                <div className="text-xs font-bold text-[#0F172A]">
                  3. Model Siluet ({SLOT_LABELS[draft.slot]})
                </div>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {draft.slot === 'kepala' &&
                    CUSTOM_HEAD_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, headModel: m.id }));
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          draft.headModel === m.id
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{m.name}</div>
                        <div className="text-[10px] text-[#475569]">{m.roleNote}</div>
                      </button>
                    ))}
                  {draft.slot === 'badan' &&
                    CUSTOM_ARMOR_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, armorModel: m.id }));
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          draft.armorModel === m.id
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{m.name}</div>
                        <div className="text-[10px] text-[#475569]">{m.roleNote}</div>
                      </button>
                    ))}
                  {draft.slot === 'vambrace' &&
                    CUSTOM_VAMBRACE_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, vambraceModel: m.id }));
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          draft.vambraceModel === m.id
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{m.name}</div>
                        <div className="text-[10px] text-[#475569]">{m.roleNote}</div>
                      </button>
                    ))}
                  {draft.slot === 'greaves' &&
                    CUSTOM_GREAVES_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, greavesModel: m.id }));
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          draft.greavesModel === m.id
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{m.name}</div>
                        <div className="text-[10px] text-[#475569]">{m.roleNote}</div>
                      </button>
                    ))}
                  {draft.slot === 'senjata' &&
                    CUSTOM_WEAPON_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, weaponModel: m.id }));
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          draft.weaponModel === m.id
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#0F172A]">{m.name}</div>
                        <div className="text-[10px] text-[#475569]">{m.roleNote}</div>
                      </button>
                    ))}
                </div>
              </div>

              {/* 3. Color Swatches (Primary, Accent, Aura) */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {(
                  [
                    { key: 'primaryColor' as const, label: 'Warna Utama' },
                    { key: 'accentColor' as const, label: 'Warna Aksen' },
                    { key: 'auraColor' as const, label: 'Aura Chakra' },
                  ] as const
                ).map(({ key, label }) => (
                  <div key={key}>
                    <div className="text-[11px] font-bold text-[#0F172A]">{label}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {CUSTOM_COLOR_SWATCHES.map((sw) => {
                        const selected = draft[key] === sw.hex;
                        return (
                          <button
                            key={sw.hex}
                            type="button"
                            title={sw.name}
                            onClick={() => {
                              soundFx.playClick();
                              setDraft((d) => ({ ...d, [key]: sw.hex }));
                            }}
                            className={`h-6 w-6 rounded-md border-2 transition-transform cursor-pointer ${
                              selected
                                ? 'scale-110 border-[#0F172A] ring-2 ring-[#DC2626]'
                                : 'border-[#94A3B8] hover:scale-105'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                            aria-label={`${label}: ${sw.name}`}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* 4. Catalyst Material Tier */}
              <div>
                <div className="text-xs font-bold text-[#0F172A]">
                  4. Katalis Material Monster (Menentukan Kekuatan Stat)
                </div>
                <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {CUSTOM_FORGE_CATALYSTS.map((cat) => {
                    const active = draft.catalystTier === cat.tier;
                    const okMats = cat.materials.every(
                      (m) => (profile.materials[m.materialId] ?? 0) >= m.count
                    );
                    return (
                      <button
                        key={cat.tier}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, catalystTier: cat.tier }));
                        }}
                        className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#D97706] bg-[#FFFBEB]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0F172A]">
                          <span>
                            Tier {cat.tier} · {cat.name.replace(/\s*\(Tier \d\)/, '')}
                          </span>
                          <span className="font-mono-num text-[#B45309]">
                            {cat.goldCost.toLocaleString('id-ID')}G
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[10px]">
                          <span className="text-[#475569]">Min Lv.{cat.minLevel}</span>
                          <span className={okMats ? 'font-bold text-[#15803D]' : 'text-[#B91C1C]'}>
                            {okMats ? 'Bahan Siap' : 'Bahan Kurang'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Outlanders Passive Skill */}
              <div>
                <div className="text-xs font-bold text-[#0F172A]">
                  5. Skill Pasif Pemburu
                </div>
                <div className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {OUTLANDERS_PASSIVE_SKILLS.map((ps) => {
                    const active = draft.passiveSkillId === ps.id;
                    return (
                      <button
                        key={ps.id}
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setDraft((d) => ({ ...d, passiveSkillId: ps.id }));
                        }}
                        className={`rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#7E22CE] bg-[#FAF5FF]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:bg-[#E6EDF6]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[#581C87]">{ps.name}</div>
                        <div className="text-[10px] text-[#475569]">{ps.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Owned Custom Designs Collection */}
          {(profile.customEquipments?.length ?? 0) > 0 && (
            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Koleksi Karya Desain Kustommu ({profile.customEquipments?.length ?? 0})
                </h3>
                <span className="text-xs text-[#475569]">
                  Semua karya kustom bisa ditempa +∞ di tab Pandai Besi
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {(profile.customEquipments ?? []).map((eq) => {
                  const equipped = profile.equipped[eq.slot] === eq.id;
                  const plusLv = getEquipmentPlusLevel(profile, eq.id);
                  const eff = getEnhancedEquipmentStats(eq, plusLv);

                  return (
                    <div
                      key={eq.id}
                      className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                        equipped ? 'border-[#DC2626] bg-[#FEF2F2]/70' : 'border-[#CBD5E1] bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <EquipmentItemIcon equipment={eq} plusLevel={plusLv} size={46} />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#0F172A]">
                            {eq.name}
                            {plusLv > 0 && (
                              <span className="ml-1 font-mono-num text-[#B45309]">+{plusLv}</span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono-num text-[11px] text-[#475569]">
                            {SLOT_LABELS[eq.slot]} · +{eff.bonusDamage} ATK · +{eff.bonusMaxHp} HP ·{' '}
                            {eq.passiveSkill?.name ?? 'Kustom'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {equipped ? (
                          <span className="text-xs font-bold text-[#15803D]">Dipakai</span>
                        ) : (
                          <>
                            <SakugaButton variant="cedar" size="sm" onClick={() => equipOwned(eq)}>
                              Pakai
                            </SakugaButton>
                            {confirmDeleteCustomId === eq.id ? (
                              <SakugaButton
                                variant="danger"
                                size="sm"
                                onClick={() => deleteCustomEquipment(eq.id)}
                              >
                                Hapus?
                              </SakugaButton>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCustomId(eq.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#64748B] hover:border-[#DC2626] hover:text-[#DC2626] cursor-pointer"
                                aria-label={`Hapus ${eq.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 4: UNLIMITED +∞ BLACKSMITH */}
      {section === 'tempa' && (
        <div className="mt-5">
          <div className="mb-4 rounded-xl border border-[#D99B26]/60 bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F]">
            <strong>Pandai Besi Tanpa Batas (+1, +2, +3... ∞):</strong> Tempa seluruh 5 slot
            (Kepala, Badan, Vambrace, Greaves, Senjata Melee) maupun{' '}
            <strong>karya desain kustom Atelier</strong>. Tingkat tempa{' '}
            <strong>+3 (Baja Chakra), +6 (Bara Emas), +10 (Surgawi), +15 (Ilahi)</strong> otomatis
            memancarkan aura senjata &amp; zirah langsung pada karakter!
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {forgeableOwnedGear.map((eq, idx) => {
              const plusLv = getEquipmentPlusLevel(profile, eq.id);
              const forgeTier = getEquipmentEnhanceVisualTier(plusLv);
              const equipped = profile.equipped[eq.slot] === eq.id;
              const currStats = getEnhancedEquipmentStats(eq, plusLv);
              const nextStats = getEnhancedEquipmentStats(eq, plusLv + 1);
              const cost1 = getBulkEquipmentEnhanceCost(eq, plusLv, 1);
              const cost5 = getBulkEquipmentEnhanceCost(eq, plusLv, 5);

              return (
                <MotionCard
                  key={eq.id}
                  index={idx}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    equipped
                      ? 'border-[#D99B26] bg-[#FFFBEB]/70'
                      : 'border-[#CBD5E1] bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <EquipmentItemIcon equipment={eq} plusLevel={plusLv} size={54} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                          <span className="font-bold">
                            {SLOT_LABELS[eq.slot]}
                            {eq.isCustom ? ' · Karya Kustom' : ''}
                            {equipped ? ' · Sedang Dipakai' : ''}
                          </span>
                          <span className="font-mono-num font-extrabold text-[#B45309]">
                            {forgeTier.tier > 0 ? `${forgeTier.label} · ` : ''}+{plusLv} / ∞
                          </span>
                        </div>
                        <h3 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                          {eq.name}{' '}
                          {plusLv > 0 && (
                            <span className="font-mono-num text-[#DC2626]">+{plusLv}</span>
                          )}
                        </h3>
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono-num text-xs">
                      {(currStats.bonusDamage > 0 || nextStats.bonusDamage > 0) && (
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Serangan</span>
                          <span>
                            <strong className="text-[#0F172A]">+{currStats.bonusDamage}</strong>
                            <span className="font-bold text-[#15803D]">
                              {' '}
                              → +{nextStats.bonusDamage}
                            </span>
                          </span>
                        </div>
                      )}
                      {(currStats.bonusMaxHp > 0 || nextStats.bonusMaxHp > 0) && (
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Maks HP</span>
                          <span>
                            <strong className="text-[#0F172A]">+{currStats.bonusMaxHp}</strong>
                            <span className="font-bold text-[#15803D]">
                              {' '}
                              → +{nextStats.bonusMaxHp}
                            </span>
                          </span>
                        </div>
                      )}
                      {(currStats.bonusMaxCp > 0 || nextStats.bonusMaxCp > 0) && (
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Maks CP</span>
                          <span>
                            <strong className="text-[#0F172A]">+{currStats.bonusMaxCp}</strong>
                            <span className="font-bold text-[#15803D]">
                              {' '}
                              → +{nextStats.bonusMaxCp}
                            </span>
                          </span>
                        </div>
                      )}
                      {nextStats.bonusSpeed > currStats.bonusSpeed && (
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Kecepatan</span>
                          <span>
                            <strong className="text-[#0F172A]">+{currStats.bonusSpeed}</strong>
                            <span className="font-bold text-[#15803D]">
                              {' '}
                              → +{nextStats.bonusSpeed}
                            </span>
                          </span>
                        </div>
                      )}
                      {nextStats.bonusCrit > currStats.bonusCrit && (
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Peluang Kritis</span>
                          <span>
                            <strong className="text-[#0F172A]">+{currStats.bonusCrit}%</strong>
                            <span className="font-bold text-[#15803D]">
                              {' '}
                              → +{nextStats.bonusCrit}%
                            </span>
                          </span>
                        </div>
                      )}
                      {nextStats.bonusDodge > currStats.bonusDodge && (
                        <div className="flex justify-between">
                          <span className="text-[#475569]">Peluang Hindar</span>
                          <span>
                            <strong className="text-[#0F172A]">+{currStats.bonusDodge}%</strong>
                            <span className="font-bold text-[#15803D]">
                              {' '}
                              → +{nextStats.bonusDodge}%
                            </span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-[#E6EDF6] pt-3">
                    <SakugaButton
                      variant="primary"
                      size="sm"
                      sparkOnClick
                      sparkTheme="emas"
                      disabled={profile.gold < cost1}
                      onClick={() => enhanceEquipment(eq, 1)}
                      className="flex-1 whitespace-nowrap"
                    >
                      Tempa +1 ({cost1.toLocaleString('id-ID')}G)
                    </SakugaButton>
                    <SakugaButton
                      variant="cedar"
                      size="sm"
                      sparkOnClick
                      sparkTheme="emas"
                      disabled={profile.gold < cost5}
                      onClick={() => enhanceEquipment(eq, 5)}
                      className="flex-1 whitespace-nowrap text-[#FDE047]"
                    >
                      Tempa +5 ({cost5.toLocaleString('id-ID')}G)
                    </SakugaButton>
                  </div>
                </MotionCard>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 5: INTERACTIVE 3/4 CEL-SHADED GEAR VISUALIZER */}
      {section === 'visualizer' && (
        <GearVisualizerPanel
          profile={virtualPreviewProfile}
          externalTierOverrides={previewTierOverrides}
          onExternalTierOverridesChange={setPreviewTierOverrides}
        />
      )}
    </ModalShell>
  );
};
