/**
 * Buyer / seller agents (Day 2).
 *
 * SellerAgent: serves a paid data API (token launch radar). Presents a
 *   Cart Mandate with its payment terms and delivers data only after the
 *   payment is confirmed via HSP query_payment.
 * BuyerAgent: discovers the service, requests a quote, runs the mandate
 *   through the policy engine (policy.ts), signs the Payment Mandate
 *   (EIP-712), drives the HSP flow to settlement, then accepts delivery.
 *
 * LLM use, if any, is limited to explaining decisions; all amounts are
 * produced and clamped by rules, never by the model.
 */
import type { PrivateKeyAccount } from "viem/accounts";
import type {
  Address,
  CartMandate,
  PaymentMandate,
  SettlementRecord,
} from "../../shared/src/index.js";
import { CHAIN } from "../../shared/src/index.js";
import type { HspClient } from "../../hsp-client/src/index.js";
import { SIM_TOKEN } from "../../hsp-client/src/sim.js";
import { requiresHumanApproval, verifyMandate, type SpendPolicy } from "./policy.js";

export interface ServiceListing {
  serviceId: string;
  sellerAgentId: string;
  description: string;
  priceRaw: string;
  tokenSymbol: string;
}

export interface RadarLaunch {
  token: string;
  chain: string;
  launchedAt: string;
  riskScore: number;
  signals: string[];
}

export interface RadarReport {
  dealId: string;
  generatedAt: string;
  launches: RadarLaunch[];
}

/** The one demo product: a full token-launch radar report. */
export const RADAR_SERVICE_ID = "token-launch-radar:full-report";
/** 0.10 USDC in smallest units (USDC: 6 decimals). */
export const RADAR_PRICE_RAW = "100000";

export class SellerAgent {
  constructor(
    readonly agentId: string,
    readonly payTo: Address,
    private readonly hsp: HspClient,
  ) {}

  listServices(): ServiceListing[] {
    return [
      {
        serviceId: RADAR_SERVICE_ID,
        sellerAgentId: this.agentId,
        description:
          "Token launch radar: fresh token launches with a risk score, for autonomous trading agents.",
        priceRaw: RADAR_PRICE_RAW,
        tokenSymbol: SIM_TOKEN.symbol,
      },
    ];
  }

  quote(serviceId: string, buyerAgentId: string): CartMandate {
    if (serviceId !== RADAR_SERVICE_ID) throw new Error(`unknown service ${serviceId}`);
    const now = new Date();
    return {
      cartMandateId: `cart-${crypto.randomUUID()}`,
      sellerAgentId: this.agentId,
      payTo: this.payTo,
      item: serviceId,
      amountRaw: RADAR_PRICE_RAW,
      token: SIM_TOKEN,
      chainId: CHAIN.testnet.id,
      expiresAt: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
    };
  }

  /** Deliver only after the HSP payment is confirmed settled. */
  async deliver(dealId: string, paymentRequestId: string): Promise<RadarReport> {
    const status = await this.hsp.queryPayment(paymentRequestId);
    if (status.status !== "payment-finalized") {
      throw new Error(`deliver: payment ${paymentRequestId} is ${status.status}, not payment-finalized`);
    }
    return {
      dealId,
      generatedAt: new Date().toISOString(),
      launches: [
        {
          token: "MOONCAT",
          chain: "HSK Chain",
          launchedAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
          riskScore: 23,
          signals: ["verified contract", "locked liquidity", "renounced ownership"],
        },
        {
          token: "RUGPULLDOGE",
          chain: "HSK Chain",
          launchedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
          riskScore: 91,
          signals: ["honeypot pattern", "owner can mint", "no liquidity lock"],
        },
      ],
    };
  }
}

export interface PayResult {
  record: SettlementRecord;
  report: RadarReport;
}

export class BuyerAgent {
  /** Amount already spent today, in smallest units (demo: in-memory). */
  private spentTodayRaw = 0n;

  constructor(
    readonly agentId: string,
    readonly account: PrivateKeyAccount,
    private readonly hsp: HspClient,
    private readonly policy: SpendPolicy,
    private readonly seller: SellerAgent,
  ) {}

  get address(): Address {
    return this.account.address;
  }

  discover(): ServiceListing[] {
    return this.seller.listServices();
  }

  requestQuote(listing: ServiceListing): CartMandate {
    return this.seller.quote(listing.serviceId, this.agentId);
  }

  /** Full flow: verify → create order → prepare → sign → finalize →
   *  submit → confirm → accept delivery. Throws on any failed check. */
  async pay(cart: CartMandate): Promise<PayResult> {
    const checks = verifyMandate(cart, BigInt(cart.amountRaw), this.spentTodayRaw, this.policy);
    const failed = checks.filter((c) => !c.passed);
    if (failed.length > 0) {
      throw new Error(
        `mandate verification failed: ${failed.map((c) => `${c.rule} (${c.detail})`).join("; ")}`,
      );
    }
    if (requiresHumanApproval(cart, this.policy)) {
      throw new Error(
        `amount ${cart.amountRaw} exceeds auto-approve limit ${this.policy.autoApproveLimitRaw} — human approval required`,
      );
    }

    const dealId = `deal-${crypto.randomUUID()}`;
    const { paymentRequestId } = await this.hsp.createOrder(cart);
    const prepared = await this.hsp.preparePayment(paymentRequestId);
    if (BigInt(prepared.lockedAmountRaw) !== BigInt(cart.amountRaw)) {
      throw new Error(
        `quote integrity: locked ${prepared.lockedAmountRaw} != agreed ${cart.amountRaw}`,
      );
    }
    const typedData =
      (await this.hsp.typedDataForPayer?.(paymentRequestId, this.account.address)) ??
      prepared.typedData;
    const signature = await this.account.signTypedData({
      domain: typedData.domain,
      types: typedData.types,
      primaryType: "PaymentMandate",
      message: typedData.message,
    });
    const mandate: PaymentMandate = {
      cartMandateId: cart.cartMandateId,
      buyerAgentId: this.agentId,
      payer: this.account.address,
      payTo: cart.payTo,
      amountRaw: cart.amountRaw,
      chainId: cart.chainId,
      signature,
    };
    await this.hsp.finalizePayment(mandate);
    const { txHash } = await this.hsp.submitPayment(paymentRequestId);
    const confirmed = await this.hsp.queryPayment(paymentRequestId);
    if (confirmed.status !== "payment-finalized") {
      throw new Error(`payment not finalized after submit: ${confirmed.status}`);
    }
    this.spentTodayRaw += BigInt(cart.amountRaw);

    const record: SettlementRecord = {
      dealId,
      buyerAgentId: this.agentId,
      sellerAgentId: cart.sellerAgentId,
      amountRaw: cart.amountRaw,
      tokenSymbol: cart.token.symbol,
      cartMandateId: cart.cartMandateId,
      hspPaymentRequestId: paymentRequestId,
      txHash,
      status: "settled",
      updatedAt: new Date().toISOString(),
    };
    const report = await this.seller.deliver(dealId, paymentRequestId);
    record.status = "delivered";
    record.updatedAt = new Date().toISOString();
    return { record, report };
  }
}
