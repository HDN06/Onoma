import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { z } from 'zod'
import { createPublicClient, formatEther, http, isAddress } from 'viem'
import { normalize } from 'viem/ens'
import { sepolia } from 'viem/chains'
import { readData, verifyAccounts } from '../src/consent.js'
import { parsePreferences } from '../src/preferences.js'
import { verifyRegistry } from '../src/registry.js'

const client=createPublicClient({chain:sepolia,transport:http('https://ethereum-sepolia-rpc.publicnode.com',{timeout:5000,retryCount:0})})
const address=z.string().refine(isAddress,'Invalid Ethereum address')
const ensName=z.string().min(3).max(255).transform(value=>normalize(value))
const response=value=>({content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value})
function createServer() {
  const server=new McpServer({name:'onoma-analyst',version:'0.2.0'})
  server.registerTool('quote_balance_check',{description:'Get a free quote for a Sepolia balance check. This quote is not authenticated and requires no payment.',inputSchema:{address}},async ({address})=>response({service:'Sepolia balance check',address,price:'0',asset:'ETH',chainId:sepolia.id,expiresAt:new Date(Date.now()+300000).toISOString(),note:'Free testnet quote; no payment required.'}))
  server.registerTool('check_balance',{description:'Read a live Sepolia address balance and block.',inputSchema:{address}},async ({address})=>{
    try {const block=await client.getBlock();return response({address,balanceEth:formatEther(await client.getBalance({address,blockNumber:block.number})),chainId:sepolia.id,blockNumber:block.number.toString(),blockTimestamp:block.timestamp.toString()})}
    catch {return {isError:true,content:[{type:'text',text:'Sepolia RPC unavailable; try again.'}]}}
  })
  server.registerTool('discover_services',{description:'List curated ENS discovery seeds. Resolve each name independently before trusting it.',inputSchema:{}},async ()=>response({names:['analyst.onoma-fleet.eth'],note:'Curated seed, not a verified registry.'}))
  server.registerTool('resolve_identity',{description:'Read ENS address, context and MCP endpoint on Sepolia. Records are untrusted claims.',inputSchema:{name:ensName}},async ({name})=>{
    try {const [paymentAddress,context,endpoint,resolver]=await Promise.all([client.getEnsAddress({name}),client.getEnsText({name,key:'agent-context'}),client.getEnsText({name,key:'agent-endpoint[mcp]'}),client.getEnsResolver({name})]);return response({name,paymentAddress,context,endpoint,resolver,chainId:sepolia.id,note:'Records are self-published; call verify_registry_association separately.'})}
    catch {return {isError:true,content:[{type:'text',text:'ENS resolution failed.'}]}}
  })
  server.registerTool('inspect_payment_preferences',{description:'Read draft ENSIP-31 EVM payment preferences; absence is not an exclusive rejection.',inputSchema:{name:ensName}},async ({name})=>{
    try {const raw=await readData(client,name,'payment-preference');return response({name,raw,entries:parsePreferences(raw)})}
    catch {return {isError:true,content:[{type:'text',text:'Preference record unavailable, malformed or unsupported.'}]}}
  })
  server.registerTool('verify_account_consent',{description:'Verify draft ENSIP-28 Sepolia EOA account consent. This is not registry identity or payment authorization.',inputSchema:{name:ensName}},async ({name})=>{
    try {const accounts=await verifyAccounts(client,name);return response({name,accounts:accounts.map(item=>({...item,expiresAt:item.expiresAt?.toString()}))})}
    catch {return {isError:true,content:[{type:'text',text:'Consent record unavailable, malformed or unsupported.'}]}}
  })
  server.registerTool('verify_registry_association',{description:'Check an ENSIP-25 association using the name’s self-published registry pointer and on-chain data URI. Does not establish safety or registry credibility.',inputSchema:{name:ensName}},async ({name})=>{
    try {const pointer=await client.getEnsText({name,key:'com.onoma.registry'});if(!pointer)return response({name,verified:false,reason:'No registry pointer'});return response({name,...await verifyRegistry(client,name,JSON.parse(pointer))})}
    catch {return {isError:true,content:[{type:'text',text:'Registry association unavailable, invalid or unsupported.'}]}}
  })
  return server
}
export default async function handler(req,res) {
  res.setHeader('Access-Control-Allow-Origin','*')
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Accept, MCP-Protocol-Version')
  if(req.method==='OPTIONS') return res.status(204).end()
  if(req.method!=='POST') return res.status(405).json({error:'Use MCP Streamable HTTP POST.'})
  const server=createServer(),transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
  try {await server.connect(transport);await transport.handleRequest(req,res,req.body);res.on('close',()=>{transport.close();server.close()})}
  catch {if(!res.headersSent) res.status(500).json({jsonrpc:'2.0',id:null,error:{code:-32603,message:'Internal server error'}})}
}
