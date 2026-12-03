import type React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Award,
  Blocks,
  Car,
  CheckCircle2,
  Clock,
  Code2,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import type {
  BlockCategory,
  BlockCodingItem,
  ChallengeDefinition,
  ChallengeProgress,
} from '../types';

interface ChallengeCompletionPayload {
  challengeId: number;
  score: number;
  attempts: number;
  hintsUsed: number;
  timeSeconds: number;
  timeLimitSeconds: number;
  withinTimeLimit: boolean;
  firstTryBonus: boolean;
}

interface BlockCodingChallengeProps {
  challenge: ChallengeDefinition;
  existingProgress?: ChallengeProgress;
  onSpeak: (text: string) => void;
  onBackToCards: () => void;
  onCompleteChallenge: (result: ChallengeCompletionPayload) => void;
}

const CATEGORY_STYLES: Record<
  BlockCategory,
  { badge: string; bg: string; border: string; notch: string }
> = {
  setup: {
    badge: 'تهيئة',
    bg: 'bg-teal-950/70 hover:bg-teal-900/70',
    border: 'border-teal-400/50',
    notch: 'bg-teal-400',
  },
  loop: {
    badge: 'تكرار',
    bg: 'bg-violet-950/70 hover:bg-violet-900/70',
    border: 'border-violet-400/50',
    notch: 'bg-violet-400',
  },
  sensor: {
    badge: 'حساس',
    bg: 'bg-sky-950/75 hover:bg-sky-900/75',
    border: 'border-sky-400/55',
    notch: 'bg-sky-400',
  },
  logic: {
    badge: 'شرط / منطق',
    bg: 'bg-amber-950/65 hover:bg-amber-900/65',
    border: 'border-amber-400/55',
    notch: 'bg-amber-400',
  },
  output: {
    badge: 'مخرج',
    bg: 'bg-rose-950/65 hover:bg-rose-900/65',
    border: 'border-rose-400/55',
    notch: 'bg-rose-400',
  },
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BlockCodingChallenge({
  challenge,
  existingProgress,
  onSpeak,
  onBackToCards,
  onCompleteChallenge,
}: BlockCodingChallengeProps) {
  const missions = challenge.blockMissions || [];
  const [missionIdx, setMissionIdx] = useState(0);
  const currentMission = missions[missionIdx] || missions[0];

  const [arrangedIds, setArrangedIds] = useState<string[]>([]);
  const [completedMissions, setCompletedMissions] = useState<number[]>([]);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missionSolved, setMissionSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);

  const [attempts, setAttempts] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(challenge.timeLimitSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Live execution highlight & virtual hardware preview
  const [activeExecStep, setActiveExecStep] = useState<number | null>(null);
  const [blinkOn, setBlinkOn] = useState(false);
  const [simDistanceCm, setSimDistanceCm] = useState(28);
  const [completionModal, setCompletionModal] =
    useState<ChallengeCompletionPayload | null>(null);

  // Dragging index inside arranged blocks
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);

  const loadMission = useCallback((idx: number) => {
    setMissionIdx(idx);
    setArrangedIds([]);
    setWrongIndex(null);
    setErrorMessage(null);
    setMissionSolved(false);
    setShowHint(false);
    setActiveExecStep(null);
  }, []);

  useEffect(() => {
    loadMission(0);
    setCompletedMissions([]);
    setAttempts(0);
    setHintsUsed(0);
    setSecondsLeft(challenge.timeLimitSeconds);
    setElapsedSeconds(0);
    setCompletionModal(null);
  }, [challenge.id, challenge.timeLimitSeconds, loadMission]);

  // Countdown timer
  useEffect(() => {
    if (completionModal) return;
    if (
      completedMissions.length >= missions.length &&
      missions.length > 0 &&
      missionSolved
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((p) => Math.max(0, p - 1));
      setElapsedSeconds((p) => p + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [completionModal, completedMissions.length, missions.length, missionSolved]);

  // Animate execution trace & virtual LEDs when mission is solved
  useEffect(() => {
    if (!missionSolved || !currentMission) {
      setActiveExecStep(null);
      setBlinkOn(false);
      return;
    }
    let step = 0;
    setActiveExecStep(0);
    const stepTimer = window.setInterval(() => {
      step = (step + 1) % currentMission.correctOrder.length;
      setActiveExecStep(step);
    }, 650);

    const blinkTimer = window.setInterval(() => {
      setBlinkOn((b) => !b);
    }, 700);

    return () => {
      window.clearInterval(stepTimer);
      window.clearInterval(blinkTimer);
    };
  }, [missionSolved, currentMission]);

  // Play buzzer pulse in mission 2 & 3 when solved & object is close
  useEffect(() => {
    if (!missionSolved || !currentMission) return;
    if (currentMission.id === 2 && simDistanceCm < 15) {
      soundEngine.playBuzzerPulse(1850, 120);
      const id = window.setInterval(() => {
        soundEngine.playBuzzerPulse(1850, 120);
      }, 420);
      return () => window.clearInterval(id);
    }
    if (currentMission.id === 3 && simDistanceCm < 10) {
      soundEngine.playBuzzerPulse(2150, 90);
      const id = window.setInterval(() => {
        soundEngine.playBuzzerPulse(2150, 90);
      }, 240);
      return () => window.clearInterval(id);
    }
  }, [missionSolved, currentMission, simDistanceCm]);

  const blockMap = useMemo(() => {
    const map = new Map<string, BlockCodingItem>();
    for (const b of currentMission?.blocks || []) {
      map.set(b.id, b);
    }
    return map;
  }, [currentMission]);

  const availableBlocks = useMemo(() => {
    const placedSet = new Set(arrangedIds);
    return (currentMission?.blocks || []).filter((b) => !placedSet.has(b.id));
  }, [currentMission, arrangedIds]);

  const handleAddBlock = (id: string) => {
    if (missionSolved) return;
    soundEngine.playWireSnap();
    setWrongIndex(null);
    setErrorMessage(null);
    setArrangedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const handleRemoveBlock = (id: string) => {
    if (missionSolved) return;
    soundEngine.playCardHover();
    setWrongIndex(null);
    setErrorMessage(null);
    setArrangedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleMoveBlock = (index: number, delta: -1 | 1) => {
    if (missionSolved) return;
    const target = index + delta;
    if (target < 0 || target >= arrangedIds.length) return;
    soundEngine.playCardHover();
    setWrongIndex(null);
    setErrorMessage(null);
    setArrangedIds((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleDropOnTargetIndex = (targetIdx: number) => {
    if (!draggedBlockId || missionSolved) return;
    soundEngine.playWireSnap();
    setWrongIndex(null);
    setErrorMessage(null);
    setArrangedIds((prev) => {
      const filtered = prev.filter((id) => id !== draggedBlockId);
      const clampedIdx = Math.max(0, Math.min(filtered.length, targetIdx));
      filtered.splice(clampedIdx, 0, draggedBlockId);
      return filtered;
    });
    setDraggedBlockId(null);
  };

  const handleVerifyBlocks = () => {
    if (!currentMission) return;
    setAttempts((a) => a + 1);

    if (arrangedIds.length < currentMission.correctOrder.length) {
      soundEngine.playWireError();
      setErrorMessage(
        `لسا باقي بلوكات ما رتّبتها (${arrangedIds.length} من ${currentMission.correctOrder.length}). أضف كل البلوكات أول!`
      );
      onSpeak('لسا باقي بلوكات ما رتّبتها يا بطل، كمّل تركيب البرنامج.');
      return;
    }

    for (let i = 0; i < currentMission.correctOrder.length; i++) {
      const expectedId = currentMission.correctOrder[i];
      if (arrangedIds[i] !== expectedId) {
        soundEngine.playWireError();
        setWrongIndex(i);
        const advice =
          currentMission.mismatchAdvice[expectedId] ||
          'راجع ترتيب البلوك هذا وحاول من جديد.';
        setErrorMessage(`الخطوة رقم ${i + 1} تحتاج تعديل: ${advice}`);
        onSpeak('انتبه يا مهندس، ترتيب البلوك هذا يحتاج تعديل، شيّك على الخطوة.');
        return;
      }
    }

    // Success!
    soundEngine.playCircuitSuccess();
    setWrongIndex(null);
    setErrorMessage(null);
    setMissionSolved(true);
    setCompletedMissions((prev) =>
      prev.includes(currentMission.id) ? prev : [...prev, currentMission.id]
    );
    onSpeak('كفو! ترتيب البلوكات البرمجية صح مية بالمية.');
  };

  const handleNextOrFinish = () => {
    if (missionIdx < missions.length - 1) {
      loadMission(missionIdx + 1);
      return;
    }

    const usedSeconds = Math.max(8, elapsedSeconds);
    const effectiveAttempts = Math.max(missions.length, attempts);
    const extraAttempts = Math.max(0, effectiveAttempts - missions.length);
    const firstTryBonus = extraAttempts === 0 && hintsUsed === 0;
    const withinTimeLimit = secondsLeft > 0;
    const rawScore =
      100 -
      hintsUsed * 10 -
      extraAttempts * 5 +
      (firstTryBonus ? 20 : 0) +
      (withinTimeLimit ? 15 : 0);
    const finalScore = Math.max(55, Math.min(135, rawScore));

    const payload: ChallengeCompletionPayload = {
      challengeId: challenge.id,
      score: finalScore,
      attempts: effectiveAttempts,
      hintsUsed,
      timeSeconds: usedSeconds,
      timeLimitSeconds: challenge.timeLimitSeconds,
      withinTimeLimit,
      firstTryBonus,
    };
    soundEngine.playCircuitSuccess();
    onSpeak(challenge.victoryPraise);
    setCompletionModal(payload);
  };

  const isOvertime = secondsLeft === 0;
  const timerRatio = Math.max(
    0,
    Math.min(100, (secondsLeft / challenge.timeLimitSeconds) * 100)
  );

  return (
    <div className="space-y-4">
      {/* Top Header + Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCards}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-medium transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للبطاقات</span>
          </button>
          <div>
            <div className="flex items-center gap-2 text-xs text-sky-300">
              <span>البطاقة 0{challenge.id}</span>
              <span aria-hidden="true">·</span>
              <span>برمجة البلوكات</span>
              <span aria-hidden="true">·</span>
              <span>{challenge.level}</span>
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              {challenge.title} — {challenge.projectName}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Timer */}
          <div
            className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm ${
              isOvertime
                ? 'bg-amber-950/55 border-amber-500/50 text-amber-200'
                : secondsLeft <= 20
                ? 'bg-rose-950/60 border-rose-500/60 text-rose-200 animate-pulse'
                : 'bg-[#111B30] border-sky-500/35 text-sky-100'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[11px] opacity-80">
                  {isOvertime ? 'وقت إضافي' : 'مؤقت التحدي'}
                </span>
                <span className="font-mono-tech font-bold text-sm sm:text-base tabular-nums">
                  {isOvertime ? formatClock(elapsedSeconds) : formatClock(secondsLeft)}
                </span>
              </div>
              <div className="w-24 h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className={`h-full transition-all duration-500 ${
                    isOvertime
                      ? 'bg-amber-400'
                      : secondsLeft <= 25
                      ? 'bg-rose-400'
                      : 'bg-sky-400'
                  }`}
                  style={{ width: `${isOvertime ? 100 : timerRatio}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCodeModal((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <Code2 className="w-4 h-4 text-sky-400" />
            <span>{showCodeModal ? 'إخفاء C++' : 'كود C++'}</span>
          </button>

          <button
            type="button"
            onClick={() => loadMission(missionIdx)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>تفريغ الترتيب</span>
          </button>
        </div>
      </div>

      {/* Mission Stepper Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {missions.map((m, idx) => {
          const isCurrent = idx === missionIdx;
          const isDone = completedMissions.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => loadMission(idx)}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-right transition-all cursor-pointer ${
                isCurrent
                  ? 'bg-sky-500/15 border-sky-400 text-white shadow-[0_0_20px_rgba(56,189,248,0.16)]'
                  : isDone
                  ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200'
                  : 'bg-[#111B30] border-slate-700/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-display font-bold text-xs shrink-0 ${
                    isDone
                      ? 'bg-emerald-500 text-slate-950'
                      : isCurrent
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                </div>
                <span className="font-display font-bold text-xs sm:text-sm truncate">
                  {m.title}
                </span>
              </div>
              {isDone && (
                <span className="text-[11px] font-bold text-emerald-300 shrink-0">
                  مكتملة
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Main Blockly Workspace (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Shuffled Available Blocks Tray */}
          <div className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm sm:text-base text-white flex items-center gap-2">
                <Blocks className="w-4 h-4 text-sky-400" />
                <span>صندوق البلوكات البرمجية (المس أو اسحب للتركيب)</span>
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                المتبقي: {availableBlocks.length}
              </span>
            </div>

            {availableBlocks.length === 0 ? (
              <div className="text-xs text-emerald-300 py-2 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>أضفت جميع البلوكات إلى منطقة البرنامج — رتّبها ثم افحص!</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {availableBlocks.map((block) => {
                  const st = CATEGORY_STYLES[block.category];
                  return (
                    <button
                      key={block.id}
                      type="button"
                      draggable={!missionSolved}
                      onDragStart={() => setDraggedBlockId(block.id)}
                      onClick={() => handleAddBlock(block.id)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-right transition-all cursor-pointer min-h-[50px] ${st.bg} ${st.border}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-2.5 h-6 rounded-full shrink-0 ${st.notch}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-300/80 block">
                            {st.badge}
                          </span>
                          <span className="font-display font-bold text-xs sm:text-sm text-white block">
                            {block.label}
                          </span>
                        </div>
                      </div>
                      <Plus className="w-4 h-4 text-sky-300 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Assembled Program Sequence Area */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleDropOnTargetIndex(arrangedIds.length);
            }}
            className="rounded-2xl workbench-grid border border-sky-500/35 p-4 space-y-3 min-h-[280px]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm sm:text-base text-white">
                منطقة تركيب البرنامج (بالترتيب من الأعلى للأسفل)
              </h3>
              <span className="text-xs text-sky-300 tabular-nums">
                {arrangedIds.length} / {currentMission.correctOrder.length}
              </span>
            </div>

            {arrangedIds.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
                اختر البلوكات من الصندوق بالأعلى لترتيبها هنا خطوة بخطوة.
              </div>
            ) : (
              <div className="space-y-2">
                {arrangedIds.map((id, idx) => {
                  const block = blockMap.get(id);
                  if (!block) return null;
                  const st = CATEGORY_STYLES[block.category];
                  const isWrong = wrongIndex === idx;
                  const isExec = activeExecStep === idx;

                  return (
                    <div
                      key={id}
                      draggable={!missionSolved}
                      onDragStart={() => setDraggedBlockId(id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleDropOnTargetIndex(idx);
                      }}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border transition-all ${
                        isWrong
                          ? 'bg-rose-950/75 border-rose-400 shadow-[0_0_16px_rgba(244,63,94,0.3)]'
                          : isExec
                          ? 'bg-emerald-900/75 border-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.35)] scale-[1.01]'
                          : `${st.bg} ${st.border}`
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-950/80 border border-slate-700 text-xs font-mono-tech font-bold text-sky-300 flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-300/80 block">
                            {st.badge}
                          </span>
                          <span className="font-display font-bold text-xs sm:text-sm text-white block">
                            {block.label}
                          </span>
                        </div>
                      </div>

                      {!missionSolved && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveBlock(idx, -1)}
                            aria-label="تحريك للأعلى"
                            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 disabled:opacity-30 text-slate-200 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === arrangedIds.length - 1}
                            onClick={() => handleMoveBlock(idx, 1)}
                            aria-label="تحريك للأسفل"
                            className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 disabled:opacity-30 text-slate-200 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBlock(id)}
                            aria-label="إزالة البلوك"
                            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Controls, Live Preview & Hint (5 cols) */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-4 space-y-3">
            <h3 className="font-display font-bold text-base text-white">
              {currentMission.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {currentMission.description}
            </p>

            {!missionSolved ? (
              <button
                type="button"
                onClick={handleVerifyBlocks}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[46px]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>فحص الترتيب وتشغيل البرنامج</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextOrFinish}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[46px]"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {missionIdx < missions.length - 1
                    ? 'الانتقال للمهمة التالية'
                    : 'إتمام تحدي البرمجة وتسجيل النقاط'}
                </span>
              </button>
            )}

            {errorMessage && (
              <div className="rounded-xl bg-rose-950/55 border border-rose-500/45 p-3 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            )}

            {missionSolved && (
              <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/45 p-3 text-xs text-emerald-200 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{currentMission.successNote}</span>
                </div>

                {/* Live Mini Hardware Output Simulator */}
                <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 space-y-2.5">
                  <div className="text-[11px] text-sky-300 font-semibold">
                    معاينة تنفيذ البرنامج على الأردوينو:
                  </div>

                  {currentMission.id === 1 && (
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full border transition-all ${
                          blinkOn
                            ? 'bg-rose-500 border-rose-200 shadow-[0_0_18px_rgba(239,68,68,0.9)]'
                            : 'bg-rose-950 border-rose-900'
                        }`}
                      />
                      <span className="text-xs text-slate-200">
                        المصباح الأحمر (D3): {blinkOn ? 'مضاء (HIGH)' : 'مطفأ (LOW)'}
                      </span>
                    </div>
                  )}

                  {(currentMission.id === 2 || currentMission.id === 3) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Car className="w-4 h-4 text-sky-300" />
                          <span>المسافة التجريبية:</span>
                        </span>
                        <span className="font-mono-tech font-bold text-white tabular-nums">
                          {simDistanceCm} سم
                        </span>
                      </div>
                      <input
                        type="range"
                        min={4}
                        max={80}
                        value={simDistanceCm}
                        onChange={(e) => setSimDistanceCm(Number(e.target.value))}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                      <div className="flex items-center gap-2 text-xs">
                        {currentMission.id === 2 ? (
                          <span
                            className={
                              simDistanceCm < 15
                                ? 'text-rose-300 font-bold'
                                : 'text-emerald-300'
                            }
                          >
                            {simDistanceCm < 15
                              ? 'إنذار نشط! الجرس والضوء يعملان'
                              : 'المسافة آمنة (أكبر من 15 سم)'}
                          </span>
                        ) : (
                          <span
                            className={
                              simDistanceCm > 50
                                ? 'text-emerald-300 font-bold'
                                : simDistanceCm >= 25
                                ? 'text-amber-300 font-bold'
                                : 'text-rose-300 font-bold'
                            }
                          >
                            {simDistanceCm > 50
                              ? 'أخضر — مسافة آمنة'
                              : simDistanceCm >= 25
                              ? 'أصفر — اقترب بحذر'
                              : simDistanceCm < 10
                              ? 'أحمر + إنذار سريع! توقف فورًا'
                              : 'أحمر — قريب جدًا'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Hint Box */}
          <div className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span>تلميح البرمجة</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!showHint) {
                    setHintsUsed((h) => h + 1);
                    setShowHint(true);
                  }
                  onSpeak(currentMission.hint);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/35 text-xs font-semibold cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{showHint ? 'اسمع التلميح' : 'أظهر التلميح (-10 نقاط)'}</span>
              </button>
            </div>
            {showHint && (
              <p className="text-xs text-amber-100 leading-relaxed bg-amber-950/40 border border-amber-500/35 rounded-xl p-3">
                {currentMission.hint}
              </p>
            )}
          </div>

          {/* Live Generated Arduino Code */}
          {showCodeModal && (
            <div className="rounded-2xl bg-[#0B1220] border border-slate-700/80 p-4 space-y-2">
              <div className="text-xs font-semibold text-sky-300">
                الكود البرمجي الناتج عن ترتيبك:
              </div>
              <pre
                dir="ltr"
                className="text-xs font-mono-tech text-slate-200 overflow-x-auto leading-relaxed"
              >
                {arrangedIds.length === 0
                  ? '// رتّب البلوكات ليظهر كود الأردوينو هنا...'
                  : arrangedIds
                      .map((id) => blockMap.get(id)?.codeLine || '')
                      .join('\n')}
              </pre>
            </div>
          )}
        </aside>
      </div>

      {/* Educational Celebration Modal */}
      {completionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تهنئة تحدي البرمجة"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="max-w-lg w-full rounded-3xl p-[1.5px] bg-gradient-to-br from-amber-400 via-sky-400 to-emerald-400 shadow-2xl">
            <div className="rounded-[22px] bg-[#0F182D] p-6 sm:p-7 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-amber-400/15 border border-amber-400/50 flex items-center justify-center mx-auto shadow-[0_0_28px_rgba(245,158,11,0.3)]">
                <Trophy className="w-8 h-8 text-amber-300" />
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <Award className="w-4 h-4" />
                  <span>شارة جديدة: {challenge.badgeTitle}</span>
                </div>
                <h3 className="font-display font-extrabold text-2xl text-white">
                  أبدعت في البرمجة بالبلوكات!
                </h3>
              </div>

              <div className="rounded-2xl bg-sky-500/10 border border-sky-400/30 p-4 text-sm text-slate-100 leading-relaxed space-y-2">
                <p>{challenge.victoryPraise}</p>
                <p className="text-xs text-amber-200 font-medium">
                  {completionModal.firstTryBonus
                    ? 'دقة برمجية مذهلة: رتّبت جميع المهام من أول محاولة بدون تلميحات!'
                    : completionModal.withinTimeLimit
                    ? 'تفكير سريع ومنظم: أنجزت تحدي البرمجة قبل انتهاء الوقت!'
                    : 'روح المبرمج الحقيقي: جربت وصححت المنطق البرمجي حتى وصلت للحل السليم.'}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-900/90 border border-slate-700/70 p-3">
                  <div className="text-slate-400 mb-1">النقاط</div>
                  <div className="font-display font-extrabold text-lg text-amber-300 tabular-nums">
                    {completionModal.score}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-700/70 p-3">
                  <div className="text-slate-400 mb-1 flex items-center justify-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-sky-400" />
                    <span>الزمن</span>
                  </div>
                  <div className="font-display font-extrabold text-lg text-sky-300 tabular-nums">
                    {formatClock(completionModal.timeSeconds)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-700/70 p-3">
                  <div className="text-slate-400 mb-1">مكافأة الوقت</div>
                  <div className="font-display font-extrabold text-lg text-emerald-300 tabular-nums">
                    {completionModal.withinTimeLimit ? '+15' : '0'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const payload = completionModal;
                  setCompletionModal(null);
                  onCompleteChallenge(payload);
                }}
                className="w-full px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[46px]"
              >
                تسجيل الإنجاز والعودة للبطاقات
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
