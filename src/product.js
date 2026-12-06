import { isAddress, namehash, zeroAddress } from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { quoteTypes, validatePayment } from './firewall.js'
import { REPORT_PRICE, REPORT_SERVICE, reportRequestHash } from './report.js'
const endpoint = 'https://onoma-fleet.vercel.app/api/mcp'
const analyst = 'analyst.onoma-fleet.eth'
const nav = [ ['explorer','Explorer'], ['playground','Playground'], ['fleet','Fleet'], ['developers','Developers'] ]

async function mcp(method, params = {}) {
  const response = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'}, body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}), signal:AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`MCP returned HTTP ${response.status}`)
  const data = await response.json()
  if (data.error) throw new Error(data.error.message)
  return data.result
}
function renderResult(output, value) { output.textContent = JSON.stringify(value, null, 2) }

export function setupApplication({client}) {
  const part = location.pathname.split('/')[2] || 'explorer'
  const selected = nav.some(([id]) => id === part) ? part : 'explorer'
  document.body.classList.add('product-app')
  const header=document.querySelector('.site-header')
  header.innerHTML=`<a class="brand" href="/"><img src="/onoma-ribbon.png" alt="">onoma<span>.</span></a><nav aria-label="Application navigation">${nav.map(([id,label])=>`<a href="/app/${id}" ${id===selected?'aria-current="page"':''}>${label}</a>`).join('')}</nav><span class="network">Sepolia testnet</span><a class="back-site" href="/">← Website</a>`
  const main=document.querySelector('main')
  document.querySelector('.hero').hidden=true
  const explorer=document.querySelector('#explorer'), fleet=document.querySelector('#fleet'), developers=document.querySelector('#developers')
  explorer.hidden=selected!=='explorer'; fleet.hidden=selected!=='fleet'; developers.hidden=true
  document.querySelector('footer').hidden=true
  if(selected==='fleet'){
    fleet.insertAdjacentHTML('beforeend',`<div class="fleet-evidence"><h3>Live analyst records</h3><p>Read the current resolver, recipient and quote signer directly from Sepolia.</p><button type="button" id="load-fleet">Read live records</button><pre id="fleet-result" aria-live="polite">Not loaded.</pre><p>The operator grant is key-scoped across names served by the shared resolver. The linked transaction records the grant; it is not a spending limit.</p></div>`)
    document.querySelector('#load-fleet').addEventListener('click',async()=>{const out=document.querySelector('#fleet-result');out.textContent='Reading Sepolia…';try{const [resolver,recipient,signer]=await Promise.all([client.getEnsResolver({name:analyst}),client.getEnsAddress({name:analyst}),client.getEnsText({name:analyst,key:'com.onoma.quote-signer'})]);renderResult(out,{name:analyst,resolver,recipient,quoteSigner:signer})}catch(error){out.textContent=`Unable to read records: ${error.shortMessage||error.message}`}})
  }
  if(selected==='playground'){
    main.insertAdjacentHTML('beforeend',`<section class="app-panel"><p class="section-index">Commerce playground</p><h1>Test a real service.</h1><p>Request a free Sepolia balance check from the published MCP service. Paid quotes, wallet approval and settlement are staged and disabled pending security and end-to-end testing.</p><div class="app-grid"><div><h2>Live agent walkthrough</h2><p>Resolve the analyst, inspect its association and consent, then request a free quote and balance. Each stage uses the live MCP service.</p><form id="balance-form"><label for="balance-address">Ethereum address</label><div class="input"><input id="balance-address" placeholder="0x…" required><button>Run live walkthrough</button></div></form><ol class="walkthrough" id="walkthrough"><li data-stage="identity">Resolve service identity <span>Waiting</span></li><li data-stage="registry">Check registry association <span>Waiting</span></li><li data-stage="consent">Check account consent <span>Waiting</span></li><li data-stage="quote">Request a free quote <span>Waiting</span></li><li data-stage="balance">Read Sepolia balance <span>Waiting</span></li></ol><div class="walkthrough-summary" id="walkthrough-summary" aria-live="polite"></div><details><summary>Inspect live responses</summary><pre id="balance-result" aria-live="polite">No request yet.</pre></details></div><aside><h2>Payment validation</h2><p>Intended checks include quote signature, recipient, amount, asset, network and expiry. A local security test rejects an unauthorized recipient before requesting a wallet transaction.</p><p class="app-warning">Paid execution unavailable. This screen does not submit a transaction or simulate a successful payment.</p><button type="button" id="test-recipient">Test unauthorized recipient</button><pre id="recipient-result" aria-live="polite">Simulation uses temporary test identities; no network or wallet request.</pre></aside></div></section>`)
    document.querySelector('#test-recipient').addEventListener('click',async()=>{
      const out=document.querySelector('#recipient-result');out.textContent='Running local validation…'
      try {
        const signer=privateKeyToAccount(generatePrivateKey()),payer=privateKeyToAccount(generatePrivateKey()).address,recipient=privateKeyToAccount(generatePrivateKey()).address,attacker=privateKeyToAccount(generatePrivateKey()).address
        const now=BigInt(Math.floor(Date.now()/1000)),requestHash=reportRequestHash(recipient)
        const quote={id:`0x${'1'.repeat(64)}`,service:REPORT_SERVICE,provider:namehash(analyst),requestHash,payer,recipient:attacker,asset:zeroAddress,chainId:11155111n,amount:REPORT_PRICE,issuedAt:now,expiresAt:now+120n}
        const signature=await signer.signTypedData({domain:{name:'Onoma Quote',version:'1',chainId:11155111},types:quoteTypes,primaryType:'Quote',message:quote})
        const policy={signer:signer.address,chainId:11155111,asset:'native-eth',payer,resolvedRecipient:recipient,budget:REPORT_PRICE,provider:quote.provider,service:REPORT_SERVICE,requestHash,accountConsentVerified:true,registryVerified:true,requireRegistry:true,freshResolution:true}
        const proposed={payer,recipient:attacker,amount:REPORT_PRICE,chainId:11155111,asset:'native-eth'}
        const result=await validatePayment({quote,signature,policy,proposed,now})
        renderResult(out,{simulation:true,expectedRecipient:recipient,quotedRecipient:attacker,allowed:result.allowed,reasons:result.failures,note:'Synthetic policy and identities; no live ENS checks, wallet request or payment.'})
      } catch(error) {out.textContent=`Simulation failed: ${error.message}`}
    })
    document.querySelector('#balance-form').addEventListener('submit',async e=>{
      e.preventDefault()
      const form=e.currentTarget,out=document.querySelector('#balance-result'),summary=document.querySelector('#walkthrough-summary'),button=form.querySelector('button'),address=document.querySelector('#balance-address').value.trim()
      summary.replaceChildren()
      const stages=[...document.querySelectorAll('#walkthrough li')],evidence={}
      const update=(key,state)=>{const row=stages.find(item=>item.dataset.stage===key);row.dataset.state=state;row.querySelector('span').textContent=state}
      stages.forEach(row=>update(row.dataset.stage,'Waiting'))
      if(!isAddress(address)){out.textContent='Enter a valid Ethereum address.';out.parentElement.open=true;return}
      button.disabled=true;out.textContent='Running live checks…'
      let current='identity'
      const call=async(name,args)=>{const result=await mcp('tools/call',{name,arguments:args});if(result.isError)throw new Error(result.content?.[0]?.text||'Service returned an error');if(!result.structuredContent)throw new Error('Service returned an unsupported response');return result.structuredContent}
      try {
        update(current,'Checking');evidence.identity=await call('resolve_identity',{name:analyst})
        if(evidence.identity.name!==analyst||evidence.identity.endpoint!==endpoint)throw new Error('Published service endpoint does not match the service being called.')
        update(current,'Read');current='registry';update(current,'Checking');evidence.registry=await call('verify_registry_association',{name:analyst})
        if(!evidence.registry.verified)throw new Error('Registry association could not be verified.')
        update(current,'Verified');current='consent';update(current,'Checking');evidence.consent=await call('verify_account_consent',{name:analyst})
        if(!evidence.consent.accounts?.length||!evidence.consent.accounts.every(account=>account.verified))throw new Error('Operating-account consent could not be verified.')
        update(current,'Verified');current='quote';update(current,'Checking');evidence.quote=await call('quote_balance_check',{address})
        if(evidence.quote.price!=='0'||evidence.quote.address.toLowerCase()!==address.toLowerCase())throw new Error('The returned free quote does not match the request.')
        update(current,'Received');current='balance';update(current,'Checking');evidence.balance=await call('check_balance',{address})
        if(evidence.balance.address.toLowerCase()!==address.toLowerCase())throw new Error('The returned balance does not match the request.')
        update(current,'Received')
        const label=document.createElement('span');label.textContent='Live Sepolia balance'
        const value=document.createElement('strong');value.textContent=`${evidence.balance.balanceEth} ETH`
        const block=document.createElement('a');block.href=`https://sepolia.etherscan.io/block/${encodeURIComponent(evidence.balance.blockNumber)}`;block.target='_blank';block.rel='noopener noreferrer';block.textContent=`Block ${evidence.balance.blockNumber} ↗`
        summary.append(label,value,block)
        renderResult(out,{...evidence,note:'Free service; quote is unauthenticated and no payment was requested. Registry association and consent do not establish service safety or payout authorization.'});out.parentElement.open=true
      } catch(error){update(current,'Failed');renderResult(out,{...evidence,error:error.message,note:'The walkthrough stopped. No payment was requested.'});out.parentElement.open=true}
      finally {button.disabled=false}
    })
  }
  if(selected==='developers'){
    main.insertAdjacentHTML('beforeend',`<section class="app-panel"><p class="section-index">Developer console</p><h1>Call the live MCP service.</h1><p>Discover available tools and inspect their actual responses. No AI provider key is required.</p><p><a href="https://github.com/HDN06/Onoma">Integration documentation and source ↗</a></p><div class="console-grid"><div><label for="tool-select">MCP tool</label><select id="tool-select"><option value="">Discover tools first</option></select><p id="tool-description">Choose a tool to inspect its input schema.</p><label for="tool-args">Arguments as JSON</label><textarea id="tool-args" rows="8" spellcheck="false">{}</textarea><div class="console-actions"><button type="button" id="load-tools">Discover tools</button><button type="button" id="call-tool">Run tool</button></div></div><div><div class="result-header"><h2>Response</h2><button type="button" id="copy-result">Copy response</button></div><pre id="tool-result" aria-live="polite">No request yet.</pre></div></div><p class="app-warning">MCP calls are deterministic service calls. This console does not demonstrate a genuine AI client.</p></section>`)
    const select=document.querySelector('#tool-select'),out=document.querySelector('#tool-result'),args=document.querySelector('#tool-args');let tools=[]
    document.querySelector('#load-tools').addEventListener('click',async()=>{out.textContent='Discovering tools…';try{const result=await mcp('tools/list');tools=result.tools||[];select.replaceChildren();for(const tool of tools){const option=document.createElement('option');option.value=tool.name;option.textContent=tool.name;select.append(option)}select.dispatchEvent(new Event('change'));renderResult(out,result)}catch(error){out.textContent=`Discovery failed: ${error.message}`}})
    select.addEventListener('change',()=>{const tool=tools.find(item=>item.name===select.value);document.querySelector('#tool-description').textContent=tool?`${tool.description}\nInput schema: ${JSON.stringify(tool.inputSchema)}`:'Choose a tool.';args.value=JSON.stringify(Object.fromEntries(Object.keys(tool?.inputSchema?.properties||{}).map(key=>[key,''])),null,2)})
    document.querySelector('#call-tool').addEventListener('click',async()=>{try{if(!select.value)throw new Error('Discover and select a tool first.');const input=JSON.parse(args.value);out.textContent='Calling MCP tool…';renderResult(out,await mcp('tools/call',{name:select.value,arguments:input}))}catch(error){out.textContent=`Request failed: ${error.message}`}})
    document.querySelector('#copy-result').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(out.textContent);e.target.textContent='Copied'}catch{e.target.textContent='Copy unavailable'}})
  }
}
