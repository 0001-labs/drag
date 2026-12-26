import type { Cleanup } from './types';
import { once } from './util';

export type SpacingOptions = {
  axis: 'x' | 'y';
  value: number;
  min?: number;
  max?: number;
  step?: number;
  leap?: number;
  gain?: number;
  disabled?: boolean;
  onPress?: (event: PointerEvent) => void;
  onStart?: (input: 'pointer' | 'keyboard') => void;
  onPreview: (value: number) => void;
  onCommit: (value: number) => void;
  onEnd?: (cancelled: boolean) => void;
};

const dragDistance = 3;
const glide = 120;
const closeEnough = 0.5;
const tries = 6;

const clamp = (value: number, { min = 0, max = Infinity }: SpacingOptions): number => Math.max(min, Math.min(max, value));

const snap = (value: number, options: SpacingOptions): number => {
  const step = options.step || 1;
  return clamp(Math.round(value / step) * step, options);
};

function follower(element: HTMLElement, options: () => SpacingOptions, press: number) {
  const { axis, value: start, gain = 2 } = options();
  let value = start, slope = 1 / gain, learned = false, still = false;
  const middle = () => {
    const box = element.getBoundingClientRect();
    return axis === 'x' ? box.left + box.width / 2 : box.top + box.height / 2;
  };
  const show = (next: number) => {
    value = next;
    options().onPreview(next);
  };
  const follow = (point: number): number => {
    const limits = options();
    if (still) {
      show(clamp(start + (point - press) * gain, limits));
      return value;
    }
    let at = middle();
    let best = { value, off: Math.abs(point - at) };
    for (let turn = 0; turn < tries && Math.abs(point - at) > closeEnough; turn++) {
      const before = value;
      let next = clamp(before + (point - at) / slope, limits);
      if (next === before && !learned) next = clamp(before - (point - at) / slope, limits);
      if (next === before) break;
      show(next);
      const now = middle();
      if (Math.abs(next - before) >= 1) {
        const measured = (now - at) / (next - before);
        if (Math.abs(measured) * gain < 0.2) {
          still = !learned;
          break;
        }
        slope = measured;
        learned = true;
      }
      at = now;
      if (Math.abs(point - at) < best.off) best = { value, off: Math.abs(point - at) };
    }
    if (still) return follow(point);
    if (value !== best.value) show(best.value);
    return value;
  };
  return { middle, follow, start };
}

function swallowClick(view: Window, pointerId: number, released: boolean): void {
  const waiting = new AbortController();
  const { signal } = waiting;
  const over = () => view.setTimeout(() => waiting.abort(), 0);
  view.addEventListener('click', (click) => {
    click.preventDefault();
    click.stopPropagation();
    waiting.abort();
  }, { signal, capture: true });
  if (released) return void over();
  view.addEventListener('pointerdown', () => waiting.abort(), { signal, capture: true });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    view.addEventListener(type, (event) => { if (event.pointerId === pointerId) over(); }, { signal, capture: true });
  }
}

export function createSpacing(element: HTMLElement, options: () => SpacingOptions): Cleanup {
  let endPointer: ((cancelled: boolean) => void) | null = null;
  let held: { start: number; value: number } | null = null;

  const letGo = () => endKeys(false);
  const endKeys = (cancelled: boolean) => {
    if (!held) return;
    const { start, value } = held;
    held = null;
    element.ownerDocument.removeEventListener('pointerdown', letGo, true);
    if (cancelled) options().onPreview(start);
    else options().onCommit(value);
    options().onEnd?.(cancelled);
  };

  const onPointerDown = (event: PointerEvent) => {
    const view = element.ownerDocument.defaultView;
    if (!view || options().disabled || !event.isPrimary || event.button !== 0 || element.ownerDocument.documentElement.hasAttribute('data-drag-spacing')) return;
    event.preventDefault();
    event.stopPropagation();
    endKeys(false);
    endPointer?.(true);
    options().onPress?.(event);

    const root = element.ownerDocument.documentElement;
    const { axis } = options();
    const along = (from: PointerEvent) => axis === 'x' ? from.clientX : from.clientY;
    const press = along(event);
    const { overflowAnchor, minHeight } = root.style;
    const listening = new AbortController();
    const { signal } = listening;
    let point = press, slip = 0, liftedAt = 0, frame = 0;
    let region: ReturnType<typeof follower> | null = null;

    const follow = () => {
      if (!region) return;
      const left = slip ? Math.max(0, 1 - (view.performance.now() - liftedAt) / glide) : 0;
      region.follow(point - slip * left ** 3);
      view.cancelAnimationFrame(frame);
      if (left) frame = view.requestAnimationFrame(follow);
    };
    const lift = () => {
      options().onStart?.('pointer');
      root.setAttribute('data-drag-spacing', '');
      root.style.overflowAnchor = 'none';
      root.style.minHeight = `${root.scrollHeight}px`;
      region = follower(element, options, press);
      liftedAt = view.performance.now();
      slip = view.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : press - region.middle();
    };
    const end = (cancelled: boolean, released = false) => {
      if (signal.aborted) return;
      listening.abort();
      view.cancelAnimationFrame(frame);
      endPointer = null;
      if (region || !released) swallowClick(view, event.pointerId, released);
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId);
      if (!region) return;
      try {
        if (cancelled) options().onPreview(region.start);
        else options().onCommit(snap(region.follow(point), options()));
        options().onEnd?.(cancelled);
      } finally {
        Object.assign(root.style, { overflowAnchor, minHeight });
        root.removeAttribute('data-drag-spacing');
      }
    };
    const mine = (run: (from: PointerEvent) => void) => (from: PointerEvent) => { if (from.pointerId === event.pointerId) run(from); };

    view.addEventListener('pointermove', mine((move) => {
      if (options().disabled || (move.pointerType === 'mouse' && move.buttons === 0)) return end(true);
      point = along(move);
      if (!region && Math.abs(point - press) < dragDistance) return;
      if (!region) lift();
      follow();
    }), { signal });
    view.addEventListener('pointerup', mine((up) => {
      point = along(up);
      end(false, true);
    }), { signal });
    view.addEventListener('pointercancel', mine(() => end(true)), { signal });
    element.addEventListener('lostpointercapture', mine(() => end(true)), { signal });
    view.addEventListener('blur', () => end(true), { signal });
    view.addEventListener('scroll', follow, { signal, capture: true });
    view.addEventListener('selectstart', (select) => select.preventDefault(), { signal, capture: true });
    view.addEventListener('keydown', (key) => {
      if (key.key !== 'Escape') return;
      key.preventDefault();
      key.stopPropagation();
      end(true);
    }, { signal, capture: true });
    try {
      element.setPointerCapture(event.pointerId);
    } catch (error) {
      if ((error as Error).name !== 'NotFoundError') throw error;
    }
    endPointer = end;
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const now = options();
    if (now.disabled) return endKeys(true);
    if (event.altKey || event.ctrlKey || event.metaKey || element.ownerDocument.documentElement.hasAttribute('data-drag-spacing')) return;
    const value = held?.value ?? now.value;
    const by = event.shiftKey ? now.leap ?? (now.step || 1) * 10 : now.step || 1;
    const next = ({ ArrowUp: value + by, ArrowRight: value + by, ArrowDown: value - by, ArrowLeft: value - by, Home: now.min ?? 0, End: now.max } as Record<string, number | undefined>)[event.key];
    if (next === undefined && !(held && event.key === 'Escape')) return;
    event.preventDefault();
    event.stopPropagation();
    if (next === undefined) return endKeys(true);
    if (!held) {
      held = { start: value, value };
      element.ownerDocument.addEventListener('pointerdown', letGo, { capture: true, once: true });
      now.onStart?.('keyboard');
    }
    held.value = snap(next, now);
    now.onPreview(held.value);
  };
  element.addEventListener('pointerdown', onPointerDown);
  element.addEventListener('keydown', onKeyDown);
  element.addEventListener('keyup', letGo);
  element.addEventListener('blur', letGo);
  return once(() => {
    endPointer?.(true);
    endKeys(true);
    element.removeEventListener('pointerdown', onPointerDown);
    element.removeEventListener('keydown', onKeyDown);
    element.removeEventListener('keyup', letGo);
    element.removeEventListener('blur', letGo);
  });
}
