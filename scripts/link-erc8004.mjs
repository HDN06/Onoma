import {createPublicClient,createWalletClient,http,parseAbi,toHex} from 'viem'
import {packetToBytes} from 'viem/ens'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
import {registryKey,verifyRegistry} from '../src/registry.js'
const account=privateKeyToAccount(process.env.OWNER_PRIVATE_KEY),client=createPublicClient({chain:sepolia,transport:http()}),wallet=createWalletClient({account,chain:sepolia,transport:http()})
const name='analyst.onoma-fleet.eth',descriptor={chainId:11155111,registry:'0x8004A818BFB912233c491871b3d84c89A494BD9e',agentId:'11947'}
const resolver=await client.getEnsResolver({name});if(!resolver||await client.getChainId()!==sepolia.id)throw new Error('Wrong chain or missing resolver')
const abi=parseAbi(['function setText(bytes name,string key,string value)'])
async function write(key,value){const {request}=await client.simulateContract({account,address:resolver,abi,functionName:'setText',args:[toHex(packetToBytes(name)),key,value]});const hash=await wallet.writeContract(request);console.log(`${key}: ${hash}`);const receipt=await client.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw new Error('Write reverted')}
await write(registryKey(descriptor.chainId,descriptor.registry,descriptor.agentId),'1')
await write('com.onoma.registry',JSON.stringify(descriptor))
const result=await verifyRegistry(client,name,descriptor);if(!result.verified)throw new Error('Registry verification failed')
console.log('Verified registry association:',JSON.stringify(result))
