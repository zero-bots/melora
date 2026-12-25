// Real trades, shown one after another. One pool is asked every few seconds, so the free API is never overrun,
// and the trades it returns light up their row in the order they happened.
const queue = [], seen = new Set(); let turn = 0, rest = 0, started = false;
async function ask(url, pool) {
  const r = await fetch(url(pool), { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error('busy');
  const now = Date.now(), list = (await r.json()).data.map(t => ({ id: t.id, pool, buy: t.attributes.kind === 'buy', usd: +t.attributes.volume_in_usd, at: Date.parse(t.attributes.block_timestamp) })).filter(t => t.usd >= 1 && now - t.at < 6e5 && !seen.has(t.id));
  for (const t of list.sort((a, b) => a.at - b.at).slice(-9)) { seen.add(t.id); queue.push(t) } if (seen.size > 3000) seen.clear(); if (queue.length > 40) queue.splice(0, queue.length - 40); queue.sort(() => Math.random() - .5);
}
/** `url(pool)` is where its trades are. `pools()` names the pools on screen, or none when nobody looks. `show(trade)` lights one up. */
export function pulse(url, pools, show, every = 11000) {
  if (started) return; started = true;
  const next = async () => { const l = document.hidden ? [] : pools(); if (l.length && Date.now() > rest) try { await ask(url, l[turn++ % l.length]) } catch { rest = Date.now() + 45000 } setTimeout(next, turn < 3 ? 2500 : every) };
  const beat = () => { if (!document.hidden) { const l = pools(), i = queue.findIndex(t => l.includes(t.pool)); if (i >= 0) show(queue.splice(i, 1)[0]) } setTimeout(beat, 700 + Math.random() * 1300) };
  setTimeout(next, 1500); beat();
}
export const since = at => { const s = Math.max(1, Math.round((Date.now() - at) / 1000)); return s < 60 ? `${s} s ago` : `${Math.round(s / 60)} min ago` };
