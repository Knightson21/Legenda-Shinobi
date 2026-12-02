import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Crosshair, Hammer, Skull, Star } from 'lucide-react';
import {
  BOSS_CATALOG,
  ELEMENT_INFO,
  EQUIPMENT_CATALOG,
  MATERIAL_BY_ID,
  MATERIAL_CATALOG,
} from '../../game/catalog';
import {
  SMALL_MONSTER_CATALOG,
  buildLargeMonsterHuntConfig,
  buildSmallMonsterHuntConfig,
  getBossRigSpecies,
  getHuntClearedStar,
  getMaxUnlockedHuntStar,
  getStarRankMeta,
  hunterXpForNextRank,
  normalizeHuntingProgress,
  type SmallMonsterHuntDef,
  type StarRankMeta,
} from '../../game/huntingSystem';
import {
  RARITY_META,
  computePlayerLuck,
  previewSpeciesLootTable,
} from '../../game/lootSystem';
import { soundFx } from '../../game/sound';
import type { BattleConfig, BossDef, EquipmentDef, MaterialDef, NinjaProfile } from '../../game/types';
import { ElementEmblem } from '../sprites/ElementEmblem';
import { resolveMonsterDesign } from '../../game/monsterDesignSystem';
import { MonsterVectorRig } from '../sprites/MonsterVectorRig';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, AnimatedToggle, ImpactButton, MotionCard, useVfx } from '../vfx';

interface HuntingHouseModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

const StarStrip: React.FC<{ meta: StarRankMeta; compact?: boolean }> = ({ meta, compact }) => {
  return (
    <div className="inline-flex items-center gap-1">
      <div className="inline-flex items-center gap-0.5" aria-label={`Peringkat Bintang ${meta.star}`}>
        {[1, 2, 3, 4, 5].map((idx) => {
          const filled = idx <= meta.filledCount;
          return (
            <Star
              key={idx}
              className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'}
              style={{
                color: filled ? meta.starColor : '#CBD5E1',
                fill: filled ? meta.starColor : 'transparent',
                filter: meta.isPrismatic && filled ? 'drop-shadow(0 0 4px #A855F7)' : undefined,
              }}
            />
          );
        })}
      </div>
      <span
        className="font-mono-num text-[11px] font-extrabold whitespace-nowrap"
        style={{ color: meta.isPrismatic ? '#7E22CE' : meta.badgeText }}
      >
        ★{meta.star}
      </span>
    </div>
  );
};

export const HuntingHouseModal: React.FC<HuntingHouseModalProps> = ({
  profile,
  onUpdateProfile,
  onStartBattle,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [tab, setTab] = useState<'small' | 'large' | 'tempa'>('small');
  const [autoRepeat, setAutoRepeat] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedStars, setSelectedStars] = useState<Record<string, number>>({});

  const hunting = normalizeHuntingProgress(profile);
  const hrNextXp = hunterXpForNextRank(hunting.hunterRank);
  const hrPct = Math.min(100, Math.round((hunting.hunterXp / hrNextXp) * 100));
  const luckSnapshot = computePlayerLuck(profile);
  const pityStreak = Math.max(0, Math.floor(profile.lootPityStreak ?? 0));

  const coreMaterials = MATERIAL_CATALOG.filter((m) => !m.partSlot);
  const trophyMaterials = MATERIAL_CATALOG.filter((m) => Boolean(m.partSlot));
  const ownedTrophies = trophyMaterials.filter((m) => (profile.materials[m.id] ?? 0) > 0);
  const craftableGear = EQUIPMENT_CATALOG.filter(
    (e) => e.source === 'boss' && (e.slot === 'badan' || e.slot === 'senjata')
  );

  const handleSellTrophy = (mat: MaterialDef, qty: number) => {
    const have = profile.materials[mat.id] ?? 0;
    const sellCount = Math.min(have, qty);
    if (sellCount <= 0) return;
    const gainGold = (mat.sellValueGold ?? 200) * sellCount;
    soundFx.playCoin();
    onUpdateProfile({
      ...profile,
      gold: profile.gold + gainGold,
      materials: {
        ...profile.materials,
        [mat.id]: have - sellCount,
      },
    });
    setNotice(`Menukar ${sellCount}x ${mat.name} menjadi +${gainGold.toLocaleString('id-ID')} Gold.`);
    pushToast({
      title: `Trofi Ditukar (+${gainGold.toLocaleString('id-ID')} Gold)`,
      description: `${sellCount}x ${mat.name} dibeli oleh Balai Pemburu.`,
      tone: 'sukses',
    });
  };

  const getActiveStar = (huntId: string) => {
    const maxStar = getMaxUnlockedHuntStar(profile, huntId);
    const chosen = selectedStars[huntId] ?? maxStar;
    return Math.max(1, Math.min(maxStar, chosen));
  };

  const changeStar = (huntId: string, delta: number) => {
    const maxStar = getMaxUnlockedHuntStar(profile, huntId);
    const next = Math.max(1, Math.min(maxStar, getActiveStar(huntId) + delta));
    soundFx.playClick();
    setSelectedStars((prev) => ({ ...prev, [huntId]: next }));
  };

  const launchSmallHunt = (small: SmallMonsterHuntDef) => {
    soundFx.playClick();
    const star = getActiveStar(small.id);
    const cleared = getHuntClearedStar(profile, small.id);
    const config = buildSmallMonsterHuntConfig(small, star);
    onStartBattle(config, autoRepeat && star <= cleared);
  };

  const launchLargeHunt = (boss: BossDef) => {
    soundFx.playClick();
    const star = getActiveStar(boss.id);
    const cleared = getHuntClearedStar(profile, boss.id);
    const config = buildLargeMonsterHuntConfig(boss, star);
    onStartBattle(config, autoRepeat && star <= cleared);
  };

  const handleCraft = (eq: EquipmentDef) => {
    if (profile.ownedEquipmentIds.includes(eq.id)) return;
    if (profile.gold < eq.priceGold) return;
    const recipe = eq.craftRecipe ?? [];
    for (const req of recipe) {
      if ((profile.materials[req.materialId] ?? 0) < req.count) return;
    }

    const nextMaterials = { ...profile.materials };
    for (const req of recipe) {
      nextMaterials[req.materialId] = (nextMaterials[req.materialId] ?? 0) - req.count;
    }

    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - eq.priceGold,
      materials: nextMaterials,
      ownedEquipmentIds: [...profile.ownedEquipmentIds, eq.id],
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setNotice(`Berhasil menempa & memasang perlengkapan Monster: ${eq.name}!`);
    pushToast({
      title: 'Penempaan Monster Berhasil!',
      description: `${eq.name} ditempa dan langsung terpasang.`,
      tone: 'levelup',
    });
  };

  return (
    <ModalShell
      title="Balai Perburuan Desa Pemburu"
      subtitle="Mulai dari kawanan Small Monster rimba sebelum menantang Kaki Biru (★1) hingga Raja Bara Purba, pecahkan bagian tubuhnya, dan tempa set buruan."
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3">
          {tab !== 'tempa' && (
            <AnimatedToggle
              checked={autoRepeat}
              onChange={(next) => {
                soundFx.playClick();
                setAutoRepeat(next);
              }}
              label="Auto-Repeat"
              activeColor="#15803D"
              className="bg-[#1E293B] text-[#F4F7FB]"
            />
          )}
          <span className="font-mono-num text-sm font-bold text-[#FDE047] whitespace-nowrap">
            <AnimatedCounter value={profile.gold} suffix=" Gold" />
          </span>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {notice}
        </div>
      )}

      {/* Hunter Rank & Unlimited Star Tier Legend Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#64748B]">
              Peringkat Pemburu
            </div>
            <div className="font-display text-lg font-extrabold text-[#0F172A]">
              Hunter Rank <span className="font-mono-num text-[#B45309]">HR {hunting.hunterRank}</span>
            </div>
          </div>
          <div className="w-40 sm:w-52">
            <div className="flex justify-between font-mono-num text-[11px] font-bold text-[#475569]">
              <span>HR XP</span>
              <span>
                {hunting.hunterXp}/{hrNextXp}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full bg-gradient-to-r from-[#D97706] to-[#DC2626] transition-all duration-300"
                style={{ width: `${hrPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-[#334155]">
          <span className="text-[#B45309]">★1–5 Emas</span>
          <span>·</span>
          <span className="text-[#DC2626]">★6–10 Merah</span>
          <span>·</span>
          <span className="text-[#7E22CE]">★11–15 Ungu</span>
          <span>·</span>
          <span className="text-[#0284C7]">★16–20 Biru Apex</span>
          <span>·</span>
          <span className="text-[#4338CA]">★21+ Legenda ∞</span>
        </div>

        {/* Live Dynamic Player Luck & Pity Protection Strip */}
        <div className="w-full border-t border-[#E2E8F0] pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[#0F172A]">
            <span className="font-bold">
              Keberuntungan Pemburu:{' '}
              <strong className="font-mono-num text-[#7E22CE]">{luckSnapshot.totalLuck}</strong>
            </span>
            <span className="text-[#94A3B8]">·</span>
            <span className="font-semibold text-[#15803D]">{luckSnapshot.tierLabel}</span>
            <span className="text-[#94A3B8]">·</span>
            <span className="font-mono-num text-[#475569]">
              Jaminan Epik+: {pityStreak}/5
              {luckSnapshot.pityBonusLuck > 0 ? ` (+${luckSnapshot.pityBonusLuck} Luck)` : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#475569]">
            {luckSnapshot.breakdown.map((b, i) => (
              <React.Fragment key={b.label}>
                {i > 0 && <span className="text-[#CBD5E1]">·</span>}
                <span>
                  {b.label} <strong className="font-mono-num text-[#0F172A]">+{b.value}</strong>
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs + Material Stock Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('small');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'small' ? 'bg-[#B45309] text-white' : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
            }`}
          >
            <Crosshair className="h-4 w-4" />
            Small Monster (Lv.3–10)
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('large');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'large' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
            }`}
          >
            <Skull className="h-4 w-4" />
            Large Monster (★1–∞)
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('tempa');
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'tempa' ? 'bg-[#090D16] text-[#FACC15]' : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
            }`}
          >
            <Hammer className="h-4 w-4" />
            Tempa Set Monster
          </button>
        </div>

        <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-semibold text-[#1E293B]">
          {coreMaterials.map((m) => (
            <span key={m.id}>
              {m.name}:{' '}
              <strong className="font-mono-num text-[#B45309]">
                {profile.materials[m.id] ?? 0}
              </strong>
            </span>
          ))}
          {ownedTrophies.length > 0 && (
            <span className="text-[#7E22CE]">
              Trofi Bagian:{' '}
              <strong className="font-mono-num">
                {ownedTrophies.reduce((sum, m) => sum + (profile.materials[m.id] ?? 0), 0)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* TAB 1: SMALL MONSTER HUNTS */}
      {tab === 'small' && (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {SMALL_MONSTER_CATALOG.map((small, idx) => {
            const unlocked = profile.level >= small.minLevel;
            const clearedStar = getHuntClearedStar(profile, small.id);
            const maxStar = getMaxUnlockedHuntStar(profile, small.id);
            const star = getActiveStar(small.id);
            const meta = getStarRankMeta(star);
            const scaledCfg = buildSmallMonsterHuntConfig(small, star);
            const leadEnemy = scaledCfg.enemies[0];
            const mat = MATERIAL_BY_ID[small.dropMaterialId];
            const lootPreview = previewSpeciesLootTable(profile, small.rigSpecies, 'small', star);
            const designPreview = resolveMonsterDesign(small.rigSpecies, star, undefined, false);

            return (
              <MotionCard
                key={small.id}
                index={idx}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div className="flex gap-4">
                  <div
                    className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#1E293B] to-[#090D16] shadow-md"
                    style={{ borderColor: meta.borderColor }}
                  >
                    <MonsterVectorRig
                      species={small.rigSpecies}
                      element={small.element}
                      starRank={star}
                      size={122}
                      hpRatio={1}
                      showHudTags={false}
                      animState="idle"
                    />
                    <div className="absolute bottom-1 right-1">
                      <ElementEmblem category={small.element} size={20} />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-[#475569]">
                      <span>
                        {small.monsterClass} · Min Lv.{small.minLevel}
                      </span>
                      <StarStrip meta={meta} compact />
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
                      {small.name}
                    </h3>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#334155]">
                      <span style={{ color: designPreview.variantAccentHex }}>
                        {designPreview.variantLabel}
                      </span>
                      {' · '}
                      {designPreview.dna.locomotionLabel}
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">{small.description}</p>
                    <div className="mt-2 font-mono-num text-xs font-semibold text-[#1E293B]">
                      {scaledCfg.enemies.length} Monster · HP Alfa{' '}
                      {leadEnemy.maxHp.toLocaleString('id-ID')} · Lv.{leadEnemy.level}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-bold">
                      <span className="inline-flex items-center gap-1 text-[#0284C7]">
                        Lemah:
                        <ElementEmblem category={small.weaknessElement} size={13} />
                        {ELEMENT_INFO[small.weaknessElement].name}
                      </span>
                      <span className="text-[#B45309]">Pecah: {small.breakablePart}</span>
                    </div>
                  </div>
                </div>

                {/* Live Dynamic Rarity Table & Unique Part-Break Preview */}
                <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[#334155]">
                    <span className="font-bold">Tabel Kelangkaan Dinamis (★{star})</span>
                    <span className="font-mono-num text-[#7E22CE]">
                      Bonus Roll Luck {lootPreview.luckBonusRollPct}%
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num font-semibold">
                    {lootPreview.rarityRates.map((r) => (
                      <span key={r.rarity} style={{ color: RARITY_META[r.rarity].textColor }}>
                        {RARITY_META[r.rarity].shortLabel} {r.pct}%
                      </span>
                    ))}
                  </div>
                  {lootPreview.partBreakDrops.length > 0 && (
                    <div className="mt-1.5 border-t border-[#E2E8F0] pt-1.5 text-[#475569]">
                      <span className="font-bold text-[#92400E]">Drop Unik Pecah Bagian: </span>
                      {lootPreview.partBreakDrops.map((pb, pIdx) => (
                        <React.Fragment key={pb.slot}>
                          {pIdx > 0 && <span className="mx-1 text-[#CBD5E1]">·</span>}
                          <span>
                            {pb.partLabel} →{' '}
                            <strong style={{ color: RARITY_META[pb.rarity].textColor }}>
                              {pb.itemName}
                            </strong>
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>

                {/* Unlimited Star Selector */}
                <div
                  className="mt-2.5 flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs"
                  style={{
                    borderColor: meta.borderColor,
                    backgroundColor: meta.isPrismatic ? '#1E1B4B' : meta.badgeBg,
                    color: meta.badgeText,
                  }}
                >
                  <span className="font-bold">
                    {meta.tierName} · Rekor: {clearedStar > 0 ? `★${clearedStar}` : 'Belum'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={star <= 1}
                      onClick={() => changeStar(small.id, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                      aria-label="Turunkan bintang perburuan"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[44px] text-center font-mono-num font-extrabold">
                      ★{star}/{maxStar}
                    </span>
                    <button
                      type="button"
                      disabled={star >= maxStar}
                      onClick={() => changeStar(small.id, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                      aria-label="Naikkan bintang perburuan"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                  <div className="text-xs">
                    <div className="font-mono-num font-bold text-[#15803D]">
                      +{scaledCfg.rewardXp.toLocaleString('id-ID')} XP · +
                      {scaledCfg.rewardGold.toLocaleString('id-ID')} Gold · +
                      {scaledCfg.rewardTp.toLocaleString('id-ID')} TP
                    </div>
                    <div className="font-semibold text-[#9A3412]">
                      Bahan Inti: {scaledCfg.dropCountMin}–{scaledCfg.dropCountMax}x {mat?.name} + Jarahan Dinamis
                    </div>
                  </div>

                  <ImpactButton
                    theme={small.element}
                    disabled={!unlocked}
                    onClick={() => launchSmallHunt(small)}
                    className="px-4 py-2 text-xs whitespace-nowrap"
                  >
                    {unlocked
                      ? autoRepeat && star <= clearedStar
                        ? `Auto-Buru ★${star}`
                        : `Buru ★${star}`
                      : `Butuh Lv.${small.minLevel}`}
                  </ImpactButton>
                </div>
              </MotionCard>
            );
          })}
        </div>
      )}

      {/* TAB 2: LARGE MONSTER HUNTS (UNLIMITED COLOR-TIERED STARS) */}
      {tab === 'large' && (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {BOSS_CATALOG.map((boss, idx) => {
            const unlocked = profile.level >= boss.minLevel;
            const clearedStar = getHuntClearedStar(profile, boss.id);
            const maxStar = getMaxUnlockedHuntStar(profile, boss.id);
            const star = getActiveStar(boss.id);
            const meta = getStarRankMeta(star);
            const scaledCfg = buildLargeMonsterHuntConfig(boss, star);
            const scaledBossEnemy = scaledCfg.enemies[0];
            const mat = MATERIAL_BY_ID[boss.dropMaterialId];
            const rigSpecies = boss.enemy.monsterRigSpecies ?? getBossRigSpecies(boss.id);
            const lootPreview = previewSpeciesLootTable(profile, rigSpecies, 'large', star);
            const designPreview = resolveMonsterDesign(rigSpecies, star, undefined, true);

            return (
              <MotionCard
                key={boss.id}
                index={idx}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div className="flex gap-4">
                  <div
                    className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-gradient-to-b from-[#1A1426] to-[#090D16] shadow-md"
                    style={{ borderColor: meta.borderColor }}
                  >
                    <MonsterVectorRig
                      species={rigSpecies}
                      element={boss.enemy.element}
                      starRank={star}
                      size={128}
                      hpRatio={1}
                      showHudTags={false}
                      animState="idle"
                    />
                    <div className="absolute bottom-1 right-1">
                      <ElementEmblem category={boss.enemy.element} size={20} />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-[#475569]">
                      <span>
                        {boss.monsterClass ?? boss.title} · Min Lv.{boss.minLevel}
                      </span>
                      <StarStrip meta={meta} compact />
                    </div>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
                      {boss.name}
                    </h3>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#334155]">
                      <span style={{ color: designPreview.variantAccentHex }}>
                        {designPreview.variantLabel}
                      </span>
                      {' · '}
                      {designPreview.dna.locomotionLabel}
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">{boss.description}</p>
                    <div className="mt-2 font-mono-num text-xs font-semibold text-[#1E293B]">
                      HP {scaledBossEnemy.maxHp.toLocaleString('id-ID')} · Lv.{scaledBossEnemy.level} ·{' '}
                      {ELEMENT_INFO[boss.enemy.element].name}
                    </div>
                    {(boss.weaknessElement || boss.breakablePart) && (
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-bold">
                        {boss.weaknessElement && (
                          <span className="inline-flex items-center gap-1 text-[#0284C7]">
                            Lemah:
                            <ElementEmblem category={boss.weaknessElement} size={13} />
                            {ELEMENT_INFO[boss.weaknessElement].name}
                          </span>
                        )}
                        {boss.breakablePart && (
                          <span className="text-[#B45309]">Pecah: {boss.breakablePart}</span>
                        )}
                      </div>
                    )}
                    <div className="mt-1 text-[11px] font-bold text-[#7E22CE]">
                      {lootPreview.monsterClassLabel}
                      {(scaledCfg.rewardJiwaChakra ?? 0) > 0
                        ? ` · Pasti +${scaledCfg.rewardJiwaChakra} Jiwa Chakra`
                        : ' · Menang untuk buka ★ berikutnya'}
                    </div>
                  </div>
                </div>

                {/* Live Dynamic Rarity Table & Unique Boss Body-Part Drops */}
                <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[#334155]">
                    <span className="font-bold">Tabel Kelangkaan Dinamis (★{star})</span>
                    <span className="font-mono-num text-[#7E22CE]">
                      Bonus Roll Luck {lootPreview.luckBonusRollPct}%
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono-num font-semibold">
                    {lootPreview.rarityRates.map((r) => (
                      <span key={r.rarity} style={{ color: RARITY_META[r.rarity].textColor }}>
                        {RARITY_META[r.rarity].shortLabel} {r.pct}%
                      </span>
                    ))}
                  </div>
                  {lootPreview.partBreakDrops.length > 0 && (
                    <div className="mt-1.5 border-t border-[#E2E8F0] pt-1.5 space-y-0.5 text-[#475569]">
                      <div className="font-bold text-[#92400E]">
                        Drop Unik per Bagian Tubuh Hancur (100% + Peluang x2):
                      </div>
                      {lootPreview.partBreakDrops.map((pb) => (
                        <div key={pb.slot} className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            {pb.partLabel} →{' '}
                            <strong style={{ color: RARITY_META[pb.rarity].textColor }}>
                              {pb.itemName}
                            </strong>{' '}
                            ({RARITY_META[pb.rarity].shortLabel})
                          </span>
                          <span className="font-mono-num shrink-0 text-[#64748B]">
                            x2 {pb.doubleChancePct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Color-Tiered Unlimited Star Rank Selector */}
                <div
                  className="mt-2.5 flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs"
                  style={{
                    borderColor: meta.borderColor,
                    backgroundColor: meta.isPrismatic ? '#1E1B4B' : meta.badgeBg,
                    color: meta.badgeText,
                  }}
                >
                  <span className="font-bold">
                    {meta.tierName} · Rekor: {clearedStar > 0 ? `★${clearedStar}` : 'Belum'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={star <= 1}
                      onClick={() => changeStar(boss.id, -1)}
                      className="flex h-6 w-6 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                      aria-label="Turunkan bintang monster"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[46px] text-center font-mono-num font-extrabold">
                      ★{star}/{maxStar}
                    </span>
                    <button
                      type="button"
                      disabled={star >= maxStar}
                      onClick={() => changeStar(boss.id, 1)}
                      className="flex h-6 w-6 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 cursor-pointer"
                      aria-label="Naikkan bintang monster"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                  <div className="text-xs">
                    <div className="font-mono-num font-bold text-[#15803D]">
                      +{scaledCfg.rewardXp.toLocaleString('id-ID')} XP · +
                      {scaledCfg.rewardGold.toLocaleString('id-ID')} Gold · +
                      {scaledCfg.rewardTp.toLocaleString('id-ID')} TP
                    </div>
                    <div className="font-semibold text-[#9A3412]">
                      Bahan Inti: {scaledCfg.dropCountMin}–{scaledCfg.dropCountMax}x {mat?.name} + Tabel Kelangkaan
                    </div>
                  </div>

                  <ImpactButton
                    theme={boss.enemy.element}
                    disabled={!unlocked}
                    onClick={() => launchLargeHunt(boss)}
                    className="px-4 py-2 text-xs whitespace-nowrap"
                  >
                    {unlocked
                      ? autoRepeat && star <= clearedStar
                        ? `Auto-Buru ★${star}`
                        : `Buru ★${star}`
                      : `Butuh Lv.${boss.minLevel}`}
                  </ImpactButton>
                </div>
              </MotionCard>
            );
          })}
        </div>
      )}

      {/* TAB 3: MONSTER SET FORGE */}
      {tab === 'tempa' && (
        <div className="mt-5">
          <div className="mb-4 rounded-xl border border-[#D99B26]/55 bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#78350F]">
            <strong>Bengkel Set Monster:</strong> Tempa perlengkapan buruan Small &amp; Large Monster
            lengkap dengan <strong>Skill Pasif Pemburu</strong>. Untuk merancang model, warna,
            aura, dan nama perlengkapanmu sendiri, kunjungi{' '}
            <strong>Toko &amp; Bengkel → Atelier Desain Kustom</strong>.
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {craftableGear.map((eq) => {
              const owned = profile.ownedEquipmentIds.includes(eq.id);
              const equipped = profile.equipped[eq.slot] === eq.id;
              const recipe = eq.craftRecipe ?? [];
              const hasMaterials = recipe.every(
                (r) => (profile.materials[r.materialId] ?? 0) >= r.count
              );
              const canCraft = !owned && profile.gold >= eq.priceGold && hasMaterials;

              return (
                <div
                  key={eq.id}
                  className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#475569]">
                      <span className="capitalize font-bold">
                        {eq.slot} Monster · Min Lv.{eq.minLevel}
                      </span>
                      <span className="font-mono-num font-bold text-[#B45309]">
                        Biaya: {eq.priceGold.toLocaleString('id-ID')} Gold
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                      {eq.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#475569]">{eq.description}</p>

                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#15803D]">
                      {eq.bonusDamage > 0 && <span>+{eq.bonusDamage} ATK</span>}
                      {eq.bonusMaxHp > 0 && <span>+{eq.bonusMaxHp} HP</span>}
                      {eq.bonusMaxCp > 0 && <span>+{eq.bonusMaxCp} CP</span>}
                      {eq.bonusCrit > 0 && <span>+{eq.bonusCrit}% Kritis</span>}
                      {eq.bonusDodge > 0 && <span>+{eq.bonusDodge}% Hindar</span>}
                      {eq.bonusSpeed > 0 && <span>+{eq.bonusSpeed} Cepat</span>}
                    </div>

                    {eq.passiveSkill && (
                      <div className="mt-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] text-[#334155]">
                        <span className="font-extrabold text-[#7E22CE]">
                          Pasif · {eq.passiveSkill.name}:
                        </span>{' '}
                        {eq.passiveSkill.description}
                      </div>
                    )}

                    <div className="mt-2.5 text-xs text-[#1E293B]">
                      Bahan:{' '}
                      {recipe.map((r) => {
                        const have = profile.materials[r.materialId] ?? 0;
                        const ok = have >= r.count;
                        return (
                          <span
                            key={r.materialId}
                            className={`mr-3 font-semibold ${ok ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}
                          >
                            {MATERIAL_BY_ID[r.materialId]?.name} ({have}/{r.count})
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#E6EDF6] pt-3">
                    {owned ? (
                      <span className="text-xs font-bold text-[#15803D]">
                        {equipped ? 'Sedang Dipakai' : 'Sudah Ditempa (cek Profil / Toko)'}
                      </span>
                    ) : (
                      <>
                        <span className="text-xs text-[#475569]">
                          {hasMaterials ? 'Material siap ditempa' : 'Kumpulkan material buruan'}
                        </span>
                        <ImpactButton
                          theme="emas"
                          disabled={!canCraft}
                          onClick={() => handleCraft(eq)}
                          className="px-4 py-2 text-xs whitespace-nowrap"
                        >
                          Tempa &amp; Pakai
                        </ImpactButton>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Part-Break Trophy Exchange Section */}
          <div className="mt-6 border-t border-[#CBD5E1] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Koleksi &amp; Penukaran Trofi Pecah Bagian
                </h3>
                <p className="text-xs text-[#475569]">
                  Item unik yang dijatuhkan dari menghancurkan kepala, sayap/bahu, atau ekor monster dapat ditukar menjadi Gold di Balai Pemburu.
                </p>
              </div>
              <span className="font-mono-num text-xs font-bold text-[#7E22CE]">
                Dimiliki: {ownedTrophies.length}/{trophyMaterials.length} Jenis
              </span>
            </div>

            {ownedTrophies.length === 0 ? (
              <div className="mt-3 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3 text-xs text-[#475569]">
                Belum ada Trofi Pecah Bagian di tasmu. Saat bertarung melawan Monster, klik bagian tubuh target (Kepala / Bahu / Ekor) hingga pecah untuk menjatuhkan trofi unik!
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {ownedTrophies.map((mat) => {
                  const qty = profile.materials[mat.id] ?? 0;
                  const rarity = mat.rarity ?? 'langka';
                  const rMeta = RARITY_META[rarity];
                  const unitGold = mat.sellValueGold ?? 300;
                  return (
                    <div
                      key={mat.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs">
                          <span className="font-extrabold" style={{ color: rMeta.textColor }}>
                            {mat.name}
                          </span>
                          <span className="text-[#94A3B8]">·</span>
                          <span className="font-bold" style={{ color: rMeta.accentColor }}>
                            {rMeta.label}
                          </span>
                          <span className="text-[#94A3B8]">·</span>
                          <span className="font-mono-num font-bold text-[#0F172A]">x{qty}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#64748B]">
                          {mat.bossName} · Nilai {unitGold.toLocaleString('id-ID')} Gold/item
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSellTrophy(mat, 1)}
                          className="rounded-lg border border-[#D97706] bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-bold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer whitespace-nowrap"
                        >
                          Jual 1
                        </button>
                        {qty > 1 && (
                          <button
                            type="button"
                            onClick={() => handleSellTrophy(mat, qty)}
                            className="rounded-lg bg-[#B45309] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#92400E] cursor-pointer whitespace-nowrap"
                          >
                            Jual Semua
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
};
