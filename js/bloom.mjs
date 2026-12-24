// Every wallet grows its own bloom: petals in the shape language of the Melora mark.
// The same address always gives the same bloom. Nothing is stored and nothing is random.
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const THEMES = {
  night: { name: 'Night', bg: '#04181C', ink: '#F3FBFD', soft: '#A9C6CE', line: '#1D414A', petals: ['#F3FBFD', '#BFE6F2'], turn: '#4BBFE2', logo: 'light' },
  ice: { name: 'Ice', bg: '#4BBFE2', ink: '#04181C', soft: '#0D3A45', line: '#2F9CBE', petals: ['#04181C', '#0D3A45'], turn: '#F3FBFD', logo: 'dark' },
  sun: { name: 'Sun', bg: '#FFC45C', ink: '#04181C', soft: '#4A3A14', line: '#E0A438', petals: ['#04181C', '#1C4A56'], turn: '#F3FBFD', logo: 'dark' },
  snow: { name: 'Snow', bg: '#F3FBFD', ink: '#04181C', soft: '#3B6872', line: '#CBE3EA', petals: ['#04181C', '#1487AD'], turn: '#4BBFE2', logo: 'dark' },
};
export const seedOf = (text) => { let h = 2166136261; for (const c of String(text).trim().toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
export function bloom(text) {
  const r = rng(seedOf(text)), pick = (a, b) => a + r() * (b - a), n = 7 + Math.floor(r() * 9), rows = r() < .55 ? 2 : r() < .7 ? 1 : 3, twist = pick(.12, .5) * (r() < .5 ? -1 : 1), start = pick(0, 6.283), open = pick(.7, 1.35), petals = [];
  for (let k = 0; k < rows; k++) {
    const inner = k === 0 ? pick(.14, .3) : .1 + k * .07, reach = [1, .7, .44][k], wobble = pick(.02, .24), beat = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const a = start + ((i + (k % 2) / 2) / n) * 6.2832, long = reach * (1 - wobble * (i % beat === 0 ? 0 : pick(.5, 1)));
      petals.push({ a, from: inner * reach, to: long, half: (Math.PI / n) * pick(.62, .8), twist, row: k, shade: r() < .3 ? 1 : 0, turn: Math.abs(((a - start + 9.4248) % 6.2832) - 3.1416) < open / 2 + k * .12, at: i / n });
    }
  }
  return { petals, rows, n };
}
function petal(g, p, R, grow) {
  const from = p.from * R, to = from + (p.to * R - from) * grow, tip = Math.tan(p.half) * to, base = Math.max(R * .012, Math.tan(p.half) * from * .8), c = Math.min(tip * .75, (to - from) * .35), b = p.twist * (to - from) * .5;
  g.beginPath(); g.moveTo(from, -base); g.quadraticCurveTo((from + to) / 2, b - (base + tip) / 2, to - c, -tip); g.quadraticCurveTo(to, -tip, to, -tip + c); g.lineTo(to, tip - c); g.quadraticCurveTo(to, tip, to - c, tip); g.quadraticCurveTo((from + to) / 2, b + (base + tip) / 2, from, base); g.quadraticCurveTo(from - base, 0, from, -base); g.closePath(); g.fill();
}
const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
// `t` runs from 0 (closed) to 1 (open). Drawn on its own layer so the clear edges show the background.
export function paint(ctx, b, x, y, R, theme, t = 1) {
  const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) || 1, size = Math.ceil(R * 2.1 * k), layer = document.createElement('canvas'); layer.width = layer.height = size; const g = layer.getContext('2d'); g.translate(size / 2, size / 2); g.scale(k, k);
  for (const row of [0, 1, 2]) {
    const mine = b.petals.filter((p) => p.row === row); if (!mine.length) continue;
    // A thin clear edge keeps each row readable over the one behind it.
    if (row) { g.globalCompositeOperation = 'destination-out'; for (const p of mine) { g.save(); g.rotate(p.a); g.lineWidth = R * .035; g.lineJoin = 'round'; petal(g, p, R, ease(t * 1.6 - p.at * .6)); g.stroke(); g.restore(); } g.globalCompositeOperation = 'source-over'; }
    for (const p of mine) { const e = ease(t * 1.6 - p.at * .6); if (e <= 0) continue; g.save(); g.rotate(p.a + (1 - e) * .5); g.fillStyle = p.turn ? theme.turn : theme.petals[p.shade]; petal(g, p, R, e); g.restore(); }
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, m.a * x + m.e - size / 2, m.d * y + m.f - size / 2); ctx.restore();
}
