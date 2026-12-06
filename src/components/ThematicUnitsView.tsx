import { useMemo, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  MessageSquare,
  Trash2,
  ArrowRight,
} from 'lucide-react';
import type { StudyPack, SubjectCode, ThematicUnit } from '../types/study';
import { CORE_STUDY_SUBJECTS, SOPHIA_SUBJECTS } from '../data/sophiaTimetable';
import { calculatePackMastery, pluralSk } from '../utils/studyEngine';
import { isPagesDemo } from '../utils/deployment';

interface ThematicUnitsViewProps {
  units: ThematicUnit[];
  packs: StudyPack[];
  initialSubjectFilter?: SubjectCode | 'ALL';
  onOpenEdupageImport: (subjectCode?: SubjectCode) => void;
  onOpenUploadForUnit: (subjectCode: SubjectCode, unitId: string) => void;
  onOpenTeacherForUnit: (subjectCode: SubjectCode, unitId: string) => void;
  onSelectPack: (packId: string) => void;
  onDeleteUnit: (unitId: string) => void;
}

export function ThematicUnitsView({
  units,
  packs,
  initialSubjectFilter = 'ALL',
  onOpenEdupageImport,
  onOpenUploadForUnit,
  onOpenTeacherForUnit,
  onSelectPack,
  onDeleteUnit,
}: ThematicUnitsViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectCode | 'ALL'>(initialSubjectFilter);
  const [expandedUnitIds, setExpandedUnitIds] = useState<Record<string, boolean>>(() =>
    units.length ? { [units[0].id]: true } : {},
  );

  const filteredUnits = useMemo(() => {
    if (subjectFilter === 'ALL') return units;
    return units.filter((u) => u.subjectCode === subjectFilter);
  }, [units, subjectFilter]);

  const toggleExpand = (id: string) => {
    setExpandedUnitIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b-2 border-[#D8D1C0]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="font-mono text-xs font-bold text-[#3C7B1D]">
            PREHĽAD UČIVA
          </p>
          <h1 className="font-display text-3xl font-bold text-[#221F1C] tracking-tight">
            Tematické celky podľa predmetov
          </h1>
          <p className="text-sm text-[#4A443C] leading-relaxed">
            Prezri si ukážkové témy podľa predmetu alebo pridaj vlastný celok.
            {isPagesDemo && ' Vo verejnej ukážke môžeš pridávať celky ručne bez odoslania na server.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenEdupageImport(subjectFilter === 'ALL' ? 'FYZ' : subjectFilter)
          }
          className="mc-btn-emerald inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
          <span>{isPagesDemo ? 'Pridať celok ručne' : 'Vložiť učivo z EduPage'}</span>
        </button>
      </div>

      {/* Subject filter tabs */}
      <div
        className="flex items-center gap-1.5 p-1.5 bg-[#EAE4D6] border-2 border-[#3A352F] overflow-x-auto max-w-full"
        role="group"
        aria-label="Filter tematických celkov podľa predmetu"
      >
        <button
          type="button"
          onClick={() => setSubjectFilter('ALL')}
          aria-pressed={subjectFilter === 'ALL'}
          className={`px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subjectFilter === 'ALL'
              ? 'bg-[#2B2723] text-[#9BE869]'
              : 'text-[#3A352F] hover:bg-[#FFFDF7]'
          }`}
        >
          Všetky ({units.length})
        </button>
        {CORE_STUDY_SUBJECTS.map((sub) => {
          const count = units.filter((u) => u.subjectCode === sub.code).length;
          return (
            <button
              key={sub.code}
              type="button"
              onClick={() => setSubjectFilter(sub.code)}
              aria-pressed={subjectFilter === sub.code}
              className={`px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subjectFilter === sub.code
                  ? 'bg-[#2B2723] text-[#9BE869]'
                  : 'text-[#3A352F] hover:bg-[#FFFDF7]'
              }`}
            >
              {sub.code} {count > 0 ? `(${count})` : ''}
            </button>
          );
        })}
      </div>

      {/* Units list */}
      {filteredUnits.length === 0 ? (
        <div className="mc-card p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-[#221F1C]">
            {subjectFilter === 'ALL'
              ? 'Zatiaľ tu nie sú žiadne tematické celky'
              : `Predmet ${SOPHIA_SUBJECTS[subjectFilter].name} zatiaľ nemá tematické celky`}
          </h2>
          <p className="text-sm text-[#4A443C] max-w-md mx-auto">
            {isPagesDemo
              ? 'Zadaj názov celku a podľa potreby pridaj zoznam tém.'
              : 'Pridaj celok ručne alebo ho vytvor zo zoznamu tém z EduPage.'}
          </p>
          <button
            type="button"
            onClick={() =>
              onOpenEdupageImport(subjectFilter === 'ALL' ? 'FYZ' : subjectFilter)
            }
            className="mc-btn-emerald inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
            <span>{isPagesDemo ? 'Pridať celok ručne' : 'Vložiť učivo z EduPage'}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredUnits.map((unit) => {
            const sub = SOPHIA_SUBJECTS[unit.subjectCode];
            const linkedPacks = packs.filter((p) => p.unitId === unit.id);
            const isExpanded = Boolean(expandedUnitIds[unit.id]);

            return (
              <article
                key={unit.id}
                className={`mc-card p-6 space-y-5 ${
                  unit.source === 'edupage' ? 'border-t-4 border-t-[#4E9A28]' : ''
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6358]">
                      <span className="font-mono font-bold text-[#3C7B1D]">
                        {sub?.name ?? unit.subjectCode} ({unit.subjectCode})
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#221F1C]">
                        {unit.source === 'edupage'
                          ? 'Import z EduPage'
                          : unit.source === 'svp'
                            ? 'ŠVP 8. ročník'
                            : 'Ručne pridaný celok'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {pluralSk(unit.lessons.length, 'téma', 'témy', 'tém')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {pluralSk(linkedPacks.length, 'nafotený zošit', 'nafotené zošity', 'nafotených zošitov')}
                      </span>
                      {sub?.needsDyscalculiaSupport && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#0F5C6E] font-medium">Podpora pre dyskalkúliu</span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-xl font-bold text-[#221F1C]">{unit.title}</h2>
                    {unit.summary && (
                      <p className="text-sm text-[#4A443C] leading-relaxed">{unit.summary}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isPagesDemo && <>
                    <button
                      type="button"
                      onClick={() => onOpenTeacherForUnit(unit.subjectCode, unit.id)}
                      className="mc-btn-diamond inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      <span>Precvičiť s učiteľom</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenUploadForUnit(unit.subjectCode, unit.id)}
                      className="mc-btn-emerald inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      <span>Nafotiť zošit k celku</span>
                    </button>
                    </>}
                    <button
                      type="button"
                      onClick={() => onDeleteUnit(unit.id)}
                      aria-label={`Odstrániť tematický celok ${unit.title}`}
                      className="p-2 text-[#6B6358] hover:text-[#C8372D] border-2 border-[#D8D1C0] hover:border-[#C8372D] bg-[#FFFDF7] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Linked notebook study packs */}
                {linkedPacks.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-700">
                      Nafotené zošity a domáce plány v tomto celku
                    </p>
                    <div className="divide-y divide-slate-100">
                      {linkedPacks.map((pack) => {
                        const mastery = calculatePackMastery(pack);
                        return (
                          <div
                            key={pack.id}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{pack.title}</p>
                              <p className="text-xs text-slate-500 font-mono tabular-nums">
                                {pack.lessonDateIso} · zvládnuté {mastery.percent} %
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSelectPack(pack.id)}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline self-start sm:self-auto cursor-pointer"
                            >
                              <span>Otvoriť plán a testy</span>
                              <ArrowRight className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Collapsible lesson list */}
                {unit.lessons.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => toggleExpand(unit.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          <span>{unit.source === 'edupage' ? 'Skryť preberané hodiny z EduPage' : 'Skryť témy celku'} ({unit.lessons.length})</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          <span>{unit.source === 'edupage' ? 'Zobraziť preberané hodiny z EduPage' : 'Zobraziť témy celku'} ({unit.lessons.length})</span>
                        </>
                      )}
                    </button>

                    {isExpanded && (
                      <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-700">
                        {unit.lessons.map((lesson, i) => (
                          <li key={i} className="py-1 border-b border-slate-100/80">
                            {lesson}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
