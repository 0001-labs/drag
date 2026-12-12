import { problem } from './common';
import { createGrid, type GridDrag, type GridGesture } from '../../src/grid';

const surface = document.querySelector<HTMLElement>('.fixture-surface')!;
const piece = surface.querySelector<HTMLElement>('.fixture-piece')!;
const unit = 20;
let at = { x: 2, y: 2 };
const place = (point: { x: number; y: number }) => {
  piece.style.left = `${point.x * unit}px`;
  piece.style.top = `${point.y * unit}px`;
};
place(at);

const grid = createGrid();
let carrying = false;
const gesture = (): GridGesture => {
  const from = at;
  const to = (drag: GridDrag) => ({ x: Math.max(0, from.x + Math.round(drag.moved.x)), y: Math.max(0, from.y + Math.round(drag.moved.y)) });
  return {
    onStart: (drag) => {
      if (carrying) problem('a_drag_always_ends', 'a second grid drag started before the first ended');
      carrying = true;
      document.documentElement.setAttribute('data-drag-active', drag.input);
    },
    onMove: (drag) => place(to(drag)),
    onDrop: (drag) => { at = to(drag); place(at); carrying = false; document.documentElement.removeAttribute('data-drag-active'); },
    onCancel: () => { place(at); carrying = false; document.documentElement.removeAttribute('data-drag-active'); },
    targets: () => [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 20, y: 10 }],
    announce: (drag, phase) => `Piece ${phase} at ${to(drag).x}, ${to(drag).y}.`,
  };
};

grid.surface({
  element: surface,
  unit: () => unit,
  press: (press) => (press.target === piece ? gesture() : null),
});

document.querySelector('[data-keyboard]')!.addEventListener('click', () => {
  grid.keyboard({ surface, from: at, gesture: gesture() });
});
