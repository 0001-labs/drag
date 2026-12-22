import { createTiles } from '../src/tiles';
import type { Cleanup } from '../src/types';
import { all, members, one, slide } from './kit/dom';

const tiles = [
  ['Clock', '<b>07:42</b><span>Tuesday</span>', 'wide ink'], ['Kitchen', '<b>21°</b><span>Kitchen</span>', 'orange'], ['Bus', '<b>4 min</b><span>Bus 12</span>', 'white'],
  ['Rain', '<b>None</b><span>Rain today</span>', 'blue'], ['Coffee', '<b>On</b><span>Coffee</span>', 'white'], ['Song', '<b>Slow elevator</b><span>Playing upstairs</span>', 'wide pink'],
  ['Door', '<b>Shut</b><span>Front door</span>', 'white'], ['Post', '<b>2</b><span>Parcels</span>', 'yellow'], ['Lamps', '<b>3 of 9</b><span>Lamps</span>', 'wide white'],
] as const;

export const markup = `
<div class="modes" role="group" aria-label="When a tile is dropped"><button type="button" aria-pressed="true">Push</button><button type="button" aria-pressed="false">Swap</button></div>
<div class="tiles">${tiles.map(([name, html, look]) => `<div class="tile ${look}" data-id="${name}" tabindex="0" role="group" aria-label="${name}, use the arrows to move">${html}</div>`).join('')}</div>`;

export function start(stage: HTMLElement): Cleanup {
  const surface = one(stage, '.tiles');
  const buttons = all(stage, '.modes button');
  const arrange = (order: readonly HTMLElement[]) => surface.append(...order);
  let isSwapping = false;

  for (const [index, button] of buttons.entries()) button.addEventListener('click', () => {
    isSwapping = index === 1;
    for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
  });

  const controller = createTiles({
    surface,
    tiles: () => members(surface),
    arrange,
    mode: ({ shiftKey }) => shiftKey !== isSwapping ? 'swap' : 'push',
    onStart: (tile) => tile.setAttribute('data-held', ''),
    onDrop: ({ tile }) => tile.removeAttribute('data-held'),
    onCancel: (tile) => tile.removeAttribute('data-held'),
  });

  const onKey = (event: KeyboardEvent) => {
    const way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    const order = members(surface), from = order.indexOf(event.target as HTMLElement);
    if (!way || from < 0 || controller.isCarrying() || !order[from + way]) return;
    event.preventDefault();
    const [tile] = order.splice(from, 1);
    order.splice(from + way, 0, tile);
    slide(order, () => arrange(order));
    tile.focus();
  };
  surface.addEventListener('keydown', onKey);

  return () => { controller.destroy(); surface.removeEventListener('keydown', onKey); };
}
