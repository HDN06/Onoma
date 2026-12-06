# Onoma

Know who you pay.

Onoma is an in-progress ENSv2 agent discovery and payment demo for Sepolia. The initial Resolve screen queries an entered name's address, agent context and MCP endpoint through viem. These are self-published claims, not verification. Verify, Quote, Pay, agent deployment and hosted demo are not implemented yet.

The project owns `onoma-fleet.eth` on Sepolia and has deployed its permissioned resolver. An operator can update the `com.onoma.availability` text key; this grant applies across names served by that resolver. A protected `agent-context` write was rejected in simulation. This is record delegation, not a spending limit.

The first registered subname is `analyst.onoma-fleet.eth`. It resolves to the test wallet and publishes an experimental context. It is not yet a running agent and has no MCP endpoint. The parent registry retains administrative control over the subname. `scripts/create-agent.mjs` documents the setup; it is a one-time deployment script and should not be rerun after registration.

Run locally with `npm install` and `npm run dev`. The public Sepolia RPC must be reachable by the browser. A production build is available with `npm run build`. `npm run check:ens` checks the documented ENS readiness fixture against Sepolia. `node scripts/create-wallets.mjs` creates two new keys in an exclusive, owner-readable `.env`; it refuses to overwrite an existing file. Use these accounts only for this project on Sepolia and never fund them with real assets.

ENSIP-25, ENSIP-26, ENSIP-28 and ENSIP-31 are drafts. ENS Enhanced Access Control governs ENS permissions; it does not limit wallet spending.
