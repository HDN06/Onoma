import {getAddress,parseAbi} from 'viem'
import {normalize} from 'viem/ens'
const abi=parseAbi(['function tokenURI(uint256) view returns (string)','function ownerOf(uint256) view returns (address)'])
export function registryKey(chainId,address,id){
  if(!/^\d+$/.test(String(id))) throw new Error('Invalid agent ID')
  const addr=getAddress(address).slice(2).toLowerCase();let chain=BigInt(chainId).toString(16);if(chain.length%2)chain=`0${chain}`
  if(chain.length>16||!Number(chainId))throw new Error('Unsupported chain')
  const interoperable=`0x00010000${(chain.length/2).toString(16).padStart(2,'0')}${chain}14${addr}`
  return `agent-registration[${interoperable}][${id}]`
}
export async function verifyRegistry(client,name,descriptor){
  if(!descriptor||descriptor.chainId!==11155111||client.chain.id!==11155111)throw new Error('Unsupported registry chain')
  const registry=getAddress(descriptor.registry),id=String(descriptor.agentId),key=registryKey(descriptor.chainId,registry,id)
  const [uri,owner,attestation]=await Promise.all([client.readContract({address:registry,abi,functionName:'tokenURI',args:[BigInt(id)]}),client.readContract({address:registry,abi,functionName:'ownerOf',args:[BigInt(id)]}),client.getEnsText({name,key})])
  const prefix='data:application/json;base64,'
  if(!uri.startsWith(prefix)||uri.length>65536)throw new Error('Unsupported registry metadata URI')
  const metadata=JSON.parse(atob(uri.slice(prefix.length)))
  if(!Array.isArray(metadata.services))throw new Error('Registry metadata missing services')
  const claim=metadata.services.some(service=>service.name==='ENS'&&typeof service.endpoint==='string'&&normalize(service.endpoint)===normalize(name))
  return {verified:claim&&Boolean(attestation),registry,agentId:id,owner,key,claim,attested:Boolean(attestation)}
}
