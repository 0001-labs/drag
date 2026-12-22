const origin = 'https://dr.0001.dev';

export type Published = { path: string; title: string; description: string; html: string };

const between = (text: string, start: string, end: string): string => {
  const from = text.indexOf(start);
  if (from < 0) return '';
  const inner = text.indexOf('>', from) + 1;
  const to = text.indexOf(end, inner);
  return to < 0 ? '' : text.slice(inner, to);
};

const unescape = (text: string): string => text.replace(/&(lt|gt|quot|#39|amp);/g, (_, name: string) => ({ lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' })[name]!);

const plain = (html: string): string => html.replace(/<[^>]+>/g, '').trim();

async function read(path: string): Promise<string> {
  const response = await fetch(new URL(path, origin));
  if (!response.ok) throw new Error(`${origin}${path} answered ${response.status}. The guides are written in Consistency and read from the published pages.`);
  return response.text();
}

async function page(path: string): Promise<Published> {
  const text = await read(path);
  const html = between(text, '<div class="markdown-content"', '<footer class="docs-footer"').replace(/<\/div>\s*$/, '')
    .replace(/(<pre[^>]*>)(&lt;code&gt;[\s\S]*?)(<\/pre>)/g, (_, start: string, code: string, end: string) => start + unescape(code) + end);
  const title = plain(between(text, '<h1 id="_top"', '</h1>'));
  const description = /<meta name="description" content="([^"]*)"/.exec(text)?.[1] ?? '';
  if (!html || !title) throw new Error(`${origin}${path} has no guide to read.`);
  return { path, title, description, html };
}

let pages: Promise<Published[]> | undefined;

export const guides = (): Promise<Published[]> => pages ??= read('/sitemap-0.xml').then((sitemap) => Promise.all(
  [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)]
    .map((match) => match[1])
    .filter((path) => path !== '/' && !path.startsWith('/examples/'))
    .map(page),
));
