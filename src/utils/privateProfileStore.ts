import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, initializeAuth, inMemoryPersistence, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDocFromServer, initializeFirestore, memoryLocalCache, runTransaction } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { decryptProfileText, encryptProfileText, PrivateProfileError } from './privateProfileCrypto';
import { parsePrivateProfile, type PrivateProfile } from './privateProfileData';

export { PrivateProfileError };

function initClient() {
  const emulate = import.meta.env.DEV && import.meta.env.VITE_PROFILE_EMULATORS === 'true';
  const config = emulate
    ? { apiKey: 'demo-key', projectId: 'demo-studovna', authDomain: 'localhost', appId: '1:123:web:demo' }
    : firebaseConfig;
  const app = initializeApp(config, 'studovna-private-profile-v1');
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  if (emulate) connectAuthEmulator(auth, 'http://127.0.0.1:9299', { disableWarnings: true });
  const db = initializeFirestore(app, { localCache: memoryLocalCache() });
  if (emulate) connectFirestoreEmulator(db, '127.0.0.1', 9280);
  return { auth, db };
}

let client: ReturnType<typeof initClient> | undefined;
let session: { uid: string } | null = null;
let revision = 0;
let authQueue = Promise.resolve();

function changeAuth(change: (revision: number) => Promise<void>): Promise<void> {
  const next = ++revision;
  session = null;
  const result = authQueue.then(() => change(next));
  authQueue = result.catch(() => {});
  return result;
}

function safeError(error: unknown): PrivateProfileError {
  if (error instanceof PrivateProfileError) return error;
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined;
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/invalid-email':
    case 'auth/missing-password':
    case 'auth/user-not-found':
    case 'auth/user-disabled':
    case 'auth/wrong-password':
      return new PrivateProfileError('authentication');
    case 'permission-denied':
    case 'unauthenticated':
    case 'auth/user-token-expired':
    case 'auth/invalid-user-token':
      return new PrivateProfileError('authorization');
    case 'already-exists':
      return new PrivateProfileError('exists');
    default:
      return new PrivateProfileError('unavailable');
  }
}

export function signInProfile(email: string, password: string): Promise<void> {
  return changeAuth(async generation => {
    try {
      client ??= initClient();
      const { auth } = client;
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      if (generation !== revision) throw new PrivateProfileError('authorization');
      session = { uid: user.uid };
    } catch (error) {
      // A rejected login must not leave a previous account active.
      if (client) await signOut(client.auth).catch(() => {});
      throw safeError(error);
    }
  });
}

export function signOutProfile(): Promise<void> {
  return changeAuth(async () => {
    try {
      if (client) await signOut(client.auth);
    } catch (error) {
      throw safeError(error);
    }
  });
}

function requireSession(expected = session) {
  if (!client || !expected || expected !== session || client.auth.currentUser?.uid !== expected.uid) {
    throw new PrivateProfileError('authorization');
  }
  return { owner: expected, db: client.db };
}

export async function loadPrivateProfile(passphrase: string): Promise<PrivateProfile | null> {
  try {
    const { owner, db } = requireSession();
    const snapshot = await getDocFromServer(doc(db, 'studovnaProfiles', owner.uid));
    requireSession(owner);
    if (!snapshot.exists()) return null;
    const text = await decryptProfileText(snapshot.data(), passphrase, owner.uid);
    requireSession(owner);
    try {
      return parsePrivateProfile(JSON.parse(text));
    } catch {
      throw new PrivateProfileError('corrupt');
    }
  } catch (error) {
    throw safeError(error);
  }
}

export async function createPrivateProfile(profile: PrivateProfile, passphrase: string): Promise<void> {
  try {
    const { owner, db } = requireSession();
    let text: string;
    try {
      text = JSON.stringify(parsePrivateProfile(profile));
    } catch {
      throw new PrivateProfileError('corrupt');
    }
    const envelope = await encryptProfileText(text, passphrase, owner.uid);
    const ref = doc(db, 'studovnaProfiles', owner.uid);
    await runTransaction(db, async transaction => {
      requireSession(owner);
      const record = await transaction.get(ref);
      requireSession(owner);
      if (record.exists()) throw new PrivateProfileError('exists');
      transaction.set(ref, envelope);
    });
    requireSession(owner);
  } catch (error) {
    throw safeError(error);
  }
}
