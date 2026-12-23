import type { BehaviourKey } from '../behaviours';

export const scale = (): number => Number(getComputedStyle(document.documentElement).getPropertyValue('--ds-sf')) || 1;

export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), Math.max(min, max));

export function one<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`The example has no ${selector}`);
  return found;
}

export const tell = (stage: HTMLElement, behaviour: BehaviourKey | null): void => { stage.dispatchEvent(new CustomEvent('behaviour', { detail: behaviour })); };

export const all = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T[] => [...root.querySelectorAll<T>(selector)];

export function hint(stage: HTMLElement, element: HTMLElement): void {
  const hide = () => element.removeAttribute('data-shown');
  element.setAttribute('data-shown', '');
  for (const type of ['pointerenter', 'pointerdown', 'focusin']) stage.addEventListener(type, hide, { once: true });
}

export const members = (list: HTMLElement): HTMLElement[] => [...list.children].filter((child): child is HTMLElement => child instanceof HTMLElement && child.hasAttribute('data-id'));

export function place(item: HTMLElement, list: HTMLElement, index: number): void {
  const others = members(list).filter((member) => member !== item);
  const next = others[index];
  const last = others.at(-1);
  if (next) next.before(item);
  else if (last) last.after(item);
  else list.prepend(item);
}

export function slide(elements: readonly HTMLElement[], change: () => void, duration = 200): void {
  const before = new Map(elements.map((element) => [element, element.getBoundingClientRect()]));
  change();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const [element, from] of before) {
    const to = element.getBoundingClientRect();
    const x = from.left - to.left, y = from.top - to.top;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue;
    element.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], { duration, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
  }
}
