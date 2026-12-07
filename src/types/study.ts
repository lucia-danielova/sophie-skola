export type SubjectCode =
  | 'MAT'
  | 'SJL'
  | 'ANJ'
  | 'FYZ'
  | 'CHE'
  | 'BIO'
  | 'DEJ'
  | 'GEG'
  | 'OBN'
  | 'INF'
  | 'ETV'
  | 'VUM'
  | 'VYV'
  | 'HUV'
  | 'THD'
  | 'TSV';

export interface SubjectInfo {
  code: SubjectCode;
  name: string;
  teacher: string;
  isCoreStudy: boolean;
  needsDyscalculiaSupport: boolean;
}

export type StudyMode = 'plan' | 'notes' | 'flashcards' | 'quiz' | 'tutor';
export type AppSection = 'today' | 'units' | 'packs' | 'cheatsheets' | 'teacher' | 'profile';
export type TeacherMode = 'explain' | 'practice' | 'homework' | 'quiz';

export type FlashcardConfidence = 'new' | 'hard' | 'learning' | 'mastered';

export interface ThematicUnit {
  id: string;
  subjectCode: SubjectCode;
  title: string;
  summary: string;
  lessons: string[];
  createdAtIso: string;
  source: 'edupage' | 'svp' | 'manual';
}

export interface HomePlanStep {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  targetMode: 'notes' | 'flashcards' | 'quiz' | 'tutor';
  completed: boolean;
}

export interface SourceAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  previewDataUrl?: string;
  textExcerpt?: string;
}

export interface SourceSection {
  id: string;
  label: string;
  excerpt: string;
}

export interface KeyPoint {
  id: string;
  heading: string;
  explanation: string;
  stepByStep?: string[];
  realLifeAnalogy?: string;
  memoryTip?: string;
  watchOut?: string;
  sourceRef: string;
  understood: boolean;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  sourceRef: string;
  confidence: FlashcardConfidence;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceRef: string;
}

export interface FillBlankItem {
  id: string;
  sentenceBefore: string;
  answer: string;
  sentenceAfter: string;
  hint?: string;
  sourceRef: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface QuizHistoryEntry {
  dateIso: string;
  score: number;
  total: number;
  mode: 'mcq' | 'fill';
}

export interface StudyPack {
  id: string;
  title: string;
  subjectCode: SubjectCode;
  unitId?: string;
  lessonDateIso: string;
  summary: string;
  createdAtIso: string;
  homePlan: HomePlanStep[];
  attachments: SourceAttachment[];
  sourceSections: SourceSection[];
  keyPoints: KeyPoint[];
  flashcards: Flashcard[];
  quizQuestions: QuizQuestion[];
  fillBlanks: FillBlankItem[];
  quizHistory: QuizHistoryEntry[];
  tutorHistory: TutorMessage[];
}

export interface AttachmentUploadPayload {
  name: string;
  mimeType: string;
  dataBase64?: string;
  textContent?: string;
  sizeBytes: number;
}
