import { createPublicClient, createWalletClient, encodeFunctionData, http, parseAbi, toBytes, toHex } from 'viem'
import { packetToBytes } from 'viem/ens'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'

const owner = privateKeyToAccount(process.env.OWNER_PRIVATE_KEY)
const operator = privateKeyToAccount(process.env.OPERATOR_PRIVATE_KEY)
const client = createPublicClient({ chain: sepolia, transport: http() })
const wallet = createWalletClient({ account: owner, chain: sepolia, transport: http() })
const name = 'onoma-fleet.eth'
const expectedResolver = '0xdB0238C042A565f7B60E7C142DBA9a4Bffc9613b'
const abi = parseAbi(['function setAddress(bytes name,uint256 coinType,bytes value)', 'function setText(bytes name,string key,string value)', 'function grantSetterRoles(bytes setter,address account)'])
const resolver = await client.getEnsResolver({ name })
if (!resolver || resolver.toLowerCase() !== expectedResolver.toLowerCase()) throw new Error('Name does not resolve to the expected deployed resolver')
async function send(functionName, args) {
  const { request } = await client.simulateContract({ account: owner, address: resolver, abi, functionName, args })
  const hash = await wallet.writeContract(request); console.log(`${functionName}: ${hash}`)
  const receipt = await client.waitForTransactionReceipt({ hash }); if (receipt.status !== 'success') throw new Error(`${functionName} reverted`)
}
const dnsName = toHex(packetToBytes(name))
await send('setAddress', [dnsName, 60n, toHex(toBytes(owner.address))])
await send('setText', [dnsName, 'agent-context', 'Onoma Fleet: an experimental agent identity and discovery project on Sepolia.'])
const setter = encodeFunctionData({ abi, functionName: 'setText', args: [dnsName, 'com.onoma.availability', ''] })
await send('grantSetterRoles', [setter, operator.address])
console.log('Configured address, context, and availability-key delegation.')
