import { draggable, dropTargetForElements } from '../src/element';
import type { Cleanup } from '../src/types';
import { all, one, tell } from './kit/dom';
import { picture, type Scene } from './kit/pictures';

const shelf: readonly (readonly [string, Scene | 'sheet', string])[] = [['dog.jpg', 'dunes', 'Picture'], ['ferry.jpg', 'harbour', 'Picture'], ['route.pdf', 'sheet', '2 pages'], ['costs.csv', 'sheet', '14 rows']];

export const markup = () => `
<div class="table">
  <div class="letter">
    <p>Dear Agnes,</p>
    <p>We made it across, and the dog was only sick once. You asked for proof that I own a proper coat now.</p>
    <p>The house is smaller than the pictures, but the kitchen is right. Come in June.</p>
    <p>Yours, T.</p>
    <span class="line" hidden></span>
  </div>
  <div class="shelf">
    ${shelf.map(([name, kind, about]) => `<ds-button control="host" data-file="${name}">${kind === 'sheet' ? '<i></i>' : picture(kind)}<span>${name}<small>${about}</small></span></ds-button>`).join('')}
    <label>Choose your own<input type="file" multiple></label>
  </div>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const letter = one(stage, '.letter'), line = one(stage, '.line');
  const listening = new AbortController(), addresses: string[] = [], cleanups: Cleanup[] = [];
  const parts = () => [...letter.children].filter((part) => part !== line) as HTMLElement[];
  const partAfter = (y: number) => parts().find((part) => { const box = part.getBoundingClientRect(); return y < box.top + box.height / 2; }) ?? null;

  const point = (y: number | null) => {
    line.hidden = y === null;
    tell(stage, y === null ? null : 'line');
    if (y === null) return;
    const next = partAfter(y), last = parts().at(-1)!;
    line.style.top = `${next ? next.offsetTop - 8 : last.offsetTop + last.offsetHeight + 6}px`;
  };
  const insert = (content: HTMLElement, y: number | null) => letter.insertBefore(content, (y === null ? null : partAfter(y)) ?? line);
  const card = (name: string, about: string, image?: Element) => {
    const figure = document.createElement('figure');
    if (image) figure.append(image);
    const words = document.createElement('figcaption'), small = document.createElement('small');
    small.textContent = about;
    words.append(name, small);
    figure.append(words);
    figure.classList.toggle('sheet', !image);
    return figure;
  };
  const fromShelf = (button: HTMLElement) => card(button.dataset.file!, one(button, 'small').textContent, button.querySelector('svg')?.cloneNode(true) as Element | undefined);
  const fromDesk = (file: File) => {
    if (!file.type.startsWith('image/')) return card(file.name, `${Math.max(1, Math.round(file.size / 1024))} KB`);
    const image = new Image();
    image.src = URL.createObjectURL(file);
    image.alt = '';
    addresses.push(image.src);
    return card(file.name, 'Picture', image);
  };

  for (const button of all(stage, '[data-file]')) {
    cleanups.push(draggable({ element: button, getData: () => ({ file: button.dataset.file }) }));
    button.addEventListener('click', () => insert(fromShelf(button), null), { signal: listening.signal });
  }
  cleanups.push(dropTargetForElements({
    element: letter,
    canDrop: ({ source }) => typeof source.data.file === 'string',
    onDrag: ({ location }) => point(location.current.input.clientY),
    onDragLeave: () => point(null),
    onDrop: ({ source, location }) => { point(null); insert(fromShelf(source.element), location.current.input.clientY); },
  }));

  const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
  letter.addEventListener('dragover', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    point(event.clientY);
  }, { signal: listening.signal });
  letter.addEventListener('dragleave', (event) => { if (hasFiles(event) && !letter.contains(event.relatedTarget as Node | null)) point(null); }, { signal: listening.signal });
  letter.addEventListener('drop', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    point(null);
    for (const file of event.dataTransfer!.files) insert(fromDesk(file), event.clientY);
  }, { signal: listening.signal });
  one<HTMLInputElement>(stage, 'input').addEventListener('change', ({ currentTarget }) => {
    for (const file of (currentTarget as HTMLInputElement).files ?? []) insert(fromDesk(file), null);
  }, { signal: listening.signal });

  return () => {
    listening.abort();
    for (const cleanup of cleanups) cleanup();
    for (const address of addresses) URL.revokeObjectURL(address);
  };
}
