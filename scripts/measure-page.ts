import { defineDragElements } from '../src/elements';
import { draggable, dropTargetForElements } from '../src/element';
import { createSortable, type SortableController } from '../src/sortable';
import { createTiles } from '../src/tiles';

const evaluated = performance.now();
const readings: Record<string, number[]> = {};
const query = new URLSearchParams(location.search);
const rounds = Number(query.get('rounds') ?? 12);
const host = document.querySelector('main')!;

const settle = () => host.getBoundingClientRect().height + (document.querySelector('[data-drag-preview]')?.getBoundingClientRect().left ?? 0);
const frame = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done)));
const rest = async () => { for (let count = 0; count < 4; count++) await frame(); };

function time(name: string, work: () => void): void {
  settle();
  const start = performance.now();
  work();
  settle();
  (readings[name] ??= []).push(performance.now() - start);
}

function pointer(target: Element, type: string, x: number, y: number): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
}

function make(tag: string, className: string, parent: Element, text = ''): HTMLElement {
  const element = document.createElement(tag);
  element.className = className;
  if (text) element.textContent = text;
  parent.append(element);
  return element;
}

function card(parent: Element, label: string, lines: number): HTMLElement {
  const element = make('li', 'card', parent);
  make('strong', 'title', element, label);
  for (let line = 0; line < lines; line++) {
    const row = make('p', 'line', element);
    make('span', 'dot', row);
    make('em', 'word', row, `Line ${line}`);
  }
  return element;
}

const middle = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

type Board = { lists: HTMLElement[]; items: HTMLElement[]; wrap: HTMLElement };

function board(columns: number, rows: number, lines: number): Board {
  const wrap = make('div', 'board', make('div', 'scroller', make('div', 'shell', host)));
  const lists: HTMLElement[] = [], items: HTMLElement[] = [];
  for (let column = 0; column < columns; column++) {
    const list = make('ul', 'list', make('section', 'column', wrap));
    lists.push(list);
    for (let row = 0; row < rows; row++) items.push(card(list, `Card ${column} ${row}`, lines));
  }
  return { lists, items, wrap };
}

function register(controller: SortableController, { lists, items }: Board): void {
  lists.forEach((element, index) => controller.container({ element, id: `list-${index}` }));
  items.forEach((element, index) => controller.item({ element, id: `item-${index}` }));
}

async function sortable(name: string, columns: number, rows: number, lines: number, prepared: boolean): Promise<void> {
  const made = board(columns, rows, lines);
  let controller!: SortableController;
  const byId = new Map(made.items.map((element, index) => [`item-${index}`, element]));
  const start = () => createSortable({
    drop: { minDuration: 0, maxDuration: 0, easing: 'linear' },
    ...(prepared ? {
      onMovement: () => {},
      prepareDrop: ({ draggableId, destination }) => {
        const element = byId.get(draggableId)!;
        if (!destination) return element;
        const list = made.lists[Number(destination.droppableId.slice(5))];
        element.remove();
        list.insertBefore(element, list.children[destination.index] ?? null);
        return element;
      },
    } : {}),
  });
  for (let round = 0; round < rounds; round++) {
    controller?.destroy();
    time(`${name}: start`, () => { controller = start(); register(controller, made); });
    await rest();
    const home = round % Math.min(2, columns), list = made.lists[home], source = list.children[1], from = middle(source);
    pointer(source, 'pointerdown', from.x, from.y);
    time(`${name}: lift`, () => pointer(source, 'pointermove', from.x, from.y + 6));
    await frame();
    for (let step = 0; step < 10; step++) {
      time(`${name}: move`, () => pointer(source, 'pointermove', from.x + (step % 2), from.y + 6 + (step % 3)));
      if (step % 5 === 4) await frame();
    }
    const pitch = source.getBoundingClientRect().height + 4;
    for (let place = 1; place <= 3; place++) {
      time(`${name}: change place`, () => pointer(source, 'pointermove', from.x, from.y + pitch * place));
      await frame();
    }
    if (columns > 1) {
      const other = middle(made.lists[(home + 1) % columns]);
      time(`${name}: change list`, () => pointer(source, 'pointermove', other.x, from.y + pitch * 2));
      await frame();
    }
    time(`${name}: drop`, () => pointer(source, 'pointerup', from.x, from.y + pitch * 3));
    while (controller.isDragging()) await frame();
    await rest();
  }
  controller.destroy();
  host.replaceChildren();
}

async function tiles(count: number): Promise<void> {
  const surface = make('div', 'tiles', make('div', 'scroller', host));
  const all = Array.from({ length: count }, (_, index) => make('div', 'tile', surface, String(index)));
  let order = [...all];
  const controller = createTiles({ surface, tiles: () => order, arrange: (next) => { order = [...next]; next.forEach((tile, index) => { tile.style.order = String(index); }); } });
  for (let round = 0; round < rounds; round++) {
    const tile = order[2], from = middle(tile);
    pointer(tile, 'pointerdown', from.x, from.y);
    time('tiles: lift', () => pointer(tile, 'pointermove', from.x + 6, from.y));
    await frame();
    for (let step = 0; step < 10; step++) time('tiles: move', () => pointer(tile, 'pointermove', from.x + 6 + (step % 2), from.y + (step % 3)));
    for (let place = 1; place <= 3; place++) {
      const next = middle(order[2 + place]);
      time('tiles: change place', () => pointer(tile, 'pointermove', next.x, next.y));
      await frame();
    }
    time('tiles: drop', () => pointer(tile, 'pointerup', from.x, from.y));
    await rest();
  }
  controller.destroy();
  host.replaceChildren();
}

async function native(count: number): Promise<void> {
  const list = make('ul', 'list', host);
  const items = Array.from({ length: count }, (_, index) => card(list, `Native ${index}`, 0));
  const fire = (target: Element, type: string, x: number, y: number, dataTransfer: DataTransfer) => target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, clientX: x, clientY: y, view: window }));
  let cleanups: Array<() => void> = [];
  for (let round = 0; round < rounds; round++) {
    for (const cleanup of cleanups) cleanup();
    time('native: start', () => { cleanups = [dropTargetForElements({ element: list }), ...items.flatMap((element) => [draggable({ element }), dropTargetForElements({ element })])]; });
    const source = items[count - 1], data = new DataTransfer();
    time('native: lift', () => { for (let again = 0; again < 20; again++) { fire(source, 'dragstart', 20, 20, data); fire(source, 'dragend', 20, 20, data); } });
    fire(source, 'dragstart', 20, 20, data);
    time('native: move', () => { for (let step = 0; step < 100; step++) fire(items[3], 'dragover', 30, 30 + (step % 2), data); });
    fire(source, 'dragend', 20, 20, data);
    await frame();
  }
  for (const cleanup of cleanups) cleanup();
  host.replaceChildren();
}

async function elements(count: number): Promise<void> {
  defineDragElements();
  const list = document.createElement('drag-list');
  for (let index = 0; index < count; index++) {
    const item = document.createElement('drag-item');
    item.setAttribute('value', String(index));
    item.append(document.createElement('drag-handle'), `Element ${index}`);
    list.append(item);
  }
  time('elements: start', () => host.append(list));
  await rest();
  for (let round = 0; round < rounds; round++) {
    const handle = list.items[5].handle!;
    const start = performance.now();
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    await Promise.resolve();
    settle();
    (readings['elements: reorder'] ??= []).push(performance.now() - start);
    await frame();
  }
  host.replaceChildren();
}

const scenarios: Record<string, () => Promise<void>> = {
  board: () => sortable('board of 480', 12, 40, 3, false),
  prepared: () => sortable('board of 480 with prepareDrop', 12, 40, 3, true),
  list: () => sortable('list of 1000', 1, 1000, 0, true),
  rich: () => sortable('rich card', 2, 8, 60, false),
  tiles: () => tiles(120),
  native: () => native(500),
  elements: () => elements(300),
};

async function main(): Promise<void> {
  readings['page: load script'] = [evaluated - Number((window as Window & { began?: number }).began)];
  await frame();
  await scenarios[query.get('scenario') ?? 'board']();
}

const failure = await main().then(() => null, (error: unknown) => String(error instanceof Error ? error.stack : error));
const next = await fetch('/readings', { method: 'POST', body: JSON.stringify({ build: query.get('build'), scenario: query.get('scenario'), readings, failure }) });
const { url } = await next.json() as { url: string | null };
if (url) location.href = url;
