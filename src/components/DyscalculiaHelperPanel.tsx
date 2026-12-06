import { useState, type FormEvent } from 'react';
import { Calculator, ArrowRight, RotateCcw, X } from 'lucide-react';
import { evaluateSafeArithmetic } from '../utils/studyEngine';

interface DyscalculiaHelperPanelProps {
  onClose?: () => void;
}

type HelperTab = 'calc' | 'signs' | 'units';
type OpSymbol = '+' | '-' | '*' | '/';

interface CalcHistoryStep {
  id: string;
  expression: string;
  result: string;
}

const OP_DISPLAY: Record<OpSymbol, string> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
};

export function DyscalculiaHelperPanel({ onClose }: DyscalculiaHelperPanelProps) {
  const [tab, setTab] = useState<HelperTab>('calc');
  const [leftVal, setLeftVal] = useState('');
  const [op, setOp] = useState<OpSymbol>('+');
  const [rightVal, setRightVal] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<CalcHistoryStep[]>([]);

  const handleCalculate = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = evaluateSafeArithmetic(leftVal, op, rightVal);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const expr = `${leftVal.trim()} ${OP_DISPLAY[op]} ${rightVal.trim()}`;
    setHistory((prev) => [
      { id: `h-${Date.now()}`, expression: expr, result: res.formatted },
      ...prev.slice(0, 5),
    ]);
  };

  const handleUseResult = (resultStr: string) => {
    setLeftVal(resultStr);
    setRightVal('');
    setError(null);
  };

  return (
    <section
      aria-label="Pomôcka pre dyskalkúliu"
      className="bg-white border border-blue-200 rounded-xl p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Pomôcka na čísla, znamienka a jednotky
            </h2>
            <p className="text-xs text-slate-500">
              Počítaj pokojne po jednom kroku — nemusíš si držať medzivýsledky v hlave.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavrieť pomôcku na čísla"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div
        className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        role="tablist"
        aria-label="Výber pomôcky"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'calc'}
          onClick={() => setTab('calc')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'calc' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Kroková kalkulačka
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'signs'}
          onClick={() => setTab('signs')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'signs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Znamienka a výrazy
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'units'}
          onClick={() => setTab('units')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'units' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Prevody jednotiek
        </button>
      </div>

      {/* TAB 1: Step-by-step calculator */}
      {tab === 'calc' && (
        <div className="space-y-4">
          <form onSubmit={handleCalculate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-4 space-y-1">
                <label htmlFor="calc-left" className="block text-xs font-medium text-slate-600">
                  1. číslo
                </label>
                <input
                  id="calc-left"
                  type="text"
                  inputMode="decimal"
                  value={leftVal}
                  onChange={(e) => setLeftVal(e.target.value)}
                  placeholder="napr. -4 alebo 2,5"
                  className="w-full px-3 py-2 font-mono text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus-visible:outline-none tabular-nums"
                />
              </div>

              <div className="sm:col-span-4 space-y-1">
                <span className="block text-xs font-medium text-slate-600">Operácia</span>
                <div className="grid grid-cols-4 gap-1" role="group" aria-label="Matematická operácia">
                  {(['+', '-', '*', '/'] as OpSymbol[]).map((symbol) => (
                    <button
                      key={symbol}
                      type="button"
                      onClick={() => setOp(symbol)}
                      aria-pressed={op === symbol}
                      className={`py-2 font-mono text-base font-semibold rounded-lg border transition-colors cursor-pointer ${
                        op === symbol
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {OP_DISPLAY[symbol]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1">
                <label htmlFor="calc-right" className="block text-xs font-medium text-slate-600">
                  2. číslo
                </label>
                <input
                  id="calc-right"
                  type="text"
                  inputMode="decimal"
                  value={rightVal}
                  onChange={(e) => setRightVal(e.target.value)}
                  placeholder="napr. 3"
                  className="w-full px-3 py-2 font-mono text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:border-blue-600 focus-visible:outline-none tabular-nums"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-700 font-medium">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                Vypočítať tento 1 krok
              </button>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    setLeftVal('');
                    setRightVal('');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Vymazať kroky</span>
                </button>
              )}
            </div>
          </form>

          {history.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500">Tvoje doterajšie kroky</p>
              <ul className="divide-y divide-slate-100">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="py-2 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="font-mono text-slate-800 tabular-nums">
                      {item.expression} ={' '}
                      <strong className="text-blue-700 font-semibold">{item.result}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUseResult(item.result)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer shrink-0"
                    >
                      <span>Použiť ďalej</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Sign & Variable Expression Cheat-sheet (directly tied to Sophia's MAT Celok 2, 3, 4) */}
      {tab === 'signs' && (
        <div className="space-y-3 text-sm text-slate-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-slate-50 space-y-1.5">
              <p className="text-xs font-semibold text-slate-900">
                Násobenie a delenie znamienok
              </p>
              <ul className="space-y-1 font-mono text-xs tabular-nums">
                <li>
                  <span className="text-emerald-700 font-semibold">(+) · (+) = +</span> · rovnaké = plus
                </li>
                <li>
                  <span className="text-emerald-700 font-semibold">(−) · (−) = +</span> · rovnaké = plus
                </li>
                <li>
                  <span className="text-amber-700 font-semibold">(+) · (−) = −</span> · rôzne = mínus
                </li>
                <li>
                  <span className="text-amber-700 font-semibold">(−) · (+) = −</span> · rôzne = mínus
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 space-y-1.5">
              <p className="text-xs font-semibold text-slate-900">
                Výrazy s premennou (jablká a hrušky)
              </p>
              <ul className="space-y-1 text-xs leading-relaxed">
                <li>
                  Sčítavaj len <strong>rovnaké písmená</strong>: <span className="font-mono">3x + 2x = 5x</span>.
                </li>
                <li>
                  Rôzne písmená sa <strong>nespájajú</strong>: <span className="font-mono">3x + 2y</span> zostane tak.
                </li>
                <li>
                  Mínus pred zátvorkou <strong>otočí každé znamienko</strong> vnútri: <span className="font-mono">−(a − 3) = −a + 3</span>.
                </li>
              </ul>
            </div>
          </div>

          <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
            <strong className="text-slate-900">Pravidlo 3 krokov pri príklade:</strong> 1. Podčiarkni rovnaké písmená · 2. Skontroluj znamienko pred číslom · 3. Spočítaj vždy len jednu dvojicu naraz.
          </p>
        </div>
      )}

      {/* TAB 3: Visual Unit Conversion Guide (MAT + FYZ) */}
      {tab === 'units' && (
        <div className="space-y-3 text-xs text-slate-700">
          <div className="p-3.5 rounded-lg bg-slate-50 space-y-1.5">
            <p className="font-semibold text-slate-900">Dĺžka (smerom doprava násobíš, doľava delíš)</p>
            <p className="font-mono text-slate-800 tabular-nums">
              1 km = 1 000 m · 1 m = 10 dm = 100 cm = 1 000 mm
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 space-y-1.5">
            <p className="font-semibold text-slate-900">Hmotnosť</p>
            <p className="font-mono text-slate-800 tabular-nums">
              1 t = 1 000 kg · 1 kg = 1 000 g · 1 g = 1 000 mg
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 space-y-1.5">
            <p className="font-semibold text-slate-900">Čas</p>
            <p className="font-mono text-slate-800 tabular-nums">
              1 h = 60 min · 1 min = 60 s · 1 h = 3 600 s
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
