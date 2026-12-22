import type { Engine } from './index';

export type Behaviour = { key: string; name: string; rule: string; made: Engine };

const list = [
  ['room', 'Make room', 'The others move out of the way once, straight to where the drop will leave them.', 'sortable'],
  ['beside', 'Beside', 'Dropped at the side of a block, the two share the row as columns.', 'sortable'],
  ['column', 'Column', 'Columns share the row. One that loses its last block closes.', 'sortable'],
  ['along', 'Carry along', 'Whatever is inside travels with it.', 'sortable'],
  ['together', 'Together', 'Selected things travel as one and land side by side in their own order.', 'sortable'],
  ['folder', 'Folder', 'Dropped on another, the two become a folder. The folder goes when its last one leaves.', 'sortable'],
  ['nest', 'Nest', 'Dropped on the middle of a row, it goes inside.', 'sortable'],
  ['copy', 'Copy', 'A shelf hands out new ones and stays as it is.', 'sortable'],
  ['rail', 'Rail', 'Moves along one direction only.', 'sortable'],
  ['marquee', 'Marquee', 'Everything the box touches is selected. Shift adds to it.', 'grid'],
  ['spacer', 'Spacer', 'A gap is a handle. It lands on whole twenties and can close.', 'grid'],
  ['linked', 'Linked gaps', 'One pull changes every gap of the same kind.', 'grid'],
  ['edge', 'Edge', 'An edge changes one side and leaves the other alone.', 'grid'],
  ['shape', 'Keep the shape', 'A corner keeps the proportions as it grows.', 'grid'],
  ['crop', 'Crop', 'The frame moves over the picture and never leaves it.', 'grid'],
  ['divide', 'Divide', 'Two sides share the room, each down to its least width.', 'grid'],
  ['square', 'Whole squares', 'Moves and sizes land on whole squares, whatever a square stands for.', 'grid'],
  ['draw', 'Draw', 'Pull on an empty place and a new one appears there.', 'grid'],
  ['remove', 'Take out', 'Let go outside and it is gone.', 'grid'],
  ['fit', 'Fit in', 'Lands in the nearest free room, right against its neighbour.', 'grid'],
  ['push', 'Push', 'The others make way, and nothing overlaps.', 'tiles'],
  ['swap', 'Swap', 'Two trade places and the rest stay put.', 'tiles'],
  ['guide', 'Guides', 'Holds on to edges and centres nearby. Alt lets go.', 'grid'],
  ['turn', 'Turn', 'Turns about its middle. Shift turns in steps of 15.', 'grid'],
  ['connect', 'Connect', 'A line follows the pointer and joins the two it links.', 'grid'],
  ['trim', 'Trim', 'An end moves in time and stops at its neighbour.', 'grid'],
  ['value', 'Value', 'Distance becomes a number between its limits.', 'grid'],
  ['swipe', 'Swipe', 'Past the mark it goes. Let go before that and it slides back.', 'grid'],
  ['stop', 'Stops', 'Settles at the nearest stop, or where a flick sends it.', 'grid'],
  ['line', 'Insertion line', 'A line shows where it will go.', 'element'],
  ['keys', 'Keys', 'What a hand can do, the keyboard can do, and a screen reader says where it went.', 'elements'],
] as const satisfies readonly (readonly [string, string, string, Engine])[];

export type BehaviourKey = (typeof list)[number][0];

export const behaviours: readonly (Behaviour & { key: BehaviourKey })[] = list.map(([key, name, rule, made]) => ({ key, name, rule, made }));
