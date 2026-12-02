import React, { useMemo, useState } from 'react';
import {
  Check,
  FlipHorizontal2,
  RotateCcw,
  Save,
  Shirt,
  Sparkles,
  Swords,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  EYE_COLOR_SWATCHES,
  SKIN_COLOR_SWATCHES,
  normalizeAppearance,
} from '../../game/customization';
import {
  computeNinjaStats,
  resolvePlayerEquipmentVisuals,
} from '../../game/engine';
import {
  NINJA_SAGA_COSTUME_BY_ID,
  NINJA_SAGA_HAIR_BY_ID,
  resolveNinjaSagaCostumeId,
  resolveNinjaSagaHairId,
} from '../../game/ninjaSagaAssetCatalog';
import { resolveEquipmentById } from '../../game/customEquipmentSystem';
import {
  getEnhancedEquipmentStats,
  getEquipmentPlusLevel,
} from '../../game/reincarnationSystem';
import { soundFx } from '../../game/sound';
import type {
  AppearanceConfig,
  EquipmentDef,
  NinjaProfile,
} from '../../game/types';
import { EquipmentItemIcon } from '../sprites/EquipmentItemIcon';
import { NinjaSagaCatalogPicker } from '../sprites/NinjaSagaCatalogPicker';
import { ShinobiBustPortrait } from '../sprites/ShinobiBustPortrait';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import type { RigAnimState } from '../sprites/shinobiRigEngine';

interface RumahStudioModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

type StudioTabId = 'baju' | 'senjata' | 'rambut';

const POSE_BUTTONS: { id: RigAnimState; label: string }[] = [
  { id: 'stand', label: 'Tegak' },
  { id: 'idle', label: 'Kuda-Kuda' },
  { id: 'walk', label: 'Jalan' },
  { id: 'run', label: 'Lari Ninja' },
  { id: 'attack', label: 'Serang' },
  { id: 'spin_kick', label: 'Tendang' },
  { id: 'backhop', label: 'Mundur' },
  { id: 'guard_seal', label: 'Segel' },
  { id: 'sky_summon', label: 'Jurus' },
];

export const RumahStudioModal: React.FC<RumahStudioModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTabId>('baju');
  const [draftAppearance, setDraftAppearance] = useState<AppearanceConfig>(() =>
    normalizeAppearance(profile.appearance)
  );
  const [draftBodyId, setDraftBodyId] = useState<string>(profile.equipped.badan);
  const [draftWeaponId, setDraftWeaponId] = useState<string>(profile.equipped.senjata);

  // Studio always defaults to upright classic Ninja Saga standing pose ('stand')
  const [previewPose, setPreviewPose] = useState<RigAnimState>('stand');
  const [facing, setFacing] = useState<'right' | 'left'>('right');
  const [zoom, setZoom] = useState<number>(1.05);
  const [toast, setToast] = useState<string | null>(null);

  const previewProfile = useMemo<NinjaProfile>(
    () => ({
      ...profile,
      appearance: draftAppearance,
      equipped: {
        ...profile.equipped,
        badan: draftBodyId,
        senjata: draftWeaponId,
      },
    }),
    [profile, draftAppearance, draftBodyId, draftWeaponId]
  );

  const previewVisuals = useMemo(
    () => resolvePlayerEquipmentVisuals(previewProfile),
    [previewProfile]
  );
  const previewStats = useMemo(
    () => computeNinjaStats(previewProfile),
    [previewProfile]
  );

  const ownedEquipment = useMemo<EquipmentDef[]>(
    () =>
      profile.ownedEquipmentIds
        .map((id) => resolveEquipmentById(profile, id))
        .filter((eq): eq is EquipmentDef => eq !== undefined),
    [profile]
  );

  const ownedBodies = useMemo(
    () => ownedEquipment.filter((e) => e.slot === 'badan'),
    [ownedEquipment]
  );
  const ownedWeapons = useMemo(
    () => ownedEquipment.filter((e) => e.slot === 'senjata'),
    [ownedEquipment]
  );

  const activeCostume =
    NINJA_SAGA_COSTUME_BY_ID[
      resolveNinjaSagaCostumeId(draftAppearance.ninjaSagaCostumeId, draftAppearance.gender)
    ];
  const activeHair =
    NINJA_SAGA_HAIR_BY_ID[
      resolveNinjaSagaHairId(
        draftAppearance.ninjaSagaHairId,
        draftAppearance.gender,
        draftAppearance.hairStyle
      )
    ];
  const equippedBodyDef = resolveEquipmentById(previewProfile, draftBodyId);
  const equippedWeaponDef = resolveEquipmentById(previewProfile, draftWeaponId);

  const isDirty = useMemo(() => {
    const baseApp = JSON.stringify(normalizeAppearance(profile.appearance));
    const curApp = JSON.stringify(draftAppearance);
    return (
      baseApp !== curApp ||
      draftBodyId !== profile.equipped.badan ||
      draftWeaponId !== profile.equipped.senjata
    );
  }, [profile, draftAppearance, draftBodyId, draftWeaponId]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const handleSave = () => {
    soundFx.playCoin();
    onUpdateProfile({
      ...profile,
      appearance: draftAppearance,
      equipped: {
        ...profile.equipped,
        badan: draftBodyId,
        senjata: draftWeaponId,
      },
    });
    showToast('Baju, senjata, dan gaya Ninja Saga tersimpan!');
  };

  const handleReset = () => {
    soundFx.playClick();
    setDraftAppearance(normalizeAppearance(profile.appearance));
    setDraftBodyId(profile.equipped.badan);
    setDraftWeaponId(profile.equipped.senjata);
    setPreviewPose('stand');
    showToast('Dikembalikan ke setelan terakhir.');
  };

  const renderEquipCard = (item: EquipmentDef, isEquipped: boolean, onEquip: () => void) => {
    const plusLv = getEquipmentPlusLevel(profile, item.id);
    const enhanced = getEnhancedEquipmentStats(item, plusLv);
    const statParts: string[] = [];
    if (enhanced.bonusDamage > 0) statParts.push(`ATK +${enhanced.bonusDamage}`);
    if (enhanced.bonusMaxHp > 0) statParts.push(`HP +${enhanced.bonusMaxHp}`);
    if (enhanced.bonusMaxCp > 0) statParts.push(`CP +${enhanced.bonusMaxCp}`);
    if (enhanced.bonusCrit > 0) statParts.push(`CRIT +${enhanced.bonusCrit}%`);
    if (enhanced.bonusDodge > 0) statParts.push(`HND +${enhanced.bonusDodge}%`);
    if (enhanced.bonusSpeed > 0) statParts.push(`SPD +${enhanced.bonusSpeed}`);

    return (
      <div key={item.id} className="group flex flex-col items-center">
        <button
          type="button"
          onClick={onEquip}
          className={`relative flex h-20 w-full items-center justify-center overflow-hidden rounded-lg border-2 border-[#1A120B] p-1 transition-transform duration-150 hover:scale-[1.02] cursor-pointer ${
            isEquipped
              ? 'bg-gradient-to-b from-[#3B82A6] to-[#1D4E6B] ring-2 ring-[#FACC15]'
              : 'bg-gradient-to-b from-[#2E5D7A] to-[#1B3A4D]'
          }`}
          title={`${item.name} — ${statParts.join(' · ')}`}
        >
          <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded border border-[#1A120B]/70 bg-gradient-to-b from-[#FFF6D6] via-[#F7D774] to-[#D99B26]">
            <span className="pointer-events-none absolute left-1 top-0.5 font-mono-num text-[9px] font-extrabold text-[#1A120B] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
              Lv.{item.minLevel}
            </span>
            {plusLv > 0 && (
              <span className="pointer-events-none absolute right-1 top-0.5 font-mono-num text-[9px] font-black text-[#B91C1C] drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
                +{plusLv}
              </span>
            )}
            <EquipmentItemIcon equipment={item} plusLevel={plusLv} size={50} />
          </div>
        </button>

        <div className="mt-1 w-full text-center">
          <div className="truncate text-[10px] font-extrabold text-[#2B190B] leading-tight">
            {item.name}
          </div>
          <div className="truncate font-mono-num text-[9px] font-semibold text-[#5C3A21]">
            {statParts.slice(0, 2).join(' · ') || 'Standar'}
          </div>
          <button
            type="button"
            onClick={onEquip}
            className={`mt-1 w-full rounded border-2 border-[#1A120B] py-0.5 text-[10px] font-extrabold tracking-tight transition-all cursor-pointer whitespace-nowrap ${
              isEquipped
                ? 'border-[#1E3A5F] bg-[#DBEAFE] text-[#1D4ED8] shadow-inner'
                : 'bg-gradient-to-b from-[#DF4937] via-[#C13020] to-[#921D11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-110'
            }`}
          >
            {isEquipped ? 'Terpasang' : 'Pasang'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4 backdrop-blur-xs">
      <div className="relative flex h-[92vh] max-h-[760px] w-full max-w-[1060px] flex-col overflow-hidden rounded-2xl border-[3px] border-[#1A120B] bg-gradient-to-b from-[#EBD3AA] via-[#E1C291] to-[#CCA46E] shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Classic Ninja Saga Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-[#1A120B] bg-gradient-to-b from-[#7B4B27] via-[#5E381B] to-[#432612] px-4 py-2.5 text-[#FEF3C7]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#3B82A6] to-[#1D4E6B] text-[#FDE047] shadow-inner">
              <Shirt className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-black tracking-wide text-[#FEF3C7] drop-shadow-[0_2px_0_#1A120B] leading-tight">
                Lemari Baju & Senjata Shinobi
              </h2>
              <p className="truncate text-[11px] font-medium text-[#F5D6A3]">
                Kustomisasi fokus pada Baju, Senjata, dan Rambut klasik Ninja Saga agar animasi tetap luwes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDirty && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A120B] bg-[#EBD3AA] px-2.5 py-1.5 text-xs font-extrabold text-[#3A2315] hover:bg-[#FFF5DF] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1A120B] bg-gradient-to-b from-[#DF4937] via-[#C13020] to-[#921D11] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-110 cursor-pointer whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                onClose();
              }}
              aria-label="Tutup Studio"
              className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1A120B] bg-gradient-to-b from-[#EF4444] to-[#B91C1C] text-white shadow-md hover:brightness-110 cursor-pointer"
            >
              <X className="h-4 w-4 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* Toast Banner */}
        {toast && (
          <div className="pointer-events-none absolute left-1/2 top-16 z-30 -translate-x-1/2 rounded-lg border-2 border-[#1A120B] bg-[#166534] px-3.5 py-1.5 text-xs font-extrabold text-[#FEF3C7] shadow-lg flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5" />
            {toast}
          </div>
        )}

        {/* Main Two-Column Classic Ninja Saga Gear Layout */}
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1.28fr_0.92fr] gap-3 p-3 overflow-hidden">
          {/* LEFT COLUMN: 3 Clean Tabs (Baju / Senjata / Rambut & Wajah) */}
          <div className="flex min-h-0 flex-col rounded-xl border-2 border-[#54341C] bg-[#DFC496]/90 p-3 shadow-inner">
            {/* Classic Folder Tabs */}
            <div className="mb-2.5 flex items-center gap-1.5 border-b-2 border-[#8A653E] pb-2">
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setActiveTab('baju');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1A120B] px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'baju'
                    ? 'bg-[#54341C] text-[#FDE047] shadow-xs'
                    : 'bg-[#F5E6C8] text-[#3A2315] hover:bg-[#FFF8E7]'
                }`}
              >
                <Shirt className="h-3.5 w-3.5" />
                Baju & Kostum
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setActiveTab('senjata');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1A120B] px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'senjata'
                    ? 'bg-[#54341C] text-[#FDE047] shadow-xs'
                    : 'bg-[#F5E6C8] text-[#3A2315] hover:bg-[#FFF8E7]'
                }`}
              >
                <Swords className="h-3.5 w-3.5" />
                Senjata ({ownedWeapons.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setActiveTab('rambut');
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1A120B] px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'rambut'
                    ? 'bg-[#54341C] text-[#FDE047] shadow-xs'
                    : 'bg-[#F5E6C8] text-[#3A2315] hover:bg-[#FFF8E7]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Rambut & Wajah
              </button>
            </div>

            {/* Tab Content */}
            <div className="shinobi-scroll min-h-0 flex-1 overflow-y-auto pr-1 space-y-3">
              {activeTab === 'baju' && (
                <>
                  {/* Visual Costume (18 Original Ninja Saga PNG Sets) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-[#3A2315]">
                      <span>18 Kostum Asli Ninja Saga (Visual Baju)</span>
                      <span className="text-[#7C4A22]">{activeCostume?.name}</span>
                    </div>
                    <NinjaSagaCatalogPicker
                      appearance={draftAppearance}
                      onChangeAppearance={setDraftAppearance}
                      layout="studio"
                      initialSection="kostum"
                    />
                  </div>

                  {/* Owned Stat-Bearing Body Armor (Slot Baju) */}
                  <div className="space-y-1.5 border-t-2 border-[#B89362] pt-2.5">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-[#3A2315]">
                      <span>Baju Tempur Dimiliki ({ownedBodies.length})</span>
                      <span className="text-[#7C4A22]">
                        Aktif: {equippedBodyDef?.name ?? '-'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 rounded-lg border-2 border-[#8A653E] bg-[#D4B382]/75 p-2">
                      {ownedBodies.map((item) =>
                        renderEquipCard(item, draftBodyId === item.id, () => {
                          soundFx.playClick();
                          setDraftBodyId(item.id);
                        })
                      )}
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'senjata' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-[#3A2315]">
                    <span>Koleksi Senjata Shinobi</span>
                    <span className="text-[#7C4A22]">
                      Terpasang: {equippedWeaponDef?.name ?? '-'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 rounded-lg border-2 border-[#8A653E] bg-[#D4B382]/75 p-2.5">
                    {ownedWeapons.map((item) =>
                      renderEquipCard(item, draftWeaponId === item.id, () => {
                        soundFx.playClick();
                        setDraftWeaponId(item.id);
                      })
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'rambut' && (
                <div className="space-y-3">
                  <NinjaSagaCatalogPicker
                    appearance={draftAppearance}
                    onChangeAppearance={setDraftAppearance}
                    layout="studio"
                    initialSection="rambut"
                  />

                  {/* Compact Skin Tone & Eye Color Pickers */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-lg border-2 border-[#8A653E] bg-[#F5E6C8] p-2.5">
                    <div>
                      <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5C3A21]">
                        Warna Kulit
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SKIN_COLOR_SWATCHES.map((tone) => (
                          <button
                            key={tone.hex}
                            type="button"
                            onClick={() => {
                              soundFx.playClick();
                              setDraftAppearance((prev) => ({ ...prev, skinColor: tone.hex }));
                            }}
                            title={tone.name}
                            className={`h-6 w-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                              draftAppearance.skinColor === tone.hex
                                ? 'border-[#1A120B] ring-2 ring-[#FACC15]'
                                : 'border-[#5C3A21]'
                            }`}
                            style={{ backgroundColor: tone.hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5C3A21]">
                        Warna Mata
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {EYE_COLOR_SWATCHES.map((eye) => (
                          <button
                            key={eye.hex}
                            type="button"
                            onClick={() => {
                              soundFx.playClick();
                              setDraftAppearance((prev) => ({ ...prev, eyeColor: eye.hex }));
                            }}
                            title={eye.name}
                            className={`h-6 w-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                              draftAppearance.eyeColor === eye.hex
                                ? 'border-[#1A120B] ring-2 ring-[#FACC15]'
                                : 'border-[#5C3A21]'
                            }`}
                            style={{ backgroundColor: eye.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Classic Recessed Kraft-Tan Full-Body Character Preview Stage */}
          <div className="flex min-h-0 flex-col rounded-xl border-2 border-[#54341C] bg-[#C8A575] p-3 shadow-inner">
            {/* Stage Controls Row */}
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-black text-[#1A120B]">
                  {profile.name}
                </div>
                <div className="truncate text-[10px] font-bold text-[#4E311D]">
                  {activeCostume?.name} · {activeHair?.name}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setZoom((z) => Math.max(0.85, +(z - 0.1).toFixed(2)));
                  }}
                  title="Perkecil"
                  className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#1A120B] bg-[#FAF0D7] text-[#2B190B] hover:bg-white cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setZoom((z) => Math.min(1.3, +(z + 0.1).toFixed(2)));
                  }}
                  title="Perbesar"
                  className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#1A120B] bg-[#FAF0D7] text-[#2B190B] hover:bg-white cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setFacing((f) => (f === 'right' ? 'left' : 'right'));
                  }}
                  title="Balik Arah"
                  className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#1A120B] bg-[#FAF0D7] text-[#2B190B] hover:bg-white cursor-pointer"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Full-Body 6.2H Character Stage + Corner Bust-Up Preview */}
            <div className="relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl border-2 border-[#7C532E] bg-gradient-to-b from-[#D7B98E] via-[#C9A473] to-[#B78E5A]">
              {/* Subtle ground shadow ellipse */}
              <div className="pointer-events-none absolute bottom-6 h-5 w-36 rounded-full bg-[#3A2315]/25 blur-[2px]" />

              {/* Live Bust-Up Portrait Preview (Top-Left Corner) */}
              <div className="absolute left-2.5 top-2.5 z-10 flex flex-col items-center">
                <div className="overflow-hidden rounded-full border-2 border-[#1A120B] bg-[#FAF0D7] shadow-md">
                  <ShinobiBustPortrait
                    appearance={previewVisuals.appearance}
                    element={profile.primaryElement}
                    outfitPrimary={previewVisuals.outfitPrimary}
                    outfitAccent={previewVisuals.outfitAccent}
                    size={54}
                    animated
                  />
                </div>
                <span className="mt-0.5 text-[9px] font-extrabold text-[#3A2315]">
                  Bust-Up
                </span>
              </div>

              {/* Full-Body Rig */}
              <div
                className="transition-transform duration-150"
                style={{ transform: `scale(${zoom})` }}
              >
                <ShinobiSprite
                  appearance={previewVisuals.appearance}
                  element={profile.primaryElement}
                  outfitPrimary={previewVisuals.outfitPrimary}
                  outfitAccent={previewVisuals.outfitAccent}
                  outfitAuraColor={previewVisuals.outfitAuraColor}
                  weaponStyle={previewVisuals.weaponStyle}
                  weaponPrimaryColor={previewVisuals.weaponPrimaryColor}
                  weaponAccentColor={previewVisuals.weaponAccentColor}
                  weaponAuraColor={previewVisuals.weaponAuraColor}
                  weaponTier={previewVisuals.weaponTier}
                  bodyTier={previewVisuals.bodyTier}
                  animState={previewPose}
                  facing={facing}
                  size={238}
                />
              </div>
            </div>

            {/* Pose & Animation Test Strip */}
            <div className="mt-2 space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#3A2315]">
                Uji Pose & Animasi (30 FPS)
              </div>
              <div className="flex flex-wrap gap-1">
                {POSE_BUTTONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setPreviewPose(p.id);
                    }}
                    className={`rounded-md border-2 border-[#1A120B] px-2 py-1 text-[10px] font-extrabold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      previewPose === p.id
                        ? 'bg-[#54341C] text-[#FDE047]'
                        : 'bg-[#FAF0D7] text-[#3A2315] hover:bg-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active 2-Slot Loadout & Stat Bar */}
            <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-lg border-2 border-[#7C532E] bg-[#FAF0D7] px-2.5 py-2 text-[11px]">
              <div className="min-w-0">
                <div className="text-[9px] font-extrabold uppercase text-[#7C4A22]">Slot Baju</div>
                <div className="truncate font-extrabold text-[#1A120B]">
                  {equippedBodyDef?.name ?? '-'}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[9px] font-extrabold uppercase text-[#7C4A22]">Slot Senjata</div>
                <div className="truncate font-extrabold text-[#1A120B]">
                  {equippedWeaponDef?.name ?? '-'}
                </div>
              </div>
              <div className="col-span-2 flex items-center justify-between border-t border-[#D4B382] pt-1.5 font-mono-num text-[10px] font-extrabold text-[#3A2315]">
                <span>HP {previewStats.maxHp}</span>
                <span>CP {previewStats.maxCp}</span>
                <span>ATK {previewStats.attack}</span>
                <span>CRIT {previewStats.critChance}%</span>
                <span>SPD {previewStats.speed}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
