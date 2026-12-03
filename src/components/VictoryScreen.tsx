import {
  Award,
  CheckCircle2,
  Clock,
  HeartHandshake,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import type {
  ChallengeDefinition,
  ChallengeProgress,
  HeroRecord,
} from '../types';
import { HeroesLogPanel } from './HeroesLogPanel';

interface VictoryScreenProps {
  studentName: string;
  challenges: ChallengeDefinition[];
  progressMap: Record<number, ChallengeProgress>;
  heroes: HeroRecord[];
  totalStudents: number;
  completedAllCount: number;
  currentStudentId: string;
  onSpeak: (text: string) => void;
  onBackToCards: () => void;
  onResetAll: () => void;
}

export function VictoryScreen({
  studentName,
  challenges,
  progressMap,
  heroes,
  totalStudents,
  completedAllCount,
  currentStudentId,
  onSpeak,
  onBackToCards,
  onResetAll,
}: VictoryScreenProps) {
  const totalScore = challenges.reduce(
    (sum, c) => sum + (progressMap[c.id]?.score || 0),
    0
  );
  const firstTryCount = challenges.filter(
    (c) => progressMap[c.id]?.firstTryBonus
  ).length;
  const withinTimeCount = challenges.filter(
    (c) => progressMap[c.id]?.withinTimeLimit
  ).length;
  const totalTime = challenges.reduce(
    (sum, c) => sum + (progressMap[c.id]?.timeSeconds || 0),
    0
  );

  const educationalMessage =
    firstTryCount >= 4
      ? 'إنجاز استثنائي يدل على دقة عالية وفهم علمي وعملي عميق! تذكّر أن الموهبة تكبر بالتجربة المستمرة ومشاركة المعرفة مع زملائك.'
      : withinTimeCount >= 4
      ? 'أداء سريع ومنظم يثبت قدرتك على إدارة الوقت وحل المشكلات الهندسية والبرمجية بثقة وهدوء. استمر في شغفك بالابتكار!'
      : 'أجمل ما في رحلتك اليوم هو المثابرة وعدم الاستسلام عند أي خطأ؛ كل محاولة علمتك فكرة جديدة وصنعت منك مهندسًا ومبرمجًا واثقًا بقدراته.';

  const educationalVoiceClip =
    'ما شاء الله عليك يا بطل مختبر الأردوينو! خلصت الدوائر والبرمجة بالبلوكات وأثبتّ إن التجربة والمثابرة تصنع مهندس مستقبل مبدع!';

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="max-w-5xl mx-auto space-y-6"
    >
      {/* Hero Banner */}
      <div className="rounded-3xl p-[1px] bg-gradient-to-br from-amber-400/75 via-sky-400/50 to-emerald-400/60">
        <div className="rounded-[23px] bg-[#0F172A] px-6 py-10 text-center">
          <div className="w-20 h-20 rounded-full bg-amber-400/15 border border-amber-400/50 flex items-center justify-center mx-auto mb-5 shadow-[0_0_32px_rgba(245,158,11,0.28)]">
            <Trophy className="w-10 h-10 text-amber-300" />
          </div>

          <p className="text-sm font-semibold text-amber-300 mb-2">
            شارة التميز الكبرى · إكمال جميع التحديات الخمسة
          </p>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white mb-3">
            بطل مختبر الأردوينو: {studentName || 'المهندس المبدع'}
          </h2>
          <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base">
            أحسنت يا بطل! لقد كشفت أسرار المشاريع الأربعة ونجحت في تحدي
            البرمجة بالبلوكات بدقة ومهارة عالية.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            <div className="rounded-2xl bg-slate-900/90 border border-slate-700/70 p-4">
              <div className="text-xs text-slate-400 mb-1">مجموع النقاط</div>
              <div className="font-display font-extrabold text-2xl text-amber-300 tabular-nums">
                {totalScore} نقطة
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/90 border border-slate-700/70 p-4">
              <div className="text-xs text-slate-400 mb-1">إنجاز ضمن الوقت</div>
              <div className="font-display font-extrabold text-2xl text-emerald-300 tabular-nums">
                {withinTimeCount} / {challenges.length}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-900/90 border border-slate-700/70 p-4">
              <div className="text-xs text-slate-400 mb-1">إجمالي زمن المختبر</div>
              <div className="font-display font-extrabold text-2xl text-sky-300 tabular-nums">
                {Math.floor(totalTime / 60)} د {totalTime % 60} ث
              </div>
            </div>
          </div>

          {/* Educational Encouraging Tribute */}
          <div className="mt-7 max-w-2xl mx-auto rounded-2xl bg-sky-500/10 border border-sky-400/35 p-5 text-right space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-display font-bold text-sky-300">
                <HeartHandshake className="w-5 h-5" />
                <span>رسالة تربوية وتشجيعية لبطل المختبر</span>
              </div>
              <button
                type="button"
                onClick={() => onSpeak(educationalVoiceClip)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/35 text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>استمع للتشجيع</span>
              </button>
            </div>
            <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
              {educationalMessage}
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-amber-200/90 pt-1">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>المحاولة والتجربة تصنعان الفهم الحقيقي</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>إنجاز من المحاولة الأولى: {firstTryCount} / {challenges.length}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Achievements per project */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {challenges.map((c) => {
          const p = progressMap[c.id];
          return (
            <div
              key={c.id}
              className="rounded-2xl bg-[#121C33] border border-slate-700/70 p-5 flex items-start justify-between gap-4 space-y-2"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{c.badgeTitle}</span>
                </div>
                <h3 className="font-display font-bold text-lg text-white">
                  {c.title}
                </h3>
                <p className="text-xs text-slate-400">{c.projectName}</p>
                <p className="text-xs text-sky-200/90 leading-relaxed pt-1">
                  {c.victoryPraise}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 pt-1 tabular-nums">
                  <span>النقاط: {p?.score ?? 0}</span>
                  <span aria-hidden="true">·</span>
                  <span>المحاولات: {p?.attempts ?? 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>التلميحات: {p?.hintsUsed ?? 0}</span>
                </div>
              </div>

              <div className="shrink-0 flex flex-col items-end gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                  <Award className="w-4 h-4" />
                  <span>{c.level}</span>
                </span>
                {p?.withinTimeLimit && (
                  <span className="inline-flex items-center gap-1 text-xs text-sky-300">
                    <Clock className="w-3.5 h-3.5" />
                    <span>ضمن الوقت</span>
                  </span>
                )}
                {p?.firstTryBonus && (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>المحاولة الأولى</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Hall of Heroes */}
      <HeroesLogPanel
        heroes={heroes}
        totalStudents={totalStudents}
        completedAllCount={completedAllCount}
        currentStudentId={currentStudentId}
      />

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <button
          type="button"
          onClick={onBackToCards}
          className="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
        >
          العودة إلى ساحة البطاقات
        </button>
        <button
          type="button"
          onClick={onResetAll}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-display font-semibold text-sm transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>بدء مغامرة جديدة</span>
        </button>
      </div>
    </motion.div>
  );
}
