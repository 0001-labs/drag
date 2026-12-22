import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const drag = resolve(here, '..');
const pages = join(here, 'pages');
const examples = join(drag, 'examples');
export const slugs = readdirSync(examples).filter((file) => file.endsWith('.css')).map((file) => file.slice(0, -4)).sort();

export function buildPages(out, { minify = false } = {}) {
  mkdirSync(out, { recursive: true });
  const typed = spawnSync(join(drag, 'node_modules/.bin/tsc'), ['--noEmit', '-p', join(here, 'tsconfig.json')], { encoding: 'utf8' });
  if (typed.status !== 0) throw new Error(typed.stdout || typed.stderr);
  const entries = readdirSync(pages).filter((file) => file.endsWith('.ts') && !['common.ts', 'examples.ts'].includes(file)).map((file) => join(pages, file));
  const all = join(drag, 'node_modules/.cache/drag-examples/examples.ts');
  mkdirSync(dirname(all), { recursive: true });
  writeFileSync(all, `import { show } from ${JSON.stringify(join(pages, 'examples.ts'))};\n${slugs.map((slug, index) => `import ${JSON.stringify(join(examples, `${slug}.css`))};\nimport * as example${index} from ${JSON.stringify(join(examples, `${slug}.ts`))};\n`).join('')}show({ ${slugs.map((slug, index) => `'${slug}': example${index}`).join(', ')} });\n`);
  const built = spawnSync(join(drag, 'node_modules/.bin/esbuild'), [
    ...entries, `examples=${all}`, '--bundle', '--format=esm', `--outdir=${out}`, '--loader:.woff2=file', '--loader:.woff=file', '--loader:.svg=file',
    `--tsconfig=${join(here, 'tsconfig.json')}`, '--log-level=warning', '--define:process.env.NODE_ENV="production"', ...(minify ? ['--minify'] : []),
  ], { encoding: 'utf8' });
  if (built.status !== 0) throw new Error(built.stderr || built.stdout);
  for (const file of readdirSync(pages).filter((name) => name.endsWith('.html'))) copyFileSync(join(pages, file), join(out, file));
}
