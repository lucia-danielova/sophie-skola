import { useState } from 'react';
import { FileText, Image as ImageIcon, ChevronDown, ChevronUp, X } from 'lucide-react';
import type { StudyPack } from '../types/study';
import { calculatePackMastery, formatBytes } from '../utils/studyEngine';

interface SourceRailProps {
  pack: StudyPack;
  highlightedRef: string | null;
  onClearHighlight: () => void;
}

export function SourceRail({ pack, highlightedRef, onClearHighlight }: SourceRailProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ src: string; name: string } | null>(null);
  const stats = calculatePackMastery(pack);

  const isSectionHighlighted = (label: string, id: string) => {
    if (!highlightedRef) return false;
    const normRef = highlightedRef.toLowerCase();
    return (
      label.toLowerCase().includes(normRef) ||
      normRef.includes(label.toLowerCase()) ||
      id.toLowerCase() === normRef
    );
  };

  return (
    <aside
      aria-label="Zdrojové prílohy a pokrok"
      className="bg-white border border-slate-200 rounded-xl p-5 lg:sticky lg:top-6"
    >
      {/* Mastery overview */}
      <div className="pb-5 border-b border-slate-200">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900">Tvoj pokrok</h2>
          <span
            data-testid="pack-mastery-percent"
            className="font-mono text-lg font-semibold text-blue-700 tabular-nums"
          >
            {stats.percent} %
          </span>
        </div>

        <div
          className="mt-2.5 h-2 w-full bg-slate-100 rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={stats.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Celkové zvládnutie balíčka"
        >
          <div
            className="h-full bg-blue-700 transition-all duration-200"
            style={{ width: `${stats.percent}%` }}
          />
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 text-left">
          <div>
            <dt className="text-xs text-slate-500">Poznámky</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {stats.masteredPoints}/{stats.totalPoints}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Kartičky</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {stats.masteredCards}/{stats.totalCards}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Posledný test</dt>
            <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
              {stats.latestQuizPercent !== null ? `${stats.latestQuizPercent} %` : '—'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Collapsible toggle on mobile, always expanded on lg+ */}
      <div className="pt-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Zdrojová príloha</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Všetko v tomto balíčku pochádza iba z týchto podkladov.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
            aria-label={mobileOpen ? 'Skryť zdrojovú prílohu' : 'Zobraziť zdrojovú prílohu'}
          >
            {mobileOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className={`${mobileOpen ? 'block' : 'hidden'} lg:block mt-4 space-y-4`}>
          {/* Uploaded files list */}
          {pack.attachments.length > 0 && (
            <div className="space-y-2 pb-4 border-b border-slate-100">
              <p className="text-xs font-medium text-slate-500">Priložené súbory</p>
              <ul className="divide-y divide-slate-100">
                {pack.attachments.map((att) => (
                  <li key={att.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                    {att.previewDataUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxImage({ src: att.previewDataUrl!, name: att.name })
                        }
                        className="w-9 h-9 rounded-md overflow-hidden shrink-0 border border-slate-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
                        aria-label={`Zväčšiť obrázok prílohy ${att.name}`}
                      >
                        <img
                          src={att.previewDataUrl}
                          alt={att.name}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : (
                      <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center shrink-0 text-slate-600">
                        {att.mimeType.startsWith('image/') ? (
                          <ImageIcon className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <FileText className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-900 truncate">{att.name}</p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {formatBytes(att.sizeBytes)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Highlight indicator */}
          {highlightedRef && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-blue-50 text-xs text-blue-900">
              <span>Zvýraznený odkaz: {highlightedRef}</span>
              <button
                type="button"
                onClick={onClearHighlight}
                className="text-blue-700 hover:text-blue-900 font-medium underline cursor-pointer shrink-0"
              >
                Zrušiť
              </button>
            </div>
          )}

          {/* Exact source excerpts */}
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto pr-1">
            {pack.sourceSections.length === 0 ? (
              <p className="text-sm text-slate-500">
                Tento balíček zatiaľ nemá rozčlenené textové úryvky.
              </p>
            ) : (
              pack.sourceSections.map((section) => {
                const active = isSectionHighlighted(section.label, section.id);
                return (
                  <div
                    key={section.id}
                    className={`py-3.5 first:pt-1 last:pb-1 transition-colors ${
                      active ? 'bg-blue-50/75 rounded-lg px-3 my-1' : ''
                    }`}
                  >
                    <h3 className="text-xs font-semibold text-slate-900">{section.label}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {section.excerpt}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Lightbox for uploaded photo preview */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Náhľad prílohy ${lightboxImage.name}`}
        >
          <div className="bg-white rounded-xl max-w-3xl w-full p-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-slate-900 truncate">{lightboxImage.name}</p>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Zavrieť náhľad obrázka"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.name}
              className="w-full max-h-[75vh] object-contain rounded-lg bg-slate-50"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
