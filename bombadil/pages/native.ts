import { note, problem } from './common';
import { draggable, dropTargetForElements, monitorForElements } from '../../src/element';

const columns = [
  { id: 'inbox', label: 'Inbox, sticky', sticky: true, open: true, cards: ['Reply to Mika', 'Book the room', 'Pay the invoice'] },
  { id: 'later', label: 'Later', sticky: false, open: true, cards: ['Paint the fence', 'Sort the photos'] },
  { id: 'never', label: 'Never, closed', sticky: false, open: false, cards: ['Learn the oboe'] },
];
const host = document.querySelector<HTMLElement>('.fixture-columns')!;
const sticky = new Set<Element>();
let current: Element[] = [];
let before: Element[] = [];

for (const column of columns) {
  const section = document.createElement('section');
  section.className = 'fixture-column';
  section.dataset.list = column.id;
  section.dataset.target = '';
  const heading = document.createElement('h2');
  heading.textContent = column.label;
  section.append(heading);
  if (column.sticky) sticky.add(section);
  for (const text of column.cards) {
    const card = document.createElement('div');
    card.className = 'fixture-card';
    card.dataset.id = text.toLowerCase().replaceAll(' ', '-');
    card.dataset.target = '';
    card.textContent = text;
    section.append(card);
    draggable({ element: card, getData: () => ({ id: card.dataset.id }) });
    dropTargetForElements({ element: card, getData: () => ({ card: card.dataset.id }) });
  }
  dropTargetForElements({
    element: section,
    canDrop: () => column.open,
    getIsSticky: () => column.sticky,
    getData: () => ({ column: column.id }),
  });
  host.append(section);
}

const ids = () => [...host.querySelectorAll<HTMLElement>('.fixture-card')].map((card) => card.dataset.id).sort().join();
const all = ids();

monitorForElements({
  onDragStart: ({ location }) => { current = location.current.dropTargets.map((target) => target.element); },
  onDropTargetChange: ({ location }) => {
    current = location.current.dropTargets.map((target) => target.element);
    note(`targets ${current.map((element) => (element as HTMLElement).dataset.list ?? (element as HTMLElement).dataset.id).join(' ')}`);
  },
  onDrop: ({ source, location }) => {
    const card = source.element;
    const column = location.current.dropTargets.map((target) => target.element).find((element) => element.classList.contains('fixture-column'));
    const over = location.current.dropTargets.map((target) => target.element).find((element) => element.classList.contains('fixture-card'));
    if (column && over !== card) column.insertBefore(card, over && over.parentElement === column ? over : null);
    current = [];
    if (ids() !== all) problem('items_survive_a_drag', 'cards changed');
  },
});

addEventListener('dragover', () => { before = current; }, true);
addEventListener('dragover', (event) => {
  const offered = event.defaultPrevented;
  if (offered !== current.length > 0) problem('drop_is_offered_only_over_targets', `${offered ? 'offered' : 'refused'} a drop with ${current.length} targets under the pointer`);
  const under = document.elementFromPoint(event.clientX, event.clientY);
  if (under?.closest('[data-target]')) return;
  const left = before.find((element) => sticky.has(element) && element.isConnected);
  if (left && !current.includes(left)) problem('sticky_targets_stay', `left ${(left as HTMLElement).dataset.list ?? ''} for a gap and it let go`);
});
