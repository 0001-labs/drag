import { createSortable, type SortableContainerArgs } from '../../src/sortable';
import type { Cleanup } from '../../src/types';
import type { BehaviourKey } from '../behaviours';
import { members, one, place, tell } from './dom';

type List = SortableContainerArgs & { handle?: string; does?: BehaviourKey };

export function order(stage: HTMLElement, lists: List[], update?: () => void): Cleanup {
  const containers = new Map(lists.map((list) => [list.id, list]));
  const items = new Map<string, HTMLElement>();
  const sortable = createSortable({
    onDragStart: ({ source }) => tell(stage, containers.get(source.droppableId)!.does ?? 'room'),
    onDragEnd: ({ draggableId, destination, reason }) => {
      tell(stage, null);
      if (reason !== 'DROP' || !destination) return;
      place(items.get(draggableId)!, containers.get(destination.droppableId)!.element, destination.index);
      update?.();
    },
  });
  for (const list of lists) {
    sortable.container(list);
    for (const element of members(list.element)) {
      const id = element.dataset.id!;
      items.set(id, element);
      const handle = list.handle ? one(element, list.handle) : element;
      sortable.item({ element, id, handle, ...(list.type && { type: list.type }), label: element.getAttribute('aria-label') ?? id });
    }
  }
  update?.();
  return sortable.destroy;
}
