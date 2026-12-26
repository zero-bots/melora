// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {FairSale} from "./FairSale.sol";
import {Guard} from "./Guard.sol";
import {LaunchPool} from "./LaunchPool.sol";
import {LaunchToken} from "./LaunchToken.sol";
import {Milestones, ISale} from "./Milestones.sol";


/// @dev Each part has its own maker, because one contract with all the code would be over the size limit.
contract TokenMaker {
    function make(string calldata n, string calldata s, uint256 supply, address creator, uint16 cap, uint64 end) external returns (LaunchToken) {
        return new LaunchToken(n, s, supply, creator, cap, end, msg.sender);
    }
}

contract SaleMaker {
    function make(FairSale.Config calldata c, Guard.GuardConfig calldata g) external returns (FairSale) {
        return new FairSale(c, g, msg.sender);
    }
}

contract MarketMaker {
    function pool(IERC20 t, IERC20 m, address sale, address creator, uint16 startFee, uint32 fall) external returns (LaunchPool) {
        return new LaunchPool(t, m, sale, creator, startFee, 30, fall);
    }

    function vault(ISale sale, IERC20 m, uint64[] calldata dates) external returns (Milestones) {
        return new Milestones(sale, m, dates);
    }
}

/// @notice Makes the token, the sale, the pool and the milestones in one transaction and keeps the list.
contract SaleFactory {
    struct Order {
        string name;
        string symbol;
        uint256 supply;      // tokens sold; 20% more goes to the pool
        uint256 teamSupply;  // shown to buyers before they join
        uint256 minRaise;
        uint256 maxRaise;
        uint64 opens;
        uint64 closes;
        uint16 capBps;
        uint32 capDays;
        uint16 startFeeBps;
        uint32 feeFall;
        uint32[] stepDays;   // milestone dates, days after the close
    }

    TokenMaker private immutable _tokens;
    SaleMaker private immutable _sales;
    MarketMaker private immutable _markets;
    IERC20 public immutable money;
    address public immutable feeTo;
    Guard.GuardConfig private _guard;
    FairSale[] public sales;

    event Created(FairSale indexed sale, address indexed creator, LaunchToken token, LaunchPool pool, Milestones vault);

    constructor(IERC20 money_, address feeTo_, Guard.GuardConfig memory g, TokenMaker t, SaleMaker s, MarketMaker m) {
        (_tokens, _sales, _markets) = (t, s, m);
        (money, feeTo, _guard) = (money_, feeTo_, g);
    }

    function count() external view returns (uint256) { return sales.length; }

    function create(Order calldata o) external returns (FairSale sale) {
        uint256 poolSupply = o.supply / 5;
        LaunchToken token = _tokens.make(
            o.name, o.symbol, o.supply + poolSupply + o.teamSupply, msg.sender, o.capBps, o.closes + uint64(o.capDays) * 1 days
        );
        sale = _sales.make(
            FairSale.Config(IERC20(address(token)), money, msg.sender, feeTo, o.supply, o.minRaise, o.maxRaise, o.opens, o.closes), _guard
        );
        LaunchPool pool = _markets.pool(IERC20(address(token)), money, address(sale), msg.sender, o.startFeeBps, o.feeFall);
        uint64[] memory dates = new uint64[](o.stepDays.length);
        for (uint256 i; i < dates.length; i++) dates[i] = o.closes + uint64(o.stepDays[i]) * 1 days;
        Milestones vault = _markets.vault(ISale(address(sale)), money, dates);

        sale.connect(pool, address(vault));
        token.seal(address(sale), address(pool));
        token.transfer(address(sale), o.supply + poolSupply);
        if (o.teamSupply != 0) token.transfer(msg.sender, o.teamSupply);
        sales.push(sale);
        emit Created(sale, msg.sender, token, pool, vault);
    }
}
