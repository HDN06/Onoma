import {randomBytes} from 'node:crypto'
import {privateKeyToAccount} from 'viem/accounts'
const signer=privateKeyToAccount(process.env.SERVICE_PRIVATE_KEY)
const timestamp=Math.floor(Date.now()/1000),nonce=`0x${randomBytes(32).toString('hex')}`
const signature=await signer.signMessage({message:`Onoma storage diagnostic:${timestamp}:${nonce}`})
const response=await fetch('https://onoma-fleet.vercel.app/api/storage-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({timestamp,nonce,signature}),signal:AbortSignal.timeout(30000)})
const result=await response.json()
if(!response.ok||result.concurrentRetry!=='passed'||result.differentTransaction!=='rejected')throw new Error(`Diagnostic failed: ${JSON.stringify(result)}`)
console.log(JSON.stringify(result))
