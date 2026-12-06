import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { writeFileSync } from 'node:fs'

// Exclusive creation prevents accidental replacement of existing credentials.
const owner = generatePrivateKey()
const operator = generatePrivateKey()
writeFileSync('.env', `OWNER_PRIVATE_KEY=${owner}\nOPERATOR_PRIVATE_KEY=${operator}\nSEPOLIA_RPC_URL=\n`, { flag: 'wx', mode: 0o600 })
console.log(`Owner: ${privateKeyToAccount(owner).address}`)
console.log(`Operator: ${privateKeyToAccount(operator).address}`)
