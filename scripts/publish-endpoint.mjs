import {createPublicClient,createWalletClient,http,parseAbi,toHex} from 'viem'
import {packetToBytes} from 'viem/ens'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
const account=privateKeyToAccount(process.env.OWNER_PRIVATE_KEY)
const client=createPublicClient({chain:sepolia,transport:http()}),wallet=createWalletClient({account,chain:sepolia,transport:http()})
const name='analyst.onoma-fleet.eth',endpoint='https://onoma-fleet.vercel.app/api/mcp'
const resolver=await client.getEnsResolver({name})
if(!resolver || await client.getChainId()!==sepolia.id) throw new Error('Missing resolver or wrong chain')
const abi=parseAbi(['function setText(bytes name,string key,string value)'])
async function write(key,value){const {request}=await client.simulateContract({account,address:resolver,abi,functionName:'setText',args:[toHex(packetToBytes(name)),key,value]});const hash=await wallet.writeContract(request);console.log(`${key}: ${hash}`);const receipt=await client.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw new Error('Record write reverted')}
await write('agent-context','Onoma Analyst is a deterministic experimental service. It provides free Sepolia balance checks and quotes via its MCP endpoint; no AI inference or paid execution is currently provided.')
await write('agent-endpoint[mcp]',endpoint)
const resolved=await client.getEnsText({name,key:'agent-endpoint[mcp]'})
if(resolved!==endpoint) throw new Error('Published endpoint did not resolve')
console.log(`Resolved endpoint: ${resolved}`)
