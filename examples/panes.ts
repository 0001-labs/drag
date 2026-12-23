import type { Cleanup } from '../src/types';
import { all, one, scale } from './kit/dom';
import { createHand } from './kit/hand';

const folders = ['inbox 12', 'drafts 1', 'sent', 'harbour', 'archive', 'spam'];
const mails = [['Ida', 'the crane is back'], ['Osk', 'invoice, second try'], ['Port', 'berth 7 is yours'], ['Mum', 'photo of the dog'], ['Ida', 're: rope'], ['Post', 'parcel at the kiosk']];

export const markup = () => `
<div class="window" style="--folders:120;--mails:180;--log:80">
  <ul class="folders">${folders.map((name, index) => `<li${index ? '' : ' aria-current="true"'}>${name}</li>`).join('')}</ul>
  <i class="divider" data-pane="folders"></i>
  <ul class="mails">${mails.map(([from, subject], index) => `<li${index ? '' : ' aria-current="true"'}><b>${from}</b> ${subject}</li>`).join('')}</ul>
  <i class="divider" data-pane="mails"></i>
  <div class="reader"><h3>the crane is back</h3><p>It came on the Tuesday ferry with a new motor and the old paint. We can lift from Thursday. Bring your own straps, the ones in the shed have been eaten by something.</p><p>/ida</p></div>
  <i class="divider" data-pane="log"></i>
  <pre class="log">09:12 fetched 3 of 3
09:12 sorted 1 into harbour
09:14 sent "re: rope"
09:20 idle</pre>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const frame = one(stage, '.window');
  const get = (name: string) => Number(frame.style.getPropertyValue(`--${name}`));
  const first = { folders: 120, mails: 180, log: 80 };
  const labels = { folders: 'Width of the folders', mails: 'Width of the messages', log: 'Height of the log' };

  if (frame.clientWidth / scale() < 480) frame.style.cssText = '--folders:0;--mails:140;--log:80';

  for (const handle of all(stage, '.divider')) {
    const name = handle.dataset.pane as keyof typeof first;
    const folds = name !== 'mails';
    const least = name === 'log' ? 40 : 80;
    const set = (value: number) => {
      frame.style.setProperty(`--${name}`, String(value));
      handle.toggleAttribute('data-folded', value === 0);
    };
    hand.value({
      does: 'divide',
      handle, label: labels[name], role: 'separator', axis: name === 'log' ? 'y' : 'x', gain: name === 'log' ? -1 : 1,
      step: 20, leap: 100, min: folds ? 0 : least, reset: first[name],
      max: () => name === 'log' ? 200 : Math.floor((frame.clientWidth / scale() - get(name === 'mails' ? 'folders' : 'mails') - 160) / 20) * 20,
      text: (value) => value ? `${Math.round(value)}` : 'folded',
      get: () => get(name),
      show: (value, done) => {
        const opening = done && get(name) === 0 && value > 0;
        set(folds && value < least * 0.7 && !opening ? 0 : Math.max(least, value));
      },
    });
    if (folds) handle.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') set(get(name) ? 0 : first[name]);
    });
  }

  return hand.destroy;
}
