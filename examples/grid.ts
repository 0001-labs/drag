import { createGrid, type GridDrag, type GridGesture } from '../src/grid';
import type { Cleanup } from '../src/types';
import { all, one, tell } from './kit/dom';
import { clamp, named } from './kit/hand';

type Spot = { x: number; y: number; w: number; h: number };

const columns = 22, rows = 14;
const kinds = { Sofa: [6, 3], Bed: [5, 6], Table: [4, 4], Desk: [5, 2], Chair: [2, 2], Plant: [1, 1] } as const;
type Kind = keyof typeof kinds;
const furnished: readonly (readonly [Kind, number, number])[] = [['Bed', 1, 1], ['Sofa', 14, 9], ['Table', 13, 3], ['Chair', 17, 4], ['Plant', 20, 1]];

const piece = (kind: Kind, x: number, y: number) => `<div class="piece" data-kind="${kind}" tabindex="0" role="button" aria-label="${kind}" style="--x:${x};--y:${y};--w:${kinds[kind][0]};--h:${kinds[kind][1]}"><i></i></div>`;

export const markup = `
<div class="plan">
  <div class="room" style="--columns:${columns};--rows:${rows}">${furnished.map((args) => piece(...args)).join('')}</div>
  <div class="shelf">${(Object.keys(kinds) as Kind[]).map((kind) => `<button type="button" data-new="${kind}">${kind}</button>`).join('')}</div>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const room = one(stage, '.room');
  const grid = createGrid({ dragDistance: 3 });
  const unit = () => room.clientWidth / columns;
  const spotOf = (piece: HTMLElement): Spot => {
    const read = (name: string) => Number(piece.style.getPropertyValue(`--${name}`));
    return { x: read('x'), y: read('y'), w: read('w'), h: read('h') };
  };
  const put = (piece: HTMLElement, spot: Spot) => { for (const [name, value] of Object.entries(spot)) piece.style.setProperty(`--${name}`, String(value)); };
  const isFree = (spot: Spot, piece?: HTMLElement) => spot.x >= 0 && spot.y >= 0 && spot.x + spot.w <= columns && spot.y + spot.h <= rows
    && all(room, '.piece').every((other) => {
      const { x, y, w, h } = spotOf(other);
      return other === piece || spot.x >= x + w || x >= spot.x + spot.w || spot.y >= y + h || y >= spot.y + spot.h;
    });

  const carry = (piece: HTMLElement, from: Spot, isNew = false): GridGesture => {
    const to = ({ moved, inside, input }: GridDrag): Spot => {
      const x = from.x + moved.x, y = from.y + moved.y;
      return inside || input === 'keyboard' ? { ...from, x: clamp(x, 0, columns - from.w), y: clamp(y, 0, rows - from.h) } : { ...from, x, y };
    };
    const finish = () => { for (const name of ['data-held', 'data-clash', 'data-leaving']) piece.removeAttribute(name); };
    return {
      onStart: () => {
        room.append(piece);
        piece.setAttribute('data-held', '');
      },
      onMove: (drag) => {
        put(piece, to(drag));
        const isLeaving = !drag.inside && drag.input !== 'keyboard';
        if (piece.hasAttribute('data-leaving') !== isLeaving) tell(stage, isLeaving ? 'remove' : 'square');
        piece.toggleAttribute('data-leaving', isLeaving);
        piece.toggleAttribute('data-clash', !isFree(to(drag), piece));
      },
      onDrop: (drag) => {
        finish();
        if (!drag.inside && drag.input !== 'keyboard') piece.remove();
        else if (isFree(to(drag), piece)) piece.focus({ preventScroll: true });
        else if (isNew) piece.remove();
        else put(piece, from);
      },
      onCancel: () => {
        finish();
        if (isNew) piece.remove(); else put(piece, from);
      },
      announce: (drag, phase) => phase === 'cancel' ? `${piece.dataset.kind} is back where it was.` : `${piece.dataset.kind}, ${to(drag).x + 1} across, ${to(drag).y + 1} down${isFree(to(drag), piece) ? '' : ', taken'}.`,
    };
  };

  const turn = (piece: HTMLElement) => {
    const { x, y, w, h } = spotOf(piece);
    const turned = { x: clamp(x, 0, columns - h), y: clamp(y, 0, rows - w), w: h, h: w };
    if (!isFree(turned, piece)) return;
    put(piece, turned);
    piece.toggleAttribute('data-turned');
  };

  grid.surface({
    element: room,
    unit,
    press: ({ target }) => {
      const piece = target?.closest<HTMLElement>('.piece');
      return piece ? named(stage, 'square', carry(piece, spotOf(piece))) : null;
    },
  });

  const pieceOf = (event: Event) => (event.target as Element).closest<HTMLElement>('.piece');
  room.addEventListener('dblclick', (event) => { const piece = pieceOf(event); if (piece) turn(piece); });
  room.addEventListener('keydown', (event) => {
    const piece = pieceOf(event);
    if (!piece || grid.isDragging()) return;
    if (event.key === 'r' && !event.metaKey && !event.ctrlKey) turn(piece);
    if (event.key === 'Delete' || event.key === 'Backspace') piece.remove();
    if (event.key !== 'Enter') return;
    event.preventDefault();
    grid.keyboard({ surface: room, from: spotOf(piece), gesture: named(stage, 'square', carry(piece, spotOf(piece))) });
  });

  const make = (kind: Kind): HTMLElement => {
    const holder = document.createElement('template');
    holder.innerHTML = piece(kind, 0, 0);
    return holder.content.firstElementChild as HTMLElement;
  };
  for (const button of all(stage, '[data-new]')) {
    const kind = button.dataset.new as Kind;
    const [w, h] = kinds[kind];
    grid.source({ element: button, surface: room, press: ({ square }) => named(stage, 'copy', carry(make(kind), { x: square.x - Math.floor(w / 2), y: square.y - Math.floor(h / 2), w, h }, true)) });
    button.addEventListener('click', () => {
      for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
        if (!isFree({ x, y, w, h })) continue;
        const added = make(kind);
        put(added, { x, y, w, h });
        room.append(added);
        added.focus({ preventScroll: true });
        return;
      }
    });
  }

  return grid.destroy;
}
