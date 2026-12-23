import type { Cleanup } from '../src/types';
import { hint, one } from './kit/dom';
import { createHand } from './kit/hand';
import { linked, linkGaps } from './kit/linked';

const card = (day: string, title: string, place: string) => `
<article><p>${day}</p>${linked('label')}<h3>${title}</h3>${linked('title')}<p>${place}</p></article>`;

export const markup = () => `
<div class="cards" style="--label:20;--title:80;--columns:20">
  ${[card('Fri 14', 'Loud<br>prints', 'Hall B, 19:00'), card('Sat 15', 'Ink &amp;<br>steam', 'The yard, 11:00'), card('Sun 16', 'Slow<br>type', 'Room 4, 14:00')].join(linked('columns', 'x'))}
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const cards = one(stage, '.cards');

  linkGaps(hand, cards, { label: 'Date to title', title: 'Title to place', columns: 'Between cards' }, 240);
  hint(stage, one(stage, '[data-gap="title"]'));
  return hand.destroy;
}
