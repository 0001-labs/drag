import { note } from './common';

note('index');
document.querySelector('.fixture-report')?.remove();
const home = document.querySelector<HTMLAnchorElement>('body > a');
if (home) {
  home.href = '/';
  home.textContent = 'Drag documentation';
}
