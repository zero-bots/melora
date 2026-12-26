// Pure functions: market data in, plain sentences out.
const usd = (v) => `$${Math.round(v).toLocaleString('en')}`;

// A pool with two equal halves and no fee. sale and pool are in dollars.
export function sell(sale, pool) {
  const half = pool / 2;
  if (!(half > 0)) return { get: 0, lost: 1, move: 1 };
  return { get: (half * sale) / (half + sale), lost: sale / (half + sale), move: 1 - (half / (half + sale)) ** 2 };
}

export function checks(t, now = Date.now()) {
  const out = [];
  // gauge: [value, limit, 'more' or 'less' is better, start of the scale, end of the scale]
  const add = (state, title, text, gauge) => out.push({ state, title, text, gauge });
  const main = t.pools[0];
  const born = t.pools.map((p) => Date.parse(p.created)).filter(Boolean).sort((a, b) => a - b)[0];
  const hours = born ? (now - born) / 36e5 : null;
  const pool = t.pools.reduce((n, p) => n + (p.liquidity ?? 0), 0);
  const share = t.fdv && pool ? (pool / t.fdv) * 100 : null;
  const own = share !== null && share > 60;

  if (!main) add('warn', 'No trading pool found', 'There is nowhere to sell it on Elysium yet.');
  else if (own) add('warn', `${usd(pool)} of liquidity, mostly the token itself`, 'Early launch pools count their own unsold tokens. Little real money may be inside.');
  else if (pool >= 25000) add('ok', `${usd(pool)} of liquidity`, 'Small and medium sales can go through.', [pool, 25000, 'more', 1000, 1e6]);
  else add('warn', `Only ${usd(pool)} of liquidity`, 'Selling even a small amount could move the price a lot.', [pool, 25000, 'more', 1000, 1e6]);

  if (share !== null && !own) add(share >= 5 ? 'ok' : 'warn', `Liquidity is ${share < 1 ? 'under 1' : Math.round(share)}% of the token’s total value`, share >= 5 ? 'The price is backed by a fair amount of liquidity.' : 'Most holders could not sell at the price shown.', [share, 5, 'more', 0.1, 60]);
  if (main?.liquidity && !own) { const m = sell(1000, main.liquidity).move * 100; add(m <= 5 ? 'ok' : 'warn', `Selling $1,000 could move the price ${m < 1 ? 'less than 1' : `about ${Math.round(m)}`}%`, 'An estimate from the largest pool.', [m, 5, 'less', 0.05, 90]); }
  if (hours !== null) add(hours >= 168 ? 'ok' : 'warn', hours < 1 ? 'Less than an hour old' : hours < 48 ? `${Math.round(hours)} ${Math.round(hours) === 1 ? 'hour' : 'hours'} old` : `${Math.round(hours / 24)} days old`, hours >= 168 ? 'It has traded for more than a week.' : 'New tokens are where early wallets sell to late buyers.', [hours, 168, 'more', 0.5, 2200]);
  if (t.top10 !== null) add(t.top10 <= 40 ? 'ok' : 'warn', `Top 10 wallets hold ${Math.round(t.top10)}%`, 'This count can include pools and lockers.', [t.top10, 40, 'less', 5, 100]);
  else add('unknown', 'Holder split not available', 'GeckoTerminal gave no holder data for this token.');
  if (main && main.buyers !== null) add(main.buyers >= 50 ? 'ok' : 'warn', `${main.buyers.toLocaleString('en')} ${main.buyers === 1 ? 'wallet' : 'wallets'} bought in 24 hours`, 'Counted in the largest pool. Wallets are not people: one person can use many.', [main.buyers, 50, 'more', 1, 5000]);
  if (t.same?.count) add('warn', `${t.same.count}${t.same.more ? ' or more' : ''} other ${t.same.count === 1 && !t.same.more ? 'token uses' : 'tokens use'} the symbol ${t.symbol}`, 'Compare the full address with the project’s own page.');
  else if (t.same) add(t.same.more ? 'unknown' : 'ok', t.same.more ? 'Copies not fully checked' : 'No other token found with this symbol', t.same.more ? 'Search results are full, so there may be others.' : 'Searched on GeckoTerminal.');
  else add('unknown', 'Copies not checked', 'The search did not answer. Compare the full address with the project’s own page.');
  if (t.honeypot === 'yes' || t.honeypot === true) add('warn', 'Flagged as a honeypot', 'Buyers may not be able to sell.');
  add(t.links.length ? 'ok' : 'unknown', t.links.length ? 'Has a public website or X account' : 'No website listed', t.links.length ? 'We do not check who runs it.' : 'The project has not added links on CoinGecko.');
  return out;
}

export function compare(a, b) {
  const x = a.trim().toLowerCase(), y = b.trim().toLowerCase();
  let differ = 0; for (let i = 2; i < 42; i++) if (x[i] !== y[i]) differ++;
  return { same: x === y, differ };
}
export const money = (v) => (v == null ? 'Not known' : v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `$${Math.round(v / 1e3)}K` : `$${v.toLocaleString('en', { maximumFractionDigits: 2 })}`);
export const price = (v) => (v == null ? 'Not known' : v >= 1 ? `$${v.toLocaleString('en', { maximumFractionDigits: 2 })}` : `$${v.toLocaleString('en', { maximumSignificantDigits: 3, maximumFractionDigits: 18 })}`);
export const age = (iso) => { const m = (Date.now() - Date.parse(iso)) / 6e4; return !Number.isFinite(m) ? '' : m < 60 ? `${Math.max(1, Math.round(m))} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} days`; };
