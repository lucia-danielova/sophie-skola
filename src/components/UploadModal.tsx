import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { Upload, X, FileText, Image as ImageIcon, Loader2, AlertCircle } from 'lucide-react';
import type {
  AttachmentUploadPayload,
  SourceAttachment,
  StudyPack,
  SubjectCode,
  ThematicUnit,
} from '../types/study';
import { ALL_SOPHIA_SUBJECT_LIST } from '../data/sophiaTimetable';
import {
  formatBytes,
  normalizeGeneratedStudyPack,
  validateAttachmentFile,
} from '../utils/studyEngine';
import { isPagesDemo } from '../utils/deployment';

const pagesNotice = 'Nahrávanie zošitov a vytváranie plánov vyžaduje server. Verejná ukážka neprijíma súbory ani poznámky. Na precvičenie môžeš použiť ťaháky a krokovú kalkulačku.';

interface UploadModalProps {
  isOpen: boolean;
  defaultSubjectCode?: SubjectCode;
  defaultUnitId?: string;
  units: ThematicUnit[];
  onClose: () => void;
  onCreatedPack: (pack: StudyPack) => void;
}

interface PendingFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'pdf' | 'text';
  dataBase64?: string;
  previewDataUrl?: string;
  textContent?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Chyba pri čítaní súboru.'));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Chyba pri čítaní textového súboru.'));
    reader.readAsText(file);
  });
}

export function UploadModal({
  isOpen,
  defaultSubjectCode = 'MAT',
  defaultUnitId = '',
  units,
  onClose,
  onCreatedPack,
}: UploadModalProps) {
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [pastedText, setPastedText] = useState('');
  const [title, setTitle] = useState('');
  const [subjectCode, setSubjectCode] = useState<SubjectCode>(defaultSubjectCode);
  const [unitId, setUnitId] = useState<string>(defaultUnitId);
  const [lessonDateIso, setLessonDateIso] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [focusNote, setFocusNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSubjectCode(defaultSubjectCode);
      setUnitId(defaultUnitId);
      setError(null);
    }
  }, [isOpen, defaultSubjectCode, defaultUnitId]);

  const matchingUnits = useMemo(
    () => units.filter((u) => u.subjectCode === subjectCode),
    [units, subjectCode],
  );

  useEffect(() => {
    if (unitId && !matchingUnits.some((u) => u.id === unitId)) {
      setUnitId('');
    }
  }, [matchingUnits, unitId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  const processFileList = async (incoming: FileList | File[]) => {
    setError(null);
    const list = Array.from(incoming);
    const nextFiles: PendingFile[] = [];

    for (const file of list) {
      const check = validateAttachmentFile({
        name: file.name,
        type: file.type,
        size: file.size,
      });

      if (!check.valid || !check.kind) {
        setError(check.error || `Nepodporovaný súbor ${file.name}.`);
        continue;
      }

      try {
        if (check.kind === 'text') {
          const textContent = await readFileAsText(file);
          nextFiles.push({
            id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: file.type || 'text/plain',
            sizeBytes: file.size,
            kind: 'text',
            textContent,
          });
        } else {
          const dataUrl = await readFileAsDataUrl(file);
          const commaIdx = dataUrl.indexOf(',');
          const dataBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
          const inferredMime =
            file.type ||
            (check.kind === 'pdf'
              ? 'application/pdf'
              : file.name.toLowerCase().endsWith('.png')
                ? 'image/png'
                : 'image/jpeg');

          nextFiles.push({
            id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            mimeType: inferredMime,
            sizeBytes: file.size,
            kind: check.kind,
            dataBase64,
            previewDataUrl: check.kind === 'image' ? dataUrl : undefined,
          });
        }
      } catch {
        setError(`Nepodarilo sa načítať súbor „${file.name}“.`);
      }
    }

    if (nextFiles.length > 0) {
      setFiles((prev) => [...prev, ...nextFiles]);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void processFileList(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFileList(e.dataTransfer.files);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isPagesDemo) {
      setError(pagesNotice);
      return;
    }
    setError(null);

    const trimmedText = pastedText.trim();
    if (files.length === 0 && trimmedText.length < 15) {
      setError(
        'Prilož prosím aspoň jednu fotku zo zošita, PDF alebo textový súbor, alebo vlož poznámky (aspoň 15 znakov).',
      );
      return;
    }

    const selectedUnit = matchingUnits.find((u) => u.id === unitId);

    setIsSubmitting(true);
    try {
      const payloadAttachments: AttachmentUploadPayload[] = files.map((f) => ({
        name: f.name,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
        dataBase64: f.dataBase64,
        textContent: f.textContent,
      }));

      const response = await fetch('/api/study-packs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || undefined,
          subjectCode,
          unitTitle: selectedUnit?.title,
          focusNote: focusNote.trim() || undefined,
          pastedText: trimmedText || undefined,
          attachments: payloadAttachments,
        }),
      });

      const data = (await response.json()) as {
        pack?: Record<string, unknown>;
        error?: string;
      };

      if (!response.ok || !data.pack) {
        setError(
          data.error || 'Nepodarilo sa pripraviť domáci plán. Skús to prosím ešte raz.',
        );
        return;
      }

      const storedAttachments: SourceAttachment[] = files.map((f) => ({
        id: f.id,
        name: f.name,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
        previewDataUrl: f.previewDataUrl,
        textExcerpt: f.textContent?.slice(0, 240),
      }));

      if (trimmedText && storedAttachments.length === 0) {
        storedAttachments.push({
          id: `att-paste-${Date.now()}`,
          name: 'Vložené poznámky.txt',
          mimeType: 'text/plain',
          sizeBytes: new Blob([trimmedText]).size,
          textExcerpt: trimmedText.slice(0, 240),
        });
      }

      const normalized = normalizeGeneratedStudyPack(data.pack, {
        attachments: storedAttachments,
        fallbackTitle: title.trim() || undefined,
        fallbackSubjectCode: subjectCode,
        unitId: unitId || undefined,
        lessonDateIso,
      });

      onCreatedPack(normalized);
      setFiles([]);
      setPastedText('');
      setTitle('');
      setFocusNote('');
      onClose();
    } catch {
      setError('Nastala chyba pripojenia k serveru. Skontroluj sieť a skús to znova.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl my-auto shadow-lg overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200">
          <div>
            <h2 id="upload-modal-title" className="font-display text-xl font-bold text-slate-900">
              Nafotiť alebo nahrať dnešný zošit
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isPagesDemo ? pagesNotice : 'Z fotiek alebo poznámok pripravíme domáci plán, kartičky a testy k vybranej téme.'}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Zavrieť okno na nahratie zošita"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {!isPagesDemo && <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Subject + Date + Thematic Unit */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pack-subject-select" className="block text-sm font-medium text-slate-800">
                Predmet
              </label>
              <select
                id="pack-subject-select"
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value as SubjectCode)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
              >
                {ALL_SOPHIA_SUBJECT_LIST.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pack-date-input" className="block text-sm font-medium text-slate-800">
                Dátum hodiny
              </label>
              <input
                id="pack-date-input"
                type="date"
                value={lessonDateIso}
                onChange={(e) => setLessonDateIso(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2 font-mono text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none tabular-nums"
              />
            </div>
          </div>

          {matchingUnits.length > 0 && (
            <div className="space-y-1.5">
              <label htmlFor="pack-unit-select" className="block text-sm font-medium text-slate-800">
                Priradiť k tematickému celku z EduPage (nepovinné)
              </label>
              <select
                id="pack-unit-select"
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
              >
                <option value="">— Nepriraďovať k celku —</option>
                {matchingUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
              isDragging
                ? 'border-blue-600 bg-blue-50/60'
                : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
            }`}
          >
            <Upload className="w-7 h-7 text-blue-700 mx-auto mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">
              Nahraj fotky zo zošita, pracovný list alebo PDF
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Podporované: JPG, PNG, WEBP, PDF, TXT · môžeš pridať viac strán naraz
            </p>
            <input
              ref={fileInputRef}
              id="attachment-file-input"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf,.txt,.md"
              onChange={handleFileChange}
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSubmitting}
              className="mt-4 px-4 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer"
            >
              Vybrať fotky alebo súbory
            </button>
          </div>

          {files.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700">
                Priložené strany ({files.length})
              </p>
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg px-3">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {file.previewDataUrl ? (
                        <img
                          src={file.previewDataUrl}
                          alt={file.name}
                          className="w-10 h-10 rounded-md object-cover border border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-md bg-slate-100 flex items-center justify-center shrink-0 text-slate-600">
                          {file.kind === 'image' ? (
                            <ImageIcon className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <FileText className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">{file.name}</p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {formatBytes(file.sizeBytes)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleRemoveFile(file.id)}
                      aria-label={`Odstrániť súbor ${file.name}`}
                      className="p-1.5 text-slate-500 hover:text-rose-600 rounded-md cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Optional pasted text */}
          <div className="space-y-1.5">
            <label htmlFor="pasted-notes-textarea" className="block text-sm font-medium text-slate-800">
              Alebo sem vlož prepísané poznámky / príklady z hodiny
            </label>
            <textarea
              id="pasted-notes-textarea"
              rows={3}
              value={pastedText}
              onChange={(e) => {
                setPastedText(e.target.value);
                if (error) setError(null);
              }}
              disabled={isSubmitting}
              placeholder="Napr. príklady zo zošita, definície alebo poznámky poslané cez EduPage..."
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pack-title-input" className="block text-sm font-medium text-slate-800">
                Názov učiva (nepovinné)
              </label>
              <input
                id="pack-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isSubmitting}
                placeholder="Napr. Vynímanie pred zátvorku"
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pack-focus-input" className="block text-sm font-medium text-slate-800">
                Poznámka (napr. oprava písomky)
              </label>
              <input
                id="pack-focus-input"
                type="text"
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                disabled={isSubmitting}
                placeholder="Napr. precvičiť hlavne znamienka mínus"
                className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus-visible:outline-none"
              />
            </div>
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
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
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
                  <span>Pripravujem domáci plán...</span>
                </>
              ) : (
                <span>Pripraviť domáci plán a testy</span>
              )}
            </button>
          </div>
        </form>}
      </div>
    </div>
  );
}
