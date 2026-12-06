import './style.css'
import { createPublicClient, http } from 'viem'
import { normalize } from 'viem/ens'
import { sepolia } from 'viem/chains'

const client = createPublicClient({ chain: sepolia, transport: http() })
const app = document.querySelector('#app')
app.innerHTML = `<header><a class="brand" href="/">◈ <span>onoma</span></a><span class="network"><i></i> SEPOLIA TESTNET</span></header><main><div class="eyebrow">THE AGENT IDENTITY DESK <span>↗</span></div><div class="intro"><h1>Know who<br><em>you pay.</em></h1><p>Meet the agent behind the address. Discover its identity and payment details directly from ENS.</p></div><section class="desk"><div class="steps"><div class="active"><b>01</b> Resolve</div><div><b>02</b> Verify</div><div><b>03</b> Quote</div><div><b>04</b> Pay</div></div><div class="content"><div class="label">START WITH A NAME <span>01 / 04</span></div><h2>Who are you<br>working with?</h2><p>Enter an ENS name to look up its live records on Sepolia.</p><form><label for="name">Agent ENS name</label><div class="input"><input id="name" name="name" placeholder="agent.example.eth" autocomplete="off" required><button>Resolve name <span>↗</span></button></div></form><div id="result" aria-live="polite"></div></div></section><div class="footnote"><span>✳</span> A clearer first step for the agent economy. <span>BUILT WITH ENS</span></div></main><footer><span>ONOMA / KNOW WHO YOU PAY</span><span>SEPOLIA · EXPERIMENTAL</span></footer>`
const result = document.querySelector('#result')
document.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault()
  const input = document.querySelector('#name').value.trim()
  const button = document.querySelector('button')
  result.textContent = 'Resolving live records on Sepolia…'
  button.disabled = true
  try {
    const name = normalize(input)
    const [address, context, endpoint] = await Promise.all([
      client.getEnsAddress({ name }),
      client.getEnsText({ name, key: 'agent-context' }),
      client.getEnsText({ name, key: 'agent-endpoint[mcp]' }),
    ])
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
    const note = document.createElement('p'); note.className = 'notice'; note.textContent = 'These are self-published ENS records, not verified claims. Verification, quote and payment are not yet available.'; result.append(note)
  } catch (error) { result.textContent = `Resolution failed: ${error.shortMessage || error.message}` }
  finally { button.disabled = false }
})
