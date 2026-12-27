import { always, eventually, now } from '@antithesishq/bombadil';
import { actions, extract, registerCustomAction, weighted } from '@antithesishq/bombadil/browser';
import { clicks, reload, scroll } from '@antithesishq/bombadil/browser/defaults/actions';

export { noUncaughtExceptions, noConsoleErrors } from '@antithesishq/bombadil/browser/defaults/properties';

const KEYS = [32, 13, 27, 9, 37, 38, 39, 40, 36, 35];
export const PROBED = ['items_survive_a_drag', 'focus_returns_after_keyboard_drag', 'drop_moves_once', 'drop_lands_where_reported', 'announcement_matches_drop', 'a_drag_always_ends',
  'live_region_ready_before_it_speaks', 'key_repeat_is_ignored', 'every_key_is_answered', 'escape_stays_with_the_drag', 'context_menu_opens', 'release_click_is_swallowed',
  'every_capture_ends', 'dragging_is_marked', 'modified_keys_pass_through', 'api_explains_itself', 'destroy_leaves_no_trace', 'keys_do_not_click', 'drop_is_offered_only_over_targets', 'sticky_targets_stay', 'arrows_move_the_way_they_point', 'a_carry_holds_the_page', 'a_drag_selects_no_text', 'spacing_stays_centred', 'one_press_opens_no_writing', 'two_presses_open_writing'];
const NOTICES = /Transition was (aborted|skipped)/;

const pointer = (window, target, type, x, y, init) => target.dispatchEvent(new window.PointerEvent(type, {
  bubbles: true, cancelable: true, composed: true, pointerId: 41, isPrimary: true, clientX: x, clientY: y, button: 0, ...init,
}));
const pause = (window, ms) => new Promise((done) => window.setTimeout(done, ms));
const key = (window, document, name, init = {}) => (document.activeElement ?? document.body).dispatchEvent(new window.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, composed: true, ...init }));

const touchDrag = registerCustomAction('touchDrag', async (document, window, from, to, hold) => {
  const target = document.elementFromPoint(from[0], from[1]) ?? document.body;
  pointer(window, target, 'pointerdown', from[0], from[1], { pointerType: 'touch', buttons: 1 });
  await pause(window, hold);
  for (let step = 1; step <= 8; step++) {
    pointer(window, target, 'pointermove', from[0] + ((to[0] - from[0]) * step) / 8, from[1] + ((to[1] - from[1]) * step) / 8, { pointerType: 'touch', buttons: 1 });
    await pause(window, 16);
  }
  pointer(window, target, 'pointerup', to[0], to[1], { pointerType: 'touch', buttons: 0 });
});

const interrupted = registerCustomAction('interrupted', async (document, window, from, to, how) => {
  const target = document.elementFromPoint(from[0], from[1]) ?? document.body;
  pointer(window, target, 'pointerdown', from[0], from[1], { pointerType: 'mouse', buttons: 1 });
  for (let step = 1; step <= 6; step++) {
    pointer(window, target, 'pointermove', from[0] + ((to[0] - from[0]) * step) / 6, from[1] + ((to[1] - from[1]) * step) / 6, { pointerType: 'mouse', buttons: 1 });
    await pause(window, 16);
  }
  const taken = how === 'escape' && !key(window, document, 'Escape');
  if (how === 'blur') window.dispatchEvent(new window.Event('blur'));
  if (how === 'hidden') window.dispatchEvent(new window.Event('pagehide'));
  if (how === 'lost') {
    pointer(window, target, 'pointermove', to[0] + 30, to[1] + 30, { pointerType: 'mouse', buttons: 0 });
    return;
  }
  if (how === 'cancel') pointer(window, target, 'pointercancel', to[0], to[1], { pointerType: 'mouse', buttons: 0 });
  await pause(window, 30);
  pointer(window, target, 'pointerup', to[0], to[1], { pointerType: 'mouse', buttons: 0 });
  if (how === 'scroll') {
    for (let frame = 0; frame < 30; frame++) {
      window.scrollBy(0, frame % 2 ? -37 : 41);
      for (const scroller of document.querySelectorAll('.fixture-scroller, .fixture-row, .play-board-scroller')) scroller.scrollBy(frame % 2 ? -23 : 29, frame % 2 ? -23 : 29);
      await new Promise((done) => window.requestAnimationFrame(done));
    }
  }
  if (taken && window.__drag) {
    window.__drag.expectSwallow = true;
    (document.elementFromPoint(to[0], to[1]) ?? document.body).dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, composed: true, clientX: to[0], clientY: to[1] }));
    window.__drag.expectSwallow = false;
  }
});

const contextPress = registerCustomAction('contextPress', async (document, window, at) => {
  const target = document.elementFromPoint(at[0], at[1]) ?? document.body;
  pointer(window, target, 'pointerdown', at[0], at[1], { pointerType: 'mouse', buttons: 1, ctrlKey: true });
  target.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, ctrlKey: true, clientX: at[0], clientY: at[1] }));
  await pause(window, 20);
  pointer(window, target, 'pointerup', at[0], at[1], { pointerType: 'mouse', buttons: 0, ctrlKey: true });
});

const modifiedKey = registerCustomAction('modifiedKey', async (document, window, name, modifier) => {
  key(window, document, name, { [modifier]: true });
  await pause(window, 20);
});

const nativeDrag = registerCustomAction('nativeDrag', async (document, window, from, path, how) => {
  const source = document.elementFromPoint(from[0], from[1]);
  if (!source) return;
  const data = new window.DataTransfer();
  const fire = (target, type, at) => target.dispatchEvent(new window.DragEvent(type, { bubbles: true, cancelable: true, composed: true, dataTransfer: data, clientX: at[0], clientY: at[1] }));
  fire(source, 'dragstart', from);
  await pause(window, 30);
  let target = source, offered = false;
  for (const at of path) {
    target = document.elementFromPoint(at[0], at[1]) ?? document.body;
    fire(target, 'dragenter', at);
    offered = !fire(target, 'dragover', at);
    await pause(window, 30);
  }
  if (how === 'drop' && offered) fire(target, 'drop', path.at(-1));
  fire(source, 'dragend', path.at(-1));
});

const repeated = registerCustomAction('repeated', async (document, window, name) => {
  key(window, document, name);
  await pause(window, 40);
  key(window, document, name, { repeat: true });
  await pause(window, 40);
  key(window, document, name, { repeat: true });
});

export function dragSpec() {
  const page = extract((state) => {
    const { document, window } = state;
    const root = document.documentElement;
    const probe = window.__drag ?? { problems: [], drags: 0 };
    const outside = (element) => !element.closest('[data-drag-overlay]');
    const name = (element) => `${element.localName}${element.dataset?.id ? `[${element.dataset.id}]` : ''} "${(element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 30)}"`;
    const style = (element) => window.getComputedStyle(element);
    const box = (element) => { const r = element.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
    const shown = ([l, t, r, b]) => r - l > 2 && b - t > 2 && b > 0 && r > 0 && t < window.innerHeight && l < window.innerWidth;
    const dragging = root.hasAttribute('data-drag-active') || root.hasAttribute('data-drag-grid') || root.hasAttribute('data-drag-spacing') || !!document.querySelector('[data-drag-tiles]');
    const items = [...document.querySelectorAll('[data-drag-handle], drag-handle, [data-id], .fixture-piece')].filter(outside);
    const leftovers = dragging ? [] : [
      ...[...document.querySelectorAll('[data-drag-overlay]')].map(() => 'a drag overlay is still on the page'),
      ...[...document.querySelectorAll('[data-drag-source], [data-drag-over], [data-drag-combine], [data-drag-carried]')].map((element) => `${name(element)} keeps a drag attribute`),
      ...(root.hasAttribute('data-drag-outside') ? ['the page keeps data-drag-outside'] : []),
      ...items.filter((element) => element.style.visibility === 'hidden').map((element) => `${name(element)} stays hidden`),
      ...items.filter((element) => element.style.translate && element.style.translate !== 'none').map((element) => `${name(element)} stays shifted by ${element.style.translate}`),
      ...[...document.querySelectorAll('*')].filter((element) => element.style?.getPropertyValue('--drag-reserve')).map((element) => `${name(element)} keeps --drag-reserve`),
    ];
    const silent = [...document.querySelectorAll('[aria-live]')].filter((element) => element.hidden || style(element).display === 'none' || style(element).visibility === 'hidden').map(name);
    const labelled = (element) => !!(element.getAttribute('aria-label') || element.getAttribute('aria-labelledby') || (element.textContent ?? '').trim());
    const unnamed = [...document.querySelectorAll('[data-drag-handle]:not([data-drag-handle="text"]), drag-handle')].filter(outside)
      .filter((element) => element.tabIndex < 0 || !labelled(element) || !(element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean).every((id) => (document.getElementById(id)?.textContent ?? '').trim()) || (element.localName === 'drag-handle' && !element.getAttribute('aria-describedby') && !element.getAttribute('aria-keyshortcuts')))
      .map(name).slice(0, 6);
    const preview = document.querySelector('[data-drag-preview]');
    const source = document.querySelector('[data-drag-source]');
    const previewOff = preview && source && !document.querySelector('[data-drag-combine]') ? (() => {
      const a = preview.getBoundingClientRect(), b = source.getBoundingClientRect();
      return Math.abs(a.width - b.width) > 1.5 || Math.abs(a.height - b.height) > 1.5 ? [`preview ${Math.round(a.width)}x${Math.round(a.height)}, item ${Math.round(b.width)}x${Math.round(b.height)}`] : [];
    })() : [];
    const overlay = document.querySelector('[data-drag-overlay]');
    const topLayer = [...document.querySelectorAll('dialog, [popover]')].filter((element) => element !== overlay && element.matches(':modal, :popover-open'));
    const buried = overlay && preview && topLayer.length && !overlay.matches(':popover-open') ? [`the preview is under ${name(topLayer[0])}`] : [];
    const grabbable = [...document.querySelectorAll('[data-drag-handle], drag-item, .fixture-tile, .fixture-piece, .fixture-card, [data-grab], .stage [tabindex], .stage [draggable="true"]')].filter(outside).map(box).filter(shown).slice(0, 40);
    const zones = [...document.querySelectorAll('[data-list], .stage, .play-column__cells, .play-list__columns, .fixture-tiles, .fixture-surface, .fixture-scroller, .play-board-scroller')].map(box).filter(shown).slice(0, 30);
    return {
      path: window.location.pathname + window.location.search,
      dragging,
      leftovers: leftovers.slice(0, 6),
      problems: probe.problems.map((entry) => `${entry.kind}: ${entry.detail}`),
      journal: probe.problems.length ? (probe.journal ?? []).slice(-30) : [],
      silent,
      unnamed,
      previewOff,
      buried,
      sideways: root.scrollWidth - root.clientWidth,
      rejections: state.errors.uncaughtExceptions
        .map((error) => `${error.text} ${error.remote_object?.description ?? ''}`)
        .filter((text) => text.startsWith('Uncaught (in promise)') && !NOTICES.test(text))
        .map((text) => text.slice(0, 200)),
      grabbable,
      zones,
      size: [window.innerWidth, window.innerHeight],
      focused: !!document.activeElement?.closest?.('[data-drag-handle], drag-handle, [data-keyboard], .stage'),
    };
  });

  const holds = (failing, seconds) => always(now(failing).implies(eventually(() => !failing()).within(seconds, 'seconds')));
  const probed = Object.fromEntries(PROBED.map((kind) => [kind, always(() => !page.current.problems.some((problem) => problem.startsWith(`${kind}:`)))]));
  const centre = ([l, t, r, b]) => ({ x: Math.round((l + r) / 2), y: Math.round((t + b) / 2) });
  const inside = ([width, height], point) => ({ x: Math.min(width - 2, Math.max(2, point.x)), y: Math.min(height - 2, Math.max(2, point.y)) });

  const drags = actions(() => {
    const { grabbable, zones, size } = page.current;
    const [width, height] = size;
    const ends = [
      ...grabbable.map(centre),
      ...zones.flatMap(([l, t, r, b]) => [{ x: Math.round(l + 10), y: Math.round(b - 4) }, { x: Math.round((l + r) / 2), y: Math.round(t + 2) }, { x: Math.round(r - 3), y: Math.round((t + b) / 2) }]),
      { x: 3, y: Math.round(height / 2) }, { x: width - 3, y: 4 }, { x: Math.round(width / 2), y: height - 3 }, { x: Math.round(width / 2), y: 3 },
    ].map((point) => inside(size, point));
    return grabbable.flatMap((from) => {
      const start = inside(size, centre(from));
      const picked = ends.filter((_, index) => (index + start.x + start.y) % 5 === 0).slice(0, 6);
      return [
        ...picked.map((to) => ({ MouseDrag: { from: start, to, steps: [4, 24], delayMillis: [4, 30] } })),
        { MouseDrag: { from: start, to: { x: start.x + 3, y: start.y + 2 }, steps: 2, delayMillis: 10 } },
        ...picked.slice(0, 2).map((to) => touchDrag([start.x, start.y], [to.x, to.y], 320)),
        touchDrag([start.x, start.y], [start.x, start.y + 40], 40),
        ...['escape', 'blur', 'hidden', 'lost', 'cancel', 'scroll'].map((how) => interrupted([start.x, start.y], [picked[0]?.x ?? start.x, picked[0]?.y ?? start.y + 60], how)),
        contextPress([start.x, start.y]),
        ...picked.slice(0, 3).map((to, index) => nativeDrag([start.x, start.y], [[to.x, to.y], ...(index ? [[Math.round((to.x + start.x) / 2), Math.round((to.y + start.y) / 2)]] : [])], (to.x + to.y) % 3 ? 'drop' : 'end')),
      ];
    });
  });

  return {
    ...probed,
    drag_leaves_no_trace: holds(() => page.current.leftovers.length > 0, 3),
    live_regions_are_heard: always(() => page.current.silent.length === 0),
    handles_are_named_and_described: always(() => page.current.unnamed.length === 0),
    preview_matches_item: holds(() => page.current.previewOff.length > 0, 1),
    preview_is_on_top: holds(() => page.current.buried.length > 0, 0.6),
    no_sideways_page_scroll: holds(() => page.current.sideways > 1, 3),
    no_unhandled_rejections: always(() => page.current.rejections.length === 0),
    explore: weighted([
      [8, drags],
      [6, clicks],
      [4, actions(() => KEYS.map((code) => ({ PressKey: { code } })))],
      [1, actions(() => [' ', 'Enter', 'ArrowDown'].map((name) => repeated(name)))],
      [1, actions(() => ['ArrowUp', 'ArrowDown', 'Home', 'End'].flatMap((name) => ['altKey', 'ctrlKey', 'metaKey'].map((modifier) => modifiedKey(name, modifier))))],
      [2, scroll],
      [1, actions(() => [{ SetViewport: { width: [360, 1440], height: [600, 1000] } }])],
      [1, reload],
    ]),
    carry: actions(() => KEYS.map((code) => ({ PressKey: { code } }))).when(() => page.current.focused || page.current.dragging),
  };
}
