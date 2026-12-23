/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import type { Example } from '../../../examples/index';
import { exampleId } from '../ids';
import Rules from './Rules';
import Stage from './Stage';

export default function Gallery(ctx: Ctx<{ examples: readonly Example[] }>) {
  return <div class="gallery">
    {ctx.props.examples.map((example) => <article id={exampleId(example.slug)} data-wide={Boolean(example.wide)}>
      <Stage example={example} />
      <h3><a href={`/examples/${example.slug}/`}>{example.title}</a></h3>
      <p>{example.line}</p>
      <Rules example={example} />
    </article>)}
  </div>;
}
