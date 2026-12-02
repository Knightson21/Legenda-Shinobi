import React, { useEffect, useState } from 'react';
import { ArrowUpCircle, Clock, Sparkles } from 'lucide-react';
import {
  IDLE_ZONE_CATALOG,
  MATERIAL_BY_ID,
  PET_BY_ID,
} from '../../game/catalog';
import {
  applyXpAndRewards,
  calculateIdlePreview,
  formatDurationId,
  getDojoUpgradeCost,
  hasRequiredRank,
  resolvePlayerEquipmentVisuals,
} from '../../game/engine';
import { incrementDailyProgress } from '../../game/dailySystem';
import { soundFx } from '../../game/sound';
import type { NinjaProfile } from '../../game/types';
import { PetSprite } from '../sprites/CreatureSprite';
import { ShinobiSprite } from '../sprites/ShinobiSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, ImpactButton, ParticleBurst, SakugaButton, useVfx } from '../vfx';

interface IdleDojoModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

export const IdleDojoModal: React.FC<IdleDojoModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [claimToast, setClaimToast] = useState<string | null>(null);
  const [claimBurstKey, setClaimBurstKey] = useState(0);
  const [trainingSwing, setTrainingSwing] = useState(false);

  useEffect(() => {
    const tick = setInterval(() => {
      setNowMs(Date.now());
      setTrainingSwing((s) => !s);
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  const preview = calculateIdlePreview(profile, nowMs);
  const dojoLv = profile.idleState.dojoLevel;
  const upgradeCost = getDojoUpgradeCost(dojoLv);
  const canUpgrade = profile.gold >= upgradeCost;

  const gearVisuals = resolvePlayerEquipmentVisuals(profile);
  const activeOwnedPet = profile.ownedPets.find((p) => p.speciesId === profile.activePetSpeciesId);
  const activePetSpecies = activeOwnedPet ? PET_BY_ID[activeOwnedPet.speciesId] : null;

  const claimNow = (overrideZoneId?: string) => {
    const latest = calculateIdlePreview(profile, Date.now());
    const hasAnything =
      latest.pendingXp > 0 ||
      latest.pendingGold > 0 ||
      latest.pendingTp > 0 ||
      latest.pendingPetXp > 0 ||
      latest.pendingMaterial !== null;

    if (!hasAnything && !overrideZoneId) return;

    const { updated, levelsGained, petLevelsGained, petEvolvedNow } = applyXpAndRewards(profile, {
      xp: latest.pendingXp,
      petXp: latest.pendingPetXp,
      gold: latest.pendingGold,
      tp: latest.pendingTp,
      skipReincarnationBonus: true,
      materials: latest.pendingMaterial ? [latest.pendingMaterial] : [],
    });

    let nextProfile: NinjaProfile = {
      ...updated,
      idleState: {
        ...updated.idleState,
        activeZoneId: overrideZoneId ?? updated.idleState.activeZoneId,
        lastClaimAt: Date.now(),
      },
    };
    if (hasAnything) {
      nextProfile = incrementDailyProgress(nextProfile, 'idleClaims', 1);
    }

    onUpdateProfile(nextProfile);
    setNowMs(Date.now());

    if (levelsGained > 0 || petEvolvedNow) {
      soundFx.playLevelUp();
    } else if (hasAnything) {
      soundFx.playCoin();
    } else {
      soundFx.playClick();
    }

    if (hasAnything) {
      const parts = [
        `+${latest.pendingXp} XP`,
        `+${latest.pendingGold} Gold`,
        `+${latest.pendingTp} TP`,
      ];
      if (latest.pendingPetXp > 0) parts.push(`+${latest.pendingPetXp} XP Pet`);
      if (latest.pendingMaterial) {
        const mat = MATERIAL_BY_ID[latest.pendingMaterial.materialId];
        parts.push(`+${latest.pendingMaterial.count} ${mat?.name ?? 'Material'}`);
      }
      if (levelsGained > 0) parts.push(`Naik ${levelsGained} Level!`);
      if (petLevelsGained > 0) parts.push(`Pet Naik ${petLevelsGained} Level!`);
      if (petEvolvedNow) parts.push('Pet Berevolusi!');
      const summary = parts.join(' · ');
      setClaimToast(`Klaim berhasil: ${summary}`);
      setClaimBurstKey((k) => k + 1);
      pushToast({
        title: levelsGained > 0 || petEvolvedNow ? 'Hasil Dojo & Peningkatan!' : 'Hasil Dojo Diklaim',
        description: summary,
        tone: levelsGained > 0 || petEvolvedNow ? 'levelup' : 'sukses',
      });
    } else if (overrideZoneId) {
      setClaimToast('Zona latihan Idle berhasil diganti.');
      pushToast({
        title: 'Zona Latihan Diubah',
        description: 'Shinobi kini berpatroli di zona latihan baru.',
        tone: 'info',
      });
    }
  };

  const handleUpgradeDojo = () => {
    if (!canUpgrade) return;
    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - upgradeCost,
      idleState: {
        ...profile.idleState,
        dojoLevel: dojoLv + 1,
      },
    });
    setClaimBurstKey((k) => k + 1);
    setClaimToast(`Fasilitas Dojo meningkat ke Level ${dojoLv + 1}!`);
    pushToast({
      title: `Dojo Naik ke Level ${dojoLv + 1}`,
      description: 'Kecepatan latihan otomatis & batas penyimpanan offline meningkat!',
      tone: 'levelup',
    });
  };

  const capProgressPct = Math.min(
    100,
    Math.round((preview.cappedSeconds / (preview.maxCapHours * 3600)) * 100)
  );

  return (
    <ModalShell
      title="Dojo Latihan & Patroli Idle"
      subtitle="Progres berjalan otomatis secara real-time maupun saat browser ditutup (100% offline)."
      onClose={onClose}
      rightSlot={
        <div className="font-mono-num text-sm font-bold text-[#FDE047]">
          <AnimatedCounter value={profile.gold} suffix=" Gold" />
        </div>
      }
    >
      {claimToast && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2.5 text-sm font-semibold text-[#14532D]">
          {claimToast}
        </div>
      )}

      {/* Top Live Training Banner + Claim Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Live Animated Training Preview */}
        <div className="flex flex-col justify-between rounded-xl border-2 border-[#1E293B] bg-[#141D2F] p-5 text-[#F4F7FB] lg:col-span-5">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Dojo Level {dojoLv} (Tanpa Batas ∞)</span>
            <span className="font-mono-num font-bold text-[#86EFAC]">
              Kecepatan {Math.round(preview.speedMultiplier * 100)}%
            </span>
          </div>

          <div className="relative my-4 flex items-end justify-center gap-3 overflow-hidden rounded-lg border border-[#334155] bg-[#0B1120]/80 py-4">
            <ParticleBurst burstKey={claimBurstKey} theme="emas" count={14} radius={74} />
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
              reincarnationCount={profile.reincarnation?.count ?? 0}
              animState={trainingSwing ? 'attack' : 'idle'}
              size={136}
            />
            {activeOwnedPet && activePetSpecies && (
              <PetSprite
                visualType={activePetSpecies.visualType}
                primaryColor={activePetSpecies.primaryColor}
                accentColor={activePetSpecies.accentColor}
                evolved={activeOwnedPet.evolved}
                enhanceLevel={activeOwnedPet.enhanceLevel ?? 0}
                animState={trainingSwing ? 'idle' : 'cast'}
                size={80}
              />
            )}
            {/* Wooden Training Dummy */}
            <svg width="58" height="96" viewBox="0 0 60 100" aria-hidden="true">
              <ellipse cx="30" cy="92" rx="18" ry="5" fill="rgba(0,0,0,0.45)" />
              <rect x="24" y="42" width="12" height="50" rx="3" fill="#8C5A32" stroke="#0F172A" strokeWidth="3" />
              <rect x="8" y="48" width="44" height="10" rx="4" fill="#A16B3E" stroke="#0F172A" strokeWidth="3" />
              <circle cx="30" cy="26" r="14" fill="#B67C4A" stroke="#0F172A" strokeWidth="3" />
              <circle cx="30" cy="66" r="7" fill="#DC2626" stroke="#0F172A" strokeWidth="2" />
            </svg>
          </div>

          {/* Speed Bonuses Breakdown */}
          <div className="space-y-1 text-xs text-[#94A3B8]">
            <div className="flex justify-between">
              <span>Bonus Fasilitas Dojo (Lv.{dojoLv})</span>
              <span className="font-mono-num font-bold text-white">+{preview.dojoBonusPct}%</span>
            </div>
            <div className="flex justify-between">
              <span>Bonus Pet Aktif</span>
              <span className="font-mono-num font-bold text-white">+{preview.petBonusPct}%</span>
            </div>
            <div className="flex justify-between">
              <span>Bonus Rekan NPC ({profile.hiredNpcIds.length} direkrut)</span>
              <span className="font-mono-num font-bold text-white">+{preview.npcBonusPct}%</span>
            </div>
            {preview.reincarnationBonusPct > 0 && (
              <div className="flex justify-between text-[#E9D5FF]">
                <span>Bonus Pohon Prestige</span>
                <span className="font-mono-num font-bold text-[#FDE047]">
                  +{preview.reincarnationBonusPct}%
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Pending Rewards & Claim Controls */}
        <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <Clock className="h-4 w-4 text-[#DC2626]" />
                <span>Durasi Terkumpul:</span>
                <span className="font-mono-num text-[#DC2626]">
                  {formatDurationId(preview.cappedSeconds)}
                </span>
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#475569]">
                Maks Penyimpanan Offline: {preview.maxCapHours} jam ({capProgressPct}%)
              </span>
            </div>

            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full bg-[#16A34A] transition-all duration-300"
                style={{ width: `${capProgressPct}%` }}
              />
            </div>

            {/* Accumulated Counters */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-[#F4F7FB] p-3 border border-[#CBD5E1]">
                <div className="text-xs text-[#475569]">XP Karakter</div>
                <div className="mt-0.5 text-lg font-bold text-[#16A34A]">
                  <AnimatedCounter value={preview.pendingXp} prefix="+" durationMs={300} />
                </div>
                <div className="font-mono-num text-[11px] text-[#64748B]">
                  {preview.xpPerMin}/mnt
                </div>
              </div>

              <div className="rounded-lg bg-[#F4F7FB] p-3 border border-[#CBD5E1]">
                <div className="text-xs text-[#475569]">Gold</div>
                <div className="mt-0.5 text-lg font-bold text-[#B45309]">
                  <AnimatedCounter value={preview.pendingGold} prefix="+" durationMs={300} />
                </div>
                <div className="font-mono-num text-[11px] text-[#64748B]">
                  {preview.goldPerMin}/mnt
                </div>
              </div>

              <div className="rounded-lg bg-[#F4F7FB] p-3 border border-[#CBD5E1]">
                <div className="text-xs text-[#475569]">Poin Bakat</div>
                <div className="mt-0.5 text-lg font-bold text-[#0284C7]">
                  <AnimatedCounter value={preview.pendingTp} prefix="+" suffix=" TP" durationMs={300} />
                </div>
                <div className="font-mono-num text-[11px] text-[#64748B]">
                  {preview.tpPerMin}/mnt
                </div>
              </div>

              <div className="rounded-lg bg-[#F4F7FB] p-3 border border-[#CBD5E1]">
                <div className="text-xs text-[#475569]">XP Pet Aktif</div>
                <div className="mt-0.5 text-lg font-bold text-[#7E22CE]">
                  <AnimatedCounter value={preview.pendingPetXp} prefix="+" durationMs={300} />
                </div>
                <div className="font-mono-num text-[11px] text-[#64748B]">
                  {activeOwnedPet ? `${preview.petXpPerMin}/mnt` : 'Belum ada Pet'}
                </div>
              </div>
            </div>

            {preview.pendingMaterial && (
              <div className="mt-3 text-xs font-bold text-[#9A3412]">
                Bonus Material Terkumpul: +{preview.pendingMaterial.count}{' '}
                {MATERIAL_BY_ID[preview.pendingMaterial.materialId]?.name}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ImpactButton
              theme="emas"
              disabled={preview.pendingXp === 0 && preview.pendingGold === 0}
              onClick={() => claimNow()}
              className="flex-1"
            >
              <Sparkles className="h-4 w-4" />
              Klaim Hasil Latihan Sekarang
            </ImpactButton>

            <SakugaButton
              variant="cedar"
              sparkOnClick
              sparkTheme="emas"
              disabled={!canUpgrade}
              onClick={handleUpgradeDojo}
              className="text-[#FDE047]"
            >
              <ArrowUpCircle className="h-4 w-4" />
              Tingkatkan Dojo Lv.{dojoLv + 1} ({upgradeCost.toLocaleString('id-ID')} Gold)
            </SakugaButton>
          </div>
        </div>
      </div>

      {/* Zone Selector */}
      <div className="mt-6">
        <h3 className="font-display text-lg font-bold text-[#0F172A]">
          Pilih Zona Latihan &amp; Patroli Otomatis
        </h3>
        <p className="text-xs text-[#475569]">
          Mengganti zona akan otomatis mengklaim hasil yang sudah terkumpul agar tidak terbuang.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          {IDLE_ZONE_CATALOG.map((zone) => {
            const isActive = profile.idleState.activeZoneId === zone.id;
            const unlocked =
              profile.level >= zone.minLevel && hasRequiredRank(profile.rank, zone.requiredRank);
            const mat = zone.bonusMaterialId ? MATERIAL_BY_ID[zone.bonusMaterialId] : null;

            return (
              <div
                key={zone.id}
                className={`flex flex-col justify-between rounded-xl border-2 p-4 transition-colors ${
                  isActive
                    ? 'border-[#DC2626] bg-[#FEF2F2]/75'
                    : 'border-[#CBD5E1] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F172A]">
                      {zone.name}
                    </h4>
                    <span className="font-mono-num text-xs font-bold text-[#475569]">
                      Min Lv.{zone.minLevel}
                      {zone.requiredRank ? ` · ${zone.requiredRank}` : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569]">{zone.description}</p>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-mono-num text-xs font-semibold text-[#0F172A]">
                    <span>{Math.round(zone.xpPerMin * preview.speedMultiplier)} XP/mnt</span>
                    <span>{Math.round(zone.goldPerMin * preview.speedMultiplier)} Gold/mnt</span>
                    <span>{Math.round(zone.tpPerMin * preview.speedMultiplier)} TP/mnt</span>
                  </div>
                  {mat && (
                    <div className="mt-1 text-xs font-medium text-[#9A3412]">
                      Bonus drop: {mat.name} (tiap {zone.materialDropMinutes} menit)
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-[#E6EDF6]">
                  {isActive ? (
                    <span className="text-xs font-bold text-[#15803D]">
                      Sedang Aktif Berlatih di Zona Ini
                    </span>
                  ) : (
                    <SakugaButton
                      variant="cedar"
                      size="sm"
                      disabled={!unlocked}
                      onClick={() => claimNow(zone.id)}
                    >
                      {unlocked
                        ? 'Pindah ke Zona Ini'
                        : `Terkunci (Butuh Lv.${zone.minLevel}${zone.requiredRank ? ` & ${zone.requiredRank}` : ''})`}
                    </SakugaButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
};
