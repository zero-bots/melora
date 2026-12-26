import{dress}from"./guide/guide.js";var p=i=>String(i).replace(/[&<>"']/g,a=>`&#${a.charCodeAt(0)};`),T=i=>i.toLowerCase().replace(/<[^>]+>|[^a-z0-9 ]/g,"").trim().replace(/ +/g,"-"),m=(i,a)=>p(i).replace(/`([^`]+)`/g,(n,e)=>`<code>${e}</code>`).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/\{\{(\w+)\}\}/g,(n,e)=>a[e]??'<span class="d-wait">loading</span>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(n,e,t)=>{let l=t.match(/^(\w[\w-]*)\.md$/);return l?`<a href="#/docs/${l[1]}">${e}</a>`:/^(https:\/\/|#\/)/.test(t)?`<a href="${t}"${t[0]==="h"?' target="_blank" rel="noopener"':""}>${e}</a>`:e}),S=/((?<!:)\/\/.*|(?<!&)#[^\n&]*$)|\b(function|external|public|view|returns|struct|event|error|const|await|import|from|export|node|cd|npm|forge|curl|emit|mapping|constant|immutable|memory|calldata|require|revert|if|return)\b/gm,x=i=>p(i).replace(/&#39;/g,"'").replace(/&#34;/g,'"').replace(S,(a,n)=>n?`<i>${a}</i>`:`<b>${a}</b>`);function C(i){let a=i.trim().split(`
`).map(n=>n.split("|").map(e=>e.trim()));return`<div class="d-flow" data-flow="0"><ol>${a.map(([n],e)=>`<li><button type="button" data-node="${e}"${e?"":' aria-current="step"'}><span>${e+1}</span>${p(n)}</button></li>`).join("")}</ol><p aria-live="polite">${p(a[0][1])}</p><template>${p(JSON.stringify(a.map(n=>n[1])))}</template></div>`}function M(i,a={}){let n=[],e=i.replace(/\r/g,"").split(`
`),t=0;for(;t<e.length;){let l=e[t];if(!l.trim()){t++;continue}if(l.startsWith("```")){let r=l.slice(3).trim(),d=[];for(;++t<e.length&&!e[t].startsWith("```");)d.push(e[t]);t++;let o=d.join(`
`);n.push(r==="flow"?C(o):r==="live"?`<div class="d-live"><div><code>GET ${p(o.trim())}</code><button type="button" data-run="${p(o.trim())}">Run it</button></div><pre hidden tabindex="0"></pre></div>`:`<div class="d-code" data-lang="${p(r)}"><button type="button" data-copy aria-label="Copy this code">Copy</button><pre tabindex="0"><code>${x(o)}</code></pre></div>`);continue}let c=l.match(/^(#{1,3}) (.*)/);if(c){n.push(`<h${c[1].length} id="d-${T(c[2])}">${m(c[2],a)}</h${c[1].length}>`),t++;continue}if(l.startsWith("|")){let r=[];for(;e[t]?.startsWith("|");)r.push(e[t++].slice(1,-1).split("|").map(u=>m(u.trim(),a)));let[d,,...o]=r;n.push(`<div class="d-table" tabindex="0"><table><thead><tr>${d.map(u=>`<th>${u}</th>`).join("")}</tr></thead><tbody>${o.map(u=>`<tr>${u.map((f,w)=>`<td data-h="${d[w].replace(/<[^>]+>/g,"")}">${f}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);continue}if(l.startsWith("> ")){let r=[];for(;e[t]?.startsWith(">");)r.push(e[t++].replace(/^> ?/,""));n.push(`<blockquote>${m(r.join(" "),a)}</blockquote>`);continue}let s=/^(-|\d+\.) /;if(s.test(l)){let r=/^\d/.test(l),d=[];for(;e[t]&&(s.test(e[t])||/^ {2,}\S/.test(e[t]));)s.test(e[t])?d.push(e[t].replace(s,"")):d[d.length-1]+=" "+e[t].trim(),t++;n.push(`<${r?"ol":"ul"}>${d.map(o=>`<li>${m(o,a)}</li>`).join("")}</${r?"ol":"ul"}>`);continue}let h=[];for(;e[t]?.trim()&&!/^(#|\||>|```|- |\d+\. )/.test(e[t]);)h.push(e[t++]);h.length?n.push(`<p>${m(h.join(" "),a)}</p>`):t++}return n.join(`
`)}function y(i,a,n){let e=i.flatMap(([,o])=>o),t=Math.max(0,e.findIndex(([o])=>o===a)),[l,c,s]=e[t],h=M(s,n),r=[...h.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)],d=(o,u)=>o?`<a class="${u}" href="#/docs/${o[0]}"><span>${u==="d-next"?"Next":"Back"}</span>${o[1]}</a>`:"<i></i>";return`<div class="docs"><aside class="d-side"><label class="d-find"><span class="d-hide">Search the docs</span><input type="search" id="dfind" placeholder="Search" autocomplete="off"></label><div id="dhits" hidden></div><details class="d-menu"><summary>${c}</summary></details><nav aria-label="Docs">${i.map(([o,u])=>`<h3>${o}</h3><ul>${u.map(([f,w])=>`<li><a href="#/docs/${f}"${f===l?' aria-current="page"':""}>${w}</a></li>`).join("")}</ul>`).join("")}</nav></aside><article class="d-text">${h}<div class="d-steps">${d(e[t-1],"d-back")}${d(e[t+1],"d-next")}</div></article><aside class="d-toc" aria-label="On this page">${r.length>1?`<h3>On this page</h3><ul>${r.map(([,o,u])=>`<li><button type="button" data-jump="${o}">${u}</button></li>`).join("")}</ul>`:""}</aside></div>`}var E=i=>i.replace(/```[\s\S]*?```/g," ").replace(/[#|*`>]|\]\([^)]*\)|\[|\{\{\w+\}\}/g," ").replace(/\s+/g," ");function b(i){let a=0;document.addEventListener("click",async e=>{let t=r=>e.target.closest?.(r),l=t("[data-node]"),c=t("[data-copy]"),s=t("[data-run]"),h=t("[data-jump]");if(l&&(a=Date.now()+15e3,n(l.closest(".d-flow"),+l.dataset.node)),c){try{await navigator.clipboard.writeText(c.nextElementSibling.textContent),c.textContent="Copied"}catch{c.textContent="Not allowed"}setTimeout(()=>{c.textContent="Copy"},1600)}if(h&&document.getElementById(h.dataset.jump)?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"}),s){let r=s.closest(".d-live").querySelector("pre");s.disabled=!0,s.textContent="Asking";let d=performance.now();try{let o=await fetch(s.dataset.run),u=JSON.stringify(await o.json(),null,2);r.textContent=`${o.status}, ${Math.round(performance.now()-d)} ms
${u.length>3e3?u.slice(0,3e3)+`
\u2026 and more`:u}`}catch{r.textContent="No answer. Try again in a moment."}r.hidden=!1,s.disabled=!1,s.textContent="Run again"}}),document.addEventListener("input",e=>{if(e.target.id!=="dfind")return;let t=e.target.value.trim().toLowerCase(),l=document.getElementById("dhits");if(l.hidden=t.length<2,l.hidden)return;let c=i.flatMap(([,s])=>s).map(([s,h,r])=>{let d=E(r),o=d.toLowerCase().indexOf(t);return h.toLowerCase().includes(t)||o>=0?[s,h,o<0?d.slice(0,80):d.slice(Math.max(0,o-30),o+60)]:null}).filter(Boolean).slice(0,7);l.innerHTML=c.length?c.map(([s,h,r])=>`<a href="#/docs/${s}"><b>${p(h)}</b><span>${p(r)}</span></a>`).join(""):"<p>Nothing found. Try another word.</p>"});function n(e,t){[...e.querySelectorAll("[data-node]")].forEach((c,s)=>{c.toggleAttribute("aria-current",s===t),c.classList.toggle("was",s<t)}),e.dataset.flow=t,e.querySelector("p").textContent=JSON.parse(e.querySelector("template").innerHTML.replace(/&#(\d+);|&(amp|lt|gt|quot);/g,(c,s,h)=>s?String.fromCharCode(s):{amp:"&",lt:"<",gt:">",quot:'"'}[h]))[t]}matchMedia("(prefers-reduced-motion:reduce)").matches||setInterval(()=>{if(!(document.hidden||Date.now()<a))for(let e of document.querySelectorAll(".d-flow")){let t=e.getBoundingClientRect();t.top<innerHeight&&t.bottom>0&&n(e,(+e.dataset.flow+1)%e.querySelectorAll("[data-node]").length)}},3200)}var g=[["Start",[["overview","What Melora does",`# What Melora does

Melora helps you see any token on Elysium clearly, before you buy it. Fair token launches come here next.

\`\`\`flow
Find | The live desk shows what people trade on Elysium right now, with prices and logos.
Check | Paste a token address. You get up to ten plain checks, and what we cannot see is marked as not known.
Compare | Two addresses can look alike. Their flowers do not, so a fake one is easy to spot.
Share | Turn a check or a flower into a picture for X. It is made on your own device.
\`\`\`

## Who it is for

People who buy new tokens on Elysium. Many of those tokens are only hours old, with little money in the pool. A price alone does not show that.

## What works today

| Tool | What it does |
| --- | --- |
| Live market | Trending, new and most traded pools on Elysium |
| Token check | Liquidity, age, holders, copies with the same symbol |
| Bloom | A flower drawn from any address |
| Address compare | Shows whether two addresses are the same |
| Card maker | Pictures of a bloom or a check, in four colours and three shapes |

You never connect a wallet, sign or pay. You only paste public addresses.

## What comes next

Melora enters the Elysium Precompiles Hackathon. The official build starts on 21 January 2027. A [practice launch](https://melora.markets/launch.html) with test money is open now. See [Dates](dates.md).
`],["start","Start in three minutes",`# Start in three minutes

You need a browser. No wallet, no account, no money.

## 1. Check a token

1. Open the [token tools](https://melora.markets/tools.html).
2. Pick a token from the list, or paste its address.
3. Move **You want to sell** to the amount you have in mind.

film: check | A token page with live data. The first number is what the screen says, the second is what a sale would bring.

Read the yellow signs first. Press **In plain words** under a sign if it is not clear.

## 2. Practise a sale

1. Open the [practice launch](https://melora.markets/launch.html).
2. Press **Try it in 60 seconds**.
3. Join, change your mind, wait for the close and collect.

film: launch | A whole practice sale. The money is not real, the rules are those of the contracts.

## 3. Go further

| You want to | Read |
| --- | --- |
| Understand a number | [Exit price](exit.md) and [The token check](check.md) |
| Launch a token | [How a launch works](launch.md) |
| Read Hyperliquid in a contract | [Read Hyperliquid](read.md) |
| Put a check on your own site | [API and alarms](api.md) |
| Look up a word | [Words](words.md) |
`],["dates","Dates and plan",`# Dates and plan

Melora is an entry for the [Elysium Precompiles Hackathon](https://taikai.network/en/kinetiq/hackathons/ElysiumPrecompilesHackathon).

| Date | What happens |
| --- | --- |
| Now | Live market, token check, blooms, cards |
| 26 December 2026 | Token tools, practice launch and a first version of the contracts |
| 21 January 2027 | The official build starts |
| 5 February 2027 | Melora is submitted |
| 15 February 2027 | Results |

## What existed before the build

Everything dated before 21 January 2027 in the [public history](https://github.com/zero-bots/melora/commits/main): the site, the token tools, the practice launch and the first version of the contracts. Work from the build is listed separately when we submit.

## Follow along

News comes on [X](https://x.com/MeloraMarkets) and [Telegram](https://t.me/MeloraMarkets).
`]]],["Tools",[["check","The token check",`# How the token check works

The check reads public market data and turns it into short sentences. Each one is good, a warning, or not known.

## The checks

| Check | Good when | Why it matters |
| --- | --- | --- |
| Liquidity | At least $25,000 in pools | With less, a small sale can move the price a lot |
| Liquidity against total value | At least 5% | Below that, most holders could not sell at the price shown |
| Selling $1,000 | Moves the price 5% or less | An estimate from the largest pool |
| Age | Traded for a week or more | New tokens are where early wallets sell to late buyers |
| Top 10 wallets | Hold 40% or less | A few wallets could sell at once. Can include pools and lockers |
| Buyers in 24 hours | 50 wallets or more | Wallets are not people. One person can use many |
| Same symbol | No other token uses it | Copies are a common trick |
| Selling | Not flagged as a honeypot | Buyers may not be able to sell |
| Links | Has a public site or X account | We do not check who runs it |

## The price move

For a pool with equal halves the estimate is:

\`\`\`js
// half of the pool is the money side
const moved = 1 - (half / (half + sale)) ** 2;
\`\`\`

Real pools can behave differently, so read it as a rough size and not a promise.

## A special case: young launch pools

Some early pools count their own unsold tokens as liquidity. When liquidity is more than 60% of the total value, the check says so, because little real money may be inside.

## What it cannot see

It cannot see who runs a project or what they plan. A token with no warnings can still lose all its value. The check shows signals and is not advice.
`],["bloom","The flowers",`# How an address becomes a flower

Every shape comes from the address itself. The same address always grows the same flower, on any device.

\`\`\`flow
Address | The text of the address, in small letters.
Number | A short hash turns it into one number, the seed.
Shape | The seed decides petals, rings, twist and opening.
Colour | Some petals catch the blue light of the Melora mark.
Flower | It is drawn on a canvas in your browser. Nothing is sent anywhere.
\`\`\`

## What changes from one address to the next

| Part | Range |
| --- | --- |
| Petals in a ring | 7 to 15 |
| Rings | 1 to 3 |
| Twist | Left or right, soft or strong |
| Petal length | Even or in a rhythm |

## Compare two addresses

Scammers send an address that starts and ends like one you know. Change one letter in the middle and the flower looks different. The compare tool also compares the full text, and that result is the one to trust.

> The flower is a help for your eyes and not a security proof. In rare cases two addresses can look similar.

## Use it in code

\`\`\`js
import { bloom, paint, THEMES } from './js/bloom.mjs';

const flower = bloom('0x1111111111111111111111111111111111111111');
paint(canvas.getContext('2d'), flower, 200, 200, 180, THEMES.night);
\`\`\`
`],["exit","Exit price",`# Exit price

A price on a chart is the price of the next tiny trade. Your sale is bigger than that, so you get less.

## The formula

Most pools hold two sides: dollars on one, tokens on the other. The two amounts multiplied always stay the same. When you add tokens, dollars must leave, and each token gets fewer dollars than the one before.

With \`h\` as the dollars on one side and \`s\` as the value of your sale at the shown price:

| You want | Formula |
| --- | --- |
| What you receive | \`h × s ÷ (h + s)\` |
| Share left in the pool | \`s ÷ (h + s)\` |
| How far the price falls | \`1 − (h ÷ (h + s))²\` |

## An example

A pool shows $25,000 of liquidity, so each side holds $12,500. You sell tokens worth $1,200.

- You receive 12,500 × 1,200 ÷ 13,700 = **$1,095**
- You leave **$105** in the pool, or 8.8%
- The price falls by 16.8%

## The code

\`\`\`js
export function sell(sale, pool) {
  const half = pool / 2;
  if (!(half > 0)) return { get: 0, lost: 1, move: 1 };
  return {
    get: (half * sale) / (half + sale),
    lost: sale / (half + sale),
    move: 1 - (half / (half + sale)) ** 2,
  };
}
\`\`\`

\`\`\`python
def sell(sale, pool):
    half = pool / 2
    if half <= 0:
        return {"get": 0, "lost": 1, "move": 1}
    return {
        "get": half * sale / (half + sale),
        "lost": sale / (half + sale),
        "move": 1 - (half / (half + sale)) ** 2,
    }

print(sell(1200, 25000))
\`\`\`

## Where it is wrong

- Fees are left out. A 1% pool takes about 1% more.
- Pools with concentrated liquidity can be better near the price and much worse away from it.
- Other people trade at the same time.
`],["sandwich","Sandwich model",`# Sandwich model

A sandwich is three trades in a row: a bot buys, you buy, the bot sells. You pay the difference.

## Why it works

Your order says the worst price you accept. That is the slippage setting. The bot buys just enough to push you to that limit, so your order still goes through. Then it sells into the price you raised.

| Step | Pool before | What happens |
| --- | --- | --- |
| Before | $25,000 and 25,000 tokens | $1,000 would buy 962 tokens |
| Bot buys | Same | It spends $445. The price rises 3.6% |
| You buy | Fewer tokens left | You get 929 tokens |
| Bot sells | Price is up 11.9% | It ends $35 ahead |

This is the model at a 3.4% slippage setting. It has no fees, so a real bot earns a little less.

## How common it was

[Chainstack](https://chainstacklabs.github.io/elysium-sandwich-report/) counted 24,218 sandwiches on Elysium from 3 to 12 November 2026. They cost 6,968 wallets about $295,000, with a median loss of 3.4%. After the public launch it found 391, worth about $3,800.

## What you can do

- Set slippage low. Your setting is the most a bot can take this way.
- Split a large order when the pool is small.
- Check the pool size first. Small pools are cheaper to push.

## The code

The search finds the largest first trade that still lets your order pass.

\`\`\`js
export function sandwich({ half, spend, slippage }) {
  const start = { dollars: half, tokens: half };
  const fair = swap(start, spend).out;
  const floor = fair * (1 - slippage);

  let lo = 0, hi = half * 5;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const you = swap(swap(start, mid).pool, spend).out;
    if (you >= floor) lo = mid; else hi = mid;
  }

  const bot = swap(start, lo);
  const you = swap(bot.pool, spend);
  const exit = swapBack(you.pool, bot.out);
  return { fair, got: you.out, botProfit: exit.out - lo };
}
\`\`\`
`],["tools","Token tools",`# Token tools

Open [the tools](https://melora.markets/tools.html) and paste a token address. No wallet, no account.

## On a token page

| Part | What it tells you |
| --- | --- |
| What you get when you sell | The money a sale of $100, $1,000 or $10,000 would bring |
| Signs | The same checks as on the home page, each with a sentence in plain words |
| Its life so far | Price and trading, by the hour or the day |
| Who holds it | Shares of the top 10, the next 10, the next 20 and everyone else |
| Signs of sandwich attacks | One wallet that buys and sells around somebody else in one block |
| Alarm | A message when liquidity falls, while Melora is open on your device |

## The letter

A to E counts the signs that are known. With fewer than four known signs there is no letter. It cannot see who runs a project.

| Good signs | Letter |
| --- | --- |
| 90% or more | A |
| 75% | B |
| 55% | C |
| 35% | D |
| Less | E |

## Your garden

Tokens you follow, as flowers that wilt when liquidity falls. Your list and your trades stay on your device. You can save a copy in Settings.

## Three lights

The [Lights page](https://melora.markets/tools.html#/lights) reads HYPE prices from Hyperliquid and applies the rule from our sale contract. Press **Try a bad market** to see it stop.
`]]],["Launches",[["launch","How a launch works",`# How a launch works

You can [practise it](https://melora.markets/launch.html) with test money. The practice follows the rules of the contracts and does not touch a network.

\`\`\`flow
Join | Put money in at any time before the close. Early or late makes no difference.
Change your mind | Take it back with one button until the close.
One price | The contract sets one price, only while Hyperliquid data is fresh.
Collect | You get tokens and the unused part of your money.
Give back | Within seven days you can return all your tokens for 60% of what you paid.
\`\`\`

## The price

\`\`\`
raised      = the smaller of: money in, most the sale takes
price       = raised / tokens for sale
your tokens = your money / money in × tokens for sale
your refund = your money − your tokens × price
\`\`\`

**Example.** 1,000,000 tokens, at most $50,000. $100,000 comes in, and $6,000 of it is yours. The price is $0.05. You get 60,000 tokens for $3,000, and $3,000 comes back.

## When the market data is bad

| Light | When | What happens |
| --- | --- | --- |
| Go | Data at most 2 seconds old, two HYPE prices within 0.5% | The price is set |
| Slow | The prices are 0.5% to 2% apart | The sale waits ten minutes |
| Stop | Old data, a failed read, or 2% apart or more | No price. The close moves by ten minutes, six times at most |

If a sale cannot settle for three days, everyone gets everything back.

## Where the money goes

| Share | Where |
| --- | --- |
| 60% | Kept seven days for returns, then paid to the team in steps |
| 20% | The first market. It can never be taken out |
| 19% | Paid to the team in steps |
| 1% | Melora, only when a sale works |

Buyers who paid more than half can stop the steps. The rest then goes back to all buyers.

## Pay later

In a second kind of sale your money stays on Hyperliquid. You pledge an amount, and after the close the contract reads your balance. A pledge counts as far as there is money behind it, so fifty wallets get what one wallet gets.

This one has an open problem: money moved between two wallets during the check can count twice. See [Contracts](contracts.md).
`],["contracts","Contracts",`# Contracts

The code is on [GitHub](https://github.com/zero-bots/melora/tree/main/contracts). It passes 48 tests on a local chain. It is **not deployed and not audited**.

## Run the tests

\`\`\`sh
git clone https://github.com/zero-bots/melora
cd melora/contracts
npm install
npm test
npm run local
\`\`\`

\`npm run local\` runs one whole sale. The contract first refuses to set a price from data that is 5 seconds old, then sets it from fresh data.

## The rule that needs Hyperliquid

\`\`\`solidity
function light() public view returns (Light) {
  if (!EL1.live(guard.maxAgeMs)) return Light.Stop;
  (bool ok, uint256 gap) = gapBps();
  if (!ok || gap >= guard.stopBps) return Light.Stop;
  return gap >= guard.slowBps ? Light.Slow : Light.Go;
}
\`\`\`

Without the read there is no price. A read that fails counts as Stop, never as Go.

## Who can do what

| Who | Can | Cannot |
| --- | --- | --- |
| Buyer | Join, leave, collect, return, object | Get a better price than another buyer |
| Team | Stop a sale before the price is set, which refunds everyone. Loosen the wallet limit at once, tighten it after two days | Take the liquidity, take money early, block a sale of tokens |
| Anyone | Set the price after the close, press collect for a buyer, release a due step | Send that money anywhere else |
| Melora | Receive 1% | Pause, change or empty a sale |

## Known limits

- In the pay later sale, a balance moved between wallets during the check can count twice.
- The tests use stand-ins for Hyperliquid reads. A testnet run comes next.
- The Elysium sequencer vouches for the data, so the contracts trust it.

The full list is in [LIMITS.md](https://github.com/zero-bots/melora/blob/main/contracts/LIMITS.md).
`],["reference","Contract reference",`# Contract reference

Every function a buyer, a team or a program needs, from the source on [GitHub](https://github.com/zero-bots/melora/tree/main/contracts/src). Nothing here is deployed yet, so there are no addresses.

## FairSale: write

| Function | Who | When | What it does |
| --- | --- | --- | --- |
| \`join(uint256 amount)\` | Anyone | Open | Puts money in. Approve the money token first |
| \`leave(uint256 amount)\` | Buyer | Open | Takes money out again |
| \`settle()\` | Anyone | Closed | Sets the one price, or cancels when the minimum is missed |
| \`extend()\` | Anyone | Closed, light on Stop | Moves the close by 10 minutes, 6 times at most |
| \`giveUp()\` | Anyone | 3 days after the close | Cancels, so everybody gets everything back |
| \`stop()\` | Creator | Before the price is set | Cancels the sale |
| \`claim(address who)\` | Anyone | After settling or cancelling | Sends tokens and unused money to \`who\` |
| \`returnTokens()\` | Buyer | Within 7 days after settling | Takes all bought tokens, pays 60% of what they cost |
| \`sendReserve()\` | Anyone | After those 7 days | Moves the rest of the reserve to the milestones |

## FairSale: read

| Function | Returns |
| --- | --- |
| \`phase()\` | \`0\` Waiting, \`1\` Open, \`2\` Closed, \`3\` Settled, \`4\` Cancelled |
| \`light()\` | \`0\` Go, \`1\` Slow, \`2\` Stop |
| \`gapBps()\` | \`bool ok, uint256 gap\`. A gap of 50 is 0.5% |
| \`resultOf(address)\` | \`uint256 tokens, uint256 refund\` |
| \`paidOf(address)\` | What the buyer paid, without the refund |
| \`total()\`, \`raised()\`, \`buyers()\` | Money put in, money kept, number of wallets |

## Milestones

| Function | Who | What it does |
| --- | --- | --- |
| \`release()\` | Anyone | Pays the team the step that is due |
| \`object()\` | Buyer | Speaks against the next step. More than half of the money stops all steps |
| \`takeBack()\` | Buyer | After a stop, pays out your part of what is left |

## Events

\`\`\`solidity
event Joined(address indexed who, uint256 amount, uint256 total);
event Left(address indexed who, uint256 amount, uint256 total);
event Decision(Light light, uint256 gapBps, uint256 blockNumber, string what);
event Settled(uint256 total, uint256 raised, uint256 supply);
event Cancelled(string why);
event Claimed(address indexed who, uint256 tokens, uint256 refund);
event Returned(address indexed who, uint256 tokens, uint256 money);
\`\`\`

\`Decision\` records which light the contract saw when it set or refused the time of a price.

## Errors

| Error | Meaning |
| --- | --- |
| \`WrongPhase(uint8)\` | The sale is in another phase. The number is the phase it is in |
| \`DataNotReady()\` | Hyperliquid data is old or far apart, or it is too early to give up |
| \`DataIsFine()\` | \`extend()\` works only when the light is on Stop |
| \`TooLate()\` | No more extensions, or the return window is over |
| \`AlreadyDone()\` | Already collected or returned, or this wallet is not in the sale |
| \`Zero()\` | The amount is zero |

## Join from code

\`\`\`ts
import { parseAbi } from 'viem';

const abi = parseAbi([
  'function join(uint256 amount)',
  'function phase() view returns (uint8)',
  'function resultOf(address) view returns (uint256 tokens, uint256 refund)',
]);
const erc20 = parseAbi(['function approve(address, uint256) returns (bool)']);

if (await publicClient.readContract({ address: sale, abi, functionName: 'phase' }) !== 1)
  throw new Error('The sale is not open');

const ok = await walletClient.writeContract({
  address: money, abi: erc20, functionName: 'approve', args: [sale, amount],
});
await publicClient.waitForTransactionReceipt({ hash: ok });
await walletClient.writeContract({ address: sale, abi, functionName: 'join', args: [amount] });
\`\`\`

\`settle()\` and \`extend()\` read Hyperliquid. A signed transaction must list those reads first, as shown in [Read Hyperliquid](read.md).
`]]],["Build on Elysium",[["api","API and alarms",`# API, assistants and alarms

These programs are in the [server folder](https://github.com/zero-bots/melora/tree/main/server). They need Node 24 and no packages. You run them yourself, there is no public address yet.

## Token check as JSON

\`\`\`sh
PORT=3010 node server/api.mjs
curl http://127.0.0.1:3010/v1/tokens/trending
\`\`\`

| Request | Returns |
| --- | --- |
| \`GET /v1/check/<address>\` | Signs, liquidity, and what a sale would bring |
| \`GET /v1/tokens/trending\` | Also \`new\` and \`top\` |
| \`GET /health\` | \`{"ok":true}\` |

## For AI assistants

\`\`\`sh
node server/mcp.mjs
\`\`\`

It offers two tools over MCP: \`check_token\` and \`list_tokens\`.

## Alarms

\`\`\`sh
WATCH=0x...:25000 WEBHOOK_URL=https://... WEBHOOK_SECRET=... node server/watch.mjs
\`\`\`

Each message is signed. Compare \`x-melora-signature\` with your own HMAC-SHA256 of the body.

## On your own site

Token check in a frame:

\`\`\`html
<iframe src="https://melora.markets/embed.html?token=0x..."
  title="Token check" width="360" height="190"></iframe>
\`\`\`

A flower from any address:

\`\`\`ts
import { flowerView } from 'https://melora.markets/app/bloom.js';

document.body.append(flowerView('0x5ebd8efb0ff0387702365ec0baccda20621f54eb', { px: 200 }));
\`\`\`
`],["read","Read Hyperliquid",`# Read Hyperliquid from a contract

Elysium lets a contract read Hyperliquid through fixed addresses. This guide goes from one read to a safe one.

These are examples to learn from. They are not a deployed Melora contract, and they have not been audited.

## Networks

| | Test network | Main network |
| --- | --- | --- |
| Chain ID | 99801 | 99901 |
| Data | Hyperliquid testnet | Hyperliquid |
| Public RPC | \`https://testnet-rpc.elysium.kinetiq.xyz\` | See the [Elysium docs](https://elysium.kinetiq.xyz/docs/connecting-to-elysium) |

## One read

Address \`0x806\` gives the mark price of a perp. Send the index as one 32-byte word. There is no function selector.

\`\`\`sh
curl -s https://testnet-rpc.elysium.kinetiq.xyz \\
  -H 'content-type: application/json' \\
  -d '{"jsonrpc":"2.0","id":1,"method":"eth_call","params":[{
    "to":"0x0000000000000000000000000000000000000806",
    "data":"0x0000000000000000000000000000000000000000000000000000000000000000"
  },"latest"]}'
\`\`\`

\`\`\`ts
import { createPublicClient, http, encodeAbiParameters,
  decodeAbiParameters } from 'viem';

const client = createPublicClient({
  transport: http('https://testnet-rpc.elysium.kinetiq.xyz'),
});

const { data } = await client.call({
  to: '0x0000000000000000000000000000000000000806',
  data: encodeAbiParameters([{ type: 'uint32' }], [0]),
});
const [raw] = decodeAbiParameters([{ type: 'uint64' }], data!);
console.log('BTC mark, raw:', raw);
\`\`\`

\`\`\`python
import json, urllib.request

body = {"jsonrpc": "2.0", "id": 1, "method": "eth_call", "params": [
    {"to": "0x" + "806".zfill(40), "data": "0x" + "0" * 64}, "latest"]}
req = urllib.request.Request(
    "https://testnet-rpc.elysium.kinetiq.xyz",
    json.dumps(body).encode(), {"content-type": "application/json"})
raw = int(json.load(urllib.request.urlopen(req))["result"], 16)
print("BTC mark, raw:", raw)
\`\`\`

## From raw to dollars

Divide by 10 to the power of \`6 − szDecimals\`. BTC has 5 size decimals, so a raw value of 650000 is $65,000.

\`\`\`ts
const dollars = Number(raw) / 10 ** (6 - szDecimals);
\`\`\`

## A read that can say no

Three things can go wrong: the data is old, the read fails, or the answer has the wrong size. Stop on each one.

\`\`\`solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IEL1Read {
  function requireLive(uint64 maxCoreAgeMs)
    external view returns (uint64, uint64);
}

contract PriceGate {
  IEL1Read constant EL1 = IEL1Read(address(0xE15));
  address constant MARK = address(0x806);

  error ReadFailed();
  error TooHigh(uint64 price, uint64 limit);

  function mark(uint32 index) public view returns (uint64 raw) {
    // 1. Stop if the Hyperliquid data is more than two seconds old.
    EL1.requireLive(2_000);

    // 2. Read. The input is the bare argument, with no selector.
    (bool ok, bytes memory out) = MARK.staticcall(abi.encode(index));

    // 3. Never decode an answer you did not check.
    if (!ok || out.length != 32) revert ReadFailed();
    raw = abi.decode(out, (uint64));
  }

  // The price decides if the transaction may go on.
  function onlyBelow(uint32 index, uint64 limit) external view {
    uint64 price = mark(index);
    if (price > limit) revert TooHigh(price, limit);
  }
}
\`\`\`

## Sending a transaction

A plain call needs nothing more. A signed transaction must list each read in its access list first. For an input of exactly 32 bytes, the storage key is the input itself.

\`\`\`ts
import { encodeAbiParameters } from 'viem';

const accessList = [{
  address: '0x0000000000000000000000000000000000000806' as const,
  storageKeys: [encodeAbiParameters([{ type: 'uint32' }], [0])],
}];

const gas = await publicClient.estimateGas({ account, to, data, accessList });
const hash = await walletClient.sendTransaction({ to, data, accessList, gas });

const receipt = await publicClient.waitForTransactionReceipt({ hash });
if (receipt.status !== 'success') throw new Error('Reverted');
\`\`\`

- Leave a read out and it fails with \`EL1ReadUnavailable(2)\`. You still pay gas.
- The clock at \`0xE15\` and the height at \`0x809\` need no entry.
- Inputs of any other length go in pieces under \`0xe16\`. The [Elysium guide](https://elysium.kinetiq.xyz/docs/el1read-transactions) shows the layout.
`],["limits","Gas and limits",`# Reads, gas and limits

A short list to keep open while you build. Checked against the Elysium docs on 26 December 2026.

## Useful reads

| Address | Reads | Input | Output |
| --- | --- | --- | --- |
| \`0x801\` | Spot balance | \`address, uint64 token\` | \`uint64 total, hold, entryNtl\` |
| \`0x806\` | Mark price | \`uint32 index\` | \`uint64\` |
| \`0x807\` | Oracle price | \`uint32 index\` | \`uint64\` |
| \`0x809\` | HyperCore height | none | \`uint64\` |
| \`0x80E\` | Best bid and ask | \`uint32 asset\` | \`uint64 bid, ask\` |
| \`0x80F\` | Margin summary | \`uint32 dex, address\` | \`int64 value, uint64 used, uint64 ntl, int64 rawUsd\` |
| \`0x813\` | Position | \`address, uint32 perp\` | \`int64 size, uint64 entryNtl, int64 isolatedUsd, uint32 leverage, bool isolated\` |
| \`0x8F0\` | Order book | \`uint32 asset, uint8 side, uint64 page\` | list of \`uint64 px, sz, n\` |

## Gas

The cost is \`1000 + 33 × (input bytes + output bytes)\`, with at least 32 output bytes.

| Read | Input | Output | Gas |
| --- | --- | --- | --- |
| Mark price | 32 | 32 | 3,112 |
| Best bid and ask | 32 | 64 | 4,168 |
| Spot balance | 64 | 96 | 6,280 |
| Margin summary | 64 | 128 | 7,336 |
| Position | 64 | 160 | 8,392 |

Add 2,400 for each address and 1,900 for each key in the access list. \`requireLive\` costs about 6,400.

## Limits for one transaction

| Limit | Value |
| --- | --- |
| Different reads | 32 |
| Heavy reads | 8 of those 32 |
| Access list keys | 256 |
| Input of one read | 1,024 bytes |
| Output of one read | 16,384 bytes |

## How fresh the data is

HyperCore makes a block about every 70 ms. The Elysium team says data can be read on Elysium 150 to 350 ms later. The Elysium sequencer vouches for the data, so a contract that uses it trusts the sequencer.
`]]],["How it is built",[["data","Where data comes from",`# Where the data comes from

Prices and pools come from GeckoTerminal. A small service of ours keeps each answer for a short time, so many visitors can look at once.

\`\`\`flow
GeckoTerminal | Knows the pools, prices and trades on Elysium.
Our feed | Asks once, keeps the answer, and gives it to everyone. It finds missing logos on DexScreener.
Your browser | Draws the list and lights up a row when a real trade comes in.
\`\`\`

## Try the feed

\`\`\`live
https://api.melora.markets/v1/elysium/trending_pools
\`\`\`

| Request | Returns |
| --- | --- |
| \`GET /v1/elysium/trending_pools\` | Pools people trade now |
| \`GET /v1/elysium/new_pools\` | The newest pools |
| \`GET /v1/elysium/pools\` | Pools with the most trading |
| \`GET /v1/elysium/trades/<pool>\` | The latest trades of one pool |

The feed needs no key and only reads. The header \`x-as-of\` says how old an answer is.

## If the feed is down

The page asks GeckoTerminal directly. If that does not answer either, it shows the last prices with their time.
`],["code","The code",`# How the page is built

The site is plain HTML, CSS and JavaScript modules. It has no framework and no tracking.

## The folders

| Path | Job |
| --- | --- |
| \`index.html\`, \`page.js\`, \`page.css\` | The home page |
| \`docs.html\`, \`docs.js\`, \`guide/\` | These docs, their drawings and films |
| \`app/\` | Token tools and practice launch |
| \`fx/\` | Petals that fly while you scroll, the exit price and the value chart |
| \`contracts/\` | The sale contracts and their tests |
| \`server/\` | API, AI assistant door and alarms |
| \`test/\` | Tests for the website and the server |

## Run it

\`\`\`sh
git clone https://github.com/zero-bots/melora
cd melora
npm test
python3 -m http.server 8080
\`\`\`

Then open \`http://localhost:8080\`. The tests need Node 22 or newer.

## Works everywhere

The page is made for phones and computers, for keyboards and for screen readers. If your device asks for less motion, the flowers stand still.
`]]],["Trust",[["privacy","Privacy and safety",`# Privacy and safety

Melora asks for nothing private. There is no account, no wallet connection and no payment.

## Where your input goes

| You do this | What leaves your device |
| --- | --- |
| Grow a flower | Nothing |
| Compare two addresses | Nothing |
| Make a card | Nothing |
| Check a token | The token's address goes to GeckoTerminal, to read its market data |
| Open the page | Our feed and GitHub Pages see your internet address, as any website does |

We keep no copy of what you paste, and the page has no visitor tracking.

## Stay safe

- Melora has no token and no sale. Anyone who offers you one is not us.
- We never write to you first and never ask for a secret phrase.
- The only site is [melora.markets](https://melora.markets).
`],["trouble","When something fails",`# When something fails

Find what you see on the left, then do what is on the right.

## On the website

| You see | Do this |
| --- | --- |
| GeckoTerminal does not answer right now | It limits questions per minute. Wait a minute, then press **Try again** |
| No token at this address on Elysium | You may have copied a pool or a wallet. Open the token on GeckoTerminal and copy the token address |
| Copies not checked | The search gave no answer. Compare the whole address with the one on the project's own page |
| A flower instead of a logo | GeckoTerminal has no logo for this token |
| No alarm arrived | Alarms work only while Melora is open in your browser |

## Reading Hyperliquid

| You see | Why | Do this |
| --- | --- | --- |
| \`EL1ReadUnavailable(2)\` | The read is missing from the access list | Add the address and its key |
| Empty answer | The input has the wrong length or a selector in front | Send only the arguments, 32 bytes each |
| A number that is far too large | Prices come without a decimal point | Divide by \`10 ** (6 - szDecimals)\` |
| \`requireLive\` fails | The data is older than you allow | Try again a moment later, never skip the check |

## Contracts and tests

| You see | Do this |
| --- | --- |
| \`forge: not found\` | Run \`npm install\` in \`contracts/\`, then use \`npm test\` instead of \`forge test\` |
| \`DataNotReady()\` | This is the rule at work. Wait for fresh data, or call \`extend()\` |
| \`WrongPhase(uint8)\` | Read \`phase()\` first. The [reference](reference.md) lists the numbers |

## Still stuck

Write to us on [Telegram](https://t.me/MeloraMarkets) or open an issue on [GitHub](https://github.com/zero-bots/melora/issues). Never send a secret phrase or a private key to anyone.
`],["words","Words",`# Words

Short meanings for the words on these pages.

## Trading

| Word | Meaning |
| --- | --- |
| Pool | A shared pot with two tokens. You trade with the pot, not with a person |
| Liquidity | The value in the pool. More of it means your sale moves the price less |
| Slippage | How much worse than shown a price may get before your order is cancelled |
| Exit price | What you would really get if you sold now |
| Sandwich | A bot buys just before you and sells just after you |
| Fully diluted value | Price times all tokens, also those nobody can sell yet |
| Honeypot | A token you can buy and cannot sell |

## Launches

| Word | Meaning |
| --- | --- |
| Settle | The moment the contract sets the one price |
| Reserve | 60% of the money, kept seven days for people who return their tokens |
| Milestone | A date on which part of the money goes to the team |
| Pledge | An amount you promise while your money stays on Hyperliquid |

## Elysium and Hyperliquid

| Word | Meaning |
| --- | --- |
| Precompile | A fixed address that answers questions about data outside the contract |
| HyperCore | The part of Hyperliquid that holds the order books and balances |
| Mark price | The price Hyperliquid uses to value positions |
| Oracle price | A price made from several other exchanges |
| Access list | The reads a transaction announces before it runs |
| Sequencer | The service that puts Elysium transactions in order |
| Basis point | One hundredth of a percent. 50 basis points are 0.5% |

## Melora

| Word | Meaning |
| --- | --- |
| Bloom | A flower drawn from an address. The same address always gives the same flower |
| Garden | The tokens you follow, saved on your device |
| Light | Go, Slow or Stop: whether a price may be set right now |
`]]]];function k(){let i="http://www.w3.org/2000/svg",a=document.createElement("div"),n=document.createElementNS(i,"svg");a.className="rings",a.setAttribute("aria-hidden","true"),n.setAttribute("viewBox","-1600 -1600 3200 3200");for(let e=0;e<16;e++){let t=document.createElementNS(i,"circle");t.setAttribute("r",String(100+e*100)),t.style.setProperty("--i",e),n.append(t)}a.append(n),document.body.prepend(a)}var v=document.querySelector("#docs"),$=()=>{let i=location.hash.split("/")[2];v.innerHTML=y(g,i,{}),document.title=`${v.querySelector("h1").textContent}: Melora docs`,document.documentElement.dataset.page=v.querySelector(".d-side [aria-current]").getAttribute("href").split("/")[2],scrollTo(0,0),dress()};k();b(g);addEventListener("hashchange",()=>{location.hash.startsWith("#/docs")&&$()});$();
