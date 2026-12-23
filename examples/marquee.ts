import type { Cleanup } from '../src/types';
import { all, one, scale, slide } from './kit/dom';
import { createHand } from './kit/hand';
import { createMarquee } from './kit/marquee';
import { picture, sceneNames } from './kit/pictures';

export const markup = () => {
  const frames = Array.from({ length: 24 }, (_, index) => ({ number: index + 1, scene: sceneNames[(index * 3 + Math.floor(index / 8)) % sceneNames.length], zoom: 1.25 + (index % 4) * 0.3, x: (index % 3) * 9 - 9, y: (index % 5) * 5 - 10 }));
  return `
<div class="desk">
  <div class="contact" role="group" aria-label="Contact sheet">${frames.map(({ number, scene, zoom, x, y }) => `<div class="shot" tabindex="0" role="checkbox" aria-checked="false" aria-label="Frame ${number}" style="--zoom:${zoom};--dx:${x}%;--dy:${y}%"><span>${picture(scene)}</span><small>${number}</small></div>`).join('')}</div>
  <div class="tray"><h3>To print</h3><div class="picked"></div><p></p></div>
  <span class="pile" hidden></span>
</div>
<span class="lasso" hidden></span>`;
};

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage, { touchHold: 250 });
  const desk = one(stage, '.desk'), contact = one(stage, '.contact'), tray = one(stage, '.tray'), picked = one(stage, '.picked');
  const pile = one(stage, '.pile');
  const shots = all(contact, '.shot');
  const isChosen = (shot: HTMLElement) => shot.getAttribute('aria-checked') === 'true';
  const choose = (shot: HTMLElement, on: boolean) => shot.setAttribute('aria-checked', String(on));
  const chosen = () => all(contact, '[aria-checked="true"]');

  const count = () => { one(tray, 'p').textContent = picked.childElementCount ? `${picked.childElementCount} ${picked.childElementCount === 1 ? 'frame' : 'frames'}` : 'Nothing yet'; };
  const move = (moving: readonly HTMLElement[], change: () => void) => {
    slide([...new Set([...all(desk, '.shot'), ...moving])], change, 280);
    for (const shot of moving) choose(shot, false);
    count();
  };
  const send = () => { const moving = chosen(); move(moving, () => picked.append(...moving)); };
  const bringBack = (shot: HTMLElement) => move([shot], () => {
    const next = shots.slice(shots.indexOf(shot) + 1).find((other) => other.parentElement === contact);
    contact.insertBefore(shot, next ?? null);
  });

  const marquee = createMarquee({
    stage, ground: contact, box: one(stage, '.lasso'), items: () => all(contact, '.shot'), chosen,
    choose: (next) => { for (const shot of all(contact, '.shot')) choose(shot, next.has(shot)); },
  });
  let isCarrying = false, pressed: HTMLElement | null = null, isOver = false;
  hand.grip({
    element: contact,
    does: () => isCarrying ? 'together' : 'marquee',
    press: ({ target }) => {
      pressed = target?.closest<HTMLElement>('.shot') ?? null;
      isCarrying = !!pressed && isChosen(pressed);
      return true;
    },
    start: (drag) => {
      if (!isCarrying) { marquee.start(drag); return; }
      pile.hidden = false;
      pile.textContent = String(chosen().length);
      contact.setAttribute('data-carrying', '');
    },
    move: (x, y, keys, drag) => {
      if (!isCarrying) { marquee.move(x, y, keys, drag); return; }
      const base = stage.getBoundingClientRect(), own = desk.getBoundingClientRect(), box = tray.getBoundingClientRect(), by = scale();
      const at = { x: base.left + drag.point.x * by, y: base.top + drag.point.y * by };
      isOver = at.x >= box.left && at.x <= box.right && at.y >= box.top && at.y <= box.bottom;
      tray.toggleAttribute('data-over', isOver);
      pile.style.translate = `${at.x - own.left}px ${at.y - own.top}px`;
    },
    end: (isDropped, drag) => {
      if (!isCarrying) { marquee.end(isDropped, drag); return; }
      pile.hidden = true;
      contact.removeAttribute('data-carrying');
      tray.removeAttribute('data-over');
      if (isDropped && isOver) send();
      isOver = false;
    },
    tap: () => { if (pressed) choose(pressed, !isChosen(pressed)); else for (const shot of chosen()) choose(shot, false); },
  });

  const onClick = (event: MouseEvent) => {
    const shot = (event.target as Element).closest<HTMLElement>('.shot');
    if (shot) bringBack(shot);
  };
  const onKey = (event: KeyboardEvent) => {
    const shot = (event.target as Element).closest<HTMLElement>('.shot');
    if (!shot || (event.key !== ' ' && event.key !== 'Enter')) return;
    event.preventDefault();
    if (shot.parentElement === picked) bringBack(shot);
    else if (event.key === ' ') choose(shot, !isChosen(shot));
    else { choose(shot, true); send(); }
    shot.focus({ preventScroll: true });
  };
  picked.addEventListener('click', onClick);
  desk.addEventListener('keydown', onKey);

  count();
  return () => { hand.destroy(); picked.removeEventListener('click', onClick); desk.removeEventListener('keydown', onKey); };
}
