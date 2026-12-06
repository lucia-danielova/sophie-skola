import { useEffect, useState, type FormEvent } from 'react';
import { X, Loader2, AlertCircle, Plus } from 'lucide-react';
import type { SubjectCode, ThematicUnit } from '../types/study';
import { CORE_STUDY_SUBJECTS } from '../data/sophiaTimetable';
import { normalizeParsedEdupageUnits } from '../utils/studyEngine';
import { isPagesDemo } from '../utils/deployment';

interface EdupageImportModalProps {
  isOpen: boolean;
  defaultSubjectCode?: SubjectCode;
  onClose: () => void;
  onAddUnits: (units: ThematicUnit[]) => void;
}

type ImportMode = 'ai-edupage' | 'manual';
const pagesNotice = 'Automatické spracovanie textu z EduPage nie je vo verejnej ukážke dostupné. Celok môžeš pridať ručne. Uloží sa len v tomto prehliadači.';

export function EdupageImportModal({
  isOpen,
  defaultSubjectCode = 'MAT',
  onClose,
  onAddUnits,
}: EdupageImportModalProps) {
  const [mode, setMode] = useState<ImportMode>(isPagesDemo ? 'manual' : 'ai-edupage');
  const [subjectCode, setSubjectCode] = useState<SubjectCode>(defaultSubjectCode);
  const [edupageText, setEdupageText] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualSummary, setManualSummary] = useState('');
  const [manualLessons, setManualLessons] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSubjectCode(defaultSubjectCode);
  }, [defaultSubjectCode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const handleSubmitEdupage = async (e: FormEvent) => {
    e.preventDefault();
    if (isPagesDemo) {
      setError(pagesNotice);
      return;
    }
    setError(null);
    const trimmed = edupageText.trim();
    if (trimmed.length < 15) {
      setError('Skopíruj prosím z EduPage aspoň zoznam preberaných tém (min. 15 znakov).');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/edupage/parse-units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectCode,
          edupageText: trimmed,
        }),
      });
      const data = (await response.json()) as { units?: unknown[]; error?: string };
      if (!response.ok || !Array.isArray(data.units) || data.units.length === 0) {
        setError(data.error || 'Nepodarilo sa vytvoriť tematické celky. Skús to prosím znova.');
        return;
      }

      const normalized = normalizeParsedEdupageUnits(data.units, subjectCode);
      if (normalized.length === 0) {
        setError('V texte sa nepodarilo rozpoznať žiadne tematické celky.');
        return;
      }

      onAddUnits(normalized);
      setEdupageText('');
      onClose();
    } catch {
      setError('Nastala chyba pripojenia k serveru. Skús to prosím znova.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitManual = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (manualTitle.trim().length < 3) {
      setError('Zadaj prosím názov tematického celku (aspoň 3 znaky).');
      return;
    }

    const lessonsList = manualLessons
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const newUnit: ThematicUnit = {
      id: `unit-manual-${Date.now()}`,
      subjectCode,
      title: manualTitle.trim(),
      summary: manualSummary.trim() || 'Ručne pridaný tematický celok.',
      lessons: lessonsList,
      createdAtIso: new Date().toISOString(),
      source: 'manual',
    };

    onAddUnits([newUnit]);
    setManualTitle('');
    setManualSummary('');
    setManualLessons('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edupage-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-auto shadow-lg overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
          <div>
            <h2 id="edupage-modal-title" className="font-display text-xl font-bold text-slate-900">
              {isPagesDemo ? 'Pridať tematický celok ručne' : 'Vložiť učivo z EduPage do tematických celkov'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isPagesDemo ? pagesNotice : 'Skopíruj témy z EduPage alebo pridaj tematický celok ručne.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Zavrieť import z EduPage"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Mode switcher */}
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Spôsob pridania tematického celku"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'ai-edupage'}
              disabled={isPagesDemo}
              onClick={() => {
                setMode('ai-edupage');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'ai-edupage'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Skopírovať text z EduPage
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual'}
              onClick={() => {
                setMode('manual');
                setError(null);
              }}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'manual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vytvoriť celok ručne
            </button>
          </div>

          {/* Subject picker shared by both modes */}
          <div className="space-y-1.5">
            <label htmlFor="edupage-subject-select" className="block text-sm font-medium text-slate-800">
              Predmet
            </label>
            <select
              id="edupage-subject-select"
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value as SubjectCode)}
              disabled={isSubmitting}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
            >
              {CORE_STUDY_SUBJECTS.map((sub) => (
                <option key={sub.code} value={sub.code}>
                  {sub.name} ({sub.code})
                </option>
              ))}
            </select>
          </div>

          {mode === 'ai-edupage' ? (
            <form onSubmit={handleSubmitEdupage} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="edupage-raw-text" className="block text-sm font-medium text-slate-800">
                  Skopírované témy z EduPage („Učivo“ / „Nedávno preberané témy plánu“)
                </label>
                <textarea
                  id="edupage-raw-text"
                  rows={8}
                  value={edupageText}
                  onChange={(e) => {
                    setEdupageText(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={isSubmitting}
                  placeholder="Vlož sem skopírovaný zoznam hodín z EduPage (napr. pre Fyziku, Slovenský jazyk, Občiansku náuku, Biológia...)..."
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 text-sm text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3"
                >
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Zrušiť
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Triedim do tematických celkov...</span>
                    </>
                  ) : (
                    <span>Vytvoriť tematické celky z EduPage</span>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmitManual} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="manual-unit-title" className="block text-sm font-medium text-slate-800">
                  Názov tematického celku
                </label>
                <input
                  id="manual-unit-title"
                  type="text"
                  value={manualTitle}
                  onChange={(e) => {
                    setManualTitle(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Napr. Svetelné javy a odraz svetla"
                  className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="manual-unit-summary" className="block text-sm font-medium text-slate-800">
                  Krátky popis (nepovinné)
                </label>
                <input
                  id="manual-unit-summary"
                  type="text"
                  value={manualSummary}
                  onChange={(e) => setManualSummary(e.target.value)}
                  placeholder="Čo všetko tento celok zahŕňa..."
                  className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="manual-unit-lessons" className="block text-sm font-medium text-slate-800">
                  Témy hodín (každá na nový riadok, nepovinné)
                </label>
                <textarea
                  id="manual-unit-lessons"
                  rows={4}
                  value={manualLessons}
                  onChange={(e) => setManualLessons(e.target.value)}
                  placeholder="Šírenie svetla&#10;Odraz svetla&#10;Rovinné zrkadlo"
                  className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 text-sm text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3"
                >
                  <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Zrušiť
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Pridať tematický celok</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
