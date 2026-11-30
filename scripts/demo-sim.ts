/**
 * demo-sim.ts — end-to-end RadarPay A2A run in HSP sim mode.
 *
 * Usage: npm run demo:sim
 *
 * Runs the full flow with throwaway testnet-only wallets (generated fresh
 * each run, never funded, never used on mainnet):
 *   discover → quote → verify → create order → prepare → EIP-712 sign →
 *   finalize (ecrecover verified) → submit → confirm → deliver.
 * Ends with a guardrail check: a mandate whose payee was swapped to an
 * unregistered address must be rejected before any signature is produced.
 */
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHAIN } from "../packages/shared/src/index.js";
import type { SettlementRecord } from "../packages/shared/src/index.js";
import { SimHspClient } from "../packages/hsp-client/src/index.js";
import { BuyerAgent, SellerAgent } from "../packages/agents/src/agents.js";
import { verifyMandate, type SpendPolicy } from "../packages/agents/src/policy.js";

function step(n: number, label: string, detail = ""): void {
  console.log(`\n[${n}] ${label}${detail ? ` — ${detail}` : ""}`);
}

async function main(): Promise<void> {
  console.log("RadarPay A2A — sim-mode end-to-end demo");
  console.log(`HSK Chain testnet, chain id ${CHAIN.testnet.id} (${CHAIN.testnet.rpc})`);
  console.log("HSP mode: sim (real EIP-712 signature, ecrecover-verified)");

  const buyerAccount = privateKeyToAccount(generatePrivateKey());
  const sellerAccount = privateKeyToAccount(generatePrivateKey());
  console.log(`buyer  ${buyerAccount.address} (throwaway, unfunded)`);
  console.log(`seller ${sellerAccount.address} (throwaway, unfunded)`);

  const hsp = new SimHspClient();
  const seller = new SellerAgent("seller-radar-01", sellerAccount.address, hsp);
  const policy: SpendPolicy = {
    payeeAllowlist: new Set([sellerAccount.address.toLowerCase()]),
    perTxCapRaw: 1_000_000n, // 1 USDC
    dailyCapRaw: 10_000_000n, // 10 USDC
    autoApproveLimitRaw: 500_000n, // 0.5 USDC
  };
  const buyer = new BuyerAgent("buyer-trader-01", buyerAccount, hsp, policy, seller);

  step(1, "Discover", "buyer reads the seller's service catalogue");
  const [listing] = buyer.discover();
  console.log(`  service: ${listing.serviceId} — ${listing.description}`);
  console.log(`  price:   ${listing.priceRaw} ${listing.tokenSymbol} (smallest units)`);

  step(2, "Quote", "seller returns a Cart Mandate");
  const cart = buyer.requestQuote(listing);
  console.log(`  cart ${cart.cartMandateId}, payTo ${cart.payTo}, expires ${cart.expiresAt}`);

  step(3, "Verify", "policy engine checks the mandate before any signature");
  for (const check of verifyMandate(cart, BigInt(cart.amountRaw), 0n, policy)) {
    console.log(`  ${check.passed ? "PASS" : "FAIL"} ${check.rule} — ${check.detail}`);
  }

  step(4, "Pay", "create order → prepare → EIP-712 sign → finalize → submit → confirm");
  const { record, report } = await buyer.pay(cart, BigInt(listing.priceRaw));
  console.log(`  deal ${record.dealId}`);
  console.log(`  HSP payment request ${record.hspPaymentRequestId}`);
  console.log(`  sim tx hash ${record.txHash}`);
  console.log(`  status ${record.status}`);

  step(5, "Deliver", "seller releases the radar report after settlement");
  for (const launch of report.launches) {
    console.log(
      `  ${launch.token} — risk ${launch.riskScore}/100 — ${launch.signals.join("; ")}`,
    );
  }

  step(6, "Guardrail check", "swap the payee to an unregistered address and re-verify");
  const tampered = { ...cart, payTo: "0x000000000000000000000000000000000000dEaD" as const };
  const failed = verifyMandate(tampered, BigInt(tampered.amountRaw), 0n, policy).filter(
    (c) => !c.passed,
  );
  console.log(
    `  rejected by: ${failed.map((c) => c.rule).join(", ")} — no signature produced`,
  );
  if (failed.length === 0) throw new Error("guardrail check FAILED: tampered mandate passed");

  console.log("\nDemo complete. Settlement record:");
  console.log(JSON.stringify(record, null, 2));
  recordSettlement(record);
}

/** Append the settlement to data/settlements.json — the dashboard's source. */
function recordSettlement(record: SettlementRecord): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const dataDir = join(here, "..", "data");
  const file = join(dataDir, "settlements.json");
  mkdirSync(dataDir, { recursive: true });
  const list: SettlementRecord[] = existsSync(file)
    ? (JSON.parse(readFileSync(file, "utf8")) as SettlementRecord[])
    : [];
  list.push(record);
  writeFileSync(file, JSON.stringify(list, null, 2) + "\n", "utf8");
  console.log(`\nRecorded to data/settlements.json (${list.length} settlement(s) total)`);
}

main().catch((err: unknown) => {
  console.error("\nDemo FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
