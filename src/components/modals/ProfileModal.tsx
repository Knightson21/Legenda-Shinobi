import React, { useState } from 'react';
import { LogOut, RotateCcw, Sparkles } from 'lucide-react';
import {
  BLOODLINE_BY_ID,
  ELEMENT_INFO,
  EQUIPMENT_BY_ID,
  MATERIAL_CATALOG,
} from '../../game/catalog';
import {
  computeNinjaStats,
  resolvePlayerOutfitColors,
  xpForNextLevel,
} from '../../game/engine';
import { soundFx } from '../../game/sound';
import type { ElementType, EquipmentSlot, NinjaProfile } from '../../game/types';
import { AppearanceCustomizerTabs } from '../sprites/AppearanceCustomizerTabs';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ShinobiBustPortrait } from '../sprites/ShinobiBustPortrait';
import { PixiCharacterAuraCanvas } from '../pixi/PixiCharacterAuraCanvas';
import { ModalShell } from '../ui/ModalShell';
import {
  AnimatedCounter,
  SakugaButton,
  useVfx,
  VFX_QUALITY_LABELS,
  VISUAL_MODE_LABELS,
  type CharacterVisualMode,
  type VfxQuality,
} from '../vfx';

interface ProfileModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onReturnToTitle: () => void;
  onClose: () => void;
}

const ATTR_ELEMENTS: ElementType[] = ['api', 'air', 'petir', 'angin', 'tanah'];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onUpdateProfile,
  onReturnToTitle,
  onClose,
}) => {
  const {
    quality,
    setQuality,
    prefersReducedMotion,
    pushToast,
    characterVisualMode,
    setCharacterVisualMode,
  } = useVfx();
  const [tab, setTab] = useState<'atribut' | 'tas' | 'penampilan'>('atribut');
  const [portraitMode, setPortraitMode] = useState<'rig' | 'bust'>('rig');
  const stats = computeNinjaStats(profile);
  const weapon = EQUIPMENT_BY_ID[profile.equipped.senjata];
  const back = EQUIPMENT_BY_ID[profile.equipped.punggung];
  const outfitColors = resolvePlayerOutfitColors(profile);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;

  const addAttr = (el: ElementType, amount: number) => {
    const actual = Math.min(amount, profile.freeAttributePoints);
    if (actual <= 0) return;
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      freeAttributePoints: profile.freeAttributePoints - actual,
      attributes: {
        ...profile.attributes,
        [el]: profile.attributes[el] + actual,
      },
    });
  };

  const resetAttributes = () => {
    const totalAllocated =
      profile.attributes.api +
      profile.attributes.air +
      profile.attributes.petir +
      profile.attributes.angin +
      profile.attributes.tanah;
    if (totalAllocated === 0) return;
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      freeAttributePoints: profile.freeAttributePoints + totalAllocated,
      attributes: { api: 0, air: 0, petir: 0, angin: 0, tanah: 0 },
    });
    pushToast({
      title: 'Poin Atribut Direset',
      description: `${totalAllocated} poin dikembalikan ke cadangan bebas.`,
      tone: 'info',
    });
  };

  const equipGear = (slot: EquipmentSlot, id: string) => {
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      equipped: {
        ...profile.equipped,
        [slot]: id,
      },
    });
    const item = EQUIPMENT_BY_ID[id];
    if (item) {
      pushToast({
        title: 'Perlengkapan Dipasang',
        description: `${item.name} kini aktif dipakai.`,
        tone: 'sukses',
      });
    }
  };

  return (
    <ModalShell
      title={`Profil Shinobi — ${profile.name}`}
      subtitle={`${profile.rank} Level ${profile.level} · Elemen ${ELEMENT_INFO[profile.primaryElement].name}${bloodline ? ` · ${bloodline.name}` : ''}`}
      onClose={onClose}
      rightSlot={
        <SakugaButton
          variant="cedar"
          size="sm"
          onClick={() => {
            soundFx.playClick();
            onReturnToTitle();
          }}
        >
          <LogOut className="h-3.5 w-3.5" />
          Ganti Slot
        </SakugaButton>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 3/4 Blueprint Character Summary */}
        <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#475569]">Tampilan Karakter 3/4</span>
            <div className="flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
              {(
                [
                  { id: 'rig', label: 'Full-Body' },
                  { id: 'bust', label: 'Bust-Up' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setPortraitMode(m.id);
                  }}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    portraitMode === m.id
                      ? 'bg-[#1E1614] text-[#FDE047]'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="blueprint-grid-bg relative flex flex-col items-center overflow-hidden rounded-xl border border-[#CBD5E1] py-3">
            <PixiCharacterAuraCanvas
              element={profile.primaryElement}
              bloodlineColor={bloodline?.color}
              intensity="halus"
              className="z-[1]"
            />
            <div className="relative z-10 flex w-full flex-col items-center justify-center">
              {portraitMode === 'rig' ? (
                <div className="relative flex w-full items-center justify-center">
                  <ShinobiSprite
                    appearance={profile.appearance}
                    element={profile.primaryElement}
                    outfitPrimary={outfitColors.primary}
                    outfitAccent={outfitColors.accent}
                    weaponStyle={weapon?.visualWeapon}
                    backStyle={back?.visualBack}
                    bloodlineColor={bloodline?.color}
                    size={208}
                  />
                  <div className="absolute right-2 bottom-0 flex flex-col items-center rounded-lg border border-[#1E1614] bg-[#FAF3E4]/95 p-1 shadow">
                    <ShinobiSprite
                      appearance={profile.appearance}
                      element={profile.primaryElement}
                      portraitOnly
                      staticPreview
                      size={58}
                    />
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border-2 border-[#1E1614] shadow-md">
                  <ShinobiBustPortrait
                    appearance={profile.appearance}
                    element={profile.primaryElement}
                    outfitPrimary={outfitColors.primary}
                    outfitAccent={outfitColors.accent}
                    bloodlineColor={bloodline?.color}
                    expression="serius"
                    size={194}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 text-center">
            <div className="font-display text-xl font-bold text-[#0F172A]">
              {profile.name}
            </div>
            <div className="text-xs font-semibold text-[#475569]">
              {profile.rank} · Lv.{profile.level} ({profile.xp}/{xpForNextLevel(profile.level)} XP)
            </div>
          </div>

          <div className="mt-4 space-y-1.5 border-t border-[#E2E8F0] pt-3 text-xs text-[#334155]">
            <div className="flex justify-between">
              <span>Maks HP</span>
              <AnimatedCounter value={stats.maxHp} className="font-bold text-[#DC2626]" />
            </div>
            <div className="flex justify-between">
              <span>Maks Chakra (CP)</span>
              <AnimatedCounter value={stats.maxCp} className="font-bold text-[#0284C7]" />
            </div>
            <div className="flex justify-between">
              <span>Daya Serang</span>
              <AnimatedCounter value={stats.attack} className="font-bold text-[#0F172A]" />
            </div>
            <div className="flex justify-between">
              <span>Pertahanan</span>
              <AnimatedCounter value={stats.defense} className="font-bold text-[#0F172A]" />
            </div>
            <div className="flex justify-between">
              <span>Kecepatan Giliran</span>
              <AnimatedCounter value={stats.speed} className="font-bold text-[#0F172A]" />
            </div>
            <div className="flex justify-between">
              <span>Peluang Kritis</span>
              <AnimatedCounter value={stats.critChance} suffix="%" className="font-bold text-[#0F172A]" />
            </div>
            <div className="flex justify-between">
              <span>Peluang Hindaran</span>
              <AnimatedCounter value={stats.dodgeChance} suffix="%" className="font-bold text-[#0F172A]" />
            </div>
          </div>

          {/* Character Visual Style Switcher (PixiJS 3/4 Rig vs Optional Splash HD) */}
          <div className="mt-4 border-t border-[#E2E8F0] pt-3">
            <div className="text-xs font-bold text-[#0F172A]">Gaya Visual Karakter</div>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-[#E6EDF6] p-1">
              {(['pixi_rig', 'anime_hd'] as CharacterVisualMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setCharacterVisualMode(mode);
                    pushToast({
                      title: `Visual: ${VISUAL_MODE_LABELS[mode]}`,
                      description:
                        mode === 'pixi_rig'
                          ? 'Full-Body Anime Rig 3/4 transparan + efek WebGL PixiJS aktif.'
                          : 'Ilustrasi Splash Art HD opsional diaktifkan sebagai tampilan alternatif.',
                      tone: 'info',
                    });
                  }}
                  className={`rounded-md py-1.5 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    characterVisualMode === mode
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#334155] hover:bg-white'
                  }`}
                >
                  {mode === 'pixi_rig' ? 'Rig 3/4 PixiJS' : 'Splash HD'}
                </button>
              ))}
            </div>
          </div>

          {/* Sakuga VFX Intensity Controls */}
          <div className="mt-4 border-t border-[#E2E8F0] pt-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
              <Sparkles className="h-3.5 w-3.5 text-[#DC2626]" />
              <span>Intensitas Sakuga VFX</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-[#E6EDF6] p-1">
              {(['penuh', 'ringan', 'nonaktif'] as VfxQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    setQuality(q);
                    pushToast({
                      title: `Sakuga VFX: ${VFX_QUALITY_LABELS[q]}`,
                      description:
                        q === 'penuh'
                          ? 'Semua impact frame, shockwave, dan partikel aktif.'
                          : q === 'ringan'
                          ? 'Efek halus tanpa guncangan layar keras.'
                          : 'Efek gerak dinonaktifkan untuk kenyamanan maksimal.',
                      tone: 'info',
                    });
                  }}
                  className={`rounded-md py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                    quality === q
                      ? 'bg-[#1E1614] text-[#FDE047]'
                      : 'text-[#334155] hover:bg-white'
                  }`}
                >
                  {VFX_QUALITY_LABELS[q]}
                </button>
              ))}
            </div>
            {prefersReducedMotion && (
              <p className="mt-1.5 text-[11px] leading-snug text-[#854D0E]">
                Mode Reduce Motion sistem aktif — efek gerak otomatis dinonaktifkan.
              </p>
            )}
          </div>
        </div>

        {/* Right Tabs: Atribut, Perlengkapan, Penampilan */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap gap-2 border-b border-[#CBD5E1] pb-3">
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setTab('atribut');
              }}
              className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === 'atribut' ? 'bg-[#1E1614] text-[#FDE047]' : 'bg-[#E6EDF6] text-[#0F172A]'
              }`}
            >
              Poin Atribut ({profile.freeAttributePoints} Tersedia)
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setTab('tas');
              }}
              className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === 'tas' ? 'bg-[#1E1614] text-[#FDE047]' : 'bg-[#E6EDF6] text-[#0F172A]'
              }`}
            >
              Perlengkapan &amp; Material
            </button>
            <button
              type="button"
              onClick={() => {
                soundFx.playClick();
                setTab('penampilan');
              }}
              className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === 'penampilan' ? 'bg-[#1E1614] text-[#FDE047]' : 'bg-[#E6EDF6] text-[#0F172A]'
              }`}
            >
              Penampilan
            </button>
          </div>

          {tab === 'atribut' ? (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#0F172A]">
                  Poin Atribut Bebas:{' '}
                  <span className="font-mono-num text-[#DC2626]">
                    {profile.freeAttributePoints}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetAttributes}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-[#DCE6F2] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Poin (Gratis)
                </button>
              </div>

              {ATTR_ELEMENTS.map((el) => {
                const info = ELEMENT_INFO[el];
                const val = profile.attributes[el];
                return (
                  <div
                    key={el}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-bold" style={{ color: info.color }}>
                          Elemen {info.name}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#0F172A]">
                          {val} poin
                        </span>
                      </div>
                      <div className="text-xs text-[#475569]">{info.statHint}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <SakugaButton
                        variant="primary"
                        size="sm"
                        sparkOnClick
                        sparkTheme={el}
                        disabled={profile.freeAttributePoints < 1}
                        onClick={() => addAttr(el, 1)}
                        className="font-mono-num"
                      >
                        +1
                      </SakugaButton>
                      <SakugaButton
                        variant="cedar"
                        size="sm"
                        sparkOnClick
                        sparkTheme={el}
                        disabled={profile.freeAttributePoints < 1}
                        onClick={() => addAttr(el, 5)}
                        className="font-mono-num"
                      >
                        +5
                      </SakugaButton>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : tab === 'penampilan' ? (
            <div className="mt-4">
              <AppearanceCustomizerTabs
                appearance={profile.appearance}
                element={profile.primaryElement}
                hasCustomCostumeEquipped={profile.equipped.kostum !== 'c_seragam_genin'}
                onChange={(nextAppearance) =>
                  onUpdateProfile({
                    ...profile,
                    appearance: nextAppearance,
                  })
                }
              />
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {(['senjata', 'kostum', 'punggung'] as EquipmentSlot[]).map((slot) => {
                const ownedInSlot = profile.ownedEquipmentIds
                  .map((id) => EQUIPMENT_BY_ID[id])
                  .filter((e) => e && e.slot === slot);

                return (
                  <div key={slot}>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                      {slot} Dimiliki
                    </h4>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {ownedInSlot.map((eq) => {
                        const active = profile.equipped[slot] === eq.id;
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            onClick={() => equipGear(slot, eq.id)}
                            className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                                : 'border-[#CBD5E1] bg-white hover:bg-[#E6EDF6]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                              <span>{eq.name}</span>
                              {active && <span className="text-[#15803D]">Dipakai</span>}
                            </div>
                            <div className="mt-1 font-mono-num text-[11px] text-[#475569]">
                              +{eq.bonusDamage} ATK · +{eq.bonusMaxHp} HP · +{eq.bonusMaxCp} CP
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                  Kantong Material Boss
                </h4>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {MATERIAL_CATALOG.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#0F172A]">{m.name}</span>
                      <span className="font-mono-num font-bold text-[#B45309]">
                        {profile.materials[m.id] ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};
