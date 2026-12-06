import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const client = new Client({ name: 'onoma-interoperability-check', version: '0.1.0' })
const transport = new StreamableHTTPClientTransport(new URL('https://onoma-fleet.vercel.app/api/mcp'))
try {
  await client.connect(transport)
  const list = await client.listTools()
  if (!list.tools.some(tool => tool.name === 'check_balance')) throw new Error('Balance tool missing')
  const result = await client.callTool({ name: 'check_balance', arguments: { address: '0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA' } })
  if (result.isError || !result.structuredContent?.blockNumber) throw new Error('Balance tool failed')
  console.log(`Official MCP SDK client read Sepolia block ${result.structuredContent.blockNumber}`)
} finally { await client.close() }
