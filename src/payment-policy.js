import {getAddress, namehash} from 'viem'
import {normalize} from 'viem/ens'
import {readData,verifyAccounts} from './consent.js'
import {parsePreferences} from './preferences.js'
import {verifyRegistry} from './registry.js'

// This is a strict Onoma testnet policy, not an ENSIP-31 requirement.
// It reads current on-chain state; it must be rerun immediately before use.
export async function resolvePaymentPolicy(client,{name,payer,budget,service,requestHash}) {
  const normalized=normalize(name)
  if(client.chain.id!==11155111)throw new Error('Wrong chain')
  const [pointer,recipient,accounts,raw,signerRecord]=await Promise.all([
    client.getEnsText({name:normalized,key:'com.onoma.registry'}),
    client.getEnsAddress({name:normalized}),
    verifyAccounts(client,normalized),
    readData(client,normalized,'payment-preference'),
    client.getEnsText({name:normalized,key:'com.onoma.quote-signer'}),
  ])
  if(!pointer||!recipient||!signerRecord)throw new Error('Missing registry pointer, payment address or authorized quote signer')
  const descriptor=JSON.parse(pointer)
  // Pin the official ERC-8004 Sepolia registry; a self-published pointer alone
  // cannot choose its own authority. Recheck the official deployment before use.
  if(descriptor.chainId!==11155111||getAddress(descriptor.registry)!==getAddress('0x8004A818BFB912233c491871b3d84c89A494BD9e'))throw new Error('Untrusted registry')
  const association=await verifyRegistry(client,normalized,descriptor)
  if(!association.verified)throw new Error('Registry association failed')
  if(!accounts.some(account=>account.verified))throw new Error('No valid operating account consent')
  const preferences=parsePreferences(raw)
  if(!preferences.some(entry=>entry.chainId==='11155111'&&entry.token===null))throw new Error('Sepolia native ETH is not listed under Onoma policy')
  // The signer and payout are independently published through the name's
  // resolver; ENSIP-28 operating-account consent grants neither authority.
  return {signer:getAddress(signerRecord),chainId:11155111,asset:'native-eth',payer:getAddress(payer),resolvedRecipient:getAddress(recipient),budget:BigInt(budget),provider:namehash(normalized),service,requestHash,accountConsentVerified:true,registryVerified:true,requireRegistry:true,freshResolution:true}
}
