import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { all, members, one, place } from './kit/dom';
import { picture } from './kit/pictures';

const block = (id: string, label: string, html: string) => `<div class="block" data-id="${id}" aria-label="${label}">${html}</div>`;
const section = (name: string, ...columns: string[]) => `<section data-id="${name}"><h4>${name}</h4><div class="row">${columns.map((blocks) => `<div class="column" data-column>${blocks}</div>`).join('')}</div></section>`;

export const markup = `
<div class="sheet" aria-label="Page">
  ${section('Opening',
    block('headline', 'Headline', '<h3>Plates that outlive the dinner</h3>') + block('intro', 'Introduction', '<p>Thrown by hand in a former bakery. Fired twice, chipped rarely.</p>') + block('order', 'Button', '<span class="button">Visit the shop</span>'),
    block('bowl', 'Picture', picture('citrus')))}
  ${section('Workshop',
    block('steps', 'Picture', picture('stairs')),
    block('hours', 'Opening hours', '<p><b>Open</b><br>Thursday to Sunday, 10 to 16</p>') + block('where', 'Address', '<p><b>Find us</b><br>Behind the station, blue door</p>'),
    block('quote', 'Quote', '<blockquote>“I dropped one. The floor lost.”</blockquote>'))}
  <span class="line" hidden></span>
</div>`;

type Beside = { block: HTMLElement; after: boolean };

export function start(stage: HTMLElement): Cleanup {
  const sheet = one(stage, '.sheet');
  const line = one(stage, '.line');
  const items = new Map(all(stage, '[data-id]').map((item) => [item.dataset.id!, item]));
  const columns = new Map<string, { element: HTMLElement; release: Cleanup }>();
  let carried: HTMLElement | null = null;
  let beside: Beside | null = null;
  let made = 0;

  const besideAt = (x: number, y: number): Beside | null => {
    if (getComputedStyle(one(sheet, '.row')).flexDirection === 'column') return null;
    for (const block of all(sheet, '.block')) {
      if (block === carried) continue;
      const box = block.getBoundingClientRect();
      const zone = Math.min(box.width / 5, 80);
      if (y < box.top || y > box.bottom || x < box.left - 10 || x > box.right + 10) continue;
      const after = x > box.right - zone;
      if (!after && x > box.left + zone) continue;
      return block.closest('.row')!.children.length < 3 ? { block, after } : null;
    }
    return null;
  };

  const showLine = () => {
    line.hidden = !beside;
    if (!beside) return;
    const page = sheet.getBoundingClientRect(), box = beside.block.closest('.column')!.getBoundingClientRect();
    Object.assign(line.style, { left: `${(beside.after ? box.right + 9 : box.left - 11) - page.left}px`, top: `${box.top - page.top}px`, height: `${box.height}px` });
  };

  const sortable = createSortable({
    outOfTheWay: { duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    onDragStart: ({ draggableId, type }) => { carried = type === 'block' ? items.get(draggableId)! : null; },
    stay: ({ x, y }) => {
      beside = carried && besideAt(x, y);
      showLine();
      return !!beside;
    },
    prepareDrop: ({ draggableId, destination, reason, type }) => {
      const item = items.get(draggableId)!;
      if (reason === 'DROP' && beside) {
        const column = document.createElement('div');
        column.className = 'column';
        beside.block.closest('.column')![beside.after ? 'after' : 'before'](column);
        addColumn(column);
        column.append(item);
      } else if (reason === 'DROP' && destination) {
        place(item, type === 'section' ? sheet : columns.get(destination.droppableId)!.element, destination.index);
      }
      for (const [id, { element, release }] of columns) if (!members(element).length && element.parentElement!.children.length > 1) {
        release();
        element.remove();
        columns.delete(id);
      }
      return item;
    },
    onDragEnd: () => {
      carried = beside = null;
      showLine();
    },
  });

  function addColumn(element: HTMLElement): void {
    const id = `column-${++made}`;
    columns.set(id, { element, release: sortable.container({ element, id, type: 'block', label: `Column ${made}` }) });
  }

  sortable.container({ element: sheet, id: 'page', type: 'section', label: 'Page' });
  for (const column of all(stage, '[data-column]')) addColumn(column);
  for (const [id, element] of items) {
    if (element.tagName === 'SECTION') sortable.item({ element, id, type: 'section', handle: one(element, 'h4'), label: id });
    else sortable.item({ element, id, type: 'block', label: element.ariaLabel! });
  }

  return sortable.destroy;
}
