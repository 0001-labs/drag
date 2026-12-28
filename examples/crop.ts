import type { Cleanup } from '../src/types';
import { all, clamp, one, scale } from './kit/dom';
import { createHand } from './kit/hand';
import { picture } from './kit/pictures';

const sides = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;
const shapes = { Free: 0, '1:1': 1, '4:5': 0.8, '16:9': 16 / 9 } as const;

export const markup = () => `
<div class="bench">
  <div class="photo">
    ${picture('moon', 'The moon over blue hills')}
    <div class="frame" tabindex="0" role="group" aria-label="Crop">${sides.map((side) => `<i data-side="${side}"></i>`).join('')}</div>
  </div>
  <div class="print"><div class="window">${picture('moon')}</div></div>
  <div class="bar" role="group" aria-label="Shape">${Object.keys(shapes).map((name, index) => `<ds-button control="host" secondary aria-pressed="${index === 0}">${name}</ds-button>`).join('')}<output></output></div>
</div>`;

type Rect = { l: number; t: number; r: number; b: number };
const least = 0.1;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const photo = one(stage, '.photo');
  const frame = one(stage, '.frame');
  const view = one(stage, '.window');
  const copy = view.querySelector('svg')!;
  let rect: Rect = { l: 0.36, t: 0.1, r: 0.92, b: 0.82 };
  let shape = 0;
  const wide = 4 / 3;

  const show = (next: Rect) => {
    rect = next;
    const w = rect.r - rect.l, h = rect.b - rect.t;
    Object.assign(frame.style, { left: `${rect.l * 100}%`, top: `${rect.t * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });
    view.style.setProperty('--shape', String((w * wide) / h));
    Object.assign(copy.style, { width: `${100 / w}%`, height: `${100 / h}%`, left: `${(-rect.l / w) * 100}%`, top: `${(-rect.t / h) * 100}%` });
    one(stage, 'output').textContent = `${Math.round(w * 4000)} × ${Math.round(h * 3000)}`;
  };

  const shift = (from: Rect, x: number, y: number): Rect => {
    const dx = clamp(x, -from.l, 1 - from.r), dy = clamp(y, -from.t, 1 - from.b);
    return { l: from.l + dx, r: from.r + dx, t: from.t + dy, b: from.b + dy };
  };

  const stretch = (from: Rect, side: string, x: number, y: number): Rect => {
    const next = { ...from };
    if (side.includes('w')) next.l = clamp(from.l + x, 0, from.r - least);
    if (side.includes('e')) next.r = clamp(from.r + x, from.l + least, 1);
    if (side.includes('n')) next.t = clamp(from.t + y, 0, from.b - least);
    if (side.includes('s')) next.b = clamp(from.b + y, from.t + least, 1);
    if (!shape) return next;
    const tall = side.includes('n') ? from.b : 1 - from.t;
    const h = Math.min(((next.r - next.l) * wide) / shape, tall), w = (h * shape) / wide;
    if (side.includes('w')) next.l = from.r - w; else next.r = from.l + w;
    if (side.includes('n')) next.t = from.b - h; else next.b = from.t + h;
    return next;
  };

  const share = (x: number, y: number) => [(x * scale()) / photo.clientWidth, (y * scale()) / photo.clientHeight] as const;
  let from = rect;
  const bind = (element: HTMLElement, move: (x: number, y: number) => Rect) => {
    hand.grip({
      element,
      does: 'crop',
      start: () => { from = rect; },
      move: (x, y) => show(move(...share(x, y))),
      end: (kept) => { if (!kept) show(from); },
    });
    element.addEventListener('keydown', (event) => {
      const step = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[event.key];
      if (!step) return;
      event.preventDefault();
      event.stopPropagation();
      from = rect;
      show(move(step[0], step[1]));
    });
  };

  bind(frame, (x, y) => shift(from, x, y));
  for (const handle of all(frame, '[data-side]')) {
    const side = handle.dataset.side!;
    handle.tabIndex = 0;
    handle.setAttribute('role', 'button');
    handle.setAttribute('aria-label', `Crop from the ${[...side].map((letter) => ({ n: 'top', s: 'bottom', e: 'right', w: 'left' })[letter]).join(' ')}`);
    bind(handle, (x, y) => stretch(from, side, x, y));
  }

  for (const button of all(stage, '.bar ds-button')) button.addEventListener('click', () => {
    shape = shapes[button.textContent as keyof typeof shapes];
    for (const other of all(stage, '.bar ds-button')) other.setAttribute('aria-pressed', String(other === button));
    frame.toggleAttribute('data-kept', shape > 0);
    if (!shape) return;
    const w = Math.min(rect.r - rect.l, (shape / wide) * (rect.b - rect.t)), h = (w * wide) / shape;
    const x = (rect.l + rect.r) / 2, y = (rect.t + rect.b) / 2;
    show(shift({ l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 }, 0, 0));
  });

  show(rect);
  return hand.destroy;
}
