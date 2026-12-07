import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, doc, getDocFromServer, getFirestore, setDoc } from 'firebase/firestore';

// Fixed emulator project and loopback addresses: this test must never touch a live account.
const projectId = 'demo-studovna';
const apps = [];
function device() {
  const app = initializeApp({ apiKey: 'demo-key', projectId }, randomUUID());
  apps.push(app);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9299', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 9280);
  return { auth, db };
}
async function account(auth) {
  const { user } = await createUserWithEmailAndPassword(auth, `${randomUUID()}@example.test`, randomUUID());
  return user.uid;
}
const denied = (operation) => assert.rejects(operation, (e) => e.code === 'permission-denied');
try {
  const owner = device(), other = device(), guest = device();
  const uid = await account(owner.auth);
  const otherUid = await account(other.auth);
  const profile = (db, id = uid) => doc(db, 'studovnaProfiles', id);
  const membership = (db) => doc(db, 'studovnaProfileOwners', uid);
  await denied(getDocFromServer(profile(owner.db)));
  await denied(setDoc(membership(owner.db), { enabled: true }));
  const membershipUrl = `http://127.0.0.1:9280/v1/projects/${projectId}/databases/(default)/documents/studovnaProfileOwners/${uid}`;
  const response = await fetch(membershipUrl, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { enabled: { booleanValue: true } } }) });
  assert.equal(response.ok, true);
  const envelope = { version: 1, iterations: 600000, salt: Buffer.alloc(16, 1).toString('base64'), iv: Buffer.alloc(12, 2).toString('base64'), ciphertext: Buffer.alloc(40, 3).toString('base64') };
  await denied(setDoc(profile(owner.db), { ...envelope, student: 'Synthetic example' }));
  await setDoc(profile(owner.db), envelope);
  assert.deepEqual((await getDocFromServer(profile(owner.db))).data(), envelope);
  await denied(setDoc(profile(owner.db), envelope));
  await denied(getDocFromServer(profile(guest.db)));
  await denied(getDocFromServer(profile(other.db)));
  await denied(setDoc(profile(other.db, otherUid), envelope));
  const revoke = await fetch(membershipUrl, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: { enabled: { booleanValue: false } } }) });
  assert.equal(revoke.ok, true);
  await denied(getDocFromServer(profile(owner.db)));
  console.log('Local emulator: the approved owner can create and read one envelope; guest and other account cannot access it.');
} finally {
  await Promise.all(apps.map(deleteApp));
}
