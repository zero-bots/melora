// Draws a picture for X on the viewer's own device.
import { THEMES, bloom, paint } from './bloom.js';
export const SIZES = { wide: [1200, 675], square: [1080, 1080], story: [1080, 1920] };
const logos = {};
const logo = (kind) => (logos[kind] ??= new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = kind === 'light' ? 'logo.svg' : 'logo-dark.svg'; }));

export async function drawCard(canvas, { seed, big, line, note }, theme = 'night', size = 'wide') {
  await document.fonts.load('700 100px "Space Grotesk"');
  const t = THEMES[theme], [w, h] = SIZES[size], c = canvas.getContext('2d'), img = await logo(t.logo);
  canvas.width = w; canvas.height = h;
  const pad = size === 'wide' ? 64 : 76;
  const [x, y, r] = { wide: [900, 338, 270], square: [540, 440, 300], story: [540, 780, 440] }[size];
  c.fillStyle = t.bg; c.fillRect(0, 0, w, h);
  c.strokeStyle = t.line; c.lineWidth = 2;
  for (let q = r * 1.12; q < h * 1.3; q += r * 0.19) { c.beginPath(); c.arc(x, y, q, 0, 7); c.stroke(); }
  paint(c, bloom(seed), x, y, r, t);
  if (img) c.drawImage(img, pad, pad, 54 * (img.naturalWidth / img.naturalHeight), 54);
  const text = (s, px, weight, yy, color, max) => { c.fillStyle = color; do { c.font = `${weight} ${px}px "Space Grotesk"`; c.letterSpacing = `${-px * 0.035}px`; } while (c.measureText(s).width > max && (px -= 2) > 12); c.fillText(s, pad, yy); };
  const max = size === 'wide' ? 500 : w - pad * 2, k = size === 'wide' ? 1 : size === 'square' ? 1.05 : 1.45;
  text(note, 22 * k, 500, h - pad, t.soft, max);
  text(line, 34 * k, 500, h - pad - 58 * k, t.ink, max);
  text(big, 120 * k, 700, h - pad - 112 * k, theme === 'night' ? t.turn : t.ink, max);
}
