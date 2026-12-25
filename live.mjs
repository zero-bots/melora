// The live desk on the first screen: a list of tokens, and the check of one token in the same place.
import { $, h, flower, usd, price, age, short, checkList, tokenCard } from './js/ui.mjs';
import { isAddress } from './js/address.mjs';
import * as market from './js/market.mjs';
import { turn } from './motion.mjs';

const rows = $('#rows'), title = $('#dt'), tabs = [...document.querySelectorAll('.seg3 button')], TITLES = { trending_pools: 'Trending now', new_pools: 'Just listed', pools: 'Most traded' };
let kind = 'trending_pools', turnNo = 0, shown = new Map();
const change = (v) => h('b', { cls: `pc ${v === null ? '' : v >= 0 ? 'up' : 'down'}` }, v === null ? 'No trades' : `${v >= 0 ? '+' : '−'}${Math.abs(v) >= 100 ? Math.round(Math.abs(v)).toLocaleString('en') : Math.abs(v).toFixed(1)}%`);
const waitRows = () => h('ul', { cls: 'lv wait', 'aria-hidden': 'true' }, [...Array(6)].map(() => h('li', {}, h('i'), h('i'), h('i'))));

async function list(quiet = false) {
  const me = ++turnNo; title.textContent = TITLES[kind]; for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  if (!quiet) rows.replaceChildren(waitRows());
  try {
    const all = (await market.list(kind, kind === 'pools' ? 'h24_volume_usd_desc' : '')).filter((p) => isAddress(p.token)).slice(0, 6); if (me !== turnNo) return; if (!all.length) throw new Error('none');
    const before = shown; shown = new Map(all.map((p) => [p.token, p.price]));
    rows.replaceChildren(h('ul', { cls: quiet ? 'lv' : 'lv in' }, all.map((p, i) => {
      const old = before.get(p.token), moved = quiet && old && p.price && old !== p.price ? (p.price > old ? ' rose' : ' fell') : '';
      return h('li', { style: `--i:${i}` }, h('button', { type: 'button', cls: `lrow${moved}`, 'aria-label': `Check ${p.symbol}`, onclick: () => look(p.token) }, flower(p.token, { theme: 'night', px: 48 }), h('span', { cls: 'ln' }, h('b', {}, p.symbol), h('i', {}, `${usd(p.volume)} traded`)), h('span', { cls: 'lp' }, h('b', {}, price(p.price)), h('i', {}, `${age(p.created)} old`)), change(p.change)));
    })));
    $('#dnote').textContent = 'Live from GeckoTerminal';
  } catch { if (me !== turnNo || quiet) return; rows.replaceChildren(h('div', { cls: 'lmsg' }, h('p', {}, 'Live prices are not answering now.'), h('button', { cls: 'do', type: 'button', onclick: () => list() }, 'Try again'))); }
}
const back = () => h('button', { cls: 'lback', type: 'button', onclick: () => list() }, h('span', { 'aria-hidden': 'true' }, '‹'), 'All tokens');

async function look(a) {
  const me = ++turnNo, spin = flower(a, { theme: 'night', px: 110 }); turn(spin, 1, 90); title.textContent = 'Token check'; for (const b of tabs) b.setAttribute('aria-pressed', 'false');
  rows.replaceChildren(back(), h('div', { cls: 'lmsg' }, spin, h('p', {}, 'Checking the token')));
  if ($('#desk').getBoundingClientRect().top < 0 || $('#desk').getBoundingClientRect().top > innerHeight * .6) $('#desk').scrollIntoView({ block: 'start' });
  try {
    const t = await market.token(a); if (me !== turnNo) return;
    if (!t) return rows.replaceChildren(back(), h('div', { cls: 'lmsg' }, h('p', {}, 'GeckoTerminal has no token at this address on Elysium. Check that you copied the token address, not a pool or a wallet.')));
    const c = market.checks(t), n = c.filter((x) => x.state === 'warn').length;
    rows.replaceChildren(back(), h('div', { cls: 'lone' }, flower(a, { theme: 'night', px: 84 }), h('div', {}, h('h3', {}, t.symbol), h('p', {}, `${price(t.price)}, ${short(a)}`)), h('strong', { cls: n ? 'warn' : 'ok' }, n ? `${n} ${n === 1 ? 'warning' : 'warnings'}` : 'No warnings')), h('div', { cls: 'lchk', tabindex: '0', role: 'region', 'aria-label': 'Check result' }, checkList(c)), h('button', { cls: 'do wide', type: 'button', onclick: () => tokenCard(t, c) }, 'Share this check'));
    $('#dnote').textContent = 'These are signals, not advice';
  } catch { if (me === turnNo) rows.replaceChildren(back(), h('div', { cls: 'lmsg' }, h('p', {}, 'Could not load market data. Wait a minute, then try again.'))); }
}
for (const b of tabs) b.onclick = () => { kind = b.dataset.kind; list(); };
$('#qf').onsubmit = (e) => { e.preventDefault(); const a = $('#qa').value.trim(), ok = isAddress(a); $('#qerr').hidden = ok; if (ok) { $('#qa').blur(); look(a); } };
list();
// New prices once a minute while the list is on screen.
setInterval(() => { if (!document.hidden && rows.querySelector('.lrow') && !rows.contains(document.activeElement) && $('#desk').getBoundingClientRect().bottom > 0) list(true); }, 62000);
