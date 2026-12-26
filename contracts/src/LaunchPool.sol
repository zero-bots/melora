// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice First market for a launched token. x * y = k.
/// There is no function that takes liquidity out, so the lock needs no promise.
/// The fee starts high and falls in a straight line, which makes sniping the open expensive.
contract LaunchPool is ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    IERC20 public immutable money;
    address public immutable seeder;
    address public immutable creator;
    uint16 public immutable startFeeBps;
    uint16 public immutable endFeeBps;
    uint32 public immutable feeFall;

    uint64 public openedAt;
    uint256 public reserveToken;
    uint256 public reserveMoney;
    uint256 public creatorOwed;
    uint256 public creatorPaid;

    event Opened(uint256 token, uint256 money);
    event Swap(address indexed who, bool buy, uint256 amountIn, uint256 amountOut, uint256 fee);

    error NotSeeder();
    error AlreadyOpen();
    error NotOpen();
    error Late();
    error TooLittle(uint256 out, uint256 min);
    error Zero();
    error BadFee();

    constructor(IERC20 t, IERC20 m, address seeder_, address creator_, uint16 startFee, uint16 endFee, uint32 fall) {
        if (startFee > 2_000 || endFee > startFee || fall == 0) revert BadFee();
        (token, money, seeder, creator) = (t, m, seeder_, creator_);
        (startFeeBps, endFeeBps, feeFall) = (startFee, endFee, fall);
    }

    function open(uint256 tokenIn, uint256 moneyIn) external {
        if (msg.sender != seeder) revert NotSeeder();
        if (openedAt != 0) revert AlreadyOpen();
        if (tokenIn == 0 || moneyIn == 0) revert Zero();
        openedAt = uint64(block.timestamp);
        (reserveToken, reserveMoney) = (tokenIn, moneyIn);
        token.safeTransferFrom(msg.sender, address(this), tokenIn);
        money.safeTransferFrom(msg.sender, address(this), moneyIn);
        emit Opened(tokenIn, moneyIn);
    }

    function feeBps() public view returns (uint256) {
        if (openedAt == 0) return startFeeBps;
        uint256 t = block.timestamp - openedAt;
        if (t >= feeFall) return endFeeBps;
        return startFeeBps - uint256(startFeeBps - endFeeBps) * t / feeFall;
    }

    /// @notice Fees are always taken in money, from what goes in on a buy and from what comes out on a sale.
    function quote(bool buy, uint256 amountIn) public view returns (uint256 out, uint256 fee) {
        if (openedAt == 0) revert NotOpen();
        if (buy) {
            fee = (amountIn * feeBps() + 9_999) / 10_000;
            uint256 net = amountIn - fee;
            out = net * reserveToken / (reserveMoney + net);
        } else {
            uint256 gross = amountIn * reserveMoney / (reserveToken + amountIn);
            fee = (gross * feeBps() + 9_999) / 10_000;
            out = gross - fee;
        }
    }

    function swap(bool buy, uint256 amountIn, uint256 minOut, uint256 deadline) external nonReentrant returns (uint256 out) {
        if (block.timestamp > deadline) revert Late();
        uint256 fee;
        (out, fee) = quote(buy, amountIn);
        if (out == 0) revert Zero();
        if (out < minOut) revert TooLittle(out, minOut);
        uint256 cut = fee / 2; // half to the creator, half stays in the pool for good
        creatorOwed += cut;
        if (buy) {
            reserveMoney += amountIn - cut;
            reserveToken -= out;
            money.safeTransferFrom(msg.sender, address(this), amountIn);
            token.safeTransfer(msg.sender, out);
        } else {
            reserveToken += amountIn;
            reserveMoney -= out + cut;
            token.safeTransferFrom(msg.sender, address(this), amountIn);
            money.safeTransfer(msg.sender, out);
        }
        emit Swap(msg.sender, buy, amountIn, out, fee);
    }

    function payCreator() external nonReentrant {
        uint256 v = creatorOwed;
        creatorOwed = 0;
        creatorPaid += v;
        money.safeTransfer(creator, v);
    }
}
