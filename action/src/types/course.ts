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

export interface QuizItem {
  id: string;
  number: number;
  question: string;
  answer: string;
  isPractical: boolean;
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
