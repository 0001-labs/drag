import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPages } from '../bombadil/build.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'docs-dist');
if (!existsSync(join(site, 'index.html'))) throw new Error(`${site} is missing: it holds the assets the published docs load.`);

const play = spawnSync(join(root, 'node_modules/.bin/esbuild'), [
  join(root, 'docs/src/components/Play.client.ts'), '--bundle', '--format=esm', '--minify', '--jsx=automatic',
  `--outfile=${join(site, 'assets/play.js')}`, '--define:process.env.NODE_ENV="production"', '--log-level=warning',
], { encoding: 'utf8' });
if (play.status !== 0) throw new Error(play.stderr || play.stdout);

const entry = readFileSync(join(site, 'index.html'), 'utf8').match(/<script type="module" src="\/assets\/([^"]+\.js)"/)?.[1];
if (!entry) throw new Error('docs-dist/index.html names no module entry to load Play from.');
const entryPath = join(site, 'assets', entry);
const loader = readFileSync(entryPath, 'utf8');
if (!loader.includes('import"./play.js"')) writeFileSync(entryPath, `${loader.trimEnd()}import"./play.js";\n`);

rmSync(join(site, 'test'), { recursive: true, force: true });
buildPages(join(site, 'test'), { minify: true });
console.log(`Play: assets/play.js, loaded by assets/${entry}. Test pages: test/.`);
