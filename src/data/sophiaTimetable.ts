import type { SubjectCode, SubjectInfo, ThematicUnit } from '../types/study';

export const STUDENT_PROFILE = {
  firstName: 'Sophia',
  fullName: 'Danielová Sophia',
  className: '8.C',
  schoolName: 'ZŠ Dudova 2, Bratislava',
  termLabel: '1. polrok 2026/2027',
  accommodations: [
    'Dyskalkúlia — krokové vysvetlenia po jednej operácii, vizuálne pomôcky a pokojné tempo bez časového stresu',
  ],
} as const;

export const PERIOD_TIMES: Array<{ period: number; time: string }> = [
  { period: 1, time: '8:00 – 8:45' },
  { period: 2, time: '8:55 – 9:40' },
  { period: 3, time: '9:55 – 10:40' },
  { period: 4, time: '10:50 – 11:35' },
  { period: 5, time: '11:45 – 12:30' },
  { period: 6, time: '12:40 – 13:25' },
];

export type FocusPriority = 'priority' | 'steady' | 'strong';

export interface SubjectGradeSnapshot {
  gradesSummary: string;
  priority: FocusPriority;
  encouragementNote: string;
}

export const SOPHIA_SUBJECTS: Record<SubjectCode, SubjectInfo & SubjectGradeSnapshot> = {
  MAT: {
    code: 'MAT',
    name: 'Matematika',
    teacher: 'Daniela Beňová',
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '3, 5, 3',
    priority: 'priority',
    encouragementNote: 'Krátke denné opakovanie po mikrokrokoch (aktuálne: výrazy s premennou).',
  },
  FYZ: {
    code: 'FYZ',
    name: 'Fyzika',
    teacher: 'Mária Martonová',
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '3, 4',
    priority: 'priority',
    encouragementNote: 'Vzorce a jednotky vždy preložiť do bežných slov a 1 kroku naraz.',
  },
  OBN: {
    code: 'OBN',
    name: 'Občianska náuka',
    teacher: 'Iveta Gerbáčová',
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '1, 5',
    priority: 'priority',
    encouragementNote: 'Máš na to — už máš jednotku, stačí opraviť posledné učivo krátkym testom.',
  },
  SJL: {
    code: 'SJL',
    name: 'Slovenský jazyk',
    teacher: 'Klaudia Krídlová',
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '53 %, 80 %, 43 %, 80 %, 61 %, 58 %',
    priority: 'priority',
    encouragementNote: 'Keď si učivo prejdeš dopredu, vieš dať 80 %. Držme pravidelný rytmus.',
  },
  INF: {
    code: 'INF',
    name: 'Informatika',
    teacher: 'Daniela Beňová',
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '1,5/2, 10,5/19',
    priority: 'steady',
    encouragementNote: 'Priebežné zopakovanie postupov pred štvrtkom.',
  },
  GEG: {
    code: 'GEG',
    name: 'Geografia',
    teacher: 'Marta Matejkinová',
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '4, 3, 3',
    priority: 'steady',
    encouragementNote: 'Stabilné trojky — s kartičkami sa ľahko posunieš k dvojke.',
  },
  BIO: {
    code: 'BIO',
    name: 'Biológia',
    teacher: 'Andrea Spišiaková Helexová',
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '3',
    priority: 'steady',
    encouragementNote: 'Priebežné opakovanie pojmov pred stredou.',
  },
  ANJ: {
    code: 'ANJ',
    name: 'Anglický jazyk',
    teacher: 'Monika Lauková',
    isCoreStudy: true,
    needsDyscalculiaSupport: false,
    gradesSummary: '3',
    priority: 'steady',
    encouragementNote: 'Slovíčka a vety cez krátke kartičky bez stresu.',
  },
  DEJ: {
    code: 'DEJ',
    name: 'Dejepis',
    teacher: 'Ľuboš Paller',
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '3, 4, 2',
    priority: 'steady',
    encouragementNote: 'Super zlepšenie na 2! Letopočty si rozdeľuj do príbehov.',
  },
  CHE: {
    code: 'CHE',
    name: 'Chémia',
    teacher: 'Nataliia Tovtyn',
    isCoreStudy: true,
    needsDyscalculiaSupport: true,
    gradesSummary: '2, 1',
    priority: 'strong',
    encouragementNote: 'Výborná práca — chémia ti ide super, len udržiavaj tempo.',
  },
  ETV: {
    code: 'ETV',
    name: 'Etická výchova',
    teacher: 'Monika Lauková',
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '—',
    priority: 'strong',
    encouragementNote: 'Výchovný predmet.',
  },
  VUM: {
    code: 'VUM',
    name: 'Výchova umením',
    teacher: 'Daniela Lexmannová',
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '1, 1, 1',
    priority: 'strong',
    encouragementNote: 'Samé jednotky — tvoja silná stránka.',
  },
  VYV: {
    code: 'VYV',
    name: 'Výtvarná výchova',
    teacher: 'Daniela Lexmannová',
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '1',
    priority: 'strong',
    encouragementNote: 'Skvelý výsledok.',
  },
  HUV: {
    code: 'HUV',
    name: 'Hudobná výchova',
    teacher: 'Sir',
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '—',
    priority: 'strong',
    encouragementNote: 'Výchovný predmet.',
  },
  THD: {
    code: 'THD',
    name: 'Technika',
    teacher: 'Marta Matejkinová',
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '1',
    priority: 'strong',
    encouragementNote: 'Výborná jednotka.',
  },
  TSV: {
    code: 'TSV',
    name: 'Telesná výchova',
    teacher: 'Marta Matejkinová',
    isCoreStudy: false,
    needsDyscalculiaSupport: false,
    gradesSummary: '1, 1',
    priority: 'strong',
    encouragementNote: 'Samé jednotky.',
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

export const SOPHIA_TIMETABLE: TimetableDay[] = [
  {
    dayIndex: 0,
    shortLabel: 'Po',
    fullLabel: 'Pondelok',
    lessons: [
      { period: 1, subjectCode: 'VUM', roomOrGroup: '9.A', teacherShort: 'Lex' },
      { period: 2, subjectCode: 'ANJ', roomOrGroup: 'AJ - Lau', teacherShort: 'Lau' },
      { period: 3, subjectCode: 'CHE', teacherShort: 'Tov' },
      { period: 4, subjectCode: 'SJL', teacherShort: 'Kríd' },
      { period: 5, subjectCode: 'MAT', teacherShort: 'BeňD' },
      { period: 6, subjectCode: 'DEJ', teacherShort: 'Pall' },
    ],
  },
  {
    dayIndex: 1,
    shortLabel: 'Ut',
    fullLabel: 'Utorok',
    lessons: [
      { period: 1, subjectCode: 'FYZ', teacherShort: 'MarM' },
      { period: 2, subjectCode: 'ETV', roomOrGroup: 'ETV', teacherShort: 'Lau' },
      { period: 3, subjectCode: 'SJL', teacherShort: 'Kríd' },
      { period: 4, subjectCode: 'MAT', teacherShort: 'BeňD' },
      { period: 5, subjectCode: 'GEG', teacherShort: 'Mat' },
      { period: 6, subjectCode: 'TSV', roomOrGroup: 'Dievčatá · Mtel', teacherShort: 'Mat' },
    ],
  },
  {
    dayIndex: 2,
    shortLabel: 'St',
    fullLabel: 'Streda',
    lessons: [
      { period: 1, subjectCode: 'SJL', teacherShort: 'Kríd' },
      { period: 2, subjectCode: 'BIO', teacherShort: 'SpiŠH' },
      { period: 3, subjectCode: 'VUM', roomOrGroup: 'VUM', teacherShort: 'Lex' },
      { period: 4, subjectCode: 'MAT', teacherShort: 'BeňD' },
      { period: 5, subjectCode: 'ANJ', roomOrGroup: 'AJ - Lau · náb', teacherShort: 'Lau' },
      { period: 6, subjectCode: 'VYV', teacherShort: 'Lex' },
    ],
  },
  {
    dayIndex: 3,
    shortLabel: 'Št',
    fullLabel: 'Štvrtok',
    lessons: [
      { period: 1, subjectCode: 'ANJ', roomOrGroup: 'AJ - Lau', teacherShort: 'Lau' },
      { period: 2, subjectCode: 'INF', roomOrGroup: '1. Skupina · INF 2', teacherShort: 'BeňD' },
      { period: 3, subjectCode: 'TSV', roomOrGroup: 'Dievčatá · Vtel', teacherShort: 'Mat' },
      { period: 4, subjectCode: 'MAT', teacherShort: 'BeňD' },
      { period: 5, subjectCode: 'SJL', teacherShort: 'Kríd' },
      { period: 6, subjectCode: 'THD', roomOrGroup: '1. Skupina · kuch', teacherShort: 'Mat' },
    ],
  },
  {
    dayIndex: 4,
    shortLabel: 'Pi',
    fullLabel: 'Piatok',
    lessons: [
      { period: 1, subjectCode: 'MAT', teacherShort: 'BeňD' },
      { period: 2, subjectCode: 'FYZ', teacherShort: 'MarM' },
      { period: 3, subjectCode: 'OBN', teacherShort: 'Ger' },
      { period: 4, subjectCode: 'HUV', teacherShort: 'Sir' },
      { period: 5, subjectCode: 'SJL', teacherShort: 'Kríd' },
      { period: 6, subjectCode: 'CHE', teacherShort: 'Tov' },
    ],
  },
];

/**
 * Sophia's real Mathematics thematic units parsed strictly from the pasted EduPage curriculum (Sept – Dec 2026).
 */
export const SOPHIA_EDUPAGE_MAT_UNITS: ThematicUnit[] = [
  {
    id: 'edupage-mat-4-vyrazy',
    subjectCode: 'MAT',
    title: '4. Výrazy a výrazy s premennou (aktuálne učivo)',
    summary:
      'Aktuálne učivo z novembra a decembra: určovanie hodnoty výrazu, sčitovanie, odčitovanie, násobenie a delenie výrazov s premennou číslom, vynímanie pred zátvorku a zjednodušovanie.',
    lessons: [
      '04.12.2026 · Číselné operácie s výrazmi s premennou',
      '03.12.2026 · Číselné operácie s výrazmi - oprava písomky',
      '01.12.2026 · Výrazy - upevňovanie učiva',
      '30.11.2026 · Zjednodušovanie výrazov',
      '26.11.2026 · Vynímanie pred zátvorku',
      '25.11.2026 · Násobenie a delenie výrazov s premennou číslom',
      '23.11.2026 · Násobenie výrazov s premennou číslom',
      '20.11.2026 · Výrazy s premennou - upevňovanie učiva',
      '18.11.2026 · Výrazy s premennou',
      '16.11.2026 · Sčitovanie a odčitovanie výrazov s premennou',
      '13.11.2026 · Sčitovanie a odčitovanie výrazov s premennou',
      '11.11.2026 · Úprava číselných výrazov',
      '09.11.2026 · Sčitovanie a odčitovanie výrazov s premennou',
      '06.11.2026 · Hodnota výrazu',
      '04.11.2026 · Hodnota výrazu',
      '03.11.2026 · Výrazy s premennou',
      '02.11.2026 · Výraz',
    ],
    createdAtIso: '2026-12-06T08:45:00.000Z',
    source: 'edupage',
  },
  {
    id: 'edupage-mat-3-racionalne',
    subjectCode: 'MAT',
    title: '3. Racionálne čísla',
    summary:
      'Číselná os, porovnávanie a usporiadanie racionálnych čísel, číselné operácie a slovné úlohy.',
    lessons: [
      '28.10.2026 · Racionálne čísla',
      '26.10.2026 · Racionálne čísla - slovné úlohy',
      '22.10.2026 · Racionálne čísla - číselné operácie',
      '16.10.2026 · Racionálne čísla - porovnávanie a usporiadanie',
      '15.10.2026 · Racionálne čísla - číselná os, porovnávanie, usporiadanie',
    ],
    createdAtIso: '2026-12-06T08:45:00.000Z',
    source: 'edupage',
  },
  {
    id: 'edupage-mat-2-cele-cisla',
    subjectCode: 'MAT',
    title: '2. Celé čísla',
    summary:
      'Opačné čísla, absolútna hodnota, porovnávanie, sčitovanie, odčitovanie, násobenie a delenie celých čísel, číselné výrazy a slovné úlohy.',
    lessons: [
      '14.10.2026 · Celé čísla',
      '13.10.2026 · Celé čísla',
      '12.10.2026 · Celé čísla - slovné úlohy',
      '07.10.2026 · Číselné výrazy s celými číslami - výrazy',
      '06.10.2026 · Násobenie a delenie celých čísel. Číselné výrazy.',
      '05.10.2026 · Násobenie a delenie celých čísel',
      '01.10.2026 · Sčitovanie a odčitovanie celých čísel',
      '24.09.2026 · Celé čísla - porovnávanie a usporiadanie',
      '23.09.2026 · Celé čísla - opačné čísla, absolútna hodnota',
    ],
    createdAtIso: '2026-12-06T08:45:00.000Z',
    source: 'edupage',
  },
  {
    id: 'edupage-mat-1-opakovanie',
    subjectCode: 'MAT',
    title: '1. Opakovanie — Zlomky, percentá, úmernosť, pomer a telesá',
    summary:
      'Úvodné septembrové opakovanie: počtové operácie so zlomkami, priama a nepriama úmernosť, percentá, kocka a kváder (objem, povrch), pomer a mierka mapy.',
    lessons: [
      '21.09.2026 · Pomer. Mierka mapy - opakovanie',
      '18.09.2026 · Kváder a kocka. Kombinatorika',
      '17.09.2026 · Objem a povrch kocky a kvádra',
      '16.09.2026 · Percentá',
      '14.09.2026 · Priama a nepriama úmernosť',
      '10.09.2026 · Zlomky',
      '09.09.2026 · Zlomky - počtové operácie',
      '08.09.2026 · Zlomky - opakovanie',
    ],
    createdAtIso: '2026-12-06T08:45:00.000Z',
    source: 'edupage',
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
