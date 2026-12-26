import '@0001-labs/design-system-1/ds1.css';
import './fixture.css';

export type Problem = { kind: string; detail: string };
export type Probe = { problems: Problem[]; drags: number; settled: boolean; expectSwallow: boolean; journal: string[] };

declare global {
  interface Window { __drag: Probe }
}

export const probe: Probe = { problems: [], drags: 0, settled: false, expectSwallow: false, journal: [] };

export function note(entry: string): void {
  probe.journal.push(`${Math.round(performance.now())} ${entry}`);
  probe.journal.splice(0, Math.max(0, probe.journal.length - 40));
}

for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'blur', 'pagehide']) {
  addEventListener(type, (event) => {
    const detail = event instanceof KeyboardEvent ? `${event.key}${event.repeat ? ' repeat' : ''}` : event instanceof PointerEvent ? `${event.pointerType} ${Math.round(event.clientX)},${Math.round(event.clientY)}` : '';
    note(`${type} ${detail}`);
  }, true);
}
window.__drag = probe;

const report = document.createElement('p');
report.className = 'fixture-report';
report.textContent = 'No broken rule seen on this page.';
const back = document.createElement('a');
back.href = './';
back.textContent = 'All test pages';
if (location.pathname.startsWith('/test/')) document.body.prepend(back);
document.body.append(report);

export function problem(kind: string, detail: string): void {
  if (probe.problems.length >= 40) return;
  probe.problems.push({ kind, detail: detail.slice(0, 240) });
  report.textContent = `Broken: ${probe.problems.slice(-3).map((entry) => `${entry.kind.replaceAll('_', ' ')}, ${entry.detail}`).join(' · ')}`;
}

const root = document.documentElement;
const appearance = new URLSearchParams(location.search).get('appearance');
if (appearance === 'dark' || appearance === 'light') {
  root.classList.add(`${appearance}-theme`);
  root.dataset.theme = appearance;
  root.style.colorScheme = appearance;
}

let lastInput: 'key' | 'pointer' = 'pointer';
let pressed = 0;
let chosenAtPress = '';
let atPress: { handles: string; focused: Element | null } | null = null;
const press = () => { atPress = { handles: handles(), focused: document.activeElement }; };
addEventListener('keydown', () => { lastInput = 'key'; press(); }, true);
addEventListener('pointerdown', () => { lastInput = 'pointer'; pressed++; chosenAtPress = String(getSelection()); press(); }, true);

const text = (element: Element | null) => element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
const outsideOverlay = (element: Element) => !element.closest('[data-drag-overlay]');
let handles = () => [...document.querySelectorAll('[data-id], drag-item, .play-cell, .play-column__name')].filter(outsideOverlay).map(text).sort().join(' | ');

let nameOf = (element: Element | null) => text(element);
export function watch(items: () => string, name: (element: Element | null) => string): void {
  handles = items;
  nameOf = name;
}

let lifted: { by: 'key' | 'pointer'; handles: string; focused: Element | null; label: string; pressed: boolean; landing: boolean } | null = null;
const landing = () => { if (lifted) lifted.landing = true; };
addEventListener('pointerup', landing, true);
addEventListener('pointercancel', landing, true);
addEventListener('blur', landing);
addEventListener('pagehide', landing);
addEventListener('pointermove', (event) => { if (event.pointerType === 'mouse' && event.buttons === 0) landing(); }, true);
addEventListener('pointerdown', () => { if (lifted) { lifted.pressed = true; if (lifted.by === 'key') lifted.landing = true; } }, true);

const stillLifted = (why: string) => {
  const was = lifted;
  if (!was) return;
  setTimeout(() => {
    if (lifted === was && root.hasAttribute('data-drag-active')) problem('a_drag_always_ends', `${was.label || 'an item'} is still lifted after ${why}`);
  }, 1500);
};
addEventListener('pointerup', () => { if (lifted?.by === 'pointer') stillLifted('the pointer was released'); }, true);
addEventListener('pointercancel', () => { if (lifted?.by === 'pointer') stillLifted('the pointer was cancelled'); }, true);
addEventListener('pointermove', (event) => { if (lifted?.by === 'pointer' && event.pointerType === 'mouse' && event.buttons === 0) stillLifted('the mouse moved with no button down'); }, true);
addEventListener('pointerdown', () => { if (lifted?.by === 'key') stillLifted('a pointer was pressed during a keyboard carry'); }, true);

let spoken = 0;
export const said: string[] = [];
let resized = -Infinity;
addEventListener('resize', () => { resized = performance.now(); });
export const resizedAt = (): number => resized;
const regions = new WeakSet<Node>();
const listen = (region: Element) => {
  if (regions.has(region)) return;
  regions.add(region);
  new MutationObserver((records) => {
    spoken = performance.now();
    for (const record of records) for (const node of record.addedNodes) if (node.textContent) said.push(node.textContent);
  }).observe(region, { childList: true, characterData: true, subtree: true });
};
new MutationObserver((records) => {
  for (const record of records) {
    for (const node of record.addedNodes) {
      if (!(node instanceof Element)) continue;
      for (const region of [node, ...node.querySelectorAll('[aria-live]')].filter((element) => element.hasAttribute('aria-live'))) {
        if (text(region) && root.hasAttribute('data-drag-active')) problem('live_region_ready_before_it_speaks', `a live region was added already saying "${text(region).slice(0, 60)}"`);
        listen(region);
      }
    }
  }
}).observe(document, { childList: true, subtree: true });
document.querySelectorAll('[aria-live]').forEach(listen);

let activeAtKey = false;
let lastArrow: KeyboardEvent | undefined;
export let lastKey = '';
addEventListener('keydown', (event) => {
  lastKey = event.key;
  activeAtKey = root.hasAttribute('data-drag-active') && !lifted?.landing;
  if (lifted && !event.repeat && (event.key === ' ' || event.key === 'Enter' || event.key === 'Escape')) lifted.landing = true;
  if (lifted?.landing && event.key === 'Tab') lifted.pressed = true;
  if (event.repeat) {
    const before = root.hasAttribute('data-drag-active');
    setTimeout(() => {
      if (root.hasAttribute('data-drag-active') !== before) problem('key_repeat_is_ignored', `a held ${event.key === ' ' ? 'Space' : event.key} ${before ? 'dropped' : 'lifted'} the item`);
    }, 0);
  }
  if (activeAtKey && lifted?.by === 'key' && /^Arrow/.test(event.key)) {
    lastArrow = event;
    const carry = lifted;
    const at = performance.now();
    setTimeout(() => {
      if (spoken < at && root.hasAttribute('data-drag-active')) problem('every_key_is_answered', `${event.key} during a keyboard carry said nothing`);
    }, 120);
    const preview = document.querySelector('[data-drag-overlay]')?.firstElementChild;
    if (preview) {
      const list = document.querySelector('[data-drag-over]');
      const position = () => {
        const box = preview.getBoundingClientRect();
        const frame = list?.getBoundingClientRect();
        return {
          x: box.left - (frame?.left ?? 0) + (list?.scrollLeft ?? scrollX),
          y: box.top - (frame?.top ?? 0) + (list?.scrollTop ?? scrollY),
          width: box.width, height: box.height,
        };
      };
      const before = position();
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
      const checkDirection = () => {
        if (lastArrow !== event || lifted !== carry || carry.landing || !preview.isConnected) return;
        const after = position();
        const moved = (after.x - before.x) * way[0] + (after.y - before.y) * way[1];
        const step = way[0] ? before.width : before.height;
        if (moved < -step / 2) problem('arrows_move_the_way_they_point', `${event.key} moved ${carry.label} ${Math.round(-moved)}px the other way`);
      };
      requestAnimationFrame(() => {
        void Promise.allSettled(preview.getAnimations().map(animation => animation.finished)).then(checkDirection);
      });
    }
  }
}, true);
document.addEventListener('keydown', (event) => {
  if (activeAtKey && event.key === 'Escape' && !event.defaultPrevented) problem('escape_stays_with_the_drag', 'Escape that cancelled a drag reached the page');
});
document.addEventListener('keydown', (event) => {
  if (activeAtKey && lifted?.by === 'key' && ['Home', 'End', 'PageUp', 'PageDown'].includes(event.key) && !event.defaultPrevented) problem('a_carry_holds_the_page', `${event.key} during a keyboard carry scrolled the page`);
});
document.addEventListener('contextmenu', (event) => {
  if (event.defaultPrevented && !root.hasAttribute('data-drag-active')) problem('context_menu_opens', `a context menu request on ${(event.target as Element | null)?.localName ?? 'the page'} was blocked`);
});
document.addEventListener('click', () => {
  if (probe.expectSwallow) problem('release_click_is_swallowed', 'releasing the button after Escape clicked the page');
});

function check(was: NonNullable<typeof lifted>): void {
  const now = handles();
  if (now !== was.handles) problem('items_survive_a_drag', `before: ${was.handles.slice(0, 100)} after: ${now.slice(0, 100)}`);
  if (was.by === 'key' && !was.pressed && lastInput === 'key' && !root.hasAttribute('data-drag-active')) {
    const active = document.activeElement;
    if (!active || active === document.body || nameOf(active) !== was.label) {
      problem('focus_returns_after_keyboard_drag', `lifted ${was.label}, focus is on ${active ? `${active.localName} "${text(active).slice(0, 40)}"` : 'nothing'}`);
    }
  }
  probe.settled = true;
}

new MutationObserver(() => {
  const active = root.hasAttribute('data-drag-active');
  note(`active ${String(active)}`);
  if (active) {
    probe.drags++;
    probe.settled = false;
    const focused = lastInput === 'key' && atPress ? atPress.focused : document.activeElement;
    lifted = { by: root.getAttribute('data-drag-active') === 'keyboard' ? 'key' : lastInput, handles: lifted?.handles ?? atPress?.handles ?? handles(), focused, label: nameOf(focused), pressed: false, landing: false };
    if (lifted.by === 'key') {
      const box = document.querySelector('[data-drag-overlay]')?.firstElementChild?.getBoundingClientRect();
      if (box && (box.right <= 0 || box.bottom <= 0 || box.left >= innerWidth || box.top >= innerHeight)) {
        problem('dragging_is_marked', `picked up ${lifted.label} outside the viewport at ${Math.round(box.left)},${Math.round(box.top)}`);
      }
    }
  } else if (!active && lifted) {
    const was = lifted;
    lifted = null;
    const moved = () => { was.pressed = true; };
    addEventListener('focusin', moved, { once: true, capture: true });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      removeEventListener('focusin', moved, { capture: true });
      check(was);
    }));
  }
}).observe(root, { attributes: true, attributeFilter: ['data-drag-active'] });

let dragPress = 0;
new MutationObserver(() => {
  if (root.hasAttribute('data-drag-active') || root.hasAttribute('data-drag-grid') || root.hasAttribute('data-drag-spacing')) { dragPress ||= pressed; return; }
  const presses = dragPress;
  dragPress = 0;
  if (lastInput === 'key') return;
  setTimeout(() => {
    if (presses !== pressed || document.activeElement?.matches('input, textarea')) return;
    const selection = getSelection();
    const chosen = selection?.toString() ?? '';
    if (chosen && chosen !== chosenAtPress && !selection?.anchorNode?.parentElement?.closest('input, textarea, [contenteditable]')) problem('a_drag_selects_no_text', `letting go left "${chosen.slice(0, 40)}" selected`);
  }, 60);
}).observe(root, { attributes: true, attributeFilter: ['data-drag-active', 'data-drag-grid', 'data-drag-spacing'] });

export function liveText(): string {
  return [...document.querySelectorAll('[aria-live]')].map(text).filter(Boolean).join(' / ');
}
