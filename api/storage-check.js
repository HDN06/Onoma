import {Redis} from '@upstash/redis'
import {createPublicClient,http,verifyMessage} from 'viem'
import {sepolia} from 'viem/chains'
import {randomBytes} from 'node:crypto'
import {createRedemptionStore} from '../src/redemption-store.js'

// Temporary, signer-authorized diagnostic. Test data is isolated and removed.
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'})
  const {timestamp,nonce,signature}=req.body||{}
  if(!Number.isSafeInteger(timestamp)||Math.abs(Date.now()/1000-timestamp)>60||!/^0x[0-9a-f]{64}$/.test(nonce||'')||!/^0x[0-9a-fA-F]{130}$/.test(signature||''))return res.status(400).json({error:'Invalid diagnostic request.'})
  if(!process.env.KV_REST_API_URL||!process.env.KV_REST_API_TOKEN)return res.status(503).json({error:'Storage unavailable.'})
  let redis,id
  try{
    const client=createPublicClient({chain:sepolia,transport:http('https://ethereum-sepolia-rpc.publicnode.com',{timeout:5000,retryCount:0})})
    const signer=await client.getEnsText({name:'analyst.onoma-fleet.eth',key:'com.onoma.quote-signer'})
    const message=`Onoma storage diagnostic:${timestamp}:${nonce}`
    if(!signer||!await verifyMessage({address:signer,message,signature}))return res.status(403).json({error:'Unauthorized.'})
    redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN,automaticDeserialization:false})
    if(await redis.set(`onoma:diagnostic-auth:${nonce}`,'used',{nx:true,ex:120})!=='OK')return res.status(409).json({error:'Diagnostic request already used.'})
    id=`0x${randomBytes(32).toString('hex')}`
    const txHash=`0x${randomBytes(32).toString('hex')}`,other=`0x${randomBytes(32).toString('hex')}`,store=createRedemptionStore(redis),serialized='diagnostic-only'
    await store.saveQuote(id,serialized)
    const attempts=await Promise.all([store.finalize({id,serializedQuote:serialized,txHash,result:{attempt:1}}),store.finalize({id,serializedQuote:serialized,txHash,result:{attempt:2}})])
    if(attempts.map(x=>x.status).sort().join(',')!=='CREATED,EXISTING'||JSON.stringify(attempts[0].result)!==JSON.stringify(attempts[1].result))throw new Error('Idempotence failed')
    let blocked=false;try{await store.finalize({id,serializedQuote:serialized,txHash:other,result:{attempt:3}})}catch{blocked=true}
    if(!blocked)throw new Error('Replay check failed')
    return res.status(200).json({storage:'connected',concurrentRetry:'passed',differentTransaction:'rejected',testData:'isolated; no payment sent'})
  }catch{return res.status(500).json({error:'Storage diagnostic failed.'})}
  finally{if(redis&&id)try{await redis.del(`onoma:quote:${id}`)}catch{}}
}
