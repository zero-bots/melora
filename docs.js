var p=i=>String(i).replace(/[&<>"']/g,a=>`&#${a.charCodeAt(0)};`),T=i=>i.toLowerCase().replace(/<[^>]+>|[^a-z0-9 ]/g,"").trim().replace(/ +/g,"-"),m=(i,a)=>p(i).replace(/`([^`]+)`/g,(n,e)=>`<code>${e}</code>`).replace(/\*\*([^*]+)\*\*/g,"<b>$1</b>").replace(/\{\{(\w+)\}\}/g,(n,e)=>a[e]??'<span class="d-wait">loading</span>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(n,e,t)=>{let l=t.match(/^(\w[\w-]*)\.md$/);return l?`<a href="#/docs/${l[1]}">${e}</a>`:/^(https:\/\/|#\/)/.test(t)?`<a href="${t}"${t[0]==="h"?' target="_blank" rel="noopener"':""}>${e}</a>`:e}),S=/(\/\/.*|#[^\n&]*$)|\b(function|external|public|view|returns|struct|event|error|const|await|import|from|export|node|cd|npm|forge|curl|emit|mapping|constant|immutable|memory|calldata|require|revert|if|return)\b/gm,x=i=>p(i).replace(/&#39;/g,"'").replace(/&#34;/g,'"').replace(S,(a,n)=>n?`<i>${a}</i>`:`<b>${a}</b>`);function C(i){let a=i.trim().split(`
`).map(n=>n.split("|").map(e=>e.trim()));return`<div class="d-flow" data-flow="0"><ol>${a.map(([n],e)=>`<li><button type="button" data-node="${e}"${e?"":' aria-current="step"'}><span>${e+1}</span>${p(n)}</button></li>`).join("")}</ol><p aria-live="polite">${p(a[0][1])}</p><template>${p(JSON.stringify(a.map(n=>n[1])))}</template></div>`}function M(i,a={}){let n=[],e=i.replace(/\r/g,"").split(`
`),t=0;for(;t<e.length;){let l=e[t];if(!l.trim()){t++;continue}if(l.startsWith("```")){let r=l.slice(3).trim(),d=[];for(;++t<e.length&&!e[t].startsWith("```");)d.push(e[t]);t++;let o=d.join(`
`);n.push(r==="flow"?C(o):r==="live"?`<div class="d-live"><div><code>GET ${p(o.trim())}</code><button type="button" data-run="${p(o.trim())}">Run it</button></div><pre hidden tabindex="0"></pre></div>`:`<div class="d-code"><button type="button" data-copy aria-label="Copy this code">Copy</button><pre tabindex="0"><code>${x(o)}</code></pre></div>`);continue}let c=l.match(/^(#{1,3}) (.*)/);if(c){n.push(`<h${c[1].length} id="d-${T(c[2])}">${m(c[2],a)}</h${c[1].length}>`),t++;continue}if(l.startsWith("|")){let r=[];for(;e[t]?.startsWith("|");)r.push(e[t++].slice(1,-1).split("|").map(u=>m(u.trim(),a)));let[d,,...o]=r;n.push(`<div class="d-table" tabindex="0"><table><thead><tr>${d.map(u=>`<th>${u}</th>`).join("")}</tr></thead><tbody>${o.map(u=>`<tr>${u.map((f,w)=>`<td data-h="${d[w].replace(/<[^>]+>/g,"")}">${f}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);continue}if(l.startsWith("> ")){let r=[];for(;e[t]?.startsWith(">");)r.push(e[t++].replace(/^> ?/,""));n.push(`<blockquote>${m(r.join(" "),a)}</blockquote>`);continue}let s=/^(-|\d+\.) /;if(s.test(l)){let r=/^\d/.test(l),d=[];for(;e[t]&&(s.test(e[t])||/^ {2,}\S/.test(e[t]));)s.test(e[t])?d.push(e[t].replace(s,"")):d[d.length-1]+=" "+e[t].trim(),t++;n.push(`<${r?"ol":"ul"}>${d.map(o=>`<li>${m(o,a)}</li>`).join("")}</${r?"ol":"ul"}>`);continue}let h=[];for(;e[t]?.trim()&&!/^(#|\||>|```|- |\d+\. )/.test(e[t]);)h.push(e[t++]);h.length?n.push(`<p>${m(h.join(" "),a)}</p>`):t++}return n.join(`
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

Melora enters the Elysium Precompiles Hackathon. Building starts on 21 January 2027, and the launch app opens here when it works. See [Dates](dates.md).
`],["dates","Dates and plan",`# Dates and plan

Melora is an entry for the [Elysium Precompiles Hackathon](https://taikai.network/en/kinetiq/hackathons/ElysiumPrecompilesHackathon).

| Date | What happens |
| --- | --- |
| Now | Live market, token check, blooms, cards |
| 21 January 2027 | Building of the launch app starts |
| 5 February 2027 | Melora is submitted |
| 15 February 2027 | Results |

## What existed before the build

The tools on this site were made before 21 January. The launch app and its contracts are made during the build, and we will show that work separately.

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

The site is plain HTML, CSS and JavaScript modules. It has no framework, no build tool in the browser and no tracking.

| File | Job |
| --- | --- |
| \`js/market.mjs\` | Reads the market, makes the checks |
| \`js/bloom.mjs\` | Turns an address into a flower and draws it |
| \`js/card.mjs\` | Makes the pictures you can share |
| \`js/address.mjs\` | Reads and compares addresses |
| \`live.mjs\`, \`pulse.mjs\` | The live desk, and rows that light up with real trades |
| \`motion.mjs\` | Slow turning and growing, off when you ask your device for less motion |

## Run it

\`\`\`sh
sh teaser/build.sh
cd dist && python3 -m http.server 8080
\`\`\`

Then open \`http://localhost:8080\`.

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
`]]]];function k(){let i="http://www.w3.org/2000/svg",a=document.createElement("div"),n=document.createElementNS(i,"svg");a.className="rings",a.setAttribute("aria-hidden","true"),n.setAttribute("viewBox","-1600 -1600 3200 3200");for(let e=0;e<16;e++){let t=document.createElementNS(i,"circle");t.setAttribute("r",String(100+e*100)),t.style.setProperty("--i",e),n.append(t)}a.append(n),document.body.prepend(a)}var v=document.querySelector("#docs"),$=()=>{let i=location.hash.split("/")[2];v.innerHTML=y(g,i,{}),document.title=`${v.querySelector("h1").textContent}: Melora docs`,scrollTo(0,0)};k();b(g);addEventListener("hashchange",()=>{location.hash.startsWith("#/docs")&&$()});$();
