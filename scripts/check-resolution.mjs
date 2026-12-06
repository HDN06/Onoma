import { createPublicClient, http } from 'viem'
import { sepolia } from 'viem/chains'

// ENS's published Universal Resolver readiness fixture.
const client = createPublicClient({ chain: sepolia, transport: http() })
const address = await client.getEnsAddress({ name: 'ur.integration-tests.eth' })
if (address?.toLowerCase() !== '0x2222222222222222222222222222222222222222') {
  throw new Error(`Unexpected readiness result: ${address}`)
}
console.log(`Sepolia ENS readiness fixture resolved: ${address}`)
