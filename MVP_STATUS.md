# MVP status — in progress

Production: https://onoma-fleet.vercel.app. The current GitHub commit and deployed version should be checked independently after each push.

Working: real Sepolia ENS parent and analyst subname; ENSIP-26 endpoint; EOA consent verification; EVM payment-preference reading; free deterministic MCP balance service; verified scoped EAC record grant. The official MCP SDK client successfully listed and called the live balance tool. One-click discovery is implemented. The arbitrary transfer UI was removed while authenticated payment remains unfinished; no payment firewall is claimed.

The server uses the official MCP SDK and adds discovery and ENS inspection tools. Local SDK interoperability passes; the deployed endpoint was tested with the official client for balance, ENS resolution, EOA consent and payment preferences on Sepolia. This is not a demonstration of an AI client.

An isolated signed-quote validation primitive has passing negative tests but is not integrated or sufficient for payment authorization; quote issuance, trust establishment, replay protection and settlement verification are missing.

Prototype policy assembly now reads the live ERC-8004 association, consent, ENS payout address and payment preference. The signed quote format includes asset and chain, and tests cover signature changes and recipient mismatch. This is still not a complete payment firewall: no server signer or authenticated paid quote exists, fresh inputs are not an atomic snapshot, and no durable settlement or redemption is implemented. Do not deploy the owner or operator key to host a quote signer.

A dedicated service signer has been generated locally and its public address authorized in ENS. Upstash storage and settlement-validation primitives are being integrated; atomic concurrency, hosted configuration and the complete paid flow have not been verified. Paid execution remains disabled.

The Vercel readiness endpoint reported Redis connected but the service signer absent. A signer-authorized diagnostic against production Redis passed concurrent idempotent retry and rejected a different transaction, using isolated test data and no payment. A disabled-by-default server quote and redemption implementation is present; it is not evidence of a working paid service. Configure the dedicated key securely, test actual payment and retries, review abuse controls, and only then consider enabling it.

An unconnected wallet module checks the signed quote and fresh policy, includes the quote ID as transaction input, and waits for two confirmations. Its unauthorized-recipient unit test prevents any wallet transaction request. It has not been tested with an actual browser wallet or connected to the UI.

Not complete: authenticated quotes, payment firewall, wallet transaction flow tied to a quote, payment-to-service settlement, AI-agent interaction, and comprehensive security and browser testing. A prior scripted Sepolia transfer was separate from service delivery. The free service does not require payment. No universal identity or payment safety is implied by account consent.

ERC-8004 Sepolia identity ID 11947 and its ENSIP-25 association are on-chain and verified from the registry metadata and ENS record. The registry pointer is self-published; association does not establish registry credibility, safety or service quality. The local browser displayed the verified association, and the deployed SDK tool returned both `claim: true` and `attested: true` for the live name.

To inspect: visit the production URL, enter `analyst.onoma-fleet.eth`, read the records and request the free quote. The live endpoint is `https://onoma-fleet.vercel.app/api/mcp`; `node scripts/check-mcp-client.mjs` runs an independent official SDK client. ENS endpoint transaction: https://sepolia.etherscan.io/tx/0xeb35a7a09d54009b1997d958a1ed90b0dcc1f4708cd0c5e44a342c96ca0753b7.

The redesigned local explorer has been browser-tested for featured identity resolution and live verification results. The redesigned interface does not enable the staged paid flow; browser-wallet, mobile and production verification remain outstanding.

Onoma's supplied orange ribbon and brand palette are used in the refined explorer. The featured lookup was verified in a local browser against live Sepolia records. Hallmark's rendered desktop/mobile lint reported clean after the refinement; paid execution and a genuine external AI-client demonstration remain incomplete.

UI update (`14a3fa8`): the hero now describes ENS identity and payment-detail inspection, with an animation driven by the live lookup's actual stages and results. Section spacing and mobile presentation were refined. The local browser and production build passed the checks recorded in `ONOMA_PROJECT_CONTEXT.md`; this is not a paid execution or external AI-client demonstration.

Website/application split: `/` is a conceptual product narrative; `/app/explorer` performs real ENS lookup and checks, `/app/playground` executes the free balance tool, `/app/fleet` reads live records, and `/app/developers` discovers and calls MCP tools. Local browser checks passed for each listed live capability. The application does not yet provide the full requested payment flow, wallet UI, agent-passport evidence tabs, permission inspector, or genuine AI integration. Vercel direct-route refresh remains to be checked after deployment.

The playground now includes a local unauthorized-recipient scenario using the actual validation primitive and synthetic policy/identities. A browser run rejected the mismatch without a wallet or network request. This is not an end-to-end paid transaction test. Production `/app/explorer` returned the deployed app entry on direct request.

The playground's guided free walkthrough now performs live MCP identity, registry, consent, free quote and balance calls with per-stage states and inspectable responses. A local browser completed the sequence and rejected invalid input. It uses responses from the same MCP service; it is not independent payment verification, an AI-client demonstration or a paid transaction.

Judge-facing refinement: the playground resolves the analyst address on request, displays per-stage live evidence and runs matching and changed-recipient simulations with synthetic policy inputs. The explorer groups real records and links addresses to Sepolia Etherscan. Browser checks passed for the live walkthrough and both simulations. These do not constitute paid settlement or external AI execution.

Fleet live evidence now includes the registry owner and signed operating-account consent alongside the resolver, recipient and quote signer. The MCP console supports copying a tool request. The local fleet read was browser-tested against Sepolia.
