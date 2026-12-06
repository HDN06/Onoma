import assert from 'node:assert/strict'
import {namehash,zeroAddress} from 'viem'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
import {quoteTypes} from '../src/firewall.js'
import {REPORT_PRICE,REPORT_SERVICE,reportRequestHash} from '../src/report.js'
import {sendQuotedPayment} from '../src/wallet-payment.js'
const signer=privateKeyToAccount(generatePrivateKey()),payer=privateKeyToAccount(generatePrivateKey()).address,recipient=privateKeyToAccount(generatePrivateKey()).address,attacker=privateKeyToAccount(generatePrivateKey()).address
const target=recipient,name='analyst.onoma-fleet.eth',now=BigInt(Math.floor(Date.now()/1000))
const quote={id:`0x${'1'.repeat(64)}`,service:REPORT_SERVICE,provider:namehash(name),requestHash:reportRequestHash(target),payer,recipient:attacker,asset:zeroAddress,chainId:11155111n,amount:REPORT_PRICE,issuedAt:now,expiresAt:now+120n}
const signature=await signer.signTypedData({domain:{name:'Onoma Quote',version:'1',chainId:11155111},types:quoteTypes,primaryType:'Quote',message:quote})
let sends=0
const provider={request:async({method})=>{if(method==='eth_chainId')return '0xaa36a7';if(method==='eth_requestAccounts')return [payer];if(method==='eth_sendTransaction')sends++;throw new Error(`Unexpected ${method}`)}}
const policyResolver=async()=>({signer:signer.address,chainId:11155111,asset:'native-eth',payer,resolvedRecipient:recipient,budget:REPORT_PRICE,provider:quote.provider,service:REPORT_SERVICE,requestHash:quote.requestHash,accountConsentVerified:true,registryVerified:true,requireRegistry:true,freshResolution:true})
await assert.rejects(()=>sendQuotedPayment({client:{},provider,issued:{name,target,quote,signature},budget:REPORT_PRICE,policyResolver}),/Recipient mismatch/)
assert.equal(sends,0)
console.log('Unauthorized recipient blocked before wallet transaction request.')
