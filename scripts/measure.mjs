import { Buffer } from 'node:buffer';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { clearTimeout, setTimeout } from 'node:timers';
import { fileURLToPath, URL } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const usage = 'Usage: vp run measure [--before <commit>] [--pairs 10] [--rounds 8] [--only board,rich]';
const args = process.argv.slice(2);
const value = (flag, fallback) => { const at = args.indexOf(flag); return at >= 0 && args[at + 1] ? args[at + 1] : fallback; };
if (args.includes('--help')) { console.log(usage); process.exit(0); }
const before = value('--before', 'HEAD');
const pairs = Number(value('--pairs', '10'));
const rounds = Number(value('--rounds', '8'));
const scenarios = value('--only', 'board,prepared,list,rich,tiles,native,elements').split(',');

const drag = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cache = join(drag, 'node_modules/.cache/drag-measure');
const chrome = process.env.CHROME ?? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((path) => existsSync(path));
if (!chrome) throw new Error('No Chrome found. Set CHROME to its binary.');

function must(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, { cwd: drag, encoding: 'utf8', maxBuffer: 1 << 28, ...options });
  if (result.status !== 0) throw new Error(`${command} ${commandArgs.join(' ')} failed:\n${result.stderr}`);
  return result.stdout;
}

const esbuild = (...options) => must(join(drag, 'node_modules/.bin/esbuild'), ['--bundle', '--minify', '--format=esm', '--target=es2022', '--log-level=warning', ...options]);

const pageStyle = `
:root{${Array.from({ length: 200 }, (_, index) => `--token-${index}:${index}px`).join(';')}}
body{margin:0;font:13px/16px system-ui}ul{list-style:none;margin:0;padding:0}p{margin:0}
.scroller{height:700px;overflow:auto}.board{display:flex;gap:12px}.column{flex:none;width:180px}
.list{display:flex;flex-direction:column;gap:4px;padding:4px 4px calc(4px + var(--drag-reserve,0px))}
.card{padding:4px;border:1px solid #ddd;border-radius:4px;background:#fff}.line{display:flex;gap:4px;align-items:center}
.dot{width:6px;height:6px;border-radius:3px;background:#888}.word::before{content:"-"}
.tiles{display:grid;grid-template-columns:repeat(10,80px);gap:4px}.tile{height:60px;background:#eee}
drag-item{display:block}`;
const page = `<!doctype html><meta charset="utf-8"><title>Measure</title><link rel="icon" href="data:,"><style>${pageStyle}</style><main></main><script>began=performance.now()</script><script type="module" src="page.js"></script>`;

function prepare(name, source) {
  const root = join(cache, name);
  rmSync(root, { recursive: true, force: true });
  mkdirSync(join(root, 'scripts'), { recursive: true });
  source(root);
  copyFileSync(join(drag, 'scripts/measure-page.ts'), join(root, 'scripts/page.ts'));
  esbuild(join(root, 'scripts/page.ts'), `--outfile=${join(root, 'page.js')}`);
  const sizes = {};
  for (const file of readdirSync(join(root, 'src'))) {
    if (['types.ts', 'platform.ts', 'util.ts', 'index.ts'].includes(file)) continue;
    const text = esbuild(join(root, 'src', file));
    sizes[file.replace('.ts', '')] = { minified: Buffer.byteLength(text), gzip: gzipSync(text).length, brotli: brotliCompressSync(text).length };
  }
  return sizes;
}

const sizes = {
  before: prepare('before', (root) => must('tar', ['-x', '-C', root], { input: spawnSync('git', ['archive', before, 'src'], { cwd: drag, maxBuffer: 1 << 28 }).stdout, encoding: null })),
  after: prepare('after', (root) => cpSync(join(drag, 'src'), join(root, 'src'), { recursive: true })),
};

const queue = Array.from({ length: pairs }, (_, pair) => scenarios.flatMap((scenario) => (pair % 2 ? ['after', 'before'] : ['before', 'after']).map((build) => ({ build, scenario })))).flat();
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };
const results = { before: {}, after: {} };
const address = (next) => next ? `/${next.build}/index.html?build=${next.build}&scenario=${next.scenario}&rounds=${rounds}` : null;

const median = (list) => { const sorted = [...list].sort((a, b) => a - b), half = sorted.length >> 1; return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2; };
const finished = Promise.withResolvers();
const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const headers = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cache-control': 'no-store' };
  if (request.method === 'POST') {
    let body = '';
    for await (const chunk of request) body += chunk;
    const { build, scenario, readings, failure } = JSON.parse(body);
    if (failure) finished.reject(new Error(`The ${build} ${scenario} page failed:\n${failure}`));
    for (const [name, list] of Object.entries(readings)) (results[build][name] ??= []).push(median(list));
    const url = address(queue.shift());
    response.writeHead(200, { ...headers, 'content-type': 'application/json' }).end(JSON.stringify({ url }));
    if (!url) finished.resolve();
    return;
  }
  const [, build, file] = path.split('/');
  if (!(build in results) || !['index.html', 'page.js'].includes(file)) { response.writeHead(404, headers).end(); return; }
  response.writeHead(200, { ...headers, 'content-type': types[extname(file)] }).end(file === 'index.html' ? page : readFileSync(join(cache, build, file)));
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));

const profile = mkdtempSync(join(tmpdir(), 'drag-measure-'));
const browser = spawn(chrome, ['--headless', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-networking', '--window-size=1440,900', `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}${address(queue.shift())}`], { stdio: 'ignore' });
const limit = setTimeout(() => finished.reject(new Error('The pages took more than 9 minutes.')), 540_000);
browser.on('exit', () => finished.reject(new Error('Chrome closed before the pages were done.')));
try {
  await finished.promise;
} finally {
  clearTimeout(limit);
  browser.removeAllListeners('exit');
  const closed = new Promise((done) => browser.on('exit', done));
  browser.kill();
  await closed;
  server.close();
  rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
}

const change = (from, to) => `${to <= from ? '' : '+'}${Math.round((to / from - 1) * 100)}%`;
console.log(`Before is ${must('git', ['rev-parse', '--short', before]).trim()}, after is the working tree. Median ms over ${pairs} pairs of page loads.`);
console.log('A step is faster or slower when at least nine in ten pairs agree. Anything else is noise.\n');
console.table(Object.fromEntries(Object.entries(results.before).map(([name, from]) => {
  const to = results.after[name], faster = from.filter((each, pair) => to[pair] < each).length / from.length, slower = from.filter((each, pair) => to[pair] > each).length / from.length;
  return [name, { before: median(from).toFixed(2), after: median(to).toFixed(2), change: change(median(from), median(to)), reads: faster >= 0.9 ? 'faster' : slower >= 0.9 ? 'slower' : 'same' }];
})));
console.table(Object.fromEntries(Object.entries(sizes.before).flatMap(([name, from]) => Object.entries(from).map(([kind, bytes]) => [`${name} ${kind} bytes`, { before: bytes, after: sizes.after[name][kind], change: change(bytes, sizes.after[name][kind]) }]))));
