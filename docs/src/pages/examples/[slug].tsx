/** @jsxImportSource @0001-labs/docs-kit */
import { type Ctx } from '@0001-labs/docs-kit/jsx-runtime';
import code, { sources } from 'virtual:example-code';
import { examples, groups, helpers, type Engine, type Example } from '../../../../examples/index';
import Shell from '../../components/Shell';
import Stage from '../../components/Stage';

const parts: Record<Engine, readonly [string, string]> = {
  sortable: ['createSortable', '/api/sortable/'],
  grid: ['createGrid', '/api/grid/'],
  tiles: ['createTiles', '/api/tiles/'],
  element: ['draggable and dropTargetForElements', '/api/element-adapter/'],
  elements: ['drag-list, drag-item and drag-handle', '/start-here/web-components/'],
};

export const getStaticPaths = () => examples.map((example, index) => ({
  params: { slug: example.slug },
  props: { example, previous: examples[index - 1], next: examples[index + 1] },
}));

export default function ExamplePage(ctx: Ctx<{ example: Example; previous?: Example; next?: Example }>) {
  const { example, previous, next } = ctx.props;
  const group = groups.find(({ examples }) => examples.includes(example))!;
  const Code = code[example.slug];
  const used = helpers.filter((name) => sources[example.slug].includes(`'./kit/${name}'`)).map((name) => ({ name, Helper: code[`kit/${name}`] }));
  return <Shell title={example.title} description={example.line}>
    <main class="site-main">
      <div class="site-opening site-opening--example">
        <p><a href={`/examples/#${group.id}`}>{group.title}</a></p>
        <h1 id="_top">{example.title}</h1>
        <p>{example.line}</p>
      </div>
      <Stage example={example} />
      <div class="site-notes">
        <section aria-labelledby="how">
          <h2 id="how">How it moves</h2>
          <dl>{example.how.map(([gesture, result]) => <div><dt>{gesture}</dt><dd>{result}</dd></div>)}</dl>
        </section>
        <section aria-labelledby="code">
          <h2 id="code">Code</h2>
          <p>Built on {example.uses.map((part, index) => <>{index ? ' and ' : ''}<a href={parts[part][1]}>{parts[part][0]}</a></>)}.</p>
          <div class="site-code"><Code /></div>
          {used.map(({ name, Helper }) => <details class="site-code"><summary>kit/{name}.ts</summary><Helper /></details>)}
        </section>
      </div>
      <nav class="site-turn" aria-label="More examples">
        {previous ? <a href={`/examples/${previous.slug}/`} rel="prev"><span aria-hidden="true">←</span> {previous.title}</a> : <span />}
        {next && <a href={`/examples/${next.slug}/`} rel="next">{next.title} <span aria-hidden="true">→</span></a>}
      </nav>
    </main>
  </Shell>;
}
