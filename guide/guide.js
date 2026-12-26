// Turns the plain docs into a field guide: a plate on top, a vine that grows while you read, and code in tabs.
import { plate } from './plates.js';
import { calm } from '../app/bloom.js';

const NS = 'http://www.w3.org/2000/svg';
const make = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); n.append(...kids); return n; };
const draw = (tag, props = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); n.append(...kids); return n; };
const NAMES = { ts: 'TypeScript', js: 'JavaScript', python: 'Python', solidity: 'Solidity', sh: 'Shell', json: 'JSON', html: 'HTML', '': 'Text' };
let fig, grow = () => {};

// Neighbouring samples in different languages say the same thing, so they share one frame.
function tabs(root) {
  const all = [...root.querySelectorAll('.d-code')], groups = [];
  for (const n of all) { const last = groups.at(-1); if (last && last.at(-1).nextElementSibling === n && !last.some((x) => x.dataset.lang === n.dataset.lang)) last.push(n); else groups.push([n]); }
  for (const g of groups) {
    const head = make('div', { class: 'cb' }), wrap = make('div', { class: 'cg' }); g[0].before(wrap); wrap.append(head, ...g);
    const pick = (i, focus) => g.forEach((n, j) => { n.hidden = i !== j; const b = head.children[j]; if (g.length > 1) { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; if (focus && i === j) b.focus(); } });
    if (g.length > 1) head.setAttribute('role', 'tablist');
    g.forEach((n, i) => { const name = NAMES[n.dataset.lang] ?? n.dataset.lang; head.append(g.length > 1 ? make('button', { type: 'button', role: 'tab' }, name) : make('span', {}, name)); if (g.length > 1) head.children[i].addEventListener('click', () => pick(i));
      const code = n.querySelector('code'), rows = code.innerHTML.split('\n'); if (rows.length > 3) { code.classList.add('nl'); code.innerHTML = rows.map((r) => `<span class="ln">${r}</span>`).join('\n'); } });
    head.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || g.length < 2) return; e.preventDefault(); pick((g.findIndex((n) => !n.hidden) + d + g.length) % g.length, true); });
    pick(0);
  }
}

// The table of contents is a hanging vine. A bud opens when you reach its part of the page.
function vine(root) {
  const toc = root.querySelector('.d-toc'), heads = [...root.querySelectorAll('.d-text h2')], buttons = [...toc.querySelectorAll('button')];
  if (!buttons.length) { toc.classList.add('none'); grow = () => {}; return; }
  const list = toc.querySelector('ul'), art = draw('svg', { class: 'vine', 'aria-hidden': 'true' }); list.prepend(art); list.classList.add('vl');
  const buds = []; let stem, lit, len = 0, leaves = [];
  const build = () => {
    const H = list.offsetHeight; if (!H) return; art.replaceChildren(); buds.length = 0; leaves = []; art.setAttribute('viewBox', `0 0 44 ${H}`); art.style.height = `${H}px`;
    const ys = buttons.map((b) => b.parentElement.offsetTop + b.offsetHeight / 2); let d = 'M22 0', y0 = 0; [...ys, H].forEach((y, i) => { const s = i % 2 ? -1 : 1, h = (y - y0) / 3; d += ` C${22 + 9 * s} ${y0 + h} ${22 + 9 * s} ${y - h} 22 ${y}`; y0 = y; });
    stem = draw('path', { d, class: 'st' }); lit = draw('path', { d, class: 'li' }); art.append(stem, lit); len = lit.getTotalLength(); lit.style.strokeDasharray = len;
    for (let i = 0; i < ys.length; i++) { const mid = ((ys[i - 1] ?? 0) + ys[i]) / 2, side = i % 2 ? 1 : -1; if (ys[i] - (ys[i - 1] ?? 0) > 20) { const l = draw('path', { class: 'lf', d: 'M0 0C4 -7 12 -8 16 -2C11 3 4 3 0 0Z', transform: `translate(22 ${mid}) scale(${side} 1) rotate(18)` }); art.append(l); leaves.push([l, mid]); } }
    ys.forEach((y) => { const g = draw('g', { class: 'bd', transform: `translate(22 ${y})` }, draw('circle', { r: 5 })), f = draw('g', { class: 'fl' }); for (let k = 0; k < 8; k++) f.append(draw('path', { d: 'M3 0C6 -5 13 -5 15 0C13 4 6 3 3 0Z', transform: `rotate(${k * 45})`, class: k % 3 ? '' : 'ic' })); g.append(f); art.append(g); buds.push([g, y]); });
    grow();
  };
  grow = () => {
    if (!lit) return; const line = innerHeight * .42, H = list.offsetHeight, end = document.documentElement.scrollHeight - innerHeight - scrollY < 60; let now = -1; heads.forEach((h, i) => { if (h.getBoundingClientRect().top < line) now = i; }); if (end) now = heads.length - 1;
    const a = now < 0 ? 0 : buds[now][1], b = buds[now + 1]?.[1] ?? H, ta = now < 0 ? 0 : heads[now].getBoundingClientRect().top + scrollY - line, tb = heads[now + 1] ? heads[now + 1].getBoundingClientRect().top + scrollY - line : document.documentElement.scrollHeight - innerHeight, k = end ? 1 : Math.min(1, Math.max(0, (scrollY - ta) / Math.max(1, tb - ta))), y = a + (b - a) * k;
    lit.style.strokeDashoffset = len * (1 - y / H); buds.forEach(([g], i) => g.classList.toggle('on', i <= now)); leaves.forEach(([l, m]) => l.classList.toggle('on', m < y)); buttons.forEach((q, i) => (i === now ? q.setAttribute('aria-current', 'true') : q.removeAttribute('aria-current')));
  };
  build(); new ResizeObserver(build).observe(list);
}

const bar = make('div', { class: 'rd', 'aria-hidden': 'true' }, make('i')); document.body.append(bar);
const read = () => { const all = document.documentElement.scrollHeight - innerHeight; bar.style.setProperty('--k', all > 0 ? Math.min(1, scrollY / all) : 0); grow(); };
let wait; addEventListener('scroll', () => { wait ??= requestAnimationFrame(() => { wait = null; read(); }); }, { passive: true }); addEventListener('resize', read);

export function dress() {
  const root = document.querySelector('.docs'), id = document.documentElement.dataset.page, text = root.querySelector('.d-text'), intro = text.querySelector('h1+p');
  fig?.stop(); fig = plate(id, [...root.querySelectorAll('.d-side nav a')].findIndex((a) => a.hasAttribute('aria-current')) + 1); if (fig) (intro ?? text.querySelector('h1')).after(fig);
  tabs(text); vine(root);
  for (const p of text.querySelectorAll('p')) { const f = p.textContent.match(/^film: ([\w-]+) \| (.+)$/); if (!f) continue; const v = make('video', { src: `guide/${f[1]}.mp4`, poster: `guide/${f[1]}.webp`, muted: '', loop: '', playsinline: '', controls: '', preload: 'none', 'aria-label': f[2] }); v.muted = true; p.replaceWith(make('figure', { class: 'fm' }, v, make('figcaption', {}, f[2]))); if (!calm()) new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: .4 }).observe(v); }
  read();
}
