import { createGrid, type GridDrag, type GridGesture, type GridPoint } from '../src/grid';
import type { Cleanup } from '../src/types';
import { all, one } from './kit/dom';
import { clamp, named, scale } from './kit/hand';

type Box = { x: number; y: number; w: number; h: number };

const columns = 30, rows = 20;
const boxes: readonly (readonly [string, number, number, number, number])[] = [
  ['Rain', 2, 2, 5, 3], ['Roof', 12, 2, 5, 3], ['Barrel', 22, 2, 6, 5], ['Garden', 22, 13, 6, 4], ['Kitchen', 11, 12, 6, 3], ['Soup', 2, 12, 5, 5],
];
const joined = [['Rain', 'Roof'], ['Roof', 'Barrel'], ['Barrel', 'Garden'], ['Garden', 'Kitchen'], ['Kitchen', 'Soup']] as const;

export const markup = `
<div class="scroll"><div class="sheet" style="--columns:${columns};--rows:${rows}">
  <svg aria-hidden="true"><defs><marker id="diagram-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M1 1 9 5 1 9" fill="none" stroke="currentColor" stroke-width="1.5"/></marker></defs><path class="joins" marker-end="none"/><g></g><path class="draft"/></svg>
  ${boxes.map(([name, x, y, w, h]) => `<div class="box" data-id="${name}" tabindex="0" role="button" aria-label="${name}" style="--x:${x};--y:${y};--w:${w};--h:${h}"><span>${name}</span><button class="dot" type="button" aria-label="Join ${name} to another box"></button><i class="corner"></i></div>`).join('')}
</div></div>`;

export function start(stage: HTMLElement): Cleanup {
  const sheet = one(stage, '.sheet');
  const layer = sheet.querySelector('g')!, draft = sheet.querySelector('.draft')!;
  const nodes = new Map(all(stage, '.box').map((node) => [node.dataset.id!, node]));
  const joins = new Set(joined.map((pair) => pair.join('>')));
  const unit = () => 20 * scale();
  const spare = () => Math.max(0, Math.floor((stage.clientWidth / unit() - columns) / 2) - 1);
  const grid = createGrid({ dragDistance: 3 });

  const boxOf = (node: HTMLElement): Box => {
    const read = (name: string) => Number(node.style.getPropertyValue(`--${name}`));
    return { x: read('x'), y: read('y'), w: read('w'), h: read('h') };
  };
  const put = (node: HTMLElement, box: Partial<Box>) => {
    for (const [name, value] of Object.entries(box)) node.style.setProperty(`--${name}`, String(value));
    draw();
  };
  const at = ({ x, y }: GridPoint) => `${x * 20} ${y * 20}`;

  function route(a: Box, b: Box): string {
    const right = b.x >= a.x, down = b.y >= a.y;
    const across = Math.max(b.x - a.x - a.w, a.x - b.x - b.w), along = Math.max(b.y - a.y - a.h, a.y - b.y - b.h);
    if (across >= along) {
      const from = { x: right ? a.x + a.w : a.x, y: a.y + a.h / 2 }, to = { x: right ? b.x : b.x + b.w, y: b.y + b.h / 2 }, middle = (from.x + to.x) / 2;
      return `M${at(from)}L${at({ x: middle, y: from.y })}L${at({ x: middle, y: to.y })}L${at(to)}`;
    }
    const from = { x: a.x + a.w / 2, y: down ? a.y + a.h : a.y }, to = { x: b.x + b.w / 2, y: down ? b.y : b.y + b.h }, middle = (from.y + to.y) / 2;
    return `M${at(from)}L${at({ x: from.x, y: middle })}L${at({ x: to.x, y: middle })}L${at(to)}`;
  }

  function draw(): void {
    layer.innerHTML = [...joins].map((join) => {
      const [from, to] = join.split('>').map((name) => boxOf(nodes.get(name)!));
      return `<path d="${route(from, to)}" marker-end="url(#diagram-tip)"/>`;
    }).join('');
  }

  const move = (node: HTMLElement): GridGesture => {
    const from = boxOf(node);
    const to = ({ moved }: GridDrag) => ({ x: clamp(from.x + moved.x, -spare(), columns + spare() - from.w), y: clamp(from.y + moved.y, 0, rows - from.h) });
    return {
      onStart: () => node.setAttribute('data-held', ''),
      onMove: (drag) => put(node, to(drag)),
      onDrop: () => node.removeAttribute('data-held'),
      onCancel: () => { node.removeAttribute('data-held'); put(node, from); },
      announce: (drag, phase) => phase === 'cancel' ? `${node.dataset.id} is back.` : `${node.dataset.id}, ${to(drag).x} across, ${to(drag).y} down.`,
    };
  };

  const size = (node: HTMLElement): GridGesture => {
    const from = boxOf(node);
    return {
      onMove: ({ moved }) => put(node, { w: clamp(from.w + moved.x, 4, columns + spare() - from.x), h: clamp(from.h + moved.y, 2, rows - from.y) }),
      onCancel: () => put(node, from),
    };
  };

  const join = (node: HTMLElement): GridGesture => {
    const { x, y, w, h } = boxOf(node);
    const others = [...nodes.values()].filter((other) => other !== node);
    const under = ({ point }: GridDrag) => others.find((other) => {
      const box = boxOf(other);
      return point.x >= box.x && point.x <= box.x + box.w && point.y >= box.y && point.y <= box.y + box.h;
    });
    const finish = () => {
      draft.removeAttribute('d');
      for (const other of others) other.removeAttribute('data-aimed');
    };
    return {
      onMove: (drag) => {
        const aimed = under(drag);
        draft.setAttribute('d', aimed ? route({ x, y, w, h }, boxOf(aimed)) : `M${at({ x: x + w, y })}L${at(drag.point)}`);
        for (const other of others) other.toggleAttribute('data-aimed', other === aimed);
      },
      onDrop: (drag) => {
        const aimed = under(drag);
        finish();
        if (!aimed) return;
        const forward = `${node.dataset.id}>${aimed.dataset.id}`, back = `${aimed.dataset.id}>${node.dataset.id}`;
        if (!joins.delete(forward) && !joins.delete(back)) joins.add(forward);
        draw();
      },
      onCancel: finish,
      targets: () => others.map((other) => { const box = boxOf(other); return { x: box.x + box.w / 2, y: box.y + box.h / 2 }; }),
      announce: (drag, phase) => phase === 'cancel' ? 'Nothing joined.' : phase === 'start' ? 'Press Tab to choose a box and Enter to join.' : `${node.dataset.id} to ${under(drag)?.dataset.id ?? 'nothing'}.`,
    };
  };

  grid.surface({
    element: sheet,
    unit,
    press: ({ target }) => {
      const node = target?.closest<HTMLElement>('.box');
      if (!node) return null;
      return target!.closest('.dot') ? named(stage, 'connect', join(node)) : named(stage, 'square', target!.closest('.corner') ? size(node) : move(node));
    },
  });
  for (const node of nodes.values()) node.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || grid.isDragging()) return;
    event.preventDefault();
    const { x, y, w } = boxOf(node);
    if (event.target === node) grid.keyboard({ surface: sheet, from: { x, y }, gesture: named(stage, 'square', move(node)) });
    else grid.keyboard({ surface: sheet, from: { x: x + w, y }, gesture: named(stage, 'connect', join(node)) });
  });

  draw();
  return grid.destroy;
}
