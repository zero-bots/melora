// Findings from public trades and pools. Pure functions, tested in test/web.test.mjs.
export const safeSale = (pool, drop = 0.02) => (pool > 0 ? (pool / 2) * (1 / Math.sqrt(1 - drop) - 1) : 0);

// Same wallet buys, then somebody else buys, then the first wallet sells, all in one block.
// trades must be in the order they happened inside a block.
export function sandwiches(list) {
  const blocks = new Map(); for (const t of list) { if (!t.block || !t.from) continue; if (!blocks.has(t.block)) blocks.set(t.block, []); blocks.get(t.block).push(t); }
  const out = [];
  for (const [block, rows] of blocks) for (const who of new Set(rows.map((r) => r.from))) {
    const a = rows.findIndex((r) => r.from === who && r.kind === 'buy'); if (a < 0) continue;
    const z = rows.findLastIndex((r) => r.from === who && r.kind === 'sell'); if (z < a + 2) continue;
    const victims = rows.slice(a + 1, z).filter((r) => r.from !== who && r.kind === 'buy');
    if (victims.length) out.push({ block, bot: who, victims: victims.length, usd: victims.reduce((n, r) => n + (r.usd ?? 0), 0), tx: victims[0].tx });
  }
  return out;
}

export function wallets(list) {
  const m = new Map(); for (const t of list) { if (!t.from) continue; const w = m.get(t.from) ?? { who: t.from, buys: 0, sells: 0, n: 0 }; w[t.kind === 'buy' ? 'buys' : 'sells'] += t.usd ?? 0; w.n++; m.set(t.from, w); }
  return [...m.values()].sort((a, b) => b.buys + b.sells - a.buys - a.sells);
}

// A letter only together with what it counts. Unknown answers never help.
export function grade(signs) {
  const known = signs.filter((s) => s.state !== 'unknown'), good = known.filter((s) => s.state === 'ok').length, bad = known.length - good, part = known.length ? good / known.length : 0;
  const letter = known.length < 4 ? '?' : part >= 0.9 ? 'A' : part >= 0.75 ? 'B' : part >= 0.55 ? 'C' : part >= 0.35 ? 'D' : 'E';
  return { letter, good, bad, unknown: signs.length - known.length };
}

export const LIGHT = { maxAge: 2000, slow: 50, stop: 200 };
// The same rule as Guard.sol.
export function light({ mark, oracle, age }, l = LIGHT) {
  if (!(mark > 0) || !(oracle > 0) || age > l.maxAge) return { state: 'Stop', gap: mark > 0 && oracle > 0 ? Math.floor((Math.abs(mark - oracle) / oracle) * 1e4) : null, why: age > l.maxAge ? 'Data is too old' : 'A price is missing' };
  const gap = Math.floor((Math.abs(mark - oracle) / oracle) * 1e4);
  return gap >= l.stop ? { state: 'Stop', gap, why: 'The two prices are far apart' } : gap >= l.slow ? { state: 'Slow', gap, why: 'The two prices drift apart' } : { state: 'Go', gap, why: 'Fresh data, prices agree' };
}

// Average cost, then profit against what a sale would really bring.
export function journal(rows, exits) {
  const m = new Map();
  for (const r of rows) { const t = m.get(r.token) ?? { token: r.token, name: r.name, amount: 0, cost: 0, done: 0 };
    if (r.kind === 'buy') { t.amount += r.amount; t.cost += r.usd + (r.fee ?? 0); } else { const part = t.amount ? Math.min(1, r.amount / t.amount) : 0; t.done += r.usd - (r.fee ?? 0) - t.cost * part; t.cost *= 1 - part; t.amount = Math.max(0, t.amount - r.amount); }
    m.set(r.token, t); }
  return [...m.values()].map((t) => { const e = exits?.[t.token]; const worth = e ? e(t.amount) : null; return { ...t, worth, open: worth === null ? null : worth - t.cost }; });
}

export const PLAIN = [
  [/liquidity/i, 'Think of a small shop. If the till holds $50, you cannot sell it something for $500.'],
  [/could move the price/i, 'Selling pushes the price down while you sell. The last piece brings less than the first.'],
  [/old$|hour/i, 'A new restaurant may be great. It just has no reviews yet.'],
  [/Top 10/i, 'If ten people own most seats, one of them leaving empties the room.'],
  [/bought in 24/i, 'A busy market is easier to leave than an empty one.'],
  [/symbol|Copies/i, 'Two people can share a name. The address is the passport number.'],
  [/website|Holder split/i, 'No answer is not a bad answer. It means you have to look yourself.'],
  [/honeypot/i, 'The door lets you in and does not open from inside.'],
  [/pool/i, 'Without a pool there is no till at all.'],
];
export const plain = (title) => PLAIN.find(([q]) => q.test(title))?.[1] ?? '';

// Limits of one Elysium transaction, from the EL1Read docs of 24 December 2026.
export const READS = { 'Mark price': [32, 32], 'Oracle price': [32, 32], 'Best bid and ask': [32, 64], 'Spot balance': [64, 96], 'Margin summary': [64, 128], Position: [64, 160] };
export function plan(reads) { let n = 0, gas = 0; for (const [k, c] of Object.entries(reads)) { n += c; gas += c * (1000 + 33 * (READS[k][0] + Math.max(32, READS[k][1]))); } return { n, gas, fits: n <= 32, parts: Math.ceil(n / 32) }; }
