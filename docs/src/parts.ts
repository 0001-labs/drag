import type { Engine } from '../../examples/index';

export const parts: Record<Engine, readonly [string, string]> = {
  sortable: ['createSortable', '/api/sortable/'],
  grid: ['createGrid', '/api/grid/'],
  tiles: ['createTiles', '/api/tiles/'],
  element: ['draggable and dropTargetForElements', '/api/element-adapter/'],
  elements: ['drag-list, drag-item and drag-handle', '/start-here/web-components/'],
};
