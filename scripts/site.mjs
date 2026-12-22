import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPages } from '../bombadil/build.mjs';

const site = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'docs-dist');
const index = join(site, 'sitemap-index.xml');

renameSync(join(site, 'sitemap-0.xml'), join(site, 'sitemap-1.xml'));
writeFileSync(index, readFileSync(index, 'utf8').replace('/sitemap-0.xml', '/sitemap-1.xml'));
buildPages(join(site, 'test'), { minify: true });
