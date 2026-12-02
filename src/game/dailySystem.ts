import type {
  DailySpinWedge,
  DailyState,
  DailyTaskDef,
  DailyTaskProgress,
  NinjaProfile,
} from './types';

export const DAILY_TASKS: DailyTaskDef[] = [
  {
    id: 'dt_missions',
    title: 'Patroli Balai Misi',
    description: 'Selesaikan 2 misi apa saja di Balai Misi Desa Pemburu.',
    metric: 'missionsDone',
    target: 2,
    rewardXp: 180,
    rewardGold: 420,
    rewardTp: 25,
    rewardScrolls: 1,
  },
  {
    id: 'dt_boss',
    title: 'Pemburu Boss Harian',
    description: 'Kalahkan 1 Boss raksasa di Rumah Perburuan.',
    metric: 'bossesDone',
    target: 1,
    rewardXp: 260,
    rewardGold: 650,
    rewardTp: 40,
    rewardScrolls: 1,
  },
  {
    id: 'dt_arena',
    title: 'Tantangan Arena Shinobi',
    description: 'Menangkan 1 duel 1v1 atau 3v3 di Arena Offline.',
    metric: 'arenaWins',
    target: 1,
    rewardXp: 210,
    rewardGold: 480,
    rewardTp: 30,
  },
  {
    id: 'dt_jutsus',
    title: 'Latihan Segel Cakra',
    description: 'Rapalkan minimal 5 jurus selama pertarungan hari ini.',
    metric: 'jutsusUsed',
    target: 5,
    rewardXp: 150,
    rewardGold: 320,
    rewardTp: 20,
  },
  {
    id: 'dt_idle',
    title: 'Disiplin Dojo Harian',
    description: 'Klaim hasil latihan otomatis di Dojo Idle sebanyak 1 kali.',
    metric: 'idleClaims',
    target: 1,
    rewardXp: 140,
    rewardGold: 350,
    rewardTp: 20,
  },
];

export interface StreakRewardDay {
  day: number;
  label: string;
  gold: number;
  xp: number;
  tp: number;
  scrolls: number;
}

export const STREAK_REWARDS: StreakRewardDay[] = [
  { day: 1, label: 'Hari 1', gold: 300, xp: 120, tp: 20, scrolls: 0 },
  { day: 2, label: 'Hari 2', gold: 450, xp: 180, tp: 30, scrolls: 1 },
  { day: 3, label: 'Hari 3', gold: 600, xp: 240, tp: 40, scrolls: 0 },
  { day: 4, label: 'Hari 4', gold: 750, xp: 320, tp: 50, scrolls: 1 },
  { day: 5, label: 'Hari 5', gold: 950, xp: 420, tp: 65, scrolls: 1 },
  { day: 6, label: 'Hari 6', gold: 1200, xp: 520, tp: 80, scrolls: 1 },
  { day: 7, label: 'Hari 7 (Puncak)', gold: 1800, xp: 800, tp: 140, scrolls: 3 },
];

export const DAILY_SPIN_WEDGES: DailySpinWedge[] = [
  {
    id: 'spin_gold_sm',
    label: '500 Gold Desa',
    shortLabel: '500G',
    color: '#B45309',
    accent: '#FEF08A',
    weight: 22,
    gold: 500,
  },
  {
    id: 'spin_scroll_1',
    label: '1x Gulungan Rahasia',
    shortLabel: '1 Gulungan',
    color: '#7E22CE',
    accent: '#F5D0FE',
    weight: 12,
    scrolls: 1,
  },
  {
    id: 'spin_tp_45',
    label: '+45 Poin Bakat (TP)',
    shortLabel: '+45 TP',
    color: '#0369A1',
    accent: '#BAE6FD',
    weight: 16,
    tp: 45,
  },
  {
    id: 'spin_potion_hp',
    label: '3x Ramuan Pemulih',
    shortLabel: '3x Ramuan',
    color: '#15803D',
    accent: '#BBF7D0',
    weight: 15,
    consumableId: 'pot_hp_sedang',
    consumableQty: 3,
  },
  {
    id: 'spin_gold_lg',
    label: '1.250 Gold Desa',
    shortLabel: '1.250G',
    color: '#CA8A04',
    accent: '#FEF9C3',
    weight: 11,
    gold: 1250,
  },
  {
    id: 'spin_xp_380',
    label: '+380 XP Latihan',
    shortLabel: '+380 XP',
    color: '#0F766E',
    accent: '#99F6E4',
    weight: 12,
    xp: 380,
  },
  {
    id: 'spin_mat_boss',
    label: '2x Cakar Baja Kaki Biru',
    shortLabel: '2x Material',
    color: '#475569',
    accent: '#E2E8F0',
    weight: 8,
    materialId: 'mat_besi_ginkotsu',
    materialQty: 2,
  },
  {
    id: 'spin_jackpot',
    label: 'JACKPOT: 2 Gulungan + 1.500G',
    shortLabel: 'JACKPOT!',
    color: '#B91C1C',
    accent: '#FDE047',
    weight: 4,
    gold: 1500,
    scrolls: 2,
    tp: 50,
  },
];

export const PAID_SPIN_COST_GOLD = 350;
export const MAX_PAID_SPINS_PER_DAY = 3;

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(now: Date = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

export function createFreshDailyState(now: Date = new Date()): DailyState {
  return {
    dateKey: getLocalDateKey(now),
    progress: {
      missionsDone: 0,
      bossesDone: 0,
      arenaWins: 0,
      jutsusUsed: 0,
      idleClaims: 0,
    },
    claimedTaskIds: [],
    loginStreak: 1,
    lastStreakDateKey: null,
    streakClaimedToday: false,
    freeSpinsLeft: 1,
    paidSpinsToday: 0,
  };
}

export function normalizeDailyState(state?: DailyState, now: Date = new Date()): DailyState {
  const today = getLocalDateKey(now);
  if (!state) return createFreshDailyState(now);
  if (state.dateKey === today) {
    return {
      ...state,
      progress: {
        missionsDone: state.progress?.missionsDone ?? 0,
        bossesDone: state.progress?.bossesDone ?? 0,
        arenaWins: state.progress?.arenaWins ?? 0,
        jutsusUsed: state.progress?.jutsusUsed ?? 0,
        idleClaims: state.progress?.idleClaims ?? 0,
      },
      claimedTaskIds: state.claimedTaskIds ?? [],
      freeSpinsLeft: state.freeSpinsLeft ?? 1,
      paidSpinsToday: state.paidSpinsToday ?? 0,
    };
  }

  // New calendar day: reset daily progress & free spin, advance or reset login streak
  const yesterday = getYesterdayDateKey(now);
  const keptStreak = state.lastStreakDateKey === yesterday;
  const nextStreak = keptStreak ? ((state.loginStreak % 7) + 1) : 1;

  return {
    dateKey: today,
    progress: {
      missionsDone: 0,
      bossesDone: 0,
      arenaWins: 0,
      jutsusUsed: 0,
      idleClaims: 0,
    },
    claimedTaskIds: [],
    loginStreak: nextStreak,
    lastStreakDateKey: state.lastStreakDateKey,
    streakClaimedToday: false,
    freeSpinsLeft: 1,
    paidSpinsToday: 0,
  };
}

export function incrementDailyProgress(
  profile: NinjaProfile,
  metric: keyof DailyTaskProgress,
  amount = 1
): NinjaProfile {
  const daily = normalizeDailyState(profile.dailyState);
  return {
    ...profile,
    dailyState: {
      ...daily,
      progress: {
        ...daily.progress,
        [metric]: (daily.progress[metric] ?? 0) + amount,
      },
    },
  };
}

export function countClaimableDailyItems(profile: NinjaProfile): number {
  const daily = normalizeDailyState(profile.dailyState);
  let count = 0;
  for (const task of DAILY_TASKS) {
    const val = daily.progress[task.metric] ?? 0;
    if (val >= task.target && !daily.claimedTaskIds.includes(task.id)) {
      count++;
    }
  }
  if (!daily.streakClaimedToday) count++;
  if (daily.freeSpinsLeft > 0) count++;
  return count;
}

export function rollDailySpinWedgeIndex(): number {
  const totalWeight = DAILY_SPIN_WEDGES.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < DAILY_SPIN_WEDGES.length; i++) {
    r -= DAILY_SPIN_WEDGES[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}
