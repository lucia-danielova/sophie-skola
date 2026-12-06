import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Layers,
  ClipboardCheck,
  MessageCircle,
  ListChecks,
  Calculator,
} from 'lucide-react';
import type {
  FlashcardConfidence,
  StudyMode,
  StudyPack,
  ThematicUnit,
  TutorMessage,
} from '../types/study';
import { SOPHIA_SUBJECTS } from '../data/sophiaTimetable';
import { HomePlanView } from './HomePlanView';
import { NotesView } from './NotesView';
import { FlashcardsView } from './FlashcardsView';
import { QuizView } from './QuizView';
import { TutorView } from './TutorView';
import { SourceRail } from './SourceRail';
import { DyscalculiaHelperPanel } from './DyscalculiaHelperPanel';
import { pluralSk } from '../utils/studyEngine';

interface StudyWorkspaceProps {
  pack: StudyPack;
  linkedUnit?: ThematicUnit;
  activeMode: StudyMode;
  onChangeMode: (mode: StudyMode) => void;
  onBack: () => void;
  onToggleHomePlanStep: (stepId: string) => void;
  onToggleKeyPoint: (pointId: string) => void;
  onRateFlashcard: (cardId: string, confidence: FlashcardConfidence) => void;
  onRecordQuizResult: (score: number, total: number, mode: 'mcq' | 'fill') => void;
  onAppendTutorMessages: (messages: TutorMessage[]) => void;
  onClearTutorHistory: () => void;
}

const MODE_TABS: Array<{ id: StudyMode; label: string; icon: typeof BookOpen }> = [
  { id: 'plan', label: 'Domáci plán', icon: ListChecks },
  { id: 'notes', label: 'Poznámky', icon: BookOpen },
  { id: 'flashcards', label: 'Kartičky', icon: Layers },
  { id: 'quiz', label: 'Testy', icon: ClipboardCheck },
  { id: 'tutor', label: 'Doučovateľka', icon: MessageCircle },
];

export function StudyWorkspace({
  pack,
  linkedUnit,
  activeMode,
  onChangeMode,
  onBack,
  onToggleHomePlanStep,
  onToggleKeyPoint,
  onRateFlashcard,
  onRecordQuizResult,
  onAppendTutorMessages,
  onClearTutorHistory,
}: StudyWorkspaceProps) {
  const subjectInfo = SOPHIA_SUBJECTS[pack.subjectCode];
  const [highlightedRef, setHighlightedRef] = useState<string | null>(null);
  const [helperOpen, setHelperOpen] = useState<boolean>(
    Boolean(subjectInfo?.needsDyscalculiaSupport),
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Breadcrumb + Pack Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Späť na prehľad</span>
          </button>

          <button
            type="button"
            onClick={() => setHelperOpen((prev) => !prev)}
            aria-expanded={helperOpen}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              helperOpen
                ? 'bg-blue-50 border-blue-300 text-blue-800'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{helperOpen ? 'Skryť pomôcku na čísla' : 'Pomôcka na čísla a znamienka'}</span>
          </button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-medium text-slate-500">
              <span className="font-semibold text-blue-700">
                {subjectInfo?.name ?? pack.subjectCode} ({pack.subjectCode})
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{pack.lessonDateIso}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{pluralSk(pack.attachments.length, 'príloha', 'prílohy', 'príloh')}</span>
              {linkedUnit && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{linkedUnit.title}</span>
                </>
              )}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {pack.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{pack.summary}</p>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full self-start lg:self-end"
            role="tablist"
            aria-label="Režim učenia"
          >
            {MODE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onChangeMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Optional Dyscalculia Helper Panel */}
      {helperOpen && <DyscalculiaHelperPanel onClose={() => setHelperOpen(false)} />}

      {/* Two-Zone Educational Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 min-w-0">
          {activeMode === 'plan' && (
            <HomePlanView
              packTitle={pack.title}
              steps={pack.homePlan}
              onToggleStep={onToggleHomePlanStep}
              onJumpToMode={onChangeMode}
            />
          )}

          {activeMode === 'notes' && (
            <NotesView
              keyPoints={pack.keyPoints}
              onToggleUnderstood={onToggleKeyPoint}
              onInspectSource={(ref) => setHighlightedRef(ref)}
            />
          )}

          {activeMode === 'flashcards' && (
            <FlashcardsView
              flashcards={pack.flashcards}
              onRateCard={onRateFlashcard}
              onInspectSource={(ref) => setHighlightedRef(ref)}
            />
          )}

          {activeMode === 'quiz' && (
            <QuizView
              questions={pack.quizQuestions}
              fillBlanks={pack.fillBlanks}
              onRecordQuizResult={onRecordQuizResult}
              onInspectSource={(ref) => setHighlightedRef(ref)}
            />
          )}

          {activeMode === 'tutor' && (
            <TutorView
              pack={pack}
              onAppendMessages={onAppendTutorMessages}
              onClearHistory={onClearTutorHistory}
            />
          )}
        </div>

        <div className="lg:col-span-4">
          <SourceRail
            pack={pack}
            highlightedRef={highlightedRef}
            onClearHighlight={() => setHighlightedRef(null)}
          />
        </div>
      </div>
    </main>
  );
}
