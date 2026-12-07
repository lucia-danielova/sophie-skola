const messages = {
  authentication: 'Prihlásenie sa nepodarilo. Skontrolujte prihlasovacie údaje.',
  authorization: 'Na prístup k tomuto súkromnému profilu nemáte oprávnenie.',
  unavailable: 'Služba súkromného profilu nie je dostupná. Skúste to znova online.',
  crypto: 'V tomto prehliadači nie je dostupné bezpečné šifrovanie.',
  passphrase: 'Zadajte samostatnú prístupovú frázu k trezoru.',
  unlock: 'Profil sa nepodarilo odomknúť. Fráza je nesprávna alebo je záznam poškodený.',
  corrupt: 'Súkromný profil má poškodený alebo nepodporovaný formát.',
  oversize: 'Súkromný profil prekračuje povolenú veľkosť.',
  exists: 'Súkromný profil už existuje. Import ho neprepísal.',
} as const;

export class PrivateProfileError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
    this.name = 'PrivateProfileError';
  }
}

// Version 1 fixes both algorithms and the work factor; never run a KDF with untrusted parameters.
const ITERATIONS = 600_000;
const MAX_PLAINTEXT_BYTES = 512 * 1024;
const MAX_CIPHERTEXT_CHARS = 4 * Math.ceil((MAX_PLAINTEXT_BYTES + 16) / 3);
const encoder = new TextEncoder();

interface Envelope {
  version: 1;
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

function webCrypto(): Crypto {
  if (!globalThis.crypto?.subtle) throw new PrivateProfileError('crypto');
  return globalThis.crypto;
}

function encode64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

function decode64(value: string): Uint8Array<ArrayBuffer> {
  try {
    const decoded = atob(value);
    if (btoa(decoded) !== value) throw new PrivateProfileError('corrupt');
    return Uint8Array.from(decoded, char => char.charCodeAt(0));
  } catch {
    throw new PrivateProfileError('corrupt');
  }
}

function readEnvelope(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new PrivateProfileError('corrupt');
  const data = raw as Record<string, unknown>;
  const keys = ['version', 'iterations', 'salt', 'iv', 'ciphertext'];
  if (Object.keys(data).length !== keys.length || !keys.every(key => Object.hasOwn(data, key))
    || data.version !== 1 || data.iterations !== ITERATIONS
    || typeof data.salt !== 'string' || data.salt.length !== 24
    || typeof data.iv !== 'string' || data.iv.length !== 16
    || typeof data.ciphertext !== 'string') throw new PrivateProfileError('corrupt');
  if (data.ciphertext.length > MAX_CIPHERTEXT_CHARS) throw new PrivateProfileError('oversize');
  const salt = decode64(data.salt);
  const iv = decode64(data.iv);
  const ciphertext = decode64(data.ciphertext);
  if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 17) throw new PrivateProfileError('corrupt');
  return { salt, iv, ciphertext };
}

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  if (!passphrase.trim()) throw new PrivateProfileError('passphrase');
  const { subtle } = webCrypto();
  try {
    const secret = await subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    return await subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
      secret, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
    );
  } catch {
    throw new PrivateProfileError('crypto');
  }
}

function aesParams(uid: string, iv: Uint8Array<ArrayBuffer>): AesGcmParams {
  return { name: 'AES-GCM', tagLength: 128, iv, additionalData: encoder.encode(`studovnaProfiles/v1/${uid}`) };
}

export async function encryptProfileText(text: string, passphrase: string, uid: string): Promise<Envelope> {
  if (text.length > MAX_PLAINTEXT_BYTES) throw new PrivateProfileError('oversize');
  const plaintext = encoder.encode(text);
  if (!plaintext.length) throw new PrivateProfileError('corrupt');
  if (plaintext.length > MAX_PLAINTEXT_BYTES) throw new PrivateProfileError('oversize');
  const crypto = webCrypto();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  try {
    const encrypted = await crypto.subtle.encrypt(aesParams(uid, iv), key, plaintext);
    return { version: 1, iterations: ITERATIONS, salt: encode64(salt), iv: encode64(iv), ciphertext: encode64(new Uint8Array(encrypted)) };
  } catch {
    throw new PrivateProfileError('crypto');
  }
}

export async function decryptProfileText(raw: unknown, passphrase: string, uid: string): Promise<string> {
  const { salt, iv, ciphertext } = readEnvelope(raw);
  const key = await deriveKey(passphrase, salt);
  let plaintext: ArrayBuffer;
  try {
    plaintext = await webCrypto().subtle.decrypt(aesParams(uid, iv), key, ciphertext);
  } catch {
    // GCM deliberately cannot distinguish an incorrect secret from altered ciphertext.
    throw new PrivateProfileError('unlock');
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(plaintext);
  } catch {
    throw new PrivateProfileError('corrupt');
  }
}
