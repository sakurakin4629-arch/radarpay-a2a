/**
 * verify-onchain.ts — read the SettlementRegistry record back from HSK
 * testnet (chain 133) via RPC and print it. Usage:
 *   npm run verify:onchain
 * Verifies the deployment in contracts/deployments/testnet-133.json
 * (deal deal-becf923a-a1f6-4eb8-84cc-52329f47b6bf, recorded 2026-11-29).
 * Read-only; no signing, no funds.
 */
import { createPublicClient, http, keccak256, toHex } from "viem";
const client = createPublicClient({ transport: http("https://testnet.hsk.xyz") });
const addr = "0x6Ef2E6C37f5A76302516B59cee9157b9895b213c" as const;
const dealId = "deal-becf923a-a1f6-4eb8-84cc-52329f47b6bf";
const key = keccak256(toHex(dealId));
const abi = [
  { name: "recorded", type: "function", stateMutability: "view", inputs: [{ name: "", type: "bytes32" }], outputs: [{ name: "", type: "bool" }] },
  { name: "settlements", type: "function", stateMutability: "view", inputs: [{ name: "", type: "bytes32" }], outputs: [
    { name: "dealId", type: "bytes32" }, { name: "buyer", type: "address" }, { name: "seller", type: "address" },
    { name: "amountRaw", type: "uint256" }, { name: "tokenSymbol", type: "string" },
    { name: "cartMandateId", type: "string" }, { name: "hspPaymentRequestId", type: "string" },
    { name: "recordedAt", type: "uint256" }] },
] as const;
async function main() { console.log("chainId:", await client.getChainId());
  console.log("recorded:", await client.readContract({ address: addr, abi, functionName: "recorded", args: [key] }));
  console.log(await client.readContract({ address: addr, abi, functionName: "settlements", args: [key] })); } main();
