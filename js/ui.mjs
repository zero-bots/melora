// Shared pieces: elements, formats, blooms and the card maker.
import { bloom, paint, THEMES } from './bloom.mjs';
import { draw, SIZES } from './card.mjs';
import { isAddress } from './address.mjs';

const $ = (s, r = document) => r.querySelector(s);
// Builds elements with text nodes only, so names from the network can never run as code.
const h = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'cls') n.className = v; else n.setAttribute(k, v === true ? '' : v); } n.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return n; };
const NS = 'http://www.w3.org/2000/svg', s = (tag, props, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); n.append(...kids); return n; };
const n0 = (v) => Math.round(v).toLocaleString('en'), n2 = (v) => v.toLocaleString('en', { maximumFractionDigits: 2 }), short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const usd = (v) => v === null || v === undefined ? 'Not known' : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1000 ? `$${Math.round(v / 1000)}K` : `$${n2(v)}`;
const price = (v) => v === null ? 'Not known' : v >= 1 ? `$${n2(v)}` : `$${v.toLocaleString('en', { maximumSignificantDigits: 3, maximumFractionDigits: 18 })}`;
const age = (d) => { const x = (Date.now() - Date.parse(d)) / 6e4; return !Number.isFinite(x) ? '' : x < 60 ? `${Math.max(1, Math.round(x))} min` : x < 2880 ? `${Math.round(x / 60)} h` : `${Math.round(x / 1440)} days`; };
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(`melora.${k}`)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(`melora.${k}`, JSON.stringify(v)); } catch { /* private mode */ } } };
let tt; const toast = (m) => { $('#toast').textContent = m; $('#toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => { $('#toast').hidden = true; }, 4000); };
const icon = (k) => s('svg', { width: 28, height: 28, viewBox: '0 0 28 28', role: 'img', 'aria-label': { ok: 'Good', warn: 'Warning', unknown: 'Not known' }[k] }, ...(k === 'ok' ? [s('circle', { cx: 14, cy: 14, r: 14, fill: '#4BBFE2' }), s('path', { d: 'M8 14.5l4 4 8-9', fill: 'none', stroke: '#04181C', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })] : k === 'warn' ? [s('path', { d: 'M14 2L27 26H1Z', fill: '#FFC45C', stroke: '#FFC45C', 'stroke-width': 2, 'stroke-linejoin': 'round' }), s('path', { d: 'M14 11v7M14 21.8v.4', stroke: '#04181C', 'stroke-width': 2.8, 'stroke-linecap': 'round' })] : [s('circle', { cx: 14, cy: 14, r: 12.5, fill: 'none', stroke: '#7FA0A9', 'stroke-width': 2 }), s('path', { d: 'M9 14h10', stroke: '#A9C6CE', 'stroke-width': 2.8, 'stroke-linecap': 'round' })]));
const checkList = (list) => h('ul', { cls: 'chk' }, list.map((c) => h('li', {}, icon(c.state), h('div', {}, h('h3', {}, c.title), h('p', {}, c.text)))));
const kv = (a, b) => h('div', { cls: 'kv' }, a, h('b', { cls: 'num' }, b));

// ---- blooms and cards
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function flower(seed, { theme = 'night', px = 300, grow = false, label = '' } = {}) {
  const c = h('canvas', { cls: 'bloom', width: px * 2, height: px * 2, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': 'true' }) }), g = c.getContext('2d'); let run = 0;
  const at = (b, t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px * 2, px * 2); g.setTransform(2, 0, 0, 2, 0, 0); paint(g, b, px / 2, px / 2, px * .47, THEMES[theme], t); };
  c.plant = (text, slow = true) => { const b = bloom(text), id = ++run; if (!slow || calm()) return at(b, 1); let t0; const step = (now) => { if (id !== run) return; t0 ??= now; const t = Math.min(1, (now - t0) / 1100); at(b, t); if (t < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
  c.plant(seed, grow); return c;
}
const SITE = 'melora.zerobots.network';
// Opens the card maker. `make(hidden)` returns the card with or without amounts.
function studio(make, { text, file, canHide = '', theme = 'night' }) {
  const dlg = $('#dlg'), c = h('canvas', { cls: 'cardv' }), pick = { theme: store.get('cardTheme', theme), size: 'wide' }; if (!THEMES[pick.theme]) pick.theme = theme;
  const hide = h('input', { type: 'checkbox', onchange: () => show() });
  const show = () => { dlg.querySelectorAll('[data-pick]').forEach((b) => { const [k, v] = b.dataset.pick.split(':'); b.setAttribute('aria-pressed', String(pick[k] === v)); }); c.dataset.size = pick.size; return draw(c, make(hide.checked), pick).catch(() => toast('Could not make the picture')); };
  const set = (k, v) => () => { pick[k] = v; if (k === 'theme') store.set('cardTheme', v); show(); };
  const blob = () => new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('empty')), 'image/png'));
  const save = async () => { try { const a = h('a', { href: URL.createObjectURL(await blob()), download: `melora-${file}-${pick.size}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Picture saved'); } catch { toast('Could not make the picture'); } };
  const copy = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); toast('Picture copied. Paste it into your post.'); } catch { toast('This browser cannot copy pictures. Download it instead.'); } };
  dlg.className = 'studio'; dlg.replaceChildren(h('div', { cls: 'stage' }, c), h('div', { cls: 'tools' }, h('h2', { id: 'dlgt' }, 'Make your card'),
    h('div', { cls: 'pick', role: 'group', 'aria-label': 'Colour' }, Object.entries(THEMES).map(([k, t]) => h('button', { type: 'button', cls: 'sw', 'data-pick': `theme:${k}`, onclick: set('theme', k) }, h('i', { style: `background:${t.bg}` }, h('i', { style: `background:${t.turn}` })), t.name))),
    h('div', { cls: 'pick seg', role: 'group', 'aria-label': 'Shape' }, Object.entries(SIZES).map(([k, t]) => h('button', { type: 'button', 'data-pick': `size:${k}`, onclick: set('size', k) }, t.name))),
    canHide ? h('label', { cls: 'tick' }, hide, canHide) : null,
    h('button', { cls: 'do wide', type: 'button', onclick: save }, 'Download'), h('div', { cls: 'pair' }, h('button', { cls: 'ghost', type: 'button', onclick: copy }, 'Copy picture'), h('a', { cls: 'ghost link', href: `https://x.com/intent/post?text=${encodeURIComponent(text)}`, target: '_blank', rel: 'noopener' }, 'Post on X')), h('button', { cls: 'plain', type: 'button', onclick: () => dlg.close() }, 'Close')));
  dlg.showModal(); show();
}

const tokenCard = (t, c) => { const good = c.filter((q) => q.state === 'ok').length, warn = c.filter((q) => q.state === 'warn').length, liq = t.pools.reduce((z, p) => z + (p.liquidity ?? 0), 0); studio(() => ({ seed: t.address, big: String(t.symbol).slice(0, 14), line: `${good} good ${good === 1 ? 'sign' : 'signs'}, ${warn} to look at`, facts: [['Liquidity', usd(liq)], ['Holders', t.holders === null ? 'Not known' : n0(t.holders)], ['Top 10 hold', t.top10 === null ? 'Not known' : `${Math.round(t.top10)}%`]], note: `GeckoTerminal, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`, site: SITE }), { text: `I checked ${t.symbol} on Elysium with Melora: ${good} good ${good === 1 ? 'sign' : 'signs'}, ${warn} to look at. Not advice.`, file: 'check', theme: 'ice' }); };

function bloomPage() {
  const w = store.get('wallet', ''), first = isAddress(w) ? w : '', f = flower(first || 'melora', { px: 620, grow: true, label: 'A bloom drawn from an address' }), cap = h('p', { cls: 'soft', 'aria-live': 'polite', style: 'margin-top:18px' }), err = h('p', { cls: 'err', role: 'alert', hidden: true }); let now = first;
  const field = h('input', { id: 'ba', value: first, placeholder: '0x…', autocomplete: 'off', spellcheck: 'false' }), make = h('button', { cls: 'ghost', type: 'button', hidden: !first, onclick: () => { const b = bloom(now); studio((hid) => ({ seed: now, big: `${b.petals.length} petals`, line: 'The bloom of my wallet', facts: hid ? [] : [['Wallet', short(now)], ['Rings', String(b.rows)]], note: 'Grown on Melora', site: SITE }), { text: `My wallet grew ${b.petals.length} petals on Melora.`, file: 'bloom', canHide: 'Hide my wallet' }); } }, 'Make a card');
  const say = () => { if (!now) { cap.textContent = 'This is the Melora bloom. Yours will look different.'; return; } const b = bloom(now); cap.textContent = `${b.petals.length} petals in ${b.rows} ${b.rows === 1 ? 'ring' : 'rings'}, only for ${short(now)}.`; }; say();
  return [h('section', { cls: 'hero' }, h('div', {}, h('h1', {}, 'Every wallet grows a bloom'), h('p', { cls: 'lead' }, 'Paste an address and see its flower. The same address always grows the same one, and it goes on your cards.'), h('form', { onsubmit: (e) => { e.preventDefault(); const a = field.value.trim(); err.hidden = isAddress(a); err.textContent = 'Enter a full address: 0x followed by 40 letters and numbers.'; if (!isAddress(a)) return; now = a; f.plant(a); make.hidden = false; say(); if (innerWidth < 980) f.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); } }, h('label', { cls: 'field', for: 'ba' }, h('span', {}, 'Wallet address')), h('div', { cls: 'ask' }, field, h('button', { cls: 'do' }, 'Grow')), err), h('p', { cls: 'soft small', style: 'margin-top:12px' }, 'The address stays on this device.')), h('div', { cls: 'grown' }, f, cap, make))];
}
export { $, h, s, n0, n2, short, usd, price, age, store, toast, icon, checkList, kv, calm, flower, SITE, studio, bloomPage, tokenCard };
