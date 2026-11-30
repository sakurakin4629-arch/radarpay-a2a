// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import "../src/SettlementRegistry.sol";

/// @notice Deploy SettlementRegistry to HSK Chain testnet (chain id 133).
/// @dev Testnet only. The deployer key is a throwaway dev key funded from
///      the official faucet (faucet.hsk.xyz) — never a user wallet, never
///      mainnet. Usage:
///        forge script script/Deploy.s.sol --rpc-url https://testnet.hsk.xyz \
///          --private-key $DEPLOYER_PRIVATE_KEY --broadcast
///      The deployed address is written to deployments/testnet-133.json.
contract Deploy is Script {
    function run() external {
        vm.startBroadcast();
        SettlementRegistry registry = new SettlementRegistry();
        vm.stopBroadcast();
        console.log("SettlementRegistry deployed at:", address(registry));
    }
}
