import { createGrid, type GridDrag, type GridGesture } from '../src/grid';
import type { Cleanup } from '../src/types';
import { all, clamp, one } from './kit/dom';
import { named } from './kit/grid';

type Plan = { day: number; from: number; long: number };

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], first = 8, hours = 9, quarters = hours * 4;
const plans: readonly (readonly [string, string, number, number, number])[] = [
  ['Stand-up', 'yellow', 0, 4, 2], ['Clay class', 'pink', 0, 20, 8], ['Dentist', 'peach', 1, 8, 4], ['Lunch with Ana', 'yellow', 2, 16, 5], ['Paint the door', 'lavender', 2, 6, 6], ['Swim', 'lavender', 3, 2, 4], ['Read proofs', 'pink', 3, 18, 10], ['Pack', 'peach', 4, 26, 6],
];
const plan = (name: string, colour: string, day: number, from: number, long: number) => `<div class="plan" data-colour="${colour}" tabindex="0" role="button" aria-label="${name}" style="--day:${day};--from:${from};--long:${long}"><b>${name}</b><time></time><i></i></div>`;

export const markup = () => `
<div class="week" style="--quarters:${quarters}">
  <div class="days">${days.map((day, index) => `<p>${day} ${index + 3}</p>`).join('')}</div>
  <div class="hours">${Array.from({ length: hours }, (_, index) => `<span>${first + index}</span>`).join('')}</div>
  <div class="sheet">${plans.map((args) => plan(...args)).join('')}</div>
</div>`;

const clock = (quarter: number) => `${first + Math.floor(quarter / 4)}:${String((quarter % 4) * 15).padStart(2, '0')}`;

export function start(stage: HTMLElement): Cleanup {
  const sheet = one(stage, '.sheet');
  const grid = createGrid();
  const tall = () => sheet.clientHeight / quarters, wide = () => sheet.clientWidth / days.length;
  const read = (item: HTMLElement): Plan => {
    const get = (name: string) => Number(item.style.getPropertyValue(`--${name}`));
    return { day: get('day'), from: get('from'), long: get('long') };
  };

  const layOut = () => days.forEach((_, day) => {
    const today = all(sheet, '.plan').filter((item) => read(item).day === day).sort((a, b) => read(a).from - read(b).from);
    let group: HTMLElement[] = [], lanes: number[] = [];
    const close = () => { for (const item of group) item.style.setProperty('--lanes', String(lanes.length)); group = []; lanes = []; };
    for (const item of today) {
      const { from, long } = read(item);
      if (lanes.every((end) => end <= from)) close();
      const free = lanes.findIndex((end) => end <= from), lane = free < 0 ? lanes.length : free;
      lanes[lane] = from + long;
      item.style.setProperty('--lane', String(lane));
      group.push(item);
    }
    close();
  });
  const put = (item: HTMLElement, { day, from, long }: Plan) => {
    item.style.setProperty('--day', String(day));
    item.style.setProperty('--from', String(from));
    item.style.setProperty('--long', String(long));
    item.toggleAttribute('data-short', long < 4);
    one(item, 'time').textContent = `${clock(from)} – ${clock(from + long)}`;
    layOut();
  };

  const dayAt = (x: number) => clamp(Math.floor((x * tall()) / wide()), 0, days.length - 1);
  const daysMoved = (drag: GridDrag) => drag.input === 'keyboard' ? drag.moved.x : dayAt(drag.point.x) - dayAt(drag.origin.x);
  const change = (item: HTMLElement, to: (was: Plan, drag: GridDrag) => Plan, isNew = false): GridGesture => {
    const was = read(item);
    return {
      onStart: () => { sheet.append(item); item.setAttribute('data-held', ''); },
      onMove: (drag) => put(item, to(was, drag)),
      onDrop: () => { item.removeAttribute('data-held'); item.focus({ preventScroll: true }); },
      onCancel: () => {
        item.removeAttribute('data-held');
        if (isNew) { item.remove(); layOut(); } else put(item, was);
      },
      announce: (drag, phase) => {
        const { day, from, long } = phase === 'cancel' ? was : to(was, drag);
        return `${days[day]}, ${clock(from)} to ${clock(from + long)}.`;
      },
    };
  };
  const move = (item: HTMLElement) => change(item, (was, drag) => ({
    ...was, day: clamp(was.day + daysMoved(drag), 0, days.length - 1), from: clamp(was.from + drag.moved.y, 0, quarters - was.long),
  }));
  const stretch = (item: HTMLElement, isNew = false) => change(item, (was, drag) => ({ ...was, long: clamp(was.long + drag.moved.y, 1, quarters - was.from) }), isNew);

  grid.surface({
    element: sheet,
    unit: tall,
    press: ({ target, point }) => {
      const item = target?.closest<HTMLElement>('.plan');
      if (item) return target!.closest('i') ? named(stage, 'edge', stretch(item)) : named(stage, 'square', move(item));
      const holder = document.createElement('template');
      holder.innerHTML = plan('New plan', 'green', dayAt(point.x), clamp(Math.floor(point.y), 0, quarters - 1), 1);
      return named(stage, 'draw', stretch(holder.content.firstElementChild as HTMLElement, true));
    },
  });

  const onKey = (event: KeyboardEvent) => {
    const item = (event.target as Element).closest<HTMLElement>('.plan');
    if (!item || grid.isDragging()) return;
    if (event.key === 'Delete' || event.key === 'Backspace') { item.remove(); layOut(); }
    if (event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    const { day, from } = read(item);
    grid.keyboard({ surface: sheet, from: { x: day, y: from }, gesture: named(stage, 'square', move(item)) });
  };
  sheet.addEventListener('keydown', onKey);

  for (const item of all(sheet, '.plan')) put(item, read(item));
  return () => { grid.destroy(); sheet.removeEventListener('keydown', onKey); };
}
