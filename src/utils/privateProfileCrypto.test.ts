import assert from 'node:assert/strict';
import test from 'node:test';
import { decryptProfileText, encryptProfileText } from './privateProfileCrypto';

const text = 'Synthetic test profile: učebňa 🌱';
const passphrase = 'fixture vault phrase';
const uid = 'fixture-uid';

test('round-trips UTF-8 with fresh salt and IV for each envelope', async () => {
  const first = await encryptProfileText(text, passphrase, uid);
  const second = await encryptProfileText(text, passphrase, uid);
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.iv, second.iv);
  assert.equal(await decryptProfileText(first, passphrase, uid), text);
});

test('rejects the wrong phrase, another UID, or a tampered ciphertext', async () => {
  const envelope = await encryptProfileText(text, passphrase, uid);
  await assert.rejects(decryptProfileText(envelope, 'wrong fixture phrase', uid), { code: 'unlock' });
  await assert.rejects(decryptProfileText(envelope, passphrase, 'different-uid'), { code: 'unlock' });
  const bytes = Buffer.from(envelope.ciphertext, 'base64');
  bytes[0] ^= 1;
  await assert.rejects(decryptProfileText({ ...envelope, ciphertext: bytes.toString('base64') }, passphrase, uid), { code: 'unlock' });
});

test('rejects unexpected KDF cost, malformed encoding and oversized UTF-8 data', async () => {
  const envelope = await encryptProfileText(text, passphrase, uid);
  await assert.rejects(decryptProfileText({ ...envelope, iterations: 2_000_000_000 }, passphrase, uid), { code: 'corrupt' });
  await assert.rejects(decryptProfileText({ ...envelope, salt: '?'.repeat(24) }, passphrase, uid), { code: 'corrupt' });
  await assert.rejects(decryptProfileText({ ...envelope, ciphertext: 'A'.repeat(700_000) }, passphrase, uid), { code: 'oversize' });
  await assert.rejects(encryptProfileText('🌱'.repeat(140_000), passphrase, uid), { code: 'oversize' });
});
