// Live tokens on Elysium mainnet from the public GeckoTerminal API (by CoinGecko).
const API = 'https://api.geckoterminal.com/api/v2/networks/elysium', cache = new Map();
// The free API answers about 30 questions a minute. So equal questions share one answer, an answer is kept for a
// minute, and when the API is busy an older answer (up to 30 minutes) is better than none.
const store = (() => { try { return globalThis.localStorage; } catch { return undefined; } })(), KEY = 'melora.market', LONG = 864e5;
try { for (const [k, v] of JSON.parse(store?.getItem(KEY) ?? '[]')) if (Date.now() - v.t < LONG) cache.set(k, v); } catch { /* start empty */ }
const keep = () => { try { store?.setItem(KEY, JSON.stringify([...cache].filter(([, e]) => 't' in e).slice(-14))); } catch { /* full or blocked */ } };
// Our own copy of the market, which has no such limit. When it cannot be reached, the public API is asked directly.
export const FEED = 'https://api.melora.markets/v1/elysium/'; let away = 0; export const feedUp = () => Date.now() > away;
async function ask(path, ms = 9000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(path, { headers: { accept: 'application/json' }, signal: c.signal });
    if (r.status === 404) return null; if (r.status === 429) throw new Error('busy'); if (!r.ok) throw new Error('down'); return await r.json();
  } finally { clearTimeout(t); }
}
const viaFeed = async (path) => { if (!feedUp()) throw new Error('away'); try { return await ask(FEED + path, 5000); } catch (e) { away = Date.now() + 3e5; throw e; } };
const running = new Map();
async function get(path, base = API, feed = `raw${path}`) {
  path = base + path; const hit = cache.get(path); if (hit && Date.now() - hit.t < 60000) return hit.v; if (running.has(path)) return running.get(path);
  const put = (v) => { if (v) { cache.delete(path); cache.set(path, { t: Date.now(), v }); keep(); } return v; };
  const job = (async () => {
    try { return put(await viaFeed(feed)); } catch { /* ask directly */ }
    try { return put(await ask(path)); }
    catch { if (hit && Date.now() - hit.t < LONG) return hit.v; await new Promise((r) => setTimeout(r, 2500)); return put(await ask(path)); }
  })();
  running.set(path, job); try { return await job; } finally { running.delete(path); }
}
const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const picture = (u) => (/^https:\/\/[\w.-]+\//.test(u ?? '') && !/missing/.test(u) ? u : '');
export function pool(p, included = []) {
  const a = p.attributes, id = p.relationships?.base_token?.data?.id ?? '', t = included.find((x) => x.id === id)?.attributes, day = a.transactions?.h24 ?? {};
  return { pool: a.address ?? '', img: picture(t?.image_url), pair: a.name, symbol: t?.symbol ?? String(a.name).split(' / ')[0], name: t?.name ?? '', token: id.split('_')[1] ?? '', dex: p.relationships?.dex?.data?.id ?? '', created: a.pool_created_at, price: num(a.base_token_price_usd), liquidity: num(a.reserve_in_usd), fdv: num(a.fdv_usd), volume: num(a.volume_usd?.h24), change: num(a.price_change_percentage?.h24), buyers: num(day.buyers), sellers: num(day.sellers), buys: num(day.buys), sells: num(day.sells), locked: num(a.locked_liquidity_percentage) };
}
// The lists. Our copy gives a whole list at once, the public API gives it in pages of twenty.
const lists = new Map(), listPath = (kind, page) => `/${kind}?page=${page}&include=base_token${kind === 'pools' ? '&sort=h24_volume_usd_desc' : ''}`;
const rowsOf = (r) => (r?.data ?? []).map((p) => pool(p, r.included));
/** All rows known so far, one for each token, with the newest prices of the first page. */
export async function list(kind) {
  const l = lists.get(kind) ?? { rows: new Map(), page: 1, end: false }, page = () => get(listPath(kind, 1));
  if (l.whole && Date.now() - l.at < 60000) return [...l.rows.values()];
  try { const r = await viaFeed(kind); if (!r?.data?.length) throw new Error('empty'); l.rows = new Map(); for (const p of rowsOf(r)) if (p.token && !l.rows.has(p.token)) l.rows.set(p.token, p); Object.assign(l, { whole: true, end: true, at: Date.now() }); }
  catch { l.whole = false; const first = rowsOf(await page()), next = new Map(); for (const p of first) if (p.token && !next.has(p.token)) next.set(p.token, p); for (const [k, v] of l.rows) if (!next.has(k)) next.set(k, v); l.rows = next; l.at = cache.get(API + listPath(kind, 1))?.t ?? Date.now(); if (first.length < 20) l.end = true; }
  lists.set(kind, l); await logos(l.rows); return [...l.rows.values()];
}
/** The next page of a list. `hasMore` says when there is none. */
export async function more(kind) {
  const l = lists.get(kind); if (!l || l.end) return [...(l?.rows.values() ?? [])]; const got = rowsOf(await get(listPath(kind, l.page + 1))); l.page++; if (got.length < 20 || l.page >= 10) l.end = true;
  for (const p of got) if (p.token && !l.rows.has(p.token)) l.rows.set(p.token, p); await logos(l.rows); return [...l.rows.values()];
}
export const hasMore = (kind) => !(lists.get(kind)?.end ?? true), asOf = (kind) => lists.get(kind)?.at ?? 0;
// Logos that GeckoTerminal does not have. DexScreener knows some more of them.
const art = new Map();
async function logos(rows) {
  const none = [...rows.values()].filter((p) => !p.img), need = none.filter((p) => !art.has(p.token)).slice(0, 60);
  await Promise.all([0, 30].map(async (i) => { const part = need.slice(i, i + 30); if (!part.length) return; try { const r = await ask(`https://api.dexscreener.com/tokens/v1/elysium/${part.map((p) => p.token).join(',')}`, 4000); for (const p of part) art.set(p.token, picture((Array.isArray(r) ? r : []).find((x) => x.baseToken?.address?.toLowerCase() === p.token.toLowerCase() && x.info?.imageUrl)?.info.imageUrl)); } catch { /* the flower stays */ } }));
  for (const p of none) p.img = art.get(p.token) ?? '';
}
/** The newest trades of a pool, from our copy or from the public API. */
export const trades = (p) => feedUp() ? `${FEED}trades/${p}` : `${API}/pools/${p}/trades`;
export async function token(address) {
  const [t, p, i] = await Promise.all([get(`/tokens/${address}`), get(`/tokens/${address}/pools?page=1&include=base_token`), get(`/tokens/${address}/info`).catch(() => null)]);
  if (!t?.data) return null; const same = await sameSymbol(t.data.attributes.symbol, address).catch(() => null);
  const pools = (p?.data ?? []).map((x) => pool(x, p.included)).sort((a, b) => (b.liquidity ?? 0) - (a.liquidity ?? 0)), a = t.data.attributes, n = i?.data?.attributes ?? {};
  return { address, img: picture(a.image_url), name: a.name, symbol: a.symbol, price: num(a.price_usd), fdv: num(a.fdv_usd), volume: num(a.volume_usd?.h24), pools, holders: num(n.holders?.count), top10: num(n.holders?.distribution_percentage?.top_10), honeypot: n.is_honeypot, same, links: [...(n.websites ?? []), n.twitter_handle && `https://x.com/${n.twitter_handle}`].filter((u) => /^https:\/\//.test(u ?? '')) };
}
// How many different tokens on Elysium use exactly this symbol, from the first page of search results.
export async function sameSymbol(symbol, except = '') {
  const r = await get(`/search/pools?query=${encodeURIComponent(symbol)}&network=elysium&include=base_token&page=1`, API.replace('/networks/elysium', '')), rows = (r?.data ?? []).map((p) => pool(p, r.included));
  const ids = new Set(rows.filter((p) => p.symbol.toLowerCase() === symbol.toLowerCase() && p.token && p.token.toLowerCase() !== except.toLowerCase()).map((p) => p.token)); return { count: ids.size, more: rows.length >= 20 };
}
// Price move from selling `usd` into a simple pool with `liquidity` on both sides together. An estimate only.
export const impact = (sell, liquidity) => { const side = liquidity / 2; return side > 0 ? (1 - (side / (side + sell)) ** 2) * 100 : 100; };
export const middle = (list) => { const a = list.filter((v) => v > 0).sort((x, y) => x - y); return a.length ? a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2 : null; };
const usd = (v) => `$${Math.round(v).toLocaleString('en')}`;
// Each check is ok, warn or unknown. Unknown is shown as unknown, never as good news.
export function checks(t, now = Date.now()) {
  const m = t.pools[0], first = t.pools.map((p) => Date.parse(p.created)).filter(Boolean).sort((a, b) => a - b)[0], hours = first ? (now - first) / 36e5 : null, liq = t.pools.reduce((s, p) => s + (p.liquidity ?? 0), 0), out = [];
  const add = (state, title, text) => out.push({ state, title, text });
  const share = t.fdv && liq ? (liq / t.fdv) * 100 : null, own = share !== null && share > 60;
  if (!m) add('warn', 'No trading pool found', 'There is nowhere to sell it on Elysium yet.');
  else if (own) add('warn', `${usd(liq)} of liquidity, mostly the token itself`, 'Early launch pools count their own unsold tokens. Little real money may be inside.');
  else add(liq >= 25000 ? 'ok' : 'warn', liq >= 25000 ? `${usd(liq)} of liquidity` : `Only ${usd(liq)} of liquidity`, liq >= 25000 ? 'Small and medium sales can go through.' : 'Selling even a small amount could move the price a lot.');
  if (share !== null && !own) add(share >= 5 ? 'ok' : 'warn', `Liquidity is ${share < 1 ? 'under 1' : Math.round(share)}% of the token’s total value`, share >= 5 ? 'The price is backed by a fair amount of liquidity.' : 'Most holders could not sell at the price shown.');
  if (m?.liquidity && !own) { const d = impact(1000, m.liquidity); add(d <= 5 ? 'ok' : 'warn', `Selling $1,000 could move the price ${d < 1 ? 'less than 1' : `about ${Math.round(d)}`}%`, 'An estimate from the largest pool.'); }
  if (hours !== null) add(hours >= 168 ? 'ok' : 'warn', hours < 1 ? 'Less than an hour old' : hours < 48 ? `${Math.round(hours)} ${Math.round(hours) === 1 ? 'hour' : 'hours'} old` : `${Math.round(hours / 24)} days old`, hours >= 168 ? 'It has traded for more than a week.' : 'New tokens are where early wallets sell to late buyers.');
  if (t.top10 !== null) add(t.top10 <= 40 ? 'ok' : 'warn', `Top 10 wallets hold ${Math.round(t.top10)}%`, 'This count can include pools and lockers.'); else add('unknown', 'Holder split not available', 'CoinGecko has no holder data for this token yet.');
  if (m?.buyers !== null && m) add(m.buyers >= 50 ? 'ok' : 'warn', `${m.buyers.toLocaleString('en')} ${m.buyers === 1 ? 'wallet' : 'wallets'} bought in 24 hours`, 'Counted in the largest pool. Wallets are not people: one person can use many.');
  if (t.same?.count) add('warn', `${t.same.count}${t.same.more ? ' or more' : ''} other ${t.same.count === 1 && !t.same.more ? 'token uses' : 'tokens use'} the symbol ${t.symbol}`, 'Compare the full address with the project’s own page.');
  else if (t.same) add(t.same.more ? 'unknown' : 'ok', t.same.more ? 'Copies not fully checked' : 'No other token found with this symbol', t.same.more ? 'Search results are full, so there may be others. Compare the full address with the project’s own page.' : 'Searched on GeckoTerminal.');
  if (t.honeypot === 'yes' || t.honeypot === true) add('warn', 'Flagged as a honeypot', 'Buyers may not be able to sell.');
  add(t.links.length ? 'ok' : 'unknown', t.links.length ? 'Has a public website or X account' : 'No website listed', t.links.length ? 'We do not check who runs it.' : 'The project has not added links on CoinGecko.');
  return out;
}
