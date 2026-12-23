import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { all, members, one, place, tell } from './kit/dom';

type Chapter = readonly [string, (readonly Chapter[])?];
const book: readonly Chapter[] = [
  ['Before the ferry', [['What to pack'], ['What to leave']]],
  ['The islands', [['Birds', [['Those that stay'], ['Those that visit']]], ['Stones']]],
  ['Bread and weather'],
  ['Going home'],
];

const chapter = ([title, inside = []]: Chapter): string => `<li data-id="${title}"><p><b></b> <span>${title}</span></p><ol aria-label="Inside ${title}">${inside.map(chapter).join('')}</ol></li>`;

export const markup = () => `<div class="book"><h3>Contents</h3><ol class="top" aria-label="Contents">${book.map(chapter).join('')}</ol></div>`;

export function start(stage: HTMLElement): Cleanup {
  const top = one(stage, '.top');
  const chapters = new Map(all(stage, '[data-id]').map((item) => [item.dataset.id!, item]));
  const inside = (item: HTMLElement) => one(item, ':scope > ol');

  const number = (list: HTMLElement, before = '') => members(list).forEach((item, index) => {
    one(item, ':scope > p > b').textContent = `${before}${index + 1}`;
    number(inside(item), `${before}${index + 1}.`);
  });

  const sortable = createSortable({
    onDragStart: ({ draggableId }) => tell(stage, members(inside(chapters.get(draggableId)!)).length ? 'along' : 'room'),
    onDragUpdate: ({ combine }) => tell(stage, combine ? 'nest' : 'room'),
    onDragEnd: ({ draggableId, destination, combine, reason }) => {
      tell(stage, null);
      if (reason !== 'DROP') return;
      const item = chapters.get(draggableId)!;
      if (combine) inside(chapters.get(combine.draggableId)!).append(item);
      else if (destination) place(item, destination.droppableId ? inside(chapters.get(destination.droppableId)!) : top, destination.index);
      number(top);
    },
  });

  sortable.container({ element: top, id: '', label: 'Contents', isCombineEnabled: () => true });
  for (const [id, element] of chapters) {
    const row = one(element, 'p');
    sortable.item({ element, id, handle: row, label: id });
    sortable.container({ element: inside(element), id, label: `Inside ${id}`, isCombineEnabled: () => true });
    row.addEventListener('keydown', (event) => {
      if (!event.altKey || (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft')) return;
      event.preventDefault();
      const above = element.previousElementSibling as HTMLElement | null;
      const parent = element.parentElement!.closest<HTMLElement>('[data-id]');
      if (event.key === 'ArrowRight' && above) inside(above).append(element);
      if (event.key === 'ArrowLeft' && parent) parent.after(element);
      number(top);
      row.focus();
    });
  }

  number(top);
  return sortable.destroy;
}
