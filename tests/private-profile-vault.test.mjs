import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { describe, test } from 'node:test';
import {
  decryptPrivateProfile,
  encryptPrivateProfile,
  MAX_PRIVATE_PROFILE_BYTES,
  MIN_PRIVATE_PROFILE_PASSWORD_LENGTH,
  PRIVATE_PROFILE_KDF_ITERATIONS,
  PrivateProfileError,
} from '../src/lib/privateProfileVault.js';

if (!globalThis.crypto) {
  globalThis.crypto = webcrypto;
}

const STUDENT_ID = '00000000-0000-4000-8000-00000000000b';
const PASSPHRASE = 'synthetic-profile-passphrase';
const SAMPLE_PROFILE = {
  name: 'Synthetic Student',
  subjects: [{ name: 'Mathematics', grades: [1, 2] }],
};

describe('šifrovaný súkromný profil', () => {
  test('zašifruje a znovu odomkne len v správnom účte a heslom', async () => {
    const envelope = await encryptPrivateProfile(SAMPLE_PROFILE, PASSPHRASE, STUDENT_ID);

    assert.equal(envelope.version, 1);
    assert.equal(envelope.kdf_iterations, PRIVATE_PROFILE_KDF_ITERATIONS);
    assert.notEqual(envelope.ciphertext.includes('Synthetic Student'), true);
    assert.deepEqual(await decryptPrivateProfile(envelope, PASSPHRASE, STUDENT_ID), SAMPLE_PROFILE);
  });

  test('nesprávne heslo alebo identita neodomkne údaje', async () => {
    const envelope = await encryptPrivateProfile(SAMPLE_PROFILE, PASSPHRASE, STUDENT_ID);

    await assert.rejects(
      decryptPrivateProfile(envelope, 'different-profile-passphrase', STUDENT_ID),
      (error) => error instanceof PrivateProfileError && error.code === 'unlock-failed',
    );
    await assert.rejects(
      decryptPrivateProfile(envelope, PASSPHRASE, '00000000-0000-4000-8000-00000000000c'),
      (error) => error instanceof PrivateProfileError && error.code === 'invalid-envelope',
    );
  });

  test('odmietne poškodený šifrovací obal a nedostatočné heslo', async () => {
    const envelope = await encryptPrivateProfile(SAMPLE_PROFILE, PASSPHRASE, STUDENT_ID);

    await assert.rejects(
      decryptPrivateProfile({ ...envelope, ciphertext: `${envelope.ciphertext.slice(0, -1)}A` }, PASSPHRASE, STUDENT_ID),
      PrivateProfileError,
    );
    await assert.rejects(
      encryptPrivateProfile(SAMPLE_PROFILE, 'short', STUDENT_ID),
      (error) => error instanceof PrivateProfileError && error.code === 'weak-passphrase',
    );
    assert.equal(MIN_PRIVATE_PROFILE_PASSWORD_LENGTH, 12);
  });

  test('pred šifrovaním odmietne príliš veľký profil', async () => {
    const oversizedProfile = { value: 'x'.repeat(MAX_PRIVATE_PROFILE_BYTES) };

    await assert.rejects(
      encryptPrivateProfile(oversizedProfile, PASSPHRASE, STUDENT_ID),
      (error) => error instanceof PrivateProfileError && error.code === 'profile-too-large',
    );
  });
});
