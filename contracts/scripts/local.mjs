// One whole sale on a local chain: node scripts/local.mjs   Needs `forge build` first and anvil in node_modules.
import { spawn } from 'node:child_process'; import { readFileSync, readdirSync } from 'node:fs';
import { createWalletClient, createPublicClient, createTestClient, http, encodeAbiParameters, parseEther, parseEventLogs } from 'viem'; import { mnemonicToAccount } from 'viem/accounts'; import { foundry } from 'viem/chains';
const bin = 'node_modules/@foundry-rs/' + readdirSync('node_modules/@foundry-rs').find((d) => d.startsWith('anvil-')) + '/bin/anvil';
const node = spawn(bin, ['--port', '8599', '--silent']), url = 'http://127.0.0.1:8599'; process.on('exit', () => node.kill());
const art = (f, n = f) => JSON.parse(readFileSync(`out/${f}.sol/${n}.json`)), pub = createPublicClient({ chain: foundry, transport: http(url) }), t = createTestClient({ mode: 'anvil', chain: foundry, transport: http(url) });
for (let i = 0; i < 50; i++) { try { await pub.getBlockNumber(); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
const [team, ana, ben, fee] = [0, 1, 2, 3].map((i) => createWalletClient({ account: mnemonicToAccount('test test test test test test test test test test test junk', { addressIndex: i }), chain: foundry, transport: http(url) }));
const sent = async (h) => { const r = await pub.waitForTransactionReceipt({ hash: h }); if (r.status !== 'success') throw new Error('Reverted'); return r; };
const make = async (f, n, args = []) => { const a = art(f, n); return { abi: a.abi, address: (await sent(await team.deployContract({ abi: a.abi, bytecode: a.bytecode.object, args }))).contractAddress }; };
const send = async (w, c, functionName, args = [], more = {}) => sent(await w.writeContract({ ...c, functionName, args, ...more })), read = (c, functionName, args = []) => pub.readContract({ ...c, functionName, args });
const slot = (n) => `0x${n.toString(16).padStart(64, '0')}`, at = (n) => `0x${n.toString(16).padStart(40, '0')}`;
for (const [a, n, v] of [[0x806, 'FakePrice', 41000], [0x807, 'FakePrice', 41030], [0xe15, 'FakeClock', 5000]]) { await t.setCode({ address: at(a), bytecode: art('Base', n).deployedBytecode.object }); await t.setStorageAt({ address: at(a), index: slot(0), value: slot(v) }); }
const usd = await make('Base', 'Dollar'), parts = [await make('SaleFactory', 'TokenMaker'), await make('SaleFactory', 'SaleMaker'), await make('SaleFactory', 'MarketMaker')];
const factory = await make('SaleFactory', 'SaleFactory', [usd.address, fee.account.address, { index: 0, maxAgeMs: 2000n, slowBps: 50, stopBps: 200 }, ...parts.map((p) => p.address)]);
const now = (await pub.getBlock()).timestamp, D = 86400n;
await send(team, factory, 'create', [{ name: 'Sample', symbol: 'SMP', supply: parseEther('1000000'), teamSupply: 0n, minRaise: 1000_000000n, maxRaise: 5000_000000n, opens: now + 60n, closes: now + D, capBps: 200, capDays: 7, startFeeBps: 500, feeFall: 86400, stepDays: [30, 60, 90] }]);
const sale = { abi: art('FairSale').abi, address: await read(factory, 'sales', [0n]) }, token = { abi: art('LaunchToken').abi, address: (await read(sale, 'config')).token };
const jump = async (s) => { await t.increaseTime({ seconds: Number(s) }); await t.mine({ blocks: 1 }); }; await jump(61n);
for (const [w, v] of [[ana, 6000_000000n], [ben, 4000_000000n]]) { await send(team, usd, 'mint', [w.account.address, v]); await send(w, usd, 'approve', [sale.address, v]); await send(w, sale, 'join', [v]); }
await jump(D); const accessList = [0x806, 0x807].map((a) => ({ address: at(a), storageKeys: [encodeAbiParameters([{ type: 'uint32' }], [0])] }));
let refused = false; try { await send(team, sale, 'settle', [], { accessList }); } catch { refused = true; } if (!refused) throw new Error('Settled with old data');
console.log('Data 5 seconds old: the contract refused to set a price'); await t.setStorageAt({ address: at(0xe15), index: slot(0), value: slot(200) });
const r = await send(team, sale, 'settle', [], { accessList }); console.log('Fresh data: price set, gas', r.gasUsed.toString());
for (const w of [ana, ben]) { await send(team, sale, 'claim', [w.account.address]); console.log('Buyer got', Number(await read(token, 'balanceOf', [w.account.address])) / 1e18, 'tokens and', Number(await read(usd, 'balanceOf', [w.account.address])) / 1e6, 'dollars back'); }
console.log('Decisions kept on chain:', parseEventLogs({ abi: sale.abi, logs: r.logs, eventName: 'Decision' }).map((l) => l.args.what).join(', ')); process.exit();
