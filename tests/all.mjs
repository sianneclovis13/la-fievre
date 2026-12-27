// Runs every check, in parts at the same time. Usage: node tests/all.mjs [screenshot folder]
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const here = import.meta.dirname, shots = process.argv[2] || '', t0 = Date.now(), parts = [['check-french.mjs'], ['check-data.mjs'],
  ...['kind,oldsave', 'refresh2,medecin', 'refresh3,laptop', 'cruel,soir', 'clues,newday', 'bothdays,d2plain', 'd2kind,soir2', 'd2wicked,d2confused', 'd2small,d2laptop', 'd2refresh1', 'd2refresh2', 'notebook2,steps0', 'steps1,steps2,steps3'].map(j => ['play.mjs', shots, j])];
const total = parts.length; let bad = 0; if (shots) fs.mkdirSync(shots, { recursive: true });
const run = ([f, ...a]) => new Promise(done => { const t = Date.now(), c = spawn('node', [path.join(here, f), ...a], { env: process.env }); let out = ''; c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('close', code => { if (code) bad++; console.log(`${code ? 'FAILED' : 'passed'} ${a[1] || f} (${Math.round((Date.now() - t) / 1000)}s)\n  ${out.trim().replace(/\n/g, '\n  ')}`); done(); }); });
await Promise.all(Array.from({ length: Math.max(2, Math.min(4, os.cpus().length)) }, async () => { while (parts.length) await run(parts.shift()); }));
console.log(bad ? `${bad} of ${total} parts FAILED` : `All ${total} parts passed`, `in ${Math.round((Date.now() - t0) / 1000)}s`); process.exitCode = bad ? 1 : 0;
