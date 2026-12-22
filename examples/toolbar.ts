import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { members, one, place, tell } from './kit/dom';

const tools = ['Bold', 'Italic', 'Larger', 'Marker', 'Underline', 'Capitals', 'Centre', 'Typewriter'];
const tool = (name: string) => `<button type="button" data-id="${name}">${name}</button>`;

export const markup = `
<div class="writer">
  <div class="bar" role="toolbar" aria-label="Toolbar">${tools.slice(0, 4).map(tool).join('')}</div>
  <p class="sample">Dear landlord, about the piano.</p>
  <h4>Drag into the bar</h4>
  <div class="tray" aria-label="Tray">${tools.slice(4).map(tool).join('')}</div>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const bar = one(stage, '.bar'), tray = one(stage, '.tray'), sample = one(stage, '.sample');
  const buttons = new Map([...members(bar), ...members(tray)].map((button) => [button.dataset.id!, button]));

  const settle = () => {
    for (const name of tools) if (buttons.get(name)!.parentElement === tray) tray.append(buttons.get(name)!);
    for (const [name, button] of buttons) if (button.parentElement === tray) {
      sample.classList.remove(name.toLowerCase());
      button.removeAttribute('aria-pressed');
    } else button.setAttribute('aria-pressed', String(sample.classList.contains(name.toLowerCase())));
  };

  const sortable = createSortable({
    onDragStart: () => tell(stage, 'room'),
    onDragEnd: ({ draggableId, destination, reason }) => {
      tell(stage, null);
      if (reason !== 'DROP' || !destination) return;
      place(buttons.get(draggableId)!, destination.droppableId === 'bar' ? bar : tray, destination.index);
      settle();
    },
  });
  sortable.container({ element: bar, id: 'bar', axis: 'horizontal', label: 'Toolbar' });
  sortable.container({ element: tray, id: 'tray', axis: 'horizontal', label: 'Tray', still: true });

  for (const [id, element] of buttons) {
    sortable.item({ element, id, label: id });
    element.addEventListener('click', () => {
      if (element.parentElement === bar) sample.classList.toggle(id.toLowerCase());
      else bar.append(element);
      settle();
    });
  }

  settle();
  return sortable.destroy;
}
