import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { defineSite } from '@0001-labs/docs-kit';

export default defineSite({
  site: 'https://drag.0001.dev',
  title: 'Drag',
  description: 'Drag and drop for lists, boards and grids. TypeScript and Web Components.',
  favicon: '/icons/handle.svg',
  outDir: '../docs-dist',
  publicDir: '../play/ds1',
  ds1: dirname(createRequire(import.meta.url).resolve('@0001-labs/design-system-1/dist/index.js')),
  docPage: './src/DocPage.tsx',
  redirects: { '/playground': '/' },
  social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/0001-labs/Drag' }],
  vite: { server: { fs: { allow: ['..'] } } },
  sidebar: [
    { label: 'Play', slug: '' },
    { label: 'Overview', slug: 'overview' },
    { label: 'Start here', items: [
      { label: 'Install', slug: 'start-here/install' },
      { label: 'Sortable lists', slug: 'start-here/sortable' },
      { label: 'Web Components', slug: 'start-here/web-components' },
      { label: 'Native drag', slug: 'start-here/manual-setup' },
    ] },
    { label: 'Examples', items: [
      { label: 'Sortable demo', slug: 'examples/sortable' },
      { label: 'Grid demo', slug: 'examples/grid' },
      { label: 'HTML lists', slug: 'examples/live-demo' },
      { label: 'Keyboard reorder', slug: 'examples/keyboard-reorder' },
    ] },
    { label: 'API', items: [
      { label: 'Sortable', slug: 'api/sortable' },
      { label: 'Grid', slug: 'api/grid' },
      { label: 'Tiles', slug: 'api/tiles' },
      { label: 'Element adapter', slug: 'api/element-adapter' },
      { label: 'Utilities', slug: 'api/utilities' },
    ] },
    { label: 'Guides', items: [
      { label: 'Accessibility', slug: 'guides/accessibility' },
      { label: 'Styling', slug: 'guides/styling' },
      { label: 'Lifecycle and cleanup', slug: 'guides/lifecycle' },
    ] },
  ],
});
