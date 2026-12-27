import { createSortable, type SortableController, type SortableOptions, type SortableResult } from '../../src/sortable';
import { lastKey, note, problem, resizedAt, said } from './common';

type ListSpec = { id: string; title: string; items: string[]; axis?: 'vertical' | 'horizontal'; type?: string; locked?: boolean; combine?: boolean; handles?: 'grip' | 'button'; scroller?: boolean; rtl?: boolean };

const prepared = new URLSearchParams(location.search).has('prepared');
const specs: ListSpec[] = [
  { id: 'todo', title: 'To do', items: ['Write the brief', 'Call Mika', 'Read the contract once more before signing it, every page of it', 'Ship the fix', 'Groceries', 'Edit me', 'Write here'] },
  { id: 'doing', title: 'Doing', items: ['Studio day', 'Review the board', 'Plan the trip'], combine: true },
  { id: 'done', title: 'Done', items: [] },
  { id: 'locked', title: 'Locked', items: ['Kept here', 'Only leaves'], locked: true },
  { id: 'grips', title: 'With handles', items: ['Alpha', 'Beta', 'Gamma', 'Delta'], handles: 'grip' },
  { id: 'buttons', title: 'With buttons', items: ['North', 'East', 'South'], handles: 'button' },
  { id: 'long', title: 'Long', items: Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`), scroller: true },
  { id: 'row', title: 'Row', items: Array.from({ length: 12 }, (_, index) => `Chip ${index + 1}`), axis: 'horizontal', type: 'chip' },
  { id: 'rtl', title: 'Right to left', items: ['Alef', 'Bet', 'Gimel', 'Dalet', 'He'], axis: 'horizontal', type: 'letter', rtl: true },
  { id: 'dialog', title: 'In a dialog', items: ['First', 'Second', 'Third'], type: 'dialog' },
];

const lists = new Map<string, HTMLElement>();
const labels = new Map<string, string>();
let captures = 0;
let ends = 0;
let combined = false;
let sortable: SortableController | null = null;

function itemElement(id: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]:not([data-drag-overlay] *)`);
}

function members(list: HTMLElement): HTMLElement[] {
  return [...list.children].filter((child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute('data-id'));
}

function apply(result: SortableResult): void {
  if (result.reason !== 'DROP' || !result.destination) return;
  const element = itemElement(result.draggableId);
  const list = lists.get(result.destination.droppableId);
  if (!element || !list) return;
  const others = members(list).filter((member) => member !== element);
  list.insertBefore(element, others[result.destination.index] ?? null);
}

function verify(result: SortableResult): void {
  const from = said.length;
  setTimeout(() => {
    if (!sortable) return;
    const element = itemElement(result.draggableId);
    const at = result.destination;
    if (!element) {
      problem('items_survive_a_drag', `${result.draggableId} is gone after the drop`);
      return;
    }
    const list = lists.get(at && result.reason === 'DROP' ? at.droppableId : result.source.droppableId);
    if (!list) return;
    const all = members(list);
    const index = all.indexOf(element);
    const expected = at && result.reason === 'DROP' ? at.index : result.source.index;
    if (!result.combine && index !== expected) problem('drop_lands_where_reported', `${result.draggableId} reported at ${expected} in ${list.dataset.list ?? ''}, drawn at ${index}`);
    const spoken = said.slice(from).join(' / ');
    const position = `position ${index + 1} of ${all.length} in ${labels.get(list.dataset.list ?? '') ?? ''}`;
    if (!result.combine && !spoken.includes(position)) problem('announcement_matches_drop', `said "${spoken.slice(0, 120)}", expected "${position}"`);
  }, 0);
}

function start(): SortableController {
  const options: SortableOptions = {
    onBeforeCapture: () => { captures++; },
    onDragStart: (start) => { combined = false; note(`start ${start.draggableId} ${start.mode}`); },
    onDragEnd: (result) => {
      note(`end ${result.draggableId} ${result.reason} ${result.destination ? `${result.destination.droppableId}@${result.destination.index}` : 'none'}`);
      ends++;
      combined = !!result.combine;
      if (!prepared) apply(result);
      verify(result);
    },
    onMovement: (movement) => {
      note(`move ${movement.phase} ${movement.element.dataset.id ?? ''} ${Math.round(movement.x)},${Math.round(movement.y)}`);
      if (movement.phase === 'drop' && !combined && movement.element.checkVisibility() && performance.now() - resizedAt() > 1000) problem('drop_moves_once', `${movement.element.textContent?.trim() ?? ''} moved ${Math.round(movement.x)},${Math.round(movement.y)} after the drop`);
    },
  };
  if (prepared) options.prepareDrop = (result) => { apply(result); return itemElement(result.draggableId); };
  const controller = createSortable(options);
  for (const spec of specs) {
    const list = lists.get(spec.id)!;
    controller.container({
      element: list,
      id: spec.id,
      label: spec.title,
      ...(spec.axis ? { axis: spec.axis } : {}),
      ...(spec.type ? { type: spec.type } : {}),
      ...(spec.locked ? { isDropDisabled: () => true } : {}),
      ...(spec.combine ? { isCombineEnabled: () => true } : {}),
    });
  }
  for (const item of document.querySelectorAll<HTMLElement>('[data-id]')) {
    const spec = specs.find((each) => item.dataset.id?.startsWith(`${each.id}-`));
    const handle = item.querySelector<HTMLElement>('.fixture-grip');
    controller.item({ element: item, id: item.dataset.id!, handle, ...(spec?.type ? { type: spec.type } : {}), ...(handle ? { label: item.dataset.title ?? '' } : {}) });
  }
  return controller;
}

function heading(text: string): HTMLElement {
  const title = document.createElement('h2');
  title.textContent = text;
  return title;
}

function render(): void {
  const main = document.querySelector('main')!;
  const bar = document.createElement('p');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'ds-button';
  toggle.textContent = 'Turn dragging off';
  toggle.addEventListener('click', () => {
    if (sortable) {
      sortable.destroy();
      sortable = null;
      toggle.textContent = 'Turn dragging on';
      const left = [...document.querySelectorAll('[data-drag-handle], [aria-describedby^="0001-drag"]')].map((element) => element.textContent?.trim() ?? '');
      if (left.length) problem('destroy_leaves_no_trace', `${left.length} handle(s) still look draggable after destroy, like "${left[0]}"`);
    } else {
      sortable = start();
      toggle.textContent = 'Turn dragging off';
    }
  });
  const open = document.createElement('button');
  open.type = 'button';
  open.className = 'ds-button';
  open.textContent = 'Open dialog';
  bar.append(toggle, ' ', open);

  const wrap = document.createElement('div');
  wrap.className = 'fixture-lists';
  const rows: HTMLElement[] = [];
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-label', 'Dialog list');
  open.addEventListener('click', () => dialog.showModal());
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'ds-button';
  close.textContent = 'Close';
  close.addEventListener('click', () => dialog.close());

  for (const spec of specs) {
    const section = document.createElement('section');
    section.setAttribute('aria-label', spec.title);
    const list = document.createElement(spec.axis === 'horizontal' ? 'ol' : 'ul');
    list.className = spec.axis === 'horizontal' ? 'fixture-row' : 'fixture-list';
    if (spec.rtl) section.dir = 'rtl';
    list.dataset.list = spec.id;
    list.setAttribute('aria-label', spec.title);
    lists.set(spec.id, list);
    labels.set(spec.id, spec.title);
    spec.items.forEach((title, index) => {
      const item = document.createElement('li');
      item.className = 'fixture-item';
      item.dataset.id = `${spec.id}-${index}`;
      item.dataset.title = title;
      if (spec.handles) {
        const handle = document.createElement(spec.handles === 'button' ? 'button' : 'span');
        handle.className = 'fixture-grip';
        handle.setAttribute('aria-label', `Move ${title}`);
        handle.textContent = '⠿';
        if (handle instanceof HTMLButtonElement) {
          handle.type = 'button';
          handle.addEventListener('click', (event) => {
            if (sortable && event.detail === 0 && lastKey === ' ') problem('keys_do_not_click', `Space on the ${title} handle clicked it`);
          });
        }
        item.append(handle);
      }
      item.append(title);
      if (title === 'Edit me') {
        const input = document.createElement('input');
        input.value = 'typing here';
        input.setAttribute('aria-label', 'Note');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Done';
        item.append(' ', input, ' ', button);
      }
      if (title === 'Write here') {
        const writing = document.createElement('span');
        writing.contentEditable = 'true';
        writing.setAttribute('role', 'textbox');
        writing.setAttribute('aria-label', 'Writing');
        writing.textContent = 'a few words';
        writing.addEventListener('mousedown', (event) => {
          if (!sortable || document.activeElement === writing) return;
          const presses = event.detail;
          setTimeout(() => {
            if (presses === 1 && document.activeElement === writing) problem('one_press_opens_no_writing', 'one press on closed writing put the caret in it');
            if (presses === 2 && document.activeElement !== writing) problem('two_presses_open_writing', 'a double-click left the writing closed');
          }, 0);
        });
        item.append(' ', writing);
      }
      list.append(item);
    });
    if (spec.scroller) {
      const scroller = document.createElement('div');
      scroller.className = 'fixture-scroller';
      scroller.append(list);
      section.append(heading(spec.title), scroller);
    } else {
      section.append(heading(spec.title), list);
    }
    if (spec.id === 'dialog') dialog.append(section, close);
    else if (spec.axis === 'horizontal') rows.push(section);
    else wrap.append(section);
  }

  const loose = document.createElement('p');
  loose.className = 'fixture-item';
  loose.dataset.id = 'loose-0';
  loose.textContent = 'Loose item in no list';
  const spacer = document.createElement('div');
  spacer.className = 'fixture-spacer';
  main.append(bar, ...rows, wrap, loose, spacer, dialog);
}

render();
sortable = start();

setInterval(() => {
  if (!document.documentElement.hasAttribute('data-drag-active') && captures !== ends) {
    problem('every_capture_ends', `onBeforeCapture ran ${captures} times, onDragEnd ${ends}`);
    ends = captures;
  }
}, 1000);
