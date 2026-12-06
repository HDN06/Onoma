// ENSIP-31 / ERC-7930 v1. This MVP accepts EVM native assets and ERC-20 entries.
// Unknown namespaces or malformed entries invalidate the entire record.
export function parsePreferences(raw) {
  if (!raw || raw === '0x') return []
  if (!/^0x(?:[0-9a-fA-F]{2})+$/.test(raw)) throw new Error('Malformed payment preference bytes')
  const bytes=Uint8Array.from(raw.slice(2).match(/../g),x=>parseInt(x,16)), entries=[]
  let offset=0
  while(offset<bytes.length) {
    if(offset+6>bytes.length) throw new Error('Truncated payment preference')
    const version=(bytes[offset++]<<8)|bytes[offset++], type=(bytes[offset++]<<8)|bytes[offset++], chainLen=bytes[offset++]
    if(version!==1 || type!==0 || chainLen===0 || chainLen>8 || offset+chainLen+1>bytes.length) throw new Error('Unsupported or malformed payment preference')
    const chainBytes=bytes.slice(offset,offset+chainLen); offset+=chainLen
    if(chainBytes[0]===0) throw new Error('Non-canonical chain identifier')
    let chain=0n; for(const b of chainBytes) chain=(chain<<8n)|BigInt(b)
    const length=bytes[offset++]
    if((length!==0 && length!==20) || offset+length>bytes.length) throw new Error('Malformed asset address')
    const token=length ? `0x${Array.from(bytes.slice(offset,offset+length),b=>b.toString(16).padStart(2,'0')).join('')}` : null
    offset+=length; entries.push({chainId:chain.toString(),token})
  }
  return entries
}
export function evmNativePreference(chainId) {
  const n=BigInt(chainId); if(n<=0n) throw new Error('Invalid chain ID')
  let hex=n.toString(16); if(hex.length%2) hex=`0${hex}`
  if(hex.length/2>8) throw new Error('Chain ID too large')
  return `0x00010000${(hex.length/2).toString(16).padStart(2,'0')}${hex}00`
}
