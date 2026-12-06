import {getAddress} from 'viem'

// Caller fetches all data independently from the Sepolia RPC and validates the
// quote signature/policy separately. Never trust a client-supplied receipt.
export function verifySettlement({quote,tx,receipt,block,latestBlock}) {
  const failures=[]
  try {
    const same=(a,b)=>getAddress(a)===getAddress(b)
    if(receipt.status!=='success')failures.push('Transaction reverted')
    if(!tx.hash||!receipt.transactionHash||tx.hash.toLowerCase()!==receipt.transactionHash.toLowerCase())failures.push('Transaction hash mismatch')
    if(!same(tx.from,quote.payer))failures.push('Payer mismatch')
    if(!tx.to||!same(tx.to,quote.recipient))failures.push('Recipient mismatch')
    if(BigInt(tx.value)!==BigInt(quote.amount))failures.push('Amount mismatch')
    if(typeof tx.input!=='string'||tx.input.toLowerCase()!==quote.id.toLowerCase())failures.push('Quote binding missing')
    if(BigInt(quote.chainId)!==11155111n)failures.push('Wrong chain')
    if(!receipt.blockHash||!block.hash||BigInt(receipt.blockNumber)!==BigInt(block.number)||receipt.blockHash.toLowerCase()!==block.hash.toLowerCase())failures.push('Block mismatch')
    if(BigInt(block.timestamp)<BigInt(quote.issuedAt)||BigInt(block.timestamp)>=BigInt(quote.expiresAt))failures.push('Payment outside quote validity')
    if(BigInt(latestBlock)<BigInt(block.number)+1n)failures.push('Waiting for two confirmations')
  } catch {failures.push('Malformed settlement data')}
  return {valid:failures.length===0,failures}
}
