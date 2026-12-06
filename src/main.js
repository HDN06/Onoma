import './style.css'
import { createPublicClient, http } from 'viem'
import { normalize } from 'viem/ens'
import { sepolia } from 'viem/chains'
import { readData, verifyAccounts } from './consent.js'
import { parsePreferences } from './preferences.js'
import { verifyRegistry } from './registry.js'

const client = createPublicClient({ chain: sepolia, transport: http() })
const app = document.querySelector('#app')
app.innerHTML = `<header><a class="brand" href="/">◈ <span>onoma</span></a><span class="network"><i></i> SEPOLIA TESTNET</span></header><main><div class="eyebrow">THE AGENT IDENTITY DESK <span>↗</span></div><div class="intro"><h1>Know who<br><em>you pay.</em></h1><p>Meet the agent behind the address. Discover its identity and payment details directly from ENS.</p></div><section class="desk"><div class="steps"><div class="active"><b>01</b> Resolve</div><div><b>02</b> Verify</div><div><b>03</b> Quote</div><div><b>04</b> Pay</div></div><div class="content"><div class="label">START WITH A NAME <span>01 / 04</span></div><h2>Who are you<br>working with?</h2><p>Enter an ENS name to look up its live records on Sepolia.</p><form><label for="name">Agent ENS name</label><div class="input"><input id="name" name="name" placeholder="agent.example.eth" autocomplete="off" required><button>Resolve name <span>↗</span></button></div></form><div id="result" aria-live="polite"></div></div></section><div class="footnote"><span>✳</span> A clearer first step for the agent economy. <span>BUILT WITH ENS</span></div></main><footer><span>ONOMA / KNOW WHO YOU PAY</span><span>SEPOLIA · EXPERIMENTAL</span></footer>`
const result = document.querySelector('#result')
const featured = document.createElement('section')
featured.className = 'notice'
const featuredLabel = document.createElement('p'); featuredLabel.textContent = 'FEATURED SEPOLIA IDENTITY'
const featuredButton = document.createElement('button'); featuredButton.type = 'button'; featuredButton.textContent = 'Explore analyst.onoma-fleet.eth ↗'
featured.append(featuredLabel, featuredButton); document.querySelector('.content').insertBefore(featured, document.querySelector('.content form'))
featuredButton.addEventListener('click', () => { document.querySelector('#name').value = 'analyst.onoma-fleet.eth'; document.querySelector('.content form').requestSubmit() })
let lookupSequence = 0
document.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault()
  const lookupId = ++lookupSequence
  const input = document.querySelector('#name').value.trim()
  const button = document.querySelector('.content > form button')
  result.textContent = 'Resolving live records on Sepolia…'
  button.disabled = true
  try {
    const name = normalize(input)
    const [address, context, endpoint] = await Promise.all([
      client.getEnsAddress({ name }),
      client.getEnsText({ name, key: 'agent-context' }),
      client.getEnsText({ name, key: 'agent-endpoint[mcp]' }),
    ])
    if (lookupId !== lookupSequence) return
    result.replaceChildren()
    const heading = document.createElement('h3')
    heading.textContent = name
    result.append(heading)
    const explorer = document.createElement('a'); explorer.href = `https://sepolia.app.ens.domains/${encodeURIComponent(name)}`; explorer.target = '_blank'; explorer.rel = 'noopener noreferrer'; explorer.textContent = 'View name in ENS ↗'; explorer.className = 'explorer'; result.append(explorer)
    for (const [label, value] of [['Payment address', address], ['Agent context', context], ['MCP endpoint', endpoint]]) {
      const row = document.createElement('div'); row.className = 'record'
      const key = document.createElement('span'); key.textContent = label
      const content = document.createElement('strong'); content.textContent = value || 'Not set'
      row.append(key, content); result.append(row)
    }
    const verification = document.createElement('div'); verification.className = 'notice'; verification.textContent = 'Checking signed owned-account consent…'; result.append(verification)
    try {
      const accounts = await verifyAccounts(client,name)
      if (lookupId !== lookupSequence) return
      verification.textContent = accounts.length ? accounts.map(item => item.verified ? `Consent verified for ${item.account} until ${new Date(Number(item.expiresAt)*1000).toLocaleDateString()}. This is an operating account, not a payment address.` : `Consent not verified for ${item.account}: ${item.reason}`).join(' ') : 'No signed owned accounts published.'
    } catch (error) { verification.textContent = `Could not verify owned accounts: ${error.shortMessage || error.message}` }
    if (lookupId !== lookupSequence) return
    const registryStatus=document.createElement('div'); registryStatus.className='notice'; registryStatus.textContent='Checking registry association…'; result.append(registryStatus)
    try {
      const raw=await client.getEnsText({name,key:'com.onoma.registry'})
      if (lookupId !== lookupSequence) return
      if(!raw) registryStatus.textContent='Registry association unavailable: no registry pointer published.'
      else {
        const association=await verifyRegistry(client,name,JSON.parse(raw))
        if (lookupId !== lookupSequence) return
        registryStatus.textContent=association.verified ? `Registry association verified: ${association.registry}, agent #${association.agentId}. The registry entry claims this ENS name and the name attests to the entry. This is not a safety or quality guarantee.` : `Registry association failed: registry name claim ${association.claim?'present':'missing'}, ENS attestation ${association.attested?'present':'missing'}.`
      }
    } catch(error) { registryStatus.textContent=`Registry association unavailable or invalid: ${error.shortMessage || error.message}` }
    const preferences=document.createElement('div'); preferences.className='notice'; preferences.textContent='Reading payment preferences…'; result.append(preferences)
    try {
      const entries=parsePreferences(await readData(client,name,'payment-preference'))
      if (lookupId !== lookupSequence) return
      preferences.textContent=entries.length ? `Draft ENSIP-31 payment preferences: ${entries.map(e=>e.token ? `token ${e.token} on chain ${e.chainId}` : `native asset on chain ${e.chainId}${e.chainId==='11155111'?' (Sepolia ETH)':''}`).join('; ')}. This list is not exclusive.` : 'No payment preferences published.'
    } catch(error) { preferences.textContent=`Payment preferences unavailable or unsupported: ${error.shortMessage || error.message}` }
    if (lookupId !== lookupSequence) return
    if (endpoint) {
      const quote = document.createElement('form'); quote.className = 'quote-form'
      quote.innerHTML = '<label for="quote-address">QUOTE A SEPOLIA BALANCE CHECK</label><div class="input"><input id="quote-address" placeholder="0x address to check" required><button>Get live quote ↗</button></div><p class="quote-status" aria-live="polite"></p>'
      quote.addEventListener('submit',async event => {
        event.preventDefault(); const status=quote.querySelector('.quote-status'); const action=quote.querySelector('button'); action.disabled=true
        try {
          const url=new URL(endpoint); if(url.protocol!=='https:') throw new Error('Only HTTPS MCP endpoints are supported.')
          const response=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'quote_balance_check',arguments:{address:quote.querySelector('input').value.trim()}}})})
          if(!response.ok) throw new Error(`Service returned HTTP ${response.status}`)
          const text=await response.text(); if(text.length>32768) throw new Error('Response too large')
          const body=JSON.parse(text); if(body.error) throw new Error(body.error.message)
          const value=body.result?.structuredContent; if(!value) throw new Error('Service returned an unsupported quote')
          status.textContent=`Quote: ${value.price} ${value.asset} on chain ${value.chainId}. ${value.note || ''} Expires ${value.expiresAt}. This is a service claim, not a verified guarantee.`
        } catch(error) { status.textContent=`Quote unavailable: ${error.message}` } finally { action.disabled=false }
      }); result.append(quote)
    }
    const note = document.createElement('p'); note.className = 'notice'; note.textContent = 'These are self-published ENS records, not verified claims. Verification, quote and payment are not yet available.'; result.append(note)
    note.textContent = 'ENS records and free quotes are self-published claims. Registry association does not verify service quality. Authenticated payment is unavailable; the free service needs no payment.'
  } catch (error) { if (lookupId === lookupSequence) result.textContent = `Resolution failed: ${error.shortMessage || error.message}` }
  finally { if (lookupId === lookupSequence) button.disabled = false }
})
