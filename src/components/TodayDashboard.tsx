import {
  Camera,
  FileSpreadsheet,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  MessageSquare,
  Cloud,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { StudyPack, SubjectCode, ThematicUnit } from '../types/study';
import {
  CORE_STUDY_SUBJECTS,
  PERIOD_TIMES,
  SOPHIA_SUBJECTS,
  SOPHIA_TIMETABLE,
  getCoreSubjectsForDay,
  getNextSchoolDayIndex,
  getSchoolDayIndex,
} from '../data/sophiaTimetable';
import { calculatePackMastery, pluralSk } from '../utils/studyEngine';
import { isPagesDemo } from '../utils/deployment';

interface TodayDashboardProps {
  packs: StudyPack[];
  units: ThematicUnit[];
  driveUser: User | null;
  hasDriveToken: boolean;
  onOpenUploadForSubject: (subjectCode?: SubjectCode, unitId?: string) => void;
  onOpenEdupageImport: (subjectCode?: SubjectCode) => void;
  onOpenTeacher: (subjectCode?: SubjectCode, unitId?: string) => void;
  onOpenDriveModal: () => void;
  onSelectPack: (packId: string) => void;
  onNavigateUnits: (subjectCode?: SubjectCode) => void;
  onOpenCheatSheets: () => void;
}

export function TodayDashboard({
  packs,
  units,
  driveUser,
  hasDriveToken,
  onOpenUploadForSubject,
  onOpenEdupageImport,
  onOpenTeacher,
  onOpenDriveModal,
  onSelectPack,
  onNavigateUnits,
  onOpenCheatSheets,
}: TodayDashboardProps) {
  const todayIdx = getSchoolDayIndex();
  const nextSchoolDayIdx = getNextSchoolDayIndex();
  const nextSchoolDay = SOPHIA_TIMETABLE[nextSchoolDayIdx];
  const nextDayCoreSubjects = getCoreSubjectsForDay(nextSchoolDayIdx);

  const prioritySubjects = CORE_STUDY_SUBJECTS.filter((s) => s.priority === 'priority');

  const countUnitsForSubject = (code: SubjectCode) =>
    units.filter((u) => u.subjectCode === code).length;

  const countPacksForSubject = (code: SubjectCode) =>
    packs.filter((p) => p.subjectCode === code).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Hero / Greeting Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <p className="font-mono text-xs sm:text-sm font-semibold text-[#3C7B1D]">
            {isPagesDemo ? 'VEREJNÁ UKÁŽKA ŠTUDOVNE' : 'ŠTUDOVŇA'} · MODELOVÉ UČIVO
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#221F1C] leading-[1.12] text-balance max-w-2xl">
            Čo si dnes chceš precvičiť?
          </h1>
          <p className="text-base text-[#4A443C] leading-relaxed max-w-xl">
            {isPagesDemo
              ? 'Vyber si tému z ukážkového rozvrhu, vyhľadaj vzorec v ťahákoch alebo vyskúšaj krokovú kalkulačku. Vlastné tematické celky môžeš pridať ručne.'
              : 'Vyber si tematický celok, pridaj poznámky zo zošita alebo preber príklad s AI učiteľom.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => isPagesDemo ? onNavigateUnits() : onOpenUploadForSubject('MAT')}
              className="mc-btn-emerald inline-flex items-center gap-2 px-5 py-3 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPagesDemo ? <BookOpen className="w-4 h-4" aria-hidden="true" /> : <Camera className="w-4 h-4" aria-hidden="true" />}
              <span>{isPagesDemo ? 'Pozrieť tematické celky' : 'Nafotiť dnešné zošity'}</span>
            </button>

            <button
              type="button"
              onClick={() => isPagesDemo ? onOpenCheatSheets() : onOpenTeacher('MAT')}
              className="mc-btn-diamond inline-flex items-center gap-2 px-4 py-3 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPagesDemo ? <BookOpen className="w-4 h-4" aria-hidden="true" /> : <MessageSquare className="w-4 h-4" aria-hidden="true" />}
              <span>{isPagesDemo ? 'Otvoriť ťaháky' : 'Spýtať sa AI učiteľa'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenEdupageImport()}
              className="mc-btn-stone inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#4E9A28]" aria-hidden="true" />
              <span>{isPagesDemo ? 'Pridať celok ručne' : 'Vložiť z EduPage'}</span>
            </button>
          </div>
        </div>

        {/* Right block: Next school day quick prep */}
        <div className="lg:col-span-5 mc-card overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F5ECE0] border-b-2 border-[#3A352F] flex items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#6B4522]">Ukážkový rozvrh</p>
              <h2 className="font-display text-lg font-bold text-[#221F1C] mt-0.5">
                {nextSchoolDay.fullLabel} — predmety na precvičenie
              </h2>
            </div>
            <span className="font-mono text-xs font-bold text-[#3C7B1D]">
              {nextDayCoreSubjects.length} predmetov
            </span>
          </div>

          <ul className="p-5 divide-y divide-[#E6DFD0]">
            {nextDayCoreSubjects.map((sub) => {
              const unitCount = countUnitsForSubject(sub.code);
              const packCount = countPacksForSubject(sub.code);
              return (
                <li
                  key={sub.code}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#221F1C] truncate">
                      {sub.name}{' '}
                      <span className="font-mono text-xs font-normal text-[#6B6358]">
                        ({sub.code})
                      </span>
                    </p>
                    <p className="text-xs text-[#6B6358] mt-0.5">
                      {pluralSk(unitCount, 'celok', 'celky', 'celkov')} ·{' '}
                      {pluralSk(packCount, 'zošit', 'zošity', 'zošitov')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => isPagesDemo ? onNavigateUnits(sub.code) : onOpenTeacher(sub.code)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-[#0F5C6E] bg-[#E6F7FA] border border-[#1989A1]/40 hover:bg-[#D2F0F6] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isPagesDemo ? 'Celky' : 'Učiteľ'}
                    </button>
                    {!isPagesDemo && <button
                      type="button"
                      onClick={() => onOpenUploadForSubject(sub.code)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-[#23540E] bg-[#E9F6DF] border border-[#4E9A28]/40 hover:bg-[#D8EEC8] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      + Zošit
                    </button>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Google Drive "Truhlica pamäte" strip */}
      <section
        aria-label={isPagesDemo ? 'Ukladanie vo verejnej ukážke' : 'Zálohovanie na vlastný Google Disk'}
        className="mc-card-oak p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="p-2.5 bg-[#2B2723] text-[#7CE043] border-2 border-[#1A1715] shrink-0">
            <Cloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-[#221F1C]">
              {isPagesDemo ? 'Zmeny zostanú v tomto prehliadači' : 'Truhlica pamäte na tvojom Google Disku'}
            </h2>
            <p className="text-xs sm:text-sm text-[#4A443C] mt-0.5 leading-relaxed">
              {isPagesDemo ? 'Google Disk nie je súčasťou verejnej ukážky. Prihlásenie nie je potrebné. AI rozhovory, spracovanie zošitov a automatický import z EduPage vyžadujú server.'
                : driveUser && hasDriveToken
                ? `Pripojený účet: ${driveUser.email}. Celky, zošity aj pokrok môžeš uložiť na Google Disk alebo obnoviť zo zálohy.`
                : 'Prihlás sa svojím vlastným Google účtom a ukladaj si všetky zošity, testy aj pokrok na svoj vlastný Google Disk — z telefónu aj počítača.'}
            </p>
          </div>
        </div>

        {!isPagesDemo && <button
          type="button"
          onClick={onOpenDriveModal}
          className="mc-btn-stone px-4 py-2.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          {driveUser && hasDriveToken ? 'Uložiť / obnoviť z Disku' : 'Prihlásiť Google Disk'}
        </button>}
      </section>

      <section aria-label="Predmety na opakovanie" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#221F1C]">
              Predmety na krátke opakovanie
            </h2>
            <p className="text-sm text-[#4A443C] mt-1">
              Vyber si predmet a pozri si dostupné témy. Zobrazené známky sú vymyslené príklady.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateUnits()}
            className="inline-flex items-center gap-1 text-sm font-bold text-[#3C7B1D] hover:underline self-start sm:self-auto whitespace-nowrap cursor-pointer"
          >
            <span>Všetky tematické celky ({units.length})</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {prioritySubjects.map((sub) => {
            const unitCount = countUnitsForSubject(sub.code);
            const packCount = countPacksForSubject(sub.code);
            return (
              <article
                key={sub.code}
                className="mc-card border-t-4 border-t-[#C98212] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B6358]">
                    <span className="font-mono font-bold text-[#9A6008]">{sub.code}</span>
                    <span className="font-mono tabular-nums truncate">
                      Ukážkové známky: {sub.gradesSummary}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#221F1C]">{sub.name}</h3>
                  <p className="text-xs text-[#4A443C] leading-relaxed">{sub.encouragementNote}</p>
                </div>

                <div className="pt-3 border-t border-[#E6DFD0] flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onNavigateUnits(sub.code)}
                    className="font-semibold text-[#4A443C] hover:text-[#221F1C] underline cursor-pointer"
                  >
                    {pluralSk(unitCount, 'celok', 'celky', 'celkov')} ·{' '}
                    {pluralSk(packCount, 'zošit', 'zošity', 'zošitov')}
                  </button>
                  {!isPagesDemo && <button
                    type="button"
                    onClick={() => onOpenTeacher(sub.code)}
                    className="font-bold text-[#147489] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Učiteľ →
                  </button>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Active Daily Home Study Plans OR Clean Starter Empty State */}
      <section aria-label="Dnešný učebný plán a nafotené zošity" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#221F1C]">
              Tvoje domáce plány zo zošitov
            </h2>
            <p className="text-sm text-[#4A443C] mt-1">
              {isPagesDemo
                ? 'Tu sa zobrazujú plány z uložených zošitov. V ukážke sa nové zošity nenahrávajú.'
                : 'Zo zošita môžeš vytvoriť plán s poznámkami, kartičkami a testami.'}
            </p>
          </div>
        </div>

        {packs.length === 0 ? (
          <div className="mc-card p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono text-xs font-bold text-[#3C7B1D]">
                DOMÁCE PLÁNY
              </p>
              <h3 className="font-display text-xl font-bold text-[#221F1C]">
                Zatiaľ tu nemáš nahratý žiadny zošit
              </h3>
              <p className="text-sm text-[#4A443C] leading-relaxed">
                {isPagesDemo
                  ? 'Začni ukážkovým celkom z matematiky alebo nájdi ďalší predmet v rozvrhu.'
                  : 'Začni ukážkovým celkom z matematiky alebo pridaj zošit s vlastným učivom.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {!isPagesDemo && <button
                type="button"
                onClick={() => onOpenUploadForSubject('MAT')}
                className="mc-btn-emerald inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Nafotiť zošit z matematiky</span>
              </button>}
              <button
                type="button"
                onClick={() => onNavigateUnits('MAT')}
                className="mc-btn-stone inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Pozrieť celky z MAT</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {packs.slice(0, 6).map((pack) => {
              const stats = calculatePackMastery(pack);
              const subjectInfo = SOPHIA_SUBJECTS[pack.subjectCode];
              return (
                <article
                  key={pack.id}
                  className="mc-card p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B6358]">
                      <span className="font-bold text-[#3C7B1D]">
                        {subjectInfo?.name ?? pack.subjectCode} ({pack.subjectCode})
                      </span>
                      <span className="font-mono tabular-nums">{pack.lessonDateIso}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#221F1C] leading-snug">
                      {pack.title}
                    </h3>
                    <p className="text-sm text-[#4A443C] line-clamp-2">{pack.summary}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#E6DFD0]">
                    <div className="flex items-center justify-between text-xs text-[#4A443C]">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#4E9A28]" aria-hidden="true" />
                        Plán: {stats.completedPlanSteps}/{stats.totalPlanSteps} krokov
                      </span>
                      <span className="font-mono font-bold text-[#221F1C] tabular-nums">
                        XP {stats.percent} %
                      </span>
                    </div>

                    <div className="mc-xp-track">
                      <div className="mc-xp-fill" style={{ width: `${stats.percent}%` }} />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPack(pack.id)}
                      className="mc-btn-stone w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold cursor-pointer"
                    >
                      <span>Otvoriť domáci plán</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label="Ukážkový rozvrh hodín" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#221F1C]">
              Ukážkový týždenný rozvrh
            </h2>
            <p className="text-sm text-[#4A443C] mt-1">
              {isPagesDemo
                ? 'Vyber zvýraznený predmet a pozri si jeho tematické celky.'
                : 'Vyber predmet v rozvrhu a pridaj k nemu zošit.'}
            </p>
          </div>
          <p className="font-mono text-xs text-[#6B6358]">
            Modelový týždeň
          </p>
        </div>

        <div className="mc-card overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-[#3A352F] bg-[#2B2723] text-[#F8F5EC]">
                <th className="py-3 px-4 text-xs font-bold w-24">Deň</th>
                {PERIOD_TIMES.map((p) => (
                  <th
                    key={p.period}
                    className="py-3 px-3 text-center border-l border-[#47413B]"
                  >
                    <div className="font-mono text-xs font-bold tabular-nums">
                      {p.period}. hodina
                    </div>
                    <div className="font-mono text-[11px] font-normal text-[#C8C2B4] tabular-nums mt-0.5">
                      {p.time}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-[#E2DAC9]">
              {SOPHIA_TIMETABLE.map((day) => {
                const isToday = todayIdx === day.dayIndex;
                const isNext = nextSchoolDayIdx === day.dayIndex;
                return (
                  <tr
                    key={day.shortLabel}
                    className={isToday ? 'bg-[#E9F6DF]/55' : 'bg-[#FFFDF7]'}
                  >
                    <th
                      scope="row"
                      className="py-3.5 px-4 align-middle font-display text-base font-bold text-[#221F1C] bg-[#F5ECE0]/70"
                    >
                      <div>{day.shortLabel}</div>
                      <div className="text-[11px] font-sans font-semibold text-[#6B4522]">
                        {isToday ? 'Dnes' : isNext ? 'Najbližšie' : day.fullLabel}
                      </div>
                    </th>
                    {day.lessons.map((lesson) => {
                      const info = SOPHIA_SUBJECTS[lesson.subjectCode];
                      const isCore = info.isCoreStudy;
                      const isPriority = info.priority === 'priority';
                      return (
                        <td
                          key={`${day.shortLabel}-${lesson.period}`}
                          className="p-2 border-l border-[#E2DAC9] align-stretch"
                        >
                          <button
                            type="button"
                            disabled={isPagesDemo && !isCore}
                            onClick={() => isPagesDemo ? onNavigateUnits(lesson.subjectCode) : onOpenUploadForSubject(lesson.subjectCode)}
                            aria-label={`${day.fullLabel} ${lesson.period}. hodina: ${info.name}${isPagesDemo ? (isCore ? ' — pozrieť celky' : '') : ' — nahrať zošit'}`}
                            className={`w-full h-full min-h-[72px] p-2.5 text-left transition-colors flex flex-col justify-between cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4E9A28] border-2 ${
                              isPriority
                                ? 'bg-[#FDF4DF] hover:bg-[#F9E7BE] border-[#C98212]/70'
                                : isCore
                                  ? 'bg-[#E9F6DF]/60 hover:bg-[#D9F0C8] border-[#5FA832]/50'
                                  : 'bg-[#F8F5EE] hover:bg-[#EFEADE] border-[#D8D1C0] text-[#6B6358]'
                            }`}
                          >
                            <div className="flex items-baseline justify-between gap-1">
                              <span
                                className={`font-display text-sm font-bold ${
                                  isPriority
                                    ? 'text-[#7A4B00]'
                                    : isCore
                                      ? 'text-[#1E4A10]'
                                      : 'text-[#6B6358]'
                                }`}
                              >
                                {lesson.subjectCode}
                              </span>
                            </div>
                            <div className="text-[11px] font-medium text-[#3A352F] truncate mt-1">
                              {info.name}
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
