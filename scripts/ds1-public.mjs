import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = dirname(require.resolve('@0001-labs/design-system-1/ds1/1-root/one.css'))
const to = join(dirname(fileURLToPath(import.meta.url)), '../node_modules/.cache/drag-public/ds1')
const imports = /@import\s+["'](\.\/[^"']+\.css)["'];?/g

function copy(file, target = relative(root, file)) {
  mkdirSync(dirname(join(to, target)), { recursive: true })
  copyFileSync(file, join(to, target))
}

function sheets(file) {
  const text = readFileSync(file, 'utf8')
  return [...[...text.matchAll(imports)].flatMap(([, next]) => sheets(join(dirname(file), next))), file]
}

rmSync(to, { recursive: true, force: true })
const every = ['one.css', 'prose.css', 'controls.css'].flatMap(sheet => sheets(join(root, sheet)))
const lastOfEach = every.filter((file, index) => every.lastIndexOf(file) === index)
const site = lastOfEach.map(file => readFileSync(file, 'utf8').replace(imports, '')).join('\n')
for (const [, next] of site.matchAll(/url\(\s*["']?(\.\/[^"')]+)["']?\s*\)/g)) copy(join(root, next.split(/[?#]/, 1)[0]))
writeFileSync(join(to, 'site.css'), site)
copy(require.resolve('@0001-labs/design-system-1/ds1/x-icon/handle.svg'), 'icons/handle.svg')
