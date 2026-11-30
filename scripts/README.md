# Scripts

- `demo-sim.ts` (Day 2): end-to-end run in HSP sim mode for rehearsal and demo recording. Appends the settlement to `data/settlements.json`.
- `demo-approval.ts` (Day 3): exercises the human-in-the-loop gate — the 0.10 USDC report is above the 0.05 USDC auto-approve limit, so the run blocks until a human approves via `approve.ts`.
- `approve.ts` (Day 3): human side of the gate — `npm run approve -- list | approve <id> | reject <id>`.
- `record-onchain.ts` (Day 3): anchor a settled deal in the on-chain registry — `npm run record:onchain -- <dealId>`. Testnet only (chain 133); needs `contracts/deployments/testnet-133.json` and the throwaway deployer key in `.secrets/` (git-ignored).
- `verify-onchain.ts` (Day 4): read the registry record back from testnet via RPC — `npm run verify:onchain`. Read-only; no signing.

Deployment (testnet only — mainnet is out of scope during the build):

- `contracts/script/Deploy.s.sol` — `forge script` deploy of `SettlementRegistry`. Needs tHSK on the throwaway deployer wallet from the official faucet (https://faucet.hsk.xyz).
