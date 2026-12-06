import { createPublicClient, createWalletClient, erc20Abi, http, keccak256, parseAbi, stringToHex, zeroAddress, zeroHash } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { sepolia } from 'viem/chains'

const account = privateKeyToAccount(process.env.OWNER_PRIVATE_KEY)
const client = createPublicClient({ chain: sepolia, transport: http() })
const wallet = createWalletClient({ account, chain: sepolia, transport: http() })
const registrar = '0xf633e7fc17e2bbe0d0965d18ec1821dcb754a3d3'
const token = '0x240b0316df57887dbbe58b586508b19e633a14aa'
const resolver = '0xdB0238C042A565f7B60E7C142DBA9a4Bffc9613b'
const label = 'onoma-fleet'
const duration = 31536000n
const secret = keccak256(stringToHex(`${process.env.OWNER_PRIVATE_KEY}:onoma-fleet:sepolia`))
const abi = parseAbi(['function isAvailable(string) view returns (bool)', 'function getRegisterPrice(string,uint64,address) view returns (uint256 base,uint256 premium)', 'function makeCommitment(string,address,bytes32,address,address,uint64,bytes32) view returns (bytes32)', 'function commitmentAt(bytes32) view returns (uint64)', 'function MIN_COMMITMENT_AGE() view returns (uint64)', 'function commit(bytes32)', 'function register(string,address,bytes32,address,address,uint64,address,bytes32) returns (uint256)'])
const mintAbi = parseAbi(['function mint(address,uint256)'])
if (await client.getChainId() !== sepolia.id || !await client.getBytecode({ address: resolver })) throw new Error('Wrong chain or missing resolver')
const available = await client.readContract({ address: registrar, abi, functionName: 'isAvailable', args: [label] })
if (!available) throw new Error(`${label}.eth is unavailable; no transaction sent`)
const args = [label, account.address, secret, zeroAddress, resolver, duration, zeroHash]
const commitment = await client.readContract({ address: registrar, abi, functionName: 'makeCommitment', args })
const committedAt = await client.readContract({ address: registrar, abi, functionName: 'commitmentAt', args: [commitment] })
async function send(address, abi, functionName, args) {
  const { request } = await client.simulateContract({ account, address, abi, functionName, args })
  const hash = await wallet.writeContract(request); console.log(`${functionName}: ${hash}`)
  const receipt = await client.waitForTransactionReceipt({ hash }); if (receipt.status !== 'success') throw new Error(`${functionName} reverted`)
}
if (!committedAt) {
  const [base, premium] = await client.readContract({ address: registrar, abi, functionName: 'getRegisterPrice', args: [label, duration, token] })
  const cost = base + premium
  const balance = await client.readContract({ address: token, abi: erc20Abi, functionName: 'balanceOf', args: [account.address] })
  if (balance < cost) await send(token, mintAbi, 'mint', [account.address, cost - balance])
  await send(token, erc20Abi, 'approve', [registrar, cost])
  await send(registrar, abi, 'commit', [commitment])
  console.log('Commit confirmed. Rerun after the minimum commitment age.')
} else {
  const age = await client.readContract({ address: registrar, abi, functionName: 'MIN_COMMITMENT_AGE' })
  const block = await client.getBlock()
  if (block.timestamp < committedAt + age) throw new Error(`Commitment not mature; wait ${committedAt + age - block.timestamp} seconds`)
  await send(registrar, abi, 'register', [label, account.address, secret, zeroAddress, resolver, duration, token, zeroHash])
  console.log(`Registered ${label}.eth`)
}
