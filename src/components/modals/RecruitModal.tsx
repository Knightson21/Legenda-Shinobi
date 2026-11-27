import React, { useState } from 'react';
import { ELEMENT_INFO, JUTSU_BY_ID, NPC_ALLY_CATALOG } from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { NinjaProfile, NpcAllyDef } from '../../game/types';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, MotionCard, SakugaButton, useVfx } from '../vfx';

interface RecruitModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

export const RecruitModal: React.FC<RecruitModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [notice, setNotice] = useState<string | null>(null);

  const handleHire = (npc: NpcAllyDef) => {
    if (profile.hiredNpcIds.includes(npc.id)) return;
    if (profile.gold < npc.hireCostGold || profile.level < npc.minLevel) return;
    soundFx.playCoin();
    const nextActive =
      profile.activeNpcIds.length < 2
        ? [...profile.activeNpcIds, npc.id]
        : profile.activeNpcIds;
    onUpdateProfile({
      ...profile,
      gold: profile.gold - npc.hireCostGold,
      hiredNpcIds: [...profile.hiredNpcIds, npc.id],
      activeNpcIds: nextActive,
    });
    setNotice(`${npc.name} bergabung permanen ke daftar rekan desamu!`);
    pushToast({
      title: `Rekan Shinobi Direkrut!`,
      description: `${npc.name} kini siap bertarung bersamamu & mempercepat Dojo Idle.`,
      tone: 'levelup',
    });
  };

  const handleToggleParty = (npcId: string) => {
    const active = profile.activeNpcIds.includes(npcId);
    if (active) {
      soundFx.playClick();
      onUpdateProfile({
        ...profile,
        activeNpcIds: profile.activeNpcIds.filter((id) => id !== npcId),
      });
    } else {
      if (profile.activeNpcIds.length >= 2) {
        setNotice('Maksimal 2 rekan NPC yang bisa dibawa dalam satu tim. Lepas salah satu dulu.');
        pushToast({
          title: 'Slot Tim Penuh (2/2)',
          description: 'Keluarkan satu rekan NPC terlebih dahulu sebelum menambah yang baru.',
          tone: 'gagal',
        });
        return;
      }
      soundFx.playClick();
      onUpdateProfile({
        ...profile,
        activeNpcIds: [...profile.activeNpcIds, npcId],
      });
    }
  };

  return (
    <ModalShell
      title="Pos Rekrut Rekan Shinobi AI"
      subtitle={`Bawa hingga 2 rekan AI ke Misi, Perburuan, & Arena 3v3 (${profile.activeNpcIds.length}/2 aktif).`}
      onClose={onClose}
      rightSlot={
        <div className="font-mono-num text-sm font-bold text-[#FACC15]">
          <AnimatedCounter value={profile.gold} suffix=" Gold" />
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#1E293B] bg-[#E6EDF6] px-4 py-2 text-sm font-semibold text-[#0F172A]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {NPC_ALLY_CATALOG.map((npc, idx) => {
          const hired = profile.hiredNpcIds.includes(npc.id);
          const inParty = profile.activeNpcIds.includes(npc.id);
          const unlocked = profile.level >= npc.minLevel;

          return (
            <MotionCard
              key={npc.id}
              index={idx}
              className={`flex gap-4 rounded-xl border-2 p-4 ${
                inParty
                  ? 'border-[#DC2626] bg-[#FEF2F2]/60'
                  : 'border-[#CBD5E1] bg-white'
              }`}
            >
              <div className="blueprint-grid-bg flex h-36 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#CBD5E1]">
                <ShinobiSprite
                  appearance={npc.appearance}
                  element={npc.element}
                  outfitPrimary={npc.outfitPrimary}
                  outfitAccent={npc.outfitAccent}
                  weaponStyle={npc.weaponStyle}
                  backStyle={npc.backStyle}
                  size={128}
                />
              </div>

              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#475569]">
                    <span>
                      {npc.role} · Elemen {ELEMENT_INFO[npc.element].name}
                    </span>
                    <span className="font-mono-num">Min Lv.{npc.minLevel}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    {npc.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">{npc.description}</p>
                  <div className="mt-1.5 text-[11px] font-semibold text-[#334155]">
                    Jurus: {npc.jutsuIds.map((id) => JUTSU_BY_ID[id]?.name).filter(Boolean).join(', ')}
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-[#16A34A]">
                    Bonus Dojo Idle: +{Math.round(npc.idleBonusPercent * 0.5)}% (saat direkrut)
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E2E8F0] pt-2.5">
                  {hired ? (
                    <>
                      <span className="text-xs font-bold text-[#16A34A]">
                        {inParty ? 'Aktif di Tim' : 'Siap Ditugaskan'}
                      </span>
                      <SakugaButton
                        variant={inParty ? 'secondary' : 'cedar'}
                        size="sm"
                        onClick={() => handleToggleParty(npc.id)}
                      >
                        {inParty ? 'Keluarkan' : 'Masukkan Tim'}
                      </SakugaButton>
                    </>
                  ) : (
                    <>
                      <span className="font-mono-num text-xs font-bold text-[#B45309]">
                        Kontrak: {npc.hireCostGold.toLocaleString('id-ID')}G
                      </span>
                      <SakugaButton
                        variant="primary"
                        size="sm"
                        sparkOnClick
                        sparkTheme={npc.element}
                        disabled={!unlocked || profile.gold < npc.hireCostGold}
                        onClick={() => handleHire(npc)}
                      >
                        {unlocked ? 'Rekrut' : `Lv.${npc.minLevel}`}
                      </SakugaButton>
                    </>
                  )}
                </div>
              </div>
            </MotionCard>
          );
        })}
      </div>
    </ModalShell>
  );
};
