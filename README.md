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

## How to run the demo

```bash
npm install
npm run demo:sim        # full flow: discover → quote → verify → sign → settle → deliver
npm run demo:approval   # human-in-the-loop gate; approve in a second terminal:
npm run approve -- list
npm run approve -- approve <id>
npm run dashboard       # http://localhost:8123 — settlement timeline
npm run verify:onchain  # read the registry record back from testnet (chain 133)
```

## Status

Hackathon build in progress (Nov 29 – Dec 3, 2026).
Development happens on HSK Chain testnet (chain ID 133). Mainnet deployment
(chain ID 177) is only required if the project is selected for the demo /
wins a prize, per the hackathon rules.

Rehearsed 2026-11-29: `demo:sim` runs end-to-end (policy checks pass, the
tampered-payee guardrail rejects with no signature), and `demo:approval`
blocks on a human decision, then settles and delivers after approval.
SettlementRegistry is deployed and verified on testnet:

- Registry: `0x6Ef2E6C37f5A76302516B59cee9157b9895b213c`
- Deploy tx: `0x6a5d4570f469f3b916f03338b4c11ef36c88a8b164364f6512cfb13827326659`
- Example settlement tx: `0xad98465d3b3eca1ab286527133498696af6a4e34d39360407506c0e7fda28d61`

### Sim vs live HSP

The demo runs against a local HSP simulator with real EIP-712 signing and
ecrecover verification, on the same `HspClient` code path the live client
uses. The live client talks to the official HSP Agentic Payment MCP server
(QA); its interface is specified in `packages/hsp-client/src/index.ts`, but
the QA server is IP-allowlisted and access was requested on 2026-11-29
(allowlist request sent to hsp_hackathon@hashkey.com; reply pending). The
hackathon HSP docs site (`hsp-hackathon.hashkeymerchant.com/docs`) was
DNS-unreachable on every attempt (Nov 29, incl. a live-browser check), so
the live tool schemas must be read from the MCP server at connect time
before the live client is implemented. Sim transaction hashes are
pseudo-hashes, labelled as such in the dashboard; the on-chain registry
record is real (testnet, chain 133).

## Submission

Demo script: [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).
Submission draft: [docs/SUBMISSION.md](docs/SUBMISSION.md).

## AI usage

See [docs/AI_USAGE.md](docs/AI_USAGE.md).
