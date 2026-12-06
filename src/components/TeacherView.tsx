import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  ImagePlus,
  Loader2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type {
  StudyPack,
  SubjectCode,
  TeacherMode,
  ThematicUnit,
  TutorMessage,
} from '../types/study';
import { CORE_STUDY_SUBJECTS, SOPHIA_SUBJECTS } from '../data/sophiaTimetable';
import { validateAttachmentFile } from '../utils/studyEngine';
import { isPagesDemo } from '../utils/deployment';
import { DyscalculiaHelperPanel } from './DyscalculiaHelperPanel';

interface TeacherViewProps {
  units: ThematicUnit[];
  packs: StudyPack[];
  initialSubjectCode: SubjectCode;
  initialUnitId?: string;
  messages: TutorMessage[];
  onAppendMessages: (newMessages: TutorMessage[]) => void;
  onClearMessages: () => void;
}

interface PendingImage {
  name: string;
  mimeType: string;
  dataBase64: string;
  previewDataUrl: string;
}

const pagesNotice = 'AI učiteľ vyžaduje server. Verejná ukážka neposiela otázky ani fotografie. Pomôcku na čísla a znamienka môžeš používať priamo v prehliadači.';

const MODE_OPTIONS: Array<{ id: TeacherMode; label: string; hint: string }> = [
  {
    id: 'explain',
    label: 'Vysvetliť po krokoch',
    hint: '1 malý krok naraz + príklad zo života',
  },
  {
    id: 'practice',
    label: 'Precvičiť príklad',
    hint: 'Učiteľ zadá 1 ľahký príklad a počká na teba',
  },
  {
    id: 'homework',
    label: 'Pomoc s úlohou',
    hint: 'Spoločné riešenie bez zahltenia',
  },
  {
    id: 'quiz',
    label: 'Krátke skúšanie',
    hint: 'Pokojné overenie bez časového stresu',
  },
];

function fileToBase64(file: File): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({ base64, dataUrl });
    };
    reader.onerror = () => reject(new Error('Nepodarilo sa načítať obrázok.'));
    reader.readAsDataURL(file);
  });
}

export function TeacherView({
  units,
  packs,
  initialSubjectCode,
  initialUnitId = '',
  messages,
  onAppendMessages,
  onClearMessages,
}: TeacherViewProps) {
  const [subjectCode, setSubjectCode] = useState<SubjectCode>(initialSubjectCode);
  const [selectedUnitId, setSelectedUnitId] = useState<string>(initialUnitId);
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [teachingMode, setTeachingMode] = useState<TeacherMode>('explain');
  const [showHelper, setShowHelper] = useState<boolean>(
    SOPHIA_SUBJECTS[initialSubjectCode]?.needsDyscalculiaSupport ?? true,
  );

  const [input, setInput] = useState('');
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const subjectUnits = useMemo(
    () => units.filter((u) => u.subjectCode === subjectCode),
    [units, subjectCode],
  );
  const subjectPacks = useMemo(
    () => packs.filter((p) => p.subjectCode === subjectCode),
    [packs, subjectCode],
  );

  useEffect(() => {
    setSubjectCode(initialSubjectCode);
    if (initialUnitId) {
      setSelectedUnitId(initialUnitId);
    } else {
      const firstUnit = units.find((u) => u.subjectCode === initialSubjectCode);
      setSelectedUnitId(firstUnit?.id ?? '');
    }
    setShowHelper(SOPHIA_SUBJECTS[initialSubjectCode]?.needsDyscalculiaSupport ?? false);
  }, [initialSubjectCode, initialUnitId, units]);

  useEffect(() => {
    if (selectedUnitId && !subjectUnits.some((u) => u.id === selectedUnitId)) {
      setSelectedUnitId(subjectUnits[0]?.id ?? '');
    }
    if (selectedPackId && !subjectPacks.some((p) => p.id === selectedPackId)) {
      setSelectedPackId('');
    }
  }, [subjectCode, subjectUnits, subjectPacks, selectedUnitId, selectedPackId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const subjectInfo = SOPHIA_SUBJECTS[subjectCode];
  const selectedUnit = subjectUnits.find((u) => u.id === selectedUnitId);
  const selectedPack = subjectPacks.find((p) => p.id === selectedPackId);

  const starterPrompts = useMemo(() => {
    if (subjectCode === 'MAT' && selectedUnit?.title.toLowerCase().includes('výraz')) {
      return [
        'Vysvetli mi prosím vynímanie pred zátvorku úplne po 1 kroku.',
        'Daj mi 1 ľahký príklad na zjednodušovanie výrazov s premennou a skontroluj ma.',
        'Ukáž mi, ako určím znamienko pri násobení výrazu číslom.',
        'Vyskúšaj ma jednou otázkou o výrazoch s premennou.',
      ];
    }
    if (subjectCode === 'FYZ') {
      return [
        'Vysvetli mi prosím fyzikálny vzorec obyčajnými slovami.',
        'Pomôž mi s prevodom jednotiek krok za krokom.',
        'Daj mi 1 jednoduchú úlohu na precvičenie.',
      ];
    }
    return [
      `Vysvetli mi prosím tému z predmetu ${subjectInfo?.name ?? subjectCode} jednoducho a po krokoch.`,
      'Daj mi 1 krátku otázku na vyskúšanie bez stresu.',
      'Ako si najlepšie zapamätám najdôležitejšie pojmy z tohto celku?',
    ];
  }, [subjectCode, selectedUnit, subjectInfo]);

  const handleSubjectChange = (nextCode: SubjectCode) => {
    setSubjectCode(nextCode);
    const firstUnit = units.find((u) => u.subjectCode === nextCode);
    setSelectedUnitId(firstUnit?.id ?? '');
    setSelectedPackId('');
    setShowHelper(SOPHIA_SUBJECTS[nextCode]?.needsDyscalculiaSupport ?? false);
  };

  const handleImagePick = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setError(null);

    const check = validateAttachmentFile(file);
    if (!check.valid || check.kind !== 'image') {
      setError('Prilož prosím fotku príkladu vo formáte JPG, PNG alebo WEBP (do 12 MB).');
      return;
    }

    try {
      const { base64, dataUrl } = await fileToBase64(file);
      setPendingImage({
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        dataBase64: base64,
        previewDataUrl: dataUrl,
      });
    } catch {
      setError('Nepodarilo sa načítať fotku. Skús to prosím znova.');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const sendMessage = async (textOverride?: string) => {
    if (isPagesDemo) {
      setError(pagesNotice);
      return;
    }
    const trimmed = (textOverride ?? input).trim();
    if ((!trimmed && !pendingImage) || loading) return;

    setError(null);
    const userDisplayText = pendingImage
      ? `${trimmed || 'Pozri prosím na túto fotku príkladu a pomôž mi krok za krokom.'}\n[Priložená fotka: ${pendingImage.name}]`
      : trimmed;

    const userMsg: TutorMessage = {
      id: `teacher-u-${Date.now()}`,
      role: 'user',
      content: userDisplayText,
      createdAt: new Date().toISOString(),
    };

    const imageToSend = pendingImage;
    setInput('');
    setPendingImage(null);
    onAppendMessages([userMsg]);
    setLoading(true);

    try {
      const response = await fetch('/api/teacher/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectCode,
          subjectName: subjectInfo?.name ?? subjectCode,
          teachingMode,
          selectedUnit: selectedUnit
            ? {
                title: selectedUnit.title,
                summary: selectedUnit.summary,
                lessons: selectedUnit.lessons,
              }
            : undefined,
          linkedPack: selectedPack
            ? {
                title: selectedPack.title,
                summary: selectedPack.summary,
                sourceSections: selectedPack.sourceSections.map((s) => ({
                  label: s.label,
                  excerpt: s.excerpt,
                })),
              }
            : undefined,
          imageAttachment: imageToSend
            ? {
                name: imageToSend.name,
                mimeType: imageToSend.mimeType,
                dataBase64: imageToSend.dataBase64,
              }
            : undefined,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          userMessage: trimmed,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        throw new Error(data.error || 'Nepodarilo sa spojiť s učiteľom. Skús to prosím znova.');
      }

      const assistantMsg: TutorMessage = {
        id: `teacher-a-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        createdAt: new Date().toISOString(),
      };
      onAppendMessages([assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nepodarilo sa získať odpoveď od učiteľa. Skús to prosím ešte raz.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b-2 border-[#D8D1C0]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="font-mono text-xs font-bold text-[#147489]">
            {isPagesDemo ? 'VEREJNÁ UKÁŽKA' : 'VYSVETLENIA A PRECVIČOVANIE'}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#221F1C] tracking-tight">
            AI učiteľ a pomôcka na čísla
          </h1>
          <p className="text-sm text-[#4A443C] leading-relaxed">
            {isPagesDemo ? pagesNotice : 'Vyber si predmet a tému. Napíš otázku alebo prilož fotku príkladu a prejdeme si ho po krokoch.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowHelper((prev) => !prev)}
          aria-pressed={showHelper}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-bold self-start sm:self-auto whitespace-nowrap cursor-pointer ${
            showHelper ? 'mc-btn-diamond' : 'mc-btn-stone'
          }`}
        >
          <Calculator className="w-4 h-4" aria-hidden="true" />
          <span>{showHelper ? 'Skryť pomôcku na čísla' : 'Pomôcka na čísla a znamienka'}</span>
        </button>
      </div>

      {/* Optional inline dyscalculia helper */}
      {showHelper && <DyscalculiaHelperPanel />}

      {/* 2-column workspace: Left context controls, Right teacher conversation */}
      {!isPagesDemo && <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Lesson context */}
        <aside className="lg:col-span-4 mc-card p-5 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#221F1C]">
              Čo sa dnes učíme?
            </h2>
            <p className="text-xs text-[#4A443C]">
              Vyber predmet a tematický celok, ktorý chceš precvičiť.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="teacher-subject" className="block text-xs font-bold text-[#221F1C]">
                Predmet
              </label>
              <select
                id="teacher-subject"
                value={subjectCode}
                onChange={(e) => handleSubjectChange(e.target.value as SubjectCode)}
                className="w-full px-3 py-2 text-sm bg-white border-2 border-[#3A352F] focus:outline-none focus:border-[#4E9A28]"
              >
                {CORE_STUDY_SUBJECTS.map((sub) => (
                  <option key={sub.code} value={sub.code}>
                    {sub.name} ({sub.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="teacher-unit" className="block text-xs font-bold text-[#221F1C]">
                Tematický celok (EduPage / ŠVP)
              </label>
              <select
                id="teacher-unit"
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border-2 border-[#3A352F] focus:outline-none focus:border-[#4E9A28]"
              >
                <option value="">Všeobecne z predmetu ({subjectInfo?.name})</option>
                {subjectUnits.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.title}
                  </option>
                ))}
              </select>
            </div>

            {subjectPacks.length > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="teacher-pack" className="block text-xs font-bold text-[#221F1C]">
                  Nafotený zošit (voliteľné)
                </label>
                <select
                  id="teacher-pack"
                  value={selectedPackId}
                  onChange={(e) => setSelectedPackId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border-2 border-[#3A352F] focus:outline-none focus:border-[#4E9A28]"
                >
                  <option value="">Bez konkrétneho zošita</option>
                  {subjectPacks.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.lessonDateIso})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Mode selector */}
          <div className="pt-4 border-t border-[#E6DFD0] space-y-2.5">
            <p className="text-xs font-bold text-[#221F1C]">Ako má učiteľ pomáhať?</p>
            <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Režim učiteľa">
              {MODE_OPTIONS.map((mode) => {
                const isSelected = teachingMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setTeachingMode(mode.id)}
                    className={`text-left px-3.5 py-2.5 border-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E6F7FA] border-[#1989A1] text-[#221F1C]'
                        : 'bg-[#FFFDF7] border-[#D8D1C0] text-[#3A352F] hover:bg-[#F5ECE0]'
                    }`}
                  >
                    <p className="text-xs font-bold">{mode.label}</p>
                    <p className="text-[11px] text-[#6B6358] mt-0.5">{mode.hint}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active EduPage/ŠVP unit summary */}
          {selectedUnit && (
            <div className="pt-4 border-t border-[#E6DFD0] space-y-2">
              <p className="text-xs font-bold text-[#221F1C]">
                Témy v tomto celku
              </p>
              <ul className="space-y-1 text-xs text-[#4A443C]">
                {selectedUnit.lessons.slice(0, 5).map((lesson, idx) => (
                  <li key={idx} className="truncate">
                    · {lesson}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        {/* Right column: Teacher chat stream */}
        <section
          aria-label="Rozhovor s osobným učiteľom"
          className="lg:col-span-8 mc-card flex flex-col min-h-[560px] overflow-hidden"
        >
          {/* Chat header */}
          <div className="px-6 py-4 bg-[#2B2723] text-[#F8F5EC] border-b-4 border-[#1989A1] flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                AI Učiteľ · {subjectInfo?.name ?? subjectCode}
              </h2>
              <p className="text-xs text-[#C8C2B4] truncate mt-0.5">
                {selectedUnit ? selectedUnit.title : `Témy predmetu (${subjectCode})`}
              </p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={onClearMessages}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F8F5EC] hover:text-white border border-[#665D52] bg-[#3C3630] hover:bg-[#4B443D] whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nový rozhovor</span>
              </button>
            )}
          </div>

          {/* Chat messages */}
          <div className="flex-1 p-6 space-y-5 overflow-y-auto max-h-[540px]">
            {messages.length === 0 ? (
              <div className="space-y-6 py-4">
                <div className="space-y-2 max-w-xl">
                  <p className="font-display text-lg font-bold text-[#221F1C]">
                    Čomu sa chceš venovať?
                  </p>
                  <p className="text-sm text-[#4A443C] leading-relaxed">
                    Môžeme si v pokoji prejsť celok{' '}
                    <strong className="text-[#221F1C]">
                      {selectedUnit ? selectedUnit.title : subjectInfo?.name}
                    </strong>
                    , vyriešiť spolu príklad zo zošita alebo si urobiť krátke skúšanie bez stresu.
                    Stačí kliknúť na niektorú možnosť nižšie alebo napísať svoju otázku.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-xs font-bold text-[#6B6358]">
                    RÝCHLY ŠTART — KLIKNI NA OTÁZKU:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {starterPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        className="text-left px-4 py-3 text-xs sm:text-sm text-[#221F1C] bg-[#F5ECE0]/70 hover:bg-[#E6F7FA] border-2 border-[#D8D1C0] hover:border-[#1989A1] transition-colors cursor-pointer leading-snug font-medium"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap border-2 ${
                      msg.role === 'user'
                        ? 'bg-[#4E9A28] border-[#264F12] text-white'
                        : 'bg-[#F8F5EE] border-[#3A352F]/35 text-[#221F1C]'
                    }`}
                  >
                    <p
                      className={`font-mono text-[11px] font-bold mb-1 ${
                        msg.role === 'user' ? 'text-[#D9F7C5]' : 'text-[#147489]'
                      }`}
                    >
                      {msg.role === 'user' ? 'TY' : 'AI UČITEĽ'}
                    </p>
                    {msg.content}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-[#E6F7FA] border-2 border-[#1989A1] px-4 py-3 text-sm text-[#0F5C6E] inline-flex items-center gap-2 font-medium">
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Učiteľ pripravuje vysvetlenie po krokoch…</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error bar */}
          {error && (
            <div
              role="alert"
              className="mx-6 mb-3 px-4 py-2.5 text-xs font-semibold text-[#8C1D18] bg-[#FDECEC] border-2 border-[#C8372D]"
            >
              {error}
            </div>
          )}

          {/* Pending attached photo preview */}
          {pendingImage && (
            <div className="mx-6 mb-3 p-2.5 bg-[#F5ECE0] border-2 border-[#8B5A2B]/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={pendingImage.previewDataUrl}
                  alt={pendingImage.name}
                  className="w-10 h-10 object-cover border border-[#3A352F] shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#221F1C] truncate">
                    {pendingImage.name}
                  </p>
                  <p className="text-[11px] text-[#6B6358]">Fotka príkladu pripravená na odoslanie</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage(null)}
                aria-label="Odstrániť priloženú fotku"
                className="p-1.5 text-[#6B6358] hover:text-[#C8372D] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-4 border-t-2 border-[#E2DAC9] bg-[#FAF6EE] flex items-end gap-2.5"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => void handleImagePick(e.target.files)}
              className="sr-only"
              aria-label="Priložiť fotku príkladu pre učiteľa"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading}
              aria-label="Priložiť fotku príkladu"
              title="Priložiť fotku príkladu zo zošita"
              className="mc-btn-stone p-2.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="flex-1">
              <label htmlFor="teacher-message-input" className="sr-only">
                Otázka pre AI učiteľa
              </label>
              <input
                id="teacher-message-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                placeholder="Napíš otázku alebo príklad (napr. Ako zjednoduším 3x + 5x − 2x?)…"
                className="w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#3A352F] focus:outline-none focus:border-[#4E9A28] disabled:bg-[#F4F1E8]"
              />
            </div>

            <button
              type="submit"
              disabled={loading || (!input.trim() && !pendingImage)}
              className="mc-btn-emerald inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Poslať</span>
            </button>
          </form>
        </section>
      </div>}
    </main>
  );
}
