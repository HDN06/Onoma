import {createWalletClient,custom,getAddress} from 'viem'
import {sepolia} from 'viem/chains'
import {resolvePaymentPolicy} from './payment-policy.js'
import {validatePayment} from './firewall.js'
import {REPORT_PRICE,REPORT_SERVICE,reportRequestHash} from './report.js'

// Caller must show the quote to the user and call only after explicit consent.
// This is not connected to the UI until browser and backend E2E tests pass.
export async function sendQuotedPayment({client,provider,issued,budget,onStatus=()=>{},policyResolver=resolvePaymentPolicy}){
  if(!provider)throw new Error('No browser wallet available')
  const chain=await provider.request({method:'eth_chainId'})
  if(chain!=='0xaa36a7')throw new Error('Switch your wallet to Sepolia')
  const accounts=await provider.request({method:'eth_requestAccounts'})
  if(!accounts?.length)throw new Error('No wallet account selected')
  const payer=getAddress(accounts[0]),{quote,signature,name,target}=issued
  if(BigInt(quote.amount)!==REPORT_PRICE)throw new Error('Unexpected service price')
  const policy=await policyResolver(client,{name,payer,budget:BigInt(budget),service:REPORT_SERVICE,requestHash:reportRequestHash(target)})
  const proposed={payer,recipient:quote.recipient,amount:BigInt(quote.amount),chainId:11155111,asset:'native-eth'}
  const verdict=await validatePayment({quote,signature,policy,proposed,now:BigInt(Math.floor(Date.now()/1000))})
  if(!verdict.allowed)throw new Error(`Payment blocked: ${verdict.failures.join(', ')}`)
  const gas=await client.estimateGas({account:payer,to:policy.resolvedRecipient,value:BigInt(quote.amount),data:quote.id})
  const [balance,gasPrice]=await Promise.all([client.getBalance({address:payer}),client.getGasPrice()])
  if(balance<BigInt(quote.amount)+gas*gasPrice)throw new Error('Insufficient Sepolia ETH for payment and estimated gas')
  const [freshChain,freshAccounts]=await Promise.all([provider.request({method:'eth_chainId'}),provider.request({method:'eth_accounts'})])
  if(freshChain!=='0xaa36a7'||!freshAccounts?.[0]||getAddress(freshAccounts[0])!==payer)throw new Error('Wallet account or network changed; start again')
  // Re-resolve just before handing off to the wallet. The chain can still change
  // after this point; the server independently checks the final transaction.
  const fresh=await policyResolver(client,{name,payer,budget:BigInt(budget),service:REPORT_SERVICE,requestHash:reportRequestHash(target)})
  const final=await validatePayment({quote,signature,policy:fresh,proposed,now:BigInt(Math.floor(Date.now()/1000))})
  if(!final.allowed)throw new Error(`Payment blocked: ${final.failures.join(', ')}`)
  onStatus({stage:'wallet-approval'})
  const wallet=createWalletClient({chain:sepolia,transport:custom(provider)})
  const hash=await wallet.sendTransaction({account:payer,to:fresh.resolvedRecipient,value:BigInt(quote.amount),data:quote.id})
  onStatus({stage:'pending',hash})
  const receipt=await client.waitForTransactionReceipt({hash,confirmations:2})
  if(receipt.status!=='success')throw new Error('Transaction reverted')
  onStatus({stage:'confirmed',hash})
  return {hash,receipt}
}
