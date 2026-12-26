// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EL1} from "./EL1.sol";

/// @notice Money stays on Hyperliquid until the share is known.
/// 1. Pledge an amount, nothing moves. 2. After the close, balances on HyperCore are read and a pledge counts
/// only as far as there is money behind it. 3. Everyone pays the same price for the same share, or drops out.
/// @dev Known limit: a balance moved between two wallets while the check runs can count twice.
/// The check window is short to make that hard. It is not solved, see LIMITS.md.
contract PledgeSale is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_READS = 32;
    uint256 public constant PAY_WINDOW = 1 days;

    struct Config {
        IERC20 token;
        IERC20 money;        // 6 decimals
        address creator;
        uint256 supply;
        uint256 minRaise;
        uint256 maxRaise;
        uint64 opens;
        uint64 closes;
        uint64 checkSeconds;
        uint64 maxAgeMs;
        uint64 coreToken;    // spot token index on HyperCore
        uint8 coreDecimals;  // its decimals there, 8 for USDC
    }

    Config public c;
    uint256 public counted;
    uint256 public paid;
    uint64 public checkFrom;
    mapping(address => uint256) public pledgeOf;
    mapping(address => uint256) public countedOf;
    mapping(address => bool) public checked;
    mapping(address => uint256) public paidOf;
    mapping(address => bool) public took;
    bool public swept;

    event Pledged(address indexed who, uint256 amount);
    event Checked(address indexed who, uint256 pledge, uint256 balance, uint256 counted);
    event Paid(address indexed who, uint256 amount);
    event Took(address indexed who, uint256 tokens, uint256 money);

    error NotNow();
    error DataNotReady();
    error TooMany();
    error Nothing();
    error BadConfig();

    constructor(Config memory c_) {
        if (c_.supply == 0 || c_.minRaise == 0 || c_.maxRaise < c_.minRaise || c_.opens >= c_.closes || c_.checkSeconds == 0
            || c_.checkSeconds > 1 hours || c_.maxAgeMs == 0 || c_.coreDecimals < 6 || c_.coreDecimals > 18) revert BadConfig();
        c = c_;
    }

    function pledge(uint256 amount) external {
        if (block.timestamp < c.opens || block.timestamp >= c.closes) revert NotNow();
        pledgeOf[msg.sender] = amount;
        emit Pledged(msg.sender, amount);
    }

    function balance(address who) public view returns (uint256) {
        return EL1.spot(who, c.coreToken) / 10 ** (c.coreDecimals - 6);
    }

    /// @notice Anyone may run it. One transaction can declare at most 32 reads.
    function check(address[] calldata who) external {
        if (block.timestamp < c.closes) revert NotNow();
        if (who.length > MAX_READS) revert TooMany();
        if (checkFrom == 0) checkFrom = uint64(block.timestamp);
        if (block.timestamp > checkFrom + c.checkSeconds) revert NotNow();
        if (!EL1.live(c.maxAgeMs)) revert DataNotReady();
        for (uint256 i; i < who.length; i++) {
            address w = who[i];
            uint256 p = pledgeOf[w];
            if (checked[w] || p == 0) continue;
            checked[w] = true;
            uint256 b = balance(w);
            uint256 v = p < b ? p : b;
            countedOf[w] = v;
            counted += v;
            emit Checked(w, p, b, v);
        }
    }

    function payFrom() public view returns (uint256) {
        return checkFrom == 0 ? type(uint256).max : uint256(checkFrom) + c.checkSeconds;
    }

    function dueOf(address who) public view returns (uint256) {
        if (counted <= c.maxRaise) return countedOf[who];
        return countedOf[who] * c.maxRaise / counted;
    }

    function pay() external nonReentrant {
        uint256 from = payFrom();
        if (from == type(uint256).max || block.timestamp <= from || block.timestamp > from + PAY_WINDOW) revert NotNow();
        uint256 due = dueOf(msg.sender);
        if (due == 0 || paidOf[msg.sender] != 0) revert Nothing();
        paidOf[msg.sender] = due;
        paid += due;
        c.money.safeTransferFrom(msg.sender, address(this), due);
        emit Paid(msg.sender, due);
    }

    function _over() private view returns (bool) {
        uint256 from = payFrom();
        return from != type(uint256).max && block.timestamp > from + PAY_WINDOW;
    }

    function worked() public view returns (bool) { return paid >= c.minRaise; }

    /// @notice Tokens when the sale worked, the money back when it did not.
    function take() external nonReentrant {
        if (!_over()) revert NotNow();
        uint256 v = paidOf[msg.sender];
        if (v == 0 || took[msg.sender]) revert Nothing();
        took[msg.sender] = true;
        if (worked()) {
            uint256 tokens = v * c.supply / _goal();
            c.token.safeTransfer(msg.sender, tokens);
            emit Took(msg.sender, tokens, 0);
        } else {
            c.money.safeTransfer(msg.sender, v);
            emit Took(msg.sender, 0, v);
        }
    }

    /// @dev The price is fixed by the check, so people who do not pay cannot change it.
    function _goal() private view returns (uint256) { return counted < c.maxRaise ? counted : c.maxRaise; }

    /// @notice Money of a sale that worked, and tokens nobody paid for, go to the creator.
    function sweep() external nonReentrant {
        bool dead = checkFrom == 0 && block.timestamp > c.closes + 3 days;
        if ((!_over() && !dead) || swept) revert NotNow();
        swept = true;
        if (worked()) {
            c.token.safeTransfer(c.creator, c.supply - (paid * c.supply + _goal() - 1) / _goal());
            c.money.safeTransfer(c.creator, paid);
        } else {
            c.token.safeTransfer(c.creator, c.token.balanceOf(address(this)));
        }
    }
}
