// Read-only MCP client demonstration. This is deterministic orchestration,
// not an autonomous AI agent and not payment authorization.
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
const client=new Client({name:'onoma-discovery-demo',version:'1.0.0'})
const endpoint=process.env.ONOMA_MCP_URL||'https://onoma-fleet.vercel.app/api/mcp'
async function tool(name,args){const result=await client.callTool({name,arguments:args});if(result.isError||!result.structuredContent)throw new Error(`${name}: ${JSON.stringify(result.content)}`);console.log(name,JSON.stringify(result.structuredContent));return result.structuredContent}
try {
  await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)))
  const {names}=await tool('discover_services',{})
  if(!Array.isArray(names)||!names.length)throw new Error('No service seeds')
  const name=names[0]
  const identity=await tool('resolve_identity',{name})
  const registry=await tool('verify_registry_association',{name})
  const consent=await tool('verify_account_consent',{name})
  const preferences=await tool('inspect_payment_preferences',{name})
  if(!identity.paymentAddress||!registry.verified||!consent.accounts?.some(a=>a.verified)||!preferences.entries?.some(e=>e.chainId==='11155111'&&e.token===null))throw new Error('Required discovery checks failed')
  await tool('quote_balance_check',{address:identity.paymentAddress})
  console.log('Free service discovery complete. No paid quote, payment or AI decision was made.')
} finally {await client.close()}
