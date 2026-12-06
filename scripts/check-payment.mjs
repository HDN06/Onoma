import {createPublicClient,createWalletClient,http,parseEther} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
const account=privateKeyToAccount(process.env.OPERATOR_PRIVATE_KEY)
const client=createPublicClient({chain:sepolia,transport:http()}),wallet=createWalletClient({account,chain:sepolia,transport:http()})
const name='analyst.onoma-fleet.eth', to=await client.getEnsAddress({name})
if(!to||await client.getChainId()!==sepolia.id)throw new Error('Wrong network or name has no address')
const value=parseEther('0.000001'), hash=await wallet.sendTransaction({account,to,value})
console.log(`Sepolia test payment: ${hash}`)
const receipt=await client.waitForTransactionReceipt({hash});if(receipt.status!=='success')throw new Error('Payment reverted')
const tx=await client.getTransaction({hash})
if(tx.to?.toLowerCase()!==to.toLowerCase()||tx.value!==value)throw new Error('Payment did not match resolved destination and amount')
console.log(`Confirmed ${value} wei to ${name} (${to})`)
