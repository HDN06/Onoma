import {createPublicClient,createWalletClient,http,parseAbi,toHex} from 'viem'
import {packetToBytes} from 'viem/ens'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
import {readData} from '../src/consent.js'
import {evmNativePreference,parsePreferences} from '../src/preferences.js'
const account=privateKeyToAccount(process.env.OWNER_PRIVATE_KEY), client=createPublicClient({chain:sepolia,transport:http()}), wallet=createWalletClient({account,chain:sepolia,transport:http()})
const name='analyst.onoma-fleet.eth', resolver=await client.getEnsResolver({name})
if(!resolver||await client.getChainId()!==sepolia.id) throw new Error('Wrong network or missing resolver')
const value=evmNativePreference(sepolia.id),abi=parseAbi(['function setData(bytes name,string key,bytes value)'])
const {request}=await client.simulateContract({account,address:resolver,abi,functionName:'setData',args:[toHex(packetToBytes(name)),'payment-preference',value]})
const hash=await wallet.writeContract(request);console.log(`Payment preference transaction: ${hash}`)
const receipt=await client.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw new Error('Record write reverted')
const actual=await readData(client,name,'payment-preference');if(actual!==value||parsePreferences(actual)[0].chainId!==String(sepolia.id))throw new Error('Preference did not resolve')
console.log(`Resolved native Sepolia ETH preference: ${actual}`)
