// The rules of FairSale.sol, in JavaScript, for the practice mode. Amounts are dollars and whole tokens.
// test/engine.test.mjs runs the same cases as the contract tests.
import { light } from './signs.js';
export const RULES = { returnDays: 7, returnShare: 0.6, poolShare: 0.2, fee: 0.01, extendMin: 10, maxExtends: 6, giveUpDays: 3 };
const MIN = 60000, DAY = 86400000;

export function newSale({ supply, min, max, opens = 0, hours = 24, steps = [30, 60, 90], startFee = 5 }) {
  return { supply, min, max, opens, closes: opens + hours * 36e5, steps, startFee, in: {}, total: 0, raised: 0, state: 'open', log: [], claimed: {}, returned: {}, back: 0, extends: 0, settledAt: null, vault: 0, team: 0, next: 0, against: {}, reserveSent: false, stopped: false, market: { mark: 41, oracle: 41, age: 300 } };
}
const note = (s, at, what, who = '', v = null) => { s.log.push({ at, what, who, v, total: s.total }); return s; };
const need = (ok, text) => { if (!ok) throw new Error(text); };
export const phase = (s, at) => (s.state !== 'open' ? s.state : at < s.opens ? 'waiting' : at < s.closes ? 'open' : 'closed');

export function join(s, who, v, at) { need(phase(s, at) === 'open', 'The sale is not open'); need(v > 0, 'Enter an amount'); s.in[who] = (s.in[who] ?? 0) + v; s.total += v; return note(s, at, 'joined', who, v); }
export function leave(s, who, v, at) { need(phase(s, at) === 'open', 'You can leave until the close'); need(v > 0 && v <= (s.in[who] ?? 0) + 1e-9, 'You did not put in that much'); s.in[who] -= v; s.total -= v; if (s.in[who] < 1e-9) delete s.in[who]; return note(s, at, 'left', who, v); }
export function settle(s, at) {
  need(phase(s, at) === 'closed', 'The sale has not closed yet');
  if (s.total < s.min) { s.state = 'refund'; return note(s, at, 'refund', '', s.total); }
  const l = light(s.market); need(l.state !== 'Stop', l.why); need(l.state !== 'Slow' || at >= s.closes + RULES.extendMin * MIN, 'The prices drift apart. The sale waits ten minutes');
  s.state = 'settled'; s.settledAt = at; s.raised = Math.min(s.total, s.max); s.feePaid = s.raised * RULES.fee; s.pool = { money: s.raised * RULES.poolShare, tokens: s.supply * RULES.poolShare }; s.reserve = s.raised * RULES.returnShare; s.vault = s.raised - s.feePaid - s.pool.money - s.reserve;
  return note(s, at, 'settled', '', s.raised);
}
export function extend(s, at) { need(phase(s, at) === 'closed' && s.total >= s.min, 'Nothing to move'); need(s.extends < RULES.maxExtends, 'The close was moved six times already'); need(light(s.market).state === 'Stop', 'The data is fine, set the price'); s.extends++; s.closes = at + RULES.extendMin * MIN; return note(s, at, 'moved'); }
export function giveUp(s, at) { need(phase(s, at) === 'closed' && at >= s.closes + RULES.giveUpDays * DAY, 'Too early'); s.state = 'refund'; return note(s, at, 'refund', '', s.total); }
export function result(s, who) { const v = s.in[who] ?? 0; if (s.state === 'refund') return { tokens: 0, paid: 0, refund: v }; if (s.state !== 'settled') return preview(s, who); const paid = (v * s.raised) / s.total; return { tokens: (v * s.supply) / s.total, paid, refund: v - paid }; }
export function preview(s, who, extra = 0) { const total = s.total + extra, v = (s.in[who] ?? 0) + extra; if (!total) return { tokens: 0, paid: 0, refund: 0, price: 0 }; const raised = Math.min(total, s.max), paid = (v * raised) / total; return { tokens: (v * s.supply) / total, paid, refund: v - paid, price: raised / s.supply }; }
export function claim(s, who, at) { need(s.state !== 'open', 'The price is not set yet'); need(s.in[who] && !s.claimed[who], 'Nothing to collect'); s.claimed[who] = true; return note(s, at, 'claimed', who, result(s, who).tokens); }
export function giveBack(s, who, at) { need(s.state === 'settled' && at < s.settledAt + RULES.returnDays * DAY, 'Returns are open for seven days'); need(s.claimed[who] && !s.returned[who], 'Collect your tokens first'); s.returned[who] = true; const v = result(s, who).paid * RULES.returnShare; s.back += v; return note(s, at, 'returned', who, v); }
export function sendReserve(s, at) { need(s.state === 'settled' && at >= s.settledAt + RULES.returnDays * DAY && !s.reserveSent, 'Returns are still open'); s.reserveSent = true; s.vault += s.reserve - s.back; return note(s, at, 'reserve', '', s.reserve - s.back); }
export function weight(s, who) { return s.returned[who] ? 0 : result(s, who).paid; }
export function release(s, at) { need(!s.stopped, 'Buyers stopped the money'); need(s.reserveSent && s.next < s.steps.length && at >= s.closes + s.steps[s.next] * DAY, 'This step is not open yet'); const v = s.vault / (s.steps.length - s.next); s.vault -= v; s.team += v; s.next++; s.against = {}; return note(s, at, 'paid', '', v); }
export function object(s, who, at) { need(s.reserveSent, 'Wait until returns end'); need(!s.stopped && s.next < s.steps.length, 'There is no step left'); const w = weight(s, who); need(w > 0 && !s.against[who], 'You have no say here'); s.against[who] = w; const all = Object.keys(s.in).reduce((n, k) => n + weight(s, k), 0), sum = Object.values(s.against).reduce((a, b) => a + b, 0); note(s, at, 'objected', who, w); if (sum * 2 > all) { s.stopped = true; note(s, at, 'stopped', '', s.vault); } return s; }
export function poolFee(s, at) { const h = (at - s.settledAt) / 36e5; return h >= 24 ? 0.3 : s.startFee - ((s.startFee - 0.3) * h) / 24; }

// Ten things to fix before a sale may open.
export function ready(o) {
  const t = [
    ['Name has 2 to 32 characters', o.name.trim().length >= 2 && o.name.trim().length <= 32], ['Symbol has 2 to 8 letters or numbers', /^[A-Z0-9]{2,8}$/.test(o.symbol)], ['Nobody else uses this symbol', o.copies === 0], ['Supply is a whole number above 1,000', Number.isInteger(o.supply) && o.supply >= 1000], ['Minimum is at least $1,000', o.min >= 1000],
    ['Most is not below the minimum', o.max >= o.min], ['Team keeps 20% or less', o.team >= 0 && o.team <= 20], ['Open for 1 hour to 14 days', o.hours >= 1 && o.hours <= 336], ['Money opens in at least three steps', o.steps.length >= 3 && o.steps[0] >= 8 && o.steps.every((d, i) => !i || d > o.steps[i - 1])], ['One sentence says what it is for', o.about.trim().length >= 20]];
  return t.map(([text, ok]) => ({ text, ok: !!ok }));
}
export const CROWDS = { quiet: ['Quiet', 0.6, 14], normal: ['Normal', 1.4, 60], busy: ['Busy', 6, 220] };
// A made-up crowd that is the same every time.
export function crowd(s, kind, rnd) { const [, share, n] = CROWDS[kind], raw = Array.from({ length: n }, () => 0.15 + rnd() ** 3 * 5), sum = raw.reduce((a, b) => a + b, 0), goal = s.min * share; return raw.map((v, i) => ({ who: `Buyer ${i + 1}`, v: Math.max(1, Math.round((v / sum) * goal)), at: s.opens + (s.closes - s.opens) * Math.min(0.999, (i + rnd()) / n) })); }
