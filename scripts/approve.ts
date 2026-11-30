/**
 * approve.ts — human side of the approval gate.
 *
 * Usage:
 *   npm run approve -- list              # show pending requests
 *   npm run approve -- approve <id>      # approve a payment
 *   npm run approve -- reject <id>       # reject a payment
 *
 * The buyer agent blocks on a pending request until one of these commands
 * decides it. No server needed: decisions are written to
 * data/approvals.json, which the agent polls.
 */
import { decideApproval, readApprovals } from "../packages/agents/src/approval.js";

const [cmd, id] = process.argv.slice(2);

if (cmd === "list") {
  const list = readApprovals();
  const pending = list.filter((a) => a.status === "pending");
  if (pending.length === 0) {
    console.log("No pending approvals.");
    if (list.length > 0) {
      console.log(`(${list.length} decided earlier)`);
    }
  } else {
    for (const a of pending) {
      console.log(`\n${a.id} — ${a.amountRaw} ${a.tokenSymbol} to ${a.payTo}`);
      console.log(`  deal ${a.dealId} · cart ${a.cartMandateId}`);
      console.log(`  payer ${a.payer}`);
      console.log(`  reason: ${a.reason}`);
      console.log(`  requested ${a.requestedAt}`);
    }
    console.log(`\n${pending.length} pending. Approve: npm run approve -- approve <id>`);
  }
  process.exit(0);
}

if ((cmd === "approve" || cmd === "reject") && id) {
  const decided = decideApproval(id, cmd === "approve" ? "approved" : "rejected");
  if (!decided) {
    console.error(`No pending approval with id ${id}. Run: npm run approve -- list`);
    process.exit(1);
  }
  console.log(`${decided.status}: ${id} (${decided.amountRaw} ${decided.tokenSymbol})`);
  process.exit(0);
}

console.error("Usage: npm run approve -- list | approve <id> | reject <id>");
process.exit(1);
