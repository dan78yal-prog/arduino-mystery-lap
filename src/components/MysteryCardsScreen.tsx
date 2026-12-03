import { useState } from 'react';
import {
  Award,
  Blocks,
  CheckCircle2,
  Clock,
  HelpCircle,
  Play,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type {
  ChallengeDefinition,
  ChallengeProgress,
  HeroRecord,
} from '../types';
import { HeroesLogPanel } from './HeroesLogPanel';

interface MysteryCardsScreenProps {
  challenges: ChallengeDefinition[];
  progressMap: Record<number, ChallengeProgress>;
  revealedCardId: number | null;
  heroes: HeroRecord[];
  totalStudents: number;
  completedAllCount: number;
  currentStudentId: string;
  onRevealCard: (challenge: ChallengeDefinition) => void;
  onStartChallenge: (challenge: ChallengeDefinition) => void;
  onOpenVictory: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} ثانية`;
  return `${m} د ${s} ث`;
}

export function MysteryCardsScreen({
  challenges,
  progressMap,
  revealedCardId,
  heroes,
  totalStudents,
  completedAllCount,
  currentStudentId,
  onRevealCard,
  onStartChallenge,
  onOpenVictory,
}: MysteryCardsScreenProps) {
  const [shakingId, setShakingId] = useState<number | null>(null);
  const [tiltState, setTiltState] = useState<{
    id: number;
    rx: number;
    ry: number;
  } | null>(null);

  const completedCount = challenges.filter(
    (c) => progressMap[c.id]?.completed
  ).length;

  const handleCardSelect = (challenge: ChallengeDefinition) => {
    const progress = progressMap[challenge.id];
    if (progress?.completed) {
      onStartChallenge(challenge);
      return;
    }
    if (revealedCardId === challenge.id) {
      return;
    }

    setShakingId(challenge.id);
    soundEngine.playMysteryReveal();

    window.setTimeout(() => {
      setShakingId(null);
      onRevealCard(challenge);
    }, 340);
  };

  return (
    <div className="space-y-8">
      {/* Arena intro header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            ساحة البطاقات الغامضة
          </h2>
          <p className="text-slate-300 text-sm sm:text-base mt-1">
            اختر بطاقة مغلقة لكشف التحدي المخفي خلفها (توصيل الدوائر والبرمجة
            بالبلوكات)، وتابع موقعك في سجل الأبطال.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
          <span className="tabular-nums">
            التحديات المنجزة:{' '}
            <strong className="text-sky-300 font-bold">
              {completedCount} / {challenges.length}
            </strong>
          </span>
          {completedCount === challenges.length && (
            <button
              type="button"
              onClick={onOpenVictory}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span>بطل مختبر الأردوينو</span>
            </button>
          )}
        </div>
      </div>

      {/* 5 Mystery Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {challenges.map((challenge) => {
          const progress = progressMap[challenge.id];
          const isCompleted = Boolean(progress?.completed);
          const isFlipped = revealedCardId === challenge.id && !isCompleted;
          const isShaking = shakingId === challenge.id;
          const isBlocks = challenge.kind === 'blocks';
          const cardTilt =
            tiltState?.id === challenge.id ? tiltState : { rx: 0, ry: 0 };

          if (isCompleted && progress) {
            return (
              <article
                key={challenge.id}
                className="relative rounded-3xl p-[1px] bg-gradient-to-br from-emerald-400/70 via-sky-500/40 to-emerald-600/30 shadow-[0_12px_36px_rgba(16,185,129,0.14)]"
              >
                <div className="h-full min-h-[390px] rounded-[23px] bg-[#101B2E]/95 backdrop-blur-md p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between text-xs text-emerald-300 mb-3">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        <span>بطاقة إنجاز · 0{challenge.id}</span>
                      </span>
                      <span>{challenge.level}</span>
                    </div>

                    <h3 className="font-display font-bold text-xl text-white mb-1">
                      {challenge.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 mb-5">
                      {challenge.projectName}
                    </p>

                    <div className="space-y-3 border-t border-slate-700/60 pt-4 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Award className="w-4 h-4 text-amber-400" />
                          <span>درجة الطالب</span>
                        </span>
                        <span className="font-bold text-amber-300 tabular-nums">
                          {progress.score} نقطة
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Target className="w-4 h-4 text-sky-400" />
                          <span>عدد المحاولات</span>
                        </span>
                        <span className="font-semibold text-slate-100 tabular-nums">
                          {progress.attempts}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-emerald-400" />
                          <span>زمن الإنجاز</span>
                        </span>
                        <span className="font-semibold text-slate-100 tabular-nums">
                          {formatDuration(progress.timeSeconds)}
                          {progress.withinTimeLimit && (
                            <span className="text-emerald-300 text-xs mr-1.5">
                              (ضمن الوقت)
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 space-y-2.5">
                    <div className="text-xs text-emerald-300/90 font-medium">
                      الشارة: {challenge.badgeTitle}
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartChallenge(challenge)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600/70 font-display font-semibold text-sm transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>فتح التحدي والمراجعة</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          }

          return (
            <div
              key={challenge.id}
              className={`perspective-1200 min-h-[390px] ${
                isShaking ? 'animate-card-shake' : ''
              }`}
              onPointerMove={(e) => {
                if (isFlipped || e.pointerType === 'touch') return;
                const rect = e.currentTarget.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width - 0.5;
                const py = (e.clientY - rect.top) / rect.height - 0.5;
                setTiltState({
                  id: challenge.id,
                  rx: -py * 8,
                  ry: px * 8,
                });
              }}
              onPointerEnter={() => {
                if (!isFlipped) soundEngine.playCardHover();
              }}
              onPointerLeave={() => setTiltState(null)}
            >
              <div
                className="relative w-full h-full min-h-[390px] preserve-3d transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  transform: isFlipped
                    ? 'rotateY(180deg)'
                    : `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                }}
              >
                {/* Front Face — Closed Mystery Card */}
                <button
                  type="button"
                  onClick={() => handleCardSelect(challenge)}
                  aria-label={`البطاقة رقم ${challenge.id} - تحدٍ مخفي`}
                  className={`absolute inset-0 w-full h-full backface-hidden rounded-3xl p-[1.5px] transition-shadow text-right cursor-pointer group ${
                    isBlocks
                      ? 'bg-gradient-to-br from-violet-400/70 via-sky-500/30 to-amber-400/60 shadow-[0_14px_40px_rgba(139,92,246,0.2)] hover:shadow-[0_18px_46px_rgba(139,92,246,0.32)]'
                      : 'bg-gradient-to-br from-sky-400/65 via-cyan-500/20 to-amber-400/55 shadow-[0_14px_40px_rgba(2,132,199,0.16)] hover:shadow-[0_18px_46px_rgba(14,165,233,0.28)]'
                  }`}
                >
                  <div className="w-full h-full rounded-[22px] bg-[#0F182B]/90 backdrop-blur-xl p-6 flex flex-col justify-between relative overflow-hidden">
                    <div
                      className="absolute -left-10 -top-10 w-36 h-36 rounded-full border border-sky-400/15 pointer-events-none"
                      aria-hidden="true"
                    />
                    <div
                      className="absolute -right-12 -bottom-12 w-44 h-44 rounded-full border border-amber-400/10 pointer-events-none"
                      aria-hidden="true"
                    />

                    <div className="flex items-center justify-between text-sm">
                      <span className="font-mono-tech text-sky-300 font-semibold">
                        0{challenge.id}
                      </span>
                      <span className="text-slate-400 text-xs">
                        انقر للكشف
                      </span>
                    </div>

                    <div className="my-auto flex flex-col items-center justify-center py-6">
                      <div
                        className={`w-24 h-24 rounded-full flex items-center justify-center mb-5 group-hover:scale-105 transition-transform duration-200 ${
                          isBlocks
                            ? 'bg-violet-500/15 border border-violet-400/40 shadow-[inset_0_0_24px_rgba(167,139,250,0.22)]'
                            : 'bg-sky-500/10 border border-sky-400/35 shadow-[inset_0_0_24px_rgba(56,189,248,0.18)]'
                        }`}
                      >
                        {isBlocks ? (
                          <Blocks className="w-11 h-11 text-violet-300" />
                        ) : (
                          <HelpCircle className="w-12 h-12 text-sky-300" />
                        )}
                      </div>
                      <span className="font-display font-bold text-2xl text-white tracking-wide">
                        {isBlocks ? 'تحدي برمجة سري' : 'تحدٍ مخفي'}
                      </span>
                    </div>

                    <div className="text-center text-xs text-slate-400 border-t border-slate-800/80 pt-3">
                      {isBlocks
                        ? 'ترتيب البلوكات البرمجية · البطاقة 5'
                        : `مشروع إلكتروني سري · البطاقة ${challenge.id}`}
                    </div>
                  </div>
                </button>

                {/* Back Face — Revealed Challenge Details */}
                <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-3xl p-[1.5px] bg-gradient-to-br from-amber-400/70 via-sky-400/40 to-cyan-500/30 shadow-[0_18px_44px_rgba(14,165,233,0.22)]">
                  <div className="w-full h-full rounded-[22px] bg-[#111C33] p-5 flex flex-col justify-between overflow-y-auto">
                    <div>
                      <div className="flex items-center justify-between text-xs text-amber-300 mb-2">
                        <span className="font-semibold">
                          البطاقة {challenge.id} · تم الكشف
                        </span>
                        <span className="text-sky-300">{challenge.level}</span>
                      </div>

                      <h3 className="font-display font-bold text-lg sm:text-xl text-white leading-snug mb-1">
                        {challenge.title}
                      </h3>
                      <p className="text-xs text-sky-300/90 mb-3">
                        {challenge.projectName}
                      </p>

                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed mb-3">
                        {challenge.missionText}
                      </p>

                      <div className="flex items-center gap-1.5 text-xs text-amber-300 mb-3">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          الوقت المستهدف: {formatDuration(challenge.timeLimitSeconds)}
                        </span>
                      </div>

                      <div className="border-t border-slate-700/60 pt-3">
                        <p className="text-xs font-semibold text-slate-400 mb-1.5">
                          {isBlocks ? 'مهام التحدي:' : 'المكونات المطلوبة:'}
                        </p>
                        <ul className="space-y-1 text-xs text-slate-200">
                          {challenge.componentSummaryAr.map((item) => (
                            <li key={item} className="flex items-center gap-2">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onStartChallenge(challenge)}
                      className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[44px]"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>ابدأ التحدي</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Hall of Heroes & Student Participation Count */}
      <HeroesLogPanel
        heroes={heroes}
        totalStudents={totalStudents}
        completedAllCount={completedAllCount}
        currentStudentId={currentStudentId}
        compact
      />
    </div>
  );
}
