// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface ISale {
    function weightOf(address buyer) external view returns (uint256);
    function weightTotal() external view returns (uint256);
    function reserveSent() external view returns (bool);
    function creator() external view returns (address);
}

/// @notice The project's money, opened in steps. Buyers can object to the next step.
/// When buyers who paid more than half of the raise object, the rest goes back to all buyers.
contract Milestones {
    using SafeERC20 for IERC20;

    ISale public immutable sale;
    IERC20 public immutable money;
    uint64[] public opensAt;
    uint256 public next;
    uint256 public objections;
    bool public stopped;
    uint256 public pot;     // left over when stopped
    mapping(uint256 => mapping(address => bool)) public objected;
    mapping(address => bool) public refunded;

    event Released(uint256 indexed step, uint256 amount);
    event Objected(uint256 indexed step, address indexed buyer, uint256 weight);
    event Stopped(uint256 pot);

    error TooSoon();
    error Done();
    error IsStopped();
    error NotStopped();
    error NothingHere();
    error BadDates();

    constructor(ISale sale_, IERC20 money_, uint64[] memory dates) {
        if (dates.length == 0 || dates.length > 12) revert BadDates();
        for (uint256 i = 1; i < dates.length; i++) if (dates[i] <= dates[i - 1]) revert BadDates();
        (sale, money, opensAt) = (sale_, money_, dates);
    }

    function steps() external view returns (uint256) { return opensAt.length; }

    /// @notice Anyone may press this. The money can only go to the creator.
    function release() external {
        if (stopped) revert IsStopped();
        uint256 i = next;
        if (i == opensAt.length) revert Done();
        if (!sale.reserveSent() || block.timestamp < opensAt[i]) revert TooSoon();
        uint256 amount = money.balanceOf(address(this)) / (opensAt.length - i);
        next = i + 1;
        objections = 0;
        emit Released(i, amount);
        money.safeTransfer(sale.creator(), amount);
    }

    function object() external {
        if (stopped) revert IsStopped();
        if (next == opensAt.length) revert Done();
        if (!sale.reserveSent()) revert TooSoon(); // nobody can return tokens any more
        uint256 w = sale.weightOf(msg.sender);
        if (w == 0 || objected[next][msg.sender]) revert NothingHere();
        objected[next][msg.sender] = true;
        objections += w;
        emit Objected(next, msg.sender, w);
        if (objections * 2 > sale.weightTotal()) {
            stopped = true;
            pot = money.balanceOf(address(this));
            emit Stopped(pot);
        }
    }

    function takeBack() external returns (uint256 v) {
        if (!stopped) revert NotStopped();
        if (refunded[msg.sender]) revert NothingHere();
        refunded[msg.sender] = true;
        v = pot * sale.weightOf(msg.sender) / sale.weightTotal();
        if (v == 0) revert NothingHere();
        money.safeTransfer(msg.sender, v);
    }
}
