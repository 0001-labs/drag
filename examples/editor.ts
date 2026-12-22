import { createSortable, type SortableResult } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { all, members, one, place, slide, tell } from './kit/dom';
import { createHand, scale, type Value } from './kit/hand';
import { createMarquee } from './kit/marquee';
import { picture } from './kit/pictures';

const kinds = {
  heading: '<h3>A new heading</h3>',
  text: '<p>Say it in a sentence or two.</p>',
  button: '<span class="action">Read more</span>',
  picture: picture('dunes', 'Hills in evening light'),
  card: '<h4>A new card</h4><p>What it is, and who it is for.</p><small>Free</small>',
} as const;
type Kind = keyof typeof kinds;

const block = (id: string, kind: string, html: string) => `<div class="block" data-id="${id}" data-kind="${kind}" aria-label="${kind}">${html}</div>`;
const card = (id: string, title: string, text: string, price: string) => block(id, 'card', `<h4>${title}</h4><p>${text}</p><small>${price}</small>`);
const figure = (id: string, number: string, label: string) => block(id, 'figure', `<b>${number}</b><p>${label}</p>`);
const section = (name: string, look: string, style: string, ...columns: string[]) =>
  `<section data-id="${name}" data-look="${look}" style="${style}"><h5>${name}</h5><div class="row">${columns.map((blocks) => `<div class="column" style="--gap:20">${blocks}</div>`).join('')}</div></section>`;

export const markup = `
<div class="app" tabindex="-1" style="--nav:180">
  <header>
    <span class="group"><button type="button" data-do="nav" aria-pressed="true">Layers</button><button type="button" data-do="names" aria-pressed="false">Names</button></span>
    <strong>Harbour Pottery</strong>
    <span class="group"><button type="button" data-do="undo" disabled>Undo</button><button type="button" data-do="redo" disabled>Redo</button><button type="button" data-do="phone" aria-pressed="false">Phone</button></span>
  </header>
  <nav>
    <h5>Add</h5>
    <ul class="shelf">${Object.keys(kinds).map((kind) => `<li data-id="new ${kind}">${kind}</li>`).join('')}</ul>
    <h5>Layers</h5>
    <ul class="layers"></ul>
  </nav>
  <i class="edge"></i>
  <div class="canvas"><div class="sheet">
    ${section('Opening', 'lavender', '--top:60;--side:40;--between:40',
      block('title', 'heading', '<h3>Learn to throw.</h3>') + block('lead', 'text', '<p>Six evenings at the wheel. You take home what survives the kiln.</p>') + block('book', 'button', '<span class="action">View classes</span>'),
      block('bowls', 'picture', picture('citrus', 'Two bowls of fruit')))}
    ${section('Classes', 'plain', '--top:60;--side:40;--between:20',
      card('first', 'First evening', 'Clay, a wheel and somebody patient. No experience.', '45'),
      card('six', 'Six evenings', 'From a wobbly cup to a set you would give away.', '240'),
      card('open', 'Open studio', 'Your own shelf and a key to the door.', '90 a month'))}
    ${section('Numbers', 'plain', '--top:40;--side:40;--between:20', figure('wheels', '12', 'Wheels'), figure('kiln', '1 240°', 'In the kiln'), figure('cups', '3 of 5', 'Cups make it'))}
    ${section('Visit', 'grey', '--top:60;--side:40;--between:40',
      block('door', 'picture', picture('harbour', 'A sailing boat in the harbour')),
      block('where', 'heading', '<h3>Behind the boatyard</h3>') + block('hours', 'text', '<p>Thursday to Sunday, 10 to 16. Ring the bell twice, the kiln is loud.</p>'))}
    <div class="guides"></div><i class="insert" hidden></i>
  </div></div>
</div>
<i class="lasso" hidden></i>`;

type Beside = { column: HTMLElement; after: boolean };
type Page = {
  sections: { id: string; style: string; columns: { style: string; blocks: string[] }[] }[];
  blocks: Record<string, { style: string; words: string[] }>;
};

const measures = ['--top', '--side', '--between', '--gap', 'width', 'height'];
const styleOf = ({ style }: HTMLElement) => measures.map((name) => style.getPropertyValue(name)).join('|');
const restyle = ({ style }: HTMLElement, saved: string) => saved.split('|').forEach((value, index) => style.setProperty(measures[index], value));
const wordsOf = (element: HTMLElement) => all(element, 'h3, h4, p, b, small, .action');

export function start(stage: HTMLElement): Cleanup {
  const app = one(stage, '.app'), canvas = one(stage, '.canvas'), sheet = one(stage, '.sheet'), guides = one(stage, '.guides');
  const layers = one(stage, '.layers'), shelf = one(stage, '.shelf'), insert = one(stage, '.insert');
  const listening = new AbortController();
  const { signal } = listening;
  const hand = createHand(stage);
  const sections = new Map(members(sheet).map((element) => [element.dataset.id!, element]));
  const blocks = new Map(all(sheet, '.block').map((element) => [element.dataset.id!, element]));
  const held = new Map<HTMLElement, { id: string; release: Cleanup }>();
  const chosen = new Set<HTMLElement>();
  let carried: HTMLElement[] = [], bundle: { element: HTMLElement; blocks: HTMLElement[]; release: Cleanup } | null = null;
  let beside: Beside | null = null, isCarrying = false, carries = '', made = 0;
  let handles: { element: HTMLElement; release: Cleanup; fit: () => void }[] = [];
  const past: string[] = [], future: string[] = [];

  const inPage = () => all(sheet, '.block');
  const columnsOf = (row: Element) => [...row.children] as HTMLElement[];
  const isStacked = () => getComputedStyle(one(sheet, '.row')).flexDirection === 'column';
  const read = (element: HTMLElement, name: string) => Number(element.style.getPropertyValue(name)) || 0;
  const button = (name: string) => one<HTMLButtonElement>(stage, `[data-do="${name}"]`);

  const choose = (next: Iterable<HTMLElement>) => {
    chosen.clear();
    for (const element of next) chosen.add(element);
    for (const element of blocks.values()) element.toggleAttribute('data-chosen', chosen.has(element));
    for (const row of all(layers, '[data-layer]')) row.toggleAttribute('data-chosen', chosen.has(blocks.get(row.dataset.layer!)!));
  };

  const snapshot = (): string => JSON.stringify({
    sections: members(sheet).map((element) => ({ id: element.dataset.id!, style: styleOf(element), columns: columnsOf(one(element, '.row')).map((column) => ({ style: styleOf(column), blocks: members(column).map(({ dataset }) => dataset.id!) })) })),
    blocks: Object.fromEntries(inPage().map((element) => [element.dataset.id!, { style: styleOf(element), words: wordsOf(element).map(({ textContent }) => textContent ?? '') }])),
  } satisfies Page);
  let now = snapshot();

  const newColumn = (style = '|||20') => {
    const column = document.createElement('div');
    column.className = 'column';
    restyle(column, style);
    return column;
  };

  const restore = (saved: string) => {
    const page = JSON.parse(saved) as Page;
    slide([...blocks.values(), ...sections.values()].filter(({ isConnected }) => isConnected), () => {
      guides.before(...page.sections.map(({ id, style, columns }) => {
        const element = sections.get(id)!;
        restyle(element, style);
        one(element, '.row').replaceChildren(...columns.map((column) => {
          const element = newColumn(column.style);
          element.append(...column.blocks.map((block) => blocks.get(block)!));
          return element;
        }));
        return element;
      }));
      for (const [id, { style, words }] of Object.entries(page.blocks)) {
        const element = blocks.get(id)!;
        restyle(element, style);
        wordsOf(element).forEach((part, index) => { if (part.textContent !== words[index]) part.textContent = words[index]; });
      }
    });
    now = saved;
    refresh();
  };

  const commit = () => {
    const next = snapshot();
    if (next === now) return;
    past.push(now);
    future.length = 0;
    now = next;
    history();
  };
  const history = () => { button('undo').disabled = !past.length; button('redo').disabled = !future.length; };
  const step = (from: string[], to: string[]) => {
    const saved = from.pop();
    if (!saved || isCarrying) return;
    to.push(now);
    restore(saved);
    history();
  };

  const besideAt = (x: number, y: number): Beside | null => {
    if (isStacked()) return null;
    for (const column of all(sheet, '.column')) {
      const box = column.getBoundingClientRect(), near = Math.min(box.width / 6, 40 * scale());
      if (y < box.top || y > box.bottom || x < box.left - near || x > box.right + near) continue;
      const after = x > box.right - near;
      if (!after && x > box.left + near) continue;
      const isAlone = members(column).every((member) => member === bundle?.element || carried.includes(member));
      return isAlone || column.parentElement!.children.length > 3 ? null : { column, after };
    }
    return null;
  };

  const showInsert = () => {
    insert.hidden = !beside;
    if (!beside) return;
    const page = sheet.getBoundingClientRect(), box = beside.column.getBoundingClientRect(), half = read(beside.column.closest('section')!, '--between') * scale() / 2;
    Object.assign(insert.style, { left: `${(beside.after ? box.right + half : box.left - half) - page.left}px`, top: `${box.top - page.top}px`, height: `${box.height}px` });
  };

  const closeColumns = () => {
    for (const row of all(sheet, '.row')) for (const column of columnsOf(row)) if (!members(column).length && row.children.length > 1) {
      column.remove();
      tell(stage, 'column');
    }
  };

  const unbundle = () => {
    if (!bundle) return;
    const { element, blocks, release } = bundle;
    bundle = null;
    release();
    element.replaceWith(...blocks);
  };

  const sortable = createSortable({
    outOfTheWay: { duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    onBeforeCapture: ({ draggableId }) => {
      const element = blocks.get(draggableId);
      if (!element) return;
      if (!chosen.has(element)) choose([element]);
      carried = inPage().filter((other) => chosen.has(other));
      const together = carried.filter((other) => other.parentElement === element.parentElement);
      if (together.length < 2) return;
      const wrap = document.createElement('div');
      wrap.className = 'bundle';
      wrap.dataset.id = draggableId;
      together[0].before(wrap);
      wrap.append(...together);
      for (const other of together) { held.get(other)?.release(); held.delete(other); }
      bundle = { element: wrap, blocks: together, release: sortable.item({ element: wrap, id: draggableId, type: 'block', label: `${carried.length} blocks` }) };
    },
    onPreview: (preview) => {
      for (const element of [preview, ...all(preview, '[data-chosen]')]) element.removeAttribute('data-chosen');
      if (carried.length < 2) return;
      const count = document.createElement('span');
      count.className = 'count';
      count.textContent = String(carried.length);
      preview.append(count);
    },
    onDragStart: ({ type, source }) => {
      isCarrying = true;
      carries = type;
      app.setAttribute('data-carrying', '');
      for (const element of carried) element.toggleAttribute('data-along', carried.length > 1 && element.parentElement !== bundle?.element);
      tell(stage, type !== 'block' ? 'along' : source.droppableId === 'shelf' ? 'copy' : carried.length > 1 ? 'together' : 'room');
    },
    stay: ({ x, y }) => {
      const was = !!beside;
      beside = carries === 'block' ? besideAt(x, y) : null;
      if (was !== !!beside) tell(stage, beside ? 'beside' : carried.length > 1 ? 'together' : 'room');
      showInsert();
      return !!beside;
    },
    prepareDrop: drop,
    onDragEnd: () => {
      unbundle();
      for (const element of carried) element.removeAttribute('data-along');
      isCarrying = false;
      beside = null;
      carried = [];
      carries = '';
      app.removeAttribute('data-carrying');
      showInsert();
      refresh();
      commit();
      tell(stage, null);
    },
  });

  function drop({ draggableId, type, source, destination, reason }: SortableResult): HTMLElement | null {
    const isDropped = reason === 'DROP' && (!!beside || (!!destination && destination.droppableId !== 'shelf' && (type !== 'block' || !!columnOf(destination.droppableId))));
    if (type === 'layer') {
      const element = sections.get(draggableId.slice(6))!;
      if (isDropped) slide(members(sheet), () => place(element, sheet, destination!.index));
      drawLayers();
      return one(layers, `[data-id="${CSS.escape(draggableId)}"]`);
    }
    if (type === 'section') {
      const element = sections.get(draggableId)!;
      if (isDropped) place(element, sheet, destination!.index);
      return element;
    }
    const isNew = source.droppableId === 'shelf';
    if (!isDropped) { unbundle(); return isNew ? one(shelf, `[data-id="${draggableId}"]`) : blocks.get(draggableId)!; }
    const moving = isNew ? add(draggableId.slice(4) as Kind) : bundle?.element ?? blocks.get(draggableId)!;
    let column = destination ? columnOf(destination.droppableId) ?? null : null;
    if (beside) {
      column = newColumn();
      beside.column[beside.after ? 'after' : 'before'](column);
      column.append(moving);
    } else place(moving, column!, destination!.index);
    const others = bundle ? carried.filter((element) => !bundle!.blocks.includes(element)) : carried.filter((element) => element !== moving);
    const first = bundle?.blocks[0] ?? moving;
    const last = bundle?.blocks.at(-1) ?? moving;
    unbundle();
    last.after(...others);
    closeColumns();
    if (isNew) choose([moving]);
    return first;
  }

  const columnOf = (id: string) => [...held].find(([, entry]) => entry.id === id)?.[0];

  function add(kind: Kind): HTMLElement {
    const id = `${kind}-${++made}`;
    const holder = document.createElement('div');
    holder.innerHTML = block(id, kind, kinds[kind]);
    const element = holder.firstElementChild as HTMLElement;
    blocks.set(id, element);
    return element;
  }

  function hold(): void {
    for (const [element, { release }] of held) if (!element.isConnected) { release(); held.delete(element); }
    for (const column of all(sheet, '.column')) if (!held.has(column)) {
      const id = `column-${++made}`;
      held.set(column, { id, release: sortable.container({ element: column, id, type: 'block', label: 'Column' }) });
    }
    for (const element of inPage()) if (!held.has(element)) {
      const id = element.dataset.id!;
      held.set(element, { id, release: sortable.item({ element, id, type: 'block', label: element.dataset.kind!, canDrag: () => !element.querySelector('[contenteditable]') }) });
    }
  }

  let layerItems: Cleanup[] = [];
  function drawLayers(): void {
    for (const release of layerItems) release();
    layers.innerHTML = members(sheet).map((element) => `<li data-id="layer ${element.dataset.id}"><span>${element.dataset.id}</span>${all(element, '.block').map(({ dataset }) => `<button type="button" data-layer="${dataset.id}">${dataset.kind}</button>`).join('')}</li>`).join('');
    layerItems = members(layers).map((element) => sortable.item({ element, id: element.dataset.id!, type: 'layer', handle: one(element, 'span'), label: element.dataset.id!.slice(6) }));
    choose([...chosen].filter(({ isConnected }) => isConnected));
  }

  function guide(kind: string, args: Omit<Value, 'handle'>, box: () => [number, number, number, number], peers = ''): void {
    const element = document.createElement('i');
    element.dataset.guide = kind;
    element.dataset.axis = args.axis;
    element.dataset.peers = peers;
    guides.append(element);
    const fit = () => {
      const page = sheet.getBoundingClientRect(), [left, top, right, bottom] = box();
      Object.assign(element.style, { left: `${left - page.left}px`, top: `${top - page.top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
    };
    const show: Value['show'] = (value, done) => {
      args.show(value, done);
      for (const other of handles) {
        other.fit();
        if (peers && other.element.dataset.peers === peers) other.element.toggleAttribute('data-shown', !done);
      }
      if (done) commit();
    };
    handles.push({ element, fit, release: hand.value({ ...args, show, handle: element }) });
    fit();
  }

  function drawGuides(): void {
    for (const { element, release } of handles) { release(); element.remove(); }
    handles = [];
    let count = 0;
    const spacing = (element: HTMLElement, name: string, label: string, axis: 'x' | 'y', rest: Partial<Value> = {}): Omit<Value, 'handle'> => ({
      does: 'spacer', label, axis, step: 20, leap: 40, max: 160, reset: read(element, name),
      get: () => read(element, name), show: (value) => element.style.setProperty(name, String(value)), ...rest,
    });
    for (const element of members(sheet)) {
      const name = element.dataset.id!, row = one(element, '.row'), columns = columnsOf(row), peers = `padding-${name}`;
      const outer = () => element.getBoundingClientRect(), inner = () => row.getBoundingClientRect();
      const widest = () => Math.max(read(element, '--side'), 160);
      guide('space', spacing(element, '--top', `${name}, space above and below`, 'y'), () => [outer().left, outer().top, outer().right, inner().top], peers);
      guide('space', spacing(element, '--top', `${name}, space below and above`, 'y'), () => [outer().left, inner().bottom, outer().right, outer().bottom], peers);
      guide('space', spacing(element, '--side', `${name}, space at the left and right`, 'x', { max: widest }), () => [outer().left, inner().top, inner().left, inner().bottom], `${peers}-side`);
      guide('space', spacing(element, '--side', `${name}, space at the right and left`, 'x', { max: widest, gain: -1 }), () => [inner().right, inner().top, outer().right, inner().bottom], `${peers}-side`);
      columns.slice(1).forEach((column, index) => {
        const isDown = isStacked(), previous = columns[index];
        guide('space', spacing(element, '--between', `${name}, space between columns`, isDown ? 'y' : 'x', { does: 'linked' }), () => {
          const a = previous.getBoundingClientRect(), b = column.getBoundingClientRect();
          return isDown ? [a.left, a.bottom, a.right, b.top] : [a.right, inner().top, b.left, inner().bottom];
        }, `between-${name}`);
      });
      for (const column of columns) {
        const group = `column-${++count}`;
        members(column).slice(1).forEach((below, index) => {
          const above = members(column)[index];
          guide('space', spacing(column, '--gap', `Space above ${below.dataset.kind}`, 'y', { does: 'linked' }), () => {
            const a = above.getBoundingClientRect(), b = below.getBoundingClientRect(), own = column.getBoundingClientRect();
            return [own.left, a.bottom, own.right, b.top];
          }, group);
        });
      }
    }
    for (const element of all(sheet, '[data-kind="picture"]')) drawSize(element);
  }

  function drawSize(element: HTMLElement): void {
    const box = () => element.getBoundingClientRect(), own = () => element.parentElement!.getBoundingClientRect();
    const width = () => Math.round(box().width / scale()), height = () => Math.round(box().height / scale());
    const show = (name: string, value: number) => element.style.setProperty(name, `calc(${value} * var(--px))`);
    const thick = () => 6 * scale();
    guide('size', { does: 'edge', label: 'Picture width', axis: 'x', step: 20, leap: 100, min: 20, max: () => own().width / scale(), get: width, show: (value) => show('width', value) },
      () => [box().right - thick(), box().top, box().right, box().bottom - 3 * thick()]);
    guide('size', { does: 'edge', label: 'Picture height', axis: 'y', step: 20, leap: 100, min: 60, max: 600, get: height, show: (value) => show('height', value) },
      () => [box().left, box().bottom - thick(), box().right - 3 * thick(), box().bottom]);
    let from = { w: 1, h: 1 };
    const corner = document.createElement('i');
    corner.dataset.guide = 'corner';
    guides.append(corner);
    const fit = () => {
      const page = sheet.getBoundingClientRect(), edge = box();
      Object.assign(corner.style, { left: `${edge.right - page.left}px`, top: `${edge.bottom - page.top}px` });
    };
    let before = styleOf(element);
    const release = hand.grip({
      element: corner,
      does: 'shape',
      start: () => { from = { w: width(), h: height() }; before = styleOf(element); },
      move: (x, y, { shift }) => {
        const w = Math.min(Math.max(from.w + x, 20), own().width / scale());
        show('width', w);
        show('height', Math.min(Math.max(shift ? from.h + y : from.h * w / from.w, 60), 600));
        corner.dataset.value = `${width()} × ${height()}`;
        for (const other of handles) other.fit();
      },
      end: (isKept) => {
        delete corner.dataset.value;
        if (!isKept) restyle(element, before);
        for (const other of handles) other.fit();
        commit();
      },
    });
    handles.push({ element: corner, release, fit });
    fit();
  }

  function refresh(): void {
    hold();
    drawLayers();
    drawGuides();
  }

  sortable.container({ element: sheet, id: 'page', type: 'section', label: 'Page' });
  sortable.container({ element: layers, id: 'layers', type: 'layer', label: 'Layers' });
  sortable.container({ element: shelf, id: 'shelf', type: 'block', label: 'Blocks to add', still: true, isDropDisabled: () => true });
  for (const [id, element] of sections) sortable.item({ element, id, type: 'section', handle: one(element, 'h5'), label: id });
  for (const element of members(shelf)) sortable.item({ element, id: element.dataset.id!, type: 'block', label: element.dataset.id! });

  hand.grip({
    element: canvas,
    does: 'marquee',
    press: ({ target }) => !target?.closest('.block, h5, [data-guide]'),
    ...createMarquee({ stage, ground: canvas, box: one(stage, '.lasso'), items: inPage, chosen: () => chosen, choose }),
    tap: () => choose([]),
  });
  hand.value({
    handle: one(stage, '.edge'), does: 'divide', role: 'separator', label: 'Layers and page', axis: 'x', step: 20, leap: 40, min: 120, max: 280, reset: 180,
    get: () => read(app, '--nav'), show: (value) => { app.style.setProperty('--nav', String(value)); for (const { fit } of handles) fit(); },
  });

  const press = (name: string, change: (on: boolean) => void) => button(name).addEventListener('click', () => {
    const on = button(name).getAttribute('aria-pressed') !== 'true';
    button(name).setAttribute('aria-pressed', String(on));
    change(on);
  }, { signal });
  press('nav', (on) => app.toggleAttribute('data-folded', !on));
  press('names', (on) => app.toggleAttribute('data-names', on));
  press('phone', (on) => { app.toggleAttribute('data-phone', on); refresh(); });
  button('undo').addEventListener('click', () => step(past, future), { signal });
  button('redo').addEventListener('click', () => step(future, past), { signal });

  layers.addEventListener('click', ({ target, shiftKey }) => {
    const element = blocks.get((target as Element).closest<HTMLElement>('[data-layer]')?.dataset.layer ?? '');
    if (!element) return;
    choose(shiftKey ? new Set([...chosen, element]) : [element]);
    element.scrollIntoView({ block: 'nearest' });
  }, { signal });

  sheet.addEventListener('click', ({ target, shiftKey }) => {
    const element = (target as Element).closest<HTMLElement>('.block');
    if (!element || element.querySelector('[contenteditable]')) return;
    const next = new Set(shiftKey ? chosen : []);
    if (!next.delete(element)) next.add(element);
    choose(next);
  }, { signal });

  sheet.addEventListener('dblclick', ({ target }) => {
    const words = (target as Element).closest<HTMLElement>('h3, h4, p, b, small, .action');
    if (!words) return;
    words.contentEditable = 'plaintext-only';
    words.focus();
    getSelection()?.selectAllChildren(words);
    words.addEventListener('blur', () => { words.removeAttribute('contenteditable'); for (const { fit } of handles) fit(); commit(); }, { once: true });
  }, { signal });

  app.addEventListener('keydown', (event) => {
    const { target, key } = event, isWriting = target instanceof HTMLElement && target.isContentEditable;
    if (isWriting) { if (key === 'Escape' || key === 'Enter') { event.preventDefault(); target.blur(); } event.stopPropagation(); return; }
    if (isCarrying) return;
    if ((event.metaKey || event.ctrlKey) && key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) step(future, past); else step(past, future); }
    else if ((event.metaKey || event.ctrlKey) && key.toLowerCase() === 'a') { event.preventDefault(); choose(inPage()); }
    else if (key === 'Escape') choose([]);
    else if ((key === 'Delete' || key === 'Backspace') && chosen.size) {
      event.preventDefault();
      const gone = [...chosen];
      choose([]);
      slide(inPage(), () => { for (const element of gone) element.remove(); closeColumns(); });
      refresh();
      commit();
      tell(stage, null);
      app.focus({ preventScroll: true });
    }
  }, { signal, capture: true });

  const watch = new ResizeObserver(() => { if (!isCarrying) for (const { fit } of handles) fit(); });
  watch.observe(sheet);
  for (const row of all(sheet, '.row')) watch.observe(row);

  refresh();
  return () => {
    listening.abort();
    watch.disconnect();
    for (const { release } of handles) release();
    guides.replaceChildren();
    hand.destroy();
    sortable.destroy();
  };
}
