import { createPublicClient, formatEther, http, isAddress } from 'viem'
import { sepolia } from 'viem/chains'

const client = createPublicClient({chain:sepolia,transport:http('https://ethereum-sepolia-rpc.publicnode.com',{timeout:5000,retryCount:0})})
const tools = [
  {name:'quote_balance_check',description:'Quote a live Sepolia address balance check.',inputSchema:{type:'object',properties:{address:{type:'string',description:'Ethereum address to inspect'}},required:['address'],additionalProperties:false}},
  {name:'check_balance',description:'Read an address balance and block number from Sepolia.',inputSchema:{type:'object',properties:{address:{type:'string',description:'Ethereum address to inspect'}},required:['address'],additionalProperties:false}},
]
export default async function handler(req,res) {
  res.setHeader('Access-Control-Allow-Origin','*')
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Accept, MCP-Protocol-Version')
  if(req.method==='OPTIONS') return res.status(204).end()
  if(req.method!=='POST') return res.status(405).json({error:'Use MCP JSON-RPC over POST.'})
  const {jsonrpc,id,method,params}=req.body || {}
  if(jsonrpc!=='2.0' || typeof method!=='string') return res.status(400).json({jsonrpc:'2.0',id:id??null,error:{code:-32600,message:'Invalid request'}})
  if(id===undefined) return res.status(202).end()
  const reply = result => res.status(200).json({jsonrpc:'2.0',id,result})
  const fail = (code,message) => res.status(200).json({jsonrpc:'2.0',id,error:{code,message}})
  if(method==='initialize') return reply({protocolVersion:'2025-03-26',capabilities:{tools:{}},serverInfo:{name:'onoma-analyst',version:'0.1.0'}})
  if(method==='ping') return reply({})
  if(method==='tools/list') return reply({tools})
  if(method!=='tools/call') return fail(-32601,'Method not found')
  if(!tools.some(tool=>tool.name===params?.name)) return fail(-32602,'Unknown tool')
  const address=params?.arguments?.address
  if(typeof address!=='string'||!isAddress(address)) return fail(-32602,'A valid Ethereum address is required')
  try {
    let result
    if(params.name==='quote_balance_check') result={service:'Sepolia balance check',address,price:'0',asset:'ETH',chainId:sepolia.id,expiresAt:new Date(Date.now()+300000).toISOString(),note:'Free testnet quote; no payment required.'}
    else { const block=await client.getBlock(); result={address,balanceEth:formatEther(await client.getBalance({address,blockNumber:block.number})),chainId:sepolia.id,blockNumber:block.number.toString(),blockTimestamp:block.timestamp.toString()} }
    return reply({content:[{type:'text',text:JSON.stringify(result)}],structuredContent:result})
  } catch { return fail(-32603,'Sepolia RPC unavailable; try again.') }
}
