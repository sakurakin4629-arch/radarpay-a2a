/**
 * Shared types for RadarPay A2A.
 * Mandate shapes follow the HSP / AP2-style flow described in the hackathon
 * track brief: the receiving agent presents payment terms (Cart Mandate),
 * the paying agent verifies them and signs a Payment Mandate (EIP-712),
 * and the HSP Gateway executes the on-chain payment.
 */

export const CHAIN = {
  /** HSK Chain testnet (official docs: testnet chain id 133). Verify with eth_chainId before use. */
  testnet: { id: 133, name: "HSK Chain Testnet", rpc: "https://testnet.hsk.xyz" },
  /** HSK Chain mainnet. Deployment only if selected for demo / awarded. */
  mainnet: { id: 177, name: "HSK Chain", rpc: "https://mainnet.hsk.xyz", explorer: "https://hsk.blockscout.com" },
} as const;

export type Address = `0x${string}`;

/** Payment terms presented by the receiving (seller) agent. */
export interface CartMandate {
  cartMandateId: string;
  sellerAgentId: string;
  /** Registered payee wallet of the seller. The buyer must verify this. */
  payTo: Address;
  /** Service being purchased, e.g. "token-launch-radar:full-report". */
  item: string;
  /** Amount in the token's smallest unit, as a decimal string. */
  amountRaw: string;
  token: { address: Address; symbol: string; decimals: number };
  chainId: number;
  /** ISO timestamp after which this quote is void. */
  expiresAt: string;
}

/** The buyer's signed authorisation to pay a specific Cart Mandate. */
export interface PaymentMandate {
  cartMandateId: string;
  buyerAgentId: string;
  payer: Address;
  payTo: Address;
  amountRaw: string;
  chainId: number;
  /** EIP-712 signature over the transfer authorisation (produced in hsp-client / agents). */
  signature?: string;
}

export type PaymentStatus =
  | "quoted"
  | "verified"
  | "rejected"
  | "prepared"
  | "signed"
  | "submitted"
  | "settled"
  | "delivered"
  | "failed";

/** A2A message envelope: every agent-to-agent exchange travels in one. */
export type A2AMessageKind =
  | "service.discover"
  | "service.listing"
  | "quote.request"
  | "cart.mandate"
  | "payment.mandate"
  | "payment.status"
  | "delivery"
  | "delivery.receipt";

export interface A2AMessage<T = unknown> {
  messageId: string;
  kind: A2AMessageKind;
  fromAgentId: string;
  toAgentId: string;
  /** Groups all messages of one deal (discover → delivery). */
  conversationId: string;
  sentAt: string;
  payload: T;
}

/** EIP-712 message signed by the buyer for a Payment Mandate. */
export interface PaymentMandateMessage {
  cartMandateId: string;
  payer: Address;
  payTo: Address;
  amountRaw: bigint;
  /** Unix seconds after which the authorisation is void. */
  validBefore: bigint;
  /** Random 32-byte hex nonce, one per mandate. */
  nonce: `0x${string}`;
  /** Index signature so viem accepts this as typed-data message input. */
  [key: string]: unknown;
}

export interface SettlementRecord {
  dealId: string;
  buyerAgentId: string;
  sellerAgentId: string;
  /** On-chain addresses of the buyer / seller agent wallets (testnet). */
  buyerAddress?: Address;
  sellerAddress?: Address;
  amountRaw: string;
  tokenSymbol: string;
  cartMandateId: string;
  /** HSP payment request id, once created. */
  hspPaymentRequestId?: string;
  /** On-chain transaction hash, once settled / recorded. */
  txHash?: string;
  status: PaymentStatus;
  updatedAt: string;
}

/** Result of the policy engine's pre-signing verification. */
export interface MandateCheck {
  rule: "PAYEE_ALLOWLISTED" | "AMOUNT_MATCHES_QUOTE" | "WITHIN_PER_TX_CAP" | "WITHIN_DAILY_CAP" | "NOT_EXPIRED";
  passed: boolean;
  detail: string;
}
