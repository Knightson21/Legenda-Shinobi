import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ELEMENT_INFO, PET_SPECIES_CATALOG } from '../../game/catalog';
import { petXpForNextLevel } from '../../game/engine';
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

export const PetShopModal: React.FC<PetShopModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [notice, setNotice] = useState<string | null>(null);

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
    };

    onUpdateProfile({
      ...profile,
      gold: profile.gold - species.priceGold,
      ownedPets: [...profile.ownedPets, newPet],
      activePetSpeciesId: species.id,
    });
    setNotice(`${species.name} resmi diadopsi dan kini menjadi Pet aktifmu!`);
    pushToast({
      title: `Pet Baru Diadopsi!`,
      description: `${species.name} kini mendampingimu di pertempuran & Dojo Idle.`,
      tone: 'levelup',
    });
  };

  const handleSetActive = (speciesId: string) => {
    soundFx.playClick();
    onUpdateProfile({
      ...profile,
      activePetSpeciesId: speciesId,
    });
    setNotice('Pet aktif berhasil diganti.');
    pushToast({
      title: 'Pet Aktif Diganti',
      description: 'Pet baru siap mendampingi pertarungan berikutnya.',
      tone: 'info',
    });
  };

  const handleFeedPet = (speciesId: string) => {
    const owned = profile.ownedPets.find((p) => p.speciesId === speciesId);
    if (!owned || owned.level >= 30) return;
    const feedCost = 140 + owned.level * 45;
    if (profile.gold < feedCost) return;

    const xpGain = Math.round(petXpForNextLevel(owned.level) * 0.55);
    let pLevel = owned.level;
    let pXp = owned.xp + xpGain;
    let evolved = owned.evolved;
    let evolvedNow = false;

    while (pXp >= petXpForNextLevel(pLevel) && pLevel < 30) {
      pXp -= petXpForNextLevel(pLevel);
      pLevel += 1;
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
      setNotice('Selamat! Pet kamu mencapai Level 10 dan berevolusi ke wujud Tahap 2!');
      pushToast({
        title: 'Evolusi Pet Tahap 2!',
        description: 'Pet kamu mencapai Level 10 dan membuka wujud evolusi terkuat!',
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

  return (
    <ModalShell
      title="Toko & Kandang Pet Shinobi"
      subtitle="Adopsi Pet pendamping yang ikut bertarung otomatis, naik level, berevolusi di Lv.10, dan mempercepat Dojo Idle."
      onClose={onClose}
      rightSlot={
        <div className="font-mono-num text-sm font-bold text-[#FDE047]">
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
              <div className="flex flex-col gap-4 sm:flex-row">
                {/* Pet Sprite */}
                <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-xl border border-[#CBD5E1] bg-[#E6EDF6]">
                  <PetSprite
                    visualType={species.visualType}
                    primaryColor={species.primaryColor}
                    accentColor={species.accentColor}
                    evolved={owned?.evolved ?? false}
                    size={94}
                  />
                  {owned?.evolved && (
                    <span className="text-[11px] font-extrabold text-[#B45309]">
                      Evolusi Tahap 2
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#475569]">
                        Elemen {ELEMENT_INFO[species.element].name} · Min Lv.{species.minLevel} · Bonus Idle +{species.idleBonusPercent}%
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#0F172A]">
                        {owned?.evolved ? species.evolvedName : species.name}
                      </h3>
                    </div>

                    {owned ? (
                      <span className="font-mono-num text-sm font-bold text-[#DC2626]">
                        Lv.{owned.level} ({owned.xp}/{nextXp} XP)
                      </span>
                    ) : (
                      <span className="font-mono-num text-sm font-bold text-[#B45309]">
                        {species.priceGold.toLocaleString('id-ID')} Gold
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-[#475569]">{species.description}</p>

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
                          <div className="flex justify-between font-bold">
                            <span>{sk.name}</span>
                            <span className="font-mono-num">Lv.{sk.unlockLevel}</span>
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
                          >
                            Jadikan Pet Aktif
                          </SakugaButton>
                        ) : (
                          <span className="text-xs font-bold text-[#15803D] pr-2">
                            Sedang Aktif Mendampingi
                          </span>
                        )}

                        <SakugaButton
                          variant="primary"
                          size="sm"
                          sparkOnClick
                          sparkTheme={species.element}
                          disabled={profile.gold < feedCost || owned.level >= 30}
                          onClick={() => handleFeedPet(species.id)}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {owned.level >= 30
                            ? 'Level Maksimal'
                            : `Beri Makan & Latih (${feedCost.toLocaleString('id-ID')} Gold)`}
                        </SakugaButton>
                      </>
                    ) : (
                      <ImpactButton
                        theme={species.element}
                        disabled={!unlocked || profile.gold < species.priceGold}
                        onClick={() => handleAdopt(species)}
                        className="px-5 py-2 text-xs"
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
