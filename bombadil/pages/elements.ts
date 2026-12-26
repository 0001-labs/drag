import { problem } from './common';
import { defineDragElements, type DragReorderDetail } from '../../src/elements';

defineDragElements();

const list = document.querySelector('drag-list')!;
let modifiedAt = -1;

document.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) modifiedAt = performance.now();
}, true);

list.addEventListener('0001-drag-reorder', (event) => {
  const detail: DragReorderDetail = event.detail;
  const drawn = list.items.map((item) => item.value);
  if (drawn.join() !== detail.values.join()) problem('drop_lands_where_reported', `reported ${detail.values.join()}, drawn ${drawn.join()}`);
  if (drawn.indexOf(detail.sourceValue) !== detail.finishIndex) problem('drop_lands_where_reported', `${detail.sourceValue} reported at ${detail.finishIndex}`);
  if (performance.now() - modifiedAt < 50) problem('modified_keys_pass_through', 'a key with Alt, Control or Command moved an item');
});

document.addEventListener('keydown', (event) => {
  const handle = (event.target as Element | null)?.closest('drag-handle');
  if (!handle || event.altKey || event.ctrlKey || event.metaKey || !['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
  const label = handle.closest('drag-item')?.label ?? '';
  const region = document.querySelector('[data-0001-drag-live-region]');
  const before = region?.textContent ?? '';
  region?.replaceChildren();
  setTimeout(() => {
    const said = region?.textContent ?? '';
    if (!said.includes(label)) problem('every_key_is_answered', `${event.key} on ${label} said "${said || before}"`);
  }, 0);
}, true);

list.addEventListener('0001-drag-start', (event) => {
  const item = (event.target as Element).closest('drag-item');
  setTimeout(() => {
    if (item && !item.hasAttribute('data-dragging')) problem('dragging_is_marked', `${item.label} is dragged without data-dragging`);
  }, 0);
});
