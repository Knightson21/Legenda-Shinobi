import React, { useState } from 'react';
import { Swords, Trophy } from 'lucide-react';
import { ARENA_OPPONENTS, EQUIPMENT_CATALOG } from '../../game/catalog';
import { SLOT_LABELS } from '../../game/customEquipmentSystem';
import { soundFx } from '../../game/sound';
import type { ArenaOpponentDef, BattleConfig, EquipmentDef, NinjaProfile } from '../../game/types';
import { ModalShell } from '../ui/ModalShell';

interface ArenaModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

export const ArenaModal: React.FC<ArenaModalProps> = ({
  profile,
  onUpdateProfile,
  onStartBattle,
  onClose,
}) => {
  const [tab, setTab] = useState<'tanding' | 'toko'>('tanding');
  const [mode, setMode] = useState<'1v1' | '3v3'>('1v1');
  const [notice, setNotice] = useState<string | null>(null);

  const currentTier =
    profile.arenaPoints >= 500
      ? 'Kage'
      : profile.arenaPoints >= 260
      ? 'Emas'
      : profile.arenaPoints >= 100
      ? 'Perak'
      : 'Perunggu';

  const arenaGear = EQUIPMENT_CATALOG.filter(
    (e) => e.source === 'arena' && (e.slot === 'badan' || e.slot === 'senjata')
  );

  const leaderboard = [
    { name: 'Master Kurokage', tier: 'Kage', points: 540, isPlayer: false },
    { name: 'Shinji si Pedang Petir', tier: 'Emas', points: 310, isPlayer: false },
    { name: 'Hana si Pengendali Angin', tier: 'Perak', points: 145, isPlayer: false },
    { name: 'Kenji si Genin Muda', tier: 'Perunggu', points: 45, isPlayer: false },
    { name: `${profile.name} (Kamu)`, tier: currentTier, points: profile.arenaPoints, isPlayer: true },
  ].sort((a, b) => b.points - a.points);

  const startArenaMatch = (opp: ArenaOpponentDef) => {
    soundFx.playClick();
    const enemies = mode === '1v1' ? opp.team1v1 : opp.team3v3;
    const config: BattleConfig = {
      title: `Arena ${mode}: Melawan ${opp.name}`,
      subtitle: `Divisi ${opp.tier} · Kalahkan bot shinobi untuk Poin Arena & Trofi.`,
      backdrop: 'arena',
      enemies,
      allowParty: mode === '3v3',
      allowItems: false,
      canAutoRepeat: false,
      rewardXp: opp.rewardXp,
      rewardGold: opp.rewardGold,
      rewardTp: Math.round(opp.rewardPoints * 0.8),
      rewardArenaPoints: opp.rewardPoints,
      rewardTrophies: opp.rewardTrophies,
      source: { type: 'arena', opponentId: opp.id, mode },
    };
    onStartBattle(config, false);
  };

  const buyArenaGear = (eq: EquipmentDef) => {
    const costTrophies = eq.priceTrophies ?? 0;
    if (profile.ownedEquipmentIds.includes(eq.id)) return;
    if (profile.arenaTrophies < costTrophies || profile.gold < eq.priceGold) return;
    soundFx.playLevelUp();
    onUpdateProfile({
      ...profile,
      gold: profile.gold - eq.priceGold,
      arenaTrophies: profile.arenaTrophies - costTrophies,
      ownedEquipmentIds: [...profile.ownedEquipmentIds, eq.id],
      equipped: {
        ...profile.equipped,
        [eq.slot]: eq.id,
      },
    });
    setNotice(`Berhasil menukar Trofi untuk ${eq.name}!`);
  };

  return (
    <ModalShell
      title="Arena Turnamen Offline"
      subtitle="Tantang tim Shinobi AI berperingkat (1v1 atau 3v3) untuk meraih Trofi dan gelar Kage."
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3 font-mono-num text-xs font-bold">
          <span className="text-[#FDE047]">Divisi {currentTier} ({profile.arenaPoints} Poin)</span>
          <span className="text-[#86EFAC]">{profile.arenaTrophies} Trofi</span>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('tanding');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'tanding' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Swords className="h-4 w-4" />
            Pertandingan Arena
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('toko');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === 'toko' ? 'bg-[#141D2F] text-[#F4F7FB]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            Toko Trofi Arena
          </button>
        </div>

        {tab === 'tanding' && (
          <div className="flex rounded-lg bg-[#E6EDF6] p-1">
            {(['1v1', '3v3'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setMode(m);
                }}
                className={`rounded-md px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                  mode === m ? 'bg-[#141D2F] text-[#F4F7FB]' : 'text-[#475569]'
                }`}
              >
                Mode {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'tanding' ? (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Opponents */}
          <div className="space-y-3 lg:col-span-8">
            <div className="text-xs text-[#475569]">
              {mode === '1v1'
                ? 'Mode 1v1: Kamu bertarung sendiri (bersama Pet) melawan kapten bot. Item konsumsi dinonaktifkan.'
                : 'Mode 3v3: Kamu + Rekan NPC + Pet melawan 3 Shinobi bot. Item konsumsi dinonaktifkan.'}
            </div>
            {ARENA_OPPONENTS.map((opp) => (
              <div
                key={opp.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#CBD5E1] bg-white p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-xs font-semibold text-[#475569]">
                    Divisi {opp.tier} · Lv.{opp.level} · Mode {mode}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    {opp.name}
                  </h3>
                  <div className="mt-1 font-mono-num text-xs font-bold text-[#15803D]">
                    +{opp.rewardPoints} Poin Arena · +{opp.rewardTrophies} Trofi · +{opp.rewardGold} Gold
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startArenaMatch(opp)}
                  className="rounded-lg bg-[#DC2626] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer whitespace-nowrap"
                >
                  Tantang ({mode})
                </button>
              </div>
            ))}
          </div>

          {/* Local Offline Leaderboard */}
          <div className="rounded-xl border border-[#CBD5E1] bg-[#E6EDF6] p-4 lg:col-span-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              Papan Peringkat Lokal
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Kemenangan: <strong className="font-mono-num">{profile.arenaWins}</strong> · Capai 500 Poin untuk menjuarai Divisi Kage Arena.
            </p>
            <div className="mt-3 space-y-2">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.name}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                    row.isPlayer
                      ? 'bg-[#141D2F] font-bold text-[#FDE047]'
                      : 'bg-white text-[#0F172A]'
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {row.name}
                  </span>
                  <span className="font-mono-num font-bold shrink-0">{row.points} P</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {arenaGear.map((eq) => {
            const owned = profile.ownedEquipmentIds.includes(eq.id);
            const canBuy =
              !owned &&
              profile.arenaTrophies >= (eq.priceTrophies ?? 0) &&
              profile.gold >= eq.priceGold;
            return (
              <div
                key={eq.id}
                className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4"
              >
                <div>
                  <div className="flex justify-between text-xs text-[#475569]">
                    <span className="font-bold">{SLOT_LABELS[eq.slot]} Eksklusif Arena</span>
                    <span className="font-mono-num font-bold text-[#B45309]">
                      {eq.priceTrophies} Trofi + {eq.priceGold.toLocaleString('id-ID')} Gold
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                    {eq.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#475569]">{eq.description}</p>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-semibold text-[#15803D]">
                    {eq.bonusDamage > 0 && <span>+{eq.bonusDamage} Serangan</span>}
                    {eq.bonusMaxHp > 0 && <span>+{eq.bonusMaxHp} HP</span>}
                    {eq.bonusMaxCp > 0 && <span>+{eq.bonusMaxCp} CP</span>}
                    {eq.bonusCrit > 0 && <span>+{eq.bonusCrit}% Kritis</span>}
                    {eq.bonusSpeed > 0 && <span>+{eq.bonusSpeed} Cepat</span>}
                  </div>
                </div>
                <div className="mt-4 border-t border-[#E6EDF6] pt-3">
                  {owned ? (
                    <span className="text-xs font-bold text-[#15803D]">Sudah Dimiliki</span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => buyArenaGear(eq)}
                      className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-45 cursor-pointer"
                    >
                      Tukar Trofi &amp; Pakai
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};
