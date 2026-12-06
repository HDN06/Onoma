import { createPublicClient, createWalletClient, encodeAbiParameters, encodeFunctionData, http, keccak256, parseAbi, parseEventLogs, stringToHex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'

if (!process.env.OWNER_PRIVATE_KEY) throw new Error('Missing OWNER_PRIVATE_KEY in .env')
const account = privateKeyToAccount(process.env.OWNER_PRIVATE_KEY)
const client = createPublicClient({ chain: sepolia, transport: http() })
const wallet = createWalletClient({ account, chain: sepolia, transport: http() })
const factory = '0xda70306c98e97ece36f997a21368e53298572991'
const implementation = '0x115eb53f0c60696633855f90b138178fb40b2b2c'
const abi = parseAbi(['function deployProxy(address implementation, uint256 salt, bytes data)', 'event ProxyDeployed(address indexed sender, address indexed proxyAddress, uint256 salt, address implementation)'])
const init = parseAbi(['function initialize((address account, uint256 roleBitmap)[] grants, bytes[] calls)'])
if (await client.getChainId() !== sepolia.id) throw new Error('Wrong chain')
for (const address of [factory, implementation]) if (!await client.getBytecode({ address })) throw new Error(`No deployed contract at ${address}`)
const salt = BigInt(keccak256(encodeAbiParameters([{ type: 'bytes32' }, { type: 'address' }, { type: 'uint256' }], [keccak256(stringToHex('OwnedResolver')), account.address, 0n])))
const data = encodeFunctionData({ abi: init, functionName: 'initialize', args: [[{ account: account.address, roleBitmap: 0x1111111111111111111111111111111111111111111111111111111111111111n }], []] })
const { request } = await client.simulateContract({ account, address: factory, abi, functionName: 'deployProxy', args: [implementation, salt, data] })
const hash = await wallet.writeContract(request)
console.log(`Deployment transaction: ${hash}`)
const receipt = await client.waitForTransactionReceipt({ hash })
if (receipt.status !== 'success') throw new Error('Deployment reverted')
const [event] = parseEventLogs({ abi, eventName: 'ProxyDeployed', logs: receipt.logs })
if (!event || !await client.getBytecode({ address: event.args.proxyAddress })) throw new Error('Resolver deployment not verified')
console.log(`Resolver: ${event.args.proxyAddress}`)
