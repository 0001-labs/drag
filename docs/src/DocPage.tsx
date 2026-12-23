/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import type { DocRoute } from '@0001-labs/design-system-1/docs-kit';
import Shell from './components/Shell';

export default function DocPage(ctx: Ctx) {
  const { title } = (ctx.locals.route as DocRoute).entry.data;
  return <Shell title={title}>
    <main class="site-main site-narrow"><h1 id="_top">{title}</h1><div class="markdown-content" data-ds-prose>{ctx.props.children}</div></main>
  </Shell>;
}
