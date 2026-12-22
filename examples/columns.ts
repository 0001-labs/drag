import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { all, one, place, tell } from './kit/dom';
import { createHand } from './kit/hand';

const table = [
  { name: 'Boat', width: 120, cells: ['Alma', 'Birgit', 'Condor', 'Dagny', 'Ellen', 'Freja', 'Gull'], foot: '7 boats' },
  { name: 'Catch', width: 100, cells: ['cod', 'plaice', 'cod', 'mackerel', 'herring', 'cod', 'crab'], foot: '' },
  { name: 'Kilos', width: 80, cells: ['412', '96', '388', '1 204', '2 310', '275', '61'], foot: '4 746', number: true },
  { name: 'Price', width: 80, cells: ['4.10', '6.25', '4.10', '1.90', '0.85', '4.05', '11.40'], foot: '', number: true },
  { name: 'Landed', width: 100, cells: ['05:10', '05:25', '05:40', '06:05', '06:30', '07:15', '08:00'], foot: '' },
];

export const markup = `
<div class="table" role="group" aria-label="Morning landings">
  ${table.map(({ name, width, cells, foot, number }) => `<section data-id="${name}" style="--w:${width}"${number ? ' data-number' : ''}><h4>${name}</h4>${cells.map((cell) => `<p>${cell}</p>`).join('')}<p class="foot">${foot}</p><i class="edge"></i></section>`).join('')}
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const list = one(stage, '.table');
  const columns = new Map(all(stage, '[data-id]').map((column) => [column.dataset.id!, column]));

  const sortable = createSortable({
    lockAxis: 'x',
    onDragStart: () => tell(stage, 'along'),
    onDragEnd: ({ draggableId, destination, reason }) => {
      tell(stage, null);
      if (reason === 'DROP' && destination) place(columns.get(draggableId)!, list, destination.index);
    },
  });
  sortable.container({ element: list, id: 'columns', axis: 'horizontal', label: 'Columns' });

  for (const [id, element] of columns) {
    sortable.item({ element, id, label: id, handle: one(element, 'h4') });
    const first = Number(element.style.getPropertyValue('--w'));
    hand.value({
      does: 'edge',
      handle: one(element, '.edge'), label: `Width of ${id}`, role: 'separator', axis: 'x', step: 20, leap: 100, min: 60, max: 320, reset: first,
      get: () => Number(element.style.getPropertyValue('--w')),
      show: (width) => element.style.setProperty('--w', String(width)),
    });
  }

  return () => { sortable.destroy(); hand.destroy(); };
}
