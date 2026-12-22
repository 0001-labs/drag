import type { Cleanup } from '../src/types';
import { hint, one } from './kit/dom';
import { createHand, scale } from './kit/hand';
import { linked, linkGaps } from './kit/linked';

const stat = (label: string, figure: string, note: string) => `<div><dt>${label}</dt>${linked('label')}<dd>${figure}</dd>${linked('figure')}<dd class="note">${note}</dd></div>`;

export const markup = `
<dl class="stats" style="--label:40;--figure:20;--columns:40">
  ${[stat('Wind', '08.4', 'metres a second'), stat('Water', '11.2', 'degrees'), stat('Tide', '+0.6', 'high at 16:40')].join(linked('columns', 'x'))}
</dl>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const stats = one(stage, '.stats');

  linkGaps(hand, stats, {
    label: { label: 'Name to figure' },
    figure: { label: 'Figure to note' },
    columns: { label: 'Between figures', axis: 'x', gain: 2, max: () => Math.floor((stats.clientWidth / scale() - 210) / 40) * 20 },
  });

  hint(stage, one(stage, '[data-gap="columns"]'));
  return hand.destroy;
}
