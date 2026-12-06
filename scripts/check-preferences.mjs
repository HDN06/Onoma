import assert from 'node:assert/strict'
import {evmNativePreference,parsePreferences} from '../src/preferences.js'
assert.equal(evmNativePreference(1),'0x00010000010100')
assert.equal(evmNativePreference(11155111),'0x0001000003aa36a700')
assert.deepEqual(parsePreferences(evmNativePreference(11155111)),[{chainId:'11155111',token:null}])
assert.throws(()=>parsePreferences('0x0001000003aa36'))
assert.throws(()=>parsePreferences('0x0001000002000100'))
console.log('ERC-7930 payment preference encoding and malformed cases pass.')
