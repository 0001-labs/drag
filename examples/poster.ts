import type { GridDrag } from '../src/grid';
import type { Cleanup } from '../src/types';
import type { BehaviourKey } from './behaviours';
import { all, clamp, one, scale } from './kit/dom';
import { createHand } from './kit/hand';

type Layer = { x: number; y: number; s: number; r: number };

const width = 800, height = 480;
const layers: readonly (readonly [string, string, string, number, number, number, number])[] = [
  ['Moon', 'moon', '', 590, 170, 1, 0],
  ['Water', 'water', '<svg viewBox="0 0 420 90" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="18" d="M0 22q35-26 70 0t70 0 70 0 70 0 70 0 70 0M0 68q35-26 70 0t70 0 70 0 70 0 70 0 70 0"/></svg>', 250, 405, 1, 0],
  ['Title', 'title', 'Night<br>swim', 236, 190, 1, -4],
  ['Date', 'date', 'Every full moon<br>The old pier, 22:00', 640, 410, 1, 0],
];

export const markup = () => `
<div class="poster">
  ${layers.map(([name, look, html, x, y, s, r]) => `<div class="layer ${look}" tabindex="0" role="group" aria-label="${name}" style="--x:${x};--y:${y};--s:${s};--r:${r}">${html}</div>`).join('')}
  <i class="guide" data-axis="x" hidden></i><i class="guide" data-axis="y" hidden></i>
  <div class="frame" hidden><ds-button control="host" class="turn" aria-label="Turn"></ds-button><ds-button control="host" class="size" aria-label="Size"></ds-button></div>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const poster = one(stage, '.poster'), frame = one(stage, '.frame');
  const items = all(stage, '.layer');
  const guides = { x: one(stage, '.guide[data-axis="x"]'), y: one(stage, '.guide[data-axis="y"]') };
  const ratio = () => poster.clientWidth / width;
  const read = (item: HTMLElement): Layer => {
    const get = (name: string) => Number(item.style.getPropertyValue(`--${name}`));
    return { x: get('x'), y: get('y'), s: get('s'), r: get('r') };
  };
  let chosen: HTMLElement | null = null;

  const put = (item: HTMLElement, layer: Partial<Layer>) => {
    for (const [name, value] of Object.entries(layer)) item.style.setProperty(`--${name}`, String(value));
    if (item === chosen) outline();
  };
  const outline = () => {
    frame.hidden = !chosen;
    if (!chosen) return;
    frame.style.cssText = chosen.style.cssText;
    frame.style.width = `${chosen.offsetWidth}px`;
    frame.style.height = `${chosen.offsetHeight}px`;
  };
  const choose = (item: HTMLElement | null) => { chosen = item; outline(); };

  const linesOf = (item: HTMLElement, axis: 'x' | 'y') => {
    const layer = read(item), half = (axis === 'x' ? item.offsetWidth : item.offsetHeight) / ratio() / 2;
    return layer.r ? [layer[axis]] : [layer[axis] - half, layer[axis], layer[axis] + half];
  };

  const held: { x: number | null; y: number | null } = { x: null, y: null };
  const snap = (item: HTMLElement, axis: 'x' | 'y', value: number, isFree: boolean): number => {
    const own = linesOf(item, axis).map((line) => line - read(item)[axis]);
    const end = axis === 'x' ? width : height;
    const lines = [0, end / 2, end, ...items.filter((other) => other !== item).flatMap((other) => linesOf(other, axis))];
    let best: { line: number; by: number } | null = null;
    for (const line of lines) for (const offset of own) {
      const by = line - (value + offset), reach = held[axis] === line ? 9 : 5;
      if (!isFree && Math.abs(by) <= reach && (!best || Math.abs(by) < Math.abs(best.by))) best = { line, by };
    }
    held[axis] = best?.line ?? null;
    guides[axis].hidden = !best;
    if (best) guides[axis].style.setProperty('--at', String(best.line));
    return value + (best?.by ?? 0);
  };
  const letGo = () => {
    held.x = held.y = null;
    guides.x.hidden = guides.y.hidden = true;
  };

  for (const item of items) {
    let from = read(item);
    hand.grip({
      element: item,
      does: 'guide',
      press: () => { choose(item); item.focus({ preventScroll: true }); return true; },
      start: () => { from = read(item); },
      move: (x, y, { alt }) => {
        const by = scale() / ratio();
        put(item, { x: snap(item, 'x', clamp(from.x + x * by, 0, width), alt), y: snap(item, 'y', clamp(from.y + y * by, 0, height), alt) });
      },
      end: (kept) => { letGo(); if (!kept) put(item, from); },
    });
    item.addEventListener('focus', () => choose(item));
    item.addEventListener('keydown', (event) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!way) return;
      event.preventDefault();
      const by = event.shiftKey ? 10 : 1, { x, y } = read(item);
      put(item, { x: clamp(x + way[0] * by, 0, width), y: clamp(y + way[1] * by, 0, height) });
    });
  }

  const away = (drag: GridDrag, item: HTMLElement) => {
    const base = stage.getBoundingClientRect(), box = item.getBoundingClientRect();
    const x = base.left + drag.point.x * scale() - (box.left + box.width / 2), y = base.top + drag.point.y * scale() - (box.top + box.height / 2);
    return { far: Math.max(1, Math.hypot(x, y)), angle: (Math.atan2(y, x) * 180) / Math.PI };
  };
  const bind = (handle: HTMLElement, does: BehaviourKey, change: (from: Layer, begun: ReturnType<typeof away>, now: ReturnType<typeof away>, shift: boolean) => Partial<Layer>, nudge: (from: Layer, way: number, shift: boolean) => Partial<Layer>) => {
    let from: Layer, begun: ReturnType<typeof away>;
    hand.grip({
      element: handle,
      does,
      start: (drag) => { from = read(chosen!); begun = away({ ...drag, point: drag.origin }, chosen!); },
      move: (_x, _y, { shift }, drag) => put(chosen!, change(from, begun, away(drag, chosen!), shift)),
      end: (kept) => { if (!kept) put(chosen!, from); },
    });
    handle.addEventListener('keydown', (event) => {
      const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
      if (!way || !chosen) return;
      event.preventDefault();
      put(chosen, nudge(read(chosen), way, event.shiftKey));
    });
  };
  const sized = (s: number) => ({ s: clamp(s, 0.3, 2.4) });
  bind(one(frame, '.size'), 'shape', (from, begun, now) => sized(from.s * now.far / begun.far), ({ s }, way, shift) => sized(s + way * (shift ? 0.2 : 0.04)));
  bind(one(frame, '.turn'), 'turn', (from, begun, now, shift) => {
    const r = from.r + now.angle - begun.angle;
    return { r: shift ? Math.round(r / 15) * 15 : Math.round(r) };
  }, ({ r }, way, shift) => ({ r: r + way * (shift ? 15 : 1) }));

  const onPress = (event: PointerEvent) => { if (!(event.target as Element).closest('.layer, .frame')) choose(null); };
  stage.addEventListener('pointerdown', onPress);
  const watch = new ResizeObserver(outline);
  watch.observe(poster);

  return () => { hand.destroy(); watch.disconnect(); stage.removeEventListener('pointerdown', onPress); };
}
