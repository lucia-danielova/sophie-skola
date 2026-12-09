// Skontroluje hotový build (predvolene priečinok dist/), či doň neunikol tajný kľúč.
// Verejný kľúč sb_publishable_… a starší kľúč anon sú v poriadku – tie sú určené pre prehliadač.
// Spustenie: npm run check:secrets   (alebo node scripts/check-build-secrets.mjs <priečinok>)
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const TEXT_EXTENSIONS = new Set(['.html', '.js', '.mjs', '.cjs', '.css', '.json', '.webmanifest', '.svg', '.txt', '.map', '.xml']);

const SECRET_PATTERNS = [
  { problem: 'tajný kľúč Supabase (sb_secret_…)', regex: /sb_secret_[A-Za-z0-9_-]{8,}/g },
  { problem: 'kľúč Google / Gemini API (AIza…)', regex: /AIza[0-9A-Za-z_-]{35}/g },
  { problem: 'súkromný kľúč vo formáte PEM', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

const JWT_PATTERN = /eyJ[A-Za-z0-9_-]{5,}\.eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{10,}/g;
const PRIVILEGED_JWT_ROLES = new Set(['service_role', 'supabase_admin', 'postgres']);

async function listFiles(directory, root = directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath, root)));
    } else {
      files.push(path.relative(root, fullPath).split(path.sep).join('/'));
    }
  }
  return files;
}

function mask(value) {
  return `${value.slice(0, 10)}…`;
}

function jwtRole(token) {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

export async function scanBuildDirectory(directory) {
  const files = await listFiles(directory);
  const findings = [];

  for (const file of files) {
    if (/(^|\/)\.env(\.|$)/.test(file)) {
      findings.push({ file, problem: 'súbor s premennými prostredia (.env) nesmie byť súčasťou buildu' });
      continue;
    }
    if (!TEXT_EXTENSIONS.has(path.extname(file).toLowerCase())) continue;

    const content = await readFile(path.join(directory, file), 'utf8');
    for (const { problem, regex } of SECRET_PATTERNS) {
      for (const match of content.matchAll(regex)) {
        findings.push({ file, problem, sample: mask(match[0]) });
      }
    }
    for (const match of content.matchAll(JWT_PATTERN)) {
      const role = jwtRole(match[0]);
      if (role && PRIVILEGED_JWT_ROLES.has(role)) {
        findings.push({ file, problem: `JWT kľúč s rolou ${role}`, sample: mask(match[0]) });
      }
    }
  }

  return { scannedFiles: files.length, findings };
}

async function main() {
  const directory = path.resolve(process.argv[2] ?? 'dist');
  try {
    const info = await stat(directory);
    if (!info.isDirectory()) throw new Error('nie je priečinok');
  } catch {
    console.error(`Priečinok ${directory} neexistuje. Najprv spusti npm run build.`);
    process.exitCode = 1;
    return;
  }

  const { scannedFiles, findings } = await scanBuildDirectory(directory);
  if (findings.length > 0) {
    console.error('NEBEZPEČENSTVO: v builde sa našli tajné údaje. Build sa nesmie zverejniť.');
    for (const finding of findings) {
      console.error(`- ${finding.file}: ${finding.problem}${finding.sample ? ` (${finding.sample})` : ''}`);
    }
    console.error('Odstráň kľúč z premenných VITE_*, vymeň ho v Supabase / Google AI Studio a build zopakuj.');
    process.exitCode = 1;
    return;
  }

  console.log(`Kontrola tajných údajov: prehľadaných súborov ${scannedFiles}, žiadny tajný kľúč sa nenašiel.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    await main();
  } catch (error) {
    console.error('Kontrola tajných údajov zlyhala:', error);
    process.exitCode = 1;
  }
}
