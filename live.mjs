// The live desk on the first screen: a list of tokens, and the check of one token in the same place.
import { $, h, flower, usd, price, age, short, checkList, tokenCard } from './js/ui.mjs';
import { isAddress } from './js/address.mjs';
import * as market from './js/market.mjs';
import { turn } from './motion.mjs';
import { logo, rings } from './logo.mjs';
import { pulse, since } from './pulse.mjs';

rings();

const rows = $('#rows'), title = $('#dt'), tabs = [...document.querySelectorAll('.seg3 button')], TITLES = { trending_pools: 'Trending now', new_pools: 'Just listed', pools: 'Most traded' };
let busy = false, kind = 'trending_pools', turnNo = 0, shown = new Map(), now = [];
const change = (v) => h('b', { cls: `pc ${v === null ? '' : v >= 0 ? 'up' : 'down'}` }, v === null ? 'No trades' : `${v >= 0 ? '+' : '−'}${Math.abs(v) >= 100 ? Math.round(Math.abs(v)).toLocaleString('en') : Math.abs(v).toFixed(1)}%`);
const waitRows = () => h('ul', { cls: 'lv wait', 'aria-hidden': 'true' }, [...Array(6)].map(() => h('li', {}, h('i'), h('i'), h('i'))));

async function list(quiet = false, next = false) {
  const me = ++turnNo; title.textContent = TITLES[kind]; for (const b of tabs) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  if (!quiet) rows.replaceChildren(waitRows());
  try {
    const all = (await (next ? market.more(kind) : market.list(kind))).filter((p) => isAddress(p.token)).slice(0, 60); if (me !== turnNo) return; if (!all.length) throw new Error('none');
    const before = shown; shown = new Map(all.map((p) => [p.token, p.price])); now = all; if (kind === 'trending_pools') strip(all.slice(0, 16));
    const y = rows.querySelector('.lv')?.scrollTop ?? 0; rows.replaceChildren(h('ul', { tabindex: '0', 'aria-label': TITLES[kind], cls: quiet ? 'lv' : 'lv in' }, all.map((p, i) => {
      const old = before.get(p.token), moved = quiet && old && p.price && old !== p.price ? (p.price > old ? ' hitb' : ' hits') : '';
      return h('li', { style: `--i:${Math.min(i, 9)}` }, h('button', { type: 'button', cls: `lrow${moved}`, 'data-pool': p.pool, 'aria-label': `Check ${p.symbol}`, onclick: () => look(p.token) }, logo(p.token, p.img, 48), h('span', { cls: 'ln' }, h('b', {}, p.symbol), h('i', {}, `${usd(p.volume)} traded`)), h('span', { cls: 'lp' }, h('b', {}, price(p.price)), h('i', {}, `${age(p.created)} old`)), change(p.change)));
    }))); const ul = rows.querySelector('.lv'); if (quiet) ul.scrollTop = y; ul.onscroll = () => { if (!busy && market.hasMore(kind) && ul.scrollTop + ul.clientHeight > ul.scrollHeight - 240) { busy = true; list(true, true).finally(() => { busy = false; }); } };
    if (!quiet || !$('#dnote b')) $('#dnote').textContent = Date.now() - market.asOf(kind) > 24e4 ? `Prices from ${new Date(market.asOf(kind)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Live from GeckoTerminal';
  } catch { if (me !== turnNo || quiet) return; rows.replaceChildren(waitRows()); $('#dnote').textContent = 'Prices are on their way'; setTimeout(() => { if (me === turnNo) list(); }, 9000); }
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
    rows.replaceChildren(back(), h('div', { cls: 'lone' }, logo(a, t.img, 84), h('div', {}, h('h3', {}, t.symbol), h('p', {}, `${price(t.price)}, ${short(a)}`)), h('strong', { cls: n ? 'warn' : 'ok' }, n ? `${n} ${n === 1 ? 'warning' : 'warnings'}` : 'No warnings')), h('div', { cls: 'lchk', tabindex: '0', role: 'region', 'aria-label': 'Check result' }, checkList(c)), h('button', { cls: 'do wide', type: 'button', onclick: () => tokenCard(t, c) }, 'Share this check'));
    $('#dnote').textContent = 'These are signals, not advice';
  } catch { if (me === turnNo) rows.replaceChildren(back(), h('div', { cls: 'lmsg' }, h('p', {}, 'Could not load market data. Wait a minute, then try again.'))); }
}
// The running strip: the same live tokens, twice in a row so that it never ends. It rests under the pointer.
function strip(all) {
  const part = () => h('div', {}, all.map((p) => h('button', { type: 'button', tabindex: '-1', onclick: () => look(p.token) }, logo(p.token, p.img, 26), h('b', {}, p.symbol), h('span', {}, price(p.price)), change(p.change)))), box = $('#strip');
  if (!box.firstChild) return box.replaceChildren(h('div', { cls: 'run' }, part(), part(), part(), part())); [...box.firstChild.children].forEach((x) => x.replaceWith(part()));
}
// A real trade lights up its row: green for a buy, red for a sale. The last one is written under the list.
const flash = (el, cls) => { el.classList.remove('hitb', 'hits', 'hitn'); void el.offsetWidth; el.classList.add(cls); };
pulse(market.trades, () => { const r = rows.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight ? [] : [...rows.querySelectorAll('[data-pool]')].filter((x) => { const b = x.getBoundingClientRect(); return x.dataset.pool && b.bottom > r.top && b.top < r.bottom; }).map((x) => x.dataset.pool); }, (t) => {
  const row = rows.querySelector(`[data-pool="${t.pool}"]`), p = now.find((x) => x.pool === t.pool); if (!row || !p) return; flash(row, t.buy ? 'hitb' : 'hits');
  $('#dnote').replaceChildren(h('b', { cls: t.buy ? 'up' : 'down' }, `${t.buy ? 'Bought' : 'Sold'} ${usd(t.usd)}`), ` of ${p.symbol}, ${since(t.at)}`); flash($('#dnote'), 'hitn');
});
for (const b of tabs) b.onclick = () => { kind = b.dataset.kind; list(); };
$('#qf').onsubmit = (e) => { e.preventDefault(); const a = $('#qa').value.trim(), ok = isAddress(a); $('#qerr').hidden = ok; if (ok) { $('#qa').blur(); look(a); } };
list();
// New prices once a minute while the list is on screen.
setInterval(() => { if (!document.hidden && rows.querySelector('.lrow') && !rows.contains(document.activeElement) && $('#desk').getBoundingClientRect().bottom > 0) list(true); }, 62000);
