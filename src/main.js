import './style.css'
import { createPublicClient, http } from 'viem'
import { normalize } from 'viem/ens'
import { sepolia } from 'viem/chains'
import { readData, verifyAccounts } from './consent.js'
import { parsePreferences } from './preferences.js'
import { verifyRegistry } from './registry.js'

const client = createPublicClient({ chain: sepolia, transport: http() })
const app = document.querySelector('#app')
app.innerHTML = `<header class="site-header"><a class="brand" href="#overview"><img src="/onoma-ribbon.png" alt="">onoma<span>.</span></a><nav aria-label="Main navigation"><a href="#overview">Overview</a><a href="#explorer">Explorer</a><a href="#fleet">Fleet</a><a href="#developers">Developers</a></nav><span class="network"><i></i> Sepolia testnet</span></header><main><section id="overview" class="hero"><div class="eyebrow"><span>ENS-NATIVE IDENTITY INFRASTRUCTURE</span><span>01 / 04</span></div><div class="hero-grid"><div><p class="hero-kicker"><span></span> AN OPEN IDENTITY LAYER</p><h1>Agents know how to pay. <em>Know who.</em></h1><p class="hero-copy">Discover and inspect agent service identities through live ENS records. Built for a more legible agent economy.</p><div class="hero-actions"><a class="primary-link" href="#explorer">Try live demo <span>↗</span></a><a class="secondary-link" href="#explorer">Explore agents <span>↗</span></a></div><p class="hero-note">EXPERIMENTAL · SEPOLIA ONLY · PAID SERVICE DISABLED</p></div><div class="identity-art" aria-label="Identity discovery illustration"><div class="art-top"><span>ONOMA / IDENTITY LAYER</span><span>✳</span></div><div class="art-grid"><div class="art-node"><span>01</span><strong>Buyer</strong><small>REQUEST</small></div><div class="art-route"><span></span><b>✳</b><span></span></div><div class="art-node"><span>02</span><strong>Service</strong><small>ENS IDENTITY</small></div></div><div class="art-bottom"><span>FIND THE NAME.<br>INSPECT THE CLAIMS.</span><span>↗</span></div></div></div></section><section id="explorer" class="workspace"><div class="section-heading"><div><p class="eyebrow-small">01 / THE EXPLORER</p><h2>Start with a name<span>.</span></h2></div><p>Go from a human-readable name to the records behind it. Each result is checked independently.</p></div><div class="desk"><div class="steps"><div><b>01</b> Resolve</div><div><b>02</b> Inspect</div><div><b>03</b> Quote</div><div><b>04</b> Pay · soon</div></div><div class="content"><div class="label">Live Sepolia lookup <span>ENSv2 ↗</span></div><h3>Who are you working with?</h3><p>Try the featured identity or enter another ENS name.</p><form><label for="name">ENS name</label><div class="input"><input id="name" name="name" placeholder="agent.example.eth" autocomplete="off" required><button>Resolve name <span>↗</span></button></div></form><div id="result" aria-live="polite"></div></div></div></section><section id="fleet" class="info-section"><div><p class="eyebrow-small">02 / THE FLEET</p><h2>Names with boundaries<span>.</span></h2><p>Onoma’s parent name and analyst subname share a resolver. The operator can update the availability key across names on that resolver; it cannot use that permission to spend funds.</p></div><div class="fleet-tree"><div><span>ROOT NAMESPACE</span><strong>onoma-fleet.eth</strong></div><div><span>↳ AGENT IDENTITY</span><strong>analyst.onoma-fleet.eth</strong></div><a href="https://sepolia.etherscan.io/tx/0xb1bfd08c09da83c968435a4c94bfd849d25026e18b2bdd1b1404c6898bda7941" target="_blank" rel="noopener noreferrer">Inspect delegation transaction ↗</a></div></section><section id="developers" class="developer-section"><div><p class="eyebrow-small">03 / FOR BUILDERS</p><h2>Open by design<span>.</span></h2><p>Resolve an ENS name, inspect its claims, and connect through the published MCP endpoint. A verified association is not a guarantee of safety or quality.</p></div><div class="dev-links"><a href="https://onoma-fleet.vercel.app/api/mcp" target="_blank" rel="noopener noreferrer"><span>MCP ENDPOINT</span><strong>Connect a client ↗</strong></a><a href="https://github.com/HDN06/Onoma" target="_blank" rel="noopener noreferrer"><span>SOURCE &amp; LIMITATIONS</span><strong>Explore the code ↗</strong></a></div></section></main><footer><a class="brand" href="#overview"><img src="/onoma-ribbon.png" alt="">onoma<span>.</span></a><span>KNOW WHO YOU PAY</span><span>BUILT ON ENS · SEPOLIA</span></footer>`
const result = document.querySelector('#result')
const featured = document.createElement('section')
featured.className = 'notice'
const featuredLabel = document.createElement('p'); featuredLabel.textContent = 'Featured Sepolia identity'
const featuredButton = document.createElement('button'); featuredButton.type = 'button'; featuredButton.textContent = 'Inspect analyst.onoma-fleet.eth'
featured.append(featuredLabel, featuredButton); document.querySelector('.content').insertBefore(featured, document.querySelector('.content form'))
featuredButton.addEventListener('click', () => { document.querySelector('#name').value = 'analyst.onoma-fleet.eth'; document.querySelector('.content form').requestSubmit() })
document.querySelector('.hero-actions .primary-link').addEventListener('click', () => featuredButton.click())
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
