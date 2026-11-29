# RadarPay A2A

**Agents that buy data, pay agents, and prove it on-chain.**

RadarPay A2A is an agent-to-agent (A2A) micropayment system built for the
**HSK Chain Horizon Hackathon · Seoul — Agent Payments & A2A Settlement track**.

A buyer agent discovers a paid data service run by a seller agent, requests a
quote, receives a Cart Mandate with the seller's payment terms, verifies the
mandate against its spending policy, signs a Payment Mandate (EIP-712), and
lets the **HSP (HashKey Settlement Platform) Gateway** verify and execute the
on-chain payment. Only after the payment is confirmed does the seller deliver
the data. Every settlement is anchored in a registry contract on HSK Chain and
visualised in a dashboard.

The paid service used in the demo is a **token launch radar API**: fresh token
launches with a risk score — data an autonomous trading agent would pay for,
one micropayment at a time.

## Payment flow (follows the official HSP flow)

1. **Discover** — the buyer agent reads the seller's service catalogue
2. **Quote** — the seller returns a Cart Mandate (amount, payee, terms)
3. **Verify** — the policy engine checks payee, amount and spend caps
4. **Create / prepare** — HSP `create_order` → `prepare_payment` locks the quote
5. **Sign** — the buyer signs the Payment Mandate with EIP-712
6. **Execute** — `finalize_payment` → `submit_payment`; the HSP Gateway settles on-chain
7. **Confirm & deliver** — `query_payment` confirms settlement, then the seller delivers the data
8. **Prove** — the settlement is recorded in the on-chain registry and shown in the dashboard

## Guardrails

- Per-payment and daily spend caps, enforced before signing
- Payee allow-list: a mandate whose payee differs from the registered seller is rejected
- Quote integrity: the locked HSP quote must match the agreed price
- Human-in-the-loop: anything above the auto-approve limit waits for a person

## Repository layout

```
apps/dashboard/        Settlement timeline & mandate-verification UI
packages/agents/       Buyer agent, seller agent, policy engine
packages/hsp-client/   HSP integration (live MCP/Gateway mode + local simulator)
packages/shared/       Shared types: mandates, A2A messages, chain config
contracts/             Settlement registry contract for HSK Chain
docs/                  Design notes and AI usage disclosure
scripts/               Demo and rehearsal scripts
```

## Status

Hackathon build in progress (Nov 29 – Dec 3, 2026).
Development happens on HSK Chain testnet (chain ID 133). Mainnet deployment
(chain ID 177) is only required if the project is selected for the demo /
 wins a prize, per the hackathon rules.

## AI usage

See [docs/AI_USAGE.md](docs/AI_USAGE.md).
