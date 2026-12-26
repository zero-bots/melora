// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./Base.sol";
import {PledgeSale} from "../src/PledgeSale.sol";
import {SealedSale} from "../src/SealedSale.sol";
import {RevenueShare, Bloom, Updates, DailyBuyback, IPool} from "../src/Extras.sol";
import {LaunchPool} from "../src/LaunchPool.sol";

contract OthersTest is Base {
    Dollar tok; PledgeSale s; SealedSale a;
    address public creator = TEAM;
    function setUp() public {
        baseSetUp(); tok = new Dollar();
        s = new PledgeSale(PledgeSale.Config(IERC20(address(tok)), IERC20(address(usd)), TEAM, 1_000e6, 100e6, 1_000e6, uint64(T0), uint64(T0 + 1 hours), 60, 2_000, 0, 8));
        tok.mint(address(s), 1_000e6);
        a = new SealedSale(IERC20(address(tok)), IERC20(address(usd)), TEAM, 100e18, 1e6, uint64(T0 + 1 hours), uint64(T0 + 3 hours));
        tok.mint(address(a), 100e18);
    }
    function list(address x, address y) internal pure returns (address[] memory l) { l = new address[](2); (l[0], l[1]) = (x, y); }
    function pay(address w, uint256 v) internal { usd.mint(w, v); vm.startPrank(w); usd.approve(address(s), v); s.pay(); vm.stopPrank(); }

    // --- pledge ---
    function test_pledge_counts_only_with_money_behind_it() public {
        vm.prank(ANA); s.pledge(1_000e6); vm.prank(BEN); s.pledge(1_000e6);
        core(ANA, 1_000e8); core(BEN, 200e8);
        vm.warp(T0 + 1 hours); s.check(list(ANA, BEN));
        eq(s.countedOf(ANA), 1_000e6, "ana"); eq(s.countedOf(BEN), 200e6, "ben");
        vm.warp(T0 + 1 hours + 61);
        uint256 da = s.dueOf(ANA); uint256 db = s.dueOf(BEN); near(da, 833_333_333, 1, "due a");
        pay(ANA, da); pay(BEN, db);
        vm.warp(T0 + 2 days + 2 hours); vm.prank(ANA); s.take(); vm.prank(BEN); s.take(); s.sweep();
        near(tok.balanceOf(ANA), 833_333_333, 1, "tokens a"); eq(usd.balanceOf(TEAM), da + db, "team");
        require(tok.balanceOf(address(s)) <= 2, "dust");
    }
    function test_no_show_does_not_change_the_price() public {
        vm.prank(ANA); s.pledge(500e6); vm.prank(BEN); s.pledge(500e6); core(ANA, 500e8); core(BEN, 500e8);
        vm.warp(T0 + 1 hours); s.check(list(ANA, BEN)); vm.warp(T0 + 1 hours + 61); pay(ANA, 500e6);
        vm.warp(T0 + 2 days + 2 hours); vm.prank(ANA); s.take(); s.sweep();
        eq(tok.balanceOf(ANA), 500e6, "half"); eq(tok.balanceOf(TEAM), 500e6, "unsold to team");
    }
    function test_pledge_checked_once() public {
        vm.prank(ANA); s.pledge(500e6); core(ANA, 500e8); vm.warp(T0 + 1 hours); s.check(list(ANA, ANA)); eq(s.counted(), 500e6, "once");
    }
    function test_pledge_needs_fresh_data() public {
        vm.prank(ANA); s.pledge(500e6); vm.warp(T0 + 1 hours); market(1, 1, 9_000); vm.expectRevert(PledgeSale.DataNotReady.selector); s.check(list(ANA, BEN));
    }
    function test_pledge_under_minimum_refunds() public {
        vm.prank(ANA); s.pledge(50e6); core(ANA, 50e8); vm.warp(T0 + 1 hours); s.check(list(ANA, BEN)); vm.warp(T0 + 1 hours + 61); pay(ANA, 50e6);
        vm.warp(T0 + 2 days + 2 hours); vm.prank(ANA); s.take(); eq(usd.balanceOf(ANA), 50e6, "refund"); s.sweep(); eq(usd.balanceOf(TEAM), 0, "no money");
    }
    /// The open problem, written down as a test: money moved between two wallets during the check counts twice.
    function test_known_limit_moved_balance_counts_twice() public {
        vm.prank(ANA); s.pledge(500e6); vm.prank(BEN); s.pledge(500e6); core(ANA, 500e8); vm.warp(T0 + 1 hours);
        s.check(list(ANA, CAT)); core(ANA, 0); core(BEN, 500e8); s.check(list(BEN, CAT)); eq(s.counted(), 1_000e6, "known limit");
    }

    // --- sealed ---
    function bid(address w, uint128 price, uint128 amt, uint128 dep) internal {
        usd.mint(w, dep); bytes32 h = a.sealOf(w, price, amt, "x"); vm.startPrank(w); usd.approve(address(a), dep); a.bid(h, dep); vm.stopPrank();
    }
    function test_sealed_one_price() public {
        bid(ANA, 5e6, 60e18, 400e6); bid(BEN, 3e6, 60e18, 400e6); bid(CAT, 2e6, 60e18, 400e6);
        vm.warp(T0 + 1 hours); vm.prank(CAT); a.open(2e6, 60e18, "x"); vm.prank(ANA); a.open(5e6, 60e18, "x"); vm.prank(BEN); a.open(3e6, 60e18, "x");
        vm.warp(T0 + 3 hours); a.clear(); eq(a.price(), 3e6, "lowest winning bid");
        a.collect(ANA); a.collect(BEN); a.collect(CAT); a.sweep();
        eq(usd.balanceOf(ANA), 220e6, "ana pays 3 not 5"); eq(tok.balanceOf(BEN), 40e18, "ben gets the rest"); eq(usd.balanceOf(CAT), 400e6, "cat all back"); eq(usd.balanceOf(TEAM), 300e6, "team");
    }
    function test_sealed_cannot_change_bid() public {
        bid(ANA, 5e6, 60e18, 400e6); vm.warp(T0 + 1 hours); vm.prank(ANA); vm.expectRevert(SealedSale.WrongSeal.selector); a.open(1e6, 60e18, "x");
    }
    function test_sealed_no_show_pays_five_percent() public {
        bid(ANA, 5e6, 60e18, 400e6); vm.warp(T0 + 3 hours); a.clear(); a.collect(ANA); eq(usd.balanceOf(ANA), 380e6, "95%");
    }

    // --- extras ---
    function test_share_by_stake() public {
        RevenueShare r = new RevenueShare(IERC20(address(tok)), IERC20(address(usd)));
        tok.mint(ANA, 3); tok.mint(BEN, 1); usd.mint(address(this), 100); usd.approve(address(r), 100);
        vm.startPrank(ANA); tok.approve(address(r), 3); r.stake(3); vm.stopPrank(); vm.startPrank(BEN); tok.approve(address(r), 1); r.stake(1); vm.stopPrank();
        r.share(100); vm.prank(ANA); r.collect(); vm.prank(BEN); r.collect(); eq(usd.balanceOf(ANA), 75, "3/4"); eq(usd.balanceOf(BEN), 25, "1/4");
    }
    function test_bloom_cannot_move() public {
        Bloom b = new Bloom(); vm.prank(ANA); b.grow(); require(bytes(b.tokenURI(uint160(ANA))).length > 500, "drawn");
        vm.prank(ANA); vm.expectRevert(Bloom.CannotMove.selector); b.transferFrom(ANA, BEN, uint160(ANA)); vm.prank(ANA); b.cut();
    }
    function test_only_creator_posts() public { Updates u = new Updates(); vm.prank(TEAM); u.post(address(this), "hi"); vm.expectRevert(Updates.NotCreator.selector); u.post(address(this), "hi"); }
    function test_buyback_once_a_day() public {
        LaunchPool p = new LaunchPool(IERC20(address(tok)), IERC20(address(usd)), address(this), TEAM, 100, 30, 1 days);
        tok.mint(address(this), 1_000e6); usd.mint(address(this), 1_000e6); tok.approve(address(p), 1_000e6); usd.approve(address(p), 1_000e6); p.open(1_000e6, 1_000e6);
        DailyBuyback b = new DailyBuyback(IERC20(address(tok)), IERC20(address(usd)), IPool(address(p)), address(this)); usd.mint(address(b), 500e6);
        b.buy(1); eq(usd.balanceOf(address(b)), 490e6, "1% of the pool"); vm.expectRevert(DailyBuyback.DoneToday.selector); b.buy(1);
        vm.prank(BEN); vm.expectRevert(DailyBuyback.NotKeeper.selector); b.buy(1);
    }
}
