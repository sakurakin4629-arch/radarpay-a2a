// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SettlementRegistry
/// @notice Anchors HSP agent-to-agent settlements on HSK Chain.
/// @dev Scaffold for the hackathon build. Development target is HSK Chain
///      testnet (chain id 133). Per the hackathon rules, mainnet (177)
///      deployment is only required if the project is selected for the
///      demo or wins a prize — do not deploy to mainnet during the build.
contract SettlementRegistry {
    struct Settlement {
        bytes32 dealId;
        address buyer;
        address seller;
        uint256 amountRaw;
        string tokenSymbol;
        string cartMandateId;
        string hspPaymentRequestId;
        uint256 recordedAt;
    }

    mapping(bytes32 => Settlement) public settlements;
    mapping(bytes32 => bool) public recorded;

    event SettlementRecorded(
        bytes32 indexed dealId,
        address indexed buyer,
        address indexed seller,
        uint256 amountRaw,
        string hspPaymentRequestId
    );

    /// @notice Record a settlement exactly once per deal id (idempotent).
    function recordSettlement(
        bytes32 dealId,
        address buyer,
        address seller,
        uint256 amountRaw,
        string calldata tokenSymbol,
        string calldata cartMandateId,
        string calldata hspPaymentRequestId
    ) external {
        require(!recorded[dealId], "already recorded");
        recorded[dealId] = true;
        settlements[dealId] = Settlement({
            dealId: dealId,
            buyer: buyer,
            seller: seller,
            amountRaw: amountRaw,
            tokenSymbol: tokenSymbol,
            cartMandateId: cartMandateId,
            hspPaymentRequestId: hspPaymentRequestId,
            recordedAt: block.timestamp
        });
        emit SettlementRecorded(dealId, buyer, seller, amountRaw, hspPaymentRequestId);
    }
}
