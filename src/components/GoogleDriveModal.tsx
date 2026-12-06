import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Loader2,
  LogOut,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { StudyPack, ThematicUnit, TutorMessage } from '../types/study';
import {
  DRIVE_BACKUP_FILENAME,
  findDriveBackupFile,
  getCachedDriveToken,
  initGoogleAuth,
  loadBackupFromGoogleDrive,
  saveBackupToGoogleDrive,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  type DriveBackupPayload,
  type DriveFileMeta,
} from '../utils/googleDrive';
import { pluralSk } from '../utils/studyEngine';

interface GoogleDriveModalProps {
  isOpen: boolean;
  user: User | null;
  hasToken: boolean;
  packs: StudyPack[];
  units: ThematicUnit[];
  teacherMessages: TutorMessage[];
  onClose: () => void;
  onAuthUpdated: (state: { user: User | null; hasToken: boolean }) => void;
  onRestoreData: (payload: DriveBackupPayload) => void;
}

type PendingConfirmation = 'save' | 'restore' | null;

export function GoogleDriveModal({
  isOpen,
  user,
  hasToken,
  packs,
  units,
  teacherMessages,
  onClose,
  onAuthUpdated,
  onRestoreData,
}: GoogleDriveModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [remoteFile, setRemoteFile] = useState<DriveFileMeta | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation>(null);

  useEffect(() => initGoogleAuth(onAuthUpdated), [onAuthUpdated]);

  if (!isOpen) return null;

  const formatDateTime = (iso?: string) => {
    if (!iso) return 'neznámy čas';
    try {
      return new Intl.DateTimeFormat('sk-SK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const { user: signedInUser, accessToken } = await signInWithGoogleDrive();
      onAuthUpdated({ user: signedInUser, hasToken: true });
      const existing = await findDriveBackupFile(accessToken);
      setRemoteFile(existing);
      setStatusMessage(
        existing
          ? `Prihlásené ako ${signedInUser.email}. Na Google Disku sme našli uloženú zálohu.`
          : `Prihlásené ako ${signedInUser.email}. Môžeš uložiť svoju prvú zálohu na Google Disk.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Prihlásenie cez Google zlyhalo alebo bolo zrušené.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      await signOutGoogleDrive();
      onAuthUpdated({ user: null, hasToken: false });
      setRemoteFile(null);
      setPendingConfirm(null);
    } finally {
      setBusy(false);
    }
  };

  const executeConfirmedSave = async () => {
    const token = getCachedDriveToken();
    if (!token) {
      setPendingConfirm(null);
      setError('Najprv sa prosím prihlás cez Google účet.');
      return;
    }

    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const saved = await saveBackupToGoogleDrive(token, {
        version: 1,
        savedAtIso: new Date().toISOString(),
        studentName: 'Študovňa',
        packs,
        units,
        teacherMessages,
      });
      setRemoteFile(saved);
      setPendingConfirm(null);
      setStatusMessage(
        `Všetko je bezpečne uložené na tvojom Google Disku (${DRIVE_BACKUP_FILENAME}).`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nepodarilo sa uložiť zálohu na Google Disk.',
      );
    } finally {
      setBusy(false);
    }
  };

  const executeConfirmedRestore = async () => {
    const token = getCachedDriveToken();
    if (!token) {
      setPendingConfirm(null);
      setError('Najprv sa prosím prihlás cez Google účet.');
      return;
    }

    setBusy(true);
    setError(null);
    setStatusMessage(null);
    try {
      const result = await loadBackupFromGoogleDrive(token);
      if (!result) {
        setPendingConfirm(null);
        setError('Na tomto Google Disku zatiaľ nie je uložená žiadna záloha Študovne.');
        return;
      }
      setRemoteFile(result.file);
      onRestoreData(result.payload);
      setPendingConfirm(null);
      setStatusMessage(
        `Obnovené zo zálohy (${formatDateTime(result.payload.savedAtIso)}): ${pluralSk(
          result.payload.units.length,
          'celok',
          'celky',
          'celkov',
        )} a ${pluralSk(result.payload.packs.length, 'zošit', 'zošity', 'zošitov')}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nepodarilo sa načítať zálohu z Google Disku.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-modal-title"
    >
      <div className="mc-card w-full max-w-lg bg-[#FFFDF7] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#2B2723] text-[#F8F5EC] border-b-4 border-[#5FA832] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-[#7CE043]" aria-hidden="true" />
            <div>
              <h2 id="drive-modal-title" className="font-display text-lg font-bold tracking-wide">
                Truhlica pamäte · Google Disk
              </h2>
              <p className="text-xs text-[#C8C2B4]">
                Ukladaj si celky, zošity a pokrok na vlastný Google účet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zavrieť Google Disk"
            className="p-1.5 text-[#C8C2B4] hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Explanation */}
          <p className="text-sm text-[#3A352F] leading-relaxed">
            Každý, kto otvorí túto aplikáciu, sa môže prihlásiť svojím vlastným Google účtom.
            Všetko sa uloží priamo do súboru{' '}
            <span className="font-mono text-xs font-semibold text-[#1E3A10] bg-[#E9F6DF] px-1.5 py-0.5 border border-[#5FA832]/40">
              {DRIVE_BACKUP_FILENAME}
            </span>{' '}
            na Google Disku prihláseného účtu.
          </p>

          {/* Current local inventory summary */}
          <div className="p-3.5 bg-[#F5ECE0] border-2 border-[#8B5A2B]/40 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3A352F]">
            <span className="font-semibold">Aktuálne v aplikácii:</span>
            <span className="font-mono tabular-nums">
              {pluralSk(units.length, 'celok', 'celky', 'celkov')} ·{' '}
              {pluralSk(packs.length, 'zošit', 'zošity', 'zošitov')} ·{' '}
              {pluralSk(teacherMessages.length, 'správa učiteľovi', 'správy učiteľovi', 'správ učiteľovi')}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 text-xs font-medium text-[#8C1D18] bg-[#FDECEC] border-2 border-[#C8372D] flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {statusMessage && (
            <div className="p-3.5 text-xs font-medium text-[#1E4A10] bg-[#E9F6DF] border-2 border-[#4E9A28] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {/* Auth state */}
          {!user || !hasToken ? (
            <div className="space-y-4 pt-1">
              {user && !hasToken && (
                <p className="text-xs text-[#6B6358]">
                  Účet <strong>{user.email}</strong> potrebuje po obnovení stránky znovu potvrdiť
                  prístup ku Google Disku.
                </p>
              )}

              {/* Official Sign in with Google button style */}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full flex items-center justify-center gap-3 px-5 py-3 bg-white text-[#1F1F1F] border-2 border-[#3A352F] shadow-[0_3px_0_#3A352F] hover:bg-[#FAF8F2] active:translate-y-[2px] active:shadow-[0_1px_0_#3A352F] font-semibold text-sm transition-all cursor-pointer disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-5 h-5 shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                )}
                <span>Prihlásiť sa cez Google (vybrať vlastný účet)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Signed-in account info */}
              <div className="p-3.5 bg-[#F4F1E8] border-2 border-[#3A352F]/25 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1E4A10]">Prihlásený Google účet</p>
                  <p className="text-sm font-bold text-[#221F1C] truncate">
                    {user.displayName || user.email}
                  </p>
                  {user.email && (
                    <p className="text-xs text-[#6B6358] truncate">{user.email}</p>
                  )}
                  {remoteFile?.modifiedTime && (
                    <p className="text-[11px] font-mono text-[#6B6358] mt-1">
                      Posledná záloha: {formatDateTime(remoteFile.modifiedTime)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#3A352F] bg-white border-2 border-[#3A352F] hover:bg-[#F5ECE0] shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Odhlásiť</span>
                </button>
              </div>

              {/* Explicit confirmation step before mutating Google Drive or overwriting local data */}
              {pendingConfirm === 'save' ? (
                <div className="p-4 bg-[#FDF4DF] border-2 border-[#C98212] space-y-3">
                  <p className="text-xs font-bold text-[#6E4400]">
                    Potvrdiť uloženie na Google Disk?
                  </p>
                  <p className="text-xs text-[#3A352F] leading-relaxed">
                    Uložíme {pluralSk(units.length, 'celok', 'celky', 'celkov')},{' '}
                    {pluralSk(packs.length, 'zošit', 'zošity', 'zošitov')} a{' '}
                    {pluralSk(teacherMessages.length, 'správu učiteľovi', 'správy učiteľovi', 'správ učiteľovi')}{' '}
                    do súboru <strong>{DRIVE_BACKUP_FILENAME}</strong> na účte{' '}
                    <strong>{user.email}</strong>. Ak už súbor existuje, prepíše sa novšou verziou.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void executeConfirmedSave()}
                      className="mc-btn-emerald px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                      <span>Áno, uložiť na Google Disk</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPendingConfirm(null)}
                      className="mc-btn-stone px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Zrušiť
                    </button>
                  </div>
                </div>
              ) : pendingConfirm === 'restore' ? (
                <div className="p-4 bg-[#E6F7FA] border-2 border-[#1C9EB8] space-y-3">
                  <p className="text-xs font-bold text-[#0F5C6E]">
                    Potvrdiť načítanie z Google Disku?
                  </p>
                  <p className="text-xs text-[#3A352F] leading-relaxed">
                    Načítame uložené tematické celky, nafotené zošity a rozhovory zo súboru{' '}
                    <strong>{DRIVE_BACKUP_FILENAME}</strong> (účet <strong>{user.email}</strong>) a
                    nahradíme nimi aktuálne dáta v tomto prehliadači.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void executeConfirmedRestore()}
                      className="mc-btn-diamond px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                      <span>Áno, načítať zálohu</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPendingConfirm(null)}
                      className="mc-btn-stone px-3.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Zrušiť
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setError(null);
                      setStatusMessage(null);
                      setPendingConfirm('save');
                    }}
                    className="mc-btn-emerald px-4 py-3 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <CloudUpload className="w-4 h-4" aria-hidden="true" />
                    <span>Uložiť na Google Disk</span>
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setError(null);
                      setStatusMessage(null);
                      setPendingConfirm('restore');
                    }}
                    className="mc-btn-diamond px-4 py-3 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <CloudDownload className="w-4 h-4" aria-hidden="true" />
                    <span>Načítať z Google Disku</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
