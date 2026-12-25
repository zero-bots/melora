// Live tokens on Elysium mainnet from the public GeckoTerminal API (by CoinGecko).
const API = 'https://api.geckoterminal.com/api/v2/networks/elysium', cache = new Map();
// The free API answers about 30 questions a minute. So equal questions share one answer, an answer is kept for a
// minute, and when the API is busy an older answer (up to 30 minutes) is better than none.
const store = (() => { try { return globalThis.sessionStorage; } catch { return undefined; } })(), KEY = 'melora.market', LONG = 18e5;
try { for (const [k, v] of JSON.parse(store?.getItem(KEY) ?? '[]')) if (Date.now() - v.t < LONG) cache.set(k, v); } catch { /* start empty */ }
const keep = () => { try { store?.setItem(KEY, JSON.stringify([...cache].filter(([, e]) => 't' in e).slice(-16))); } catch { /* full or blocked */ } };
async function ask(path) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  try {
    const r = await fetch(path, { headers: { accept: 'application/json' }, signal: c.signal });
    if (r.status === 404) return null; if (r.status === 429) throw new Error('busy'); if (!r.ok) throw new Error('down'); return await r.json();
  } finally { clearTimeout(t); }
}
const running = new Map();
async function get(path, base = API) {
  path = base + path; const hit = cache.get(path); if (hit && Date.now() - hit.t < 60000) return hit.v; if (running.has(path)) return running.get(path);
  const job = (async () => {
    try { const v = await ask(path); if (v) { cache.delete(path); cache.set(path, { t: Date.now(), v }); keep(); } return v; }
    catch (e) { if (hit && Date.now() - hit.t < LONG) return hit.v; await new Promise((r) => setTimeout(r, 2500)); const v = await ask(path); if (v) cache.set(path, { t: Date.now(), v }); return v; }
  })();
  running.set(path, job); try { return await job; } finally { running.delete(path); }
}
const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const picture = (u) => (/^https:\/\/[\w.-]+\//.test(u ?? '') && !/missing/.test(u) ? u : '');
export function pool(p, included = []) {
  const a = p.attributes, id = p.relationships?.base_token?.data?.id ?? '', t = included.find((x) => x.id === id)?.attributes, day = a.transactions?.h24 ?? {};
  return { pool: a.address ?? '', img: picture(t?.image_url), pair: a.name, symbol: t?.symbol ?? String(a.name).split(' / ')[0], name: t?.name ?? '', token: id.split('_')[1] ?? '', dex: p.relationships?.dex?.data?.id ?? '', created: a.pool_created_at, price: num(a.base_token_price_usd), liquidity: num(a.reserve_in_usd), fdv: num(a.fdv_usd), volume: num(a.volume_usd?.h24), change: num(a.price_change_percentage?.h24), buyers: num(day.buyers), sellers: num(day.sellers), buys: num(day.buys), sells: num(day.sells), locked: num(a.locked_liquidity_percentage) };
}
export async function list(kind, sort = '') { const r = await get(`/${kind}?page=1&include=base_token${sort ? `&sort=${sort}` : ''}`); const seen = new Set(); return (r?.data ?? []).map((p) => pool(p, r.included)).filter((p) => !seen.has(p.token) && seen.add(p.token)); }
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
