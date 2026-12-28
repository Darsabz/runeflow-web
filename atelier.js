'use strict';
(() => {
  const menu = document.getElementById('main-navigation');
  const toggle = document.querySelector('.nav-toggle');
  if (menu && toggle) {
    const close = () => { menu.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label','Open navigation'); };
    toggle.addEventListener('click', () => {
      const open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      if (open) menu.querySelector('a')?.focus();
    });
    menu.addEventListener('click', event => { if (event.target.closest('a')) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.classList.contains('is-open')) {close();toggle.focus();} });
    document.addEventListener('click', event => {if (!event.target.closest('.nav')) close();});
  }
  let heroVisible = true;
  const updateMotion = () => document.body.classList.toggle('motion-paused', document.hidden || !heroVisible);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
    }), {threshold:.08});
    document.querySelectorAll('.section-head,.thesis-layout,.worker-story,.architecture-stack,.closing-inner').forEach(section => {section.classList.add('reveal-ready');observer.observe(section);});
    const hero = document.querySelector('.hero');
    if (hero) new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; updateMotion(); }).observe(hero);
  }
  document.addEventListener('visibilitychange', updateMotion);
})();
