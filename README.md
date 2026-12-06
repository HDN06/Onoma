<img width="3000" height="1000" alt="image" src="https://github.com/user-attachments/assets/442f9244-0857-421c-8210-7cf1fdb3a2f2" />


# Onoma — Know who you pay.
<!-- <img width="940" height="600" alt="yeahhhhhh 2026-12-06 at 7 36 39 PM" src="https://github.com/user-attachments/assets/460a1dd0-49f5-4336-973a-23b2ee20c02c" /> -->

Onoma helps applications inspect an agent service's ENS identity and test payment instructions before trusting a recipient.

| Quick glance | Details |
| --- | --- |
| Live demo | [onoma-fleet.vercel.app](https://onoma-fleet.vercel.app) · [Playground](https://onoma-fleet.vercel.app/app/playground) · [Agent Explorer](https://onoma-fleet.vercel.app/app/explorer) |
| Demo / showcase | [Onoma on ETHGlobal](https://ethglobal.com/showcase/onoma-o5q8b) |
| Event | [ETHGlobal Agentic Markets](https://ethglobal.com/events/agenticmarkets) |
| Target partner track | ENS — integration of agent identity and ENSv2 infrastructure; eligibility is subject to sponsor judging. |
| Network | Ethereum Sepolia (`11155111`) |
| Featured identity | `analyst.onoma-fleet.eth` · ERC-8004 Sepolia agent ID **11947** |
| Current state | Live ENS inspection, MCP tools and free balance service. Paid execution and an external AI-client demonstration are **not complete**. |

**TL;DR:** Agents need more than an opaque address to inspect who is offering a service and where a payment would go. Onoma combines live ENS records, ERC-8004 association checks, signed account consent, payment preferences and MCP service discovery in a guided experience. Its staged payment validator checks a quote against an independently supplied recipient and policy; the complete paid flow remains disabled.

## Judging Criteria Alignment Matrix

The categories below follow [ETHGlobal's published judging criteria](https://ethglobal.com/events/agenticmarkets/info/details).

| Criterion | Evidence in Onoma | Current boundary |
| --- | --- | --- |
| **Technicality** | ENSv2 resolver and scoped delegation; draft ENSIP-25/26/28/31 records; ERC-8004 association; EIP-712 EOA consent; official MCP SDK. See [`src/registry.js`](src/registry.js), [`src/consent.js`](src/consent.js), [`api/mcp.js`](api/mcp.js). | Consent and registry association do not authorize a payment. Contract-account consent is unsupported. |
| **Originality** | Brings identity evidence and recipient-policy comparison into one agent-service workflow; the playground contrasts matching and changed recipients. See [`src/product.js`](src/product.js) and [`src/firewall.js`](src/firewall.js). | An integration of existing standards and tools; no claim that Onoma invented them. |
| **Practicality** | The public Sepolia app resolves a registered name, checks association and consent, discovers an MCP endpoint, and runs a free balance check. | The free service is deterministic; paid execution, production security and AI-driven execution are unfinished. |
| **Usability (UI/UX/DX)** | No wallet or account is required for the free demo. Explorer, Playground, Fleet and Developer Console expose records, real MCP calls and failure states. | The wallet module is not connected to a tested paid UI. |
| **WOW Factor** | Run a live identity-to-service walkthrough, then change the recipient in a labeled local simulation and observe the validator's `Recipient mismatch`. | The simulation uses synthetic inputs; it is not a submitted payment. |

## System Architecture & Agentic Workflow

The diagram separates the **live identity and free-service path** from the **staged paid path**. Dashed lines denote functionality that is disabled or not verified end to end. Recipient rejection is demonstrated locally with synthetic inputs; no payment is sent. An AI client is a supported integration target, not a completed AI-driven demonstration.

```mermaid
flowchart TD
    A["User / AI Agent"] --> B["Onoma Application"]
    B --> C["ENSv2 Identity Layer"]
    C --> D["Draft ENSIP-25<br/>Registry Association"]
    C --> E["Draft ENSIP-26<br/>Service Discovery"]
    C --> F["Draft ENSIP-28<br/>Account Consent"]
    C --> G["Draft ENSIP-31<br/>Payment Preferences"]
    D --> H["ERC-8004 Registry"]
    E --> I["MCP Services<br/>Free balance check live"]
    F --> J["EIP-712 Consent Verification"]
    G --> K["Payment Preference Decoder"]
    H --> L["Agent Passport<br/>Scoped evidence and results"]
    I --> L
    J --> L
    K --> L
    L -.-> M["Signed Service Quote<br/>Staged"]
    M -.-> N["Onoma Payment Validator<br/>Staged; local simulation"]
    N -.-> O{"Valid Payment?"}
    O -.->|"Rejected in simulation"| P["Block Unauthorized Recipient<br/>Synthetic test"]
    O -.->|"Approved; staged"| Q["Ethereum Sepolia Payment"]
    Q -.-> R["Settlement Verification"]
    R -.-> S[("Upstash Redis")]
    R -.-> T["Service Delivery"]

    classDef orange fill:#FF7A00,stroke:#CC6200,color:#FFFFFF
    classDef cream fill:#FFF7E8,stroke:#FF7A00,color:#1A1A1A
    classDef dark fill:#1A1A1A,stroke:#FF7A00,color:#FFFFFF
    classDef danger fill:#FEE2E2,stroke:#DC2626,color:#991B1B
    classDef staged fill:#FFF7E8,stroke:#FF7A00,stroke-dasharray:5 5,color:#1A1A1A

    class B,C,L orange
    class D,E,F,G cream
    class H,I,J,K dark
    class P danger
    class M,N,O,Q,R,S,T staged
```

The passport reports individual checks; it does **not** establish that an agent or service is safe, or that an operating account may receive payments. ENSIP-25, 26, 28 and 31 remain drafts.

### Current status and evidence

Last checked **December 6, 2026**, against repository commit `f8387ad`. These are scoped observations, not a security audit or a guarantee of future availability.

| Capability | Status | Evidence and limits |
| --- | --- | --- |
| ENS identity and agent records | **Live on Sepolia** | [`analyst.onoma-fleet.eth`](https://sepolia.app.ens.domains/analyst.onoma-fleet.eth) resolves through the project's [permissioned resolver](https://sepolia.etherscan.io/address/0xdB0238C042A565f7B60E7C142DBA9a4Bffc9613b). Records can change; read them live. |
| Registry association and EOA consent | **Live checks; local negative tests** | ERC-8004 agent **11947** and ENS association are checked in [`src/registry.js`](src/registry.js); EOA consent is checked in [`src/consent.js`](src/consent.js). Registry mismatch, missing attestation and wrong-chain cases passed in `node scripts/test-registry.mjs`. Association does not prove safety; consent is not recipient authorization. |
| MCP discovery and free balance service | **Live service** | `node scripts/check-mcp-client.mjs` used the official MCP SDK to read Sepolia block **12282964**. It is deterministic and free; the quote is unauthenticated. |
| Recipient mismatch | **Local simulation** | `node scripts/test-wallet-payment.mjs` rejected an unauthorized recipient before a wallet transaction request. The playground uses synthetic identities and policy inputs; it does not send a payment. |
| Payment storage and settlement | **Staged; paid execution disabled** | [`api/commerce-status`](https://onoma-fleet.vercel.app/api/commerce-status) reported Redis connected and the dedicated signer not configured. Local firewall and settlement negative tests passed; the paid flow is not verified end to end. |
| External AI-client execution | **Not demonstrated** | MCP tools are available, but no genuine AI-driven client execution is claimed. |

Historical onchain evidence: [resolver deployment](https://sepolia.etherscan.io/tx/0xadd4859788c737b9cfae390956e9e54f4422719f6dd00978eba333859ee73f9f) · [agent registration](https://sepolia.etherscan.io/tx/0x36128343268d7d8f73d2691fa4467facfdba7b94deed37371a5346b7ef8be8a1) · [ENS association](https://sepolia.etherscan.io/tx/0xd178058518bb5f136630e8e39aeabc7a058f1a4899ad9842320c225f8bcaef92) · [scoped delegation](https://sepolia.etherscan.io/tx/0xb1bfd08c09da83c968435a4c94bfd849d25026e18b2bdd1b1404c6898bda7941). The previously recorded direct Sepolia transfer was not payment for a service.

### What a judge can run now

1. **Trigger:** Open the [Playground](https://onoma-fleet.vercel.app/app/playground), choose **Use analyst address** to resolve the featured address from ENS, and start the walkthrough. A different Ethereum address can be entered instead.
2. **Discover and inspect:** The frontend calls the public [MCP endpoint](https://onoma-fleet.vercel.app/api/mcp) to resolve `analyst.onoma-fleet.eth`, check the registry association and inspect operating-account consent. The Explorer separately reads ENS records with viem. See [`src/product.js`](src/product.js), [`src/main.js`](src/main.js) and [`api/mcp.js`](api/mcp.js).
3. **Request and execute the free service:** MCP returns an **unauthenticated, zero-cost** quote and reads the requested address's Sepolia balance at a block. The UI shows each response and links the resulting block on Etherscan. No transaction or state update is required for this free workflow.
4. **Test recipient validation:** Choose the matching or changed-recipient simulation. The browser signs a synthetic quote with temporary test identities and calls [`validatePayment`](src/firewall.js); the changed recipient is rejected. No wallet request or transaction is made.
5. **Inspect results:** Expand each stage or use the [Developer Console](https://onoma-fleet.vercel.app/app/developers) to discover tools, call them and inspect JSON responses.

The walkthrough's MCP results come from the same service; they are not independent proof of service safety. The service is deterministic software, **not an AI model**. An external AI client can integrate through MCP, but a genuine AI-driven client has not yet been demonstrated.

### Staged paid workflow — not enabled

The intended flow binds an expiring EIP-712 quote to service, request, payer, recipient, chain, asset and amount; checks fresh ENS-derived policy; requests a wallet transaction; independently verifies its Sepolia receipt; and atomically redeems it in Redis before returning a report. Implementation is staged in [`src/commerce-core.js`](src/commerce-core.js), [`src/payment-policy.js`](src/payment-policy.js), [`src/wallet-payment.js`](src/wallet-payment.js), [`src/settlement.js`](src/settlement.js), [`src/redemption-store.js`](src/redemption-store.js) and [`api/commerce.js`](api/commerce.js).

**Do not treat this as a working payment product:** the paid API is disabled by default, the browser-wallet-to-service flow has not passed end-to-end security testing, and payment/retry behavior is not fully verified. The last recorded production readiness check showed Redis connected and the dedicated service signer unconfigured. A prior [Sepolia transfer](https://sepolia.etherscan.io/tx/0x036aca7dd53f005c83f43f2960bbebeb7cf261bdb6b08a164bb5e8a8db04b299) was a separate script, not payment for a service. See [`MVP_STATUS.md`](MVP_STATUS.md).

### Tech stack

| Layer | Implementation |
| --- | --- |
| Frontend | Vite, vanilla JavaScript and CSS; viem for Sepolia reads. Entry points: [`src/main.js`](src/main.js), [`src/product.js`](src/product.js), [`src/marketing.js`](src/marketing.js). |
| Service / agent interface | Node.js serverless MCP endpoint using `@modelcontextprotocol/sdk` Streamable HTTP and Zod: [`api/mcp.js`](api/mcp.js). No hosted AI model or agent framework is claimed. |
| Onchain infrastructure | Existing ENSv2 contracts and ERC-8004 Sepolia registry; project deployment and record scripts in [`scripts/`](scripts/). |
| Staged commerce storage | `@upstash/redis` for server-only quote and redemption primitives: [`src/redemption-store.js`](src/redemption-store.js). |
| Hosting | Vercel; app route rewrites in [`vercel.json`](vercel.json). |

### Repository map and trust boundaries

| Path | Responsibility |
| --- | --- |
| [`src/main.js`](src/main.js), [`src/product.js`](src/product.js) | Explorer, guided playground, fleet and MCP console. |
| [`src/registry.js`](src/registry.js), [`src/consent.js`](src/consent.js), [`src/preferences.js`](src/preferences.js) | Registry association, EOA consent and payment-preference checks. |
| [`api/mcp.js`](api/mcp.js) | Public deterministic MCP tools and free balance service. |
| [`src/firewall.js`](src/firewall.js), [`src/payment-policy.js`](src/payment-policy.js) | Quote-validation primitive and live ENS-derived policy assembly; not a complete payment firewall. |
| [`api/commerce.js`](api/commerce.js), [`src/settlement.js`](src/settlement.js), [`src/redemption-store.js`](src/redemption-store.js) | Disabled paid endpoint, settlement checks and server-side Redis redemption primitives. |
| [`scripts/`](scripts/) | Deployment, record publication, read-only checks and negative tests. Some scripts mutate Sepolia; inspect them before running. |

The browser never needs the Redis token or service signing key for the free demo. The registry owner, consented operating account, payment recipient and quote signer are distinct roles; do not infer one role's authority from another. ENS record delegation does not restrict wallet spending.

## Partner & Sponsor Tech Integrations (Verifiable Proof)

### ENS and ENSv2 — targeted partner integration

- **What it does:** ENS gives the analyst a discoverable name, resolver, context and MCP endpoint. The app checks draft ENSIP-25 registry association, draft ENSIP-28 EOA consent and draft ENSIP-31 payment preferences; draft ENSIP-26 provides agent context and endpoint records. ENSIP-25, 26, 28 and 31 are **drafts**.
- **Code:** [`src/main.js`](src/main.js), [`src/registry.js`](src/registry.js), [`src/consent.js`](src/consent.js), [`src/preferences.js`](src/preferences.js), [`scripts/publish-endpoint.mjs`](scripts/publish-endpoint.mjs), [`scripts/publish-consent.mjs`](scripts/publish-consent.mjs), [`scripts/publish-preference.mjs`](scripts/publish-preference.mjs).
- **Sepolia evidence:** [Permissioned resolver](https://sepolia.etherscan.io/address/0xdB0238C042A565f7B60E7C142DBA9a4Bffc9613b) · [parent UserRegistry](https://sepolia.etherscan.io/address/0x96A559460e819547Db958DcdDAB97bAB5113713E) · [analyst subname registration](https://sepolia.etherscan.io/tx/0xed4a53d1abbb65e1a80823f49bddc7ec365475d3cf79ee88a9c8eba5deae2418) · [MCP endpoint record](https://sepolia.etherscan.io/tx/0xeb35a7a09d54009b1997d958a1ed90b0dcc1f4708cd0c5e44a342c96ca0753b7).
- **Delegation boundary:** The operator's `com.onoma.availability` grant is key-scoped across names served by the shared resolver. [Delegation transaction](https://sepolia.etherscan.io/tx/0xb1bfd08c09da83c968435a4c94bfd849d25026e18b2bdd1b1404c6898bda7941). ENS Enhanced Access Control governs records; it **does not limit wallet spending**.

### ERC-8004 and Ethereum Sepolia — identity and onchain evidence

- **What it does:** The analyst's ENS name and registry entry attest to their association. This verifies a specific association, not service safety, quality, AI capability or payment authority.
- **Code:** [`src/registry.js`](src/registry.js), [`scripts/register-erc8004.mjs`](scripts/register-erc8004.mjs), [`scripts/link-erc8004.mjs`](scripts/link-erc8004.mjs).
- **Evidence:** [ERC-8004 Sepolia identity registry `0x8004A818BFB912233c491871b3d84c89A494BD9e`](https://sepolia.etherscan.io/address/0x8004A818BFB912233c491871b3d84c89A494BD9e) · agent ID **11947** · [registration transaction](https://sepolia.etherscan.io/tx/0x36128343268d7d8f73d2691fa4467facfdba7b94deed37371a5346b7ef8be8a1) · [ENS association transaction](https://sepolia.etherscan.io/tx/0xd178058518bb5f136630e8e39aeabc7a058f1a4899ad9842320c225f8bcaef92).

### MCP and Upstash — implementation dependencies

- **MCP:** The official `@modelcontextprotocol/sdk` exposes service discovery, identity inspection, free quoting and balance tools at [the public endpoint](https://onoma-fleet.vercel.app/api/mcp). See [`api/mcp.js`](api/mcp.js) and [`scripts/check-mcp-client.mjs`](scripts/check-mcp-client.mjs). This is an interoperability interface, not evidence that an AI client has run.
- **Upstash Redis:** `@upstash/redis` backs staged server-side quote storage and atomic redemption primitives. The isolated production diagnostic tested concurrent retries and rejected a different transaction; it did not test a complete paid service. See [`src/redemption-store.js`](src/redemption-store.js), [`api/storage-check.js`](api/storage-check.js) and [`scripts/check-storage-live.mjs`](scripts/check-storage-live.mjs). Upstash is an infrastructure dependency; no partner-prize claim is made.

## Hackathon Freshness & Provenance (Anti-Plagiarism Check)

- The repository's first recorded commit, `36167d1` on December 6, 2026, initializes Onoma's safeguards; subsequent commits record the ENS setup, MCP service, verification, UI and staged commerce work. Inspect `git log --reverse` and [`PROGRESS.md`](PROGRESS.md) for the sequence and transaction evidence.
- Onoma-specific application code, integration scripts, documentation and design in this repository were developed during the recorded hackathon work. The commit history is the available evidence; it does not establish that every idea, specification or dependency was created from scratch.
- Existing open-source components and protocols include ENSv2 contract implementations, viem, Vite, the official MCP SDK, Zod and Upstash's Redis SDK. The resolver was deployed as a proxy using existing ENS infrastructure; Onoma does **not** claim to have authored those protocol contracts. See [`scripts/deploy-resolver.mjs`](scripts/deploy-resolver.mjs) and [`package.json`](package.json).
- Codex assisted implementation, tests and documentation; Hallmark informed the design audit; the ribbon asset was supplied by the project owner. A browser-local model experiment was removed after unreliable results. See [`AI_USAGE.md`](AI_USAGE.md) and [`DESIGN.md`](DESIGN.md).

## Quickstart & Local Reproduction

**Requirements:** Node.js 20+ and npm. The local browser needs internet access to Sepolia RPC and the public MCP endpoint. No wallet, private key or Redis credentials are needed for the free demo.

```bash
git clone https://github.com/HDN06/Onoma.git
cd Onoma
cp .env.example .env
npm ci
npm run dev
```

Open the local URL printed by Vite, then visit `/app/playground`. Click **Use analyst address** and **Run live walkthrough**; expand each stage for the returned evidence. Test both recipient scenarios in the same screen. The local frontend currently calls the **hosted** MCP endpoint; `npm run dev` alone does not run the Vercel `api/` functions locally.

The copied `.env` contains placeholders. Keep `ONOMA_PAID_ENABLED=false`; never commit secrets, put keys in `VITE_` variables or place owner/operator keys on the server. For the production build and focused security checks:

```bash
npm run build
node scripts/test-firewall.mjs
node scripts/test-settlement.mjs
node scripts/test-wallet-payment.mjs
```

For a live MCP SDK check, run `node scripts/check-mcp-client.mjs`. Network access and current Sepolia availability are required. More deployment history, limitations and test evidence are in [`PROGRESS.md`](PROGRESS.md), [`MVP_STATUS.md`](MVP_STATUS.md) and [`ONOMA_PROJECT_CONTEXT.md`](ONOMA_PROJECT_CONTEXT.md).
