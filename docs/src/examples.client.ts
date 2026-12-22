import type { Cleanup } from '../../src/types';

const modules = import.meta.glob<{ start: (stage: HTMLElement) => Cleanup }>(['../../examples/*.ts', '!../../examples/index.ts']);

const nearby = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting || !(target instanceof HTMLElement)) continue;
    nearby.unobserve(target);
    void modules[`../../examples/${target.dataset.example}.ts`]?.().then(({ start }) => {
      start(target);
      target.setAttribute('data-ready', '');
    });
  }
}, { rootMargin: '600px' });

for (const stage of document.querySelectorAll('[data-example]')) nearby.observe(stage);
