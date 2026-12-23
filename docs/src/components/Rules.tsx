/** @jsxImportSource @0001-labs/design-system-1/docs-kit */
import { type Ctx } from '@0001-labs/design-system-1/docs-kit/jsx-runtime';
import { behaviours } from '../../../examples/behaviours';
import type { Example } from '../../../examples/index';
import { behaviourId } from '../ids';

export default function Rules(ctx: Ctx<{ example: Example }>) {
  const { slug, does } = ctx.props.example;
  return <div class="rules" data-rules={slug} data-ds-not-prose>
    <ul aria-label="Behaviours">{behaviours.filter(({ key }) => does.includes(key)).map(({ key, name, rule }) => <li data-behaviour={key} data-rule={rule}><a href={`/${behaviourId(key)}/`}>{name}</a><code>{behaviourId(key)}</code></li>)}</ul>
    <output></output>
  </div>;
}
