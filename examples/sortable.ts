import type { Cleanup } from '../src/types';
import { all, members, one } from './kit/dom';
import { order } from './kit/order';

const songs = {
  set: [['Night bus', 214], ['Paper moon', 187], ['Salt', 251], ['Slow elevator', 322], ['Red kite', 198], ['Hold the door', 245]],
  encore: [['Everyone knows', 276], ['Home by six', 233]],
} as const;

const row = ([title, seconds]: readonly [string, number]) => `<li data-id="${title}" data-seconds="${seconds}"><time></time><span>${title}</span></li>`;

export const markup = () => `
<div class="bill">
  <p>Doors 20:00 <output></output></p>
  <ol data-list="set" aria-label="Set">${songs.set.map(row).join('')}</ol>
  <h3>Encore</h3>
  <ol data-list="encore" aria-label="Encore">${songs.encore.map(row).join('')}</ol>
</div>`;

const clock = (seconds: number) => `${20 + Math.floor((1800 + seconds) / 3600)}:${String(Math.floor((1800 + seconds) / 60) % 60).padStart(2, '0')}`;

export function start(stage: HTMLElement): Cleanup {
  const lists = all(stage, '[data-list]');
  return order(stage, lists.map((element) => ({ element, id: element.dataset.list! })), () => {
    let at = 0;
    for (const list of lists) for (const song of members(list)) {
      one(song, 'time').textContent = clock(at);
      at += Number(song.dataset.seconds) + 45;
    }
    one(stage, 'output').textContent = `ends ${clock(at)}`;
  });
}
