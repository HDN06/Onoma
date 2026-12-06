import {appendFileSync,readFileSync} from 'node:fs'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
const path='.env',contents=readFileSync(path,'utf8')
if(/^SERVICE_PRIVATE_KEY=/m.test(contents))throw new Error('Service key already exists; refusing to replace it')
const key=generatePrivateKey()
appendFileSync(path,`\nSERVICE_PRIVATE_KEY=${key}\n`,{mode:0o600})
console.log(`Fresh Sepolia-only service signer: ${privateKeyToAccount(key).address}`)
