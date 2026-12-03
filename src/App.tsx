import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Crown, UserPlus, Users, X } from 'lucide-react';
import { MENTOR_LINES, useMentorVoice } from './audio/mentorVoice';
import { soundEngine } from './audio/soundEngine';
import { BlockCodingChallenge } from './components/BlockCodingChallenge';
import { CircuitWorkbench } from './components/CircuitWorkbench';
import { HeroesLogPanel } from './components/HeroesLogPanel';
import { LearningJourney } from './components/LearningJourney';
import { MentorBar } from './components/MentorBar';
import { MysteryCardsScreen } from './components/MysteryCardsScreen';
import { VictoryScreen } from './components/VictoryScreen';
import { WelcomeScreen } from './components/WelcomeScreen';
import { CHALLENGES } from './data/challenges';
import type {
  AppScreen,
  ChallengeDefinition,
  ChallengeProgress,
  HeroRecord,
} from './types';

const PROGRESS_STORAGE_PREFIX = 'arduino_mystery_progress_v2_';
const STUDENT_STORAGE_KEY = 'arduino_mystery_student_v1';

interface StudentProfile {
  studentId: string;
  studentName: string;
}

interface HeroesSummary {
  totalStudents: number;
  completedAllCount: number;
  heroes: HeroRecord[];
}

function generateStudentId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `stu-${Date.now()}-${rand}`;
}

function loadStoredStudent(): StudentProfile {
  try {
    const raw = localStorage.getItem(STUDENT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudentProfile>;
      if (
        typeof parsed.studentId === 'string' &&
        /^[a-zA-Z0-9_-]{6,64}$/.test(parsed.studentId)
      ) {
        return {
          studentId: parsed.studentId,
          studentName:
            typeof parsed.studentName === 'string' ? parsed.studentName : '',
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return { studentId: generateStudentId(), studentName: '' };
}

function loadStudentProgress(studentId: string): Record<number, ChallengeProgress> {
  try {
    const raw = localStorage.getItem(`${PROGRESS_STORAGE_PREFIX}${studentId}`);
    return raw ? (JSON.parse(raw) as Record<number, ChallengeProgress>) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [student, setStudent] = useState<StudentProfile>(() => loadStoredStudent());
  const [screen, setScreen] = useState<AppScreen>('welcome');
  const [revealedCardId, setRevealedCardId] = useState<number | null>(null);
  const [activeChallengeId, setActiveChallengeId] = useState<number>(1);
  const [showHeroesModal, setShowHeroesModal] = useState(false);

  const [progressMap, setProgressMap] = useState<
    Record<number, ChallengeProgress>
  >(() => loadStudentProgress(student.studentId));

  const [heroesData, setHeroesData] = useState<HeroesSummary>({
    totalStudents: 0,
    completedAllCount: 0,
    heroes: [],
  });

  const {
    state: voiceState,
    speak,
    unlockAndSpeak,
    togglePause,
    replay,
    toggleMute,
    setVolume,
  } = useMentorVoice();

  // Persist current student identity
  useEffect(() => {
    try {
      localStorage.setItem(STUDENT_STORAGE_KEY, JSON.stringify(student));
    } catch {
      // Ignore storage quota issues
    }
  }, [student]);

  // Persist current student progress
  useEffect(() => {
    try {
      localStorage.setItem(
        `${PROGRESS_STORAGE_PREFIX}${student.studentId}`,
        JSON.stringify(progressMap)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [student.studentId, progressMap]);

  // Fetch initial Hall of Heroes leaderboard
  const refreshHeroes = useCallback(async () => {
    try {
      const res = await fetch('/api/heroes');
      if (!res.ok) return;
      const data = (await res.json()) as HeroesSummary;
      if (Array.isArray(data.heroes)) {
        setHeroesData({
          totalStudents: Number(data.totalStudents) || 0,
          completedAllCount: Number(data.completedAllCount) || 0,
          heroes: data.heroes,
        });
      }
    } catch {
      // Ignore transient network failures
    }
  }, []);

  useEffect(() => {
    void refreshHeroes();
  }, [refreshHeroes]);

  const syncHeroProgress = useCallback(
    async (
      profile: StudentProfile,
      map: Record<number, ChallengeProgress>,
      latestBadgeOverride?: string
    ) => {
      const cleanName = profile.studentName.trim();
      if (cleanName.length < 2) return;

      const totalScoreVal = Object.values(map).reduce(
        (sum, p) => sum + (p.score || 0),
        0
      );
      const completedArr = CHALLENGES.filter((c) => map[c.id]?.completed);
      const totalTimeVal = Object.values(map).reduce(
        (sum, p) => sum + (p.timeSeconds || 0),
        0
      );

      let latestBadge = latestBadgeOverride;
      if (!latestBadge) {
        if (completedArr.length === CHALLENGES.length) {
          latestBadge = 'بطل مختبر الأردوينو الشامل';
        } else if (completedArr.length > 0) {
          latestBadge = completedArr[completedArr.length - 1].badgeTitle;
        } else {
          latestBadge = 'مشارك في التحديات';
        }
      }

      try {
        const res = await fetch('/api/heroes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: profile.studentId,
            name: cleanName,
            totalScore: totalScoreVal,
            completedCount: completedArr.length,
            totalChallenges: CHALLENGES.length,
            totalTimeSeconds: totalTimeVal,
            latestBadge,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as HeroesSummary;
        if (Array.isArray(data.heroes)) {
          setHeroesData({
            totalStudents: Number(data.totalStudents) || 0,
            completedAllCount: Number(data.completedAllCount) || 0,
            heroes: data.heroes,
          });
        }
      } catch {
        // Ignore offline/network sync failures cleanly
      }
    },
    []
  );

  const totalScore = useMemo(
    () =>
      Object.values(progressMap).reduce((sum, p) => sum + (p.score || 0), 0),
    [progressMap]
  );

  const completedCount = useMemo(
    () => CHALLENGES.filter((c) => progressMap[c.id]?.completed).length,
    [progressMap]
  );

  const activeChallenge = useMemo(
    () => CHALLENGES.find((c) => c.id === activeChallengeId) || CHALLENGES[0],
    [activeChallengeId]
  );

  const ensureValidStudentName = useCallback((): boolean => {
    if (student.studentName.trim().length >= 2) return true;
    setScreen('welcome');
    window.setTimeout(() => {
      const input = document.getElementById('student-name-input');
      input?.focus();
    }, 60);
    return false;
  }, [student.studentName]);

  const handleStudentNameChange = (name: string) => {
    setStudent((prev) => ({ ...prev, studentName: name }));
  };

  const handleStartJourney = () => {
    if (!ensureValidStudentName()) return;
    soundEngine.playMysteryReveal();
    setScreen('journey');
    void syncHeroProgress(student, progressMap);
    void unlockAndSpeak(MENTOR_LINES.journeyStart);
  };

  const handleStartChallenges = () => {
    if (!ensureValidStudentName()) return;
    soundEngine.playMysteryReveal();
    setScreen('cards');
    void syncHeroProgress(student, progressMap);
    void unlockAndSpeak(MENTOR_LINES.welcome);
  };

  const handleRevealCard = (challenge: ChallengeDefinition) => {
    setRevealedCardId(challenge.id);
    speak(challenge.mentorIntroVoice);
  };

  const handleStartChallenge = (challenge: ChallengeDefinition) => {
    if (!ensureValidStudentName()) return;
    setActiveChallengeId(challenge.id);
    setScreen('workbench');
    void syncHeroProgress(student, progressMap);
  };

  const handleCompleteChallenge = (result: {
    challengeId: number;
    score: number;
    attempts: number;
    hintsUsed: number;
    timeSeconds: number;
    timeLimitSeconds: number;
    withinTimeLimit: boolean;
    firstTryBonus: boolean;
  }) => {
    const nextMap: Record<number, ChallengeProgress> = {
      ...progressMap,
      [result.challengeId]: {
        challengeId: result.challengeId,
        completed: true,
        score: Math.max(
          progressMap[result.challengeId]?.score || 0,
          result.score
        ),
        attempts: result.attempts,
        hintsUsed: result.hintsUsed,
        timeSeconds: result.timeSeconds,
        timeLimitSeconds: result.timeLimitSeconds,
        withinTimeLimit:
          Boolean(progressMap[result.challengeId]?.withinTimeLimit) ||
          result.withinTimeLimit,
        firstTryBonus:
          Boolean(progressMap[result.challengeId]?.firstTryBonus) ||
          result.firstTryBonus,
      },
    };
    setProgressMap(nextMap);
    setRevealedCardId(null);

    const finishedChallenge = CHALLENGES.find((c) => c.id === result.challengeId);
    const allDone = CHALLENGES.every((c) => nextMap[c.id]?.completed);

    void syncHeroProgress(
      student,
      nextMap,
      allDone ? 'بطل مختبر الأردوينو الشامل' : finishedChallenge?.badgeTitle
    );

    if (allDone) {
      setScreen('victory');
      speak('كفو يا بطل مختبر الأردوينو! خلصت كل التحديات الخمسة بنجاح.');
    } else {
      setScreen('cards');
      window.setTimeout(() => {
        speak(MENTOR_LINES.nextChallenge);
      }, 650);
    }
  };

  const handleResetAll = () => {
    setProgressMap({});
    setRevealedCardId(null);
    setScreen('journey');
    void unlockAndSpeak(MENTOR_LINES.journeyStart);
  };

  const handleSwitchStudent = () => {
    const nextStudent: StudentProfile = {
      studentId: generateStudentId(),
      studentName: '',
    };
    setStudent(nextStudent);
    setProgressMap({});
    setRevealedCardId(null);
    setActiveChallengeId(1);
    setScreen('welcome');
    window.setTimeout(() => {
      const input = document.getElementById('student-name-input');
      input?.focus();
    }, 80);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* Top Bar — Clean Tablet & Desktop Navigation */}
      <header className="border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setScreen('welcome')}
            className="font-display font-bold text-base sm:text-lg text-white whitespace-nowrap shrink-0 hover:text-sky-300 transition-colors cursor-pointer"
          >
            مختبر أردوينو الغامض
          </button>

          <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-slate-300 overflow-x-auto">
            <button
              type="button"
              onClick={() => setScreen('welcome')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 ${
                screen === 'welcome' ? 'text-sky-300 font-bold' : ''
              }`}
            >
              البداية
            </button>
            <button
              type="button"
              onClick={handleStartJourney}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 ${
                screen === 'journey' ? 'text-sky-300 font-bold' : ''
              }`}
            >
              الرحلة التعليمية
            </button>
            <button
              type="button"
              onClick={handleStartChallenges}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 ${
                screen === 'cards' || screen === 'workbench'
                  ? 'text-sky-300 font-bold'
                  : ''
              }`}
            >
              التحديات
            </button>
            {completedCount === CHALLENGES.length && (
              <button
                type="button"
                onClick={() => setScreen('victory')}
                className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer py-2 ${
                  screen === 'victory' ? 'text-amber-300 font-bold' : ''
                }`}
              >
                لوحة البطل
              </button>
            )}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {student.studentName.trim().length >= 2 && (
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700/80 text-xs">
                <span className="text-sky-300 font-bold max-w-[130px] truncate">
                  {student.studentName.trim()}
                </span>
                <button
                  type="button"
                  onClick={handleSwitchStudent}
                  title="تسجيل طالب جديد"
                  className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>طالب جديد</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                void refreshHeroes();
                setShowHeroesModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 border border-amber-400/35 text-xs font-display font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">سجل الأبطال</span>
              <span className="inline-flex items-center gap-1 text-sky-300 tabular-nums">
                <Users className="w-3.5 h-3.5" />
                <span>{heroesData.totalStudents}</span>
              </span>
            </button>

            <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300 whitespace-nowrap tabular-nums">
              <Award className="w-4 h-4 text-amber-400" />
              <span>{totalScore} نقطة</span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-300">
                {completedCount}/{CHALLENGES.length}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5 space-y-4 sm:space-y-5">
        {screen !== 'welcome' && (
          <MentorBar
            voiceState={voiceState}
            onPlayOrResume={togglePause}
            onReplay={replay}
            onToggleMute={toggleMute}
            onVolumeChange={setVolume}
          />
        )}

        {screen === 'welcome' && (
          <WelcomeScreen
            studentName={student.studentName}
            onStudentNameChange={handleStudentNameChange}
            totalStudents={heroesData.totalStudents}
            onOpenHeroesModal={() => {
              void refreshHeroes();
              setShowHeroesModal(true);
            }}
            onStartJourney={handleStartJourney}
            onSkipToCards={handleStartChallenges}
          />
        )}

        {screen === 'journey' && (
          <LearningJourney
            onSpeak={speak}
            onFinishJourney={handleStartChallenges}
          />
        )}

        {screen === 'cards' && (
          <MysteryCardsScreen
            challenges={CHALLENGES}
            progressMap={progressMap}
            revealedCardId={revealedCardId}
            heroes={heroesData.heroes}
            totalStudents={heroesData.totalStudents}
            completedAllCount={heroesData.completedAllCount}
            currentStudentId={student.studentId}
            onRevealCard={handleRevealCard}
            onStartChallenge={handleStartChallenge}
            onOpenVictory={() => setScreen('victory')}
          />
        )}

        {screen === 'workbench' && activeChallenge.kind === 'blocks' && (
          <BlockCodingChallenge
            challenge={activeChallenge}
            existingProgress={progressMap[activeChallenge.id]}
            onSpeak={speak}
            onBackToCards={() => setScreen('cards')}
            onCompleteChallenge={handleCompleteChallenge}
          />
        )}

        {screen === 'workbench' && activeChallenge.kind === 'circuit' && (
          <CircuitWorkbench
            challenge={activeChallenge}
            existingProgress={progressMap[activeChallenge.id]}
            onSpeak={speak}
            onBackToCards={() => setScreen('cards')}
            onCompleteChallenge={handleCompleteChallenge}
          />
        )}

        {screen === 'victory' && (
          <VictoryScreen
            studentName={student.studentName.trim()}
            challenges={CHALLENGES}
            progressMap={progressMap}
            heroes={heroesData.heroes}
            totalStudents={heroesData.totalStudents}
            completedAllCount={heroesData.completedAllCount}
            currentStudentId={student.studentId}
            onSpeak={speak}
            onBackToCards={() => setScreen('cards')}
            onResetAll={handleResetAll}
          />
        )}
      </main>

      {/* Hall of Heroes Modal */}
      {showHeroesModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="نافذة سجل الأبطال"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="max-w-3xl w-full relative">
            <button
              type="button"
              onClick={() => setShowHeroesModal(false)}
              aria-label="إغلاق سجل الأبطال"
              className="absolute top-4 left-4 z-10 p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <HeroesLogPanel
              heroes={heroesData.heroes}
              totalStudents={heroesData.totalStudents}
              completedAllCount={heroesData.completedAllCount}
              currentStudentId={student.studentId}
            />
          </div>
        </div>
      )}
    </div>
  );
}
