import React, { useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Flame,
  Layers,
  RotateCcw,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import { BLOODLINE_BY_ID } from '../../game/catalog';
import { resolvePlayerEquipmentVisuals } from '../../game/engine';
import {
  GEAR_MATERIAL_TIERS,
  GEAR_TIER_SPECS,
  type GearMaterialTier,
  type GearTierOverrideMap,
} from '../../game/gearVisualizer';
import type { EquipmentSlot, Gender, NinjaProfile } from '../../game/types';
import { EquipmentItemIcon } from '../sprites/EquipmentItemIcon';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import type { RigAnimState } from '../sprites/shinobiRigEngine';
import { soundFx } from '../../game/sound';
import { useVfx } from '../vfx';

interface GearVisualizerPanelProps {
  profile: NinjaProfile;
  /** Optional external tier overrides controlled by parent (e.g. Fitting Room sync) */
  externalTierOverrides?: GearTierOverrideMap;
  onExternalTierOverridesChange?: (next: GearTierOverrideMap) => void;
}

const ORDERED_SLOTS: EquipmentSlot[] = ['kepala', 'badan', 'vambrace', 'greaves', 'senjata'];

const POSE_OPTIONS: { id: RigAnimState; label: string }[] = [
  { id: 'idle', label: 'Siaga' },
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari' },
  { id: 'attack', label: 'Serang' },
  { id: 'cast', label: 'Jurus' },
  { id: 'win', label: 'Menang' },
];

const TIER_ICONS: Record<GearMaterialTier, React.ComponentType<{ className?: string }>> = {
  iron: Shield,
  chakra_infused: Sparkles,
  beast_hide: Flame,
};

/**
 * Interactive 3/4 Cel-Shaded Gear Visualizer Module.
 * Lets players inspect, compare, and mix-and-match Iron, Chakra-Infused, and Beast-Hide
 * silhouettes & procedural SVG textures across all 5 equipment slots while verifying
 * full base-part replacement and non-clipping 3/4 perspective across poses and rig variants.
 */
export const GearVisualizerPanel: React.FC<GearVisualizerPanelProps> = ({
  profile,
  externalTierOverrides,
  onExternalTierOverridesChange,
}) => {
  const { hideHeadgear, toggleHideHeadgear } = useVfx();

  const [localOverrides, setLocalOverrides] = useState<GearTierOverrideMap>({});
  const tierOverrides = externalTierOverrides ?? localOverrides;
  const setTierOverrides = (next: GearTierOverrideMap) => {
    if (onExternalTierOverridesChange) {
      onExternalTierOverridesChange(next);
    } else {
      setLocalOverrides(next);
    }
  };

  const [previewGender, setPreviewGender] = useState<Gender>(profile.appearance.gender);
  const [pose, setPose] = useState<RigAnimState>('idle');
  const [silhouetteMode, setSilhouetteMode] = useState(false);
  const [focusedSlot, setFocusedSlot] = useState<EquipmentSlot>('badan');

  const previewProfile = useMemo<NinjaProfile>(
    () => ({
      ...profile,
      appearance: {
        ...profile.appearance,
        gender: previewGender,
      },
    }),
    [profile, previewGender]
  );

  const visuals = useMemo(
    () => resolvePlayerEquipmentVisuals(previewProfile, tierOverrides),
    [previewProfile, tierOverrides]
  );

  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const focusedVis = visuals.gearProfile.slots[focusedSlot];
  const activeSpec = focusedVis.tierSpec;
  const overrideCount = Object.keys(tierOverrides).length;

  const applyAllTier = (tier: GearMaterialTier | 'auto') => {
    soundFx.playClick();
    if (tier === 'auto') {
      setTierOverrides({});
      return;
    }
    setTierOverrides({
      kepala: tier,
      badan: tier,
      vambrace: tier,
      greaves: tier,
      senjata: tier,
    });
  };

  const setSlotTier = (slot: EquipmentSlot, tier: GearMaterialTier | 'auto') => {
    soundFx.playClick();
    const next = { ...tierOverrides };
    if (tier === 'auto') {
      delete next[slot];
    } else {
      next[slot] = tier;
    }
    setTierOverrides(next);
  };

  const uniformTier: GearMaterialTier | 'mixed' | 'auto' = useMemo(() => {
    if (overrideCount === 0) return 'auto';
    if (overrideCount === 5) {
      const vals = ORDERED_SLOTS.map((s) => tierOverrides[s]);
      if (vals.every((v) => v === vals[0]) && vals[0]) {
        return vals[0];
      }
    }
    return 'mixed';
  }, [overrideCount, tierOverrides]);

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
      {/* LEFT: LIVE 3/4 CEL-SHADED RIG VIEWPORT */}
      <section className="rounded-xl border-2 border-[#1E293B] bg-[#0F172A] p-4 text-[#F8FAFC]">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#FACC15]">
              Gear Visualizer 3/4 (Cel-Shaded)
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              Bandingkan siluet & tekstur Baja Tempa, Tempa Chakra, dan Kulit Monster tanpa clipping.
            </p>
          </div>
          {overrideCount > 0 && (
            <button
              type="button"
              onClick={() => applyAllTier('auto')}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#475569] bg-[#1E293B] px-2.5 py-1 text-[11px] font-bold text-[#F8FAFC] hover:border-[#FACC15] hover:text-[#FACC15] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              Otomatis
            </button>
          )}
        </div>

        {/* Global Tier Selector Strip */}
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => applyAllTier('auto')}
            className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              uniformTier === 'auto'
                ? 'border-[#FACC15] bg-[#1E293B] text-[#FACC15]'
                : 'border-[#334155] bg-[#090D16] text-[#94A3B8] hover:text-white'
            }`}
          >
            Otomatis
          </button>
          {GEAR_MATERIAL_TIERS.map((tier) => {
            const spec = GEAR_TIER_SPECS[tier];
            const Icon = TIER_ICONS[tier];
            const isSelected = uniformTier === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => applyAllTier(tier)}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? tier === 'iron'
                      ? 'border-[#CBD5E1] bg-[#334155] text-white'
                      : tier === 'chakra_infused'
                      ? 'border-[#38BDF8] bg-[#0C4A6E] text-[#E0F2FE]'
                      : 'border-[#F59E0B] bg-[#78350F] text-[#FEF3C7]'
                    : 'border-[#334155] bg-[#090D16] text-[#94A3B8] hover:border-[#64748B] hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3 shrink-0" />
                {spec.englishLabel}
              </button>
            );
          })}
        </div>

        {/* Live 3/4 Stage */}
        <div className="mt-3 rounded-xl border border-[#334155] bg-gradient-to-b from-[#1B263B] to-[#090D16] p-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {/* Gender Rig Variant Switcher */}
            <div className="flex rounded-lg border border-[#334155] bg-[#0F172A] p-0.5">
              {(['pria', 'wanita'] as Gender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setPreviewGender(g);
                  }}
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    previewGender === g
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <User className="h-3 w-3" />
                  {g === 'pria' ? 'Pria' : 'Wanita'}
                </button>
              ))}
            </div>

            {/* Inspection Toggles */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setSilhouetteMode((v) => !v);
                }}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  silhouetteMode
                    ? 'border-[#FACC15] bg-[#713F12]/60 text-[#FEF08A]'
                    : 'border-[#334155] bg-[#0F172A] text-[#94A3B8] hover:text-white'
                }`}
              >
                <Layers className="h-3 w-3" />
                Siluet
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  toggleHideHeadgear();
                }}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  hideHeadgear
                    ? 'border-[#FACC15] bg-[#713F12]/60 text-[#FEF08A]'
                    : 'border-[#334155] bg-[#0F172A] text-[#94A3B8] hover:text-white'
                }`}
              >
                {hideHeadgear ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                Helm
              </button>
            </div>
          </div>

          {/* Articulated 3/4 Shinobi Sprite */}
          <div className="mt-2 flex flex-col items-center justify-center py-2">
            <ShinobiSprite
              appearance={visuals.appearance}
              element={profile.primaryElement}
              outfitPrimary={visuals.outfitPrimary}
              outfitAccent={visuals.outfitAccent}
              outfitAuraColor={visuals.outfitAuraColor}
              headgearPrimaryColor={visuals.headgearPrimaryColor}
              headgearAccentColor={visuals.headgearAccentColor}
              headgearAuraColor={visuals.headgearAuraColor}
              headgearTier={visuals.headgearTier}
              bodyTier={visuals.bodyTier}
              vambraceStyle={visuals.vambraceStyle}
              vambracePrimaryColor={visuals.vambracePrimaryColor}
              vambraceAccentColor={visuals.vambraceAccentColor}
              vambraceAuraColor={visuals.vambraceAuraColor}
              vambraceTier={visuals.vambraceTier}
              greavesStyle={visuals.greavesStyle}
              greavesPrimaryColor={visuals.greavesPrimaryColor}
              greavesAccentColor={visuals.greavesAccentColor}
              greavesAuraColor={visuals.greavesAuraColor}
              greavesTier={visuals.greavesTier}
              weaponStyle={visuals.weaponStyle}
              weaponPrimaryColor={visuals.weaponPrimaryColor}
              weaponAccentColor={visuals.weaponAccentColor}
              weaponAuraColor={visuals.weaponAuraColor}
              weaponTier={visuals.weaponTier}
              bloodlineColor={bloodline?.color}
              reincarnationCount={profile.reincarnation?.count ?? 0}
              animState={pose}
              silhouetteMode={silhouetteMode}
              forceRig
              size={208}
            />
          </div>

          {/* 6-Pose Non-Clipping Animation Verifier */}
          <div className="mt-2 flex flex-wrap justify-center gap-1 border-t border-[#1E293B] pt-2.5">
            {POSE_OPTIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setPose(p.id);
                }}
                className={`rounded px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  pose === p.id
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#0F172A] text-[#94A3B8] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Focused Tier Material Spec Readout */}
        <div className="mt-3 border-t border-[#1E293B] pt-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#FACC15]">
              {activeSpec.name} ({activeSpec.englishLabel})
            </span>
            <div className="flex items-center gap-1.5" aria-label="Palet cel-shading tier">
              <span
                className="h-3.5 w-3.5 rounded-sm border border-white/30"
                style={{ backgroundColor: activeSpec.swatchHighlight }}
                title="Highlight Cel"
              />
              <span
                className="h-3.5 w-3.5 rounded-sm border border-white/30"
                style={{ backgroundColor: activeSpec.swatchPrimary }}
                title="Base Material"
              />
              <span
                className="h-3.5 w-3.5 rounded-sm border border-white/30"
                style={{ backgroundColor: activeSpec.swatchShadow }}
                title="Shadow Cel"
              />
            </div>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">{activeSpec.description}</p>
          <div className="mt-2 space-y-1 text-[11px] text-[#94A3B8]">
            <div>
              <strong className="text-[#E2E8F0]">Tekstur:</strong> {activeSpec.textureDesc}
            </div>
            <div>
              <strong className="text-[#E2E8F0]">Siluet:</strong> {activeSpec.silhouetteDesc}
            </div>
          </div>
        </div>
      </section>

      {/* RIGHT: 5-SLOT PART REPLACEMENT & ANTI-CLIPPING MATRIX */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] pb-2">
          <div>
            <h4 className="font-display text-sm font-extrabold text-[#090D16]">
              Matriks Penggantian Part 5-Slot & Anti-Clipping 3/4
            </h4>
            <p className="text-xs text-[#475569]">
              Setiap slot mengganti bagian dasar karakter secara penuh pada layer Z-order dan koordinat tulang masing-masing.
            </p>
          </div>
          <div className="font-mono-num text-xs font-bold text-[#334155]">
            Iron {visuals.gearProfile.tierCounts.iron} · Chakra{' '}
            {visuals.gearProfile.tierCounts.chakra_infused} · Beast{' '}
            {visuals.gearProfile.tierCounts.beast_hide}
          </div>
        </div>

        <div className="space-y-2.5">
          {ORDERED_SLOTS.map((slot) => {
            const vis = visuals.gearProfile.slots[slot];
            const isFocused = focusedSlot === slot;
            return (
              <div
                key={slot}
                onClick={() => setFocusedSlot(slot)}
                className={`rounded-xl border-2 p-3 transition-colors cursor-pointer ${
                  isFocused
                    ? 'border-[#090D16] bg-[#FFFFFF]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#64748B]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <EquipmentItemIcon
                      equipment={vis.equipment}
                      plusLevel={vis.plusLevel}
                      size={40}
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#475569]">
                        {vis.replacementSpec.slotLabel} · {vis.replacementSpec.zLayerName}
                      </div>
                      <div className="truncate text-sm font-extrabold text-[#090D16]">
                        {vis.equipment?.name ?? 'Perlengkapan Dasar'}
                        {vis.plusLevel > 0 ? ` +${vis.plusLevel}` : ''}
                      </div>
                      <div className="text-[11px] text-[#334155]">
                        Tier Aktif:{' '}
                        <strong className="text-[#090D16]">
                          {vis.tierSpec.name} ({vis.tierSpec.englishLabel})
                        </strong>
                        {vis.isOverridden ? ' · Pratinjau Manual' : ' · Deteksi Otomatis'}
                      </div>
                    </div>
                  </div>

                  {/* Per-Slot Material Tier Switcher */}
                  <div
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSlotTier(slot, 'auto')}
                      className={`rounded-md border px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                        !vis.isOverridden
                          ? 'border-[#090D16] bg-[#090D16] text-[#FACC15]'
                          : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#090D16]'
                      }`}
                    >
                      Auto
                    </button>
                    {GEAR_MATERIAL_TIERS.map((tier) => {
                      const active = vis.isOverridden && vis.activeTier === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setSlotTier(slot, tier)}
                          className={`rounded-md border px-2 py-1 text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                            active
                              ? tier === 'iron'
                                ? 'border-[#334155] bg-[#334155] text-white'
                                : tier === 'chakra_infused'
                                ? 'border-[#0284C7] bg-[#0284C7] text-white'
                                : 'border-[#B45309] bg-[#B45309] text-[#FEF3C7]'
                              : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#090D16]'
                          }`}
                        >
                          {GEAR_TIER_SPECS[tier].shortTag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Part Replacement & Anti-Clipping Details */}
                <div className="mt-2.5 grid gap-1.5 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#334155] sm:grid-cols-2">
                  <div>
                    <strong className="text-[#090D16]">Mengganti Part Dasar:</strong>{' '}
                    {vis.replacementSpec.basePartReplaced}
                  </div>
                  <div>
                    <strong className="text-[#090D16]">Anti-Clipping Guard:</strong>{' '}
                    {vis.replacementSpec.antiClippingGuard}
                  </div>
                  <div>
                    <strong className="text-[#090D16]">Perspektif 3/4:</strong>{' '}
                    {vis.replacementSpec.perspectiveRule}
                  </div>
                  <div>
                    <strong className="text-[#090D16]">Adaptasi Rig:</strong>{' '}
                    {vis.genderAdaptationNote}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
