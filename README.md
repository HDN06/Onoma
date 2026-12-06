# Onoma

Know who you pay.

Onoma is an in-progress ENSv2 agent discovery and payment demo for Sepolia. The Resolve screen queries an entered name's address, agent context and MCP endpoint through viem. These records are self-published claims. The former arbitrary wallet transfer form has been removed while authenticated quotes and payment validation are unfinished. A prior scripted Sepolia transfer to the resolved name succeeded, but was not an application payment. AI agent execution is not implemented yet.

The analyst is registered in the ERC-8004 Sepolia identity registry as ID `11947`. Its on-chain data URI claims the ENS name; the ENS name publishes the matching draft ENSIP-25 attestation. `com.onoma.registry` is a self-published discovery pointer, not proof a registry is trustworthy. The association check verifies the claim and attestation but does not establish reputation, safety, AI capability, spending authority or service quality. Only Sepolia and on-chain base64 JSON metadata are supported.

The app verifies draft ENSIP-28 EOA account-consent signatures for Sepolia, including expiry and name binding. Contract-account (ERC-1271) verification is not implemented and is shown as unsupported. A verified operating account is not a payment address or proof of agent quality. The live site is https://onoma-fleet.vercel.app; it may lag the latest commit during deployment.

The agent publishes draft ENSIP-31 payment preferences for native Sepolia ETH. The reader currently accepts ERC-7930 EVM native and token entries; malformed or unsupported records are rejected in their entirety. A missing asset does not mean it cannot be accepted. The free MCP quote does not require a transfer.

An experimental no-key browser model was tested and cut: it confused wallet addresses with IP addresses. The current MCP service does not run AI, so this project is not yet a complete AI-agent submission.

The project owns `onoma-fleet.eth` on Sepolia and has deployed its permissioned resolver. An operator can update the `com.onoma.availability` text key; this grant applies across names served by that resolver. A protected `agent-context` write was rejected in simulation. This is record delegation, not a spending limit.

The first registered subname is `analyst.onoma-fleet.eth`. It resolves to the test wallet and publishes its live MCP endpoint. The experimental service in `api/mcp.js` returns free quotes and reads Sepolia account balances. It is deterministic software, not an AI model, and does not require or verify payment. The parent registry retains administrative control over the subname. `scripts/create-agent.mjs` documents the setup; it is a one-time deployment script and should not be rerun after registration.

The MCP service uses the official TypeScript SDK with stateless Streamable HTTP. It exposes discovery, ENS resolution, account-consent inspection, payment-preference inspection, free quote and balance tools. `node scripts/check-mcp.mjs` tests a local SDK client/server handshake; `node scripts/check-mcp-client.mjs` checks the public deployment. These checks do not establish an AI-driven interaction, payment authorization, full protocol conformance, rate limiting or production security.

`src/firewall.js` is an isolated experimental signed-quote validation primitive, exercised by `node scripts/test-firewall.mjs`. It is not connected to the UI or MCP, does not issue quotes, verify receipts, prevent replay, or independently establish trusted policy inputs. Do not use it to authorize payments. Paid execution remains disabled.

`src/payment-policy.js` can assemble prototype policy inputs from fresh Sepolia registry, consent, payout, authorized quote-signer and preference reads. This strict application policy requires Sepolia ETH to be listed; ENSIP-31 itself is non-exclusive. It pins the official testnet registry and reads the signer from the resolver-controlled `com.onoma.quote-signer` record. This does not provide an atomic snapshot or a complete authorization system. Never put the ENS owner or operator private key on the server.

The planned server-only configuration uses `KV_REST_API_URL`, `KV_REST_API_TOKEN` and a separate Sepolia-only `SERVICE_PRIVATE_KEY`. Do not expose these through `VITE_` variables or logs. The Upstash store and settlement checks are isolated, not yet a paid workflow; Redis concurrency and end-to-end redemption remain unverified. `GET /api/commerce-status` reports connectivity and signer-match state without returning credentials. Paid execution stays disabled.

An experimental `api/commerce` implementation is guarded by `ONOMA_PAID_ENABLED`; leave it unset or `false`. It has not passed end-to-end or abuse/security testing. `scripts/check-storage-live.mjs` uses a short-lived signed diagnostic request to test a temporary Redis record on the deployed service; it does not send funds. The diagnostic passed concurrent same-transaction retries and rejected a different transaction. A successful diagnostic is not a complete commerce security audit.

`src/wallet-payment.js` is an unconnected prototype wallet flow. It checks fresh ENS policy and quote, blocks recipient mismatch before requesting a transaction, includes the quote ID in transaction input, and waits for two confirmations. Do not use it for real funds; browser and end-to-end settlement are not verified. Sending twice for the same quote could result in a second payment that cannot be redeemed or automatically refunded.

Run locally with `npm install` and `npm run dev`. The public Sepolia RPC must be reachable by the browser. A production build is available with `npm run build`. `npm run check:ens` checks the documented ENS readiness fixture against Sepolia. `node scripts/create-wallets.mjs` creates two new keys in an exclusive, owner-readable `.env`; it refuses to overwrite an existing file. Use these accounts only for this project on Sepolia and never fund them with real assets.

ENSIP-25, ENSIP-26, ENSIP-28 and ENSIP-31 are drafts. ENS Enhanced Access Control governs ENS permissions; it does not limit wallet spending.

The featured explorer reads the analyst's records live from Sepolia. The orange ribbon asset and cream, orange and charcoal palette are supplied Onoma branding. Paid execution remains disabled pending full security and settlement testing.

### Identity lookup interface

The public website at `/` explains the product and labels its diagrams as conceptual. The separate application at `/app/explorer` resolves ENS records and reports consent, registry association and preferences from Sepolia. `/app/playground` runs a real free balance check, `/app/fleet` reads live resolver, recipient and signer records, and `/app/developers` discovers and calls the public MCP tools. Paid execution remains disabled; these checks do not establish service safety.

The playground's unauthorized-recipient button runs the real validator with temporary synthetic identities and a synthetic policy. It does not read live ENS policy or request a wallet transaction; it illustrates the rejection logic rather than proving end-to-end payment security.

The playground offers a guided free walkthrough using the analyst's published MCP service: resolve its identity, inspect the service's association and consent results, request an unauthenticated free quote and read a Sepolia balance. The interface stops on failed checks and provides the returned evidence and block link. These service responses do not establish safety or authorize payment.

For a short demo, open `/app/playground`, choose **Use analyst address**, and run the live walkthrough. Expand each stage to inspect the service response, then compare the two clearly labeled recipient simulations. The simulations use synthetic policy and identities; the free quote is unauthenticated and no payment is sent.
