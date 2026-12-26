#!/usr/bin/env node
// Lets forge drive the npm build of solc 0.8.28.
const solc = require('solc');
if (process.argv.includes('--version')) { console.log(`solc, the solidity compiler commandline interface\nVersion: ${solc.version().replace('Emscripten.clang', 'Linux.g++')}`); process.exit(); }
let s = ''; process.stdin.on('data', (d) => (s += d)).on('end', () => process.stdout.write(solc.compile(s)));
