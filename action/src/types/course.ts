export interface CourseImage {
  alt: string;
  src: string;
}

export interface SubchapterQuestionOption {
  id: string;
  text: string;
  feedback: string;
}

export interface SubchapterQuestionAnchors {
  norms?: string;
  mnemonic?: string;
  trap?: string;
  contrast?: QuizContrast;
}

export type SubchapterQuestionKind = 'mcq' | 'numeric' | 'visual' | 'order';

export interface SubchapterQuestion {
  id: string;
  kind: SubchapterQuestionKind;
  prompt: string;
  explanation: string;
  anchors?: SubchapterQuestionAnchors;
  options?: SubchapterQuestionOption[];
  correctOptionId?: string;
  numericAnswer?: number;
  numericTolerance?: number;
  numericUnit?: string;
  formulaHint?: string;
  visualChallengeId?: string;
  orderSteps?: { id: string; text: string }[];
  correctOrder?: string[];
}

export interface SubchapterRiddle {
  symptom: string;
  question: string;
  answer: string;
}

export interface SubchapterDeepDive {
  kind: 'physics' | 'vendors' | 'history';
  title: string;
  content: string;
}

export interface RealWorkOrder {
  car: string;
  mileage: string;
  rewardRub: number;
  complaint: string;
  liveData: { param: string; value: string; norm: string; bad?: boolean }[];
  wastedFix: string;
  rootCause: string;
  decisiveMeasure: string;
}

export interface ModuleConnectionRef {
  moduleId: string;
  topic: string;
}

export interface ModuleConnections {
  prereqs: ModuleConnectionRef[];
  next: ModuleConnectionRef[];
}

export interface ModuleSubchapter {
  id: string;
  index: number;
  title: string;
  content: string;
  readingMinutes: number;
  riddle: SubchapterRiddle;
  deepDives: SubchapterDeepDive[];
  questions: SubchapterQuestion[];
}

export interface CourseModule {
  id: string;
  file: string;
  fullTitle: string;
  shortTitle: string;
  summary: string;
  level: 1 | 2 | 3;
  track: string;
  words: number;
  readingMinutes: number;
  images: CourseImage[];
  content: string;
  workOrder: RealWorkOrder;
  connections: ModuleConnections;
  subchapters: ModuleSubchapter[];
}

export type QuizFormatTag = 'error-hunt' | 'contrast' | 'case' | 'theory';

export interface QuizContrast {
  left: string;
  right: string;
}

export interface QuizItem {
  id: string;
  number: number;
  question: string;
  answer: string;
  isPractical: boolean;
  formatTag: QuizFormatTag;
  hint?: string;
  norms?: string;
  mnemonic?: string;
  trap?: string;
  contrast?: QuizContrast;
  extractedNorms: string[];
  image?: CourseImage;
  hasRichAnchors: boolean;
}

export interface ModuleQuiz {
  moduleId: string;
  title: string;
  items: QuizItem[];
}

export interface BlindCase {
  id: string;
  number: number;
  complaint: string;
  dtc: string;
  liveData: string;
  measurements: string[];
  diagnosis: string;
  logic: string;
  rootCause: string;
}
