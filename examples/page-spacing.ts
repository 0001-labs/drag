import type { Cleanup } from '../src/types';
import { all, hint, one, scale } from './kit/dom';
import { createHand, spacing } from './kit/hand';
import { picture } from './kit/pictures';

const gap = (name: string, value: number, axis = 'y') => `<span class="gap" data-axis="${axis}" data-gap="${name}" style="--v:${value}"></span>`;

export const markup = () => `
<div class="page" style="--top:60;--side:80">
  <span class="gap edge" data-axis="y" data-edge="top"></span>
  <span class="gap edge" data-axis="x" data-edge="side"></span>
  <span class="gap edge" data-axis="x" data-edge="end"></span>
  <div class="words">
    <p class="kicker">Notes from the north</p>
    ${gap('Note to headline', 20)}
    <h3>The long way round the lake</h3>
    ${gap('Headline to lead', 40)}
    <p class="lead">We left the car where the road gave up and walked the rest, with bread, two maps and no plan for the rain.</p>
    ${gap('Lead to text', 20)}
    <p>By noon the fog had lifted from the far shore. A red boat lay upside down among the birches, and somebody had painted a name on it and then painted it out again.</p>
  </div>
  ${gap('Text to picture', 60, 'x')}
  <figure>${picture('dunes', 'Hills in evening light')}</figure>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const page = one(stage, '.page');

  for (const gap of all(stage, '[data-gap]')) {
    const axis = gap.dataset.axis === 'x' ? 'x' : 'y';
    hand.value({ handle: gap, ...spacing(gap, '--v', gap.dataset.gap!, axis, axis === 'x' ? { max: 240, gain: 2 } : {}) });
  }

  for (const edge of all(stage, '[data-edge]')) {
    const gap = edge.dataset.edge === 'top'
      ? spacing(page, '--top', 'Space above and below the page', 'y')
      : spacing(page, '--side', 'Space at the sides of the page', 'x', {
          gain: edge.dataset.edge === 'end' ? -1 : 1,
          max: () => Math.floor((page.clientWidth / scale() - 260) / 40) * 20,
        });
    hand.value({ handle: edge, ...gap });
  }

  hint(stage, one(stage, '[data-gap="Headline to lead"]'));
  return hand.destroy;
}
