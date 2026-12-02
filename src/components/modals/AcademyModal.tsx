import React, { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { SKILL_ASSET_BY_ID } from '../../game/assetRegistry';
import { CATEGORY_LABELS, ELEMENT_INFO, JUTSU_CATALOG, STATUS_LABELS } from '../../game/catalog';
import { hasRequiredRank } from '../../game/engine';
import { soundFx } from '../../game/sound';
import type { JutsuCategory, JutsuDef, JutsuDeliveryMode, NinjaProfile } from '../../game/types';
import { ElementEmblem } from '../sprites/ElementEmblem';
import { SkillIcon } from '../sprites/SkillAssetComponents';
import { StatusEffectIcon } from '../sprites/StatusEffectIcon';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, MotionCard, SakugaButton, useVfx } from '../vfx';

interface AcademyModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

type AcademyFilter = 'semua' | 'kinjutsu' | JutsuCategory;

const CATEGORIES: AcademyFilter[] = [
  'semua',
  'api',
  'air',
  'petir',
  'angin',
  'tanah',
  'taijutsu',
  'genjutsu',
  'bloodline',
  'kinjutsu',
];

const DELIVERY_LABELS: Record<JutsuDeliveryMode, string> = {
  melee_dash: 'Serbuan Jarak Dekat',
  projectile: 'Proyektil',
  sky_strike: 'Serangan Langit',
  ground_eruption: 'Letusan Tanah',
  genjutsu_illusion: 'Ilusi Genjutsu',
  self_aura: 'Aura Diri / Tim',
};

export const AcademyModal: React.FC<AcademyModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [filter, setFilter] = useState<AcademyFilter>('semua');
  const [notice, setNotice] = useState<string | null>(null);

  const playerScrolls = profile.secretScrolls ?? 0;

  const visibleJutsu = JUTSU_CATALOG.filter((j) => {
    if (j.bloodlineId && j.bloodlineId !== profile.bloodlineId) return false;
    if (filter === 'semua') return true;
    if (filter === 'kinjutsu') return Boolean(j.isKinjutsu);
    return j.category === filter;
  });

  const handleLearn = (jutsu: JutsuDef) => {
    if (profile.learnedJutsuIds.includes(jutsu.id)) return;
    if (profile.gold < jutsu.priceGold) return;
    if (jutsu.priceTp && profile.tp < jutsu.priceTp) return;
    if (jutsu.secretScrollCost && playerScrolls < jutsu.secretScrollCost) return;

    soundFx.playLevelUp();
    const nextEquipped =
      profile.equippedJutsuIds.length < 8
        ? [...profile.equippedJutsuIds, jutsu.id]
        : profile.equippedJutsuIds;

    onUpdateProfile({
      ...profile,
      gold: profile.gold - jutsu.priceGold,
      tp: profile.tp - (jutsu.priceTp ?? 0),
      secretScrolls: playerScrolls - (jutsu.secretScrollCost ?? 0),
      learnedJutsuIds: [...profile.learnedJutsuIds, jutsu.id],
      equippedJutsuIds: nextEquipped,
    });
    setNotice(
      jutsu.isKinjutsu
        ? `Kinjutsu Terlarang "${jutsu.name}" berhasil dibuka dari Gulungan Rahasia!`
        : `Berhasil mempelajari jurus "${jutsu.name}"!`
    );
    pushToast({
      title: jutsu.isKinjutsu ? 'Kinjutsu Terlarang Dikuasai!' : 'Jurus Baru Dikuasai!',
      description: `"${jutsu.name}" siap digunakan di bar jurus pertarungan.`,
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
      title="Akademi Jurus, Genjutsu & Kinjutsu"
      subtitle={`Pelajari jurus 5 elemen, Genjutsu ilusi, Taijutsu & Kinjutsu terlarang, lalu atur hingga 8 slot jurus aktif (${profile.equippedJutsuIds.length}/8).`}
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3 font-mono-num text-xs font-bold">
          <span className="text-[#FDE047]">
            <AnimatedCounter value={profile.gold} suffix=" Gold" />
          </span>
          <span className="text-[#93C5FD]">
            <AnimatedCounter value={profile.tp} suffix=" TP" />
          </span>
          <span className="inline-flex items-center gap-1 text-[#E9D5FF]">
            <ScrollText className="h-3.5 w-3.5 text-[#C084FC]" />
            <AnimatedCounter value={playerScrolls} suffix=" Gulungan" />
          </span>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#273248] bg-[#E6EDF6] px-4 py-2 text-sm font-semibold text-[#090D16]">
          {notice}
        </div>
      )}

      {/* Element, Genjutsu & Kinjutsu Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#CBD5E1] pb-4">
        {CATEGORIES.map((cat) => {
          const active = filter === cat;
          const isKin = cat === 'kinjutsu';
          const isGen = cat === 'genjutsu';
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setFilter(cat);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? isKin
                    ? 'border-[#D99B26] bg-[#581C87] text-[#FEF08A]'
                    : isGen
                    ? 'border-[#C084FC] bg-[#4C1D95] text-[#F5D0FE]'
                    : 'border-[#D99B26] bg-[#090D16] text-[#FACC15]'
                  : isKin
                  ? 'border-[#D8B4FE] bg-[#F3E8FF] text-[#6B21A8] hover:bg-[#E9D5FF]'
                  : isGen
                  ? 'border-[#DDD6FE] bg-[#FAF5FF] text-[#6D28D9] hover:bg-[#EDE9FE]'
                  : 'border-[#CBD5E1] bg-white text-[#090D16] hover:bg-[#E6EDF6]'
              }`}
            >
              {cat !== 'semua' && (
                <ElementEmblem
                  category={cat === 'kinjutsu' ? 'kinjutsu' : cat}
                  size={15}
                />
              )}
              <span>
                {cat === 'semua'
                  ? 'Semua Jurus'
                  : cat === 'kinjutsu'
                  ? 'Kinjutsu Terlarang'
                  : CATEGORY_LABELS[cat]}
              </span>
            </button>
          );
        })}
      </div>

      {filter === 'genjutsu' && (
        <div className="mt-4 rounded-xl border border-[#C084FC] bg-gradient-to-r from-[#FAF5FF] to-[#FDF2F8] px-4 py-2.5 text-xs font-semibold text-[#581C87]">
          <strong>Aliran Genjutsu (Ilusi Mata, Gagak &amp; Segel Mental):</strong> Menyerang langsung pikiran lawan tanpa kontak fisik — sangat efektif untuk memicu efek <strong>Pingsan (Stun)</strong>, menguras chakra, dan melemahkan pertahanan musuh.
        </div>
      )}

      {filter === 'kinjutsu' && (
        <div className="mt-4 rounded-xl border border-[#C084FC] bg-[#FAF5FF] px-4 py-2.5 text-xs font-semibold text-[#581C87]">
          Kinjutsu adalah teknik terlarang legendaris yang hanya dapat dibuka memakai <strong>Gulungan Rahasia</strong> dari Misi Harian, Absensi 7 Hari, Roda Keberuntungan, atau Drop Boss.
        </div>
      )}

      {/* Jutsu List */}
      <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
        {visibleJutsu.map((j, idx) => {
          const learned = profile.learnedJutsuIds.includes(j.id);
          const equipped = profile.equippedJutsuIds.includes(j.id);
          const meetsLevel =
            profile.level >= j.minLevel && hasRequiredRank(profile.rank, j.requiredRank);
          const hasScrolls = !j.secretScrollCost || playerScrolls >= j.secretScrollCost;
          const canAfford =
            profile.gold >= j.priceGold && (!j.priceTp || profile.tp >= j.priceTp) && hasScrolls;

          const elemAccent = j.isKinjutsu
            ? '#7E22CE'
            : j.category === 'genjutsu'
            ? '#9333EA'
            : j.category === 'taijutsu'
            ? '#E11D48'
            : j.category === 'bloodline'
            ? '#7E22CE'
            : ELEMENT_INFO[j.category].color;

          const deliveryMode: JutsuDeliveryMode | undefined =
            j.deliveryMode ?? (j.skillAssetId ? SKILL_ASSET_BY_ID[j.skillAssetId]?.deliveryMode : undefined);

          return (
            <MotionCard
              key={j.id}
              index={idx}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                equipped
                  ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                  : j.isKinjutsu || j.category === 'genjutsu'
                  ? 'border-[#C084FC] bg-[#FAF5FF]/70'
                  : 'border-[#CBD5E1] bg-white'
              }`}
            >
              <div>
                <div className="flex items-start gap-3">
                  <div className="relative shrink-0">
                    <SkillIcon
                      skillId={j.skillAssetId}
                      category={j.category}
                      size={50}
                      accentColor={elemAccent}
                      alt={j.name}
                    />
                    <div className="absolute -bottom-1 -right-1">
                      <ElementEmblem category={j.isKinjutsu ? 'kinjutsu' : j.category} size={18} />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#475569]">
                      <span className="truncate">
                        {j.skillAssetId ? `${j.skillAssetId} · ` : ''}
                        {j.isKinjutsu ? 'Kinjutsu · ' : j.isUtility ? 'Utilitas · ' : ''}
                        {CATEGORY_LABELS[j.category]} · Min Lv.{j.minLevel}
                        {j.requiredRank ? ` · ${j.requiredRank}` : ''}
                      </span>
                      <span className="font-mono-num text-[#2563EB] font-bold shrink-0">
                        {j.cpCost} CP · CD {j.cooldown}t
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#090D16]">
                      {j.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                      {j.description}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#1E293B]">
                  {deliveryMode && (
                    <span className="text-[#475569]">
                      Gaya: {DELIVERY_LABELS[deliveryMode]}
                    </span>
                  )}
                  {j.damageMultiplier > 0 && (
                    <span>Daya: {Math.round(j.damageMultiplier * 100)}%</span>
                  )}
                  {j.healPercent && <span className="text-[#15803D]">Pulih HP: {j.healPercent}%</span>}
                  {j.target === 'semua_musuh' && <span className="text-[#DC2626]">Target: Semua Musuh</span>}
                  {j.target === 'semua_sekutu' && <span className="text-[#15803D]">Target: Seluruh Tim</span>}
                  {j.effect && (
                    <span className="inline-flex items-center gap-1 text-[#7E22CE]">
                      <StatusEffectIcon type={j.effect.type} size={15} />
                      <span>
                        {STATUS_LABELS[j.effect.type].name} ({Math.round(j.effect.chance * 100)}%)
                      </span>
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
                    <div className="font-mono-num text-xs font-bold">
                      <span className="text-[#B45309]">
                        {j.priceGold.toLocaleString('id-ID')} Gold
                      </span>
                      {j.priceTp ? (
                        <span className="text-[#0284C7]"> + {j.priceTp} TP</span>
                      ) : null}
                      {j.secretScrollCost ? (
                        <span className="text-[#7E22CE]"> + {j.secretScrollCost} Gulungan</span>
                      ) : null}
                    </div>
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
                        : !hasScrolls
                        ? `Butuh ${j.secretScrollCost} Gulungan`
                        : !canAfford
                        ? 'Gold/TP Kurang'
                        : j.isKinjutsu
                        ? 'Buka Kinjutsu'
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
