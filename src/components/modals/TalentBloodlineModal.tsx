import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { BLOODLINE_CATALOG, JUTSU_BY_ID, TALENT_CATALOG } from '../../game/catalog';
import { hasRequiredRank } from '../../game/engine';
import { soundFx } from '../../game/sound';
import type { BloodlineDef, NinjaProfile, TalentDef } from '../../game/types';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, EnergyEffect, ImpactButton, MotionCard, SakugaButton, useVfx } from '../vfx';

interface TalentBloodlineModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

export const TalentBloodlineModal: React.FC<TalentBloodlineModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [notice, setNotice] = useState<string | null>(null);
  const unlockedShrine = hasRequiredRank(profile.rank, 'Chunin');

  const handleAwakenBloodline = (bl: BloodlineDef) => {
    if (!unlockedShrine || profile.bloodlineId) return;
    if (profile.gold < bl.unlockCostGold || profile.tp < bl.unlockCostTp) return;
    soundFx.playLevelUp();

    const firstJutsu = bl.jutsuIds[0];
    const nextLearned = profile.learnedJutsuIds.includes(firstJutsu)
      ? profile.learnedJutsuIds
      : [...profile.learnedJutsuIds, firstJutsu];
    const nextEquipped =
      !profile.equippedJutsuIds.includes(firstJutsu) && profile.equippedJutsuIds.length < 8
        ? [...profile.equippedJutsuIds, firstJutsu]
        : profile.equippedJutsuIds;

    onUpdateProfile({
      ...profile,
      gold: profile.gold - bl.unlockCostGold,
      tp: profile.tp - bl.unlockCostTp,
      bloodlineId: bl.id,
      learnedJutsuIds: nextLearned,
      equippedJutsuIds: nextEquipped,
    });
    setNotice(
      `Garis Darah ${bl.name} telah bangkit! Jurus ${JUTSU_BY_ID[firstJutsu]?.name} langsung dikuasai.`
    );
    pushToast({
      title: `Garis Darah Bangkit: ${bl.name}`,
      description: `Jurus ${JUTSU_BY_ID[firstJutsu]?.name} langsung dikuasai!`,
      tone: 'levelup',
      durationMs: 4200,
    });
  };

  const handleUpgradeTalent = (tal: TalentDef) => {
    if (!unlockedShrine) return;
    const currentLv = profile.talentLevels[tal.id] ?? 0;
    if (currentLv >= tal.maxLevel) return;
    const costTp = Math.round(tal.baseCostTp * (1 + currentLv * 0.6));
    const costGold = Math.round(tal.baseCostGold * (1 + currentLv * 0.7));
    if (profile.tp < costTp || profile.gold < costGold) return;

    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      tp: profile.tp - costTp,
      gold: profile.gold - costGold,
      talentLevels: {
        ...profile.talentLevels,
        [tal.id]: currentLv + 1,
      },
    });
    setNotice(`${tal.name} meningkat ke Level ${currentLv + 1}!`);
    pushToast({
      title: `${tal.name} Lv.${currentLv + 1}`,
      description: `${tal.perLevelBonusText} (Total +${(currentLv + 1) * tal.perLevelValue}%)`,
      tone: 'levelup',
    });
  };

  return (
    <ModalShell
      title="Kuil Bakat & Garis Darah (Kekkei Genkai)"
      subtitle="Bangkitkan 1 Garis Darah legendaris dan tingkatkan 4 Bakat pasif permanen memakai Poin Bakat (TP)."
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3 font-mono-num text-xs font-bold">
          <span className="text-[#FDE047]">
            <AnimatedCounter value={profile.gold} suffix=" Gold" />
          </span>
          <span className="text-[#93C5FD]">
            <AnimatedCounter value={profile.tp} suffix=" TP" />
          </span>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {notice}
        </div>
      )}

      {!unlockedShrine && (
        <div className="mb-5 rounded-xl border border-[#D97706] bg-[#FEF9E7] p-4 text-sm font-semibold text-[#854D0E]">
          Kuil ini terbuka setelah kamu lulus <strong>Ujian Chunin</strong> (Level 20 &amp; menyelesaikan Kisah Bab 1–3 di Balai Kisah Kage).
          Kamu tetap bisa melihat daftar Garis Darah &amp; Bakat yang akan terbuka di bawah ini.
        </div>
      )}

      {/* Bloodline Section */}
      <div>
        <h3 className="font-display text-lg font-bold text-[#0F172A]">
          01. Garis Darah Rahasia (Pilih 1 Permanen)
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {BLOODLINE_CATALOG.map((bl, idx) => {
            const isMine = profile.bloodlineId === bl.id;
            const lockedOut = profile.bloodlineId !== null && !isMine;
            const canUnlock =
              unlockedShrine &&
              !profile.bloodlineId &&
              profile.gold >= bl.unlockCostGold &&
              profile.tp >= bl.unlockCostTp;

            const cardContent = (
              <MotionCard
                index={idx}
                className={`flex h-full flex-col justify-between rounded-xl border-2 p-4 ${
                  isMine
                    ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                    : 'border-[#CBD5E1] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span style={{ color: bl.color }}>{bl.subtitle}</span>
                    {!isMine && (
                      <span className="font-mono-num text-[#475569]">
                        {bl.unlockCostGold.toLocaleString('id-ID')}G + {bl.unlockCostTp} TP
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {bl.name}
                  </h4>
                  <p className="mt-1 text-xs text-[#475569]">{bl.passiveSummary}</p>
                  <div className="mt-2 text-[11px] font-semibold text-[#1E293B]">
                    Jurus Khusus: {bl.jutsuIds.map((id) => JUTSU_BY_ID[id]?.name).join(', ')}
                  </div>
                </div>

                <div className="mt-3 border-t border-[#E6EDF6] pt-3">
                  {isMine ? (
                    <span className="text-xs font-bold text-[#15803D]">
                      Garis Darah Aktif (Jurus kedua tersedia di Akademi)
                    </span>
                  ) : lockedOut ? (
                    <span className="text-xs text-[#64748B]">
                      Sudah memilih Garis Darah lain
                    </span>
                  ) : (
                    <ImpactButton
                      theme="bloodline"
                      disabled={!canUnlock}
                      onClick={() => handleAwakenBloodline(bl)}
                      className="px-4 py-2 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {unlockedShrine ? 'Bangkitkan Garis Darah' : 'Butuh Pangkat Chunin'}
                    </ImpactButton>
                  )}
                </div>
              </MotionCard>
            );

            return isMine ? (
              <EnergyEffect key={bl.id} theme="bloodline" intensity="sedang">
                {cardContent}
              </EnergyEffect>
            ) : (
              <div key={bl.id}>{cardContent}</div>
            );
          })}
        </div>
      </div>

      {/* Talents Section */}
      <div className="mt-7">
        <h3 className="font-display text-lg font-bold text-[#0F172A]">
          02. Bakat Pasif Shinobi (Bisa Ditingkatkan Semua)
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {TALENT_CATALOG.map((tal, idx) => {
            const lv = profile.talentLevels[tal.id] ?? 0;
            const maxed = lv >= tal.maxLevel;
            const costTp = Math.round(tal.baseCostTp * (1 + lv * 0.6));
            const costGold = Math.round(tal.baseCostGold * (1 + lv * 0.7));
            const canUp =
              unlockedShrine && !maxed && profile.tp >= costTp && profile.gold >= costGold;

            return (
              <MotionCard
                key={tal.id}
                index={idx}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-base font-bold text-[#0F172A]">
                      {tal.name}
                    </h4>
                    <span className="font-mono-num text-xs font-bold text-[#2563EB]">
                      Lv.{lv} / {tal.maxLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">{tal.description}</p>
                  <div className="mt-2 text-xs font-semibold text-[#15803D]">
                    {tal.perLevelBonusText} (Saat ini: +{lv * tal.perLevelValue}%)
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#E6EDF6] pt-3">
                  {maxed ? (
                    <span className="text-xs font-bold text-[#15803D]">Sudah Maksimal</span>
                  ) : (
                    <>
                      <span className="font-mono-num text-xs font-bold text-[#475569]">
                        {costGold.toLocaleString('id-ID')}G + {costTp} TP
                      </span>
                      <SakugaButton
                        variant="cedar"
                        size="sm"
                        sparkOnClick
                        sparkTheme="petir"
                        disabled={!canUp}
                        onClick={() => handleUpgradeTalent(tal)}
                      >
                        Tingkatkan
                      </SakugaButton>
                    </>
                  )}
                </div>
              </MotionCard>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
};
