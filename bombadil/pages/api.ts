import { problem } from './common';
import { reorder } from '../../src/util';
import { createSortable } from '../../src/sortable';
import { createGrid } from '../../src/grid';
import { draggable } from '../../src/element';

const output = document.querySelector('output')!;

function message(run: () => unknown): string {
  try {
    run();
    return '';
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

const list = ['a', 'b', 'c'];
for (const [run, wanted] of [
  [() => reorder({ list, startIndex: 5, finishIndex: 0 }), /5.*3/],
  [() => reorder({ list, startIndex: 0, finishIndex: -1 }), /-1.*3/],
  [() => reorder({ list, startIndex: 0.5, finishIndex: 1 }), /0\.5/],
] as const) {
  const said = message(run);
  if (!wanted.test(said)) problem('api_explains_itself', `reorder said "${said}"`);
}

const element = document.querySelector<HTMLElement>('li')!;
const twice = message(() => { draggable({ element }); draggable({ element }); });
if (!twice) problem('api_explains_itself', 'registering one element twice raised nothing');

const sortable = createSortable();
const container = document.querySelector<HTMLElement>('ul')!;
sortable.container({ element: container, id: 'checked' });
for (const item of container.querySelectorAll<HTMLElement>('li')) sortable.item({ element: item, id: item.textContent ?? '' });
sortable.cancel();
sortable.destroy();
const left = [...container.querySelectorAll('[data-drag-handle], [tabindex], [aria-describedby]')];
if (left.length) problem('destroy_leaves_no_trace', `${left.length} item(s) keep handle attributes after destroy`);
if (message(() => sortable.destroy())) problem('api_explains_itself', 'destroying twice threw');

const grid = createGrid();
grid.cancel();
grid.destroy();
if (message(() => grid.destroy())) problem('api_explains_itself', 'destroying a grid twice threw');

output.textContent = 'Checked the API.';
