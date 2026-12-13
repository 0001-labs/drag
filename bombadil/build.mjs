import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const drag = resolve(here, '..');
const pages = join(here, 'pages');

export function buildPages(out, { minify = false } = {}) {
  mkdirSync(out, { recursive: true });
  const typed = spawnSync(join(drag, 'node_modules/.bin/tsc'), ['--noEmit', '-p', join(here, 'tsconfig.json')], { encoding: 'utf8' });
  if (typed.status !== 0) throw new Error(typed.stdout || typed.stderr);
  const entries = readdirSync(pages).filter((file) => file.endsWith('.ts') && file !== 'common.ts').map((file) => join(pages, file));
  const built = spawnSync(join(drag, 'node_modules/.bin/esbuild'), [
    ...entries, '--bundle', '--format=esm', `--outdir=${out}`, '--loader:.woff2=file', '--loader:.woff=file', '--loader:.svg=file',
    `--tsconfig=${join(here, 'tsconfig.json')}`, '--log-level=warning', '--define:process.env.NODE_ENV="production"', ...(minify ? ['--minify'] : []),
  ], { encoding: 'utf8' });
  if (built.status !== 0) throw new Error(built.stderr || built.stdout);
  for (const file of readdirSync(pages).filter((name) => name.endsWith('.html'))) copyFileSync(join(pages, file), join(out, file));
}
