/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import { raw } from '@0001-labs/design-system-1/docs-kit';
import Shell from '../components/Shell';
import { guides, type Published } from '../published';

const chapters = [['Start here', '/start-here/'], ['API', '/api/'], ['Guides', '/guides/']] as const;

export async function getStaticPaths() {
  const pages = await guides();
  return pages.map((page) => ({ params: { path: page.path.replace(/^\/|\/$/g, '') }, props: { page, pages } }));
}

export default function Guide(ctx: Ctx<{ page: Published; pages: Published[] }>) {
  const { page, pages } = ctx.props;
  const link = ({ path, title }: Published) => <a href={path} aria-current={path === page.path ? 'page' : undefined}>{title}</a>;
  return <Shell title={page.title} description={page.description}>
    <div class="site-main site-guide">
      <nav aria-label="Guides">
        {pages.filter(({ path }) => path === '/overview/').map(link)}
        {chapters.map(([title, root]) => <section><h2>{title}</h2>{pages.filter(({ path }) => path.startsWith(root)).map(link)}</section>)}
      </nav>
      <main>
        <h1 id="_top">{page.title}</h1>
        <div class="markdown-content" data-ds-prose>{raw(page.html)}</div>
      </main>
    </div>
  </Shell>;
}
