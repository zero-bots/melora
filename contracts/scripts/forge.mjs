// Runs the forge that npm installed: node scripts/forge.mjs test
import { spawnSync } from 'node:child_process'; import { existsSync } from 'node:fs';
const arch = { x64: 'amd64', arm64: 'arm64' }[process.arch], exe = process.platform === 'win32' ? 'forge.exe' : 'forge', local = `node_modules/@foundry-rs/forge-${process.platform}-${arch}/bin/${exe}`;
process.exit(spawnSync(existsSync(local) ? local : exe, process.argv.slice(2), { stdio: 'inherit' }).status ?? 1);
