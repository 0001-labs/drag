/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { examples } from '../../../examples/index';
import Gallery from '../components/Gallery';
import Play from '../components/Play';
import Shell from '../components/Shell';

const shown = ['editor', 'page-spacing', 'sortable', 'image-resize', 'board', 'poster', 'mixer', 'week', 'timeline'];

export default function Home() {
  const picked = shown.map((slug) => examples.find((example) => example.slug === slug)!);
  return <Shell title="Drag">
    <main class="site-main">
      <div class="site-opening">
        <h1 id="_top">Move, size, space and sort anything on a page</h1>
        <p>Drag is a small TypeScript library for everything a hand does on a screen. It works with a mouse, a finger or the keyboard, with or without a framework.</p>
        <div class="site-install"><code>npm install @0001-labs/drag</code><a href="/start-here/install/">Start here</a></div>
      </div>
      <section class="site-section" aria-labelledby="play">
        <h2 id="play">Play</h2>
        <Play />
      </section>
      <section class="site-section" aria-labelledby="examples">
        <h2 id="examples">Examples</h2>
        <p>Try them here. Each opens to a page with how it moves and the code behind it.</p>
        <Gallery examples={picked} />
        <p class="site-more"><a href="/examples/">All {String(examples.length)} examples</a></p>
      </section>
    </main>
  </Shell>;
}
