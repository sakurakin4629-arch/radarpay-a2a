/**
 * demo-approval.ts — exercise the human-in-the-loop gate end to end.
 *
 * The radar report (0.10 USDC) is priced ABOVE the auto-approve limit
 * (0.05 USDC), so BuyerAgent.pay() blocks on a pending approval. Approve
 * it from another terminal with:
 *
 *   npm run approve -- list
 *   npm run approve -- approve <id>
 *
 * …and this run resumes, signs, settles and delivers. Reject it instead
 * and the payment aborts with no signature produced.
 */
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { CHAIN } from "../packages/shared/src/index.js";
import { SimHspClient } from "../packages/hsp-client/src/index.js";
import {
  BuyerAgent,
  SellerAgent,
  fileApprovalGate,
} from "../packages/agents/src/agents.js";
import type { SpendPolicy } from "../packages/agents/src/policy.js";

async function main(): Promise<void> {
  console.log("RadarPay A2A — human approval gate demo");
  console.log(`HSK Chain testnet, chain id ${CHAIN.testnet.id}`);
  const buyerAccount = privateKeyToAccount(generatePrivateKey());
  const sellerAccount = privateKeyToAccount(generatePrivateKey());
  const hsp = new SimHspClient();
  const seller = new SellerAgent("seller-radar-01", sellerAccount.address, hsp);
  const policy: SpendPolicy = {
    payeeAllowlist: new Set([sellerAccount.address.toLowerCase()]),
    perTxCapRaw: 1_000_000n,
    dailyCapRaw: 10_000_000n,
    // 0.05 USDC — the 0.10 USDC report is above it, so approval is required.
    autoApproveLimitRaw: 50_000n,
  };
  const buyer = new BuyerAgent(
    "buyer-trader-01",
    buyerAccount,
    hsp,
    policy,
    seller,
    fileApprovalGate,
  );
  const [listing] = buyer.discover();
  console.log(`service: ${listing.serviceId} — price ${listing.priceRaw} ${listing.tokenSymbol}`);
  console.log(`auto-approve limit: ${policy.autoApproveLimitRaw} — approval WILL be required`);
  const cart = buyer.requestQuote(listing);
  const { record } = await buyer.pay(cart, BigInt(listing.priceRaw));
  console.log(`\nApproved and settled: deal ${record.dealId}, status ${record.status}`);
}

main().catch((err: unknown) => {
  console.error("\nDemo FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
