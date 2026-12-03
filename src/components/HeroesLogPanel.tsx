import { Award, Clock, Crown, Medal, Trophy, Users } from 'lucide-react';
import type { HeroRecord } from '../types';

interface HeroesLogPanelProps {
  heroes: HeroRecord[];
  totalStudents: number;
  completedAllCount: number;
  currentStudentId: string;
  compact?: boolean;
}

function formatShortTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s} ث`;
  return `${m} د ${s} ث`;
}

export function HeroesLogPanel({
  heroes,
  totalStudents,
  completedAllCount,
  currentStudentId,
  compact = false,
}: HeroesLogPanelProps) {
  return (
    <section
      aria-label="مربع سجل الأبطال"
      className="rounded-3xl bg-[#101A30]/95 border border-amber-400/30 p-5 sm:p-6 shadow-[0_12px_40px_rgba(2,6,23,0.45)] space-y-5"
    >
      {/* Header + Student Participation Counters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg sm:text-xl text-white">
              سجل الأبطال المشاركين
            </h3>
            <p className="text-xs sm:text-sm text-slate-400">
              ترتيب الطلبة حسب النقاط والتحديات المنجزة
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-sky-500/10 border border-sky-400/30">
            <Users className="w-4 h-4 text-sky-300 shrink-0" />
            <div className="text-xs sm:text-sm">
              <span className="text-slate-300">عدد الطلبة الذين لعبوا التحديات: </span>
              <strong className="font-display font-extrabold text-sky-300 tabular-nums text-base">
                {totalStudents}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-xs sm:text-sm">
            <Trophy className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="text-slate-300">أبطال أتمّوا الكل: </span>
            <strong className="font-display font-extrabold text-emerald-300 tabular-nums">
              {completedAllCount}
            </strong>
          </div>
        </div>
      </div>

      {/* Heroes Table / Cards */}
      {heroes.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 text-center text-sm text-slate-400">
          لم يُسجَّل أي بطل بعد. اكتب اسمك وابدأ أول تحدٍ لتتصدر سجل الأبطال!
        </div>
      ) : (
        <div
          className={`space-y-2.5 ${
            compact ? 'max-h-[300px]' : 'max-h-[420px]'
          } overflow-y-auto pl-1`}
        >
          {heroes.map((hero, index) => {
            const isCurrent = hero.studentId === currentStudentId;
            const rank = index + 1;
            return (
              <div
                key={hero.studentId}
                className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-2xl px-4 py-3 border transition-colors ${
                  isCurrent
                    ? 'bg-sky-500/15 border-sky-400/55 shadow-[0_0_20px_rgba(56,189,248,0.12)]'
                    : 'bg-slate-900/75 border-slate-800/90'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0 tabular-nums ${
                      rank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : rank === 2
                        ? 'bg-slate-200 text-slate-950'
                        : rank === 3
                        ? 'bg-amber-700/80 text-amber-100'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {rank <= 3 ? <Medal className="w-4 h-4" /> : rank}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm sm:text-base text-white truncate">
                        {hero.name}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-bold text-sky-300">
                          (أنت)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {hero.latestBadge}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs sm:text-sm shrink-0 tabular-nums">
                  <div className="flex items-center gap-1.5 text-emerald-300">
                    <Award className="w-3.5 h-3.5" />
                    <span>
                      {hero.completedCount}/{hero.totalChallenges} تحديات
                    </span>
                  </div>

                  {hero.totalTimeSeconds > 0 && (
                    <div className="hidden md:flex items-center gap-1 text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatShortTime(hero.totalTimeSeconds)}</span>
                    </div>
                  )}

                  <div className="px-3 py-1 rounded-xl bg-amber-400/15 border border-amber-400/35 font-display font-extrabold text-amber-300">
                    {hero.totalScore} نقطة
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
