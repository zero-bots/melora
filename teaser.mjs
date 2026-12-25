// The page shown before the hackathon opens: blooms, cards, the garden and the live token check.
import { $, h, flower, studio, short, usd, SITE, checkList, tokenCard, calm } from './js/ui.mjs';
import { bloom } from './js/bloom.mjs';
import { draw } from './js/card.mjs';
import { phone } from './js/phone.mjs';
import { isAddress } from './js/address.mjs';
import * as market from './js/market.mjs';
import { rise, seen, turn, lean, scatter, roll } from './motion.mjs';

// ---- the phone in the middle shows the visitor's own bloom
let now = 'melora';
const main = flower(now, { theme: 'ice', px: 400, grow: true, label: 'A bloom drawn from an address' }), big = h('b'), line = h('span', { 'aria-live': 'polite' });
const words = () => { const b = bloom(now); big.textContent = `${b.petals.length} petals`; line.textContent = now === 'melora' ? 'This one is ours. Plant yours above.' : `Only ${short(now)} grows this one.`; };
const card = () => { const b = bloom(now); studio((hid) => ({ seed: now, big: `${b.petals.length} petals`, line: now === 'melora' ? 'The Melora bloom' : 'The bloom of my wallet', facts: hid || now === 'melora' ? [] : [['Wallet', short(now)], ['Rings', String(b.rows)]], note: 'Grown on Melora', site: SITE }), { text: now === 'melora' ? 'Every wallet grows a bloom on Melora.' : `My wallet grew ${b.petals.length} petals on Melora.`, file: 'bloom', canHide: now === 'melora' ? '' : 'Hide my wallet', theme: 'ice' }); };
const logo = h('img', { src: 'logo-dark.svg', alt: '', width: 130, height: 36 });
$('#scene').append(flower('0x063f7cc5339f92a5fd7baf3d22233044fda1f327', { theme: 'night', px: 620, grow: true }), flower('0xa0d3c65d7de62931c1a0cf62fb9bbdac7af29215', { theme: 'night', px: 620, grow: true }), phone(h('div', { cls: 'flowerscreen' }, logo, main, big, line, h('button', { type: 'button', onclick: card }, 'Make my card')), 'ice'));
$('#scene').children[0].classList.add('a'); $('#scene').children[1].classList.add('b'); $('#scene .ph').style.setProperty('--sbc', '#04181C'); words();
const go = (sel) => $(sel).scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
$('#grow').onsubmit = (e) => { e.preventDefault(); const a = $('#ba').value.trim(), ok = isAddress(a); $('#berr').hidden = ok; if (!ok) return; now = a; main.plant(a); words(); scatter($('#scene')); $('#ba').blur(); if ($('#scene').getBoundingClientRect().top > innerHeight * .55) go('#scene'); };
turn($('#scene .a'), -1, 5); turn($('#scene .b'), 1, 5); lean($('#plant'), $('#scene .ph'));
$('#any').onclick = () => { $('#ba').value = `0x${[...crypto.getRandomValues(new Uint8Array(20))].map((x) => x.toString(16).padStart(2, '0')).join('')}`; $('#grow').requestSubmit(); };
$('#mk').onclick = card;

// ---- the garden: live tokens, each with its own flower
const TINT = ['ice', 'night', 'sun', 'snow', 'snow', 'sun', 'night', 'ice'];
const move = (v) => v === null ? 'No trades' : `${v >= 0 ? 'Up' : 'Down'} ${Math.abs(v) >= 10 ? Math.round(Math.abs(v)) : Math.abs(v).toFixed(1)}% today`;
async function garden() {
  try {
    const t = (await market.list('trending_pools')).filter((x) => isAddress(x.token)).slice(0, 8); if (t.length < 4) throw new Error('few');
    $('#beds').replaceChildren(...t.map((x, i) => h('button', { type: 'button', cls: `bed ${TINT[i]}`, 'aria-label': `Check ${x.symbol}`, onclick: () => { $('#ta').value = x.token; go('#check'); $('#tc').requestSubmit(); } }, flower(x.token, { theme: TINT[i], px: 240 }), h('b', {}, x.symbol), h('span', {}, move(x.change)), h('span', {}, `${usd(x.volume)} traded`))));
    rise($('#beds').children); [...$('#beds').children].forEach((b, i) => seen(b, () => setTimeout(() => b.querySelector('.bloom').plant(t[i].token), (i % 4) * 80)));
    $('#gnote').textContent = `Live from GeckoTerminal, last 24 hours. A place here is not advice.`;
  } catch { $('#beds').replaceChildren(); $('#gnote').textContent = 'The garden needs live market data, and it is not answering now. Reload in a minute.'; }
}
garden();

// ---- the check
const idle = flower('0x5ebd8efb0ff0387702365ec0baccda20621f54eb', { theme: 'night', px: 190 }); $('#empty').prepend(idle); turn(idle, 1, 7);
const box = $('#out'), form = $('#tc'), err = $('#terr');
form.onsubmit = async (e) => {
  e.preventDefault(); const a = $('#ta').value.trim(); err.hidden = isAddress(a); if (!isAddress(a)) return;
  const spin = flower(a, { theme: 'night', px: 92 }); spin.classList.add('load'); turn(spin, 1, 90); box.replaceChildren(h('div', { cls: 'empty' }, spin, h('p', { cls: 'soft' }, 'Loading live data')));
  try {
    const t = await market.token(a); if (!t) return box.replaceChildren(h('p', { cls: 'soft' }, 'GeckoTerminal has no token at this address on Elysium. Check that you copied the token address, not a pool or a wallet.'));
    const c = market.checks(t); box.replaceChildren(h('h3', { style: 'font-size:28px;margin-bottom:16px;overflow-wrap:anywhere' }, `${t.name} (${t.symbol})`), checkList(c), h('button', { cls: 'do', type: 'button', style: 'margin-top:18px', onclick: () => tokenCard(t, c) }, 'Share this check'), h('p', { cls: 'soft small', style: 'margin-top:14px' }, 'These are signals, not advice.')); box.querySelectorAll('.chk li').forEach((li, i) => li.style.setProperty('--i', i));
  } catch { box.replaceChildren(h('p', { cls: 'soft' }, 'Could not load market data. Wait a minute, then try again.')); }
};

// ---- sample cards, drawn by the same card maker
for (const [seed, theme, size] of [['0x1de6dc5e51967671bbc85244a5ce29aef141b7d9', 'snow', 'story'], ['0xd12609ddb1cd18280c7c14fb2cb5091cfea37f2d', 'night', 'wide'], ['0x5ebd8efb0ff0387702365ec0baccda20621f54eb', 'ice', 'square']]) { const c = h('canvas'); $('#fan').append(c); draw(c, { seed, big: `${bloom(seed).petals.length} petals`, line: 'The bloom of my wallet', note: 'Sample card', site: SITE }, { theme, size }).catch(() => c.remove()); }

seen($('#fan'), () => $('#fan').classList.add('open'));

// ---- countdown to 21 January 2027, 05:00 UTC, the start time on the hackathon page
const START = Date.UTC(2027, 0, 21, 5), cells = ['days', 'hours', 'minutes', 'seconds'].map((n) => { const b = h('b', {}, '0'); $('#count').append(h('div', {}, b, h('span', {}, n))); return b; });
const tick = () => { const m = Math.max(0, Math.floor((START - Date.now()) / 1000)); [Math.floor(m / 86400), Math.floor(m / 3600) % 24, Math.floor(m / 60) % 60, m % 60].forEach((v, i) => { if (cells[i].textContent === String(v)) return; cells[i].textContent = String(v); roll(cells[i]); }); if (!m) { $('#dates h2').textContent = 'Building has started'; $('#count').hidden = true; } };
tick(); setInterval(tick, 1000);

// ---- arriving, and the menu shows where you are
rise(document.querySelectorAll('.band .xl, .band .lead, #tc, #out, #mk, #count, .seg2, .side, .parts, details, .fcols > *')); seen($('.when'), () => $('.when').classList.add('go'));
const links = [...document.querySelectorAll('.top nav a')], here = () => { const at = links.filter((l) => $(l.getAttribute('href')).getBoundingClientRect().top < innerHeight * .4).pop(); for (const l of links) l.classList.toggle('here', l === at); };
addEventListener('scroll', here, { passive: true }); here();
