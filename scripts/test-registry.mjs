import assert from 'node:assert/strict'
import {registryKey,verifyRegistry} from '../src/registry.js'
const descriptor={chainId:11155111,registry:'0x8004A818BFB912233c491871b3d84c89A494BD9e',agentId:'11947'}
assert.equal(registryKey(descriptor.chainId,descriptor.registry,descriptor.agentId),'agent-registration[0x0001000003aa36a7148004a818bfb912233c491871b3d84c89a494bd9e][11947]')
const uri=claim=>`data:application/json;base64,${Buffer.from(JSON.stringify({services:[{name:'ENS',endpoint:claim}]})).toString('base64')}`
const client=(claim,attestation)=>({chain:{id:11155111},readContract:async ({functionName})=>functionName==='tokenURI'?uri(claim):'0xFFF4f38365e04a649bF336DC62a775Ca0190E9AA',getEnsText:async()=>attestation})
assert.equal((await verifyRegistry(client('analyst.onoma-fleet.eth','1'),'analyst.onoma-fleet.eth',descriptor)).verified,true)
assert.equal((await verifyRegistry(client('other.eth','1'),'analyst.onoma-fleet.eth',descriptor)).verified,false)
assert.equal((await verifyRegistry(client('analyst.onoma-fleet.eth',''),'analyst.onoma-fleet.eth',descriptor)).verified,false)
await assert.rejects(()=>verifyRegistry(client('analyst.onoma-fleet.eth','1'),'analyst.onoma-fleet.eth',{...descriptor,chainId:1}))
console.log('Registry association positive, mismatch, missing attestation and wrong-chain tests passed.')
