// A token's own logo from GeckoTerminal. When it has none, or it does not load, its flower takes the place.
import { h, flower } from './js/ui.mjs';
export function logo(token, img, px = 48) {
  const own = () => flower(token, { theme: 'night', px }); if (!img) return own();
  const e = h('img', { cls: 'tlogo', src: img, alt: '', width: String(px), height: String(px), decoding: 'async', referrerpolicy: 'no-referrer' }); e.onerror = () => e.replaceWith(own()); return e;
}
