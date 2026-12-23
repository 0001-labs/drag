/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import { assets } from '@0001-labs/design-system-1/docs-kit';
import SourceLink from '@0001-labs/design-system-1/docs-kit/layout/SourceLink';
import { docsTheme } from '@0001-labs/design-system-1/docs-kit/layout/docs-theme.ts';

const files = assets(import.meta.url, {
  styles: ['@0001-labs/design-system-1/docs-kit/layout/docs.css', '@0001-labs/design-system-1/docs-kit/layout/docs-appearance.css', '../styles/site.css'],
  scripts: ['../site.client.ts', '@0001-labs/design-system-1/docs-kit/layout/code.client.ts'],
});
const licensedFonts = 'https://designsystem1.com/ds1/licensed/v1/fonts.css';
const places = [['Examples', '/examples/'], ['Overview', '/overview/'], ['Install', '/start-here/install/'], ['API', '/api/sortable/'], ['Guides', '/guides/accessibility/']] as const;

const section = (path: string) => path.split('/')[1];

export default function Shell(ctx: Ctx<{ title: string; description?: string }>) {
  ctx.use(files);
  const { title, description = 'Move, size, space and sort anything on a page. Drag and drop for TypeScript and HTML.' } = ctx.props;
  const full = title === 'Drag' ? 'Drag' : `${title} | Drag`;
  const address = new URL(ctx.url.pathname, 'https://dr.0001.dev').href;
  return <html lang="en" dir="ltr" data-ds-grid-presses="4">
    <head>
      <script set:html={docsTheme} />
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{full}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={address} />
      <link rel="sitemap" href="/sitemap-index.xml" />
      <link rel="shortcut icon" href="/ds1/icons/handle.svg" type="image/svg+xml" />
      <meta property="og:title" content={title} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={address} />
      <meta property="og:description" content={description} />
      <meta property="og:site_name" content="Drag" />
      <meta name="twitter:card" content="summary_large_image" />
      <link rel="stylesheet" href="/ds1/one.css" />
      <link rel="stylesheet" href="/ds1/prose.css" />
      <link rel="stylesheet" href="/ds1/controls.css" />
      <link rel="preconnect" href="https://designsystem1.com" crossorigin="" />
      <link rel="stylesheet" href={licensedFonts} />
    </head>
    <body class="site">
      <a href="#_top" class="skip-link">Skip to content</a>
      <header class="site-header">
        <a class="site-brand" href="/">Drag</a>
        <nav aria-label="Drag">
          {places.map(([label, href]) => <a href={href} aria-current={section(ctx.url.pathname) === section(href) ? 'page' : undefined}>{label}</a>)}
        </nav>
        <SourceLink href="https://github.com/0001-labs/Drag" />
      </header>
      <ctx.Slot />
    </body>
  </html>;
}
