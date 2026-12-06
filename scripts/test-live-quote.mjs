// Read-only Sepolia integration test. The in-memory store is test-only; this
// does not publish a payable quote or test durable Redis behavior.
import assert from 'node:assert/strict'
import {createPublicClient,http} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
import {issueReportQuote,REPORT_SERVICE,reportRequestHash} from '../src/commerce-core.js'
import {resolvePaymentPolicy} from '../src/payment-policy.js'
import {validatePayment} from '../src/firewall.js'
const client=createPublicClient({chain:sepolia,transport:http()}),signer=privateKeyToAccount(process.env.SERVICE_PRIVATE_KEY)
let saved
const store={saveQuote:async(id,value)=>{saved={id,value}}}
const payer='0x25BFd8C6B4f81154f60Ee09eEeA85BD6F271A052',target='0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA',budget=1000000000000n
const issued=await issueReportQuote({client,store,signer,name:'analyst.onoma-fleet.eth',payer,target,budget})
assert.equal(saved.id,issued.quote.id)
const policy=await resolvePaymentPolicy(client,{name:issued.name,payer,budget,service:REPORT_SERVICE,requestHash:reportRequestHash(target)})
const proposed={payer,recipient:issued.quote.recipient,amount:BigInt(issued.quote.amount),chainId:11155111,asset:'native-eth'}
assert.equal((await validatePayment({quote:issued.quote,signature:issued.signature,policy,proposed,now:BigInt(Math.floor(Date.now()/1000))})).allowed,true)
assert.equal((await validatePayment({quote:issued.quote,signature:issued.signature,policy,proposed:{...proposed,recipient:payer},now:BigInt(Math.floor(Date.now()/1000))})).allowed,false)
console.log('Live ENS policy and dedicated signer accepted; changed recipient rejected. Test quote was not published.')
