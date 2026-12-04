import { mountPlay } from '../../../play/mount';
for (const host of document.querySelectorAll<HTMLElement>('[data-play]')) mountPlay(host);
