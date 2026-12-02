import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Hand,
  Landmark,
  Lock,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Users,
} from 'lucide-react';
import { ELEMENT_INFO } from '../../game/catalog';
import { applyXpAndRewards, hasRequiredRank } from '../../game/engine';
import { soundFx } from '../../game/sound';
import {
  HAND_SEALS_CATALOG,
  HAND_SEAL_BY_ID,
  STORY_CHAPTERS,
  buildStoryHuntBattleConfig,
  getChuninStoryProgressCount,
  getJouninStoryProgressCount,
  isStoryChapterUnlocked,
  normalizeStoryProgress,
  type PoliticalChoiceSpec,
  type StoryChapterDef,
} from '../../game/storySystem';
import type { BattleConfig, NinjaProfile } from '../../game/types';
import { ElementEmblem } from '../sprites/ElementEmblem';
import { ModalShell } from '../ui/ModalShell';
import { ImpactButton, MotionCard, useVfx } from '../vfx';

interface StoryCampaignModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

type ActivePhase =
  | { mode: 'list' }
  | { mode: 'briefing'; chapter: StoryChapterDef }
  | { mode: 'politik'; chapter: StoryChapterDef; dilemmaIdx: number }
  | { mode: 'hand_sign'; chapter: StoryChapterDef; roundIdx: number }
  | { mode: 'epilogue'; chapter: StoryChapterDef; firstClear: boolean; summaryText: string };

export const StoryCampaignModal: React.FC<StoryCampaignModalProps> = ({
  profile,
  onUpdateProfile,
  onStartBattle,
  onClose,
}) => {
  const { pushToast } = useVfx();
  const [actFilter, setActFilter] = useState<1 | 2 | 3>(1);
  const [phase, setPhase] = useState<ActivePhase>({ mode: 'list' });

  // Political Council State
  const [keamanan, setKeamanan] = useState(50);
  const [rakyat, setRakyat] = useState(50);
  const [aliansi, setAliansi] = useState(50);
  const [lastCouncilFeedback, setLastCouncilFeedback] = useState<string | null>(null);
  const [politicalFailed, setPoliticalFailed] = useState(false);

  // Hand Sign Minigame State
  const [stepIdx, setStepIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(18);
  const [streak, setStreak] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [handSignFailed, setHandSignFailed] = useState(false);

  const storyState = normalizeStoryProgress(profile.storyProgress);
  const chuninProg = getChuninStoryProgressCount(profile);
  const jouninProg = getJouninStoryProgressCount(profile);

  // Hand sign timer tick
  useEffect(() => {
    if (phase.mode !== 'hand_sign' || handSignFailed) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setHandSignFailed(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, handSignFailed]);

  const completeNonBattleChapter = (
    chapter: StoryChapterDef,
    extraCouncilScore = 0,
    extraStreak = 0
  ) => {
    const prevSp = normalizeStoryProgress(profile.storyProgress);
    const firstClear = !prevSp.completedChapterIds.includes(chapter.id);

    let nextProfile: NinjaProfile = {
      ...profile,
      storyProgress: {
        ...prevSp,
        completedChapterIds: firstClear
          ? [...prevSp.completedChapterIds, chapter.id]
          : prevSp.completedChapterIds,
        kageReputation:
          prevSp.kageReputation + (firstClear ? chapter.rewardReputation : 0),
        councilScore: Math.max(prevSp.councilScore, extraCouncilScore),
        handSignBestStreak: Math.max(prevSp.handSignBestStreak, extraStreak),
        kageCandidateUnlocked:
          prevSp.kageCandidateUnlocked || chapter.id === 'story_8',
      },
    };

    if (firstClear) {
      const res = applyXpAndRewards(nextProfile, {
        xp: chapter.rewardXp,
        petXp: profile.activePetSpeciesId ? Math.round(chapter.rewardXp * 0.5) : 0,
        gold: chapter.rewardGold,
        tp: chapter.rewardTp,
        scrolls: chapter.rewardScrolls ?? 0,
        jiwaChakra: chapter.rewardJiwaChakra ?? 0,
      });
      nextProfile = res.updated;
    }

    soundFx.playLevelUp();
    onUpdateProfile(nextProfile);
    pushToast({
      title: firstClear
        ? `Bab ${chapter.chapterNumber} Selesai! (+${chapter.rewardReputation} Reputasi Kage)`
        : `Bab ${chapter.chapterNumber} Diulang Sempurna!`,
      description: firstClear
        ? `+${chapter.rewardXp.toLocaleString('id-ID')} XP · +${chapter.rewardGold.toLocaleString('id-ID')} Gold · +${chapter.rewardTp} TP`
        : 'Latihan dewan & segel tanganmu makin tajam!',
      tone: 'levelup',
    });

    setPhase({
      mode: 'epilogue',
      chapter,
      firstClear,
      summaryText: chapter.narrativeOutro,
    });
  };

  const beginChapterTrial = (chapter: StoryChapterDef) => {
    soundFx.playClick();
    if (chapter.kind === 'perburuan') {
      const cfg = buildStoryHuntBattleConfig(chapter);
      if (cfg) {
        onStartBattle(cfg, false);
      }
      return;
    }
    if (chapter.kind === 'politik' || chapter.kind === 'gabungan') {
      setKeamanan(50);
      setRakyat(50);
      setAliansi(50);
      setLastCouncilFeedback(null);
      setPoliticalFailed(false);
      setPhase({ mode: 'politik', chapter, dilemmaIdx: 0 });
      return;
    }
    if (chapter.kind === 'hand_sign' && chapter.handSignRounds?.length) {
      setStepIdx(0);
      setStreak(0);
      setWrongFlash(false);
      setHandSignFailed(false);
      setTimeLeft(chapter.handSignRounds[0].timeLimitSec);
      setPhase({ mode: 'hand_sign', chapter, roundIdx: 0 });
    }
  };

  const handlePoliticalChoice = (choice: PoliticalChoiceSpec) => {
    if (phase.mode !== 'politik') return;
    soundFx.playClick();
    const nextK = Math.max(0, Math.min(100, keamanan + choice.keamananDelta));
    const nextR = Math.max(0, Math.min(100, rakyat + choice.rakyatDelta));
    const nextA = Math.max(0, Math.min(100, aliansi + choice.aliansiDelta));
    setKeamanan(nextK);
    setRakyat(nextR);
    setAliansi(nextA);
    setLastCouncilFeedback(choice.councilResponse);

    const dilemmas = phase.chapter.politicalDilemmas ?? [];
    const nextIdx = phase.dilemmaIdx + 1;
    if (nextIdx < dilemmas.length) {
      setPhase({ ...phase, dilemmaIdx: nextIdx });
    } else {
      const total = nextK + nextR + nextA;
      const passReq = phase.chapter.politicalPassTotal ?? 165;
      if (total >= passReq) {
        if (phase.chapter.kind === 'gabungan' && phase.chapter.handSignRounds?.length) {
          soundFx.playCoin();
          setStepIdx(0);
          setStreak(0);
          setWrongFlash(false);
          setHandSignFailed(false);
          setTimeLeft(phase.chapter.handSignRounds[0].timeLimitSec);
          setPhase({ mode: 'hand_sign', chapter: phase.chapter, roundIdx: 0 });
        } else {
          completeNonBattleChapter(phase.chapter, total, 0);
        }
      } else {
        setPoliticalFailed(true);
      }
    }
  };

  const handleSealClick = (sealId: string) => {
    if (phase.mode !== 'hand_sign' || handSignFailed) return;
    const rounds = phase.chapter.handSignRounds ?? [];
    const currentRound = rounds[phase.roundIdx];
    if (!currentRound) return;

    const expected = currentRound.sequence[stepIdx];
    if (sealId === expected) {
      soundFx.playCoin();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setWrongFlash(false);

      if (stepIdx + 1 < currentRound.sequence.length) {
        setStepIdx(stepIdx + 1);
      } else if (phase.roundIdx + 1 < rounds.length) {
        const nextRoundIdx = phase.roundIdx + 1;
        setStepIdx(0);
        setTimeLeft(rounds[nextRoundIdx].timeLimitSec);
        setPhase({ ...phase, roundIdx: nextRoundIdx });
      } else {
        const councilTotal =
          phase.chapter.kind === 'gabungan' ? keamanan + rakyat + aliansi : 0;
        completeNonBattleChapter(phase.chapter, councilTotal, nextStreak);
      }
    } else {
      soundFx.playClick();
      setStreak(0);
      setWrongFlash(true);
      setTimeLeft((prev) => Math.max(1, prev - 2));
      window.setTimeout(() => setWrongFlash(false), 380);
    }
  };

  const filteredChapters = STORY_CHAPTERS.filter((c) => c.act === actFilter);

  const kindMeta = (kind: StoryChapterDef['kind']) => {
    switch (kind) {
      case 'hand_sign':
        return { label: 'Ujian Segel Tangan', color: '#2563EB', icon: Hand };
      case 'politik':
        return { label: 'Ujian Politik Dewan', color: '#B45309', icon: Landmark };
      case 'perburuan':
        return { label: 'Perburuan Monster', color: '#DC2626', icon: Skull };
      case 'gabungan':
        return { label: 'Ujian Agung Kage', color: '#7E22CE', icon: Crown };
    }
  };

  return (
    <ModalShell
      title="Menara Kage · Jalan Menuju Gelar Kage"
      subtitle="Sebagai Shinobi Pemburu Terpilih Desa Pemburu, tuntaskan Ujian Segel Tangan, Sidang Politik Dewan, dan Perburuan Monster hingga Bab 8 untuk dinobatkan sebagai Kage & membuka Kuil Prestige!"
      onClose={onClose}
      rightSlot={
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="inline-flex items-center gap-1 rounded bg-[#1E293B] px-2.5 py-1 text-[#FDE047]">
            <Crown className="h-3.5 w-3.5" />
            Reputasi Kage: {storyState.kageReputation}
          </span>
          <span className="font-mono-num text-[#86EFAC]">
            Bab: {storyState.completedChapterIds.length}/{STORY_CHAPTERS.length}
          </span>
        </div>
      }
    >
      {/* CANDIDATE STATUS STRIP */}
      <div className="mb-4 grid grid-cols-1 gap-2.5 rounded-xl border border-[#CBD5E1] bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] p-3.5 text-xs text-white sm:grid-cols-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DC2626]/20 border border-[#DC2626]/60 text-[#FCA5A5]">
            <BookOpen className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] text-[#94A3B8]">Syarat Story Ujian Chunin</div>
            <div className="font-bold text-white">
              Babak I: {chuninProg.done}/{chuninProg.total} Bab{' '}
              {chuninProg.done === chuninProg.total ? '✓ Siap' : '(Bab 1–3)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D97706]/20 border border-[#D97706]/60 text-[#FDE047]">
            <Award className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] text-[#94A3B8]">Syarat Story Ujian Jounin</div>
            <div className="font-bold text-white">
              Babak II: {jouninProg.done}/{jouninProg.total} Bab{' '}
              {jouninProg.done === jouninProg.total ? '✓ Siap' : '(Bab 4–6)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#7E22CE]/25 border border-[#A855F7]/60 text-[#E9D5FF]">
            <Crown className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[11px] text-[#94A3B8]">Status Gelar Kage</div>
            <div className="font-bold text-[#FDE047]">
              {profile.rank === 'Kage' || storyState.kageCandidateUnlocked
                ? 'Kage Desa Pemburu · Prestige Terbuka!'
                : 'Kandidat Kage (Selesaikan Bab 8)'}
            </div>
          </div>
        </div>
      </div>

      {/* MODE 1: CHAPTER LIST */}
      {phase.mode === 'list' && (
        <>
          <div className="flex flex-wrap gap-2 border-b border-[#CBD5E1] pb-3">
            {[
              { act: 1 as const, label: 'Babak I · Syarat Chunin (Lv.1–20)' },
              { act: 2 as const, label: 'Babak II · Syarat Jounin (Lv.22–40)' },
              { act: 3 as const, label: 'Babak III · Penobatan Kage (Lv.40+)' },
            ].map((tab) => (
              <button
                key={tab.act}
                type="button"
                onClick={() => {
                  soundFx.playClick();
                  setActFilter(tab.act);
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer transition-colors ${
                  actFilter === tab.act
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#E6EDF6] text-[#0F172A] hover:bg-[#CBD5E1]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {filteredChapters.map((chapter, idx) => {
              const done = storyState.completedChapterIds.includes(chapter.id);
              const lock = isStoryChapterUnlocked(chapter, profile, hasRequiredRank);
              const meta = kindMeta(chapter.kind);
              const IconComp = meta.icon;

              return (
                <MotionCard
                  key={chapter.id}
                  index={idx}
                  className={`rounded-xl border p-4 ${
                    done
                      ? 'border-[#15803D]/55 bg-[#F0FDF4]'
                      : lock.unlocked
                      ? 'border-[#CBD5E1] bg-white'
                      : 'border-[#CBD5E1] bg-[#F1F5F9] opacity-85'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span
                          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          <IconComp className="h-3.5 w-3.5" />
                          {meta.label}
                        </span>
                        <span className="font-mono-num text-[#475569]">
                          Min Lv.{chapter.minLevel}
                          {chapter.requiredRank ? ` · Pangkat ${chapter.requiredRank}` : ''}
                        </span>
                        {done && (
                          <span className="inline-flex items-center gap-1 text-[#15803D]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Selesai
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 font-display text-lg font-extrabold text-[#0F172A]">
                        {chapter.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-[#475569]">
                        {chapter.subtitle}
                      </p>
                      <p className="mt-1.5 text-xs text-[#334155] leading-relaxed">
                        {chapter.narrativeIntro}
                      </p>

                      {chapter.unlockNote && (
                        <div className="mt-2 text-[11px] font-bold text-[#9A3412]">
                          ★ {chapter.unlockNote}
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono-num text-xs font-bold text-[#15803D]">
                        <span>+{chapter.rewardXp.toLocaleString('id-ID')} XP</span>
                        <span>+{chapter.rewardGold.toLocaleString('id-ID')} Gold</span>
                        <span>+{chapter.rewardTp} TP</span>
                        <span className="text-[#B45309]">
                          +{chapter.rewardReputation} Reputasi Kage
                        </span>
                        {(chapter.rewardScrolls ?? 0) > 0 && (
                          <span className="text-[#7E22CE]">
                            +{chapter.rewardScrolls} Gulungan Rahasia
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {chapter.huntBattle?.enemies[0]?.hdPortraitUrl && (
                        <div className="h-20 w-28 overflow-hidden rounded-lg border-2 border-[#D99B26] bg-[#0F172A] shadow">
                          <img
                            src={chapter.huntBattle.enemies[0].hdPortraitUrl}
                            alt={chapter.huntBattle.enemies[0].name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <ImpactButton
                        theme={chapter.kind === 'perburuan' ? 'api' : 'emas'}
                        disabled={!lock.unlocked}
                        onClick={() => {
                          soundFx.playClick();
                          setPhase({ mode: 'briefing', chapter });
                        }}
                        className="px-4 py-2 text-xs whitespace-nowrap"
                      >
                        {!lock.unlocked ? (
                          <span className="inline-flex items-center gap-1">
                            <Lock className="h-3.5 w-3.5" />
                            Terkunci
                          </span>
                        ) : done ? (
                          'Mainkan Ulang'
                        ) : (
                          'Jalankan Bab'
                        )}
                      </ImpactButton>

                      {!lock.unlocked && lock.reason && (
                        <span className="max-w-[180px] text-right text-[11px] font-semibold text-[#B91C1C]">
                          {lock.reason}
                        </span>
                      )}
                    </div>
                  </div>
                </MotionCard>
              );
            })}
          </div>
        </>
      )}

      {/* MODE 2: STORY BRIEFING */}
      {phase.mode === 'briefing' && (
        <div className="rounded-2xl border-2 border-[#1E293B] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
                {phase.chapter.actTitle}
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#0F172A]">
                {phase.chapter.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPhase({ mode: 'list' })}
              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#334155] hover:bg-[#E2E8F0] cursor-pointer"
            >
              ← Daftar Bab
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-4 md:flex-row">
            {phase.chapter.huntBattle?.enemies[0]?.hdPortraitUrl && (
              <div className="w-full shrink-0 overflow-hidden rounded-xl border-2 border-[#D99B26] bg-[#0F172A] md:w-64">
                <img
                  src={phase.chapter.huntBattle.enemies[0].hdPortraitUrl}
                  alt={phase.chapter.huntBattle.enemies[0].name}
                  referrerPolicy="no-referrer"
                  className="h-48 w-full object-cover"
                />
                <div className="p-3 text-xs text-white">
                  <div className="font-bold text-[#FDE047]">
                    {phase.chapter.huntBattle.monsterClass}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[#CBD5E1]">
                    <span>Kelemahan:</span>
                    <ElementEmblem category={phase.chapter.huntBattle.weaknessElement} size={16} />
                    <strong className="text-white">
                      {ELEMENT_INFO[phase.chapter.huntBattle.weaknessElement].name}
                    </strong>
                  </div>
                  <div className="mt-1 text-[11px] text-[#FCA5A5]">
                    Bagian Pecah: {phase.chapter.huntBattle.breakablePart}
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1">
              <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#1E293B]">
                “{phase.chapter.narrativeIntro}”
              </p>

              <div className="mt-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
                <strong className="block font-extrabold text-[#78350F]">
                  Aturan Ujian Bab Ini:
                </strong>
                {phase.chapter.kind === 'hand_sign' && (
                  <span>
                    Rangkai simbol Segel Tangan (Hand Sign) zodiak shinobi secara berurutan sebelum
                    waktu habis! Setiap kesalahan mengurangi 2 detik.
                  </span>
                )}
                {phase.chapter.kind === 'politik' && (
                  <span>
                    Hadapi sidang Dewan Tetua dan jaga total 3 pilar (Keamanan, Rakyat, Aliansi)
                    minimal mencapai {phase.chapter.politicalPassTotal ?? 165}/300 poin!
                  </span>
                )}
                {phase.chapter.kind === 'gabungan' && (
                  <span>
                    Ujian Agung dua tahap: lolos sidang politik koalisi desa, lalu rapal Segel Agung
                    Lima Elemen tanpa kesalahan!
                  </span>
                )}
                {phase.chapter.kind === 'perburuan' && (
                  <span>
                    Pertarungan Perburuan Monster skala penuh! Kamu dapat membawa seluruh Rekan AI,
                    Pet, dan Ramuan untuk menumbangkan monster ini.
                  </span>
                )}
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <ImpactButton
                  theme={phase.chapter.kind === 'perburuan' ? 'api' : 'emas'}
                  onClick={() => beginChapterTrial(phase.chapter)}
                  className="px-6 py-2.5 text-sm"
                >
                  {phase.chapter.kind === 'perburuan' ? (
                    <span className="inline-flex items-center gap-2">
                      <Swords className="h-4 w-4" />
                      Berangkat Berburu!
                    </span>
                  ) : phase.chapter.kind === 'hand_sign' ? (
                    <span className="inline-flex items-center gap-2">
                      <Hand className="h-4 w-4" />
                      Mulai Ujian Segel Tangan
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2">
                      <Landmark className="h-4 w-4" />
                      Masuk Sidang Dewan
                    </span>
                  )}
                </ImpactButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 3: INTERACTIVE POLITICAL COUNCIL TRIAL */}
      {phase.mode === 'politik' && (() => {
        const dilemmas = phase.chapter.politicalDilemmas ?? [];
        const current = dilemmas[phase.dilemmaIdx];
        const totalScore = keamanan + rakyat + aliansi;
        const passTarget = phase.chapter.politicalPassTotal ?? 165;

        return (
          <div className="rounded-2xl border-2 border-[#1E293B] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="text-xs font-bold uppercase text-[#B45309]">
                  Sidang Politik Dewan Tetua · Agenda {Math.min(phase.dilemmaIdx + 1, dilemmas.length)}/{dilemmas.length}
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#0F172A]">
                  {phase.chapter.title}
                </h3>
              </div>
              <div className="font-mono-num text-xs font-extrabold text-[#0F172A]">
                Skor Dewan: <span className={totalScore >= passTarget ? 'text-[#15803D]' : 'text-[#DC2626]'}>{totalScore}</span> / {passTarget} (Syarat Lulus)
              </div>
            </div>

            {/* 3 Governance Meters */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: 'Keamanan Desa', val: keamanan, color: '#DC2626', icon: Shield },
                { label: 'Kepercayaan Rakyat', val: rakyat, color: '#15803D', icon: Users },
                { label: 'Stabilitas Aliansi', val: aliansi, color: '#2563EB', icon: Landmark },
              ].map((m) => {
                const IconM = m.icon;
                return (
                  <div key={m.label} className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-[#1E293B]">
                      <span className="inline-flex items-center gap-1.5">
                        <IconM className="h-3.5 w-3.5" style={{ color: m.color }} />
                        {m.label}
                      </span>
                      <span className="font-mono-num">{m.val}/100</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E2E8F0]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{ width: `${m.val}%`, backgroundColor: m.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {lastCouncilFeedback && (
              <div className="mt-3 rounded-lg border border-[#93C5FD] bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-[#1E3A8A]">
                Reaksi Dewan: {lastCouncilFeedback}
              </div>
            )}

            {politicalFailed ? (
              <div className="mt-5 rounded-xl border-2 border-[#DC2626] bg-[#FEF2F2] p-5 text-center">
                <h4 className="font-display text-lg font-extrabold text-[#991B1B]">
                  Mosi Dewan Belum Tercapai ({totalScore}/{passTarget})
                </h4>
                <p className="mt-1 text-xs text-[#7F1D1D]">
                  Beberapa faksi menolak usulanmu karena ketimpangan antara keamanan, rakyat, dan
                  aliansi. Susun ulang strategimu!
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <ImpactButton
                    theme="emas"
                    onClick={() => beginChapterTrial(phase.chapter)}
                    className="px-5 py-2 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCcw className="h-3.5 w-3.5" />
                      Ulangi Sidang Dewan
                    </span>
                  </ImpactButton>
                  <button
                    type="button"
                    onClick={() => setPhase({ mode: 'list' })}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-bold text-[#334155] cursor-pointer"
                  >
                    Kembali
                  </button>
                </div>
              </div>
            ) : (
              current && (
                <div className="mt-5">
                  <div className="rounded-xl border border-[#1E293B] bg-[#0F172A] p-4 text-white">
                    <div className="text-xs font-bold text-[#FDE047]">
                      {current.speaker} · <span className="text-[#94A3B8]">{current.role}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#F1F5F9]">
                      “{current.situation}”
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {current.choices.map((ch) => (
                      <button
                        key={ch.label}
                        type="button"
                        onClick={() => handlePoliticalChoice(ch)}
                        className="w-full rounded-xl border-2 border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-left transition-all hover:border-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <div className="font-display text-sm font-extrabold text-[#0F172A]">
                          {ch.label}
                        </div>
                        <div className="mt-0.5 text-xs text-[#475569]">{ch.summary}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        );
      })()}

      {/* MODE 4: INTERACTIVE HAND SIGN MINIGAME */}
      {phase.mode === 'hand_sign' && (() => {
        const rounds = phase.chapter.handSignRounds ?? [];
        const currentRound = rounds[phase.roundIdx];
        if (!currentRound) return null;
        const pctTime = Math.max(0, Math.round((timeLeft / currentRound.timeLimitSec) * 100));

        return (
          <div className="rounded-2xl border-2 border-[#1E293B] bg-[#0F172A] p-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] pb-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#38BDF8]">
                  Ujian Segel Tangan (Hand Sign) · Ronde {phase.roundIdx + 1}/{rounds.length}
                </div>
                <h3 className="font-display text-lg font-extrabold text-white">
                  {currentRound.jutsuTitle}
                </h3>
                <p className="text-xs text-[#94A3B8]">{currentRound.description}</p>
              </div>
              <div className="flex items-center gap-3 font-mono-num text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded bg-[#1E293B] px-2.5 py-1 text-[#FDE047]">
                  <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                  Kombo: {streak}x
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${
                    timeLeft <= 5 ? 'bg-[#DC2626] text-white animate-pulse' : 'bg-[#1E293B] text-[#7DD3FC]'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {timeLeft}d
                </span>
              </div>
            </div>

            {/* Timer Bar */}
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#1E293B]">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${pctTime}%`,
                  backgroundColor: timeLeft <= 5 ? '#EF4444' : '#38BDF8',
                }}
              />
            </div>

            {/* Target Sequence Strip */}
            <div
              className={`mt-4 flex flex-wrap items-center justify-center gap-3 rounded-xl border-2 p-4 ${
                wrongFlash
                  ? 'border-[#EF4444] bg-[#450A0A]/70'
                  : 'border-[#334155] bg-[#111827]'
              }`}
            >
              {currentRound.sequence.map((sealId, idx) => {
                const seal = HAND_SEAL_BY_ID[sealId];
                const completed = idx < stepIdx;
                const active = idx === stepIdx;
                return (
                  <div
                    key={`${sealId}_${idx}`}
                    className={`flex min-w-[78px] flex-col items-center rounded-xl border-2 px-3 py-2 transition-all ${
                      completed
                        ? 'border-[#22C55E] bg-[#14532D]/80 text-[#BBF7D0]'
                        : active
                        ? 'scale-105 border-[#FACC15] bg-[#1E293B] text-white shadow-[0_0_16px_rgba(250,204,21,0.45)]'
                        : 'border-[#334155] bg-[#0B1120] text-[#64748B]'
                    }`}
                  >
                    <span className="font-display text-2xl font-black leading-none">
                      {seal?.kanji}
                    </span>
                    <span className="mt-1 text-[11px] font-extrabold">{seal?.romaji}</span>
                    <span className="text-[10px] opacity-80">{seal?.indoName}</span>
                  </div>
                );
              })}
            </div>

            {handSignFailed ? (
              <div className="mt-5 rounded-xl border-2 border-[#DC2626] bg-[#450A0A]/80 p-5 text-center">
                <h4 className="font-display text-lg font-extrabold text-[#FCA5A5]">
                  Aliran Cakra Terputus! Waktu Habis.
                </h4>
                <p className="mt-1 text-xs text-[#FECACA]">
                  Fokus pada segel yang disorot emas dan tekan secara berurutan.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <ImpactButton
                    theme="petir"
                    onClick={() => {
                      setStepIdx(0);
                      setStreak(0);
                      setHandSignFailed(false);
                      setTimeLeft(currentRound.timeLimitSec);
                    }}
                    className="px-5 py-2 text-xs"
                  >
                    Coba Lagi Ronde Ini
                  </ImpactButton>
                  <button
                    type="button"
                    onClick={() => setPhase({ mode: 'list' })}
                    className="rounded-lg border border-[#475569] bg-[#1E293B] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    Kembali
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-4 text-center text-xs font-semibold text-[#CBD5E1]">
                  Klik segel yang disorot emas:{' '}
                  <strong className="text-[#FDE047]">
                    {HAND_SEAL_BY_ID[currentRound.sequence[stepIdx]]?.romaji} (
                    {HAND_SEAL_BY_ID[currentRound.sequence[stepIdx]]?.indoName})
                  </strong>
                </div>

                {/* 12 Zodiac Hand Seals Grid */}
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {HAND_SEALS_CATALOG.map((seal) => (
                    <button
                      key={seal.id}
                      type="button"
                      onClick={() => handleSealClick(seal.id)}
                      className="group flex flex-col items-center rounded-xl border border-[#334155] bg-[#1E293B] px-2 py-2.5 text-center transition-all hover:-translate-y-0.5 hover:border-[#FACC15] hover:bg-[#273449] active:scale-95 cursor-pointer"
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-lg font-black text-white shadow"
                        style={{ backgroundColor: seal.color }}
                      >
                        {seal.kanji}
                      </span>
                      <span className="mt-1 text-xs font-extrabold text-white">{seal.romaji}</span>
                      <span className="text-[10px] text-[#94A3B8]">{seal.indoName}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        );
      })()}

      {/* MODE 5: EPILOGUE */}
      {phase.mode === 'epilogue' && (
        <div className="rounded-2xl border-2 border-[#15803D] bg-[#F0FDF4] p-6 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-[#15803D]" />
          <h3 className="mt-2 font-display text-2xl font-extrabold text-[#14532D]">
            {phase.chapter.title} — Tuntas!
          </h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#166534]">
            “{phase.summaryText}”
          </p>
          {phase.firstClear && (
            <div className="mt-4 inline-flex flex-wrap justify-center gap-3 rounded-xl border border-[#86EFAC] bg-white px-4 py-2.5 font-mono-num text-xs font-extrabold text-[#15803D]">
              <span>+{phase.chapter.rewardXp.toLocaleString('id-ID')} XP</span>
              <span>+{phase.chapter.rewardGold.toLocaleString('id-ID')} Gold</span>
              <span>+{phase.chapter.rewardTp} TP</span>
              <span className="text-[#B45309]">
                +{phase.chapter.rewardReputation} Reputasi Kage
              </span>
            </div>
          )}
          <div className="mt-5 flex justify-center">
            <ImpactButton
              theme="emas"
              onClick={() => setPhase({ mode: 'list' })}
              className="px-6 py-2.5 text-sm"
            >
              Lanjut ke Daftar Bab Kisah
            </ImpactButton>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
