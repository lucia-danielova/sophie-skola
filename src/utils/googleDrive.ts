import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { isPagesDemo } from './deployment';
import type { StudyPack, ThematicUnit, TutorMessage } from '../types/study';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'];
export const DRIVE_BACKUP_FILENAME = 'Studovna-zaloha.json';

function getDriveAuth() {
  if (isPagesDemo) throw new Error('V ukážke nie je Google Disk pripojený.');
  return getAuth(getApps().find(app => app.name === '[DEFAULT]') ?? initializeApp(firebaseConfig));
}

let isSigningIn = false;
// Keep OAuth access token strictly in memory (never in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export interface DriveBackupPayload {
  version: number;
  savedAtIso: string;
  studentName: string;
  packs: StudyPack[];
  units: ThematicUnit[];
  teacherMessages: TutorMessage[];
}

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
}

export function initGoogleAuth(
  onAuthChange: (state: { user: User | null; hasToken: boolean }) => void,
): () => void {
  return onAuthStateChanged(getDriveAuth(), (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthChange({ user, hasToken: true });
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthChange({ user, hasToken: false });
      }
    } else {
      cachedAccessToken = null;
      onAuthChange({ user: null, hasToken: false });
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const provider = new GoogleAuthProvider();
    for (const scope of DRIVE_SCOPES) provider.addScope(scope);
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(getDriveAuth(), provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Nepodarilo sa získať povolenie pre Google Disk. Skús prihlásenie znova.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export async function signOutGoogleDrive(): Promise<void> {
  await getDriveAuth().signOut();
  cachedAccessToken = null;
}

export async function findDriveBackupFile(accessToken: string): Promise<DriveFileMeta | null> {
  const query = encodeURIComponent(
    `name='${DRIVE_BACKUP_FILENAME}' and trashed=false`,
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&spaces=drive&fields=files(id,name,modifiedTime)&pageSize=5`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error('Prihlásenie vypršalo. Prihlás sa prosím znova cez Google účet.');
  }
  if (!response.ok) {
    throw new Error('Nepodarilo sa skontrolovať zálohu na Google Disku.');
  }

  const data = (await response.json()) as { files?: DriveFileMeta[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function saveBackupToGoogleDrive(
  accessToken: string,
  payload: DriveBackupPayload,
): Promise<DriveFileMeta> {
  const existing = await findDriveBackupFile(accessToken);
  const boundary = 'studovna_mc_boundary_2026';

  const metadata = existing
    ? { name: DRIVE_BACKUP_FILENAME, mimeType: 'application/json' }
    : {
        name: DRIVE_BACKUP_FILENAME,
        mimeType: 'application/json',
        description: 'Záloha aplikácie Študovňa — tematické celky, zošity, testy a rozhovory s učiteľom.',
      };

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(payload),
    `--${boundary}--`,
  ].join('\r\n');

  const endpoint = existing
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,name,modifiedTime`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime';

  const response = await fetch(endpoint, {
    method: existing ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error('Prihlásenie vypršalo. Prihlás sa prosím znova cez Google účet.');
  }
  if (!response.ok) {
    throw new Error('Nepodarilo sa uložiť zálohu na Google Disk. Skús to prosím znova.');
  }

  return (await response.json()) as DriveFileMeta;
}

export async function loadBackupFromGoogleDrive(
  accessToken: string,
): Promise<{ file: DriveFileMeta; payload: DriveBackupPayload } | null> {
  const existing = await findDriveBackupFile(accessToken);
  if (!existing) {
    return null;
  }

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(existing.id)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (response.status === 401) {
    cachedAccessToken = null;
    throw new Error('Prihlásenie vypršalo. Prihlás sa prosím znova cez Google účet.');
  }
  if (!response.ok) {
    throw new Error('Nepodarilo sa načítať zálohu z Google Disku.');
  }

  const parsed = (await response.json()) as Partial<DriveBackupPayload>;
  if (!parsed || !Array.isArray(parsed.units) || !Array.isArray(parsed.packs)) {
    throw new Error('Súbor na Google Disku má nečitateľný formát.');
  }

  return {
    file: existing,
    payload: {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : new Date().toISOString(),
      studentName: typeof parsed.studentName === 'string' ? parsed.studentName : 'Študent',
      packs: parsed.packs,
      units: parsed.units,
      teacherMessages: Array.isArray(parsed.teacherMessages) ? parsed.teacherMessages : [],
    },
  };
}
