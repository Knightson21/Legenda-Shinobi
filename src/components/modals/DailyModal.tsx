import React, { useEffect, useRef, useState } from 'react';
import { CalendarCheck, CheckCircle2, Disc3, Gift, ScrollText, Sparkles } from 'lucide-react';
import { CONSUMABLE_BY_ID, MATERIAL_BY_ID } from '../../game/catalog';
import {
  DAILY_SPIN_WEDGES,
  DAILY_TASKS,
  MAX_PAID_SPINS_PER_DAY,
  PAID_SPIN_COST_GOLD,
  STREAK_REWARDS,
  getLocalDateKey,
  normalizeDailyState,
  rollDailySpinWedgeIndex,
} from '../../game/dailySystem';
import { applyXpAndRewards } from '../../game/engine';
import { soundFx } from '../../game/sound';
import type { DailySpinWedge, DailyTaskDef, NinjaProfile } from '../../game/types';
import { ModalShell } from '../ui/ModalShell';
import { AnimatedCounter, ImpactButton, MotionCard, SakugaButton, useVfx } from '../vfx';

interface DailyModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onClose: () => void;
}

function describeWedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad1 = ((startDeg - 90) * Math.PI) / 180;
  const rad2 = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad1);
  const y1 = cy + r * Math.sin(rad1);
  const x2 = cx + r * Math.cos(rad2);
  const y2 = cy + r * Math.sin(rad2);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(
    2
  )} ${y2.toFixed(2)} Z`;
}

export const DailyModal: React.FC<DailyModalProps> = ({
  profile,
  onUpdateProfile,
  onClose,
}) => {
  const { pushToast, effectiveQuality, prefersReducedMotion } = useVfx();
  const [tab, setTab] = useState<'misi' | 'spin'>('misi');
  const [notice, setNotice] = useState<string | null>(null);

  // Daily Spin Wheel animation state
  const [wheelDeg, setWheelDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastWonWedge, setLastWonWedge] = useState<DailySpinWedge | null>(null);
  const spinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current !== null) {
        window.clearTimeout(spinTimerRef.current);
      }
    };
  }, []);

  const daily = normalizeDailyState(profile.dailyState);
  const currentStreakDay = Math.max(1, Math.min(7, daily.loginStreak));
  const todayStreakReward = STREAK_REWARDS[currentStreakDay - 1] ?? STREAK_REWARDS[0];
  const paidSpinsRemaining = Math.max(0, MAX_PAID_SPINS_PER_DAY - daily.paidSpinsToday);
  const scrollCount = profile.secretScrolls ?? 0;

  const handleClaimStreak = () => {
    if (daily.streakClaimedToday) return;
    const { updated, levelsGained } = applyXpAndRewards(profile, {
      xp: todayStreakReward.xp,
      gold: todayStreakReward.gold,
      tp: todayStreakReward.tp,
    });
    const nextProfile: NinjaProfile = {
      ...updated,
      secretScrolls: (updated.secretScrolls ?? 0) + todayStreakReward.scrolls,
      dailyState: {
        ...daily,
        lastStreakDateKey: getLocalDateKey(),
        streakClaimedToday: true,
      },
    };
    onUpdateProfile(nextProfile);
    if (levelsGained > 0 || todayStreakReward.scrolls > 0) {
      soundFx.playLevelUp();
    } else {
      soundFx.playCoin();
    }
    const rewardText = `+${todayStreakReward.gold} Gold · +${todayStreakReward.xp} XP · +${
      todayStreakReward.tp
    } TP${todayStreakReward.scrolls > 0 ? ` · +${todayStreakReward.scrolls} Gulungan Rahasia` : ''}`;
    setNotice(`Absensi Hari ke-${currentStreakDay} diklaim: ${rewardText}`);
    pushToast({
      title: `Hadiah Absensi Hari ke-${currentStreakDay}!`,
      description: rewardText,
      tone: todayStreakReward.scrolls > 0 || levelsGained > 0 ? 'levelup' : 'sukses',
    });
  };

  const handleClaimTask = (task: DailyTaskDef) => {
    const val = daily.progress[task.metric] ?? 0;
    if (val < task.target || daily.claimedTaskIds.includes(task.id)) return;

    const { updated, levelsGained } = applyXpAndRewards(profile, {
      xp: task.rewardXp,
      gold: task.rewardGold,
      tp: task.rewardTp,
    });
    const scrollsAdded = task.rewardScrolls ?? 0;
    const nextProfile: NinjaProfile = {
      ...updated,
      secretScrolls: (updated.secretScrolls ?? 0) + scrollsAdded,
      dailyState: {
        ...daily,
        claimedTaskIds: [...daily.claimedTaskIds, task.id],
      },
    };
    onUpdateProfile(nextProfile);
    if (levelsGained > 0 || scrollsAdded > 0) {
      soundFx.playLevelUp();
    } else {
      soundFx.playCoin();
    }
    const summary = `+${task.rewardGold} Gold · +${task.rewardXp} XP · +${task.rewardTp} TP${
      scrollsAdded > 0 ? ` · +${scrollsAdded} Gulungan Rahasia` : ''
    }`;
    setNotice(`Misi "${task.title}" selesai: ${summary}`);
    pushToast({
      title: `Misi Harian Diklaim`,
      description: summary,
      tone: scrollsAdded > 0 || levelsGained > 0 ? 'levelup' : 'sukses',
    });
  };

  const triggerSpin = (useFree: boolean) => {
    if (spinning) return;
    if (useFree && daily.freeSpinsLeft <= 0) return;
    if (!useFree && (paidSpinsRemaining <= 0 || profile.gold < PAID_SPIN_COST_GOLD)) return;

    soundFx.playClick();
    setSpinning(true);
    setLastWonWedge(null);

    const chosenIdx = rollDailySpinWedgeIndex();
    const wedge = DAILY_SPIN_WEDGES[chosenIdx];
    const wedgeAngle = 360 / DAILY_SPIN_WEDGES.length;
    // Center angle of wedge i (clockwise from 12 o'clock)
    const centerDeg = chosenIdx * wedgeAngle + wedgeAngle / 2;
    const targetMod = (360 - centerDeg) % 360;
    const jitter = (Math.random() - 0.5) * (wedgeAngle * 0.45);
    const baseSpins = effectiveQuality === 'nonaktif' || prefersReducedMotion ? 1 : 5;
    const nextDeg =
      wheelDeg + baseSpins * 360 + ((targetMod - (wheelDeg % 360) + 360) % 360) + jitter;

    setWheelDeg(nextDeg);

    const animMs = effectiveQuality === 'nonaktif' || prefersReducedMotion ? 260 : 3200;
    spinTimerRef.current = window.setTimeout(() => {
      spinTimerRef.current = null;
      const goldDelta = (wedge.gold ?? 0) - (useFree ? 0 : PAID_SPIN_COST_GOLD);
      const baseWithSpend: NinjaProfile = {
        ...profile,
        gold: Math.max(0, profile.gold - (useFree ? 0 : PAID_SPIN_COST_GOLD)),
      };
      const { updated, levelsGained } = applyXpAndRewards(baseWithSpend, {
        xp: wedge.xp ?? 0,
        gold: wedge.gold ?? 0,
        tp: wedge.tp ?? 0,
        materials:
          wedge.materialId && wedge.materialQty
            ? [{ materialId: wedge.materialId, count: wedge.materialQty }]
            : [],
      });

      const nextConsumables = { ...updated.consumables };
      if (wedge.consumableId && wedge.consumableQty) {
        nextConsumables[wedge.consumableId] =
          (nextConsumables[wedge.consumableId] ?? 0) + wedge.consumableQty;
      }

      const nextProfile: NinjaProfile = {
        ...updated,
        secretScrolls: (updated.secretScrolls ?? 0) + (wedge.scrolls ?? 0),
        consumables: nextConsumables,
        dailyState: {
          ...daily,
          freeSpinsLeft: useFree ? Math.max(0, daily.freeSpinsLeft - 1) : daily.freeSpinsLeft,
          paidSpinsToday: useFree ? daily.paidSpinsToday : daily.paidSpinsToday + 1,
        },
      };

      onUpdateProfile(nextProfile);
      setSpinning(false);
      setLastWonWedge(wedge);

      if (wedge.id === 'spin_jackpot' || (wedge.scrolls ?? 0) > 0 || levelsGained > 0) {
        soundFx.playLevelUp();
      } else {
        soundFx.playCoin();
      }

      setNotice(
        `Roda berhenti di "${wedge.label}"!${
          !useFree && goldDelta < 0 ? ` (Biaya putar ${PAID_SPIN_COST_GOLD}G)` : ''
        }`
      );
      pushToast({
        title: wedge.id === 'spin_jackpot' ? 'JACKPOT RODA SHINOBI!' : 'Hadiah Roda Harian!',
        description: wedge.label,
        tone: wedge.id === 'spin_jackpot' || (wedge.scrolls ?? 0) > 0 ? 'levelup' : 'sukses',
      });
    }, animMs);
  };

  const wedgeAngle = 360 / DAILY_SPIN_WEDGES.length;

  return (
    <ModalShell
      title="Papan Misi Harian & Roda Keberuntungan"
      subtitle={`Tugas harian dan putaran roda reset otomatis setiap pergantian hari lokal (${daily.dateKey}).`}
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3 font-mono-num text-xs font-bold">
          <span className="text-[#FDE047]">
            <AnimatedCounter value={profile.gold} suffix=" Gold" />
          </span>
          <span className="inline-flex items-center gap-1 text-[#E9D5FF]">
            <ScrollText className="h-3.5 w-3.5 text-[#C084FC]" />
            <AnimatedCounter value={scrollCount} suffix=" Gulungan" />
          </span>
        </div>
      }
    >
      {notice && (
        <div className="mb-4 rounded-lg border border-[#15803D] bg-[#EAF7EE] px-4 py-2 text-sm font-semibold text-[#14532D]">
          {notice}
        </div>
      )}

      {/* Top Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CBD5E1] pb-4">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('misi');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'misi' ? 'bg-[#141D2F] text-[#F4F7FB]' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <CalendarCheck className="h-4 w-4" />
            Misi Harian &amp; Streak 7 Hari
          </button>
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              setTab('spin');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'spin' ? 'bg-[#B91C1C] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
            }`}
          >
            <Disc3 className="h-4 w-4" />
            Roda Keberuntungan ({daily.freeSpinsLeft > 0 ? '1 Gratis!' : `${paidSpinsRemaining}/3`})
          </button>
        </div>

        <div className="text-xs font-semibold text-[#475569]">
          Gulungan Rahasia digunakan di Akademi untuk membuka <strong className="text-[#7E22CE]">Jurus Kinjutsu</strong>.
        </div>
      </div>

      {tab === 'misi' ? (
        <div className="mt-5 space-y-5">
          {/* 7-Day Login Streak Strip */}
          <div className="rounded-xl border-2 border-[#D9A74A] bg-[#FAF3E4] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-extrabold text-[#1E1614]">
                  Absensi Beruntun 7 Hari · Hari ke-{currentStreakDay}
                </h3>
                <p className="text-xs text-[#5C473B]">
                  Klaim hadiah masuk harian setiap hari berturut-turut untuk memanen Gulungan Rahasia Kinjutsu.
                </p>
              </div>
              <ImpactButton
                theme="emas"
                disabled={daily.streakClaimedToday}
                onClick={handleClaimStreak}
                className="px-4 py-2 text-xs whitespace-nowrap"
              >
                <Gift className="h-4 w-4" />
                {daily.streakClaimedToday
                  ? `Absensi Hari ${currentStreakDay} Diklaim`
                  : `Klaim Hadiah Hari ${currentStreakDay}`}
              </ImpactButton>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {STREAK_REWARDS.map((day) => {
                const isToday = day.day === currentStreakDay;
                const isPast =
                  day.day < currentStreakDay || (isToday && daily.streakClaimedToday);
                return (
                  <div
                    key={day.day}
                    className={`rounded-lg border-2 p-2.5 text-center transition-colors ${
                      isToday && !daily.streakClaimedToday
                        ? 'border-[#DC2626] bg-white shadow-sm'
                        : isPast
                        ? 'border-[#16A34A] bg-[#EAF7EE]'
                        : 'border-[#D6C3AC] bg-white/75'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 text-[11px] font-extrabold text-[#1E1614]">
                      <span>Hari {day.day}</span>
                      {isPast && <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />}
                    </div>
                    <div className="mt-1 font-mono-num text-[11px] font-bold text-[#B45309]">
                      +{day.gold}G · +{day.tp} TP
                    </div>
                    <div className="font-mono-num text-[10px] font-semibold text-[#15803D]">
                      +{day.xp} XP
                    </div>
                    {day.scrolls > 0 && (
                      <div className="mt-1 font-mono-num text-[10px] font-extrabold text-[#7E22CE]">
                        +{day.scrolls} Gulungan
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5 Daily Tasks */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {DAILY_TASKS.map((task, idx) => {
              const cur = Math.min(task.target, daily.progress[task.metric] ?? 0);
              const pct = Math.min(100, Math.round((cur / task.target) * 100));
              const claimed = daily.claimedTaskIds.includes(task.id);
              const ready = cur >= task.target && !claimed;

              return (
                <MotionCard
                  key={task.id}
                  index={idx}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    claimed
                      ? 'border-[#86EFAC] bg-[#F0FDF4]'
                      : ready
                      ? 'border-[#D9A74A] bg-[#FFFBEB]'
                      : 'border-[#CBD5E1] bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-display text-base font-bold text-[#0F172A]">
                        {task.title}
                      </h4>
                      <span className="font-mono-num text-xs font-extrabold text-[#1E293B]">
                        {cur}/{task.target}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#475569]">{task.description}</p>

                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          claimed || ready ? 'bg-[#16A34A]' : 'bg-[#2563EB]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E6EDF6] pt-3">
                    <div className="font-mono-num text-xs font-bold">
                      <span className="text-[#15803D]">+{task.rewardXp} XP</span>
                      <span className="mx-1 text-[#94A3B8]">·</span>
                      <span className="text-[#B45309]">+{task.rewardGold}G</span>
                      <span className="mx-1 text-[#94A3B8]">·</span>
                      <span className="text-[#0284C7]">+{task.rewardTp} TP</span>
                      {task.rewardScrolls ? (
                        <>
                          <span className="mx-1 text-[#94A3B8]">·</span>
                          <span className="text-[#7E22CE]">+{task.rewardScrolls} Gulungan</span>
                        </>
                      ) : null}
                    </div>

                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" />
                        Selesai
                      </span>
                    ) : (
                      <SakugaButton
                        variant={ready ? 'primary' : 'secondary'}
                        size="sm"
                        sparkOnClick={ready}
                        sparkTheme="emas"
                        disabled={!ready}
                        onClick={() => handleClaimTask(task)}
                      >
                        {ready ? 'Klaim Hadiah' : 'Belum Selesai'}
                      </SakugaButton>
                    )}
                  </div>
                </MotionCard>
              );
            })}
          </div>
        </div>
      ) : (
        /* TAB 2: DAILY LUCKY SPIN WHEEL */
        <div className="mt-5 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left: Oriental 8-Wedge Spinning Wheel */}
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#D9A74A] bg-[#1D1614] p-5 text-[#F8EFE2] lg:col-span-6">
            <div className="relative flex items-center justify-center">
              {/* Top Golden Pointer Needle */}
              <div
                aria-hidden="true"
                className="absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 drop-shadow-[0_3px_4px_rgba(0,0,0,0.75)]"
              >
                <svg width="30" height="32" viewBox="0 0 30 32">
                  <polygon
                    points="15,30 3,4 27,4"
                    fill="#FDE047"
                    stroke="#1E1614"
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  <circle cx="15" cy="9" r="3.5" fill="#DC2626" />
                </svg>
              </div>

              {/* Rotating Wheel SVG */}
              <div
                className="relative h-[280px] w-[280px] sm:h-[310px] sm:w-[310px]"
                style={{
                  transform: `rotate(${wheelDeg.toFixed(2)}deg)`,
                  transition: spinning
                    ? effectiveQuality === 'nonaktif' || prefersReducedMotion
                      ? 'transform 220ms linear'
                      : 'transform 3.15s cubic-bezier(0.12, 0.88, 0.18, 1)'
                    : 'none',
                }}
              >
                <svg viewBox="0 0 300 300" className="h-full w-full drop-shadow-2xl">
                  {/* Outer Gold Rim */}
                  <circle cx="150" cy="150" r="146" fill="#2A1E1B" stroke="#D9A74A" strokeWidth="6" />

                  {DAILY_SPIN_WEDGES.map((w, i) => {
                    const startDeg = i * wedgeAngle;
                    const endDeg = startDeg + wedgeAngle;
                    const midDeg = startDeg + wedgeAngle / 2;
                    const midRad = ((midDeg - 90) * Math.PI) / 180;
                    const tx = 150 + 96 * Math.cos(midRad);
                    const ty = 150 + 96 * Math.sin(midRad);

                    return (
                      <g key={w.id}>
                        <path
                          d={describeWedgePath(150, 150, 138, startDeg, endDeg)}
                          fill={w.color}
                          stroke="#1E1614"
                          strokeWidth="2.5"
                        />
                        <text
                          x={tx}
                          y={ty}
                          fill={w.accent}
                          fontSize="11.5"
                          fontWeight="800"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          transform={`rotate(${midDeg}, ${tx.toFixed(1)}, ${ty.toFixed(1)})`}
                        >
                          {w.shortLabel}
                        </text>
                      </g>
                    );
                  })}

                  {/* Inner Oriental Hub Medallion */}
                  <circle cx="150" cy="150" r="28" fill="#1E1614" stroke="#FDE047" strokeWidth="3.5" />
                  <text
                    x="150"
                    y="151"
                    fill="#FDE047"
                    fontSize="11"
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    PUTAR
                  </text>
                </svg>
              </div>
            </div>

            {lastWonWedge && (
              <div className="mt-4 w-full rounded-lg border border-[#FDE047] bg-[#36271C] px-3.5 py-2 text-center text-xs font-extrabold text-[#FEF08A]">
                Hadiah Terakhir: {lastWonWedge.label}
              </div>
            )}

            <div className="mt-4 flex flex-wrap justify-center gap-2.5 w-full">
              <ImpactButton
                theme="emas"
                disabled={spinning || daily.freeSpinsLeft <= 0}
                onClick={() => triggerSpin(true)}
                className="flex-1 min-w-[140px] py-2.5 text-xs"
              >
                <Sparkles className="h-4 w-4" />
                {spinning
                  ? 'Memutar Roda...'
                  : daily.freeSpinsLeft > 0
                  ? `Putar Gratis (${daily.freeSpinsLeft}x)`
                  : 'Putaran Gratis Habis'}
              </ImpactButton>

              <SakugaButton
                variant="cedar"
                disabled={spinning || paidSpinsRemaining <= 0 || profile.gold < PAID_SPIN_COST_GOLD}
                onClick={() => triggerSpin(false)}
                className="flex-1 min-w-[140px] py-2.5 text-xs !text-[#FDE047]"
              >
                Putar {PAID_SPIN_COST_GOLD}G ({paidSpinsRemaining}/{MAX_PAID_SPINS_PER_DAY})
              </SakugaButton>
            </div>
          </div>

          {/* Right: Prize Pool Breakdown */}
          <div className="rounded-xl border border-[#CBD5E1] bg-white p-4 lg:col-span-6">
            <h3 className="font-display text-base font-extrabold text-[#0F172A]">
              Daftar Hadiah Roda Keberuntungan
            </h3>
            <p className="mt-0.5 text-xs text-[#475569]">
              Setiap hari kamu mendapat 1 putaran gratis dan hingga 3 putaran tambahan dengan Gold Desa.
            </p>

            <div className="mt-3 space-y-2">
              {DAILY_SPIN_WEDGES.map((w) => {
                const extraDesc = w.consumableId
                  ? CONSUMABLE_BY_ID[w.consumableId]?.description
                  : w.materialId
                  ? `Material Boss: ${MATERIAL_BY_ID[w.materialId]?.name}`
                  : w.scrolls
                  ? 'Membuka Jurus Terlarang Kinjutsu di Akademi'
                  : 'Langsung masuk ke kantong Shinobi';
                return (
                  <div
                    key={w.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                      lastWonWedge?.id === w.id
                        ? 'border-[#DC2626] bg-[#FEF2F2]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#1E1614]"
                        style={{ backgroundColor: w.color }}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-[#0F172A] truncate">{w.label}</div>
                        <div className="text-[11px] text-[#64748B] truncate">{extraDesc}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] font-bold text-[#475569] shrink-0">
                      {w.weight}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
