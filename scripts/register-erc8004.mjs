// One-time Sepolia registration. Do not rerun: this mints another token.
import {createPublicClient,createWalletClient,http,parseAbi,parseEventLogs} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
const account=privateKeyToAccount(process.env.OWNER_PRIVATE_KEY)
const client=createPublicClient({chain:sepolia,transport:http()}), wallet=createWalletClient({account,chain:sepolia,transport:http()})
const registry='0x8004A818BFB912233c491871b3d84c89A494BD9e'
const abi=parseAbi(['function register(string agentURI) returns (uint256)','function tokenURI(uint256) view returns (string)','function ownerOf(uint256) view returns (address)','event Registered(uint256 indexed agentId,string agentURI,address indexed owner)'])
if(await client.getChainId()!==sepolia.id||!await client.getBytecode({address:registry}))throw new Error('Wrong chain or missing registry code')
const metadata={type:'https://eips.ethereum.org/EIPS/eip-8004#registration-v1',name:'Onoma Analyst',description:'Deterministic experimental Sepolia balance service. No AI inference or paid execution.',services:[{name:'ENS',endpoint:'analyst.onoma-fleet.eth',version:'v1'},{name:'MCP',endpoint:'https://onoma-fleet.vercel.app/api/mcp',version:'2025-06-18'}],active:true,x402Support:false}
const uri=`data:application/json;base64,${Buffer.from(JSON.stringify(metadata)).toString('base64')}`
const {request}=await client.simulateContract({account,address:registry,abi,functionName:'register',args:[uri]})
const hash=await wallet.writeContract(request);console.log(`Registration transaction: ${hash}`)
const receipt=await client.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw new Error('Registration reverted')
const events=parseEventLogs({abi,eventName:'Registered',logs:receipt.logs,strict:true})
const event=events.find(e=>e.address.toLowerCase()===registry.toLowerCase()&&e.args.owner.toLowerCase()===account.address.toLowerCase())
if(!event)throw new Error('Registered event missing: inspect receipt before rerunning')
const id=event.args.agentId
if((await client.readContract({address:registry,abi,functionName:'ownerOf',args:[id]})).toLowerCase()!==account.address.toLowerCase())throw new Error('Unexpected owner')
if(await client.readContract({address:registry,abi,functionName:'tokenURI',args:[id]})!==uri)throw new Error('URI mismatch')
console.log(`Registry ${registry}, agent ID ${id}`)
