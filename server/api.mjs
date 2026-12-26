// GET /v1/check/0x...   GET /v1/tokens/trending|new|top   GET /health
// No packages. Start with: node server/api.mjs
import { createServer } from 'node:http';
import { check, list } from './core.mjs';

const hits = new Map(), PER_MINUTE = 60;
setInterval(() => hits.clear(), 60000).unref();
export const app = createServer(async (q, r) => {
  const send = (status, body) => { r.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': status === 200 ? 'public, max-age=30' : 'no-store', 'x-content-type-options': 'nosniff' }); r.end(JSON.stringify(body)); };
  try {
    if (q.method !== 'GET') return send(405, { error: 'This API only reads. Use GET.' });
    const who = q.socket.remoteAddress ?? '', n = (hits.get(who) ?? 0) + 1; hits.set(who, n); if (n > PER_MINUTE) return send(429, { error: 'Too many requests. Wait a minute.' });
    const [, v, what, arg] = new URL(q.url, 'http://x').pathname.split('/');
    if (v === 'health') return send(200, { ok: true });
    if (v === 'v1' && what === 'check') { const a = await check(arg ?? ''); return send(a.status, a.body); }
    if (v === 'v1' && what === 'tokens') { const a = await list(arg); return send(a.status, a.body); }
    send(404, { error: 'Not found' });
  } catch { send(500, { error: 'Something went wrong here.' }); }
});
if (import.meta.main) { const port = Number(process.env.PORT ?? 3010); app.listen(port, '127.0.0.1', () => console.log(`Listening on ${port}`)); }
