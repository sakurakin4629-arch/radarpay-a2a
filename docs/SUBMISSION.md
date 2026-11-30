# Submission Draft — RadarPay A2A (DoraHacks)

Track: **Agent Payments & A2A Settlement (HSP)**
Deadline: 2026-12-03 13:00 JST. Submit in the morning of Dec 3.
Status: DRAFT — fill in the Git link and demo video link, then paste into
the DoraHacks submission form. The human team member submits.

## Project title
RadarPay A2A — Agents that buy data, pay agents, and prove it on-chain

## One-line summary
An agent-to-agent micropayment system on HSK Chain: a buyer agent verifies a
seller's payment terms, signs a Payment Mandate (EIP-712), settles through
HashKey's HSP Gateway, and anchors every settlement in an on-chain registry.

## Description (for the DoraHacks form)
Agents are starting to buy things from other agents — data feeds, API calls,
compute. Who checks the price before the wallet signs?

RadarPay A2A answers that with a payment flow that follows the official HSP
flow end to end: the buyer agent discovers a paid data service (a
token-launch radar API), requests a quote, and receives a Cart Mandate with
the seller's payment terms. Before any signature, a policy engine verifies
the mandate — payee allow-list, amount matches the quote, per-transaction
and daily spend caps, expiry — and anything above the auto-approve limit
stops for a human decision. Only then does the buyer sign the Payment
Mandate with EIP-712 and hand it to HSP (create_order → prepare_payment →
finalize_payment → submit_payment); the HSP Gateway settles on-chain, and
only after `query_payment` confirms settlement does the seller deliver the
data. Every settlement is recorded in a SettlementRegistry contract on HSK
Chain and shown in a dashboard timeline.

The demo runs in sim mode with real EIP-712 signing and ecrecover
verification on the same code path as the live HSP client; the live MCP
client is specified against the official 8-tool HSP Agentic Payment MCP
server and is implemented once QA access (IP allowlist, requested
2026-11-29) is granted. The registry is deployed and verified on HSK Chain
testnet (chain 133).

Built entirely on testnet during the hackathon. No real funds, no mainnet
deployment.

## Links (fill in before submitting)
- Git repository: https://github.com/sakurakin4629-arch/radarpay-a2a
- Demo video: https://drive.google.com/file/d/1pC2t9hM2SERnnLBrCxLJzlJz2P1sxZj6/view?usp=drivesdk (1920x1080, 2:18, recorded 2026-11-30 from real command output; anyone-with-link view access)
- Live demo / dashboard: local (`npm run dashboard`); not hosted
- AI usage disclosure: `docs/AI_USAGE.md` in the repository

## On-chain (HSK testnet, chain 133)
- SettlementRegistry: `0x6Ef2E6C37f5A76302516B59cee9157b9895b213c`
- Deploy tx: `0x6a5d4570f469f3b916f03338b4c11ef36c88a8b164364f6512cfb13827326659`
- Example settlement tx: `0xad98465d3b3eca1ab286527133498696af6a4e34d39360407506c0e7fda28d61`
- Testnet USDC used by the demo: `0x8FE3cB719e4410E236Cd6b72ab1fCDC06eF53c6`
- Note: no working testnet explorer was confirmed (testnet.hashkeyscan.io
  and testnet-explorer.hsk.xyz both fail DNS as of 2026-11-29); records are
  verified by direct RPC reads (`npm run verify:onchain`).

## How to run the demo (for judges)
```bash
npm install
npm run demo:sim        # full flow: discover → quote → verify → sign → settle → deliver
npm run demo:approval   # human-in-the-loop gate; approve in a second terminal:
npm run approve -- list
npm run approve -- approve <id>
npm run dashboard       # http://localhost:8123 — settlement timeline
npm run verify:onchain  # read the registry record back from testnet (chain 133)
```

## Submission checklist (Dec 3 morning)
- [ ] Repository pushed to public GitHub (user)
- [x] Demo video recorded per `docs/DEMO_SCRIPT.md` and uploaded
- [ ] Links above filled in
- [ ] DoraHacks form submitted by the human team member (final submission
      is a user-account action; the agent cannot do it)
- [ ] Confirm the submission shows as received on DoraHacks before 13:00 JST
