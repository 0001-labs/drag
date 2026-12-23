import type { Cleanup } from '../src/types';
import { all, members, one } from './kit/dom';
import { order } from './kit/order';

const columns = [
  ['Ideas', [['Stickers that peel twice', 'Mo'], ['A map of every bench', 'Ana'], ['Podcast, but shorter', 'Li']]],
  ['Next', [['Write to the printers', 'Ana'], ['Pick three blues', 'Li']]],
  ['Doing', [['Window display for spring, with the paper birds and the small lamps', 'Mo'], ['Fix the till', 'Ana'], ['Photograph the lamps', 'Li']]],
  ['Done', [['Order boxes', 'Mo'], ['New keys', 'Ana']]],
] as const;

export const markup = () => `
<div class="board" aria-label="Board">
  ${columns.map(([name, cards]) => `<section data-id="${name}"><h4>${name} <span></span></h4><ul data-list="${name}" aria-label="${name}">${cards.map(([title, who]) => `<li data-id="${title}"><p>${title}</p><small>${who}</small></li>`).join('')}</ul></section>`).join('')}
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const board = one(stage, '.board');
  const lists = all(stage, '[data-list]');
  return order(stage, [
    { element: board, id: 'board', type: 'column', axis: 'horizontal', handle: 'h4', does: 'along' },
    ...lists.map((element) => ({ element, id: element.dataset.list!, type: 'card', hitArea: element.parentElement! })),
  ], () => {
    for (const list of lists) one(list.parentElement!, 'h4 span').textContent = String(members(list).length);
  });
}
