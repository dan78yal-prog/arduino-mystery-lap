export type AppScreen = 'welcome' | 'journey' | 'cards' | 'workbench' | 'victory';

export type DifficultyLevel =
  | 'مبتدئ جدًا'
  | 'مبتدئ'
  | 'مبتدئ متقدم'
  | 'متوسط';

export type ChallengeMode = 'circuit' | 'blocks';

export type BlockCategory = 'setup' | 'loop' | 'sensor' | 'logic' | 'output';

export interface BlockCodingItem {
  id: string;
  label: string;
  codeLine: string;
  category: BlockCategory;
}

export interface BlockCodingMission {
  id: number;
  title: string;
  description: string;
  hint: string;
  successNote: string;
  correctOrder: string[];
  blocks: BlockCodingItem[];
  mismatchAdvice: Record<string, string>;
}

export type ComponentKind =
  | 'arduino_uno'
  | 'led_red'
  | 'led_green'
  | 'led_yellow'
  | 'resistor_220'
  | 'ultrasonic_hcsr04'
  | 'buzzer';

export type PinRole =
  | 'power_5v'
  | 'ground'
  | 'digital'
  | 'analog'
  | 'anode'
  | 'cathode'
  | 'resistor_a'
  | 'resistor_b'
  | 'trig'
  | 'echo'
  | 'vcc'
  | 'buzzer_pos'
  | 'buzzer_neg';

export interface ComponentPin {
  id: string;
  label: string;
  dx: number;
  dy: number;
  role: PinRole;
}

export interface ComponentSpec {
  kind: ComponentKind;
  nameAr: string;
  shortDescAr: string;
  width: number;
  height: number;
  pins: ComponentPin[];
}

export interface WorkspaceComponent {
  instanceId: string;
  kind: ComponentKind;
  label: string;
  x: number;
  y: number;
  placed: boolean;
  rotation: 0 | 90;
}

export type WireColor =
  | '#ef4444'
  | '#0f172a'
  | '#0ea5e9'
  | '#f59e0b'
  | '#10b981'
  | '#a855f7';

export interface Wire {
  id: string;
  fromInstanceId: string;
  fromPinId: string;
  toInstanceId: string;
  toPinId: string;
  color: WireColor;
}

export interface HintVisualGuide {
  fromInstanceId: string;
  fromPinId: string;
  toInstanceId: string;
  toPinId: string;
  label: string;
}

export interface WiringStepStatus {
  id: string;
  label: string;
  done: boolean;
  guide: HintVisualGuide;
  suggestedColor: WireColor;
}

export interface VerificationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  completedCount: number;
  totalRequiredCount: number;
  hint2Message: string;
  hint3Guide: HintVisualGuide | null;
  voiceErrorClip: string;
  steps: WiringStepStatus[];
}

export interface ChallengeComponentBlueprint {
  instanceId: string;
  kind: ComponentKind;
  label: string;
}

export interface ChallengeDefinition {
  id: number;
  kind: ChallengeMode;
  title: string;
  projectName: string;
  level: DifficultyLevel;
  timeLimitSeconds: number;
  missionText: string;
  mentorIntroVoice: string;
  victoryPraise: string;
  components: ChallengeComponentBlueprint[];
  componentSummaryAr: string[];
  requiredPinIds: string[];
  hint1: string;
  badgeTitle: string;
  badgeSubtitle: string;
  hasUltrasonic: boolean;
  triggerDistanceLabel?: string;
  arduinoCode: string;
  blockMissions?: BlockCodingMission[];
}

export interface ChallengeProgress {
  challengeId: number;
  completed: boolean;
  score: number;
  attempts: number;
  hintsUsed: number;
  timeSeconds: number;
  timeLimitSeconds?: number;
  withinTimeLimit?: boolean;
  firstTryBonus: boolean;
}

export interface HeroRecord {
  studentId: string;
  name: string;
  totalScore: number;
  completedCount: number;
  totalChallenges: number;
  totalTimeSeconds: number;
  latestBadge: string;
  updatedAt: number;
}
