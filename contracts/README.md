# Melora contracts

A token sale with one price for everyone. The price is only set while Hyperliquid data is fresh.

**Status, 26 December 2026:** 48 tests pass on a local chain with stand-ins for the Hyperliquid reads. Not deployed. Not audited. Do not use with real money.

## Run it

```sh
npm install
npm test          # 48 tests
npm run local     # one whole sale on a local chain
```

## What is here

| File | Job |
| --- | --- |
| `EL1.sol` | Reads Hyperliquid prices and balances, and checks every answer |
| `Guard.sol` | Three lights: Go, Slow, Stop |
| `FairSale.sol` | Join, leave, one price, collect, give back |
| `LaunchToken.sol` | Fixed supply, one optional wallet limit that ends, sales never blocked |
| `LaunchPool.sol` | First market. No function takes the liquidity out. The fee falls over time |
| `Milestones.sol` | Pays the team in steps. Buyers can stop it |
| `SaleFactory.sol` | Makes all of these in one transaction |
| `PledgeSale.sol` | Pay after your share is known. Balances are read from Hyperliquid |
| `SealedSale.sol` | Hidden bids, one price |
| `Extras.sol` | Check log, team news, income share, daily buyback, wallet flower. Experiments, not part of a normal sale |

## How a sale uses Hyperliquid

`settle()` reads the HYPE mark price `0x806`, the oracle price `0x807` and the clock `0xE15`.

| What it finds | What it does |
| --- | --- |
| Data at most 2 seconds old, prices within 0.5% | Sets the price |
| Prices 0.5% to 2% apart | Waits ten minutes after the close |
| Older data, a failed read, or prices 2% apart or more | Refuses. Anyone can move the close by ten minutes, six times at most |
| Not settled three days after the close | Everyone gets a full refund |

A signed transaction must list both price reads in its access list. `scripts/local.mjs` shows how.

## Where the money goes

| Part of the raise | Where |
| --- | --- |
| 60% | Kept for seven days for buyers who give their tokens back, then to the milestones |
| 20% | First market, for good |
| 19% | Milestones |
| 1% | Melora, only when a sale works |

Read [LIMITS.md](LIMITS.md) before you use any of it.
