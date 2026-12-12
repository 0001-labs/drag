import { problem } from './common';
import { createTiles } from '../../src/tiles';

const surface = document.querySelector<HTMLElement>('.fixture-tiles')!;
for (let index = 0; index < 14; index++) {
  const tile = document.createElement('div');
  tile.className = index % 5 === 2 ? 'fixture-tile fixture-tile--wide' : 'fixture-tile';
  tile.dataset.id = `tile-${index + 1}`;
  tile.textContent = `Tile ${index + 1}`;
  if (index === 3) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Open';
    tile.append(' ', button);
  }
  surface.append(tile);
}
const tiles = () => [...surface.children].filter((child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute('data-id'));
const ids = () => tiles().map((tile) => tile.dataset.id).sort().join();
const before = ids();

createTiles({
  surface,
  tiles,
  arrange: (order) => { for (const tile of order) surface.append(tile); },
  onDrop: (change) => {
    if (tiles().indexOf(change.tile) !== change.to) problem('drop_lands_where_reported', `${change.tile.dataset.id ?? ''} reported at ${change.to}`);
    if (ids() !== before) problem('items_survive_a_drag', 'tiles changed');
  },
});
