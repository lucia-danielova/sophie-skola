import { Check, Circle, ArrowRight, Clock } from 'lucide-react';
import type { HomePlanStep, StudyMode } from '../types/study';

interface HomePlanViewProps {
  packTitle: string;
  steps: HomePlanStep[];
  onToggleStep: (stepId: string) => void;
  onJumpToMode: (mode: StudyMode) => void;
}

const TARGET_BUTTON_LABEL: Record<HomePlanStep['targetMode'], string> = {
  notes: 'Otvoriť poznámky',
  flashcards: 'Spustiť kartičky',
  quiz: 'Otvoriť test',
  tutor: 'Otvoriť doučovateľku',
};

export function HomePlanView({
  packTitle,
  steps,
  onToggleStep,
  onJumpToMode,
}: HomePlanViewProps) {
  const completedCount = steps.filter((s) => s.completed).length;
  const totalMinutes = steps.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <section aria-label="Domáci učebný plán pre Sophiu" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Domáci plán učenia krok za krokom
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Rozdelené na krátke časti pre tému „{packTitle}“. Žiadny časový limit — choď vlastným tempom.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            cca {totalMinutes} min spolu
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-blue-700 tabular-nums">
            {completedCount} / {steps.length} hotové
          </span>
        </div>
      </div>

      <ol className="space-y-4">
        {steps.map((step, idx) => (
          <li
            key={step.id}
            className={`bg-white border rounded-xl p-5 sm:p-6 transition-colors ${
              step.completed ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    Krok {idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">cca {step.durationMinutes} min</span>
                </div>

                <h3 className="text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                  {step.description}
                </p>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onJumpToMode(step.targetMode)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    <span>{TARGET_BUTTON_LABEL[step.targetMode]}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleStep(step.id)}
                aria-pressed={step.completed}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer ${
                  step.completed
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {step.completed ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Hotové</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4 text-slate-400" aria-hidden="true" />
                    <span>Označiť ako hotové</span>
                  </>
                )}
              </button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
