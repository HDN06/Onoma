# MVP status — in progress

Production: https://onoma-fleet.vercel.app. The current GitHub commit and deployed version should be checked independently after each push.

Working: real Sepolia ENS parent and analyst subname; ENSIP-26 endpoint; EOA consent verification; EVM payment-preference reading; free deterministic MCP balance service; verified scoped EAC record grant. The official MCP SDK client successfully listed and called the live balance tool. One-click discovery is implemented. The arbitrary transfer UI was removed while authenticated payment remains unfinished; no payment firewall is claimed.

The server has been migrated locally to the official MCP SDK and adds discovery and ENS inspection tools. Local SDK interoperability passes; production verification is pending.

Not complete: authenticated quotes, payment firewall, wallet transaction flow tied to a quote, payment-to-service settlement, ENSIP-25 registry verification, AI-agent interaction, and comprehensive security and browser testing. A prior scripted Sepolia transfer was separate from service delivery. The free service does not require payment. No universal identity or payment safety is implied by account consent.

To inspect: visit the production URL, enter `analyst.onoma-fleet.eth`, read the records and request the free quote. The live endpoint is `https://onoma-fleet.vercel.app/api/mcp`; `node scripts/check-mcp-client.mjs` runs an independent official SDK client. ENS endpoint transaction: https://sepolia.etherscan.io/tx/0xeb35a7a09d54009b1997d958a1ed90b0dcc1f4708cd0c5e44a342c96ca0753b7.
