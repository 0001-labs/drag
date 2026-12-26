import { probe, problem } from './common';
import { createSpacing } from '../../src/spacing';

const root = document.documentElement;
const limits = { min: 0, max: 80 };
let held: { handle: HTMLElement; axis: 'x' | 'y'; at: number } | null = null;
let holder = -1, last: PointerEvent | null = null;

for (const section of document.querySelectorAll<HTMLElement>('.fixture-spaces section')) {
  const axis = section.dataset.axis === 'x' ? 'x' : 'y';
  const handles: HTMLElement[] = [];
  let value = 20, saved = value;
  const show = (next: number) => {
    value = next;
    section.style.setProperty('--gap', `${next}px`);
    for (const handle of handles) handle.setAttribute('aria-valuenow', String(next));
  };
  for (let index = 0; index < 4; index++) {
    if (index) {
      const handle = document.createElement('div');
      handle.tabIndex = 0;
      handle.setAttribute('role', 'slider');
      handle.setAttribute('data-grab', '');
      handle.setAttribute('aria-label', `${section.dataset.name}, space ${index}`);
      handles.push(handle);
      section.append(handle);
      createSpacing(handle, () => ({
        axis, value, ...limits, step: 20,
        onStart: (input) => {
          if (held) problem('a_drag_always_ends', 'a second space was lifted before the first ended');
          saved = value;
          held = { handle, axis, at: input === 'pointer' ? performance.now() : Infinity };
        },
        onPreview: show,
        onCommit: (next) => {
          if (next % 20) problem('drop_lands_where_reported', `${handle.ariaLabel} landed on ${next}`);
          show(next);
        },
        onEnd: (cancelled) => {
          held = null;
          probe.drags++;
          if (cancelled && value !== saved) problem('a_drag_always_ends', `${handle.ariaLabel} was cancelled at ${value}, not ${saved}`);
        },
      }));
    }
    const block = document.createElement('p');
    block.textContent = `Block ${index + 1}`;
    section.append(block);
  }
  show(value);
}

const middleOf = (handle: HTMLElement, axis: 'x' | 'y') => {
  const box = handle.getBoundingClientRect();
  return axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
};

function check(): void {
  const event = last;
  last = null;
  if (!event || !held || performance.now() - held.at < 200) return;
  const { handle, axis } = held;
  const value = Number(handle.getAttribute('aria-valuenow'));
  const isStill = axis === 'x' && handle.ariaLabel?.endsWith('2');
  if (isStill || value <= limits.min || value >= limits.max) return;
  const off = (axis === 'x' ? event.clientX : event.clientY) - middleOf(handle, axis);
  if (Math.abs(off) > 1) problem('spacing_stays_centred', `${handle.ariaLabel} at ${value.toFixed(1)} has its middle ${off.toFixed(1)}px from the pointer`);
}

addEventListener('pointerdown', (event) => { if (!root.hasAttribute('data-drag-spacing')) holder = event.pointerId; }, true);
addEventListener('pointermove', (event) => {
  if (event.pointerId !== holder) return;
  if (!last) requestAnimationFrame(check);
  last = event;
});
new MutationObserver(() => {
  if (!root.hasAttribute('data-drag-spacing') && held && held.at !== Infinity) problem('a_drag_always_ends', `${held.handle.ariaLabel} is still held`);
}).observe(root, { attributes: true, attributeFilter: ['data-drag-spacing'] });
