import fs from 'node:fs'; import assert from 'node:assert'; import { judge, tokens } from '../js/judge.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url)));
const s = read('scene-chambre.json'), vocab = read('vocab.json'), people = read('characters.json'), lemmas = new Set(Object.values(vocab).map(v => v.lemma));
const outs = n => [n.next, n.then, n.else, n.giveup, ...(n.choice || []).map(c => c.next), ...(n.rules || []).map(r => r.next)].filter(Boolean);
const missing = new Set(), words = t => tokens(t).forEach(([, k]) => k && !vocab[k] && missing.add(k));
for (const [id, n] of Object.entries(s.nodes)) {
  for (const o of outs(n)) assert(s.nodes[o], `${id} leads nowhere: ${o}`);
  assert(n.end || outs(n).length, `${id} is a dead end`);
  if (n.fr) { words(n.fr); assert(n.en); } if (n.speak) words(n.speak);
  if (n.say) { assert(people[n.say].faces.includes(n.face), id); assert(fs.existsSync(new URL('../' + people[n.say].portraits + n.face + '.' + people[n.say].ext, import.meta.url))); }
  n.choice?.forEach(c => words(c.fr)); n.tiles?.forEach(words); if (n.tiles) assert.equal(n.tiles.length, n.en.length);
  Object.values(n.talk || {}).forEach(o => words(o.fr));
  if (n.rules) assert.equal(n.rules.at(-1).match, '', `${id} needs a catch-all`);
  for (const r of [n, ...(n.rules || [])]) for (const w of [...(r.prod || []), ...(r.missed || []), ...(r.recog || [])]) assert(lemmas.has(w), `${id}: ${w}`);
}
Object.values(s.objects).forEach(o => words(o.fr));
assert.deepEqual([...missing], [], 'words with no meaning');
// everything can be reached, and the end can be reached from everywhere
const seen = new Set([s.start]); for (const id of seen) outs(s.nodes[id]).forEach(o => seen.add(o));
assert.deepEqual(Object.keys(s.nodes).filter(k => !seen.has(k)), []);
const ok = new Set(['end']); let grew = true; while (grew) { grew = false; for (const [k, n] of Object.entries(s.nodes)) if (!ok.has(k) && outs(n).some(o => ok.has(o))) { ok.add(k); grew = true; } }
assert.equal(ok.size, Object.keys(s.nodes).length);
// replies land where they should
const y = t => judge(s.nodes.y1.rules, t, true).next, want = {
  'Je suis prête.': 'y_yes', 'je suis prete': 'y_yes', 'je suis pret': 'y_yes', 'Je prête': 'y_yes', 'oui': 'y_yes', 'Je ne suis pas prête !': 'y_no', 'je suis pas prete': 'y_no', 'je ne suis prete': 'y_no',
  'non': 'y_no', 'Je suis malade': 'y_ill', "J'ai froid": 'y_ill', 'je ne suis pas malade': 'y_yes', 'Je ne comprends pas': 'y_slow', 'je suis un champignon': 'y_mush', 'asdf': 'y_what', '???': 'y_what', '😀': 'y_what', 'I am ready': 'y_what', 'je suis tres prete margot': 'y_yes', "Je n’suis pas prête": 'y_no' };
for (const [t, r] of Object.entries(want)) assert.equal(y(t), r, t);
const t2 = t => judge(s.nodes.t2.rules, t, false).next;
for (const [t, r] of Object.entries({ 'Vous êtes blessée': 't2_kind', 'Vous es blessée': 't2_kind', 'Tu es blessée': 't2_tu', 'Je suis désolée': 't2_sorry', 'Tu es maladroite': 't2_cruel', 'Je suis blessée': 't2_mehurt', 'blessée Je': 't2_odd' })) assert.equal(t2(t), r, t);
const t1 = t => judge(s.nodes.t1.rules, t, false).next;
for (const [t, r] of Object.entries({ 'Je ne comprends pas': 't1_good', 'Je comprends pas': 't1_good', 'Je comprends': 't1_yes', 'pas pas': 't1_odd', 'vous ne comprends pas': 't1_you' })) assert.equal(t1(t), r, t);
console.log('Data checks passed');
