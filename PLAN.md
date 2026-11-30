# Implementation Plan — RadarPay A2A

Deadline: **2026-12-03 13:00 JST** (registration & submission, DoraHacks).
All dates JST. Full design: `../design.md` (working copy to be moved into `docs/` before submission).

## Day 1 — Nov 29 (today)
- [x] Re-verify official hackathon facts; record unknowns as unconfirmed
- [x] Project design (this plan + design.md)
- [x] Repository scaffold, README skeleton, AI_USAGE template
- [x] Locate HSP user manual (HashFans) and HSP hackathon docs; note access route — /docs DNS-unreachable 11/29 (3 attempts); specs recovered from official merchant-docs mirror + HashFans all-in-one PDF + participant repos; see ../hsp-research-2026-11-29.md. No separate "User Manual" doc exists.
- [x] Shared types: Cart Mandate, Payment Mandate, A2A message envelope, chain config (133 / 177)

## Day 2 — Nov 30
- [ ] HSP connectivity test: official Agentic Payment MCP server (QA), read tool schemas at connect time — BLOCKED on egress-IP allowlist (Cloudflare 403); request draft ready in ../hsp-access-request-draft.md, user to send — SENT by user 2026-11-29 ~15:29 JST, reply pending. Re-tested 2026-11-29 19:30: MCP QA /health still 403; /docs still DNS-unreachable (browser + curl, 4th attempt overall). Re-tested 2026-11-29 22:30: MCP QA /health still 403; /docs still DNS-unreachable (5th attempt); Gmail checked — no reply from hsp_hackathon@hashkey.com yet (sent mail confirmed 15:29:30 JST from sakurakin4629@gmail.com). Live client implementation waits on the allowlist reply; sim stays primary. Regression 22:30: build + demo:sim + demo:approval (block → approve → settle → deliver) + verify:onchain (recorded=true, chain 133) all green; HSK testnet RPC live at block 36376464. Re-tested 2026-11-30 10:30: /docs DNS now resolves to 198.18.26.10 (different IP from 07:30 — rotating) but server still closes connection after TLS handshake (empty reply, 10th attempt overall); MCP QA /health still 403 (9th attempt); Gmail checked — still no reply from hsp_hackathon@hashkey.com (sent 11/29 15:29 JST, ~19h). Regression 10:30: build + demo:sim green (delivered, 8 settlements); demo:approval re-verified end-to-end (block → approve appr-4c2e8eef → settle → deliver, deal-bd386ca6); verify:onchain recorded=true, chain 133; HSK testnet RPC live at block 36407407. Demo video upload re-attempt 10:30 FAILED again: remote-storage service restarted mid-upload (same as 07:30), outcome unknown — no list/verify capability, so NOT retried per file-hosting skill; link still TODO. Note: remote-storage links expire in 48h, so even a successful upload now would expire before the Dec 3 13:00 deadline — plan a durable upload (Google Drive, or fresh remote-storage re-upload) at Dec 3 morning packaging.
- [x] Decide live vs sim as the primary demo path; if app_key/app_secret is required, prepare the request for the user to send (hsp_hackathon@hashkey.com) — DECIDED 11/29: sim is primary (real EIP-712 + ecrecover, real testnet USDC address); MCP live needs only IP allowlist, REST keys need KYC (not started, user decision)
- [x] Simulator mode: same code path, real EIP-712 signing + ecrecover verification — demo runs end-to-end (`npm run demo:sim`)
- [x] Buyer agent + seller agent skeleton: discover → quote → mandate — implemented (pay flow incl. delivery gate)

## Day 3 — Dec 1
- [x] Policy engine: caps, payee allow-list, quote-integrity checks, human approval gate — engine existed Day 1; 11/29 front-loaded the real gate: file-backed approval queue (`packages/agents/src/approval.ts`), `BuyerAgent` blocks on `fileApprovalGate`, CLI `npm run approve -- list|approve|reject`, demo `npm run demo:approval` verified end-to-end (block → approve → settle → deliver). Also fixed quote-integrity: `pay()` now takes the listing price and compares the mandate against it (was comparing the mandate to itself).
- [x] Settlement registry contract; deploy to HSK testnet (chain 133) using the official faucet (faucet.hsk.xyz) — DONE 11/29 16:44 JST: faucet granted 1 tHSK (tx 0x0ebc2a2aca43ef52a0dafe31087c55be93a083896e5c47debc0f8358b29a01de, block 36375728, verified via RPC); SettlementRegistry deployed at 0x6Ef2E6C37f5A76302516B59cee9157b9895b213c (deploy tx 0x6a5d4570f469f3b916f03338b4c11ef36c88a8b164364f6512cfb13827326659, block 36375771); demo settlement recorded on-chain (tx 0xad98465d3b3eca1ab286527133498696af6a4e34d39360407506c0e7fda28d61, block 36375780) and read back from the contract (recorded=true, buyer/seller/amount/cart all match). Deployer balance left ~0.099 tHSK. Note: no working testnet explorer confirmed — testnet.hashkeyscan.io and testnet-explorer.hsk.xyz both fail DNS (2026-11-29); verification is via RPC reads. Faucet limit: 1 claim per address per 24h.
- [x] Dashboard v1: settlement timeline, verification log, on-chain links — static `apps/dashboard/index.html` reading `data/settlements.json` + `data/approvals.json`; verified serving on :8123. Sim tx hashes labelled as pseudo-hashes; explorer links switch on once registry is deployed.

## Day 4 — Dec 2
- [ ] Live mode integration as far as credentials allow — conditional on HSP allowlist reply; if granted before Dec 2, implement `live` client against tools/list schemas, else sim stays primary
- [x] End-to-end rehearsal; record demo footage; write demo script — REHEARSED 11/29 (front-loaded): `demo:sim` end-to-end incl. guardrail rejection; `demo:approval` block → approve → settle → deliver; on-chain record re-verified via RPC (`npm run verify:onchain`, recorded=true, chain 133). Demo script in docs/DEMO_SCRIPT.md; footage recording still to do (needs screen capture session). FOOTAGE DONE 11/30 04:30: `docs/demo/radarpay-demo.mp4` (1920x1080, 2:18, 1.9 MB, h264) rendered from real captured output (demo:sim / demo:approval / verify:onchain) + rendered dashboard frame from real settlements.json; browser screenshot of the live dashboard was not possible (user's Chrome cannot reach this VM's localhost; no public URL stood up). Upload link still TODO before submission.
- [x] README, submission text, AI_USAGE finalised — DONE 11/29 (front-loaded): README polished (run instructions, on-chain addresses, sim-vs-live note), docs/SUBMISSION.md draft, docs/AI_USAGE.md finalised with decision log

## Day 5 — Dec 3 (deadline 13:00)
- [ ] Submit in the morning — never against the deadline
- [ ] Hand over to ETHGlobal build (Dec 3–6)

## Out of scope
Marketplace for multiple services, real-funds payments, mainnet deployment
(only if selected / awarded), mobile UI, the AI Agent Trading track.
