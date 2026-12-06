import { useMemo, useState } from 'react';
import { ArrowRight, Camera, Trash2 } from 'lucide-react';
import type { StudyPack, SubjectCode, ThematicUnit } from '../types/study';
import { CORE_STUDY_SUBJECTS, SOPHIA_SUBJECTS } from '../data/sophiaTimetable';
import { calculatePackMastery, pluralSk } from '../utils/studyEngine';
import { ResilientImage } from './ResilientImage';
import { isPagesDemo } from '../utils/deployment';

interface PacksListViewProps {
  packs: StudyPack[];
  units: ThematicUnit[];
  onSelectPack: (packId: string) => void;
  onDeletePack: (packId: string) => void;
  onOpenUpload: (subjectCode?: SubjectCode) => void;
}

export function PacksListView({
  packs,
  units,
  onSelectPack,
  onDeletePack,
  onOpenUpload,
}: PacksListViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<SubjectCode | 'ALL'>('ALL');

  const filteredPacks = useMemo(() => {
    if (subjectFilter === 'ALL') return packs;
    return packs.filter((p) => p.subjectCode === subjectFilter);
  }, [packs, subjectFilter]);

  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-blue-700">Prehľad zošitov</p>
          <h1 className="font-display text-3xl font-bold text-slate-900 tracking-tight">
            Nafotené zošity, domáce plány a testy
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isPagesDemo
              ? 'Verejná ukážka neprijíma fotografie ani iné súbory. V časti Celky nájdeš témy na precvičenie.'
              : 'Zošity na jednom mieste — s plánom na doma, kartičkami, testami a doučovateľkou.'}
          </p>
        </div>

        {!isPagesDemo && <button
          type="button"
          onClick={() => onOpenUpload(subjectFilter === 'ALL' ? 'MAT' : subjectFilter)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          <span>Nafotiť nový zošit</span>
        </button>}
      </div>

      {/* Subject filter */}
      <div
        className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
        role="group"
        aria-label="Filter nafotených zošitov podľa predmetu"
      >
        <button
          type="button"
          onClick={() => setSubjectFilter('ALL')}
          aria-pressed={subjectFilter === 'ALL'}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            subjectFilter === 'ALL'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Všetky ({packs.length})
        </button>
        {CORE_STUDY_SUBJECTS.map((sub) => {
          const count = packs.filter((p) => p.subjectCode === sub.code).length;
          return (
            <button
              key={sub.code}
              type="button"
              onClick={() => setSubjectFilter(sub.code)}
              aria-pressed={subjectFilter === sub.code}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subjectFilter === sub.code
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {sub.code} {count > 0 ? `(${count})` : ''}
            </button>
          );
        })}
      </div>

      {filteredPacks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Zatiaľ tu nie sú žiadne nafotené zošity
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {isPagesDemo
              ? 'Na učenie bez zošita môžeš použiť aj ťaháky so vzorcami a krokovú kalkulačku.'
              : 'Nahraj strany zo zošita alebo vlož poznámky, z ktorých chceš pripraviť plán učenia.'}
          </p>
          {!isPagesDemo && <button
            type="button"
            onClick={() => onOpenUpload(subjectFilter === 'ALL' ? 'MAT' : subjectFilter)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>Nafotiť prvý zošit</span>
          </button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPacks.map((pack) => {
            const mastery = calculatePackMastery(pack);
            const sub = SOPHIA_SUBJECTS[pack.subjectCode];
            const linkedUnit = pack.unitId ? unitMap.get(pack.unitId) : undefined;
            const firstImage = pack.attachments.find((a) => a.previewDataUrl);

            return (
              <article
                key={pack.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                {firstImage?.previewDataUrl && (
                  <div className="aspect-[16/10] w-full bg-slate-100 border-b border-slate-200/80 overflow-hidden">
                    <ResilientImage
                      src={firstImage.previewDataUrl}
                      alt={`Fotka zo zošita pre ${pack.title}`}
                      fallbackTitle={pack.title}
                      fallbackSubtitle={sub?.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5 truncate">
                        <span className="font-semibold text-blue-700">
                          {sub?.name ?? pack.subjectCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{pack.lessonDateIso}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePack(pack.id)}
                        aria-label={`Odstrániť balíček ${pack.title}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {pack.title}
                    </h2>

                    {linkedUnit && (
                      <p className="text-xs text-slate-500 truncate">Celok: {linkedUnit.title}</p>
                    )}

                    <p className="text-sm text-slate-600 line-clamp-3">{pack.summary}</p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="tabular-nums">
                        {pluralSk(pack.flashcards.length, 'kartička', 'kartičky', 'kartičiek')} ·{' '}
                        {pluralSk(pack.quizQuestions.length, 'otázka', 'otázky', 'otázok')}
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {mastery.percent} %
                      </span>
                    </div>

                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-700 transition-all duration-200"
                        style={{ width: `${mastery.percent}%` }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPack(pack.id)}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-blue-700 hover:text-white rounded-lg transition-colors cursor-pointer"
                    >
                      <span>Otvoriť domáci plán</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
