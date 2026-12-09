import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'vite';

const SERVICE_WORKER_FILE = 'sw.js';
const BUILD_ID_TOKEN = '__BUILD_ID__';
const PRECACHE_TOKEN = '/*__PRECACHE_ASSETS__*/';

async function listFiles(directory, root = directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listFiles(fullPath, root)));
    } else {
      files.push(path.relative(root, fullPath).split(path.sep).join('/'));
    }
  }
  return files;
}

// Po builde doplní do dist/sw.js zoznam súborov na offline uloženie a verziu cache
// odvodenú z obsahu buildu, takže každé nasadenie spoľahlivo nahradí starú cache.
function serviceWorkerManifest() {
  let outDir = '';

  return {
    name: 'educraft-service-worker-manifest',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const files = (await listFiles(outDir))
        .filter((file) => file !== SERVICE_WORKER_FILE && !file.endsWith('.map'))
        .sort();

      const hash = createHash('sha256');
      for (const file of files) {
        hash.update(file);
        hash.update(await readFile(path.join(outDir, file)));
      }
      const buildId = hash.digest('hex').slice(0, 12);

      const serviceWorkerPath = path.join(outDir, SERVICE_WORKER_FILE);
      const source = await readFile(serviceWorkerPath, 'utf8');
      if (!source.includes(BUILD_ID_TOKEN) || !source.includes(PRECACHE_TOKEN)) {
        throw new Error(`${SERVICE_WORKER_FILE} neobsahuje značky ${BUILD_ID_TOKEN} a ${PRECACHE_TOKEN}.`);
      }

      const precacheList = files.map((file) => JSON.stringify(`./${file}`)).join(', ');
      const output = source.replaceAll(BUILD_ID_TOKEN, buildId).replaceAll(PRECACHE_TOKEN, precacheList);
      if (output.includes(BUILD_ID_TOKEN) || output.includes(PRECACHE_TOKEN)) {
        throw new Error(`V ${SERVICE_WORKER_FILE} zostali nenahradené značky buildu.`);
      }
      await writeFile(serviceWorkerPath, output);
    },
  };
}

export default defineConfig({
  plugins: [serviceWorkerManifest()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
