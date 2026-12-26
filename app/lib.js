// Small helpers shared by every Melora page.
export const $ = (q, at = document) => at.querySelector(q);
const add = (n, kids) => { n.append(...kids.flat(9).filter((k) => k != null && k !== false)); return n; };
const set = (n, props) => { for (const [k, v] of Object.entries(props ?? {})) { if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'cls') n.setAttribute('class', v); else n.setAttribute(k, v === true ? '' : v); } return n; };
export const el = (tag, props, ...kids) => add(set(document.createElement(tag), props), kids);
export const svg = (tag, props, ...kids) => add(set(document.createElementNS('http://www.w3.org/2000/svg', tag), props), kids);

export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(`melora.${k}`)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`melora.${k}`, JSON.stringify(v)); return true; } catch { return false; } },
};
export const usd = (v, d = 0) => (v == null || !Number.isFinite(v) ? 'Not known' : `${v < 0 ? '−' : ''}$${Math.abs(v).toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d })}`);
export const count = (v) => Math.round(v).toLocaleString('en');
export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const day = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const clock = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const still = () => store.get('still', false) || matchMedia('(prefers-reduced-motion:reduce)').matches;

let timer;
export function toast(text) {
  let t = $('#toast'); if (!t) document.body.append(t = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }));
  t.textContent = text; t.hidden = false; clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, 3600);
}
export const copy = async (text, what = 'Copied') => { try { await navigator.clipboard.writeText(text); toast(what); } catch { toast('This browser cannot copy. Select the text instead.'); } };
export function save(name, data, type = 'text/plain') {
  const a = el('a', { href: URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// Quotes every cell, and stops a spreadsheet from running a cell that starts like a formula.
export const csv = (rows) => rows.map((r) => r.map((c) => { const s = String(c ?? ''); return `"${(/^[=+@\t\r]|^-(?![\d.])/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; }).join(',')).join('\r\n');

let audio;
export function tick(kind = 'ok') {
  if (navigator.vibrate && !still()) navigator.vibrate(kind === 'ok' ? 12 : [20, 40, 20]);
  if (!store.get('sound', false)) return;
  audio ??= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.frequency.setValueAtTime(kind === 'ok' ? 660 : 300, t); o.frequency.exponentialRampToValueAtTime(kind === 'ok' ? 990 : 220, t + 0.09);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.24);
}

// Range input with its value beside the label.
export function slider(label, { min, max, step = 1, value, log = false, show = String, on }) {
  const to = (p) => (log ? min * (max / min) ** p : p), from = (v) => (log ? Math.log(v / min) / Math.log(max / min) : v);
  const out = el('output'), input = el('input', { type: 'range', min: log ? 0 : min, max: log ? 1 : max, step: log ? 0.001 : step, 'aria-label': label });
  input.value = from(value);
  const paint = () => { const v = to(+input.value); out.textContent = show(v); input.setAttribute('aria-valuetext', show(v)); input.style.setProperty('--at', `${((input.value - input.min) / (input.max - input.min)) * 100}%`); return v; };
  input.addEventListener('input', () => on(paint())); paint();
  const box = el('div', { cls: 'sl' }, el('label', {}, label, out), input);
  box.put = (v) => { input.value = from(v); paint(); };
  return box;
}
export const seg = (options, value, on, label) => {
  const box = el('div', { cls: 'sg', role: 'group', 'aria-label': label });
  const mark = (v) => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === String(v))); };
  box.append(...options.map(([v, t]) => el('button', { type: 'button', 'data-v': v, onclick: () => { mark(v); on(v); } }, t)));
  mark(value); box.mark = mark; return box;
};
export const table = (head, rows, label) => el('div', { cls: 'tb', tabindex: 0, role: 'region', 'aria-label': label ?? head.join(', ') }, el('table', {}, el('thead', {}, el('tr', {}, head.map((h) => el('th', { scope: 'col' }, h)))), el('tbody', {}, rows.map((r) => el('tr', {}, r.map((c) => el('td', {}, c)))))));
export const code = (text) => el('div', { cls: 'cd' }, el('pre', {}, el('code', {}, text)), el('button', { type: 'button', cls: 'gh', onclick: () => copy(text, 'Code copied') }, 'Copy'));

export function rings() {
  const s = svg('svg', { viewBox: '-1600 -1600 3200 3200' }); for (let i = 0; i < 16; i++) s.append(svg('circle', { r: 100 + i * 100 }));
  document.body.prepend(el('div', { cls: 'bgr', 'aria-hidden': 'true' }, s));
}
