---
title: Install
description: Install Drag and choose an entry point.
---

## Package

```sh
pnpm add @0001-labs/drag
```

With npm, use `npm install @0001-labs/drag`. Drag ships ES modules and TypeScript declarations. The package declares Node 22.12 or later for tooling; drag gestures run in the browser.

## Entry points

```ts
import { combine, once, reorder } from '@0001-labs/drag';
import { createSortable } from '@0001-labs/drag/sortable';
import { createGrid } from '@0001-labs/drag/grid';
import { draggable, dropTargetForElements, monitorForElements } from '@0001-labs/drag/element';
import '@0001-labs/drag/elements';
```

## First list

Continue with the complete [sortable list example](/start-here/sortable/) or [HTML elements](/start-here/web-components/). The [API reference](/api/sortable/) covers configuration and cleanup.
