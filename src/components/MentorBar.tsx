import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { MentorVoiceState } from '../audio/mentorVoice';

interface MentorBarProps {
  voiceState: MentorVoiceState;
  onPlayOrResume: () => void;
  onReplay: () => void;
  onToggleMute: () => void;
  onVolumeChange: (vol: number) => void;
}

export function MentorBar({
  voiceState,
  onPlayOrResume,
  onReplay,
  onToggleMute,
  onVolumeChange,
}: MentorBarProps) {
  return (
    <section
      aria-label="المهندس الذكي - المرشد الصوتي"
      className="w-full bg-[#121B30]/95 backdrop-blur-md border border-slate-700/70 rounded-2xl px-4 py-3 shadow-lg"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Mentor identity & active dialogue */}
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="relative shrink-0">
            <div
              className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-colors ${
                voiceState.isSpeaking
                  ? 'border-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.4)]'
                  : 'border-slate-600'
              } bg-slate-800`}
            >
              <img
                src="/src/assets/images/mentor_smart_engineer_1796217178247.jpg"
                alt="المهندس الذكي"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
              <span className="font-display font-bold text-sky-300 text-sm">
                المهندس الذكي
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {voiceState.muted
                  ? 'الوضع الصامت مفعّل'
                  : voiceState.isLoading
                  ? 'جارٍ تحضير الصوت...'
                  : voiceState.isSpeaking
                  ? 'يتحدث الآن'
                  : voiceState.isPaused
                  ? 'متوقف مؤقتًا'
                  : 'مرشدك الهندسي'}
              </span>
            </div>
            <p className="text-sm sm:text-base text-slate-100 leading-relaxed line-clamp-2">
              {voiceState.currentText}
            </p>
            {voiceState.quotaNotice && !voiceState.muted && (
              <p className="text-xs text-amber-300/90 mt-1">
                {voiceState.quotaNotice}
              </p>
            )}
          </div>
        </div>

        {/* Voice playback controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPlayOrResume}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-sky-500/15 text-sky-200 border border-sky-400/30 hover:bg-sky-500/25 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            aria-label={
              voiceState.isSpeaking ? 'إيقاف الصوت مؤقتًا' : 'تشغيل المرشد الصوتي'
            }
          >
            {voiceState.isSpeaking ? (
              <>
                <Pause className="w-4 h-4" />
                <span>إيقاف مؤقت</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>
                  {voiceState.isPaused ? 'استئناف الصوت' : 'تشغيل المرشد'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700/80 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            aria-label="إعادة سماع التعليمات"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة السماع</span>
          </button>

          <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-700/70 rounded-xl px-2.5 py-1.5 min-h-[40px]">
            <button
              type="button"
              onClick={onToggleMute}
              className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label={voiceState.muted ? 'إلغاء الوضع الصامت' : 'وضع صامت'}
              title={voiceState.muted ? 'إلغاء الوضع الصامت' : 'وضع صامت'}
            >
              {voiceState.muted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-400" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={voiceState.muted ? 0 : voiceState.volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="مستوى صوت المرشد"
              className="w-16 sm:w-20 accent-sky-400 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
