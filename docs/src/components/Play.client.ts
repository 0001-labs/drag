const nearby = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting || !(target instanceof HTMLElement)) continue;
    nearby.unobserve(target);
    void import('../../../play/mount').then(({ mountPlay }) => mountPlay(target));
  }
}, { rootMargin: '600px' });

for (const host of document.querySelectorAll('[data-play]')) nearby.observe(host);
