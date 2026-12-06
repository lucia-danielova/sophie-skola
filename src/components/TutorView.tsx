import { useState, type FormEvent } from 'react';
import { isPagesDemo } from '../utils/deployment';
import { Send, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import type { StudyPack, TutorMessage } from '../types/study';
import { SOPHIA_SUBJECTS } from '../data/sophiaTimetable';

interface TutorViewProps {
  pack: StudyPack;
  onAppendMessages: (messages: TutorMessage[]) => void;
  onClearHistory: () => void;
}

const pagesNotice = 'Rozhovor s doučovateľkou vyžaduje server. Verejná ukážka neposiela otázky ani obsah zošita. Poznámky, kartičky a testy môžeš používať bez rozhovoru.';

const STARTER_PROMPTS = [
  'Vysvetli mi to úplne pomaly po 1 kroku',
  'Ukáž mi príklad z môjho zošita krok za krokom',
  'Vyskúšaj ma 1 ľahkou otázkou zo zošita',
  'Na aké znamienka alebo chytáky si mám dať pozor?',
];

export function TutorView({ pack, onAppendMessages, onClearHistory }: TutorViewProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const subjectName = SOPHIA_SUBJECTS[pack.subjectCode]?.name ?? pack.subjectCode;

  const sendMessage = async (textToSend: string) => {
    if (isPagesDemo) {
      setError(pagesNotice);
      return;
    }
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const userMsg: TutorMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    onAppendMessages([userMsg]);
    setInput('');
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packTitle: pack.title,
          packSubject: `${subjectName} (${pack.subjectCode})`,
          sourceSections: pack.sourceSections.map((s) => ({
            label: s.label,
            excerpt: s.excerpt,
          })),
          keyPoints: pack.keyPoints.map((k) => ({
            heading: k.heading,
            explanation: k.explanation,
            stepByStep: k.stepByStep,
          })),
          history: [...pack.tutorHistory, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          userMessage: trimmed,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        setError(data.error || 'Nepodarilo sa spojiť s doučovateľkou. Skús to prosím znova.');
        return;
      }

      const assistantMsg: TutorMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        createdAt: new Date().toISOString(),
      };
      onAppendMessages([assistantMsg]);
    } catch {
      setError('Nastala chyba pripojenia. Skontroluj sieť a skús otázku odoslať znova.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <section aria-label="Doučovateľka k zošitu" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Trpezlivá doučovateľka iba z tvojho zošita
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {isPagesDemo ? pagesNotice : `Prejdeme si tému „${pack.title}“ krok za krokom.`}
          </p>
        </div>

        {!isPagesDemo && pack.tutorHistory.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Začať nový rozhovor</span>
          </button>
        )}
      </div>

      {!isPagesDemo && <>
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500">Rýchle otázky na začiatok</p>
        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isLoading}
              onClick={() => void sendMessage(prompt)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:text-blue-800 hover:bg-blue-50/40 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[360px] max-h-[500px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {pack.tutorHistory.length === 0 ? (
            <div className="py-10 text-center space-y-2 max-w-md mx-auto">
              <p className="text-base font-semibold text-slate-900">
                Ktorú časť zošita si chceš prejsť krok po kroku?
              </p>
              <p className="text-sm text-slate-600">
                Vyber niektorú z otázok vyššie alebo napíš vlastnú otázku.
              </p>
            </div>
          ) : (
            pack.tutorHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <span className="text-[11px] font-medium text-slate-500 mb-1 px-1">
                  {msg.role === 'user' ? 'Ty' : 'Doučovateľka'}
                </span>
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-sm text-slate-600 px-1">
              <Loader2 className="w-4 h-4 animate-spin text-blue-700" aria-hidden="true" />
              <span>Pozerám do tvojho zošita a pripravujem krokové vysvetlenie...</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 text-sm text-rose-900 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3"
            >
              <AlertCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 p-3 flex items-center gap-2"
        >
          <label htmlFor="tutor-question-input" className="sr-only">
            Napíš otázku k zošitu
          </label>
          <input
            id="tutor-question-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Napíš otázku k tomuto zošitu alebo odpovedz na skúšanie..."
            disabled={isLoading}
            className="flex-1 px-3.5 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-500 focus-visible:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            <span>Odoslať</span>
          </button>
        </form>
      </div>
      </>}
    </section>
  );
}
