/**
 * Policy engine — verifies a Cart Mandate BEFORE the buyer signs anything.
 * A mandate that fails any rule is never signed; amounts above the
 * auto-approve limit stop for human approval instead.
 */
import type { CartMandate, MandateCheck } from "../../shared/src/index.js";

export interface SpendPolicy {
  /** Payee addresses the buyer is allowed to pay at all. */
  payeeAllowlist: Set<string>;
  /** Per-transaction cap, in the token's smallest unit. */
  perTxCapRaw: bigint;
  /** Daily cap, in the token's smallest unit. */
  dailyCapRaw: bigint;
  /** Amount up to which payment proceeds without a human click. */
  autoApproveLimitRaw: bigint;
}

export function verifyMandate(
  cart: CartMandate,
  quotedAmountRaw: bigint,
  spentTodayRaw: bigint,
  policy: SpendPolicy,
  now: Date = new Date(),
): MandateCheck[] {
  const amount = BigInt(cart.amountRaw);
  return [
    {
      rule: "PAYEE_ALLOWLISTED",
      passed: policy.payeeAllowlist.has(cart.payTo.toLowerCase()),
      detail: `payTo ${cart.payTo}`,
    },
    {
      rule: "AMOUNT_MATCHES_QUOTE",
      passed: amount === quotedAmountRaw,
      detail: `mandate ${amount} vs quote ${quotedAmountRaw}`,
    },
    {
      rule: "WITHIN_PER_TX_CAP",
      passed: amount <= policy.perTxCapRaw,
      detail: `amount ${amount} vs cap ${policy.perTxCapRaw}`,
    },
    {
      rule: "WITHIN_DAILY_CAP",
      passed: spentTodayRaw + amount <= policy.dailyCapRaw,
      detail: `today ${spentTodayRaw} + ${amount} vs cap ${policy.dailyCapRaw}`,
    },
    {
      rule: "NOT_EXPIRED",
      passed: new Date(cart.expiresAt).getTime() > now.getTime(),
      detail: `expires ${cart.expiresAt}`,
    },
  ];
}

export function requiresHumanApproval(cart: CartMandate, policy: SpendPolicy): boolean {
  return BigInt(cart.amountRaw) > policy.autoApproveLimitRaw;
}
