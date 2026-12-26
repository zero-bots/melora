// Two small market models. Both use a pool with two equal halves (x times y stays constant) and no fee.
export function swap(pool, dollarsIn) {
  const out = (pool.tokens * dollarsIn) / (pool.dollars + dollarsIn);
  return { out, pool: { dollars: pool.dollars + dollarsIn, tokens: pool.tokens - out } };
}
export function swapBack(pool, tokensIn) {
  const out = (pool.dollars * tokensIn) / (pool.tokens + tokensIn);
  return { out, pool: { dollars: pool.dollars - out, tokens: pool.tokens + tokensIn } };
}

// A bot buys first, as much as your slippage setting lets it, then sells right after you.
export function sandwich({ half, spend, slippage }) {
  const start = { dollars: half, tokens: half };       // price starts at $1
  const fair = swap(start, spend).out;
  const floor = fair * (1 - slippage);
  let lo = 0, hi = half * 5;
  for (let i = 0; i < 60; i++) {                       // largest front-run that still lets your order pass
    const mid = (lo + hi) / 2;
    if (swap(swap(start, mid).pool, spend).out >= floor) lo = mid; else hi = mid;
  }
  const bot = swap(start, lo), you = swap(bot.pool, spend), exit = swapBack(you.pool, bot.out);
  const price = (p) => p.dollars / p.tokens;
  return {
    fair, got: you.out, lostShare: 1 - you.out / fair, lostValue: (1 - you.out / fair) * spend,
    botIn: lo, botProfit: exit.out - lo, prices: [price(start), price(bot.pool), price(you.pool), price(exit.pool)],
  };
}
