// Movement on the public page. Everything here is calm: flowers turn slowly and rest under the pointer,
// sections arrive once, and nothing moves when the visitor asks for less motion.
import { calm } from './js/ui.mjs';
export const still = calm() || !('IntersectionObserver' in window);
if (!still) document.documentElement.classList.add('mo');

// Runs `fn` once, the first time the element comes into view.
const waiting = new Map();
const eye = still ? null : new IntersectionObserver((list) => { for (const e of list) if (e.isIntersecting) { eye.unobserve(e.target); for (const f of waiting.get(e.target) ?? []) f(); waiting.delete(e.target); } }, { rootMargin: '0px 0px -12% 0px', threshold: .08 });
export const seen = (el, fn) => { if (!el) return; if (still) return fn(); waiting.set(el, [...(waiting.get(el) ?? []), fn]); eye.observe(el); };
export const rise = (els, step = 80) => [...els].forEach((el, i) => { if (still) return; el.classList.add('rise'); el.style.setProperty('--wait', `${(i % 4) * step}ms`); seen(el, () => { el.classList.add('in'); setTimeout(() => el.classList.remove('rise', 'in'), 1300 + (i % 4) * step); }); });

// Turns elements slowly. Scrolling gives a small push, a pointer on the element lets it come to rest.
const wheels = []; let last = 0, push = 0, y0 = scrollY, on = false;
const loop = (t) => {
  const dt = Math.min(48, t - last); last = t; push *= .94; let busy = false;
  for (const w of wheels) { if (!w.show) continue; busy = true; w.v += ((w.rest ? 0 : 1) - w.v) * .05; w.a += w.dir * (w.v * w.speed + push) * dt / 1000; w.el.style.rotate = `${w.a.toFixed(3)}deg`; }
  on = busy && !document.hidden; if (on) requestAnimationFrame(loop);
};
const wake = () => { if (!on && !document.hidden) { on = true; last = performance.now(); requestAnimationFrame(loop); } };
export function turn(el, dir = 1, speed = 4, hold = el) {
  if (still) return; const w = { el, dir, speed, a: 0, v: 0, rest: false, show: false }; wheels.push(w);
  hold.addEventListener('pointerenter', () => { w.rest = true; }); for (const n of ['pointerleave', 'pointercancel']) hold.addEventListener(n, () => { w.rest = false; });
  new IntersectionObserver(([e]) => { w.show = e.isIntersecting; if (w.show) wake(); }).observe(el);
}
if (!still) { addEventListener('scroll', () => { push = Math.max(-26, Math.min(26, push + (scrollY - y0) * .05)); y0 = scrollY; }, { passive: true }); document.addEventListener('visibilitychange', wake); }

// The phone leans a little towards a mouse.
export function lean(area, el, max = 7) {
  if (still || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  area.addEventListener('pointermove', (e) => { const r = area.getBoundingClientRect(); el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - .5) * 2 * max).toFixed(2)}deg`); el.style.setProperty('--rx', `${((.5 - (e.clientY - r.top) / r.height) * max).toFixed(2)}deg`); });
  area.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
}

// Petals fly out from behind the phone when a new bloom is planted.
export function scatter(area, n = 22) {
  if (still) return; const w = area.clientWidth, reach = Math.min(620, w * .62), tint = ['#F3FBFD', '#BFE6F2', '#4BBFE2', '#FFC45C'];
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), a = (i / n) * 6.283 + Math.random() * .3, far = reach * (.55 + Math.random() * .45), size = 16 + Math.random() * 26, spin = (Math.random() - .5) * 420;
    p.className = 'petal'; p.style.cssText = `width:${size}px;height:${size * 1.5}px;background:${tint[i % 4]}`; area.append(p);
    const x = Math.cos(a) * far, y = Math.sin(a) * far * .72;
    p.animate([{ transform: 'translate(-50%,-50%) scale(.2)', opacity: 1 }, { transform: `translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) rotate(${spin}deg) scale(1)`, opacity: 1, offset: .55, easing: 'ease-in' }, { transform: `translate(calc(-50% + ${x * 1.08}px),calc(-50% + ${y + 150}px)) rotate(${spin * 1.5}deg) scale(.8)`, opacity: 0 }], { duration: 1900 + Math.random() * 700, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'both' }).finished.finally(() => p.remove());
  }
}
// A changed number slides in from below.
export const roll = (el) => { if (!still) el.animate([{ transform: 'translateY(.28em)', opacity: .1 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); };
