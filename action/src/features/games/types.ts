export type GameGenre = 'restoration' | 'point-and-click' | 'puzzle' | 'simulator';

export interface BaseModuleGame {
  moduleId: string;
  title: string;
  subtitle: string;
  genre: GameGenre;
  genreLabel: string;
  briefing: string;
  clientQuote: string;
  takeaways: string[];
  estimatedMinutes: number;
  externalLink?: {
    label: string;
    href: string;
    external?: boolean;
  };
}

/* ==================== RESTORATION BENCH ==================== */

export type RestorationArtworkId =
  | 'ground-strap'
  | 'battery-terminals'
  | 'taillight-board'
  | 'harness-sill'
  | 'haldex-mesh'
  | 'cowl-drain'
  | 'radiator-sandwich'
  | 'motor-commutator';

export interface RestorationMeterDef {
  id: string;
  label: string;
  unit: string;
  startValue: number;
  targetValue: number;
  decimals: number;
  goodDirection: 'down' | 'up';
  thresholdNote?: string;
}

export interface RestorationToolDef {
  id: string;
  label: string;
  shortDesc: string;
  iconKey:
    | 'wrench'
    | 'spray'
    | 'brush'
    | 'sander'
    | 'cut'
    | 'crimp'
    | 'heat'
    | 'grease'
    | 'drain'
    | 'air'
    | 'ohm'
    | 'tape'
    | 'acid'
    | 'water'
    | 'screwdriver'
    | 'parts';
  isTrap?: boolean;
  trapMessage?: string;
  sound?: 'click' | 'spray' | 'scrub' | 'probe';
}

export interface RestorationStepDef {
  id: string;
  title: string;
  instruction: string;
  kind: 'action' | 'scrub';
  toolId: string;
  doneFeedback: string;
  scrubRadius?: number;
  scrubTargetPct?: number;
}

export interface RestorationBonusQuiz {
  prompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface RestorationGameConfig extends BaseModuleGame {
  genre: 'restoration';
  artworkId: RestorationArtworkId;
  dirtColor: string;
  dirtSecondaryColor: string;
  dirtLabel: string;
  meters: RestorationMeterDef[];
  tools: RestorationToolDef[];
  steps: RestorationStepDef[];
  finalButtonLabel: string;
  finalSuccessText: string;
  bonusQuiz?: RestorationBonusQuiz;
}

/* ==================== POINT AND CLICK ==================== */

export type SceneId =
  | 'cop-engine'
  | 'door-harness'
  | 'dash-alarm'
  | 'field-hacks'
  | 'diesel-syringes'
  | 'turbo-smoke'
  | 'used-car';

export interface PacToolDef {
  id: string;
  label: string;
  shortDesc: string;
  iconKey: 'eye' | 'meter' | 'scope' | 'smoke' | 'paint' | 'obd' | 'temp' | 'lamp' | 'syringe' | 'wrench';
  isRepair?: boolean;
}

export interface PacHotspotInteraction {
  readingTitle: string;
  readingValue: string;
  status: 'normal' | 'warning' | 'clue' | 'danger';
  log: string;
  revealsClue?: string;
  visualTag?: string;
}

export interface PacHotspotDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  isCulprit?: boolean;
  repairFeedback?: string;
  wrongRepairFeedback?: string;
  defaultReaction: PacHotspotInteraction;
  reactions: Record<string, PacHotspotInteraction>;
}

export interface PacVerdictDef {
  prompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface PointAndClickGameConfig extends BaseModuleGame {
  genre: 'point-and-click';
  sceneId: SceneId;
  sceneCaption: string;
  tools: PacToolDef[];
  hotspots: PacHotspotDef[];
  requiredClues: number;
  goalMode: 'repair-hotspot' | 'verdict';
  verdict?: PacVerdictDef;
  winHint: string;
}

/* ==================== INTERACTIVE PUZZLE ==================== */

export interface WirePinDef {
  id: string;
  label: string;
  sub?: string;
  color: string;
}

export interface WirePatchRound {
  kind: 'wire-patch';
  title: string;
  instruction: string;
  leftTitle: string;
  rightTitle: string;
  leftPins: WirePinDef[];
  rightPins: WirePinDef[];
  solution: Record<string, string>;
  wireLabels?: Record<string, string>;
  wrongExplanation: Record<string, string>;
  successFeedback: string;
}

export interface SequenceStepDef {
  id: string;
  label: string;
  sub?: string;
  dangerNote: string;
}

export interface SequenceRound {
  kind: 'sequence';
  title: string;
  instruction: string;
  steps: SequenceStepDef[]; // shuffled on render
  correctOrder: string[];
  successFeedback: string;
}

export interface CalibrationControlDef {
  id: string;
  label: string;
  type: 'toggle' | 'slider';
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  initial: number;
  targetMin: number;
  targetMax: number;
  effectNote?: string;
}

export interface CalibrationGaugeDef {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  idealMin: number;
  idealMax: number;
  formulaKey: string;
}

export interface CalibrationRound {
  kind: 'calibration';
  title: string;
  instruction: string;
  scenarioTag: string;
  controls: CalibrationControlDef[];
  gauges: CalibrationGaugeDef[];
  successFeedback: string;
}

export interface ForensicQuestionDef {
  id: string;
  title: string;
  prompt: string;
  diagramTitle: string;
  diagramLines: { label: string; value: string; tone?: 'neutral' | 'warn' | 'bad' | 'good' }[];
  options: {
    id: string;
    label: string;
    sub?: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface ForensicRound {
  kind: 'forensic';
  title: string;
  instruction: string;
  questions: ForensicQuestionDef[];
}

export type PuzzleRound = WirePatchRound | SequenceRound | CalibrationRound | ForensicRound;

export interface PuzzleGameConfig extends BaseModuleGame {
  genre: 'puzzle';
  rounds: PuzzleRound[];
}

/* ==================== SIMULATOR MISSION ==================== */

export type SimulatorKind =
  | 'fuel-trims'
  | 'hunt-can'
  | 'car-3d'
  | 'garage-sim'
  | 'xray'
  | 'mistakes'
  | 'workbench'
  | 'oscilloscope';

export interface SimulatorCheckQuestion {
  id: string;
  prompt: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
}

export interface SimulatorMissionConfig extends BaseModuleGame {
  genre: 'simulator';
  simulator: SimulatorKind;
  initialProps?: Record<string, string>;
  objectives: string[];
  checkQuestions: SimulatorCheckQuestion[];
  fullPageRoute: string;
  fullPageLabel: string;
}

export type ModuleGameConfig =
  | RestorationGameConfig
  | PointAndClickGameConfig
  | PuzzleGameConfig
  | SimulatorMissionConfig;
