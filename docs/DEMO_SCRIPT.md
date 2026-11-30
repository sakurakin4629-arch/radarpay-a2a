# Demo Video Script — RadarPay A2A

Target length: **~2.5–3 minutes**. No official length/format requirement was
published (checked 2026-11-29), so keep it short and self-contained.
Narration in English; on-screen text in English. Record at 1080p, terminal
font large enough to read at video scale.

Recording setup:
- Terminal 1: `npm run demo:sim` (full flow, ~15 s)
- Terminal 2: `npm run demo:approval` + `npm run approve -- approve <id>`
  (human gate, ~30 s)
- Browser: dashboard at `http://localhost:8123` (`npm run dashboard`)
- Terminal 3: `npm run verify:onchain` (RPC read-back of the registry record)

## Shot list

### 0:00–0:20 — Hook (voiceover + title card)
> "Agents are starting to buy things from other agents. Who checks the
> price before the wallet signs? RadarPay A2A is an agent-to-agent payment
> system on HSK Chain: a buyer agent discovers a paid data service, verifies
> the seller's payment terms, signs a Payment Mandate, and settles through
> HashKey's HSP Gateway — with every settlement anchored on-chain."

On screen: title card + `README.md` payment-flow diagram section.

### 0:20–1:10 — The happy path (Terminal 1, `npm run demo:sim`)
Run the command live; narrate over the output as it scrolls:
> "The buyer agent finds the token-launch radar service and asks for a
> quote. The seller answers with a Cart Mandate — amount, payee, expiry.
> Before anything is signed, the policy engine checks five things: the
> payee is on the allow-list, the amount matches the quote, it's inside the
> per-transaction and daily caps, and the mandate hasn't expired. Only then
> does the buyer sign the Payment Mandate with EIP-712 and hand it to HSP:
> create order, prepare, finalize, submit. HSP confirms settlement, and
> only then does the seller release the data — here, a radar report
> flagging one launch as a likely honeypot."

Pause on the final settlement JSON. Point at `status: delivered`.

### 1:10–1:35 — The guardrail that matters (Terminal 1, tail of same run)
> "And when the payee is swapped for an address that isn't registered, the
> same policy engine rejects the mandate — no signature is produced, no
> money moves. That's the whole point: give an agent a wallet, but verify
> before it signs."

### 1:35–2:10 — Human in the loop (Terminal 2)
Start `npm run demo:approval` in one pane; it blocks on
`approval requested: appr-… — waiting for a human decision…`.
> "Anything above the auto-approve limit stops and waits for a person."
Run `npm run approve -- approve <id>` in the second pane; the first pane
resumes: `approval granted` → `Approved and settled: deal …, status delivered`.
> "Approve it, and the payment completes. Reject it, and it aborts with no
> signature — the safe default."

### 2:10–2:40 — Proof on-chain (Browser + Terminal 3)
Dashboard (`npm run dashboard`, http://localhost:8123): settlement timeline
with the delivered deal.
> "Every settlement lands in the dashboard — and in the SettlementRegistry
> contract on HSK Chain testnet."
Run `npm run verify:onchain`: `chainId: 133`, `recorded: true`, and the
stored buyer / seller / amount / cart hash read back from the contract.
Show `contracts/deployments/testnet-133.json` (registry
`0x6Ef2E6C37f5A76302516B59cee9157b9895b213c`, deploy tx
`0x6a5d4570f469f3b916f03338b4c11ef36c88a8b164364f6512cfb13827326659`).

### 2:40–3:00 — Close (voiceover + title card)
> "RadarPay A2A: discover, verify, sign, settle, prove — agents paying
> agents, with the checks a real wallet needs. Built for the HSK Chain
> Horizon Hackathon, Agent Payments & A2A Settlement track. Testnet only;
> mainnet deployment happens only if we're selected for the demo."

## Honesty notes (say on camera or in the video description)
- The demo runs against the **local HSP simulator** with real EIP-712
  signing and verification. The live HSP MCP client is specified as an
  interface (`packages/hsp-client/src/index.ts`, same `HspClient` surface
  the sim implements) but not yet implemented: the QA server is
  IP-allowlisted, access was requested 2026-11-29 and was not granted in
  time for recording, and the tool schemas must be read from the server at
  connect time rather than hard-coded. The sim uses the same code path and
  the same testnet USDC address (0x8FE3cB719e4410E236Cd6b72ab1fCDC06eF53c6)
  the live mode uses.
- Sim transaction hashes are pseudo-hashes, labelled as such in the
  dashboard. The on-chain registry record is real (testnet, chain 133).
- No real funds, no mainnet deployment during the build.

## Recording checklist
- [ ] Fresh `npm run demo:sim` run (appends a settlement to
      `data/settlements.json` — fine, the dashboard shows the latest)
- [ ] `npm run demo:approval` two-pane recording; keep the approve command
      visible
- [ ] Dashboard served and showing the latest settlement
- [ ] `npm run verify:onchain` output captured
- [ ] Export 1080p, upload (YouTube unlisted or DoraHacks-accepted host),
      paste link into `docs/SUBMISSION.md` and the DoraHacks form
