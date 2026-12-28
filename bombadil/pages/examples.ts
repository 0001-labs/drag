import '@0001-labs/design-system-1/ds1/2-core/ds-button';
import { probe, problem, watch } from './common';
import '../../docs/src/styles/stage.css';

type Example = { markup: () => string; start: (stage: HTMLElement) => () => void };

watch(
  () => [...document.querySelectorAll<HTMLElement>('.stage [data-id]:not(.folder, .bundle)')].filter((item) => !item.closest('[data-drag-overlay]') && !/-\d+$/.test(item.dataset.id!)).map((item) => item.dataset.id).sort().join(),
  (element) => element?.closest<HTMLElement>('[data-id]')?.dataset.id ?? '',
);

export function show(examples: Record<string, Example>): void {
  const slug = location.search.slice(1).split('&')[0];
  const example = examples[slug];
  if (!example) throw new Error(`There is no example called ${slug}`);
  const stage = document.createElement('section');
  stage.className = `stage ex-${slug}`;
  stage.innerHTML = example.markup();
  document.querySelector('main')!.append(stage);
  example.start(stage)();
  stage.innerHTML = example.markup();
  example.start(stage);
  new MutationObserver(() => {
    if (document.documentElement.matches('[data-drag-grid], [data-drag-spacing]')) return;
    probe.drags++;
    const left = stage.querySelector('[data-active], [data-held], [data-clash], [data-leaving], [data-over], [data-aimed]');
    if (left) problem('a_drag_always_ends', `${slug} left ${left.className || left.localName} held`);
    for (const slider of stage.querySelectorAll('[aria-valuenow]')) {
      const [now, least, most] = ['now', 'min', 'max'].map((name) => Number(slider.getAttribute(`aria-value${name}`)));
      if (!(now >= least && now <= most + 1)) problem('drop_lands_where_reported', `${slider.getAttribute('aria-label')} is ${now}, outside ${least} to ${most}`);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-drag-grid', 'data-drag-spacing'] });
}
