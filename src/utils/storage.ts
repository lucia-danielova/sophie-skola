import type { StudyPack, ThematicUnit, TutorMessage } from '../types/study';
import { DEFAULT_SOPHIA_UNITS } from '../data/svp8Curriculum';
import { isPagesDemo } from './deployment';

const prefix = isPagesDemo ? 'studovna_pages_demo' : 'studovna_sophia';
const PACKS_STORAGE_KEY = `${prefix}_packs_v3`;
const UNITS_STORAGE_KEY = `${prefix}_units_v4`;
const TEACHER_CHAT_KEY = `${prefix}_teacher_chat_v1`;

export function loadStudyPacks(): StudyPack[] {
  try {
    const raw = window.localStorage.getItem(PACKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudyPack[]) : [];
  } catch {
    return [];
  }
}

export function saveStudyPacks(packs: StudyPack[]): void {
  try {
    window.localStorage.setItem(PACKS_STORAGE_KEY, JSON.stringify(packs));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadThematicUnits(): ThematicUnit[] {
  try {
    const raw = window.localStorage.getItem(UNITS_STORAGE_KEY);
    if (!raw) return DEFAULT_SOPHIA_UNITS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ThematicUnit[]) : DEFAULT_SOPHIA_UNITS;
  } catch {
    return DEFAULT_SOPHIA_UNITS;
  }
}

export function saveThematicUnits(units: ThematicUnit[]): void {
  try {
    window.localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(units));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadTeacherMessages(): TutorMessage[] {
  try {
    const raw = window.localStorage.getItem(TEACHER_CHAT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TutorMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveTeacherMessages(messages: TutorMessage[]): void {
  try {
    window.localStorage.setItem(TEACHER_CHAT_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
