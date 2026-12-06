import {
  type Flashcard,
  type FlashcardConfidence,
  type HomePlanStep,
  type QuizQuestion,
  type SourceAttachment,
  type StudyPack,
  type SubjectCode,
  type ThematicUnit,
} from '../types/study';
import { SOPHIA_SUBJECTS } from '../data/sophiaTimetable';

export const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024; // 12 MB

export function normalizeSlovakAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,;:!?()„“"']/g, '')
    .replace(/\s+/g, ' ');
}

export function checkFillBlankAnswer(
  userInput: string,
  expectedAnswer: string,
): { isCorrect: boolean; exactMatch: boolean } {
  const trimmedUser = userInput.trim();
  if (!trimmedUser) {
    return { isCorrect: false, exactMatch: false };
  }

  const variants = expectedAnswer
    .split(/[;/]/)
    .map((v) => v.trim())
    .filter(Boolean);

  const normalizedUser = normalizeSlovakAnswer(trimmedUser);
  for (const variant of variants) {
    if (trimmedUser.toLowerCase() === variant.toLowerCase()) {
      return { isCorrect: true, exactMatch: true };
    }
    if (normalizeSlovakAnswer(variant) === normalizedUser) {
      return { isCorrect: true, exactMatch: false };
    }
  }
  return { isCorrect: false, exactMatch: false };
}

export interface PackMasteryStats {
  percent: number;
  masteredPoints: number;
  totalPoints: number;
  masteredCards: number;
  totalCards: number;
  completedPlanSteps: number;
  totalPlanSteps: number;
  latestQuizPercent: number | null;
}

export function calculatePackMastery(pack: StudyPack): PackMasteryStats {
  const totalPoints = pack.keyPoints.length;
  const masteredPoints = pack.keyPoints.filter((p) => p.understood).length;

  const totalCards = pack.flashcards.length;
  const masteredCards = pack.flashcards.filter((c) => c.confidence === 'mastered').length;
  const cardScoreSum = pack.flashcards.reduce((sum, c) => {
    if (c.confidence === 'mastered') return sum + 1;
    if (c.confidence === 'learning') return sum + 0.5;
    return sum;
  }, 0);

  const totalPlanSteps = pack.homePlan.length;
  const completedPlanSteps = pack.homePlan.filter((s) => s.completed).length;

  const pointRatio = totalPoints > 0 ? masteredPoints / totalPoints : 0;
  const cardRatio = totalCards > 0 ? cardScoreSum / totalCards : 0;

  const latestQuiz =
    pack.quizHistory.length > 0 ? pack.quizHistory[pack.quizHistory.length - 1] : null;
  const latestQuizPercent =
    latestQuiz && latestQuiz.total > 0
      ? Math.round((latestQuiz.score / latestQuiz.total) * 100)
      : null;

  let weighted = 0;
  if (latestQuizPercent !== null) {
    weighted = pointRatio * 0.4 + cardRatio * 0.4 + (latestQuizPercent / 100) * 0.2;
  } else {
    weighted = pointRatio * 0.5 + cardRatio * 0.5;
  }

  return {
    percent: Math.min(100, Math.max(0, Math.round(weighted * 100))),
    masteredPoints,
    totalPoints,
    masteredCards,
    totalCards,
    completedPlanSteps,
    totalPlanSteps,
    latestQuizPercent,
  };
}

const CONFIDENCE_PRIORITY: Record<FlashcardConfidence, number> = {
  hard: 0,
  new: 1,
  learning: 2,
  mastered: 3,
};

export function filterFlashcardsForReview(
  cards: Flashcard[],
  onlyDifficult: boolean,
): Flashcard[] {
  if (!onlyDifficult) {
    return [...cards];
  }
  return cards
    .filter((c) => c.confidence !== 'mastered')
    .sort((a, b) => CONFIDENCE_PRIORITY[a.confidence] - CONFIDENCE_PRIORITY[b.confidence]);
}

export function updateFlashcardConfidence(
  cards: Flashcard[],
  cardId: string,
  confidence: FlashcardConfidence,
): Flashcard[] {
  return cards.map((card) => (card.id === cardId ? { ...card, confidence } : card));
}

export function shuffleItems<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function gradeQuizAttempt(
  questions: QuizQuestion[],
  answers: Record<string, number>,
): { score: number; total: number; percent: number; missedIds: string[] } {
  const total = questions.length;
  let score = 0;
  const missedIds: string[] = [];

  for (const q of questions) {
    if (answers[q.id] === q.correctIndex) {
      score += 1;
    } else {
      missedIds.push(q.id);
    }
  }

  const percent = total > 0 ? Math.round((score / total) * 100) : 0;
  return { score, total, percent, missedIds };
}

export function validateAttachmentFile(file: {
  name: string;
  type: string;
  size: number;
}): { valid: boolean; error?: string; kind?: 'image' | 'pdf' | 'text' } {
  if (file.size <= 0) {
    return { valid: false, error: `Súbor „${file.name}“ je prázdny.` };
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return {
      valid: false,
      error: `Súbor „${file.name}“ je príliš veľký (max. 12 MB). Skús ho odfotiť po stranách.`,
    };
  }

  const lowerName = file.name.toLowerCase();
  if (
    file.type === 'image/jpeg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    /\.(jpe?g|png|webp)$/.test(lowerName)
  ) {
    return { valid: true, kind: 'image' };
  }
  if (file.type === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return { valid: true, kind: 'pdf' };
  }
  if (
    file.type === 'text/plain' ||
    file.type === 'text/markdown' ||
    /\.(txt|md)$/.test(lowerName)
  ) {
    return { valid: true, kind: 'text' };
  }

  return {
    valid: false,
    error: `Formát súboru „${file.name}“ zatiaľ nepodporujeme. Nahraj fotku (JPG, PNG, WEBP), PDF alebo textový súbor (TXT, MD).`,
  };
}

export function normalizeSubjectCode(
  input: unknown,
  fallback: SubjectCode = 'MAT',
): SubjectCode {
  if (typeof input === 'string') {
    const upper = input.trim().toUpperCase();
    if (upper in SOPHIA_SUBJECTS) {
      return upper as SubjectCode;
    }
    const normInput = normalizeSlovakAnswer(input);
    for (const info of Object.values(SOPHIA_SUBJECTS)) {
      if (
        normalizeSlovakAnswer(info.name) === normInput ||
        normInput.includes(normalizeSlovakAnswer(info.name))
      ) {
        return info.code;
      }
    }
  }
  return fallback;
}

const VALID_PLAN_TARGETS = new Set<HomePlanStep['targetMode']>([
  'notes',
  'flashcards',
  'quiz',
  'tutor',
]);

export function buildDefaultHomePlan(title: string): HomePlanStep[] {
  return [
    {
      id: 'step-1',
      title: 'Pokojné prečítanie po krokoch',
      description: `Prejdi si poznámky k téme „${title}“ a odškrtni každý bod, ktorému rozumieš.`,
      durationMinutes: 6,
      targetMode: 'notes',
      completed: false,
    },
    {
      id: 'step-2',
      title: 'Rýchle kartičky nahlas',
      description: 'Otoč každú kartičku a skús odpoveď povedať najprv vlastnými slovami.',
      durationMinutes: 5,
      targetMode: 'flashcards',
      completed: false,
    },
    {
      id: 'step-3',
      title: 'Krátky test bez časového stresu',
      description: 'Over si učivo v kvíze a doplňovačke. Ak sa pomýliš, zopakuj si len chyby.',
      durationMinutes: 6,
      targetMode: 'quiz',
      completed: false,
    },
    {
      id: 'step-4',
      title: 'Krátke vyskúšanie s doučovateľkou',
      description: 'Nechaj sa vyskúšať 2 otázkami alebo si nechaj vysvetliť najťažší bod jednoduchšie.',
      durationMinutes: 4,
      targetMode: 'tutor',
      completed: false,
    },
  ];
}

export function normalizeGeneratedStudyPack(
  raw: Record<string, unknown>,
  meta: {
    attachments: SourceAttachment[];
    fallbackTitle?: string;
    fallbackSubjectCode?: SubjectCode;
    unitId?: string;
    lessonDateIso?: string;
  },
): StudyPack {
  const id = `pack-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const title =
    typeof raw.title === 'string' && raw.title.trim().length > 0
      ? raw.title.trim()
      : meta.fallbackTitle?.trim() || 'Poznámky zo zošita';

  const subjectCode = normalizeSubjectCode(
    raw.subjectCode ?? raw.subject,
    meta.fallbackSubjectCode ?? 'MAT',
  );
  const summary =
    typeof raw.summary === 'string' && raw.summary.trim().length > 0
      ? raw.summary.trim()
      : 'Učebný plán a precvičenie pripravené presne podľa tvojho zošita.';

  const rawPlan = Array.isArray(raw.homePlan) ? raw.homePlan : [];
  const parsedPlan: HomePlanStep[] = rawPlan
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s, idx) => {
      const target =
        typeof s.targetMode === 'string' &&
        VALID_PLAN_TARGETS.has(s.targetMode as HomePlanStep['targetMode'])
          ? (s.targetMode as HomePlanStep['targetMode'])
          : (['notes', 'flashcards', 'quiz', 'tutor'][idx % 4] as HomePlanStep['targetMode']);
      const mins =
        typeof s.durationMinutes === 'number' && s.durationMinutes >= 2 && s.durationMinutes <= 30
          ? Math.round(s.durationMinutes)
          : 5;
      return {
        id: typeof s.id === 'string' && s.id.trim() ? s.id.trim() : `step-${idx + 1}`,
        title:
          typeof s.title === 'string' && s.title.trim()
            ? s.title.trim()
            : `Krok ${idx + 1}`,
        description: typeof s.description === 'string' ? s.description.trim() : '',
        durationMinutes: mins,
        targetMode: target,
        completed: false,
      };
    })
    .filter((s) => s.description.length > 0);

  const homePlan = parsedPlan.length > 0 ? parsedPlan : buildDefaultHomePlan(title);

  const rawSections = Array.isArray(raw.sourceSections) ? raw.sourceSections : [];
  const sourceSections = rawSections
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s, idx) => ({
      id: typeof s.id === 'string' && s.id.trim() ? s.id.trim() : `sec-${idx + 1}`,
      label:
        typeof s.label === 'string' && s.label.trim() ? s.label.trim() : `Časť ${idx + 1}`,
      excerpt: typeof s.excerpt === 'string' ? s.excerpt.trim() : '',
    }))
    .filter((s) => s.excerpt.length > 0);

  const rawKeyPoints = Array.isArray(raw.keyPoints) ? raw.keyPoints : [];
  const keyPoints = rawKeyPoints
    .filter((k): k is Record<string, unknown> => Boolean(k && typeof k === 'object'))
    .map((k, idx) => {
      const steps = Array.isArray(k.stepByStep)
        ? k.stepByStep.filter((st): st is string => typeof st === 'string' && st.trim().length > 0)
        : undefined;
      return {
        id: typeof k.id === 'string' && k.id.trim() ? k.id.trim() : `kp-${idx + 1}`,
        heading:
          typeof k.heading === 'string' && k.heading.trim()
            ? k.heading.trim()
            : `Kľúčový bod ${idx + 1}`,
        explanation: typeof k.explanation === 'string' ? k.explanation.trim() : '',
        stepByStep: steps && steps.length > 0 ? steps : undefined,
        realLifeAnalogy:
          typeof k.realLifeAnalogy === 'string' && k.realLifeAnalogy.trim()
            ? k.realLifeAnalogy.trim()
            : undefined,
        memoryTip:
          typeof k.memoryTip === 'string' && k.memoryTip.trim() ? k.memoryTip.trim() : undefined,
        watchOut:
          typeof k.watchOut === 'string' && k.watchOut.trim() ? k.watchOut.trim() : undefined,
        sourceRef:
          typeof k.sourceRef === 'string' && k.sourceRef.trim() ? k.sourceRef.trim() : 'Zo zošita',
        understood: false,
      };
    })
    .filter((k) => k.explanation.length > 0);

  const rawFlashcards = Array.isArray(raw.flashcards) ? raw.flashcards : [];
  const flashcards = rawFlashcards
    .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === 'object'))
    .map((f, idx) => ({
      id: typeof f.id === 'string' && f.id.trim() ? f.id.trim() : `fc-${idx + 1}`,
      front: typeof f.front === 'string' ? f.front.trim() : '',
      back: typeof f.back === 'string' ? f.back.trim() : '',
      hint: typeof f.hint === 'string' && f.hint.trim() ? f.hint.trim() : undefined,
      sourceRef:
        typeof f.sourceRef === 'string' && f.sourceRef.trim() ? f.sourceRef.trim() : 'Zo zošita',
      confidence: 'new' as FlashcardConfidence,
    }))
    .filter((f) => f.front.length > 0 && f.back.length > 0);

  const rawQuiz = Array.isArray(raw.quizQuestions) ? raw.quizQuestions : [];
  const quizQuestions = rawQuiz
    .filter((q): q is Record<string, unknown> => Boolean(q && typeof q === 'object'))
    .map((q, idx) => {
      const options = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
        : [];
      const rawIdx = typeof q.correctIndex === 'number' ? Math.trunc(q.correctIndex) : 0;
      const correctIndex =
        options.length > 0 ? Math.min(options.length - 1, Math.max(0, rawIdx)) : 0;
      return {
        id: typeof q.id === 'string' && q.id.trim() ? q.id.trim() : `qz-${idx + 1}`,
        question: typeof q.question === 'string' ? q.question.trim() : '',
        options,
        correctIndex,
        explanation: typeof q.explanation === 'string' ? q.explanation.trim() : '',
        sourceRef:
          typeof q.sourceRef === 'string' && q.sourceRef.trim() ? q.sourceRef.trim() : 'Zo zošita',
      };
    })
    .filter((q) => q.question.length > 0 && q.options.length >= 2);

  const rawFill = Array.isArray(raw.fillBlanks) ? raw.fillBlanks : [];
  const fillBlanks = rawFill
    .filter((fb): fb is Record<string, unknown> => Boolean(fb && typeof fb === 'object'))
    .map((fb, idx) => ({
      id: typeof fb.id === 'string' && fb.id.trim() ? fb.id.trim() : `fb-${idx + 1}`,
      sentenceBefore: typeof fb.sentenceBefore === 'string' ? fb.sentenceBefore : '',
      answer: typeof fb.answer === 'string' ? fb.answer.trim() : '',
      sentenceAfter: typeof fb.sentenceAfter === 'string' ? fb.sentenceAfter : '',
      hint: typeof fb.hint === 'string' && fb.hint.trim() ? fb.hint.trim() : undefined,
      sourceRef:
        typeof fb.sourceRef === 'string' && fb.sourceRef.trim()
          ? fb.sourceRef.trim()
          : 'Zo zošita',
    }))
    .filter((fb) => fb.answer.length > 0);

  return {
    id,
    title,
    subjectCode,
    unitId: meta.unitId,
    lessonDateIso: meta.lessonDateIso || new Date().toISOString().slice(0, 10),
    summary,
    createdAtIso: new Date().toISOString(),
    homePlan,
    attachments: meta.attachments,
    sourceSections,
    keyPoints,
    flashcards,
    quizQuestions,
    fillBlanks,
    quizHistory: [],
    tutorHistory: [],
  };
}

export function normalizeParsedEdupageUnits(
  rawUnits: unknown,
  fallbackSubjectCode: SubjectCode,
): ThematicUnit[] {
  if (!Array.isArray(rawUnits)) return [];
  const now = new Date().toISOString();
  return rawUnits
    .filter((u): u is Record<string, unknown> => Boolean(u && typeof u === 'object'))
    .map((u, idx) => {
      const lessons = Array.isArray(u.lessons)
        ? u.lessons.filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
        : [];
      return {
        id: `unit-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        subjectCode: normalizeSubjectCode(u.subjectCode ?? u.subject, fallbackSubjectCode),
        title:
          typeof u.title === 'string' && u.title.trim()
            ? u.title.trim()
            : `Tematický celok ${idx + 1}`,
        summary: typeof u.summary === 'string' ? u.summary.trim() : '',
        lessons,
        createdAtIso: now,
        source: 'edupage' as const,
      };
    })
    .filter((u) => u.title.length > 0);
}

/**
 * Safe single-step arithmetic evaluator for Sophia's dyscalculia calculator helper.
 * Accepts comma or dot decimals (e.g. "2,5", "10.5").
 */
export function evaluateSafeArithmetic(
  leftRaw: string,
  op: '+' | '-' | '*' | '/',
  rightRaw: string,
): { ok: true; value: number; formatted: string } | { ok: false; error: string } {
  const left = Number(leftRaw.trim().replace(',', '.'));
  const right = Number(rightRaw.trim().replace(',', '.'));

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return { ok: false, error: 'Zadaj prosím platné čísla (napr. 12 alebo 2,5).' };
  }

  let value = 0;
  if (op === '+') value = left + right;
  else if (op === '-') value = left - right;
  else if (op === '*') value = left * right;
  else if (op === '/') {
    if (right === 0) {
      return { ok: false, error: 'Nulou sa nedá deliť.' };
    }
    value = left / right;
  }

  const rounded = Math.round(value * 10000) / 10000;
  const formatted = String(rounded).replace('.', ',');
  return { ok: true, value: rounded, formatted };
}

export function pluralSk(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const abs = Math.abs(count);
  if (abs === 1) return `${count} ${one}`;
  if (abs >= 2 && abs <= 4) return `${count} ${few}`;
  return `${count} ${many}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}
