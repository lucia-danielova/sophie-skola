import { lazy, Suspense, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import type {
  AppSection,
  FlashcardConfidence,
  StudyMode,
  StudyPack,
  SubjectCode,
  ThematicUnit,
  TutorMessage,
} from './types/study';
import {
  loadStudyPacks,
  loadTeacherMessages,
  loadThematicUnits,
  saveStudyPacks,
  saveTeacherMessages,
  saveThematicUnits,
} from './utils/storage';
import type { DriveBackupPayload } from './utils/googleDrive';
import { isPagesDemo } from './utils/deployment';
import { updateFlashcardConfidence } from './utils/studyEngine';
import { TopBar } from './components/TopBar';
import { TodayDashboard } from './components/TodayDashboard';
import { ThematicUnitsView } from './components/ThematicUnitsView';
import { PacksListView } from './components/PacksListView';
import { TeacherView } from './components/TeacherView';
import { CheatSheetsView } from './components/CheatSheetsView';
import { StudyWorkspace } from './components/StudyWorkspace';
import { UploadModal } from './components/UploadModal';
import { EdupageImportModal } from './components/EdupageImportModal';

// Keep the build-time check at the import so Pages emits no Drive or Firebase chunk.
const GoogleDriveModal = import.meta.env.MODE === 'pages' ? null : lazy(async () => ({
  default: (await import('./components/GoogleDriveModal')).GoogleDriveModal,
}));

const PrivateProfileView = import.meta.env.VITE_PRIVATE_PROFILE_ENABLED === 'true'
  ? lazy(() => import('./components/PrivateProfileView').catch(() => ({
      default: () => (
        <main className="max-w-3xl mx-auto px-4 py-8">
          <h1 tabIndex={-1} ref={(node) => node?.focus()} className="text-3xl font-bold">Súkromný profil</h1>
          <p role="alert">Profil sa nepodarilo načítať. Skontroluj pripojenie a obnov stránku.</p>
        </main>
      ),
    })))
  : null;

export default function App() {
  const [packs, setPacks] = useState<StudyPack[]>(() => loadStudyPacks());
  const [units, setUnits] = useState<ThematicUnit[]>(() => loadThematicUnits());
  const [teacherMessages, setTeacherMessages] = useState<TutorMessage[]>(() =>
    loadTeacherMessages(),
  );
  const [activeSection, setActiveSection] = useState<AppSection>('today');
  const [unitsSubjectFilter, setUnitsSubjectFilter] = useState<SubjectCode | 'ALL'>('ALL');
  const [teacherSubject, setTeacherSubject] = useState<SubjectCode>('MAT');
  const [teacherUnitId, setTeacherUnitId] = useState<string>('');
  const [activePackId, setActivePackId] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<StudyMode>('plan');

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadDefaultSubject, setUploadDefaultSubject] = useState<SubjectCode>('MAT');
  const [uploadDefaultUnitId, setUploadDefaultUnitId] = useState<string>('');

  const [edupageModalOpen, setEdupageModalOpen] = useState(false);
  const [edupageDefaultSubject, setEdupageDefaultSubject] = useState<SubjectCode>('FYZ');

  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [{ user: driveUser, hasToken: hasDriveToken }, setDriveAuth] = useState<{
    user: User | null;
    hasToken: boolean;
  }>({ user: null, hasToken: false });

  useEffect(() => {
    saveStudyPacks(packs);
  }, [packs]);

  useEffect(() => {
    saveThematicUnits(units);
  }, [units]);

  useEffect(() => {
    saveTeacherMessages(teacherMessages);
  }, [teacherMessages]);

  const activePack = packs.find((p) => p.id === activePackId) ?? null;
  const activePackUnit = activePack?.unitId
    ? units.find((u) => u.id === activePack.unitId)
    : undefined;

  const updateActivePack = (updater: (pack: StudyPack) => StudyPack) => {
    if (!activePackId) return;
    setPacks((prev) => prev.map((p) => (p.id === activePackId ? updater(p) : p)));
  };

  const handleNavigateSection = (section: AppSection) => {
    setActivePackId(null);
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateUnits = (subjectCode?: SubjectCode) => {
    setActivePackId(null);
    setUnitsSubjectFilter(subjectCode ?? 'ALL');
    setActiveSection('units');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTeacher = (subjectCode: SubjectCode = 'MAT', unitId = '') => {
    setActivePackId(null);
    setTeacherSubject(subjectCode);
    setTeacherUnitId(unitId);
    setActiveSection('teacher');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUpload = (subjectCode: SubjectCode = 'MAT', unitId = '') => {
    setUploadDefaultSubject(subjectCode);
    setUploadDefaultUnitId(unitId);
    setUploadModalOpen(true);
  };

  const handleOpenEdupageImport = (subjectCode: SubjectCode = 'FYZ') => {
    setEdupageDefaultSubject(subjectCode);
    setEdupageModalOpen(true);
  };

  const handleOpenPack = (packId: string, mode: StudyMode = 'plan') => {
    setActivePackId(packId);
    setActiveMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreatedPack = (newPack: StudyPack) => {
    setPacks((prev) => [newPack, ...prev]);
    setActivePackId(newPack.id);
    setActiveMode('plan');
  };

  const handleDeletePack = (packId: string) => {
    setPacks((prev) => prev.filter((p) => p.id !== packId));
    if (activePackId === packId) {
      setActivePackId(null);
    }
  };

  const handleAddUnits = (newUnits: ThematicUnit[]) => {
    setUnits((prev) => [...newUnits, ...prev]);
    setActivePackId(null);
    setActiveSection('units');
    if (newUnits.length > 0) {
      setUnitsSubjectFilter(newUnits[0].subjectCode);
    }
  };

  const handleDeleteUnit = (unitId: string) => {
    setUnits((prev) => prev.filter((u) => u.id !== unitId));
  };

  const handleRestoreFromDrive = (payload: DriveBackupPayload) => {
    setPacks(payload.packs);
    setUnits(payload.units);
    setTeacherMessages(payload.teacherMessages);
    setActivePackId(null);
  };

  const handleToggleHomePlanStep = (stepId: string) => {
    updateActivePack((pack) => ({
      ...pack,
      homePlan: pack.homePlan.map((step) =>
        step.id === stepId ? { ...step, completed: !step.completed } : step,
      ),
    }));
  };

  const handleToggleKeyPoint = (pointId: string) => {
    updateActivePack((pack) => ({
      ...pack,
      keyPoints: pack.keyPoints.map((kp) =>
        kp.id === pointId ? { ...kp, understood: !kp.understood } : kp,
      ),
    }));
  };

  const handleRateFlashcard = (cardId: string, confidence: FlashcardConfidence) => {
    updateActivePack((pack) => ({
      ...pack,
      flashcards: updateFlashcardConfidence(pack.flashcards, cardId, confidence),
    }));
  };

  const handleRecordQuizResult = (score: number, total: number, mode: 'mcq' | 'fill') => {
    updateActivePack((pack) => ({
      ...pack,
      quizHistory: [
        ...pack.quizHistory,
        { dateIso: new Date().toISOString(), score, total, mode },
      ],
    }));
  };

  const handleAppendTutorMessages = (messages: TutorMessage[]) => {
    updateActivePack((pack) => ({
      ...pack,
      tutorHistory: [...pack.tutorHistory, ...messages],
    }));
  };

  const handleClearTutorHistory = () => {
    updateActivePack((pack) => ({
      ...pack,
      tutorHistory: [],
    }));
  };

  return (
    <div className="min-h-screen flex flex-col text-[#221F1C]">
      <TopBar
        activeSection={activeSection}
        isInWorkspace={Boolean(activePack)}
        driveUser={driveUser}
        hasDriveToken={hasDriveToken}
        onNavigateSection={handleNavigateSection}
        onOpenDriveModal={() => setDriveModalOpen(true)}
        onOpenUpload={() => handleOpenUpload('MAT')}
      />

      <div className="flex-1">
        {activePack ? (
          <StudyWorkspace
            pack={activePack}
            linkedUnit={activePackUnit}
            activeMode={activeMode}
            onChangeMode={setActiveMode}
            onBack={() => setActivePackId(null)}
            onToggleHomePlanStep={handleToggleHomePlanStep}
            onToggleKeyPoint={handleToggleKeyPoint}
            onRateFlashcard={handleRateFlashcard}
            onRecordQuizResult={handleRecordQuizResult}
            onAppendTutorMessages={handleAppendTutorMessages}
            onClearTutorHistory={handleClearTutorHistory}
          />
        ) : PrivateProfileView && activeSection === 'profile' ? (
          <Suspense fallback={<main className="max-w-3xl mx-auto px-4 py-8"><p role="status">Načítava sa súkromný profil…</p></main>}>
            <PrivateProfileView />
          </Suspense>
        ) : activeSection === 'cheatsheets' ? (
          <CheatSheetsView onAskTeacher={(sub) => handleOpenTeacher(sub)} />
        ) : activeSection === 'teacher' ? (
          <TeacherView
            units={units}
            packs={packs}
            initialSubjectCode={teacherSubject}
            initialUnitId={teacherUnitId}
            messages={teacherMessages}
            onAppendMessages={(newMsgs) =>
              setTeacherMessages((prev) => [...prev, ...newMsgs])
            }
            onClearMessages={() => setTeacherMessages([])}
          />
        ) : activeSection === 'units' ? (
          <ThematicUnitsView
            key={unitsSubjectFilter}
            units={units}
            packs={packs}
            initialSubjectFilter={unitsSubjectFilter}
            onOpenEdupageImport={handleOpenEdupageImport}
            onOpenUploadForUnit={(sub, uid) => handleOpenUpload(sub, uid)}
            onOpenTeacherForUnit={(sub, uid) => handleOpenTeacher(sub, uid)}
            onSelectPack={(id) => handleOpenPack(id, 'plan')}
            onDeleteUnit={handleDeleteUnit}
          />
        ) : activeSection === 'packs' ? (
          <PacksListView
            packs={packs}
            units={units}
            onSelectPack={(id) => handleOpenPack(id, 'plan')}
            onDeletePack={handleDeletePack}
            onOpenUpload={(sub) => handleOpenUpload(sub)}
          />
        ) : (
          <TodayDashboard
            packs={packs}
            units={units}
            driveUser={driveUser}
            hasDriveToken={hasDriveToken}
            onOpenUploadForSubject={(sub, uid) => handleOpenUpload(sub, uid)}
            onOpenEdupageImport={handleOpenEdupageImport}
            onOpenTeacher={(sub, uid) => handleOpenTeacher(sub, uid)}
            onOpenDriveModal={() => setDriveModalOpen(true)}
            onSelectPack={(id) => handleOpenPack(id, 'plan')}
            onNavigateUnits={handleNavigateUnits}
            onOpenCheatSheets={() => handleNavigateSection('cheatsheets')}
          />
        )}
      </div>

      <footer className="bg-[#2B2723] text-[#C8C2B4] border-t-4 border-[#5FA832] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <p className="font-semibold text-[#F8F5EC]">
            Študovňa — učenie po malých krokoch.
          </p>
          <p>{PrivateProfileView && activeSection === 'profile'
            ? 'Súkromný profil nie je súčasťou ukážky ani zálohy na Google Disku.'
            : isPagesDemo
            ? 'Verejná ukážka ukladá zmeny iba v tomto prehliadači.'
            : 'Zmeny sa ukladajú v prehliadači. Po prihlásení si môžeš vytvoriť zálohu na Google Disku.'}</p>
        </div>
      </footer>

      <UploadModal
        isOpen={uploadModalOpen}
        defaultSubjectCode={uploadDefaultSubject}
        defaultUnitId={uploadDefaultUnitId}
        units={units}
        onClose={() => setUploadModalOpen(false)}
        onCreatedPack={handleCreatedPack}
      />

      <EdupageImportModal
        isOpen={edupageModalOpen}
        defaultSubjectCode={edupageDefaultSubject}
        onClose={() => setEdupageModalOpen(false)}
        onAddUnits={handleAddUnits}
      />

      {GoogleDriveModal && (
        <Suspense fallback={null}>
          <GoogleDriveModal
            isOpen={driveModalOpen}
            user={driveUser}
            hasToken={hasDriveToken}
            packs={packs}
            units={units}
            teacherMessages={teacherMessages}
            onClose={() => setDriveModalOpen(false)}
            onAuthUpdated={setDriveAuth}
            onRestoreData={handleRestoreFromDrive}
          />
        </Suspense>
      )}
    </div>
  );
}
