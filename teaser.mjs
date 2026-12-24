// The page shown before the hackathon opens: blooms, cards and the live token check.
import { $, h, bloomPage, checkList, tokenCard, toast } from './js/ui.mjs';
import { isAddress } from './js/address.mjs';
import * as market from './js/market.mjs';
$('#hero').replaceChildren(...bloomPage());
const box = $('#out'), form = $('#tc'), err = $('#terr');
form.onsubmit = async (e) => {
  e.preventDefault(); const a = $('#ta').value.trim(); err.hidden = isAddress(a); if (!isAddress(a)) return;
  box.replaceChildren(h('p', { cls: 'wait' }, 'Loading live data'));
  try {
    const t = await market.token(a); if (!t) return box.replaceChildren(h('p', { cls: 'empty' }, 'GeckoTerminal has no token at this address on Elysium. Check that you copied the token address, not a pool or a wallet.'));
    const c = market.checks(t); box.replaceChildren(h('h3', { style: 'font-size:28px;margin-bottom:16px;overflow-wrap:anywhere' }, `${t.name} (${t.symbol})`), checkList(c), h('button', { cls: 'do', type: 'button', style: 'margin-top:18px', onclick: () => tokenCard(t, c) }, 'Share this check'));
  } catch { box.replaceChildren(h('p', { cls: 'empty' }, 'Could not load market data. Wait a minute, then try again.')); }
};
$('#ex').onclick = () => { $('#ta').value = '0x063f7cc5339f92a5fd7baf3d22233044fda1f327'; form.requestSubmit(); };
