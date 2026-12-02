import React, { useState } from 'react';
import { Crown, Flame, RotateCcw, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { BLOODLINE_BY_ID } from '../../game/catalog';
import { resolvePlayerEquipmentVisuals } from '../../game/engine';
import {
  REINCARNATION_UPGRADES,
  calculateReincarnationPayout,
  canExecuteKagePrestige,
  executeReincarnation,
  getBulkReincarnationUpgradeCost,
  getReincarnationAura,
  getReincarnationBonuses,
  getReincarnationTitle,
  normalizeReincarnationState,
} from '../../game/reincarnationSystem';
import { STORY_CHAPTERS, normalizeStoryProgress } from '../../game/storySystem';
import { soundFx } from '../../game/sound';
import type { NinjaProfile, ReincarnationUpgradeId } from '../../game/types';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, ImpactButton, MotionCard, ParticleBurst, SakugaButton, useVfx } from '../vfx';

interface ReincarnationModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

export const ReincarnationModal: React.FC<ReincarnationModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [tab, setTab] = useState<'ritual' | 'pohon'>('ritual');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const reinc = normalizeReincarnationState(profile.reincarnation);
  const payout = calculateReincarnationPayout(profile);
  const bonuses = getReincarnationBonuses(profile);
  const currentAura = getReincarnationAura(reinc.count);
  const nextAura = getReincarnationAura(reinc.count + 1);
  const isKageUnlocked = canExecuteKagePrestige(profile);
  const storyState = normalizeStoryProgress(profile.storyProgress);

  const gearVisuals = resolvePlayerEquipmentVisuals(profile);
  const bloodline = profile.bloodlineId ? BLOODLINE_BY_ID[profile.bloodlineId] : null;
  const customCount = profile.customEquipments?.length ?? 0;

  const handleConfirmReincarnation = () => {
    if (!payout.eligible) return;
    const result = executeReincarnation(profile);
    soundFx.playLevelUp();
    setBurstKey((k) => k + 1);
    setConfirmOpen(false);
    onUpdateProfile(result.updated);
    setNotice(
      `Prestige Kage #${result.newCount} selesai! Memperoleh +${result.jiwaGained} Poin Prestige dan gelar "${result.newTitle}". Progres kembali ke Misi Pertama.`
    );
    pushToast({
      title: `Prestige Kage #${result.newCount} — ${result.newTitle}!`,
      description: `+${result.jiwaGained} Poin Prestige diraih. Kinjutsu, Armor Kustom 5-Slot, & Pet tetap aman!`,
      tone: 'levelup',
      durationMs: 4500,
    });
    setTab('pohon');
  };

  const handleBuyUpgrade = (id: ReincarnationUpgradeId, qty: number) => {
    const def = REINCARNATION_UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const currentLv = reinc.upgrades[id] ?? 0;
    const cost = getBulkReincarnationUpgradeCost(def, currentLv, qty);
    if (reinc.jiwaChakra < cost) return;

    soundFx.playLevelUp();
    setBurstKey((k) => k + 1);
    onUpdateProfile({
      ...profile,
      reincarnation: {
        ...reinc,
        jiwaChakra: reinc.jiwaChakra - cost,
        upgrades: {
          ...reinc.upgrades,
          [id]: currentLv + qty,
        },
      },
    });
    setNotice(`${def.name} meningkat ke Level ${currentLv + qty}!`);
    pushToast({
      title: `${def.name} Lv.${currentLv + qty}`,
      description: `Menggunakan ${cost.toLocaleString('id-ID')} Poin Prestige. Kekuatan abadi bertambah!`,
      tone: 'sukses',
    });
  };

  return (
    <ModalShell
      title="Kuil Prestige Kage"
      subtitle="Terbuka setelah resmi dinobatkan sebagai Kage (Bab 8 Story). Ulangi perjalanan dari Misi Pertama sambil menyimpan Kinjutsu, Armor Kustom, Pet, & Poin Prestige."
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3 text-xs sm:text-sm">
          <div className="font-mono-num font-bold text-[#E9D5FF]">
            <AnimatedCounter value={reinc.jiwaChakra} suffix=" Poin Prestige" />
          </div>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#7E22CE] bg-[#F3E8FF] px-4 py-2.5 text-sm font-semibold text-[#581C87]">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('ritual');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'ritual' ? 'bg-[#581C87] text-[#FEF08A]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Ritual Prestige (P{reinc.count})
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('pohon');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'pohon' ? 'bg-[#1D1614] text-[#FDE047]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Pohon Prestige Kage (Tanpa Batas)
          </button>
        </div>

        <div className="font-mono-num text-xs font-bold text-[#475569]">
          Gelar:{' '}
          <span className="text-[#581C87]">
            {getReincarnationTitle(reinc.count)}
          </span>{' '}
          · Bonus Bawaan +{reinc.count * 15}% Semua Stat
        </div>
      </div>

      {tab === 'ritual' ? (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Character Aura Preview & Ascension Tier */}
          <div className="flex flex-col justify-between rounded-xl border-2 border-[#581C87] bg-gradient-to-b from-[#1E1428] via-[#181221] to-[#120E18] p-5 text-[#F8EFE2] lg:col-span-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#E9D5FF]">
                Siklus Prestige #{reinc.count}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#FDE047]">
                <Crown className="h-3.5 w-3.5" />
                {isKageUnlocked
                  ? 'Kage Resmi'
                  : `Story ${storyState.completedChapterIds.length}/${STORY_CHAPTERS.length}`}
              </span>
            </div>

            <div className="relative my-4 flex flex-col items-center justify-center overflow-hidden rounded-xl border border-[#7E22CE]/50 bg-[#0B0914]/80 py-5">
              <ParticleBurst burstKey={burstKey} theme="emas" count={20} radius={95} />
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
                bloodlineColor={bloodline?.color}
                reincarnationCount={Math.max(1, reinc.count + (payout.eligible ? 1 : 0))}
                size={172}
              />
              <div className="mt-2 text-center">
                <div className="text-[11px] font-semibold text-[#CBD5E1]">
                  {payout.eligible ? 'Pratinjau Gelar & Aura Berikutnya' : 'Pratinjau Aura Prestige'}
                </div>
                <div
                  className="font-display text-base font-extrabold"
                  style={{ color: nextAura.textColor }}
                >
                  {reinc.count > 0 && !payout.eligible ? currentAura.title : nextAura.title}
                </div>
                <div className="text-xs font-semibold text-[#D8B4FE]">
                  {reinc.count > 0 && !payout.eligible ? currentAura.auraLabel : nextAura.auraLabel}
                </div>
              </div>
            </div>

            {/* Aura Progression Ladder */}
            <div className="space-y-1.5 border-t border-[#4C1D95]/60 pt-3 text-xs">
              <div className="font-bold text-[#FDE047]">Tingkatan Gelar &amp; Aura Prestige</div>
              {[
                { r: 'P1–P2', title: 'Kage Pemburu / Kage Legenda', aura: 'Aura Api Emas', col: '#FDE047' },
                { r: 'P3–P4', title: 'Kage Langit / Kaisar Pemburu', aura: 'Aura Violet Surgawi', col: '#E9D5FF' },
                { r: 'P5–P7', title: 'Dewa Shinobi / Penguasa Enam Jalan', aura: 'Aura Merah-Emas Ilahi', col: '#FCA5A5' },
                { r: 'P8+', title: 'Kage Abadi (Tahap ∞)', aura: 'Halo Enam Jalan Prismatik', col: '#7DD3FC' },
              ].map((tier) => (
                <div key={tier.r} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-num font-bold text-[#CBD5E1]">
                    {tier.r} · {tier.title}
                  </span>
                  <span className="font-semibold shrink-0" style={{ color: tier.col }}>
                    {tier.aura}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Payout Breakdown & Reset vs Keep */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
            {/* Payout Calculator Card */}
            <div className="rounded-xl border-2 border-[#D9A74A] bg-[#FAF3E4] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-[#7E22CE]" />
                  <h3 className="font-display text-lg font-extrabold text-[#1E1614]">
                    Estimasi Perolehan Poin Prestige
                  </h3>
                </div>
                <span className="font-mono-num text-2xl font-extrabold text-[#6B21A8]">
                  +{payout.total.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                <div className="rounded-lg border border-[#D9C7A8] bg-white p-2.5">
                  <div className="text-[#5C473B]">Dari Level (Lv.{profile.level})</div>
                  <div className="mt-0.5 font-mono-num text-base font-bold text-[#1E1614]">
                    +{payout.fromLevel}
                  </div>
                </div>
                <div className="rounded-lg border border-[#D9C7A8] bg-white p-2.5">
                  <div className="text-[#5C473B]">
                    Menara (Lt.{profile.towerBestFloor ?? 0}) &amp; HR
                  </div>
                  <div className="mt-0.5 font-mono-num text-base font-bold text-[#1E1614]">
                    +{payout.fromTower}
                  </div>
                </div>
                <div className="rounded-lg border border-[#D9C7A8] bg-white p-2.5">
                  <div className="text-[#5C473B]">Penguasaan (P{reinc.count})</div>
                  <div className="mt-0.5 font-mono-num text-base font-bold text-[#1E1614]">
                    +{payout.fromMastery}
                  </div>
                </div>
              </div>

              <p className="mt-2.5 text-xs text-[#5C473B]">
                Setelah resmi menjadi <strong>Kage</strong>, kamu bisa melakukan{' '}
                <strong>Prestige</strong> untuk mengulang perjalanan dari Misi Pertama dengan{' '}
                <strong className="text-[#581C87]">+15% Semua Stat</strong> &amp;{' '}
                <strong className="text-[#B45309]">+10% XP/Gold</strong> permanen setiap siklus!
              </p>
            </div>

            {/* Transparent Reset vs Keep Comparison */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#B91C1C]">
                  <Flame className="h-4 w-4" />
                  Direset ke Misi Pertama
                </div>
                <ul className="mt-2 space-y-1 text-xs text-[#7F1D1D]">
                  <li>• Progres Story &amp; Misi kembali ke Misi Pertama (Bab 1)</li>
                  <li>• Level kembali ke Lv.1 &amp; Pangkat ke Genin + Ujian</li>
                  <li>• Gold ke modal awal ({(350 + bonuses.startGold + 250).toLocaleString('id-ID')}G)</li>
                  <li>• Poin Atribut ke awal (+{3 + bonuses.startAttrPoints + 3} bebas)</li>
                  <li>• Perlengkapan toko/boss reguler &amp; jurus non-Kinjutsu</li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#15803D]">
                  <ShieldCheck className="h-4 w-4" />
                  Disimpan Permanen Selamanya
                </div>
                <ul className="mt-2 space-y-1 text-xs text-[#14532D]">
                  <li>• Seluruh Kinjutsu Terlarang, Garis Darah &amp; Gulungan</li>
                  <li>• Semua Armor &amp; Senjata Kustom 5-Slot ({customCount} karya) + Tempa ∞</li>
                  <li>• Semua Pet beserta Evolusi &amp; Level tanpa batas</li>
                  <li>• Poin Prestige, Pohon Prestige, Gelar Kage &amp; Aura</li>
                  <li>• Hunter Rank (HR), Rekor Menara Abadi &amp; Dojo Idle</li>
                </ul>
              </div>
            </div>

            {/* Ritual Trigger / 2-Step Confirmation */}
            <div className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              {!payout.eligible ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      Prestige Terkunci — Capai Gelar Kage Terlebih Dahulu
                    </div>
                    <div className="text-xs text-[#475569]">
                      Selesaikan seluruh Kisah Bab 1–8 di Menara Kage dan tumbangkan Naga Badai
                      Merah agar resmi dinobatkan sebagai Kage Desa Pemburu.
                    </div>
                  </div>
                  <SakugaButton variant="secondary" disabled>
                    Bab {storyState.completedChapterIds.length}/{STORY_CHAPTERS.length} · {profile.rank}
                  </SakugaButton>
                </div>
              ) : confirmOpen ? (
                <div className="space-y-3">
                  <div className="text-sm font-extrabold text-[#581C87]">
                    Konfirmasi Prestige Kage #{reinc.count + 1}?
                  </div>
                  <p className="text-xs text-[#475569]">
                    Kamu akan memperoleh <strong>+{payout.total} Poin Prestige</strong>, gelar{' '}
                    <strong>{nextAura.title}</strong>, lalu memulai kembali dari{' '}
                    <strong>Misi Pertama (Lv.1 Genin)</strong> sambil menyimpan seluruh Kinjutsu,
                    Armor Kustom 5-Slot, Pet, dan Poin Prestige.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <ImpactButton theme="emas" onClick={handleConfirmReincarnation} className="flex-1">
                      Ya, Mulai Prestige Kage!
                    </ImpactButton>
                    <SakugaButton
                      variant="secondary"
                      onClick={() => {
                        soundFx.playClick();
                        setConfirmOpen(false);
                      }}
                    >
                      Batal
                    </SakugaButton>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      Siap Melaksanakan Prestige Kage #{reinc.count + 1}
                    </div>
                    <div className="text-xs text-[#475569]">
                      Raih +{payout.total} Poin Prestige &amp; gelar {nextAura.title}, mulai lagi dari Misi Pertama.
                    </div>
                  </div>
                  <ImpactButton
                    theme="emas"
                    onClick={() => {
                      soundFx.playClick();
                      setConfirmOpen(true);
                    }}
                  >
                    <Sparkles className="h-4 w-4" />
                    Mulai Prestige Kage
                  </ImpactButton>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: UNLIMITED PRESTIGE SKILL TREE */
        <div className="mt-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D8B4FE] bg-[#FAF5FF] px-4 py-3 text-xs text-[#581C87]">
            <span>
              Seluruh cabang <strong>Pohon Prestige Kage</strong> dapat ditingkatkan{' '}
              <strong>tanpa batas level (∞)</strong> dan tetap aktif di semua siklus Prestige.
            </span>
            <span className="font-mono-num font-extrabold">
              Total Prestige Diraih: {reinc.totalJiwaChakraEarned.toLocaleString('id-ID')}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {REINCARNATION_UPGRADES.map((up, idx) => {
              const lv = reinc.upgrades[up.id] ?? 0;
              const cost1 = getBulkReincarnationUpgradeCost(up, lv, 1);
              const cost5 = getBulkReincarnationUpgradeCost(up, lv, 5);
              const canBuy1 = reinc.jiwaChakra >= cost1;
              const canBuy5 = reinc.jiwaChakra >= cost5;

              let activeBonusText = '';
              if (up.id === 'atk_pct') activeBonusText = `+${lv * 12}% ATK`;
              if (up.id === 'hp_def_pct') activeBonusText = `+${lv * 14}% HP · +${lv * 10}% DEF`;
              if (up.id === 'cp_crit_pct')
                activeBonusText = `+${lv * 12}% CP · +${Math.min(30, lv * 1.5).toFixed(1)}% Kritis`;
              if (up.id === 'xp_gold_pct') activeBonusText = `+${lv * 18}% XP & Gold`;
              if (up.id === 'idle_boost_pct')
                activeBonusText = `+${lv * 15}% Idle · +${lv * 2}j Offline`;
              if (up.id === 'rebirth_headstart')
                activeBonusText = `+${lv * 5} Atribut · +${(lv * 500).toLocaleString('id-ID')}G awal`;

              return (
                <MotionCard
                  key={up.id}
                  index={idx}
                  className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-extrabold uppercase tracking-wide"
                        style={{ color: up.accentColor }}
                      >
                        {up.subtitle}
                      </span>
                      <span className="font-mono-num text-sm font-extrabold text-[#0F172A]">
                        Lv.{lv} / ∞
                      </span>
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#0F172A]">
                      {up.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#475569]">{up.description}</p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs">
                      <span className="text-[#475569]">{up.perLevelSummary}</span>
                      <span className="font-mono-num font-bold text-[#15803D]">
                        Aktif: {activeBonusText}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-[#E6EDF6] pt-3">
                    <SakugaButton
                      variant="primary"
                      size="sm"
                      sparkOnClick
                      sparkTheme="emas"
                      disabled={!canBuy1}
                      onClick={() => handleBuyUpgrade(up.id, 1)}
                      className="flex-1 whitespace-nowrap"
                    >
                      +1 ({cost1.toLocaleString('id-ID')} Poin)
                    </SakugaButton>
                    <SakugaButton
                      variant="cedar"
                      size="sm"
                      sparkOnClick
                      sparkTheme="emas"
                      disabled={!canBuy5}
                      onClick={() => handleBuyUpgrade(up.id, 5)}
                      className="flex-1 whitespace-nowrap text-[#FDE047]"
                    >
                      +5 ({cost5.toLocaleString('id-ID')} Poin)
                    </SakugaButton>
                  </div>
                </MotionCard>
              );
            })}
          </div>
        </div>
      )}
    </ModalShell>
  );
};
