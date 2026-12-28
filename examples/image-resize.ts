import type { Cleanup } from '../src/types';
import { clamp, one, scale } from './kit/dom';
import { createHand } from './kit/hand';
import { picture } from './kit/pictures';

export const markup = () => `
<article>
  <h3>A small harbour</h3>
  <figure style="--w:360;--h:260">
    ${picture('harbour', 'A sailing boat in a harbour')}
    <i class="side" data-side="right"></i><i class="side" data-side="bottom"></i>
    <ds-button control="host" class="corner" aria-label="Picture size"></ds-button>
    <output></output>
  </figure>
  <p>There are eleven boats and nine berths, so two of them are always out. Nobody arranged it that way. The harbour master says it keeps people honest, and he says it as though he had thought of it himself.</p>
  <p>In winter the water goes the colour of slate and the boats are lifted onto trestles by a crane that is older than anyone who works it. Children learn to walk along the wall with their arms out. By April the hulls are blue again, or green if somebody has fallen out with somebody.</p>
  <p>The kiosk opens when the flag is up. You can have coffee, or you can have coffee and a bun. A man from the city once asked for a menu and was handed the flag to hold while they looked for one.</p>
  <p>Come on the early bus and sit at the end of the jetty. For about ten minutes the sun comes in flat under the clouds, and everything that was grey turns out to have been something else all along.</p>
</article>`;

const least = 80;
const whole = (value: number) => Math.max(least, Math.round(value / 20) * 20);

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const article = one(stage, 'article');
  const figure = one(stage, 'figure');
  const corner = one(stage, '.corner');
  const size = { w: 360, h: 260 };
  const widest = () => Math.floor(article.clientWidth / scale() / 20) * 20;

  const show = (w: number, h: number) => {
    size.w = clamp(w, least, widest());
    size.h = clamp(h, least, 600);
    figure.style.setProperty('--w', String(size.w));
    figure.style.setProperty('--h', String(size.h));
    one(figure, 'output').textContent = `${Math.round(size.w)} × ${Math.round(size.h)}`;
  };

  hand.value({ does: 'edge', handle: one(figure, '[data-side="right"]'), label: 'Picture width', axis: 'x', step: 20, leap: 100, min: least, max: widest, reset: 360, get: () => size.w, show: (w) => show(w, size.h) });
  hand.value({ does: 'edge', handle: one(figure, '[data-side="bottom"]'), label: 'Picture height', axis: 'y', step: 20, leap: 100, min: least, max: 600, reset: 260, get: () => size.h, show: (h) => show(size.w, h) });

  let from = { ...size };
  const keepShape = (grown: number) => {
    const most = Math.min(widest() / from.w, 600 / from.h);
    const times = clamp(grown, Math.max(least / from.w, least / from.h), most);
    show(from.w * times, from.h * times);
  };
  hand.grip({
    element: corner,
    does: 'shape',
    start: () => { from = { ...size }; },
    move: (x, y, { shift }) => {
      if (shift) show(from.w + x, from.h + y);
      else keepShape(1 + (Math.abs(x / from.w) > Math.abs(y / from.h) ? x / from.w : y / from.h));
    },
    end: (kept) => { if (kept) show(whole(size.w), whole(size.h)); else show(from.w, from.h); },
  });
  corner.addEventListener('dblclick', () => show(360, 260));
  corner.addEventListener('keydown', (event) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!way) return;
    event.preventDefault();
    from = { ...size };
    keepShape((size.w + way * (event.shiftKey ? 100 : 20)) / size.w);
  });

  show(Math.min(size.w, widest()), size.h);
  return hand.destroy;
}
