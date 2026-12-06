import type { SubjectCode, SubjectInfo, ThematicUnit } from '../types/study';

export const STUDENT_PROFILE = {
  firstName: 'Alex',
  fullName: 'Alex (ukážkový profil)',
  className: '8. ročník',
  schoolName: 'Fiktívna škola',
  termLabel: 'ukážkové obdobie',
  accommodations: [
    'Rozdeľ si úlohu na menšie kroky.',
    'Použi náčrt a pracuj vlastným tempom.',
  ],
} as const;

// The demo orders lessons by period without assigning clock times.
export const PERIOD_TIMES: Array<{ period: number; time: string }> = [
  { period: 1, time: '' },
  { period: 2, time: '' },
  { period: 3, time: '' },
  { period: 4, time: '' },
  { period: 5, time: '' },
];

export type FocusPriority = 'priority' | 'steady' | 'strong';

export interface SubjectGradeSnapshot {
  gradesSummary: string;
  priority: FocusPriority;
  encouragementNote: string;
}

const DEMO_TEACHER = 'Ukážkový tím';

export const SOPHIA_SUBJECTS: Record<SubjectCode, SubjectInfo & SubjectGradeSnapshot> = {
  MAT: {
    code: 'MAT',
    name: 'Matematika',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '2, 2, 1',
    priority: 'priority',
    encouragementNote: 'Pri dosadzovaní si najprv prepíš výraz a až potom počítaj.',
  },
  FYZ: {
    code: 'FYZ',
    name: 'Fyzika',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '2, 2',
    priority: 'steady',
    encouragementNote: 'K nameranej hodnote zapíš aj jednotku.',
  },
  OBN: {
    code: 'OBN',
    name: 'Občianska náuka',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 2, 2',
    priority: 'steady',
    encouragementNote: 'Vymysli situáciu, v ktorej ľudia potrebujú spoločné pravidlo.',
  },
  SJL: {
    code: 'SJL',
    name: 'Slovenský jazyk',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 1, 2',
    priority: 'steady',
    encouragementNote: 'Vo vete vyhľadaj sloveso a polož otázku na podmet.',
  },
  INF: {
    code: 'INF',
    name: 'Informatika',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 2, 1',
    priority: 'strong',
    encouragementNote: 'Pred spustením programu skús predpovedať výsledok.',
  },
  GEG: {
    code: 'GEG',
    name: 'Geografia',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 3, 2',
    priority: 'priority',
    encouragementNote: 'Začni legendou mapy a nájdi značku priamo na mape.',
  },
  BIO: {
    code: 'BIO',
    name: 'Biológia',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '1, 2, 1',
    priority: 'strong',
    encouragementNote: 'Pri opise horniny odlíš pozorovanie od odhadu.',
  },
  ANJ: {
    code: 'ANJ',
    name: 'Anglický jazyk',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 1, 1',
    priority: 'steady',
    encouragementNote: 'Nové slovo použi vo vlastnej krátkej vete.',
  },
  DEJ: {
    code: 'DEJ',
    name: 'Dejepis',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 2, 1',
    priority: 'steady',
    encouragementNote: 'Usporiadaj udalosti na časovej osi a vysvetli ich súvislosť.',
  },
  CHE: {
    code: 'CHE',
    name: 'Chémia',
    teacher: DEMO_TEACHER,
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '2, 3, 2',
    priority: 'steady',
    encouragementNote: 'V chemickej rovnici porovnaj počty atómov na oboch stranách.',
  },
  ETV: {
    code: 'ETV',
    name: 'Etická výchova',
    teacher: DEMO_TEACHER,
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: 'Bez známok',
    priority: 'steady',
    encouragementNote: 'Vypočuj si iný názor a zhrň ho vlastnými slovami.',
  },
  VUM: {
    code: 'VUM',
    name: 'Výchova umením',
    teacher: DEMO_TEACHER,
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 2',
    priority: 'steady',
    encouragementNote: 'Porovnaj, ako dve diela zobrazujú rovnakú tému.',
  },
  VYV: {
    code: 'VYV',
    name: 'Výtvarná výchova',
    teacher: DEMO_TEACHER,
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 1, 2',
    priority: 'strong',
    encouragementNote: 'Najprv si ceruzkou načrtni usporiadanie hlavných tvarov.',
  },
  HUV: {
    code: 'HUV',
    name: 'Hudobná výchova',
    teacher: DEMO_TEACHER,
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '1, 2',
    priority: 'steady',
    encouragementNote: 'Pri počúvaní sleduj rytmus jedného nástroja.',
  },
  THD: {
    code: 'THD',
    name: 'Technika',
    teacher: DEMO_TEACHER,
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '2, 2',
    priority: 'steady',
    encouragementNote: 'Pred prácou si priprav zoznam pomôcok.',
  },
  TSV: {
    code: 'TSV',
    name: 'Telesná výchova',
    teacher: DEMO_TEACHER,
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: 'Bez známok',
    priority: 'steady',
    encouragementNote: 'Pred spoločnou hrou si prejdite jej pravidlá.',
  },
};

export const CORE_STUDY_SUBJECTS = Object.values(SOPHIA_SUBJECTS).filter((s) => s.isCoreStudy);
export const ALL_SOPHIA_SUBJECT_LIST = Object.values(SOPHIA_SUBJECTS);

export interface TimetableLesson {
  period: number;
  subjectCode: SubjectCode;
  roomOrGroup?: string;
  teacherShort: string;
}

export interface TimetableDay {
  dayIndex: number; // 0 = Po, 1 = Ut, 2 = St, 3 = Št, 4 = Pi
  shortLabel: 'Po' | 'Ut' | 'St' | 'Št' | 'Pi';
  fullLabel: string;
  lessons: TimetableLesson[];
}

function sampleLessons(...subjects: SubjectCode[]): TimetableLesson[] {
  return subjects.map((subjectCode, index) => ({
    period: index + 1,
    subjectCode,
    teacherShort: 'Demo',
  }));
}

export const SOPHIA_TIMETABLE: TimetableDay[] = [
  { dayIndex: 0, shortLabel: 'Po', fullLabel: 'Pondelok', lessons: sampleLessons('MAT', 'SJL', 'ETV', 'BIO', 'VYV') },
  { dayIndex: 1, shortLabel: 'Ut', fullLabel: 'Utorok', lessons: sampleLessons('GEG', 'ANJ', 'CHE', 'HUV', 'MAT') },
  { dayIndex: 2, shortLabel: 'St', fullLabel: 'Streda', lessons: sampleLessons('DEJ', 'INF', 'VUM', 'SJL', 'TSV') },
  { dayIndex: 3, shortLabel: 'Št', fullLabel: 'Štvrtok', lessons: sampleLessons('ANJ', 'MAT', 'OBN', 'THD', 'FYZ') },
  { dayIndex: 4, shortLabel: 'Pi', fullLabel: 'Piatok', lessons: sampleLessons('BIO', 'SJL', 'SJL', 'VYV', 'GEG') },
];

// Keep stable IDs for links and saved packs; these examples are not imported records.
const SAMPLE_CREATED_ISO = '2000-01-01T00:00:00.000Z';

export const SOPHIA_EDUPAGE_MAT_UNITS: ThematicUnit[] = [
  {
    id: 'edupage-mat-4-vyrazy',
    subjectCode: 'MAT',
    title: 'Výrazy s premennou',
    summary: 'Zapíš cenu viacerých lístkov pomocou jednej premennej a vypočítaj cenu pri rôznych počtoch lístkov.',
    lessons: [
      'Označ počet lístkov písmenom a zostav výraz pre celkovú cenu.',
      'Dosaď do výrazu dva rôzne počty lístkov a porovnaj výsledky.',
      'Zjednoduš súčet dvoch výrazov, ktoré používajú rovnakú premennú.',
    ],
    createdAtIso: SAMPLE_CREATED_ISO,
    source: 'manual',
  },
  {
    id: 'edupage-mat-3-racionalne',
    subjectCode: 'MAT',
    title: 'Racionálne čísla na číselnej osi',
    summary: 'Porovnaj zlomok a desatinné číslo pomocou ich polohy na číselnej osi.',
    lessons: [
      'Vyznač na osi jednu polovicu a tri štvrtiny.',
      'Nájdi desatinné číslo, ktoré leží medzi dvoma vyznačenými bodmi.',
    ],
    createdAtIso: SAMPLE_CREATED_ISO,
    source: 'manual',
  },
  {
    id: 'edupage-mat-2-cele-cisla',
    subjectCode: 'MAT',
    title: 'Celé čísla na teplomere',
    summary: 'Pomocou modelu teplomera opíš zmeny teploty nad nulou aj pod nulou.',
    lessons: [
      'Vyznač na stupnici dve opačné teploty.',
      'Zakresli zmenu teploty pri oteplení zo záporného čísla na kladné.',
    ],
    createdAtIso: SAMPLE_CREATED_ISO,
    source: 'manual',
  },
  {
    id: 'edupage-mat-1-opakovanie',
    subjectCode: 'MAT',
    title: 'Zlomky a pomery v obrázkoch',
    summary: 'Rozdeľ papierový pás na rovnaké časti a znázorni pomer dvoch farieb.',
    lessons: [
      'Rozdeľ pás na šesť dielov a vyfarbi tretinu.',
      'Zapíš pomer vyfarbených a nevyfarbených dielov v základnom tvare.',
    ],
    createdAtIso: SAMPLE_CREATED_ISO,
    source: 'manual',
  },
];

export function getSchoolDayIndex(date: Date = new Date()): number | null {
  const jsDay = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  if (jsDay >= 1 && jsDay <= 5) {
    return jsDay - 1;
  }
  return null;
}

export function getNextSchoolDayIndex(date: Date = new Date()): number {
  const jsDay = date.getDay();
  if (jsDay >= 1 && jsDay <= 4) {
    return jsDay;
  }
  return 0; // Fri/Sat/Sun -> Pondelok
}

export function getCoreSubjectsForDay(dayIndex: number) {
  const day = SOPHIA_TIMETABLE[dayIndex];
  if (!day) return [];
  const seen = new Set<SubjectCode>();
  const result: Array<SubjectInfo & SubjectGradeSnapshot> = [];
  for (const lesson of day.lessons) {
    const info = SOPHIA_SUBJECTS[lesson.subjectCode];
    if (info && info.isCoreStudy && !seen.has(info.code)) {
      seen.add(info.code);
      result.push(info);
    }
  }
  return result;
}

export function getSubjectLabel(code: SubjectCode): string {
  const info = SOPHIA_SUBJECTS[code];
  return info ? `${info.name} (${info.code})` : code;
}
