// What every door of the server shares: read the market, run the checks.
import { token, pools, isAddress, SAMPLES } from '../app/market.js';
import { checks, sell } from '../app/check.js';
import { grade, safeSale } from '../app/signs.js';

export { isAddress };
export async function check(address, read = token) {
  if (!isAddress(address)) return { status: 400, body: { error: 'Send a full token address: 0x and 40 letters and numbers.' } };
  if (SAMPLES.some((s) => s.token === address)) return { status: 404, body: { error: 'This is a made-up sample token.' } };
  let t; try { t = await read(address); } catch { return { status: 503, body: { error: 'GeckoTerminal does not answer right now.' } }; }
  if (!t) return { status: 404, body: { error: 'No token at this address on Elysium.' } };
  const signs = checks(t), g = grade(signs), pool = t.pools[0]?.liquidity ?? 0;
  return { status: 200, body: { address, symbol: t.symbol, name: t.name, price: t.price, liquidity: t.pools.reduce((n, p) => n + (p.liquidity ?? 0), 0), summary: { good: g.good, warnings: g.bad, unknown: g.unknown }, signs: signs.map(({ state, title, text }) => ({ state, title, text })), sale: pool ? { note: 'Estimate from the largest pool, two equal halves, no fee', of1000: Math.round(sell(1000, pool).get), under2percent: Math.floor(safeSale(pool)) } : null, source: 'GeckoTerminal', time: new Date().toISOString(), advice: false } };
}
export async function list(kind) { const ok = { trending: 'trending_pools', new: 'new_pools', top: 'pools' }[kind]; if (!ok) return { status: 400, body: { error: 'Use trending, new or top.' } }; try { return { status: 200, body: { kind, time: new Date().toISOString(), tokens: (await pools(ok)).map(({ token: address, symbol, price, change, liquidity, volume, created }) => ({ address, symbol, price, change, liquidity, volume, created })) } }; } catch { return { status: 503, body: { error: 'GeckoTerminal does not answer right now.' } }; } }
