import { useState } from 'react';
import { ArrowLeft, Compass, Cpu, Crown, UserCheck, Users } from 'lucide-react';
import { motion } from 'motion/react';

interface WelcomeScreenProps {
  studentName: string;
  onStudentNameChange: (name: string) => void;
  totalStudents: number;
  onOpenHeroesModal: () => void;
  onStartJourney: () => void;
  onSkipToCards: () => void;
}

export function WelcomeScreen({
  studentName,
  onStudentNameChange,
  totalStudents,
  onOpenHeroesModal,
  onStartJourney,
  onSkipToCards,
}: WelcomeScreenProps) {
  const [nameError, setNameError] = useState<string | null>(null);

  const validateAndRun = (action: () => void) => {
    const trimmed = studentName.trim();
    if (trimmed.length < 2) {
      setNameError('اكتب اسمك أول يا بطل (حرفين على الأقل) عشان نسجّلك في سجل الأبطال!');
      return;
    }
    setNameError(null);
    action();
  };

  return (
    <div className="relative min-h-[calc(100vh-80px)] flex items-center justify-center overflow-hidden rounded-3xl border border-slate-800/80 bg-[#080E1A]">
      <img
        src="/src/assets/images/hero_arduino_lab_1796217179274.jpg"
        alt="مختبر إلكترونيات أردوينو"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-45 scale-105"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#080E1A] via-[#0B1120]/80 to-[#080E1A]/65"
        aria-hidden="true"
      />

      {/* Subtle animated electronic PCB traces overlay */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-35"
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path
          d="M 80 140 L 260 140 L 310 190 L 490 190"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          className="animate-wire-dash"
        />
        <path
          d="M 1120 560 L 920 560 L 860 500 L 680 500"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          className="animate-wire-dash"
        />
        <circle cx="80" cy="140" r="4" fill="#38bdf8" />
        <circle cx="490" cy="190" r="4" fill="#38bdf8" />
        <circle cx="1120" cy="560" r="4" fill="#f59e0b" />
        <circle cx="680" cy="500" r="4" fill="#f59e0b" />
      </svg>

      {/* Hero Center Content */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 max-w-3xl mx-auto px-6 py-10 text-center"
      >
        <div className="inline-flex items-center gap-2 text-sm text-sky-300/90 font-medium mb-4">
          <Cpu className="w-4 h-4 text-sky-400" />
          <span>رحلة تفاعلية لتعلّم الأردوينو والبرمجة بالبلوكات</span>
        </div>

        <h1
          className="font-display font-extrabold text-white leading-tight mb-4"
          style={{
            fontSize: 'clamp(1.9rem, 4vw, 3.2rem)',
            textWrap: 'balance',
          }}
        >
          هل أنت مستعد لاكتشاف أسرار الأردوينو؟
        </h1>

        <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl mx-auto mb-7">
          تعرّف على الأردوينو والحساسات والإضاءة بتجارب تفاعلية، ثم اختبر
          مهارتك في 5 تحديات مخفية (تشبيك الدوائر + البرمجة بالبلوكات)!
        </p>

        {/* Student Name Entry Box */}
        <div className="max-w-md mx-auto mb-7 rounded-2xl bg-[#0F1930]/90 backdrop-blur-md border border-sky-400/35 p-4 text-right shadow-xl">
          <label
            htmlFor="student-name-input"
            className="flex items-center justify-between text-xs sm:text-sm font-display font-bold text-sky-200 mb-2"
          >
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-sky-400" />
              <span>اكتب اسمك ليُسجَّل في سجل الأبطال:</span>
            </span>
            <span className="text-[11px] font-normal text-slate-400 tabular-nums">
              {totalStudents} طالب مسجّل
            </span>
          </label>
          <input
            id="student-name-input"
            type="text"
            maxLength={36}
            value={studentName}
            onChange={(e) => {
              onStudentNameChange(e.target.value);
              if (nameError && e.target.value.trim().length >= 2) {
                setNameError(null);
              }
            }}
            placeholder="مثال: سارة القحطاني أو خالد العتيبي"
            className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-700 focus:border-sky-400 focus:outline-none text-white placeholder-slate-500 text-sm sm:text-base"
          />
          {nameError && (
            <p className="mt-2 text-xs text-amber-300 font-medium">{nameError}</p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={() => validateAndRun(onStartJourney)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-base sm:text-lg shadow-[0_0_32px_rgba(14,165,233,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap min-h-[54px] cursor-pointer"
          >
            <Compass className="w-5 h-5" />
            <span>ابدأ الرحلة التعليمية</span>
          </button>

          <button
            type="button"
            onClick={() => validateAndRun(onSkipToCards)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-slate-900/85 hover:bg-slate-800 text-slate-100 border border-slate-600/80 font-display font-semibold text-base transition-colors whitespace-nowrap min-h-[54px] cursor-pointer"
          >
            <span>ابدأ المغامرة والتحديات</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Heroes Leaderboard Quick Trigger */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onOpenHeroesModal}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 border border-amber-400/35 text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer"
          >
            <Crown className="w-4 h-4 text-amber-300" />
            <span>سجل الأبطال</span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-sky-300 tabular-nums">
              <Users className="w-3.5 h-3.5" />
              <span>{totalStudents} طالب شارك بالتحديات</span>
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
