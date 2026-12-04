import { defineConfig } from 'vite-plus';

export default defineConfig({
  pack: {
    entry: {
      index: 'src/index.ts',
      element: 'src/element.ts',
      elements: 'src/elements.ts',
      sortable: 'src/sortable.ts',
      grid: 'src/grid.ts',
      tiles: 'src/tiles.ts',
    },
    format: 'esm',
    platform: 'neutral',
    dts: true,
    sourcemap: true,
    target: 'es2022',
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'happy-dom',
    setupFiles: ['tests/setup.ts'],
    globals: false,
    restoreMocks: true,
  },
});
