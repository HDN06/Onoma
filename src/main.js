import './style.css'
import { marketing } from './marketing.js'
import { setupApplication } from './product.js'
import { createPublicClient, http } from 'viem'
import { normalize } from 'viem/ens'
import { sepolia } from 'viem/chains'
import { readData, verifyAccounts } from './consent.js'
import { parsePreferences } from './preferences.js'
import { verifyRegistry } from './registry.js'

const client = createPublicClient({ chain: sepolia, transport: http() })
const app = document.querySelector('#app')
if (location.pathname === '/') {
  app.innerHTML = marketing
} else {
app.innerHTML = `<header class="site-header"><a class="brand" href="#overview"><img src="/onoma-ribbon.png" alt="">onoma<span>.</span></a><nav aria-label="Main navigation"><a href="#overview">Overview</a><a href="#explorer">Explorer</a><a href="#fleet">Fleet</a><a href="#developers">Developers</a></nav><span class="network"><i></i> Sepolia testnet</span></header><main><section id="overview" class="hero"><div class="eyebrow"><span>ENS-NATIVE IDENTITY INFRASTRUCTURE</span><span>01 / 04</span></div><div class="hero-grid"><div><p class="hero-kicker"><span></span> AN OPEN IDENTITY LAYER</p><h1>Know who your agent pays.</h1><p class="hero-copy">Look up an ENS name, inspect its onchain identity and payment details, and see the evidence behind each check.</p><div class="hero-actions"><a class="primary-link" href="#explorer">Try live demo <span>↗</span></a><a class="secondary-link" href="#explorer">Explore agents <span>↗</span></a></div><p class="hero-note">EXPERIMENTAL · SEPOLIA ONLY · PAID SERVICE DISABLED</p></div><div class="identity-art" aria-label="Live identity lookup visual"><div class="visual-heading"><span>Identity lookup</span><span>Sepolia</span></div><div class="visual-name"><span>ENS name</span><strong id="visual-name">analyst.onoma-fleet.eth</strong></div><div class="visual-route" aria-hidden="true"><span class="route-line"></span><span class="route-orb">✳</span></div><div class="visual-checks"><div><span>ENS records</span><strong id="visual-records">Ready</strong></div><div><span>Account consent</span><strong id="visual-consent">Ready</strong></div><div><span>Registry association</span><strong id="visual-registry">Ready</strong></div><div><span>Payment preferences</span><strong id="visual-preferences">Ready</strong></div></div><p id="visual-status" class="visual-status" aria-live="polite">Run the live demo to inspect this identity.</p></div></div></section><section id="explorer" class="workspace"><div class="section-heading"><div><p class="eyebrow-small">01 / THE EXPLORER</p><h2>Start with a name<span>.</span></h2></div><p>Go from a human-readable name to the records behind it. Each result is checked independently.</p></div><div class="desk"><div class="steps"><div><b>01</b> Resolve</div><div><b>02</b> Inspect</div><div><b>03</b> Quote</div><div><b>04</b> Pay · soon</div></div><div class="content"><div class="label">Live Sepolia lookup <span>ENSv2 ↗</span></div><h3>Who are you working with?</h3><p>Try the featured identity or enter another ENS name.</p><form><label for="name">ENS name</label><div class="input"><input id="name" name="name" placeholder="agent.example.eth" autocomplete="off" required><button>Resolve name <span>↗</span></button></div></form><div id="result" aria-live="polite"></div></div></div></section><section id="fleet" class="info-section"><div><p class="eyebrow-small">02 / THE FLEET</p><h2>Names with boundaries<span>.</span></h2><p>Onoma’s parent name and analyst subname share a resolver. The operator can update the availability key across names on that resolver; it cannot use that permission to spend funds.</p></div><div class="fleet-tree"><div><span>ROOT NAMESPACE</span><strong>onoma-fleet.eth</strong></div><div><span>↳ AGENT IDENTITY</span><strong>analyst.onoma-fleet.eth</strong></div><a href="https://sepolia.etherscan.io/tx/0xb1bfd08c09da83c968435a4c94bfd849d25026e18b2bdd1b1404c6898bda7941" target="_blank" rel="noopener noreferrer">Inspect delegation transaction ↗</a></div></section><section id="developers" class="developer-section"><div><p class="eyebrow-small">03 / FOR BUILDERS</p><h2>Open by design<span>.</span></h2><p>Resolve an ENS name, inspect its claims, and connect through the published MCP endpoint. A verified association is not a guarantee of safety or quality.</p></div><div class="dev-links"><a href="https://onoma-fleet.vercel.app/api/mcp" target="_blank" rel="noopener noreferrer"><span>MCP ENDPOINT</span><strong>Connect a client ↗</strong></a><a href="https://github.com/HDN06/Onoma" target="_blank" rel="noopener noreferrer"><span>SOURCE &amp; LIMITATIONS</span><strong>Explore the code ↗</strong></a></div></section></main><footer><a class="brand" href="#overview"><img src="/onoma-ribbon.png" alt="">onoma<span>.</span></a><span>KNOW WHO YOU PAY</span><span>BUILT ON ENS · SEPOLIA</span></footer>`
const result = document.querySelector('#result')
const featured = document.createElement('section')
featured.className = 'notice'
const featuredLabel = document.createElement('p'); featuredLabel.textContent = 'Featured Sepolia identity'
const featuredButton = document.createElement('button'); featuredButton.type = 'button'; featuredButton.textContent = 'Inspect analyst.onoma-fleet.eth'
featured.append(featuredLabel, featuredButton); document.querySelector('.content').insertBefore(featured, document.querySelector('.content form'))
featuredButton.addEventListener('click', () => { document.querySelector('#name').value = 'analyst.onoma-fleet.eth'; document.querySelector('.content form').requestSubmit() })
document.querySelector('.hero-actions .primary-link').addEventListener('click', event => { event.preventDefault(); featuredButton.click(); if (window.matchMedia('(max-width: 750px)').matches) document.querySelector('.identity-art').scrollIntoView({ block: 'center', behavior: 'auto' }) })
const visual = document.querySelector('.identity-art')
const visualStatus = (id, text) => { document.querySelector(`#visual-${id}`).textContent = text }
let lookupSequence = 0
document.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault()
  const lookupId = ++lookupSequence
  const input = document.querySelector('#name').value.trim()
  const button = document.querySelector('.content > form button')
  result.textContent = 'Resolving live records on Sepolia…'
  visual.classList.add('is-working')
  visualStatus('name', input || 'ENS name')
  visualStatus('records', 'Resolving…')
  for (const item of ['consent', 'registry', 'preferences']) visualStatus(item, 'Waiting')
  visualStatus('status', 'Reading live records on Sepolia…')
  button.disabled = true
  try {
    const name = normalize(input)
    const [address, context, endpoint, resolver, signer] = await Promise.all([
      client.getEnsAddress({ name }),
      client.getEnsText({ name, key: 'agent-context' }),
      client.getEnsText({ name, key: 'agent-endpoint[mcp]' }),
      client.getEnsResolver({ name }),
      client.getEnsText({ name, key: 'com.onoma.quote-signer' }),
    ])
    if (lookupId !== lookupSequence) return
    result.replaceChildren()
    visualStatus('records', address || context || endpoint ? 'Read' : 'No records')
    visualStatus('consent', 'Checking…')
    visualStatus('status', 'Checking signed account consent…')
    const heading = document.createElement('h3')
    heading.textContent = name
    result.append(heading)
    const explorer = document.createElement('a'); explorer.href = `https://sepolia.app.ens.domains/${encodeURIComponent(name)}`; explorer.target = '_blank'; explorer.rel = 'noopener noreferrer'; explorer.textContent = 'View name in ENS ↗'; explorer.className = 'explorer'; result.append(explorer)
    for (const [group, entries] of [
      ['Identity', [['Resolver', resolver]]],
      ['Services', [['Agent context · self-published', context], ['MCP endpoint · self-published', endpoint]]],
      ['Payment', [['Payment address · ENS record', address], ['Quote signer · self-published', signer]]],
    ]) {
      const section=document.createElement('section');section.className='passport-section'
      const title=document.createElement('h4');title.textContent=group;section.append(title)
      for (const [label,value] of entries) {
        const row=document.createElement('div');row.className='record'
        const key=document.createElement('span');key.textContent=label
        const content=document.createElement('strong');content.textContent=value || 'Not set'
        row.append(key,content)
        if(value && /^0x[0-9a-fA-F]{40}$/.test(value)){const link=document.createElement('a');link.href=`https://sepolia.etherscan.io/address/${value}`;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View on Etherscan ↗';link.className='record-link';row.append(link)}
        section.append(row)
      }
      result.append(section)
    }
    const evidenceHeading=document.createElement('h4');evidenceHeading.className='evidence-heading';evidenceHeading.textContent='Verification evidence';result.append(evidenceHeading)
    const verification = document.createElement('div'); verification.className = 'notice'; verification.textContent = 'Checking signed owned-account consent…'; result.append(verification)
    try {
      const accounts = await verifyAccounts(client,name)
      if (lookupId !== lookupSequence) return
      visualStatus('consent', accounts.length && accounts.every(item => item.verified) ? 'Verified' : 'Not verified')
      verification.textContent = accounts.length ? accounts.map(item => item.verified ? `Consent verified for ${item.account} until ${new Date(Number(item.expiresAt)*1000).toLocaleDateString()}. This is an operating account, not a payment address.` : `Consent not verified for ${item.account}: ${item.reason}`).join(' ') : 'No signed owned accounts published.'
    } catch (error) { visualStatus('consent', 'Unavailable'); verification.textContent = `Could not verify owned accounts: ${error.shortMessage || error.message}` }
    if (lookupId !== lookupSequence) return
    visualStatus('registry', 'Checking…'); visualStatus('status', 'Checking the registry association…')
    const registryStatus=document.createElement('div'); registryStatus.className='notice'; registryStatus.textContent='Checking registry association…'; result.append(registryStatus)
    try {
      const raw=await client.getEnsText({name,key:'com.onoma.registry'})
      if (lookupId !== lookupSequence) return
      if(!raw) { visualStatus('registry', 'Unavailable'); registryStatus.textContent='Registry association unavailable: no registry pointer published.' }
      else {
        const association=await verifyRegistry(client,name,JSON.parse(raw))
        if (lookupId !== lookupSequence) return
        visualStatus('registry', association.verified ? 'Verified' : 'Not verified')
        registryStatus.textContent=association.verified ? `Registry association verified: ${association.registry}, agent #${association.agentId}. The registry entry claims this ENS name and the name attests to the entry. This is not a safety or quality guarantee.` : `Registry association failed: registry name claim ${association.claim?'present':'missing'}, ENS attestation ${association.attested?'present':'missing'}.`
      }
    } catch(error) { visualStatus('registry', 'Unavailable'); registryStatus.textContent=`Registry association unavailable or invalid: ${error.shortMessage || error.message}` }
    visualStatus('preferences', 'Reading…'); visualStatus('status', 'Reading payment preferences…')
    const preferences=document.createElement('div'); preferences.className='notice'; preferences.textContent='Reading payment preferences…'; result.append(preferences)
    try {
      const entries=parsePreferences(await readData(client,name,'payment-preference'))
      if (lookupId !== lookupSequence) return
      visualStatus('preferences', entries.length ? 'Read' : 'Not published')
      preferences.textContent=entries.length ? `Draft ENSIP-31 payment preferences: ${entries.map(e=>e.token ? `token ${e.token} on chain ${e.chainId}` : `native asset on chain ${e.chainId}${e.chainId==='11155111'?' (Sepolia ETH)':''}`).join('; ')}. This list is not exclusive.` : 'No payment preferences published.'
    } catch(error) { visualStatus('preferences', 'Unavailable'); preferences.textContent=`Payment preferences unavailable or unsupported: ${error.shortMessage || error.message}` }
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
    const evidence = document.createElement('details')
    const summary = document.createElement('summary'); summary.textContent = 'Inspect resolved records'
    const raw = document.createElement('pre'); raw.textContent = JSON.stringify({name,resolver,paymentAddress:address,quoteSigner:signer,context,endpoint}, null, 2)
    const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = 'Copy records'
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(raw.textContent); copy.textContent = 'Copied' } catch { copy.textContent = 'Copy unavailable' } })
    evidence.append(summary, raw, copy); result.append(evidence)
    const note = document.createElement('p'); note.className = 'notice'; note.textContent = 'These are self-published ENS records, not verified claims. Verification, quote and payment are not yet available.'; result.append(note)
    visualStatus('status', 'Lookup complete. Inspect the evidence below.')
    note.textContent = 'ENS records and free quotes are self-published claims. Registry association does not verify service quality. Authenticated payment is unavailable; the free service needs no payment.'
  } catch (error) { if (lookupId === lookupSequence) { visualStatus('records', 'Unavailable'); visualStatus('status', 'Lookup failed. See details below.'); result.textContent = `Resolution failed: ${error.shortMessage || error.message}` } }
  finally { if (lookupId === lookupSequence) { button.disabled = false; visual.classList.remove('is-working') } }
})

setupApplication({ client })
}
