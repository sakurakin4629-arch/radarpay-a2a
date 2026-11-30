/**
 * record-onchain.ts — anchor a settled deal in the on-chain registry.
 *
 * Usage:
 *   npm run record:onchain -- <dealId>
 *
 * Reads the deal from data/settlements.json, the deployed registry address
 * from contracts/deployments/testnet-133.json, and the throwaway testnet
 * deployer key from .secrets/deployer-wallet.json (git-ignored). Testnet
 * only (chain 133); refuses to run against mainnet.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createPublicClient, createWalletClient, http, keccak256, toHex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN, type SettlementRecord } from "../packages/shared/src/index.js";

const REGISTRY_ABI = [
  {
    name: "recordSettlement",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "dealId", type: "bytes32" },
      { name: "buyer", type: "address" },
      { name: "seller", type: "address" },
      { name: "amountRaw", type: "uint256" },
      { name: "tokenSymbol", type: "string" },
      { name: "cartMandateId", type: "string" },
      { name: "hspPaymentRequestId", type: "string" },
    ],
    outputs: [],
  },
] as const;

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

async function main(): Promise<void> {
  const dealId = process.argv[2];
  if (!dealId) throw new Error("usage: npm run record:onchain -- <dealId>");

  const deploymentFile = join(root, "contracts", "deployments", "testnet-133.json");
  if (!existsSync(deploymentFile)) {
    throw new Error(
      "registry not deployed yet — run the deploy script first (see contracts/script/Deploy.s.sol)",
    );
  }
  const { address: registry } = JSON.parse(readFileSync(deploymentFile, "utf8")) as {
    address: `0x${string}`;
  };

  const settlements = JSON.parse(
    readFileSync(join(root, "data", "settlements.json"), "utf8"),
  ) as SettlementRecord[];
  const record = settlements.find((s) => s.dealId === dealId);
  if (!record) throw new Error(`deal ${dealId} not found in data/settlements.json`);

  const walletJson = JSON.parse(
    readFileSync(join(root, ".secrets", "deployer-wallet.json"), "utf8"),
  ) as { data: { private_key: `0x${string}` }[] };
  const deployer = privateKeyToAccount(walletJson.data[0].private_key);

  const chain = {
    id: CHAIN.testnet.id,
    name: CHAIN.testnet.name,
    nativeCurrency: { name: "HSK", symbol: "HSK", decimals: 18 },
    rpcUrls: { default: { http: [CHAIN.testnet.rpc] } },
  } as const;
  const publicClient = createPublicClient({ chain, transport: http() });
  const walletClient = createWalletClient({
    account: deployer,
    chain,
    transport: http(),
  });

  const chainId = await publicClient.getChainId();
  if (chainId !== CHAIN.testnet.id) throw new Error(`refusing: chain id ${chainId} is not testnet 133`);

  // dealId "deal-<uuid>" -> bytes32 via keccak256 so the contract key is stable.
  const dealKey = keccak256(toHex(dealId));
  if (!record.buyerAddress || !record.sellerAddress) {
    throw new Error(`deal ${dealId} has no recorded buyer/seller addresses`);
  }
  const hash = await walletClient.writeContract({
    address: registry,
    abi: REGISTRY_ABI,
    functionName: "recordSettlement",
    args: [
      dealKey,
      record.buyerAddress,
      record.sellerAddress,
      BigInt(record.amountRaw),
      record.tokenSymbol,
      record.cartMandateId,
      record.hspPaymentRequestId ?? "",
    ],
  });
  console.log(`recordSettlement tx: ${hash}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`confirmed in block ${receipt.blockNumber} (status ${receipt.status})`);
  console.log(`registry: ${registry} (HSK testnet 133)`);
}

main().catch((err: unknown) => {
  console.error("record:onchain FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
