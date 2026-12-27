import fs from 'node:fs'; import assert from 'node:assert'; import { init, check } from '../js/french.js';
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url))); init(read('../data/lexicon.json'));
const c = read('french-cases.json'), n = x => x.normalize('NFC').toLowerCase().replace(/[.!?,\s]+/g, ' ').trim(), bad = [];
for (const s of c.good) if (check(s).status !== 'good') bad.push(['corrected a good sentence', s, check(s).fixed]);
for (const [s, w] of Object.entries(c.fix)) { const r = check(s); if (r.status !== 'fix' || n(r.fixed) !== n(w)) bad.push(['wrong fix', s, r.fixed || r.status]); }
for (const s of c.unsure) if (check(s).status === 'fix') bad.push(['should be unsure', s, check(s).fixed]);
// every accepted reply in the story, and everything the characters say, must count as good French
const dir = new URL('../data/', import.meta.url);
for (const f of fs.readdirSync(dir).filter(f => /^(scene|soir|clues)/.test(f))) (function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.fr === 'string' && !o.loose) { const r = check(o.fr, { me: '' }); if (r.status === 'fix') bad.push(['story line', o.fr, r.fixed]); } Object.values(o).forEach(walk); } })(read('../data/' + f));
assert.deepEqual(bad, []); console.log(`French checks passed: ${c.good.length} good, ${Object.keys(c.fix).length} mistakes, ${c.unsure.length} unclear`);
