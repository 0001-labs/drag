import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { all, members, one, place, tell } from './kit/dom';

const row = ([name, count]: readonly [string, number]) => `<li data-id="${name}"><p><span>${name}</span><small>${count}</small></p></li>`;
const folder = (name: string, rows: string) => `<li class="folder" data-id="${name}"><p><span>${name}</span><small></small></p><ul>${rows}</ul></li>`;

export const markup = () => `
<ul class="lists" aria-label="Lists">
  ${([['Groceries', 9], ['Books to lend', 4]] as const).map(row).join('')}
  ${folder('Summer house', ([['Paint', 6], ['Tools to buy', 3]] as const).map(row).join(''))}
  ${([['Birthdays', 12], ['Films', 31], ['Songs to learn', 7], ['Letters', 2]] as const).map(row).join('')}
</ul>`;

export function start(stage: HTMLElement): Cleanup {
  const root = one(stage, '.lists');
  const items = new Map<string, HTMLElement>();
  const folders = new Map<string, { list: HTMLElement; release: Cleanup }>();
  const chosen = new Set<HTMLElement>();
  let carried: HTMLElement | null = null;
  let along: HTMLElement[] = [];
  let before = new Map<HTMLElement, HTMLElement[]>();

  const count = () => {
    for (const [name, { list, release }] of folders) {
      one(list.parentElement!, 'small').textContent = String(members(list).length);
      if (members(list).length) continue;
      release();
      list.parentElement!.remove();
      folders.delete(name);
      items.delete(name);
    }
  };

  const clear = () => {
    for (const item of chosen) item.removeAttribute('data-chosen');
    chosen.clear();
  };

  const sortable = createSortable({
    onBeforeCapture: ({ draggableId }) => {
      carried = items.get(draggableId)!;
      if (!chosen.has(carried)) clear();
      along = all(root, '[data-chosen]').filter((item) => item !== carried);
      before = new Map([root, ...[...folders.values()].map(({ list }) => list)].map((list) => [list, members(list)]));
      for (const item of along) item.remove();
    },
    onPreview: (preview) => {
      if (along.length) one(preview, 'small').textContent = `${along.length + 1} lists`;
    },
    onDragStart: () => tell(stage, along.length ? 'together' : 'room'),
    onDragUpdate: ({ combine }) => tell(stage, combine ? 'folder' : along.length ? 'together' : 'room'),
    onDragEnd: ({ draggableId, destination, combine, reason }) => {
      tell(stage, null);
      const item = items.get(draggableId)!;
      if (reason === 'CANCEL' || (!destination && !combine)) {
        for (const [list, rows] of before) list.append(...rows);
      } else {
        if (combine) join(item, items.get(combine.draggableId)!);
        else if (destination) place(item, destination.droppableId === 'home' ? root : folders.get(destination.droppableId)!.list, destination.index);
        item.after(...along);
        clear();
      }
      carried = null;
      along = [];
      count();
    },
  });

  function join(item: HTMLElement, target: HTMLElement): void {
    let list = target.querySelector<HTMLElement>('ul');
    if (!list) {
      const name = `${target.dataset.id!} and more`;
      target.insertAdjacentHTML('beforebegin', folder(name, ''));
      const made = target.previousElementSibling as HTMLElement;
      list = one(made, 'ul');
      list.append(target);
      add(made);
    }
    list.append(item);
  }

  function add(element: HTMLElement): void {
    const id = element.dataset.id!;
    items.set(id, element);
    const release = sortable.item({ element, id, handle: one(element, 'p'), label: id });
    const list = element.querySelector('ul');
    if (!list) {
      one(element, 'p').addEventListener('click', () => {
        element.toggleAttribute('data-chosen', !chosen.has(element));
        if (!chosen.delete(element)) chosen.add(element);
      });
      return;
    }
    const close = sortable.container({ element: list, id, label: id, isDropDisabled: () => !!carried?.matches('.folder') });
    folders.set(id, { list, release: () => { release(); close(); } });
  }

  sortable.container({ element: root, id: 'home', label: 'Lists', isCombineEnabled: () => !carried?.matches('.folder') });
  for (const element of all(root, '[data-id]')) add(element);

  count();
  return sortable.destroy;
}
