/** @jsxImportSource @0001-labs/docs-kit */
import { type Ctx } from '@0001-labs/docs-kit/jsx-runtime';
import type { DocRoute } from '@0001-labs/docs-kit/site';
import Shell from './components/Shell';

export default function DocPage(ctx: Ctx) {
  const { title } = (ctx.locals.route as DocRoute).entry.data;
  return <Shell title={title}>
    <main class="site-main site-narrow"><h1 id="_top">{title}</h1><div class="markdown-content" data-ds-prose>{ctx.props.children}</div></main>
  </Shell>;
}
