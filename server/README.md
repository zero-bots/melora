# Melora server parts

Three small programs. They need Node 24 or newer and no packages. None of them is running in public yet.

| File | What it does | Start |
| --- | --- | --- |
| `api.mjs` | Token check as JSON | `PORT=3010 node server/api.mjs` |
| `mcp.mjs` | The same check for AI assistants, over MCP | `node server/mcp.mjs` |
| `watch.mjs` | Tells Telegram or a web address when liquidity falls | `WATCH=0x…:25000 node server/watch.mjs` |

Keys are read from the environment only. Never put them in a file here.

## Webhook

The body is signed. Work out `HMAC-SHA256(body, WEBHOOK_SECRET)` and compare it with the header `x-melora-signature`.
