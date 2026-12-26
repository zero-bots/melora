// Reads the Elysium market. Asks the Melora feed first, then GeckoTerminal.
const FEED = 'https://api.melora.markets/v1/elysium/';
const GECKO = 'https://api.geckoterminal.com/api/v2';
const CHAIN = `${GECKO}/networks/elysium`;
const FRESH = 60_000;
const cache = new Map();
let feedRestsUntil = 0;

const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
export const isAddress = (v) => /^0x[0-9a-fA-F]{40}$/.test(String(v).trim());
const safeImage = (u) => (/^https:\/\/[\w.-]+\//.test(u ?? '') && !/missing/.test(u) ? u : '');

async function ask(url, wait = 9000) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), wait);
  try {
    const r = await fetch(url, { headers: { accept: 'application/json' }, signal: stop.signal });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(r.status === 429 ? 'busy' : 'down');
    return await r.json();
  } finally { clearTimeout(timer); }
}

// feedPath is the same question on our own feed; url is the public source behind it.
async function read(url, feedPath) {
  const old = cache.get(url);
  if (old && Date.now() - old.at < FRESH) return old.value;
  let value;
  // The feed keeps the market lists ready. Single tokens are quicker at the source, so the feed is only the second try.
  if (feedPath.startsWith('raw/')) {
    try { value = await ask(url); } catch (e) { value = await ask(FEED + feedPath, 4000).catch(() => null); if (!value) { if (old) return old.value; throw e; } }
    if (value) cache.set(url, { at: Date.now(), value });
    return value;
  }
  if (Date.now() > feedRestsUntil) {
    try { value = await ask(FEED + feedPath, 5000); } catch { feedRestsUntil = Date.now() + 300_000; }
  }
  if (value === undefined) {
    try { value = await ask(url); } catch (e) { if (old) return old.value; throw e; }
  }
  if (value) cache.set(url, { at: Date.now(), value });
  return value;
}

function poolFrom(row, included = []) {
  const a = row.attributes;
  const id = row.relationships?.base_token?.data?.id ?? '';
  const base = included.find((x) => x.id === id)?.attributes;
  const day = a.transactions?.h24 ?? {};
  return {
    pool: a.address ?? '', token: id.split('_')[1] ?? '', img: safeImage(base?.image_url),
    symbol: base?.symbol ?? String(a.name).split(' / ')[0], name: base?.name ?? '', created: a.pool_created_at,
    price: num(a.base_token_price_usd), liquidity: num(a.reserve_in_usd), fdv: num(a.fdv_usd),
    volume: num(a.volume_usd?.h24), change: num(a.price_change_percentage?.h24),
    buyers: num(day.buyers), buys: num(day.buys), sells: num(day.sells),
  };
}

// Made-up rows for the practice mode. They are shown only when someone asks for a sample, and always labelled.
const S = (symbol, name, seed, price, change, liquidity, volume, buyers, hours, fdv) => ({
  sample: true, symbol, name, token: '0x' + seed.repeat(40).slice(0, 40), pool: '', img: '', price, change, liquidity, volume, buyers,
  buys: Math.round(buyers * 1.7), sells: Math.round(buyers * 1.2), created: new Date(Date.now() - hours * 36e5).toISOString(), fdv,
});
export const SAMPLES = [
  S('MARLIN', 'Marlin', '7a3e', 0.0421, 18.4, 412000, 986000, 1840, 610, 4210000),
  S('PEBBLE', 'Pebble', 'c19b4', 0.00087, -6.2, 96400, 241000, 733, 214, 870000),
  S('ORRERY', 'Orrery', '4fd02', 1.36, 4.1, 1280000, 772000, 1205, 940, 13600000),
  S('HALCYON', 'Halcyon', 'e8216b', 0.0193, 61.7, 38200, 187000, 402, 9, 1930000),
  S('TANSY', 'Tansy', '09ac7', 0.000041, -38.5, 7900, 64000, 121, 3, 410000),
  S('QUARRY', 'Quarry', 'b5d3f1', 0.274, 1.2, 655000, 318000, 588, 1480, 5480000),
  S('LUMEN', 'Lumen Bay', '62e9', 0.0068, 12.9, 143000, 205000, 467, 330, 680000),
  S('CINDER', 'Cinder', 'd70a4c', 0.0119, -12.3, 21700, 58000, 96, 41, 1190000),
];

export async function pools(kind) {
  const sort = kind === 'pools' ? '&sort=h24_volume_usd_desc' : '';
  const j = await read(`${CHAIN}/${kind}?page=1&include=base_token${sort}`, kind);
  const seen = new Map();
  for (const row of j?.data ?? []) { const p = poolFrom(row, j.included); if (p.token && !seen.has(p.token)) seen.set(p.token, p); }
  return [...seen.values()];
}

// The newest trades of one pool, newest first.
export async function trades(pool) {
  const j = await read(`${CHAIN}/pools/${pool}/trades`, `trades/${pool}`);
  return (j?.data ?? []).map((r) => { const a = r.attributes; return { id: r.id, kind: a.kind, usd: num(a.volume_in_usd), block: num(a.block_number), tx: a.tx_hash, from: String(a.tx_from_address ?? '').toLowerCase(), at: Date.parse(a.block_timestamp), price: num(a.kind === 'buy' ? a.price_to_in_usd : a.price_from_in_usd) }; });
}

// Price history of one pool: oldest first, [time in ms, price, dollars traded].
export async function history(pool, step = 'hour') {
  const path = `/pools/${pool}/ohlcv/${step}?limit=${step === 'day' ? 180 : 168}&currency=usd`;
  const j = await read(CHAIN + path, `raw${path}`);
  return (j?.data?.attributes?.ohlcv_list ?? []).map((r) => [r[0] * 1000, r[4], r[5]]).sort((a, b) => a[0] - b[0]);
}

const HL = 'https://api.hyperliquid.xyz/info';
const ask2 = (body) => fetch(HL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => { if (!r.ok) throw new Error('down'); return r.json(); });

// HYPE on Hyperliquid right now, straight from its public API.
export async function hype() {
  const [[meta, ctx], book] = await Promise.all([ask2({ type: 'metaAndAssetCtxs' }), ask2({ type: 'l2Book', coin: 'HYPE' })]);
  const c = ctx[meta.universe.findIndex((u) => u.name === 'HYPE')];
  const mid = (Number(book.levels[0][0].px) + Number(book.levels[1][0].px)) / 2;
  const depth = (side, bps) => book.levels[side].filter((l) => Math.abs(l.px / mid - 1) <= bps / 1e4).reduce((n, l) => n + l.px * l.sz, 0);
  return { mark: Number(c.markPx), oracle: Number(c.oraclePx), funding: Number(c.funding), mid, age: Math.max(0, Date.now() - book.time), bids: book.levels[0].map((l) => [Number(l.px), Number(l.sz)]), asks: book.levels[1].map((l) => [Number(l.px), Number(l.sz)]), depth: Math.min(depth(0, 20), depth(1, 20)) };
}
export async function geckoHype() {
  const j = await ask('https://api.coingecko.com/api/v3/simple/price?ids=hyperliquid&vs_currencies=usd');
  return num(j?.hyperliquid?.usd);
}
// Extra facts must not hold up the page. After the wait they count as not known.
const within = (promise, ms) => Promise.race([promise, new Promise((ok) => { setTimeout(() => ok(null), ms); })]).catch(() => null);
// GeckoTerminal counts questions per minute. One more try later often gets through.
const again = (question) => question().catch(() => new Promise((ok) => { setTimeout(ok, 3000); }).then(question));
async function copiesOf(symbol, address) {
  const path = `/search/pools?query=${encodeURIComponent(symbol)}&network=elysium&include=base_token&page=1`;
  const j = await read(GECKO + path, `raw${path}`);
  const rows = (j?.data ?? []).map((r) => poolFrom(r, j.included));
  const same = rows.filter((r) => r.token && r.symbol.toLowerCase() === symbol.toLowerCase() && r.token.toLowerCase() !== address.toLowerCase());
  return { count: new Set(same.map((r) => r.token)).size, more: rows.length >= 20 };
}

export async function token(address) {
  const sample = SAMPLES.find((s) => s.token === address);
  if (sample) return { ...sample, address, pools: [sample], split: { top_10: sample.liquidity > 1e5 ? '31' : '64', '11_20': '9', '21_40': '7', rest: sample.liquidity > 1e5 ? '53' : '20' }, holders: 900, top10: sample.liquidity > 1e5 ? 31 : 64, honeypot: null, same: { count: sample.symbol === 'TANSY' ? 3 : 0, more: false }, links: sample.liquidity > 5e4 ? ['https://melora.markets'] : [] };
  const get = (p) => read(CHAIN + p, `raw${p}`);
  const first = again(() => get(`/tokens/${address}`));
  const [t, p, info, same] = await Promise.all([first, again(() => get(`/tokens/${address}/pools?page=1&include=base_token`)), within(get(`/tokens/${address}/info`), 3500),
    within(first.then((r) => (r?.data ? copiesOf(r.data.attributes.symbol, address) : null)), 3500)]);
  if (!t?.data) return null;
  const a = t.data.attributes; const i = info?.data?.attributes ?? {};
  return {
    address, img: safeImage(a.image_url), name: a.name, symbol: a.symbol, price: num(a.price_usd), fdv: num(a.fdv_usd), volume: num(a.volume_usd?.h24),
    pools: (p?.data ?? []).map((r) => poolFrom(r, p.included)).sort((x, y) => (y.liquidity ?? 0) - (x.liquidity ?? 0)),
    split: i.holders?.distribution_percentage ?? null, unlisted: !info, holders: num(i.holders?.count), top10: num(i.holders?.distribution_percentage?.top_10), honeypot: i.is_honeypot,
    same,
    links: [...(i.websites ?? []), i.twitter_handle && `https://x.com/${i.twitter_handle}`].filter((u) => /^https:\/\//.test(u ?? '')),
  };
}
