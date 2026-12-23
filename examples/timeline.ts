import type { Cleanup } from '../src/types';
import { all, clamp, one, scale, slide } from './kit/dom';
import { createHand } from './kit/hand';
import { picture, type Scene } from './kit/pictures';

type Clip = { start: number; length: number };

const total = 60, frame = 1 / 25;
const clips: readonly (readonly [string, number, number, number, Scene | 'sound'])[] = [
  ['Moon', 1, 3, 9, 'moon'], ['Stairs', 1, 24, 8, 'stairs'], ['Tower', 0, 9, 8, 'tower'], ['Harbour', 1, 34, 12, 'harbour'], ['Dunes', 0, 43, 11, 'dunes'],
  ['Footsteps', 2, 3, 27, 'sound'], ['Gulls', 2, 34, 20, 'sound'],
];
export const markup = () => {
  const wave = `<svg viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true"><path d="${Array.from({ length: 100 }, (_, index) => { const tall = 2 + Math.abs(Math.sin(index * 1.7) * Math.cos(index * 0.31)) * 8; return `M${index * 2 + 1} ${10 - tall}V${10 + tall}`; }).join('')}" stroke="currentColor" stroke-width="1"/></svg>`;
  const clip = ([name, , start, length, kind]: (typeof clips)[number]) => `<div class="clip" data-id="${name}" data-kind="${kind === 'sound' ? 'sound' : 'picture'}" data-scene="${kind}" tabindex="0" role="group" aria-label="${name}" style="--start:${start};--length:${length}">${kind === 'sound' ? wave : ''}<span>${name}</span><i data-end="head"></i><i data-end="tail"></i></div>`;
  return `
<div class="editor">
  <div class="screen">${clips.filter(([, , , , kind]) => kind !== 'sound').map(([, , , , kind]) => `<div data-shot="${kind}" hidden>${picture(kind as Scene)}</div>`).join('')}<output></output></div>
  <div class="time">
    <div class="ruler">${Array.from({ length: total / 10 }, (_, index) => `<span>0:${String(index * 10).padStart(2, '0')}</span>`).join('')}</div>
    ${['Over', 'Picture', 'Sound'].map((name, track) => `<div class="track" data-track="${track}" aria-label="${name}">${clips.filter((entry) => entry[1] === track).map(clip).join('')}</div>`).join('')}
    <i class="playhead" style="--at:12"></i>
  </div>
</div>`;
};

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const time = one(stage, '.time'), playhead = one(stage, '.playhead');
  const tracks = all(stage, '.track');
  const seconds = (x: number) => (x * scale() * total) / time.clientWidth;
  const read = (item: HTMLElement): Clip => ({ start: Number(item.style.getPropertyValue('--start')), length: Number(item.style.getPropertyValue('--length')) });
  const now = () => Number(playhead.style.getPropertyValue('--at'));

  const show = () => {
    const at = now();
    const shot = all(stage, '.track:not([data-track="2"]) .clip').find((item) => { const { start, length } = read(item); return at >= start && at < start + length; });
    for (const picture of all(stage, '[data-shot]')) picture.hidden = picture.dataset.shot !== shot?.dataset.scene;
    one(stage, 'output').textContent = `00:${String(Math.floor(at)).padStart(2, '0')}:${String(Math.floor((at % 1) / frame + 0.001)).padStart(2, '0')}`;
  };
  const put = (item: HTMLElement, { start, length }: Clip) => {
    item.style.setProperty('--start', String(start));
    item.style.setProperty('--length', String(length));
    show();
  };
  const others = (item: HTMLElement, track: HTMLElement) => all(track, '.clip').filter((other) => other !== item).map(read).sort((a, b) => a.start - b.start);

  const nearest = (item: HTMLElement, track: HTMLElement, start: number, length: number): number | null => {
    let from = 0, best: number | null = null;
    for (const next of [...others(item, track), { start: total, length: 0 }]) {
      const at = clamp(start, from, next.start - length);
      if (next.start - from >= length - 0.001 && (best === null || Math.abs(at - start) < Math.abs(best - start))) best = at;
      from = next.start + next.length;
    }
    return best;
  };
  const snapped = (item: HTMLElement, start: number, length: number) => {
    const edges = [0, total, now(), ...tracks.flatMap((track) => others(item, track).flatMap((other) => [other.start, other.start + other.length]))];
    const shifts = edges.flatMap((edge) => [edge - start, edge - start - length]).filter((by) => Math.abs(by) < seconds(8)).sort((a, b) => Math.abs(a) - Math.abs(b));
    return start + (shifts[0] ?? 0);
  };

  for (const item of all(stage, '.clip')) {
    let from = read(item), home = item.parentElement!;
    hand.grip({
      element: item,
      does: 'fit',
      start: () => { from = read(item); home = item.parentElement!; },
      move: (x, y) => {
        const wanted = Math.round((y * scale()) / home.offsetHeight) + tracks.indexOf(home);
        const track = item.dataset.kind === 'sound' ? home : tracks[clamp(wanted, 0, 1)];
        if (item.parentElement !== track) track.append(item);
        put(item, { start: clamp(from.start + seconds(x), 0, total - from.length), length: from.length });
      },
      end: (kept) => {
        const track = item.parentElement!;
        const at = kept ? nearest(item, track, snapped(item, read(item).start, from.length), from.length) : null;
        slide([item], () => {
          if (at === null) home.append(item);
          put(item, at === null ? from : { start: at, length: from.length });
        });
      },
    });
    item.addEventListener('keydown', (event) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!way || event.target !== item) return;
      event.preventDefault();
      const { start, length } = read(item);
      const at = nearest(item, item.parentElement!, clamp(start + way * (event.shiftKey ? 2 : 0.2), 0, total - length), length);
      if (at !== null) put(item, { start: at, length });
    });
    for (const end of all(item, '[data-end]')) {
      const isHead = end.dataset.end === 'head';
      const limit = () => {
        const { start, length } = read(item), near = others(item, item.parentElement!);
        return isHead ? Math.max(0, ...near.filter((other) => other.start < start).map((other) => other.start + other.length)) : Math.min(total, ...near.filter((other) => other.start > start).map((other) => other.start)) - start - length;
      };
      let begun = read(item), least = 0;
      const trim = (by: number) => {
        if (isHead) {
          const start = clamp(begun.start + by, least, begun.start + begun.length - 1);
          put(item, { start, length: begun.start + begun.length - start });
        } else put(item, { start: begun.start, length: clamp(begun.length + by, 1, begun.length + least) });
      };
      const ready = () => { begun = read(item); least = limit(); };
      hand.grip({ element: end, does: 'trim', start: ready, move: (x) => trim(seconds(x)), end: (kept) => { if (!kept) put(item, begun); } });
      end.tabIndex = 0;
      end.setAttribute('role', 'button');
      end.setAttribute('aria-label', `${isHead ? 'Start' : 'End'} of ${item.dataset.id}`);
      end.addEventListener('keydown', (event) => {
        const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!way) return;
        event.preventDefault();
        ready();
        trim(way * (event.shiftKey ? 1 : frame));
      });
    }
  }

  const seek = (at: number) => { playhead.style.setProperty('--at', String(clamp(at, 0, total - frame))); show(); };
  hand.value({ does: 'value', handle: playhead, label: 'Playhead', axis: 'x', step: frame, leap: frame * 10, max: total - frame, gain: seconds(1), text: (at) => `${at.toFixed(2)} seconds`, get: now, show: seek });
  let pressed = 0;
  hand.grip({
    element: one(stage, '.ruler'),
    does: 'value',
    press: ({ event }) => { pressed = ((event.clientX - time.getBoundingClientRect().left) * total) / time.clientWidth; seek(pressed); return true; },
    move: (x) => seek(pressed + seconds(x)),
    end: () => {},
  });

  show();
  return hand.destroy;
}
