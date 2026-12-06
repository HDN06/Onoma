import { decodeAbiParameters, decodeFunctionResult, encodeFunctionData, getAddress, namehash, parseAbi, recoverTypedDataAddress, toHex } from 'viem'
import { packetToBytes } from 'viem/ens'

const dataAbi = parseAbi(['function data(bytes32 node,string key) view returns (bytes)'])
const urAbi = parseAbi(['function resolve(bytes name,bytes data) view returns (bytes,address)'])
export const consentTypes = { Consent: [{name:'node',type:'bytes32'},{name:'accountChainId',type:'uint256'},{name:'account',type:'address'},{name:'expiresAt',type:'uint256'}] }
export async function readData(client, name, key) {
  const call = encodeFunctionData({abi:dataAbi,functionName:'data',args:[namehash(name),key]})
  const [result] = await client.readContract({address:client.chain.contracts.ensUniversalResolver.address,abi:urAbi,functionName:'resolve',args:[toHex(packetToBytes(name)),call]})
  return decodeFunctionResult({abi:dataAbi,functionName:'data',data:result})
}
export async function verifyAccounts(client, name) {
  const chain = 11155111n
  const raw = await readData(client,name,`accounts[${chain}]`)
  if (!raw || raw === '0x') return []
  if ((raw.length-2)%64 !== 0) throw new Error('Malformed owned-account list')
  const output = []
  for (let i=2;i<raw.length;i+=64) {
    const word=raw.slice(i,i+64)
    if (!/^0{24}/.test(word)) throw new Error('Malformed account word')
    const account=getAddress(`0x${word.slice(24)}`)
    try {
      const proof=await readData(client,name,`accounts[${chain}][${account.toLowerCase()}]`)
      if (!proof || proof === '0x') throw new Error('Missing consent proof')
      const [expiresAt,signature]=decodeAbiParameters([{type:'uint256'},{type:'bytes'}],proof)
      const now=BigInt(Math.floor(Date.now()/1000))
      if (!expiresAt || expiresAt<=now || expiresAt>now+63072000n || signature==='0x') throw new Error('Expired or invalid consent')
      if (await client.getBytecode({address:account})) throw new Error('Contract-account verification is not supported yet')
      const recovered=await recoverTypedDataAddress({domain:{name:'ENS Name Owned Accounts',version:'1',chainId:Number(chain)},types:consentTypes,primaryType:'Consent',message:{node:namehash(name),accountChainId:chain,account,expiresAt},signature})
      if (recovered.toLowerCase()!==account.toLowerCase()) throw new Error('Consent signature does not match')
      output.push({account,verified:true,expiresAt})
    } catch (error) { output.push({account,verified:false,reason:error.message}) }
  }
  return output
}
