import { createGrid, type GridDrag, type GridGesture } from '../src/grid';
import type { Cleanup } from '../src/types';
import { all, one, slide } from './kit/dom';
import { clamp, named } from './kit/hand';
import { picture, type Scene } from './kit/pictures';

type Spot = { x: number; y: number; w: number; h: number };

const columns = 16, rows = 9;
const hung: readonly (readonly [Scene | 'note' | 'colour', string, number, number, number, number])[] = [
  ['dunes', 'Dunes', 0, 0, 5, 4], ['note', 'Note', 5, 0, 3, 2], ['tower', 'Tower', 8, 0, 3, 5], ['harbour', 'Harbour', 11, 0, 5, 3],
  ['citrus', 'Citrus', 5, 2, 3, 3], ['stairs', 'Stairs', 0, 4, 3, 3], ['colour', 'Colour', 3, 4, 2, 2], ['pool', 'Pool', 11, 3, 4, 3], ['field', 'Field', 5, 5, 4, 2],
];
const inside = { note: '<p>Hang the loud ones low.</p>', colour: '<p>#99ff73</p>' };

export const markup = `
<div class="wall" style="--columns:${columns};--rows:${rows}">
  <span class="landing" hidden></span>
  ${hung.map(([kind, name, x, y, w, h]) => `<div class="piece" data-id="${name}" data-kind="${kind}" tabindex="0" role="button" aria-label="${name}" style="--x:${x};--y:${y};--w:${w};--h:${h}">${kind === 'note' || kind === 'colour' ? inside[kind] : picture(kind)}</div>`).join('')}
</div>`;

const meets = (a: Spot, b: Spot) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

function pushDown(spots: ReadonlyMap<HTMLElement, Spot>, held: HTMLElement, spot: Spot): Map<HTMLElement, Spot> {
  const placed = new Map([[held, spot]]);
  const rest = [...spots].filter(([piece]) => piece !== held).sort(([, a], [, b]) => a.y - b.y || a.x - b.x);
  for (const [piece, from] of rest) {
    const next = { ...from };
    for (let hit; (hit = [...placed.values()].find((other) => meets(other, next)));) next.y = hit.y + hit.h;
    placed.set(piece, next);
  }
  return placed;
}

const fits = (spots: ReadonlyMap<HTMLElement, Spot>) => [...spots.values()].every(({ y, h }) => y + h <= rows);

export function start(stage: HTMLElement): Cleanup {
  const wall = one(stage, '.wall');
  const landing = one(stage, '.landing');
  const pieces = all(stage, '.piece');
  const read = (piece: HTMLElement, name: string) => Number(piece.style.getPropertyValue(`--${name}`));
  const put = (piece: HTMLElement, spot: Spot) => { for (const [name, value] of Object.entries(spot)) piece.style.setProperty(`--${name}`, String(value)); };
  let spots = new Map(pieces.map((piece) => [piece, { x: read(piece, 'x'), y: read(piece, 'y'), w: read(piece, 'w'), h: read(piece, 'h') }]));

  const grid = createGrid();
  const carry = (piece: HTMLElement): GridGesture => {
    const from = spots.get(piece)!;
    let next = spots;
    const finish = (kept: boolean) => {
      if (kept) spots = next;
      slide([piece], () => {
        piece.style.translate = '';
        piece.removeAttribute('data-held');
        put(piece, spots.get(piece)!);
      });
      landing.hidden = true;
      if (!kept) slide(pieces.filter((other) => other !== piece), () => { for (const [other, spot] of spots) put(other, spot); });
    };
    const to = ({ moved }: GridDrag): Spot => ({ ...from, x: clamp(from.x + moved.x, 0, columns - from.w), y: clamp(from.y + moved.y, 0, rows - from.h) });
    return {
      onStart: () => {
        piece.setAttribute('data-held', '');
        landing.hidden = false;
      },
      onMove: (drag) => {
        const unit = wall.clientWidth / columns, spot = to(drag);
        const free = drag.input === 'keyboard' ? { x: spot.x - from.x, y: spot.y - from.y } : { x: drag.point.x - drag.origin.x, y: drag.point.y - drag.origin.y };
        piece.style.translate = `${free.x * unit}px ${free.y * unit}px`;
        const tried = pushDown(spots, piece, spot);
        const was = next.get(piece)!;
        if (!fits(tried) || (was.x === spot.x && was.y === spot.y)) return;
        next = tried;
        put(landing, spot);
        slide(pieces.filter((other) => other !== piece), () => { for (const [other, place] of next) if (other !== piece) put(other, place); });
      },
      onDrop: () => finish(true),
      onCancel: () => finish(false),
      announce: (drag, phase) => phase === 'cancel' ? `${piece.dataset.id} is back where it was.` : `${piece.dataset.id}, column ${to(drag).x + 1}, row ${to(drag).y + 1}.`,
    };
  };

  grid.surface({
    element: wall,
    unit: () => wall.clientWidth / columns,
    press: ({ target }) => {
      const piece = target?.closest<HTMLElement>('.piece');
      if (!piece) return null;
      put(landing, spots.get(piece)!);
      return named(stage, 'push', carry(piece));
    },
  });
  for (const piece of pieces) piece.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || grid.isDragging()) return;
    event.preventDefault();
    event.stopPropagation();
    put(landing, spots.get(piece)!);
    grid.keyboard({ surface: wall, from: spots.get(piece)!, gesture: named(stage, 'push', carry(piece)) });
  });

  return grid.destroy;
}
