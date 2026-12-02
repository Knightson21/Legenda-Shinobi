import React, { useState } from 'react';
import { Eye, EyeOff, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import {
  BLOODLINE_BY_ID,
  ELEMENT_INFO,
  MATERIAL_CATALOG,
  PET_BY_ID,
} from '../../game/catalog';
import {
  SLOT_LABELS,
  getEquippedGearPassiveBonuses,
  resolveEquipmentById,
} from '../../game/customEquipmentSystem';
import {
  computeNinjaStats,
  resolvePlayerEquipmentVisuals,
  xpForNextLevel,
} from '../../game/engine';
import { normalizeHuntingProgress } from '../../game/huntingSystem';
import {
  getEnhancedEquipmentStats,
  getEquipmentPlusLevel,
  getPetEnhanceLevel,
  getPetOwnerPassiveBonuses,
  getReincarnationTitle,
} from '../../game/reincarnationSystem';
import { soundFx } from '../../game/sound';
import type { ElementType, EquipmentDef, EquipmentSlot, NinjaProfile } from '../../game/types';
import { AppearanceCustomizerTabs } from '../sprites/AppearanceCustomizerTabs';
import { ElementEmblem } from '../sprites/ElementEmblem';
import { EquipmentItemIcon } from '../sprites/EquipmentItemIcon';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ShinobiBustPortrait } from '../sprites/ShinobiBustPortrait';
import { CharacterConceptStudio } from '../sprites/CharacterConceptStudio';
import { PixiCharacterAuraCanvas } from '../pixi/PixiCharacterAuraCanvas';
import { ModalShell } from '../ui/ModalShell';
import {
  AnimatedCounter,
  SakugaButton,
  useVfx,
  VFX_QUALITY_LABELS,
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
    hideHeadgear,
    toggleHideHeadgear,
  } = useVfx();
  const [tab, setTab] = useState<'atribut' | 'tas' | 'penampilan'>('atribut');
  const [portraitMode, setPortraitMode] = useState<'rig' | 'bust' | 'concept'>('rig');
  const [conceptExpanded, setConceptExpanded] = useState(false);
  const stats = computeNinjaStats(profile);
  const gearVisuals = resolvePlayerEquipmentVisuals(profile);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const reincCount = profile.reincarnation?.count ?? 0;
  const reincTitle = getReincarnationTitle(reincCount);
  const hunting = normalizeHuntingProgress(profile);
  const gearPassives = getEquippedGearPassiveBonuses(profile);
  const activeOwnedPet = profile.activePetSpeciesId
    ? profile.ownedPets.find((p) => p.speciesId === profile.activePetSpeciesId)
    : undefined;
  const activePetSpecies = activeOwnedPet ? PET_BY_ID[activeOwnedPet.speciesId] : undefined;
  const activePetBonus = getPetOwnerPassiveBonuses(activePetSpecies, activeOwnedPet);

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
    const item = resolveEquipmentById(profile, id);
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
        <div
          className={`rounded-xl border border-[#CBD5E1] bg-white p-4 ${
            portraitMode === 'concept' && conceptExpanded ? 'lg:col-span-12' : 'lg:col-span-4'
          }`}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-[#475569]">
              {portraitMode === 'concept' ? 'Studio Konsep Karakter' : 'Tampilan Karakter 3/4'}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex rounded-lg border border-[#CBD5E1] bg-[#E6EDF6] p-0.5">
                {(
                  [
                    { id: 'rig', label: 'Full-Body' },
                    { id: 'bust', label: 'Bust-Up' },
                    { id: 'concept', label: 'Konsep' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundFx.playClick();
                      setPortraitMode(m.id);
                      if (m.id !== 'concept') {
                        setConceptExpanded(false);
                      }
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                      portraitMode === m.id
                        ? 'bg-[#4C2F19] text-[#FDE047]'
                        : 'text-[#5B3D24] hover:text-[#1A120B]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {portraitMode === 'concept' ? (
            <CharacterConceptStudio
              gearVisuals={gearVisuals}
              element={profile.primaryElement}
              bloodlineColor={bloodline?.color}
              reincarnationCount={reincCount}
              characterName={profile.name}
              rankLabel={`${profile.rank} · Lv.${profile.level}`}
              expanded={conceptExpanded}
              onToggleExpand={() => setConceptExpanded((v) => !v)}
            />
          ) : (
            <div className="relative flex flex-col items-center overflow-hidden rounded-xl border-2 border-[#5D3C20] bg-gradient-to-b from-[#D7B789] via-[#CCA673] to-[#BD9460] py-3 shadow-[inset_0_3px_10px_rgba(45,24,10,0.22)]">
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
                      appearance={gearVisuals.appearance}
                      element={profile.primaryElement}
                      outfitPrimary={gearVisuals.outfitPrimary}
                      outfitAccent={gearVisuals.outfitAccent}
                      outfitAuraColor={gearVisuals.outfitAuraColor}
                      headgearPrimaryColor={gearVisuals.headgearPrimaryColor}
                      headgearAccentColor={gearVisuals.headgearAccentColor}
                      headgearAuraColor={gearVisuals.headgearAuraColor}
                      headgearTier={gearVisuals.headgearTier}
                      bodyTier={gearVisuals.bodyTier}
                      vambraceStyle={gearVisuals.vambraceStyle}
                      vambracePrimaryColor={gearVisuals.vambracePrimaryColor}
                      vambraceAccentColor={gearVisuals.vambraceAccentColor}
                      vambraceAuraColor={gearVisuals.vambraceAuraColor}
                      vambraceTier={gearVisuals.vambraceTier}
                      greavesStyle={gearVisuals.greavesStyle}
                      greavesPrimaryColor={gearVisuals.greavesPrimaryColor}
                      greavesAccentColor={gearVisuals.greavesAccentColor}
                      greavesAuraColor={gearVisuals.greavesAuraColor}
                      greavesTier={gearVisuals.greavesTier}
                      weaponStyle={gearVisuals.weaponStyle}
                      weaponPrimaryColor={gearVisuals.weaponPrimaryColor}
                      weaponAccentColor={gearVisuals.weaponAccentColor}
                      weaponAuraColor={gearVisuals.weaponAuraColor}
                      weaponTier={gearVisuals.weaponTier}
                      backStyle={gearVisuals.backStyle}
                      backPrimaryColor={gearVisuals.backPrimaryColor}
                      backAccentColor={gearVisuals.backAccentColor}
                      backAuraColor={gearVisuals.backAuraColor}
                      modularVisuals={gearVisuals.modularVisuals}
                      bloodlineColor={bloodline?.color}
                      reincarnationCount={reincCount}
                      animState="stand"
                      size={208}
                    />
                    <div className="absolute right-2 bottom-1 flex h-[64px] w-[64px] items-center justify-center overflow-hidden rounded-full border-2 border-[#1A120B] bg-gradient-to-b from-[#5E3A1F] to-[#2A170B] shadow-md ring-2 ring-[#C99C59]">
                      <ShinobiSprite
                        appearance={gearVisuals.appearance}
                        element={profile.primaryElement}
                        outfitPrimary={gearVisuals.outfitPrimary}
                        outfitAccent={gearVisuals.outfitAccent}
                        headgearPrimaryColor={gearVisuals.headgearPrimaryColor}
                        headgearAccentColor={gearVisuals.headgearAccentColor}
                        headgearTier={gearVisuals.headgearTier}
                        portraitOnly
                        staticPreview
                        size={66}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border-2 border-[#5D3C20] shadow-md ring-2 ring-[#C99C59]/75">
                    <ShinobiBustPortrait
                      appearance={gearVisuals.appearance}
                      element={profile.primaryElement}
                      outfitPrimary={gearVisuals.outfitPrimary}
                      outfitAccent={gearVisuals.outfitAccent}
                      bloodlineColor={bloodline?.color}
                      expression="serius"
                      size={194}
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-3 text-center">
            <div className="font-display text-xl font-bold text-[#0F172A]">
              {profile.name}
            </div>
            {reincCount > 0 && (
              <div className="text-xs font-extrabold text-[#7E22CE]">
                P{reincCount} · {reincTitle}
              </div>
            )}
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
            <div className="flex justify-between border-t border-[#E2E8F0] pt-1.5">
              <span>Poin Prestige</span>
              <span className="font-mono-num font-bold text-[#7E22CE]">
                {(profile.reincarnation?.jiwaChakra ?? 0).toLocaleString('id-ID')}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Hunter Rank (HR)</span>
              <span className="font-mono-num font-bold text-[#DC2626]">
                HR {hunting.hunterRank}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Rekor Menara Abadi</span>
              <span className="font-mono-num font-bold text-[#B45309]">
                Lantai {profile.towerBestFloor ?? 0}
              </span>
            </div>
            {activeOwnedPet && activePetBonus && (
              <div className="border-t border-[#E2E8F0] pt-1.5">
                <div className="text-[11px] font-bold text-[#0284C7]">
                  Pasif Pet Aktif · {activeOwnedPet.nickname}
                  {getPetEnhanceLevel(activeOwnedPet) > 0
                    ? ` +${getPetEnhanceLevel(activeOwnedPet)}`
                    : ''}
                </div>
                <div className="mt-0.5 text-[11px] text-[#475569]">
                  <strong className="text-[#0F172A]">{activePetBonus.name}:</strong>{' '}
                  <span className="font-mono-num">{activePetBonus.summaryText}</span>
                </div>
              </div>
            )}
            {gearPassives.activeSetBonuses.length > 0 && (
              <div className="border-t border-[#E2E8F0] pt-1.5">
                <div className="text-[11px] font-bold text-[#B45309]">
                  Bonus Set Zirah Monster Aktif
                </div>
                <div className="mt-1 space-y-0.5 text-[11px] text-[#475569]">
                  {gearPassives.activeSetBonuses.map((sb) => (
                    <div key={sb.setId}>
                      <strong className="text-[#0F172A]">
                        {sb.setName} ({sb.piecesEquipped}/5):
                      </strong>{' '}
                      {sb.summary}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {gearPassives.activeSkills.length > 0 && (
              <div className="border-t border-[#E2E8F0] pt-1.5">
                <div className="text-[11px] font-bold text-[#7E22CE]">
                  Pasif Perlengkapan Aktif
                </div>
                <div className="mt-1 space-y-0.5 text-[11px] text-[#475569]">
                  {gearPassives.activeSkills.map((ps, idx) => (
                    <div key={`${ps.id}_${idx}`}>
                      <strong className="text-[#0F172A]">{ps.name}:</strong> {ps.description}
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                      ? 'bg-[#090D16] text-[#FACC15]'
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
              className={`rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === 'atribut'
                  ? 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                  : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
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
              className={`rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === 'tas'
                  ? 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                  : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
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
              className={`rounded-lg border px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
                tab === 'penampilan'
                  ? 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                  : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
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
                        <ElementEmblem category={el} size={18} />
                        <span className="font-display text-sm font-bold" style={{ color: info.color }}>
                          Elemen {info.name}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#090D16]">
                          {val} poin
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-[#475569]">{info.statHint}</div>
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
                hasCustomCostumeEquipped={profile.equipped.badan !== 'b_tunik_pemula'}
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
              {(
                [
                  { slot: 'badan', label: 'Baju Dimiliki' },
                  { slot: 'senjata', label: 'Senjata Dimiliki' },
                ] as { slot: EquipmentSlot; label: string }[]
              ).map(({ slot, label }) => {
                const ownedInSlot = profile.ownedEquipmentIds
                  .map((id) => resolveEquipmentById(profile, id))
                  .filter((e): e is EquipmentDef => Boolean(e && e.slot === slot));

                return (
                  <div key={slot}>
                    <h4 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                      {label}
                    </h4>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {ownedInSlot.map((eq) => {
                        const active = profile.equipped[slot] === eq.id;
                        const plusLv = getEquipmentPlusLevel(profile, eq.id);
                        const eff = getEnhancedEquipmentStats(eq, plusLv);
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            onClick={() => equipGear(slot, eq.id)}
                            className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                                : 'border-[#CBD5E1] bg-white hover:bg-[#E6EDF6]'
                            }`}
                          >
                            <EquipmentItemIcon equipment={eq} plusLevel={plusLv} size={46} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0F172A]">
                                <span className="truncate">
                                  {eq.name}
                                  {plusLv > 0 && (
                                    <span className="ml-1 font-mono-num text-[#B45309]">+{plusLv}</span>
                                  )}
                                </span>
                                {active && <span className="text-[#15803D] shrink-0">Dipakai</span>}
                              </div>
                              <div className="mt-1 font-mono-num text-[11px] text-[#475569]">
                                +{eff.bonusDamage} ATK · +{eff.bonusMaxHp} HP · +{eff.bonusMaxCp} CP
                                {eff.bonusCrit > 0 ? ` · +${eff.bonusCrit}% Crit` : ''}
                                {eff.bonusDodge > 0 ? ` · +${eff.bonusDodge}% Dodge` : ''}
                                {eff.bonusSpeed > 0 ? ` · +${eff.bonusSpeed} Spd` : ''}
                              </div>
                              {eq.passiveSkill && (
                                <div className="mt-0.5 text-[10px] font-bold text-[#7E22CE]">
                                  Pasif: {eq.passiveSkill.name}
                                </div>
                              )}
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
