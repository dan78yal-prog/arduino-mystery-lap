import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Cable,
  Cpu,
  Lightbulb,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';

interface LearningJourneyProps {
  onSpeak: (text: string) => void;
  onFinishJourney: () => void;
}

type StationId = 0 | 1 | 2 | 3 | 4;
type PinGuideTab = 'digital' | '5v' | 'gnd';

interface ArduinoZone {
  id: string;
  title: string;
  summary: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const ARDUINO_ZONES: ArduinoZone[] = [
  {
    id: 'mcu',
    title: 'المعالج (ATmega328P)',
    summary: 'العقل الإلكتروني الذي ينفذ الأوامر البرمجية ويتحكم بجميع القطع.',
    x: 112,
    y: 114,
    w: 146,
    h: 44,
  },
  {
    id: 'digital',
    title: 'المنافذ الرقمية (D2 – D13)',
    summary:
      'منافذ تشغيل وإيقاف الإشارات (HIGH / LOW) لتوصيل المصابيح والحساسات والجرس.',
    x: 72,
    y: 8,
    w: 214,
    h: 26,
  },
  {
    id: 'power',
    title: 'منافذ الطاقة (5V و GND)',
    summary:
      'منفذ 5V يزوّد القطع بالكهرباء الموجبة، وGND يغلق الدائرة كطرف سالب أرضي.',
    x: 108,
    y: 204,
    w: 72,
    h: 26,
  },
  {
    id: 'usb',
    title: 'منفذ USB',
    summary:
      'يُستخدم لرفع الكود البرمجي من الحاسوب إلى اللوحة وتزويدها بالطاقة.',
    x: 0,
    y: 36,
    w: 54,
    h: 48,
  },
];

const STATIONS = [
  {
    id: 0 as StationId,
    title: 'ما هو الأردوينو؟',
    subtitle: 'العقل الإلكتروني للمشاريع الذكية',
    icon: Cpu,
    voiceSummary:
      'الأردوينو زي العقل الإلكتروني الصغير، ياخذ الإشارات من الحساسات ويتحكم بالأنوار والمحركات.',
  },
  {
    id: 1 as StationId,
    title: 'المداخل وطريقة الربط',
    subtitle: 'ليش نستخدم الديجيتال و5V وGND؟',
    icon: Cable,
    voiceSummary:
      'الديجيتال للتحكم تشغيل وإيقاف، و5V يعطي القطع كهرباء، وGND هو السالب اللي يقفل الدائرة عشان تشتغل.',
  },
  {
    id: 2 as StationId,
    title: 'الإضاءة والمقاومة',
    subtitle: 'كيف يضيء LED بأمان؟',
    icon: Lightbulb,
    voiceSummary:
      'اللمبة تنور بالكهرباء، والمقاومة 220 أوم تحميها ما تنحرق. الموجب للإشارة والسالب للأرضي.',
  },
  {
    id: 3 as StationId,
    title: 'حساس المسافة',
    subtitle: 'الرؤية بالموجات فوق الصوتية',
    icon: Radar,
    voiceSummary:
      'حساس المسافة يرسل موجات صوتية ويحسب متى ترجع عشان يعرف بعد الأجسام بالسنتيمتر.',
  },
  {
    id: 4 as StationId,
    title: 'الصوت والإنذار',
    subtitle: 'تحويل الإشارة إلى تنبيه صوتي',
    icon: BellRing,
    voiceSummary:
      'الجرس يحوّل الإشارة الكهربائية إلى صوت تنبيه يزيد سرعته كل ما قرّب الجسم.',
  },
];

const PIN_GUIDE_DETAILS: Record<
  PinGuideTab,
  {
    badge: string;
    title: string;
    whyTitle: string;
    whyText: string;
    howTitle: string;
    howText: string;
    example: string;
    color: string;
  }
> = {
  digital: {
    badge: 'D2 – D13',
    title: 'مداخل الديجيتال (Digital Pins)',
    whyTitle: 'ليش نستخدم مداخل الديجيتال؟',
    whyText:
      'لأنها تشتغل بنظام رقمي بسيط (تشغيل 5V = HIGH أو إيقاف 0V = LOW)، فتخلّي الأردوينو يأمر اللمبة تشتغل وتطفي، أو يرسل نبضة للحساس ويستقبلها، أو يشغّل الجرس حسب البرمجة.',
    howTitle: 'طريقة الربط:',
    howText:
      'نشبك طرف الإشارة الموجب للقطعة (مثل اللمبة عبر مقاومة 220Ω، أو طرف + للجرس، أو TRIG/ECHO للحساس) برقم المنفذ المكتوب في الكود مثل D3 أو D6 أو D9.',
    example: 'مثال: D3 ← مقاومة 220Ω ← الطرف الموجب (+) للمبة',
    color: '#38bdf8',
  },
  '5v': {
    badge: '5V',
    title: 'مدخل الطاقة (5V)',
    whyTitle: 'ليش نستخدم مدخل 5V؟',
    whyText:
      'الحساسات مثل حساس المسافة تحتاج كهرباء مستمرة بقوة 5 فولت عشان تشتغل دوائرها الداخلية وتقيس المسافة بدقة.',
    howTitle: 'طريقة الربط:',
    howText:
      'نوصّل سلك من منفذ 5V في الأردوينو إلى منفذ VCC في الحساس. انتبه: لا توصل 5V مباشرة بـ GND أبدًا عشان ما يصير تماس كهربائي!',
    example: 'مثال: منفذ 5V ← طرف VCC في حساس المسافة HC-SR04',
    color: '#ef4444',
  },
  gnd: {
    badge: 'GND',
    title: 'مدخل الأرضي (GND - Ground)',
    whyTitle: 'ليش نستخدم مدخل GND؟',
    whyText:
      'هو القطب السالب (0 فولت) اللي يقفل الدائرة الكهربائية؛ الكهرباء تطلع من الديجيتال أو 5V وتمر في القطعة ولازم ترجع للأرضي GND عشان يكتمل المسار وتشتغل الدائرة.',
    howTitle: 'طريقة الربط:',
    howText:
      'نوصّل كل الأطراف السالبة (-) للمصابيح والجرس ومنفذ GND في الحساس إلى أي منفذ GND على لوحة الأردوينو (جميع منافذ GND متصلة ببعضها داخليًا).',
    example: 'مثال: الطرف السالب (-) للمبة أو الحساس ← منفذ GND',
    color: '#94a3b8',
  },
};

export function LearningJourney({
  onSpeak,
  onFinishJourney,
}: LearningJourneyProps) {
  const [station, setStation] = useState<StationId>(0);

  // Station 0 state: selected Arduino anatomy zone
  const [activeZoneId, setActiveZoneId] = useState<string>('mcu');

  // Station 1 state: Pin wiring tab (Digital / 5V / GND)
  const [pinTab, setPinTab] = useState<PinGuideTab>('digital');

  // Station 2 state: interactive LED + Resistor simulator
  const [ledPowerOn, setLedPowerOn] = useState<boolean>(true);
  const [useResistor, setUseResistor] = useState<boolean>(true);

  // Station 3 state: interactive Ultrasonic radar simulator
  const [demoDistance, setDemoDistance] = useState<number>(36);

  // Station 4 state: interactive Buzzer tone tester
  const [activeTone, setActiveTone] = useState<'none' | 'slow' | 'med' | 'fast'>(
    'none'
  );

  useEffect(() => {
    if (activeTone === 'none') return;
    const config =
      activeTone === 'slow'
        ? { freq: 1100, ms: 650 }
        : activeTone === 'med'
        ? { freq: 1550, ms: 350 }
        : { freq: 2100, ms: 180 };

    soundEngine.playBuzzerPulse(config.freq, 90);
    const id = window.setInterval(() => {
      soundEngine.playBuzzerPulse(config.freq, 90);
    }, config.ms);

    return () => window.clearInterval(id);
  }, [activeTone]);

  const currentStation = STATIONS[station];
  const activeZone =
    ARDUINO_ZONES.find((z) => z.id === activeZoneId) || ARDUINO_ZONES[0];
  const activePinGuide = PIN_GUIDE_DETAILS[pinTab];

  const handleSelectStation = (next: StationId) => {
    setActiveTone('none');
    soundEngine.playCardHover();
    setStation(next);
  };

  const echoTimeMs = ((demoDistance * 2) / 34.3).toFixed(2);

  return (
    <div className="space-y-5">
      {/* Stepper Header — Tablet-friendly large touch tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {STATIONS.map((s) => {
          const Icon = s.icon;
          const isActive = station === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelectStation(s.id)}
              className={`flex items-center gap-3 p-3.5 rounded-2xl border text-right transition-all cursor-pointer min-h-[60px] ${
                isActive
                  ? 'bg-sky-500/15 border-sky-400 text-white shadow-[0_0_24px_rgba(14,165,233,0.18)]'
                  : 'bg-[#111B30] border-slate-700/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isActive
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-slate-800 text-sky-300'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-slate-400 tabular-nums">
                  المحطة 0{s.id + 1}
                </div>
                <div className="font-display font-bold text-sm truncate">
                  {s.title}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Interactive Stage + Explanation Split */}
      <div className="rounded-3xl bg-[#10192E] border border-slate-700/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 mb-5">
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
              {currentStation.title}
            </h2>
            <p className="text-sm text-sky-300">{currentStation.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => onSpeak(currentStation.voiceSummary)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 border border-sky-400/35 text-sm font-semibold transition-colors cursor-pointer min-h-[44px]"
          >
            <Volume2 className="w-4 h-4" />
            <span>استمع للملخص</span>
          </button>
        </div>

        {/* STATION 0: Arduino Anatomy & Uses */}
        {station === 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 rounded-2xl workbench-grid border border-slate-700/70 p-4 flex flex-col items-center">
              <p className="text-xs text-slate-300 mb-3">
                المس أي جزء على لوحة الأردوينو لاكتشاف وظيفته:
              </p>
              <svg
                viewBox="0 0 320 238"
                className="w-full max-w-[440px] select-none touch-manipulation"
              >
                {/* Board */}
                <rect
                  x={20}
                  y={6}
                  width={284}
                  height={224}
                  rx={12}
                  fill="#0b6b76"
                  stroke="#14b8a6"
                  strokeOpacity={0.5}
                  strokeWidth={2}
                />
                {/* USB */}
                <rect
                  x={2}
                  y={38}
                  width={50}
                  height={44}
                  rx={4}
                  fill="#cbd5e1"
                  stroke="#64748b"
                  strokeWidth={1.5}
                />
                {/* Barrel Jack */}
                <rect
                  x={4}
                  y={156}
                  width={46}
                  height={38}
                  rx={4}
                  fill="#1e293b"
                />
                {/* Digital Header */}
                <rect x={74} y={12} width={208} height={18} rx={3} fill="#0f172a" />
                <text
                  x={178}
                  y={42}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize={9}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  D13 D12 D11 D10 D9 D8 D7 D6 D5 D4 D3 D2
                </text>
                {/* Power Header */}
                <rect x={110} y={208} width={172} height={18} rx={3} fill="#0f172a" />
                <text
                  x={196}
                  y={200}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize={9}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  5V   GND   GND     A0  A1  A2  A3  A4  A5
                </text>
                {/* MCU Chip */}
                <rect
                  x={116}
                  y={118}
                  width={138}
                  height={36}
                  rx={4}
                  fill="#111827"
                  stroke="#475569"
                  strokeWidth={1.5}
                />
                <text
                  x={185}
                  y={140}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize={10}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  ATMEGA328P
                </text>
                <text
                  x={178}
                  y={84}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={15}
                  fontWeight={700}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  ARDUINO UNO
                </text>
                <circle cx={268} cy={76} r={5} fill="#22c55e" />

                {/* Interactive Touch Hotspots */}
                {ARDUINO_ZONES.map((z) => {
                  const selected = activeZoneId === z.id;
                  return (
                    <g
                      key={z.id}
                      onClick={() => {
                        soundEngine.playCardHover();
                        setActiveZoneId(z.id);
                      }}
                      className="cursor-pointer"
                    >
                      <rect
                        x={z.x}
                        y={z.y}
                        width={z.w}
                        height={z.h}
                        rx={8}
                        fill={selected ? 'rgba(56, 189, 248, 0.22)' : 'transparent'}
                        stroke={selected ? '#38bdf8' : '#fbbf24'}
                        strokeWidth={selected ? 2.5 : 1.5}
                        strokeDasharray={selected ? undefined : '5 4'}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-slate-900/90 border border-sky-400/35 p-4 space-y-2">
                <div className="text-xs text-sky-300 font-semibold">
                  الجزء المحدد
                </div>
                <h3 className="font-display font-bold text-lg text-white">
                  {activeZone.title}
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {activeZone.summary}
                </p>
              </div>

              <div className="space-y-2.5">
                <h4 className="font-display font-bold text-sm text-slate-300">
                  أين نستخدم الأردوينو في حياتنا؟
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2.5 text-sm">
                  <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3">
                    <span className="font-bold text-white block">
                      المنازل الذكية
                    </span>
                    <span className="text-xs text-slate-300">
                      إضاءة تلقائية عند الدخول وإنذار الأمان.
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3">
                    <span className="font-bold text-white block">
                      السيارات ومساعد الركن
                    </span>
                    <span className="text-xs text-slate-300">
                      قياس المسافة الخلفية وتنبيه السائق بالصوت والضوء.
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900/70 border border-slate-700/60 p-3">
                    <span className="font-bold text-white block">
                      الروبوتات والتعليم
                    </span>
                    <span className="text-xs text-slate-300">
                      بناء روبوتات تتجنب العوائق وتتفاعل مع البيئة.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STATION 1: Pin Wiring Explorer (Digital / 5V / GND) */}
        {station === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 rounded-2xl workbench-grid border border-slate-700/70 p-4 space-y-4">
              {/* Pin Selector Touch Buttons */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCardHover();
                    setPinTab('digital');
                  }}
                  className={`px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm border transition-colors cursor-pointer min-h-[48px] ${
                    pinTab === 'digital'
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}
                >
                  مداخل الديجيتال
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCardHover();
                    setPinTab('5v');
                  }}
                  className={`px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm border transition-colors cursor-pointer min-h-[48px] ${
                    pinTab === '5v'
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}
                >
                  مدخل 5V
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCardHover();
                    setPinTab('gnd');
                  }}
                  className={`px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm border transition-colors cursor-pointer min-h-[48px] ${
                    pinTab === 'gnd'
                      ? 'bg-slate-200 text-slate-950 border-white'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}
                >
                  مدخل GND
                </button>
              </div>

              {/* Live Animated Wiring Diagram */}
              <svg viewBox="0 0 540 245" className="w-full">
                {/* Arduino Left Block */}
                <rect
                  x={18}
                  y={24}
                  width={175}
                  height={196}
                  rx={12}
                  fill="#0b6b76"
                  stroke="#14b8a6"
                  strokeWidth={1.5}
                />
                <text
                  x={105}
                  y={52}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={13}
                  fontWeight={700}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  ARDUINO UNO
                </text>

                {/* Pin D3 */}
                <rect
                  x={136}
                  y={74}
                  width={54}
                  height={26}
                  rx={6}
                  fill={pinTab === 'digital' ? '#38bdf8' : '#0f172a'}
                />
                <text
                  x={163}
                  y={91}
                  textAnchor="middle"
                  fill={pinTab === 'digital' ? '#020617' : '#e2e8f0'}
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  D3
                </text>

                {/* Pin 5V */}
                <rect
                  x={136}
                  y={120}
                  width={54}
                  height={26}
                  rx={6}
                  fill={pinTab === '5v' ? '#ef4444' : '#0f172a'}
                />
                <text
                  x={163}
                  y={137}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  5V
                </text>

                {/* Pin GND */}
                <rect
                  x={136}
                  y={166}
                  width={54}
                  height={26}
                  rx={6}
                  fill={pinTab === 'gnd' ? '#e2e8f0' : '#0f172a'}
                />
                <text
                  x={163}
                  y={183}
                  textAnchor="middle"
                  fill={pinTab === 'gnd' ? '#020617' : '#e2e8f0'}
                  fontSize={11}
                  fontWeight={700}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  GND
                </text>

                {/* Right side Component depending on selected pin tab */}
                {pinTab === '5v' ? (
                  <g>
                    {/* Ultrasonic Sensor VCC + GND */}
                    <rect
                      x={330}
                      y={60}
                      width={175}
                      height={130}
                      rx={12}
                      fill="#1d4ed8"
                      stroke="#60a5fa"
                      strokeWidth={1.5}
                    />
                    <text
                      x={418}
                      y={90}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={13}
                      fontWeight={700}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      HC-SR04
                    </text>
                    <rect x={338} y={120} width={52} height={24} rx={5} fill="#0f172a" />
                    <text x={364} y={136} textAnchor="middle" fill="#fca5a5" fontSize={10} fontFamily="IBM Plex Mono, monospace">VCC</text>
                    <rect x={338} y={154} width={52} height={24} rx={5} fill="#0f172a" />
                    <text x={364} y={170} textAnchor="middle" fill="#cbd5e1" fontSize={10} fontFamily="IBM Plex Mono, monospace">GND</text>

                    {/* Animated 5V Wire */}
                    <path
                      d="M 190 133 C 260 133, 270 132, 338 132"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth={4.5}
                      strokeDasharray="8 5"
                      className="animate-wire-dash"
                    />
                    {/* Return GND Wire */}
                    <path
                      d="M 338 166 C 270 166, 260 179, 190 179"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth={3.5}
                    />
                    <text x={264} y={120} textAnchor="middle" fill="#fca5a5" fontSize={11} fontWeight={700}>
                      تغذية 5 فولت ثابتة
                    </text>
                  </g>
                ) : (
                  <g>
                    {/* Resistor + LED + Return GND */}
                    <rect x={246} y={76} width={58} height={22} rx={6} fill="#e6ccb2" stroke="#b08968" />
                    <text x={275} y={66} textAnchor="middle" fill="#fcd34d" fontSize={10} fontFamily="IBM Plex Mono, monospace">220Ω</text>

                    {/* D3 Wire */}
                    <path
                      d="M 190 87 L 246 87"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={pinTab === 'digital' ? 4.5 : 3}
                      strokeDasharray={pinTab === 'digital' ? '8 5' : undefined}
                      className={pinTab === 'digital' ? 'animate-wire-dash' : undefined}
                    />
                    <path
                      d="M 304 87 L 368 87 L 368 112"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={pinTab === 'digital' ? 4.5 : 3}
                      strokeDasharray={pinTab === 'digital' ? '8 5' : undefined}
                      className={pinTab === 'digital' ? 'animate-wire-dash' : undefined}
                    />

                    {/* LED */}
                    <circle cx={386} cy={128} r={34} fill="#ef4444" opacity={0.28} />
                    <rect x={352} y={108} width={68} height={46} rx={10} fill="#1e293b" stroke="#ef4444" strokeWidth={1.5} />
                    <text x={386} y={135} textAnchor="middle" fill="#ffffff" fontSize={12} fontWeight={700}>LED</text>
                    <text x={368} y={102} textAnchor="middle" fill="#fca5a5" fontSize={12} fontWeight={700}>+</text>
                    <text x={402} y={170} textAnchor="middle" fill="#cbd5e1" fontSize={12} fontWeight={700}>-</text>

                    {/* GND Return Wire */}
                    <path
                      d="M 402 154 L 402 179 L 190 179"
                      fill="none"
                      stroke={pinTab === 'gnd' ? '#e2e8f0' : '#94a3b8'}
                      strokeWidth={pinTab === 'gnd' ? 4.5 : 3.5}
                      strokeDasharray={pinTab === 'gnd' ? '8 5' : undefined}
                      className={pinTab === 'gnd' ? 'animate-wire-dash' : undefined}
                    />
                    <text
                      x={296}
                      y={198}
                      textAnchor="middle"
                      fill={pinTab === 'gnd' ? '#ffffff' : '#94a3b8'}
                      fontSize={11}
                      fontWeight={700}
                    >
                      {pinTab === 'gnd'
                        ? 'مسار العودة للأرضي لإغلاق الدائرة'
                        : 'إشارة تحكم (HIGH / LOW)'}
                    </text>
                  </g>
                )}
              </svg>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-lg text-white">
                    {activePinGuide.title}
                  </h3>
                  <span
                    className="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-800"
                    style={{ color: activePinGuide.color }}
                  >
                    {activePinGuide.badge}
                  </span>
                </div>

                <div>
                  <div className="text-xs font-bold text-sky-300 mb-1">
                    {activePinGuide.whyTitle}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activePinGuide.whyText}
                  </p>
                </div>

                <div className="border-t border-slate-800 pt-2.5">
                  <div className="text-xs font-bold text-amber-300 mb-1">
                    {activePinGuide.howTitle}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activePinGuide.howText}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 text-xs font-mono-tech text-emerald-300">
                  {activePinGuide.example}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STATION 2: Lighting & 220Ω Resistor Protection Simulator */}
        {station === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 rounded-2xl workbench-grid border border-slate-700/70 p-4 flex flex-col items-center">
              <svg viewBox="0 0 500 220" className="w-full max-w-[520px]">
                {/* Source 5V */}
                <rect
                  x={24}
                  y={66}
                  width={92}
                  height={88}
                  rx={12}
                  fill="#0f172a"
                  stroke="#38bdf8"
                  strokeWidth={1.5}
                />
                <text
                  x={70}
                  y={104}
                  textAnchor="middle"
                  fill="#38bdf8"
                  fontSize={13}
                  fontWeight={700}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  D3 (5V)
                </text>
                <text
                  x={70}
                  y={124}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={10}
                >
                  {ledPowerOn ? 'HIGH · شغّال' : 'LOW · متوقف'}
                </text>

                {/* Top wire to resistor / bypass */}
                <path
                  d="M 116 90 L 180 90"
                  fill="none"
                  stroke={ledPowerOn ? '#ef4444' : '#475569'}
                  strokeWidth={4}
                  strokeDasharray={ledPowerOn ? '8 6' : undefined}
                  className={ledPowerOn ? 'animate-wire-dash' : undefined}
                />

                {/* Resistor vs Direct Wire */}
                {useResistor ? (
                  <g>
                    <line
                      x1={180}
                      y1={90}
                      x2={290}
                      y2={90}
                      stroke="#cbd5e1"
                      strokeWidth={4}
                    />
                    <rect
                      x={198}
                      y={76}
                      width={74}
                      height={28}
                      rx={8}
                      fill="#e6ccb2"
                      stroke="#b08968"
                      strokeWidth={1.5}
                    />
                    <rect x={210} y={77} width={6} height={26} fill="#dc2626" />
                    <rect x={222} y={77} width={6} height={26} fill="#dc2626" />
                    <rect x={234} y={77} width={6} height={26} fill="#78350f" />
                    <rect x={252} y={77} width={5} height={26} fill="#eab308" />
                    <text
                      x={235}
                      y={65}
                      textAnchor="middle"
                      fill="#34d399"
                      fontSize={12}
                      fontWeight={700}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      220Ω (حماية)
                    </text>
                  </g>
                ) : (
                  <g>
                    <line
                      x1={180}
                      y1={90}
                      x2={290}
                      y2={90}
                      stroke={ledPowerOn ? '#f97316' : '#64748b'}
                      strokeWidth={5}
                      strokeDasharray={ledPowerOn ? '6 4' : undefined}
                      className={ledPowerOn ? 'animate-wire-dash' : undefined}
                    />
                    <text
                      x={235}
                      y={72}
                      textAnchor="middle"
                      fill="#fb7185"
                      fontSize={12}
                      fontWeight={700}
                    >
                      تيار عالٍ بدون مقاومة!
                    </text>
                  </g>
                )}

                {/* Wire to LED Anode (+) */}
                <path
                  d="M 290 90 L 348 90 L 348 110"
                  fill="none"
                  stroke={ledPowerOn ? '#ef4444' : '#475569'}
                  strokeWidth={4}
                />

                {/* LED visual */}
                <g transform="translate(324, 34)">
                  {ledPowerOn && useResistor && (
                    <circle cx={40} cy={38} r={38} fill="#ef4444" opacity={0.35} />
                  )}
                  {ledPowerOn && !useResistor && (
                    <circle cx={40} cy={38} r={44} fill="#fb923c" opacity={0.55} />
                  )}
                  <path
                    d="M 22 60 L 22 36 A 18 18 0 0 1 58 36 L 58 60 Z"
                    fill={
                      !ledPowerOn
                        ? '#7f1d1d'
                        : useResistor
                        ? '#ef4444'
                        : '#f97316'
                    }
                    stroke="#ffffff"
                    strokeOpacity={0.7}
                    strokeWidth={1.5}
                  />
                  <text
                    x={24}
                    y={82}
                    textAnchor="middle"
                    fill="#fca5a5"
                    fontSize={13}
                    fontWeight={700}
                  >
                    +
                  </text>
                  <text
                    x={56}
                    y={82}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize={13}
                    fontWeight={700}
                  >
                    -
                  </text>
                </g>

                {/* Return path to GND */}
                <path
                  d="M 380 110 L 380 175 L 70 175 L 70 154"
                  fill="none"
                  stroke="#64748b"
                  strokeWidth={4}
                />
                <text
                  x={235}
                  y={196}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize={11}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  GND (الأرضي السالب)
                </text>
              </svg>

              {/* Interactive Touch Toggles */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 w-full">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playWireSnap();
                    setLedPowerOn((v) => !v);
                  }}
                  className={`px-5 py-3 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer min-h-[48px] ${
                    ledPowerOn
                      ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      : 'bg-slate-800 text-slate-200 border border-slate-600'
                  }`}
                >
                  {ledPowerOn ? 'إيقاف التيار (LOW)' : 'تشغيل التيار (HIGH)'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCardHover();
                    setUseResistor((v) => !v);
                  }}
                  className={`px-5 py-3 rounded-xl font-display font-bold text-sm transition-colors cursor-pointer min-h-[48px] ${
                    useResistor
                      ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                      : 'bg-rose-500/20 text-rose-200 border border-rose-400/50'
                  }`}
                >
                  {useResistor ? 'تجربة بدون مقاومة' : 'إرجاع مقاومة 220Ω'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div
                className={`rounded-2xl p-4 border ${
                  !ledPowerOn
                    ? 'bg-slate-900/90 border-slate-700'
                    : useResistor
                    ? 'bg-emerald-950/40 border-emerald-500/45'
                    : 'bg-rose-950/45 border-rose-500/45'
                }`}
              >
                <div className="flex items-center gap-2 font-display font-bold text-base mb-1.5">
                  {useResistor ? (
                    <>
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      <span className="text-emerald-200">
                        دائرة آمنة ومحمية
                      </span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-5 h-5 text-rose-400" />
                      <span className="text-rose-200">
                        خطر تلف المصباح!
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {useResistor
                    ? 'مقاومة 220 أوم تخفّض شدة التيار الكهربائي القادم من الأردوينو ليضيء LED بأمان دون احتراق.'
                    : 'توصيل LED مباشرة بجهد 5V دون مقاومة يمرّر تيارًا كبيرًا جدًا قد يتلف المصباح فورًا.'}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-900/75 border border-slate-700/70 p-4 space-y-2 text-sm text-slate-200">
                <div className="font-display font-bold text-white">
                  قاعدة القطبين في LED:
                </div>
                <p>
                  <strong className="text-rose-300">الطرف الموجب (+):</strong>{' '}
                  يتصل بالمنفذ الرقمي عبر المقاومة.
                </p>
                <p>
                  <strong className="text-sky-300">الطرف السالب (-):</strong>{' '}
                  يتصل مباشرة بمنفذ الأرضي <span className="font-mono-tech">GND</span>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STATION 3: Interactive Ultrasonic Sensor Simulator */}
        {station === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 rounded-2xl workbench-grid border border-slate-700/70 p-4 space-y-4">
              <svg viewBox="0 0 540 190" className="w-full">
                {/* Sensor on Left */}
                <g transform="translate(22, 48)">
                  <rect
                    x={0}
                    y={0}
                    width={58}
                    height={94}
                    rx={8}
                    fill="#1d4ed8"
                    stroke="#60a5fa"
                    strokeWidth={1.5}
                  />
                  <circle cx={29} cy={26} r={16} fill="#cbd5e1" />
                  <circle cx={29} cy={26} r={10} fill="#1e293b" />
                  <circle cx={29} cy={68} r={16} fill="#cbd5e1" />
                  <circle cx={29} cy={68} r={10} fill="#1e293b" />
                  <text
                    x={29}
                    y={112}
                    textAnchor="middle"
                    fill="#93c5fd"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    HC-SR04
                  </text>
                </g>

                {/* Animated Sound Waves */}
                {(() => {
                  const objX = 120 + ((demoDistance - 5) / 95) * 330;
                  const midX = (84 + objX) / 2;
                  return (
                    <g>
                      <line
                        x1={84}
                        y1={74}
                        x2={objX - 4}
                        y2={74}
                        stroke="#38bdf8"
                        strokeWidth={2.5}
                        strokeDasharray="7 5"
                        className="animate-wire-dash"
                      />
                      <line
                        x1={objX - 4}
                        y1={116}
                        x2={84}
                        y2={116}
                        stroke="#fbbf24"
                        strokeWidth={2.5}
                        strokeDasharray="7 5"
                        className="animate-wire-dash"
                      />
                      <text
                        x={midX}
                        y={64}
                        textAnchor="middle"
                        fill="#7dd3fc"
                        fontSize={10}
                      >
                        موجة مرسلة (TRIG)
                      </text>
                      <text
                        x={midX}
                        y={135}
                        textAnchor="middle"
                        fill="#fcd34d"
                        fontSize={10}
                      >
                        صدى مرتد (ECHO)
                      </text>

                      {/* Virtual Target Object */}
                      <rect
                        x={objX}
                        y={48}
                        width={46}
                        height={94}
                        rx={10}
                        fill={demoDistance < 20 ? '#ef4444' : '#334155'}
                        stroke={demoDistance < 20 ? '#fca5a5' : '#94a3b8'}
                        strokeWidth={2}
                      />
                      <text
                        x={objX + 23}
                        y={99}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize={11}
                        fontWeight={700}
                      >
                        جسم
                      </text>
                    </g>
                  );
                })()}
              </svg>

              {/* Tablet Slider */}
              <div className="bg-slate-900/90 border border-slate-700/70 rounded-2xl p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-300 font-medium">
                    اسحب لتحريك الجسم أمام الحساس:
                  </span>
                  <span className="font-mono-tech font-bold text-sky-300 text-base tabular-nums">
                    {demoDistance} سم
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={demoDistance}
                  onChange={(e) => setDemoDistance(Number(e.target.value))}
                  aria-label="مسافة الجسم التجريبي"
                  className="w-full h-3 accent-sky-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-900/90 border border-slate-700/70 p-4">
                  <div className="text-xs text-slate-400">المسافة المقاسة</div>
                  <div className="font-mono-tech font-bold text-2xl text-white mt-1 tabular-nums">
                    {demoDistance} سم
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-900/90 border border-slate-700/70 p-4">
                  <div className="text-xs text-slate-400">زمن الصدى</div>
                  <div className="font-mono-tech font-bold text-2xl text-amber-300 mt-1 tabular-nums">
                    {echoTimeMs} ms
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900/75 border border-slate-700/70 p-4 space-y-2 text-sm text-slate-200">
                <div className="font-display font-bold text-white">
                  أطراف الحساس الأربعة:
                </div>
                <p>
                  <span className="font-mono-tech text-rose-300">VCC</span> → 5V
                  <span className="mx-2 text-slate-600">|</span>
                  <span className="font-mono-tech text-slate-300">GND</span> → GND
                </p>
                <p>
                  <span className="font-mono-tech text-sky-300">TRIG</span> →
                  يرسل الموجة (D9)
                </p>
                <p>
                  <span className="font-mono-tech text-amber-300">ECHO</span> →
                  يستقبل الصدى (D10)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STATION 4: Interactive Buzzer Sound & Alarm Tester */}
        {station === 4 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 rounded-2xl workbench-grid border border-slate-700/70 p-6 flex flex-col items-center gap-5">
              {/* Visual Buzzer */}
              <div className="relative flex items-center justify-center w-40 h-40">
                {activeTone !== 'none' && (
                  <>
                    <span className="absolute inset-0 rounded-full border-2 border-amber-400/50 animate-ping" />
                    <span className="absolute inset-4 rounded-full border border-sky-400/60" />
                  </>
                )}
                <div className="w-28 h-28 rounded-full bg-slate-900 border-4 border-slate-700 flex flex-col items-center justify-center shadow-xl">
                  <div className="w-7 h-7 rounded-full bg-slate-950 border border-slate-600 mb-1" />
                  <span className="font-mono-tech text-xs text-slate-300">
                    BUZZER
                  </span>
                </div>
              </div>

              {/* Tactile Tablet Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() => setActiveTone('slow')}
                  className={`px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm border transition-colors cursor-pointer min-h-[48px] ${
                    activeTone === 'slow'
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}
                >
                  تنبيه بطيء
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTone('med')}
                  className={`px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm border transition-colors cursor-pointer min-h-[48px] ${
                    activeTone === 'med'
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}
                >
                  تحذير متوسط
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTone('fast')}
                  className={`px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm border transition-colors cursor-pointer min-h-[48px] ${
                    activeTone === 'fast'
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-slate-900 text-slate-200 border-slate-700'
                  }`}
                >
                  إنذار سريع
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTone('none')}
                  className="px-3 py-3 rounded-xl font-display font-bold text-xs sm:text-sm bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 cursor-pointer min-h-[48px]"
                >
                  إيقاف الصوت
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl bg-slate-900/75 border border-slate-700/70 p-4 space-y-2.5 text-sm text-slate-200">
                <h3 className="font-display font-bold text-lg text-white">
                  كيف يعمل جرس Buzzer؟
                </h3>
                <p className="leading-relaxed">
                  عندما يرسل الأردوينو نبضات كهربائية متكررة إلى المنفذ{' '}
                  <span className="font-mono-tech text-sky-300">D6</span>، يهتز
                  الغشاء الداخلي للجرس ويُصدر نغمة واضحة.
                </p>
                <p className="text-xs text-slate-400">
                  كلما زادت سرعة النبضات، شعر السائق أو المهندس بقرب الخطر كما
                  في نظام ركن السيارات الذكي.
                </p>
              </div>

              <div className="rounded-2xl bg-sky-500/10 border border-sky-400/35 p-4 text-sm text-sky-100 flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-sky-300 shrink-0" />
                <span>
                  أصبحت الآن جاهزًا لاكتشاف المشاريع المخفية وبناء الدوائر
                  بنفسك!
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Station Navigation */}
        <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={station === 0}
            onClick={() => handleSelectStation((station - 1) as StationId)}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-semibold text-sm min-h-[48px] ${
              station === 0
                ? 'bg-slate-900 text-slate-600 border border-slate-800 cursor-not-allowed'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 cursor-pointer'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>السابق</span>
          </button>

          {station < 4 ? (
            <button
              type="button"
              onClick={() => handleSelectStation((station + 1) as StationId)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[48px]"
            >
              <span>المحطة التالية</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveTone('none');
                onFinishJourney();
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[48px]"
            >
              <span>ابدأ التحديات الغامضة</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
