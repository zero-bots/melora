// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./Base.sol";
import {SaleFactory, TokenMaker, SaleMaker, MarketMaker} from "../src/SaleFactory.sol";
import {FairSale} from "../src/FairSale.sol";
import {Guard} from "../src/Guard.sol";
import {LaunchToken} from "../src/LaunchToken.sol";
import {LaunchPool} from "../src/LaunchPool.sol";
import {Milestones} from "../src/Milestones.sol";

contract FairSaleTest is Base {
    SaleFactory f; FairSale s; LaunchToken t; LaunchPool p; Milestones m;
    uint256 constant SUPPLY = 1_000_000e18;

    function setUp() public {
        baseSetUp();
        f = new SaleFactory(IERC20(address(usd)), FEE, Guard.GuardConfig(0, 2_000, 50, 200), new TokenMaker(), new SaleMaker(), new MarketMaker());
        make(200);
    }
    function make(uint16 cap) internal {
        uint32[] memory d = new uint32[](3); (d[0], d[1], d[2]) = (30, 60, 90);
        vm.prank(TEAM);
        s = f.create(SaleFactory.Order("Sample", "SMP", SUPPLY, 100_000e18, 10_000e6, 50_000e6, uint64(T0 + 60), uint64(T0 + 1 days), cap, 7, 500, 1 days, d));
        t = LaunchToken(address(s.config().token)); p = s.pool(); m = Milestones(s.vault());
    }
    function join(address a, uint256 v) internal {
        usd.mint(a, v); vm.startPrank(a); usd.approve(address(s), v); s.join(v); vm.stopPrank();
    }
    function closeAndSettle() internal { vm.warp(s.closes()); s.settle(); }

    // --- price ---
    function test_everyone_pays_one_price() public {
        vm.warp(T0 + 60); join(ANA, 60_000e6); join(BEN, 30_000e6); join(CAT, 10_000e6);
        closeAndSettle();
        eq(s.raised(), 50_000e6, "raised");
        s.claim(ANA); s.claim(BEN); s.claim(CAT);
        eq(t.balanceOf(ANA), 600_000e18, "ana tokens"); eq(usd.balanceOf(ANA), 30_000e6, "ana refund");
        eq(t.balanceOf(CAT), 100_000e18, "cat tokens"); eq(usd.balanceOf(CAT), 5_000e6, "cat refund");
    }
    function test_order_of_joining_does_not_matter() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); vm.warp(T0 + 1 days - 1); join(BEN, 20_000e6);
        closeAndSettle(); s.claim(ANA); s.claim(BEN);
        eq(t.balanceOf(ANA), t.balanceOf(BEN), "same");
    }
    function test_pool_opens_at_sale_price() public {
        vm.warp(T0 + 60); join(ANA, 40_000e6); closeAndSettle();
        eq(p.reserveMoney() * 1e18 / p.reserveToken(), s.raised() * 1e18 / SUPPLY, "price");
        eq(usd.balanceOf(FEE), 400e6, "fee");
    }
    function testFuzz_books_balance(uint96 a, uint96 b, uint96 c) public {
        uint256 x = uint256(a) % 1e15 + 1; uint256 y = uint256(b) % 1e15 + 1; uint256 z = uint256(c) % 1e15 + 10_000e6;
        vm.warp(T0 + 60); join(ANA, x); join(BEN, y); join(CAT, z); closeAndSettle();
        s.claim(ANA); s.claim(BEN); s.claim(CAT);
        giveBack(ANA); giveBack(BEN); giveBack(CAT);
        vm.warp(block.timestamp + 8 days); s.sendReserve();
        require(usd.balanceOf(address(s)) <= 3, "dust only");
    }
    function giveBack(address a) internal { uint256 b = t.balanceOf(a); vm.startPrank(a); t.approve(address(s), b); s.returnTokens(); vm.stopPrank(); }

    // --- leaving, stopping, refunds ---
    function test_leave_before_close() public {
        vm.warp(T0 + 60); join(ANA, 5_000e6); vm.prank(ANA); s.leave(5_000e6);
        eq(usd.balanceOf(ANA), 5_000e6, "all back"); eq(s.buyers(), 0, "buyers");
    }
    function test_cannot_leave_with_more() public {
        vm.warp(T0 + 60); join(ANA, 5e6); join(BEN, 5e6); vm.prank(ANA); vm.expectRevert(); s.leave(6e6);
    }
    function test_minimum_not_reached_refunds_all() public {
        vm.warp(T0 + 60); join(ANA, 9_999e6); closeAndSettle(); s.claim(ANA);
        eq(usd.balanceOf(ANA), 9_999e6, "refund"); require(s.cancelled(), "cancelled");
    }
    function test_creator_stop_only_refunds() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); vm.prank(TEAM); s.stop(); s.claim(ANA);
        eq(usd.balanceOf(ANA), 20_000e6, "refund"); eq(usd.balanceOf(TEAM), 0, "team gets no money");
    }
    function test_stranger_cannot_stop() public { vm.prank(BEN); vm.expectRevert(); s.stop(); }
    function test_no_double_claim() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); closeAndSettle(); s.claim(ANA); vm.expectRevert(FairSale.AlreadyDone.selector); s.claim(ANA);
    }

    // --- Hyperliquid data decides ---
    function test_old_data_blocks_the_price() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); vm.warp(s.closes()); market(40_000, 40_000, 5_000);
        vm.expectRevert(FairSale.DataNotReady.selector); s.settle();
        uint64 before = s.closes(); s.extend(); eq(s.closes(), before + 600, "ten minutes");
        vm.warp(s.closes()); market(40_000, 40_000, 100); s.settle(); eq(s.raised(), 20_000e6, "settled");
    }
    function test_far_apart_prices_block() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); vm.warp(s.closes()); market(41_000, 40_000, 100);
        require(s.light() == Guard.Light.Stop, "stop"); vm.expectRevert(FairSale.DataNotReady.selector); s.settle();
    }
    function test_small_gap_waits_ten_minutes() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); vm.warp(s.closes()); market(40_300, 40_000, 100);
        require(s.light() == Guard.Light.Slow, "slow"); vm.expectRevert(FairSale.DataNotReady.selector); s.settle();
        vm.warp(s.closes() + 600); s.settle();
    }
    function test_missing_precompile_is_stop() public { vm.etch(address(0x806), ""); require(s.light() == Guard.Light.Stop, "stop"); }
    function test_cannot_extend_when_fine() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); vm.warp(s.closes()); vm.expectRevert(FairSale.DataIsFine.selector); s.extend();
    }
    function test_stuck_sale_refunds_after_three_days() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); market(40_000, 40_000, 9_000);
        vm.warp(s.closes() + 3 days); s.giveUp(); s.claim(ANA); eq(usd.balanceOf(ANA), 20_000e6, "refund");
    }

    // --- returning tokens ---
    function test_return_gives_60_percent() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); closeAndSettle(); s.claim(ANA); giveBack(ANA);
        eq(usd.balanceOf(ANA), 12_000e6, "60%");
    }
    function test_return_ends_after_seven_days() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); closeAndSettle(); s.claim(ANA); vm.warp(block.timestamp + 7 days);
        vm.prank(ANA); vm.expectRevert(FairSale.TooLate.selector); s.returnTokens();
    }
    function test_return_needs_all_tokens() public {
        vm.warp(T0 + 60); join(ANA, 20_000e6); closeAndSettle(); s.claim(ANA);
        vm.startPrank(ANA); t.transfer(BEN, 1); t.approve(address(s), type(uint256).max); vm.expectRevert(); s.returnTokens(); vm.stopPrank();
    }

    // --- milestones ---
    function test_steps_pay_the_team() public {
        vm.warp(T0 + 60); join(ANA, 50_000e6); closeAndSettle(); vm.warp(block.timestamp + 7 days); s.sendReserve();
        eq(usd.balanceOf(address(m)), 39_500e6, "79%");
        vm.expectRevert(Milestones.TooSoon.selector); m.release();
        vm.warp(T0 + 31 days); m.release(); near(usd.balanceOf(TEAM), 39_500e6 / uint256(3), 1, "one third");
        vm.warp(T0 + 91 days); m.release(); m.release(); eq(usd.balanceOf(TEAM), 39_500e6, "all");
    }
    function test_majority_stops_the_money() public {
        vm.warp(T0 + 60); join(ANA, 30_000e6); join(BEN, 20_000e6); closeAndSettle(); vm.warp(block.timestamp + 7 days); s.sendReserve();
        vm.prank(BEN); m.object(); require(!m.stopped(), "40% is not enough");
        vm.prank(ANA); m.object(); require(m.stopped(), "stopped");
        vm.expectRevert(Milestones.IsStopped.selector); m.release();
        vm.prank(ANA); m.takeBack(); vm.prank(BEN); m.takeBack();
        eq(usd.balanceOf(ANA), 23_700e6, "ana"); eq(usd.balanceOf(BEN), 15_800e6, "ben");
        vm.prank(ANA); vm.expectRevert(Milestones.NothingHere.selector); m.takeBack();
    }
    function test_returned_tokens_have_no_say() public {
        vm.warp(T0 + 60); join(ANA, 30_000e6); join(BEN, 20_000e6); closeAndSettle(); s.claim(ANA); giveBack(ANA);
        vm.warp(block.timestamp + 7 days); s.sendReserve();
        vm.prank(ANA); vm.expectRevert(Milestones.NothingHere.selector); m.object();
        vm.prank(BEN); m.object(); require(m.stopped(), "ben is everyone now");
        vm.prank(BEN); m.takeBack(); eq(usd.balanceOf(address(m)), 0, "empty");
    }
    function test_no_steps_before_returns_end() public {
        vm.warp(T0 + 60); join(ANA, 50_000e6); vm.warp(T0 + 40 days); s.settle();
        vm.expectRevert(Milestones.TooSoon.selector); m.release();
    }

    // --- pool ---
    function openPool() internal { vm.warp(T0 + 60); join(ANA, 50_000e6); closeAndSettle(); }
    function test_fee_falls() public {
        openPool(); eq(p.feeBps(), 500, "start"); vm.warp(block.timestamp + 12 hours); eq(p.feeBps(), 265, "half way"); vm.warp(block.timestamp + 12 hours); eq(p.feeBps(), 30, "end");
    }
    function testFuzz_round_trip_never_wins(uint64 v) public {
        openPool(); uint256 x = uint256(v) % 200e6 + 100; vm.warp(block.timestamp + 2 days); usd.mint(BEN, x); // under the 2% cap
        vm.startPrank(BEN); usd.approve(address(p), x); uint256 got = p.swap(true, x, 0, block.timestamp);
        t.approve(address(p), got); uint256 back = p.swap(false, got, 0, block.timestamp); vm.stopPrank();
        require(back <= x, "no free money");
        require(usd.balanceOf(address(p)) >= p.reserveMoney() + p.creatorOwed(), "solvent");
    }
    function test_min_out_and_deadline() public {
        openPool(); usd.mint(BEN, 100e6); vm.startPrank(BEN); usd.approve(address(p), 100e6);
        vm.expectRevert(); p.swap(true, 100e6, type(uint256).max, block.timestamp);
        vm.expectRevert(LaunchPool.Late.selector); p.swap(true, 100e6, 0, block.timestamp - 1); vm.stopPrank();
    }
    function test_only_the_sale_opens_the_pool() public { vm.expectRevert(LaunchPool.NotSeeder.selector); p.open(1, 1); }
    function test_creator_fee() public {
        openPool(); usd.mint(BEN, 100e6); vm.startPrank(BEN); usd.approve(address(p), 100e6); p.swap(true, 100e6, 0, block.timestamp); vm.stopPrank();
        p.payCreator(); eq(usd.balanceOf(TEAM), 2_500_000, "half of 5 dollars");
    }

    // --- token rules ---
    function test_cap_never_blocks_a_claim() public { openPool(); s.claim(ANA); eq(t.balanceOf(ANA), SUPPLY, "all of it"); }
    function test_cap_blocks_hoarding_not_selling() public {
        openPool(); s.claim(ANA); vm.prank(ANA); vm.expectRevert(); t.transfer(BEN, 30_000e18);
        vm.startPrank(ANA); t.approve(address(p), 100_000e18); p.swap(false, 100_000e18, 0, block.timestamp); vm.stopPrank();
    }
    function test_tighter_rule_waits_two_days() public {
        vm.prank(TEAM); t.setCap(100); eq(t.maxWalletBps(), 200, "unchanged"); vm.expectRevert(LaunchToken.TooSoon.selector); t.applyCap();
        vm.warp(block.timestamp + 2 days); t.applyCap(); eq(t.maxWalletBps(), 100, "now");
    }
    function test_looser_rule_is_instant() public { vm.prank(TEAM); t.setCap(0); eq(t.maxWalletBps(), 0, "gone"); }
    function test_rules_end() public { openPool(); s.claim(ANA); vm.warp(T0 + 9 days); vm.prank(ANA); t.transfer(BEN, 500_000e18); }
    function test_only_creator_sets_rules() public { vm.prank(BEN); vm.expectRevert(LaunchToken.NotCreator.selector); t.setCap(0); }
    function test_nobody_seals_twice() public { vm.expectRevert(LaunchToken.NotCreator.selector); t.seal(BEN, BEN); }
}
