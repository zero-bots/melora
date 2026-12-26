// Made from the contract tests. Do not edit by hand.
export const TESTS = [
 [
  "Price",
  "Everyone pays one price",
  "test_everyone_pays_one_price"
 ],
 [
  "Price",
  "Order of joining does not matter",
  "test_order_of_joining_does_not_matter"
 ],
 [
  "Price",
  "Pool opens at sale price",
  "test_pool_opens_at_sale_price"
 ],
 [
  "Price",
  "Books balance, with 200 random inputs",
  "testFuzz_books_balance"
 ],
 [
  "Leaving, stopping, refunds",
  "Leave before close",
  "test_leave_before_close"
 ],
 [
  "Leaving, stopping, refunds",
  "Cannot leave with more",
  "test_cannot_leave_with_more"
 ],
 [
  "Leaving, stopping, refunds",
  "Minimum not reached refunds all",
  "test_minimum_not_reached_refunds_all"
 ],
 [
  "Leaving, stopping, refunds",
  "Creator stop only refunds",
  "test_creator_stop_only_refunds"
 ],
 [
  "Leaving, stopping, refunds",
  "Stranger cannot stop",
  "test_stranger_cannot_stop"
 ],
 [
  "Leaving, stopping, refunds",
  "No double claim",
  "test_no_double_claim"
 ],
 [
  "Hyperliquid data decides",
  "Old data blocks the price",
  "test_old_data_blocks_the_price"
 ],
 [
  "Hyperliquid data decides",
  "Far apart prices block",
  "test_far_apart_prices_block"
 ],
 [
  "Hyperliquid data decides",
  "Small gap waits ten minutes",
  "test_small_gap_waits_ten_minutes"
 ],
 [
  "Hyperliquid data decides",
  "Missing precompile is stop",
  "test_missing_precompile_is_stop"
 ],
 [
  "Hyperliquid data decides",
  "Cannot extend when fine",
  "test_cannot_extend_when_fine"
 ],
 [
  "Hyperliquid data decides",
  "Stuck sale refunds after three days",
  "test_stuck_sale_refunds_after_three_days"
 ],
 [
  "Returning tokens",
  "Return gives 60%",
  "test_return_gives_60_percent"
 ],
 [
  "Returning tokens",
  "Return ends after seven days",
  "test_return_ends_after_seven_days"
 ],
 [
  "Returning tokens",
  "Return needs all tokens",
  "test_return_needs_all_tokens"
 ],
 [
  "Milestones",
  "Steps pay the team",
  "test_steps_pay_the_team"
 ],
 [
  "Milestones",
  "Majority stops the money",
  "test_majority_stops_the_money"
 ],
 [
  "Milestones",
  "Returned tokens have no say",
  "test_returned_tokens_have_no_say"
 ],
 [
  "Milestones",
  "No steps before returns end",
  "test_no_steps_before_returns_end"
 ],
 [
  "Pool",
  "Fee falls",
  "test_fee_falls"
 ],
 [
  "Pool",
  "Round trip never wins, with 200 random inputs",
  "testFuzz_round_trip_never_wins"
 ],
 [
  "Pool",
  "Min out and deadline",
  "test_min_out_and_deadline"
 ],
 [
  "Pool",
  "Only the sale opens the pool",
  "test_only_the_sale_opens_the_pool"
 ],
 [
  "Pool",
  "Creator fee",
  "test_creator_fee"
 ],
 [
  "Token rules",
  "Cap never blocks a claim",
  "test_cap_never_blocks_a_claim"
 ],
 [
  "Token rules",
  "Cap blocks hoarding not selling",
  "test_cap_blocks_hoarding_not_selling"
 ],
 [
  "Token rules",
  "Tighter rule waits two days",
  "test_tighter_rule_waits_two_days"
 ],
 [
  "Token rules",
  "Looser rule is instant",
  "test_looser_rule_is_instant"
 ],
 [
  "Token rules",
  "Rules end",
  "test_rules_end"
 ],
 [
  "Token rules",
  "Only creator sets rules",
  "test_only_creator_sets_rules"
 ],
 [
  "Token rules",
  "Nobody seals twice",
  "test_nobody_seals_twice"
 ],
 [
  "Pledge",
  "Pledge counts only with money behind it",
  "test_pledge_counts_only_with_money_behind_it"
 ],
 [
  "Pledge",
  "No show does not change the price",
  "test_no_show_does_not_change_the_price"
 ],
 [
  "Pledge",
  "Pledge checked once",
  "test_pledge_checked_once"
 ],
 [
  "Pledge",
  "Pledge needs fresh data",
  "test_pledge_needs_fresh_data"
 ],
 [
  "Pledge",
  "Pledge under minimum refunds",
  "test_pledge_under_minimum_refunds"
 ],
 [
  "Pledge",
  "Known limit moved balance counts twice",
  "test_known_limit_moved_balance_counts_twice"
 ],
 [
  "Sealed",
  "Sealed one price",
  "test_sealed_one_price"
 ],
 [
  "Sealed",
  "Sealed cannot change bid",
  "test_sealed_cannot_change_bid"
 ],
 [
  "Sealed",
  "Sealed no show pays five percent",
  "test_sealed_no_show_pays_five_percent"
 ],
 [
  "Extras",
  "Share by stake",
  "test_share_by_stake"
 ],
 [
  "Extras",
  "Bloom cannot move",
  "test_bloom_cannot_move"
 ],
 [
  "Extras",
  "Only creator posts",
  "test_only_creator_posts"
 ],
 [
  "Extras",
  "Buyback once a day",
  "test_buyback_once_a_day"
 ]
];
