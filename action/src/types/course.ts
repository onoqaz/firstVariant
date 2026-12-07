export interface CourseImage {
  alt: string;
  src: string;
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
