// Turns any address into a flower. The same text always gives the same flower.
export const THEMES = {
  night: { name: 'Night', bg: '#04181C', ink: '#F3FBFD', soft: '#A9C6CE', line: '#1D414A', petals: ['#F3FBFD', '#BFE6F2'], turn: '#4BBFE2', logo: 'light' },
  ice: { name: 'Ice', bg: '#4BBFE2', ink: '#04181C', soft: '#0D3A45', line: '#2F9CBE', petals: ['#04181C', '#0D3A45'], turn: '#F3FBFD', logo: 'dark' },
  sun: { name: 'Sun', bg: '#FFC45C', ink: '#04181C', soft: '#4A3A14', line: '#E0A438', petals: ['#04181C', '#1C4A56'], turn: '#F3FBFD', logo: 'dark' },
  snow: { name: 'Snow', bg: '#F3FBFD', ink: '#04181C', soft: '#3B6872', line: '#CBE3EA', petals: ['#04181C', '#1487AD'], turn: '#4BBFE2', logo: 'dark' },
};

const TAU = 6.2832;

// FNV-1a with a final mix: text in, one 32-bit number out.
export function seedOf(text) {
  let h = 2166136261;
  for (const c of String(text).trim().toLowerCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// mulberry32: a small repeatable random number generator.
export function randomFrom(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 1831565813) | 0;
    let o = Math.imul(t ^ (t >>> 15), 1 | t);
    o = (o + Math.imul(o ^ (o >>> 7), 61 | o)) ^ o;
    return ((o ^ (o >>> 14)) >>> 0) / 4294967296;
  };
}

// The order of the random calls below is the flower. Do not reorder them.
export function bloom(address) {
  const rnd = randomFrom(seedOf(address));
  const between = (a, b) => a + rnd() * (b - a);
  const n = 7 + Math.floor(rnd() * 9);
  const rows = rnd() < 0.55 ? 2 : rnd() < 0.7 ? 1 : 3;
  const twist = between(0.12, 0.5) * (rnd() < 0.5 ? -1 : 1);
  const start = between(0, 6.283);
  const light = between(0.7, 1.35);
  const petals = [];
  for (let row = 0; row < rows; row++) {
    const gap = row === 0 ? between(0.14, 0.3) : 0.1 + row * 0.07;
    const reach = [1, 0.7, 0.44][row];
    const uneven = between(0.02, 0.24);
    const beat = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < n; i++) {
      const a = start + ((i + (row % 2) / 2) / n) * TAU;
      const to = reach * (1 - uneven * (i % beat === 0 ? 0 : between(0.5, 1)));
      petals.push({
        a, from: gap * reach, to,
        half: (Math.PI / n) * between(0.62, 0.8),
        twist, row,
        shade: rnd() < 0.3 ? 1 : 0,
        turn: Math.abs(((a - start + 9.4248) % TAU) - 3.1416) < light / 2 + row * 0.12,
        at: i / n,
      });
    }
  }
  return { petals, rows, n, twist };
}

function petalPath(c, p, r, open) {
  const from = p.from * r;
  const end = from + (p.to * r - from) * open;
  const wide = Math.tan(p.half) * end;
  const slim = Math.max(r * 0.012, Math.tan(p.half) * from * 0.8);
  const round = Math.min(wide * 0.75, (end - from) * 0.35);
  const bend = p.twist * (end - from) * 0.5;
  c.beginPath();
  c.moveTo(from, -slim);
  c.quadraticCurveTo((from + end) / 2, bend - (slim + wide) / 2, end - round, -wide);
  c.quadraticCurveTo(end, -wide, end, -wide + round);
  c.lineTo(end, wide - round);
  c.quadraticCurveTo(end, wide, end - round, wide);
  c.quadraticCurveTo((from + end) / 2, bend + (slim + wide) / 2, from, slim);
  c.quadraticCurveTo(from - slim, 0, from, -slim);
  c.closePath();
  c.fill();
}

const ease = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

// Draws the flower at x, y. open runs from 0 (closed) to 1 (open).
export function paint(ctx, flower, x, y, r, theme, open = 1) {
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b) || 1;
  const size = Math.ceil(r * 2.1 * scale);
  const layer = document.createElement('canvas');
  layer.width = layer.height = size;
  const c = layer.getContext('2d');
  c.translate(size / 2, size / 2);
  c.scale(scale, scale);
  for (const row of [0, 1, 2]) {
    const ring = flower.petals.filter((p) => p.row === row);
    if (!ring.length) continue;
    if (row) {
      c.globalCompositeOperation = 'destination-out';
      for (const p of ring) {
        c.save(); c.rotate(p.a); c.lineWidth = r * 0.035; c.lineJoin = 'round';
        petalPath(c, p, r, ease(open * 1.6 - p.at * 0.6)); c.stroke(); c.restore();
      }
      c.globalCompositeOperation = 'source-over';
    }
    for (const p of ring) {
      const k = ease(open * 1.6 - p.at * 0.6);
      if (k <= 0) continue;
      c.save(); c.rotate(p.a + (1 - k) * 0.5);
      c.fillStyle = p.turn ? theme.turn : theme.petals[p.shade];
      petalPath(c, p, r, k); c.restore();
    }
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(layer, m.a * x + m.e - size / 2, m.d * y + m.f - size / 2);
  ctx.restore();
}

export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// A canvas element that holds one flower and can grow a new one.
export function flowerView(address, { theme = 'night', px = 300, grow = false, label = '' } = {}) {
  const el = document.createElement('canvas');
  el.className = 'bloom';
  el.width = el.height = px * 2;
  if (label) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', label); } else el.setAttribute('aria-hidden', 'true');
  const c = el.getContext('2d');
  let turn = 0;
  const draw = (f, open) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, px * 2, px * 2);
    c.setTransform(2, 0, 0, 2, 0, 0); paint(c, f, px / 2, px / 2, px * 0.47, THEMES[theme], open);
  };
  el.plant = (next, move = true) => {
    const f = bloom(next); const mine = ++turn;
    if (!move || calm()) return draw(f, 1);
    let t0;
    const step = (t) => {
      if (mine !== turn) return;
      t0 ??= t; const k = Math.min(1, (t - t0) / 1100);
      draw(f, k); if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  el.plant(address, grow);
  return el;
}
