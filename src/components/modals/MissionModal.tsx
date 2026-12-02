import React, { useState } from 'react';
import { Swords } from 'lucide-react';
import { ELEMENT_INFO, MATERIAL_BY_ID, MISSION_CATALOG } from '../../game/catalog';
import { hasRequiredRank } from '../../game/engine';
import { computePlayerLuck, previewMissionDropChance } from '../../game/lootSystem';
import { soundFx } from '../../game/sound';
import type { BattleConfig, MissionDef, NinjaProfile } from '../../game/types';
import { EnemySheetSprite } from '../sprites/EnemySheetSprite';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedToggle, ImpactButton, MotionCard } from '../vfx';

interface MissionModalProps {
  profile: NinjaProfile;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

const RANKS: MissionDef['rank'][] = ['D', 'C', 'B', 'A', 'S'];

export const MissionModal: React.FC<MissionModalProps> = ({
  profile,
  onStartBattle,
  onClose,
}) => {
  const [selectedRank, setSelectedRank] = useState<MissionDef['rank']>('D');
  const [autoRepeat, setAutoRepeat] = useState(false);

  const filtered = MISSION_CATALOG.filter((m) => m.rank === selectedRank);
  const luckSnapshot = computePlayerLuck(profile);

  const launchMission = (mission: MissionDef) => {
    soundFx.playClick();
    const canRepeat = profile.completedMissionIds.includes(mission.id);
    const config: BattleConfig = {
      title: `Misi Rank ${mission.rank}: ${mission.title}`,
      subtitle: mission.description,
      backdrop: mission.backdrop,
      enemies: mission.enemies,
      allowParty: true,
      allowItems: true,
      canAutoRepeat: true,
      rewardXp: mission.rewardXp,
      rewardGold: mission.rewardGold,
      rewardTp: mission.rewardTp,
      dropMaterialId: mission.dropMaterialId,
      dropChance: mission.dropChance,
      dropCountMin: 1,
      dropCountMax: 1,
      source: { type: 'mission', missionId: mission.id },
    };
    onStartBattle(config, autoRepeat && canRepeat);
  };

  return (
    <ModalShell
      title="Balai Misi Desa Pemburu"
      subtitle="Selesaikan misi bertingkat dari Rank D hingga S untuk meraih XP, Gold, dan Poin Bakat."
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3">
          <span className="font-mono-num text-xs font-bold text-[#FDE047] whitespace-nowrap">
            Luck {luckSnapshot.totalLuck} · {luckSnapshot.tierLabel}
          </span>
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
        </div>
      }
    >
      {/* Rank Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#CBD5E1] pb-4">
        {RANKS.map((rank) => {
          const active = selectedRank === rank;
          return (
            <button
              key={rank}
              type="button"
              onClick={() => {
                soundFx.playClick();
                setSelectedRank(rank);
              }}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#DC2626] text-white'
                  : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#DCE6F2]'
              }`}
            >
              Misi Rank {rank}
            </button>
          );
        })}
      </div>

      {/* Mission Cards */}
      <div className="mt-5 space-y-3">
        {filtered.map((m, idx) => {
          const unlocked =
            profile.level >= m.minLevel && hasRequiredRank(profile.rank, m.requiredRank);
          const completed = profile.completedMissionIds.includes(m.id);
          const dropMat = m.dropMaterialId ? MATERIAL_BY_ID[m.dropMaterialId] : null;

          return (
            <MotionCard
              key={m.id}
              index={idx}
              className="flex flex-col justify-between gap-4 rounded-xl border border-[#CBD5E1] bg-white p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                {m.enemies.some((e) => e.spriteId) && (
                  <div className="hidden shrink-0 items-center -space-x-2 rounded-xl border border-[#CBD5E1] bg-[#1D1614] px-2 py-1 sm:flex">
                    {m.enemies.slice(0, 2).map((e, eIdx) =>
                      e.spriteId ? (
                        <EnemySheetSprite
                          key={`${m.id}_e_${eIdx}`}
                          spriteId={e.spriteId}
                          staticPreview
                          size={56}
                        />
                      ) : null
                    )}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#475569]">
                  <span className="text-[#DC2626] font-bold">Rank {m.rank}</span>
                  <span>·</span>
                  <span>Min Lv.{m.minLevel}</span>
                  {m.requiredRank && (
                    <>
                      <span>·</span>
                      <span>Pangkat {m.requiredRank}</span>
                    </>
                  )}
                  {completed && (
                    <>
                      <span>·</span>
                      <span className="text-[#15803D]">Sudah Selesai</span>
                    </>
                  )}
                </div>

                <h3 className="mt-1 font-display text-lg font-bold text-[#0F172A]">
                  {m.title}
                </h3>
                <p className="mt-1 text-sm text-[#475569]">{m.description}</p>

                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span className="text-[#1E293B]">
                    Lawan:{' '}
                    <strong>
                      {m.enemies
                        .map((e) => `${e.name} (Lv.${e.level} ${ELEMENT_INFO[e.element].name})`)
                        .join(', ')}
                    </strong>
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono-num text-xs font-bold">
                  <span className="text-[#15803D]">+{m.rewardXp} XP</span>
                  <span className="text-[#B45309]">+{m.rewardGold} Gold</span>
                  <span className="text-[#2563EB]">+{m.rewardTp} TP</span>
                  {dropMat && (() => {
                    const mLoot = previewMissionDropChance(profile, m);
                    return (
                      <span className="text-[#9A3412]">
                        Drop Dinamis: {dropMat.name} ({mLoot.effectiveTriggerPct}% · Langka+ {mLoot.rarePlusPct}%)
                      </span>
                    );
                  })()}
                </div>
                </div>
              </div>

              <div className="shrink-0">
                <ImpactButton
                  theme={m.enemies[0]?.element ?? 'api'}
                  disabled={!unlocked}
                  onClick={() => launchMission(m)}
                >
                  <Swords className="h-4 w-4" />
                  {unlocked
                    ? autoRepeat && completed
                      ? 'Mulai Auto-Farm'
                      : 'Ambil Misi'
                    : `Butuh Lv.${m.minLevel}${m.requiredRank ? ` / ${m.requiredRank}` : ''}`}
                </ImpactButton>
              </div>
            </MotionCard>
          );
        })}
      </div>
    </ModalShell>
  );
};
