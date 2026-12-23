import { defineDragElements } from '../src/elements';
import type { Cleanup } from '../src/types';
import { all, one, tell } from './kit/dom';

const lines = [['Rye bread', 32], ['Six eggs', 24], ['Butter', 28], ['Two lemons', 9], ['Matches', 5]] as const;

export const markup = () => `
<div class="receipt">
  <h3>Kiosk by the pier</h3>
  <drag-list aria-label="Shopping">
    ${lines.map(([name, price]) => `<drag-item value="${name}" label="${name}"><drag-handle aria-label="Move ${name}"></drag-handle><span>${name}</span><span>${price}.00</span></drag-item>`).join('')}
  </drag-list>
  <p><span>Total</span><span>98.00</span></p>
  <small></small>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  defineDragElements();
  const list = one(stage, 'drag-list');
  const say = () => { one(stage, 'small').textContent = `First in the bag: ${all(list, 'drag-item')[0].getAttribute('label')!.toLowerCase()}`; };
  const listening = new AbortController();
  const { signal } = listening;
  list.addEventListener('0001-drag-reorder', say, { signal });
  list.addEventListener('0001-drag-start', () => tell(stage, 'line'), { signal });
  list.addEventListener('dragend', () => tell(stage, null), { signal });
  say();
  return () => listening.abort();
}
