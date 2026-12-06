import {encodeAbiParameters,getAddress,keccak256,namehash,parseEther,toHex,zeroAddress} from 'viem'
import {randomBytes} from 'node:crypto'
import {normalize} from 'viem/ens'
import {quoteTypes,validatePayment} from './firewall.js'
import {resolvePaymentPolicy} from './payment-policy.js'

export const REPORT_SERVICE=keccak256(toHex('onoma.wallet-intelligence.v1'))
export const REPORT_PRICE=parseEther('0.000001')
export function reportRequestHash(target){return keccak256(encodeAbiParameters([{type:'address'}],[getAddress(target)]))}
// Server only. The quote is saved before returning it. Caller must impose abuse
// controls and keep the signing account isolated from browser code.
export async function issueReportQuote({client,store,signer,name,payer,target,budget}){
  const normalized=normalize(name),payerAddress=getAddress(payer),targetAddress=getAddress(target)
  if(payerAddress===zeroAddress||targetAddress===zeroAddress)throw new Error('Zero address is not supported')
  const max=BigInt(budget);if(max<REPORT_PRICE)throw new Error('Budget below service price')
  const requestHash=reportRequestHash(targetAddress)
  const policy=await resolvePaymentPolicy(client,{name:normalized,payer:payerAddress,budget:max,service:REPORT_SERVICE,requestHash})
  if(getAddress(signer.address)!==policy.signer)throw new Error('Service signer does not match ENS authorization')
  const issuedAt=BigInt(Math.floor(Date.now()/1000))
  const quote={id:toHex(randomBytes(32)),service:REPORT_SERVICE,provider:namehash(normalized),requestHash,payer:payerAddress,recipient:policy.resolvedRecipient,asset:zeroAddress,chainId:11155111n,amount:REPORT_PRICE,issuedAt,expiresAt:issuedAt+300n}
  const signature=await signer.signTypedData({domain:{name:'Onoma Quote',version:'1',chainId:11155111},types:quoteTypes,primaryType:'Quote',message:quote})
  const proposed={payer:payerAddress,recipient:policy.resolvedRecipient,amount:REPORT_PRICE,chainId:11155111,asset:'native-eth'}
  const check=await validatePayment({quote,signature,policy,proposed,now:issuedAt})
  if(!check.allowed)throw new Error(`Quote validation failed: ${check.failures.join(', ')}`)
  const serialized=JSON.stringify({name:normalized,target:targetAddress,budget:max,quote,signature},(_,value)=>typeof value==='bigint'?value.toString():value)
  await store.saveQuote(quote.id,serialized)
  return JSON.parse(serialized)
}
