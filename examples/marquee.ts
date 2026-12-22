import type { Cleanup } from '../src/types';
import { all, one, slide } from './kit/dom';
import { createHand, scale } from './kit/hand';
import { picture, sceneNames } from './kit/pictures';

const frames = Array.from({ length: 24 }, (_, index) => ({ number: index + 1, scene: sceneNames[(index * 3 + Math.floor(index / 8)) % sceneNames.length], zoom: 1.25 + (index % 4) * 0.3, x: (index % 3) * 9 - 9, y: (index % 5) * 5 - 10 }));

export const markup = `
<div class="desk">
  <div class="contact" role="group" aria-label="Contact sheet">${frames.map(({ number, scene, zoom, x, y }) => `<div class="shot" tabindex="0" role="checkbox" aria-checked="false" aria-label="Frame ${number}" style="--zoom:${zoom};--dx:${x}%;--dy:${y}%"><span>${picture(scene)}</span><small>${number}</small></div>`).join('')}</div>
  <div class="tray"><h3>To print</h3><div class="picked"></div><p></p></div>
  <span class="lasso" hidden></span><span class="pile" hidden></span>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage, { touchHold: 250 });
  const desk = one(stage, '.desk'), contact = one(stage, '.contact'), tray = one(stage, '.tray'), picked = one(stage, '.picked');
  const lasso = one(stage, '.lasso'), pile = one(stage, '.pile');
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

  let mode: 'lasso' | 'carry' = 'lasso', pressed: HTMLElement | null = null, kept = new Set<HTMLElement>(), isOver = false;
  hand.grip({
    element: contact,
    press: ({ target }) => {
      pressed = target?.closest<HTMLElement>('.shot') ?? null;
      mode = pressed && isChosen(pressed) ? 'carry' : 'lasso';
      return true;
    },
    start: () => {
      kept = new Set(chosen());
      (mode === 'carry' ? pile : lasso).hidden = false;
      if (mode === 'carry') { pile.textContent = String(kept.size); contact.setAttribute('data-carrying', ''); }
    },
    move: (_x, _y, { shift }, { origin, point }) => {
      const base = stage.getBoundingClientRect(), own = desk.getBoundingClientRect(), by = scale();
      const at = { x: base.left + point.x * by, y: base.top + point.y * by }, from = { x: base.left + origin.x * by, y: base.top + origin.y * by };
      if (mode === 'carry') {
        const box = tray.getBoundingClientRect();
        isOver = at.x >= box.left && at.x <= box.right && at.y >= box.top && at.y <= box.bottom;
        tray.toggleAttribute('data-over', isOver);
        pile.style.translate = `${at.x - own.left}px ${at.y - own.top}px`;
        return;
      }
      const left = Math.min(at.x, from.x), top = Math.min(at.y, from.y), right = Math.max(at.x, from.x), bottom = Math.max(at.y, from.y);
      Object.assign(lasso.style, { left: `${left - own.left}px`, top: `${top - own.top}px`, width: `${right - left}px`, height: `${bottom - top}px` });
      for (const shot of all(contact, '.shot')) {
        const box = shot.getBoundingClientRect();
        choose(shot, (shift && kept.has(shot)) || (box.left < right && box.right > left && box.top < bottom && box.bottom > top));
      }
    },
    end: (isDropped) => {
      lasso.hidden = pile.hidden = true;
      contact.removeAttribute('data-carrying');
      tray.removeAttribute('data-over');
      if (mode === 'carry') { if (isDropped && isOver) send(); }
      else if (!isDropped) for (const shot of all(contact, '.shot')) choose(shot, kept.has(shot));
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
