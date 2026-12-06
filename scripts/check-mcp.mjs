import handler from '../api/mcp.js'
async function call(body) {
  let status, payload
  const res={setHeader(){},status(value){status=value;return this},json(value){payload=value;return this},end(){return this}}
  await handler({method:'POST',body},res)
  if(status!==200) throw new Error(`Unexpected HTTP ${status}`)
  return payload
}
const rpc=(method,params)=>({jsonrpc:'2.0',id:1,method,params})
const list=await call(rpc('tools/list'))
if(!list.result.tools.some(tool=>tool.name==='check_balance')) throw new Error('Tool not listed')
const invalid=await call(rpc('tools/call',{name:'check_balance',arguments:{address:'bad'}}))
if(invalid.error?.code!==-32602) throw new Error('Invalid input accepted')
const live=await call(rpc('tools/call',{name:'check_balance',arguments:{address:'0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA'}}))
if(!live.result?.structuredContent?.blockNumber) throw new Error(JSON.stringify(live))
console.log(`Live Sepolia balance read at block ${live.result.structuredContent.blockNumber}; invalid input rejected.`)
