import React, { useState } from 'react';
import { CATEGORY_LABELS, ELEMENT_INFO, JUTSU_CATALOG, STATUS_LABELS } from '../../game/catalog';
import { hasRequiredRank } from '../../game/engine';
import { soundFx } from '../../game/sound';
import type { JutsuCategory, JutsuDef, NinjaProfile } from '../../game/types';
import { SkillIcon } from '../sprites/SkillAssetComponents';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, MotionCard, SakugaButton, useVfx } from '../vfx';

interface AcademyModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

const CATEGORIES: ('semua' | JutsuCategory)[] = [
  'semua',
  'api',
  'air',
  'petir',
  'angin',
  'tanah',
  'taijutsu',
  'bloodline',
];

export const AcademyModal: React.FC<AcademyModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [filter, setFilter] = useState<'semua' | JutsuCategory>('semua');
  const [notice, setNotice] = useState<string | null>(null);

  const visibleJutsu = JUTSU_CATALOG.filter((j) => {
    if (j.bloodlineId && j.bloodlineId !== profile.bloodlineId) return false;
    if (filter === 'semua') return true;
    return j.category === filter;
  });

  const handleLearn = (jutsu: JutsuDef) => {
    if (profile.learnedJutsuIds.includes(jutsu.id)) return;
    if (profile.gold < jutsu.priceGold) return;
    if (jutsu.priceTp && profile.tp < jutsu.priceTp) return;

    soundFx.playLevelUp();
    const nextEquipped =
      profile.equippedJutsuIds.length < 8
        ? [...profile.equippedJutsuIds, jutsu.id]
        : profile.equippedJutsuIds;

    onUpdateProfile({
      ...profile,
      gold: profile.gold - jutsu.priceGold,
      tp: profile.tp - (jutsu.priceTp ?? 0),
      learnedJutsuIds: [...profile.learnedJutsuIds, jutsu.id],
      equippedJutsuIds: nextEquipped,
    });
    setNotice(`Berhasil mempelajari jurus "${jutsu.name}"!`);
    pushToast({
      title: `Jurus Baru Dikuasai!`,
      description: `"${jutsu.name}" siap digunakan di pertarungan.`,
      tone: 'levelup',
    });
  };

  const handleToggleEquip = (jutsuId: string) => {
    const equipped = profile.equippedJutsuIds.includes(jutsuId);
    if (equipped) {
      if (profile.equippedJutsuIds.length <= 1) {
        setNotice('Minimal 1 jurus harus tetap terpasang.');
        pushToast({
          title: 'Tidak Dapat Dilepas',
          description: 'Minimal 1 jurus harus tetap terpasang.',
          tone: 'gagal',
        });
        return;
      }
      soundFx.playClick();
      onUpdateProfile({
        ...profile,
        equippedJutsuIds: profile.equippedJutsuIds.filter((id) => id !== jutsuId),
      });
    } else {
      if (profile.equippedJutsuIds.length >= 8) {
        setNotice('Slot jurus aktif penuh (maks 8 jurus). Lepas satu jurus terlebih dahulu.');
        pushToast({
          title: 'Slot Jurus Penuh (8/8)',
          description: 'Lepas satu jurus terlebih dahulu sebelum memasang jurus baru.',
          tone: 'gagal',
        });
        return;
      }
      soundFx.playClick();
      onUpdateProfile({
        ...profile,
        equippedJutsuIds: [...profile.equippedJutsuIds, jutsuId],
      });
    }
  };

  return (
    <ModalShell
      title="Akademi Jurus Shinobi"
      subtitle={`Pelajari jurus 5 elemen & atur hingga 8 slot jurus aktif (${profile.equippedJutsuIds.length}/8 terpasang).`}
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
        <div className="mb-4 rounded-lg border border-[#1E293B] bg-[#E6EDF6] px-4 py-2 text-sm font-semibold text-[#0F172A]">
          {notice}
        </div>
      )}

      {/* Element Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#CBD5E1] pb-4">
        {CATEGORIES.map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setFilter(cat);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#141D2F] text-[#F4F7FB]'
                  : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
              }`}
            >
              {cat === 'semua' ? 'Semua Jurus' : CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      {/* Jutsu List */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        {visibleJutsu.map((j, idx) => {
          const learned = profile.learnedJutsuIds.includes(j.id);
          const equipped = profile.equippedJutsuIds.includes(j.id);
          const meetsLevel =
            profile.level >= j.minLevel && hasRequiredRank(profile.rank, j.requiredRank);
          const canAfford =
            profile.gold >= j.priceGold && (!j.priceTp || profile.tp >= j.priceTp);

          const elemAccent =
            j.category === 'taijutsu'
              ? '#E11D48'
              : j.category === 'bloodline'
              ? '#7E22CE'
              : ELEMENT_INFO[j.category].color;

          return (
            <MotionCard
              key={j.id}
              index={idx}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                equipped
                  ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                  : 'border-[#CBD5E1] bg-white'
              }`}
            >
              <div>
                <div className="flex items-start gap-3">
                  <SkillIcon
                    skillId={j.skillAssetId}
                    size={46}
                    accentColor={elemAccent}
                    alt={j.name}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#475569]">
                      <span className="truncate">
                        {CATEGORY_LABELS[j.category]} · Min Lv.{j.minLevel}
                        {j.requiredRank ? ` · ${j.requiredRank}` : ''}
                      </span>
                      <span className="font-mono-num text-[#2563EB] font-bold shrink-0">
                        {j.cpCost} CP · CD {j.cooldown}t
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                      {j.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                      {j.description}
                    </p>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#1E293B]">
                  {j.damageMultiplier > 0 && (
                    <span>Daya: {Math.round(j.damageMultiplier * 100)}%</span>
                  )}
                  {j.healPercent && <span className="text-[#15803D]">Pulih HP: {j.healPercent}%</span>}
                  {j.target === 'semua_musuh' && <span className="text-[#DC2626]">Target: Semua Musuh</span>}
                  {j.target === 'semua_sekutu' && <span className="text-[#15803D]">Target: Seluruh Tim</span>}
                  {j.effect && (
                    <span>
                      Efek: {STATUS_LABELS[j.effect.type].name} ({Math.round(j.effect.chance * 100)}%)
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                {learned ? (
                  <>
                    <span className="text-xs font-bold text-[#15803D]">
                      {equipped ? 'Terpasang di Slot Aktif' : 'Sudah Dikuasai'}
                    </span>
                    <SakugaButton
                      variant={equipped ? 'secondary' : 'cedar'}
                      size="sm"
                      onClick={() => handleToggleEquip(j.id)}
                    >
                      {equipped ? 'Lepas' : 'Pasang'}
                    </SakugaButton>
                  </>
                ) : (
                  <>
                    <span className="font-mono-num text-xs font-bold text-[#B45309]">
                      {j.priceGold.toLocaleString('id-ID')} Gold
                      {j.priceTp ? ` + ${j.priceTp} TP` : ''}
                    </span>
                    <SakugaButton
                      variant="primary"
                      size="sm"
                      sparkOnClick
                      sparkTheme={j.category === 'taijutsu' ? 'emas' : j.category}
                      disabled={!meetsLevel || !canAfford}
                      onClick={() => handleLearn(j)}
                    >
                      {!meetsLevel
                        ? `Butuh Lv.${j.minLevel}${j.requiredRank ? ` / ${j.requiredRank}` : ''}`
                        : !canAfford
                        ? 'Gold/TP Kurang'
                        : 'Pelajari'}
                    </SakugaButton>
                  </>
                )}
              </div>
            </MotionCard>
          );
        })}
      </div>
    </ModalShell>
  );
};
