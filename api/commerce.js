import {Redis} from '@upstash/redis'
import {createPublicClient,getAddress,http} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'
import {createRedemptionStore} from '../src/redemption-store.js'
import {issueReportQuote,REPORT_SERVICE,reportRequestHash} from '../src/commerce-core.js'
import {resolvePaymentPolicy} from '../src/payment-policy.js'
import {validatePayment} from '../src/firewall.js'
import {verifySettlement} from '../src/settlement.js'

// Paid endpoints are intentionally opt-in until durable concurrency and browser
// flows have passed end-to-end testing. Owner/operator keys must never be here.
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'})
  if(process.env.ONOMA_PAID_ENABLED!=='true')return res.status(503).json({error:'Paid service is not enabled.'})
  if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN||!process.env.SERVICE_PRIVATE_KEY)return res.status(503).json({error:'Paid service is not configured.'})
  if(!req.body||typeof req.body!=='object'||JSON.stringify(req.body).length>8192)return res.status(400).json({error:'Invalid request.'})
  try {
    const client=createPublicClient({chain:sepolia,transport:http('https://ethereum-sepolia-rpc.publicnode.com',{timeout:5000,retryCount:0})})
    const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN,automaticDeserialization:false})
    const store=createRedemptionStore(redis)
    if(req.body.action==='quote'){
      const signer=privateKeyToAccount(process.env.SERVICE_PRIVATE_KEY)
      const result=await issueReportQuote({client,store,signer,name:req.body.name,payer:req.body.payer,target:req.body.target,budget:req.body.budget})
      return res.status(200).json(result)
    }
    if(req.body.action==='redeem'){
      const id=String(req.body.quoteId||'').toLowerCase(),hash=String(req.body.txHash||'').toLowerCase()
      if(!/^0x[0-9a-f]{64}$/.test(id)||!/^0x[0-9a-f]{64}$/.test(hash))return res.status(400).json({error:'Invalid quote ID or transaction hash.'})
      const item=await store.getQuote(id)
      if(!item)return res.status(404).json({error:'Quote not found.'})
      if(item.redemption){if(item.redemption.txHash!==hash)return res.status(409).json({error:'Quote already redeemed with another transaction.'});return res.status(200).json({status:'existing',result:item.redemption.result})}
      const saved=JSON.parse(item.quote),{quote,signature,name,target,budget}=saved
      if(quote.id!==id||quote.requestHash!==reportRequestHash(target)||quote.service!==REPORT_SERVICE)throw new Error('Quote binding invalid')
      const [tx,receipt,latest]=await Promise.all([client.getTransaction({hash}),client.getTransactionReceipt({hash}),client.getBlockNumber()])
      const block=await client.getBlock({blockNumber:receipt.blockNumber})
      const settlement=verifySettlement({quote,tx,receipt,block,latestBlock:latest})
      if(!settlement.valid)return res.status(409).json({error:'Settlement not accepted.',reasons:settlement.failures})
      const policy=await resolvePaymentPolicy(client,{name,payer:quote.payer,budget:BigInt(budget),service:REPORT_SERVICE,requestHash:reportRequestHash(target)})
      const check=await validatePayment({quote,signature,policy,proposed:{payer:tx.from,recipient:tx.to,amount:tx.value,chainId:11155111,asset:'native-eth'},now:block.timestamp})
      if(!check.allowed)return res.status(409).json({error:'Payment policy no longer accepts the quote.',reasons:check.failures})
      const [balance,transactionCount]=await Promise.all([client.getBalance({address:getAddress(target),blockNumber:block.number}),client.getTransactionCount({address:getAddress(target),blockNumber:block.number})])
      const report={service:'wallet-intelligence-v1',target:getAddress(target),chainId:11155111,blockNumber:block.number.toString(),blockHash:block.hash,balanceWei:balance.toString(),transactionCount,transactionHash:hash}
      const result=await store.finalize({id,serializedQuote:item.quote,txHash:hash,result:report})
      return res.status(200).json({status:result.status.toLowerCase(),result:result.result})
    }
    return res.status(400).json({error:'Unknown action.'})
  } catch {return res.status(400).json({error:'Request could not be completed. Check details and retry.'})}
}
