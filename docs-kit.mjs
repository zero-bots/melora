// The documentation reader. Pages are plain Markdown files, so they read the same on GitHub and in the app.
// Extra blocks: ```flow (a diagram that moves) and ```live (a request the reader can run).
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), slug = (s) => s.toLowerCase().replace(/<[^>]+>|[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
const inline = (s, v) => esc(s).replace(/`([^`]+)`/g, (_, c) => `<code>${c}</code>`).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? '<span class="d-wait">loading</span>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => { const m = u.match(/^(\w[\w-]*)\.md$/); return m ? `<a href="#/docs/${m[1]}">${t}</a>` : /^(https:\/\/|#\/)/.test(u) ? `<a href="${u}"${u[0] === 'h' ? ' target="_blank" rel="noopener"' : ''}>${t}</a>` : t; });
const KEY = /(\/\/.*|#[^\n&]*$)|\b(function|external|public|view|returns|struct|event|error|const|await|import|from|export|node|cd|npm|forge|curl|emit|mapping|constant|immutable|memory|calldata|require|revert|if|return)\b/gm;
const paint = (c) => esc(c).replace(/&#39;/g, "'").replace(/&#34;/g, '"').replace(KEY, (m, note) => note ? `<i>${m}</i>` : `<b>${m}</b>`);
function flow(text) {
  const n = text.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));
  return `<div class="d-flow" data-flow="0"><ol>${n.map(([t], i) => `<li><button type="button" data-node="${i}"${i ? '' : ' aria-current="step"'}><span>${i + 1}</span>${esc(t)}</button></li>`).join('')}</ol><p aria-live="polite">${esc(n[0][1])}</p><template>${esc(JSON.stringify(n.map((x) => x[1])))}</template></div>`;
}
export function md(text, v = {}) {
  const out = [], l = text.replace(/\r/g, '').split('\n'); let i = 0;
  while (i < l.length) {
    const s = l[i]; if (!s.trim()) { i++; continue; }
    if (s.startsWith('```')) {
      const kind = s.slice(3).trim(), b = []; while (++i < l.length && !l[i].startsWith('```')) b.push(l[i]); i++; const c = b.join('\n');
      out.push(kind === 'flow' ? flow(c) : kind === 'live' ? `<div class="d-live"><div><code>GET ${esc(c.trim())}</code><button type="button" data-run="${esc(c.trim())}">Run it</button></div><pre hidden tabindex="0"></pre></div>` : `<div class="d-code"><button type="button" data-copy aria-label="Copy this code">Copy</button><pre tabindex="0"><code>${paint(c)}</code></pre></div>`); continue;
    }
    const h = s.match(/^(#{1,3}) (.*)/); if (h) { out.push(`<h${h[1].length} id="d-${slug(h[2])}">${inline(h[2], v)}</h${h[1].length}>`); i++; continue; }
    if (s.startsWith('|')) { const r = []; while (l[i]?.startsWith('|')) r.push(l[i++].slice(1, -1).split('|').map((x) => inline(x.trim(), v))); const [hd, , ...rows] = r; out.push(`<div class="d-table" tabindex="0"><table><thead><tr>${hd.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((x) => `<tr>${x.map((y, k) => `<td data-h="${hd[k].replace(/<[^>]+>/g, '')}">${y}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue; }
    if (s.startsWith('> ')) { const b = []; while (l[i]?.startsWith('>')) b.push(l[i++].replace(/^> ?/, '')); out.push(`<blockquote>${inline(b.join(' '), v)}</blockquote>`); continue; }
    const li = /^(-|\d+\.) /; if (li.test(s)) { const o = /^\d/.test(s), b = []; while (l[i] && (li.test(l[i]) || /^ {2,}\S/.test(l[i]))) { if (li.test(l[i])) b.push(l[i].replace(li, '')); else b[b.length - 1] += ' ' + l[i].trim(); i++; } out.push(`<${o ? 'ol' : 'ul'}>${b.map((x) => `<li>${inline(x, v)}</li>`).join('')}</${o ? 'ol' : 'ul'}>`); continue; }
    const b = []; while (l[i]?.trim() && !/^(#|\||>|```|- |\d+\. )/.test(l[i])) b.push(l[i++]); if (b.length) out.push(`<p>${inline(b.join(' '), v)}</p>`); else i++;
  }
  return out.join('\n');
}
/** `book` is [[group, [[id, title, text], …]], …]. Returns the whole page, with `id` open. */
export function docsPage(book, id, vars) {
  const all = book.flatMap(([, p]) => p), at = Math.max(0, all.findIndex(([k]) => k === id)), [here, title, text] = all[at], body = md(text, vars), heads = [...body.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/g)], step = (p, w) => p ? `<a class="${w}" href="#/docs/${p[0]}"><span>${w === 'd-next' ? 'Next' : 'Back'}</span>${p[1]}</a>` : '<i></i>';
  return `<div class="docs"><aside class="d-side"><label class="d-find"><span class="d-hide">Search the docs</span><input type="search" id="dfind" placeholder="Search" autocomplete="off"></label><div id="dhits" hidden></div><details class="d-menu"><summary>${title}</summary></details><nav aria-label="Docs">${book.map(([g, p]) => `<h3>${g}</h3><ul>${p.map(([k, t]) => `<li><a href="#/docs/${k}"${k === here ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul>`).join('')}</nav></aside><article class="d-text">${body}<div class="d-steps">${step(all[at - 1], 'd-back')}${step(all[at + 1], 'd-next')}</div></article><aside class="d-toc" aria-label="On this page">${heads.length > 1 ? `<h3>On this page</h3><ul>${heads.map(([, k, t]) => `<li><button type="button" data-jump="${k}">${t}</button></li>`).join('')}</ul>` : ''}</aside></div>`;
}
const plain = (t) => t.replace(/```[\s\S]*?```/g, ' ').replace(/[#|*`>]|\]\([^)]*\)|\[|\{\{\w+\}\}/g, ' ').replace(/\s+/g, ' ');
export function wireDocs(book) {
  let still = 0;
  document.addEventListener('click', async (e) => {
    const q = (s) => e.target.closest?.(s), n = q('[data-node]'), c = q('[data-copy]'), r = q('[data-run]'), j = q('[data-jump]'); if (n) { still = Date.now() + 15000; node(n.closest('.d-flow'), +n.dataset.node); }
    if (c) { try { await navigator.clipboard.writeText(c.nextElementSibling.textContent); c.textContent = 'Copied'; } catch { c.textContent = 'Not allowed'; } setTimeout(() => { c.textContent = 'Copy'; }, 1600); }
    if (j) document.getElementById(j.dataset.jump)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    if (r) { const p = r.closest('.d-live').querySelector('pre'); r.disabled = true; r.textContent = 'Asking'; const t = performance.now(); try { const a = await fetch(r.dataset.run), s = JSON.stringify(await a.json(), null, 2); p.textContent = `${a.status}, ${Math.round(performance.now() - t)} ms\n${s.length > 3000 ? s.slice(0, 3000) + '\n… and more' : s}`; } catch { p.textContent = 'No answer. Try again in a moment.'; } p.hidden = false; r.disabled = false; r.textContent = 'Run again'; }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'dfind') return; const w = e.target.value.trim().toLowerCase(), box = document.getElementById('dhits'); box.hidden = w.length < 2; if (box.hidden) return;
    const hits = book.flatMap(([, p]) => p).map(([k, t, x]) => { const s = plain(x), i = s.toLowerCase().indexOf(w); return t.toLowerCase().includes(w) || i >= 0 ? [k, t, i < 0 ? s.slice(0, 80) : s.slice(Math.max(0, i - 30), i + 60)] : null; }).filter(Boolean).slice(0, 7);
    box.innerHTML = hits.length ? hits.map(([k, t, s]) => `<a href="#/docs/${k}"><b>${esc(t)}</b><span>${esc(s)}</span></a>`).join('') : '<p>Nothing found. Try another word.</p>';
  });
  function node(f, i) { const b = [...f.querySelectorAll('[data-node]')]; b.forEach((x, k) => { x.toggleAttribute('aria-current', k === i); x.classList.toggle('was', k < i); }); f.dataset.flow = i; f.querySelector('p').textContent = JSON.parse(f.querySelector('template').innerHTML.replace(/&#(\d+);|&(amp|lt|gt|quot);/g, (_, d, k) => d ? String.fromCharCode(d) : { amp: '&', lt: '<', gt: '>', quot: '"' }[k]))[i]; }
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => { if (document.hidden || Date.now() < still) return; for (const f of document.querySelectorAll('.d-flow')) { const r = f.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) node(f, (+f.dataset.flow + 1) % f.querySelectorAll('[data-node]').length); } }, 3200);
}
