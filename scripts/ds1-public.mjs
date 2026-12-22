import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = dirname(require.resolve('@0001-labs/design-system-1/ds1/1-root/one.css'))
const to = join(dirname(fileURLToPath(import.meta.url)), '../node_modules/.cache/drag-public/ds1')
const seen = new Set()

function take(file, target = relative(root, file)) {
  if (seen.has(file)) return
  seen.add(file)
  mkdirSync(dirname(join(to, target)), { recursive: true })
  copyFileSync(file, join(to, target))
  if (!file.endsWith('.css')) return
  const text = readFileSync(file, 'utf8')
  for (const [, next] of text.matchAll(/@import\s+["'](\.\/[^"']+\.css)["']/g)) take(join(dirname(file), next))
  for (const [, next] of text.matchAll(/url\(\s*["']?(\.\/[^"')]+)["']?\s*\)/g)) take(join(dirname(file), next.split(/[?#]/, 1)[0]))
}

rmSync(to, { recursive: true, force: true })
for (const sheet of ['one.css', 'prose.css', 'controls.css']) take(join(root, sheet))
take(require.resolve('@0001-labs/design-system-1/ds1/x-icon/handle.svg'), 'icons/handle.svg')
