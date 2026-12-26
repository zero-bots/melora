// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IEL1Read {
    function requireLive(uint64 maxCoreAgeMs) external view returns (uint64, uint64);
}

/// @notice Reads of Hyperliquid data that a Melora sale depends on.
/// Every read is checked for success and length before it is decoded.
library EL1 {
    IEL1Read internal constant CLOCK = IEL1Read(address(0xE15));
    address internal constant SPOT = address(0x801);
    address internal constant MARK = address(0x806);
    address internal constant ORACLE = address(0x807);

    error ReadFailed(address precompile);

    function _read(address at, bytes memory input, uint256 size) private view returns (bytes memory out) {
        bool ok;
        (ok, out) = at.staticcall(input);
        if (!ok || out.length != size) revert ReadFailed(at);
    }

    function mark(uint32 index) internal view returns (uint64) {
        return abi.decode(_read(MARK, abi.encode(index), 32), (uint64));
    }

    function oracle(uint32 index) internal view returns (uint64) {
        return abi.decode(_read(ORACLE, abi.encode(index), 32), (uint64));
    }

    /// @return total Spot balance in the token's own units on HyperCore.
    function spot(address user, uint64 token) internal view returns (uint64 total) {
        (total,,) = abi.decode(_read(SPOT, abi.encode(user, token), 96), (uint64, uint64, uint64));
    }

    /// @return True when HyperCore data is at most maxAgeMs old.
    function live(uint64 maxAgeMs) internal view returns (bool) {
        (bool ok, bytes memory out) = address(CLOCK).staticcall(abi.encodeCall(IEL1Read.requireLive, (maxAgeMs)));
        return ok && out.length == 64;
    }
}
