import { useState } from 'react';
import {
  Check,
  X,
  RotateCcw,
  Lightbulb,
  BookMarked,
  AlertCircle,
} from 'lucide-react';
import type { FillBlankItem, QuizQuestion } from '../types/study';
import { checkFillBlankAnswer, gradeQuizAttempt } from '../utils/studyEngine';

interface QuizViewProps {
  questions: QuizQuestion[];
  fillBlanks: FillBlankItem[];
  onRecordQuizResult: (score: number, total: number, mode: 'mcq' | 'fill') => void;
  onInspectSource: (sourceRef: string) => void;
}

type PracticeTab = 'mcq' | 'fill';
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizView({
  questions,
  fillBlanks,
  onRecordQuizResult,
  onInspectSource,
}: QuizViewProps) {
  const [practiceTab, setPracticeTab] = useState<PracticeTab>('mcq');

  // Multiple-choice state
  const [activeQuestionIds, setActiveQuestionIds] = useState<string[] | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [mcqSubmitted, setMcqSubmitted] = useState(false);
  const [mcqValidationError, setMcqValidationError] = useState<string | null>(null);

  // Fill-in-the-blank state
  const [fillInputs, setFillInputs] = useState<Record<string, string>>({});
  const [fillChecked, setFillChecked] = useState<Record<string, boolean>>({});
  const [fillHintsShown, setFillHintsShown] = useState<Record<string, boolean>>({});
  const [fillRevealed, setFillRevealed] = useState<Record<string, boolean>>({});

  const visibleQuestions = activeQuestionIds
    ? questions.filter((q) => activeQuestionIds.includes(q.id))
    : questions;

  const answeredCount = visibleQuestions.filter((q) => selectedAnswers[q.id] !== undefined).length;
  const mcqGrade = mcqSubmitted ? gradeQuizAttempt(visibleQuestions, selectedAnswers) : null;

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (mcqSubmitted) return;
    setMcqValidationError(null);
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitMcq = () => {
    if (answeredCount < visibleQuestions.length) {
      const remaining = visibleQuestions.length - answeredCount;
      setMcqValidationError(
        `Odpovedz prosím ešte na ${remaining} ${
          remaining === 1 ? 'otázku' : remaining < 5 ? 'otázky' : 'otázok'
        }, aby sme vedeli vyhodnotiť celý test.`,
      );
      return;
    }
    setMcqValidationError(null);
    setMcqSubmitted(true);
    const result = gradeQuizAttempt(visibleQuestions, selectedAnswers);
    onRecordQuizResult(result.score, result.total, 'mcq');
  };

  const handleRetryAllMcq = () => {
    setActiveQuestionIds(null);
    setSelectedAnswers({});
    setMcqSubmitted(false);
    setMcqValidationError(null);
  };

  const handleRetryMissedMcq = () => {
    if (!mcqGrade || mcqGrade.missedIds.length === 0) return;
    setActiveQuestionIds(mcqGrade.missedIds);
    setSelectedAnswers({});
    setMcqSubmitted(false);
    setMcqValidationError(null);
  };

  const handleCheckSingleFill = (id: string) => {
    setFillChecked((prev) => ({ ...prev, [id]: true }));
  };

  const handleCheckAllFill = () => {
    const nextChecked: Record<string, boolean> = {};
    let correctCount = 0;
    for (const item of fillBlanks) {
      nextChecked[item.id] = true;
      const result = checkFillBlankAnswer(fillInputs[item.id] ?? '', item.answer);
      if (result.isCorrect) correctCount += 1;
    }
    setFillChecked(nextChecked);
    onRecordQuizResult(correctCount, fillBlanks.length, 'fill');
  };

  const handleResetFill = () => {
    setFillInputs({});
    setFillChecked({});
    setFillHintsShown({});
    setFillRevealed({});
  };

  const checkedFillCount = fillBlanks.filter((item) => fillChecked[item.id]).length;
  const correctFillCount = fillBlanks.filter(
    (item) =>
      fillChecked[item.id] &&
      checkFillBlankAnswer(fillInputs[item.id] ?? '', item.answer).isCorrect,
  ).length;

  return (
    <section aria-label="Testy a doplňovačka z prílohy" className="space-y-6">
      {/* Header & sub-mode switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Precvičenie pred písomkou</h2>
          <p className="text-sm text-slate-600 mt-1">
            Over si, či ovládaš všetky pojmy a súvislosti z tvojej prílohy.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto"
          role="tablist"
          aria-label="Typ precvičenia"
        >
          <button
            type="button"
            role="tab"
            aria-selected={practiceTab === 'mcq'}
            onClick={() => setPracticeTab('mcq')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              practiceTab === 'mcq'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Kvíz s výberom ({questions.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={practiceTab === 'fill'}
            onClick={() => setPracticeTab('fill')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              practiceTab === 'fill'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Doplňovačka ({fillBlanks.length})
          </button>
        </div>
      </div>

      {/* MULTIPLE-CHOICE QUIZ */}
      {practiceTab === 'mcq' && (
        <div className="space-y-5">
          {mcqGrade && (
            <div
              data-testid="quiz-result-banner"
              className={`rounded-xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                mcqGrade.percent >= 80
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-blue-50/60 border-blue-200'
              }`}
            >
              <div>
                <p className="text-xs font-semibold text-slate-600">Vyhodnotenie testu</p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {mcqGrade.score} / {mcqGrade.total} správne ({mcqGrade.percent} %)
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  {mcqGrade.percent === 100
                    ? 'Perfektné! Máš toto učivo z prílohy v malíčku.'
                    : mcqGrade.percent >= 70
                      ? 'Veľmi dobrý výsledok. Pozri si nižšie vysvetlenia pri chýbajúcich otázkach.'
                      : 'Nevadí, presne na toto slúži trénovanie. Zopakuj si len otázky s chybou.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {mcqGrade.missedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleRetryMissedMcq}
                    className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Zopakovať len chyby ({mcqGrade.missedIds.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRetryAllMcq}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Celý test znova</span>
                </button>
              </div>
            </div>
          )}

          {visibleQuestions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              Tento balíček zatiaľ nemá pripravené testové otázky.
            </div>
          ) : (
            <ol className="space-y-4">
              {visibleQuestions.map((q, idx) => {
                const chosen = selectedAnswers[q.id];
                const isCorrect = chosen === q.correctIndex;
                return (
                  <li
                    key={q.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-700 tabular-nums">
                            Otázka {idx + 1} / {visibleQuestions.length}
                          </span>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => onInspectSource(q.sourceRef)}
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium cursor-pointer"
                          >
                            <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{q.sourceRef}</span>
                          </button>
                        </div>
                        <h3 className="text-base sm:text-lg font-semibold text-slate-900">
                          {q.question}
                        </h3>
                      </div>

                      {mcqSubmitted && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <Check className="w-4 h-4" aria-hidden="true" />
                              <span>Správne</span>
                            </>
                          ) : (
                            <>
                              <X className="w-4 h-4" aria-hidden="true" />
                              <span>Nesprávne</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = chosen === optIdx;
                        const isRightOption = optIdx === q.correctIndex;

                        let styleClasses =
                          'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/30';
                        if (!mcqSubmitted && isSelected) {
                          styleClasses = 'border-blue-600 bg-blue-50 text-blue-950 font-medium';
                        } else if (mcqSubmitted && isRightOption) {
                          styleClasses =
                            'border-emerald-400 bg-emerald-50 text-emerald-950 font-medium';
                        } else if (mcqSubmitted && isSelected && !isRightOption) {
                          styleClasses = 'border-rose-300 bg-rose-50 text-rose-900';
                        } else if (mcqSubmitted) {
                          styleClasses = 'border-slate-200 bg-slate-50/50 text-slate-500';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={mcqSubmitted}
                            onClick={() => handleSelectOption(q.id, optIdx)}
                            aria-pressed={isSelected}
                            className={`flex items-start gap-3 text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-blue-600 ${styleClasses}`}
                          >
                            <span className="font-mono text-xs font-semibold mt-0.5 shrink-0">
                              {OPTION_LETTERS[optIdx] ?? optIdx + 1}.
                            </span>
                            <span className="flex-1">{opt}</span>
                            {mcqSubmitted && isRightOption && (
                              <Check
                                className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                            {mcqSubmitted && isSelected && !isRightOption && (
                              <X
                                className="w-4 h-4 text-rose-700 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {mcqSubmitted && q.explanation && (
                      <p className="pt-3 border-t border-slate-100 text-sm text-slate-600">
                        <span className="font-semibold text-slate-900">Podľa prílohy: </span>
                        {q.explanation}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          {!mcqSubmitted && visibleQuestions.length > 0 && (
            <div className="pt-2 space-y-3">
              {mcqValidationError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>{mcqValidationError}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-slate-600 font-mono tabular-nums">
                  Zodpovedané: {answeredCount} / {visibleQuestions.length}
                </p>
                <button
                  type="button"
                  onClick={handleSubmitMcq}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Vyhodnotiť test
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FILL-IN-THE-BLANK PRACTICE */}
      {practiceTab === 'fill' && (
        <div className="space-y-5">
          {checkedFillCount > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-100/80 border border-slate-200 rounded-xl px-5 py-3.5 text-sm">
              <p className="text-slate-800">
                Overené vety:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {correctFillCount} / {checkedFillCount} správne
                </span>{' '}
                (tolerujeme aj písanie bez diakritiky)
              </p>
              <button
                type="button"
                onClick={handleResetFill}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline self-start sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Vymazať a skúsiť znova</span>
              </button>
            </div>
          )}

          {fillBlanks.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
              Tento balíček zatiaľ nemá pripravenú doplňovačku.
            </div>
          ) : (
            <ol className="space-y-4">
              {fillBlanks.map((item, idx) => {
                const value = fillInputs[item.id] ?? '';
                const isChecked = Boolean(fillChecked[item.id]);
                const result = isChecked ? checkFillBlankAnswer(value, item.answer) : null;
                const hintOpen = Boolean(fillHintsShown[item.id]);
                const revealed = Boolean(fillRevealed[item.id]);

                return (
                  <li
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-700 tabular-nums">
                        Veta {idx + 1} / {fillBlanks.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => onInspectSource(item.sourceRef)}
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium cursor-pointer"
                      >
                        <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{item.sourceRef}</span>
                      </button>
                    </div>

                    <div className="text-[15px] sm:text-base leading-relaxed text-slate-900">
                      <label htmlFor={`fill-input-${item.id}`} className="sr-only">
                        Doplň chýbajúci pojem do vety {idx + 1}
                      </label>
                      <span>{item.sentenceBefore}</span>
                      <input
                        id={`fill-input-${item.id}`}
                        type="text"
                        value={value}
                        onChange={(e) => {
                          setFillInputs((prev) => ({ ...prev, [item.id]: e.target.value }));
                          if (fillChecked[item.id]) {
                            setFillChecked((prev) => ({ ...prev, [item.id]: false }));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCheckSingleFill(item.id);
                          }
                        }}
                        placeholder="doplň pojem..."
                        className={`inline-block mx-1.5 my-1 px-3 py-1.5 w-48 sm:w-56 text-sm font-medium rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                          result?.isCorrect
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                            : result && !result.isCorrect
                              ? 'border-rose-300 bg-rose-50 text-rose-950'
                              : 'border-slate-300 bg-slate-50 text-slate-900 focus:bg-white'
                        }`}
                      />
                      <span>{item.sentenceAfter}</span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleCheckSingleFill(item.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                        >
                          Overiť odpoveď
                        </button>

                        {item.hint && (
                          <button
                            type="button"
                            onClick={() =>
                              setFillHintsShown((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 hover:text-amber-950 cursor-pointer"
                          >
                            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{hintOpen ? 'Skryť nápovedu' : 'Nápoveda'}</span>
                          </button>
                        )}

                        {result && !result.isCorrect && !revealed && (
                          <button
                            type="button"
                            onClick={() =>
                              setFillRevealed((prev) => ({ ...prev, [item.id]: true }))
                            }
                            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                          >
                            Ukázať správne riešenie
                          </button>
                        )}
                      </div>

                      {result && (
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            result.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {result.isCorrect ? (
                            <>
                              <Check className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {result.exactMatch
                                  ? 'Správne!'
                                  : `Správne (presný tvar: ${item.answer})`}
                              </span>
                            </>
                          ) : (
                            <>
                              <X className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {revealed
                                  ? `Správna odpoveď: ${item.answer}`
                                  : 'Ešte nie úplne — skús znova alebo použi nápovedu.'}
                              </span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    {hintOpen && item.hint && (
                      <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                        Nápoveda: {item.hint}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          {fillBlanks.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCheckAllFill}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                Overiť celú doplňovačku
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
