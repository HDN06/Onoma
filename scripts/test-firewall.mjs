import assert from 'node:assert/strict'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
import {quoteTypes,validatePayment} from '../src/firewall.js'
const signer=privateKeyToAccount(generatePrivateKey()), payer=privateKeyToAccount(generatePrivateKey()).address, recipient=privateKeyToAccount(generatePrivateKey()).address, attacker=privateKeyToAccount(generatePrivateKey()).address
const hash=byte=>`0x${byte.repeat(64)}`
const quote={id:hash('1'),service:hash('2'),provider:hash('3'),requestHash:hash('4'),payer,recipient,asset:'0x0000000000000000000000000000000000000000',chainId:11155111n,amount:100n,issuedAt:1000n,expiresAt:1100n}
const signature=await signer.signTypedData({domain:{name:'Onoma Quote',version:'1',chainId:11155111},types:quoteTypes,primaryType:'Quote',message:quote})
const policy={signer:signer.address,chainId:11155111,asset:'native-eth',payer,resolvedRecipient:recipient,budget:100n,provider:quote.provider,service:quote.service,requestHash:quote.requestHash,accountConsentVerified:true,registryVerified:false,requireRegistry:false,freshResolution:true}
const proposed={payer,recipient,amount:100n,chainId:11155111,asset:'native-eth'}
const run=(overrides={})=>validatePayment({quote,signature,policy,proposed,now:1050n,...overrides})
assert.equal((await run()).allowed,true)
for(const params of [{quote:{...quote,id:hash('0')}},{quote:{...quote,amount:101n}},{quote:{...quote,asset:attacker}},{quote:{...quote,chainId:1n}},{quote:{...quote,expiresAt:1400n}},{now:1100n},{proposed:{...proposed,recipient:attacker}},{proposed:{...proposed,payer:attacker}},{proposed:{...proposed,chainId:1}},{proposed:{...proposed,asset:'usdc'}},{proposed:{...proposed,amount:99n}},{policy:{...policy,signer:attacker}},{policy:{...policy,service:hash('5')}},{policy:{...policy,requestHash:hash('6')}},{policy:{...policy,budget:99n}},{policy:{...policy,resolvedRecipient:attacker}},{policy:{...policy,accountConsentVerified:false}},{policy:{...policy,requireRegistry:true}},{policy:{...policy,freshResolution:false}},{signature:'0x'}]) assert.equal((await run(params)).allowed,false)
console.log('Signed quote and fail-closed payment policy checks passed; no transaction submitted.')
