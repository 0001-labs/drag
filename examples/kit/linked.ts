import { all } from './dom';
import type { Hand } from './hand';

export type Link = { label: string; axis?: 'x' | 'y'; max?: number | (() => number); gain?: number };

export function linkGaps(hand: Hand, root: HTMLElement, links: Record<string, Link>): void {
  for (const [name, { label, axis = 'y', max = 160, gain = 1 }] of Object.entries(links)) {
    const property = `--${name}`;
    const first = Number(root.style.getPropertyValue(property));
    const handles = all(root, `[data-gap="${name}"]`);
    for (const handle of handles) {
      hand.value({
        does: 'linked', handle, label, axis, max, gain, step: 20, leap: 40, reset: first,
        get: () => Number(root.style.getPropertyValue(property)),
        show: (value, done) => {
          root.style.setProperty(property, String(value));
          for (const other of handles) {
            other.toggleAttribute('data-shown', !done);
            other.dataset.value = String(Math.round(value));
            other.setAttribute('aria-valuenow', String(Math.round(value)));
          }
        },
      });
    }
  }
}

export const linked = (name: string, axis: 'x' | 'y' = 'y'): string => `<span class="gap" data-axis="${axis}" data-gap="${name}" style="--v:var(--${name})"></span>`;
