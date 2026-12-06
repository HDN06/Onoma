# Progress

- Repository and secret-exclusion safeguards initialized and pushed.
- Initial Resolve UI reads ENS address and ENSIP-26 text records using a Sepolia client. The ENS readiness fixture resolved to its expected address against the default RPC; production build passes. Browser verification, quoting, payment, ENS setup and deployment remain outstanding.
- Two fresh local Sepolia-only accounts were generated; both balances were zero at creation. Their keys are in ignored `.env` with owner-only file permissions.
- Permissioned resolver deployed on Sepolia at `0xdB0238C042A565f7B60E7C142DBA9a4Bffc9613b` (transaction `0xadd4859788c737b9cfae390956e9e54f4422719f6dd00978eba333859ee73f9f`). `onoma-fleet.eth` was registered (transaction `0x2caf388d7fbbf743b14d9430c7706e3c192b881a53ea286605bb75b070464e4e`) with that resolver, then address and agent-context records were written.
- Delegated `com.onoma.availability` to the operator. The operator's update was mined (`0xf4aacb0b34266d9e2641e78230957313b8567651cc89f4d9a99197f66b83aa0f`) and independently resolved as `available`; a protected `agent-context` write reverted in simulation. Resolver permissions apply to that key across all names served by the resolver, not only this name.
