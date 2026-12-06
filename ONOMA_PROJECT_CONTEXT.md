# Onoma project context and audit

## Development update after audit

Current commerce development: a dedicated Sepolia-only signer was generated locally and its public address is in `com.onoma.quote-signer`; the ENS owner/operator keys must never be hosted. `src/payment-policy.js` now reads the signer record. `src/redemption-store.js` and `src/settlement.js` are preliminary server-side primitives, not a working paid flow. Redis atomicity and deployment are unverified. `api/commerce-status.js` reports only configuration status; `KV_REST_API_URL` and `KV_REST_API_TOKEN` are the Vercel integration variable names. See `MVP_STATUS.md` for latest status.

Update: the deployed readiness endpoint reported Redis connected and the signer not configured. A disabled-by-default experimental quote/redemption API and signer-authorized Redis diagnostic have been added. Test-only live ENS quote signing succeeded, but durable concurrency, payment, browser and service redemption are not yet verified. Keep `ONOMA_PAID_ENABLED` unset or false until the full security and end-to-end checks succeed.

Commerce work in progress: `src/payment-policy.js` assembles a strict prototype policy from live Sepolia registry association, account consent, payout resolution and ETH preference. `src/firewall.js` now signs chain and asset as well as the other quote fields and applies a five-minute maximum lifetime. These remain unintegrated: there is no safe server signer, atomic chain snapshot, receipt verification or durable redemption. The present prototype policy uses the ERC-8004 owner as expected signer; never place the existing owner/operator keys on a hosted server. Keep the free-service path and do not claim a working payment firewall.

Latest registry work: the deterministic analyst was registered in the ERC-8004 Sepolia identity registry as ID 11947, and its ENS name has a matching ENSIP-25 attestation plus a self-published `com.onoma.registry` pointer. `src/registry.js` checks the on-chain data URI's ENS claim and the name's attestation; tests cover mismatch and missing-record cases. The registry descriptor is untrusted, the supported metadata form is restricted to on-chain base64 JSON, and association is not proof of reputation, safety or AI capability. Registration, attestation and pointer transactions are documented in `PROGRESS.md`. No paid workflow is enabled.

After the original audit, commit `756b09c` replaced the handwritten MCP transport with the official SDK's stateless Streamable HTTP server. An official MCP client tested the production endpoint and successfully called `resolve_identity`, `verify_account_consent`, `inspect_payment_preferences` and `check_balance`. The service remains free and deterministic; no external AI workflow or paid settlement is demonstrated. A separate experimental `src/firewall.js` validator has negative tests but is not integrated or sufficient to authorize payments; trust establishment, quote issuance, replay protection and settlement are missing. See `MVP_STATUS.md` for current status.

The audit below captures `d459d0d`. Subsequent work added a curated one-click entry for the real analyst name, removed the disconnected arbitrary transfer form until an authenticated payment workflow exists, added basic stale-lookup guards and endpoint timeout/redirect handling, and tested the deployed handwritten server with the official MCP SDK client (`scripts/check-mcp-client.mjs`). The client initialized, listed tools and called `check_balance` at Sepolia block 12280244. This does not establish complete MCP protocol conformance or an AI-driven workflow. `MVP_STATUS.md` tracks remaining gaps. Paid execution, payment firewall, registry verification and genuine AI client integration remain unimplemented. Refer to Git history for the current commit.

Audit snapshot: 6 December 2026. Repository: `https://github.com/HDN06/Onoma`. Audited HEAD: `d459d0dceff8d8a918239b1c5a5c4ffa0804c179` (`test: verify ENS resolved Sepolia payment`). The working tree was clean before this document was created. This is an audit, not a feature implementation or a security certification. Public on-chain data, infrastructure, balances, expiry, external dependencies and deployments can change. No private keys, signatures, credentials or secret values appear here.

# 1. Project Overview

**Name:** Onoma. **Tagline:** Know who you pay. **Mission:** help someone discover an agent-like service by ENS name, inspect identity and account claims, request a quote, and send a testnet payment. Target users are humans and developers building or consuming agent services. The proposed problem is that agent endpoints, operating accounts and payment addresses are difficult to associate and assess across applications.

Target: ETHGlobal Agentic Markets, ENS track “Best Integration of AI Agents with ENSv2.” The supplied prize text requires a functional project where ENS improves agent identity or discoverability; names registered and resolving on Sepolia or mainnet; no hard-coded demo values; and a working public demo. Mainnet has bonus points. The project currently has a public testnet demo, real names, ENS records and key-scoped delegation, but **does not yet have an AI agent**, verified registry identity, paid execution or an end-to-end verified payment workflow. Do not assert qualification or competitiveness as established.

Potential differentiator: the combination of live ENSIP-26 discovery, draft ENSIP-28 signed account consent, draft ENSIP-31 payment preference, and ENSv2 per-key delegation. These primitives are genuinely exercised, but the service is currently a deterministic balance reader with a free quote; the distinctive agent-market loop is incomplete. An owned-account consent signature proves only a narrow bilateral association, not agent quality, identity, spending authority or legitimacy.

# 2. Current Technical Architecture

## Stack and data flow

- Frontend: Vite 6.4.6, vanilla JavaScript and CSS, no framework; `index.html`, `src/main.js`, `src/style.css`. Browser wallet uses injected EIP-1193 provider and viem 2.58.10. ENS reads use viem's Sepolia Universal Resolver; frontend defaults to viem's configured RPC (observed `https://11155111.rpc.thirdweb.com`).
- Server: `api/mcp.js`, Vercel serverless Node function. It implements a small stateless JSON-RPC/MCP-like endpoint manually. Its Sepolia RPC is `https://ethereum-sepolia-rpc.publicnode.com`, 5-second timeout, no retry.
- ENS contracts: externally deployed ENSv2 factory, registry and resolver implementations, with project-owned proxy instances; no custom Solidity source or project-specific application smart contract is present. Deployed name and permissions are real on Sepolia.
- Storage: ENS records and registry state on Sepolia; no database, queue, persistent job store, indexer or off-chain application storage. A browser wallet may persist its own connection. The local `.env` is for scripts only, excluded by `.gitignore`, and its values are not required by the hosted frontend or MCP service.
- Dependencies: `viem`, Vite, `@ensdomains/ensjs` 4.3.1 (installed but no application import observed). Vercel, public RPC providers and Google Fonts are runtime dependencies. No AI model or model-provider key is used in deployed code.
- Architecture version: Sepolia chain ID `11155111`; ENSv2 registered parent with a child UserRegistry and Permissioned Resolver proxy. The same resolver serves both names. No owner is assumed merely from a record: users must separately verify ownership/authority if that is important.

```mermaid
flowchart LR
  U[Browser user] --> F[Vite frontend]
  F -->|ENS Universal Resolver| E[Sepolia ENSv2]
  E --> R[Permissioned Resolver proxy]
  E --> G[Parent UserRegistry]
  F -->|endpoint resolved from ENS| M[Vercel MCP-like API]
  M --> P[Public Sepolia RPC]
  F -->|user approval, direct ETH transfer| W[Injected browser wallet]
  W -->|Sepolia transaction| E
  O[Project operator] -->|per-key EAC write| R
```

There is no payment validation or data path from a submitted transfer to MCP execution. The MCP balance service remains free and returns data regardless of payment. The diagram's wallet transfer is to the resolved address, not to an escrow or an Onoma-verified recipient.

## Repository map

```text
onoma/
  index.html                    Single page entry point
  package.json, package-lock.json  Scripts and pinned dependency tree
  src/main.js                   UI, ENS reads, quote request, wallet transfer
  src/consent.js                ENSIP-24 reads and ENSIP-28 EOA verification
  src/preferences.js            Restricted ERC-7930 parser and encoder
  src/style.css                 Entire responsive visual system
  api/mcp.js                    Vercel JSON-RPC endpoint, two tools
  scripts/create-wallets.mjs    Fresh key generation, exclusive local .env creation
  scripts/deploy-resolver.mjs    One-time resolver deployment
  scripts/register-name.mjs      Parent .eth commit/reveal registration
  scripts/create-agent.mjs       UserRegistry deployment/attachment and analyst registration
  scripts/configure-name.mjs     Parent records and scoped EAC grant
  scripts/publish-endpoint.mjs   Agent context and MCP endpoint record writes
  scripts/publish-consent.mjs    ENSIP-28 EOA consent signing and record writes
  scripts/publish-preference.mjs ENSIP-31 Sepolia-native preference write
  scripts/check-resolution.mjs   Read-only ENS readiness fixture
  scripts/check-preferences.mjs  Local parser/encoder assertions
  scripts/check-mcp.mjs          Handler checks and live balance read
  scripts/check-delegation.mjs   Simulates denial AND sends operator write: mutating
  scripts/check-payment.mjs      Sends real Sepolia test ETH: mutating
  README.md, PROGRESS.md, AI_USAGE.md   Existing project documentation
  .env.example, .gitignore       Public placeholders and ignored secrets
  ONOMA_PROJECT_CONTEXT.md      This handover
```

`node_modules/`, `dist/` and `.env` are locally present but ignored; they are not tracked. No custom contract source, lint configuration, TypeScript configuration, test runner configuration, or Vercel configuration file exists. One-time scripts can mutate chain state and are not safe to rerun blindly; `create-agent.mjs` tries to register the same label again, and `check-payment.mjs` sends funds on every run. Script constants include deployment addresses, project names and fixture values. They are not dynamic user-supplied service values; the frontend obtains the key resolution values at runtime.

# 3. ENS Integration

## Live names and addresses

Read-only RPC inspection during this audit returned:

| Item | Sepolia value |
|---|---|
| Parent | `onoma-fleet.eth` |
| Agent subname | `analyst.onoma-fleet.eth` |
| Address record of both | `0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA` |
| Project owner / payment EOA | `0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA` |
| EAC operator / consented account | `0x25BFd8C6B4f81154f60Ee09eEeA85BD6F271A052` |
| Permissioned Resolver proxy, both names | `0xdB0238C042A565f7B60E7C142DBA9a4Bffc9613b` |
| Parent UserRegistry proxy | `0x96A559460e819547Db958DcdDAB97bAB5113713E` (deployment history; attached in `scripts/create-agent.mjs`) |
| ENSv2 ETH registry | `0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4` (deployment script / official table) |
| ENSv2 ETH registrar | `0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3` |
| Verifiable Factory | `0xda70306c98e97ece36f997a21368e53298572991` |
| Permissioned Resolver implementation | `0x115eb53f0c60696633855f90b138178fb40b2b2c` |
| UserRegistry implementation | `0x0822d199699f0a9d378617817a1439663234a126` |

The Universal Resolver proxy used by viem's chain configuration is `0xeEeEEEeE14D718C2B47D9923Deab1335E144EeEe`. Contract addresses above are network-specific; consult [ENS deployment documentation](https://docs.ens.domains/learn/deployments#sepolia-ensv2) and verify bytecode before future writes. The developer-provided full docs, partial ENSv2 extract, transcripts and prior-winner research remain one directory above this repository in the workspace; they are not currently included in the Git repository.

The parent owner granted the operator setter rights for the text key `com.onoma.availability`. Parent resolves it to `available`; the analyst's corresponding record was absent at audit time. The resolver's per-key grant applies to **all names served by that resolver**, not per name. It is not a spending limit. A protected context update was simulated and reverted; the successful availability update was mined. No fresh write was performed during this audit.

## ENSIP-25 — registry/name verification (draft)

Purpose: bind a claimed ENS name back to a particular on-chain agent-registry entry. Required lookup key is `agent-registration[<ERC-7930 registry address>][<agentId>]`; any nonempty value attests association. **Not implemented:** no ERC-8004 registration, no identifier, no parameterized record, no verification loop or live evidence. `src/main.js` explicitly warns that registry identity verification is unavailable. Do not equate ENSIP-28 account consent with ENSIP-25 identity verification. See [ENSIP-25](https://docs.ens.domains/ensip/25).

## ENSIP-26 — agent context and endpoint (draft)

Purpose: publish an agent's context and discover protocol endpoints. `src/main.js` calls `client.getEnsText` for `agent-context` and `agent-endpoint[mcp]`; `scripts/publish-endpoint.mjs` writes them. At audit, analyst records resolved to:

```text
agent-context = Onoma Analyst is a deterministic experimental service. It provides free Sepolia balance checks and quotes via its MCP endpoint; no AI inference or paid execution is currently provided.
agent-endpoint[mcp] = https://onoma-fleet.vercel.app/api/mcp
```

Parent context is `Onoma Fleet: an experimental agent identity and discovery project on Sepolia.` Parent MCP endpoint is absent. Endpoint write: [Sepolia transaction](https://sepolia.etherscan.io/tx/0xeb35a7a09d54009b1997d958a1ed90b0dcc1f4708cd0c5e44a342c96ca0753b7). Resolution demonstrates publication and reachability, not authentication of server behavior or a verified agent registry identity. Client assumes this particular `quote_balance_check` tool and JSON response rather than doing full MCP initialization/discovery, and does not protect against a malicious name owner publishing a malicious endpoint. [ENSIP-26](https://docs.ens.domains/ensip/26).

## ENSIP-28 — owned-account consent (draft)

Purpose: list operating accounts and prove each account consented to association. `scripts/publish-consent.mjs` signs EIP-712 consent with the operator and writes the listing and proof; `src/consent.js` `readData()` and `verifyAccounts()` read through Universal Resolver, decode words, check expiry, recover EOA signer and compare. The app displays each result and distinguishes operating from payment account.

```text
accounts[11155111] = ABI-encoded address 0x25BFd8C6B4f81154f60Ee09eEeA85BD6F271A052
accounts[11155111][0x25bfd8c6b4f81154f60ee09eeea85bd6f271a052] = ABI-encoded (expiresAt, signature)
```

Audit read recovered the operator and returned `verified: true`, expiry `1799122772` seconds (2027-01-05 UTC; check actual clock before use). Proof record transaction: [Sepolia](https://sepolia.etherscan.io/tx/0xdfb7f1929567fc19bdb73009ba153364925b0d80ec8edfd5bb370e134ebc0682); list transaction: [Sepolia](https://sepolia.etherscan.io/tx/0x3605204aecc0bff49304de7084becf29f15b4cd16b9d53bf6301eb3eaf1790d8). EIP-712 fields: node, accountChainId, account, expiresAt; domain name `ENS Name Owned Accounts`, version `1`, Sepolia chain ID. The verifier only supports EOAs on Sepolia. It deliberately reports accounts with bytecode as unsupported; ERC-1271 contract accounts and other chains are not implemented. It uses browser wall clock for expiry, does not verify current ENS ownership history or prove actual control of any other resource, and a currently valid signature cannot be unilaterally revoked by its signer until expiry without name-owner cooperation. A listing has to be freshly checked when relied on. [ENSIP-28](https://docs.ens.domains/ensip/28).

## ENSIP-31 — payment preferences (draft)

Purpose: list accepted/preferred assets and chains as ERC-7930 bytes in ENSIP-24 data record `payment-preference`; recipient address is resolved separately. Analyst's audit read:

```text
payment-preference = 0x0001000003aa36a700
decoded = [{ chainId: "11155111", token: null }]  // native Sepolia ETH
```

`scripts/publish-preference.mjs` writes; `src/preferences.js` `evmNativePreference()` encodes and `parsePreferences()` reads; UI displays but does **not** use it to authorize, constrain or select a payment. [Record transaction](https://sepolia.etherscan.io/tx/0x571deef04dda7275f190ed7051e50f42fd0456c3506aa11711d91b0a9b2368be). Parser supports only version-1 EVM entries with 1–8 byte canonical nonzero chain reference and zero- or 20-byte address; it rejects other valid namespaces/forms wholesale as unsupported. It does not express asset equivalence across chains. Absence of an asset does not establish rejection. A malformed record must be ignored entirely, not partly trusted. [ENSIP-31](https://docs.ens.domains/ensip/31), [ERC-7930](https://eips.ethereum.org/EIPS/eip-7930).

# 4. Feature Implementation Status

Status labels are scoped to the evidence specified, not a claim of production readiness.

| Feature | Status | Implementation Details | Relevant Files | Evidence | Remaining Work |
|---|---|---|---|---|---|
| Parent/subname registration | COMPLETED AND TESTED | One parent and one subname, real ENSv2 Sepolia | `scripts/register-name.mjs`, `scripts/create-agent.mjs` | Fresh address and resolver reads; registration txs below | More fleet lifecycle; dynamic provisioning |
| Resolution / discovery | COMPLETED AND TESTED | Name input resolves address/context/endpoint | `src/main.js` | Production browser previously observed; fresh RPC audit | Failure and race tests, mobile and independent browser checks |
| Registry identity / ENSIP-25 | NOT IMPLEMENTED | No registry entry, reciprocal claim or check | — | Code inspection | Register/verify actual entry; reject mismatch |
| Account consent / ENSIP-28 | PARTIALLY IMPLEMENTED | Sepolia EOA EIP-712 proof and expiry check | `src/consent.js`, `scripts/publish-consent.mjs` | Fresh on-chain read recovered signer | ERC-1271, other chains, negative tests, ownership lifecycle |
| Payment preferences / ENSIP-31 | PARTIALLY IMPLEMENTED | Publishes and displays EVM subset | `src/preferences.js`, `scripts/publish-preference.mjs` | Fresh bytes and parser tests | More complete standards support, fresh checks, actual routing |
| Key-scoped EAC | COMPLETED AND TESTED | Operator can write one text key on shared resolver | `scripts/configure-name.mjs`, `scripts/check-delegation.mjs` | Mined allowed write; denied simulation from prior run | Independent denial tests; explain cross-name scope |
| MCP endpoint | PARTIALLY IMPLEMENTED | Stateless hand-coded JSON-RPC subset | `api/mcp.js` | Live `tools/list`, quote and balance responses | SDK compliance/client interoperability, protocol negotiation, rate limits |
| Quote | PARTIALLY IMPLEMENTED | Zero-price quote, expiry, arbitrary input address | `api/mcp.js`, `src/main.js` | Public JSON response; browser demo previously observed | Authentication, schema/expiry validation, binding to service and payment |
| Wallet integration | IMPLEMENTED BUT UNTESTED | Injected wallet, Sepolia check, send transaction | `src/main.js` | Code/build; no successful browser-wallet test | Browser tests, rejection/chain-change/receipt states |
| Direct Sepolia transfer | COMPLETED AND TESTED | Script resolves ENS then transfers test ETH | `scripts/check-payment.mjs` | Confirmed 0.000001 ETH tx below | Distinguish from quote and application payment verification |
| Payment validation / unauthorized-recipient rejection | NOT IMPLEMENTED | No quote signature, allowlist, escrow or receipt-to-job binding | `src/main.js`, `api/mcp.js` | Inspection | Design and enforce recipient/amount/chain/expiry, replay protection |
| Paid service execution | NOT IMPLEMENTED | Balance tool is free and ungated | `api/mcp.js` | Endpoint code | Verify settlement before service; idempotence |
| External AI client / genuine agent | NOT IMPLEMENTED | No deployed AI model or client demonstrated | — | Code inspection; README | Working AI runtime and honest agent workflow |
| Production hosting | COMPLETED AND TESTED | Vercel HTTPS URL | `index.html`, `api/mcp.js` | HTTP 200, MCP responses | Monitor deployment and public access |
| UI guidance and responsiveness | PARTIALLY IMPLEMENTED | Single page, CSS breakpoint | `src/main.js`, `src/style.css` | Prior browser view; CSS inspection | Responsive/device testing, real step navigation, accessibility |
| Automated tests / CI | PARTIALLY IMPLEMENTED | Standalone assertion and live scripts; no CI | `scripts/check-*.mjs` | Checks below | Negative, integration and regression coverage |
| Demo video / submission | NOT IMPLEMENTED | No video or submission artifact found | — | Repository inspection only | Record, submit and verify eligibility |

# 5. Current User Experience

One route `/` contains a static header, “Resolve / Verify / Quote / Pay” strip, a name form, and dynamically appended results. The strip is descriptive, not navigable; only Resolve is marked active. `/api/mcp` is a serverless API, not a page. The visual style uses off-white, ENS-blue `#0080bc`, dark `#011a25`, pale blue, DM Sans/DM Mono via Google Fonts, outlined cards, rounded buttons and generous whitespace. No explicit animations are defined. CSS has a `max-width:650px` layout that stacks inputs and record text; actual cross-device responsive behavior has not been comprehensively tested.

Journey: visit site → manually enter ENS name → resolve address, context and MCP URL → read consent verification and preferences → optionally enter an address for the service quote → optionally enter a test ETH amount → connect an injected browser wallet already on Sepolia → review/sign transaction in wallet → see submitted transaction link. The service quote is zero; the payment field is independent and transfers whatever amount the visitor selects. The UI doesn't execute `check_balance`, tie a quote to payment, check the receipt, or provide a delivered service. Clicking external endpoint discloses the input address and visitor network information to that endpoint. No proof guarantees the endpoint belongs to the name owner beyond a name-owner-controlled text record.

UX concerns: steps imply a complete guided workflow when they are static; no default discovery/browse list, no clear in-app link between quote and free service, no responsive browser audit, no wallet confirmation/receipt status, no independent registry verification, no MCP compatibility indicator, and consent/record reads run sequentially before quote and payment controls render. On resolution failure one error replaces all results; concurrent name submissions/late response ordering is not explicitly guarded. App copy must not imply paid service or verified recipient. Real output is escaped using `textContent`, but arbitrary HTTPS endpoint calls and untrusted response fields are still a security/privacy boundary.

# 6. Payment Architecture and Security

In `src/main.js`, `getEnsAddress({name})` reads the payment address; immediately before a transaction it re-resolves and refuses if the value differs from the initially displayed address. It checks `eth_chainId === 0xaa36a7`, requests wallet accounts, requires `parseEther(amount)>0`, and uses `wallet.sendTransaction`. It displays a submitted transaction hash, not a confirmed receipt. Wallet confirmation remains the user's responsibility. A chain/account change race after checks is not comprehensively handled. There is no explicit independent owner/registry attestation, no positive authorization of recipient by an application policy, and no check of ENSIP-31 preferences in the send path. Unverified or absent account consent does **not** disable payment. `operator` is a consented operating account and is not the resolved payment account.

`quote_balance_check` returns price `0`, chain ID, input address and a five-minute expiry using server time. It is unsigned, unauthenticated, unbound to a payer, recipient, transaction, identity or job; UI does not verify its fields or expiry, does not discover tool schemas, and displays whatever the endpoint returns as a claim. There is no accounting or receipt validation, no payment verifier, no escrow, no spending cap, no replay protection, no refund/dispute logic, and no link between a payment and output. The API is open CORS and unauthenticated; no explicit rate limiting, size limits or origin policy are implemented. Public RPC failures can block results. The API returns errors but is not a hardened production service.

ENS data and MCP output can contain adversarial text. UI uses `textContent` for displayed records/quote, reducing HTML injection risk; it only calls an HTTPS endpoint after a click. However, it will call any HTTPS endpoint named in user-selected ENS data and does not authenticate the service or constrain redirected requests. Quote fields are untrusted. Input is shared with that endpoint. The app does not implement unauthorized-recipient rejection beyond checking whether the address changed after initial resolution. A legitimate ENS name owner can change the payout; ENS resolution or EAC is not an anti-fraud guarantee. EAC governs writes to ENS, never spending or custody. No private keys belong in browser bundles or Vercel environment for the current flow.

# 7. MCP and AI Agent Integration

Endpoint: `https://onoma-fleet.vercel.app/api/mcp`. `api/mcp.js` supports POST JSON-RPC `initialize`, `ping`, `tools/list`, `tools/call`, notification requests returning 202, and OPTIONS CORS. It responds to initialize with fixed protocol version `2025-03-26`; full version negotiation, session lifecycle, protocol conformance and an actual external MCP client's interoperability have **not** been demonstrated. GET returns 405. No SDK is used. It accepts `application/json`, and returns JSON with `content` and `structuredContent`.

Tool schemas: `quote_balance_check` and `check_balance`; both accept an object with one required string `address` (Ethereum address); `additionalProperties:false` is declared. Handler checks `isAddress` but does not explicitly reject extra arguments. The first returns a free quote; second reads a block and balance at that block. An external client able to interoperate can discover/call these tools; this claim is limited to raw JSON-RPC checks, not a tested AI agent.

Request (public, user-selected address):

```json
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"quote_balance_check","arguments":{"address":"0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA"}}}
```

Actual audit response, abbreviated to `structuredContent` (quote is unsigned and expires):

```json
{"service":"Sepolia balance check","address":"0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA","price":"0","asset":"ETH","chainId":11155111,"expiresAt":"2026-12-06T04:51:07.484Z","note":"Free testnet quote; no payment required."}
```

Actual `check_balance` audit response at block `12280211`: `balanceEth` was `0.049993869411393007`, chain `11155111`; values are snapshots and will change. Earlier a browser-local SmolLM2-135M model was downloaded and run, but misidentified wallet addresses as IP addresses; it was removed. It did not implement hosted MCP AI or agent-to-agent execution. User preferred a no-key option if available, but no reliable no-key agent has been validated. Avoid asserting this deterministic service is an AI agent.

# 8. Testing and Verification

Audit checks, 2026-12-06:

- `npm run build`: **passed**, Vite 6.4.6. Output includes `dist/assets/index-BQEIn8Jh.js`.
- `node scripts/check-preferences.mjs`: **passed**; tests mainnet/Sepolia native encodings, truncated and noncanonical examples. Limited unit coverage, not a full ERC-7930 conformance suite.
- `npm run check:ens`: **passed**, `ur.integration-tests.eth` → `0x2222222222222222222222222222222222222222` on Sepolia.
- `node scripts/check-mcp.mjs`: **passed**, tool list, invalid address rejection, live read at block `12280209`. This calls handler in-process using a small response stub; it is not an external MCP client.
- `npm audit --omit=dev`: **0 vulnerabilities reported** at audit time; excludes dev dependencies and is not a security audit.
- Public `tools/list`, quote and balance requests: **passed** by HTTP. Fresh ENS reads, signature recovery and preference decoding: **passed** as described above. No chain mutation was performed for this audit.
- Lint/type-check: **not run; no scripts/configuration defined**. No automated browser/E2E, negative consent test suite, payment safety tests, formal contract verification, or external MCP SDK integration test found.
- Previous browser observations: production resolved name and quote, local browser displayed account consent and payment preferences. No successful browser-wallet transaction has been tested. The 0.000001 ETH payment was a script, not a UI-to-service payment. Previous protected EAC write was **simulation**, not a mined reverted transaction. `scripts/check-delegation.mjs` and `scripts/check-payment.mjs` are mutating and were not rerun for this read-only audit.

Evidence transactions:

| Action | Sepolia explorer |
|---|---|
| Resolver deployment | [0xadd485…73f9f](https://sepolia.etherscan.io/tx/0xadd4859788c737b9cfae390956e9e54f4422719f6dd00978eba333859ee73f9f) |
| Parent registration | [0x2caf38…64e4e](https://sepolia.etherscan.io/tx/0x2caf388d7fbbf743b14d9430c7706e3c192b881a53ea286605bb75b070464e4e) |
| Child registry deployment | [0x005eda…5c82a](https://sepolia.etherscan.io/tx/0x005eda39d46d781f130abe537f54024eb8784cea6c291b1ed19d221d8775c82a) |
| Parent registry attachment | [0x32fead…bc8a6](https://sepolia.etherscan.io/tx/0x32fead8096b38732da49801d7098b23a1b6c288aac897d3643b39a9f407bc8a6) |
| Subname registration | [0xed4a53…e2418](https://sepolia.etherscan.io/tx/0xed4a53d1abbb65e1a80823f49bddc7ec365475d3cf79ee88a9c8eba5deae2418) |
| EAC grant | [0xb1bfd0…a7941](https://sepolia.etherscan.io/tx/0xb1bfd08c09da83c968435a4c94bfd849d25026e18b2bdd1b1404c6898bda7941) |
| Operator availability update | [0xf4aacb…aa0f](https://sepolia.etherscan.io/tx/0xf4aacb0b34266d9e2641e78230957313b8567651cc89f4d9a99197f66b83aa0f) |
| ENSIP-26 endpoint | [0xeb35a7…753b7](https://sepolia.etherscan.io/tx/0xeb35a7a09d54009b1997d958a1ed90b0dcc1f4708cd0c5e44a342c96ca0753b7) |
| ENSIP-28 consent proof / list | [proof](https://sepolia.etherscan.io/tx/0xdfb7f1929567fc19bdb73009ba153364925b0d80ec8edfd5bb370e134ebc0682), [list](https://sepolia.etherscan.io/tx/0x3605204aecc0bff49304de7084becf29f15b4cd16b9d53bf6301eb3eaf1790d8) |
| ENSIP-31 preference | [0x571dee…368be](https://sepolia.etherscan.io/tx/0x571deef04dda7275f190ed7051e50f42fd0456c3506aa11711d91b0a9b2368be) |
| Scripted direct transfer | [0x036aca…4b299](https://sepolia.etherscan.io/tx/0x036aca7dd53f005c83f43f2960bbebeb7cf261bdb6b08a164bb5e8a8db04b299) |

Transaction IDs above come from earlier operation logs and `PROGRESS.md`; current audit checked fresh state, not every receipt independently. Their existence/status should be rechecked before submission.

# 9. Deployment Status

Production `https://onoma-fleet.vercel.app/` returned HTTP 200. Its referenced `index-BQEIn8Jh.js` SHA-256 matched the freshly built local asset (`455ad0c3767e05b3d2ef90a55179a42bbe89d964d37fd30234c2bed0f4fcf3d5`), so the audited frontend matches the deployed frontend bytes. **Exact deployed commit is not independently established:** Vercel CLI had no valid local credentials, and matching a bundle cannot distinguish commits with identical frontend. The current public API responses are consistent with `api/mcp.js`, but a full deployed source/commit identity was not verified. Local HEAD is `d459d0dceff8d8a918239b1c5a5c4ffa0804c179`. User imported GitHub repo to Vercel; production updates followed pushes. No `vercel.json` exists; Vercel auto-detects Vite and `api/` functions. Vercel account settings and secret names were not independently inspected.

`.env.example` lists `OWNER_PRIVATE_KEY`, `OPERATOR_PRIVATE_KEY`, `SEPOLIA_RPC_URL`. Scripts actually read the first two using Node's `--env-file=.env`; the code paths inspected use default `http()` rather than the example RPC variable. Hosted public frontend/API require no application secret variables as currently implemented. Local Vercel CLI reported no credentials despite the user's separate successful Vercel dashboard login/import. No API key should be committed or exposed to the client. Model-provider credentials are absent from current implementation.

# 10. Development History

| Commit | Milestone |
|---|---|
| `36167d1` | Initial safeguards and documents; `.env` ignore checked before commit |
| `73dc5f8` | Initial live Sepolia Resolve UI |
| `8eb80e5` | ENS readiness test and local throwaway-wallet generator |
| `c7f9f8e` | Parent name, resolver deployment and EAC grant scripts |
| `21dc69e` | Child registry and first agent subname |
| `5ea4358` | EOA account-consent verification and browser transfer UI |
| `7d695cc` | Free MCP-like quote/balance service |
| `1a59556` | RPC timeout and quote-path fix |
| `dfa2008` | Documented published ENS MCP endpoint |
| `4edf3af` | ENSIP-31 preference publication and parsing |
| `d459d0d` | Scripted Sepolia payment test and AI model cut |

Resolver was deployed before records. ENS writes run from local owner account and use ENSv2 DNS-encoded setters; operator permissions were narrowed to one text key. One shared resolver makes this grant key-wide across all names on it. The first model attempt was removed after observed incorrect explanations. The existing `PROGRESS.md` has chronological claims, some stale earlier bullets; later entries supersede them. As of audit start there were no uncommitted changes. This new context document itself is an untracked change until explicitly committed; no commit/push is made as part of this audit.

# 11. Remaining Work

Estimates below are rough solo engineering effort, not promises; hosted credentials, network behavior and external services may change them.

| Priority / task | Dependencies / files | Complexity | Blocker / risk |
|---|---|---|---|
| P0: genuine useful AI agent and actual agent-to-agent task | Model/runtime, `api/mcp.js`, UI | High | No validated provider-free model/service; model quality and deployment time |
| P0: real external MCP client interoperability | MCP SDK/transport, `api/mcp.js` | Medium | Handwritten subset; test initialization, calls, errors and actual client |
| P0: secure coherent quote → payment → service or explicitly cut paid claims | `src/main.js`, `api/mcp.js`, payment-verification design | High | No authentication, binding, settlement verification, replay protection or paid execution |
| P0: verify full public demo and video | browser wallet, deployed service, funding, recording | Medium | Browser wallet flow untested; 2–4 minute narrated video and submission unknown |
| P0: failure-safe identity/recipient handling | `src/consent.js`, `src/main.js`, tests | High | Consent is not registry identity; malicious/stale records and endpoint; user-visible trust boundaries |
| P1: ENSIP-25 bidirectional registry binding | ERC-8004 Sepolia registry and metadata, ENS record, UI | Medium–high | Validate current registry addresses and standards; do not fake verification |
| P1: ENSIP-28 ERC-1271 + expiry/negative tests | `src/consent.js` | Medium | Contract-account calls on appropriate chain; consent expiration |
| P1: link payment preferences to actual payment decision | `src/preferences.js`, `src/main.js` | Medium | Exact asset/chain interpretation, record freshness; nonexclusive list |
| P1: add externally verifiable EAC demonstration | resolver transactions, `scripts/check-delegation.mjs`, UI | Medium | Existing denied case is a simulation; key scope crosses names |
| P1: test/guard MCP endpoint and payment threats | API, browser, test suite | High | Open endpoint, quota, input privacy, authentication and untrusted content |
| P2: guided UX, mobile/accessibility, error/receipt states | `src/main.js`, `src/style.css` | Medium | Steps currently cosmetic, no mobile acceptance testing |
| P2: CI, lint/type checking, negative and regression tests | `package.json`, tests, CI | Medium | No existing runner or CI |
| P2: submission docs, spec files and AI disclosure | README, `AI_USAGE.md`, docs | Low–medium | Source/spec files currently outside repository; check redistribution and staleness |
| P3: fleet spawn/prune, indexer, reputation, dispute handling | New services/contracts | High | Scope and security exceed current MVP |
| P3: production custody, audits and mainnet | Security review, infrastructure | Very high | Existing code/test wallets are testnet-only and unaudited |

# 12. Hackathon Readiness

Demonstrable now: resolve parent/subname, inspect real ENS address/context/endpoint, show EOA signed consent and ENSIP-31 preference, request a real free quote from the published endpoint, call a deterministic balance tool, show on-chain EAC delegation and a prior direct Sepolia transfer. Live demo works at public URL as checked. The exact browser UI-to-wallet transaction remains untested; the script transfer is separate. The free quote does not require payment.

Cannot honestly demonstrate: a genuine AI agent, external agent hiring another agent, verified ERC-8004/ENSIP-25 identity, a paid quote leading to a gated service, wallet payment verified by the app, spending enforcement via ENS, or full MCP interoperability. The sponsor explicitly asks for AI agents, so current eligibility is at risk despite strong ENS integration. “No hard-coded values” must be evaluated against production UX: runtime resolves ENS records, but scripts, API service capabilities, test fixture, deployed protocol addresses and contract setup contain constants. Fixed protocol configuration is different from faking dynamic results, yet avoid claiming blanket compliance without judge interpretation. Only one registered analyst subname exists.

Recommended sequence: establish one honest, useful AI-driven task and test an actual external client; decide a narrow coherent free or verifiably paid job; implement registry/name verification and failure states; verify a browser wallet transaction and receipt independently; then polish, record and submit. A small correct demo is preferable to an unverifiable pile of standards. Preserve current real data and clearly label anything excluded.

# 13. Final Handover Summary

Onoma is a Vite/viem single-page Sepolia ENSv2 prototype with public Vercel frontend and a deterministic JSON-RPC MCP-like balance service. `onoma-fleet.eth` and `analyst.onoma-fleet.eth` resolve to a project EOA through a deployed Permissioned Resolver. A UserRegistry holds the subname. ENSIP-26 context/endpoint, EOA ENSIP-28 signed consent, ENSIP-31 Sepolia-native preference and an EAC per-text-key operator grant are real. A script sent a small Sepolia transfer to the name-resolved address; the browser wallet flow is not verified and no payment gates the free tool. No AI agent, ENSIP-25 registry verification, ERC-1271, full protocol conformance, paid execution, or submission video has been completed. A small local model was tried and cut for inaccurate output. The frontend bundle at the public URL matches the local audited build; exact Vercel commit is unverified. Preserve `.env` secrets, never request keys in chat, keep test wallets testnet-only, avoid running mutating scripts casually, and continue from local HEAD `d459d0dceff8d8a918239b1c5a5c4ffa0804c179` after reviewing this audit and current chain/deployment state.

## UI update after the historical audit

Commit `14a3fa8` expanded spacing across the page, clarified the hero copy, and added a lookup visualization for the featured analyst. Its statuses are driven by the existing live Sepolia reads and verification results; movement runs only during an active lookup, with a reduced-motion fallback. The demo action starts the lookup, and on mobile brings the visual into view. The explorer continues to show the underlying records and failures. This UI does not enable payment execution or demonstrate an external AI client.

Verification at the time of the change: local browser lookup returned the analyst's account consent, registry association and payment preferences; a 375-pixel mobile viewport was inspected; the Vite production build and the existing firewall, settlement and unauthorized-recipient tests passed. Hallmark's rendered check reported zero failures and warnings, with one spacing note. Production deployment of this specific update was not confirmed at that time.

## Website and application split

The public website is now separate from the Vite application. `/app/explorer` retains the existing Sepolia identity lookup, `/app/playground` invokes the free MCP balance service, `/app/fleet` can read the live resolver, recipient and signer, and `/app/developers` discovers and invokes actual MCP tools. `vercel.json` rewrites application paths to the Vite entry point. The website's commerce scenarios and future use cases are explicitly conceptual; paid execution is disabled. Local browser tests covered identity, tool discovery and quote call, free balance read and fleet records; the production rewrite has not yet been verified. Hallmark rendered desktop and mobile: zero failures, two reflex findings, one warning and eight informational notes. The complete paid workflow and external AI-client integration remain unfinished.

A local playground scenario now signs a synthetic quote and checks a changed recipient using `validatePayment`; it reports the actual rejection reasons without sending a transaction. Production `/app/explorer` was subsequently checked by direct HTTP request and returned the deployed Vite entry. This does not verify all route refreshes or complete paid execution.

The playground now provides a guided free MCP walkthrough with actual status and failure states. A local browser run completed identity resolution, registry and consent checks, free quote and balance read at Sepolia block 12281416; invalid-address input was also checked. These results come from the same service and do not establish independent payment authorization or paid execution.

The judge-facing playground now includes an ENS-resolved analyst-address shortcut, expandable evidence at each live MCP stage, and separate matching/changed-recipient validator simulations with synthetic inputs. The explorer groups identity, service and payment records and links address records to Sepolia Etherscan. A local browser completed the live sequence and observed both simulation outcomes; Hallmark reported no failures for the playground, with one reflex and four informational notes. Paid execution and genuine AI-client integration remain open.

Fleet role evidence reads the analyst's resolver, ENS recipient, signer record, operating-account consent and registry association on Sepolia. The developer console can copy its current JSON-RPC tool request. The fleet role read was checked in a local browser; no role alone authorizes spending.
