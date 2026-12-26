// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

/// @notice Keeps the fingerprint of a token check at the time somebody bought.
contract CheckLog {
    event Kept(address indexed who, address indexed token, bytes32 indexed fingerprint, uint256 time);
    function keep(address token, bytes32 fingerprint) external { emit Kept(msg.sender, token, fingerprint, block.timestamp); }
}

interface ICreated { function creator() external view returns (address); }

/// @notice News that only the wallet that made the token can post.
contract Updates {
    event Posted(address indexed token, address indexed creator, string text);
    error NotCreator();
    error BadLength();

    function post(address token, string calldata text) external {
        if (ICreated(token).creator() != msg.sender) revert NotCreator();
        if (bytes(text).length == 0 || bytes(text).length > 560) revert BadLength();
        emit Posted(token, msg.sender, text);
    }
}

/// @notice Stake a token, share the money that is sent in. No promise of any income.
contract RevenueShare is ReentrancyGuard {
    using SafeERC20 for IERC20;
    IERC20 public immutable token;
    IERC20 public immutable money;
    uint256 public staked;
    uint256 public perToken;   // scaled by 1e36
    mapping(address => uint256) public stakeOf;
    mapping(address => uint256) private _seen;
    mapping(address => uint256) private _owed;

    error Nothing();

    constructor(IERC20 t, IERC20 m) { (token, money) = (t, m); }

    function owed(address who) public view returns (uint256) {
        return _owed[who] + stakeOf[who] * (perToken - _seen[who]) / 1e36;
    }

    modifier book() { _owed[msg.sender] = owed(msg.sender); _seen[msg.sender] = perToken; _; }

    function share(uint256 amount) external nonReentrant {
        if (staked == 0 || amount == 0) revert Nothing();
        perToken += amount * 1e36 / staked;
        money.safeTransferFrom(msg.sender, address(this), amount);
    }

    function stake(uint256 amount) external nonReentrant book {
        if (amount == 0) revert Nothing();
        stakeOf[msg.sender] += amount;
        staked += amount;
        token.safeTransferFrom(msg.sender, address(this), amount);
    }

    function unstake(uint256 amount) external nonReentrant book {
        stakeOf[msg.sender] -= amount;
        staked -= amount;
        token.safeTransfer(msg.sender, amount);
    }

    function collect() external nonReentrant book {
        uint256 v = _owed[msg.sender];
        if (v == 0) revert Nothing();
        _owed[msg.sender] = 0;
        money.safeTransfer(msg.sender, v);
    }
}

interface IPool {
    function swap(bool buy, uint256 amountIn, uint256 minOut, uint256 deadline) external returns (uint256);
    function reserveToken() external view returns (uint256);
    function reserveMoney() external view returns (uint256);
}

/// @notice Spends a fixed part of its money once a day and burns what it buys.
/// @dev The daily size is capped at 1% of the pool. The keeper sets the lowest amount it accepts.
contract DailyBuyback is ReentrancyGuard {
    using SafeERC20 for IERC20;
    address public constant BURN = address(0xdEaD);
    IERC20 public immutable token;
    IERC20 public immutable money;
    IPool public immutable pool;
    address public immutable keeper;
    uint256 public lastDay;
    uint256 public burned;

    event Bought(uint256 day, uint256 spent, uint256 burned);
    error NotKeeper();
    error DoneToday();

    constructor(IERC20 t, IERC20 m, IPool p, address k) { (token, money, pool, keeper) = (t, m, p, k); }

    function buy(uint256 minOut) external nonReentrant {
        if (msg.sender != keeper) revert NotKeeper();
        uint256 day = block.timestamp / 1 days;
        if (day == lastDay) revert DoneToday();
        lastDay = day;
        uint256 spend = money.balanceOf(address(this)) / 10;
        uint256 cap = pool.reserveMoney() / 100;
        if (spend > cap) spend = cap;
        money.forceApprove(address(pool), spend);
        uint256 out = pool.swap(true, spend, minOut, block.timestamp);
        burned += out;
        token.safeTransfer(BURN, out);
        emit Bought(day, spend, out);
    }
}

/// @notice A wallet's bloom, drawn by the contract. One per wallet, free, and it cannot be moved or sold.
contract Bloom is ERC721 {
    using Strings for uint256;
    error CannotMove();
    constructor() ERC721("Melora Bloom", "BLOOM") {}

    function grow() external { _mint(msg.sender, uint256(uint160(msg.sender))); }
    function cut() external { _burn(uint256(uint160(msg.sender))); }

    function _update(address to, uint256 id, address auth) internal override returns (address from) {
        from = super._update(to, id, auth);
        if (from != address(0) && to != address(0)) revert CannotMove();
    }

    function svg(uint256 id) public pure returns (string memory) {
        uint256 h = uint256(keccak256(abi.encode(id)));
        uint256 n = 7 + h % 9;
        uint256 w = 18 + (h >> 8) % 12;
        string[3] memory ink = ["#F3FBFD", "#BFE6F2", "#4BBFE2"];
        bytes memory petals;
        for (uint256 i; i < n; i++) {
            petals = abi.encodePacked(petals, '<rect x="', (200 - w / 2).toString(), '" y="40" width="', w.toString(),
                '" height="110" rx="9" fill="', ink[(h >> (16 + i * 2)) % 3], '" transform="rotate(', (i * 360 / n).toString(), ' 200 200)"/>');
        }
        return string(abi.encodePacked('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#04181C"/>', petals, "</svg>"));
    }

    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        bytes memory json = abi.encodePacked('{"name":"Bloom of ', Strings.toHexString(address(uint160(id))),
            '","description":"Drawn from a wallet address. It has no price and cannot be sold.","image":"data:image/svg+xml;base64,', Base64.encode(bytes(svg(id))), '"}');
        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(json)));
    }
}
