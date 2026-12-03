import type { ChallengeDefinition } from '../types';

export const CHALLENGES: ChallengeDefinition[] = [
  {
    id: 1,
    kind: 'circuit',
    title: 'تحدي الضوء الذكي',
    projectName: 'دائرة LED باستخدام Arduino Uno',
    level: 'مبتدئ جدًا',
    timeLimitSeconds: 120,
    missionText:
      'يا مهندس، مهمتك الأولى هي تشغيل ضوء LED باستخدام الأردوينو. أمامك جميع القطع اللازمة، لكن الدائرة غير متصلة. هل تستطيع توصيلها وتشغيل الضوء؟',
    mentorIntroVoice:
      'تحدي الضوء الذكي: شبّك اللمبة الحمراء مع المقاومة على D3، والسالب على الأرضي GND.',
    victoryPraise:
      'بارك الله فيك يا مبدع! تعلّمت اليوم كيف تتحكم بالضوء وتحمي الدائرة بالمقاومة — هذي أول خطوة واثقة في عالم الهندسة والابتكار.',
    components: [
      { instanceId: 'uno-1', kind: 'arduino_uno', label: 'Arduino Uno' },
      { instanceId: 'led-red-1', kind: 'led_red', label: 'LED أحمر' },
      { instanceId: 'res-1', kind: 'resistor_220', label: 'مقاومة 220Ω' },
    ],
    componentSummaryAr: ['Arduino Uno', 'LED أحمر', 'مقاومة 220 أوم', 'أسلاك توصيل'],
    requiredPinIds: ['D3', 'GND_1', 'GND_2', 'GND_TOP'],
    hint1:
      'التيار يطلع من D3، يمر بالمقاومة عشان يحمي اللمبة، يدخل للموجب ويرجع من السالب للأرضي GND.',
    badgeTitle: 'مهندس الشرارة الأولى',
    badgeSubtitle: 'إتمام تحدي الضوء الذكي بنجاح',
    hasUltrasonic: false,
    arduinoCode: `const int LED_PIN = 3;

void setup() {
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  digitalWrite(LED_PIN, HIGH);
  delay(800);
  digitalWrite(LED_PIN, LOW);
  delay(800);
}`,
  },
  {
    id: 2,
    kind: 'circuit',
    title: 'تحدي المسافة الغامضة',
    projectName: 'حساس المسافة Ultrasonic HC-SR04 مع LED',
    level: 'مبتدئ',
    timeLimitSeconds: 180,
    missionText:
      'هناك جسم يقترب من الحساس، لكن الضوء لا يعمل! اكتشف كيف يمكنك جعل LED يضيء عندما يقترب الجسم من الحساس.',
    mentorIntroVoice:
      'تحدي المسافة: شبّك الحساس على 5V وGND، وTRIG على D9، وECHO على D10، واللمبة على D3.',
    victoryPraise:
      'إنجاز رائع يا مهندس المستقبل! قدرت توصل الحساس وتخلي الدائرة تستجيب للمسافة، الفضول والتجربة هم سر كل مخترع ناجح.',
    components: [
      { instanceId: 'uno-1', kind: 'arduino_uno', label: 'Arduino Uno' },
      {
        instanceId: 'hcsr04-1',
        kind: 'ultrasonic_hcsr04',
        label: 'حساس HC-SR04',
      },
      { instanceId: 'led-red-1', kind: 'led_red', label: 'LED أحمر' },
      { instanceId: 'res-1', kind: 'resistor_220', label: 'مقاومة 220Ω' },
    ],
    componentSummaryAr: [
      'Arduino Uno',
      'حساس HC-SR04',
      'LED أحمر',
      'مقاومة 220 أوم',
      'أسلاك توصيل',
    ],
    requiredPinIds: ['D3', 'D9', 'D10', '5V', 'GND_1', 'GND_2', 'GND_TOP'],
    hint1:
      'أول شي عط الحساس كهرباء 5V وGND، وبعدين شبّك TRIG مع D9 وECHO مع D10، واللمبة على D3.',
    badgeTitle: 'مستكشف الموجات الصوتية',
    badgeSubtitle: 'إتمام تحدي المسافة الغامضة',
    hasUltrasonic: true,
    triggerDistanceLabel: 'يضيء المصباح عندما تقل المسافة عن 20 سم',
    arduinoCode: `const int TRIG_PIN = 9;
const int ECHO_PIN = 10;
const int LED_PIN  = 3;

void setup() {
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
}

void loop() {
  long dist = readDistanceCm();
  digitalWrite(LED_PIN, dist < 20 ? HIGH : LOW);
}`,
  },
  {
    id: 3,
    kind: 'circuit',
    title: 'تحدي الإنذار الذكي',
    projectName: 'نظام إنذار باستخدام حساس المسافة وجرس Buzzer',
    level: 'مبتدئ متقدم',
    timeLimitSeconds: 240,
    missionText:
      'أنت مهندس أمن إلكتروني! صمّم نظام إنذار يكتشف اقتراب جسم من منطقة محمية، ويصدر صوتًا مع إضاءة تحذيرية.',
    mentorIntroVoice:
      'تحدي الإنذار: شبّك الحساس على D9 وD10، واللمبة على D3، والجرس على D6 والأرضي.',
    victoryPraise:
      'ممتاز يا بطل الأمن الذكي! ربطت بين الإضاءة والصوت لبناء نظام حماية حقيقي، إصرارك وتفكيرك المنطقي وصّلوك للحل.',
    components: [
      { instanceId: 'uno-1', kind: 'arduino_uno', label: 'Arduino Uno' },
      {
        instanceId: 'hcsr04-1',
        kind: 'ultrasonic_hcsr04',
        label: 'حساس HC-SR04',
      },
      { instanceId: 'buzzer-1', kind: 'buzzer', label: 'جرس Buzzer' },
      { instanceId: 'led-red-1', kind: 'led_red', label: 'LED أحمر' },
      { instanceId: 'res-1', kind: 'resistor_220', label: 'مقاومة 220Ω' },
    ],
    componentSummaryAr: [
      'Arduino Uno',
      'حساس HC-SR04',
      'جرس Buzzer',
      'LED أحمر',
      'مقاومة 220 أوم',
    ],
    requiredPinIds: ['D3', 'D6', 'D9', 'D10', '5V', 'GND_1', 'GND_2', 'GND_TOP'],
    hint1:
      'شبّك اللمبة مع المقاومة على D3، والجرس على D6، والحساس على 5V وGND وD9 وD10.',
    badgeTitle: 'حارس الأمن الإلكتروني',
    badgeSubtitle: 'بناء نظام الإنذار الذكي',
    hasUltrasonic: true,
    triggerDistanceLabel: 'يعمل الإنذار والمصباح عندما تقل المسافة عن 15 سم',
    arduinoCode: `const int TRIG = 9, ECHO = 10;
const int LED_PIN = 3, BUZZER_PIN = 6;

void loop() {
  long dist = readDistanceCm();
  if (dist < 15) {
    digitalWrite(LED_PIN, HIGH);
    tone(BUZZER_PIN, 1850);
  } else {
    digitalWrite(LED_PIN, LOW);
    noTone(BUZZER_PIN);
  }
}`,
  },
  {
    id: 4,
    kind: 'circuit',
    title: 'تحدي الموقف الذكي',
    projectName: 'نظام مساعد لركن السيارة باستخدام حساس المسافة',
    level: 'متوسط',
    timeLimitSeconds: 330,
    missionText:
      'أمامك موقف سيارة ذكي! ابنِ نظامًا يساعد السائق على معرفة المسافة المتبقية أثناء الركن. كلما اقترب الجسم، تغيرت الإضاءة وازدادت سرعة التنبيه.',
    mentorIntroVoice:
      'تحدي الموقف الذكي: الأخضر على D3، الأصفر على D4، الأحمر على D5 بمقاومات، والجرس على D6.',
    victoryPraise:
      'فخورين فيك يا مهندس الأنظمة الذكية! أتقنت مشروعًا متكاملًا يخدم سلامة الناس في حياتهم اليومية، مثابرتك صنعت هذا النجاح.',
    components: [
      { instanceId: 'uno-1', kind: 'arduino_uno', label: 'Arduino Uno' },
      {
        instanceId: 'hcsr04-1',
        kind: 'ultrasonic_hcsr04',
        label: 'حساس HC-SR04',
      },
      { instanceId: 'led-green-1', kind: 'led_green', label: 'LED أخضر' },
      { instanceId: 'led-yellow-1', kind: 'led_yellow', label: 'LED أصفر' },
      { instanceId: 'led-red-1', kind: 'led_red', label: 'LED أحمر' },
      { instanceId: 'res-1', kind: 'resistor_220', label: 'مقاومة 1 (220Ω)' },
      { instanceId: 'res-2', kind: 'resistor_220', label: 'مقاومة 2 (220Ω)' },
      { instanceId: 'res-3', kind: 'resistor_220', label: 'مقاومة 3 (220Ω)' },
      { instanceId: 'buzzer-1', kind: 'buzzer', label: 'جرس Buzzer' },
    ],
    componentSummaryAr: [
      'Arduino Uno',
      'حساس HC-SR04',
      '3 مصابيح LED (أخضر، أصفر، أحمر)',
      '3 مقاومات 220 أوم',
      'جرس Buzzer',
    ],
    requiredPinIds: ['D3', 'D4', 'D5', 'D6', 'D9', 'D10', '5V', 'GND_1', 'GND_2', 'GND_TOP'],
    hint1:
      'تأكد تحط مقاومة مستقلة لكل لمبة (الأخضر على D3، الأصفر على D4، الأحمر على D5)، والجرس على D6، والحساس على 5V وGND وD9 وD10.',
    badgeTitle: 'مهندس الأنظمة الذكية',
    badgeSubtitle: 'إتقان مشروع الموقف الذكي',
    hasUltrasonic: true,
    triggerDistanceLabel:
      'أكثر من 50 سم: أخضر · 25–50 سم: أصفر · أقل من 25 سم: أحمر · أقل من 10 سم: إنذار سريع',
    arduinoCode: `// D3: Green, D4: Yellow, D5: Red, D6: Buzzer
void loop() {
  long d = readDistanceCm();
  digitalWrite(3, d > 50);
  digitalWrite(4, d >= 25 && d <= 50);
  digitalWrite(5, d < 25);
  if (d < 10) rapidBeep(6);
  else if (d < 25) mediumBeep(6);
  else if (d <= 50) slowBeep(6);
}`,
  },
  {
    id: 5,
    kind: 'blocks',
    title: 'تحدي البرمجة بالبلوكات',
    projectName: 'ترتيب الأوامر البرمجية للأردوينو (Block Coding)',
    level: 'متوسط',
    timeLimitSeconds: 210,
    missionText:
      'بعد نجاحك في توصيل الأسلاك، حان وقت التفكير البرمجي! رتّب البلوكات البرمجية بالتسلسل المنطقي الصحيح لتشغيل المصابيح والحساسات في 3 مهام ذكية.',
    mentorIntroVoice:
      'تحدي البرمجة بالبلوكات: رتّب البلوكات بالترتيب الصح من البداية للتكرار والشروط، وجرّب تشغيل البرنامج.',
    victoryPraise:
      'إبداع حقيقي يا مبرمج المستقبل! أثبتّ أن البرمجة تفكير منطقي مرتب، وقدرت تجمع بين تركيب الدوائر وكتابة منطق الأردوينو بنجاح.',
    components: [],
    componentSummaryAr: [
      '3 مراحل برمجة بالبلوكات',
      'ترتيب أوامر setup و loop',
      'برمجة الحساس والشروط والمخرجات',
      'تشغيل ومراقبة المحاكاة البرمجية',
    ],
    requiredPinIds: [],
    hint1:
      'دايم نبدأ بالتهيئة أول، بعدين نفتح حلقة التكرار، ونقرأ الحساس قبل ما نسأل عن الشرط!',
    badgeTitle: 'مبرمج الأردوينو الذكي',
    badgeSubtitle: 'إتقان ترتيب البلوكات البرمجية',
    hasUltrasonic: false,
    arduinoCode: `void setup() {
  pinMode(3, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(9, OUTPUT);
  pinMode(10, INPUT);
}

void loop() {
  long d = readDistanceCm();
  if (d < 15) {
    digitalWrite(3, HIGH);
    tone(6, 1850);
  }
}`,
    blockMissions: [
      {
        id: 1,
        title: 'المهمة 1: وميض المصباح (LED Blink)',
        description:
          'رتّب البلوكات الخمسة ليبدأ الأردوينو بتعريف المنفذ D3، ثم يشغّل المصباح وينتظر ثانية ثم يطفئه داخل حلقة التكرار.',
        hint: 'أول خطوة دايم تعريف المنفذ D3 كمخرج، وبعدها حلقة التكرار، ثم تشغيل اللمبة، ثم الانتظار، وأخيرًا إطفاء اللمبة.',
        successNote: 'ترتيب برمجي مثالي! هكذا يفكر المعالج لتشغيل وإطفاء الضوء.',
        correctOrder: ['b1-setup', 'b1-loop', 'b1-on', 'b1-wait', 'b1-off'],
        blocks: [
          {
            id: 'b1-on',
            label: 'تشغيل المصباح على المنفذ D3 (HIGH)',
            codeLine: '  digitalWrite(3, HIGH);',
            category: 'output',
          },
          {
            id: 'b1-off',
            label: 'إطفاء المصباح على المنفذ D3 (LOW)',
            codeLine: '  digitalWrite(3, LOW);',
            category: 'output',
          },
          {
            id: 'b1-setup',
            label: 'عند البدء (setup): اجعل المنفذ D3 مخرجًا OUTPUT',
            codeLine: 'pinMode(3, OUTPUT);',
            category: 'setup',
          },
          {
            id: 'b1-wait',
            label: 'انتظر مدة 1 ثانية والضوء مضاء',
            codeLine: '  delay(1000);',
            category: 'logic',
          },
          {
            id: 'b1-loop',
            label: 'ابدأ حلقة التكرار المستمر (loop)',
            codeLine: 'void loop() {',
            category: 'loop',
          },
        ],
        mismatchAdvice: {
          'b1-setup': 'لازم نبدأ بتهيئة المنفذ D3 كمخرج OUTPUT في أول البرنامج.',
          'b1-loop': 'بعد تهيئة المنفذ D3، نفتح حلقة التكرار loop عشان يتكرر العمل.',
          'b1-on': 'داخل حلقة التكرار، نشغّل المصباح (HIGH) أول قبل ما ننتظر أو نطفيه.',
          'b1-wait': 'لازم ننتظر ثانية بعد تشغيل المصباح عشان نشوفه منوّر قبل الإطفاء.',
          'b1-off': 'إطفاء المصباح (LOW) يجي بعد الانتظار في نهاية الدورة.',
        },
      },
      {
        id: 2,
        title: 'المهمة 2: إنذار حساس المسافة',
        description:
          'رتّب البلوكات لتجهيز الحساس والجرس، ثم إرسال الموجة الصوتية، وقراءة المسافة، وإطلاق الإنذار عند الاقتراب أقل من 15 سم.',
        hint: 'جهّز المنافذ أول، ثم أرسل نبضة TRIG، ثم احسب المسافة من ECHO، بعدها تحقق من الشرط وشغّل الإنذار.',
        successNote: 'بطل! فهمت كيف يستقبل الأردوينو الإشارة من الحساس قبل اتخاذ القرار.',
        correctOrder: ['b2-setup', 'b2-trig', 'b2-echo', 'b2-if', 'b2-alarm'],
        blocks: [
          {
            id: 'b2-if',
            label: 'شرط: إذا كانت المسافة أقل من 15 سم',
            codeLine: '  if (distance < 15) {',
            category: 'logic',
          },
          {
            id: 'b2-echo',
            label: 'احسب المسافة بالسم من صدى ECHO (D10)',
            codeLine: '  long distance = readEchoCm(10);',
            category: 'sensor',
          },
          {
            id: 'b2-alarm',
            label: 'شغّل جرس الإنذار (D6) واللمبة الحمراء (D3)',
            codeLine: '    tone(6, 1850); digitalWrite(3, HIGH);',
            category: 'output',
          },
          {
            id: 'b2-setup',
            label: 'تهيئة منافذ الحساس (D9, D10) والجرس (D6)',
            codeLine: 'pinMode(9, OUTPUT); pinMode(10, INPUT); pinMode(6, OUTPUT);',
            category: 'setup',
          },
          {
            id: 'b2-trig',
            label: 'أرسل نبضة فوق صوتية من TRIG (D9)',
            codeLine: '  triggerUltrasonic(9);',
            category: 'sensor',
          },
        ],
        mismatchAdvice: {
          'b2-setup': 'أول خطوة لازم نهيّئ منافذ الحساس والجرس قبل ما نرسل أي إشارة.',
          'b2-trig': 'عشان نقيس المسافة، لازم نرسل نبضة TRIG أول قبل استقبال الصدى.',
          'b2-echo': 'بعد إرسال النبضة من TRIG، نقرأ الصدى من ECHO ونحسب المسافة.',
          'b2-if': 'الشرط (إذا المسافة < 15 سم) لازم يجي بعد قراءة المسافة.',
          'b2-alarm': 'تشغيل الإنذار يجي داخل الشرط بعد التأكد إن المسافة أقل من 15 سم.',
        },
      },
      {
        id: 3,
        title: 'المهمة 3: منطق الموقف الذكي',
        description:
          'رتّب مراحل اتخاذ القرار لنظام ركن السيارة الذكي من القراءة ثم الحالة الآمنة (أخضر) حتى التحذير والتوقف (أصفر ثم أحمر ثم إنذار سريع).',
        hint: 'نقرأ المسافة أولًا، ثم نتدرج من المسافة البعيدة الآمنة (>50 سم) إلى المتوسطة (25–50) ثم القريبة (<25) ثم الخطر (<10) وأخيرًا الانتظار.',
        successNote: 'رائع جدًا! بنيت خوارزمية متدرجة احترافية لنظام ركن السيارة الذكي.',
        correctOrder: [
          'b3-read',
          'b3-green',
          'b3-yellow',
          'b3-red',
          'b3-beep',
          'b3-delay',
        ],
        blocks: [
          {
            id: 'b3-red',
            label: 'وإلا إذا المسافة أقل من 25 سم ← شغّل الأحمر (D5)',
            codeLine: '  else if (d < 25) digitalWrite(5, HIGH);',
            category: 'output',
          },
          {
            id: 'b3-read',
            label: 'اقرأ المسافة الحالية من حساس HC-SR04',
            codeLine: '  long d = readDistanceCm();',
            category: 'sensor',
          },
          {
            id: 'b3-delay',
            label: 'انتظر 100 ملي ثانية ثم كرّر القياس',
            codeLine: '  delay(100);',
            category: 'loop',
          },
          {
            id: 'b3-green',
            label: 'إذا المسافة أكبر من 50 سم ← شغّل الأخضر (آمن)',
            codeLine: '  if (d > 50) digitalWrite(3, HIGH);',
            category: 'logic',
          },
          {
            id: 'b3-beep',
            label: 'إذا المسافة أقل من 10 سم ← أطلق إنذارًا سريعًا (D6)',
            codeLine: '  if (d < 10) rapidBeep(6);',
            category: 'output',
          },
          {
            id: 'b3-yellow',
            label: 'وإلا إذا المسافة 25 إلى 50 سم ← شغّل الأصفر (احذر)',
            codeLine: '  else if (d >= 25) digitalWrite(4, HIGH);',
            category: 'logic',
          },
        ],
        mismatchAdvice: {
          'b3-read': 'لازم نقرأ المسافة من الحساس أول خطوة قبل فحص أي لون.',
          'b3-green': 'نبدأ الترتيب بالمسافة الآمنة الكبيرة (> 50 سم) للمصباح الأخضر.',
          'b3-yellow': 'بعد الحالة الآمنة تجي حالة الحذر المتوسطة (25–50 سم) للأصفر.',
          'b3-red': 'بعد الأصفر تجي حالة الاقتراب الخطر (< 25 سم) للمصباح الأحمر.',
          'b3-beep': 'الإنذار السريع (< 10 سم) يتفعّل عند أشد مرحلة قرب بعد الأحمر.',
          'b3-delay': 'الانتظار القصير وتكرار القياس يكون آخر خطوة في الدورة.',
        },
      },
    ],
  },
];
