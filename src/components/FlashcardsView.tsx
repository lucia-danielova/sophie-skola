import { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  Shuffle,
  Lightbulb,
  Check,
  AlertCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  BookMarked,
} from 'lucide-react';
import type { Flashcard, FlashcardConfidence } from '../types/study';
import { filterFlashcardsForReview, shuffleItems } from '../utils/studyEngine';

interface FlashcardsViewProps {
  flashcards: Flashcard[];
  onRateCard: (cardId: string, confidence: FlashcardConfidence) => void;
  onInspectSource: (sourceRef: string) => void;
}

const CONFIDENCE_LABELS: Record<FlashcardConfidence, string> = {
  new: 'Nová kartička',
  hard: 'Ešte neviem',
  learning: 'Skoro to viem',
  mastered: 'Viem naspamäť',
};

export function FlashcardsView({
  flashcards,
  onRateCard,
  onInspectSource,
}: FlashcardsViewProps) {
  const [onlyDifficult, setOnlyDifficult] = useState(false);
  const [customOrderIds, setCustomOrderIds] = useState<string[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const deck = useMemo(() => {
    const filtered = filterFlashcardsForReview(flashcards, onlyDifficult);
    if (!customOrderIds) return filtered;
    const map = new Map(filtered.map((c) => [c.id, c]));
    const ordered = customOrderIds.map((id) => map.get(id)).filter((c): c is Flashcard => Boolean(c));
    // Include any cards not in customOrderIds
    const remaining = filtered.filter((c) => !customOrderIds.includes(c.id));
    return [...ordered, ...remaining];
  }, [flashcards, onlyDifficult, customOrderIds]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex] ?? null;

  const masteredCount = flashcards.filter((c) => c.confidence === 'mastered').length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (!activeCard) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === '1') {
        handleRate('hard');
      } else if (e.key === '2') {
        handleRate('learning');
      } else if (e.key === '3') {
        handleRate('mastered');
      } else if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const goNext = () => {
    if (deck.length <= 1) return;
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev + 1) % deck.length);
  };

  const goPrev = () => {
    if (deck.length <= 1) return;
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev - 1 + deck.length) % deck.length);
  };

  const handleRate = (confidence: FlashcardConfidence) => {
    if (!activeCard) return;
    onRateCard(activeCard.id, confidence);
    setIsFlipped(false);
    setShowHint(false);
    if (onlyDifficult && confidence === 'mastered') {
      setCurrentIndex((prev) => Math.max(0, Math.min(prev, deck.length - 2)));
    } else if (deck.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % deck.length);
    }
  };

  const handleShuffle = () => {
    const shuffled = shuffleItems(deck).map((c) => c.id);
    setCustomOrderIds(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  };

  const handleToggleDifficult = (nextOnlyDifficult: boolean) => {
    setOnlyDifficult(nextOnlyDifficult);
    setCustomOrderIds(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setShowHint(false);
  };

  return (
    <section aria-label="Kartičky na precvičovanie" className="space-y-6">
      {/* Controls bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Opakovacie kartičky</h2>
          <p className="text-sm text-slate-600 mt-1">
            Klikni na kartičku alebo stlač medzerník pre otočenie. Zvládnuté:{' '}
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {masteredCount} / {flashcards.length}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Výber kartičiek"
          >
            <button
              type="button"
              onClick={() => handleToggleDifficult(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !onlyDifficult
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Všetky ({flashcards.length})
            </button>
            <button
              type="button"
              onClick={() => handleToggleDifficult(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyDifficult
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Na precvičenie ({flashcards.length - masteredCount})
            </button>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            disabled={deck.length < 2}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Zamiešať</span>
          </button>
        </div>
      </div>

      {/* Active card stage or completion message */}
      {!activeCard ? (
        <div className="bg-white border border-emerald-200 rounded-xl p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-700">
            <Check className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-xl font-semibold text-slate-900">
            Všetky kartičky z tejto prílohy už vieš naspamäť!
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Skvelá práca. Môžeš si ich prejsť ešte raz od začiatku alebo si hneď otestovať vedomosti v kvíze.
          </p>
          <button
            type="button"
            onClick={() => handleToggleDifficult(false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Zopakovať všetky kartičky</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top card metadata & navigation */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                Kartička {safeIndex + 1} / {deck.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>Stav: {CONFIDENCE_LABELS[activeCard.confidence]}</span>
            </div>
            <button
              type="button"
              onClick={() => onInspectSource(activeCard.sourceRef)}
              className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium cursor-pointer"
            >
              <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Z prílohy ({activeCard.sourceRef})</span>
            </button>
          </div>

          {/* 3D Flip Card */}
          <div className="flip-perspective">
            <div
              className={`flip-card-inner relative w-full min-h-[300px] sm:min-h-[330px] ${
                isFlipped ? 'is-flipped' : ''
              }`}
            >
              {/* Front face */}
              <div
                aria-hidden={isFlipped}
                inert={isFlipped}
                className={`flip-card-face absolute inset-0 bg-white border border-slate-200 rounded-xl p-6 sm:p-10 flex flex-col justify-between shadow-xs ${
                  isFlipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-slate-500">
                    Otázka · klikni na kartu pre otočenie
                  </span>
                  {activeCard.hint && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-900 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{showHint ? 'Skryť nápovedu' : 'Nápoveda'}</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  aria-label={`Otočiť kartičku: ${activeCard.front}`}
                  className="my-auto py-6 text-left sm:text-center focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg cursor-pointer"
                >
                  <p className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug text-balance">
                    {activeCard.front}
                  </p>
                </button>

                <div className="min-h-[28px] flex items-center justify-between gap-4">
                  {showHint && activeCard.hint ? (
                    <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 w-full">
                      Nápoveda: {activeCard.hint}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsFlipped(true)}
                      className="text-sm font-semibold text-blue-700 hover:text-blue-800 mx-auto cursor-pointer"
                    >
                      Zobraziť odpoveď
                    </button>
                  )}
                </div>
              </div>

              {/* Back face */}
              <div
                aria-hidden={!isFlipped}
                inert={!isFlipped}
                className={`flip-card-face flip-card-back absolute inset-0 bg-blue-50/40 border border-blue-200 rounded-xl p-6 sm:p-10 flex flex-col justify-between shadow-xs ${
                  !isFlipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-blue-800">
                    Presná odpoveď z prílohy · {activeCard.sourceRef}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsFlipped(false)}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    Späť na otázku
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFlipped(false)}
                  aria-label="Otočiť kartičku späť na otázku"
                  className="my-auto py-6 text-left sm:text-center focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg cursor-pointer"
                >
                  <p className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug text-balance">
                    {activeCard.back}
                  </p>
                </button>

                <p className="text-xs text-slate-600 text-center">
                  Ohodnoť nižšie, ako dobre si odpoveď vedela (klávesy 1, 2 alebo 3).
                </p>
              </div>
            </div>
          </div>

          {/* Rating & Prev/Next bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
            <div className="grid grid-cols-3 gap-2 flex-1">
              <button
                type="button"
                onClick={() => handleRate('hard')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg border border-rose-200 bg-rose-50/70 text-rose-800 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Ešte neviem</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('learning')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg border border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Skoro to viem</span>
              </button>
              <button
                type="button"
                onClick={() => handleRate('mastered')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg border border-emerald-200 bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Viem naspamäť</span>
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                disabled={deck.length < 2}
                aria-label="Predchádzajúca kartička"
                className="p-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={deck.length < 2}
                aria-label="Ďalšia kartička"
                className="p-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
