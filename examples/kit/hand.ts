import { createGrid, type GridDrag, type GridOptions, type GridPress } from '../../src/grid';
import { createSpacing } from '../../src/spacing';
import type { Cleanup } from '../../src/types';
import type { BehaviourKey } from '../behaviours';
import { clamp, scale, tell } from './dom';

export type Keys = { shift: boolean; alt: boolean };

export type Grip = {
  element: HTMLElement;
  does?: BehaviourKey | (() => BehaviourKey);
  press?: (press: GridPress) => boolean;
  start?: (drag: GridDrag) => void;
  move: (x: number, y: number, keys: Keys, drag: GridDrag) => void;
  end: (kept: boolean, drag: GridDrag) => void;
  tap?: () => void;
};

export type Value = {
  handle: HTMLElement;
  does: BehaviourKey;
  label: string;
  axis: 'x' | 'y';
  get: () => number;
  show: (value: number, done: boolean) => void;
  min?: number;
  max?: number | (() => number);
  step?: number;
  leap?: number;
  gain?: number;
  centred?: boolean;
  fine?: number;
  reset?: number;
  role?: 'slider' | 'separator';
  text?: (value: number) => string;
};

export type Hand = {
  grip: (grip: Grip) => Cleanup;
  value: (value: Value) => Cleanup;
  destroy: Cleanup;
};

export const spacing = (element: HTMLElement, name: string, label: string, axis: 'x' | 'y', rest: Partial<Pick<Value, 'does' | 'max'>> = {}): Omit<Value, 'handle'> => ({
  does: 'spacer', centred: true, label, axis, step: 20, leap: 40, max: 160, reset: Number(element.style.getPropertyValue(name)),
  get: () => Number(element.style.getPropertyValue(name)),
  show: (value) => element.style.setProperty(name, String(value)), ...rest,
});

export function createHand(stage: HTMLElement, options: GridOptions = {}): Hand {
  const grid = createGrid({ dragDistance: 3, touchHold: 0, autoScrollEdge: 0, ...options });
  const keys: Keys = { shift: false, alt: false };
  const listening = new AbortController();
  const { signal } = listening;
  const fits = new Set<() => void>();
  const watch = new ResizeObserver(() => { for (const fit of fits) fit(); });
  watch.observe(stage);
  let again: (() => void) | null = null;
  const read = (event: KeyboardEvent | PointerEvent) => {
    const changed = keys.shift !== event.shiftKey || keys.alt !== event.altKey;
    keys.shift = event.shiftKey;
    keys.alt = event.altKey;
    if (changed && event instanceof KeyboardEvent) again?.();
  };
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointermove'] as const) window.addEventListener(type, read, { capture: true, signal });
  grid.surface({ element: stage, unit: scale });

  function grip({ element, does, press, start, move, end, tap }: Grip): Cleanup {
    element.setAttribute('data-grab', '');
    return grid.source({
      element,
      surface: stage,
      press: (pressed) => {
        if (press && !press(pressed)) return null;
        pressed.event.stopPropagation();
        const go = (drag: GridDrag) => move(drag.point.x - drag.origin.x, drag.point.y - drag.origin.y, keys, drag);
        const finish = (kept: boolean, drag: GridDrag) => {
          again = null;
          element.removeAttribute('data-active');
          tell(stage, null);
          end(kept, drag);
        };
        let lifted = false;
        return {
          onStart: (drag) => {
            lifted = true;
            element.setAttribute('data-active', '');
            start?.(drag);
            if (does) tell(stage, typeof does === 'function' ? does() : does);
          },
          onMove: (drag) => {
            again = () => go(drag);
            go(drag);
          },
          onDrop: (drag) => {
            finish(true, drag);
            if (Math.hypot(drag.point.x - drag.origin.x, drag.point.y - drag.origin.y) < 3) tap?.();
          },
          onCancel: (drag) => { if (lifted) finish(false, drag); },
          onClick: () => tap?.(),
        };
      },
    });
  }

  function value(args: Value): Cleanup {
    const { handle, axis, get, show, step = 1, gain = 1, fine = 1, min = 0 } = args;
    const leap = args.leap ?? step * 5;
    const max = () => Math.max(min, typeof args.max === 'function' ? args.max() : args.max ?? 1000);
    const snap = (next: number) => clamp(Math.round(next / step) * step, min, max());
    const say = () => {
      const now = Math.round(get() * 100) / 100;
      handle.setAttribute('aria-valuenow', String(now));
      handle.setAttribute('aria-valuemax', String(Math.round(max())));
      const words = args.text?.(now) ?? String(Math.round(now));
      handle.setAttribute('aria-valuetext', words);
      handle.dataset.value = words;
    };
    const settle = (next: number) => { show(next, true); say(); };
    handle.tabIndex = 0;
    handle.setAttribute('role', args.role ?? 'slider');
    handle.setAttribute('aria-label', args.label);
    handle.setAttribute('aria-orientation', (args.role === 'separator') === (axis === 'x') ? 'vertical' : 'horizontal');
    handle.setAttribute('aria-valuemin', String(min));
    say();
    let from = get(), raw = from, last = 0, wanted: number | null = null;
    const space = () => createSpacing(handle, () => ({
      axis, value: get(), min, max: max(), step, leap, gain: 2 / scale(),
      onStart: () => {
        wanted = null;
        handle.setAttribute('data-active', '');
        tell(stage, args.does);
      },
      onPreview: (next) => { show(next, false); say(); },
      onCommit: settle,
      onEnd: (cancelled) => {
        handle.removeAttribute('data-active');
        tell(stage, null);
        if (cancelled) settle(get());
      },
    }));
    if (args.centred) handle.setAttribute('data-grab', '');
    const release = args.centred ? space() : grip({
      element: handle,
      does: args.does,
      start: () => { raw = from = get(); last = 0; wanted = null; },
      move: (x, y, { shift }) => {
        const at = axis === 'x' ? x : y;
        raw += (at - last) * gain / (shift ? fine : 1);
        last = at;
        show(clamp(raw, min, max()), false);
        say();
      },
      end: (kept) => settle(kept ? snap(get()) : from),
    });
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const by = event.shiftKey ? leap : step;
      const next = ({ ArrowRight: get() + by, ArrowUp: get() + by, ArrowLeft: get() - by, ArrowDown: get() - by, Home: min, End: max() } as Record<string, number | undefined>)[event.key];
      if (next === undefined) return;
      event.preventDefault();
      wanted = null;
      tell(stage, args.does);
      settle(snap(next));
      tell(stage, null);
    };
    const onReset = () => { wanted = null; if (args.reset !== undefined) settle(args.reset); };
    const fit = () => {
      const room = max();
      if (get() > room) { wanted ??= get(); settle(room); }
      else if (wanted !== null && get() < Math.min(wanted, room)) settle(Math.min(wanted, room));
      else say();
      if (wanted !== null && room >= wanted) wanted = null;
    };
    fits.add(fit);
    if (!args.centred) handle.addEventListener('keydown', onKey);
    handle.addEventListener('dblclick', onReset);
    return () => {
      release();
      fits.delete(fit);
      handle.removeEventListener('keydown', onKey);
      handle.removeEventListener('dblclick', onReset);
    };
  }

  return { grip, value, destroy: () => { listening.abort(); watch.disconnect(); grid.destroy(); } };
}
