// Whole-sentence checker for beginner French.
// 1. If the sentence parses as good French, nothing is corrected.
// 2. Otherwise it searches for the smallest set of repairs that gives a sentence that does parse.
// 3. If nothing convincing turns up, or two repairs are equally good, it says it is unsure.
export const strip = s => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const W = s => s.split(' ');
const PERS = ['1s', '2s', '3s', '1p', '2p', '3p'];
const rare = new Set(), lex = new Map(), verbs = {}, adjs = {};
const add = (f, e) => { if (!f) return; const k = strip(f); if (!lex.has(k)) lex.set(k, []); lex.get(k).push({ f, ...e }); };

const MULTI = ["qu'est-ce que c'est", "qu'est-ce que", "qu'est-ce qu'", "qu'est-ce qui", 'est-ce que', "est-ce qu'", "s'il vous plaît", "s'il te plaît", "d'accord", 'au revoir', 'bien sûr', 'peut-être', 'parce que', "parce qu'", 'tout le monde', 'quelque chose', "quelqu'un", 'bonne nuit', 'au secours', 'tout de suite', "aujourd'hui", 'oh là là', 'à côté', 'en face', 'là-bas', "tout à l'heure", 'à bientôt', 'à demain', 'un peu', 'pas encore', 'à la maison', 'bien entendu', 'tant pis', 'ça va', 'en retard', 'quand même', 'pas du tout', 'du tout'];
const INTERJ = W("bonjour bonsoir salut oui non si pardon merci ah oh euh bon alors ok okay ouais désolée désolé enchantée enchanté bienvenue chut aïe hélas voilà stop bravo zut eh hé hein bref miaou madame mademoiselle monsieur donc attention").concat("s'il vous plaît", "s'il te plaît", "d'accord", 'au revoir', 'bien sûr', 'peut-être', 'bonne nuit', 'au secours', 'oh là là', 'à bientôt', 'à demain', 'bien entendu', 'tant pis', 'ça va', 'pas du tout', 'pas encore');
const NAMES = W('margot adrien séverine isaure théo lucien claude minou paris londres france angleterre noël');
const PREP = W('à de dans sur sous devant derrière avec sans pour chez entre vers par pendant depuis avant après contre en malgré selon comme jusque');
const ADV = W("très trop assez plus moins aussi bien mal ici là encore toujours jamais déjà maintenant aujourd'hui demain hier souvent beaucoup peu vite lentement loin près ensemble seulement vraiment enfin puis ensuite dehors dedans tard tôt debout même parfois bientôt surtout partout ailleurs presque tellement rien tout").concat('là-bas', 'peut-être', 'tout de suite', "tout à l'heure", 'à côté', 'en face', 'un peu', 'à la maison', 'en retard', 'quand même', 'du tout', 'pas du tout');
const DET = { le: 'ms', la: 'fs', "l'": 's', les: 'p', un: 'ms', une: 'fs', des: 'p', du: 'ms', mon: 's', ma: 'fs', mes: 'p', ton: 's', ta: 'fs', tes: 'p', son: 's', sa: 'fs', ses: 'p', notre: 's', nos: 'p', votre: 's', vos: 'p', leur: 's', leurs: 'p', ce: 'ms', cet: 'ms', cette: 'fs', ces: 'p', quel: 'ms', quelle: 'fs', quels: 'mp', quelles: 'fp', chaque: 's', plusieurs: 'p', quelques: 'p', aucun: 'ms', aucune: 'fs', au: 'ms', aux: 'p' };
const NUM = W('deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize vingt trente quarante cinquante cent mille');
const SUBJ = { je: '1s', "j'": '1s', tu: '2s', il: '3s', elle: '3s', on: '3s', nous: '1p', vous: '2p', ils: '3p', elles: '3p', ce: '3s', "c'": '3s', ça: '3s', cela: '3s' };
const CLIT = W("me te se le la les lui leur nous vous y en m' t' s' l'");
const TONIC = W('moi toi lui elle nous vous eux elles');
const WH = W('où quand comment pourquoi combien qui quoi');
const CONJ = ['et', 'ou', 'mais', 'donc', 'car', 'puis', 'alors', 'parce que', "parce qu'", 'quand', 'si', "s'", 'comme', 'sinon'];
const STATE = W('froid chaud peur faim soif mal sommeil raison tort besoin envie honte hâte');
const PEOPLE = W("professeur médecin avocate infirmière étudiante professeure reine maid femme mère fille sœur jardinier roi actrice écrivaine serveuse vendeuse amie amies amis ami malade artiste");
const THINK = W('penser croire savoir dire espérer trouver vouloir');
const COPULA = W('être devenir rester sembler paraître');
const MODAL = W('pouvoir vouloir devoir savoir aimer adorer détester préférer espérer aller falloir laisser venir faire oser penser croire');
const ETREK = W('aller venir arriver partir entrer sortir monter descendre naître mourir rester tomber retourner revenir devenir rentrer');
const HASPIRE = W('hibou huit haut haute hauts hautes honte haine hasard hache haricot haricots héros hors hâte onze oui ouais haie haies');

const NOTNOUN = W('la le si ma mi sol ut pas plus tout moi soi est ton son car or point ne ni il elle on mais ou et a des les un une en y se ce que qui quoi sur sous avant après contre pour ici là très trop dû été dis dit fait être avoir pouvoir devoir savoir manger parler');
let ready = false;
export function init(data) {
  if (ready) return; ready = true;
  for (const [l, s] of Object.entries(data.verbs)) {
    const [p, w, k, y] = s.split('|').map(x => x.split(',')); verbs[l] = { P: p, W: w[0], K: k, Y: y };
    if (l === 'être') verbs[l].K = ['été', '', '', ''];
    p.forEach((f, i) => add(f, { pos: 'v', l, t: 'P', p: PERS[i] })); add(w[0], { pos: 'v', l, t: 'W' });
    k.forEach((f, i) => add(f, { pos: 'v', l, t: 'K', a: ['ms', 'fs', 'mp', 'fp'][i] })); y.forEach((f, i) => add(f, { pos: 'v', l, t: 'Y', p: ['2s', '1p', '2p'][i] }));
  }
  for (const [f, ls] of Object.entries(data.other)) for (const x of ls) { const [l, t] = x.split(':'); add(f, { pos: 'v', l, t: t[0], p: t.slice(1) }); }
  for (const [f, t] of Object.entries(data.nouns)) if (!NOTNOUN.includes(f)) for (const a of t.split(',')) add(f, { pos: 'n', a: a.includes('m') && a.includes('f') ? a.replace(/[mf]/g, '') : a });
  for (const s of data.adjs) { const q = s.split(','), l = q[0]; adjs[l] = q; q.forEach((f, i) => add(f, { pos: 'a', l, a: ['ms', 'fs', 'mp', 'fp'][i] })); }
  [['désolé', 'désolée', 'désolés', 'désolées'], ['anglais', 'anglaise', 'anglais', 'anglaises'], ['vieux', 'vieille', 'vieux', 'vieilles']].forEach(q => { if (!adjs[q[0]]) { adjs[q[0]] = q; q.forEach((f, i) => add(f, { pos: 'a', l: q[0], a: ['ms', 'fs', 'mp', 'fp'][i] })); } });
  data.advs.forEach(f => add(f, { pos: 'adv' }));
  data.rare.split(' ').forEach(f => rare.add(strip(f)));
  const fn = (list, pos) => list.forEach(f => add(f, { pos }));
  fn(INTERJ, 'int'); fn(NAMES, 'name'); fn(PREP, 'prep'); fn(ADV, 'adv'); fn(Object.keys(DET), 'det'); fn(NUM, 'num'); fn(Object.keys(SUBJ), 'subj'); fn(CLIT, 'clit'); fn(TONIC, 'ton'); fn(WH, 'wh'); fn(CONJ, 'conj');
  fn(["ne", "n'"], 'ne'); fn(W('pas jamais plus rien personne guère').concat('pas encore', 'pas du tout'), 'neg'); fn(["d'", "jusqu'"], 'prep'); fn(["que", "qu'"], 'que'); fn(['est-ce que', "est-ce qu'"], 'eq'); fn(["qu'est-ce que", "qu'est-ce qu'"], 'qeq'); fn(["qu'est-ce que c'est"], 'int');
  fn(['tout le monde', 'quelque chose', "quelqu'un", 'ça', 'cela', 'ceci', 'personne', 'rien', 'tout', 'dieu'], 'pn');
  // A few nouns the story needs, whatever the frequency list says.
  for (const [f, a] of Object.entries({ champignon: 'ms', chausson: 'ms', haie: 'fs', panier: 'ms', rosier: 'ms', portail: 'ms', grenouille: 'fs', tiroir: 'ms', bougie: 'fs', laine: 'fs', morceau: 'ms', ruban: 'ms', plume: 'fs', clé: 'fs', tisane: 'fs', écriture: 'fs', fiancé: 'ms', matin: 'ms', soir: 'ms', brioche: 'fs', brioches: 'fp', volet: 'ms', volets: 'mp', bouc: 'ms', chèvre: 'fs', raisin: 'ms', raisins: 'mp', baguette: 'fs', baguettes: 'fp', croissant: 'ms', croissants: 'mp', tarte: 'fs', tartes: 'fp', pain: 'ms', pains: 'mp', gâteau: 'ms', gâteaux: 'mp', boulangerie: 'fs', puits: 'ms', tonneau: 'ms', horloge: 'fs' })) if (!(lex.get(strip(f)) || []).some(e => e.pos === 'n')) add(f, { pos: 'n', a });
}

// ---------- reading ----------
const multiRe = MULTI.map(m => [new RegExp('(^|[ |])' + strip(m).replace(/[ '-]+/g, "[ '-]*") + (m.endsWith("'") ? '' : "(?=$|[ |,.!?;:…])"), 'g'), m]);
export function read(text) {
  let s = ' ' + text.replace(/[’`´ʼ]/g, "'").replace(/[«»"“”()]/g, ' ').replace(/\s*([,.!?;:…]+)\s*/g, ' | ').replace(/[^\p{L}\p{N}' |-]/gu, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const keep = []; // swap multi-word phrases for single tokens
  let st = strip(s); if (st.length !== s.length) { s = s.normalize('NFC').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe'); st = strip(s); }
  for (const [re, m] of multiRe) {
    let hit; re.lastIndex = 0;
    while ((hit = re.exec(st))) {
      const a = hit.index + hit[1].length, b = hit.index + hit[0].length, raw = s.slice(a, b);
      if (m === 'ça va' && /^ (le|la|les|un|une|etre|vous|te|se)\b/.test(st.slice(b))) continue;
      const mark = '\u0001' + String.fromCharCode(0x4e00 + keep.length); keep.push([m, raw]);
      s = s.slice(0, a) + mark + ' ' + s.slice(b); st = st.slice(0, a) + mark + ' ' + st.slice(b); re.lastIndex = 0;
    }
  }
  const out = [];
  for (let w of s.split(/\s+/)) {
    if (!w) continue; if (w === '|') { if (out.length && out.at(-1).f !== '|') out.push({ f: '|' }); continue; }
    if (w[0] === '\u0001') { const [m, raw] = keep[w.charCodeAt(1) - 0x4e00]; out.push({ f: m, raw: raw.trim(), ok: strip(raw).replace(/[ -]+/g, ' ').trim() === strip(m).replace(/-/g, ' ') }); continue; }
    if (!/^(aujourd'hui)$/i.test(w)) w = w.replace(/^(jusqu|lorsqu|puisqu|qu|[jcdlmnst])'(?=.)/i, "$1' ");
    for (let x of w.split(' ')) { // hyphens: suis-je, donnez-moi
      if (x.includes('-') && !lex.has(strip(x))) x.replace(/-t-/, '-').split('-').filter(Boolean).forEach(y => out.push({ f: y.toLowerCase(), raw: y }));
      else out.push({ f: /^\p{Lu}/u.test(x) && out.length && out.at(-1).f !== '|' && !lex.has(strip(x)) ? x : x.toLowerCase(), raw: x, name: /^\p{Lu}/u.test(x) && out.length > 0 && out.at(-1).f !== '|' });
    }
  }
  while (out.at(-1)?.f === '|') out.pop();
  return out;
}
const cache = new Map();
function entries(t) {
  if (t.name && !lex.has(strip(t.f))) return [{ f: t.f, pos: 'name' }];
  if (/^\d+$/.test(t.f)) return [{ f: t.f, pos: 'num' }];
  let e = cache.get(t.f);
  if (!e) { const all = lex.get(strip(t.f)) || []; const exact = all.filter(x => x.f === t.f), tool = exact.some(x => ['subj', 'ne', 'clit', 'det', 'conj', 'prep'].includes(x.pos)); e = [...exact, ...all.filter(x => x.f !== t.f && (!tool || ['à', 'où', 'là'].includes(x.f)))]; cache.set(t.f, e); }
  if (t.new) return e.filter(x => x.f === t.f);
  return t.name && !e.some(x => x.pos === 'name') ? [...e, { f: t.f.toLowerCase(), pos: 'name' }] : e;
}

// ---------- grammar ----------
const vowel = f => /^[aeiouyh]/.test(strip(f)) && !HASPIRE.includes(f) && f !== 'y a';
const fits = (a, b) => { // agreement: '' means either
  const g = x => /m/.test(x) ? 'm' : /f/.test(x) ? 'f' : '', n = x => /p$/.test(x) ? 'p' : /s$/.test(x) ? 's' : '';
  return (!g(a) || !g(b) || g(a) === g(b)) && (!n(a) || !n(b) || n(a) === n(b));
};
class Parser {
  constructor(toks, ctx) { this.t = toks; this.e = toks.map(t => t.f === '|' ? [{ f: '|', pos: '|' }] : entries(t)); this.far = 0; this.ctx = ctx; this.steps = 0; }
  at(i, pos, ok) { if (i > this.far) this.far = i; return (this.e[i] || []).filter(e => e.pos === pos && (!ok || ok(e))); }
  is(i, ...f) { if (i > this.far) this.far = i; return (this.e[i] || []).find(e => f.includes(e.f)); }
  *adjp(i, a, r, pers) {
    let j = i, r0 = r; while (this.is(j, 'très', 'trop', 'si', 'assez', 'plus', 'moins', 'vraiment', 'bien', 'aussi', 'tout', 'un peu', 'toujours', 'encore', 'tellement', 'presque', 'déjà', 'même')) { const w = this.is(j, 'très', 'trop', 'si', 'assez', 'plus', 'moins', 'vraiment', 'bien', 'aussi', 'tout', 'un peu', 'toujours', 'encore', 'tellement', 'presque', 'déjà', 'même'); yield* this.adjcore(j, a, r0, pers); r0 = [r0, j, w.f]; j++; }
    yield* this.adjcore(j, a, r0, pers);
  }
  *adjcore(j, a, r, pers) {
    for (const e of [...this.at(j, 'a'), ...this.at(j, 'v', e => e.t === 'K' && e.l !== 'être' && e.l !== 'avoir')]) {
      if (!fits(e.a, a) || pers && /[12]/.test(pers) && ['froid', 'chaud'].includes(e.l)) continue;
      const q = [r, j, e.f]; yield [j + 1, q];
      const c = this.is(j + 1, 'et', 'mais', 'ou'); if (c) yield* this.adjp(j + 2, a, [q, j + 1, c.f], pers);
    }
  }
  *np(i, r, o = {}) { // yields [next, trace, agreement, person]
    for (const e of this.at(i, 'pn')) { yield [i + 1, [r, i, e.f], 'ms', '3s']; }
    for (const e of this.at(i, 'wh', e => ['qui', 'quoi'].includes(e.f))) if (o.wh !== false) yield [i + 1, [r, i, e.f], 'ms', '3s'];
    if (o.tonic !== false) for (const e of this.at(i, 'ton')) yield [i + 1, [r, i, e.f], '', '3s'];
    const title = this.is(i, 'monsieur', 'madame', 'mademoiselle', 'docteur');
    if (title) { const n = this.at(i + 1, 'name')[0]; if (n) yield [i + 2, [[r, i, title.f], i + 1, n.f], title.f === 'monsieur' || title.f === 'docteur' ? 'ms' : 'fs', '3s']; }
    for (const e of this.at(i, 'name')) yield [i + 1, [r, i, e.f], 's', '3s'];
    // determiner + noun
    for (const d of [...this.at(i, 'det'), ...this.at(i, 'num')]) {
      if (o.noContract && (d.f === 'le' || d.f === 'les')) continue; if ((d.f === 'au' || d.f === 'aux') && !o.au) continue; if ((d.f === 'du') && o.noDu) continue;
      const a = d.pos === 'num' ? 'p' : ['mon', 'ton', 'son'].includes(d.f) && !vowel(this.t[i + 1]?.f || '') ? 'ms' : DET[d.f]; let j = i + 1, q = [r, i, d.f];
      if (d.pos === 'det') for (const n of this.at(j, 'num')) yield* this.noun(j + 1, 'p', [q, j, n.f], o);
      yield* this.noun(j, a, q, o);
    }
    const de = this.is(i, 'de'); if (de && this.is(i + 1, 'la', "l'")) { const l = this.is(i + 1, 'la', "l'"); yield* this.noun(i + 2, DET[l.f], [[r, i, 'de'], i + 1, l.f], o); }
    if (o.neg && this.is(i, 'de', "d'")) yield* this.noun(i + 1, '', [r, i, this.is(i, 'de', "d'").f], o);
    const q = this.is(i, 'beaucoup', 'un peu', 'trop', 'assez', 'plus', 'moins', 'combien'); if (q && this.is(i + 1, 'de', "d'")) yield* this.noun(i + 2, '', [[r, i, q.f], i + 1, this.is(i + 1, 'de', "d'").f], o);
  }
  *noun(i, a, r, o = {}) {
    const PRE = ['petit', 'grand', 'bon', 'mauvais', 'beau', 'joli', 'gros', 'vieux', 'vieil', 'bel', 'nouvel', 'méchant', 'jeune', 'nouveau', 'autre', 'premier', 'dernier', 'même', 'pauvre', 'cher', 'long', 'seul', 'vrai'];
    for (const e of this.at(i, 'a', e => PRE.includes(e.l) && fits(e.a, a))) yield* this.noun(i + 1, (/[mf]/.test(e.a) ? e.a[0] : '') + (/[sp]$/.test(a) ? a.at(-1) : e.a.at(-1)), [r, i, e.f], o);
    const deg = this.is(i, 'très', 'trop', 'si', 'plus', 'moins'); if (deg && !o.deg && this.at(i + 1, 'a', e => PRE.includes(e.l)).length) yield* this.noun(i + 1, a, [r, i, deg.f], { ...o, deg: true });
    for (const e of this.at(i, 'n', e => fits(e.a, a))) {
      const g = /[mf]/.test(e.a) ? e.a : (/[mf]/.exec(a)?.[0] || '') + e.a, q = [r, i, e.f], pl = (/p$/.test(e.a) || /p$/.test(a)) ? '3p' : '3s'; yield [i + 1, q, g, pl];
      for (const x of this.adjcore(i + 1, g, q)) { yield [x[0], x[1], g, pl]; if (this.is(x[0], 'de', "d'", 'du', 'des')) yield* this.ofnp(x[0], x[1], g, pl); }
      if (this.is(i + 1, 'de', "d'", 'du', 'des')) yield* this.ofnp(i + 1, q, g, pl);
      if (this.is(i + 1, 'qui')) for (const x of this.vp(i + 2, pl, g, [q, i + 1, 'qui'])) yield [x[0], x[1], g, pl];
      for (const m of this.at(i + 1, 'num')) if (/^(page|chapitre|jour|numéro|chambre|heure)$/.test(e.f)) yield [i + 2, [q, i + 1, m.f], g, pl];
      const qu = this.is(i + 1, 'que', "qu'"); if (qu) for (const x of this.clause(i + 2, [q, i + 1, qu.f])) yield [x[0], x[1], g, pl];
    }
  }
  *ofnp(i, r, g, pl) {
    const d = this.is(i, 'du', 'des'); if (d) { for (const x of this.noun(i + 1, DET[d.f], [r, i, d.f])) yield [x[0], x[1], g, pl]; return; }
    const de = this.is(i, 'de', "d'"), q = [r, i, de.f];
    for (const x of this.np(i + 1, q, { noContract: true, noDu: true })) yield [x[0], x[1], g, pl]; for (const x of this.noun(i + 1, '', q)) yield [x[0], x[1], g, pl];
  }
  *pp(i, r) {
    for (const d of this.at(i, 'det', e => e.f === 'au' || e.f === 'aux' || e.f === 'du')) yield* this.noun(i + 1, DET[d.f], [r, i, d.f]);
    for (const p of this.at(i, 'prep')) {
      if (p.f === "jusqu'") { if (this.is(i + 1, 'à', 'au', 'aux', 'en')) yield* this.pp(i + 1, [r, i, p.f]); const w = this.is(i + 1, 'ici', 'où', 'demain'); if (w) yield [i + 2, [[r, i, p.f], i + 1, w.f]]; continue; }
      const q = [r, i, p.f], de = p.f === 'à' || p.f === 'de' || p.f === "d'";
      yield* this.np(i + 1, q, { noContract: de, noDu: de });
      if (['en', 'sans', 'avec', 'de', "d'", 'à', 'pour', 'par', 'comme', 'sous'].includes(p.f)) yield* this.noun(i + 1, '', q);
      if (['pour', 'sans', 'de', "d'", 'à', 'avant', 'par'].includes(p.f)) { const k = p.f === 'avant' && this.is(i + 1, 'de', "d'"); yield* this.inf(k ? i + 2 : i + 1, k ? [q, i + 1, k.f] : q); }
      for (const w of this.at(i + 1, 'wh')) yield [i + 2, [q, i + 1, w.f]];
      if (p.f === 'par') for (const x of this.at(i + 1, 'adv', e => ['ici', 'là'].includes(e.f))) yield [i + 2, [q, i + 1, x.f]];
      if (['chez', 'devant', 'derrière', 'avant', 'après', 'depuis'].includes(p.f)) for (const x of this.at(i + 1, 'adv')) yield [i + 2, [q, i + 1, x.f]];
    }
    const near = this.is(i, 'à côté', 'près', 'loin', 'en face'); if (near) yield* this.ofpp(i + 1, [r, i, near.f]);
  }
  *ofpp(i, r) { const de = this.is(i, 'de', "d'"); if (de) yield* this.np(i + 1, [r, i, de.f], { noContract: true, noDu: true }); const d = this.is(i, 'du', 'des'); if (d) yield* this.noun(i + 1, DET[d.f], [r, i, d.f]); }
  *adv(i, r) { for (const e of this.at(i, 'adv')) if (e.f !== 'plus' || this.is(i - 1, 'non')) yield [i + 1, [r, i, e.f]]; }
  *time(i, r) { for (const x of this.np(i, r, { tonic: false, wh: false })) if (/^(matin|soir|nuit|jour|jours|semaine|année|an|ans|heure|heures|fois|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|moment|après-midi|week-end|minutes?)$/.test(x[1][2])) yield x; for (const e of this.at(i, 'n', e => /^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|midi|minuit)$/.test(e.f))) yield [i + 1, [r, i, e.f]]; }
  *extras(i, r, d = 0) { // places, times, adverbs, "parce que..." after the main part
    yield [i, r]; if (d > 3) return;
    for (const g of [this.pp(i, r), this.adv(i, r), this.time(i, r)]) for (const x of g) yield* this.extras(x[0], x[1], d + 1);
    for (const w of this.at(i, 'wh', e => e.f !== 'qui' && e.f !== 'quoi')) yield [i + 1, [r, i, w.f]];
  }
  *clitics(i, r) { yield [i, r, 0]; for (const c of this.at(i, 'clit')) { const q = [r, i, c.f]; yield [i + 1, q, c.f]; for (const d of this.at(i + 1, 'clit')) if (c.f !== d.f) yield [i + 2, [q, i + 1, d.f], d.f]; } }
  *inf(i, r) {
    const n = this.is(i, 'ne'); if (n && this.is(i + 1, 'pas', 'plus', 'jamais')) { yield* this.inf(i + 2, [[r, i, 'ne'], i + 1, this.is(i + 1, 'pas', 'plus', 'jamais').f]); }
    for (const [j, q, c] of this.clitics(i, r)) for (const v of this.at(j, 'v', e => e.t === 'W')) yield* this.comp(j + 1, v.l, '3s', '', [q, j, v.f], { c, inf: true });
  }
  *comp(i, l, pers, a, r, o) {
    for (const x of this.core(i, l, pers, a, r, o)) yield* this.extras(x[0], x[1]);
  }
  *core(i, l, pers, a, r, o) {
    if (++this.steps > 20000) return;
    const adv = this.is(i, 'bien', 'toujours', 'encore', 'déjà', 'aussi', 'vraiment', 'beaucoup', 'peut-être', 'trop', 'souvent', 'maintenant', 'même', 'mal', 'jamais', 'seulement', 'quand même'); if (adv && !o.adv && !(COPULA.includes(l) && adv.f === 'beaucoup') && !(['beaucoup', 'trop'].includes(adv.f) && this.is(i + 1, 'des', 'les'))) yield* this.core(i + 1, l, pers, a, [r, i, adv.f], { ...o, adv: true });
    if (COPULA.includes(l)) {
      yield* this.adjp(i, o.inf ? '' : a, r, pers);
      for (const x of this.np(i, r, { neg: o.neg })) if (!/^ans?$/.test(x[1][2])) yield x;
      if (l === 'être') { yield* this.pp(i, r); yield* this.adv(i, r); for (const n of this.at(i, 'n', e => PEOPLE.includes(e.f))) yield [i + 1, [r, i, n.f]]; for (const w of this.at(i, 'wh')) yield [i + 1, [r, i, w.f]];
        for (const k of this.at(i, 'v', e => e.t === 'K' && fits(e.a, a))) yield* this.core(i + 1, k.l, pers, a, [r, i, k.f], { ...o, k: true });
        if (o.ce) for (const g of [this.quefin(i, r)]) yield* g; if (o.wh || o.c === 'y' || o.c === 'le' || o.c === "l'") yield [i, r]; }
      else { yield [i, r]; }
      return;
    }
    if (l === 'avoir') {
      for (const n of this.at(i, 'n', e => STATE.includes(e.f))) { const q = [r, i, n.f]; yield [i + 1, q]; }
      const ex = this.is(i, 'très', 'trop', 'si', 'un peu', 'assez'); if (ex) for (const n of this.at(i + 1, 'n', e => STATE.includes(e.f))) yield [i + 2, [[r, i, ex.f], i + 1, n.f]];
      for (const x of this.np(i, r, { tonic: false, neg: o.neg })) { if (o.neg && ['un', 'une', 'des'].includes(this.formAt(x[1], i))) continue; yield x; }
      if (!o.k) for (const k of this.at(i, 'v', e => e.t === 'K' && (e.a === 'ms' || o.c) && !ETREK.includes(e.l))) yield* this.core(i + 1, k.l, pers, a, [r, i, k.f], { ...o, k: true });
      const to = this.is(i, 'à'); if (to) yield* this.inf(i + 1, [r, i, 'à']); if (o.c || o.wh || o.none) yield [i, r];
      const air = this.is(i, "l'") && this.is(i + 1, 'air'); if (air) yield* this.adjp(i + 2, '', [[r, i, "l'"], i + 1, 'air']);
      return;
    }
    if (l === 'aller') { yield* this.inf(i, r); yield* this.pp(i, r); yield* this.adv(i, r); if (o.c || o.ca || o.wh || o.k || o.inv) yield [i, r]; return; }
    if (l === 'pouvoir' || l === 'devoir') { yield* this.inf(i, r); if (l === 'pouvoir') yield [i, r]; return; }
    if (l === 'falloir') { yield* this.inf(i, r); yield* this.np(i, r, { tonic: false }); yield* this.quefin(i, r); return; }
    if (l === 'faire' && pers === '3s') for (const e of this.at(i, 'n', e => /^(nuit|jour)$/.test(e.f))) yield [i + 1, [r, i, e.f]];
    if (l === 'faire' && pers === '3s') for (const e of this.at(i, 'a', e => /^(froid|chaud|beau|mauvais|noir|nuit|gris|bon|frais|doux)$/.test(e.f))) yield [i + 1, [r, i, e.f]];
    if (l === 'faire') for (const x of this.adjp(i, 'ms', r)) if (/^(froid|chaud|beau|mauvais|noir|gris|bon|frais|doux)$/.test(x[1][2])) yield x;
    yield [i, r];
    if (MODAL.includes(l)) yield* this.inf(i, r);
    for (const x of this.np(i, r, { tonic: false, neg: o.neg })) { yield [x[0], x[1]]; yield* this.pp(x[0], x[1]); if (l === 'trouver' || l === 'rendre') yield* this.adjp(x[0], x[2], x[1]); }
    yield* this.quefin(i, r);
    if (['laisser', 'rendre', 'trouver'].includes(l) && o.c) yield* this.adjp(i, '', r);
    if (l === 'dire' || l === 'répondre' || l === 'crier') for (const e of this.at(i, 'int')) yield [i + 1, [r, i, e.f]];
    if (l === 'parler') for (const e of this.at(i, 'a')) if (/^(français|anglais|espagnol|allemand|italien)$/.test(e.f)) yield [i + 1, [r, i, e.f]];
  }
  formAt(tr, i) { while (tr) { if (tr[1] === i) return tr[2]; tr = tr[0]; } }
  *quefin(i, r) {
    const q = this.is(i, 'que', "qu'", 'si', "s'"); if (q) yield* this.clause(i + 1, [r, i, q.f]);
    for (const w of this.at(i, 'wh')) { yield* this.clause(i + 1, [r, i, w.f], { wh: true }); yield* this.vp(i + 1, '3s', 'ms', [r, i, w.f], {}); yield* this.inf(i + 1, [r, i, w.f]); }
    const c = this.is(i, 'ce'), k = c && this.is(i + 1, 'que', "qu'", 'qui'); if (k) { if (k.f === 'qui') yield* this.vp(i + 2, '3s', 'ms', [[r, i, 'ce'], i + 1, k.f]); else yield* this.clause(i + 2, [[r, i, 'ce'], i + 1, k.f], { wh: true }); }
  }
  *vp(i, pers, a, r, o = {}) {
    const n = this.is(i, 'ne', "n'"); let j = i, q = r; if (n) { q = [r, i, n.f]; j++; }
    for (const [k, q2, c] of this.clitics(j, q)) for (const v of this.at(k, 'v', e => !'WKGY'.includes(e.t) && e.p === pers)) {
      if (o.ce && v.l !== 'être') continue; if (v.l === 'suivre' && v.f === 'suis' && !c) continue;
      const q3 = [q2, k, v.f], neg = this.at(k + 1, 'neg'), oo = { ...o, c };
      if (n && o.nobody) yield* this.comp(k + 1, v.l, pers, a, q3, { ...oo, neg: true });
      if (n) { for (const m of neg) yield* this.comp(k + 2, v.l, pers, a, [q3, k + 1, m.f], { ...oo, neg: true, none: m.f === 'rien' });
        if (!neg.length) for (const x of this.np(k + 1, q3, { tonic: false })) { const m = this.is(x[0], 'que', "qu'"); if (m) yield* this.np(x[0] + 1, [x[1], x[0], m.f]); }
        const m = this.is(k + 1, 'que', "qu'"); if (m) yield* this.comp(k + 2, v.l, pers, a, [q3, k + 1, m.f], oo);
      } else {
        yield* this.comp(k + 1, v.l, pers, a, q3, oo);
        const p = this.is(k + 1, 'pas', 'pas encore', 'pas du tout'); if (p) yield* this.comp(k + 2, v.l, pers, a, [q3, k + 1, p.f, 'spoken'], { ...oo, neg: true });
      }
    }
  }
  gen(f) { const y = this.ctx.you || ''; return { je: this.ctx.me ?? 'fs', "j'": this.ctx.me ?? 'fs', tu: y ? y + 's' : 's', vous: y, il: 'ms', elle: 'fs', on: '', nous: 'p', ils: 'mp', elles: 'fp', ce: 'ms', "c'": 'ms', ça: 'ms', cela: 'ms' }[f]; }
  *clause(i, r, o = {}) {
    for (const s of this.at(i, 'subj')) {
      const ce = s.f === 'ce' || s.f === "c'";
      for (const x of this.vp(i + 1, SUBJ[s.f], ce ? 'ms' : this.gen(s.f), [r, i, s.f], { ...o, ce, ca: s.f === 'ça' })) yield x;
    }
    for (const x of this.np(i, r, { tonic: false })) for (const y of this.vp(x[0], x[3], x[2], x[1], { ...o, nobody: x[0] === i + 1 && !!this.is(i, 'personne', 'rien') })) yield y;
    const p = this.is(i, 'moi', 'toi', 'vous', 'nous'); if (p && this.at(i + 1, 'subj').length && !o.dbl) yield* this.clause(i + 1, [r, i, p.f], { ...o, dbl: true });
  }
  *inverted(i, r, o = {}) {
    const n = this.is(i, 'ne', "n'"); const i0 = n ? i + 1 : i, r0 = n ? [r, i, n.f] : r;
    for (const [j, q, c] of this.clitics(i0, r0)) for (const v of this.at(j, 'v', e => !'WKGY'.includes(e.t))) {
      for (const s of this.at(j + 1, 'subj', e => SUBJ[e.f] === v.p && !["j'", "c'", 'ça', 'cela'].includes(e.f))) {
        if (s.f === 'je' && !W('suis ai puis dois vais').includes(v.f)) continue; if (s.f === 'ce' && v.l !== 'être') continue;
        let k = j + 2, z = [[q, j, v.f, 'hyphen'], j + 1, s.f]; const p = this.at(k, 'neg')[0]; if (n) { if (!p) continue; z = [z, k, p.f]; k++; }
        yield* this.comp(k, v.l, v.p, this.gen(s.f), z, { ...o, c, inv: true, neg: !!n });
      }
    }
  }
  *imperative(i, r) {
    const n = this.is(i, 'ne', "n'"), i0 = n ? i + 1 : i, r0 = n ? [r, i, n.f] : r;
    for (const [j, q, c] of n ? this.clitics(i0, r0) : [[i0, r0, 0]]) for (const v of this.at(j, 'v', e => e.t === 'Y')) {
      let k = j + 1, z = [q, j, v.f]; if (n) { const p = this.at(k, 'neg')[0]; if (!p) continue; z = [z, k, p.f]; k++; }
      yield* this.comp(k, v.l, v.p, '', z, { c, inf: true, imp: true, neg: !!n });
      if (!n) { const m = this.is(k, 'moi', 'toi', 'vous', 'nous', 'le', 'la', 'les', 'lui'); if (m) yield* this.comp(k + 1, v.l, v.p, '', [[q, j, v.f, 'hyphen'], k, m.f], { c: 1, inf: true, imp: true }); }
    }
  }
  *question(i, r) {
    let j = i, q = r; const w = this.at(i, 'wh')[0], qu = this.is(i, 'quel', 'quelle', 'quels', 'quelles');
    if (w) {
      q = [r, i, w.f]; j++; yield [j, q]; yield* this.clause(j, q, { wh: true });
      for (const v of this.at(j, 'v', e => !'WKGY'.includes(e.t) && /^3/.test(e.p))) for (const x of this.np(j + 1, [q, j, v.f], { tonic: false, wh: false })) if (x[3] === v.p) yield* this.extras(x[0], x[1]);
      if (w.f === 'qui') yield* this.vp(j, '3s', 'ms', q);
      yield* this.inf(j, q); yield* this.np(j, q, { tonic: false }); yield* this.adjp(j, '', q); for (const n of this.at(j, 'num')) yield [j + 1, [q, j, n.f]];
    }
    for (const que of this.at(i, 'que')) yield* this.inverted(i + 1, [r, i, que.f], { wh: true });
    if (qu) { const v = this.is(i + 1, 'est', 'sont'); if (v) yield* this.np(i + 2, [[r, i, qu.f], i + 1, v.f], { tonic: false }); for (const x of this.noun(i + 1, DET[qu.f], [r, i, qu.f])) { yield* this.clause(x[0], x[1], { wh: true }); yield* this.inverted(x[0], x[1], { wh: true }); yield x; } }
    yield* this.inverted(j, q, { wh: !!w });
    const e = this.at(j, 'eq')[0]; if (e) yield* this.clause(j + 1, [q, j, e.f], { wh: !!w });
    if (!w) for (const x of this.at(i, 'qeq')) yield* this.clause(i + 1, [r, i, x.f], { wh: true });
  }
  *fragment(i, r) {
    const one = this.is(i, 'un', 'une') || this.at(i, 'num')[0]; if (one) { const q = [r, i, one.f]; yield [i + 1, q]; yield* this.pp(i + 1, q); yield* this.adjcore(i + 1, '', q); }
    const p = this.is(i, 'pas', 'non', 'toujours', 'jamais', 'plus'); if (p) yield* this.fragment(i + 1, [r, i, p.f]);
    for (const x of this.np(i, r, { neg: true, au: true })) { yield x; const m = this.is(x[0], 'aussi', 'non plus'); if (m) yield [x[0] + 1, [x[1], x[0], m.f]]; } yield* this.adjp(i, '', r); for (const x of this.noun(i, '', r)) yield x; yield* this.pp(i, r); yield* this.inf(i, r);
    for (const x of this.adv(i, r)) { yield x; yield* this.fragment(x[0], x[1]); }
  }
  *seg(i, r, d = 0) { // interjections, then a clause or a fragment, then more
    if (this.steps > 20000) return;
    const end = this.t.length; if (i === end) { yield r; return; }
    if (this.t[i].f === '|') { yield* this.seg(i + 1, r, 0); return; }
    if (d > 6) return;
    for (const e of [...this.at(i, 'int'), ...this.at(i, 'name')]) yield* this.seg(i + 1, [r, i, e.f], d + 1);
    if (d < 5) for (const c of this.at(i, 'conj')) if (i + 1 < end) yield* this.seg(i + 1, [r, i, c.f], d + 1);
    for (const g of [this.clause(i, r), this.question(i, r), this.imperative(i, r)]) for (const x of g) yield* this.tail(x[0], x[1], d);
    // an opening place or time: "Ce soir je suis fatiguée"
    for (const g of [this.time(i, r), this.pp(i, r), this.adv(i, r)]) for (const x of g) for (const y of this.clause(x[0], x[1])) yield* this.tail(y[0], y[1], d);
    for (const x of this.fragment(i, r)) { const n = this.t[x[0]]; if (!n || n.f === '|' || this.at(x[0], 'int').length || this.at(x[0], 'name').length || this.at(x[0], 'conj').length) yield* this.seg(x[0], x[1], d + 1); }
  }
  *tail(i, r, d) {
    const n = this.t[i]; if (!n || n.f === '|' || this.at(i, 'int').length || this.at(i, 'name').length || this.at(i, 'conj').length) { yield* this.seg(i, r, d + 1); return; }
    if (this.at(i, 'subj').length && !this.at(i - 1, 'v', e => THINK.includes(e.l)).length) for (const x of this.clause(i, r)) yield* this.tail(x[0], x[1], d + 1); // "Je suis prête je viens"
  }
  best() {
    let top = null, n = 0;
    for (const r of this.seg(0, null)) {
      const f = []; let cost = 0, spoken = false; for (let x = r; x; x = x[0]) { f[x[1]] = { f: x[2], hyphen: x[3] === 'hyphen' }; if (x[2] !== this.t[x[1]].f) cost++; if (x[3] === 'spoken') spoken = true; }
      if (!top || cost < top.cost) top = { cost, forms: f, spoken }; if (!cost || ++n > 40) break;
    }
    return top;
  }
}
function badJoin(t) { // elision and contraction, checked between neighbours
  for (let i = 0; i + 1 < t.length; i++) {
    const a = t[i].f, b = t[i + 1].f; if (b === '|') continue;
    const el = { je: "j'", ne: "n'", de: "d'", le: "l'", la: "l'", me: "m'", te: "t'", se: "s'", que: "qu'", 'est-ce que': "est-ce qu'", "qu'est-ce que": "qu'est-ce qu'", 'parce que': "parce qu'" };
    if (el[a] && vowel(b) && !(a === 'la' && strip(b) === 'a') && !(a === 'je' && i && lex.get(strip(t[i - 1].f))?.some(e => e.pos === 'v' && e.p === '1s'))) return [i, el[a], 'elide', a];
    if (a === 'ce' && /^(est|était|étaient)$/.test(b)) return [i, "c'", 'elide', a];
    if (a === 'si' && (b === 'il' || b === 'ils')) return [i, "s'", 'elide', a];
    if (a === "s'" && b !== 'il' && b !== 'ils' && !vowel(b)) return [i, 'se', 'full', a];
    if (a === "n'" && b === 'suis' && !t[i].new && !t[i + 1].new) continue; const full = Object.entries(el).find(([, v]) => v === a); if (full && !vowel(b)) return [i, a === "l'" ? 'le' : full[0], 'full', a];
    if (a === "c'" && !vowel(b)) return [i, 'ce', 'full', a];
    const noun = lex.get(strip(b)) || [], fem = noun.some(e => (e.pos === 'n' || e.pos === 'a') && /f/.test(e.a) && e.f === b);
    if (['ma', 'ta', 'sa'].includes(a) && vowel(b) && fem) return [i, { ma: 'mon', ta: 'ton', sa: 'son' }[a], 'mon', a];
    if (a === 'ce' && vowel(b) && noun.some(e => e.pos === 'n' && /m/.test(e.a))) return [i, 'cet', 'cet', a];
    if (a === 'cet' && !vowel(b)) return [i, 'ce', 'cet', a];
  }
}

// ---------- repairs ----------
const distance = (a, b, max) => {
  if (Math.abs(a.length - b.length) > max) return 9; let p = Array.from({ length: b.length + 1 }, (_, i) => i), pp;
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); if (pp && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); } pp = p; p = c; }
  return p[b.length];
};
const near = new Map();
function neighbours(w) {
  if (near.has(w)) return near.get(w); const s = strip(w), out = []; if (rare.has(s)) return out;
  if (s.length > 1) for (const p of ['qu', ...'jcdlmnst']) if (s.startsWith(p) && s.length > p.length + 1 && lex.has(s.slice(p.length)) && vowel(s.slice(p.length))) {
    const rest = lex.get(s.slice(p.length)); if (p !== 'j' || rest.some(e => e.p === '1s' || e.pos === 'clit')) if (p !== 'c' || /^(est|etait)$/.test(s.slice(1))) out.push([[p + "'", rest[0].f], .45]);
  }
  if (s.length >= 4) for (const [k, es] of lex) { const max = s.length >= 7 ? 2 : 1, d = distance(s, k, max); if (d <= max) out.push([[es[0].f], d === 1 ? .6 : 1.1]); }
  out.sort((a, b) => a[1] - b[1]); const r = out.slice(0, 8); near.set(w, r); return r;
}
const PAIR = { le: 'la', la: 'le', un: 'une', une: 'un', mon: 'ma', ma: 'mon', ton: 'ta', ta: 'ton', son: 'sa', sa: 'son', ce: 'cette', cet: 'cette', cette: 'ce', quel: 'quelle', quelle: 'quel' };
const T = (f, k) => ({ f, new: true, ...k });
const has = (t, pos, ok) => t && t.f !== '|' && entries(t).some(e => e.pos === pos && (!ok || ok(e)));
const onlyNoun = t => has(t, 'n') && !entries(t).some(e => ['v', 'a', 'subj', 'wh', 'ton', 'adv', 'int', 'prep', 'conj', 'neg'].includes(e.pos) && strip(e.f) === strip(t.f));
function* repairs(t, far, ctx) {
  const put = (i, n, ...x) => [...t.slice(0, i), ...x, ...t.slice(i + n)];
  const bad = t.findIndex(x => x.f !== '|' && !entries(x).length);
  if (bad >= 0) { for (const [fs, c] of neighbours(t[bad].f)) yield [put(bad, 1, ...fs.map(f => T(f))), c, { k: 'spell', a: t[bad].f, b: fs.join('') }]; return; }
  const join = badJoin(t); if (join) { const [i, f, k, a] = join; yield [put(i, 1, T(f)), .3, { k, a, b: f, n: t[i + 1].f }]; if (k === 'full' && f === 'le') yield [put(i, 1, T('la')), .3, { k, a, b: 'la', n: t[i + 1].f }]; return; }
  const lo = Math.max(0, far - 4), hi = Math.min(t.length, far + 2), neg = t.some(x => x.f === 'ne' || x.f === "n'"), finite = e => !'WKGY'.includes(e.t);
  for (let i = lo; i < hi; i++) {
    const x = t[i], nx = t[i + 1], pv = t[i - 1]; if (!x || x.f === '|') continue; const es = entries(x).filter(e => e.f === x.f || !entries(x).some(q => q.f === x.f));
    const done = new Set([x.f]);
    for (const v of SUBJ[x.f] ? [] : es.filter(e => e.pos === 'v')) {
      const g = verbs[v.l]; if (!g || v.l === 'suivre' && x.f === 'suis') continue;
      const subj = [pv, t[i - 2], t[i - 3]].map(s => s && SUBJ[s.f]).find(Boolean);
      g.P.forEach((f, p) => { if (f && !done.has(f) && (!subj || PERS[p] === subj || nx && SUBJ[nx.f] === PERS[p])) { done.add(f); } else return; });
      for (const f of [...done]) if (f !== x.f && g.P.includes(f)) yield [put(i, 1, T(f)), v.t === 'W' || v.t === 'K' ? 1 : .9, { k: v.t === 'W' ? 'inf2p' : v.t === 'K' ? 'k2p' : 'agree', a: x.f, b: f, l: v.l, s: [pv, t[i - 2], t[i - 3]].find(s => s && SUBJ[s.f])?.f }];
      if (v.t !== 'W' && g.W !== x.f && !done.has(g.W) && (has(pv, 'v') || has(pv, 'prep') || i > 1 && has(t[i - 2], 'v'))) { done.add(g.W); yield [put(i, 1, T(g.W)), 1, { k: 'p2inf', a: x.f, b: g.W, prev: pv?.f }]; }
      if (v.t !== 'K' && g.K[0] && !done.has(g.K[0]) && has(pv, 'v', e => e.l === 'avoir' || e.l === 'être')) { yield [put(i, 1, T(g.K[0])), 1.1, { k: 'p2k', a: x.f, b: g.K[0] }]; }
      if (finite(v) && (v.l === 'être' || v.l === 'avoir') && v.t === 'P') {
        if (has(nx, 'v') || has(nx, 'ne') || has(nx, 'clit')) yield [put(i, 1), 1, { k: 'extra', a: x.f, n: t.slice(i + 1).find(z => has(z, 'v'))?.f }];
        const to = v.l === 'être' ? 'avoir' : 'être', f = verbs[to].P[PERS.indexOf(v.p)], state = t.slice(i + 1).some(z => STATE.includes(entries(z)[0]?.f) || entries(z).some(e => STATE.includes(e.l) || STATE.includes(e.f)) || /^(ans|an)$/.test(z.f));
        if (f) yield [put(i, 1, T(f)), state && to === 'avoir' ? .4 : 1, { k: to === 'avoir' ? 'have' : 'be', a: x.f, b: f }];
      }
    }
    for (const a of SUBJ[x.f] ? [] : es.filter(e => e.pos === 'a' || e.pos === 'v' && e.t === 'K')) { const q = a.pos === 'a' ? adjs[a.l] : verbs[a.l]?.K; for (const f of q || []) if (f && !done.has(f)) { done.add(f); yield [put(i, 1, T(f)), q.indexOf(f) < 2 ? .85 : .95, { k: 'adj', a: x.f, b: f, noun: pv?.f, me: t.some(z => z.f === 'je' || z.f === "j'") }]; } if (STATE.includes(a.l) && a.f !== a.l) yield [put(i, 1, T(a.l)), .3, { k: 'have2', a: x.f, b: a.l }]; }
    if (PAIR[x.f] && has(x, 'det')) yield [put(i, 1, T(PAIR[x.f])), .8, { k: 'gender', a: x.f, b: PAIR[x.f], n: nx?.f }];
    if (['le', 'la', "l'", 'un', 'une'].includes(x.f) && has(nx, 'n', e => /p/.test(e.a))) yield [put(i, 1, T(/^u/.test(x.f) ? 'des' : 'les')), .85, { k: 'plural', a: x.f, b: /^u/.test(x.f) ? 'des' : 'les', n: nx.f }];
    if ((neg || t.slice(0, i).some(z => z.f === 'pas')) && ['un', 'une', 'des', 'du'].includes(x.f)) yield [put(i, 1, T('de')), .7, { k: 'negde', a: x.f }];
    if ((x.f === 'à' || x.f === 'de') && nx && ['le', 'les'].includes(nx.f)) { const f = { 'à le': 'au', 'à les': 'aux', 'de le': 'du', 'de les': 'des' }[x.f + ' ' + nx.f]; yield [put(i, 2, T(f)), .5, { k: 'contract', a: x.f + ' ' + nx.f, b: f }]; }
    for (const n of es.filter(e => e.pos === 'n')) for (const f of [n.f + 's', n.f + 'x', n.f.replace(/[sx]$/, '')]) if (f !== x.f && has(T(f), 'n')) yield [put(i, 1, T(f)), .85, { k: /[sx]$/.test(f) && f.length > n.f.length ? 'pl' : 'sg', a: x.f, b: f }];
    if (x.f === 'du' && nx && vowel(nx.f)) yield [put(i, 1, T('de'), T("l'")), .6, { k: 'art', b: "de l'", n: nx.f }];
    if (x.f === 'beaucoup' && has(nx, 'a')) yield [put(i, 1), .5, { k: 'drop', a: x.f, why: '« très » goes with a describing word. « beaucoup » goes with a verb' }];
    if (x.f === 'des' && has(pv, 'adv', e => ['beaucoup', 'trop', 'assez', 'un peu'].includes(e.f))) yield [put(i, 1, T('de')), .7, { k: 'lots', a: 'des', q: pv.f }];
    if (nx && nx.f === x.f) yield [put(i, 1), .4, { k: 'twice', a: x.f }];
    if (x.f === 'très' && nx?.f === 'beaucoup') yield [put(i, 1), .6, { k: 'drop', a: x.f, why: '« beaucoup » already means « very much », so « très » isn\'t needed' }];
    if (['le', 'la', "l'", 'un', 'une', 'de', 'à', 'en'].includes(x.f)) yield [put(i, 1), 1.3, { k: 'drop', a: x.f }];
    if (x.f === 'pas' && !neg && has(nx, 'v', finite)) yield [put(i, 2, T('ne'), nx, T('pas')), .8, { k: 'wrap', v: nx.f }];
    if ((x.f === 'non' || x.f === 'no') && has(nx, 'v', finite)) yield [put(i, 2, T('ne'), nx, T('pas')), .9, { k: 'wrap', v: nx.f }];
    // a pronoun object belongs before the verb
    const back = { moi: 'me', toi: 'te', vous: 'vous', nous: 'nous', lui: 'le', le: 'le', la: 'la', les: 'les', me: 'me', te: 'te' }[x.f];
    if (back) for (let j = i - 1; j >= Math.max(0, i - 3); j--) if (has(t[j], 'v') && !has(t[j], 'v', e => e.l === 'être')) { const y = put(i, 1); y.splice(j, 0, T(back)); yield [y, .8, { k: 'pron', a: x.f, b: back, v: t[j].f }]; break; }
    if (nx && nx.f !== '|' && !(SUBJ[x.f] && has(nx, 'v')) && !(has(x, 'a') && has(nx, 'n') || has(x, 'n') && has(nx, 'a')) && !has(x, 'wh') && !has(nx, 'wh')) yield [put(i, 2, nx, x), 1.05, { k: 'order', a: x.f, b: nx.f }];
  }
  const noSubject = !t.some(x => SUBJ[x.f]);
  for (let i = lo; i <= hi && i <= t.length; i++) {
    const nx = t[i], pv = t[i - 1], ins = f => put(i, 0, T(f));
    if (neg && !t.some(x => has(x, 'neg')) && has(pv, 'v', finite)) yield [ins('pas'), .7, { k: 'pas', v: pv.f }];
    if (onlyNoun(nx) && !has(pv, 'det') && !has(pv, 'a')) { const e = entries(nx).find(e => e.pos === 'n'), f = /f/.test(e.a), wants = has(pv, 'v', e => ['avoir', 'vouloir', 'être'].includes(e.l)); if (/p/.test(e.a)) { yield [ins('les'), 1, { k: 'art', b: 'les', n: nx.f }]; yield [ins('des'), wants ? .9 : 1.1, { k: 'art', b: 'des', n: nx.f }]; } else { yield [ins(f ? 'la' : 'le'), wants ? 1.1 : .95, { k: 'art', b: f ? 'la' : 'le', n: nx.f }]; yield [ins(f ? 'une' : 'un'), wants ? .9 : 1.15, { k: 'art', b: f ? 'une' : 'un', n: nx.f }]; } }
    if (pv && SUBJ[pv.f] && !has(nx, 'v', finite) && !has(nx, 'ne')) { const p = PERS.indexOf(SUBJ[pv.f]); if (nx) { yield [ins(verbs['être'].P[p]), .95, { k: 'nobe', b: verbs['être'].P[p] }]; if (has(nx, 'n', e => STATE.includes(e.f)) || has(nx, 'num')) yield [ins(verbs.avoir.P[p]), .7, { k: 'nohave', b: verbs.avoir.P[p] }]; } }
    if (noSubject && (has(nx, 'v', e => finite(e) && e.p === '1s') || has(nx, 'ne')) && (i === 0 || pv.f === '|' || has(pv, 'int') || has(pv, 'conj'))) yield [ins('je'), .8, { k: 'nosubj', b: 'je' }];
    if (noSubject && has(nx, 'v', e => finite(e) && e.p === '3s') && (i === 0 || pv.f === '|' || has(pv, 'int'))) { yield [ins('il'), 1.2, { k: 'nosubj', b: 'il' }]; if (/^est$/.test(nx.f)) yield [ins("c'"), .8, { k: 'nosubj', b: "c'" }]; }
    if (has(pv, 'v', e => THINK.includes(e.l)) && nx && SUBJ[nx.f]) yield [ins('que'), .7, { k: 'que' }];
    if (has(pv, 'v') && has(nx, 'det') || has(pv, 'v') && has(nx, 'name')) yield [ins('à'), 1.3, { k: 'prep', b: 'à' }];
    if (onlyNoun(nx) && has(pv, 'adv', e => ['beaucoup', 'trop', 'assez', 'un peu'].includes(e.f))) yield [ins('de'), .6, { k: 'lots', q: pv.f }];
  }
}

// ---------- answers ----------
const Q = s => `« ${s} »`;
function explain(p) {
  switch (p.k) {
    case 'spell': return strip(p.a) === strip(p.b).replace("'", '') ? `${Q(p.b)} needs its apostrophe` : `the spelling is ${Q(p.b)}`;
    case 'elide': return `before a vowel, ${Q(p.a)} shortens to ${Q(p.b)}`;
    case 'full': return `${Q(p.a)} only shortens before a vowel, so here it's ${Q(p.b)}`;
    case 'mon': return `before a vowel, ${Q(p.a)} becomes ${Q(p.b)}, even for a feminine word`;
    case 'cet': return `it's ${Q('cet')} before a masculine word starting with a vowel, and ${Q('ce')} otherwise`;
    case 'agree': return p.s ? `with ${Q(p.s)}, the verb is ${Q(p.b)}, not ${Q(p.a)}` : `the verb here is ${Q(p.b)}, not ${Q(p.a)}`;
    case 'inf2p': return `${Q(p.a)} is the dictionary form. ${p.s ? `With ${Q(p.s)}, it's` : 'Here it\'s'} ${Q(p.b)}`;
    case 'k2p': return `the present tense here is ${Q(p.b)}`;
    case 'p2inf': return `after another verb or a word like « pour », use the dictionary form: ${Q(p.b)}`;
    case 'p2k': return `after « avoir » or « être », this verb becomes ${Q(p.b)}`;
    case 'extra': return `you don't need ${Q(p.a)}${p.n ? `, because ${Q(p.n)} is already the verb` : ''}`;
    case 'have': return `French uses « avoir » here: ${Q(p.b)}, not ${Q(p.a)}`;
    case 'be': return `French uses « être » here: ${Q(p.b)}, not ${Q(p.a)}`;
    case 'have2': return `after « avoir », it stays ${Q(p.b)}`;
    case 'adj': return `the ending has to match who or what it describes: ${Q(p.b)}`;
    case 'gender': return `it's ${Q(p.b + (p.n ? ' ' + p.n : ''))}`;
    case 'plural': return `${Q(p.n)} is plural, so it's ${Q(p.b + ' ' + p.n)}`;
    case 'pl': return `more than one, so ${Q(p.b)}`;
    case 'sg': return `only one here, so ${Q(p.b)}`;
    case 'negde': return `after « ne… pas », ${Q(p.a)} becomes « de »`;
    case 'contract': return `${Q(p.a)} joins up into ${Q(p.b)}`;
    case 'lots': return `it's ${Q(p.q + ' de')}, without an article`;
    case 'twice': return `${Q(p.a)} is there twice`;
    case 'drop': return p.why || `you don't need ${Q(p.a)} here`;
    case 'wrap': return `« ne » and « pas » go around the verb: ${Q('ne ' + p.v + ' pas')}`;
    case 'pas': return `« ne » needs its partner « pas » after the verb`;
    case 'pron': return `${Q(p.b)} goes before the verb${p.a !== p.b ? `, and ${Q(p.a)} changes to ${Q(p.b)}` : ''}`;
    case 'order': return `the order is ${Q(p.b + ' ' + p.a)}`;
    case 'art': return `the noun needs a little word in front: ${Q(p.b + ' ' + p.n)}`;
    case 'nobe': return `the verb « être » is missing: ${Q(p.b)}`;
    case 'nohave': return `the verb « avoir » is missing: ${Q(p.b)}`;
    case 'nosubj': return `French needs to say who: ${Q(p.b)}`;
    case 'que': return `English can drop « that », but French keeps ${Q('que')}`;
    case 'prep': return `it needs ${Q(p.b)} here`;
  }
}
function write(t, forms, end) {
  let s = ''; t.forEach((x, i) => { if (x.f === '|') { s = s.trimEnd() + ', '; return; } const f = forms?.[i]?.f || x.f; s += (NAMES.includes(f) ? f[0].toUpperCase() + f.slice(1) : f) + (forms?.[i]?.hyphen ? '-' : f.endsWith("'") ? '' : ' '); });
  s = s.trim(); return s[0].toUpperCase() + s.slice(1) + end;
}
const parse = (t, ctx) => { if (badJoin(t) || t.some(x => x.f !== '|' && !entries(x).length)) return { far: 0 }; const p = new Parser(t, ctx), b = p.best(); return { ok: b, far: p.far }; };
const same = (a, b) => strip(a).replace(/[^a-z0-9]/g, '') === strip(b).replace(/[^a-z0-9]/g, '');

// ctx.you: 'f' or 'm' if « vous / tu » is one known person. ctx.me: 'fs' by default.
export function check(text, ctx = {}) {
  const t = read(text), end = /\?\s*$/.test(text) ? ' ?' : /!\s*$/.test(text) ? ' !' : '.';
  if (!t.length || t.length > 24) return { status: 'unsure', said: text };
  const accents = (forms) => { const o = []; t.forEach((x, i) => { const f = forms[i]?.f; if (f && x.f !== '|' && x.raw && x.raw.toLowerCase().normalize('NFC') !== f && strip(x.raw) === strip(f) && !/['-]/.test(f)) o.push(f); }); return o; };
  if (/«|»|"/.test(text)) return { status: 'unsure', said: text }; // words quoted inside a sentence
  const trails = /…|\.\.\./.test(text); // hesitations and unfinished sentences are never corrected
  const first = parse(t, ctx);
  if (first.ok) {
    const glued = t.filter(x => x.ok === false).map(x => x.f), fixed = write(t, first.ok.forms, end);
    if (glued.length) return { status: 'fix', said: text, fixed, points: glued.map(g => /'/.test(g) ? `${Q(g)} needs its apostrophe` : `it's written ${Q(g)}`), accents: accents(first.ok.forms), spoken: first.ok.spoken };
    return { status: 'good', said: text, fixed, accents: accents(first.ok.forms), spoken: first.ok.spoken };
  }
  if (trails) { const u = read(text.replace(/…|\.\.\./g, ' ')), r = parse(u, ctx); return r.ok ? { status: 'good', said: text, fixed: write(u, r.ok.forms, end), accents: [], spoken: r.ok.spoken } : { status: 'unsure', said: text }; }
  const key = t => t.map(x => x.f).join(' '), open = [{ t, c: 0, pts: [], far: first.far }], seen = new Map([[key(t), 0]]), found = []; let n = 0;
  const stop = Date.now() + 1500;
  while (open.length && n++ < 700 && Date.now() < stop) {
    let m = 0; for (let i = 1; i < open.length; i++) if (open[i].c < open[m].c) m = i; const s = open.splice(m, 1)[0];
    if (found.length && s.c > found[0].c + .06) break;
    if (s.c > 0) { const p = parse(s.t, ctx); s.far = p.far; if (p.ok) { found.push({ ...s, p: p.ok }); continue; } }
    if (s.pts.length >= 4) continue;
    for (const [nt, c, pt] of repairs(s.t, s.far, ctx)) { const k = key(nt), cost = s.c + c; if (cost > 3.2 || (seen.get(k) ?? 99) <= cost) continue; seen.set(k, cost); open.push({ t: nt, c: cost, pts: [...s.pts, pt] }); }
  }
  if (!found.length) return { status: 'unsure', said: text, unknown: t.filter(x => x.f !== '|' && !entries(x).length).map(x => x.raw) };
  const out = found.map(f => ({ fixed: write(f.t, f.p.forms, end), points: [...t.filter(x => x.ok === false).map(x => `${Q(x.f)} needs its apostrophe`), ...f.pts.map(explain)], c: f.c, spoken: f.p.spoken }));
  const words = t.filter(x => x.f !== '|').length, alt = out.find(o => !same(o.fixed, out[0].fixed));
  if (out[0].c > Math.max(1.05, words * .55) || found[0].pts.length > 2 && found[0].pts.some(p => p.k === 'order')) return { status: 'unsure', said: text };
  if (alt && alt.c - out[0].c < .06) return { status: 'unsure', said: text, maybe: [out[0].fixed, alt.fixed] };
  return { status: 'fix', said: text, ...out[0], accents: [] };
}

// Plain-English version for the player.
export function feedback(r) {
  const cap = s => s[0].toUpperCase() + s.slice(1) + (/[.!?]$/.test(s) ? '' : '.');
  if (r.status === 'good') return { title: 'I can\'t see anything to fix.', lines: [r.accents.length ? `With its accents: ${Q(r.fixed)}` : '', r.spoken ? 'That\'s how people say it out loud. In writing, « ne » goes in before the verb.' : ''].filter(Boolean) };
  if (r.status === 'fix') return { title: Q(r.fixed), lines: [...new Set(r.points)].map(cap) };
  return { title: 'I\'m not sure about this one, so I won\'t correct it.', lines: r.maybe ? [`Did you mean ${Q(r.maybe[0])} or ${Q(r.maybe[1])}?`] : r.unknown?.length ? [`I don't know ${r.unknown.map(Q).join(', ')}.`] : [] };
}
