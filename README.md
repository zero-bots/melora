# Melora

Look before you buy a token on Elysium, and launch one where everyone pays the same price.

**[melora.markets](https://melora.markets)** | [Token tools](https://melora.markets/tools.html) | [Practice launch](https://melora.markets/launch.html) | [Docs](https://melora.markets/docs.html)

![Melora](og.png)

## Why

From 3 to 12 November 2026 Chainstack counted 24,218 sandwich attacks on Elysium launches. Buyers lost about $295,000. If everyone pays one price, there is nobody to stand in front of.

## What works today

| Part | State |
| --- | --- |
| Live market, token check, flowers, cards | Live |
| Token tools: exit price, holders, history, garden, alarms, three lights | Live |
| Practice launch with test money | Live, does not touch a network |
| Contracts | 48 tests pass on a local chain. Not deployed, not audited |
| API, assistant door, alarms | Run it yourself, see [server](server) |

## How Hyperliquid data decides

The sale contract reads two HYPE prices and their age from HyperCore. If the data is older than 2 seconds or the prices are 2% apart or more, it refuses to set a price. See [contracts](contracts).

## Folders

| Folder | What is in it |
| --- | --- |
| `app/` | Token tools and practice launch |
| `contracts/` | Sale, token, first market, milestones, tests |
| `server/` | API, MCP server, alarms |
| `fx/` | Motion on the home page |
| `test/` | Tests for the rules and the server |

## Run it

```sh
python3 -m http.server 8080     # the site
npm test                        # rules and server, needs Node 24
cd contracts && npm install && npm test
```

## Built when

Made before the official build of the Elysium Precompiles Hackathon starts on 21 January 2027: everything with an earlier date in the commit history. Work from the build window will be listed here.

Melora has no token. Nothing here is advice. Independent work, not run or endorsed by Kinetiq or Hyperliquid.
