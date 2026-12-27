import fs from 'node:fs'; import assert from 'node:assert'; import { judge, tokens } from '../js/judge.js'; import { init, check } from '../js/french.js';
const read = f => JSON.parse(fs.readFileSync(new URL('../data/' + f, import.meta.url))), here = f => fs.existsSync(new URL('../' + f, import.meta.url));
const scenes = ['scene-chambre.json', 'scene-jardin.json', 'scene-nuit.json'].map(read), nodes = {}; for (const s of scenes) for (const [k, n] of Object.entries(s.nodes)) { assert(!nodes[k], 'used twice: ' + k); nodes[k] = n; }
const vocab = read('vocab.json'), people = read('characters.json'), clues = read('clues.json'), places = read('places.json'), soir = read('soir.json'), lemmas = new Set(Object.values(vocab).map(v => v.lemma)); init(read('lexicon.json'));
const hubOuts = who => [...Object.values(clues.react[who]).flatMap(x => Object.values(x)), ...Object.values(clues.ask[who]), clues.nothing[who]];
const objOuts = Object.values(places).flatMap(p => Object.values(p).flat().map(v => v.go)).filter(Boolean);
const outs = n => [n.next, n.then, n.else, n.giveup, ...(n.choice || []).map(c => c.next), ...(n.rules || []).map(r => r.next), ...(n.hub ? hubOuts(n.hub) : []), ...(n.walk ? objOuts : []), ...(n.free ? ['hub_m'] : [])].filter(Boolean);
const missing = new Set(), words = t => tokens(t).forEach(([, k]) => k && !vocab[k] && missing.add(k));
for (const [id, n] of Object.entries(nodes)) {
  for (const o of outs(n)) assert(o[0] === '@' || nodes[o], `${id} leads nowhere: ${o}`); assert(n.end || outs(n).length, `${id} is a dead end`);
  if (n.fr) assert(n.en, id); if (n.say) { assert(people[n.say].faces.includes(n.face), id); assert(here(people[n.say].portraits + n.face + '.' + people[n.say].ext), id); }
  if (n.tiles) assert.equal(n.tiles.length, n.en.length, id);
  if (n.rules) { assert.equal(n.rules.at(-1).match, '', `${id} needs a catch-all`); assert(!n.rules.some(r => r.retry) || nodes[n.giveup], id); }
  if (n.choice) assert(n.choice.some(c => !c.hide && !c.when), id + ' could be empty');
  for (const r of [n, ...(n.rules || []), ...(n.choice || [])]) { for (const w of [...(r.prod || []), ...(r.recog || [])]) assert(lemmas.has(w), `${id}: ${w}`); if (r.clue) assert(clues.clues[r.clue], id); if (r.opinion && Object.values(r.opinion).some(Boolean)) assert(r.why, id); if (r.suspicion) assert(r.swhy || r.why, id); if (r.set?.place) assert(places[r.set.place]); }
  if (n.walk && n.target) assert(Object.values(places).some(p => p[n.target]) , id);
}
(function walk(o, k) { if (typeof o === 'string') { if (['fr', 'speak', 'start', 'tiles', 'diary'].includes(k)) words(o); } else if (o && typeof o === 'object') for (const [a, b] of Object.entries(o)) walk(b, Array.isArray(o) ? k : a); })([nodes, clues, places, soir, read('medecin.json')]);
soir.colours.forEach(c => words(c[0])); assert.deepEqual([...missing], [], 'words with no meaning'); Object.keys(soir.echo).forEach(l => assert(lemmas.has(l), l));
const seen = new Set(['n1']); for (const id of seen) outs(nodes[id]).filter(o => o[0] !== '@').forEach(o => seen.add(o)); assert.deepEqual(Object.keys(nodes).filter(k => !seen.has(k)), [], 'never reached');
const ok = new Set(['fin', '@back', '@walk']); for (let grew = true; grew;) { grew = false; for (const [k, n] of Object.entries(nodes)) if (!ok.has(k) && [n.next, n.then, n.else, n.giveup, ...(n.choice || []).map(c => c.next), ...(n.rules || []).map(r => r.next)].some(o => ok.has(o))) { ok.add(k); grew = true; } } assert.deepEqual(Object.keys(nodes).filter(k => !ok.has(k)), [], 'stuck');
for (const id of ['w1', 'w2', 'g3x', 'g4x', 'w3', 'w4']) { let x = nodes[id], n = 0; const q = [x.next], s = new Set(q); for (const k of q) { if (k === 'fin') n = 1; outs(nodes[k]).filter(o => o[0] !== '@' && !s.has(o)).forEach(o => { s.add(o); q.push(o); }); } assert(n, id); }
// replies land where they should, going through the sentence checker as in the game
const lands = (id, t) => { const n = nodes[id], typed = !!n.type, r = check(t, { you: n.you || 'f' }), m = r.status === 'fix' ? r.fixed : t; return judge(n.rules, typed ? m : m.replace(/[.!?]/g, '').replace(/^./, c => c.toLowerCase()), typed).next; };
const want = {
  y1: { 'Je suis très prête daccord!': 'y_yes', 'Je suis prete': 'y_yes', 'je suis pret': 'y_yes', 'Je prête': 'y_yes', oui: 'y_yes', 'Je ne suis pas prête !': 'y_no', 'je suis pas prete': 'y_no', 'je ne suis prete': 'y_no', non: 'y_no', 'Je suis malade': 'y_ill', 'Je suis froid': 'y_ill', 'Je ne comprends pas': 'y_slow', 'Je suis ne comprends pas vous': 'y_slow', 'je suis un champignon': 'y_mush', asdf: 'y_what', '???': 'y_what', '😀': 'y_what', 'I am ready': 'y_what' },
  t1: { 'Je ne comprends pas': 't1_good', 'Je suis ne comprends pas vous': 't1_good', 'Je comprends pas': 't1_good', 'Je comprends': 't1_yes', 'pas pas': 't1_odd', 'vous ne comprends pas': 't1_you' },
  t2: { 'Vous êtes blessée': 't2_kind', 'Vous es blessée': 't2_kind', 'Tu es blessée': 't2_tu', 'Je suis désolée': 't2_sorry', 'Tu es maladroite': 't2_cruel', 'Je suis blessée': 't2_mehurt' },
  y2: { 'Je suis désolée.': 'y2_sorry', 'je suis désolé': 'y2_sorry', 'Je ne suis pas désolée': 'y2_notsorry', 'Je ne sais pas': 'y2_dunno', 'Je ne sais': 'y2_dunno', 'Je suis un champignon': 'y2_mush', 'Je vous aime': 'y2_love', "J'aime vous": 'y2_love', 'Je ne vous aime pas': 'y2_hate', 'Vous êtes ridicule': 'y2_funny', "J'ai peur": 'y2_fear', 'Je suis peur': 'y2_fear', 'Je suis malade': 'y2_ill', 'Non !': 'y2_no', 'Parce que je suis une reine': 'y2_because', 'hello': 'y2_what' },
  t3: { 'Je suis vivante': 't3_alive', 'Je ne suis pas morte': 't3_alive', 'Je suis morte': 't3_dead', 'Je suis malade': 't3_ill', 'ne ne ici': 't3_odd' }, t4: { "Oui c'est vrai": 't4_yes', 'Je suis désolée': 't4_yes', 'Je ne sais pas': 't4_dunno', "Non c'est ne": 't4_no', 'ne je': 't4_odd' } };
const wrong = []; for (const [id, m] of Object.entries(want)) for (const [t, r] of Object.entries(m)) if (lands(id, t) !== r) wrong.push([id, t, lands(id, t), r]); assert.deepEqual(wrong, []);
console.log('Data checks passed:', Object.keys(nodes).length, 'story steps');
