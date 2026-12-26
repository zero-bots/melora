// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Sealed bids, one price. Bids stay hidden until everyone's time to bid is over.
/// The deposit is public, the bid under it is not. A bid that is never opened gets its deposit back
/// minus 5%, so walking away has a cost.
/// @dev Prices are money per whole token (1e18). Bids are kept in a list sorted by price, 200 at most.
contract SealedSale is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant MAX_BIDS = 200;
    uint256 public constant NO_SHOW_BPS = 500;

    IERC20 public immutable token;
    IERC20 public immutable money;
    address public immutable creator;
    uint256 public immutable supply;
    uint256 public immutable floor;
    uint64 public immutable bidEnd;
    uint64 public immutable openEnd;

    struct Bid { bytes32 seal; uint128 deposit; uint128 price; uint128 amount; uint128 won; bool opened; bool done; }

    mapping(address => Bid) public bids;
    address[] private _sorted;  // best price first
    uint256 public bidders;
    uint256 public price;
    uint256 public sold;
    bool public cleared;
    uint256 public income;
    bool public swept;

    event Sealed(address indexed who, uint256 deposit);
    event Opened(address indexed who, uint256 price, uint256 amount);
    event Cleared(uint256 price, uint256 sold);

    error NotNow();
    error Nothing();
    error Full();
    error WrongSeal();
    error DepositTooSmall();
    error BadConfig();

    constructor(IERC20 t, IERC20 m, address creator_, uint256 supply_, uint256 floor_, uint64 bidEnd_, uint64 openEnd_) {
        if (supply_ == 0 || floor_ == 0 || bidEnd_ <= block.timestamp || openEnd_ < bidEnd_ + 1 hours) revert BadConfig();
        (token, money, creator, supply, floor, bidEnd, openEnd) = (t, m, creator_, supply_, floor_, bidEnd_, openEnd_);
    }

    function sealOf(address who, uint128 price_, uint128 amount, bytes32 salt) public view returns (bytes32) {
        return keccak256(abi.encode(address(this), block.chainid, who, price_, amount, salt));
    }

    function bid(bytes32 seal, uint128 deposit) external nonReentrant {
        if (block.timestamp >= bidEnd) revert NotNow();
        if (deposit == 0 || seal == 0 || bids[msg.sender].seal != 0) revert Nothing();
        if (bidders == MAX_BIDS) revert Full();
        bidders++;
        bids[msg.sender] = Bid(seal, deposit, 0, 0, 0, false, false);
        money.safeTransferFrom(msg.sender, address(this), deposit);
        emit Sealed(msg.sender, deposit);
    }

    function open(uint128 price_, uint128 amount, bytes32 salt) external {
        if (block.timestamp < bidEnd || block.timestamp >= openEnd) revert NotNow();
        Bid storage b = bids[msg.sender];
        if (b.seal == 0 || b.opened) revert Nothing();
        if (b.seal != sealOf(msg.sender, price_, amount, salt)) revert WrongSeal();
        if (_cost(amount, price_) > b.deposit) revert DepositTooSmall();
        (b.opened, b.price, b.amount) = (true, price_, amount);
        emit Opened(msg.sender, price_, amount);
        if (price_ < floor || amount == 0) return;
        _sorted.push(msg.sender);
        for (uint256 i = _sorted.length - 1; i > 0 && bids[_sorted[i - 1]].price < price_; i--) {
            (_sorted[i], _sorted[i - 1]) = (_sorted[i - 1], msg.sender);
        }
    }

    /// @notice Everyone who won pays the lowest winning price.
    function clear() external {
        if (block.timestamp < openEnd || cleared) revert NotNow();
        cleared = true;
        uint256 left = supply;
        for (uint256 i; i < _sorted.length && left != 0; i++) {
            Bid storage b = bids[_sorted[i]];
            uint256 w = b.amount < left ? b.amount : left;
            b.won = uint128(w);
            left -= w;
            price = b.price;
        }
        sold = supply - left;
        emit Cleared(price, sold);
    }

    /// @notice Anyone can press it for a bidder. It always pays the bidder.
    function collect(address who) external nonReentrant {
        Bid storage b = bids[who];
        if (!cleared || b.seal == 0 || b.done) revert Nothing();
        b.done = true;
        uint256 cost = b.opened ? _cost(b.won, price) : b.deposit * NO_SHOW_BPS / 10_000;
        if (b.won != 0) token.safeTransfer(who, b.won);
        income += cost;
        money.safeTransfer(who, b.deposit - cost);
    }

    /// @notice Money that buyers have settled goes to the creator, unsold tokens too.
    function sweep() external nonReentrant {
        if (!cleared) revert NotNow();
        uint256 v = income;
        income = 0;
        if (v != 0) money.safeTransfer(creator, v);
        if (!swept) {
            swept = true;
            if (supply > sold) token.safeTransfer(creator, supply - sold);
        }
    }

    function _cost(uint256 amount, uint256 p) private pure returns (uint256) { return (amount * p + 1e18 - 1) / 1e18; }
}
