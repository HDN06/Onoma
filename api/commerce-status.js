import {Redis} from '@upstash/redis'
import {createPublicClient,http} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {sepolia} from 'viem/chains'

// Readiness only; does not return credentials or enable commerce.
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'})
  const status={storage:'not-configured',signer:'not-configured',paidExecution:process.env.ONOMA_PAID_ENABLED==='true'?'enabled-unverified':'disabled'}
  if(process.env.KV_REST_API_URL&&process.env.KV_REST_API_TOKEN){
    try{const redis=new Redis({url:process.env.KV_REST_API_URL,token:process.env.KV_REST_API_TOKEN,automaticDeserialization:false});status.storage=await redis.ping()==='PONG'?'connected':'unavailable'}catch{status.storage='unavailable'}
  }
  if(process.env.SERVICE_PRIVATE_KEY){
    try{const signer=privateKeyToAccount(process.env.SERVICE_PRIVATE_KEY),client=createPublicClient({chain:sepolia,transport:http('https://ethereum-sepolia-rpc.publicnode.com',{timeout:5000,retryCount:0})});const record=await client.getEnsText({name:'analyst.onoma-fleet.eth',key:'com.onoma.quote-signer'});status.signer=record?.toLowerCase()===signer.address.toLowerCase()?'matches-ens':'mismatch'}catch{status.signer='unavailable'}
  }
  return res.status(200).json(status)
}
