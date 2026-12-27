import type { Cleanup } from './types';
import { once } from './util';

export type SortableAxis = 'vertical' | 'horizontal';

export type SortableLocation = {
  droppableId: string;
  index: number;
};

export type SortableStart = {
  draggableId: string;
  type: string;
  source: SortableLocation;
  mode: 'FLUID' | 'SNAP';
};

export type SortableCombine = {
  draggableId: string;
  droppableId: string;
};

export type SortableUpdate = SortableStart & {
  destination: SortableLocation | null;
  combine: SortableCombine | null;
};

export type SortableResult = SortableUpdate & {
  reason: 'DROP' | 'CANCEL';
};

export type SortableContainerArgs = {
  element: HTMLElement;
  id: string;
  type?: string;
  axis?: SortableAxis;
  isDropDisabled?: () => boolean;
  isCombineEnabled?: () => boolean;
  label?: string;
  still?: boolean;
  lockAxis?: 'x' | 'y';
  renderPreview?: (source: HTMLElement) => HTMLElement | null | undefined;
  hitArea?: HTMLElement;
};

export type SortableItemArgs = {
  element: HTMLElement;
  id: string;
  type?: string;
  handle?: HTMLElement | null;
  canDrag?: (by: { input: string; target: Element | null }) => boolean;
  allowInteractive?: boolean;
  write?: 'click' | 'double-click';
  label?: string;
  text?: {
    hold: () => number;
    axis?: 'x' | 'y';
    carries?: (point: { x: number; y: number }) => boolean;
  };
};

export type SortableAnnouncement = {
  item: string;
  list: string;
  position: number;
  count: number;
};

export type SortableMessages = {
  instructions: string;
  lifted: (at: SortableAnnouncement) => string;
  moved: (at: SortableAnnouncement) => string;
  outside: (item: string) => string;
  combining: (item: string, target: string) => string;
  combined: (item: string, target: string) => string;
  dropped: (at: SortableAnnouncement) => string;
  returned: (at: SortableAnnouncement) => string;
};

export type SortableOptions = {
  onBeforeCapture?: (before: { draggableId: string; mode: SortableStart['mode'] }) => void;
  onDragStart?: (start: SortableStart) => void;
  onDragUpdate?: (update: SortableUpdate) => void;
  onDragEnd?: (result: SortableResult) => void;
  tryDrop?: (update: SortableUpdate) => { element: HTMLElement | null; undo: () => void } | null;
  prepareDrop?: (result: SortableResult) => HTMLElement | null | (() => HTMLElement | null) | Promise<HTMLElement | null | (() => HTMLElement | null)>;
  touchHold?: number;
  dragDistance?: number;
  outOfTheWay?: { duration: number; easing: string };
  drop?: { minDuration: number; maxDuration: number; easing: string };
  autoScrollEdge?: number;
  lockAxis?: 'x' | 'y';
  inheritProperties?: string[];
  renderPreview?: (source: HTMLElement) => HTMLElement;
  onPreview?: (preview: HTMLElement, source: HTMLElement) => void;
  stay?: (point: { x: number; y: number }) => boolean;
  messages?: Partial<SortableMessages>;
  pointerPoint?: (event: PointerEvent) => { x: number; y: number };
  onDropOutside?: (start: SortableStart, point: { x: number; y: number }) => boolean;
  onMovement?: (movement: SortableMovement) => void;
};

export type SortableMovement = {
  element: HTMLElement;
  phase: 'drag' | 'drop';
  x: number;
  y: number;
};

export type SortableController = {
  container: (args: SortableContainerArgs) => Cleanup;
  item: (args: SortableItemArgs) => Cleanup;
  isDragging: () => boolean;
  retry: () => void;
  cancel: () => void;
  destroy: () => void;
};

const defaultMessages: SortableMessages = {
  instructions: 'Press space to lift. Then use the arrow keys to move, space to drop and escape to cancel.',
  lifted: (at) => `Lifted ${at.item}, position ${at.position} of ${at.count} in ${at.list}.`,
  moved: (at) => `${at.item}, position ${at.position} of ${at.count} in ${at.list}.`,
  outside: (item) => `${item} is outside every list.`,
  combining: (item, target) => `${item} is over ${target}. Drop to put them together.`,
  combined: (item, target) => `Dropped ${item} onto ${target}.`,
  dropped: (at) => `Dropped ${at.item} at position ${at.position} of ${at.count} in ${at.list}.`,
  returned: (at) => `${at.item} is back at position ${at.position} of ${at.count} in ${at.list}.`,
};

const defaults = {
  touchHold: 250,
  dragDistance: 5,
  outOfTheWay: { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
  drop: { minDuration: 330, maxDuration: 550, easing: 'cubic-bezier(.2, 1, .1, 1)' },
  autoScrollEdge: 60,
} as const;

const maxDropDistance = 1500;
const maxScrollSpeed = 24;
const scrollFrame = 1000 / 60;
const scrollIntent = 10;
const inheritedText = ['color', 'font', 'letter-spacing', 'line-height', '-webkit-font-smoothing'];
const controls = 'input, textarea, select, option, button, a[href]';
const writable = '[contenteditable]:not([contenteditable="false"])';
const interactive = `${controls}, ${writable}`;
const handleStyleId = 'data-0001-drag-sortable-style';
const handleStyles = `
[data-drag-handle]:not([data-drag-handle="text"]){-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;cursor:grab;touch-action:manipulation}
[data-drag-handle]:not([data-drag-handle="text"]) ${writable}{-webkit-user-select:text;user-select:text}
[data-drag-write]:not(:focus-within),[data-drag-write]:not(:focus-within) ${writable}{cursor:grab}
[data-drag-write]:focus-within ${writable}{cursor:text}
:root[data-drag-active],:root[data-drag-active] *{-webkit-user-select:none!important;user-select:none!important;cursor:grabbing!important;overflow-anchor:none!important}
`;

type ContainerRegistration = Required<Omit<SortableContainerArgs, 'isDropDisabled' | 'isCombineEnabled' | 'label' | 'lockAxis' | 'renderPreview' | 'hitArea'>> & {
  isDropDisabled: () => boolean;
  isCombineEnabled: () => boolean;
  label: () => string;
  lockAxis: SortableContainerArgs['lockAxis'];
  renderPreview: SortableContainerArgs['renderPreview'];
  hitArea: HTMLElement | null;
};

type ItemRegistration = Required<Omit<SortableItemArgs, 'handle' | 'canDrag' | 'label' | 'text'>> & {
  handle: HTMLElement;
  canDrag: (by: { input: string; target: Element | null }) => boolean;
  text: SortableItemArgs['text'];
  label: () => string;
};

type Point = { x: number; y: number };

type Box = { left: number; top: number; width: number; height: number };

type Scroller = {
  element: HTMLElement;
  liftLeft: number;
  liftTop: number;
};

type Slot = {
  item: ItemRegistration;
  original: number;
  box: Box;
};

type ContainerSnapshot = {
  registration: ContainerRegistration;
  box: Box;
  gap: number;
  paddingStart: number;
  scrollers: Scroller[];
  horizontalScroll: { liftLeft: number } | undefined;
  hitArea: { element: HTMLElement; scrollers: HTMLElement[] } | null;
  slots: Slot[];
  room: number;
  marginStart: number;
  reversed: boolean;
  scale: number;
  isHome: boolean;
};

type Pending = {
  item: ItemRegistration;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  timer: ReturnType<typeof setTimeout> | null;
  held: boolean;
  choosing?: boolean;
};

type Session = {
  item: ItemRegistration;
  mode: SortableStart['mode'];
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  liftBox: Box;
  previewScale: number;
  sourceIndex: number;
  home: ContainerSnapshot;
  containers: ContainerSnapshot[];
  windowLiftX: number;
  windowLiftY: number;
  overlay: HTMLElement;
  preview: HTMLElement;
  destination: { container: ContainerSnapshot; index: number } | null;
  shifts: Map<HTMLElement, Point & { scale: number; translate: string; transition: string }>;
  sourceVisibility: string;
  reserved: ContainerSnapshot | null;
  scrollFrame: number | null;
  scrollTime: number | null;
  scrollOwed: Map<object, { x: number; y: number }>;
  scrollArmed: Map<object, { left: boolean; right: boolean; top: boolean; bottom: boolean }>;
  impactFrame: number | null;
  dropping: boolean;
  preparing?: boolean;
  land?: () => void;
  committed?: { boxes: Map<HTMLElement, Box>; scrolled: Map<HTMLElement, { x: number; y: number }> };
  landing?: { element: HTMLElement; visibility: string };
  combine: { container: ContainerSnapshot; slot: Slot } | null;
  lockAxis: 'x' | 'y' | undefined;
  standIn: { element: HTMLElement; stage: HTMLElement } | null;
  seat: Box | null;
  width: number;
  used: boolean;
  unwatch: (() => void) | null;
};

export function createSortable(options: SortableOptions = {}): SortableController {
  const settings = {
    touchHold: options.touchHold ?? defaults.touchHold,
    dragDistance: options.dragDistance ?? defaults.dragDistance,
    outOfTheWay: options.outOfTheWay ?? defaults.outOfTheWay,
    drop: options.drop ?? defaults.drop,
    autoScrollEdge: options.autoScrollEdge ?? defaults.autoScrollEdge,
  };
  const messages: SortableMessages = { ...defaultMessages, ...options.messages };
  const pointOf = options.pointerPoint ?? ((event: PointerEvent) => ({ x: event.clientX, y: event.clientY }));
  const containers = new Map<HTMLElement, ContainerRegistration>();
  const items = new Map<HTMLElement, ItemRegistration>();
  const handles = new Map<HTMLElement, ItemRegistration>();
  let pending: Pending | null = null;
  let session: Session | null = null;
  const documents = new Map<Document, { view: Window; instructions: HTMLElement; liveRegion: HTMLElement }>();
  let eventView: Window | null = null;
  let destroyed = false;
  let reducedMotion = false;
  const settling = new Set<Animation>();
  const releases = new Set<Cleanup>();
  let liveRegion: HTMLElement | null = null;
  let forgetRelease: (() => void) | null = null;
  let forgetPress: (() => void) | null = null;

  function container(args: SortableContainerArgs): Cleanup {
    const registration: ContainerRegistration = {
      element: args.element,
      id: args.id,
      type: args.type ?? 'default',
      axis: args.axis ?? 'vertical',
      isDropDisabled: args.isDropDisabled ?? (() => false),
      isCombineEnabled: args.isCombineEnabled ?? (() => false),
      label: () => args.label ?? args.element.getAttribute('aria-label') ?? args.id,
      still: args.still ?? false,
      lockAxis: args.lockAxis,
      renderPreview: args.renderPreview,
      hitArea: args.hitArea ?? null,
    };
    containers.set(args.element, registration);
    return once(() => {
      if (containers.get(args.element) === registration) containers.delete(args.element);
    });
  }

  function item(args: SortableItemArgs): Cleanup {
    const handle = args.handle ?? args.element;
    const registration: ItemRegistration = {
      element: args.element,
      id: args.id,
      type: args.type ?? 'default',
      handle,
      canDrag: args.canDrag ?? (() => true),
      allowInteractive: args.allowInteractive ?? false,
      write: args.write ?? (args.text ? 'click' : 'double-click'),
      label: () => args.label ?? labelOf(args.element, handle),
      text: args.text,
    };
    items.set(args.element, registration);
    handles.set(handle, registration);
    handle.setAttribute('data-drag-handle', args.text ? 'text' : '');
    handle.toggleAttribute('data-drag-write', registration.write === 'double-click');
    const addedTabIndex = !args.text && !handle.hasAttribute('tabindex') && !handle.matches(interactive);
    if (addedTabIndex) handle.tabIndex = 0;
    const describedBy = handle.getAttribute('aria-describedby');
    const { instructions } = installDocument(handle.ownerDocument);
    if (!args.text) {
      handle.setAttribute('aria-describedby', [describedBy, instructions.id].filter(Boolean).join(' '));
    }
    const release = once(() => {
      releases.delete(release);
      if (items.get(args.element) === registration) items.delete(args.element);
      if (handles.get(handle) === registration) {
        handles.delete(handle);
        handle.removeAttribute('data-drag-handle');
        handle.removeAttribute('data-drag-write');
        if (addedTabIndex) handle.removeAttribute('tabindex');
        if (args.text) return;
        if (describedBy) handle.setAttribute('aria-describedby', describedBy);
        else handle.removeAttribute('aria-describedby');
      }
    });
    releases.add(release);
    return release;
  }

  function installDocument(document: Document) {
    const existing = documents.get(document);
    if (existing) return existing;
    const view = document.defaultView ?? window;
    view.addEventListener('pointerdown', onPointerDown, true);
    view.addEventListener('keydown', onHandleKeyDown, true);
    if (!document.querySelector(`style[${handleStyleId}]`)) {
      const style = document.createElement('style');
      style.setAttribute(handleStyleId, '');
      style.textContent = handleStyles;
      document.head.appendChild(style);
    }
    const instructions = hiddenText(document, `0001-drag-instructions-${++instanceCount}`);
    instructions.textContent = messages.instructions;
    const liveRegion = hiddenText(document, `0001-drag-live-${instanceCount}`);
    liveRegion.setAttribute('aria-live', 'assertive');
    liveRegion.setAttribute('aria-atomic', 'true');
    const registration = { view, instructions, liveRegion };
    documents.set(document, registration);
    return registration;
  }

  function announce(message: string): void {
    if (liveRegion) liveRegion.textContent = message;
  }

  function announcement(current: Session): SortableAnnouncement | null {
    const destination = current.destination;
    if (!destination) return null;
    return {
      item: current.item.label(),
      list: destination.container.registration.label(),
      position: destination.index + 1,
      count: destination.container.slots.length + 1,
    };
  }

  function announceMove(current: Session): void {
    const at = announcement(current);
    announce(at ? messages.moved(at) : messages.outside(current.item.label()));
  }

  function onHandleKeyDown(event: KeyboardEvent): void {
    if (event.key === ' ' && !event.repeat && session?.dropping && !pending) session.land?.();
    if (destroyed || session || pending || event.key !== ' ' || event.repeat || event.defaultPrevented) return;
    const target = eventElement(event.target);
    if (target?.matches('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    const registration = target ? handles.get(target as HTMLElement) : undefined;
    if (!registration || registration.text || !registration.canDrag({ input: 'keyboard', target: registration.handle })) return;
    event.preventDefault();
    event.stopPropagation();
    addWindowListeners(registration.element.ownerDocument.defaultView ?? window);
    const box = measure(registration.element);
    lift(registration, -1, box.left + box.width / 2, box.top + box.height / 2, 'SNAP');
  }

  function findHandle(target: EventTarget | null): ItemRegistration | null {
    let element = eventElement(target);
    let crossedControl = false;
    let crossedWriting = false;
    while (element) {
      const registration = handles.get(element as HTMLElement);
      if (registration) {
        const blocked = crossedControl || (crossedWriting && registration.write === 'click');
        return blocked && !registration.allowInteractive ? null : registration;
      }
      if (element.matches(controls)) crossedControl = true;
      if (element.matches(writable)) crossedWriting = true;
      element = element.parentElement;
    }
    return null;
  }

  function onPointerDown(event: PointerEvent): void {
    if (destroyed) return;
    forgetRelease?.();
    forgetPress?.();
    if (session?.dropping && !pending) session.land?.();
    const target = eventElement(event.target);
    const registration = event.pointerType === 'mouse' && event.button !== 0 ? null : findHandle(event.target);
    const closed = registration?.write === 'double-click' && event.pointerType !== 'touch' && pressesWriting(event, registration.element) ? registration.element : null;
    const carries = !!registration && !(closed && isWriting(closed)) && registration.canDrag({ input: event.pointerType || 'mouse', target });
    if (closed && carries) keepWritingClosed(closed.ownerDocument);
    if (session && session.mode === 'SNAP' && !session.dropping) {
      void drop('CANCEL');
      return;
    }
    if (session || pending || !registration || !carries) return;

    const hold = event.pointerType !== 'touch' && registration.text ? Math.max(0, registration.text.hold()) : 0;
    pending = {
      item: registration,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: pointOf(event).x,
      startY: pointOf(event).y,
      timer: null,
      held: hold > 0,
    };
    if (event.pointerType === 'touch' || hold > 0) {
      pending.timer = setTimeout(() => {
        if (pending) lift(pending.item, pending.pointerId, pending.startX, pending.startY);
      }, hold || settings.touchHold);
    }
    addWindowListeners(registration.element.ownerDocument.defaultView ?? window);
  }

  function keepWritingClosed(document: Document): void {
    const view = document.defaultView ?? window;
    const pressed = (event: MouseEvent) => {
      forgetPress?.();
      if (event.detail > 1) {
        clearPending();
        return;
      }
      event.preventDefault();
      const active = activeElement(document);
      if (active?.matches(`${writable}, input, textarea`)) (active as HTMLElement).blur();
    };
    view.addEventListener('mousedown', pressed, true);
    forgetPress = () => {
      forgetPress = null;
      view.removeEventListener('mousedown', pressed, true);
    };
  }

  function onPointerMove(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      if (pending && event.pointerId === pending.pointerId) clearPending();
      else if (session && session.mode === 'FLUID' && event.pointerId === session.pointerId && !session.dropping) void drop('CANCEL');
      return;
    }
    if (pending && event.pointerId === pending.pointerId) {
      const point = pointOf(event);
      const distance = Math.hypot(point.x - pending.startX, point.y - pending.startY);
      if (distance < settings.dragDistance) return;
      const carries = pending.pointerType !== 'touch' ? pending.item.text?.carries : undefined;
      if ((pending.pointerType === 'touch' || pending.held || pending.choosing) && !carries?.(point)) {
        if (pending.choosing) return;
        const axis = pending.pointerType !== 'touch' ? pending.item.text?.axis : undefined;
        const along = Math.abs(axis === 'x' ? point.x - pending.startX : point.y - pending.startY);
        const across = Math.abs(axis === 'x' ? point.y - pending.startY : point.x - pending.startX);
        if (!axis || along < 2 * across) {
          if (!carries) {
            clearPending();
            return;
          }
          if (pending.timer) clearTimeout(pending.timer);
          pending.timer = null;
          pending.held = false;
          pending.choosing = true;
          return;
        }
      }
      lift(pending.item, pending.pointerId, pending.startX, pending.startY);
    }
    if (session && event.pointerId === session.pointerId && !session.dropping) {
      const point = pointOf(event);
      move(point.x, point.y);
    }
  }

  function onPointerUp(event: PointerEvent): void {
    if (pending && event.pointerId === pending.pointerId) {
      clearPending();
      return;
    }
    if (session && event.pointerId === session.pointerId && !session.dropping) {
      suppressClick();
      void drop('DROP');
    }
  }

  function onPointerCancel(event: PointerEvent): void {
    if (pending && event.pointerId === pending.pointerId) clearPending();
    if (session && event.pointerId === session.pointerId && !session.dropping) void drop('CANCEL');
  }

  function onKeyDown(event: KeyboardEvent): void {
    const current = session;
    if (!current || current.dropping) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      void drop('CANCEL');
      return;
    }
    if (current.mode !== 'SNAP') return;
    if (event.key === ' ' || event.key === 'Enter') {
      if (!event.repeat) void drop('DROP');
    } else if (event.key in arrows) {
      moveByKey(current, arrows[event.key as keyof typeof arrows]);
    } else if (event.key !== 'Tab' && !scrollKeys.has(event.key)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  function onTouchMove(event: TouchEvent): void {
    if (session && event.cancelable) event.preventDefault();
  }

  function onContextMenu(event: Event): void {
    if (!pending && !session) return;
    if (!session && pending?.pointerType === 'mouse') {
      clearPending();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }

  function onNativeDragStart(event: Event): void {
    if (pending || session) event.preventDefault();
  }

  function onBlur(): void {
    clearPending();
    if (session && !session.dropping) void drop('CANCEL');
  }

  function onVisibility(event: Event): void {
    if (event.type === 'visibilitychange' && eventView?.document.visibilityState !== 'hidden') return;
    onBlur();
  }

  function onScroll(): void {
    if (!session || session.dropping || session.impactFrame !== null) return;
    const view = session.overlay.ownerDocument.defaultView;
    if (!view) return;
    session.impactFrame = view.requestAnimationFrame(() => {
      if (!session) return;
      session.impactFrame = null;
      if (session.mode === 'SNAP') placePreview(session, false);
      else updateImpact(session);
    });
  }

  function onResize(): void {
    if (session?.destination && !session.dropping) applyShifts(session);
  }

  function addWindowListeners(view: Window): void {
    if (eventView === view) return;
    removeWindowListeners();
    eventView = view;
    liveRegion = documents.get(view.document)?.liveRegion ?? null;
    view.addEventListener('pointermove', onPointerMove, true);
    view.addEventListener('pointerup', onPointerUp, true);
    view.addEventListener('pointercancel', onPointerCancel, true);
    view.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    view.addEventListener('contextmenu', onContextMenu, true);
    view.addEventListener('dragstart', onNativeDragStart, true);
    view.addEventListener('keydown', onKeyDown, true);
    view.addEventListener('blur', onBlur);
    view.addEventListener('resize', onResize);
    view.addEventListener('pagehide', onVisibility);
    view.document.addEventListener('visibilitychange', onVisibility);
    view.addEventListener('scroll', onScroll, true);
  }

  function removeWindowListeners(): void {
    const view = eventView;
    if (!view) return;
    eventView = null;
    view.removeEventListener('pointermove', onPointerMove, true);
    view.removeEventListener('pointerup', onPointerUp, true);
    view.removeEventListener('pointercancel', onPointerCancel, true);
    view.removeEventListener('touchmove', onTouchMove, true);
    view.removeEventListener('contextmenu', onContextMenu, true);
    view.removeEventListener('dragstart', onNativeDragStart, true);
    view.removeEventListener('keydown', onKeyDown, true);
    view.removeEventListener('blur', onBlur);
    view.removeEventListener('resize', onResize);
    view.removeEventListener('pagehide', onVisibility);
    view.document.removeEventListener('visibilitychange', onVisibility);
    view.removeEventListener('scroll', onScroll, true);
  }

  function clearPending(): void {
    if (!pending) return;
    if (pending.timer) clearTimeout(pending.timer);
    pending = null;
    if (!session) removeWindowListeners();
  }

  function swallowRelease(view: Window, pointerId: number): void {
    forgetRelease?.();
    const released = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      forgetRelease?.();
      if (event.type === 'pointerup') suppressClick(view);
    };
    view.addEventListener('pointerup', released, true);
    view.addEventListener('pointercancel', released, true);
    forgetRelease = () => {
      forgetRelease = null;
      view.removeEventListener('pointerup', released, true);
      view.removeEventListener('pointercancel', released, true);
    };
  }

  function suppressClick(view: Window = session?.overlay.ownerDocument.defaultView ?? eventView ?? window): void {
    const stop = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    view.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => view.removeEventListener('click', stop, true), 0);
  }

  function lift(
    pressed: ItemRegistration,
    pointerId: number,
    startX: number,
    startY: number,
    mode: SortableStart['mode'] = 'FLUID',
  ): void {
    if (pending?.timer) clearTimeout(pending.timer);
    pending = null;

    const pressedNow = registrationFor(pressed);
    if (!pressedNow || !closestContainer(pressedNow)) {
      removeWindowListeners();
      return;
    }
    options.onBeforeCapture?.({ draggableId: pressed.id, mode });
    for (const animation of settling) animation.finish();
    settling.clear();
    const registration = registrationFor(pressed);
    if (!registration) {
      removeWindowListeners();
      return;
    }
    const document = registration.element.ownerDocument;
    const view = document.defaultView ?? window;
    const homeRegistration = closestContainer(registration);
    if (!homeRegistration) {
      removeWindowListeners();
      return;
    }

    reducedMotion = view.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const liftBox = measure(registration.element);
    const sourceStyle = view.getComputedStyle(registration.element);
    const margins = {
      top: parsePixels(sourceStyle.marginTop),
      left: parsePixels(sourceStyle.marginLeft),
      vertical: parsePixels(sourceStyle.marginTop) + parsePixels(sourceStyle.marginBottom),
      horizontal: parsePixels(sourceStyle.marginLeft) + parsePixels(sourceStyle.marginRight),
    };
    const itemScale = scaleOf(registration.element, liftBox);
    const scrollers = new Map<HTMLElement, Scroller>();
    const snapshots: ContainerSnapshot[] = [];
    const membership = membersOf(registration.type);
    let sourceIndex = 0;

    for (const candidate of containers.values()) {
      if (candidate.type !== registration.type || !candidate.element.isConnected || candidate.element.ownerDocument !== document) continue;
      if (registration.element.contains(candidate.element)) continue;
      const members = membership.get(candidate) ?? [];
      const isHome = candidate === homeRegistration;
      const style = view.getComputedStyle(candidate.element);
      const vertical = candidate.axis === 'vertical';
      const box = measure(candidate.element);
      const scale = scaleOf(candidate.element, box);
      const gap = parsePixels(vertical ? style.rowGap : style.columnGap) * scale;
      const slots: Slot[] = [];
      const boxes: Box[] = [];
      members.forEach((member, original) => {
        const memberBox = member === registration ? liftBox : measure(member.element);
        if (member === registration) sourceIndex = original;
        else slots.push({ item: member, original, box: memberBox });
        if (!candidate.still) boxes.push(memberBox);
      });
      const reversed = boxes.length > 1
        ? vertical ? boxes[1].top < boxes[0].top : boxes[1].left < boxes[0].left
        : vertical
          ? /flex/.test(style.display) && style.flexDirection === 'column-reverse'
          : (style.direction === 'rtl') !== (/flex/.test(style.display) && style.flexDirection === 'row-reverse');
      const ancestors = scrollParents(candidate.element).map(element => {
        let scroller = scrollers.get(element);
        if (!scroller) {
          scroller = { element, liftLeft: element.scrollLeft, liftTop: element.scrollTop };
          scrollers.set(element, scroller);
        }
        return scroller;
      });
      snapshots.push({
        registration: candidate,
        box,
        scale,
        gap,
        paddingStart: parsePixels(vertical ? (reversed ? style.paddingBottom : style.paddingTop) : (reversed ? style.paddingRight : style.paddingLeft)) * scale,
        scrollers: ancestors,
        horizontalScroll: !vertical && (style.overflowX === 'auto' || style.overflowX === 'scroll') && candidate.element.scrollWidth > candidate.element.clientWidth
          ? { liftLeft: candidate.element.scrollLeft } : undefined,
        hitArea: candidate.hitArea ? { element: candidate.hitArea, scrollers: scrollParents(candidate.hitArea) } : null,
        slots,
        room: candidate.still ? 0 : (vertical ? liftBox.height + margins.vertical * itemScale : liftBox.width + margins.horizontal * itemScale) + gap,
        marginStart: (vertical ? (reversed ? margins.vertical - margins.top : margins.top) : (reversed ? margins.horizontal - margins.left : margins.left)) * itemScale,
        reversed,
        isHome,
      });
    }

    const home = snapshots.find((snapshot) => snapshot.isHome);
    if (!home) {
      removeWindowListeners();
      return;
    }
    const overlay = document.createElement('div');
    overlay.setAttribute('data-drag-overlay', '');
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '2147483000',
      contain: 'layout style',
    });
    for (const property of options.inheritProperties ?? []) {
      overlay.style.setProperty(property, sourceStyle.getPropertyValue(property));
    }

    const customPreview = home.registration.renderPreview?.(registration.element) ?? options.renderPreview?.(registration.element);
    const copied = customPreview ? null : cloneForPreview(registration.element);
    const preview = customPreview ?? copied!.clone;
    for (const property of customPreview ? inheritedText : []) {
      preview.style.setProperty(property, sourceStyle.getPropertyValue(property));
    }
    preview.setAttribute('data-drag-preview', '');
    preview.setAttribute('aria-hidden', 'true');
    Object.assign(preview.style, {
      position: 'absolute',
      left: `${liftBox.left}px`,
      top: `${liftBox.top}px`,
      width: `${liftBox.width / itemScale}px`,
      height: `${liftBox.height / itemScale}px`,
      transformOrigin: '0 0',
      margin: '0',
      boxSizing: 'border-box',
      translate: 'none',
      transform: previewTransform(0, 0, itemScale),
      transition: 'none',
      willChange: 'transform',
      pointerEvents: 'none',
    });
    overlay.appendChild(preview);
    if (!customPreview) standOnBackground(preview, registration.element);
    options.onPreview?.(preview, registration.element);
    const standIn = options.tryDrop || snapshots.every(({ registration }) => registration.still) ? null : standInFor(registration.element);
    if (standIn) overlay.appendChild(standIn.stage);
    document.body.appendChild(overlay);
    raiseAboveTopLayer(overlay, registration.element);
    for (const [copy, left, top] of copied?.scrolled ?? []) {
      copy.scrollLeft = left;
      copy.scrollTop = top;
    }

    const element = registration.element;
    session = {
      item: registration,
      mode,
      pointerId,
      startX,
      startY,
      lastX: startX,
      lastY: startY,
      liftBox,
      previewScale: itemScale,
      sourceIndex,
      home,
      containers: snapshots,
      windowLiftX: view.scrollX,
      windowLiftY: view.scrollY,
      overlay,
      preview,
      destination: { container: home, index: sourceIndex },
      shifts: new Map(),
      sourceVisibility: element.style.visibility,
      reserved: null,
      scrollFrame: null,
      scrollTime: null,
      scrollOwed: new Map(),
      scrollArmed: new Map(),
      impactFrame: null,
      dropping: false,
      combine: null,
      lockAxis: home.registration.lockAxis ?? options.lockAxis,
      standIn,
      seat: null,
      width: view.innerWidth,
      used: false,
      unwatch: null,
    };

    element.style.visibility = 'hidden';
    element.setAttribute('data-drag-source', '');
    home.registration.element.setAttribute('data-drag-over', home.registration.axis);
    document.documentElement.setAttribute('data-drag-active', registration.type);

    if (mode === 'SNAP') revealPreview(session, false);
    options.onDragStart?.(startOf(session));
    const lifted = announcement(session);
    if (lifted) announce(messages.lifted(lifted));
  }

  function move(clientX: number, clientY: number): void {
    const current = session;
    if (!current) return;
    current.lastX = clientX;
    current.lastY = clientY;
    const x = current.lockAxis === 'y' ? 0 : clientX - current.startX;
    const y = current.lockAxis === 'x' ? 0 : clientY - current.startY;
    current.preview.style.transform = previewTransform(x, y, current.previewScale);
    updateImpact(current);
    scheduleAutoScroll(current);
  }

  function offsetOf(current: Session, snapshot: ContainerSnapshot, includeContent = true): { x: number; y: number } {
    const view = current.overlay.ownerDocument.defaultView ?? window;
    let x = view.scrollX - current.windowLiftX;
    let y = view.scrollY - current.windowLiftY;
    for (const scroller of snapshot.scrollers) {
      x += scroller.element.scrollLeft - scroller.liftLeft;
      y += scroller.element.scrollTop - scroller.liftTop;
    }
    if (includeContent && snapshot.horizontalScroll) x += snapshot.registration.element.scrollLeft - snapshot.horizontalScroll.liftLeft;
    return { x, y };
  }

  function containerBox(current: Session, snapshot: ContainerSnapshot): Box {
    if (snapshot.hitArea) {
      return snapshot.hitArea.scrollers.reduce((clipped, element) => intersect(clipped, measure(element)), measure(snapshot.hitArea.element));
    }
    const offset = offsetOf(current, snapshot, false);
    const box = snapshot.box;
    const visible = { ...box, left: box.left - offset.x, top: box.top - offset.y };
    return snapshot.scrollers.reduce((clipped, { element }) => intersect(clipped, measure(element)), visible);
  }

  function updateImpact(current: Session): void {
    const pointerX = current.lastX;
    const pointerY = current.lastY;
    let over: ContainerSnapshot | null = null;
    let overArea = Infinity;

    if (options.stay?.({ x: pointerX, y: pointerY })) {
      const uncombined = setCombine(current, null);
      const previous = current.destination;
      if (previous?.container === current.home && previous.index === current.sourceIndex) {
        if (uncombined) options.onDragUpdate?.(updateOf(current));
        return;
      }
      current.destination = { container: current.home, index: current.sourceIndex };
      applyShifts(current);
      current.overlay.ownerDocument.documentElement.toggleAttribute('data-drag-outside', false);
      options.onDragUpdate?.(updateOf(current));
      announceMove(current);
      return;
    }

    for (const snapshot of current.containers) {
      if (snapshot.registration.isDropDisabled()) continue;
      const box = containerBox(current, snapshot);
      if (!contains(box, pointerX, pointerY)) continue;
      const area = box.width * box.height;
      if (area < overArea) {
        over = snapshot;
        overArea = area;
      }
    }

    const combining = over && current.mode === 'FLUID' ? combineIn(current, over) : null;
    if (combining && over) {
      if (setCombine(current, { container: over, slot: combining })) {
        options.onDragUpdate?.(updateOf(current));
        announce(messages.combining(current.item.label(), combining.item.label()));
      }
      return;
    }
    const uncombined = setCombine(current, null);

    let next: Session['destination'] = null;
    if (over) next = { container: over, index: indexIn(current, over) };

    const previous = current.destination;
    if (previous?.container === next?.container && previous?.index === next?.index) {
      if (uncombined) {
        options.onDragUpdate?.(updateOf(current));
        announceMove(current);
      }
      return;
    }
    current.destination = next;
    applyShifts(current);
    current.overlay.ownerDocument.documentElement.toggleAttribute('data-drag-outside', !next);
    options.onDragUpdate?.(updateOf(current));
    announceMove(current);
  }

  function moveByKey(current: Session, direction: { x: number; y: number }): void {
    const from = current.destination ?? { container: current.home, index: current.sourceIndex };
    const vertical = from.container.registration.axis === 'vertical';
    const along = (vertical ? direction.y : direction.x) * (from.container.reversed ? -1 : 1);
    let next: NonNullable<Session['destination']> | null = null;

    if (along !== 0) {
      const index = from.index + along;
      if (index >= 0 && index <= from.container.slots.length) next = { container: from.container, index };
    } else {
      const neighbour = neighbourOf(current, from.container, direction);
      if (neighbour) next = { container: neighbour, index: indexNear(current, neighbour) };
    }
    if (!next) {
      announceMove(current);
      return;
    }

    current.destination = next;
    applyShifts(current);
    revealPreview(current, true);
    options.onDragUpdate?.(updateOf(current));
    announceMove(current);
  }

  function neighbourOf(current: Session, from: ContainerSnapshot, direction: { x: number; y: number }): ContainerSnapshot | null {
    const origin = centreOf(containerBox(current, from));
    let best: ContainerSnapshot | null = null;
    let bestDistance = Infinity;
    for (const snapshot of current.containers) {
      if (snapshot === from || snapshot.registration.isDropDisabled()) continue;
      const centre = centreOf(containerBox(current, snapshot));
      const ahead = (centre.x - origin.x) * direction.x + (centre.y - origin.y) * direction.y;
      if (ahead <= 1) continue;
      const aside = Math.abs((centre.x - origin.x) * direction.y) + Math.abs((centre.y - origin.y) * direction.x);
      const distance = ahead + aside * 2;
      if (distance < bestDistance) {
        best = snapshot;
        bestDistance = distance;
      }
    }
    return best;
  }

  function indexNear(current: Session, snapshot: ContainerSnapshot): number {
    const vertical = snapshot.registration.axis === 'vertical';
    const offset = offsetOf(current, snapshot);
    const placed = parseTranslate(current.preview.style.transform);
    const drawn = vertical
      ? current.liftBox.top + placed.y + current.liftBox.height / 2
      : current.liftBox.left + placed.x + current.liftBox.width / 2;
    return indexBefore(current, snapshot, alongOffset(snapshot, offset), snapshot.reversed ? -drawn : drawn);
  }

  function slotCentre(current: Session, snapshot: ContainerSnapshot, scrolled: number, slot: Slot): number {
    const size = snapshot.registration.axis === 'vertical' ? slot.box.height : slot.box.width;
    return baselineStart(current, snapshot, slot) - scrolled + size / 2;
  }

  function indexBefore(current: Session, snapshot: ContainerSnapshot, scrolled: number, centre: number): number {
    let index = 0;
    for (const slot of snapshot.slots) if (slotCentre(current, snapshot, scrolled, slot) < centre) index++;
    return index;
  }

  function placePreview(current: Session, animate: boolean): void {
    const target = targetPosition(current);
    const { duration, easing } = settings.outOfTheWay;
    current.preview.style.transition = animate && !reducedMotion ? `transform ${duration}ms ${easing}` : 'none';
    current.preview.style.transform = previewTransform(target.x, target.y, current.previewScale);
  }

  function revealPreview(current: Session, animate: boolean): void {
    const view = current.overlay.ownerDocument.defaultView;
    if (!view) return;
    const shift = (start: number, size: number, space: number) => {
      const room = space - size;
      const margin = room < 0 ? room : Math.min(settings.autoScrollEdge, room / 2);
      return Math.min(0, start - margin) + Math.max(0, start + margin - room);
    };
    const into = (frame: Box) => {
      const target = targetPosition(current);
      const left = current.liftBox.left + target.x;
      const top = current.liftBox.top + target.y;
      return {
        x: shift(left - frame.left, current.liftBox.width, frame.width),
        y: shift(top - frame.top, current.liftBox.height, frame.height),
      };
    };
    const container = current.destination?.container ?? current.home;
    if (container.horizontalScroll) {
      const element = container.registration.element;
      const { x } = into(measure(element));
      if (x) element.scrollBy({ left: x, behavior: 'instant' });
    }
    for (const { element } of container.scrollers) {
      const by = into(measure(element));
      if (by.x || by.y) element.scrollBy({ left: by.x, top: by.y, behavior: 'instant' });
    }
    const page = into({ left: 0, top: 0, width: view.innerWidth, height: view.innerHeight });
    if (page.x || page.y) view.scrollBy({ left: page.x, top: page.y, behavior: 'instant' });
    placePreview(current, animate);
  }

  function spanOf(current: Session, snapshot: ContainerSnapshot): { start: number; end: number } {
    const vertical = snapshot.registration.axis === 'vertical';
    const liftStart = vertical ? current.liftBox.top : current.liftBox.left;
    const size = vertical ? current.liftBox.height : current.liftBox.width;
    const moved =
      vertical
        ? current.lockAxis === 'x' ? 0 : current.lastY - current.startY
        : current.lockAxis === 'y' ? 0 : current.lastX - current.startX;
    const start = liftStart + moved;
    return snapshot.reversed ? { start: -(start + size), end: -start } : { start, end: start + size };
  }

  function combineIn(current: Session, snapshot: ContainerSnapshot): Slot | null {
    const destination = current.destination;
    if (!destination || destination.container !== snapshot || !snapshot.registration.isCombineEnabled()) return null;
    const vertical = snapshot.registration.axis === 'vertical';
    const scrolled = alongOffset(snapshot, offsetOf(current, snapshot));
    const dragged = spanOf(current, snapshot);
    return snapshot.slots.find((slot, position) => {
      const size = vertical ? slot.box.height : slot.box.width;
      const after = position >= destination.index;
      const start = baselineStart(current, snapshot, slot) - scrolled + (after ? snapshot.room : 0);
      const threshold = size / 4;
      const edge = after ? dragged.end : dragged.start;
      return edge > start + threshold && edge < start + size - threshold;
    }) ?? null;
  }

  function setCombine(current: Session, next: Session['combine']): boolean {
    if (current.combine?.slot === next?.slot) return false;
    current.combine?.slot.item.element.removeAttribute('data-drag-combine');
    next?.slot.item.element.setAttribute('data-drag-combine', '');
    current.combine = next;
    return true;
  }

  function indexIn(current: Session, snapshot: ContainerSnapshot): number {
    const offset = offsetOf(current, snapshot);
    if (snapshot.horizontalScroll) {
      const viewport = containerBox(current, snapshot);
      let index = 0;
      for (const slot of snapshot.slots) {
        const start = slot.box.left - offset.x;
        const end = start + slot.box.width;
        const visibleStart = Math.max(start, viewport.left);
        const visibleEnd = Math.min(end, viewport.left + viewport.width);
        const centre = visibleStart < visibleEnd ? (visibleStart + visibleEnd) / 2 : (start + end) / 2;
        if (snapshot.reversed ? centre > current.lastX : centre < current.lastX) index++;
      }
      return index;
    }
    const { start, end } = spanOf(current, snapshot);
    const scrolled = alongOffset(snapshot, offset);
    if (current.destination?.container !== snapshot) {
      return indexBefore(current, snapshot, scrolled, (start + end) / 2);
    }

    const { slots } = snapshot;
    let index = current.destination.index;
    while (index > 0 && start < slotCentre(current, snapshot, scrolled, slots[index - 1])) index--;
    if (index !== current.destination.index) return index;
    while (index < slots.length && end > slotCentre(current, snapshot, scrolled, slots[index]) + snapshot.room) index++;
    return index;
  }

  function baselineStart(current: Session, snapshot: ContainerSnapshot, slot: Slot): number {
    const start = leading(snapshot, slot.box);
    return snapshot.isHome && slot.original > current.sourceIndex ? start - snapshot.room : start;
  }

  function applyShifts(current: Session, returning = false): void {
    const { destination, home } = current;
    const elements = siblingsOf(current);
    const resting = destination?.container === home && destination.index === current.sourceIndex;
    const foreign = destination && !destination.container.isHome && !destination.container.registration.still ? destination.container : null;
    current.reserved?.registration.element.style.removeProperty('--drag-reserve');
    current.reserved = foreign;
    for (const { registration } of current.containers) registration.element.removeAttribute('data-drag-over');

    const next = returning ? null : tryPlace(current, elements, resting);
    current.seat = next?.seat ?? null;
    if (foreign && next) {
      const { element, axis } = foreign.registration, before = measure(element);
      const growth = axis === 'vertical' ? next.box!.height - before.height : next.box!.width - before.width;
      element.style.setProperty('--drag-reserve', `${Math.max(0, growth) / foreign.scale}px`);
    }
    destination?.container.registration.element.setAttribute('data-drag-over', destination.container.registration.axis);

    const moves = new Map<HTMLElement, Point>();
    if (next) {
      const now = laidOut(current, elements);
      for (const element of elements) {
        const from = now.get(element), to = next.places.get(element);
        if (from && to) moves.set(element, { x: to.x - from.x, y: to.y - from.y });
      }
    }
    for (const { slots, scale } of current.containers) {
      for (const { item: { element } } of slots) {
        const move = moves.get(element) ?? { x: 0, y: 0 };
        let holder = element.parentElement;
        while (holder && !moves.has(holder)) holder = holder.parentElement;
        const carried = holder ? moves.get(holder)! : { x: 0, y: 0 };
        shift(current, element, { x: move.x - carried.x, y: move.y - carried.y }, scale);
      }
    }
  }

  function tryPlace(current: Session, elements: HTMLElement[], resting: boolean) {
    const { destination, item: { element } } = current;
    const list = destination && !destination.container.registration.still ? destination.container : null;
    const view = element.ownerDocument.defaultView ?? window;
    const scrollers = [...new Set(current.containers.flatMap(({ scrollers }) => scrollers.map((scroller) => scroller.element)))]
      .map((scroller) => ({ scroller, left: scroller.scrollLeft, top: scroller.scrollTop }));
    const { scrollX, scrollY } = view;
    const trial = (list && options.tryDrop?.(updateOf(current))) || (resting ? null : standFor(current, list));
    if (!trial) return null;
    const places = laidOut(current, trial.element ? [...elements, trial.element] : elements);
    const box = list ? measure(list.registration.element) : null;
    const landing = trial.element?.isConnected ? measure(trial.element) : null;
    const slide = (inside: (element: HTMLElement) => boolean, x: number, y: number) => {
      if (x || y) for (const [element, place] of places) if (inside(element)) places.set(element, { x: place.x + x, y: place.y + y });
    };
    slide(() => true, view.scrollX - scrollX, view.scrollY - scrollY);
    for (const { scroller, left, top } of scrollers) slide((each) => scroller.contains(each), scroller.scrollLeft - left, scroller.scrollTop - top);
    trial.undo();
    if (view.scrollX !== scrollX || view.scrollY !== scrollY) view.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
    for (const { scroller, left, top } of scrollers) {
      if (scroller.scrollLeft !== left || scroller.scrollTop !== top) scroller.scrollTo({ left, top, behavior: 'instant' });
    }
    let seat: Box | null = null;
    if (list && landing) {
      const place = places.get(trial.element!)!, offset = offsetOf(current, list);
      seat = { ...landing, left: place.x + offset.x, top: place.y + offset.y };
    }
    return { places, box, seat };
  }

  function standFor(current: Session, list: ContainerSnapshot | null): NonNullable<ReturnType<NonNullable<SortableOptions['tryDrop']>>> {
    const { destination, home, item: { element } } = current;
    const display = element.style.getPropertyValue('display'), priority = element.style.getPropertyPriority('display');
    if (list && !current.standIn) current.overlay.appendChild((current.standIn = standInFor(element)).stage);
    const standIn = list ? current.standIn : null;
    if (list && standIn) seatAt(list, destination!.index, element, standIn.element);
    if (!home.registration.still) element.style.setProperty('display', 'none', 'important');
    return {
      element: standIn?.element ?? null,
      undo: () => {
        standIn?.stage.appendChild(standIn.element);
        element.style.setProperty('display', display, priority);
      },
    };
  }

  function laidOut(current: Session, elements: HTMLElement[]): Map<HTMLElement, Point> {
    const view = current.overlay.ownerDocument.defaultView ?? window;
    const drawn = new Map<HTMLElement, Point>();
    const drawnAt = (node: HTMLElement | null): Point => {
      if (!node) return { x: 0, y: 0 };
      const known = drawn.get(node);
      if (known) return known;
      let at = drawnAt(node.parentElement);
      const shifted = current.shifts.get(node);
      if (shifted) {
        const by = translateOf(view.getComputedStyle(node).translate);
        at = { x: at.x + by.x * shifted.scale, y: at.y + by.y * shifted.scale };
      }
      drawn.set(node, at);
      return at;
    };
    return new Map(elements.filter((element) => element.isConnected).map((element) => {
      const box = measure(element), by = drawnAt(element);
      return [element, { x: box.left - by.x, y: box.top - by.y }];
    }));
  }

  function carriedBy(current: Session, element: HTMLElement): Point {
    const carried = { x: 0, y: 0 };
    for (let node: HTMLElement | null = element; node; node = node.parentElement) {
      const shifted = current.shifts.get(node);
      if (!shifted) continue;
      carried.x += shifted.x * shifted.scale;
      carried.y += shifted.y * shifted.scale;
    }
    return carried;
  }

  function shift(current: Session, element: HTMLElement, screen: Point, scale: number): void {
    const near = (value: number) => (Math.abs(value) < 0.1 ? 0 : value / scale);
    const x = near(screen.x), y = near(screen.y);
    const existing = current.shifts.get(element);
    const before = existing ? { x: existing.x, y: existing.y } : { x: 0, y: 0 };
    if (Math.abs(before.x - x) < 0.1 && Math.abs(before.y - y) < 0.1) return;
    if (existing) Object.assign(existing, { x, y });
    else {
      current.shifts.set(element, { x, y, scale, translate: element.style.translate, transition: element.style.transition });
      const { duration, easing } = settings.outOfTheWay;
      element.style.transition = reducedMotion ? 'none' : `translate ${duration}ms ${easing}`;
    }
    options.onMovement?.({ element, phase: 'drag', x: (x - before.x) * scale, y: (y - before.y) * scale });
    element.style.translate = x || y ? `${x}px ${y}px` : 'none';
  }

  function scheduleAutoScroll(current: Session): void {
    if (current.scrollFrame !== null) return;
    const view = current.overlay.ownerDocument.defaultView;
    if (!view) return;
    const step = (time: number) => {
      if (session !== current || current.dropping) return;
      current.scrollFrame = null;
      const elapsed = current.scrollTime === null ? scrollFrame : time - current.scrollTime;
      current.scrollTime = time;
      if (autoScroll(current, Math.min(2, Math.max(0.25, elapsed / scrollFrame)))) {
        updateImpact(current);
        current.scrollFrame = view.requestAnimationFrame(step);
      } else {
        current.scrollTime = null;
      }
    };
    current.scrollFrame = view.requestAnimationFrame(step);
  }

  function autoScroll(current: Session, frames: number): boolean {
    const view = current.overlay.ownerDocument.defaultView;
    if (!view) return false;
    let takenX = false, takenY = false, moved = false;
    const scroll = (key: object, speed: { x: number; y: number }, by: (x: number, y: number) => void, at: () => { x: number; y: number }) => {
      const x = takenX ? 0 : speed.x, y = takenY ? 0 : speed.y;
      const owed = current.scrollOwed.get(key) ?? { x: 0, y: 0 };
      current.scrollOwed.set(key, owed);
      owed.x = x ? owed.x + x * frames : 0;
      owed.y = y ? owed.y + y * frames : 0;
      if (!x && !y) return;
      const stepX = Math.trunc(owed.x), stepY = Math.trunc(owed.y);
      owed.x -= stepX;
      owed.y -= stepY;
      const before = at();
      if (stepX || stepY) by(stepX, stepY);
      const after = at();
      const wentX = stepX ? after.x !== before.x : !!x, wentY = stepY ? after.y !== before.y : !!y;
      takenX ||= wentX;
      takenY ||= wentY;
      moved ||= wentX || wentY;
    };
    const container = current.destination?.container ?? current.home;
    if (container.horizontalScroll) {
      const element = container.registration.element;
      const box = containerBox(current, container);
      if (contains(box, current.lastX, current.lastY)) {
        scroll(element, { x: edgeSpeed(current, element, box).x, y: 0 },
          x => element.scrollBy({ left: x, behavior: 'instant' }), () => ({ x: element.scrollLeft, y: element.scrollTop }));
      }
    }
    for (const { element } of container.scrollers) {
      const box = measure(element);
      if (!contains(box, current.lastX, current.lastY)) continue;
      scroll(element, edgeSpeed(current, element, box), (x, y) => element.scrollBy(x, y), () => ({ x: element.scrollLeft, y: element.scrollTop }));
      if (takenX && takenY) return true;
    }
    const page = { left: 0, top: 0, width: view.innerWidth, height: view.innerHeight };
    scroll(view, edgeSpeed(current, view, page), (x, y) => view.scrollBy(x, y), () => ({ x: view.scrollX, y: view.scrollY }));
    return moved;
  }

  function edgeSpeed(current: Session, key: object, box: Box): { x: number; y: number } {
    const armed = current.scrollArmed.get(key) ?? { left: false, right: false, top: false, bottom: false };
    current.scrollArmed.set(key, armed);
    const along = (position: number, lifted: number, start: number, length: number, before: 'left' | 'top', after: 'right' | 'bottom') => {
      const edge = Math.min(settings.autoScrollEdge, length / 5);
      if (edge <= 0) return 0;
      const fromStart = position - start;
      const fromEnd = start + length - position;
      if (fromStart >= edge || position <= lifted - scrollIntent) armed[before] = true;
      if (fromEnd >= edge || position >= lifted + scrollIntent) armed[after] = true;
      if (fromStart < edge) return armed[before] ? -maxScrollSpeed * ((edge - Math.max(fromStart, 0)) / edge) ** 2 : 0;
      if (fromEnd < edge) return armed[after] ? maxScrollSpeed * ((edge - Math.max(fromEnd, 0)) / edge) ** 2 : 0;
      return 0;
    };
    const x = along(current.lastX, current.startX, box.left, box.width, 'left', 'right');
    const y = along(current.lastY, current.startY, box.top, box.height, 'top', 'bottom');
    return { x, y };
  }

  async function drop(reason: SortableResult['reason']): Promise<void> {
    const current = session;
    if (!current || current.dropping) return;
    current.dropping = true;
    const view = current.overlay.ownerDocument.defaultView ?? window;
    current.width = view.innerWidth;
    if (options.onMovement) watchUse(current, view);
    if (current.scrollFrame !== null) view.cancelAnimationFrame(current.scrollFrame);
    if (current.impactFrame !== null) view.cancelAnimationFrame(current.impactFrame);

    if (reason === 'DROP' && current.combine) {
      const { container, slot } = current.combine;
      const result: SortableResult = { ...startOf(current), destination: null, combine: combineOf(current), reason };
      const offset = offsetOf(current, container);
      const carried = carriedBy(current, slot.item.element);
      const x = slot.box.left + carried.x - offset.x - current.liftBox.left;
      const y = slot.box.top + carried.y - offset.y - current.liftBox.top;
      const { maxDuration, easing } = settings.drop;
      if (reducedMotion) {
        finish(current, result);
        return;
      }
      current.preview.style.transition = `transform ${maxDuration}ms ${easing}, opacity ${maxDuration}ms ${easing}`;
      current.preview.style.transform = previewTransform(x, y, current.previewScale * 0.75);
      current.preview.style.opacity = '0';
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        finish(current, result);
      };
      current.land = done;
      current.preview.addEventListener('transitionend', done, { once: true });
      setTimeout(done, maxDuration + 50);
      return;
    }
    setCombine(current, null);
    if (reason === 'CANCEL' && current.mode === 'FLUID') swallowRelease(view, current.pointerId);

    if (reason === 'DROP' && !current.destination && current.mode === 'FLUID') {
      if (options.onDropOutside?.(startOf(current), { x: current.lastX, y: current.lastY })) {
        finish(current, { ...startOf(current), destination: null, combine: null, reason: 'DROP' });
        return;
      }
    }
    const returning = reason === 'CANCEL' || !current.destination;
    if (returning) {
      current.destination = { container: current.home, index: current.sourceIndex };
      applyShifts(current, true);
    }

    let finalElement: HTMLElement | null = null;
    let finalBox: Box | null = null;
    const settle = (siblings: HTMLElement[], before: Map<HTMLElement, DOMRect>, resting: Map<HTMLElement, Box>, scrolled: ReturnType<typeof scrollOffsets>) => {
      const displaced = new Map<HTMLElement, { x: number; y: number }>();
      current.committed = { boxes: new Map(), scrolled: scrollOffsets(siblings) };
      for (const element of siblings) {
        if (!element.isConnected || element === finalElement) continue;
        const old = before.get(element)!, next = element.getBoundingClientRect();
        const aligned = unscrolled(next, scrolled.get(element)!, current.committed.scrolled.get(element)!);
        reportDrop(current, element, resting.get(element)!, aligned);
        displaced.set(element, { x: old.left - aligned.left, y: old.top - aligned.top });
        current.committed.boxes.set(element, { left: next.left, top: next.top, width: next.width, height: next.height });
      }
      const slides: Array<[HTMLElement, Point, string]> = [];
      for (const [element, from] of reducedMotion ? [] : displaced) {
        let holder = element.parentElement;
        while (holder && !displaced.has(holder)) holder = holder.parentElement;
        const carried = holder ? displaced.get(holder)! : { x: 0, y: 0 };
        const x = from.x - carried.x, y = from.y - carried.y;
        if (Math.abs(x) < 0.01 && Math.abs(y) < 0.01) continue;
        slides.push([element, { x, y }, (element.ownerDocument.defaultView ?? window).getComputedStyle(element).translate]);
      }
      for (const [element, { x, y }, translate] of slides) {
        const animation = element.animate([{ translate: `${x}px ${y}px` }, { translate }], { duration: settings.outOfTheWay.duration, easing: settings.outOfTheWay.easing });
        if (!animation) continue;
        settling.add(animation);
        animation.addEventListener?.('finish', () => settling.delete(animation));
        animation.addEventListener?.('cancel', () => settling.delete(animation));
      }
    };
    if (reason === 'DROP' && options.prepareDrop) {
      current.preparing = true;
      const siblings = siblingsOf(current);
      const before = new Map(siblings.map(element => [element, element.getBoundingClientRect()]));
      const resting = restingBoxes(current, siblings);
      const scrolled = scrollOffsets(siblings);
      for (const [element, saved] of current.shifts) { element.style.transition = 'none'; element.style.translate = saved.translate; }
      current.reserved?.registration.element.style.removeProperty('--drag-reserve');
      try {
        const prepared = options.prepareDrop({ ...startOf(current), destination: returning ? null : locationOf(current.destination!), combine: null, reason });
        const resolved = promiseLike(prepared) ? await prepared : prepared;
        const locate = typeof resolved === 'function' ? resolved : () => resolved;
        finalElement = locate();
        if (session !== current) return;
        if (finalElement?.isConnected) {
          current.landing = { element: finalElement, visibility: finalElement.style.visibility };
          finalElement.style.visibility = 'hidden';
        }
        finalBox = finalElement?.isConnected ? measure(finalElement) : null;
        settle(siblings, before, resting, scrolled);
        await new Promise<void>(resolve => (current.overlay.ownerDocument.defaultView ?? window).requestAnimationFrame(() => resolve()));
        if (session !== current) return;
        const updated = locate();
        if (updated !== finalElement) {
          if (current.landing) current.landing.element.style.visibility = current.landing.visibility;
          finalElement = updated;
          if (finalElement?.isConnected) { current.landing = { element: finalElement, visibility: finalElement.style.visibility }; finalElement.style.visibility = 'hidden'; }
          finalBox = finalElement?.isConnected ? restingBox(finalElement, current.shifts) : null;
        }
      } catch (error) {
        if (session === current) finish(current, { ...startOf(current), destination: null, combine: null, reason: 'CANCEL' });
        reportFailure(view, error);
        return;
      }
    }
    const landingContainer = current.destination?.container;
    if (landingContainer?.horizontalScroll) {
      const box = containerBox(current, landingContainer);
      const inset = [box.top, view.innerWidth - box.left - box.width, view.innerHeight - box.top - box.height, box.left];
      current.overlay.style.clipPath = `inset(${inset.map(value => `${Math.max(0, value)}px`).join(' ')})`;
    }
    const target = finalBox ? { x: finalBox.left - current.liftBox.left, y: finalBox.top - current.liftBox.top } : targetPosition(current);
    const from = parseTranslate(current.preview.style.transform);
    const distance = Math.hypot(target.x - from.x, target.y - from.y);
    const { minDuration, maxDuration, easing } = settings.drop;
    const lands = !returning && !!current.destination?.container.registration.still;
    const duration = distance < 0.5 || reducedMotion || lands ? 0 : minDuration + (maxDuration - minDuration) * Math.min(distance / maxDropDistance, 1);

    const result: SortableResult = {
      ...startOf(current),
      destination: returning || !current.destination ? null : locationOf(current.destination),
      combine: null,
      reason,
    };

    if (duration === 0) {
      finish(current, result);
      return;
    }
    current.preview.style.transition = `transform ${duration}ms ${easing}`;
    current.preview.style.transform = previewTransform(target.x, target.y, current.previewScale);
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      finish(current, result);
    };
    current.land = done;
    current.preview.addEventListener('transitionend', done, { once: true });
    setTimeout(done, duration + 50);
  }

  function targetPosition(current: Session): Point {
    const { liftBox, home, seat } = current;
    const { container: snapshot, index } = current.destination ?? { container: home, index: current.sourceIndex };
    const offset = offsetOf(current, snapshot);
    if (seat) return { x: seat.left - offset.x - liftBox.left, y: seat.top - offset.y - liftBox.top };
    if (snapshot.isHome && index === current.sourceIndex) return { x: -offset.x, y: -offset.y };

    const vertical = snapshot.registration.axis === 'vertical';
    const { slots } = snapshot, over = stillSlot(snapshot, index), last = slots.at(-1);
    const start = over
      ? leading(snapshot, over.box)
      : last
        ? leading(snapshot, last.box) + (vertical ? last.box.height : last.box.width) + snapshot.gap
        : leading(snapshot, snapshot.box) + snapshot.paddingStart + snapshot.marginStart;
    const along = snapshot.reversed ? -start - (vertical ? liftBox.height : liftBox.width) : start;
    const box = snapshot.isHome ? liftBox : {
      left: snapshot.box.left + liftBox.left - home.box.left,
      top: snapshot.box.top + liftBox.top - home.box.top,
    };
    const carried = carriedBy(current, snapshot.registration.element);
    return {
      x: (vertical ? box.left : along) + carried.x - offset.x - liftBox.left,
      y: (vertical ? along : box.top) + carried.y - offset.y - liftBox.top,
    };
  }

  function stillSlot(snapshot: ContainerSnapshot, index: number): Slot | undefined {
    if (!snapshot.isHome) return snapshot.slots[index];
    return snapshot.slots.find((slot) => slot.original === index);
  }

  function finish(current: Session, result: SortableResult): void {
    const at = announcement(current);
    const siblings = options.onMovement && !current.preparing ? siblingsOf(current) : [];
    const resting = restingBoxes(current, siblings);
    const scrolled = scrollOffsets(siblings);
    try {
      options.onDragEnd?.(result);
    } finally {
      cleanup(current);
    }
    const view = current.overlay.ownerDocument.defaultView ?? window;
    if (siblings.length) {
      view.requestAnimationFrame(() => {
        if (current.used || (session && session !== current)) return;
        const now = scrollOffsets(siblings);
        for (const element of siblings) if (element.isConnected) reportDrop(current, element, resting.get(element)!, unscrolled(measure(element), scrolled.get(element)!, now.get(element)!));
      });
    }
    const committed = options.onMovement ? current.committed : undefined;
    if (committed) {
      view.requestAnimationFrame(() => {
        if (current.used || (session && session !== current)) return;
        const elements = [...committed.boxes.keys()].filter((element) => element.isConnected);
        const now = scrollOffsets(elements), boxes = restingBoxes(current, elements);
        for (const element of elements) reportDrop(current, element, committed.boxes.get(element)!, unscrolled(boxes.get(element)!, committed.scrolled.get(element)!, now.get(element)!));
      });
    }
    if (current.unwatch) view.requestAnimationFrame(current.unwatch);
    if (result.combine && current.combine) announce(messages.combined(current.item.label(), current.combine.slot.item.label()));
    else if (at) announce(result.reason === 'DROP' && result.destination ? messages.dropped(at) : messages.returned(at));
    if (current.mode === 'SNAP') {
      for (const registration of items.values()) {
        if (registration.id === current.item.id && registration.element.isConnected) {
          registration.handle.focus({ preventScroll: true });
          break;
        }
      }
    }
  }

  function siblingsOf(current: Session): HTMLElement[] {
    return [...new Set(current.containers.flatMap((snapshot) => snapshot.slots.map((slot) => slot.item.element)))].filter((element) => element.isConnected);
  }

  function restingBoxes(current: Session, elements: HTMLElement[]): Map<HTMLElement, Box> {
    const offsets = new Map<HTMLElement, Point>();
    return new Map(elements.map((element) => [element, restingBox(element, current.shifts, offsets)]));
  }

  function watchUse(current: Session, view: Window): void {
    const inputs = ['pointerdown', 'keydown', 'beforeinput'];
    const use = () => { current.used = true; };
    const views = [view];
    try {
      for (let outer = view; outer.parent !== outer; outer = outer.parent) if (outer.parent.document) views.push(outer.parent);
    } catch {}
    for (const seen of views) for (const input of inputs) seen.addEventListener(input, use, true);
    current.unwatch = () => { for (const seen of views) for (const input of inputs) seen.removeEventListener(input, use, true); };
  }

  function reportDrop(current: Session, element: HTMLElement, resting: Box, next: Box): void {
    if (!element.getClientRects().length || element.ownerDocument.defaultView?.innerWidth !== current.width) return;
    const x = next.left - resting.left, y = next.top - resting.top;
    if (Math.abs(x) > 1 || Math.abs(y) > 1) options.onMovement?.({ element, phase: 'drop', x, y });
  }

  function cleanup(current: Session): void {
    const element = current.item.element;
    const view = current.overlay.ownerDocument.defaultView ?? window;
    for (const [shifted, saved] of current.shifts) {
      shifted.style.transition = 'none';
      shifted.style.translate = saved.translate;
    }
    const restored = [...current.shifts];
    view.requestAnimationFrame(() => {
      view.requestAnimationFrame(() => {
        for (const [shifted, saved] of restored) shifted.style.transition = saved.transition;
      });
    });
    if (current.landing) current.landing.element.style.visibility = current.landing.visibility;
    element.style.visibility = current.sourceVisibility;
    element.removeAttribute('data-drag-source');
    current.combine?.slot.item.element.removeAttribute('data-drag-combine');
    current.reserved?.registration.element.style.removeProperty('--drag-reserve');
    for (const snapshot of current.containers) snapshot.registration.element.removeAttribute('data-drag-over');
    current.overlay.remove();
    element.ownerDocument.documentElement.removeAttribute('data-drag-active');
    element.ownerDocument.documentElement.removeAttribute('data-drag-outside');
    session = null;
    removeWindowListeners();
  }

  function closestContainer(registration: ItemRegistration): ContainerRegistration | null {
    let element = registration.element.parentElement;
    while (element) {
      const candidate = containers.get(element);
      if (candidate && candidate.type === registration.type) return candidate;
      element = element.parentElement;
    }
    return null;
  }

  function membersOf(type: string): Map<ContainerRegistration, ItemRegistration[]> {
    const members = new Map<ContainerRegistration, ItemRegistration[]>();
    const holders = new Map<HTMLElement | null, ContainerRegistration | null>();
    for (const candidate of items.values()) {
      if (candidate.type !== type || !candidate.element.isConnected) continue;
      const parent = candidate.element.parentElement;
      let holder = holders.get(parent);
      if (holder === undefined) holders.set(parent, holder = closestContainer(candidate));
      if (!holder) continue;
      const held = members.get(holder);
      if (held) held.push(candidate);
      else members.set(holder, [candidate]);
    }
    for (const held of members.values()) held.sort((a, b) =>
      a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    return members;
  }

  function startOf(current: Session): SortableStart {
    return {
      draggableId: current.item.id,
      type: current.item.type,
      source: { droppableId: current.home.registration.id, index: current.sourceIndex },
      mode: current.mode,
    };
  }

  function updateOf(current: Session): SortableUpdate {
    return {
      ...startOf(current),
      destination: current.destination && !current.combine ? locationOf(current.destination) : null,
      combine: combineOf(current),
    };
  }

  function combineOf(current: Session): SortableCombine | null {
    return current.combine
      ? { draggableId: current.combine.slot.item.id, droppableId: current.combine.container.registration.id }
      : null;
  }

  function registrationFor(lifted: ItemRegistration): ItemRegistration | null {
    if (lifted.element.isConnected && items.get(lifted.element) === lifted) return lifted;
    for (const candidate of items.values()) {
      if (candidate.id === lifted.id && candidate.type === lifted.type && candidate.element.isConnected) return candidate;
    }
    return null;
  }

  function locationOf(destination: NonNullable<Session['destination']>): SortableLocation {
    return { droppableId: destination.container.registration.id, index: destination.index };
  }

  return {
    container,
    item,
    isDragging: () => session !== null,
    retry: () => { if (session?.destination && !session.dropping) applyShifts(session); },
    cancel: () => {
      clearPending();
      if (session && !session.dropping) void drop('CANCEL');
    },
    destroy: () => {
      destroyed = true;
      clearPending();
      forgetRelease?.();
      forgetPress?.();
      if (session?.land) session.land();
      else if (session && !session.preparing) finish(session, { ...startOf(session), destination: null, combine: null, reason: 'CANCEL' });
      for (const release of [...releases]) release();
      for (const { view, instructions, liveRegion } of documents.values()) {
        view.removeEventListener('pointerdown', onPointerDown, true);
        view.removeEventListener('keydown', onHandleKeyDown, true);
        instructions.remove(); liveRegion.remove();
      }
      documents.clear();
      containers.clear();
      items.clear();
      handles.clear();
    },
  };
}

function reportFailure(view: Window, error: unknown): void {
  const report = (view as Window & { reportError?: (error: unknown) => void }).reportError;
  if (typeof report === 'function') report.call(view, error);
  else setTimeout(() => { throw error; });
}

function promiseLike<T>(value: T | Promise<T>): value is Promise<T> {
  return !!value && typeof (value as Promise<T>).then === 'function';
}

function activeElement(document: Document): Element | null {
  let active = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

function isWriting(item: HTMLElement): boolean {
  let node: Node | null = activeElement(item.ownerDocument);
  if (!(node as Element | null)?.closest(writable)) return false;
  while (node && node !== item) node = node.parentNode ?? (node as ShadowRoot).host ?? null;
  return node === item;
}

function pressesWriting(event: PointerEvent, item: HTMLElement): boolean {
  for (const node of event.composedPath()) {
    const element = eventElement(node);
    if (!element) continue;
    if (element.matches('input, textarea, select, button')) return false;
    if (element.matches(writable)) return true;
    if (element === item) return false;
  }
  return false;
}

function eventElement(target: EventTarget | null): Element | null {
  return target && (target as Node).nodeType === 1 ? target as Element : null;
}

let instanceCount = 0;

const scrollKeys = new Set(['Home', 'End', 'PageUp', 'PageDown']);
const arrows = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
} as const;

function centreOf(box: Box): { x: number; y: number } {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function raiseAboveTopLayer(overlay: HTMLElement, source: HTMLElement): void {
  let raised = false;
  try {
    raised = !!source.closest(':modal, :popover-open') && typeof overlay.showPopover === 'function';
  } catch {}
  if (!raised) return;
  overlay.setAttribute('popover', 'manual');
  Object.assign(overlay.style, { width: 'auto', height: 'auto', maxWidth: 'none', maxHeight: 'none', margin: '0', padding: '0', border: '0', background: 'transparent', overflow: 'visible' });
  try {
    overlay.showPopover();
  } catch {}
}

function hiddenText(document: Document, id: string): HTMLElement {
  const element = document.createElement('div');
  element.id = id;
  Object.assign(element.style, {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: '0',
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
    border: '0',
  });
  document.body.appendChild(element);
  return element;
}

function labelOf(element: HTMLElement, handle: HTMLElement): string {
  const named = element.getAttribute('aria-label') ?? handle.getAttribute('aria-label');
  const text = named ?? element.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  return text.length > 60 ? `${text.slice(0, 59)}…` : text || 'Item';
}

function scaleOf(element: HTMLElement, box: Box): number {
  if (element.offsetWidth <= 0 || box.width <= 0) return 1;
  const scale = box.width / element.offsetWidth;
  return Math.abs(scale - 1) < 0.02 ? 1 : scale;
}

function previewTransform(x: number, y: number, scale: number): string {
  return `translate3d(${x}px, ${y}px, 0)${scale === 1 ? '' : ` scale(${scale})`}`;
}

function measure(element: HTMLElement): Box {
  const rect = element.getBoundingClientRect();
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function intersect(a: Box, b: Box): Box {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.left + a.width, b.left + b.width);
  const bottom = Math.min(a.top + a.height, b.top + b.height);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

function contains(box: Box, x: number, y: number): boolean {
  return x >= box.left && x < box.left + box.width && y >= box.top && y < box.top + box.height;
}

function leading(snapshot: ContainerSnapshot, box: Box): number {
  const vertical = snapshot.registration.axis === 'vertical';
  const start = vertical ? box.top : box.left;
  return snapshot.reversed ? -(start + (vertical ? box.height : box.width)) : start;
}

function alongOffset(snapshot: ContainerSnapshot, offset: { x: number; y: number }): number {
  const value = snapshot.registration.axis === 'vertical' ? offset.y : offset.x;
  return snapshot.reversed ? -value : value;
}

function seatAt(list: ContainerSnapshot, index: number, source: HTMLElement, standIn: HTMLElement): void {
  const { slots, registration: { element: root } } = list;
  const alone = (holder: HTMLElement) => !holder.contains(source) && slots.filter(({ item }) => holder.contains(item.element)).length === 1;
  const outermost = (slot: Slot | undefined) => {
    let node = slot?.item.element;
    if (!node?.isConnected) return null;
    while (node.parentElement && node.parentElement !== root && root.contains(node.parentElement) && alone(node.parentElement)) node = node.parentElement;
    return node;
  };
  const next = outermost(slots[index]), previous = next ? null : outermost(slots[index - 1]);
  if (next) next.before(standIn);
  else if (previous) previous.after(standIn);
  else root.append(standIn);
}

function translateOf(value: string): Point {
  if (!value || value === 'none') return { x: 0, y: 0 };
  const [x = '0', y = '0'] = value.trim().split(/\s+/);
  return { x: parsePixels(x), y: parsePixels(y) };
}

function restingBox(element: HTMLElement, shifts: Map<HTMLElement, { scale: number }>, offsets = new Map<HTMLElement, Point>()): Box {
  const box = measure(element);
  const view = element.ownerDocument.defaultView ?? window;
  const offsetTo = (node: HTMLElement | null): Point => {
    if (!node) return { x: 0, y: 0 };
    const known = offsets.get(node);
    if (known) return known;
    let offset = offsetTo(node.parentElement);
    const set = node.style.translate, drawn = view.getComputedStyle(node).translate;
    if (set !== drawn && (set || drawn !== 'none')) {
      const target = translateOf(set), now = translateOf(drawn), scale = shifts.get(node)?.scale ?? 1;
      offset = { x: offset.x + (target.x - now.x) * scale, y: offset.y + (target.y - now.y) * scale };
    }
    offsets.set(node, offset);
    return offset;
  };
  const offset = offsetTo(element);
  return { ...box, left: box.left + offset.x, top: box.top + offset.y };
}

function scrollOffsets(elements: HTMLElement[]): Map<HTMLElement, { x: number; y: number }> {
  const byParent = new Map<Element | null, { x: number; y: number }>();
  return new Map(elements.map((element) => {
    let offset = byParent.get(element.parentElement);
    if (!offset) {
      const view = element.ownerDocument.defaultView ?? window;
      const { body, documentElement } = element.ownerDocument;
      let x = 0, y = 0, fixed = false;
      for (let node = element.parentElement; node && node !== body && node !== documentElement && !fixed; node = node.parentElement) {
        const style = view.getComputedStyle(node);
        if (/^(auto|scroll|overlay)$/.test(style.overflowX) || /^(auto|scroll|overlay)$/.test(style.overflowY)) {
          x += node.scrollLeft;
          y += node.scrollTop;
        }
        fixed = style.position === 'fixed';
      }
      offset = fixed ? { x, y } : { x: x + view.scrollX, y: y + view.scrollY };
      byParent.set(element.parentElement, offset);
    }
    return [element, offset];
  }));
}

function unscrolled(box: Box, then: { x: number; y: number }, now: { x: number; y: number }): Box {
  return { ...box, left: box.left + now.x - then.x, top: box.top + now.y - then.y };
}

function parsePixels(value: string): number {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : 0;
}

function parseTranslate(transform: string): { x: number; y: number } {
  const match = /translate3d\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(transform);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 };
}

function scrollParents(element: HTMLElement): HTMLElement[] {
  const parents: HTMLElement[] = [];
  const view = element.ownerDocument.defaultView;
  let parent = element.parentElement;
  while (parent && parent !== element.ownerDocument.body && parent !== element.ownerDocument.documentElement) {
    const style = view?.getComputedStyle(parent);
    const scrolls = (value: string | undefined) => value === 'auto' || value === 'scroll' || value === 'overlay';
    if (style && (scrolls(style.overflowY) || scrolls(style.overflowX))) parents.push(parent);
    parent = parent.parentElement;
  }
  return parents;
}

function paintsNoBackground(style: CSSStyleDeclaration): boolean {
  return (!style.backgroundImage || style.backgroundImage === 'none') && /^(transparent|rgba\([^)]*,\s*0\)|)$/.test(style.backgroundColor.trim());
}

function standOnBackground(preview: HTMLElement, source: HTMLElement): void {
  const view = source.ownerDocument.defaultView;
  if (!view || !paintsNoBackground(view.getComputedStyle(source))) return;
  for (let node: Element | null = source.parentElement; node; node = node.parentElement ?? ((node.getRootNode() as ShadowRoot).host ?? null)) {
    const style = view.getComputedStyle(node);
    if (style.backgroundColor && !paintsNoBackground(style)) {
      preview.style.setProperty('background-color', style.backgroundColor, 'important');
      return;
    }
  }
}

const unstyled = /^(style|script|template|link|meta|title|head)$/;

function copyProperties(element: Element, target: Element): void {
  const properties = (element.constructor as { elementProperties?: unknown }).elementProperties;
  if (!(properties instanceof Map)) return;
  for (const name of properties.keys() as Iterable<PropertyKey>) {
    (target as unknown as Record<PropertyKey, unknown>)[name] = (element as unknown as Record<PropertyKey, unknown>)[name];
  }
}

function copyShadow(element: Element, target: Element): ShadowRoot | null {
  const shadow = element.shadowRoot;
  if (!shadow || target.shadowRoot || element.ownerDocument.defaultView?.customElements?.get(element.localName)) return null;
  try {
    const root = target.attachShadow({ mode: 'open' });
    for (const child of Array.from(shadow.childNodes)) root.appendChild(child.cloneNode(true));
    if (shadow.adoptedStyleSheets?.length) root.adoptedStyleSheets = [...shadow.adoptedStyleSheets];
    return root;
  } catch {
    return null;
  }
}

function standInFor(source: HTMLElement): NonNullable<Session['standIn']> {
  const element = source.cloneNode(true) as HTMLElement;
  const copy = (from: ParentNode, to: ParentNode): void => {
    const originals = from.children, copies = to.children;
    for (let index = 0; index < originals.length && index < copies.length; index++) dress(originals[index], copies[index]);
  };
  const dress = (from: Element, to: Element): void => {
    copyProperties(from, to);
    for (const name of ['id', 'name', 'autofocus', 'data-drag-handle', 'data-drag-source']) to.removeAttribute(name);
    if (/^(img|video)$/.test(from.localName)) {
      const { naturalWidth, naturalHeight, videoWidth, videoHeight } = from as HTMLImageElement & HTMLVideoElement;
      const width = naturalWidth || videoWidth, height = naturalHeight || videoHeight;
      if (width && height && !to.hasAttribute('width') && !to.hasAttribute('height')) {
        to.setAttribute('width', String(width));
        to.setAttribute('height', String(height));
      }
    }
    if (/^(iframe|video|audio|embed|object)$/.test(from.localName)) {
      for (const name of ['src', 'srcdoc', 'data', 'autoplay']) to.removeAttribute(name);
      for (const child of to.querySelectorAll('source')) child.remove();
      return;
    }
    const root = copyShadow(from, to);
    if (root) copy(from.shadowRoot!, root);
    copy(from, to);
  };
  dress(source, element);
  const stage = source.ownerDocument.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.inert = true;
  Object.assign(stage.style, { position: 'absolute', visibility: 'hidden', width: `${source.offsetWidth}px` });
  stage.appendChild(element);
  return { element, stage };
}

const logical = /(^|-)(block|inline)(-|$)|^(border|corner)-(start|end)-/;
const plain = /^(a|b|button|code|div|em|h[1-6]|i|label|li|ol|p|section|small|span|strong|t[dhr]|time|ul)$/;

type Pinned = { standard: string[] | null; repeats: boolean; customFrom: number };
type Dressed = { element: Element; copy: Element; values: string[] };

let known: Pick<Pinned, 'standard' | 'repeats'> | null = null;

function pinnedFrom(style: CSSStyleDeclaration, document: Document): Pinned {
  const all = Array.from(style), listed = all.filter((property) => !property.startsWith('--'));
  if (listed.length <= 100) return { standard: null, repeats: false, customFrom: 0 };
  if (!known) {
    const names = new Set(listed), probe = document.createElement('i').style;
    let repeats = true;
    const standard = listed.filter((property) => {
      if (logical.test(property)) return false;
      probe.cssText = '';
      probe.setProperty(property, 'inherit');
      const parts = Array.from(probe);
      if (parts.includes(property) || !parts.some((part) => names.has(part))) return true;
      if (parts.every((part) => names.has(part))) return false;
      repeats = false;
      return true;
    });
    known = { standard, repeats };
  }
  const last = all.length > listed.length && all.slice(listed.length).every((property) => property.startsWith('--'));
  return { ...known, customFrom: last ? listed.length : 0 };
}

function isPlain(element: Element): boolean {
  return plain.test(element.localName) && element.namespaceURI === 'http://www.w3.org/1999/xhtml' && !element.shadowRoot && !element.hasAttribute('style') && !element.hasAttribute('is');
}

function redress(target: Element, element: Element, like: Dressed): HTMLElement | SVGElement {
  const fresh = like.copy.cloneNode(false) as HTMLElement | SVGElement;
  for (const name of like.element.getAttributeNames()) if (!element.hasAttribute(name)) fresh.removeAttribute(name);
  for (const attribute of element.attributes) {
    if (like.element.getAttribute(attribute.name) !== attribute.value) fresh.setAttributeNode(attribute.cloneNode() as Attr);
  }
  fresh.append(...target.childNodes);
  target.replaceWith(fresh);
  return fresh;
}

function cloneForPreview(source: HTMLElement): { clone: HTMLElement; scrolled: Array<[Element, number, number]> } {
  const clone = source.cloneNode(true) as HTMLElement;
  const view = source.ownerDocument.defaultView!;
  const scrolled: Array<[Element, number, number]> = [];
  const sourceStyle = view.getComputedStyle(source);
  const { standard, repeats, customFrom } = pinnedFrom(sourceStyle, source.ownerDocument);
  const alike = new Map<string, Dressed>();
  const inherited = new Map<string, string>();
  const paint = (from: HTMLCanvasElement, to: HTMLCanvasElement) => {
    try { to.getContext('2d')?.drawImage(from, 0, 0); } catch {}
  };
  const drawsPseudo = (element: Element, pseudo: string) => {
    const content = view.getComputedStyle(element, pseudo).content;
    return !!content && content !== 'none' && content !== 'normal';
  };
  const copy = (element: Element, target: Element, drawn = false): void => {
    let styled = target as HTMLElement | SVGElement;
    if (drawn) {
      if (element.scrollLeft || element.scrollTop) scrolled.push([target, element.scrollLeft, element.scrollTop]);
      if (element.localName === 'canvas') paint(element as HTMLCanvasElement, target as HTMLCanvasElement);
    } else if (styled.style && !unstyled.test(element.localName)) {
      copyProperties(element, target);
      const style = view.getComputedStyle(element);
      if (element !== source && style.display === 'none') {
        styled.style.setProperty('display', 'none', 'important');
        return;
      }
      if (!standard || element === source) {
        for (const property of Array.from(style)) {
          const value = style.getPropertyValue(property);
          if (property.startsWith('--')) inherited.set(property, value);
          styled.style.setProperty(property, value, 'important');
        }
      } else {
        const keys = repeats && isPlain(element) ? [`${element.localName} ${element.getAttribute('class')}`, element.localName] : [];
        const like = alike.get(keys[0]) ?? alike.get(keys[1]);
        const values = standard.map((property) => style.getPropertyValue(property));
        if (like) target = styled = redress(target, element, like);
        standard.forEach((property, index) => {
          if (values[index] === like?.values[index]) return;
          if (like) styled.style.removeProperty(property);
          styled.style.setProperty(property, values[index], 'important');
        });
        let own = false;
        if (element.localName.includes('-') || !!element.shadowRoot || drawsPseudo(element, '::before') || drawsPseudo(element, '::after')) {
          for (let index = customFrom; index < style.length; index++) {
            const property = style[index];
            if (!property.startsWith('--')) continue;
            const value = style.getPropertyValue(property);
            if (inherited.get(property) === value) continue;
            styled.style.setProperty(property, value, 'important');
            own = true;
          }
        }
        if (!own) for (const key of keys) if (!alike.has(key)) alike.set(key, { element, copy: styled, values });
      }
      styled.style.setProperty('pointer-events', 'none', 'important');
      target.removeAttribute('contenteditable');
      if (element.scrollLeft || element.scrollTop) scrolled.push([target, element.scrollLeft, element.scrollTop]);
      if (element.localName === 'canvas') paint(element as HTMLCanvasElement, target as HTMLCanvasElement);
    }
    const root = copyShadow(element, target);
    if (root) pairs(element.shadowRoot!, root, true);
    pairs(element, target, drawn);
  };
  const pairs = (from: ParentNode, to: ParentNode, drawn: boolean): void => {
    const originals = from.children, copies = to.children;
    for (let index = 0; index < originals.length && index < copies.length; index++) copy(originals[index], copies[index], drawn);
  };
  copy(source, clone);
  for (const property of ['inset', 'inset-block', 'inset-inline', 'inset-block-start', 'inset-block-end', 'inset-inline-start', 'inset-inline-end', 'top', 'right', 'bottom', 'left', 'margin-block', 'margin-inline', 'margin-block-start', 'margin-block-end', 'margin-inline-start', 'margin-inline-end']) clone.style.removeProperty(property);
  clone.removeAttribute('id');
  clone.removeAttribute('data-drag-source');
  clone.style.visibility = 'visible';
  for (const element of clone.querySelectorAll('[id]')) element.removeAttribute('id');
  for (const element of clone.querySelectorAll('[data-drag-handle]')) element.removeAttribute('data-drag-handle');
  clone.removeAttribute('data-drag-handle');
  return { clone, scrolled };
}
