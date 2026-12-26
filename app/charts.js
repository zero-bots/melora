// Charts drawn as SVG in Melora colours.
import { el, svg, usd, clock } from './lib.js';

// Line with a handle to drag through time. rows: [ms, price, volume]
export function life(rows, showPrice, on) {
  const W = 900, H = 300, lo = Math.min(...rows.map((r) => r[1])), hi = Math.max(...rows.map((r) => r[1])), top = Math.max(...rows.map((r) => r[2]), 1);
  const x = (i) => (i / Math.max(1, rows.length - 1)) * W, y = (v) => 24 + (1 - (v - lo) / (hi - lo || 1)) * 190;
  const path = rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(r[1]).toFixed(1)}`).join('');
  const line = svg('line', { y1: 0, y2: H, stroke: '#A9C6CE', 'stroke-dasharray': '3 5' }), dot = svg('circle', { r: 8, fill: '#FFC45C', stroke: '#04181C', 'stroke-width': 3 });
  const pic = svg('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', preserveAspectRatio: 'none', cls: 'life' },
    rows.map((r, i) => svg('rect', { x: x(i) - W / rows.length / 2.6, width: W / rows.length / 1.4, y: H - (r[2] / top) * 62, height: (r[2] / top) * 62, fill: '#1D414A' })),
    svg('path', { d: `${path}L${W} 224L0 224Z`, fill: '#4BBFE2', opacity: 0.12 }), svg('path', { d: path, fill: 'none', stroke: '#4BBFE2', 'stroke-width': 3, 'vector-effect': 'non-scaling-stroke' }), line, dot);
  const say = el('div', { cls: 'lsay', 'aria-live': 'off' });
  const input = el('input', { type: 'range', min: 0, max: rows.length - 1, 'aria-label': 'Move through time' }); input.value = rows.length - 1;
  const go = () => { const i = +input.value, r = rows[i]; line.setAttribute('x1', x(i)); line.setAttribute('x2', x(i)); dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(r[1])); input.style.setProperty('--at', `${(i / Math.max(1, rows.length - 1)) * 100}%`); input.setAttribute('aria-valuetext', `${clock(r[0])}, ${showPrice(r[1])}`); say.replaceChildren(el('b', {}, showPrice(r[1])), el('span', {}, `${clock(r[0])}, ${usd(r[2])} traded`)); on?.(r, i); };
  input.addEventListener('input', go); go();
  return el('div', { cls: 'lifebox' }, say, pic, input);
}

export function donut(parts, middle) {
  const R = 80, C = 2 * Math.PI * R; let at = 0; const sum = parts.reduce((n, p) => n + p.v, 0) || 1;
  return el('div', { cls: 'dn' }, svg('svg', { viewBox: '0 0 220 220', role: 'img', 'aria-label': parts.map((p) => `${p.t} ${Math.round((p.v / sum) * 100)}%`).join(', ') },
    parts.map((p) => { const len = (p.v / sum) * C, a = svg('circle', { cx: 110, cy: 110, r: R, fill: 'none', stroke: p.c, 'stroke-width': 34, 'stroke-dasharray': `${Math.max(0, len - 3)} ${C}`, 'stroke-dashoffset': -at, transform: 'rotate(-90 110 110)' }); at += len; return a; }),
    svg('text', { x: 110, y: 119, 'text-anchor': 'middle', fill: '#F3FBFD', 'font-size': 28, 'font-weight': 700 }, middle)),
  el('ul', {}, parts.map((p) => el('li', {}, el('i', { style: `background:${p.c}` }), el('span', {}, p.t), el('b', {}, `${Math.round((p.v / sum) * 100)}%`)))));
}

// Dollars needed to move the price of a half and half pool, step by step.
export function depth(pool) {
  const half = pool / 2, steps = [-20, -10, -5, -2, 2, 5, 10, 20], need = steps.map((s) => half * Math.abs(Math.sqrt(1 + s / 100) - 1)), top = Math.max(...need);
  return el('div', { cls: 'dp', role: 'img', 'aria-label': steps.map((s, i) => `${s}%: ${usd(need[i])}`).join(', ') }, steps.map((s, i) => el('div', {}, el('b', {}, usd(need[i])), el('i', { style: `height:${10 + (need[i] / top) * 130}px;background:${s < 0 ? '#FFC45C' : '#4BBFE2'}` }), el('span', {}, `${s > 0 ? '+' : '−'}${Math.abs(s)}%`))));
}

export function bars(rows, show) {
  const top = Math.max(...rows.map((r) => r[1]), 1);
  return el('ul', { cls: 'br' }, rows.map(([t, v, c]) => el('li', {}, el('span', {}, t), el('i', {}, el('u', { style: `width:${Math.max(1, (v / top) * 100)}%;background:${c ?? '#4BBFE2'}` })), el('b', {}, show(v)))));
}
