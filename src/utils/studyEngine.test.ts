import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDefaultHomePlan,
  calculatePackMastery,
  checkFillBlankAnswer,
  evaluateSafeArithmetic,
  filterFlashcardsForReview,
  formatBytes,
  gradeQuizAttempt,
  normalizeGeneratedStudyPack,
  normalizeParsedEdupageUnits,
  normalizeSlovakAnswer,
  normalizeSubjectCode,
  pluralSk,
  shuffleItems,
  updateFlashcardConfidence,
  validateAttachmentFile,
} from './studyEngine';
import {
  PERIOD_TIMES,
  SOPHIA_EDUPAGE_MAT_UNITS,
  SOPHIA_TIMETABLE,
  getCoreSubjectsForDay,
  getNextSchoolDayIndex,
} from '../data/sophiaTimetable';
import { DEFAULT_SOPHIA_UNITS } from '../data/svp8Curriculum';
import type { Flashcard, QuizQuestion, StudyPack } from '../types/study';

test('normalizeSlovakAnswer strips diacritics, case, punctuation, and extra spaces', () => {
  assert.equal(normalizeSlovakAnswer('  Ohmov   zákon! '), 'ohmov zakon');
  assert.equal(normalizeSlovakAnswer('„Výrazy s premennou.“'), 'vyrazy s premennou');
});

test('checkFillBlankAnswer accepts exact and unaccented Slovak answers and rejects wrong ones', () => {
  assert.deepEqual(checkFillBlankAnswer('premenná', 'premenná'), {
    isCorrect: true,
    exactMatch: true,
  });
  assert.deepEqual(checkFillBlankAnswer('ohmov zakon', 'Ohmov zákon'), {
    isCorrect: true,
    exactMatch: false,
  });
  assert.deepEqual(checkFillBlankAnswer('6x', '6x / 6·x'), {
    isCorrect: true,
    exactMatch: true,
  });
  assert.deepEqual(checkFillBlankAnswer('5x', '6x'), {
    isCorrect: false,
    exactMatch: false,
  });
  assert.deepEqual(checkFillBlankAnswer('   ', 'premenná'), {
    isCorrect: false,
    exactMatch: false,
  });
});

test('calculatePackMastery computes accurate weighted progress and homePlan counts', () => {
  const basePack: StudyPack = {
    id: 'test-pack',
    title: 'Výrazy s premennou',
    subjectCode: 'MAT',
    lessonDateIso: '2000-01-03',
    summary: 'Zhrnutie',
    createdAtIso: '2000-01-03T14:00:00.000Z',
    homePlan: buildDefaultHomePlan('Výrazy s premennou').map((step, i) => ({
      ...step,
      completed: i < 2,
    })),
    attachments: [],
    sourceSections: [],
    keyPoints: [
      { id: 'k1', heading: 'A', explanation: 'B', sourceRef: 'Časť 1', understood: true },
      { id: 'k2', heading: 'C', explanation: 'D', sourceRef: 'Časť 1', understood: false },
    ],
    flashcards: [
      { id: 'f1', front: 'Q1', back: 'A1', sourceRef: 'Časť 1', confidence: 'mastered' },
      { id: 'f2', front: 'Q2', back: 'A2', sourceRef: 'Časť 1', confidence: 'learning' },
    ],
    quizQuestions: [],
    fillBlanks: [],
    quizHistory: [],
    tutorHistory: [],
  };

  // Without quiz: 50% points (0.5) + 50% cards (1.5 / 2 = 0.75) => 0.625 => 63%
  const noQuizStats = calculatePackMastery(basePack);
  assert.equal(noQuizStats.percent, 63);
  assert.equal(noQuizStats.masteredPoints, 1);
  assert.equal(noQuizStats.masteredCards, 1);
  assert.equal(noQuizStats.completedPlanSteps, 2);
  assert.equal(noQuizStats.totalPlanSteps, 4);
  assert.equal(noQuizStats.latestQuizPercent, null);

  // With quiz 100%: 0.5*0.4 + 0.75*0.4 + 1.0*0.2 = 0.2 + 0.3 + 0.2 = 70%
  const withQuizStats = calculatePackMastery({
    ...basePack,
    quizHistory: [{ dateIso: '2000-01-03T15:00:00.000Z', score: 5, total: 5, mode: 'mcq' }],
  });
  assert.equal(withQuizStats.percent, 70);
  assert.equal(withQuizStats.latestQuizPercent, 100);
});

test('filterFlashcardsForReview excludes mastered cards and prioritizes hard cards first', () => {
  const cards: Flashcard[] = [
    { id: '1', front: 'A', back: 'B', sourceRef: 'S1', confidence: 'mastered' },
    { id: '2', front: 'C', back: 'D', sourceRef: 'S1', confidence: 'learning' },
    { id: '3', front: 'E', back: 'F', sourceRef: 'S1', confidence: 'hard' },
    { id: '4', front: 'G', back: 'H', sourceRef: 'S1', confidence: 'new' },
  ];

  const difficult = filterFlashcardsForReview(cards, true);
  assert.deepEqual(
    difficult.map((c) => c.id),
    ['3', '4', '2'],
  );

  const updated = updateFlashcardConfidence(cards, '3', 'mastered');
  assert.equal(updated.find((c) => c.id === '3')?.confidence, 'mastered');
});

test('gradeQuizAttempt scores correctly and returns missed question IDs', () => {
  const questions: QuizQuestion[] = [
    { id: 'q1', question: 'Q1', options: ['A', 'B', 'C', 'D'], correctIndex: 1, explanation: 'E1', sourceRef: 'S1' },
    { id: 'q2', question: 'Q2', options: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'E2', sourceRef: 'S1' },
    { id: 'q3', question: 'Q3', options: ['A', 'B', 'C', 'D'], correctIndex: 2, explanation: 'E3', sourceRef: 'S1' },
  ];

  const result = gradeQuizAttempt(questions, { q1: 1, q2: 3, q3: 2 });
  assert.equal(result.score, 2);
  assert.equal(result.total, 3);
  assert.equal(result.percent, 67);
  assert.deepEqual(result.missedIds, ['q2']);
});

test('validateAttachmentFile validates allowed types and enforces size limits', () => {
  assert.equal(
    validateAttachmentFile({ name: 'poznamky.jpg', type: 'image/jpeg', size: 2048 }).kind,
    'image',
  );
  assert.equal(
    validateAttachmentFile({ name: 'pracovny-list.pdf', type: 'application/pdf', size: 5000 }).kind,
    'pdf',
  );
  assert.equal(
    validateAttachmentFile({ name: 'vypisky.txt', type: 'text/plain', size: 300 }).kind,
    'text',
  );
  assert.equal(
    validateAttachmentFile({ name: 'archiv.zip', type: 'application/zip', size: 300 }).valid,
    false,
  );
  assert.equal(
    validateAttachmentFile({ name: 'velka.png', type: 'image/png', size: 20 * 1024 * 1024 }).valid,
    false,
  );
});

test('normalizeSubjectCode resolves codes and Slovak subject names accurately', () => {
  assert.equal(normalizeSubjectCode('Matematika'), 'MAT');
  assert.equal(normalizeSubjectCode('fyz'), 'FYZ');
  assert.equal(normalizeSubjectCode('Slovenský jazyk'), 'SJL');
  assert.equal(normalizeSubjectCode('neznámy', 'BIO'), 'BIO');
});

test('normalizeGeneratedStudyPack clamps indices, normalizes subjectCode, and generates default homePlan', () => {
  const pack = normalizeGeneratedStudyPack(
    {
      title: 'Vynímanie pred zátvorku',
      subject: 'Matematika',
      summary: 'Zhrnutie z poznámok v zošite.',
      sourceSections: [{ id: 's1', label: 'Strana 1', excerpt: '6x + 9 = 3·(2x + 3).' }],
      keyPoints: [
        {
          id: 'k1',
          heading: 'Spoločný deliteľ',
          explanation: 'Nájdeme najväčšie číslo, ktorým sa dajú vydeliť oba členy.',
          stepByStep: ['Pozri na čísla 6 a 9.', 'Obe delí číslo 3.'],
          watchOut: 'Nezabudni vydeliť oba členy v zátvorke.',
          sourceRef: 'Strana 1',
        },
      ],
      flashcards: [{ id: 'f1', front: 'Čo vyberieš pred zátvorku pri 6x + 9?', back: 'Číslo 3.', sourceRef: 'Strana 1' }],
      quizQuestions: [
        {
          id: 'q1',
          question: 'Koľko je 3·(2x + 3)?',
          options: ['6x + 9', '6x + 3', '5x + 6', '9x + 3'],
          correctIndex: 99,
          explanation: 'Vynásobíme oba členy číslom 3.',
          sourceRef: 'Strana 1',
        },
      ],
      fillBlanks: [
        {
          id: 'fb1',
          sentenceBefore: '6x + 9 = 3·(',
          answer: '2x + 3',
          sentenceAfter: ')',
          sourceRef: 'Strana 1',
        },
      ],
    },
    { attachments: [], unitId: 'edupage-mat-4-vyrazy', lessonDateIso: '2000-01-03' },
  );

  assert.equal(pack.title, 'Vynímanie pred zátvorku');
  assert.equal(pack.subjectCode, 'MAT');
  assert.equal(pack.unitId, 'edupage-mat-4-vyrazy');
  assert.equal(pack.lessonDateIso, '2000-01-03');
  assert.equal(pack.homePlan.length, 4);
  assert.deepEqual(pack.keyPoints[0].stepByStep, ['Pozri na čísla 6 a 9.', 'Obe delí číslo 3.']);
  assert.equal(pack.quizQuestions[0].correctIndex, 3);
  assert.equal(pack.flashcards[0].confidence, 'new');
});

test('normalizeParsedEdupageUnits maps raw EduPage JSON into ThematicUnit array', () => {
  const units = normalizeParsedEdupageUnits(
    [
      {
        title: 'Sila a pohyb',
        summary: 'Základné veličiny vo fyzike.',
        lessons: ['Znázorni smer sily.', '', 'Porovnaj pohyb na dvoch povrchoch.'],
      },
    ],
    'FYZ',
  );
  assert.equal(units.length, 1);
  assert.equal(units[0].subjectCode, 'FYZ');
  assert.equal(units[0].title, 'Sila a pohyb');
  assert.deepEqual(units[0].lessons, ['Znázorni smer sily.', 'Porovnaj pohyb na dvoch povrchoch.']);
  assert.equal(units[0].source, 'edupage');
});

test('evaluateSafeArithmetic handles Slovak decimal commas, negatives, and blocks division by zero', () => {
  const sum = evaluateSafeArithmetic('2,5', '+', '1,5');
  assert.equal(sum.ok, true);
  if (sum.ok) {
    assert.equal(sum.value, 4);
    assert.equal(sum.formatted, '4');
  }

  const neg = evaluateSafeArithmetic('-6', '*', '-2');
  assert.equal(neg.ok, true);
  if (neg.ok) {
    assert.equal(neg.value, 12);
    assert.equal(neg.formatted, '12');
  }

  const frac = evaluateSafeArithmetic('7', '/', '2');
  assert.equal(frac.ok, true);
  if (frac.ok) {
    assert.equal(frac.formatted, '3,5');
  }

  const divZero = evaluateSafeArithmetic('10', '/', '0');
  assert.equal(divZero.ok, false);
});

test('sample week aligns with its period headers and lists each core subject once in lesson order', () => {
  assert.deepEqual(SOPHIA_TIMETABLE.map((day) => day.dayIndex), [0, 1, 2, 3, 4]);
  for (const day of SOPHIA_TIMETABLE) {
    assert.deepEqual(day.lessons.map((lesson) => lesson.period), PERIOD_TIMES.map((p) => p.period));
  }

  // The sample Friday has two consecutive language lessons and a non-core art lesson.
  const fridayCore = getCoreSubjectsForDay(4).map((s) => s.code);
  assert.deepEqual(fridayCore, ['BIO', 'SJL', 'GEG']);
  assert.deepEqual(getCoreSubjectsForDay(5), []);
});

test('next school day advances through the sample week and wraps over the weekend', () => {
  // Start on Monday in local time, matching the planner's weekday calculation.
  const nextDays = Array.from({ length: 7 }, (_, i) => getNextSchoolDayIndex(new Date(2000, 0, 3 + i)));
  assert.deepEqual(nextDays, [1, 2, 3, 4, 0, 0, 0]);
});

test('shuffleItems preserves items and formatBytes formats cleanly', () => {
  const original = [1, 2, 3, 4];
  const shuffled = shuffleItems(original, () => 0);
  assert.equal(shuffled.length, 4);
  assert.deepEqual([...shuffled].sort(), [1, 2, 3, 4]);
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2 KB');
  assert.equal(formatBytes(1572864), '1,5 MB');
});

test('pluralSk formats Slovak singular, paucal (2-4), and plural (0, 5+) correctly', () => {
  assert.equal(pluralSk(1, 'kartička', 'kartičky', 'kartičiek'), '1 kartička');
  assert.equal(pluralSk(3, 'otázka', 'otázky', 'otázok'), '3 otázky');
  assert.equal(pluralSk(4, 'kartička', 'kartičky', 'kartičiek'), '4 kartičky');
  assert.equal(pluralSk(5, 'otázka', 'otázky', 'otázok'), '5 otázok');
  assert.equal(pluralSk(0, 'príloha', 'prílohy', 'príloh'), '0 príloh');
});

test('defaults open the linked sample math unit and include curriculum for all core subjects', () => {
  const curriculum = DEFAULT_SOPHIA_UNITS.filter((u) => u.source === 'svp');
  const subjectsCovered = new Set(curriculum.map((u) => u.subjectCode));
  for (const code of ['MAT', 'SJL', 'FYZ', 'CHE', 'BIO', 'DEJ', 'GEG', 'ANJ', 'OBN', 'INF'] as const) {
    assert.equal(subjectsCovered.has(code), true, `Missing curriculum units for ${code}`);
  }
  assert.equal(DEFAULT_SOPHIA_UNITS[0].id, 'edupage-mat-4-vyrazy');
  assert.deepEqual(DEFAULT_SOPHIA_UNITS.filter((u) => u.source === 'manual'), SOPHIA_EDUPAGE_MAT_UNITS);
  assert.ok(DEFAULT_SOPHIA_UNITS.every((u) => u.source !== 'edupage'));
  assert.equal(new Set(DEFAULT_SOPHIA_UNITS.map((u) => u.id)).size, DEFAULT_SOPHIA_UNITS.length);
  assert.ok(SOPHIA_EDUPAGE_MAT_UNITS.length > 0);
  for (const unit of SOPHIA_EDUPAGE_MAT_UNITS) {
    assert.equal(unit.subjectCode, 'MAT');
    assert.ok(unit.lessons.length > 0);
    for (const lesson of unit.lessons) {
      assert.doesNotMatch(lesson, /^\s*(?:\d{1,2}\.\s*\d{1,2}\.\s*\d{4}|\d{4}-\d{2}-\d{2})/);
    }
  }
});
