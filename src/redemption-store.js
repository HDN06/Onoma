// Server-only storage primitive. Call ONLY after independently verifying quote,
// policy, receipt and transaction. It does not validate any of those claims.
const FINALIZE = `
local stored = redis.call('GET', KEYS[1])
if not stored then return {'QUOTE_MISSING_OR_CHANGED'} end
local item = cjson.decode(stored)
if item.quote ~= ARGV[1] then return {'QUOTE_MISSING_OR_CHANGED'} end
if item.redemption ~= cjson.null then
  if item.redemption.txHash ~= ARGV[2] then return {'QUOTE_ALREADY_REDEEMED'} end
  return {'EXISTING', cjson.encode(item.redemption)}
end
item.redemption = cjson.decode(ARGV[3])
redis.call('SET', KEYS[1], cjson.encode(item))
return {'CREATED', ARGV[3]}
`
const validHash=value=>typeof value==='string' && /^0x[0-9a-f]{64}$/.test(value)
export function createRedemptionStore(redis) {
  return {
    async saveQuote(id,serializedQuote) {
      if(!validHash(id)||typeof serializedQuote!=='string'||!serializedQuote||serializedQuote.length>16384)throw new Error('Invalid quote')
      const result=await redis.set(`onoma:quote:${id}`,JSON.stringify({quote:serializedQuote,redemption:null}),{nx:true})
      if(result!=='OK')throw new Error('Quote ID already exists')
    },
    async getQuote(id) {
      if(!validHash(id))throw new Error('Invalid quote ID')
      const item=await redis.get(`onoma:quote:${id}`)
      return item ? (typeof item==='string'?JSON.parse(item):item) : null
    },
    async finalize({id,serializedQuote,txHash,result}) {
      if(!validHash(id)||!validHash(txHash)||typeof serializedQuote!=='string'||!result||typeof result!=='object')throw new Error('Invalid redemption')
      const record=JSON.stringify({txHash,result})
      if(record.length>32768)throw new Error('Result too large')
      // A confirmed transaction MUST include this quote ID in its input. That
      // binds it to one quote, even if multiple redemptions race. No TTL: losing
      // a spent record can permit replay. One SET keeps finalization atomic.
      const reply=await redis.eval(FINALIZE,[`onoma:quote:${id}`],[serializedQuote,txHash,record])
      const [status,payload]=reply
      if(status!=='CREATED'&&status!=='EXISTING')throw new Error(status||'Redemption failed')
      return {status,result:JSON.parse(payload).result}
    }
  }
}
