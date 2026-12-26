// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/// @notice Fixed supply token with one optional rule: a cap on what a wallet may receive.
/// Selling is never blocked. Raising the cap is instant, lowering it waits two days in public.
contract LaunchToken is ERC20, ERC20Permit {
    uint256 public constant NOTICE = 2 days;

    address public immutable creator;
    uint64 public immutable rulesEnd;      // after this the cap is gone for good
    uint16 public maxWalletBps;            // 0 means no cap
    uint16 public nextBps;
    uint64 public nextAt;
    mapping(address => bool) public exempt;
    address public immutable setup;
    address public sale;                   // what buyers claim is never capped

    event CapChanged(uint16 bps);
    event CapScheduled(uint16 bps, uint64 at);

    error NotCreator();
    error AboveCap(uint256 balance, uint256 cap);
    error TooSoon();
    error BadCap();

    constructor(string memory n, string memory s, uint256 supply, address creator_, uint16 capBps, uint64 rulesEnd_, address setup_)
        ERC20(n, s) ERC20Permit(n)
    {
        if (capBps > 10_000 || (capBps != 0 && capBps < 50)) revert BadCap();
        creator = creator_;
        rulesEnd = rulesEnd_;
        maxWalletBps = capBps;
        setup = setup_;
        exempt[setup_] = true;
        _mint(setup_, supply);
    }

    /// @notice The factory names the sale and the pool, once.
    function seal(address sale_, address pool) external {
        if (sale != address(0) || msg.sender != setup) revert NotCreator();
        sale = sale_;
        exempt[sale_] = exempt[pool] = exempt[creator] = true;
    }

    function setCap(uint16 bps) external {
        if (msg.sender != creator) revert NotCreator();
        if (bps > 10_000 || (bps != 0 && bps < 50)) revert BadCap();
        bool looser = bps == 0 || (maxWalletBps != 0 && bps >= maxWalletBps);
        if (looser) {
            maxWalletBps = bps;
            nextAt = 0;
            emit CapChanged(bps);
        } else {
            nextBps = bps;
            nextAt = uint64(block.timestamp + NOTICE);
            emit CapScheduled(bps, nextAt);
        }
    }

    function applyCap() external {
        if (nextAt == 0 || block.timestamp < nextAt) revert TooSoon();
        maxWalletBps = nextBps;
        nextAt = 0;
        emit CapChanged(nextBps);
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (to == address(0) || from == sale || exempt[to] || maxWalletBps == 0 || block.timestamp >= rulesEnd) return;
        uint256 cap = totalSupply() * maxWalletBps / 10_000;
        if (balanceOf(to) > cap) revert AboveCap(balanceOf(to), cap);
    }
}
