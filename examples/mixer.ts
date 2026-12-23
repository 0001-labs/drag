import type { Cleanup } from '../src/types';
import { all, one } from './kit/dom';
import { createHand } from './kit/hand';

const knobs = [['Pitch', 38], ['Shape', 20], ['Wobble', 64], ['Dust', 12]] as const;
const faders = [['Low', 70], ['Middle', 45], ['High', 82]] as const;

export const markup = () => `
<div class="panel">
  <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><path/></svg>
  <div class="knobs">${knobs.map(([name, value]) => `<div><i class="knob" data-name="${name}" style="--v:${value}"></i><span>${name}</span></div>`).join('')}</div>
  <div class="faders">${faders.map(([name, value]) => `<div><i class="fader" data-name="${name}" style="--v:${value}"></i><span>${name}</span></div>`).join('')}</div>
  <div class="tempo"><b data-name="Tempo" style="--v:96">96</b><span>Beats a minute</span></div>
</div>`;

export function start(stage: HTMLElement): Cleanup {
  const hand = createHand(stage);
  const path = stage.querySelector('path')!;
  const get = (name: string) => Number(one(stage, `[data-name="${name}"]`).style.getPropertyValue('--v'));

  const draw = () => {
    const turns = 1 + get('Pitch') / 8, square = 1 + get('Shape') / 8, wobble = get('Wobble') / 100, dust = get('Dust') / 100;
    const low = 0.25 + get('Low') / 200, middle = get('Middle') / 500, high = get('High') / 700;
    const points = Array.from({ length: 401 }, (_, x) => {
      const at = (x / 400) * Math.PI * 2;
      const wave = Math.tanh(Math.sin(at * turns) * square) / Math.tanh(square);
      const mixed = wave * low + Math.sin(at * turns * 2) * middle + Math.sin(at * turns * 5) * high;
      return `${x} ${(50 + mixed * 42 * (1 - wobble * 0.7 * (1 + Math.sin(at * 2)) / 2) + Math.sin(x * 12.9898) * dust * 14).toFixed(1)}`;
    });
    path.setAttribute('d', `M${points.join('L')}`);
  };

  const bind = (handle: HTMLElement, options: { min?: number; max: number; gain: number }) => hand.value({
    does: 'value',
    handle, label: handle.dataset.name!, axis: 'y', step: 1, leap: 10, fine: 5, ...options,
    reset: options.min ? 96 : 50,
    get: () => Number(handle.style.getPropertyValue('--v')),
    show: (value) => {
      handle.style.setProperty('--v', String(value));
      if (options.min) handle.textContent = String(Math.round(value));
      draw();
    },
  });
  for (const knob of all(stage, '.knob')) bind(knob, { max: 100, gain: -100 / 160 });
  for (const fader of all(stage, '.fader')) bind(fader, { max: 100, gain: -100 / 150 });
  bind(one(stage, '.tempo b'), { min: 40, max: 220, gain: -1 });

  draw();
  return hand.destroy;
}
