import type { Cleanup } from '../src/types';
import { members, one } from './kit/dom';
import { order } from './kit/order';

const tools = ['Bold', 'Italic', 'Larger', 'Marker', 'Underline', 'Capitals', 'Centre', 'Typewriter'];
const tool = (name: string) => `<ds-button control="host" secondary data-id="${name}">${name}</ds-button>`;

export const markup = () => `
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

  for (const [id, element] of buttons) {
    element.addEventListener('click', () => {
      if (element.parentElement === bar) sample.classList.toggle(id.toLowerCase());
      else bar.append(element);
      settle();
    });
  }

  return order(stage, [
    { element: bar, id: 'bar', axis: 'horizontal' },
    { element: tray, id: 'tray', axis: 'horizontal', still: true },
  ], settle);
}
