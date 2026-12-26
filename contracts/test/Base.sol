// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface Vm {
    function warp(uint256) external;
    function prank(address) external;
    function startPrank(address) external;
    function stopPrank() external;
    function etch(address, bytes calldata) external;
    function store(address, bytes32, bytes32) external;
    function expectRevert() external;
    function expectRevert(bytes4) external;
    function expectRevert(bytes calldata) external;
    function assume(bool) external pure;
}

contract Dollar is ERC20("Test dollar", "USDC") {
    function decimals() public pure override returns (uint8) { return 6; }
    function mint(address to, uint256 v) external { _mint(to, v); }
}

/// Stand-ins for the Elysium precompiles. Slot 0 holds the value.
contract FakePrice { uint256 v; fallback() external { bytes memory o = abi.encode(uint64(v)); assembly { return(add(o, 32), mload(o)) } } }
contract FakeClock {
    uint256 age;
    function requireLive(uint64 max) external view returns (uint64, uint64) { require(age <= max, "old"); return (1, uint64(age)); }
}
contract FakeSpot {
    mapping(address => uint256) b;
    fallback() external {
        (address u,) = abi.decode(msg.data, (address, uint64));
        bytes memory o = abi.encode(uint64(b[u]), uint64(0), uint64(0));
        assembly { return(add(o, 32), mload(o)) }
    }
}

abstract contract Base {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    Dollar usd;
    address constant ANA = address(0xA1);
    address constant BEN = address(0xB2);
    address constant CAT = address(0xC3);
    address constant TEAM = address(0x7EA);
    address constant FEE = address(0xFEE);
    uint256 constant T0 = 1_800_000_000;

    function baseSetUp() internal {
        vm.warp(T0);
        usd = new Dollar();
        vm.etch(address(0x806), type(FakePrice).runtimeCode);
        vm.etch(address(0x807), type(FakePrice).runtimeCode);
        vm.etch(address(0xE15), type(FakeClock).runtimeCode);
        vm.etch(address(0x801), type(FakeSpot).runtimeCode);
        market(40_000, 40_000, 300);
    }
    function market(uint256 mark, uint256 oracle, uint256 age) internal {
        vm.store(address(0x806), 0, bytes32(mark));
        vm.store(address(0x807), 0, bytes32(oracle));
        vm.store(address(0xE15), 0, bytes32(age));
    }
    function core(address who, uint256 v) internal {
        vm.store(address(0x801), keccak256(abi.encode(who, uint256(0))), bytes32(v));
    }
    function eq(uint256 a, uint256 b, string memory m) internal pure { require(a == b, string.concat(m, ": ", str(a), " != ", str(b))); }
    function near(uint256 a, uint256 b, uint256 d, string memory m) internal pure { require((a > b ? a - b : b - a) <= d, string.concat(m, ": ", str(a), " !~ ", str(b))); }
    function str(uint256 v) internal pure returns (string memory) {
        if (v == 0) return "0";
        bytes memory o; while (v != 0) { o = abi.encodePacked(bytes1(uint8(48 + v % 10)), o); v /= 10; }
        return string(o);
    }
}
