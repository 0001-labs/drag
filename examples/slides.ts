import { createSortable } from '../src/sortable';
import type { Cleanup } from '../src/types';
import { members, one, place, tell } from './kit/dom';
import { picture, type Scene } from './kit/pictures';

const frames: readonly (readonly [Scene, string, number])[] = [
  ['moon', 'Night. Nothing moves.', 4], ['tower', 'A light goes on.', 2], ['stairs', 'Down, two at a time.', 3],
  ['field', 'Across the field.', 5], ['harbour', 'The boat is there.', 4], ['dunes', 'Morning.', 6],
];

export const markup = `
<ol class="strip" aria-label="Storyboard">
  ${frames.map(([scene, words, seconds]) => `<li data-id="${scene}" data-seconds="${seconds}" aria-label="${words}"><figure>${picture(scene)}</figure><p><b></b>${words}</p></li>`).join('')}
</ol>`;

export function start(stage: HTMLElement): Cleanup {
  const strip = one(stage, '.strip');
  const frames = new Map(members(strip).map((frame) => [frame.dataset.id!, frame]));

  const time = () => {
    let at = 0;
    for (const frame of members(strip)) {
      one(frame, 'b').textContent = `0:${String(at).padStart(2, '0')}`;
      at += Number(frame.dataset.seconds);
    }
  };

  const sortable = createSortable({
    lockAxis: 'x',
    onDragStart: () => tell(stage, 'rail'),
    onDragEnd: ({ draggableId, destination, reason }) => {
      tell(stage, null);
      if (reason !== 'DROP' || !destination) return;
      place(frames.get(draggableId)!, strip, destination.index);
      time();
    },
  });
  sortable.container({ element: strip, id: 'strip', axis: 'horizontal', label: 'Storyboard' });
  for (const [id, element] of frames) sortable.item({ element, id, label: element.getAttribute('aria-label')! });

  time();
  return sortable.destroy;
}
