import {createPublicClient,createWalletClient,http,parseAbi,toHex} from 'viem'
import {packetToBytes} from 'viem/ens'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
const owner=privateKeyToAccount(process.env.OWNER_PRIVATE_KEY),service=privateKeyToAccount(process.env.SERVICE_PRIVATE_KEY)
const client=createPublicClient({chain:sepolia,transport:http()}),wallet=createWalletClient({account:owner,chain:sepolia,transport:http()})
const name='analyst.onoma-fleet.eth',resolver=await client.getEnsResolver({name})
if(!resolver||await client.getChainId()!==sepolia.id)throw new Error('Wrong chain or missing resolver')
const current=await client.getEnsText({name,key:'com.onoma.quote-signer'})
if(current)throw new Error('Quote signer is already configured; inspect before changing')
const abi=parseAbi(['function setText(bytes name,string key,string value)'])
const {request}=await client.simulateContract({account:owner,address:resolver,abi,functionName:'setText',args:[toHex(packetToBytes(name)),'com.onoma.quote-signer',service.address]})
const hash=await wallet.writeContract(request);console.log(`Signer authorization transaction: ${hash}`)
const receipt=await client.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw new Error('Write reverted')
if((await client.getEnsText({name,key:'com.onoma.quote-signer'}))?.toLowerCase()!==service.address.toLowerCase())throw new Error('Signer record mismatch')
console.log(`Authorized service signer: ${service.address}`)
