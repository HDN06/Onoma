import { createPublicClient, createWalletClient, http, parseAbi, toHex } from 'viem'
import { packetToBytes } from 'viem/ens'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'

const operator = privateKeyToAccount(process.env.OPERATOR_PRIVATE_KEY)
const client = createPublicClient({ chain: sepolia, transport: http() })
const wallet = createWalletClient({ account: operator, chain: sepolia, transport: http() })
const name = 'onoma-fleet.eth'
const resolver = await client.getEnsResolver({ name })
if (!resolver) throw new Error('Resolver missing')
const abi = parseAbi(['function setText(bytes name,string key,string value)'])
const dnsName = toHex(packetToBytes(name))
let denied = false
try { await client.simulateContract({ account: operator, address: resolver, abi, functionName: 'setText', args: [dnsName, 'agent-context', 'unauthorized'] }) } catch (error) {
  if (!String(error).includes('0x4b27a133')) throw error
  denied = true
}
if (!denied) throw new Error('Operator unexpectedly permitted to change agent-context')
console.log('Protected agent-context write reverted during simulation.')
const { request } = await client.simulateContract({ account: operator, address: resolver, abi, functionName: 'setText', args: [dnsName, 'com.onoma.availability', 'available'] })
const hash = await wallet.writeContract(request); console.log(`Operator availability update: ${hash}`)
const receipt = await client.waitForTransactionReceipt({ hash }); if (receipt.status !== 'success') throw new Error('Operator update reverted')
const value = await client.getEnsText({ name, key: 'com.onoma.availability' })
if (value !== 'available') throw new Error(`Unexpected availability: ${value}`)
console.log(`Resolved availability: ${value}`)
