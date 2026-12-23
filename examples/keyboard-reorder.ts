import { defineDragElements, type DragListElement } from '../src/elements';
import type { Cleanup } from '../src/types';
import { all, one, tell } from './kit/dom';

const choices = ['A window seat', 'No stairs', 'Close to a bus', 'Quiet at night'];

export const markup = () => `
<div class="form">
  <h3>What matters most?</h3>
  <drag-list aria-label="What matters most">
    ${choices.map((name) => `<drag-item value="${name}" label="${name}"><drag-handle aria-label="Move ${name}"></drag-handle><span>${name}</span><button type="button" data-way="before" aria-label="Move ${name} up">Up</button><button type="button" data-way="after" aria-label="Move ${name} down">Down</button></drag-item>`).join('')}
  </drag-list>
  <p class="heard"></p>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  defineDragElements();
  const list = one<DragListElement>(stage, 'drag-list');
  const heard = one(stage, '.heard');

  const show = () => list.items.forEach((item, index, { length }) => {
    one(item, 'drag-handle').textContent = String(index + 1);
    one<HTMLButtonElement>(item, '[data-way="before"]').disabled = index === 0;
    one<HTMLButtonElement>(item, '[data-way="after"]').disabled = index === length - 1;
  });

  for (const button of all(list, 'button')) button.addEventListener('click', () => {
    list.moveByKeyboard(button.closest('drag-item')!, button.dataset.way as 'before' | 'after');
    if (button.matches(':disabled')) one(button.parentElement!, 'button:not(:disabled)').focus();
    else button.focus();
  });

  const listen = new MutationObserver(() => { heard.textContent = one(list, '[data-0001-drag-live-region]').textContent; });
  listen.observe(one(list, '[data-0001-drag-live-region]'), { childList: true, characterData: true, subtree: true });
  const moved = () => { show(); tell(stage, 'keys'); tell(stage, null); };
  list.addEventListener('0001-drag-reorder', moved);

  show();
  return () => { listen.disconnect(); list.removeEventListener('0001-drag-reorder', moved); };
}
