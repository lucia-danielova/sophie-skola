export interface PrivateProfile {
  version: 1;
  student: {
    firstName: string;
    fullName: string;
    className: string;
    schoolName: string;
    termLabel: string;
    accommodations: string[];
  };
  periods: { period: number; time: string }[];
  subjects: {
    code: string;
    name: string;
    teacher: string;
    isCoreStudy: boolean;
    needsDyscalculiaSupport: boolean;
    gradesSummary: string;
    priority: string;
    encouragementNote: string;
  }[];
  timetable: {
    dayIndex: number;
    fullLabel: string;
    shortLabel: string;
    lessons: { period: number; subjectCode: string; teacherShort: string; roomOrGroup?: string }[];
  }[];
  units: {
    id: string;
    subjectCode: string;
    title: string;
    summary: string;
    lessons: string[];
    createdAtIso: string;
    source: string;
  }[];
}

function invalid(): never {
  throw new Error('Súbor nemá platný formát súkromného profilu Študovne (verzia 1).');
}

function record(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return invalid();
  return Object.fromEntries(Object.entries(value));
}

function text(value: unknown): string {
  if (typeof value !== 'string' || value.length > 8192) return invalid();
  return value;
}

function flag(value: unknown): boolean {
  if (typeof value !== 'boolean') return invalid();
  return value;
}

function integer(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) return invalid();
  return value;
}

function list<T>(value: unknown, max: number, read: (item: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > max) return invalid();
  return value.map(read);
}

/** Project both local imports and decrypted records onto the same bounded, data-only shape. */
export function parsePrivateProfile(value: unknown): PrivateProfile {
  const data = record(value);
  if (data.version !== 1) return invalid();
  const student = record(data.student);
  const subjects = list(data.subjects, 80, (item) => {
    const s = record(item);
    return {
      code: text(s.code), name: text(s.name), teacher: text(s.teacher),
      isCoreStudy: flag(s.isCoreStudy), needsDyscalculiaSupport: flag(s.needsDyscalculiaSupport),
      gradesSummary: text(s.gradesSummary), priority: text(s.priority), encouragementNote: text(s.encouragementNote),
    };
  });
  const codes = new Set(subjects.map((s) => s.code));
  if (codes.size !== subjects.length || codes.has('')) return invalid();
  function subjectCode(value: unknown) {
    const code = text(value);
    return codes.has(code) ? code : invalid();
  }
  const periods = list(data.periods, 24, (item) => {
    const p = record(item);
    return { period: integer(p.period, 1, 24), time: text(p.time) };
  });
  const slots = new Set(periods.map((p) => p.period));
  if (slots.size !== periods.length) return invalid();
  const timetable = list(data.timetable, 7, (item) => {
    const d = record(item);
    const lessons = list(d.lessons, 24, (item) => {
      const l = record(item);
      const period = integer(l.period, 1, 24);
      if (!slots.has(period)) return invalid();
      return {
        period, subjectCode: subjectCode(l.subjectCode), teacherShort: text(l.teacherShort),
        ...(l.roomOrGroup !== undefined && { roomOrGroup: text(l.roomOrGroup) }),
      };
    });
    if (new Set(lessons.map((l) => l.period)).size !== lessons.length) return invalid();
    return { dayIndex: integer(d.dayIndex, 0, 6), fullLabel: text(d.fullLabel), shortLabel: text(d.shortLabel), lessons };
  });
  if (new Set(timetable.map((d) => d.dayIndex)).size !== timetable.length) return invalid();
  const units = list(data.units, 500, (item) => {
    const u = record(item);
    return {
      id: text(u.id), subjectCode: subjectCode(u.subjectCode), title: text(u.title), summary: text(u.summary),
      lessons: list(u.lessons, 500, text), createdAtIso: text(u.createdAtIso), source: text(u.source),
    };
  });
  if (new Set(units.map((u) => u.id)).size !== units.length) return invalid();
  return {
    version: 1, subjects, periods, timetable, units,
    student: {
      firstName: text(student.firstName), fullName: text(student.fullName), className: text(student.className),
      schoolName: text(student.schoolName), termLabel: text(student.termLabel),
      accommodations: list(student.accommodations, 100, text),
    },
  };
}
