import { createPublicClient,createWalletClient,encodeAbiParameters,http,namehash,parseAbi,toHex } from 'viem'
import { packetToBytes } from 'viem/ens'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'
import { consentTypes,verifyAccounts } from '../src/consent.js'

const owner=privateKeyToAccount(process.env.OWNER_PRIVATE_KEY), operator=privateKeyToAccount(process.env.OPERATOR_PRIVATE_KEY)
const client=createPublicClient({chain:sepolia,transport:http()}), wallet=createWalletClient({account:owner,chain:sepolia,transport:http()})
const name='analyst.onoma-fleet.eth', resolver=await client.getEnsResolver({name}), chain=11155111n
if (!resolver || await client.getChainId()!==Number(chain)) throw new Error('Wrong chain or missing resolver')
const expiresAt=BigInt(Math.floor(Date.now()/1000)+30*86400)
const signature=await operator.signTypedData({domain:{name:'ENS Name Owned Accounts',version:'1',chainId:Number(chain)},types:consentTypes,primaryType:'Consent',message:{node:namehash(name),accountChainId:chain,account:operator.address,expiresAt}})
const abi=parseAbi(['function setData(bytes name,string key,bytes value)'])
async function write(key,value) { const {request}=await client.simulateContract({account:owner,address:resolver,abi,functionName:'setData',args:[toHex(packetToBytes(name)),key,value]}); const hash=await wallet.writeContract(request); console.log(`${key}: ${hash}`); const receipt=await client.waitForTransactionReceipt({hash}); if(receipt.status!=='success') throw new Error('Write reverted') }
await write(`accounts[${chain}][${operator.address.toLowerCase()}]`,encodeAbiParameters([{type:'uint256'},{type:'bytes'}],[expiresAt,signature]))
await write(`accounts[${chain}]`,encodeAbiParameters([{type:'address'}],[operator.address]))
const result=await verifyAccounts(client,name)
if(result.length!==1 || !result[0].verified) throw new Error(`Verification failed: ${JSON.stringify(result,(_,v)=>typeof v==='bigint'?v.toString():v)}`)
console.log(`Verified consent for ${operator.address}, expiring ${expiresAt}`)
