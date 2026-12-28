import type { Cleanup } from '../src/types';
import { all, clamp, one, scale, slide } from './kit/dom';
import { createHand } from './kit/hand';
import { picture } from './kit/pictures';

const mail = [['Ida', 'The crane is back'], ['Library', 'Two books are waiting'], ['Osk', 'Are we still on for soup?'], ['Port', 'Berth 7 is yours'], ['Mum', 'Look at the dog']];

export const markup = () => `
<div class="phones">
  <div class="phone">
    <h3>Today</h3>
    <ul>${mail.map(([from, line]) => `<li tabindex="0" aria-label="${from}: ${line}. Right for done, left to put away."><span class="under"><i>Done</i><i>Later</i></span><p><b>${from}</b>${line}</p></li>`).join('')}</ul>
    <ds-button control="host" secondary class="again" hidden>Bring them back</ds-button>
  </div>
  <div class="phone map">
    ${picture('pool')}
    <div class="sheet" style="--y:150"><ds-button control="host" class="handle" aria-label="Sheet"></ds-button><h3>Outdoor pool</h3><p>Open until 21:00</p><p>Sauna, two slides and a kiosk with very good chips. The deep end is cold until July.</p><p>Bring a coin for the locker.</p></div>
  </div>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const rowsHand = createHand(stage, { swipe: 'x', touchHold: 60000 });
  const hand = createHand(stage);
  const list = one(stage, 'ul'), again = one(stage, '.again'), sheet = one(stage, '.sheet');
  const rows = all(list, 'li');
  const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pace = { at: 0, time: 0, speed: 0 };
  const measure = (at: number) => {
    const time = performance.now();
    if (time > pace.time) pace = { at, time, speed: (at - pace.at) / (time - pace.time) };
  };
  const flick = () => performance.now() - pace.time < 80 ? pace.speed : 0;

  const settle = (element: HTMLElement, from: string, to: string) => element.animate({ translate: [from, to] }, { duration: isStill ? 0 : 240, easing: 'cubic-bezier(0.2, 0, 0, 1)' }).finished;
  const send = async (row: HTMLElement, way: number, from = '0px') => {
    const front = one(row, 'p');
    row.dataset.way = way > 0 ? 'right' : 'left';
    front.style.translate = `${way * 101}%`;
    await settle(front, from, `${way * 101}%`).catch(() => {});
    slide(all(list, 'li'), () => row.remove());
    front.style.translate = '';
    again.hidden = false;
  };

  for (const row of rows) {
    const front = one(row, 'p');
    rowsHand.grip({
      element: row,
      does: 'swipe',
      start: () => { pace = { at: 0, time: performance.now(), speed: 0 }; },
      move: (x) => {
        measure(x);
        front.style.translate = `${x * scale()}px`;
        row.dataset.way = x > 0 ? 'right' : 'left';
        row.toggleAttribute('data-sure', Math.abs(x) * scale() > row.clientWidth * 0.4);
      },
      end: (kept) => {
        const from = front.style.translate, at = parseFloat(from) || 0;
        const isSure = row.hasAttribute('data-sure') || (Math.abs(flick()) > 0.5 && Math.sign(flick()) === Math.sign(at));
        row.removeAttribute('data-sure');
        if (kept && isSure) { void send(row, Math.sign(at), from); return; }
        front.style.translate = '';
        void settle(front, from, '0px').catch(() => {});
      },
    });
    row.addEventListener('keydown', (event) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!way) return;
      event.preventDefault();
      const next = (row.nextElementSibling ?? row.previousElementSibling) as HTMLElement | null;
      void send(row, way).then(() => (next ?? again).focus());
    });
  }
  again.addEventListener('click', () => {
    list.append(...rows);
    again.hidden = true;
    rows[0].focus({ preventScroll: true });
  });

  const stops = [20, 150, 250];
  const read = () => Number(sheet.style.getPropertyValue('--y'));
  const rest = (to: number, isSmooth = true) => {
    const from = read();
    sheet.style.setProperty('--y', String(to));
    if (isSmooth) void settle(sheet, `0 ${from * scale()}px`, `0 ${to * scale()}px`).catch(() => {});
  };
  const nearest = (y: number) => stops.reduce((best, stop) => Math.abs(stop - y) < Math.abs(best - y) ? stop : best);
  const step = (way: number) => rest(stops[clamp(stops.indexOf(nearest(read())) + way, 0, stops.length - 1)]);
  const handle = one(stage, '.handle');
  let from = 0;
  hand.grip({
    element: handle,
    does: 'stop',
    start: () => { from = read(); pace = { at: 0, time: performance.now(), speed: 0 }; },
    move: (_, y) => {
      measure(y);
      const wanted = from + y, held = clamp(wanted, stops[0], stops.at(-1)!);
      sheet.style.setProperty('--y', String(held + (wanted - held) * 0.25));
    },
    end: (kept) => rest(kept ? nearest(read() + flick() * 160) : from),
    tap: () => step(read() === stops[0] ? 1 : -1),
  });
  handle.addEventListener('keydown', (event) => {
    const way = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    step(way);
  });

  return () => { hand.destroy(); rowsHand.destroy(); };
}
