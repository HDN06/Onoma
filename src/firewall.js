import { getAddress, isAddress, verifyTypedData, zeroAddress, zeroHash } from 'viem'

// Policy is supplied by a trusted application, not by an agent or the quote.
// ENSIP-28 consent alone is not authority to sign quotes or receive payment.
export const quoteTypes={Quote:[{name:'id',type:'bytes32'},{name:'service',type:'bytes32'},{name:'provider',type:'bytes32'},{name:'requestHash',type:'bytes32'},{name:'payer',type:'address'},{name:'recipient',type:'address'},{name:'asset',type:'address'},{name:'chainId',type:'uint256'},{name:'amount',type:'uint256'},{name:'issuedAt',type:'uint256'},{name:'expiresAt',type:'uint256'}]}
export async function validatePayment({quote,signature,policy,proposed,now}) {
  const failures=[]
  try {
    const same=(a,b)=>getAddress(a)===getAddress(b)
    if(!quote || !policy || !proposed || !signature) throw new Error('Missing required quote or policy')
    const amount=BigInt(quote.amount),budget=BigInt(policy.budget),time=BigInt(now)
    const domain={name:'Onoma Quote',version:'1',chainId:policy.chainId}
    if(quote.id===zeroHash||quote.service===zeroHash||quote.provider===zeroHash||quote.requestHash===zeroHash||same(quote.payer,zeroAddress)||same(quote.recipient,zeroAddress)) failures.push('Invalid quote identity or party')
    if(!isAddress(policy.signer)||!await verifyTypedData({address:policy.signer,domain,types:quoteTypes,primaryType:'Quote',message:quote,signature})) failures.push('Invalid quote signature')
    if(BigInt(quote.issuedAt)>time||BigInt(quote.expiresAt)<=time||BigInt(quote.expiresAt)<=BigInt(quote.issuedAt)||BigInt(quote.expiresAt)-BigInt(quote.issuedAt)>300n) failures.push('Quote expired or invalid')
    if(quote.provider!==policy.provider||quote.service!==policy.service||quote.requestHash!==policy.requestHash) failures.push('Service or request mismatch')
    if(!same(quote.payer,policy.payer)||!same(proposed.payer,policy.payer)) failures.push('Payer mismatch')
    if(!same(quote.recipient,policy.resolvedRecipient)||!same(proposed.recipient,policy.resolvedRecipient)) failures.push('Recipient mismatch')
    if(proposed.chainId!==policy.chainId||policy.chainId!==11155111||BigInt(quote.chainId)!==BigInt(policy.chainId)) failures.push('Wrong chain')
    if(proposed.asset!=='native-eth'||policy.asset!=='native-eth'||!same(quote.asset,'0x0000000000000000000000000000000000000000')) failures.push('Unsupported asset')
    if(amount<=0n||BigInt(proposed.amount)!==amount) failures.push('Amount mismatch')
    if(amount>budget) failures.push('Budget exceeded')
    if(!policy.accountConsentVerified) failures.push('Account consent not verified')
    if(policy.requireRegistry&&!policy.registryVerified) failures.push('Registry verification required')
    if(!policy.freshResolution) failures.push('Fresh ENS resolution required')
  } catch { failures.push('Malformed or incomplete payment data') }
  return {allowed:failures.length===0,failures}
}
