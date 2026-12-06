import { createPublicClient, createWalletClient, encodeAbiParameters, encodeFunctionData, http, keccak256, namehash, parseAbi, parseEventLogs, stringToHex, toHex, zeroAddress } from 'viem'
import { packetToBytes } from 'viem/ens'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'

const owner = privateKeyToAccount(process.env.OWNER_PRIVATE_KEY)
const client = createPublicClient({ chain: sepolia, transport: http() })
const wallet = createWalletClient({ account: owner, chain: sepolia, transport: http() })
const factory = '0xda70306c98e97ece36f997a21368e53298572991'
const impl = '0x0822d199699f0a9d378617817a1439663234a126'
const ethRegistry = '0xd4ebcbbdf463c9c45784603db0ddd499bc44a8b4'
const parent = 'onoma-fleet.eth'
const name = `analyst.${parent}`
const resolver = await client.getEnsResolver({ name: parent })
if (!resolver || await client.getChainId() !== sepolia.id) throw new Error('Missing parent resolver or wrong chain')
const factoryAbi = parseAbi(['function deployProxy(address implementation,uint256 salt,bytes data)', 'event ProxyDeployed(address indexed sender,address indexed proxyAddress,uint256 salt,address implementation)'])
const initAbi = parseAbi(['function initialize((address account,uint256 roleBitmap)[] grants)'])
const registryAbi = parseAbi(['function setSubregistry(uint256 anyId,address registry)', 'function getSubregistry(string label) view returns (address)', 'function register(string label,address owner,address subregistry,address resolver,uint256 roleBitmap,uint64 expiry) returns (uint256)'])
const resolverAbi = parseAbi(['function setAddress(bytes name,uint256 coinType,bytes value)', 'function setText(bytes name,string key,string value)'])
async function send(address, abi, functionName, args) {
  const { request } = await client.simulateContract({ account: owner, address, abi, functionName, args })
  const hash = await wallet.writeContract(request); console.log(`${functionName}: ${hash}`)
  const receipt = await client.waitForTransactionReceipt({ hash }); if (receipt.status !== 'success') throw new Error(`${functionName} reverted`)
  return receipt
}
let registry = await client.readContract({ address: ethRegistry, abi: registryAbi, functionName: 'getSubregistry', args: ['onoma-fleet'] })
if (registry === zeroAddress) {
  const salt = BigInt(keccak256(encodeAbiParameters([{type:'bytes32'},{type:'bytes32'},{type:'uint256'}],[keccak256(stringToHex('UserRegistry')),namehash(parent),0n])))
  const data = encodeFunctionData({ abi: initAbi, functionName: 'initialize', args: [[{account:owner.address,roleBitmap:0x1111111111111111111111111111111111111111111111111111111111111111n}]] })
  const receipt = await send(factory,factoryAbi,'deployProxy',[impl,salt,data])
  const [event] = parseEventLogs({abi:factoryAbi,eventName:'ProxyDeployed',logs:receipt.logs})
  registry = event.args.proxyAddress
  console.log(`Registry: ${registry}`)
  await send(ethRegistry,registryAbi,'setSubregistry',[BigInt(keccak256(stringToHex('onoma-fleet'))),registry])
}
const expiry = BigInt(Math.floor(Date.now()/1000) + 300 * 86400)
await send(registry,registryAbi,'register',['analyst',owner.address,zeroAddress,resolver,0n,expiry])
const dns = toHex(packetToBytes(name))
await send(resolver,resolverAbi,'setAddress',[dns,60n,owner.address])
await send(resolver,resolverAbi,'setText',[dns,'agent-context','Onoma analyst: an experimental Sepolia agent identity. Agent execution and quotes are not yet live.'])
console.log(`Agent name: ${name}`)
console.log(`Resolved address: ${await client.getEnsAddress({name})}`)
