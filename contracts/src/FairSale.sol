// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Guard} from "./Guard.sol";
import {LaunchPool} from "./LaunchPool.sol";

/// @notice One price for everyone. Buyers put money in, may take it out until the close,
/// and after the close each gets the same price per token plus the unused part back.
contract FairSale is Guard, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant RETURN_WINDOW = 7 days;
    uint256 public constant RETURN_BPS = 6_000;  // 60% comes back when tokens are returned
    uint256 public constant POOL_BPS = 2_000;    // 20% opens the market
    uint256 public constant FEE_BPS = 100;       // 1% to Melora, only when a sale works
    uint256 public constant EXTEND = 10 minutes;
    uint256 public constant MAX_EXTENDS = 6;
    uint256 public constant GIVE_UP = 3 days;    // unsettled this long: everyone can get a full refund

    enum Phase { Waiting, Open, Closed, Settled, Cancelled }

    struct Config {
        IERC20 token;
        IERC20 money;
        address creator;
        address feeTo;
        uint256 supply;
        uint256 minRaise;
        uint256 maxRaise;
        uint64 opens;
        uint64 closes;
    }

    Config private _c;
    LaunchPool public pool;
    address public vault;
    address private immutable _setup;

    uint64 public closes;
    uint64 public settledAt;
    uint8 public extends_;
    bool public cancelled;
    bool public reserveSent;
    uint256 public total;     // everything put in
    uint256 public raised;    // what the sale keeps
    uint256 public returnedPaid;
    uint256 public returnedWeight;
    uint256 public buyers;
    mapping(address => uint256) public inOf;
    mapping(address => bool) public claimed;
    mapping(address => bool) public returned;

    event Joined(address indexed who, uint256 amount, uint256 total);
    event Left(address indexed who, uint256 amount, uint256 total);
    event Decision(Light light, uint256 gapBps, uint256 blockNumber, string what);
    event Settled(uint256 total, uint256 raised, uint256 supply);
    event Cancelled(string why);
    event Claimed(address indexed who, uint256 tokens, uint256 refund);
    event Returned(address indexed who, uint256 tokens, uint256 money);

    error WrongPhase(Phase now_);
    error Zero();
    error DataNotReady();
    error DataIsFine();
    error AlreadyDone();
    error BadConfig();
    error TooLate();

    constructor(Config memory c, GuardConfig memory g, address setup) {
        if (c.supply == 0 || c.minRaise < 10_000 || c.maxRaise < c.minRaise || c.opens < block.timestamp
            || c.closes < c.opens + 10 minutes || c.closes > c.opens + 14 days || c.creator == address(0) || c.feeTo == address(0)) revert BadConfig();
        _setGuard(g);
        _c = c;
        closes = c.closes;
        _setup = setup;
    }

    function connect(LaunchPool pool_, address vault_) external {
        if (msg.sender != _setup || address(pool) != address(0)) revert AlreadyDone();
        (pool, vault) = (pool_, vault_);
    }

    function config() external view returns (Config memory) { return _c; }
    function creator() external view returns (address) { return _c.creator; }

    function phase() public view returns (Phase) {
        if (cancelled) return Phase.Cancelled;
        if (settledAt != 0) return Phase.Settled;
        if (block.timestamp < _c.opens) return Phase.Waiting;
        return block.timestamp < closes ? Phase.Open : Phase.Closed;
    }

    modifier only(Phase p) {
        Phase n = phase();
        if (n != p) revert WrongPhase(n);
        _;
    }

    // --- while open -------------------------------------------------------

    function join(uint256 amount) external nonReentrant only(Phase.Open) {
        if (amount == 0) revert Zero();
        if (inOf[msg.sender] == 0) buyers++;
        inOf[msg.sender] += amount;
        total += amount;
        _c.money.safeTransferFrom(msg.sender, address(this), amount);
        emit Joined(msg.sender, amount, total);
    }

    /// @notice Change your mind. Works until the close, whatever the lights say.
    function leave(uint256 amount) external nonReentrant only(Phase.Open) {
        if (amount == 0) revert Zero();
        inOf[msg.sender] -= amount;
        if (inOf[msg.sender] == 0) buyers--;
        total -= amount;
        _c.money.safeTransfer(msg.sender, amount);
        emit Left(msg.sender, amount, total);
    }

    // --- the close --------------------------------------------------------

    /// @notice Sets the price. Refuses while Hyperliquid data is old or the two prices
    /// are far apart. When they drift a little, the sale waits ten minutes first.
    function settle() external nonReentrant only(Phase.Closed) {
        if (total < _c.minRaise) return _cancel("Minimum not reached");
        Light l = light();
        if (l == Light.Stop || (l == Light.Slow && block.timestamp < closes + EXTEND)) revert DataNotReady();
        (, uint256 gap) = gapBps();
        emit Decision(l, gap, block.number, "Price set");

        settledAt = uint64(block.timestamp);
        raised = total < _c.maxRaise ? total : _c.maxRaise;
        uint256 fee = raised * FEE_BPS / 10_000;
        uint256 toPool = raised * POOL_BPS / 10_000;
        uint256 reserve = raised * RETURN_BPS / 10_000;
        uint256 poolTokens = _c.supply * POOL_BPS / 10_000; // opens at the sale price

        _c.token.forceApprove(address(pool), poolTokens);
        _c.money.forceApprove(address(pool), toPool);
        pool.open(poolTokens, toPool);
        _c.money.safeTransfer(_c.feeTo, fee);
        _c.money.safeTransfer(vault, raised - fee - toPool - reserve);
        emit Settled(total, raised, _c.supply);
    }

    /// @notice When data is old at the close, anyone can give the sale ten more minutes.
    function extend() external only(Phase.Closed) {
        if (total < _c.minRaise || extends_ == MAX_EXTENDS) revert TooLate();
        if (light() != Light.Stop) revert DataIsFine();
        extends_++;
        closes = uint64(block.timestamp + EXTEND);
        (, uint256 gap) = gapBps();
        emit Decision(Light.Stop, gap, block.number, "Close moved by ten minutes");
    }

    /// @notice If a sale cannot settle for three days, everyone gets everything back.
    function giveUp() external only(Phase.Closed) {
        if (block.timestamp < closes + GIVE_UP) revert DataNotReady();
        _cancel("Not settled in three days");
    }

    /// @notice The creator can stop a sale, which only ever sends money back to buyers.
    function stop() external {
        Phase p = phase();
        if (msg.sender != _c.creator || p == Phase.Settled || p == Phase.Cancelled) revert WrongPhase(p);
        _cancel("Stopped by the creator");
    }

    function _cancel(string memory why) private {
        cancelled = true;
        _c.token.safeTransfer(_c.creator, _c.token.balanceOf(address(this)));
        emit Cancelled(why);
    }

    // --- after ------------------------------------------------------------

    /// @return tokens What the buyer gets. @return refund Unused money.
    function resultOf(address who) public view returns (uint256 tokens, uint256 refund) {
        uint256 v = inOf[who];
        if (cancelled) return (0, v);
        if (settledAt == 0 || v == 0) return (0, 0);
        return (v * _c.supply / total, v - paidOf(who));
    }

    /// @dev Rounded up, so the refunds never add up to more than what is there.
    function paidOf(address who) public view returns (uint256) {
        if (settledAt == 0) return 0;
        uint256 v = inOf[who];
        uint256 p = (v * raised + total - 1) / total;
        return p > v ? v : p;
    }

    /// @notice Say over the milestones. Buyers who returned their tokens have none.
    function weightOf(address who) external view returns (uint256) { return returned[who] ? 0 : paidOf(who); }
    function weightTotal() external view returns (uint256) { return raised - returnedWeight; }

    /// @notice Anyone can press it for a buyer. It always pays the buyer.
    function claim(address who) external nonReentrant {
        if (settledAt == 0 && !cancelled) revert WrongPhase(phase());
        if (claimed[who] || inOf[who] == 0) revert AlreadyDone();
        claimed[who] = true;
        (uint256 tokens, uint256 refund) = resultOf(who);
        if (tokens != 0) _c.token.safeTransfer(who, tokens);
        if (refund != 0) _c.money.safeTransfer(who, refund);
        emit Claimed(who, tokens, refund);
    }

    /// @notice Give all bought tokens back within seven days and get 60% of the price paid.
    function returnTokens() external nonReentrant {
        if (settledAt == 0 || block.timestamp >= settledAt + RETURN_WINDOW) revert TooLate();
        if (!claimed[msg.sender] || returned[msg.sender]) revert AlreadyDone();
        returned[msg.sender] = true;
        returnedWeight += paidOf(msg.sender);
        (uint256 tokens,) = resultOf(msg.sender);
        uint256 paid = inOf[msg.sender] * raised / total; // rounded down here
        uint256 back = paid * RETURN_BPS / 10_000;
        returnedPaid += back;
        _c.token.safeTransferFrom(msg.sender, address(this), tokens);
        _c.money.safeTransfer(msg.sender, back);
        emit Returned(msg.sender, tokens, back);
    }

    /// @notice After seven days the untouched reserve moves to the milestones.
    function sendReserve() external nonReentrant {
        if (settledAt == 0 || block.timestamp < settledAt + RETURN_WINDOW) revert WrongPhase(phase());
        if (reserveSent) revert AlreadyDone();
        reserveSent = true;
        _c.money.safeTransfer(vault, raised * RETURN_BPS / 10_000 - returnedPaid);
    }
}
