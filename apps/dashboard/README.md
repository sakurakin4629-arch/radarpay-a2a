# Dashboard v1

Settlement control room for RadarPay A2A.

## Views

- **Settlement timeline** — discover → quote → verify → sign → settle → deliver, per deal
- **Payment history** — amount, buyer/seller, status, tx / registry record link
- **Human approval queue** — pending approvals above the auto-approve limit
- **Verification log** — the policy rules checked before any signature (see `packages/agents/src/policy.ts`)

## Run it

From the repo root (so `data/` is reachable):

```bash
npm run dashboard   # python http.server on :8123
# open http://localhost:8123/apps/dashboard/
```

Data sources (no build step, plain HTML+JS):

- `data/settlements.json` — written by `npm run demo:sim`
- `data/approvals.json` — written by the approval gate, decided with `npm run approve`

## Notes

- Sim-mode tx hashes are deterministic pseudo-hashes, not on-chain transactions — they are labelled `sim`.
- Once the SettlementRegistry is deployed on HSK testnet (chain 133), on-chain tx hashes link to the testnet explorer. Explorer URL (`testnet.hashkeyscan.io`) is still unverified against the official docs — confirm before submission.
