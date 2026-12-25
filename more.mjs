// The live market board, the address compare and the anatomy of a flower.
import { $, h, flower, usd, price, age, short } from './js/ui.mjs';
import { bloom } from './js/bloom.mjs';
import { isAddress } from './js/address.mjs';
import * as market from './js/market.mjs';
import { logo } from './logo.mjs';
import { seen, turn, still } from './motion.mjs';

// ---- live market
const board = $('#board'), tabs = [...document.querySelectorAll('.seg2 button')]; let turnNo = 0;
const change = (v) => h('span', { cls: v === null ? 'chg' : v >= 0 ? 'chg up' : 'chg down' }, v === null ? 'No trades' : `${v >= 0 ? '+' : '−'}${Math.abs(v) >= 100 ? Math.round(Math.abs(v)).toLocaleString('en') : Math.abs(v).toFixed(1)}%`);
const cell = (cls, name, value) => h('span', { cls }, h('i', {}, name), value);
// How buyers and sellers split over the last day.
const split = (p) => { const all = (p.buys ?? 0) + (p.sells ?? 0); if (!all) return 'No trades'; const b = p.buys / all; return h('span', { cls: 'mix', role: 'img', 'aria-label': `${p.buys} buys and ${p.sells} sells` }, h('b', { style: `width:${(b * 100).toFixed(1)}%` })); };
const open = (a) => { $('#ta').value = a; $('#check').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); $('#tc').requestSubmit(); };
async function show(kind) {
  const me = ++turnNo; for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.kind === kind)); board.classList.add('busy');
  try {
    const all = (await market.list(kind, kind === 'pools' ? 'h24_volume_usd_desc' : '')).filter((p) => isAddress(p.token)); if (me !== turnNo) return;
    if (!all.length) throw new Error('none'); const list = all.slice(0, 10), sum = (k) => all.reduce((n, p) => n + (p[k] ?? 0), 0);
    $('#sum').replaceChildren(...[['Traded in 24 hours', usd(sum('volume'))], ['Trades in 24 hours', (sum('buys') + sum('sells')).toLocaleString('en')], ['Pools counted', String(all.length)]].map(([k, v]) => h('div', {}, h('dd', {}, v), h('dt', {}, k))));
    board.replaceChildren(h('ul', { cls: 'mk' }, list.map((p, i) => h('li', { style: `--i:${i}` }, h('button', { type: 'button', onclick: () => open(p.token), 'aria-label': `Check ${p.symbol}` }, logo(p.token, p.img, 54), h('span', { cls: 'nm' }, h('b', {}, p.symbol), h('i', {}, `${short(p.token)}, ${age(p.created)} old`)), cell('pr', 'Price', price(p.price)), cell('ch', 'Today', change(p.change)), cell('vo', 'Traded', usd(p.volume)), cell('li', 'Liquidity', usd(p.liquidity)), cell('bs', 'Buys and sells', split(p)), h('span', { cls: 'go' }, 'Check'))))));
    $('#mnote').textContent = 'Live from GeckoTerminal. Totals cover the pools in this list, not the whole chain.';
  } catch { if (me !== turnNo) return; $('#sum').replaceChildren(); board.replaceChildren(h('p', { cls: 'soft' }, 'GeckoTerminal is not answering now. Wait a minute, then choose a list again.')); }
  board.classList.remove('busy');
}
for (const b of tabs) b.onclick = () => show(b.dataset.kind);
seen($('#market'), () => show('trending_pools'));

// ---- compare two addresses
const A = '0x7a3f09c1b52e4d6688fe01a94c7bd2350e61c8f4', B = '0x7a3f09d4e81b7c3092aa56cf13e8407b9d25c8f4';
const fa = flower(A, { theme: 'ice', px: 300 }), fb = flower(B, { theme: 'ice', px: 300 }); $('#fa').append(fa); $('#fb').append(fb); $('#ca').value = A; $('#cb').value = B;
const was = [A, B];
function compare() {
  const a = $('#ca').value.trim(), b = $('#cb').value.trim(), out = $('#verdict');
  [[a, fa, 0], [b, fb, 1]].forEach(([v, f, i]) => { if (isAddress(v) && v.toLowerCase() !== was[i].toLowerCase()) { was[i] = v; f.plant(v); } f.classList.toggle('off', !isAddress(v)); });
  if (!isAddress(a) || !isAddress(b)) return out.replaceChildren(h('p', {}, 'Paste two full addresses: 0x followed by 40 letters and numbers.'));
  const x = a.toLowerCase(), y = b.toLowerCase(), same = x === y, off = [...x].filter((c, i) => c !== y[i]).length;
  const mark = (v, w) => h('p', { cls: 'chars' }, [...v].map((c, i) => c.toLowerCase() === w[i].toLowerCase() ? c : h('mark', {}, c)));
  out.className = `verdict ${same ? 'ok' : 'no'}`;
  out.replaceChildren(h('h3', {}, same ? 'Same address, same flower' : `Not the same address: ${off} of 40 characters differ`), ...(same ? [] : [mark(a, b), mark(b, a)]));
}
for (const i of ['#ca', '#cb']) $(i).oninput = compare; compare();

// ---- the anatomy of a flower
const ORDER = ['one ring', 'two rings', 'three rings'];
const big = flower('0x', { theme: 'snow', px: 520 }); $('#bigf').append(big); turn(big, 1, 5);
const random = () => `0x${[...crypto.getRandomValues(new Uint8Array(20))].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
function grow(a, slow = true) {
  const b = bloom(a), blue = b.petals.filter((p) => p.turn).length; big.plant(a, slow);
  $('#parts').replaceChildren(...[[String(b.petals.length), `petals, ${b.n} in each ring`], [String(b.rows), ORDER[b.rows - 1].replace(/^\w+ /, '') + (b.rows > 1 ? ', one inside the other' : ', wide open')], [String(blue), blue === 1 ? 'petal catches the blue light' : 'petals catch the blue light'], [short(a), 'the address behind it']].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
}
grow('0x5ebd8efb0ff0387702365ec0baccda20621f54eb', false); $('#again').onclick = () => grow(random());

// ---- footer
const last = flower('melora', { theme: 'night', px: 420 }); $('#fbloom').append(last); turn(last, -1, 5); seen($('#fbloom'), () => last.plant('melora'));
