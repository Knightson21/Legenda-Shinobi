import React, { useState } from 'react';
import { Award, CheckCircle2, ScrollText, Swords } from 'lucide-react';
import {
  CHUNIN_EXAM_QUESTIONS,
  EXAM_BATTLES,
  JOUNIN_EXAM_QUESTIONS,
} from '../../game/catalog';
import { soundFx } from '../../game/sound';
import type { BattleConfig, NinjaProfile } from '../../game/types';
import { ModalShell } from '../ui/ModalShell';

interface ExamModalProps {
  profile: NinjaProfile;
  onUpdateProfile: (next: NinjaProfile) => void;
  onStartBattle: (config: BattleConfig, autoRepeat: boolean) => void;
  onClose: () => void;
}

export const ExamModal: React.FC<ExamModalProps> = ({
  profile,
  onUpdateProfile,
  onStartBattle,
  onClose,
}) => {
  const [activeExam, setActiveExam] = useState<'chunin' | 'jounin'>(
    profile.rank === 'Genin' ? 'chunin' : 'jounin'
  );
  const [quizActive, setQuizActive] = useState(false);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [quizResult, setQuizResult] = useState<{ passed: boolean; score: number } | null>(null);

  const stage =
    activeExam === 'chunin'
      ? profile.examProgress.chuninStage
      : profile.examProgress.jouninStage;

  const requiredLv = activeExam === 'chunin' ? 10 : 20;
  const rankEligible =
    activeExam === 'chunin'
      ? profile.rank === 'Genin'
      : profile.rank === 'Chunin';
  const alreadyPassed =
    activeExam === 'chunin'
      ? profile.rank !== 'Genin'
      : profile.rank === 'Jounin' || profile.rank === 'Kage';

  const questions =
    activeExam === 'chunin' ? CHUNIN_EXAM_QUESTIONS : JOUNIN_EXAM_QUESTIONS;

  const startQuiz = () => {
    soundFx.playClick();
    setQuizActive(true);
    setQuestionIdx(0);
    setCorrectCount(0);
    setQuizResult(null);
  };

  const handleAnswer = (optionIdx: number) => {
    const q = questions[questionIdx];
    const isRight = optionIdx === q.correctIndex;
    const nextCorrect = correctCount + (isRight ? 1 : 0);

    if (isRight) {
      soundFx.playCoin();
    } else {
      soundFx.playClick();
    }

    if (questionIdx + 1 < questions.length) {
      setCorrectCount(nextCorrect);
      setQuestionIdx(questionIdx + 1);
    } else {
      const passed = nextCorrect >= 4;
      setQuizActive(false);
      setQuizResult({ passed, score: nextCorrect });
      if (passed) {
        soundFx.playLevelUp();
        onUpdateProfile({
          ...profile,
          examProgress: {
            ...profile.examProgress,
            ...(activeExam === 'chunin' ? { chuninStage: Math.max(stage, 1) } : { jouninStage: Math.max(stage, 1) }),
          },
        });
      }
    }
  };

  const launchStageBattle = (stageNum: 2 | 3) => {
    soundFx.playClick();
    const spec = EXAM_BATTLES[activeExam][stageNum === 2 ? 'stage2' : 'stage3'];
    const config: BattleConfig = {
      title: spec.title,
      subtitle: spec.subtitle,
      backdrop: spec.backdrop,
      enemies: spec.enemies,
      allowParty: stageNum === 2, // Final proctor duel is 1v1 + Pet (classic exam tension!)
      allowItems: true,
      canAutoRepeat: false,
      rewardXp: spec.rewardXp,
      rewardGold: spec.rewardGold,
      rewardTp: spec.rewardTp,
      source: { type: 'exam', examKind: activeExam, stage: stageNum },
    };
    onStartBattle(config, false);
  };

  return (
    <ModalShell
      title="Ruang Ujian Kenaikan Pangkat"
      subtitle="Taklukkan 3 babak ujian klasik (Ujian Tulis, Hutan Bertahan, dan Duel Penguji) untuk naik pangkat!"
      onClose={onClose}
      rightSlot={
        <span className="text-xs font-bold text-[#FDE047]">
          Pangkat Saat Ini: {profile.rank} (Lv.{profile.level})
        </span>
      }
    >
      {/* Exam Switcher */}
      <div className="flex gap-2 border-b border-[#CBD5E1] pb-4">
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            setActiveExam('chunin');
            setQuizActive(false);
            setQuizResult(null);
          }}
          className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
            activeExam === 'chunin' ? 'bg-[#DC2626] text-white' : 'bg-[#E6EDF6] text-[#0F172A]'
          }`}
        >
          Ujian Chunin (Min Lv.10)
        </button>
        <button
          type="button"
          onClick={() => {
            soundFx.playClick();
            setActiveExam('jounin');
            setQuizActive(false);
            setQuizResult(null);
          }}
          className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
            activeExam === 'jounin' ? 'bg-[#141D2F] text-[#F4F7FB]' : 'bg-[#E6EDF6] text-[#0F172A]'
          }`}
        >
          Ujian Jounin (Min Lv.20)
        </button>
      </div>

      {/* Interactive Quiz Mode */}
      {quizActive ? (
        <div className="mt-5 rounded-xl border-2 border-[#1E293B] bg-white p-6">
          <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
            <span>
              Babak 1 · Ujian Tulis {activeExam === 'chunin' ? 'Chunin' : 'Jounin'}
            </span>
            <span className="font-mono-num">
              Soal {questionIdx + 1} / {questions.length} (Benar: {correctCount})
            </span>
          </div>
          <h3 className="mt-3 font-display text-xl font-bold text-[#0F172A]">
            {questions[questionIdx].question}
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-2.5">
            {questions[questionIdx].options.map((opt, idx) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(idx)}
                className="rounded-lg border border-[#CBD5E1] bg-[#F4F7FB] px-4 py-3 text-left text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
              >
                {String.fromCharCode(65 + idx)}. {opt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {quizResult && (
            <div
              className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
                quizResult.passed
                  ? 'border-[#15803D] bg-[#EAF7EE] text-[#14532D]'
                  : 'border-[#B91C1C] bg-[#FEE2E2] text-[#991B1B]'
              }`}
            >
              {quizResult.passed
                ? `Lulus Ujian Tulis (${quizResult.score}/5 benar)! Babak 2 kini terbuka.`
                : `Skor ${quizResult.score}/5 belum memenuhi syarat lulus (minimal 4/5 benar). Coba lagi!`}
            </div>
          )}

          {alreadyPassed && (
            <div className="flex items-center gap-3 rounded-xl border border-[#15803D] bg-[#EAF7EE] p-4 text-sm font-bold text-[#14532D]">
              <Award className="h-6 w-6 shrink-0" />
              <span>
                Kamu sudah lulus Ujian {activeExam === 'chunin' ? 'Chunin' : 'Jounin'}!
                {activeExam === 'chunin'
                  ? ' Akses Kuil Bakat & Garis Darah serta Misi Rank B/A sudah terbuka.'
                  : ' Jurus Jounin & Misi Rank S sudah terbuka. Raih 500 Poin Arena untuk gelar Kage!'}
              </span>
            </div>
          )}

          {!alreadyPassed && (profile.level < requiredLv || !rankEligible) && (
            <div className="rounded-xl border border-[#D97706] bg-[#FEF9E7] p-4 text-sm font-semibold text-[#854D0E]">
              Syarat mengikuti Ujian {activeExam === 'chunin' ? 'Chunin' : 'Jounin'}: Minimal Level{' '}
              {requiredLv}{' '}
              {activeExam === 'jounin' ? 'dan sudah berpangkat Chunin.' : '.'} Gunakan Balai Misi
              atau Dojo Latihan Idle untuk menaikkan level!
            </div>
          )}

          {/* 3 Stages */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Stage 1 */}
            <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
                  <span>Babak 1</span>
                  {stage >= 1 && <CheckCircle2 className="h-4 w-4 text-[#15803D]" />}
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                  Ujian Pengetahuan Shinobi
                </h3>
                <p className="mt-1 text-xs text-[#475569]">
                  Jawab minimal 4 dari 5 soal strategi elemen dan aturan desa dengan benar.
                </p>
              </div>
              <button
                type="button"
                disabled={alreadyPassed || stage >= 1 || profile.level < requiredLv || !rankEligible}
                onClick={startQuiz}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer"
              >
                <ScrollText className="h-4 w-4" />
                {stage >= 1 || alreadyPassed ? 'Sudah Lulus' : 'Mulai Ujian Tulis'}
              </button>
            </div>

            {/* Stage 2 */}
            <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
                  <span>Babak 2</span>
                  {stage >= 2 && <CheckCircle2 className="h-4 w-4 text-[#15803D]" />}
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                  Pertarungan Bertahan
                </h3>
                <p className="mt-1 text-xs text-[#475569]">
                  Kalahkan duo penantang tangguh bersama rekan NPC dan Pet-mu.
                </p>
              </div>
              <button
                type="button"
                disabled={alreadyPassed || stage < 1 || stage >= 2 || !rankEligible}
                onClick={() => launchStageBattle(2)}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer"
              >
                <Swords className="h-4 w-4" />
                {stage >= 2 || alreadyPassed
                  ? 'Sudah Lulus'
                  : stage < 1
                  ? 'Selesaikan Babak 1'
                  : 'Masuk Pertarungan'}
              </button>
            </div>

            {/* Stage 3 */}
            <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
                  <span>Babak Final</span>
                  {alreadyPassed && <CheckCircle2 className="h-4 w-4 text-[#15803D]" />}
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-[#0F172A]">
                  Duel Penguji Desa
                </h3>
                <p className="mt-1 text-xs text-[#475569]">
                  Duel kehormatan (Shinobi + Pet, tanpa NPC) melawan Penguji resmi untuk naik pangkat!
                </p>
              </div>
              <button
                type="button"
                disabled={alreadyPassed || stage < 2 || !rankEligible}
                onClick={() => launchStageBattle(3)}
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:bg-[#94A3B8] cursor-pointer"
              >
                <Award className="h-4 w-4" />
                {alreadyPassed
                  ? 'Pangkat Diraih'
                  : stage < 2
                  ? 'Selesaikan Babak 2'
                  : 'Tantang Penguji'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
};
