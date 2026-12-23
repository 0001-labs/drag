import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineSite } from '@0001-labs/design-system-1/docs-kit';
import type { Plugin } from 'vite';
import { examples, helpers } from '../examples/index';

const examplesFolder = resolve(dirname(fileURLToPath(import.meta.url)), '../examples');
const fence = '```';

const sourceOf = (name: string): string => readFileSync(resolve(examplesFolder, `${name}.ts`), 'utf8')
  .replace(/'(?:\.\.\/)+src\/(\w+)'/g, (_, entry: string) => `'@0001-labs/drag${entry === 'types' ? '' : `/${entry}`}'`)
  .trim();

const codes = [...examples.map(({ slug }) => slug), ...helpers.map((name) => `kit/${name}`)];

const clientScripts: Plugin = {
  name: 'drag:client-scripts',
  transform: (code, id) => /\/docs\/src\/.*\.client\.ts$/.test(id) ? { code, map: null, moduleSideEffects: true } : undefined,
};

const exampleCode: Plugin = {
  name: 'drag:example-code',
  enforce: 'pre',
  resolveId(id) {
    if (id === 'virtual:example-code' || id.startsWith('virtual:code/')) return `\0${id}`;
  },
  load(id) {
    if (id === '\0virtual:example-code') {
      return `${codes.map((name, index) => `import code${index} from 'virtual:code/${name}.md';`).join('\n')}\nexport default { ${codes.map((name, index) => `'${name}': code${index}`).join(', ')} };\nexport const sources = ${JSON.stringify(Object.fromEntries(codes.map((name) => [name, sourceOf(name)])))};`;
    }
    const name = /^\0virtual:code\/([\w/-]+)\.md$/.exec(id)?.[1];
    if (name) return `${fence}ts\n${sourceOf(name)}\n${fence}\n`;
  },
};

Object.assign(globalThis, { HTMLElement: class {}, customElements: { get: () => undefined, define: () => {} } });

export default defineSite({
  site: 'https://dr.0001.dev',
  title: 'Drag',
  description: 'Move, size, space and sort anything on a page. Drag and drop for TypeScript and HTML.',
  favicon: '/ds1/icons/handle.svg',
  outDir: '../docs-dist',
  publicDir: '../node_modules/.cache/drag-public',
  ds1: dirname(createRequire(import.meta.url).resolve('@0001-labs/design-system-1/dist/index.js')),
  docPage: './src/DocPage.tsx',
  sidebar: [],
  vite: { plugins: [clientScripts, exampleCode], build: { cssTarget: ['chrome123', 'firefox120', 'safari17.5'] }, server: { fs: { allow: ['..'] } } },
});
