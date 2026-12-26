// Motion added on top of the page: petals that fly while you scroll, and three moving pictures with numbers.
import { startField, calm } from './field.js';
import { sandwich } from './sims.js';
import { TVL } from './tvl.js';

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const svg = (tag, at = {}, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; return e; };
const dollars = (v, d = 0) => `$${v.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const still = calm();
const seen = (el, fn) => new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting))).observe(el);
// A pool with two equal halves and no fee. sale and pool are in dollars.
const sell = (sale, pool) => { const half = pool / 2; return { get: (half * sale) / (half + sale), lost: sale / (half + sale) }; };

/* Pictures the petals make. Each one is drawn in a box from -1 to 1. */
const petal = (c, a, from, to, wide, color) => { c.save(); c.rotate(a); c.fillStyle = color; c.beginPath(); c.moveTo(from, 0); c.quadraticCurveTo((from + to) / 2, -wide, to, -wide * 0.7); c.quadraticCurveTo(to + wide * 0.5, 0, to, wide * 0.7); c.quadraticCurveTo((from + to) / 2, wide, from, 0); c.fill(); c.restore(); };
const drawHalo = (c) => { for (let i = 0; i < 14; i++) petal(c, (i / 14) * 6.2832 + 0.1, 0.4, 0.95, 0.17, i > 9 && i < 13 ? '#4BBFE2' : i % 3 ? '#F3FBFD' : '#BFE6F2'); };
// Fallen petals: three uneven drifts, one behind the other.
const drawBed = (c) => { [['#4BBFE2', 0.1, 1.1], ['#BFE6F2', 0.42, 2.9], ['#F3FBFD', 0.74, 4.6]].forEach(([color, top, p]) => { c.fillStyle = color; c.beginPath(); c.moveTo(-1, 1); for (let x = -1; x <= 1.01; x += 0.02) c.lineTo(x, top + Math.sin(x * 5 + p) * 0.16 + Math.sin(x * 11 + p * 2) * 0.09 - x * x * 0.35); c.lineTo(1, 1); c.fill(); }); };
const drawWord = (c) => { c.scale(1 / 368, 1 / 100); c.fillStyle = '#F3FBFD'; c.font = '700 215px "Space Grotesk"'; c.letterSpacing = '-8px'; c.textAlign = 'center'; c.fillText('melora', 0, 68); };
const top_ = Math.max(...TVL.map((d) => d[1])) * 1.08;
const drawTvl = (c) => { for (let i = 0; i < TVL.length; i++) { const w = 2 / TVL.length, h = (TVL[i][1] / top_) * 1.86; c.fillStyle = i === TVL.length - 1 ? '#FFC45C' : i % 2 ? '#4BBFE2' : '#BFE6F2'; c.fillRect(-1 + i * w + w * 0.1, 0.93 - h, w * 0.8, h); } };
const shapes = { halo: () => drawHalo, bed: () => drawBed, tvl: () => drawTvl, end: () => drawWord };
shapes.bed.opts = shapes.tvl.opts = shapes.end.opts = { radial: false };
{
  const canvas = make('canvas'); canvas.id = 'field'; canvas.setAttribute('aria-hidden', 'true'); document.body.prepend(canvas);
  document.fonts.load('700 100px "Space Grotesk"').finally(() => {
    let ok = null; try { ok = startField(canvas, shapes); } catch { /* no WebGL: the page works without petals */ }
    if (ok) return document.documentElement.classList.add('fx-on');
    canvas.remove();
    const el = $('[data-stage=tvl]'), c = make('canvas'); el.append(c); c.width = el.clientWidth * 2; c.height = el.clientHeight * 2;
    const x = c.getContext('2d'); x.setTransform(c.width / 2, 0, 0, c.height / 2, c.width / 2, c.height / 2); drawTvl(x);
  });
}

/* Exit price: one hundred petals, each one percent of the sale */
{
  const cv = $('#hundred'), c = cv.getContext('2d');
  const bits = Array.from({ length: 100 }, (_, i) => ({ i, k: 0, r: Math.random(), s: Math.random() }));
  let W, H, lost = 0, on = false;
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * 2; cv.height = H * 2; if (!on) draw(0); };
  const petal = (x, y, r, a, color) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = color; c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * 0.2, -r * 0.75, r * 0.9, -r * 0.7, r, 0); c.bezierCurveTo(r * 0.9, r * 0.7, -r * 0.2, r * 0.75, -r, 0); c.fill(); c.restore(); };
  function draw(t) {
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, W, H);
    const surface = H - 74; c.fillStyle = '#0d333c'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) c.lineTo(x, surface + Math.sin(x * 0.02 + t * 0.0013) * 5); c.lineTo(W, H); c.fill();
    const R = Math.min(W * 0.42, (surface - 30) / 2), cx = W / 2, cy = 14 + R;
    for (const b of bits) {
      // Sunflower layout: petal 0 is in the middle, petal 99 at the edge. The edge falls first.
      const rad = Math.sqrt((b.i + 0.5) / 100) * R * 0.93, a = b.i * 2.39996 + t * 0.00006;
      const goal = b.i >= 100 - lost ? 1 : 0; b.k += (goal - b.k) * (still ? 1 : 0.035 + b.r * 0.05);
      const x0 = cx + Math.cos(a) * rad, y0 = cy + Math.sin(a) * rad, k = b.k * b.k;
      const x1 = W * (0.05 + 0.9 * b.s), y1 = surface + 12 + b.r * 46 + Math.sin(t * 0.0013 + b.s * 20) * 4;
      petal(x0 + (x1 - x0) * b.k + Math.sin(b.k * 9 + b.r * 6) * 26 * b.k * (1 - b.k) * 4, y0 + (y1 - y0) * k, R * 0.088, a * (1 - k) + b.r * 6 * b.k, b.k > 0.4 ? '#FFC45C' : b.i % 3 ? '#F3FBFD' : '#4BBFE2');
    }
  }
  const loop = (t) => { if (!on) return; draw(t); requestAnimationFrame(loop); };
  const log = (v, lo, hi) => lo * (hi / lo) ** (v / 100), nice = (v) => Number(v.toPrecision(2));
  const upd = () => {
    const s = nice(log($('#xs').value, 10, 100000)), p = nice(log($('#xp').value, 1000, 5e6)), r = sell(s, p);
    $('#xsv').textContent = dollars(s); $('#xpv').textContent = dollars(p); $('#xget').textContent = dollars(r.get, r.get < 100 ? 2 : 0);
    $('#xlost').textContent = `${dollars(s - r.get, s - r.get < 100 ? 2 : 0)}, or ${(r.lost * 100).toFixed(1)}%`; lost = Math.round(r.lost * 100);
    if (still) draw(0);
  };
  $('#xs').oninput = $('#xp').oninput = upd; new ResizeObserver(size).observe(cv); size(); upd();
  if (!still) seen(cv, (v) => { const was = on; on = v; if (v && !was) requestAnimationFrame(loop); });
}

/* Sandwich */
{
  const s = $('#play'), btn = $$('#steps button'); let step = 0, m, timer, held = false;
  const label = $('#plabel'), sub = $('#psub');
  const line = svg('path', { fill: 'none', stroke: '#4BBFE2', 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), glow = svg('path', { fill: '#4BBFE2', opacity: 0.1 });
  const who = [svg('g'), svg('g')];
  const body = (g, color, name, eyes) => g.append(svg('path', { d: 'M-34 0C-30-34 30-34 34 0C30 34-30 34-34 0Z', fill: color }), ...eyes, svg('text', { y: 58, 'text-anchor': 'middle', fill: '#F3FBFD', 'font-size': 18 }, name));
  body(who[0], '#FFC45C', 'Bot', [svg('rect', { x: -15, y: -8, width: 9, height: 12, fill: '#04181C' }), svg('rect', { x: 6, y: -8, width: 9, height: 12, fill: '#04181C' })]);
  body(who[1], '#F3FBFD', 'You', [svg('circle', { cx: -10, cy: -2, r: 5, fill: '#04181C' }), svg('circle', { cx: 10, cy: -2, r: 5, fill: '#04181C' })]);
  who.forEach((g) => (g.style.transition = 'transform .9s cubic-bezier(.3,1.4,.5,1)'));
  const marks = svg('g'); s.append(glow, line, marks, ...who);
  let shown = 0, raf;
  const X = [70, 270, 480, 690];
  const Y = (p) => { const hi = Math.max(...m.prices), lo = Math.min(...m.prices); return 330 - ((p - lo) / (hi - lo || 1)) * 190; };
  const path = (k) => {
    const n = Math.floor(k), f = k - n, pts = m.prices.slice(0, n + 1).map((p, i) => [X[i], Y(p)]);
    if (n < 3 && f > 0) pts.push([X[n] + (X[n + 1] - X[n]) * f, Y(m.prices[n] + (m.prices[n + 1] - m.prices[n]) * f)]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(''); line.setAttribute('d', d); glow.setAttribute('d', `${d}L${pts.at(-1)[0]} 372L70 372Z`);
    marks.textContent = ''; m.prices.slice(0, n + 1).forEach((p, i) => { marks.append(svg('circle', { cx: X[i], cy: Y(p), r: 8, fill: '#04181C', stroke: '#4BBFE2', 'stroke-width': 4 }), svg('text', { x: X[i], y: Y(p) + 32, 'text-anchor': 'middle', fill: '#A9C6CE', 'font-size': 16 }, `$${p.toFixed(3)}`)); });
  };
  const say = () => {
    const t = [['Your order is waiting', `Fair result: ${Math.round(m.fair)} tokens for ${dollars(+$('#sb').value)}`], ['The bot buys first', `It spends ${dollars(m.botIn)} and lifts the price`], ['You buy at the higher price', `You get ${Math.round(m.got)} tokens, not ${Math.round(m.fair)}`], ['The bot sells what it bought', `It keeps ${dollars(m.botProfit, 2)}. You paid for it`]][step];
    label.textContent = t[0]; sub.textContent = t[1];
    const at = (i) => [X[i], Y(m.prices[i]) - 88]; const [bot, you] = [[[640, 150], at(1), at(1), at(3)], [[70, 190], [70, 190], at(2), at(2)]].map((p) => p[step]);
    who[0].style.transform = `translate(${bot[0]}px,${bot[1]}px)`; who[1].style.transform = `translate(${you[0]}px,${you[1]}px)`; who[0].style.opacity = step ? 1 : 0.45;
    btn.forEach((b, i) => b.setAttribute('aria-pressed', i === step));
  };
  const go = (n) => { step = n; say(); cancelAnimationFrame(raf); if (n === 0 || still) { shown = n; return path(n); } const from = Math.min(shown, n), t0 = performance.now(); const f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 800)); shown = from + (n - from) * (k * k * (3 - 2 * k)); path(shown); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const calc = () => {
    const sl = +$('#ss').value / 1000, sp = +$('#sb').value; m = sandwich({ half: 25000, spend: sp, slippage: sl });
    $('#ssv').textContent = `${(sl * 100).toFixed(1)}%`; $('#sbv').textContent = dollars(sp); $('#slost').textContent = dollars(m.lostValue, 2);
    $('#sline').textContent = `At ${(sl * 100).toFixed(1)}% slippage, the bot may push your price up by that much. ${sl > 0.029 && sl < 0.039 ? 'The median loss Chainstack measured was 3.4%.' : 'A lower setting leaves less to take.'}`;
    cancelAnimationFrame(raf); shown = step; path(step); say();
  };
  $('#ss').oninput = $('#sb').oninput = calc; btn.forEach((b, i) => (b.onclick = () => { held = true; clearInterval(timer); go(i); })); calc();
  if (still) go(3); else seen(s, (v) => { clearInterval(timer); if (v && !held) timer = setInterval(() => go((step + 1) % 4), 2600); });
}
$$('input[type=range]').forEach((r) => { const f = () => r.style.setProperty('--at', `${((r.value - r.min) / (r.max - r.min)) * 100}%`); r.addEventListener('input', f); f(); });

/* Counting numbers */
if (!still) $$('#facts b').forEach((b) => { const { n, p = '', s = '' } = b.dataset; let done; seen(b, (v) => { if (!v || done) return; done = true; const t0 = performance.now(); const f = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1400)); b.textContent = p + Math.round(n * (1 - (1 - k) ** 4)).toLocaleString('en') + s; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }); });

/* Elysium value: petals make the bars, this layer adds the axis and the pointer */
{
  const s = $('#tvls'), tip = $('#tip'), day = (t) => new Date(t * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const axis = () => {
    const w = s.clientWidth, h = s.clientHeight; s.textContent = ''; s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    for (const v of [5e6, 10e6, 15e6]) { const y = h * (0.965 - (v / top_) * 0.93); s.append(svg('line', { x1: 0, x2: w, y1: y, y2: y, stroke: '#1D414A' }), svg('text', { x: 0, y: y - 8, fill: '#A9C6CE' }, `$${v / 1e6}M`)); }
    s.append(svg('text', { x: 0, y: h + 18, fill: '#A9C6CE' }, day(TVL[0][0])), svg('text', { x: w, y: h + 18, 'text-anchor': 'end', fill: '#A9C6CE' }, day(TVL.at(-1)[0])));
  };
  new ResizeObserver(axis).observe(s); axis();
  s.onpointermove = (e) => { const q = s.getBoundingClientRect(), i = Math.min(TVL.length - 1, Math.max(0, Math.floor(((e.clientX - q.left) / q.width) * TVL.length))), [t, v] = TVL[i]; tip.hidden = false; tip.textContent = ''; tip.append(make('b', '', `$${(v / 1e6).toFixed(2)}M`), day(t)); tip.style.left = `${Math.min(q.width - 62, Math.max(62, ((i + 0.5) / TVL.length) * q.width))}px`; tip.style.top = `${q.height * (0.965 - (v / top_) * 0.93)}px`; };
  s.onpointerleave = () => (tip.hidden = true);
}

/* A line sweeps over the result while a token is being checked */
{
  const out = $('#out'), line = make('i', 'fx-scan'); line.setAttribute('aria-hidden', 'true');
  $('#tc').addEventListener('submit', () => { if (still || !/^0x[0-9a-fA-F]{40}$/.test($('#ta').value.trim())) return; line.remove(); requestAnimationFrame(() => { const q = out.getBoundingClientRect(), p = out.parentElement.getBoundingClientRect(); line.style.cssText = `left:${q.left - p.left}px;top:${q.top - p.top}px;width:${q.width}px`; out.parentElement.append(line); }); });
}
