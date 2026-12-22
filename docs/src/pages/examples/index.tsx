/** @jsxImportSource @0001-labs/docs-kit */
import { groups } from '../../../../examples/index';
import Gallery from '../../components/Gallery';
import Shell from '../../components/Shell';

export default function Examples() {
  return <Shell title="Examples" description="Live drag examples: spacing, picture sizes, crops, page blocks, boards, timelines, knobs and more, each with its code.">
    <main class="site-main">
      <div class="site-opening">
        <h1 id="_top">Examples</h1>
        <nav class="site-jump" aria-label="Kinds of example">{groups.map(({ id, title }) => <a href={`#${id}`}>{title}</a>)}</nav>
      </div>
      {groups.map(({ id, title, line, examples }) => <section class="site-section" aria-labelledby={id}>
        <h2 id={id}>{title}</h2>
        <p>{line}</p>
        <Gallery examples={examples} />
      </section>)}
    </main>
  </Shell>;
}
