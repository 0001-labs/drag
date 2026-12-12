import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const drag = resolve(here, '..');
const pages = join(here, 'pages');
const dist = join(drag, 'node_modules/.cache/drag-bombadil');
const spec = join(here, 'spec.mjs');
const bombadil = process.env.BOMBADIL ?? resolve(drag, '../../System/node_modules/.bin/bombadil');
const caches = process.platform === 'darwin' ? join(homedir(), 'Library/Caches/0001/bombadil') : join(tmpdir(), 'bombadil');
const STARTS = ['/list.html', '/list.html?prepared', '/board.html', '/board.html?cells=many', '/elements.html', '/tiles.html', '/grid.html', '/api.html', '/native.html'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.map': 'application/json' };
const DETAILS = { preview_is_on_top: 'buried', drag_leaves_no_trace: 'leftovers', live_regions_are_heard: 'silent', handles_are_named_and_described: 'unnamed', preview_matches_item: 'previewOff', no_sideways_page_scroll: 'sideways', no_unhandled_rejections: 'rejections' };

function build() {
  mkdirSync(dist, { recursive: true });
  const typed = spawnSync(join(drag, 'node_modules/.bin/tsc'), ['--noEmit', '-p', join(here, 'tsconfig.json')], { encoding: 'utf8' });
  if (typed.status !== 0) throw new Error(typed.stdout || typed.stderr);
  const entries = readdirSync(pages).filter((file) => file.endsWith('.ts') && file !== 'common.ts').map((file) => join(pages, file));
  const built = spawnSync(join(drag, 'node_modules/.bin/esbuild'), [
    ...entries, '--bundle', '--format=esm', `--outdir=${dist}`, '--loader:.woff2=file', '--loader:.woff=file', '--loader:.svg=file',
    `--tsconfig=${join(here, 'tsconfig.json')}`, '--log-level=warning', '--define:process.env.NODE_ENV="production"',
  ], { encoding: 'utf8' });
  if (built.status !== 0) throw new Error(built.stderr || built.stdout);
  for (const file of readdirSync(pages).filter((name) => name.endsWith('.html'))) copyFileSync(join(pages, file), join(dist, file));
}

function serve() {
  const server = createServer((request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(204).end(); return; }
    const path = normalize(decodeURIComponent((request.url ?? '/').replace(/[?#].*$/, '')));
    const file = join(dist, path);
    if (!file.startsWith(dist) || !existsSync(file) || !statSync(file).isFile()) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    done({ origin: `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`, close: () => server.close() });
  }));
}

function test(start, trace, limit, options) {
  const command = ['browser', 'test', start, spec, '--headless', '--time-limit', limit, '--output-path', trace, '--output-path-overwrite', ...options];
  return new Promise((done) => {
    const child = spawn(bombadil, command, { cwd: tmpdir(), env: { ...process.env, NO_COLOR: '1' } });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => done({ code, output }));
  });
}

export function findingsIn(output, page) {
  const found = new Map();
  for (const block of output.split(/^(?=\w+ was violated:)/m).slice(1)) {
    const property = block.match(/^(\w+) was violated/)[1];
    const lines = block.split(/\n\d+:\d+\.\d+ /)[0].split('\n');
    const details = lines.flatMap((line, index) => {
      const key = line.match(/^(\s*)(\w+):/);
      if (!key || key[2] !== (DETAILS[property] ?? 'problems')) return [];
      const end = lines.findIndex((next, at) => at > index && /\S/.test(next) && next.search(/\S/) <= key[1].length);
      const items = lines.slice(index + 1, end < 0 ? undefined : end).map((text) => text.trim().replace(/^- /, '').replace(/^"|"$/g, '').replace(/\\"/g, '"')).filter(Boolean);
      return items.length ? items : [line.trim()];
    });
    const relevant = DETAILS[property] ? details : details.filter((detail) => detail.startsWith(`${property}:`));
    for (const detail of relevant.length ? relevant : [lines.slice(1, 4).map((text) => text.trim()).filter(Boolean).join(' ')]) {
      found.set(`${property} ${detail.slice(0, 80)}`, { page, property, detail: detail.slice(0, 300) });
    }
  }
  return [...found.values()];
}

async function main() {
  const args = process.argv.slice(2);
  const value = (flag, fallback) => { const i = args.indexOf(flag); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
  const flags = ['--time-limit', '--parallel', '--width', '--height', '--appearance'];
  const limit = value('--time-limit', '1m');
  const [width, height] = [value('--width', '1440'), value('--height', '900')];
  const appearance = value('--appearance', '');
  const chosen = args.filter((arg, i) => !arg.startsWith('--') && !flags.includes(args[i - 1] ?? ''));
  const queue = STARTS.filter((start) => !chosen.length || chosen.some((part) => start.includes(part)));
  const day = new Date().toLocaleDateString('sv-SE');
  const traces = join(caches, day, `drag-${width}${appearance ? `-${appearance}` : ''}`);
  mkdirSync(traces, { recursive: true });
  if (!existsSync(bombadil)) throw new Error(`Bombadil is not at ${bombadil}. Set BOMBADIL to its binary.`);

  build();
  const site = await serve();
  const findings = [];
  const failed = [];
  const name = (start) => start.replace(/^\//, '').replace(/\.html/, '').replace(/[?=&]+/g, '-');
  await Promise.all(Array.from({ length: Math.min(Number(value('--parallel', '4')), queue.length) }, async () => {
    for (let start = queue.shift(); start; start = queue.shift()) {
      const query = appearance ? `${start.includes('?') ? '&' : '?'}appearance=${appearance}` : '';
      const trace = join(traces, `${name(start)}.trace`);
      const { code, output } = await test(site.origin + start + query, trace, limit, ['--width', width, '--height', height, '--allow-url', `${site.origin}/*`]);
      writeFileSync(join(traces, `${name(start)}.log`), output);
      const found = code === 2 ? findingsIn(output, start) : [];
      if (code !== 0 && code !== 2) failed.push(start);
      findings.push(...found);
      console.log(`${start}: ${code === 0 ? 'ok' : code === 2 ? `${found.length} finding(s)` : `runner error ${code}`}`);
      for (const finding of found) console.log(`  ${finding.property}: ${finding.detail}`);
    }
  }));
  site.close();
  writeFileSync(join(traces, 'findings.json'), JSON.stringify({ width, height, appearance, limit, findings, failed }, null, 2));
  console.log(`\n${findings.length} finding(s); ${failed.length} run(s) failed. ${join(traces, 'findings.json')}`);
  process.exit(findings.length || failed.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
