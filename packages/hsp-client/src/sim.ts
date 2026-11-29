/**
 * SimHspClient — local HSP simulator implementing the same HspClient
 * surface as the live mode.
 *
 * The buyer still produces a REAL EIP-712 signature over the Payment
 * Mandate and the simulator verifies it with ecrecover (via viem's
 * verifyTypedData), so the demo exercises the real signing path. Only the
 * on-chain execution is simulated: instead of the HSP Gateway settling
 * on HSK Chain, the simulator records the settlement locally and returns
 * a deterministic pseudo-tx-hash derived from the payment request id.
 *
 * Swap point: replace `new SimHspClient()` with the live MCP client once
 * the official HSP docs / credentials are available — the agent code does
 * not change.
 */
import { keccak256, toHex, verifyTypedData } from "viem";
import type {
  Address,
  CartMandate,
  PaymentMandate,
  PaymentMandateMessage,
} from "../../shared/src/index.js";
import { CHAIN } from "../../shared/src/index.js";
import type {
  HspChainConfig,
  HspClient,
  PaymentMandateTypedData,
  PreparedPayment,
} from "./index.js";

/** Sim gateway address used as the EIP-712 verifying contract. */
export const SIM_GATEWAY_ADDRESS: Address =
  "0x00000000000000000000000000000000000000a2";

/** Sim settlement token: the REAL HSK testnet USDC contract from the
 *  official HashKey Merchant docs appendix (chain 133) — 6 decimals.
 *  Still "sim" because no on-chain transfer happens in sim mode; the
 *  address is the one the live mode will actually pay with. Verify
 *  on-chain before any live use. */
export const SIM_TOKEN = {
  address: "0x8FE3cB719e4410E236Cd6b72ab1fCDC06eF53c6" as Address,
  symbol: "USDC",
  decimals: 6,
};

export const PAYMENT_MANDATE_TYPES = {
  PaymentMandate: [
    { name: "cartMandateId", type: "string" },
    { name: "payer", type: "address" },
    { name: "payTo", type: "address" },
    { name: "amountRaw", type: "uint256" },
    { name: "validBefore", type: "uint256" },
    { name: "nonce", type: "bytes32" },
  ],
} as const;

/** Build the EIP-712 typed data for a Cart Mandate. Exported so the buyer
 *  agent signs exactly what the simulator verifies. */
export function buildPaymentMandateTypedData(
  cart: CartMandate,
  payer: Address,
  nonce: `0x${string}` = toHex(crypto.getRandomValues(new Uint8Array(32))),
): PaymentMandateTypedData {
  const message: PaymentMandateMessage = {
    cartMandateId: cart.cartMandateId,
    payer,
    payTo: cart.payTo,
    amountRaw: BigInt(cart.amountRaw),
    validBefore: BigInt(Math.floor(new Date(cart.expiresAt).getTime() / 1000)),
    nonce,
  };
  return {
    domain: {
      name: "RadarPay A2A",
      version: "1",
      chainId: cart.chainId,
      verifyingContract: SIM_GATEWAY_ADDRESS,
    },
    types: PAYMENT_MANDATE_TYPES,
    primaryType: "PaymentMandate",
    message,
  };
}

interface SimOrder {
  cart: CartMandate;
  paymentRequestId: string;
  lockedAmountRaw: string;
  expiresAt: string;
  nonce: `0x${string}`;
  typedData?: PaymentMandateTypedData;
  signatureVerified: boolean;
  submitted: boolean;
  txHash?: string;
}

export class SimHspClient implements HspClient {
  private readonly orders = new Map<string, SimOrder>();

  async getChainConfig(): Promise<HspChainConfig> {
    return { chainId: CHAIN.testnet.id, supportedTokens: [SIM_TOKEN] };
  }

  async createOrder(cart: CartMandate): Promise<{ paymentRequestId: string }> {
    const paymentRequestId = `sim-${crypto.randomUUID()}`;
    this.orders.set(paymentRequestId, {
      cart,
      paymentRequestId,
      lockedAmountRaw: cart.amountRaw,
      expiresAt: cart.expiresAt,
      nonce: toHex(crypto.getRandomValues(new Uint8Array(32))),
      signatureVerified: false,
      submitted: false,
    });
    return { paymentRequestId };
  }

  async preparePayment(paymentRequestId: string): Promise<PreparedPayment> {
    const order = this.mustGet(paymentRequestId);
    // The typed data needs the real payer address; the buyer calls
    // typedDataForPayer() before signing. Until then, prepare returns a
    // placeholder typed data addressed to the payee so the quote lock is
    // visible without implying a signature exists.
    const typedData =
      order.typedData ?? buildPaymentMandateTypedData(order.cart, order.cart.payTo, order.nonce);
    return {
      paymentRequestId,
      lockedAmountRaw: order.lockedAmountRaw,
      expiresAt: order.expiresAt,
      typedData,
    };
  }

  /** Build the typed data with the buyer's real payer address. The buyer
   *  signs this exact object; finalizePayment verifies it. */
  typedDataForPayer(paymentRequestId: string, payer: Address): PaymentMandateTypedData {
    const order = this.mustGet(paymentRequestId);
    const typedData = buildPaymentMandateTypedData(order.cart, payer, order.nonce);
    order.typedData = typedData;
    return typedData;
  }

  async finalizePayment(mandate: PaymentMandate): Promise<void> {
    const order = [...this.orders.values()].find(
      (o) => o.cart.cartMandateId === mandate.cartMandateId,
    );
    if (!order) throw new Error(`unknown cartMandateId ${mandate.cartMandateId}`);
    if (!order.typedData) {
      throw new Error("finalizePayment: typed data not built — buyer must sign first");
    }
    if (!mandate.signature) throw new Error("finalizePayment: missing signature");
    if (BigInt(mandate.amountRaw) !== BigInt(order.lockedAmountRaw)) {
      throw new Error(
        `finalizePayment: amount ${mandate.amountRaw} != locked quote ${order.lockedAmountRaw}`,
      );
    }
    if (Date.now() > new Date(order.expiresAt).getTime()) {
      throw new Error("finalizePayment: mandate expired");
    }
    const valid = await verifyTypedData({
      address: mandate.payer,
      domain: order.typedData.domain,
      types: order.typedData.types,
      primaryType: "PaymentMandate",
      message: order.typedData.message,
      signature: mandate.signature as `0x${string}`,
    });
    if (!valid) {
      throw new Error("finalizePayment: EIP-712 signature verification failed (ecrecover)");
    }
    order.signatureVerified = true;
  }

  async submitPayment(paymentRequestId: string): Promise<{ txHash?: string }> {
    const order = this.mustGet(paymentRequestId);
    if (!order.signatureVerified) {
      throw new Error("submitPayment: signature not verified — call finalizePayment first");
    }
    // Deterministic pseudo-tx-hash so the demo is reproducible.
    order.txHash = keccak256(toHex(paymentRequestId));
    order.submitted = true;
    return { txHash: order.txHash };
  }

  async queryPayment(paymentRequestId: string): Promise<{ status: string; txHash?: string }> {
    const order = this.mustGet(paymentRequestId);
    // Status vocabulary matches the real HSP API:
    // payment-required → payment-submitted → payment-finalized.
    if (order.submitted) return { status: "payment-finalized", txHash: order.txHash };
    if (order.signatureVerified) return { status: "payment-submitted" };
    return { status: "payment-required" };
  }

  async getOrder(paymentRequestId: string): Promise<{
    paymentRequestId: string;
    status: string;
    cartMandateId: string;
    amountRaw: string;
  }> {
    const order = this.mustGet(paymentRequestId);
    const { status } = await this.queryPayment(paymentRequestId);
    return {
      paymentRequestId,
      status,
      cartMandateId: order.cart.cartMandateId,
      amountRaw: order.lockedAmountRaw,
    };
  }

  async estimateFee(): Promise<{ feeRaw: string; currency: string }> {
    // Sim mode: no gateway fee. Live mode returns the real estimate.
    return { feeRaw: "0", currency: SIM_TOKEN.symbol };
  }

  private mustGet(paymentRequestId: string): SimOrder {
    const order = this.orders.get(paymentRequestId);
    if (!order) throw new Error(`unknown paymentRequestId ${paymentRequestId}`);
    return order;
  }
}
