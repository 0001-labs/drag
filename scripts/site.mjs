import { readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPurge, namesInPage, namesInScript, usedNames } from '@0001-labs/design-system-1/purge';
import { buildPages } from '../bombadil/build.mjs';

const site = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'docs-dist');
const index = join(site, 'sitemap-index.xml');

renameSync(join(site, 'sitemap-0.xml'), join(site, 'sitemap-1.xml'));
writeFileSync(index, readFileSync(index, 'utf8').replace('/sitemap-0.xml', '/sitemap-1.xml'));
buildPages(join(site, 'test'), { minify: true });

const read = file => readFileSync(join(site, file), 'utf8');
const files = readdirSync(site, { recursive: true });
const sheets = files.filter(file => file.endsWith('.css'));
const used = usedNames();
used.add(files.filter(file => /\.m?js$/.test(file)).map(file => namesInScript(read(file))));
used.add(files.filter(file => file.endsWith('.html')).map(file => namesInPage(read(file))));
const trim = createPurge(used, sheets.map(read));
for (const sheet of sheets) if (/^(?:assets\/page-|ds1\/site\.css$)/.test(sheet)) writeFileSync(join(site, sheet), trim(read(sheet)));
