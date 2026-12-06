import assert from 'node:assert/strict'
import {verifySettlement} from '../src/settlement.js'
const id=`0x${'1'.repeat(64)}`,hash=`0x${'2'.repeat(64)}`,blockHash=`0x${'3'.repeat(64)}`
const payer='0x1111111111111111111111111111111111111111',recipient='0x2222222222222222222222222222222222222222',other='0x3333333333333333333333333333333333333333'
const quote={id,payer,recipient,amount:'100',chainId:'11155111',issuedAt:'1000',expiresAt:'1100'}
const tx={hash,from:payer,to:recipient,value:100n,input:id},receipt={status:'success',transactionHash:hash,blockNumber:20n,blockHash},block={number:20n,hash:blockHash,timestamp:1050n}
const check=(overrides={})=>verifySettlement({quote,tx,receipt,block,latestBlock:21n,...overrides})
assert.equal(check().valid,true)
for(const value of [{tx:{...tx,to:other}},{tx:{...tx,from:other}},{tx:{...tx,input:hash}},{tx:{...tx,value:99n}},{receipt:{...receipt,status:'reverted'}},{block:{...block,timestamp:1100n}},{latestBlock:20n},{quote:{...quote,chainId:'1'}},{block:{...block,hash:id}}])assert.equal(check(value).valid,false)
console.log('Settlement binding and negative cases pass; no transaction submitted.')
