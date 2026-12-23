import type { GridGesture } from '../../src/grid';
import type { BehaviourKey } from '../behaviours';
import { tell } from './dom';

export const named = (stage: HTMLElement, does: BehaviourKey, gesture: GridGesture): GridGesture => ({
  ...gesture,
  onStart: (drag) => { tell(stage, does); gesture.onStart?.(drag); },
  onDrop: (drag) => { gesture.onDrop?.(drag); tell(stage, null); },
  onCancel: (drag) => { gesture.onCancel?.(drag); tell(stage, null); },
});

export type Spot = { x: number; y: number; w: number; h: number };

export function spotOf(element: HTMLElement): Spot {
  const read = (name: string) => Number(element.style.getPropertyValue(`--${name}`));
  return { x: read('x'), y: read('y'), w: read('w'), h: read('h') };
}

export function put(element: HTMLElement, spot: Partial<Spot>): void {
  for (const [name, value] of Object.entries(spot)) element.style.setProperty(`--${name}`, String(value));
}

export const meets = (a: Spot, b: Spot) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
