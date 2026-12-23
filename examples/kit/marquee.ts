import { scale } from './dom';
import type { Grip } from './hand';

export type Marquee = {
  stage: HTMLElement;
  ground: HTMLElement;
  box: HTMLElement;
  items: () => HTMLElement[];
  chosen: () => Iterable<HTMLElement>;
  choose: (items: Set<HTMLElement>) => void;
};

export function createMarquee({ stage, ground, box, items, chosen, choose }: Marquee): Required<Pick<Grip, 'start' | 'move' | 'end'>> {
  let kept = new Set<HTMLElement>();
  let scrolled = { x: 0, y: 0 };
  return {
    start: () => {
      kept = new Set(chosen());
      scrolled = { x: ground.scrollLeft, y: ground.scrollTop };
      box.hidden = false;
    },
    move: (_x, _y, { shift }, { origin, point }) => {
      const base = stage.getBoundingClientRect(), by = scale();
      const from = { x: base.left + origin.x * by + scrolled.x - ground.scrollLeft, y: base.top + origin.y * by + scrolled.y - ground.scrollTop };
      const at = { x: base.left + point.x * by, y: base.top + point.y * by };
      const left = Math.min(at.x, from.x), top = Math.min(at.y, from.y), right = Math.max(at.x, from.x), bottom = Math.max(at.y, from.y);
      const inner = { left: base.left + stage.clientLeft, top: base.top + stage.clientTop };
      Object.assign(box.style, { left: `${left - inner.left}px`, top: `${top - inner.top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
      choose(new Set(items().filter((item) => {
        const edge = item.getBoundingClientRect();
        return (shift && kept.has(item)) || (edge.left < right && edge.right > left && edge.top < bottom && edge.bottom > top);
      })));
    },
    end: (isKept) => {
      box.hidden = true;
      if (!isKept) choose(kept);
    },
  };
}
