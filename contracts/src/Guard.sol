// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {EL1} from "./EL1.sol";

/// @notice Three lights that decide if a sale may set its price.
/// Go: data is fresh and the two prices agree. Slow: they drift apart. Stop: data is old, missing or far apart.
abstract contract Guard {
    enum Light { Go, Slow, Stop }

    struct GuardConfig {
        uint32 index;      // HyperCore perp index
        uint64 maxAgeMs;   // oldest data we accept
        uint16 slowBps;    // gap between mark and oracle that turns the light to Slow
        uint16 stopBps;    // gap that turns it to Stop
    }

    GuardConfig public guard;

    error BadGuard();

    function _setGuard(GuardConfig memory g) internal {
        if (g.maxAgeMs == 0 || g.slowBps == 0 || g.stopBps <= g.slowBps) revert BadGuard();
        guard = g;
    }

    function light() public view returns (Light) {
        if (!EL1.live(guard.maxAgeMs)) return Light.Stop;
        (bool ok, uint256 gap) = gapBps();
        if (!ok || gap >= guard.stopBps) return Light.Stop;
        return gap >= guard.slowBps ? Light.Slow : Light.Go;
    }

    function gapBps() public view returns (bool ok, uint256 gap) {
        try this.prices() returns (uint64 m, uint64 o) {
            if (m == 0 || o == 0) return (false, 0);
            uint256 d = m > o ? m - o : o - m;
            return (true, d * 10_000 / o);
        } catch {
            return (false, 0);
        }
    }

    function prices() external view returns (uint64 mark, uint64 oracle) {
        return (EL1.mark(guard.index), EL1.oracle(guard.index));
    }
}
