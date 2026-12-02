import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Flame, ScrollText, Sparkles, Swords } from 'lucide-react';
import { ELEMENT_INFO } from '../../game/catalog';
import {
  buildEndlessTowerBattleConfig,
  getReincarnationBonuses,
  getTowerFloorSummary,
} from '../../game/reincarnationSystem';
import { soundFx } from '../../game/sound';
import type { BattleConfig, NinjaProfile } from '../../game/types';
import { BossEnemySprite } from '../sprites/CreatureSprite';
import { ElementEmblem } from '../sprites/ElementEmblem';
import { EnemySheetSprite } from '../sprites/EnemySheetSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedToggle, ImpactButton, SakugaButton } from '../vfx';

interface EndlessTowerModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

export const EndlessTowerModal: React.FC<EndlessTowerModalProps> = ({
  profile,
  onUpdateProfile,
  onStartBattle,
  onClose,
}) => {
  const bestFloor = profile.towerBestFloor ?? 0;
  const maxSelectableFloor = bestFloor + 1;
  const initialFloor = Math.min(maxSelectableFloor, Math.max(1, profile.towerCurrentFloor ?? maxSelectableFloor));

  const [selectedFloor, setSelectedFloor] = useState<number>(initialFloor);
  const [autoRepeat, setAutoRepeat] = useState(false);

  const summary = getTowerFloorSummary(selectedFloor, profile);
  const reinc = getReincarnationBonuses(profile);
  const xpGoldMult = 1 + reinc.xpGoldPct / 100;

  const setFloorSafe = (target: number) => {
    const clamped = Math.max(1, Math.min(maxSelectableFloor, target));
    soundFx.playClick();
    setSelectedFloor(clamped);
    onUpdateProfile({
      ...profile,
      towerCurrentFloor: clamped,
    });
  };

  const handleLaunch = () => {
    soundFx.playClick();
    const cfg = buildEndlessTowerBattleConfig(selectedFloor, profile);
    onUpdateProfile({
      ...profile,
      towerCurrentFloor: selectedFloor,
    });
    onStartBattle(cfg, autoRepeat && selectedFloor <= bestFloor);
  };

  // Next 4 milestone Boss floors (multiples of 5) around current progress
  const baseMilestone = Math.max(5, Math.floor((bestFloor + 1) / 5) * 5);
  const milestoneFloors = [0, 1, 2, 3].map((i) => baseMilestone + i * 5);

  return (
    <ModalShell
      title="Menara Abadi (Lantai Tanpa Batas)"
      subtitle="Daki lantai demi lantai tanpa batas akhir. Setiap kelipatan 5 lantai dijaga Boss berhadiah Gulungan Rahasia & Jiwa Chakra!"
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3">
          <AnimatedToggle
            checked={autoRepeat}
            onChange={(next) => {
              soundFx.playClick();
              setAutoRepeat(next);
            }}
            label="Auto-Farm Lantai"
            activeColor="#15803D"
            className="bg-[#1E293B] text-[#F4F7FB]"
          />
          <span className="font-mono-num text-sm font-bold text-[#FDE047] whitespace-nowrap">
            Rekor: Lt.{bestFloor}
          </span>
        </div>
      }
    >
      {/* Top Floor Navigator Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#D9A74A]/80 bg-[#1D1614] px-4 py-3 text-[#F8EFE2]">
        <div className="flex items-center gap-2.5">
          <Crown className="h-5 w-5 text-[#FDE047]" />
          <div>
            <div className="text-[11px] font-semibold text-[#D6C3AC]">
              Lantai Dipilih (Terbuka hingga Lt.{maxSelectableFloor})
            </div>
            <div className="font-display text-lg font-extrabold text-white">
              Lantai {selectedFloor}{' '}
              {summary.isBossFloor ? (
                <span className="text-sm text-[#FDE047]">· PENJAGA BOSS</span>
              ) : (
                <span className="text-sm text-[#CBD5E1]">· Regu Menara</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <SakugaButton
            variant="cedar"
            size="sm"
            disabled={selectedFloor <= 1}
            onClick={() => setFloorSafe(selectedFloor - 5)}
            className="font-mono-num"
          >
            -5
          </SakugaButton>
          <SakugaButton
            variant="cedar"
            size="sm"
            disabled={selectedFloor <= 1}
            onClick={() => setFloorSafe(selectedFloor - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </SakugaButton>
          <span className="min-w-[68px] text-center font-mono-num text-sm font-extrabold text-[#FDE047]">
            Lt.{selectedFloor}
          </span>
          <SakugaButton
            variant="cedar"
            size="sm"
            disabled={selectedFloor >= maxSelectableFloor}
            onClick={() => setFloorSafe(selectedFloor + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </SakugaButton>
          <SakugaButton
            variant="cedar"
            size="sm"
            disabled={selectedFloor >= maxSelectableFloor}
            onClick={() => setFloorSafe(selectedFloor + 5)}
            className="font-mono-num"
          >
            +5
          </SakugaButton>
          {selectedFloor !== maxSelectableFloor && (
            <SakugaButton
              variant="primary"
              size="sm"
              onClick={() => setFloorSafe(maxSelectableFloor)}
              className="whitespace-nowrap"
            >
              Ke Lantai Terjauh (Lt.{maxSelectableFloor})
            </SakugaButton>
          )}
        </div>
      </div>

      {/* Main Floor Showcase */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Enemy Formation Preview */}
        <div
          className={`rounded-xl border-2 p-4 lg:col-span-7 ${
            summary.isBossFloor
              ? 'border-[#DC2626] bg-gradient-to-b from-[#2A1515] to-[#1A1010] text-[#FDF6E7]'
              : 'border-[#CBD5E1] bg-white text-[#0F172A]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className={summary.isBossFloor ? 'text-[#FCA5A5]' : 'text-[#475569]'}>
              Formasi Musuh Lantai {summary.floor}
            </span>
            <span
              className={`font-mono-num ${
                summary.isBossFloor ? 'text-[#FDE047]' : 'text-[#DC2626]'
              }`}
            >
              Rekomendasi Lv.{summary.recommendedLevel}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {summary.enemies.map((enemy) => (
              <div
                key={enemy.id}
                className={`flex items-center gap-3 rounded-xl border p-3 ${
                  summary.isBossFloor
                    ? 'border-[#7F1D1D] bg-[#140B0B]/80'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#9B7542] bg-[#141D2F]">
                  {enemy.hdPortraitUrl ? (
                    <img
                      src={enemy.hdPortraitUrl}
                      alt={enemy.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                      draggable={false}
                    />
                  ) : enemy.spriteId ? (
                    <EnemySheetSprite
                      spriteId={enemy.spriteId}
                      scaleOverride={enemy.spriteScale}
                      size={74}
                    />
                  ) : (
                    <BossEnemySprite visualType={enemy.visualType} size={74} />
                  )}
                  <div className="absolute bottom-0.5 right-0.5">
                    <ElementEmblem category={enemy.element} size={18} />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-bold">{enemy.name}</div>
                  <div
                    className={`mt-0.5 text-[11px] font-semibold ${
                      summary.isBossFloor ? 'text-[#CBD5E1]' : 'text-[#475569]'
                    }`}
                  >
                    Lv.{enemy.level} · Elemen {ELEMENT_INFO[enemy.element].name}
                  </div>
                  <div className="mt-1.5 space-y-0.5 font-mono-num text-[11px] font-bold">
                    <div className={summary.isBossFloor ? 'text-[#FCA5A5]' : 'text-[#DC2626]'}>
                      HP {enemy.maxHp.toLocaleString('id-ID')}
                    </div>
                    <div className={summary.isBossFloor ? 'text-[#FDE047]' : 'text-[#B45309]'}>
                      ATK {enemy.attack.toLocaleString('id-ID')} · DEF {enemy.defense.toLocaleString('id-ID')}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Rewards & Launch Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-5">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Hadiah Penaklukan Lantai {summary.floor}
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Termasuk bonus Reinkarnasi (+{reinc.xpGoldPct}% XP &amp; Gold).
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2.5 font-mono-num text-sm font-bold">
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[#16A34A]">
                +{Math.round(summary.rewardXp * xpGoldMult).toLocaleString('id-ID')} XP
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[#B45309]">
                +{Math.round(summary.rewardGold * xpGoldMult).toLocaleString('id-ID')} Gold
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[#0284C7]">
                +{summary.rewardTp.toLocaleString('id-ID')} TP
              </div>
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[#7E22CE]">
                {summary.rewardJiwaChakra > 0
                  ? `+${summary.rewardJiwaChakra} Jiwa Chakra`
                  : 'Boss tiap Lt.5'}
              </div>
            </div>

            {summary.rewardScrolls > 0 && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#D8B4FE] bg-[#FAF5FF] px-3 py-2 text-xs font-bold text-[#6B21A8]">
                <ScrollText className="h-4 w-4 shrink-0" />
                <span>
                  Hadiah Perdana Lantai {summary.floor}: +{summary.rewardScrolls} Gulungan Rahasia!
                </span>
              </div>
            )}

            <div className="mt-3 text-xs text-[#475569]">
              <strong className="text-[#0F172A]">Tips Menara Abadi:</strong> Setelah menang, kamu
              bisa langsung menekan tombol <em>Lanjut Lantai Berikutnya</em> di layar kemenangan
              tanpa kembali ke desa.
            </div>
          </div>

          <div className="mt-4 border-t border-[#E6EDF6] pt-3">
            <ImpactButton
              theme={summary.isBossFloor ? 'api' : 'emas'}
              onClick={handleLaunch}
              className="w-full"
            >
              {summary.isBossFloor ? (
                <Flame className="h-4 w-4" />
              ) : (
                <Swords className="h-4 w-4" />
              )}
              {autoRepeat && selectedFloor <= bestFloor
                ? `Auto-Farm Lantai ${selectedFloor}`
                : `Tantang Lantai ${selectedFloor}`}
            </ImpactButton>
          </div>
        </div>
      </div>

      {/* Upcoming Boss Milestones Strip */}
      <div className="mt-5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#475569]">
          <Sparkles className="h-3.5 w-3.5 text-[#7E22CE]" />
          Tonggak Hadiah Boss Kelipatan 5 (Tak Terbatas)
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {milestoneFloors.map((mf) => {
            const cleared = bestFloor >= mf;
            const jiwaBonus = 2 + Math.floor(mf / 5);
            const canJump = mf <= maxSelectableFloor;
            return (
              <button
                key={mf}
                type="button"
                disabled={!canJump}
                onClick={() => setFloorSafe(mf)}
                className={`rounded-lg border p-2.5 text-left transition-colors ${
                  cleared
                    ? 'border-[#16A34A] bg-[#F0FDF4] cursor-pointer hover:bg-[#DCFCE7]'
                    : canJump
                    ? 'border-[#D9A74A] bg-[#FEF9E7] cursor-pointer hover:bg-[#FEF08A]/50'
                    : 'border-[#CBD5E1] bg-white opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="text-[#0F172A]">Lantai {mf}</span>
                  <span className={cleared ? 'text-[#15803D]' : 'text-[#B45309]'}>
                    {cleared ? 'Lulus' : canJump ? 'Siap' : 'Terkunci'}
                  </span>
                </div>
                <div className="mt-1 font-mono-num text-[11px] font-bold text-[#6B21A8]">
                  +1 Gulungan · +{jiwaBonus} Jiwa
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </ModalShell>
  );
};
