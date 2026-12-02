import React, { useState } from 'react';
import { Check, Edit3, Flame, Sparkles, X } from 'lucide-react';
import { ELEMENT_INFO, PET_SPECIES_CATALOG } from '../../game/catalog';
import { petXpForNextLevel } from '../../game/engine';
import {
  getBulkPetEnhanceCost,
  getPetEffectiveStats,
  getPetEnhanceLevel,
  getPetOwnerPassiveBonuses,
} from '../../game/reincarnationSystem';
import { soundFx } from '../../game/sound';
import type { NinjaProfile, OwnedPet, PetSpeciesDef } from '../../game/types';
import { PetSprite } from '../sprites/CreatureSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, ImpactButton, MotionCard, SakugaButton, useVfx } from '../vfx';

interface PetShopModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

type PetPreviewPose = 'idle' | 'attack' | 'cast';

export const PetShopModal: React.FC<PetShopModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [notice, setNotice] = useState<string | null>(null);
  const [poseBySpecies, setPoseBySpecies] = useState<Record<string, PetPreviewPose>>({});
  const [previewEvoBySpecies, setPreviewEvoBySpecies] = useState<Record<string, boolean>>({});
  const [editingNicknameId, setEditingNicknameId] = useState<string | null>(null);
  const [nicknameDraft, setNicknameDraft] = useState('');

  const handleAdopt = (species: PetSpeciesDef) => {
    if (profile.ownedPets.some((p) => p.speciesId === species.id)) return;
    if (profile.gold < species.priceGold || profile.level < species.minLevel) return;
    soundFx.playLevelUp();

    const newPet: OwnedPet = {
      speciesId: species.id,
      nickname: species.name.split(' ')[0],
      level: 1,
      xp: 0,
      evolved: false,
      enhanceLevel: 0,
    };

    onUpdateProfile({
      ...profile,
      gold: profile.gold - species.priceGold,
      ownedPets: [...profile.ownedPets, newPet],
      activePetSpeciesId: species.id,
    });
    setNotice(`${species.name} resmi diadopsi dan kini menjadi Pet aktifmu!`);
    pushToast({
      title: 'Pet Baru Diadopsi!',
      description: `${species.name} kini mendampingimu dengan pasif ${species.ownerPassive?.name ?? 'aktif'}.`,
      tone: 'levelup',
    });
  };

  const handleSetActive = (speciesId: string) => {
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      activePetSpeciesId: speciesId,
    });
    setNotice('Pet aktif berhasil diganti — pasif pendamping langsung diterapkan ke stat Shinobi.');
    pushToast({
      title: 'Pet Aktif Diganti',
      description: 'Stat pemilik & pendamping tempur diperbarui.',
      tone: 'info',
    });
  };

  const handleFeedPet = (speciesId: string) => {
    const owned = profile.ownedPets.find((p) => p.speciesId === speciesId);
    if (!owned) return;
    const feedCost = 140 + owned.level * 45;
    if (profile.gold < feedCost) return;

    const xpGain = Math.round(petXpForNextLevel(owned.level) * 0.55);
    let pLevel = owned.level;
    let pXp = owned.xp + xpGain;
    let evolved = owned.evolved;
    let evolvedNow = false;
    let loops = 0;

    while (pXp >= petXpForNextLevel(pLevel) && loops < 100) {
      pXp -= petXpForNextLevel(pLevel);
      pLevel += 1;
      loops += 1;
      if (pLevel >= 10 && !evolved) {
        evolved = true;
        evolvedNow = true;
      }
    }

    if (evolvedNow || pLevel > owned.level) {
      soundFx.playLevelUp();
    } else {
      soundFx.playCoin();
    }

    onUpdateProfile({
      ...profile,
      gold: profile.gold - feedCost,
      ownedPets: profile.ownedPets.map((p) =>
        p.speciesId === speciesId ? { ...p, level: pLevel, xp: pXp, evolved } : p
      ),
    });

    if (evolvedNow) {
      setNotice('Selamat! Pet kamu mencapai Level 10 dan berevolusi ke wujud Tahap 2 (+35% Pasif Pemilik)!');
      pushToast({
        title: 'Evolusi Pet Tahap 2!',
        description: 'Wujud Evolusi aktif! Stat Pet & Pasif Pendamping melonjak drastis.',
        tone: 'levelup',
        durationMs: 4200,
      });
    } else if (pLevel > owned.level) {
      setNotice(`Pet naik ke Level ${pLevel}!`);
      pushToast({
        title: `Pet Naik ke Level ${pLevel}!`,
        description: 'Statistik & potensi jurus Pet semakin kuat.',
        tone: 'levelup',
      });
    } else {
      setNotice(`Pet menerima +${xpGain} XP dari latihan makanan bergizi.`);
    }
  };

  const handleEnhancePet = (species: PetSpeciesDef, qty: number) => {
    const owned = profile.ownedPets.find((p) => p.speciesId === species.id);
    if (!owned) return;
    const currEnhance = getPetEnhanceLevel(owned);
    const totalCost = getBulkPetEnhanceCost(species, currEnhance, qty);
    if (profile.gold < totalCost) return;

    const nextEnhance = currEnhance + qty;
    soundFx.playLevelUp();

    onUpdateProfile({
      ...profile,
      gold: profile.gold - totalCost,
      ownedPets: profile.ownedPets.map((p) =>
        p.speciesId === species.id ? { ...p, enhanceLevel: nextEnhance } : p
      ),
    });

    setNotice(
      `Ikatan Jiwa ${owned.nickname} meningkat menjadi +${nextEnhance}! Stat tempur, aura, Dojo Idle & pasif pemilik menguat.`
    );
    pushToast({
      title: `Ikatan Jiwa Pet +${nextEnhance}`,
      description: `${owned.nickname} kini memancarkan aura ikatan lebih kuat di pertempuran.`,
      tone: 'levelup',
    });
  };

  const handleSaveNickname = (speciesId: string) => {
    const trimmed = nicknameDraft.trim();
    if (!trimmed) {
      setEditingNicknameId(null);
      return;
    }
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      ownedPets: profile.ownedPets.map((p) =>
        p.speciesId === speciesId ? { ...p, nickname: trimmed.slice(0, 18) } : p
      ),
    });
    setEditingNicknameId(null);
    setNotice(`Nama panggilan Pet diperbarui menjadi "${trimmed.slice(0, 18)}".`);
  };

  return (
    <ModalShell
      title="Toko, Kandang & Tempa Ikatan Pet Shinobi"
      subtitle="Adopsi Pet, latih hingga Evolusi Tahap 2 (Lv.10), dan tempa Ikatan Jiwa (+∞) untuk memperkuat tempur, Dojo Idle, serta Pasif Pemilik."
      maxWidthClass="max-w-5xl"
      onClose={onClose}
      rightSlot={
        <div className="font-mono-num text-sm font-bold text-[#FDE047] whitespace-nowrap">
          <AnimatedCounter value={profile.gold} suffix=" Gold" />
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {notice}
        </div>
      )}

      <div className="space-y-4">
        {PET_SPECIES_CATALOG.map((species, idx) => {
          const owned = profile.ownedPets.find((p) => p.speciesId === species.id);
          const isActive = profile.activePetSpeciesId === species.id;
          const unlocked = profile.level >= species.minLevel;
          const feedCost = owned ? 140 + owned.level * 45 : 0;
          const nextXp = owned ? petXpForNextLevel(owned.level) : 100;
          const enhanceLv = getPetEnhanceLevel(owned);
          const enhanceCost1 = getBulkPetEnhanceCost(species, enhanceLv, 1);
          const enhanceCost3 = getBulkPetEnhanceCost(species, enhanceLv, 3);

          const previewEvolved = owned?.evolved ? true : Boolean(previewEvoBySpecies[species.id]);
          const activePose = poseBySpecies[species.id] ?? 'idle';
          const effectiveStats = getPetEffectiveStats(
            species,
            owned ?? {
              speciesId: species.id,
              nickname: species.name,
              level: 1,
              xp: 0,
              evolved: previewEvolved,
              enhanceLevel: 0,
            }
          );
          const ownerBonus = getPetOwnerPassiveBonuses(
            species,
            owned ?? {
              speciesId: species.id,
              nickname: species.name,
              level: 1,
              xp: 0,
              evolved: previewEvolved,
              enhanceLevel: 0,
            }
          );

          const displayName = previewEvolved ? species.evolvedName : species.name;

          return (
            <MotionCard
              key={species.id}
              index={idx}
              className={`rounded-xl border p-4 ${
                isActive
                  ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                  : 'border-[#CBD5E1] bg-white'
              }`}
            >
              <div className="flex flex-col gap-4 lg:flex-row">
                {/* Interactive Live Pet Stage */}
                <div className="flex w-full shrink-0 flex-col items-center justify-between rounded-xl border border-[#1E293B] bg-gradient-to-b from-[#172135] to-[#0B1120] p-3 text-[#F5F7FA] lg:w-52">
                  <div className="flex w-full items-center justify-between text-[11px] font-bold">
                    <span style={{ color: ELEMENT_INFO[species.element].color }}>
                      {ELEMENT_INFO[species.element].name}
                    </span>
                    <span className="font-mono-num text-[#FACC15]">
                      {enhanceLv > 0 ? `Ikatan +${enhanceLv}` : previewEvolved ? 'Tahap 2' : 'Tahap 1'}
                    </span>
                  </div>

                  <div className="my-1 flex h-28 items-center justify-center">
                    <PetSprite
                      visualType={species.visualType}
                      primaryColor={species.primaryColor}
                      accentColor={species.accentColor}
                      evolved={previewEvolved}
                      enhanceLevel={enhanceLv}
                      animState={activePose}
                      size={104}
                    />
                  </div>

                  {/* Interactive Pose & Evolution Preview Controls */}
                  <div className="w-full space-y-1.5">
                    <div className="grid grid-cols-3 gap-1 rounded-md border border-[#334155] bg-[#090D16] p-0.5">
                      {(
                        [
                          { id: 'idle', label: 'Siaga' },
                          { id: 'attack', label: 'Serang' },
                          { id: 'cast', label: 'Jurus' },
                        ] as { id: PetPreviewPose; label: string }[]
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            soundFx.playClick();
                            setPoseBySpecies((prev) => ({ ...prev, [species.id]: p.id }));
                          }}
                          className={`rounded py-0.5 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            activePose === p.id
                              ? 'bg-[#DC2626] text-white'
                              : 'text-[#94A3B8] hover:text-white'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    {!owned?.evolved && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFx.playClick();
                          setPreviewEvoBySpecies((prev) => ({
                            ...prev,
                            [species.id]: !prev[species.id],
                          }));
                        }}
                        className={`w-full rounded-md border py-1 text-[10px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          previewEvolved
                            ? 'border-[#FACC15] bg-[#713F12]/50 text-[#FEF08A]'
                            : 'border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:border-[#FACC15] hover:text-white'
                        }`}
                      >
                        {previewEvolved ? 'Pratinjau: Evolusi Tahap 2' : 'Lihat Wujud Evolusi Lv.10'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Pet Info, Stats, Owner Passive & Skills */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono-num text-xs font-semibold text-[#475569]">
                        Min Lv.{species.minLevel} · Dojo Idle +{effectiveStats.idleBonusPercent}%
                        {owned?.evolved ? ' · Evolusi Tahap 2 Aktif' : ' · Evolusi di Lv.10'}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-2">
                        {editingNicknameId === species.id && owned ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              maxLength={18}
                              value={nicknameDraft}
                              onChange={(e) => setNicknameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveNickname(species.id);
                                if (e.key === 'Escape') setEditingNicknameId(null);
                              }}
                              className="w-40 rounded border border-[#DC2626] bg-white px-2 py-0.5 text-sm font-bold text-[#0F172A] focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveNickname(species.id)}
                              className="rounded border border-[#15803D] bg-[#15803D] p-1 text-white cursor-pointer"
                              aria-label="Simpan nama panggilan"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingNicknameId(null)}
                              className="rounded border border-[#CBD5E1] bg-[#F8FAFC] p-1 text-[#475569] cursor-pointer"
                              aria-label="Batal ubah nama"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <h3 className="font-display text-lg font-bold text-[#0F172A]">
                              {owned ? `${owned.nickname} — ${displayName}` : displayName}
                              {enhanceLv > 0 && (
                                <span className="ml-1.5 font-mono-num text-base font-extrabold text-[#B45309]">
                                  +{enhanceLv}
                                </span>
                              )}
                            </h3>
                            {owned && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundFx.playClick();
                                  setEditingNicknameId(species.id);
                                  setNicknameDraft(owned.nickname);
                                }}
                                title="Ubah nama panggilan Pet"
                                className="rounded p-1 text-[#64748B] hover:bg-[#E6EDF6] hover:text-[#0F172A] cursor-pointer"
                                aria-label="Ubah nama panggilan Pet"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {owned ? (
                      <span className="font-mono-num text-sm font-bold text-[#DC2626] whitespace-nowrap">
                        Lv.{owned.level} ({owned.xp}/{nextXp} XP)
                      </span>
                    ) : (
                      <span className="font-mono-num text-sm font-bold text-[#B45309] whitespace-nowrap">
                        {species.priceGold.toLocaleString('id-ID')} Gold
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-[#475569]">{species.description}</p>

                  {/* Live Battle Stat Strip (Plain Inline Monospace) */}
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-y border-[#E6EDF6] py-2 font-mono-num text-xs">
                    <span className="text-[#334155]">
                      HP <strong className="text-[#DC2626]">{effectiveStats.maxHp}</strong>
                    </span>
                    <span className="text-[#334155]">
                      ATK <strong className="text-[#0F172A]">{effectiveStats.attack}</strong>
                    </span>
                    <span className="text-[#334155]">
                      DEF <strong className="text-[#0F172A]">{effectiveStats.defense}</strong>
                    </span>
                    <span className="text-[#334155]">
                      SPD <strong className="text-[#0284C7]">{effectiveStats.speed}</strong>
                    </span>
                    <span className="text-[#334155]">
                      Kritis <strong className="text-[#B45309]">{effectiveStats.critChance}%</strong>
                    </span>
                    <span className="text-[#334155]">
                      Hindar <strong className="text-[#15803D]">{effectiveStats.dodgeChance}%</strong>
                    </span>
                  </div>

                  {/* Owner Passive Synergy Line */}
                  {ownerBonus && (
                    <div className="mt-2 text-xs text-[#334155]">
                      <span className="font-extrabold text-[#7E22CE]">
                        Pasif Pemilik · {ownerBonus.name}:
                      </span>{' '}
                      <span className="font-mono-num font-bold text-[#0F172A]">
                        {ownerBonus.summaryText}
                      </span>{' '}
                      <span className="text-[11px] text-[#64748B]">
                        (Aktif ke Shinobi saat Pet ini mendampingi; meningkat lewat Evolusi &amp; Tempa Ikatan)
                      </span>
                    </div>
                  )}

                  {/* 4 Skills Grid */}
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {species.skills.map((sk) => {
                      const skillUnlocked = (owned?.level ?? 0) >= sk.unlockLevel;
                      return (
                        <div
                          key={sk.id}
                          className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                            skillUnlocked
                              ? 'border-[#CBD5E1] bg-[#F4F7FB] text-[#0F172A]'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                          }`}
                        >
                          <div className="flex justify-between gap-2 font-bold">
                            <span className="truncate">{sk.name}</span>
                            <span className="font-mono-num shrink-0">Lv.{sk.unlockLevel}</span>
                          </div>
                          <div className="text-[11px]">{sk.description}</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Actions */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E6EDF6] pt-3">
                    {owned ? (
                      <>
                        {!isActive ? (
                          <SakugaButton
                            variant="cedar"
                            size="sm"
                            onClick={() => handleSetActive(species.id)}
                            className="whitespace-nowrap shrink-0"
                          >
                            Jadikan Pet Aktif
                          </SakugaButton>
                        ) : (
                          <span className="pr-1 text-xs font-bold text-[#15803D] whitespace-nowrap">
                            Aktif Mendampingi
                          </span>
                        )}

                        <SakugaButton
                          variant="primary"
                          size="sm"
                          sparkOnClick
                          sparkTheme={species.element}
                          disabled={profile.gold < feedCost}
                          onClick={() => handleFeedPet(species.id)}
                          className="whitespace-nowrap shrink-0"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Latih XP ({feedCost.toLocaleString('id-ID')}G)
                        </SakugaButton>

                        <SakugaButton
                          variant="cedar"
                          size="sm"
                          sparkOnClick
                          sparkTheme="emas"
                          disabled={profile.gold < enhanceCost1}
                          onClick={() => handleEnhancePet(species, 1)}
                          className="whitespace-nowrap shrink-0 text-[#FDE047]"
                        >
                          <Flame className="h-3.5 w-3.5" />
                          Tempa Ikatan +1 ({enhanceCost1.toLocaleString('id-ID')}G)
                        </SakugaButton>

                        <SakugaButton
                          variant="cedar"
                          size="sm"
                          sparkOnClick
                          sparkTheme="emas"
                          disabled={profile.gold < enhanceCost3}
                          onClick={() => handleEnhancePet(species, 3)}
                          className="whitespace-nowrap shrink-0 text-[#FDE047]"
                        >
                          Tempa +3 ({enhanceCost3.toLocaleString('id-ID')}G)
                        </SakugaButton>
                      </>
                    ) : (
                      <ImpactButton
                        theme={species.element}
                        disabled={!unlocked || profile.gold < species.priceGold}
                        onClick={() => handleAdopt(species)}
                        className="px-5 py-2 text-xs whitespace-nowrap"
                      >
                        {unlocked ? 'Adopsi Pet Ini' : `Terbuka di Lv.${species.minLevel}`}
                      </ImpactButton>
                    )}
                  </div>
                </div>
              </div>
            </MotionCard>
          );
        })}
      </div>
    </ModalShell>
  );
};
