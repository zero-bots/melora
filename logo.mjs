// A token's own logo from GeckoTerminal. When it has none, or it does not load, its flower takes the place.
import { h, flower } from './js/ui.mjs';
export function logo(token, img, px = 48) {
  const own = () => flower(token, { theme: 'night', px }); if (!img) return own();
  const e = h('img', { cls: 'tlogo', src: img, alt: '', width: String(px), height: String(px), decoding: 'async', referrerpolicy: 'no-referrer' }); e.onerror = () => e.replaceWith(own()); return e;
}
// Quiet rings that spread from the middle of the screen past its corners.
export function rings() {
  const NS = 'http://www.w3.org/2000/svg', box = document.createElement('div'), svg = document.createElementNS(NS, 'svg');
  box.className = 'rings'; box.setAttribute('aria-hidden', 'true'); svg.setAttribute('viewBox', '-1600 -1600 3200 3200');
  for (let i = 0; i < 16; i++) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', String(100 + i * 100)); c.style.setProperty('--i', i); svg.append(c); }
  box.append(svg); document.body.prepend(box);
}
