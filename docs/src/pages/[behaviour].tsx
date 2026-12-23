/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import { behaviours, type Behaviour } from '../../../examples/behaviours';
import { examples } from '../../../examples/index';
import Gallery from '../components/Gallery';
import Shell from '../components/Shell';
import { behaviourId } from '../ids';
import { parts } from '../parts';

export const getStaticPaths = () => behaviours.map((behaviour) => ({ params: { behaviour: behaviourId(behaviour.key) }, props: { behaviour } }));

export default function BehaviourPage(ctx: Ctx<{ behaviour: Behaviour }>) {
  const { key, name, rule, made } = ctx.props.behaviour;
  return <Shell title={name} description={rule}>
    <main class="site-main">
      <div class="site-opening site-opening--example">
        <p><a href="/examples/#behaviours">Behaviours</a> <code>{behaviourId(key)}</code></p>
        <h1 id="_top">{name}</h1>
        <p>{rule}</p>
        <p class="site-made">Built on <a href={parts[made][1]}>{parts[made][0]}</a>.</p>
      </div>
      <Gallery examples={examples.filter(({ does }) => (does as readonly string[]).includes(key))} />
    </main>
  </Shell>;
}
