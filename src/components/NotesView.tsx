import { useState } from 'react';
import { Check, Circle, BookMarked, AlertTriangle } from 'lucide-react';
import type { KeyPoint } from '../types/study';

interface NotesViewProps {
  keyPoints: KeyPoint[];
  onToggleUnderstood: (pointId: string) => void;
  onInspectSource: (sourceRef: string) => void;
}

type NoteFilter = 'all' | 'todo' | 'done';

export function NotesView({
  keyPoints,
  onToggleUnderstood,
  onInspectSource,
}: NotesViewProps) {
  const [filter, setFilter] = useState<NoteFilter>('all');

  const understoodCount = keyPoints.filter((p) => p.understood).length;
  const todoCount = keyPoints.length - understoodCount;

  const filteredPoints = keyPoints.filter((point) => {
    if (filter === 'todo') return !point.understood;
    if (filter === 'done') return point.understood;
    return true;
  });

  return (
    <section aria-label="Prehľad a poznámky zo zošita" className="space-y-6">
      {/* Header & filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Poznámky zo zošita krok za krokom
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Rozdelené na malé kroky bez zahltenia. Odškrtni si každý bod, keď mu rozumieš.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          role="group"
          aria-label="Filter poznámok"
        >
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Všetky ({keyPoints.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('todo')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'todo'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Na zopakovanie ({todoCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('done')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filter === 'done'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Už viem ({understoodCount})
          </button>
        </div>
      </div>

      {filteredPoints.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-base font-semibold text-slate-900">
            {filter === 'todo'
              ? 'Skvelé, Sophia! Všetky poznámky z tohto zošita už máš zvládnuté.'
              : 'Zatiaľ nemáš žiadny bod označený ako zvládnutý.'}
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="mt-4 px-4 py-2 text-sm font-medium text-blue-700 hover:text-blue-800 underline cursor-pointer"
          >
            Zobraziť všetky poznámky
          </button>
        </div>
      ) : (
        <ol className="space-y-4">
          {filteredPoints.map((point, idx) => {
            const orderNum = String(idx + 1).padStart(2, '0');
            return (
              <li
                key={point.id}
                className={`bg-white border rounded-xl p-5 sm:p-6 transition-colors ${
                  point.understood ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-3 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        {orderNum}.
                      </span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => onInspectSource(point.sourceRef)}
                        className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 hover:underline font-medium cursor-pointer"
                      >
                        <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Overiť v zošite ({point.sourceRef})</span>
                      </button>
                    </div>

                    <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                      {point.heading}
                    </h3>

                    <p className="text-[15px] leading-relaxed text-slate-700 max-w-2xl">
                      {point.explanation}
                    </p>

                    {/* Dyscalculia step-by-step micro-steps */}
                    {point.stepByStep && point.stepByStep.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 space-y-2 max-w-2xl">
                        <p className="text-xs font-semibold text-blue-800">
                          Postup po jednom kroku
                        </p>
                        <ol className="space-y-1.5">
                          {point.stepByStep.map((step, sIdx) => (
                            <li
                              key={sIdx}
                              className="flex items-start gap-2.5 text-sm text-slate-800 leading-relaxed"
                            >
                              <span className="font-mono text-xs font-semibold text-blue-700 mt-0.5 tabular-nums shrink-0">
                                {sIdx + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Real-life concrete visual analogy */}
                    {point.realLifeAnalogy && (
                      <p className="pt-3 border-t border-slate-100 text-sm text-slate-600 max-w-2xl">
                        <span className="font-semibold text-slate-900">
                          Predstav si to takto:{' '}
                        </span>
                        {point.realLifeAnalogy}
                      </p>
                    )}

                    {/* Gentle heads-up for sign/unit traps */}
                    {point.watchOut && (
                      <p className="pt-3 border-t border-slate-100 text-sm text-amber-900 flex items-start gap-2 max-w-2xl">
                        <AlertTriangle
                          className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>
                          <strong className="font-semibold">Pozor na častý chyták: </strong>
                          {point.watchOut}
                        </span>
                      </p>
                    )}

                    {point.memoryTip && (
                      <p className="pt-3 border-t border-slate-100 text-sm text-slate-600 max-w-2xl">
                        <span className="font-semibold text-slate-900">
                          Pomôcka na zapamätanie:{' '}
                        </span>
                        {point.memoryTip}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleUnderstood(point.id)}
                    aria-pressed={point.understood}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      point.understood
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {point.understood ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        <span>Už viem</span>
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4 text-slate-400" aria-hidden="true" />
                        <span>Označiť ako zvládnuté</span>
                      </>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
