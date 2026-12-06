import {encodeAbiParameters,getAddress,keccak256,parseEther,toHex} from 'viem'
export const REPORT_SERVICE=keccak256(toHex('onoma.wallet-intelligence.v1'))
export const REPORT_PRICE=parseEther('0.000001')
export function reportRequestHash(target){return keccak256(encodeAbiParameters([{type:'address'}],[getAddress(target)]))}
