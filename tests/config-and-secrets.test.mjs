import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { parseSupabaseConfig } from '../src/config/env.js';
import { scanBuildDirectory } from '../scripts/check-build-secrets.mjs';

// Falošné kľúče sa skladajú až za behu, aby sa v repozitári nenachádzal ani testovací reťazec kľúča.
const fakeJwt = (role) =>
  [
    Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
    Buffer.from(JSON.stringify({ iss: 'supabase', role })).toString('base64url'),
    'c2lnbmF0dXJlLW5vdC1yZWFs',
  ].join('.');
const fakeSecretKey = ['sb', 'secret', 'AbCdEf0123456789xyz'].join('_');
const fakePublishableKey = ['sb', 'publishable', 'AbCdEf0123456789xyz'].join('_');
const fakeGoogleKey = `${'AI'}${'za'}${'S'.repeat(35)}`;

describe('kontrola konfigurácie Supabase', () => {
  const url = 'https://abcdefgh.supabase.co';

  test('prijme adresu projektu a verejný kľúč', () => {
    const config = parseSupabaseConfig({ VITE_SUPABASE_URL: `${url}/`, VITE_SUPABASE_PUBLISHABLE_KEY: fakePublishableKey });
    assert.equal(config.ok, true);
    assert.equal(config.url, url);
    assert.equal(config.publishableKey, fakePublishableKey);
  });

  test('prijme starší kľúč anon a lokálny vývojový server cez http', () => {
    const config = parseSupabaseConfig({ VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_PUBLISHABLE_KEY: fakeJwt('anon') });
    assert.equal(config.ok, true);
  });

  test('odmietne tajné kľúče a nezabezpečenú adresu', () => {
    for (const key of [fakeSecretKey, fakeJwt('service_role'), 'nahodny-text']) {
      const config = parseSupabaseConfig({ VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key });
      assert.equal(config.ok, false, key.slice(0, 12));
      assert.equal(config.publishableKey, '');
    }
    assert.equal(parseSupabaseConfig({ VITE_SUPABASE_URL: 'http://abcdefgh.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: fakePublishableKey }).ok, false);
    assert.equal(parseSupabaseConfig({ VITE_SUPABASE_URL: `${url}/rest/v1`, VITE_SUPABASE_PUBLISHABLE_KEY: fakePublishableKey }).ok, false);
  });

  test('chýbajúce hodnoty vrátia zrozumiteľné chyby', () => {
    const config = parseSupabaseConfig(undefined);
    assert.equal(config.ok, false);
    assert.equal(config.errors.length, 2);
    assert.match(config.errors[0], /VITE_SUPABASE_URL/);
    assert.match(config.errors[1], /VITE_SUPABASE_PUBLISHABLE_KEY/);
  });
});

describe('kontrola tajných údajov v builde', () => {
  let directory;

  before(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'educraft-secrets-'));
    await mkdir(path.join(directory, 'assets'));
  });

  after(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  test('čistý build s verejnými kľúčmi prejde', async () => {
    await writeFile(path.join(directory, 'index.html'), '<!doctype html><title>EduCraft</title>');
    await writeFile(path.join(directory, 'assets', 'app.js'), `const a="${fakePublishableKey}",b="${fakeJwt('anon')}";`);
    const result = await scanBuildDirectory(directory);
    assert.deepEqual(result.findings, []);
    assert.equal(result.scannedFiles, 2);
  });

  test('nájde tajné kľúče a súbor .env bez vypísania celého kľúča', async () => {
    await writeFile(path.join(directory, 'assets', 'leak.js'), `const s="${fakeSecretKey}",r="${fakeJwt('service_role')}",g="${fakeGoogleKey}";`);
    await writeFile(path.join(directory, '.env.local'), 'X=1');
    const { findings } = await scanBuildDirectory(directory);
    assert.deepEqual(
      findings.map((finding) => finding.problem).sort(),
      [
        'JWT kľúč s rolou service_role',
        'kľúč Google / Gemini API (AIza…)',
        'súbor s premennými prostredia (.env) nesmie byť súčasťou buildu',
        'tajný kľúč Supabase (sb_secret_…)',
      ].sort(),
    );
    for (const finding of findings) {
      assert.ok(!finding.sample || finding.sample.length <= 11, 'ukážka kľúča musí byť skrátená');
    }
  });
});
