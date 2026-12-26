# Known limits

- **Moved balances count twice.** In `PledgeSale`, a balance that moves from one wallet to another between two check transactions counts for both. The check window is at most an hour and usually a minute, which makes it harder and does not solve it. `test_known_limit_moved_balance_counts_twice` keeps this visible.
- **No audit.** Nobody outside the project has reviewed the code.
- **Stand-ins for reads.** Tests replace the Hyperliquid reads with small fakes. Access lists, gas and real answers still need a run on Elysium testnet.
- **The sequencer is trusted.** The Elysium sequencer vouches for Hyperliquid data. So do these contracts.
- **HYPE prices say nothing about the token.** The lights tell if the market data is healthy, not if a token is worth its price.
- **One price is not one person.** In `FairSale` somebody with more money gets more tokens. Splitting it over wallets changes nothing.
- **Returning tokens needs all of them.** Whoever sold a part cannot use the seven day return.
- **Six moves, then three days.** If data stays bad after six moves of the close, buyers wait up to three days for the refund.
- **Milestones count money, not people.** A buyer who paid more than half can stop the team alone.
- **The money token must be plain.** A token that takes a fee on transfer breaks the books. Use USDC.
