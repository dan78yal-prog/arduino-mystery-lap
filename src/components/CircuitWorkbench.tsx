import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Car,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  Lightbulb,
  Maximize2,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  Trash2,
  Trophy,
  Undo2,
  Volume2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MENTOR_LINES } from '../audio/mentorVoice';
import { soundEngine } from '../audio/soundEngine';
import {
  COMPONENT_SPECS,
  WIRE_COLORS,
  getAbsolutePinPosition,
} from '../data/components';
import {
  evaluateNewWireFeedback,
  verifyChallengeCircuit,
} from '../engine/circuitVerifier';
import type {
  ChallengeDefinition,
  ChallengeProgress,
  HintVisualGuide,
  VerificationResult,
  Wire,
  WireColor,
  WorkspaceComponent,
} from '../types';
import { CircuitComponentSvg } from './CircuitComponentSvg';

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

interface CircuitWorkbenchProps {
  challenge: ChallengeDefinition;
  existingProgress?: ChallengeProgress;
  onSpeak: (text: string) => void;
  onBackToCards: () => void;
  onCompleteChallenge: (result: ChallengeCompletionPayload) => void;
}

const DEFAULT_SPAWN_LAYOUT: Record<string, { x: number; y: number }> = {
  'uno-1': { x: 215, y: 215 },
  'hcsr04-1': { x: 295, y: 34 },
  'buzzer-1': { x: 65, y: 215 },
  'res-1': { x: 590, y: 120 },
  'res-2': { x: 590, y: 230 },
  'res-3': { x: 590, y: 340 },
  'led-green-1': { x: 785, y: 40 },
  'led-yellow-1': { x: 785, y: 195 },
  'led-red-1': { x: 785, y: 350 },
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CircuitWorkbench({
  challenge,
  existingProgress,
  onSpeak,
  onBackToCards,
  onCompleteChallenge,
}: CircuitWorkbenchProps) {
  const buildInitialComponents = useCallback((): WorkspaceComponent[] => {
    return challenge.components.map((c) => {
      const pos = DEFAULT_SPAWN_LAYOUT[c.instanceId] || { x: 180, y: 180 };
      return {
        instanceId: c.instanceId,
        kind: c.kind,
        label: c.label,
        x: pos.x,
        y: pos.y,
        placed: false,
        rotation: 0,
      };
    });
  }, [challenge]);

  const [components, setComponents] = useState<WorkspaceComponent[]>(
    buildInitialComponents
  );
  const [wires, setWires] = useState<Wire[]>([]);
  const [selectedWireColor, setSelectedWireColor] =
    useState<WireColor>('#ef4444');
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    null
  );

  // Wire drawing & magnetic pin snap state
  const [pendingPin, setPendingPin] = useState<{
    instanceId: string;
    pinId: string;
  } | null>(null);
  const [hoveredPinKey, setHoveredPinKey] = useState<string | null>(null);
  const [snappedTargetPin, setSnappedTargetPin] = useState<{
    instanceId: string;
    pinId: string;
    x: number;
    y: number;
    label: string;
  } | null>(null);
  const [pointerWorldPos, setPointerWorldPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const dragWireStartedRef = useRef(false);

  // Canvas Zoom & Pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  const interactionRef = useRef<
    | {
        type: 'component';
        instanceId: string;
        startWorldX: number;
        startWorldY: number;
        origX: number;
        origY: number;
      }
    | {
        type: 'pan';
        startClientX: number;
        startClientY: number;
        origPanX: number;
        origPanY: number;
      }
    | null
  >(null);

  // Verification, Simulation, Hints & Timer state
  const [verification, setVerification] = useState<VerificationResult | null>(
    null
  );
  const [isVerified, setIsVerified] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [blinkOn, setBlinkOn] = useState(false);
  const [distanceCm, setDistanceCm] = useState<number>(62);
  const [isBuzzerPulsing, setIsBuzzerPulsing] = useState(false);
  const [hasTestedTrigger, setHasTestedTrigger] = useState(false);

  const [attempts, setAttempts] = useState(0);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [activeHintText, setActiveHintText] = useState<string | null>(null);
  const [hint3Guide, setHint3Guide] = useState<HintVisualGuide | null>(null);
  const [showCodeModal, setShowCodeModal] = useState(false);

  // Challenge countdown timer
  const [secondsLeft, setSecondsLeft] = useState<number>(
    challenge.timeLimitSeconds
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [completionModal, setCompletionModal] =
    useState<ChallengeCompletionPayload | null>(null);

  const lastActivityRef = useRef<number>(Date.now());
  const idleNotifiedRef = useRef(false);

  // Reset when challenge changes
  useEffect(() => {
    setComponents(buildInitialComponents());
    setWires([]);
    setSelectedWireId(null);
    setSelectedComponentId(null);
    setPendingPin(null);
    setSnappedTargetPin(null);
    setHoveredPinKey(null);
    setVerification(null);
    setIsVerified(false);
    setIsSimulating(false);
    setDistanceCm(62);
    setHasTestedTrigger(false);
    setAttempts(0);
    setHintLevel(0);
    setActiveHintText(null);
    setHint3Guide(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSecondsLeft(challenge.timeLimitSeconds);
    setElapsedSeconds(0);
    setCompletionModal(null);
    lastActivityRef.current = Date.now();
    idleNotifiedRef.current = false;
  }, [challenge.id, challenge.timeLimitSeconds, buildInitialComponents]);

  // Challenge timer tick (pauses once circuit is verified or victory modal shown)
  useEffect(() => {
    if (isVerified || completionModal) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isVerified, completionModal]);

  // Idle mentor helper after 35 seconds of inactivity
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (isVerified || idleNotifiedRef.current) return;
      if (Date.now() - lastActivityRef.current > 35000) {
        idleNotifiedRef.current = true;
        onSpeak(MENTOR_LINES.idleHelp);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [isVerified, onSpeak]);

  // Simulation loop: Challenge 1 blink
  useEffect(() => {
    if (!isSimulating || challenge.id !== 1) {
      setBlinkOn(false);
      return;
    }
    setBlinkOn(true);
    const id = window.setInterval(() => {
      setBlinkOn((prev) => !prev);
    }, 700);
    return () => window.clearInterval(id);
  }, [isSimulating, challenge.id]);

  // Simulation loop: Ultrasonic buzzer & trigger verification (Challenges 2, 3, 4)
  useEffect(() => {
    if (!isSimulating) {
      setIsBuzzerPulsing(false);
      return;
    }

    if (challenge.id === 2 && distanceCm < 20) {
      setHasTestedTrigger(true);
    }
    if (challenge.id === 3 && distanceCm < 15) {
      setHasTestedTrigger(true);
    }
    if (challenge.id === 4 && distanceCm < 25) {
      setHasTestedTrigger(true);
    }

    if (challenge.id === 3) {
      if (distanceCm >= 15) {
        setIsBuzzerPulsing(false);
        return;
      }
      setIsBuzzerPulsing(true);
      soundEngine.playBuzzerPulse(1850, 160);
      const id = window.setInterval(() => {
        setIsBuzzerPulsing((p) => !p);
        soundEngine.playBuzzerPulse(1850, 140);
      }, 280);
      return () => window.clearInterval(id);
    }

    if (challenge.id === 4) {
      if (distanceCm > 50) {
        setIsBuzzerPulsing(false);
        return;
      }
      const intervalMs =
        distanceCm < 10 ? 180 : distanceCm < 25 ? 360 : 700;
      const freq = distanceCm < 10 ? 2200 : distanceCm < 25 ? 1750 : 1300;
      setIsBuzzerPulsing(true);
      soundEngine.playBuzzerPulse(freq, 90);
      const id = window.setInterval(() => {
        setIsBuzzerPulsing(true);
        soundEngine.playBuzzerPulse(freq, 90);
        window.setTimeout(() => setIsBuzzerPulsing(false), 85);
      }, intervalMs);
      return () => window.clearInterval(id);
    }
  }, [isSimulating, challenge.id, distanceCm]);

  // Keyboard Delete for selected wire
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedWireId &&
        !(e.target instanceof HTMLInputElement)
      ) {
        setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
        setSelectedWireId(null);
        setIsVerified(false);
        setIsSimulating(false);
      }
      if (e.key === 'Escape') {
        setPendingPin(null);
        setSnappedTargetPin(null);
        setSelectedWireId(null);
        setSelectedComponentId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedWireId]);

  const placedComponents = useMemo(
    () => components.filter((c) => c.placed),
    [components]
  );
  const dockComponents = useMemo(
    () => components.filter((c) => !c.placed),
    [components]
  );

  // Live step-by-step wiring evaluation so wiring feels intuitive and guided
  const liveAnalysis = useMemo(
    () => verifyChallengeCircuit(challenge, components, wires),
    [challenge, components, wires]
  );

  const challengePinSet = useMemo(
    () => new Set(challenge.requiredPinIds),
    [challenge.requiredPinIds]
  );

  const connectedPinSet = useMemo(() => {
    const set = new Set<string>();
    for (const w of wires) {
      set.add(`${w.fromInstanceId}:${w.fromPinId}`);
      set.add(`${w.toInstanceId}:${w.toPinId}`);
    }
    return set;
  }, [wires]);

  const markActivity = () => {
    lastActivityRef.current = Date.now();
  };

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      const viewBoxW = 960;
      const viewBoxH = 540;
      const svgX = ((clientX - rect.left) / rect.width) * viewBoxW;
      const svgY = ((clientY - rect.top) / rect.height) * viewBoxH;
      return {
        x: (svgX - pan.x) / zoom,
        y: (svgY - pan.y) / zoom,
      };
    },
    [pan.x, pan.y, zoom]
  );

  // Magnetic nearest-pin lookup for effortless tablet touch-drag & tap wiring
  const findNearestPin = useCallback(
    (
      worldX: number,
      worldY: number,
      excludePin?: { instanceId: string; pinId: string } | null,
      maxRadius = 26
    ) => {
      let best: {
        instanceId: string;
        pinId: string;
        x: number;
        y: number;
        label: string;
        dist: number;
      } | null = null;

      for (const comp of placedComponents) {
        const spec = COMPONENT_SPECS[comp.kind];
        for (const pin of spec.pins) {
          if (
            excludePin &&
            excludePin.instanceId === comp.instanceId &&
            excludePin.pinId === pin.id
          ) {
            continue;
          }
          const pos = getAbsolutePinPosition(comp, pin.id);
          if (!pos) continue;
          const dist = Math.hypot(pos.x - worldX, pos.y - worldY);
          const pinRadius = comp.kind === 'arduino_uno' ? 16 : maxRadius;
          if (dist <= pinRadius && (!best || dist < best.dist)) {
            best = {
              instanceId: comp.instanceId,
              pinId: pin.id,
              x: pos.x,
              y: pos.y,
              label: `${comp.label}: ${pin.label}`,
              dist,
            };
          }
        }
      }
      return best;
    },
    [placedComponents]
  );

  const getPinDisplayName = useCallback(
    (instanceId: string, pinId: string) => {
      const comp = components.find((c) => c.instanceId === instanceId);
      if (!comp) return pinId;
      const spec = COMPONENT_SPECS[comp.kind];
      const pin = spec.pins.find((p) => p.id === pinId);
      return `${comp.label} (${pin?.label || pinId})`;
    },
    [components]
  );

  const placeComponentOnCanvas = (
    instanceId: string,
    coords?: { x: number; y: number }
  ) => {
    markActivity();
    soundEngine.playWireSnap();
    setComponents((prev) =>
      prev.map((c) => {
        if (c.instanceId !== instanceId) return c;
        if (coords) {
          return { ...c, placed: true, x: coords.x, y: coords.y };
        }
        return { ...c, placed: true };
      })
    );
    setIsVerified(false);
    setIsSimulating(false);
  };

  const placeAllComponents = () => {
    markActivity();
    soundEngine.playWireSnap();
    setComponents((prev) => prev.map((c) => ({ ...c, placed: true })));
    setIsVerified(false);
    setIsSimulating(false);
  };

  const completeWireConnection = (
    from: { instanceId: string; pinId: string },
    to: { instanceId: string; pinId: string }
  ) => {
    if (from.instanceId === to.instanceId && from.pinId === to.pinId) {
      setPendingPin(null);
      setSnappedTargetPin(null);
      return;
    }

    const exists = wires.some(
      (w) =>
        (w.fromInstanceId === from.instanceId &&
          w.fromPinId === from.pinId &&
          w.toInstanceId === to.instanceId &&
          w.toPinId === to.pinId) ||
        (w.fromInstanceId === to.instanceId &&
          w.fromPinId === to.pinId &&
          w.toInstanceId === from.instanceId &&
          w.toPinId === from.pinId)
    );
    if (exists) {
      setPendingPin(null);
      setSnappedTargetPin(null);
      return;
    }

    const newWire: Wire = {
      id: `wire-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromInstanceId: from.instanceId,
      fromPinId: from.pinId,
      toInstanceId: to.instanceId,
      toPinId: to.pinId,
      color: selectedWireColor,
    };

    const nextWires = [...wires, newWire];
    setWires(nextWires);
    setPendingPin(null);
    setSnappedTargetPin(null);
    setSelectedWireId(newWire.id);
    setIsVerified(false);
    setIsSimulating(false);
    setVerification(null);

    const feedback = evaluateNewWireFeedback(challenge, newWire, nextWires);
    if (feedback === 'bad') {
      soundEngine.playWireError();
      onSpeak(MENTOR_LINES.wireWrong);
    } else {
      soundEngine.playWireSnap();
    }
  };

  const handlePinPointerDown = (
    instanceId: string,
    pinId: string,
    e: React.PointerEvent<SVGGElement>
  ) => {
    markActivity();
    setSelectedWireId(null);
    if (!pendingPin) {
      setPendingPin({ instanceId, pinId });
      dragWireStartedRef.current = true;
      setPointerWorldPos(clientToWorld(e.clientX, e.clientY));
      soundEngine.playCardHover();
    } else {
      completeWireConnection(pendingPin, { instanceId, pinId });
      dragWireStartedRef.current = false;
    }
  };

  const handlePinPointerUp = (instanceId: string, pinId: string) => {
    if (
      pendingPin &&
      dragWireStartedRef.current &&
      (pendingPin.instanceId !== instanceId || pendingPin.pinId !== pinId)
    ) {
      completeWireConnection(pendingPin, { instanceId, pinId });
      dragWireStartedRef.current = false;
    }
  };

  const handleComponentPointerDown = (
    instanceId: string,
    e: React.PointerEvent<SVGGElement>
  ) => {
    e.stopPropagation();
    markActivity();
    if (pendingPin) return;
    setSelectedComponentId(instanceId);
    setSelectedWireId(null);

    const comp = components.find((c) => c.instanceId === instanceId);
    if (!comp) return;
    const world = clientToWorld(e.clientX, e.clientY);

    interactionRef.current = {
      type: 'component',
      instanceId,
      startWorldX: world.x,
      startWorldY: world.y,
      origX: comp.x,
      origY: comp.y,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    markActivity();
    if (pendingPin) {
      const world = clientToWorld(e.clientX, e.clientY);
      const nearest = findNearestPin(world.x, world.y, pendingPin);
      if (nearest) {
        completeWireConnection(pendingPin, {
          instanceId: nearest.instanceId,
          pinId: nearest.pinId,
        });
      } else {
        setPendingPin(null);
        setSnappedTargetPin(null);
      }
      return;
    }
    setSelectedWireId(null);
    setSelectedComponentId(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    interactionRef.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const world = clientToWorld(e.clientX, e.clientY);
    if (pendingPin) {
      const nearest = findNearestPin(world.x, world.y, pendingPin);
      setSnappedTargetPin(nearest);
      setPointerWorldPos(nearest ? { x: nearest.x, y: nearest.y } : world);
    }

    const active = interactionRef.current;
    if (!active) return;

    if (active.type === 'component') {
      const dx = world.x - active.startWorldX;
      const dy = world.y - active.startWorldY;
      setComponents((prev) =>
        prev.map((c) =>
          c.instanceId === active.instanceId
            ? {
                ...c,
                x: Math.max(-40, Math.min(880, Math.round((active.origX + dx) / 6) * 6)),
                y: Math.max(-20, Math.min(460, Math.round((active.origY + dy) / 6) * 6)),
              }
            : c
        )
      );
    } else if (active.type === 'pan') {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const scaleX = 960 / rect.width;
      const scaleY = 540 / rect.height;
      setPan({
        x: active.origPanX + (e.clientX - active.startClientX) * scaleX,
        y: active.origPanY + (e.clientY - active.startClientY) * scaleY,
      });
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (pendingPin && dragWireStartedRef.current) {
      const world = clientToWorld(e.clientX, e.clientY);
      const nearest = findNearestPin(world.x, world.y, pendingPin);
      if (nearest) {
        completeWireConnection(pendingPin, {
          instanceId: nearest.instanceId,
          pinId: nearest.pinId,
        });
      }
      dragWireStartedRef.current = false;
    }
    interactionRef.current = null;
  };

  const handleDockDragStart = (
    e: React.DragEvent<HTMLButtonElement>,
    instanceId: string
  ) => {
    e.dataTransfer.setData('text/plain', instanceId);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const instanceId = e.dataTransfer.getData('text/plain');
    if (!instanceId) return;
    const world = clientToWorld(e.clientX, e.clientY);
    const comp = components.find((c) => c.instanceId === instanceId);
    if (!comp) return;
    const spec = COMPONENT_SPECS[comp.kind];
    placeComponentOnCanvas(instanceId, {
      x: Math.round(world.x - spec.width / 2),
      y: Math.round(world.y - spec.height / 2),
    });
  };

  const handleUndoLastWire = () => {
    if (wires.length === 0) return;
    markActivity();
    setWires((prev) => prev.slice(0, -1));
    setSelectedWireId(null);
    setIsVerified(false);
    setIsSimulating(false);
    setVerification(null);
  };

  const handleVerifyCircuit = () => {
    markActivity();
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    const res = verifyChallengeCircuit(challenge, components, wires);
    setVerification(res);

    if (res.valid) {
      setIsVerified(true);
      setHint3Guide(null);
      soundEngine.playCircuitSuccess();
      onSpeak('كفو! الدائرة صح، اضغط تشغيل المحاكاة وشوف النتيجة.');
    } else {
      setIsVerified(false);
      setIsSimulating(false);
      soundEngine.playWireError();
      onSpeak(res.voiceErrorClip || MENTOR_LINES.wireWrong);
    }
  };

  const handleToggleSimulation = () => {
    if (!isVerified) return;
    markActivity();
    if (isSimulating) {
      setIsSimulating(false);
    } else {
      setIsSimulating(true);
      soundEngine.playWireSnap();
      if (!challenge.hasUltrasonic) {
        setHasTestedTrigger(true);
        onSpeak(MENTOR_LINES.challengeSuccess);
      } else {
        onSpeak('حرّك الجسم قدام الحساس وشوف النتيجة.');
      }
    }
  };

  const handleSpotlightStep = (
    guide: HintVisualGuide,
    suggestedColor?: WireColor
  ) => {
    markActivity();
    if (suggestedColor) {
      setSelectedWireColor(suggestedColor);
    }
    setHint3Guide(guide);
    soundEngine.playCardHover();
    window.setTimeout(() => {
      setHint3Guide(null);
    }, 5500);
  };

  const handleRequestHint = () => {
    markActivity();
    const res = verifyChallengeCircuit(challenge, components, wires);
    const nextLevel = Math.min(3, hintLevel + 1) as 1 | 2 | 3;
    setHintLevel(nextLevel);

    if (nextLevel === 1) {
      setActiveHintText(challenge.hint1);
      onSpeak(challenge.hint1);
    } else if (nextLevel === 2) {
      setActiveHintText(res.hint2Message);
      onSpeak(res.hint2Message);
    } else {
      setActiveHintText(
        res.hint3Guide
          ? `مسار مقترح: ${res.hint3Guide.label}`
          : res.hint2Message
      );
      setHint3Guide(res.hint3Guide);
      onSpeak('تبع الخط المضيء المتقطع على اللوحة.');
      if (res.hint3Guide) {
        window.setTimeout(() => {
          setHint3Guide(null);
        }, 7000);
      }
    }
  };

  const handleResetWorkspace = () => {
    markActivity();
    setComponents(buildInitialComponents());
    setWires([]);
    setPendingPin(null);
    setSnappedTargetPin(null);
    setSelectedWireId(null);
    setSelectedComponentId(null);
    setVerification(null);
    setIsVerified(false);
    setIsSimulating(false);
    setHint3Guide(null);
    setSecondsLeft(challenge.timeLimitSeconds);
    setElapsedSeconds(0);
    setCompletionModal(null);
  };

  const handleFinishAndClaim = () => {
    const usedSeconds = Math.max(5, elapsedSeconds);
    const effectiveAttempts = Math.max(1, attempts);
    const firstTryBonus = effectiveAttempts === 1 && hintLevel === 0;
    const withinTimeLimit = secondsLeft > 0;
    const timeBonus = withinTimeLimit ? 15 : 0;
    const rawScore =
      100 -
      hintLevel * 10 -
      Math.max(0, effectiveAttempts - 1) * 5 +
      (firstTryBonus ? 20 : 0) +
      timeBonus;
    const finalScore = Math.max(50, Math.min(135, rawScore));

    const payload: ChallengeCompletionPayload = {
      challengeId: challenge.id,
      score: finalScore,
      attempts: effectiveAttempts,
      hintsUsed: hintLevel,
      timeSeconds: usedSeconds,
      timeLimitSeconds: challenge.timeLimitSeconds,
      withinTimeLimit,
      firstTryBonus,
    };

    soundEngine.playCircuitSuccess();
    onSpeak(challenge.victoryPraise);
    setCompletionModal(payload);
  };

  const getLedState = (instanceId: string): boolean => {
    if (!isSimulating || !isVerified) return false;
    if (challenge.id === 1) return blinkOn;
    if (challenge.id === 2) return distanceCm < 20;
    if (challenge.id === 3) return distanceCm < 15;
    if (challenge.id === 4) {
      if (instanceId === 'led-green-1') return distanceCm > 50;
      if (instanceId === 'led-yellow-1')
        return distanceCm >= 25 && distanceCm <= 50;
      if (instanceId === 'led-red-1') return distanceCm < 25;
    }
    return false;
  };

  const highlightedPinIds = useMemo(() => {
    const set = new Set<string>();
    if (hint3Guide) {
      set.add(`${hint3Guide.fromInstanceId}:${hint3Guide.fromPinId}`);
      set.add(`${hint3Guide.toInstanceId}:${hint3Guide.toPinId}`);
    }
    return set;
  }, [hint3Guide]);

  const computeWirePath = (
    p1: { x: number; y: number },
    p2: { x: number; y: number }
  ) => {
    const dx = Math.abs(p2.x - p1.x);
    const dy = Math.abs(p2.y - p1.y);
    const sag = Math.min(85, Math.max(26, (dx + dy) * 0.2));
    return `M ${p1.x} ${p1.y} C ${p1.x} ${p1.y + sag}, ${p2.x} ${p2.y + sag}, ${p2.x} ${p2.y}`;
  };

  const pendingStartPos = useMemo(() => {
    if (!pendingPin) return null;
    const comp = placedComponents.find(
      (c) => c.instanceId === pendingPin.instanceId
    );
    if (!comp) return null;
    return getAbsolutePinPosition(comp, pendingPin.pinId);
  }, [pendingPin, placedComponents]);

  const hint3Positions = useMemo(() => {
    if (!hint3Guide) return null;
    const c1 = placedComponents.find(
      (c) => c.instanceId === hint3Guide.fromInstanceId
    );
    const c2 = placedComponents.find(
      (c) => c.instanceId === hint3Guide.toInstanceId
    );
    if (!c1 || !c2) return null;
    const p1 = getAbsolutePinPosition(c1, hint3Guide.fromPinId);
    const p2 = getAbsolutePinPosition(c2, hint3Guide.toPinId);
    if (!p1 || !p2) return null;
    return { p1, p2 };
  }, [hint3Guide, placedComponents]);

  const canComplete =
    isVerified &&
    isSimulating &&
    (!challenge.hasUltrasonic ||
      hasTestedTrigger ||
      Boolean(existingProgress?.completed));

  const timerRatio = Math.max(
    0,
    Math.min(100, (secondsLeft / challenge.timeLimitSeconds) * 100)
  );
  const isOvertime = secondsLeft === 0;
  const completedStepsCount = liveAnalysis.steps.filter((s) => s.done).length;
  const allStepsWired =
    dockComponents.length === 0 &&
    liveAnalysis.steps.length > 0 &&
    completedStepsCount === liveAnalysis.steps.length &&
    liveAnalysis.errors.length === 0;

  return (
    <div className="space-y-4">
      {/* Top Bar of Workbench + Challenge Countdown Timer */}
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
              <span>{challenge.level}</span>
            </div>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              {challenge.title} — {challenge.projectName}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Challenge Countdown Timer Card */}
          <div
            className={`flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm ${
              isVerified
                ? 'bg-emerald-950/50 border-emerald-500/45 text-emerald-200'
                : isOvertime
                ? 'bg-amber-950/55 border-amber-500/50 text-amber-200'
                : secondsLeft <= 15
                ? 'bg-rose-950/60 border-rose-500/60 text-rose-200 animate-pulse'
                : secondsLeft <= 30
                ? 'bg-amber-950/50 border-amber-400/50 text-amber-200'
                : 'bg-[#111B30] border-sky-500/35 text-sky-100'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" />
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[11px] opacity-80">
                  {isVerified
                    ? 'الزمن المتبقي'
                    : isOvertime
                    ? 'وقت إضافي للتعلم'
                    : 'مؤقت التحدي'}
                </span>
                <span className="font-mono-tech font-bold text-sm sm:text-base tabular-nums">
                  {isOvertime ? formatClock(elapsedSeconds) : formatClock(secondsLeft)}
                </span>
              </div>
              <div className="w-24 h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                <div
                  className={`h-full transition-all duration-500 ${
                    isVerified
                      ? 'bg-emerald-400'
                      : isOvertime
                      ? 'bg-amber-400'
                      : secondsLeft <= 30
                      ? 'bg-rose-400'
                      : 'bg-sky-400'
                  }`}
                  style={{ width: `${isOvertime ? 100 : timerRatio}%` }}
                />
              </div>
            </div>
            {isOvertime && !isVerified && (
              <button
                type="button"
                onClick={() => {
                  setSecondsLeft(challenge.timeLimitSeconds);
                  setElapsedSeconds(0);
                }}
                title="إعادة ضبط المؤقت"
                className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-semibold cursor-pointer"
              >
                إعادة
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowCodeModal((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <Code2 className="w-4 h-4 text-sky-400" />
            <span>{showCodeModal ? 'إخفاء الكود' : 'كود الأردوينو'}</span>
          </button>
          <button
            type="button"
            onClick={handleResetWorkspace}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة التجربة</span>
          </button>
        </div>
      </div>

      {/* Main Split Two-Zone Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left/Main Zone: Interactive Stage (8 cols) */}
        <div className="lg:col-span-8 space-y-3">
          {/* Unconnected Component Dock */}
          <div className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="text-xs sm:text-sm text-slate-300 font-medium">
                مخزن القطع (اسحب القطع أو المسها لإضافتها على اللوحة)
              </div>
              {dockComponents.length > 0 && (
                <button
                  type="button"
                  onClick={placeAllComponents}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>وضع جميع القطع بضغطة واحدة</span>
                </button>
              )}
            </div>

            {dockComponents.length === 0 ? (
              <div className="text-xs text-emerald-300 flex items-center gap-2 py-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  جميع القطع جاهزة الآن! المس أو اسحب من منفذ إلى المنفذ
                  المقابل — تلتقط المنافذ السلك تلقائيًا عند الاقتراب.
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {dockComponents.map((comp) => (
                  <button
                    key={comp.instanceId}
                    type="button"
                    draggable
                    onDragStart={(e) => handleDockDragStart(e, comp.instanceId)}
                    onClick={() => placeComponentOnCanvas(comp.instanceId)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-600/80 text-sm text-slate-100 transition-colors cursor-grab active:cursor-grabbing min-h-[46px]"
                  >
                    <Plus className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>{comp.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Canvas Toolbar: Wire colors + Undo/Delete/Rotate + Zoom */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#111B30] border border-slate-700/70 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm text-slate-400">لون السلك:</span>
              <div className="flex items-center gap-1.5">
                {WIRE_COLORS.map((wc) => (
                  <button
                    key={wc.color}
                    type="button"
                    onClick={() => {
                      setSelectedWireColor(wc.color);
                      if (selectedWireId) {
                        setWires((prev) =>
                          prev.map((w) =>
                            w.id === selectedWireId
                              ? { ...w, color: wc.color }
                              : w
                          )
                        );
                      }
                    }}
                    title={`${wc.nameAr} (${wc.roleHintAr})`}
                    aria-label={`لون السلك ${wc.nameAr}`}
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 transition-transform cursor-pointer ${
                      selectedWireColor === wc.color
                        ? 'border-white scale-110 shadow-[0_0_10px_rgba(255,255,255,0.4)]'
                        : 'border-slate-600 hover:scale-105'
                    }`}
                    style={{ backgroundColor: wc.color }}
                  />
                ))}
              </div>
              <span className="hidden sm:inline text-[11px] text-slate-400 mr-1">
                (
                {WIRE_COLORS.find((w) => w.color === selectedWireColor)
                  ?.roleHintAr || ''}
                )
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wires.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndoLastWire}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-medium cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>تراجع عن سلك</span>
                </button>
              )}

              {selectedWireId && (
                <button
                  type="button"
                  onClick={() => {
                    setWires((prev) =>
                      prev.filter((w) => w.id !== selectedWireId)
                    );
                    setSelectedWireId(null);
                    setIsVerified(false);
                    setIsSimulating(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/40 text-xs font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف السلك</span>
                </button>
              )}

              {selectedComponentId && (
                <button
                  type="button"
                  onClick={() => {
                    setComponents((prev) =>
                      prev.map((c) =>
                        c.instanceId === selectedComponentId
                          ? { ...c, rotation: c.rotation === 0 ? 90 : 0 }
                          : c
                      )
                    );
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-medium cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>تدوير</span>
                </button>
              )}

              <div className="flex items-center gap-1 bg-slate-900 rounded-lg p-1 border border-slate-700/70">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.65, z - 0.15))}
                  aria-label="تصغير مساحة العمل"
                  className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono-tech text-slate-300 px-1.5">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.85, z + 0.15))}
                  aria-label="تكبير مساحة العمل"
                  className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setPan({ x: 0, y: 0 });
                  }}
                  aria-label="إعادة ضبط العرض"
                  className="p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Interactive SVG Workbench Canvas */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleCanvasDrop}
            className="relative rounded-2xl border border-slate-700/80 overflow-hidden workbench-grid shadow-inner"
          >
            {/* Active Pending / Hovered Pin Helper Pill */}
            {(pendingPin || hoveredPinKey) && (
              <div className="absolute top-3 right-3 z-10 px-3.5 py-2 rounded-xl bg-slate-950/90 border border-sky-400/50 text-xs text-sky-100 backdrop-blur-md shadow-lg">
                {pendingPin ? (
                  <span>
                    بدأت السلك من:{' '}
                    <strong className="text-sky-300">
                      {getPinDisplayName(pendingPin.instanceId, pendingPin.pinId)}
                    </strong>
                    {snappedTargetPin ? (
                      <>
                        {' '}
                        ← سيتصل بـ{' '}
                        <strong className="text-emerald-300">
                          {snappedTargetPin.label}
                        </strong>
                      </>
                    ) : (
                      ' · المس المنفذ الثاني أو انقر بالفراغ للإلغاء'
                    )}
                  </span>
                ) : (
                  hoveredPinKey && (
                    <span>
                      المنفذ:{' '}
                      <strong className="text-sky-300">
                        {getPinDisplayName(
                          hoveredPinKey.split(':')[0],
                          hoveredPinKey.split(':')[1]
                        )}
                      </strong>
                    </span>
                  )
                )}
              </div>
            )}

            <svg
              ref={svgRef}
              viewBox="0 0 960 540"
              className="w-full h-[420px] sm:h-[500px] lg:h-[540px] touch-none select-none"
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY > 0 ? -0.08 : 0.08;
                setZoom((z) => Math.max(0.65, Math.min(1.85, z + delta)));
              }}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Placed Electronic Components */}
                {placedComponents.map((comp) => (
                  <CircuitComponentSvg
                    key={comp.instanceId}
                    component={comp}
                    isSelected={selectedComponentId === comp.instanceId}
                    isSimulating={isSimulating}
                    isLedOn={getLedState(comp.instanceId)}
                    isBuzzerOn={
                      comp.kind === 'buzzer' && isSimulating && isBuzzerPulsing
                    }
                    pendingPin={pendingPin}
                    highlightedPinIds={highlightedPinIds}
                    challengePinIds={challengePinSet}
                    connectedPinIds={connectedPinSet}
                    hoveredPinKey={hoveredPinKey}
                    onPinHoverChange={setHoveredPinKey}
                    onComponentPointerDown={handleComponentPointerDown}
                    onPinPointerDown={handlePinPointerDown}
                    onPinPointerUp={handlePinPointerUp}
                  />
                ))}

                {/* Connected Wires */}
                {wires.map((w) => {
                  const c1 = placedComponents.find(
                    (c) => c.instanceId === w.fromInstanceId
                  );
                  const c2 = placedComponents.find(
                    (c) => c.instanceId === w.toInstanceId
                  );
                  if (!c1 || !c2) return null;
                  const p1 = getAbsolutePinPosition(c1, w.fromPinId);
                  const p2 = getAbsolutePinPosition(c2, w.toPinId);
                  if (!p1 || !p2) return null;

                  const pathD = computeWirePath(p1, p2);
                  const isSel = selectedWireId === w.id;

                  return (
                    <g
                      key={w.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedWireId(w.id);
                        setSelectedComponentId(null);
                      }}
                      className="cursor-pointer"
                    >
                      <path
                        d={pathD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={18}
                      />
                      {isSel && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth={8}
                          strokeLinecap="round"
                          opacity={0.45}
                        />
                      )}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={w.color}
                        strokeWidth={4}
                        strokeLinecap="round"
                      />
                      <circle cx={p1.x} cy={p1.y} r={3.8} fill={w.color} />
                      <circle cx={p2.x} cy={p2.y} r={3.8} fill={w.color} />
                    </g>
                  );
                })}

                {/* Magnetic snap highlight ring when dragging near a target pin */}
                {snappedTargetPin && (
                  <g className="pointer-events-none">
                    <circle
                      cx={snappedTargetPin.x}
                      cy={snappedTargetPin.y}
                      r={13}
                      fill="rgba(16, 185, 129, 0.2)"
                      stroke="#34d399"
                      strokeWidth={2.5}
                    />
                  </g>
                )}

                {/* Active Drawing Preview Wire */}
                {pendingStartPos && pointerWorldPos && (
                  <path
                    d={computeWirePath(pendingStartPos, pointerWorldPos)}
                    fill="none"
                    stroke={selectedWireColor}
                    strokeWidth={3.5}
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                    className="pointer-events-none"
                  />
                )}

                {/* Hint Level 3 / Spotlight Guide Wire */}
                {hint3Positions && (
                  <g className="pointer-events-none">
                    <path
                      d={computeWirePath(hint3Positions.p1, hint3Positions.p2)}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={4.5}
                      strokeDasharray="8 6"
                      strokeLinecap="round"
                      className="animate-wire-dash"
                    />
                    <circle
                      cx={hint3Positions.p1.x}
                      cy={hint3Positions.p1.y}
                      r={11}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={2.2}
                    />
                    <circle
                      cx={hint3Positions.p2.x}
                      cy={hint3Positions.p2.y}
                      r={11}
                      fill="none"
                      stroke="#fbbf24"
                      strokeWidth={2.2}
                    />
                  </g>
                )}
              </g>
            </svg>

            {/* Virtual Distance Simulator Bar (Challenges 2, 3, 4 when Simulating) */}
            {challenge.hasUltrasonic && isSimulating && (
              <div className="bg-[#0C1425]/95 border-t border-slate-700/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center shrink-0">
                    <Car className="w-5 h-5 text-sky-300" />
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">
                      الجسم الافتراضي أمام حساس المسافة HC-SR04
                    </div>
                    <div className="text-sm font-bold text-white tabular-nums">
                      المسافة الحالية: {distanceCm} سم
                      {challenge.id === 2 && (
                        <span
                          className={`mr-2 text-xs font-medium ${
                            distanceCm < 20
                              ? 'text-emerald-300'
                              : 'text-slate-400'
                          }`}
                        >
                          ({distanceCm < 20 ? 'قريب — LED مضاء' : 'بعيد — LED مطفأ'})
                        </span>
                      )}
                      {challenge.id === 3 && (
                        <span
                          className={`mr-2 text-xs font-medium ${
                            distanceCm < 15
                              ? 'text-rose-300'
                              : 'text-slate-400'
                          }`}
                        >
                          (
                          {distanceCm < 15
                            ? 'إنذار نشط! صوت وإضاءة'
                            : 'آمن — لا يوجد إنذار'}
                          )
                        </span>
                      )}
                      {challenge.id === 4 && (
                        <span
                          className={`mr-2 text-xs font-medium ${
                            distanceCm > 50
                              ? 'text-emerald-300'
                              : distanceCm >= 25
                              ? 'text-amber-300'
                              : 'text-rose-300'
                          }`}
                        >
                          (
                          {distanceCm > 50
                            ? 'أخضر — مسافة آمنة'
                            : distanceCm >= 25
                            ? 'أصفر — اقترب بحذر'
                            : distanceCm < 10
                            ? 'أحمر — توقف فورًا! إنذار سريع'
                            : 'أحمر — قريب جدًا'}
                          )
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-1 max-w-sm">
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    2 سم
                  </span>
                  <input
                    type="range"
                    min={2}
                    max={100}
                    value={distanceCm}
                    onChange={(e) => setDistanceCm(Number(e.target.value))}
                    aria-label="المسافة بين الجسم والحساس بالسنتيمتر"
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    100 سم
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Zone: Mission, Easy Step Checklist, Verification & Hints (4 cols) */}
        <aside className="lg:col-span-4 space-y-4">
          {/* Live Easy Wiring Checklist */}
          <div className="rounded-2xl bg-[#111B30] border border-sky-500/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-sky-400" />
                <span>خطوات التوصيل السهل</span>
              </h3>
              <span className="text-xs font-bold text-sky-300 tabular-nums">
                {completedStepsCount} / {liveAnalysis.steps.length}
              </span>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {liveAnalysis.steps.map((step) => (
                <div
                  key={step.id}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs border transition-colors ${
                    step.done
                      ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-200'
                      : 'bg-slate-900/75 border-slate-700/70 text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        step.done ? 'text-emerald-400' : 'text-slate-600'
                      }`}
                    />
                    <span className={step.done ? 'line-through opacity-80' : ''}>
                      {step.label}
                    </span>
                  </div>

                  {!step.done && dockComponents.length === 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSpotlightStep(step.guide, step.suggestedColor)
                      }
                      title="إظهار الطرفين على اللوحة"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] font-semibold shrink-0 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>أرني</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Verification & Simulation Controls */}
          <div className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>التحقق والمحاكاة</span>
              <span className="tabular-nums">
                الأسلاك: {wires.length} · المحاولات: {attempts}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleVerifyCircuit}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display font-bold text-sm transition-all cursor-pointer min-h-[44px] ${
                  allStepsWired && !isVerified
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-[0_0_20px_rgba(56,189,248,0.45)]'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {allStepsWired && !isVerified
                    ? 'كل المسارات جاهزة — افحص الدائرة!'
                    : 'فحص الدائرة'}
                </span>
              </button>

              <button
                type="button"
                disabled={!isVerified}
                onClick={handleToggleSimulation}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-display font-bold text-sm transition-colors min-h-[44px] ${
                  !isVerified
                    ? 'bg-slate-800/60 text-slate-500 border border-slate-700/50 cursor-not-allowed'
                    : isSimulating
                    ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                }`}
              >
                {isSimulating ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>إيقاف المحاكاة</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>تشغيل المحاكاة</span>
                  </>
                )}
              </button>
            </div>

            {verification && !verification.valid && (
              <div className="rounded-xl bg-rose-950/50 border border-rose-500/40 p-3 space-y-1.5 text-xs text-rose-200">
                <div className="flex items-center gap-1.5 font-bold text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>يوجد خطأ أو نقص في التوصيل</span>
                </div>
                {verification.errors.slice(0, 3).map((err, i) => (
                  <p key={i} className="leading-relaxed">
                    {err}
                  </p>
                ))}
              </div>
            )}

            {isVerified && (
              <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/40 p-3 space-y-2 text-xs text-emerald-200">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>الدائرة صحيحة ومعتمدة!</span>
                </div>
                {isSimulating && challenge.hasUltrasonic && !hasTestedTrigger && (
                  <p className="text-sky-200">
                    حرّك منزلق المسافة بالأسفل لاقتراب الجسم واختبار استجابة
                    الدائرة.
                  </p>
                )}
                {canComplete && (
                  <button
                    type="button"
                    onClick={handleFinishAndClaim}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer"
                  >
                    <span>إتمام التحدي وتسجيل النقاط</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 3-Level Smart Hints */}
          <div className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span>التلميحات الذكية</span>
              </h3>
              <span className="text-xs text-slate-400 tabular-nums">
                المستوى {hintLevel} / 3
              </span>
            </div>

            {activeHintText && (
              <div className="rounded-xl bg-amber-950/40 border border-amber-500/35 p-3 text-xs text-amber-100 leading-relaxed">
                {activeHintText}
              </div>
            )}

            <button
              type="button"
              disabled={hintLevel >= 3}
              onClick={handleRequestHint}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                hintLevel >= 3
                  ? 'bg-slate-800/50 text-slate-500 border border-slate-800 cursor-not-allowed'
                  : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-400/35 cursor-pointer'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>
                {hintLevel === 0
                  ? 'اطلب التلميح الأول (-10 نقاط)'
                  : hintLevel === 1
                  ? 'اطلب التلميح الثاني (-10 نقاط)'
                  : hintLevel === 2
                  ? 'إظهار مسار التوصيل مؤقتًا (-10 نقاط)'
                  : 'تم استخدام جميع التلميحات'}
              </span>
            </button>
          </div>

          {/* Mission & Pin Reference */}
          <details className="rounded-2xl bg-[#111B30] border border-slate-700/70 p-4 text-xs text-slate-200">
            <summary className="font-display font-bold text-sm text-sky-300 cursor-pointer select-none">
              المهمة ودليل المداخل (Digital / 5V / GND)
            </summary>
            <div className="mt-3 space-y-2 leading-relaxed border-t border-slate-800 pt-2.5">
              <p className="text-slate-300">{challenge.missionText}</p>
              {challenge.triggerDistanceLabel && (
                <p className="text-sky-300">
                  سلوك الدائرة: {challenge.triggerDistanceLabel}
                </p>
              )}
              <p>
                <strong className="text-sky-300 font-mono-tech">D2 – D13:</strong>{' '}
                مداخل الديجيتال للتحكم بالقطع (تشغيل وإيقاف الإشارة للمصابيح والحساس والجرس).
              </p>
              <p>
                <strong className="text-rose-300 font-mono-tech">5V:</strong>{' '}
                يزوّد الحساسات بالطاقة المستمرة (مثل طرف VCC في HC-SR04).
              </p>
              <p>
                <strong className="text-slate-100 font-mono-tech">GND:</strong>{' '}
                القطب السالب الأرضي الذي يغلق الدائرة الكهربائية لتعمل القطع.
              </p>
            </div>
          </details>

          {showCodeModal && (
            <div className="rounded-2xl bg-[#0B1220] border border-slate-700/80 p-4">
              <div className="text-xs font-semibold text-sky-300 mb-2">
                البرنامج المحمّل على Arduino Uno
              </div>
              <pre
                dir="ltr"
                className="text-xs font-mono-tech text-slate-200 overflow-x-auto leading-relaxed"
              >
                {challenge.arduinoCode}
              </pre>
            </div>
          )}
        </aside>
      </div>

      {/* Educational Victory Celebration Modal */}
      {completionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تهنئة إتمام التحدي"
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
                  أحسنت يا بطل الهندسة!
                </h3>
              </div>

              {/* Educational Encouraging Message */}
              <div className="rounded-2xl bg-sky-500/10 border border-sky-400/30 p-4 text-sm text-slate-100 leading-relaxed space-y-2">
                <p>{challenge.victoryPraise}</p>
                <p className="text-xs text-amber-200 font-medium">
                  {completionModal.firstTryBonus
                    ? 'تفوّق رائع: دقة عالية من المحاولة الأولى دون الحاجة لتلميحات!'
                    : completionModal.withinTimeLimit
                    ? 'سرعة وإتقان: أنهيت التحدي بتركيز عالٍ قبل انتهاء المؤقت!'
                    : 'قيمة تربوية عظيمة: الإصرار والمحاولة والتعلّم من كل خطوة هي طريق العلماء والمخترعين.'}
                </p>
              </div>

              {/* Stats Summary */}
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

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const payload = completionModal;
                    setCompletionModal(null);
                    onCompleteChallenge(payload);
                  }}
                  className="flex-1 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer min-h-[46px]"
                >
                  المتابعة وتسجيل الإنجاز
                </button>
                <button
                  type="button"
                  onClick={() => setCompletionModal(null)}
                  className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 font-display font-semibold text-sm transition-colors cursor-pointer min-h-[46px]"
                >
                  متابعة التجربة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
