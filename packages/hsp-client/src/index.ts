/**
 * HSP (HashKey Settlement Platform) client — interface only.
 *
 * Two modes share this surface:
 *  - "live": talks to the official HSP Agentic Payment MCP server
 *    (https://mcp-qa.hashkeymerchant.com/, 8 tools: get_chain_config,
 *     create_order, get_order, prepare_payment, finalize_payment,
 *     estimate_fee, submit_payment, query_payment).
 *    Tool input schemas MUST be read from the server at connect time;
 *    do not hard-code them from memory.
 *    NOTE (2026-11-29): the MCP QA server is Cloudflare-gated by IP
 *    allowlist — live connection needs an egress-IP allowlist request to
 *    HSP Ops (see ../hsp-access-request-draft.md). The /docs site itself
 *    (hsp-hackathon.hashkeymerchant.com/docs) was DNS-unreachable on
 *    2026-11-29. Schemas below follow the official merchant docs
 *    (hashkey-merchant.github.io) + participant implementations; the
 *    live client must re-verify them with tools/list at connect time.
 *  - "sim": local simulator running the same flow. The buyer still produces
 *    a real EIP-712 signature and the simulator verifies it (ecrecover),
 *    so the demo exercises the real signing path.
 *
 * Official docs to consult before implementing "live":
 *  - https://hsp-hackathon.hashkeymerchant.com/docs (hackathon HSP docs)
 *  - https://hashkey-merchant.github.io/en/ (merchant docs mirror)
 *  - https://hashfans.io/assets/merchant-docs-all-in-one.pdf (same docs, PDF)
 *  - HSP user manual linked from the top menu of https://hashfans.io/
 *  - SDK: https://github.com/project-hsp/hsp
 */
import type {
  Address,
  CartMandate,
  PaymentMandate,
  PaymentMandateMessage,
} from "../../shared/src/index.js";
/** EIP-712 typed data the payer signs for a Payment Mandate. */
export interface PaymentMandateTypedData {
  domain: {
    name: "RadarPay A2A";
    version: "1";
    chainId: number;
    verifyingContract: Address;
  };
  types: {
    PaymentMandate: readonly { readonly name: string; readonly type: string }[];
  };
  primaryType: "PaymentMandate";
  message: PaymentMandateMessage;
}

export interface HspChainConfig {
  chainId: number;
  supportedTokens: Array<{ address: string; symbol: string; decimals: number }>;
}

export interface PreparedPayment {
  paymentRequestId: string;
  /** Locked quote; must equal the Cart Mandate amount. */
  lockedAmountRaw: string;
  expiresAt: string;
  /** EIP-712 typed data the payer must sign (TransferWithAuthorization / PermitTransferFrom). */
  typedData: PaymentMandateTypedData;
}

export interface HspClient {
  getChainConfig(): Promise<HspChainConfig>;
  createOrder(cart: CartMandate): Promise<{ paymentRequestId: string }>;
  preparePayment(paymentRequestId: string): Promise<PreparedPayment>;
  /**
   * Optional: rebuild the EIP-712 typed data with the real payer address.
   * Live clients return the final typed data from preparePayment; sim
   * clients implement this so the buyer signs the exact verified object.
   * When absent, the buyer signs prepared.typedData as-is.
   */
  typedDataForPayer?(
    paymentRequestId: string,
    payer: Address,
  ): PaymentMandateTypedData | Promise<PaymentMandateTypedData>;
  finalizePayment(mandate: PaymentMandate): Promise<void>;
  submitPayment(paymentRequestId: string): Promise<{ txHash?: string }>;
  queryPayment(paymentRequestId: string): Promise<{ status: string; txHash?: string }>;
  /** Extra tools of the real MCP server (8 tools total). */
  getOrder(paymentRequestId: string): Promise<{
    paymentRequestId: string;
    status: string;
    cartMandateId: string;
    amountRaw: string;
  }>;
  estimateFee(paymentRequestId: string): Promise<{ feeRaw: string; currency: string }>;
}

export { SimHspClient, SIM_TOKEN, SIM_GATEWAY_ADDRESS, buildPaymentMandateTypedData } from "./sim.js";
