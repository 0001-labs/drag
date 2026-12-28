/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import { assets, raw } from '@0001-labs/design-system-1/docs-kit';
import { exampleId } from '../ids';
import type { Example } from '../../../examples/index';

const files = assets(import.meta.url, { styles: ['../styles/stage.css'], scripts: ['../examples.client.ts'] });
const modules = import.meta.glob<{ markup: () => string }>(['../../../examples/*.ts', '!../../../examples/index.ts'], { eager: true });

export default function Stage(ctx: Ctx<{ example: Example }>) {
  const { slug, title } = ctx.props.example;
  ctx.use(files);
  ctx.use(assets(import.meta.url, { styles: [`../../../examples/${slug}.css`] }));
  const module = modules[`../../../examples/${slug}.ts`];
  if (!module) throw new Error(`examples/${slug}.ts is missing`);
  return <section class={`stage ex-${slug}`} data-example={slug} data-id1={`DR ${exampleId(slug)}`} data-ds-not-prose aria-label={title}>{raw(module.markup())}</section>;
}
