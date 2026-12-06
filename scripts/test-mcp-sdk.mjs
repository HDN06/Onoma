import {createServer} from 'node:http'
import {once} from 'node:events'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import handler from '../api/mcp.js'
const server=createServer(async(req,res)=>{
  res.status=code=>{res.statusCode=code;return res};res.json=value=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(value))}
  let body='';for await(const chunk of req) body+=chunk
  if(body) req.body=JSON.parse(body)
  await handler(req,res)
})
server.listen(0,'127.0.0.1');await once(server,'listening')
const client=new Client({name:'onoma-test',version:'1.0.0'})
try {
  await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${server.address().port}/mcp`)))
  const list=await client.listTools()
  for(const name of ['discover_services','resolve_identity','verify_registry_association','verify_account_consent','inspect_payment_preferences','quote_balance_check','check_balance']) if(!list.tools.some(t=>t.name===name)) throw new Error(`Missing ${name}`)
  const discovery=await client.callTool({name:'discover_services',arguments:{}})
  if(!discovery.structuredContent?.names?.includes('analyst.onoma-fleet.eth')) throw new Error('Discovery failed')
  const quote=await client.callTool({name:'quote_balance_check',arguments:{address:'0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA'}})
  if(quote.structuredContent?.price!=='0') throw new Error('Unexpected quote')
  const invalid=await client.callTool({name:'check_balance',arguments:{address:'not-an-address'}})
  if(!invalid.isError) throw new Error('Invalid address accepted')
  console.log('Official SDK client initialized, discovered tools, requested a quote and observed invalid-input failure.')
} finally {await client.close();server.close()}
