import { useState } from 'react';
import { Calculator, FlaskConical, MessageSquare, Search, Sparkles } from 'lucide-react';
import type { SubjectCode } from '../types/study';
import { DyscalculiaHelperPanel } from './DyscalculiaHelperPanel';
import { isPagesDemo } from '../utils/deployment';

type CheatTab = 'MAT' | 'FYZ' | 'CHE';

interface CheatSheetsViewProps {
  initialTab?: CheatTab;
  onAskTeacher: (subjectCode: SubjectCode) => void;
}

export function CheatSheetsView({ initialTab = 'MAT', onAskTeacher }: CheatSheetsViewProps) {
  const [activeTab, setActiveTab] = useState<CheatTab>(initialTab);
  const [query, setQuery] = useState('');
  const [showCalc, setShowCalc] = useState(false);

  const q = query.trim().toLowerCase();
  const matches = (...haystacks: string[]) =>
    !q || haystacks.some((text) => text.toLowerCase().includes(q));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b-2 border-[#D8D1C0]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="font-mono text-xs font-bold text-[#3C7B1D]">
            ZÁKLADNÁ ŠKOLA · 8. ROČNÍK (ISCED 2)
          </p>
          <h1 className="font-display text-3xl font-bold text-[#221F1C] tracking-tight">
            Ťaháky a prehľad vzorcov (MAT · FYZ · CHE)
          </h1>
          <p className="text-sm text-[#4A443C] leading-relaxed">
            Všetky dôležité vzorce, tabuľky telies, fyzikálnych veličín aj chemického názvoslovia
            na jednom mieste — upravené tak, aby sa dobre čítali aj pri dyskalkúlii.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCalc((prev) => !prev)}
            aria-pressed={showCalc}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer ${
              showCalc ? 'mc-btn-diamond' : 'mc-btn-stone'
            }`}
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
            <span>{showCalc ? 'Skryť kalkulačku' : 'Kroková kalkulačka'}</span>
          </button>
          {!isPagesDemo && <button
            type="button"
            onClick={() => onAskTeacher(activeTab)}
            className="mc-btn-emerald inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-bold cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span>Vysvetliť s AI učiteľom</span>
          </button>}
        </div>
      </div>

      {showCalc && <DyscalculiaHelperPanel />}

      {/* Subject tabs + quick search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1.5 p-1.5 bg-[#EAE4D6] border-2 border-[#3A352F] self-start"
          role="tablist"
          aria-label="Predmety ťahákov"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'MAT'}
            onClick={() => setActiveTab('MAT')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'MAT'
                ? 'bg-[#2B2723] text-[#9BE869]'
                : 'text-[#3A352F] hover:bg-[#FFFDF7]'
            }`}
          >
            <Calculator className="w-4 h-4" aria-hidden="true" />
            <span>Matematika</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'FYZ'}
            onClick={() => setActiveTab('FYZ')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'FYZ'
                ? 'bg-[#2B2723] text-[#6CE3F7]'
                : 'text-[#3A352F] hover:bg-[#FFFDF7]'
            }`}
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>Fyzika</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'CHE'}
            onClick={() => setActiveTab('CHE')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'CHE'
                ? 'bg-[#2B2723] text-[#F7CF65]'
                : 'text-[#3A352F] hover:bg-[#FFFDF7]'
            }`}
          >
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
            <span>Chémia</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-4 h-4 text-[#6B6358] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="cheatsheet-search" className="sr-only">
            Hľadať vzorec alebo pojem
          </label>
          <input
            id="cheatsheet-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Hľadať (napr. Pytagorova, práca, síran)…"
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFDF7] border-2 border-[#3A352F] focus:outline-none focus:border-[#4E9A28]"
          />
        </div>
      </div>

      {/* === 1. MATEMATIKA === */}
      {activeTab === 'MAT' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Mocniny a odmocniny */}
            {matches('mocniny', 'odmocniny', 'druhá mocnina', 'pravidlá') && (
              <section className="mc-card border-t-4 border-t-[#4E9A28] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">
                  Mocniny a odmocniny
                </h2>
                <ul className="space-y-2.5 text-sm text-[#221F1C]">
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Druhá mocnina:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      a<sup>2</sup> = a · a
                    </span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Druhá odmocnina:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      √a = b, ak b<sup>2</sup> = a (a ≥ 0, b ≥ 0)
                    </span>
                  </li>
                  <li className="py-1.5 space-y-1.5">
                    <p className="font-semibold">Pravidlá pre počítanie s odmocninami:</p>
                    <p className="font-mono text-xs sm:text-sm font-bold text-[#1E4A10] bg-[#E9F6DF] p-2.5 border border-[#5FA832]/40">
                      √(a · b) = √a · √b &nbsp;|&nbsp; √(a / b) = √a / √b (b ≠ 0) &nbsp;|&nbsp;
                      (√a)<sup>2</sup> = a
                    </p>
                  </li>
                </ul>
                <p className="text-xs text-[#4A443C] bg-[#F5ECE0] p-3 border-l-4 border-[#8B5A2B]">
                  <strong>Premenné:</strong> <em>a, b</em> – reálne čísla.
                </p>
              </section>
            )}

            {/* Pytagorova veta */}
            {matches('pytagorova', 'trojuholník', 'prepona', 'odvesna', 'uhlopriečka', 'výška') && (
              <section className="mc-card border-t-4 border-t-[#4E9A28] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">
                  Pytagorova veta (pravouhlý trojuholník)
                </h2>
                <ul className="space-y-2.5 text-sm text-[#221F1C]">
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Základný tvar (prepona c, odvesny a, b):</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      c<sup>2</sup> = a<sup>2</sup> + b<sup>2</sup> ⇒ c = √(a<sup>2</sup> + b
                      <sup>2</sup>)
                    </span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Výpočet odvesny:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      a = √(c<sup>2</sup> − b<sup>2</sup>) &nbsp;|&nbsp; b = √(c<sup>2</sup> − a
                      <sup>2</sup>)
                    </span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Uhlopriečka štvorca (strana a):</span>
                    <span className="font-mono font-bold text-[#1E4A10]">u = a · √2</span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Uhlopriečka obdĺžnika (strany a, b):</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      u = √(a<sup>2</sup> + b<sup>2</sup>)
                    </span>
                  </li>
                  <li className="py-1.5 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Výška rovnostranného trojuholníka:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">v = (a · √3) / 2</span>
                  </li>
                </ul>
                <p className="text-xs text-[#4A443C] bg-[#F5ECE0] p-3 border-l-4 border-[#8B5A2B]">
                  <strong>Premenné:</strong> <em>c</em> – dĺžka prepony (najdlhšia strana oproti
                  pravému uhlu), <em>a, b</em> – dĺžky odvesien, <em>u</em> – uhlopriečka,{' '}
                  <em>v</em> – výška.
                </p>
              </section>
            )}

            {/* Algebraické výrazy a mnohočleny */}
            {matches('výrazy', 'mnohočleny', 'zátvorku', 'vyňatie', 'rozkladové', 'násobenie') && (
              <section className="mc-card border-t-4 border-t-[#C98212] p-6 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#221F1C]">
                    Algebraické výrazy a mnohočleny
                  </h2>
                  <span className="font-mono text-[11px] font-bold text-[#9A6008]">
                    ALGEBRA
                  </span>
                </div>
                <ul className="space-y-3 text-sm text-[#221F1C]">
                  <li className="py-1.5 border-b border-[#E6DFD0]">
                    <p className="font-semibold">Vyňatie pred zátvorku:</p>
                    <p className="font-mono font-bold text-[#7A4B00] mt-1">
                      a · b + a · c = a · (b + c)
                    </p>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0]">
                    <p className="font-semibold">Násobenie mnohočlenu mnohočlenom:</p>
                    <p className="font-mono font-bold text-[#7A4B00] mt-1">
                      (a + b) · (c + d) = ac + ad + bc + bd
                    </p>
                  </li>
                  <li className="py-1.5 space-y-1.5">
                    <p className="font-semibold">Rozkladové vzorce:</p>
                    <div className="font-mono text-xs sm:text-sm font-bold text-[#7A4B00] bg-[#FDF4DF] p-3 border border-[#C98212]/40 space-y-1">
                      <p>
                        (a + b)<sup>2</sup> = a<sup>2</sup> + 2ab + b<sup>2</sup>
                      </p>
                      <p>
                        (a − b)<sup>2</sup> = a<sup>2</sup> − 2ab + b<sup>2</sup>
                      </p>
                      <p>
                        a<sup>2</sup> − b<sup>2</sup> = (a − b) · (a + b)
                      </p>
                    </div>
                  </li>
                </ul>
              </section>
            )}

            {/* Kruh a kružnica */}
            {matches('kruh', 'kružnica', 'polomer', 'priemer', 'obvod', 'obsah', 'medzikružie', 'pi') && (
              <section className="mc-card border-t-4 border-t-[#4E9A28] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">Kruh a kružnica</h2>
                <ul className="space-y-2.5 text-sm text-[#221F1C]">
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Priemer kružnice / kruhu:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">d = 2 · r</span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Obvod kruhu (dĺžka kružnice):</span>
                    <span className="font-mono font-bold text-[#1E4A10]">o = 2 · π · r = π · d</span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Obsah kruhu:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      S = π · r<sup>2</sup> = (π · d<sup>2</sup>) / 4
                    </span>
                  </li>
                  <li className="py-1.5 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Obsah medzikružia:</span>
                    <span className="font-mono font-bold text-[#1E4A10]">
                      S = π · (R<sup>2</sup> − r<sup>2</sup>)
                    </span>
                  </li>
                </ul>
                <p className="text-xs text-[#4A443C] bg-[#F5ECE0] p-3 border-l-4 border-[#8B5A2B]">
                  <strong>Premenné:</strong> <em>r</em> – polomer kruhu/kružnice, <em>d</em> –
                  priemer, <em>R</em> – polomer vonkajšej kružnice, <strong>π ≈ 3,14</strong>{' '}
                  (Ludolfovo číslo).
                </p>
              </section>
            )}
          </div>

          {/* Telesá table */}
          {matches('telesá', 'ihlan', 'kužeľ', 'guľa', 'objem', 'povrch') && (
            <section className="mc-card p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#221F1C]">
                Telesá (Ihlan, kužeľ, guľa)
              </h2>
              <div className="overflow-x-auto border-2 border-[#3A352F]">
                <table className="w-full min-w-[680px] text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#2B2723] text-[#F8F5EC]">
                      <th className="py-3 px-4 font-bold">Teleso</th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">Objem (V)</th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">Povrch (S)</th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">
                        Pomocný vzťah
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-[#E2DAC9] bg-[#FFFDF7]">
                    <tr>
                      <td className="py-3.5 px-4 font-bold text-[#221F1C]">
                        Pravidelný štvorboký ihlan
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-[#1E4A10] border-l border-[#E2DAC9]">
                        V = (1/3) · S<sub>p</sub> · v = (1/3) · a<sup>2</sup> · v
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-[#1E4A10] border-l border-[#E2DAC9]">
                        S = S<sub>p</sub> + S<sub>pl</sub> = a<sup>2</sup> + 2 · a · v<sub>s</sub>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm border-l border-[#E2DAC9]">
                        v<sub>s</sub> = √(v<sup>2</sup> + (a/2)<sup>2</sup>)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold text-[#221F1C]">Rotačný kužeľ</td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-[#1E4A10] border-l border-[#E2DAC9]">
                        V = (1/3) · S<sub>p</sub> · v = (1/3) · π · r<sup>2</sup> · v
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-[#1E4A10] border-l border-[#E2DAC9]">
                        S = π · r<sup>2</sup> + π · r · s = π · r · (r + s)
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm border-l border-[#E2DAC9]">
                        s = √(v<sup>2</sup> + r<sup>2</sup>)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-bold text-[#221F1C]">Guľa</td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-[#1E4A10] border-l border-[#E2DAC9]">
                        V = (4/3) · π · r<sup>3</sup>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-[#1E4A10] border-l border-[#E2DAC9]">
                        S = 4 · π · r<sup>2</sup>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs sm:text-sm text-[#6B6358] border-l border-[#E2DAC9]">
                        —
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-[#4A443C] bg-[#F5ECE0] p-3 border-l-4 border-[#8B5A2B]">
                <strong>Premenné:</strong> <em>V</em> – objem, <em>S</em> – celkový povrch,{' '}
                <em>
                  S<sub>p</sub>
                </em>{' '}
                – obsah podstavy,{' '}
                <em>
                  S<sub>pl</sub>
                </em>{' '}
                – obsah plášťa, <em>a</em> – hrana podstavy, <em>r</em> – polomer podstavy/gule,{' '}
                <em>v</em> – telesová výška,{' '}
                <em>
                  v<sub>s</sub>
                </em>{' '}
                – stenová výška ihlana, <em>s</em> – strana kužeľa.
              </p>
            </section>
          )}
        </div>
      )}

      {/* === 2. FYZIKA === */}
      {activeTab === 'FYZ' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Optika */}
            {matches('optika', 'svetlo', 'odraz', 'šošovka', 'zrkadlo', 'dioptria', 'zobrazovacia') && (
              <section className="mc-card border-t-4 border-t-[#1989A1] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">
                  Optika (Svetelné javy)
                </h2>
                <ul className="space-y-2.5 text-sm text-[#221F1C]">
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Zákon odrazu svetla:</span>
                    <span className="font-mono font-bold text-[#0F5C6E]">α = α&apos;</span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">
                      Zobrazovacia rovnica (šošovky a guľové zrkadlá):
                    </span>
                    <span className="font-mono font-bold text-[#0F5C6E]">
                      1/f = 1/a + 1/a&apos;
                    </span>
                  </li>
                  <li className="py-1.5 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Optická mohutnosť šošovky:</span>
                    <span className="font-mono font-bold text-[#0F5C6E]">φ = 1/f</span>
                  </li>
                </ul>
                <p className="text-xs text-[#4A443C] bg-[#E6F7FA] p-3 border-l-4 border-[#1989A1]">
                  <strong>Premenné a jednotky:</strong> <em>α</em> – uhol dopadu (°),{' '}
                  <em>α&apos;</em> – uhol odrazu (°), <em>f</em> – ohnisková vzdialenosť (m),{' '}
                  <em>a</em> – predmetová vzdialenosť (m), <em>a&apos;</em> – obrazová vzdialenosť
                  (m), <em>φ</em> – optická mohutnosť (dioptria, D alebo m<sup>−1</sup>).
                </p>
              </section>
            )}

            {/* Sila a pohyb */}
            {matches('sila', 'pohyb', 'gravitačná', 'tiaž', 'výslednica', 'trecia', 'trenie', 'newton') && (
              <section className="mc-card border-t-4 border-t-[#1989A1] p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">Sila a pohyb</h2>
                <ul className="space-y-2.5 text-sm text-[#221F1C]">
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Gravitačná sila (tiaž telesa):</span>
                    <span className="font-mono font-bold text-[#0F5C6E]">
                      F<sub>g</sub> = m · g (alebo G = m · g)
                    </span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Výslednica síl rovnakého smeru:</span>
                    <span className="font-mono font-bold text-[#0F5C6E]">
                      F = F<sub>1</sub> + F<sub>2</sub>
                    </span>
                  </li>
                  <li className="py-1.5 border-b border-[#E6DFD0] flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">
                      Výslednica síl opačného smeru (F<sub>1</sub> &gt; F<sub>2</sub>):
                    </span>
                    <span className="font-mono font-bold text-[#0F5C6E]">
                      F = F<sub>1</sub> − F<sub>2</sub>
                    </span>
                  </li>
                  <li className="py-1.5 flex flex-wrap justify-between gap-2">
                    <span className="font-semibold">Trecia sila (šmykové trenie):</span>
                    <span className="font-mono font-bold text-[#0F5C6E]">
                      F<sub>t</sub> = f · F<sub>n</sub>
                    </span>
                  </li>
                </ul>
                <p className="text-xs text-[#4A443C] bg-[#E6F7FA] p-3 border-l-4 border-[#1989A1]">
                  <strong>Premenné a jednotky:</strong>{' '}
                  <em>
                    F<sub>g</sub>, G
                  </em>{' '}
                  – gravitačná sila / tiaž (N – newton), <em>m</em> – hmotnosť (kg), <em>g</em> –
                  gravitačné zrýchlenie (na Zemi ≈ 9,81 N/kg, v ZŠ sa počíta ako <strong>10 N/kg</strong>),{' '}
                  <em>f</em> – súčiniteľ šmykového trenia (bez jednotky),{' '}
                  <em>
                    F<sub>n</sub>
                  </em>{' '}
                  – kolmá tlaková sila (N).
                </p>
              </section>
            )}
          </div>

          {/* Práca, výkon, energia a jednoduché stroje */}
          {matches('práca', 'výkon', 'energia', 'účinnosť', 'páka', 'kinetická', 'potenciálna', 'joule', 'watt') && (
            <section className="mc-card p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#221F1C]">
                Práca, výkon, energia a jednoduché stroje
              </h2>
              <div className="overflow-x-auto border-2 border-[#3A352F]">
                <table className="w-full min-w-[680px] text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#2B2723] text-[#F8F5EC]">
                      <th className="py-3 px-4 font-bold">Fyzikálna veličina / zákon</th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">Vzorec</th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">
                        Jednotka a význam
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-[#E2DAC9] bg-[#FFFDF7]">
                    <tr>
                      <td className="py-3 px-4 font-bold">Mechanická práca</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F5C6E] border-l border-[#E2DAC9]">
                        W = F · s
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#4A443C] border-l border-[#E2DAC9]">
                        <strong>J (joule)</strong>; F – sila (N), s – dráha (m)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold">Mechanický výkon</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F5C6E] border-l border-[#E2DAC9]">
                        P = W / t
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#4A443C] border-l border-[#E2DAC9]">
                        <strong>W (watt)</strong>; W – práca (J), t – čas (s)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold">Účinnosť stroja</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F5C6E] border-l border-[#E2DAC9]">
                        η = P / P<sub>0</sub> = W / W<sub>0</sub>
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#4A443C] border-l border-[#E2DAC9]">
                        bezrozmerné číslo (0 až 1) alebo % (× 100); P<sub>0</sub> – príkon, W
                        <sub>0</sub> – dodaná práca
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold">Potenciálna (polohová) energia</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F5C6E] border-l border-[#E2DAC9]">
                        E<sub>p</sub> = m · g · h = F<sub>g</sub> · h
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#4A443C] border-l border-[#E2DAC9]">
                        <strong>J (joule)</strong>; h – výška nad nulovou hladinou (m)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold">Kinetická (pohybová) energia</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F5C6E] border-l border-[#E2DAC9]">
                        E<sub>k</sub> = (1/2) · m · v<sup>2</sup>
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#4A443C] border-l border-[#E2DAC9]">
                        <strong>J (joule)</strong>; m – hmotnosť (kg), v – rýchlosť (m/s)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-bold">Rovnováha na dvojzvratnej páke</td>
                      <td className="py-3 px-4 font-mono font-bold text-[#0F5C6E] border-l border-[#E2DAC9]">
                        F<sub>1</sub> · a<sub>1</sub> = F<sub>2</sub> · a<sub>2</sub>
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-[#4A443C] border-l border-[#E2DAC9]">
                        F<sub>1</sub>, F<sub>2</sub> – sily (N), a<sub>1</sub>, a<sub>2</sub> –
                        dĺžky ramien od osi otáčania (m)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* === 3. CHÉMIA === */}
      {activeTab === 'CHE' && (
        <div className="space-y-6">
          {/* Krížové pravidlo + Oxidačné čísla I–VIII */}
          {matches('krížové', 'oxidačné', 'prípona', 'ný', 'natý', 'itý', 'ičitý', 'ový', 'názvoslovie') && (
            <section className="mc-card border-t-4 border-t-[#C98212] p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#221F1C]">
                Základné pravidlo (Krížové pravidlo) a oxidačné čísla I – VIII
              </h2>
              <p className="text-sm text-[#4A443C] leading-relaxed">
                Súčet oxidačných čísel všetkých atómov v neutrálnej zlúčenine sa vždy rovná{' '}
                <strong className="text-[#221F1C]">nule</strong>. Pri tvorbe vzorca zapíšeme najprv{' '}
                <strong>katión (+)</strong> a potom <strong>anión (−)</strong>, nad značky napíšeme
                oxidačné čísla a ich hodnoty bez znamienok prenesieme krížom ako dolné indexy (a
                vykrátime na najmenší pomer).
              </p>

              <div className="overflow-x-auto border-2 border-[#3A352F]">
                <table className="w-full min-w-[640px] text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#2B2723] text-[#F8F5EC]">
                      <th className="py-2.5 px-4 font-bold">Ox. číslo</th>
                      <th className="py-2.5 px-4 font-bold border-l border-[#47413B]">Prípona</th>
                      <th className="py-2.5 px-4 font-bold border-l border-[#47413B]">Príklad</th>
                      <th className="py-2.5 px-4 font-bold border-l-2 border-[#7CE043]">
                        Ox. číslo
                      </th>
                      <th className="py-2.5 px-4 font-bold border-l border-[#47413B]">
                        Prípona a príklad
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-[#E2DAC9] bg-[#FFFDF7]">
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-bold">I</td>
                      <td className="py-2.5 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        -ný
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        Na<sup>I</sup> (sodný)
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold border-l-2 border-[#3A352F]">
                        V
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        <strong className="text-[#7A4B00]">-ičný / -ečný</strong> (N<sup>V</sup> –
                        dusičný)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-bold">II</td>
                      <td className="py-2.5 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        -natý
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        Ca<sup>II</sup> (vápenatý)
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold border-l-2 border-[#3A352F]">
                        VI
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        <strong className="text-[#7A4B00]">-ový</strong> (S<sup>VI</sup> – sírový)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-bold">III</td>
                      <td className="py-2.5 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        -itý
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        Al<sup>III</sup> (hlinitý)
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold border-l-2 border-[#3A352F]">
                        VII
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        <strong className="text-[#7A4B00]">-istý</strong> (Mn<sup>VII</sup> –
                        manganistý)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-4 font-mono font-bold">IV</td>
                      <td className="py-2.5 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        -ičitý
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        C<sup>IV</sup> (uhličitý)
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold border-l-2 border-[#3A352F]">
                        VIII
                      </td>
                      <td className="py-2.5 px-4 border-l border-[#E2DAC9]">
                        <strong className="text-[#7A4B00]">-ičelý</strong> (Os<sup>VIII</sup> –
                        osmičelý)
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Oxidy a Hydroxidy */}
            {matches('oxid', 'hydroxid', 'lúh', 'vápno', 'naoh', 'co2') && (
              <section className="mc-card p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">
                  Oxidy (X<sub>2</sub>O<sub>n</sub>) a Hydroxidy (M(OH)<sub>n</sub>)
                </h2>
                <div className="space-y-4 text-sm text-[#3A352F] leading-relaxed">
                  <div className="pb-4 border-b border-[#E6DFD0] space-y-1.5">
                    <p className="font-bold text-[#221F1C]">
                      Oxidy — dvojprvkové zlúčeniny kyslíka (O<sup>−II</sup>) s iným prvkom
                    </p>
                    <p className="text-xs font-mono text-[#7A4B00]">
                      Názov: oxid + prídavné meno prvku
                    </p>
                    <p className="text-xs sm:text-sm">
                      <strong>Príklady:</strong> Na<sub>2</sub>O (oxid sodný), CaO (oxid vápenatý –
                      pálené vápno), Al<sub>2</sub>O<sub>3</sub> (oxid hlinitý), CO<sub>2</sub>{' '}
                      (oxid uhličitý), SO<sub>3</sub> (oxid sírový).
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-bold text-[#221F1C]">
                      Hydroxidy — kov + hydroxidová skupina (OH)<sup>−I</sup>
                    </p>
                    <p className="text-xs font-mono text-[#7A4B00]">
                      Názov: hydroxid + prídavné meno kovu
                    </p>
                    <p className="text-xs sm:text-sm">
                      <strong>Príklady:</strong> NaOH (hydroxid sodný – lúh), KOH (hydroxid
                      draselný), Ca(OH)<sub>2</sub> (hydroxid vápenatý – hasené vápno), Al(OH)
                      <sub>3</sub> (hydroxid hlinitý).
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Kyseliny */}
            {matches('kyseliny', 'bezkyslíkaté', 'kyslíkaté', 'hcl', 'h2so4', 'hno3', 'h3po4') && (
              <section className="mc-card p-6 space-y-4">
                <h2 className="font-display text-xl font-bold text-[#221F1C]">
                  Kyseliny (Bezkyslíkaté a kyslíkaté)
                </h2>
                <div className="space-y-4 text-sm text-[#3A352F] leading-relaxed">
                  <div className="pb-4 border-b border-[#E6DFD0] space-y-1.5">
                    <p className="font-bold text-[#221F1C]">
                      Bezkyslíkaté kyseliny (H<sub>n</sub>X) — vodík (H<sup>I</sup>) + nekov
                    </p>
                    <p className="text-xs font-mono text-[#7A4B00]">Koncovka: -ovodíková</p>
                    <p className="text-xs sm:text-sm">
                      <strong>Príklady:</strong> HCl (kyselina chlorovodíková), HF (kyselina
                      fluorovodíková), H<sub>2</sub>S (kyselina sírovodíková).
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-bold text-[#221F1C]">
                      Kyslíkaté kyseliny (H<sub>a</sub>XO<sub>b</sub>) — vodík (H<sup>I</sup>) +
                      prvok (X<sup>n</sup>) + kyslík (O<sup>−II</sup>)
                    </p>
                    <p className="text-xs sm:text-sm">
                      <strong>Príklady:</strong> HNO<sub>3</sub> (kyselina dusičná), HNO<sub>2</sub>{' '}
                      (kyselina dusitá), H<sub>2</sub>SO<sub>4</sub> (kyselina sírová), H<sub>2</sub>
                      SO<sub>3</sub> (kyselina siričitá), H<sub>2</sub>CO<sub>3</sub> (kyselina
                      uhličitá), H<sub>3</sub>PO<sub>4</sub> (kyselina trihydrogenfosforečná /
                      fosforečná).
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>

          {/* Soli kyselín table */}
          {matches('soli', 'neutralizácia', 'chlorid', 'sulfid', 'dusičnan', 'síran', 'uhličitan', 'fosforečnan', 'nacl') && (
            <section className="mc-card p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#221F1C]">Soli kyselín</h2>
              <p className="text-sm text-[#4A443C] leading-relaxed">
                Vznikajú neutralizáciou (nahradením vodíka v kyseline atómom kovu). Bezkyslíkaté
                kyseliny tvoria soli s koncovkou <strong>-id</strong>, kyslíkaté kyseliny tvoria
                soli s koncovkou <strong>-an</strong>. Oxidačné číslo zvyšku kyseliny zodpovedá
                počtu odštiepených vodíkov H<sup>I</sup>.
              </p>

              <div className="overflow-x-auto border-2 border-[#3A352F]">
                <table className="w-full min-w-[680px] text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#2B2723] text-[#F8F5EC]">
                      <th className="py-3 px-4 font-bold">Pôvodná kyselina</th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">
                        Zvyšok (anión)
                      </th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">
                        Názov aniónu
                      </th>
                      <th className="py-3 px-4 font-bold border-l border-[#47413B]">
                        Príklad soli (vzorec a názov)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-[#E2DAC9] bg-[#FFFDF7]">
                    <tr>
                      <td className="py-3 px-4 font-mono">HCl (chlorovodíková)</td>
                      <td className="py-3 px-4 font-mono font-bold border-l border-[#E2DAC9]">
                        Cl<sup>−I</sup>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        chlorid
                      </td>
                      <td className="py-3 px-4 border-l border-[#E2DAC9]">
                        <strong>NaCl</strong> – chlorid sodný <em>(kuchynská soľ)</em>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono">
                        H<sub>2</sub>S (sírovodíková)
                      </td>
                      <td className="py-3 px-4 font-mono font-bold border-l border-[#E2DAC9]">
                        S<sup>−II</sup>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        sulfid (sírnik)
                      </td>
                      <td className="py-3 px-4 border-l border-[#E2DAC9]">
                        <strong>FeS</strong> – sulfid železnatý
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono">
                        HNO<sub>3</sub> (dusičná)
                      </td>
                      <td className="py-3 px-4 font-mono font-bold border-l border-[#E2DAC9]">
                        (NO<sub>3</sub>)<sup>−I</sup>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        dusičnan
                      </td>
                      <td className="py-3 px-4 border-l border-[#E2DAC9]">
                        <strong>
                          KNO<sub>3</sub>
                        </strong>{' '}
                        – dusičnan draselný <em>(liadok)</em>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono">
                        H<sub>2</sub>SO<sub>4</sub> (sírová)
                      </td>
                      <td className="py-3 px-4 font-mono font-bold border-l border-[#E2DAC9]">
                        (SO<sub>4</sub>)<sup>−II</sup>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        síran
                      </td>
                      <td className="py-3 px-4 border-l border-[#E2DAC9]">
                        <strong>
                          CuSO<sub>4</sub>
                        </strong>{' '}
                        – síran meďnatý <em>(modrá skalica)</em>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono">
                        H<sub>2</sub>CO<sub>3</sub> (uhličitá)
                      </td>
                      <td className="py-3 px-4 font-mono font-bold border-l border-[#E2DAC9]">
                        (CO<sub>3</sub>)<sup>−II</sup>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        uhličitan
                      </td>
                      <td className="py-3 px-4 border-l border-[#E2DAC9]">
                        <strong>
                          CaCO<sub>3</sub>
                        </strong>{' '}
                        – uhličitan vápenatý <em>(vápenec)</em>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-mono">
                        H<sub>3</sub>PO<sub>4</sub> (fosforečná)
                      </td>
                      <td className="py-3 px-4 font-mono font-bold border-l border-[#E2DAC9]">
                        (PO<sub>4</sub>)<sup>−III</sup>
                      </td>
                      <td className="py-3 px-4 font-bold text-[#7A4B00] border-l border-[#E2DAC9]">
                        fosforečnan
                      </td>
                      <td className="py-3 px-4 border-l border-[#E2DAC9]">
                        <strong>
                          Ca<sub>3</sub>(PO<sub>4</sub>)<sub>2</sub>
                        </strong>{' '}
                        – fosforečnan vápenatý
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </main>
  );
}
