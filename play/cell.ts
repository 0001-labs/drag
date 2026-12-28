import type { Cell } from './board';

export const cellClass = (cell: Cell) => `play-cell play-cell--${cell.kind}`;
