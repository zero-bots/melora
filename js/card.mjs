// Pictures to share, drawn on the person's own device.
import { bloom, paint, THEMES } from './bloom.mjs';
export const SIZES = { wide: { name: 'Wide', w: 1200, h: 675 }, square: { name: 'Square', w: 1080, h: 1080 }, story: { name: 'Story', w: 1080, h: 1920 } };
const logos = {}; let source;
async function logo(theme) {
  if (logos[theme.bg]) return logos[theme.bg];
  source ??= await (await fetch(new URL('../logo.svg', import.meta.url))).text();
  const svg = theme.logo === 'light' ? source : source.replaceAll('#4BBFE2', '@').replaceAll('#F3FBFD', theme.ink).replaceAll('@', theme.turn === '#F3FBFD' ? '#F3FBFD' : '#1487AD'), i = new Image(), url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  i.src = url; await i.decode(); URL.revokeObjectURL(url); return logos[theme.bg] = i;
}
// d = { seed, big, line, facts: [[label, value]], note, site }
export async function draw(canvas, d, { theme = 'night', size = 'wide' } = {}) {
  await document.fonts.load('700 100px "Space Grotesk"');
  const T = THEMES[theme], S = SIZES[size], mark = await logo(T), g = canvas.getContext('2d'); canvas.width = S.w; canvas.height = S.h;
  const F = (w, z) => { g.font = `${w} ${z}px "Space Grotesk"`; };
  const fit = (text, w, z, max) => { F(w, z); g.letterSpacing = `${-z * .035}px`; while (g.measureText(text).width > max && z > 13) { z -= 2; F(w, z); g.letterSpacing = `${-z * .035}px`; } return z; };
  const put = (text, x, y, w, z, color, max) => { const k = fit(text, w, z, max); g.fillStyle = color; g.fillText(text, x, y); g.letterSpacing = '0px'; return k; };
  g.fillStyle = T.bg; g.fillRect(0, 0, S.w, S.h);
  const wide = size === 'wide', M = wide ? 64 : 76, at = { wide: [930, 338, 356], square: [735, 318, 345], story: [540, 740, 560] }[size];
  g.strokeStyle = T.line; g.lineWidth = 2; for (let r = at[2] * 1.12; r < S.h * 1.3; r += at[2] * .19) { g.beginPath(); g.arc(at[0], at[1], r, 0, 7); g.stroke(); }
  paint(g, bloom(d.seed), ...at, T);
  const lh = wide ? 54 : 70; g.drawImage(mark, M - 4, M - 8, lh * (mark.naturalWidth / mark.naturalHeight), lh);
  const max = wide ? 480 : S.w - 2 * M, k = { wide: 1, square: 1.12, story: 1.5 }[size], low = S.h - M, facts = (d.facts ?? []).slice(0, 3);
  put(d.note ?? '', M, low, 500, 21 * k, T.soft, max * .47); if (d.site) { fit(d.site, 500, 21 * k, max * .5); g.textAlign = 'right'; g.fillStyle = T.soft; g.fillText(d.site, M + max, low); g.textAlign = 'left'; g.letterSpacing = '0px'; }
  let y = low - 62 * k;
  if (facts.length) { const w = max / facts.length; facts.forEach(([a, b], i) => { put(a, M + i * w, y - 34 * k, 500, 20 * k, T.soft, w - 18); put(b, M + i * w, y, 700, 30 * k, T.ink, w - 18); }); y -= 92 * k; }
  put(d.line, M, y, 500, 34 * k, T.ink, max); y -= 54 * k;
  put(d.big, M - 4, y, 700, 180 * k, theme === 'night' ? T.turn : T.ink, max);
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', [d.big, d.line, ...facts.map((f) => f.join(' ')), d.note].filter(Boolean).join('. '));
}
