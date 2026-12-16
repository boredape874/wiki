import { spawn } from 'node:child_process';
import { mkdtemp, rename, rm, stat } from 'node:fs/promises';
import { availableParallelism, totalmem } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = join(root, 'node_modules/@docusaurus/core/bin/docusaurus.mjs');
const args = process.argv.slice(2);
const cores = availableParallelism();

function run(argv, extra = {}) {
  return new Promise((ok, fail) => {
    const proc = spawn(process.execPath, [cli, 'build', ...argv], {
      cwd: root, stdio: 'inherit', env: { ...process.env, ...extra },
    });
    proc.on('error', fail);
    proc.on('close', (code, signal) => code === 0 ? ok() : fail(new Error('Docusaurus ' + argv.join(' ') + ' exited: ' + (signal ?? code))));
  });
}

async function parallel() {
  // The default locale clears its output directory. Stage English outside it.
  const stage = await mkdtemp(join(root, '.wiki-stage-'));
  const jobs = ['ko', 'en'].map(locale => run(
    ['--locale', locale, '--out-dir', locale === 'ko' ? 'build' : stage],
    {
      WIKI_LOCALIZED_BUILD: '1',
      DOCUSAURUS_GENERATED_FILES_DIR_NAME: '.docusaurus-' + locale,
      DOCUSAURUS_SSG_WORKER_THREAD_COUNT: process.env.DOCUSAURUS_SSG_WORKER_THREAD_COUNT ?? String(Math.min(3, Math.max(1, Math.floor(cores / 4)))),
      RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS ?? String(Math.max(1, Math.floor(cores / 2))),
    }
  ));
  try {
    const results = await Promise.allSettled(jobs);
    for (const r of results) if (r.status === 'rejected') throw r.reason;
    for (const dir of [resolve(root, 'build'), join(stage, 'en')]) {
      for (const f of ['index.html', 'search-index.json']) {
        if (!(await stat(join(dir, f))).size) throw new Error('Empty output: ' + join(dir, f));
      }
    }
    await rename(join(stage, 'en'), resolve(root, 'build/en'));
  } finally {
    await rm(stage, { recursive: true, force: true, maxRetries: 3 });
  }
}

const enabled = process.env.WIKI_PARALLEL ?? (cores >= 4 && totalmem() >= 8 * 2 ** 30 ? '1' : '0');
if (!args.length && enabled === '1') await parallel();
else await run(args);
