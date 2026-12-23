import type { Cleanup } from '../src/types';
import { members, one } from './kit/dom';
import { order } from './kit/order';
import { picture, type Scene } from './kit/pictures';

const frames: readonly (readonly [Scene, string, number])[] = [
  ['moon', 'Night. Nothing moves.', 4], ['tower', 'A light goes on.', 2], ['stairs', 'Down, two at a time.', 3],
  ['field', 'Across the field.', 5], ['harbour', 'The boat is there.', 4], ['dunes', 'Morning.', 6],
];

export const markup = () => `
<ol class="strip" aria-label="Storyboard">
  ${frames.map(([scene, words, seconds]) => `<li data-id="${scene}" data-seconds="${seconds}" aria-label="${words}"><figure>${picture(scene)}</figure><p><b></b>${words}</p></li>`).join('')}
</ol>`;

export function start(stage: HTMLElement): Cleanup {
  const strip = one(stage, '.strip');
  return order(stage, [{ element: strip, id: 'strip', axis: 'horizontal', lockAxis: 'x', does: 'rail' }], () => {
    let at = 0;
    for (const frame of members(strip)) {
      one(frame, 'b').textContent = `0:${String(at).padStart(2, '0')}`;
      at += Number(frame.dataset.seconds);
    }
  });
}
