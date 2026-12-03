import type {
  ChallengeDefinition,
  HintVisualGuide,
  VerificationResult,
  Wire,
  WiringStepStatus,
  WorkspaceComponent,
} from '../types';

function nodeKey(instanceId: string, pinId: string): string {
  // Tie all Arduino Uno GND pins together on the internal PCB ground bus
  if (
    instanceId === 'uno-1' &&
    (pinId === 'GND_TOP' || pinId === 'GND_1' || pinId === 'GND_2')
  ) {
    return 'ARDUINO_GND';
  }
  return `${instanceId}:${pinId}`;
}

class NetGraph {
  private adj = new Map<string, Set<string>>();

  constructor(wires: Wire[]) {
    for (const w of wires) {
      const a = nodeKey(w.fromInstanceId, w.fromPinId);
      const b = nodeKey(w.toInstanceId, w.toPinId);
      if (a === b) continue;
      if (!this.adj.has(a)) this.adj.set(a, new Set());
      if (!this.adj.has(b)) this.adj.set(b, new Set());
      this.adj.get(a)!.add(b);
      this.adj.get(b)!.add(a);
    }
  }

  public areConnected(a: string, b: string): boolean {
    if (a === b) return true;
    const start = this.adj.get(a);
    if (!start) return false;
    const visited = new Set<string>([a]);
    const queue = [a];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === b) return true;
      const neighbors = this.adj.get(curr);
      if (!neighbors) continue;
      for (const nxt of neighbors) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    return false;
  }
}

interface LedRequirement {
  ledInstanceId: string;
  ledLabel: string;
  targetPinId: string;
  defaultResId: string;
}

function getLedRequirements(challengeId: number): LedRequirement[] {
  switch (challengeId) {
    case 1:
    case 2:
    case 3:
      return [
        {
          ledInstanceId: 'led-red-1',
          ledLabel: 'اللمبة الحمراء',
          targetPinId: 'D3',
          defaultResId: 'res-1',
        },
      ];
    case 4:
      return [
        {
          ledInstanceId: 'led-green-1',
          ledLabel: 'اللمبة الخضراء',
          targetPinId: 'D3',
          defaultResId: 'res-1',
        },
        {
          ledInstanceId: 'led-yellow-1',
          ledLabel: 'اللمبة الصفراء',
          targetPinId: 'D4',
          defaultResId: 'res-2',
        },
        {
          ledInstanceId: 'led-red-1',
          ledLabel: 'اللمبة الحمراء',
          targetPinId: 'D5',
          defaultResId: 'res-3',
        },
      ];
    default:
      return [];
  }
}

function checkLedBranch(
  graph: NetGraph,
  req: LedRequirement,
  resistorIds: string[],
  usedResistors: Set<string>
): {
  ok: boolean;
  error?: string;
  missingGuide?: HintVisualGuide;
  hint2?: string;
} {
  const digitalNode = `uno-1:${req.targetPinId}`;
  const anodeNode = `${req.ledInstanceId}:anode`;
  const cathodeNode = `${req.ledInstanceId}:cathode`;

  for (const resId of resistorIds) {
    if (usedResistors.has(resId)) continue;
    const ra = `${resId}:a`;
    const rb = `${resId}:b`;

    const path1a =
      graph.areConnected(digitalNode, ra) &&
      graph.areConnected(rb, anodeNode) &&
      graph.areConnected(cathodeNode, 'ARDUINO_GND');
    const path1b =
      graph.areConnected(digitalNode, rb) &&
      graph.areConnected(ra, anodeNode) &&
      graph.areConnected(cathodeNode, 'ARDUINO_GND');

    const path2a =
      graph.areConnected(digitalNode, anodeNode) &&
      graph.areConnected(cathodeNode, ra) &&
      graph.areConnected(rb, 'ARDUINO_GND');
    const path2b =
      graph.areConnected(digitalNode, anodeNode) &&
      graph.areConnected(cathodeNode, rb) &&
      graph.areConnected(ra, 'ARDUINO_GND');

    if (path1a || path1b || path2a || path2b) {
      usedResistors.add(resId);
      return { ok: true };
    }
  }

  // 1) Direct connection without resistor
  if (
    graph.areConnected(digitalNode, anodeNode) &&
    graph.areConnected(cathodeNode, 'ARDUINO_GND')
  ) {
    return {
      ok: false,
      error: `انتبه! ${req.ledLabel} موصلة مباشرة بدون مقاومة 220 أوم، وممكن تنحرق من قوة التيار.`,
      hint2: `حط مقاومة 220 أوم في النص بين المنفذ ${req.targetPinId} والطرف الموجب (+) لـ${req.ledLabel}.`,
      missingGuide: {
        fromInstanceId: 'uno-1',
        fromPinId: req.targetPinId,
        toInstanceId: resistorIds[0] || req.defaultResId,
        toPinId: 'a',
        label: `شبّك ${req.targetPinId} بالمقاومة ثم بالموجب (+)`,
      },
    };
  }

  // 2) Reversed polarity check
  for (const resId of resistorIds) {
    const ra = `${resId}:a`;
    const rb = `${resId}:b`;
    const rev1 =
      (graph.areConnected(digitalNode, ra) && graph.areConnected(rb, cathodeNode)) ||
      (graph.areConnected(digitalNode, rb) && graph.areConnected(ra, cathodeNode));
    const rev2 = graph.areConnected(digitalNode, cathodeNode);
    if (rev1 || rev2 || graph.areConnected(anodeNode, 'ARDUINO_GND')) {
      return {
        ok: false,
        error: `أقطاب ${req.ledLabel} معكوسة! الطرف السالب (-) لازم يروح للأرضي GND، والموجب (+) للإشارة.`,
        hint2: `شيّك على أقطاب ${req.ledLabel}: الموجب (+) مع الإشارة، والسالب (-) مع GND.`,
        missingGuide: {
          fromInstanceId: req.ledInstanceId,
          fromPinId: 'cathode',
          toInstanceId: 'uno-1',
          toPinId: 'GND_1',
          label: `الطرف السالب (-) يروح لـ GND`,
        },
      };
    }
  }

  // 3) Connected to wrong digital pin
  const allDigital = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'];
  for (const dPin of allDigital) {
    if (dPin === req.targetPinId) continue;
    const dNode = `uno-1:${dPin}`;
    if (graph.areConnected(dNode, anodeNode)) {
      return {
        ok: false,
        error: `${req.ledLabel} موصلة بمنفذ رقمي غير المطلوب في الكود.`,
        hint2: `راجع المنفذ الرقمي حق ${req.ledLabel}، وهو المنفذ ${req.targetPinId}.`,
        missingGuide: {
          fromInstanceId: 'uno-1',
          fromPinId: req.targetPinId,
          toInstanceId: resistorIds[0] || req.defaultResId,
          toPinId: 'a',
          label: `استخدم المنفذ ${req.targetPinId}`,
        },
      };
    }
    for (const resId of resistorIds) {
      if (
        (graph.areConnected(dNode, `${resId}:a`) &&
          graph.areConnected(`${resId}:b`, anodeNode)) ||
        (graph.areConnected(dNode, `${resId}:b`) &&
          graph.areConnected(`${resId}:a`, anodeNode))
      ) {
        return {
          ok: false,
          error: `${req.ledLabel} موصلة عبر المقاومة لمنفذ رقمي غلط.`,
          hint2: `انقل سلك الإشارة حق ${req.ledLabel} للمنفذ ${req.targetPinId}.`,
          missingGuide: {
            fromInstanceId: 'uno-1',
            fromPinId: req.targetPinId,
            toInstanceId: resId,
            toPinId: 'a',
            label: `شبّك ${req.targetPinId} بالمقاومة`,
          },
        };
      }
    }
  }

  // 4) Incomplete wiring guidance
  const cathodeOk = graph.areConnected(cathodeNode, 'ARDUINO_GND');
  const firstFreeRes =
    resistorIds.find((r) => !usedResistors.has(r)) || req.defaultResId;

  if (!cathodeOk) {
    return {
      ok: false,
      hint2: `تأكد إنك شبّكت الطرف السالب (-) حق ${req.ledLabel} بمنفذ GND في الأردوينو.`,
      missingGuide: {
        fromInstanceId: req.ledInstanceId,
        fromPinId: 'cathode',
        toInstanceId: 'uno-1',
        toPinId: 'GND_1',
        label: `شبّك (-) في ${req.ledLabel} بـ GND`,
      },
    };
  }

  const pinToRes =
    graph.areConnected(digitalNode, `${firstFreeRes}:a`) ||
    graph.areConnected(digitalNode, `${firstFreeRes}:b`);
  if (!pinToRes) {
    return {
      ok: false,
      hint2: `شبّك المنفذ ${req.targetPinId} بأحد أطراف مقاومة 220 أوم الخاصة بـ${req.ledLabel}.`,
      missingGuide: {
        fromInstanceId: 'uno-1',
        fromPinId: req.targetPinId,
        toInstanceId: firstFreeRes,
        toPinId: 'a',
        label: `شبّك ${req.targetPinId} بالمقاومة`,
      },
    };
  }

  return {
    ok: false,
    hint2: `شبّك الطرف الثاني للمقاومة بالطرف الموجب (+) حق ${req.ledLabel}.`,
    missingGuide: {
      fromInstanceId: firstFreeRes,
      fromPinId: 'b',
      toInstanceId: req.ledInstanceId,
      toPinId: 'anode',
      label: `شبّك المقاومة بالموجب (+) في ${req.ledLabel}`,
    },
  };
}

export function verifyChallengeCircuit(
  challenge: ChallengeDefinition,
  components: WorkspaceComponent[],
  wires: Wire[]
): VerificationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const steps: WiringStepStatus[] = [];

  const unplaced = components.filter((c) => !c.placed);
  if (unplaced.length > 0) {
    errors.push(
      `اسحب كل القطع لمساحة العمل أول (باقي: ${unplaced
        .map((c) => c.label)
        .join('، ')}).`
    );
  }

  const graph = new NetGraph(wires);

  // Short-circuit safety checks
  let hasShortCircuit = false;
  if (graph.areConnected('uno-1:5V', 'ARDUINO_GND')) {
    hasShortCircuit = true;
    errors.push('خطر تماس كهربائي! منفذ 5V مشبوك مباشرة مع GND.');
  }

  const outputPins = ['D3', 'D4', 'D5', 'D6', 'D9', 'D10'];
  for (const pin of outputPins) {
    if (graph.areConnected(`uno-1:${pin}`, 'ARDUINO_GND')) {
      hasShortCircuit = true;
      errors.push(`فيه تماس مباشر بين المنفذ ${pin} والأرضي GND.`);
    }
    if (graph.areConnected(`uno-1:${pin}`, 'uno-1:5V')) {
      hasShortCircuit = true;
      errors.push(`لا تشبك المنفذ ${pin} مباشرة بمنفذ الطاقة 5V.`);
    }
  }

  const ledReqs = getLedRequirements(challenge.id);
  const resistorIds = components
    .filter((c) => c.kind === 'resistor_220')
    .map((c) => c.instanceId);
  const usedResistors = new Set<string>();

  let completedCount = 0;
  let totalRequiredCount = ledReqs.length;
  let firstHint2 = '';
  let firstGuide: HintVisualGuide | null = null;

  // Check LEDs & build step-by-step live wiring status
  for (const req of ledReqs) {
    const res = checkLedBranch(graph, req, resistorIds, usedResistors);
    const dNode = `uno-1:${req.targetPinId}`;
    const resId = req.defaultResId;
    const pinToResDone =
      res.ok ||
      resistorIds.some(
        (r) => graph.areConnected(dNode, `${r}:a`) || graph.areConnected(dNode, `${r}:b`)
      );
    const resToAnodeDone =
      res.ok ||
      resistorIds.some(
        (r) =>
          graph.areConnected(`${r}:a`, `${req.ledInstanceId}:anode`) ||
          graph.areConnected(`${r}:b`, `${req.ledInstanceId}:anode`)
      );
    const cathodeGndDone =
      res.ok || graph.areConnected(`${req.ledInstanceId}:cathode`, 'ARDUINO_GND');

    steps.push(
      {
        id: `${req.ledInstanceId}-d`,
        label: `${req.targetPinId} ← المقاومة 220Ω (${req.ledLabel})`,
        done: pinToResDone,
        suggestedColor: '#0ea5e9',
        guide: {
          fromInstanceId: 'uno-1',
          fromPinId: req.targetPinId,
          toInstanceId: resId,
          toPinId: 'a',
          label: `${req.targetPinId} إلى طرف 1 في المقاومة`,
        },
      },
      {
        id: `${req.ledInstanceId}-pos`,
        label: `المقاومة ← الطرف الموجب (+) في ${req.ledLabel}`,
        done: resToAnodeDone,
        suggestedColor: '#ef4444',
        guide: {
          fromInstanceId: resId,
          fromPinId: 'b',
          toInstanceId: req.ledInstanceId,
          toPinId: 'anode',
          label: `طرف 2 في المقاومة إلى (+) ${req.ledLabel}`,
        },
      },
      {
        id: `${req.ledInstanceId}-gnd`,
        label: `الطرف السالب (-) في ${req.ledLabel} ← GND`,
        done: cathodeGndDone,
        suggestedColor: '#0f172a',
        guide: {
          fromInstanceId: req.ledInstanceId,
          fromPinId: 'cathode',
          toInstanceId: 'uno-1',
          toPinId: 'GND_1',
          label: `(-) ${req.ledLabel} إلى GND`,
        },
      }
    );

    if (res.ok) {
      completedCount += 1;
    } else {
      if (res.error) errors.push(res.error);
      if (!firstHint2 && res.hint2) firstHint2 = res.hint2;
      if (!firstGuide && res.missingGuide) firstGuide = res.missingGuide;
    }
  }

  // Check Ultrasonic Sensor (Challenges 2, 3, 4)
  if (challenge.hasUltrasonic) {
    totalRequiredCount += 4;
    const vccOk = graph.areConnected('hcsr04-1:VCC', 'uno-1:5V');
    const gndOk = graph.areConnected('hcsr04-1:GND', 'ARDUINO_GND');
    const trigOk = graph.areConnected('hcsr04-1:TRIG', 'uno-1:D9');
    const echoOk = graph.areConnected('hcsr04-1:ECHO', 'uno-1:D10');

    steps.push(
      {
        id: 'us-vcc',
        label: 'الحساس VCC ← منفذ 5V',
        done: vccOk,
        suggestedColor: '#ef4444',
        guide: {
          fromInstanceId: 'hcsr04-1',
          fromPinId: 'VCC',
          toInstanceId: 'uno-1',
          toPinId: '5V',
          label: 'VCC إلى 5V',
        },
      },
      {
        id: 'us-gnd',
        label: 'الحساس GND ← منفذ GND',
        done: gndOk,
        suggestedColor: '#0f172a',
        guide: {
          fromInstanceId: 'hcsr04-1',
          fromPinId: 'GND',
          toInstanceId: 'uno-1',
          toPinId: 'GND_1',
          label: 'GND إلى GND',
        },
      },
      {
        id: 'us-trig',
        label: 'الحساس TRIG ← المنفذ D9',
        done: trigOk,
        suggestedColor: '#a855f7',
        guide: {
          fromInstanceId: 'hcsr04-1',
          fromPinId: 'TRIG',
          toInstanceId: 'uno-1',
          toPinId: 'D9',
          label: 'TRIG إلى D9',
        },
      },
      {
        id: 'us-echo',
        label: 'الحساس ECHO ← المنفذ D10',
        done: echoOk,
        suggestedColor: '#f59e0b',
        guide: {
          fromInstanceId: 'hcsr04-1',
          fromPinId: 'ECHO',
          toInstanceId: 'uno-1',
          toPinId: 'D10',
          label: 'ECHO إلى D10',
        },
      }
    );

    if (graph.areConnected('hcsr04-1:VCC', 'ARDUINO_GND')) {
      errors.push('انتبه! طرف VCC في حساس المسافة مشبوك بالأرضي GND بدل 5V.');
    }
    if (
      graph.areConnected('hcsr04-1:TRIG', 'uno-1:D10') &&
      graph.areConnected('hcsr04-1:ECHO', 'uno-1:D9')
    ) {
      errors.push('طرفا TRIG وECHO معكوسين! راجع المنفذين D9 وD10.');
    }

    if (vccOk) completedCount += 1;
    else if (!firstHint2) {
      firstHint2 = 'شبّك طرف VCC في الحساس بمنفذ الطاقة 5V.';
      firstGuide = {
        fromInstanceId: 'hcsr04-1',
        fromPinId: 'VCC',
        toInstanceId: 'uno-1',
        toPinId: '5V',
        label: 'VCC إلى 5V',
      };
    }

    if (gndOk) completedCount += 1;
    else if (!firstHint2) {
      firstHint2 = 'شبّك طرف GND في الحساس بمنفذ GND في الأردوينو.';
      firstGuide = {
        fromInstanceId: 'hcsr04-1',
        fromPinId: 'GND',
        toInstanceId: 'uno-1',
        toPinId: 'GND_1',
        label: 'GND إلى GND',
      };
    }

    if (trigOk) completedCount += 1;
    else if (!firstHint2) {
      firstHint2 = 'شبّك طرف TRIG في الحساس بالمنفذ D9.';
      firstGuide = {
        fromInstanceId: 'hcsr04-1',
        fromPinId: 'TRIG',
        toInstanceId: 'uno-1',
        toPinId: 'D9',
        label: 'TRIG إلى D9',
      };
    }

    if (echoOk) completedCount += 1;
    else if (!firstHint2) {
      firstHint2 = 'شبّك طرف ECHO في الحساس بالمنفذ D10.';
      firstGuide = {
        fromInstanceId: 'hcsr04-1',
        fromPinId: 'ECHO',
        toInstanceId: 'uno-1',
        toPinId: 'D10',
        label: 'ECHO إلى D10',
      };
    }
  }

  // Check Buzzer (Challenges 3, 4)
  if (challenge.id === 3 || challenge.id === 4) {
    totalRequiredCount += 2;
    const posOk = graph.areConnected('buzzer-1:pos', 'uno-1:D6');
    const negOk = graph.areConnected('buzzer-1:neg', 'ARDUINO_GND');

    steps.push(
      {
        id: 'buz-pos',
        label: 'الجرس (+) ← المنفذ D6',
        done: posOk,
        suggestedColor: '#f59e0b',
        guide: {
          fromInstanceId: 'buzzer-1',
          fromPinId: 'pos',
          toInstanceId: 'uno-1',
          toPinId: 'D6',
          label: 'Buzzer (+) إلى D6',
        },
      },
      {
        id: 'buz-neg',
        label: 'الجرس (-) ← منفذ GND',
        done: negOk,
        suggestedColor: '#0f172a',
        guide: {
          fromInstanceId: 'buzzer-1',
          fromPinId: 'neg',
          toInstanceId: 'uno-1',
          toPinId: 'GND_2',
          label: 'Buzzer (-) إلى GND',
        },
      }
    );

    if (
      graph.areConnected('buzzer-1:neg', 'uno-1:D6') ||
      graph.areConnected('buzzer-1:pos', 'ARDUINO_GND')
    ) {
      errors.push('أقطاب الجرس معكوسة! الطرف (+) يروح لـ D6 والطرف (-) لـ GND.');
    }

    if (posOk) completedCount += 1;
    else if (!firstHint2) {
      firstHint2 = 'شبّك الطرف الموجب (+) للجرس بالمنفذ D6.';
      firstGuide = {
        fromInstanceId: 'buzzer-1',
        fromPinId: 'pos',
        toInstanceId: 'uno-1',
        toPinId: 'D6',
        label: 'Buzzer (+) إلى D6',
      };
    }

    if (negOk) completedCount += 1;
    else if (!firstHint2) {
      firstHint2 = 'شبّك الطرف السالب (-) للجرس بمنفذ الأرضي GND.';
      firstGuide = {
        fromInstanceId: 'buzzer-1',
        fromPinId: 'neg',
        toInstanceId: 'uno-1',
        toPinId: 'GND_2',
        label: 'Buzzer (-) إلى GND',
      };
    }
  }

  const valid =
    unplaced.length === 0 &&
    errors.length === 0 &&
    completedCount === totalRequiredCount;

  if (!valid && errors.length === 0) {
    errors.push(
      `الدائرة لسا ناقصة (${completedCount} من ${totalRequiredCount} مسارات مكتملة). راجع التوصيلات أو اطلب تلميح.`
    );
  }

  // Normalized reusable Saudi clips
  let voiceErrorClip = 'انتبه يا بطل، هذا السلك مو في مكانه الصح، شيّك على الأسلاك.';
  if (unplaced.length > 0) {
    voiceErrorClip = 'اسحب كل القطع لمساحة العمل أول يا مهندس.';
  } else if (hasShortCircuit) {
    voiceErrorClip = 'انتبه! فيه تماس كهربائي بين الأسلاك، راجع التوصيل.';
  } else if (errors.some((e) => e.includes('مقاومة'))) {
    voiceErrorClip = 'انتبه! اللمبة تحتاج مقاومة 220 أوم عشان ما تنحرق.';
  } else if (errors.some((e) => e.includes('معكوس'))) {
    voiceErrorClip = 'انتبه! أقطاب القطعة معكوسة، راجع الموجب والسالب.';
  } else if (!valid && errors.some((e) => e.includes('ناقص'))) {
    voiceErrorClip = 'التوصيل لسا ناقص، كمّل باقي الأسلاك أو اطلب تلميح.';
  }

  return {
    valid,
    errors,
    warnings,
    completedCount,
    totalRequiredCount,
    hint2Message: firstHint2 || challenge.hint1,
    hint3Guide: firstGuide,
    voiceErrorClip,
    steps,
  };
}

export function evaluateNewWireFeedback(
  challenge: ChallengeDefinition,
  newWire: Wire,
  allWires: Wire[]
): 'good' | 'bad' | 'neutral' {
  const a = nodeKey(newWire.fromInstanceId, newWire.fromPinId);
  const b = nodeKey(newWire.toInstanceId, newWire.toPinId);
  if (a === b) return 'bad';

  const graph = new NetGraph(allWires);

  if (graph.areConnected('uno-1:5V', 'ARDUINO_GND')) return 'bad';
  const digitalPins = ['D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'];
  for (const p of digitalPins) {
    if (graph.areConnected(`uno-1:${p}`, 'ARDUINO_GND')) return 'bad';
    if (graph.areConnected(`uno-1:${p}`, 'uno-1:5V')) return 'bad';
  }

  const allowedDigitalByChallenge: Record<number, string[]> = {
    1: ['D3'],
    2: ['D3', 'D9', 'D10'],
    3: ['D3', 'D6', 'D9', 'D10'],
    4: ['D3', 'D4', 'D5', 'D6', 'D9', 'D10'],
  };
  const allowed = allowedDigitalByChallenge[challenge.id] || [];
  const checkPinAllowed = (inst: string, pin: string) => {
    if (inst === 'uno-1' && pin.startsWith('D')) {
      return allowed.includes(pin);
    }
    if (inst === 'uno-1' && pin.startsWith('A')) {
      return false;
    }
    return true;
  };
  if (
    !checkPinAllowed(newWire.fromInstanceId, newWire.fromPinId) ||
    !checkPinAllowed(newWire.toInstanceId, newWire.toPinId)
  ) {
    return 'bad';
  }

  const pairSet = new Set([a, b]);
  if (pairSet.has('hcsr04-1:VCC') && !pairSet.has('uno-1:5V')) return 'bad';
  if (pairSet.has('hcsr04-1:GND') && !pairSet.has('ARDUINO_GND')) return 'bad';
  if (pairSet.has('hcsr04-1:TRIG') && !pairSet.has('uno-1:D9')) return 'bad';
  if (pairSet.has('hcsr04-1:ECHO') && !pairSet.has('uno-1:D10')) return 'bad';
  if (pairSet.has('buzzer-1:pos') && !pairSet.has('uno-1:D6')) return 'bad';
  if (pairSet.has('buzzer-1:neg') && !pairSet.has('ARDUINO_GND')) return 'bad';

  if (
    (a.endsWith(':cathode') && b.startsWith('uno-1:D')) ||
    (b.endsWith(':cathode') && a.startsWith('uno-1:D'))
  ) {
    return 'bad';
  }
  if (
    (a.endsWith(':anode') && b === 'ARDUINO_GND') ||
    (b.endsWith(':anode') && a === 'ARDUINO_GND')
  ) {
    return 'bad';
  }

  if (
    (a.endsWith(':anode') && b.startsWith('uno-1:D')) ||
    (b.endsWith(':anode') && a.startsWith('uno-1:D'))
  ) {
    return 'neutral';
  }

  return 'good';
}
