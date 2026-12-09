export const PRIVATE_PROFILE_VERSION = 1;
export const PRIVATE_PROFILE_KDF_ITERATIONS = 600_000;
export const MAX_PRIVATE_PROFILE_BYTES = 2 * 1024 * 1024;
export const MIN_PRIVATE_PROFILE_PASSWORD_LENGTH = 12;

const encoder = new TextEncoder();
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

export class PrivateProfileError extends Error {
  constructor(code) {
    super(code);
    this.name = 'PrivateProfileError';
    this.code = code;
  }
}

function assertPassphrase(passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < MIN_PRIVATE_PROFILE_PASSWORD_LENGTH) {
    throw new PrivateProfileError('weak-passphrase');
  }
  if (passphrase.length > 256) {
    throw new PrivateProfileError('long-passphrase');
  }
}

function encodeBase64Url(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(value, expectedLength) {
  if (typeof value !== 'string' || !BASE64URL_PATTERN.test(value)) {
    throw new PrivateProfileError('invalid-envelope');
  }
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(value.length + ((4 - (value.length % 4)) % 4), '=');
  let binary;
  try {
    binary = atob(padded);
  } catch {
    throw new PrivateProfileError('invalid-envelope');
  }
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  if (expectedLength !== undefined && bytes.length !== expectedLength) {
    throw new PrivateProfileError('invalid-envelope');
  }
  return bytes;
}

function validateEnvelope(envelope) {
  if (
    !envelope ||
    envelope.version !== PRIVATE_PROFILE_VERSION ||
    envelope.kdf_iterations !== PRIVATE_PROFILE_KDF_ITERATIONS ||
    typeof envelope.student_id !== 'string' ||
    typeof envelope.ciphertext !== 'string' ||
    envelope.ciphertext.length > 5_600_000
  ) {
    throw new PrivateProfileError('invalid-envelope');
  }
  decodeBase64Url(envelope.salt, 16);
  decodeBase64Url(envelope.iv, 12);
  const ciphertext = decodeBase64Url(envelope.ciphertext);
  if (ciphertext.length < 18 || ciphertext.length > MAX_PRIVATE_PROFILE_BYTES + 16) {
    throw new PrivateProfileError('invalid-envelope');
  }
  return { salt: decodeBase64Url(envelope.salt, 16), iv: decodeBase64Url(envelope.iv, 12), ciphertext };
}

async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PRIVATE_PROFILE_KDF_ITERATIONS },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

function additionalData(studentId) {
  return encoder.encode(`educraft-private-profile:v${PRIVATE_PROFILE_VERSION}:${studentId}`);
}

export async function encryptPrivateProfile(profile, passphrase, studentId) {
  assertPassphrase(passphrase);
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new PrivateProfileError('crypto-unavailable');
  }
  if (!studentId || profile === null || typeof profile !== 'object') {
    throw new PrivateProfileError('invalid-profile');
  }

  const plaintext = encoder.encode(JSON.stringify(profile));
  if (plaintext.length > MAX_PRIVATE_PROFILE_BYTES) {
    throw new PrivateProfileError('profile-too-large');
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: additionalData(studentId), tagLength: 128 }, key, plaintext),
  );

  return {
    student_id: studentId,
    version: PRIVATE_PROFILE_VERSION,
    kdf_iterations: PRIVATE_PROFILE_KDF_ITERATIONS,
    salt: encodeBase64Url(salt),
    iv: encodeBase64Url(iv),
    ciphertext: encodeBase64Url(ciphertext),
  };
}

export async function decryptPrivateProfile(envelope, passphrase, expectedStudentId) {
  assertPassphrase(passphrase);
  if (!globalThis.crypto?.subtle) {
    throw new PrivateProfileError('crypto-unavailable');
  }
  if (envelope?.student_id !== expectedStudentId) {
    throw new PrivateProfileError('invalid-envelope');
  }

  const { salt, iv, ciphertext } = validateEnvelope(envelope);
  const key = await deriveKey(passphrase, salt);
  let plaintext;
  try {
    plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: additionalData(expectedStudentId), tagLength: 128 },
      key,
      ciphertext,
    );
  } catch {
    throw new PrivateProfileError('unlock-failed');
  }

  try {
    const profile = JSON.parse(new TextDecoder().decode(plaintext));
    if (profile === null || typeof profile !== 'object') {
      throw new Error('Invalid profile');
    }
    return profile;
  } catch {
    throw new PrivateProfileError('invalid-profile');
  }
}
