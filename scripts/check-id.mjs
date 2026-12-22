import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { directoryHealth, hardcodedCodes, readDirectory, recordHealth, writeDirectory } from '@0001-labs/id-1';
import { behaviours } from '../examples/behaviours.ts';

const NS = 'DR';
const root = resolve('..');
function resolve(path) { return join(dirname(fileURLToPath(import.meta.url)), path); }
const read = (path) => readFileSync(join(root, path), 'utf8');
const files = (folder, pattern) => existsSync(join(root, folder)) ? readdirSync(join(root, folder)).filter((name) => pattern.test(name)).sort().map((name) => `${folder}/${name}`) : [];

const directory = readDirectory(read('.id'));
const pattern = new Map(directory.taxonomies.map((entry) => [entry.name, entry.pattern]));
const wanted = [];
const want = (key, taxonomy, parent) => wanted.push({ key, pattern: pattern.get(taxonomy), parent });

const sources = [...files('src', /\.ts$/), ...files('play', /\.tsx?$/), ...files('bombadil', /\.mjs$/), ...files('scripts', /\.mjs$/), ...files('examples/kit', /\.ts$/), 'examples/index.ts', 'examples/behaviours.ts'];
const moduleKey = (path) => path.startsWith('src/') ? basename(path, '.ts') : path.replace(/\.[^.]+$/, '').replaceAll('/', '-');
for (const path of sources) want(moduleKey(path), 'Module');

const config = ts.parseJsonConfigFileContent(ts.readConfigFile(join(root, 'tsconfig.json'), ts.sys.readFile).config, ts.sys, root);
const manifest = JSON.parse(read('package.json'));
const entries = Object.keys(manifest.exports).map((name) => join(root, 'src', `${name === '.' ? 'index' : name.slice(2)}.ts`));
const program = ts.createProgram(entries, config.options);
const checker = program.getTypeChecker();
const tags = new Map([...files('src', /\.ts$/).flatMap((path) => [...read(path).matchAll(/customElements\.define\('([a-z-]+)', (\w+)\)/g)])].map((match) => [match[2], match[1]]));
const LIFECYCLE = new Set(['constructor', 'connectedCallback', 'disconnectedCallback', 'attributeChangedCallback', 'adoptedCallback', 'observedAttributes']);
const INPUT = /(Options|Args|Messages|Gesture)$/;
const seen = new Set();
const callable = (node) => ts.isMethodDeclaration(node) || ts.isMethodSignature(node) || Boolean(node.type && (ts.isFunctionTypeNode(node.type) || (ts.isParenthesizedTypeNode(node.type) && ts.isFunctionTypeNode(node.type.type))));
function member(owner, ownerKey, node) {
  const name = node.name && ts.isIdentifier(node.name) ? node.name.text : undefined;
  if (!name || LIFECYCLE.has(name) || ts.getCombinedModifierFlags(node) & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected | ts.ModifierFlags.Static)) return;
  const taxonomy = /^on[A-Z]/.test(name) ? 'Event' : INPUT.test(owner) ? 'Option' : callable(node) ? 'Function' : 'Field';
  want(`${owner}.${name}`, taxonomy, ownerKey);
}
const literals = (node) => !node ? [] : ts.isTypeLiteralNode(node) ? [node] : ts.isIntersectionTypeNode(node) || ts.isUnionTypeNode(node) ? node.types.flatMap(literals) : [];
for (const entry of entries) {
  for (let symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry)))) {
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
    const node = symbol.declarations?.[0];
    if (!node || seen.has(node)) continue;
    seen.add(node);
    const owner = basename(node.getSourceFile().fileName, '.ts');
    const name = symbol.getName();
    if (ts.isFunctionDeclaration(node)) want(name, 'Function', owner);
    else if (ts.isClassDeclaration(node) && tags.has(name)) {
      want(tags.get(name), 'Component', owner);
      for (const part of node.members) member(name, tags.get(name), part);
    } else if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isClassDeclaration(node)) {
      want(name, 'Type', owner);
      for (const part of ts.isTypeAliasDeclaration(node) ? literals(node.type).flatMap((literal) => literal.members) : node.members) member(name, name, part);
    } else throw new Error(`${name} in ${owner}: give its kind a taxonomy in scripts/check-id.mjs`);
  }
}

for (const path of files('src', /\.ts$/)) for (const match of read(path).matchAll(/(?:#emit|CustomEvent(?:<[^>]*>)?)\(\s*'([a-z0-9-]+)'/g)) want(match[1], 'Event', basename(path, '.ts'));

want('play', 'Component');
for (const path of files('examples', /\.css$/)) want(`example-${basename(path, '.css')}`, 'Example');
for (const { key } of behaviours) want(`behaviour-${key}`, 'Behaviour');
for (const path of files('bombadil/pages', /\.html$/)) want(`fixture-${basename(path, '.html')}`, 'Fixture');
for (const name of Object.keys(manifest.scripts)) want(`run-${name}`, 'Command');
const sitemap = 'docs-dist/sitemap-1.xml';
const pages = existsSync(join(root, sitemap)) ? [...read(sitemap).matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((match) => match[1]) : [];
for (const path of pages) if (!/^\/(?:examples\/.|be\w{4}\/)/.test(path)) want(path, 'Page');

const claims = new Map(directory.allocations.filter((entry) => entry.namespace === NS).map((entry) => [entry.key, entry.code]));
const problems = [...directoryHealth(directory), ...(directory.unread ?? []).map((line) => `Unread line in .id: ${line}`)];
if (read('.id') !== writeDirectory(directory)) problems.push('.id holds five shape lines, then namespaces, taxonomies, IDs and junctions, without blank lines');
const keys = new Set();
for (const { key } of wanted) if (keys.has(key)) problems.push(`Two things want the key ${key}: rename one in scripts/check-id.mjs`); else keys.add(key);
const missing = wanted.filter(({ key }) => !claims.has(key));
problems.push(...missing.map(({ key, pattern }) => `Run system id allocate ${NS} ${key} ${pattern}`));
problems.push(...recordHealth(directory, wanted.filter(({ key }) => claims.has(key)).map(({ key, pattern }) => ({ key, code: claims.get(key), namespace: NS, pattern }))));
const junctions = new Set((directory.junctions ?? []).filter((entry) => entry.namespace === NS).map((entry) => entry.chain.join(' ')));
for (const { key, parent } of wanted) {
  const line = parent && claims.has(key) && claims.has(parent) ? `${claims.get(parent)} ${claims.get(key)}` : undefined;
  if (line && !junctions.has(line)) problems.push(`Add the junction line ${NS} ${line} to .id (${parent} holds ${key})`);
}
const code = Object.fromEntries([...sources, ...files('examples', /\.ts$/), ...files('bombadil/pages', /\.ts$/)].map((path) => [path, read(path)]));
problems.push(...hardcodedCodes(code).map((found) => `${found.path}:${found.line} writes ${found.code} into source: read it from .id`));

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const shown = pages.length ? `${pages.length} docs pages` : 'no docs pages (docs-dist is missing)';
console.log(`.id: ${wanted.length} records with IDs, including ${shown}; healthy.`);
