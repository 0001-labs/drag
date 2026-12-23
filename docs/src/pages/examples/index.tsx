/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { behaviours } from '../../../../examples/behaviours';
import { examples as everyExample, groups } from '../../../../examples/index';
import Gallery from '../../components/Gallery';
import Shell from '../../components/Shell';
import { behaviourId } from '../../ids';

export default function Examples() {
  return <Shell title="Examples" description="Live drag examples: spacing, picture sizes, crops, page blocks, boards, timelines, knobs and more, each with its code.">
    <main class="site-main">
      <div class="site-opening">
        <h1 id="_top">Examples</h1>
        <nav class="site-jump" aria-label="Kinds of example"><a href="#behaviours">Behaviours</a>{groups.map(({ id, title }) => <a href={`#${id}`}>{title}</a>)}</nav>
      </div>
      {groups.map(({ id, title, line, examples }) => <section class="site-section" aria-labelledby={id}>
        <h2 id={id}>{title}</h2>
        <p>{line}</p>
        <Gallery examples={examples} />
      </section>)}
      <section class="site-section" aria-labelledby="behaviours">
        <h2 id="behaviours">Behaviours</h2>
        <p>Everything a drag can do here has a name, a rule and an ID. It lights up under an example while it happens.</p>
        <ul class="site-behaviours">{behaviours.map(({ key, name, rule }) => <li><code>{behaviourId(key)}</code><a href={`/${behaviourId(key)}/`}>{name}</a><span>{rule}</span><small>{everyExample.filter(({ does }) => does.includes(key)).map(({ slug, title }) => <a href={`/examples/${slug}/`}>{title}</a>)}</small></li>)}</ul>
      </section>
    </main>
  </Shell>;
}
