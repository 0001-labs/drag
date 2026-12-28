import '@0001-labs/design-system-1/ds1/2-core/ds-button';
import type { Cleanup } from '../../src/types';

const modules = import.meta.glob<(stage: HTMLElement) => Cleanup>(['../../examples/*.ts', '!../../examples/{index,behaviours}.ts'], { import: 'start' });

const nearby = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting || !(target instanceof HTMLElement)) continue;
    nearby.unobserve(target);
    void modules[`../../examples/${target.dataset.example}.ts`]?.().then((start) => {
      start(target);
      target.setAttribute('data-ready', '');
    });
  }
}, { rootMargin: '600px' });

for (const stage of document.querySelectorAll('[data-example]')) nearby.observe(stage);

for (const rules of document.querySelectorAll<HTMLElement>('[data-rules]')) {
  const said = rules.querySelector('output')!;
  let quiet = 0;
  const show = (key: string | null) => {
    for (const row of rules.querySelectorAll<HTMLElement>('[data-behaviour]')) {
      const isOn = row.dataset.behaviour === key;
      row.toggleAttribute('data-on', isOn);
      if (isOn) said.textContent = row.dataset.rule!;
    }
    if (!key) said.textContent = '';
  };
  document.querySelector(`[data-example="${rules.dataset.rules}"]`)?.addEventListener('behaviour', ({ detail }: CustomEventInit<string | null>) => {
    clearTimeout(quiet);
    if (detail) show(detail);
    else quiet = setTimeout(show, 1600, null);
  });
}
