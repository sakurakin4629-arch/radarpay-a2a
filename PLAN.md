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
- [ ] HSP connectivity test: official Agentic Payment MCP server (QA), read tool schemas at connect time — BLOCKED on egress-IP allowlist (Cloudflare 403); request draft ready in ../hsp-access-request-draft.md, user to send
- [x] Decide live vs sim as the primary demo path; if app_key/app_secret is required, prepare the request for the user to send (hsp_hackathon@hashkey.com) — DECIDED 11/29: sim is primary (real EIP-712 + ecrecover, real testnet USDC address); MCP live needs only IP allowlist, REST keys need KYC (not started, user decision)
- [x] Simulator mode: same code path, real EIP-712 signing + ecrecover verification — demo runs end-to-end (`npm run demo:sim`)
- [x] Buyer agent + seller agent skeleton: discover → quote → mandate — implemented (pay flow incl. delivery gate)

## Day 3 — Dec 1
- [ ] Policy engine: caps, payee allow-list, quote-integrity checks, human approval gate
- [ ] Settlement registry contract; deploy to HSK testnet (chain 133) using the official faucet (faucet.hsk.xyz)
- [ ] Dashboard v1: settlement timeline, verification log, on-chain links

## Day 4 — Dec 2
- [ ] Live mode integration as far as credentials allow
- [ ] End-to-end rehearsal; record demo footage; write demo script
- [ ] README, submission text, AI_USAGE finalised

## Day 5 — Dec 3 (deadline 13:00)
- [ ] Submit in the morning — never against the deadline
- [ ] Hand over to ETHGlobal build (Dec 3–6)

## Out of scope
Marketplace for multiple services, real-funds payments, mainnet deployment
(only if selected / awarded), mobile UI, the AI Agent Trading track.
