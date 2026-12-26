// One moving drawing per docs page. Each draws what its page explains.
import { bloom, paint, THEMES, calm } from '../app/bloom.js';
import { sandwich } from '../app/sims.js';

const INK = '#F3FBFD', MIST = '#A9C6CE', LINE = '#1D414A', ICE = '#4BBFE2', SUN = '#FFC45C', DEEP = '#0A272E', PALE = '#BFE6F2';
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const seeds = new Map();
const flower = (s) => { if (!seeds.has(s)) seeds.set(s, bloom(s)); return seeds.get(s); };
const usd = (v) => `$${Math.round(v).toLocaleString('en')}`;
const chance = (i, k = 1) => { const x = Math.sin(i * 127.1 * k + 311.7) * 43758.5453; return x - Math.floor(x); };

function text(c, s, x, y, { size = 15, color = MIST, align = 'center', weight = 500 } = {}) {
  c.font = `${weight} ${size}px "Space Grotesk",sans-serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function line(c, pts, color = LINE, w = 1.5, dash) {
  c.save(); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; if (dash) c.setLineDash(dash);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore();
}
function curve(c, a, b, d, e, color = LINE, w = 1.5) { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.bezierCurveTo(...b, ...d, ...e); c.stroke(); }
const onCurve = ([ax, ay], [bx, by], [dx, dy], [ex, ey], k) => { const q = 1 - k; return [q ** 3 * ax + 3 * q * q * k * bx + 3 * q * k * k * dx + k ** 3 * ex, q ** 3 * ay + 3 * q * q * k * by + 3 * q * k * k * dy + k ** 3 * ey]; };
function dot(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); }
function ring(c, x, y, r, color = LINE, w = 1.5) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.stroke(); }
// A petal that starts at x, y and points along a.
function petal(c, x, y, len, wide, a, color, alpha = 1) {
  if (len <= 0) return; c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha *= alpha; c.fillStyle = color; c.beginPath(); c.moveTo(0, 0);
  c.bezierCurveTo(len * .3, -wide * .5, len * .75, -wide * .75, len, 0); c.bezierCurveTo(len * .8, wide * .6, len * .3, wide * .35, 0, 0); c.fill(); c.restore();
}
function daisy(c, x, y, r, n, color, open = 1, turn = 0, hole = .26) { for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU; petal(c, x + Math.cos(a) * r * hole, y + Math.sin(a) * r * hole, r * (1 - hole) * open, (r * 4.2) / n, a, Array.isArray(color) ? color[i % color.length] : color); } }
function leaf(c, x, y, len, a, color = LINE) { petal(c, x, y, len, len * .55, a, color); }
function box(c, x, y, w, h, r, fill, stroke) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.stroke(); } }
const real = (c, s, x, y, r, open = 1) => { if (open > .02) paint(c, flower(s), x, y, r, THEMES.night, open); };

export const PLATES = {
  overview: { say: 'A bed of tokens under glass. Move the glass and see what each one is.', draw({ c, W, H, t, m, p }) {
    const cols = m ? 6 : 12, rows = m ? 6 : 5, gx = W / cols, gy = H / rows, R = m ? 92 : 118;
    const x = p ? p.x : W / 2 + Math.cos(t * .42) * W * .33, y = p ? p.y : H / 2 + Math.sin(t * .67) * H * .22;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const px = (i + .5) * gx, py = (j + .5) * gy, d = Math.hypot(px - x, py - y), k = ease((R - d) / (R * .55)); if (k < .98) dot(c, px, py, 4.5 * (1 - k * .7), '#2C5964'); real(c, `bed ${i} ${j}`, px, py, Math.min(gx, gy) * .43, k); }
    ring(c, x, y, R, ICE, 2.5); line(c, [[x + R * .71, y + R * .71], [x + R * .71 + 34, y + R * .71 + 34]], ICE, 7);
  } },
  start: { say: 'Three minutes: paste an address, read the signs, practise a sale.', draw({ c, W, H, t, m }) {
    const k = (t % 9) / 9 * 3.4, P = [.5, 1.5, 2.5].map((i) => (m ? [W * .28, H * (.04 + i * .307)] : [W * (i / 3), H * .47])), L = ['Paste', 'Read', 'Practise'];
    line(c, [P[0], P[2]], LINE, 2); line(c, [P[0], m ? [P[0][0], mix(P[0][1], P[2][1], clamp(k / 2))] : [mix(P[0][0], P[2][0], clamp(k / 2)), P[0][1]]], ICE, 3);
    P.forEach(([x, y], i) => { const o = ease(k - i + .25), r = m ? 46 : 66; dot(c, x, y, r * .3, '#04181C'); ring(c, x, y, r * .2, o > .1 ? ICE : LINE, 2); daisy(c, x, y, r, [6, 9, 13][i], [INK, PALE, ICE], o, t * .06); if (m) text(c, L[i], W * .5, y, { size: 24, color: o > .4 ? INK : MIST, align: 'left', weight: 600 }); else text(c, L[i], x, H * .85, { size: 21, color: o > .4 ? INK : MIST, weight: 600 }); });
  } },
  dates: { say: 'The plant is as far as today. The buds are the days to come.', draw({ c, W, H, t, m }) {
    const D = [['26 Dec', '2026-12-26'], ['21 Jan', '2027-01-21'], ['5 Feb', '2027-02-05'], ['15 Feb', '2027-02-15']].map(([l, d]) => [l, Date.parse(d)]), from = D[0][1] - 4 * 864e5, to = D[3][1] + 4 * 864e5, now = clamp((Date.now() - from) / (to - from)), L = m ? 34 : 60, X = (k) => mix(L, W - L, k), Y = (k) => H * .62 - Math.sin(k * 5.2) * H * .09;
    const pts = (e) => Array.from({ length: 61 }, (_, i) => [X((i / 60) * e), Y((i / 60) * e)]); line(c, pts(1), LINE, 2, [2, 8]); const grown = now * ease(t / 2.4); line(c, pts(grown), ICE, 4);
    for (let i = 1; i < 26; i++) { const k = i / 26; if (k < grown) leaf(c, X(k), Y(k), m ? 13 : 20, (i % 2 ? -1 : 1) * 1.05 + Math.sin(t + i) * .06, '#2C6F82'); }
    D.forEach(([l, d], i) => { const k = (d - from) / (to - from), x = X(k), up = i % 2 ? -1 : 1, y = Y(k), h = H * (m ? .2 : .25), done = Date.now() >= d, fy = y - h * (i === 2 && m ? 1.5 : 1); line(c, [[x, y], [x, fy]], done ? ICE : LINE, 2); daisy(c, x, fy, m ? 24 : 38, done ? 11 : 5, done ? [INK, ICE] : ['#2C5964'], done ? ease(t - 1.6) : .55 + Math.sin(t * 1.3 + i) * .05, done ? t * .05 : -Math.PI / 2); text(c, l, x, y + (m ? 28 + (i % 2 ? 0 : 20) : 40), { size: m ? 14 : 18, color: done ? INK : MIST, weight: 600 }); });
    dot(c, X(grown), Y(grown), 7 + Math.sin(t * 3), SUN); text(c, 'Today', X(grown), Y(grown) + (m ? 74 : 72), { size: m ? 13 : 16, color: SUN });
  } },
  check: { say: 'Ten questions, ten petals. Yellow asks you to look. An empty one is not known.', draw({ c, W, H, t, m }) {
    const names = ['Liquidity', 'Share of value', 'Price move', 'Age', 'Top 10 wallets', 'Buyers', 'Same symbol', 'Links', 'Honeypot', 'Holders'], state = [1, 1, 1, 2, 1, 1, 1, 0, 1, 2], R = m ? 112 : 142, x = m ? W / 2 : W * .3, y = m ? H * .42 : H / 2, k = (t * .9) % 13, now = Math.min(9, Math.floor(k));
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, o = ease(k - i), sx = x + Math.cos(a) * 34, sy = y + Math.sin(a) * 34; if (state[i]) petal(c, sx, sy, (R - 34) * o, 60, a, state[i] === 2 ? SUN : i % 3 ? INK : PALE); if (!state[i] || o < 1) { c.save(); c.globalAlpha = state[i] ? .5 : 1; c.translate(sx, sy); c.rotate(a); c.strokeStyle = state[i] ? LINE : MIST; c.setLineDash([3, 6]); c.lineWidth = 1.5; c.beginPath(); c.ellipse((R - 34) * .55, 0, (R - 34) * .5, 22, 0, 0, TAU); c.stroke(); c.restore(); } }
    dot(c, x, y, 13, ICE); const w = ['Not known', 'Good', 'Look at this'][state[now]], col = [MIST, ICE, SUN][state[now]];
    if (m) { text(c, names[now], W / 2, H * .85, { size: 23, color: INK, weight: 600 }); text(c, w, W / 2, H * .93, { size: 17, color: col }); } else { text(c, names[now], W * .57, H * .45, { size: 34, color: INK, align: 'left', weight: 600 }); text(c, w, W * .57, H * .57, { size: 21, color: col, align: 'left' }); }
  } },
  bloom: { say: 'One character changes, and another flower grows.', draw({ c, W, H, t, m }) {
    const base = '0x5ebd8efb0ff0387702365ec0baccda20621f54eb', n = Math.floor(t / 3), k = t % 3, at = 8 + Math.floor(chance(n + 3) * 26), make = (j) => { const a = 8 + Math.floor(chance(j + 3) * 26); return base.slice(0, a) + '0123456789abcdef'[Math.floor(chance(j + 9, 2) * 16)] + base.slice(a + 1); }, s = make(n), r = m ? 74 : 118, y = m ? H * .4 : H * .42;
    real(c, base, W * (m ? .26 : .29), y, r); real(c, s, W * (m ? .74 : .71), y, r, calm() ? 1 : Math.min(ease(k / 1), ease((3 - k) / .35)));
    const size = m ? 12.5 : 20, show = m ? 14 : 24, off = clamp(at - show / 2, 0, 42 - show) | 0, wide = size * .67; for (const [str, cx] of [[base, m ? .26 : .29], [s, m ? .74 : .71]]) for (let i = 0; i < (m ? 14 : 18); i++) { const q = off + i + (m ? 0 : 3), hit = q === at; c.font = `${hit ? 700 : 400} ${size}px ui-monospace,Menlo,Consolas,monospace`; c.fillStyle = hit ? SUN : MIST; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str[q] ?? '', W * cx + (i - (m ? 6.5 : 8.5)) * wide, H * .84); }
  } },
  exit: { say: 'A hundred petals are the money on your screen. The fallen ones stay in the pool.', knob: { label: 'You sell', min: 50, max: 20000, value: 1200, show: usd }, draw({ c, W, H, t, m, v }) {
    const half = 12500, get = (half * v) / (half + v), lost = 1 - get / v, n = Math.round(lost * 100), x = m ? W / 2 : W * .3, y = m ? H * .32 : H * .47, R = m ? 98 : 142;
    for (let i = 0; i < 100; i++) { const q = Math.floor(chance(i, 1.7) * 100), rank = (i * 37) % 100, gone = rank < n, a = i * 2.39996, d = Math.sqrt(i / 100) * R * .72 + 8, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!gone) petal(c, px, py, R * .3, R * .16, a + .2, i % 4 === 0 ? ICE : i % 3 ? INK : PALE); else { const f = calm() ? 1 : (t * .22 + q / 100) % 1, gy = mix(py, H * (m ? .68 : .93), ease(f * 1.5)), gx = px + Math.sin(f * 7 + q) * 22; petal(c, gx, gy, R * .27, R * .14, a + f * 5, SUN, f > .85 ? (1 - f) / .15 : 1); } }
    const lx = m ? W / 2 : W * .58, al = m ? 'center' : 'left'; text(c, usd(get), lx, m ? H * .81 : H * .39, { size: m ? 40 : 62, color: INK, align: al, weight: 700 }); if (m) text(c, `reaches you. ${usd(v - get)} stays behind.`, lx, H * .91, { size: 16 }); else { text(c, 'reaches you', lx, H * .53, { size: 21, align: al }); text(c, `${usd(v - get)} stays in the pool`, lx, H * .62, { size: 21, color: SUN, align: al }); text(c, 'Pool with $25,000 of liquidity', lx, H * .75, { size: 16, align: al }); }
  } },
  sandwich: { say: 'Your order sits between two orders of the same bot, in one block.', draw({ c, W, H, t, m }) {
    const s = sandwich({ half: 12500, spend: 1000, slippage: .05 }), k = (t % 8) / 2, step = Math.floor(k), P = [.24, .5, .76].map((q) => q * W), y = H * .29, r = m ? 34 : 54, base = H * .8, top = Math.max(...s.prices), Y = (v) => base - ((v - 1) / (top - 1)) * H * .24, X = [.06, .35, .65, .94].map((q) => q * W);
    box(c, W * .1, H * .08, W * .8, H * .47, m ? 60 : 90, DEEP, LINE);
    ['Bot buys', 'You buy', 'Bot sells'].forEach((l, i) => { const o = ease((k - i) * 1.6); ring(c, P[i], y - 8, r * .2, LINE); daisy(c, P[i], y - 8, r, i === 1 ? 12 : 7, i === 1 ? [INK, PALE] : [SUN], o, t * .1 * (i === 1 ? 1 : -1)); text(c, l, P[i], y + r + 14, { size: m ? 15 : 18, color: o > .3 ? INK : MIST, weight: 600 }); });
    const pts = [[X[0], Y(s.prices[0])]]; for (let i = 0; i < 3; i++) { const o = ease((k - i) * 1.6); if (o > 0) pts.push([mix(X[i], X[i + 1], o), mix(Y(s.prices[i]), Y(s.prices[i + 1]), o)]); } line(c, [[X[0], base], [X[3], base]], LINE); line(c, pts, ICE, 4); dot(c, ...pts.at(-1), 7, ICE); text(c, step < 3 ? 'Price in the pool' : `You lose ${usd(s.lostValue)} of $1,000`, W / 2, H * .92, { size: m ? 16 : 19, color: step < 3 ? MIST : SUN, weight: 600 });
  } },
  tools: { say: 'Your garden. A flower wilts when the money in its pool falls.', draw({ c, W, H, t, m }) {
    const n = m ? 4 : 7, soil = H * .84; line(c, [[W * .05, soil], [W * .95, soil]], '#2C5964', 3);
    for (let i = 0; i < n; i++) { const x = W * (.07 + ((i + .5) / n) * .86), money = .35 + chance(i + 2) * .65, sick = i === (m ? 2 : 4) ? ease(Math.sin(t * .5) * .8 + .4) : 0, h = H * (i === 0 || i === n - 1 ? .46 : .58) * money * ease(t * .7 - i * .12), sway = Math.sin(t * .9 + i) * 8, top = [x + sway + sick * 46, soil - h * (1 - sick * .35)]; curve(c, [x, soil], [x, soil - h * .5], [x + sway * .4, soil - h * (.95 + sick * .1)], top, sick > .3 ? '#8A7440' : '#2C6F82', 3.5); leaf(c, x, soil - h * .3, 24, -.6, '#2C6F82'); leaf(c, x, soil - h * .42, 20, Math.PI + .6, '#2C6F82'); const r = (m ? 36 : 44) * (.7 + money * .4); if (h > 30) { c.save(); c.globalAlpha = 1 - sick * .45; real(c, `garden ${i * 5}`, ...top, r, 1 - sick * .5); c.restore(); } if (sick > .55) text(c, 'Liquidity fell', x + (m ? 0 : 20), soil + 24, { size: 15, color: SUN }); }
  } },
  launch: { say: 'Drops of any size, early or late, fall into one bowl. Everybody pays one price.', draw({ c, W, H, t, m }) {
    const T = t % 10, bx = W * (m ? .5 : .5), by = H * .62, bw = W * (m ? .4 : .24), n = 16, full = ease(T / 5.2);
    for (let i = 0; i < n; i++) { const start = i * .3, f = (T - start) / 1.2, size = 5 + chance(i) * 13, x0 = W * (.08 + chance(i + 20) * .84), x = mix(x0, bx + (chance(i + 7) - .5) * bw, ease(f)), y = mix(-20, by, f * f); if (f > 0 && f < 1) { c.fillStyle = i % 5 ? ICE : INK; c.beginPath(); c.moveTo(x, y - size * 2.4); c.bezierCurveTo(x + size * .3, y - size * 1.3, x + size, y - size * .7, x + size, y); c.arc(x, y, size, 0, Math.PI); c.bezierCurveTo(x - size, y - size * .7, x - size * .3, y - size * 1.3, x, y - size * 2.4); c.fill(); } }
    c.save(); c.beginPath(); c.ellipse(bx, by, bw, H * .2, 0, 0, Math.PI); c.clip(); c.fillStyle = '#174D5C'; c.fillRect(bx - bw, by + H * .2 * (1 - full), bw * 2, H * .3); c.restore(); c.strokeStyle = ICE; c.lineWidth = 3; c.beginPath(); c.ellipse(bx, by, bw, H * .2, 0, 0, Math.PI); c.closePath(); c.stroke();
    const o = ease((T - 5.8) / 1.4); if (o > 0) { for (let i = 0; i < 9; i++) { const x = mix(bx, W * (.08 + (i / 8) * .84), o), y = mix(by, H * .24, Math.sin(o * Math.PI / 2)); daisy(c, x, y, m ? 16 : 27, 8, i % 2 ? [INK, PALE] : [ICE], o, t * .2); } line(c, [[W * .05, H * .38], [mix(W * .05, W * .95, o), H * .38]], SUN, 2); text(c, 'One price', bx, H * .47, { size: m ? 19 : 24, color: SUN, weight: 600 }); }
  } },
  contracts: { say: 'The gate is made of petals. It opens only for fresh data.', draw({ c, W, H, t, m }) {
    const T = t % 9, bad = T > 4.5, open = bad ? 1 - ease((T - 4.5) / .6) : ease(T / .8), x = W / 2, y = H * .46, R = m ? 98 : 132, N = 10;
    for (let i = 0; i < 9; i++) { const f = (t * .22 + i / 9) % 1, px = mix(-20, W + 20, f), py = y + Math.sin(i * 2.4) * 22 * (1 - open * .3); if (px < x - R * .3 || open > .7) petal(c, px, py, 22, 13, 0, bad && px < x ? SUN : ICE, px > x - R * .9 && px < x + R * .9 && open < .7 ? 0 : 1); }
    ring(c, x, y, R + 9, LINE, 2); for (let i = 0; i < N; i++) { const a = (i / N) * TAU + open * .9, sx = x + Math.cos(a) * R, sy = y + Math.sin(a) * R; petal(c, sx, sy, R * mix(1.06, .52, open), R * .74, a + Math.PI - open * 1.02, i % 2 ? INK : PALE); }
    text(c, bad ? 'Data 5 seconds old: no price' : 'Fresh data: the price is set', x, H * .92, { size: m ? 18 : 22, color: bad ? SUN : ICE, weight: 600 });
  } },
  reference: { say: 'One sale from bud to seed. Each step is one function.', draw({ c, W, H, t, m }) {
    const F = ['join', 'settle', 'claim', 'returnTokens', 'sendReserve', 'release'], k = (t * .7) % 7.5; F.forEach((f, i) => { const o = ease(k - i), x = m ? W * .26 : W * (.09 + i * .164), y = m ? H * (.13 + i * .15) : H * .47, r = m ? 24 : 48, next = m ? [x, y + H * .15] : [x + W * .164, y]; if (i < 5) line(c, [[x, y], next], o > .9 ? '#2C6F82' : LINE, 2); dot(c, x, y, r * .5, '#04181C'); ring(c, x, y, r * .3, o > .1 ? ICE : LINE, 2); daisy(c, x, y, r, 3 + i * 2, i > 2 ? [ICE, PALE] : [INK, PALE], o, t * .08); text(c, f, m ? W * .41 : x, m ? y : H * .73, { size: m ? 19 : 16, color: o > .4 ? INK : MIST, align: m ? 'left' : 'center', weight: 600 }); });
  } },
  api: { say: 'One check, sent to a program, an assistant, an alarm or your own page.', draw({ c, W, H, t, m }) {
    const x = m ? W / 2 : W * .3, y = m ? H * .24 : H * .5, L = ['Program', 'Assistant', 'Alarm', 'Your page']; L.forEach((l, i) => { const e = m ? [W * ((i + .5) / 4), H * .8] : [W * .72, H * (.17 + i * .22)], b = m ? [x, H * .5] : [W * .48, y], d = m ? [e[0], H * .55] : [W * .5, e[1]]; curve(c, [x, y], b, d, e, '#2C5964', 2); for (let j = 0; j < 3; j++) { const f = (t * .28 + j / 3 + i * .09) % 1, [px, py] = onCurve([x, y], b, d, e, f); petal(c, px, py, 15, 11, m ? 1.4 : (e[1] - y) / 260, i === 2 ? SUN : ICE); } daisy(c, ...e, m ? 19 : 25, 6, [INK], .9 + Math.sin(t * 2 + i) * .1, i); text(c, l, m ? e[0] : e[0] + 42, m ? e[1] + 36 : e[1], { size: m ? 14 : 20, color: INK, align: m ? 'center' : 'left', weight: 600 }); }); real(c, 'api', x, y, m ? 70 : 105);
  } },
  read: { say: 'A question goes to a fixed address. A number from Hyperliquid comes back.', draw({ c, W, H, t, m }) {
    const T = (t % 5) / 5, a = m ? [W / 2, H * .15] : [W * .17, H * .45], b = m ? [W / 2, H * .72] : [W * .8, H * .45], R = m ? 72 : 108, go = T < .45, f = ease(go ? T / .4 : (T - .5) / .4), up = go ? -1 : 1, q1 = m ? [W / 2 + up * 70, H * .3] : [W * .38, H * (.45 + up * .3)], q2 = m ? [W / 2 + up * 70, H * .5] : [W * .58, H * (.45 + up * .3)];
    curve(c, a, m ? [W / 2 - 70, H * .3] : [W * .38, H * .15], m ? [W / 2 - 70, H * .5] : [W * .58, H * .15], b, LINE, 2); curve(c, a, m ? [W / 2 + 70, H * .3] : [W * .38, H * .75], m ? [W / 2 + 70, H * .5] : [W * .58, H * .75], b, LINE, 2);
    for (let i = 1; i < 6; i++) ring(c, ...b, (R * i) / 5 + Math.sin(t * 2 - i) * 1.5, i === 5 ? ICE : '#2C5964', i === 5 ? 2.5 : 1.3); dot(c, ...b, 32, '#04181C'); text(c, '0x806', b[0], b[1], { size: 17, color: INK, weight: 700 });
    box(c, a[0] - 72, a[1] - 32, 144, 64, 16, DEEP, go ? LINE : ICE); text(c, 'Your contract', ...a, { size: 17, color: INK, weight: 600 });
    const [px, py] = onCurve(a, q1, q2, b, go ? f : 1 - f); petal(c, px, py, 32, 22, go ? (m ? 1.5 : 0) : m ? -1.5 : Math.PI, go ? INK : ICE, clamp(Math.min(f, 1 - f) * 9)); text(c, go ? 'BTC mark price?' : '650000 = $65,000', m ? W / 2 : W * .48, m ? H * .95 : H * .92, { size: 20, color: go ? MIST : ICE, weight: 600 });
  } },
  limits: { say: '32 reads fit in one transaction, 8 of them heavy. The next one falls off.', draw({ c, W, H, t, m }) {
    const k = (t * 5) % 46, x = m ? W / 2 : W * .32, y = H * (m ? .42 : .5), R = m ? 122 : 148; for (let i = 0; i < 32; i++) { const heavy = i < 8, n = heavy ? 8 : 24, a = -Math.PI / 2 + ((heavy ? i : i - 8) / n) * TAU, r0 = heavy ? 20 : R * .55, len = heavy ? R * .32 : R * .43, o = ease(k - i); petal(c, x + Math.cos(a) * r0, y + Math.sin(a) * r0, len, heavy ? 30 : 25, a, '#12343D'); petal(c, x + Math.cos(a) * r0, y + Math.sin(a) * r0, len * o, heavy ? 30 : 25, a, heavy ? SUN : i % 3 ? INK : ICE); }
    if (k > 34) { const f = (k - 34) / 11; petal(c, x + R * .9 + f * 30, y - R * .6 + f * f * H, 52, 24, f * 4, '#7F9BA3', 1 - f * .7); } const n = Math.min(32, Math.floor(k) + 1); if (m) { text(c, `${n} of 32 reads`, x, H * .86, { size: 25, color: INK, weight: 600 }); text(c, `${Math.min(8, n)} of 8 heavy`, x, H * .94, { size: 17, color: SUN }); } else { text(c, `${n} of 32`, W * .6, H * .43, { size: 54, color: INK, align: 'left', weight: 700 }); text(c, `${Math.min(8, n)} of 8 heavy reads`, W * .6, H * .58, { size: 21, color: SUN, align: 'left' }); }
  } },
  data: { say: 'Many visitors, one question. The answer is kept and shared.', draw({ c, W, H, t, m }) {
    const v = m, P = v ? [[W / 2, H * .13], [W / 2, H * .45]] : [[W * .15, H * .47], [W * .47, H * .47]], n = v ? 5 : 7; line(c, P, '#2C6F82', 5); const f = (t * .35) % 1; petal(c, mix(P[0][0], P[1][0], f), mix(P[0][1], P[1][1], f), 28, 20, v ? 1.57 : 0, SUN);
    for (let i = 0; i < n; i++) { const e = v ? [W * ((i + .5) / n), H * .82] : [W * .86, H * (.1 + (i / (n - 1)) * .74)], b = v ? [W / 2, H * .65] : [W * .64, H * .47], d = v ? [e[0], H * .62] : [W * .68, e[1]]; curve(c, P[1], b, d, e, LINE, 2); const g = (t * .5 + chance(i)) % 1; petal(c, ...onCurve(P[1], b, d, e, g), 15, 11, v ? 1.5 : 0, ICE); daisy(c, ...e, v ? 19 : 22, 7, [INK, PALE], 1, t * .2 + i); }
    daisy(c, ...P[0], v ? 32 : 46, 9, [SUN], 1, t * .05); real(c, 'feed', ...P[1], v ? 46 : 66); if (v) { text(c, 'GeckoTerminal', P[0][0] + 46, P[0][1], { size: 15, color: INK, align: 'left' }); text(c, 'Our feed', P[1][0] + 58, P[1][1], { size: 15, color: INK, align: 'left' }); text(c, 'Browsers', W / 2, H * .94, { size: 15, color: INK }); } else { text(c, 'GeckoTerminal', P[0][0], H * .73, { size: 18, color: INK }); text(c, 'Our feed', P[1][0], H * .73, { size: 18, color: INK }); text(c, 'Browsers', W * .86, H * .95, { size: 18, color: INK }); }
  } },
  code: { say: 'The repository from root to flower.', draw({ c, W, H, t, m }) {
    const x = m ? W * .27 : W / 2, B = ['contracts', 'server', 'app', 'fx', 'guide', 'test'], g = ease(t / 2); line(c, [[x, H * .95], [x, mix(H * .95, H * .19, g)]], '#2C6F82', 5); B.forEach((b, i) => { const y = H * (.87 - i * (m ? .1 : .1)), s = m ? 1 : i % 2 ? 1 : -1, len = m ? 66 : 135, o = ease(t * 1.4 - 1 - i * .3), e = [x + s * len * o, y - 26 * o]; if (o <= 0) return; curve(c, [x, y], [x + s * len * .4 * o, y], [x + s * len * .7 * o, y - 16 * o], e, '#2C6F82', 3); leaf(c, x + s * len * .45 * o, y - 6, 22, s > 0 ? -.8 : Math.PI + .8, '#2C6F82'); daisy(c, ...e, 21, 6 + i, i % 2 ? [INK, PALE] : [ICE], o, t * .1); text(c, `${b}/`, e[0] + s * 32, e[1], { size: m ? 19 : 21, color: INK, align: s > 0 ? 'left' : 'right', weight: 600 }); }); if (g > .9) real(c, 'root to flower', x, H * .19, m ? 38 : 50, ease(t - 2));
  } },
  words: { say: 'Every word is a seed. Below you find what grows from it.', draw({ c, W, H, t, m }) {
    const L = m ? ['Pool', 'Bloom', 'Settle', 'Slippage', 'Precompile'] : ['Pool', 'Liquidity', 'Slippage', 'Bloom', 'Settle', 'Precompile', 'Access list', 'Sequencer']; const n = L.length, soil = H * .7; line(c, [[W * .04, soil], [W * .96, soil]], '#2C5964', 3); L.forEach((l, i) => { const x = W * (.04 + ((i + .5) / n) * .92), k = ease(((t * .5 + i * .6) % 6) / 1.5) * ease((6 - ((t * .5 + i * .6) % 6)) / .6), h = H * (.28 + chance(i + 4) * .22) * k; dot(c, x, soil + 18, 6, SUN); curve(c, [x, soil + 14], [x, soil], [x + 6, soil - h * .6], [x, soil - h], '#2C6F82', 3); daisy(c, x, soil - h, 28, 5 + (i % 5) * 2, i % 2 ? [ICE, PALE] : [INK], k, i); text(c, l, x, soil + 48 + (m ? (i % 2) * 22 : 0), { size: m ? 14 : 15, color: MIST }); });
  } },
  trouble: { say: 'Wilted is not dead. Most problems pass with one more try.', draw({ c, W, H, t, m }) {
    const T = t % 8, sick = T < 3 ? ease(T / 2) : 1 - ease((T - 4) / 1.8), x = W / 2, soil = H * .84, top = [x + sick * (m ? 90 : 130), H * (.33 + sick * .3)]; line(c, [[W * .1, soil], [W * .9, soil]], '#2C5964', 3); curve(c, [x, soil], [x, H * .5], [x + sick * 40, H * (.28 - sick * .06)], top, sick > .4 ? '#8A7440' : '#2C6F82', 5); leaf(c, x, H * .7, 46, -.5 + sick * .9, sick > .4 ? '#8A7440' : '#2C6F82'); leaf(c, x, H * .62, 40, Math.PI + .5 - sick * .9, sick > .4 ? '#8A7440' : '#2C6F82'); c.save(); c.globalAlpha = 1 - sick * .35; real(c, 'again', ...top, m ? 74 : 92, 1 - sick * .42); c.restore(); if (T > 3 && T < 5) for (let i = 0; i < 14; i++) dot(c, x - 90 + i * 14, ((T * 1.2 + chance(i)) % 1) * soil, 3.2, ICE); text(c, T > 5.5 ? 'It answers again' : T > 3 ? 'Try again' : 'No answer', x, H * .94, { size: 20, color: T > 5.5 ? ICE : MIST, weight: 600 });
  } },
  privacy: { say: 'What you paste stays under the glass. One thing leaves: the address you check.', draw({ c, W, H, t, m }) {
    const x = W / 2, y = H * .8, R = m ? 112 : 138, top = H * .4; curve(c, [x, y], [x - 8, y - 40], [x + 10, y - 70], [x, top + 14], '#2C6F82', 4); leaf(c, x, y - 50, 34, -.5, '#2C6F82'); leaf(c, x, y - 34, 30, Math.PI + .5, '#2C6F82'); real(c, 'under glass', x, top + 8, m ? 66 : 82);
    c.fillStyle = 'rgba(75,191,226,.07)'; c.strokeStyle = PALE; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - R, y); c.lineTo(x - R, top); c.arc(x, top, R, Math.PI, 0); c.lineTo(x + R, y); c.closePath(); c.fill(); c.stroke(); dot(c, x, top - R - 8, 8, PALE); line(c, [[x - R - 22, y], [x + R + 22, y]], PALE, 5);
    for (let i = 0; i < 9; i++) { const f = (t * .16 + i / 9) % 1, side = i % 2 ? 1 : -1, far = W * .5, d = f < .5 ? mix(far, R + 16, f * 2) : mix(R + 16, far, (f - .5) * 2), py = top - 10 + ((i * 53) % Math.round(H * .4)); petal(c, x + side * d, py, 16, 11, side * (f < .5 ? 1 : -1) > 0 ? Math.PI : 0, '#3B6872'); } const f = (t % 5) / 5; if (f < .6) petal(c, x + R + (W * .5 - R) * (f / .6), top - 34, 24, 17, 0, ICE); if (!m) text(c, 'Token address', x + R + 104, top - 66, { size: 17, color: ICE, weight: 600 }); text(c, 'Flowers, comparisons, cards, your list', x, H * .92, { size: m ? 15 : 18, color: MIST });
  } },
};

// Builds one figure and draws it only while it is on screen.
export function plate(id, number) {
  const spec = PLATES[id]; if (!spec) return null;
  const fig = document.createElement('figure'), cv = document.createElement('canvas'), cap = document.createElement('figcaption'), c = cv.getContext('2d');
  fig.className = 'pl'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', spec.say); cap.innerHTML = `<b>Plate ${number}</b> <span></span>`; cap.lastChild.textContent = spec.say; fig.append(cv, cap);
  let v = spec.knob?.value, p = null, seen = false, live = true, begun = 0, raf = 0, dirty = true;
  if (spec.knob) { const k = spec.knob, lab = document.createElement('label'), inp = document.createElement('input'), out = document.createElement('output'); lab.className = 'pk'; Object.assign(inp, { type: 'range', min: 0, max: 100, step: .5 }); const toV = (x) => k.min * (k.max / k.min) ** (x / 100); inp.value = (Math.log(v / k.min) / Math.log(k.max / k.min)) * 100; const show = () => { v = Math.round(toV(+inp.value) / 10) * 10; out.textContent = k.show(v); inp.setAttribute('aria-valuetext', out.textContent); inp.style.setProperty('--at', `${inp.value}%`); dirty = true; if (calm()) once(); }; inp.addEventListener('input', show); lab.append(k.label, inp, out); cv.after(lab); queueMicrotask(show); }
  cv.addEventListener('pointermove', (e) => { const b = cv.getBoundingClientRect(); p = { x: e.clientX - b.left, y: e.clientY - b.top }; if (calm()) once(); }); cv.addEventListener('pointerleave', () => { p = null; });
  function frame(t) { const W = cv.clientWidth, H = cv.clientHeight; if (!W) return; const q = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * q) || cv.height !== Math.round(H * q)) { cv.width = Math.round(W * q); cv.height = Math.round(H * q); } c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, W, H); spec.draw({ c, W, H, t, m: W < 560, p, v }); dirty = false; }
  function once() { frame(4.2); }
  const loop = (now) => { if (!live || !seen) { raf = 0; return; } begun ||= now; if (!document.hidden) frame((now - begun) / 1000); raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) return; if (calm()) once(); else if (!raf) raf = requestAnimationFrame(loop); }); io.observe(cv);
  const ro = new ResizeObserver(() => { if (calm()) once(); }); ro.observe(cv); document.fonts?.ready.then(() => { if (calm()) once(); });
  fig.stop = () => { live = false; io.disconnect(); ro.disconnect(); cancelAnimationFrame(raf); };
  return fig;
}
