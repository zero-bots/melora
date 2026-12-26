// Lets an AI assistant ask Melora about a token. Speaks MCP over standard input and output, no packages.
import { createInterface } from 'node:readline';
import { check, list } from './core.mjs';

const TOOLS = [
  { name: 'check_token', description: 'Public facts about a token on Elysium: liquidity, age, holders, copies of its symbol, and what a sale would really bring. Not advice.', inputSchema: { type: 'object', properties: { address: { type: 'string', pattern: '^0x[0-9a-fA-F]{40}$' } }, required: ['address'] } },
  { name: 'list_tokens', description: 'Tokens that trade on Elysium now.', inputSchema: { type: 'object', properties: { kind: { type: 'string', enum: ['trending', 'new', 'top'] } }, required: ['kind'] } },
];
export async function answer(m, tools = { check_token: (a) => check(a.address), list_tokens: (a) => list(a.kind) }) {
  if (m.id === undefined) return null;
  const ok = (result) => ({ jsonrpc: '2.0', id: m.id, result }), no = (code, message) => ({ jsonrpc: '2.0', id: m.id, error: { code, message } });
  if (m.method === 'initialize') return ok({ protocolVersion: m.params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'melora', version: '1.0.0' } });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: TOOLS });
  if (m.method === 'tools/call') { const f = Object.hasOwn(tools, m.params?.name ?? '') ? tools[m.params.name] : null; if (!f) return no(-32602, 'Unknown tool'); const r = await f(m.params.arguments ?? {}); return ok({ content: [{ type: 'text', text: JSON.stringify(r.body) }], isError: r.status !== 200 }); }
  return no(-32601, 'Unknown method');
}
if (import.meta.main) createInterface({ input: process.stdin }).on('line', async (l) => { let m; try { m = JSON.parse(l); } catch { return process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Not JSON' } })}\n`); } const a = await answer(m); if (a) process.stdout.write(`${JSON.stringify(a)}\n`); });
