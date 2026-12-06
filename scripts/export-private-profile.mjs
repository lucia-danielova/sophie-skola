import { execFileSync, spawnSync } from 'node:child_process';
import { realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseSync } from 'vite';
import { parsePrivateProfile } from '../src/utils/privateProfileData.ts';

// Read only the old data literals. Never import or execute code from a historical revision.
function literal(node) {
  if (node?.type === 'TSAsExpression') return literal(node.expression);
  if (node?.type === 'Literal' && ['string', 'number', 'boolean'].includes(typeof node.value)) return node.value;
  if (node?.type === 'ArrayExpression') return node.elements.map(literal);
  if (node?.type === 'ObjectExpression') return Object.fromEntries(node.properties.map((p) => {
    if (p.type !== 'Property' || p.kind !== 'init' || p.computed || p.method || p.key.type !== 'Identifier') {
      throw new Error('Nepodporovaný zápis údajov.');
    }
    return [p.key.name, literal(p.value)];
  }));
  throw new Error('Profil musí obsahovať iba údaje, nie vykonateľný kód.');
}

export function convertProfile(source) {
  const ast = parseSync('profile.ts', source);
  if (ast.errors.length) throw new Error('Neplatný zdrojový súbor.');
  const wanted = new Set(['STUDENT_PROFILE', 'PERIOD_TIMES', 'SOPHIA_SUBJECTS', 'SOPHIA_TIMETABLE', 'SOPHIA_EDUPAGE_MAT_UNITS']);
  const values = new Map();
  for (const decl of ast.program.body) {
    if (decl.type !== 'ExportNamedDeclaration' || decl.declaration?.type !== 'VariableDeclaration') continue;
    for (const { id, init } of decl.declaration.declarations) {
      if (id.type === 'Identifier' && wanted.has(id.name)) values.set(id.name, literal(init));
    }
  }
  if (values.size !== wanted.size) throw new Error('V zdrojovom súbore chýba časť profilu.');
  return parsePrivateProfile({
    version: 1, student: values.get('STUDENT_PROFILE'), periods: values.get('PERIOD_TIMES'),
    subjects: Object.values(values.get('SOPHIA_SUBJECTS')), timetable: values.get('SOPHIA_TIMETABLE'),
    units: values.get('SOPHIA_EDUPAGE_MAT_UNITS'),
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , blob, directory] = process.argv;
  if (!/^[a-f0-9]{40}$/.test(blob ?? '') || !directory || process.argv.length !== 4) {
    throw new Error('Použitie: bun run profile:export <ID dátového objektu Git> <existujúci súkromný priečinok mimo Gitu>');
  }
  const target = realpathSync(directory);
  if (spawnSync('git', ['-C', target, 'rev-parse', '--git-dir'], { stdio: 'ignore' }).status === 0) {
    throw new Error('Profil nepatrí do repozitára. Zvoľ súkromný priečinok mimo Gitu.');
  }
  const source = execFileSync('git', ['cat-file', 'blob', blob], { encoding: 'utf8', maxBuffer: 512 * 1024 });
  const data = JSON.stringify(convertProfile(source));
  writeFileSync(join(target, 'studovna-private-profile.json'), data, { flag: 'wx', mode: 0o600 });
  console.log('Súbor studovna-private-profile.json je pripravený na súkromný import. Nie je zašifrovaný; chráň ho a neposielaj ho cez chat.');
}
