import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { all, members, one, place, tell } from './kit/dom';

const columns = [
  ['Ideas', [['Stickers that peel twice', 'Mo'], ['A map of every bench', 'Ana'], ['Podcast, but shorter', 'Li']]],
  ['Next', [['Write to the printers', 'Ana'], ['Pick three blues', 'Li']]],
  ['Doing', [['Window display for spring, with the paper birds and the small lamps', 'Mo'], ['Fix the till', 'Ana'], ['Photograph the lamps', 'Li']]],
  ['Done', [['Order boxes', 'Mo'], ['New keys', 'Ana']]],
] as const;

export const markup = `
<div class="board" aria-label="Board">
  ${columns.map(([name, cards]) => `<section data-id="${name}"><h4>${name} <span></span></h4><ul data-list="${name}" aria-label="${name}">${cards.map(([title, who]) => `<li data-id="${title}"><p>${title}</p><small>${who}</small></li>`).join('')}</ul></section>`).join('')}
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const board = one(stage, '.board');
  const lists = new Map(all(stage, '[data-list]').map((list) => [list.dataset.list!, list]));
  const items = new Map(all(stage, '[data-id]').map((item) => [item.dataset.id!, item]));

  const count = () => {
    for (const list of lists.values()) one(list.parentElement!, 'h4 span').textContent = String(members(list).length);
  };

  const sortable = createSortable({
    onDragStart: ({ type }) => tell(stage, type === 'card' ? 'room' : 'along'),
    onDragEnd: ({ draggableId, destination, reason, type }) => {
      tell(stage, null);
      if (reason !== 'DROP' || !destination) return;
      place(items.get(draggableId)!, type === 'column' ? board : lists.get(destination.droppableId)!, destination.index);
      count();
    },
  });

  sortable.container({ element: board, id: 'board', type: 'column', axis: 'horizontal', label: 'Board' });
  for (const [id, list] of lists) {
    const column = items.get(id)!;
    sortable.item({ element: column, id, type: 'column', handle: one(column, 'h4'), label: id });
    sortable.container({ element: list, id, type: 'card', label: id, hitArea: column });
    for (const card of members(list)) sortable.item({ element: card, id: card.dataset.id!, type: 'card', label: card.dataset.id! });
  }

  count();
  return sortable.destroy;
}
