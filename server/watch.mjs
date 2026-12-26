// Watches the liquidity of chosen tokens and tells a Telegram chat or a web address when it falls.
// WATCH=0xabc...:25000,0xdef...:10000  plus TELEGRAM_TOKEN and TELEGRAM_CHAT, or WEBHOOK_URL and WEBHOOK_SECRET.
import { createHmac } from 'node:crypto';
import { check, isAddress } from './core.mjs';

export const parse = (text = '') => text.split(',').map((x) => x.trim().split(':')).filter(([a, v]) => isAddress(a) && Number(v) > 0).map(([a, v]) => ({ address: a, floor: Number(v), low: false }));
export const sign = (secret, body) => createHmac('sha256', secret).update(body).digest('hex');
// Speaks once when it falls under the floor, and once when it is 10% above it again.
export function step(w, liquidity) { if (!w.low && liquidity < w.floor) { w.low = true; return 'low'; } if (w.low && liquidity > w.floor * 1.1) { w.low = false; return 'back'; } return null; }

async function tell(event) {
  const e = process.env, body = JSON.stringify(event), text = `${event.symbol}: liquidity ${event.type === 'low' ? 'fell to' : 'is back at'} $${Math.round(event.liquidity).toLocaleString('en')}. Your limit is $${event.floor.toLocaleString('en')}. Not advice.`;
  const jobs = []; if (e.TELEGRAM_TOKEN && e.TELEGRAM_CHAT) jobs.push(fetch(`https://api.telegram.org/bot${e.TELEGRAM_TOKEN}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: e.TELEGRAM_CHAT, text }) }));
  if (e.WEBHOOK_URL && e.WEBHOOK_SECRET) jobs.push(fetch(e.WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json', 'x-melora-signature': sign(e.WEBHOOK_SECRET, body) }, body }));
  for (const r of await Promise.allSettled(jobs)) if (r.status === 'rejected' || !r.value.ok) console.error('A message was not delivered');
}
if (import.meta.main) { const list = parse(process.env.WATCH); if (!list.length) { console.error('Set WATCH first. See server/README.md'); process.exit(1); } const round = async () => { for (const w of list) { const r = await check(w.address); if (r.status !== 200) continue; const type = step(w, r.body.liquidity); if (type) await tell({ type, address: w.address, symbol: r.body.symbol, liquidity: r.body.liquidity, floor: w.floor, time: r.body.time }); } }; for (;;) { await round(); await new Promise((r) => setTimeout(r, 120000)); } }
