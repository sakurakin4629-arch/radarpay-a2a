# AI Usage Disclosure

> The HSK Chain Horizon Hackathon rules do not state an AI-use policy
> (checked 2026-11-29: no mention on the official DoraHacks page), so this
> disclosure is voluntary, provided for transparency.

## Summary

This project was designed and implemented with the assistance of an AI coding
agent (Muse). A human team member directed the work: choosing the track and
the project concept, approving the design, and making every account,
registration, signing and submission decision personally.

## What AI was used for

- [x] Architecture and design documents (design notes in this repository)
- [x] Source code drafting: agents, HSP client, policy engine, dashboard
- [x] Smart contract drafting (settlement registry)
- [x] Test writing and debugging assistance
- [x] Documentation: README, demo script, submission text drafts

## What AI was NOT used for

- Account registration, hackathon submission, or any wallet signature —
  these were performed by the human team member only
- Handling of private keys, seed phrases, or API secrets
- Mainnet deployment or any transfer of real funds

## Human contribution

- Track selection and project concept: human (sakurakin4629-arch)
- Design approvals and scope decisions: human, 2026-11-29
- DoraHacks registration: human, completed 2026-11-29
- HSP MCP QA access request (IP allowlist): human, sent 2026-11-29 to
  hsp_hackathon@hashkey.com
- Final review of all submitted materials: human, before submission on
  2026-12-03

## Decision log

| Date | Decision | Decided by |
|---|---|---|
| 2026-11-29 | Enter the Agent Payments & A2A Settlement track; project concept "RadarPay A2A" | Human |
| 2026-11-29 | Sim mode (real EIP-712 + ecrecover) is the primary demo path while HSP MCP QA access is pending | Human (approved) |
| 2026-11-29 | Build on HSK testnet (chain 133) only; no mainnet deployment or real funds during the build | Human |
| 2026-11-29 | Send HSP IP-allowlist request to hsp_hackathon@hashkey.com | Human (sent) |
