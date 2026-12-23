import { all, scale } from './dom';
import { spacing, type Hand } from './hand';

export function linkGaps(hand: Hand, root: HTMLElement, labels: Record<string, string>, minWidth: number): void {
  for (const [name, label] of Object.entries(labels)) {
    const handles = all(root, `[data-gap="${name}"]`);
    const columns = name === 'columns';
    const gap = spacing(root, `--${name}`, label, columns ? 'x' : 'y', columns ? {
      gain: 2, max: () => Math.floor((root.clientWidth / scale() - minWidth) / 40) * 20,
    } : {});
    for (const handle of handles) {
      hand.value({
        ...gap, does: 'linked', handle,
        show: (value, done) => {
          gap.show(value, done);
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
