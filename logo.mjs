// A token's own logo from GeckoTerminal. When it has none, or it does not load, its flower takes the place.
import { h, flower } from './js/ui.mjs';
export function logo(token, img, px = 48) {
  const own = () => flower(token, { theme: 'night', px }); if (!img) return own();
  const e = h('img', { cls: 'tlogo', src: img, alt: '', width: String(px), height: String(px), decoding: 'async', referrerpolicy: 'no-referrer' }); e.onerror = () => e.replaceWith(own()); return e;
}
// The same quiet rings behind every dark section: one centre, one spacing, one line weight.
export function rings() {
  const NS = 'http://www.w3.org/2000/svg';
  for (const at of document.querySelectorAll('.first,.plant,#garden,#market,#check,#dates,#questions')) {
    const box = document.createElement('div'), svg = document.createElementNS(NS, 'svg'); box.className = 'rings'; box.setAttribute('aria-hidden', 'true'); svg.setAttribute('viewBox', '-1100 -1100 2200 2200');
    for (let i = 0; i < 11; i++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', String(100 + i * 100)); c.style.setProperty('--i', i); svg.append(c); }
    box.append(svg); at.prepend(box);
  }
}
