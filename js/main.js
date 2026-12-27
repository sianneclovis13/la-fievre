import * as S from './save.js';
import * as V from './voice.js';
import * as Carnet from './carnet.js';
import * as Soir from './soir.js';
import { judge, plain } from './judge.js';
import { init as initFrench, check, feedback } from './french.js';
import { Room } from './room.js';
import { $, el, btn, row, D, french, fresh, current, panel, toast, face, overlay, line, option, voiceWarning, ask, seen, nb } from './ui.js';

const get = f => fetch(f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const PLACE = { chambre: 'la chambre', jardin: 'le jardin', village: 'le village' }, NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
let room, mode = 'title', lastTouch = Date.now();
const st = () => S.save.scene;

// ---------- story state ----------
const dayNow = () => st()?.day || 1, dayInfo = n => D.days.find(d => d.day === n), over = () => !!st() && !!D.nodes[st().node].end;
const following = () => dayInfo(dayNow() + 1), opens = () => !!following() && S.today() > (S.save.ended[dayNow()] || ''); // a new day opens on the next real date
const KEPT = ['flags', 'opinion', 'suspicion', 'done', 'clues', 'questions', 'once'];
function begin(n = 1) {
  const d = dayInfo(n); S.save.start = { day: n, state: structuredClone(Object.fromEntries(KEPT.map(k => [k, S.save[k]]))) }; // lets a day be replayed for testing
  for (const k of Object.keys(S.save.ended)) if (+k >= n) delete S.save.ended[k];
  S.save.scene = { id: 'jour' + n, day: n, node: d.start, world: structuredClone(d.world), tries: {}, notes: [], back: null, walk: null }; S.persist();
}
const each = x => x === undefined ? [] : [].concat(x);
function cond(c) {
  if (!c) return true; if (typeof c === 'string') return !!S.save.flags[c];
  const w = mode === 'soir' ? Soir.world() : st()?.world || {}, op = who => S.save.opinion[who]?.score ?? 0, has = f => !!S.save.flags[f];
  return each(c.flag).every(has) && !each(c.noflag).some(has) && (!c.any || c.any.some(has)) && (!c.day || mode !== 'soir' && dayNow() === c.day) && (!c.clue || !!S.save.clues[c.clue]) && (!c.noclue || !S.save.clues[c.noclue]) && (!c.time || w.time === c.time)
    && (!c.who || !!w[c.who]) && (!c.noone || !w[c.noone]) && (!c.cold || op('margot') < 0) && (!c.cat || !!S.save.soir.cat) && (!c.op || (c.ge ? op(c.op[0]) >= c.op[1] : op(c.op[0]) <= c.op[1]));
}
function effects(o, key) { // flags always follow what happened; each choice or moment only scores once
  for (const f of each(o.unflag)) delete S.save.flags[f];
  for (const f of each(o.flag)) { S.save.flags[f] = true; if (f === 'chat_met') S.save.soir.cat ||= S.today(); }
  if (o.clue) Carnet.find(o.clue);
  if (S.save.once[key]) return; let used = false;
  for (const [who, n] of Object.entries(o.opinion || {})) if (n) { used = true; const p = S.save.opinion[who] ??= { score: 0, reasons: [] }; p.score += n; p.reasons.push({ n, why: o.why }); toast(`${D.people[who].name} ${n > 0 ? '+' : ''}${n}: ${o.why}`); }
  if (o.suspicion) { used = true; const why = o.swhy || o.why; S.save.suspicion.score = Math.max(0, S.save.suspicion.score + o.suspicion); S.save.suspicion.reasons.push({ n: o.suspicion, why }); toast(`Suspicion ${o.suspicion > 0 ? '+' : ''}${o.suspicion}: ${why}`); }
  (o.prod || []).forEach(w => S.word(w, 'prod'));
  if (used) S.save.once[key] = 1;
}
function go(next) {
  const s = st(), was = D.nodes[s.node]; if (!was.choice && !was.walk) effects(was, s.node);
  if (was.recap) s.notes = [];
  s.node = next === '@back' ? s.back : next === '@walk' ? s.walk : next;
  const n = D.nodes[s.node];
  if (n.set) Object.assign(s.world, structuredClone(n.set));
  s.world.noRibbon = !!S.save.flags.took_ruban; s.world.noPaper = !!S.save.flags.took_journal; s.world.noPage2 = !!S.save.flags.took_page2;
  if (n.walk) s.walk = s.back = s.node; if (n.hub) s.back = s.node;
  if (n.recap && !S.save.done.includes(s.node)) { S.save.done.push(s.node); S.day().encounters++; }
  if (n.last || n.end) S.save.ended[dayNow()] ??= S.today();
  if (!S.persist()) $('#nosave').hidden = false;
  show();
}
function show() {
  const s = st(), id = s.node, n = D.nodes[id]; fresh();
  if (n.if) return go(cond(n.if) ? n.then : n.else);
  room.setWorld(s.world); room.walking = !!n.walk; $('#stage').classList.toggle('walk', !!n.walk); $('#where').textContent = `Jour ${dayNow()} · ${PLACE[s.world.place || 'chambre']}`;
  if (n.letter) { overlay(Carnet.paper(n)); return panel(...line(n, null, () => go(n.next))); }
  if (n.narr) return narrate(n);
  if (n.say) { face(n.say, n.face); return panel(...line(n, n.say, () => go(n.next))); }
  if (n.choice) return n.hub ? hub(n, id) : choose(n, id);
  if (n.tiles) return tiles(n, id);
  if (n.type) return typed(n, id);
  if (n.walk) return walk(n);
  if (n.speak) return speakAloud(n);
  if (n.recap) return recap(n);
  if (n.end) return finished();
}
function narrate(n) {
  if (n.sfx) { V.sfx(n.sfx); if (n.sfx !== 'knock' && n.sfx !== 'bell') { const g = $('#stage'); g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); } }
  if (n.say) face(n.say, n.face); else face();
  const p = el('p', { className: 'narr' }); n.narr.split('*').forEach((t, i) => p.append(i % 2 ? el('em', {}, t) : t)); // *word* is emphasis
  panel(p, row(btn('Next', 'main', () => go(n.next))));
}
function take(o, id) {
  effects(o, id + ':' + o.fr); if (o.note) st().notes.push({ said: o.fr, note: o.note }); if (!o.act) seen(o.fr); go(o.next);
}
const options = (n, id) => n.choice.filter(o => cond(o.when) && !(o.hide && S.save.flags[o.hide])).map(o => option(o, () => take(o, id)));
function choose(n, id) { const acts = n.choice.some(o => o.act); panel(el('p', { className: 'ask' }, n.prompt || (acts ? 'What do you do?' : 'What do you say?')), ...options(n, id)); }
function hub(n, id) {
  face(n.hub, n.face); const clues = Object.keys(S.save.clues), qs = S.save.questions;
  const back = () => { fresh(); hub(n, id); }, find = (kind, key) => (n.react && D.clues[kind][n.react]?.[key]) || D.clues[kind][n.hub]?.[key];
  panel(el('p', { className: 'ask' }, n.prompt), ...options(n, id),
    clues.length || qs.length ? el('div', { className: 'bank' }, clues.length ? btn('📓 Show something', 'soft', () => { fresh();
      panel(el('p', { className: 'ask' }, 'What do you show?'), el('div', { className: 'clues' }, ...clues.map(c => el('button', { type: 'button', className: 'clue', onclick: () => how(c) }, Carnet.picture(c), el('span', { lang: 'fr' }, D.clues.clues[c].fr)))), row(btn('Back', 'soft', back))); }) : null,
      qs.length ? btn('❓ Ask a question', 'soft', () => { fresh(); panel(el('p', { className: 'ask' }, 'What do you ask?'), ...qs.map(q => option(D.clues.questions[q], () => { seen(D.clues.questions[q].fr); go(find('ask', q) || D.clues.nothing[n.hub]); })), row(btn('Back', 'soft', back))); }) : null) : null);
  const how = c => { fresh(); panel(el('div', { className: 'held' }, Carnet.picture(c), el('p', { className: 'ask' }, 'You hold it out. What do you say?')), ...D.clues.show.map(o => option(o, () => { seen(o.fr); go(find('react', c)?.[o.how] || D.clues.nothing[n.hub]); })), row(btn('Back', 'soft', back))); };
}

// ---------- your own French ----------
// The story follows what you meant (the repaired sentence); the notes at the end follow the whole-sentence checker.
function said(n, id, text, isTyped) {
  const r = check(text, { you: n.you || 'f' }), meant = r.status === 'fix' ? r.fixed : text, rule = judge(n.rules, isTyped ? meant : meant.replace(/[.!?]/g, '').replace(/^./, c => c.toLowerCase()), isTyped);
  const tries = st().tries[id] = (st().tries[id] || 0) + 1;
  st().notes.push({ said: text, typed: true, you: n.you || 'f', means: rule.means });
  const well = o => r.status === 'good' ? o : { ...o, prod: [] }; effects(well(rule), id + ':' + rule.next); seen(meant);
  (n.also || []).forEach((a, i) => { if (new RegExp(a.match, 'u').test(plain(meant))) effects(well(a), `${id}:also${i}`); });
  go(rule.retry && tries >= 3 ? n.giveup : rule.next);
}
function tiles(n, id) {
  const picked = [], out = el('div', { className: 'built', lang: 'fr' }), bank = el('div', { className: 'bank', lang: 'fr' });
  const help = el('p', { className: 'en', hidden: true }, n.tiles.map((t, i) => `${t}: ${n.en[i]}`).join('  ·  ')); face();
  const say = btn('Say it', 'main', () => said(n, id, picked.map(i => n.tiles[i]).join(' '), false));
  const draw = () => {
    out.replaceChildren(...(picked.length ? picked.map((i, k) => btn(n.tiles[i], 'tile', () => { picked.splice(k, 1); draw(); })) : [el('span', { className: 'dim', lang: 'en' }, 'Tap words to build a sentence')]));
    bank.replaceChildren(...n.tiles.map((t, i) => Object.assign(btn(t, 'tile', () => { picked.push(i); draw(); }), { disabled: picked.includes(i) }))); say.disabled = !picked.length;
  };
  draw(); panel(el('p', { className: 'ask' }, n.prompt), out, bank, help, row(btn('What do these mean?', 'soft', () => help.hidden = !help.hidden), say));
}
function typed(n, id) {
  const box = el('input', { type: 'text', lang: 'fr', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: false, maxLength: 120, placeholder: n.placeholder || 'Je suis…' });
  box.setAttribute('aria-label', 'Your reply in French'); box.setAttribute('autocorrect', 'off');
  const hint = el('p', { className: 'en', hidden: true }, n.hint), send = () => { const text = box.value.trim(); if (!text) { hint.hidden = false; return; } said(n, id, text, true); };
  panel(el('p', { className: 'ask' }, n.prompt), hint, el('form', { onsubmit: e => { e.preventDefault(); send(); } }, box, row(btn('Hint', 'soft', () => hint.hidden = !hint.hidden), el('button', { type: 'submit', className: 'main' }, 'Say it'))), el('p', { className: 'dim' }, 'Missing accents are fine.'));
}
function note(x) {
  if (!x.typed) return el('div', { className: 'note' }, el('p', { className: 'fr', lang: 'fr' }, `« ${x.said} »`), el('p', {}, x.note));
  const f = feedback(check(x.said, { you: x.you || 'f' }));
  return el('div', { className: 'note' }, el('p', { className: 'dim' }, 'You said'), el('p', { className: 'fr', lang: 'fr' }, x.said), el('p', { className: 'ask' }, nb(f.title)), ...f.lines.map(l => el('p', {}, nb(l))), x.means ? el('p', { className: 'dim' }, nb(x.means)) : null);
}
function recap(n) {
  face(); const notes = st().notes;
  panel(el('h2', { lang: 'fr' }, n.last ? 'À suivre…' : n.title), notes.length ? el('h3', {}, 'How your French landed') : el('p', {}, 'Nothing to report.'), ...notes.map(note),
    row(btn(n.last ? 'End the day' : 'Carry on', 'main', () => go(n.next))));
}
function finished() {
  face(); panel(el('h2', { lang: 'fr' }, `Fin du jour ${dayNow()}`), el('p', {}, !following() ? `Day ${NUMBER[dayNow()]} is over. Day ${NUMBER[dayNow() + 1]} is still being written.` : opens() ? `Day ${NUMBER[dayNow() + 1]} is ready when you are.` : `Day ${NUMBER[dayNow()]} is over. Day ${NUMBER[dayNow() + 1]} opens tomorrow, and it will wait for you.`), el('p', { className: 'dim' }, 'Not ready for sleep? Soir mode is quiet, and nothing bad can happen there.'),
    following() && !opens() ? btn(`Open day ${NUMBER[dayNow() + 1]} now (for testing)`, 'soft', nextDay) : null,
    row(btn('🌙 Soir mode', 'soft', openSoir), opens() ? btn('Title page', 'soft', title) : null, opens() ? btn(`Begin day ${NUMBER[dayNow() + 1]}`, 'main', nextDay) : btn('Title page', 'main', title)));
}

// ---------- walking about ----------
export function look(id, place, back, soir) { // describe a thing: the first description that fits
  const v = (D.places[place][id] || []).find(v => cond(v.when) && !(soir && v.go)); if (!v) return back();
  face(); fresh(); panel(...line(v, null, () => v.go && !soir ? go(v.go) : back(), v.go && !soir ? 'Next' : 'Carry on'));
}
function walk(n) {
  face(); let first = true; const s = st();
  const goal = () => { fresh(); face(); room.walking = true; panel(el('p', { className: 'ask' }, n.goal), el('p', { className: 'dim' }, 'Tap the floor to walk, or tap a thing to look at it. On a laptop: arrow keys, then Enter.')); };
  goal(); room.onMove = () => S.persist();
  room.onInteract = id => {
    if (id === n.target) { if (first) (n.recog || []).forEach(w => S.word(w, 'recog')); return go(n.next); }
    first = false; room.walking = false; const t = n.talk?.[id];
    if (t) { fresh(); face(t.who || 'margot', t.face); return panel(...line(t, t.who || 'margot', goal, 'Carry on')); }
    if (id === 'margot' && n.free) return go('hub_m'); if (n.people?.[id]) return go(n.people[id]);
    look(id, s.world.place || 'chambre', goal);
  };
}
function speakAloud(n) {
  face('severine', 'neutral'); const me = fresh(), status = el('p', { className: 'dim' }, 'The recording stays on this screen and is never saved or sent.'); let rec, stream, url, chunks;
  const stopMic = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
  const mine = btn('▶ Me', 'soft', () => { V.hush(); new Audio(url).play().catch(() => status.textContent = 'Your phone wouldn\'t play that back. You can still carry on.'); }); mine.disabled = true;
  const record = btn('🎙 Record', 'soft', async () => {
    if (rec?.state === 'recording') return rec.stop(); V.hush();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return status.textContent = 'This browser can\'t record. Say it to the room instead.';
    record.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true }); if (!current(me)) return stopMic();
      chunks = []; rec = new MediaRecorder(stream); rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => { stopMic(); record.textContent = '🎙 Again'; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })); mine.disabled = false; status.textContent = 'Now compare: the game, then you.'; };
      rec.start(); record.textContent = '⏹ Stop'; status.textContent = 'Listening…'; setTimeout(() => rec.state === 'recording' && rec.stop(), 8000);
    } catch { stopMic(); status.textContent = 'No microphone access. That\'s fine: say it to the room, or allow the microphone in Chrome\'s site settings.'; }
    record.disabled = false;
  });
  const play = () => V.speak(n.speak, { rate: S.save.settings.rate, pitch: .95 }).then(r => r === false && voiceWarning());
  panel(el('p', { className: 'ask' }, n.prompt), french(n.speak), row(btn('🔊 Game', 'soft', play), record, mine), status, row(btn('Carry on', 'main', () => { if (rec?.state === 'recording') rec.stop(); stopMic(); go(n.next); }))); play();
}

// ---------- starting check: Le médecin ----------
function medecin() {
  mode = 'medecin'; enter('Le médecin'); room.setWorld({ place: 'chambre', time: 'morning', player: [6, 6] }); room.walking = false; const items = D.medecin.items, res = [];
  const ask1 = i => {
    fresh(); face(); if (i === items.length) return done(); const q = items[i], head = el('p', { className: 'dim' }, `${i + 1} of ${items.length}`), next = r => { res.push(r); ask1(i + 1); };
    if (q.t === 'listen') { const play = () => V.speak(q.fr, { rate: .8 }).then(r => r === false && voiceWarning()); panel(head, el('p', { className: 'ask' }, 'What did you hear?'), row(btn('🔊 Play it again', 'soft', play)), ...q.options.map((o, k) => btn(o, 'pick', () => next(k === q.a ? 1 : 0))), btn('I don\'t know', 'soft', () => next(0))); play(); }
    else panel(head, el('p', { className: 'ask' }, `Say this out loud in French: « ${q.en} »`), el('p', {}, 'How did it go?'), btn('I said it easily', 'pick', () => next(2)), btn('I got something out', 'pick', () => next(1)), btn('I don\'t know', 'soft', () => next(0)));
  };
  const done = () => {
    const L = items.map((q, i) => [q, res[i]]).filter(x => x[0].t === 'listen'), P = items.map((q, i) => [q, res[i]]).filter(x => x[0].t === 'say');
    S.save.tests.baseline = { date: S.today(), listening: L.reduce((a, x) => a + x[1], 0), of: L.length, speaking: P.map(x => x[1]) }; S.persist();
    panel(el('h2', {}, 'All done'), el('p', {}, `Listening: ${S.save.tests.baseline.listening} of ${L.length}. This is only a starting point to compare with later. Some of it was meant to be too hard.`), el('h3', {}, 'What they were'),
      ...items.map((q, i) => el('div', { className: 'note' }, french(q.fr), el('p', {}, q.t === 'listen' ? q.options[q.a] : q.en), btn('🔊', 'soft', () => V.speak(q.fr, { rate: .7 })))), row(btn('Title page', 'main', title)));
  };
  panel(el('p', {}, 'Twelve short questions, about 5 minutes, mostly listening and speaking. There are no hints, « I don\'t know » is always fine, and nothing here affects the story.'), el('p', { className: 'dim' }, 'You need the sound on.'), row(btn('Not now', 'soft', title), btn('Start', 'main', () => ask1(0))));
}

// ---------- screens ----------
function enter(label) { $('#title').hidden = true; $('#game').hidden = false; $('#where').textContent = label; $('#carnet-btn').hidden = mode !== 'story'; room.path = []; room.want = null; }
function openStory() { navigator.storage?.persist?.(); mode = 'story'; if (!st()) begin(); else if (over() && opens()) begin(dayNow() + 1); enter(`Jour ${dayNow()}`); show(); }
function nextDay() { mode = 'story'; begin(dayNow() + 1); $('#menu').close(); enter(`Jour ${dayNow()}`); show(); }
function openSoir() { mode = 'soir'; enter('Soir'); Soir.open(room, { exit: title, look }); }
function title() {
  fresh(); V.crackle(false); mode = 'title'; $('#game').hidden = true; $('#title').hidden = false; room.walking = false;
  $('#play').textContent = !st() ? 'Begin the story' : !over() ? 'Continue the story' : opens() ? `Begin day ${NUMBER[dayNow() + 1]}` : `Day ${NUMBER[dayNow()]} is finished`; $('#med-btn').hidden = !!S.save.tests.baseline;
}
function mute(on) { S.save.settings.mute = on; if (on) { V.hush(); V.crackle(false); } $('#mute').textContent = on ? '🔇' : '🔊'; $('#mute').setAttribute('aria-label', on ? 'Turn sound on' : 'Mute'); $('#novoice').hidden = true; S.persist(); }
function menu() {
  const s = S.save, days = Object.values(s.days), ws = Object.values(s.words), sum = days.reduce((a, d) => a + d.seconds, 0), t = S.day();
  const why = o => o?.reasons.length ? el('ul', { className: 'dim' }, ...o.reasons.map(r => el('li', {}, `${r.n > 0 ? '+' : ''}${r.n} ${r.why}`))) : el('p', { className: 'dim' }, 'No reasons yet');
  $('#stats').replaceChildren(...[...new Set(['margot', ...Object.keys(s.opinion)])].flatMap(w => [el('p', {}, `${D.people[w].name}'s opinion: ${s.opinion[w]?.score ?? 0}`), why(s.opinion[w])]), el('p', {}, `Suspicion: ${s.suspicion.score}`), why(s.suspicion),
    el('p', {}, `Active minutes: ${Math.round(sum / 60)} (${Math.round(t.seconds / 60)} today). Today ${S.counts(t) ? 'counts' : 'doesn\'t count yet'}.`),
    el('p', {}, `Words recognised: ${ws.filter(w => w.recog.length).length}. Words produced: ${ws.filter(w => w.prod.length).length}. Known: ${ws.filter(S.known).length}`), el('p', { className: 'dim' }, 'A word is known once you\'ve produced it on 3 different days.'));
  $('#again').hidden = !(s.start?.day > 1 && s.start.day === dayNow()); $('#again').textContent = `Play day ${NUMBER[dayNow()]} again (for testing)`;
  $('#early').hidden = !(over() && following() && !opens()); $('#early').textContent = `Open day ${NUMBER[dayNow() + 1]} now (for testing)`; $('#rate').value = s.settings.rate; $('#io').textContent = ''; $('#menu').showModal();
}
async function importFile(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; let d;
  try { d = JSON.parse(await f.text()); } catch { return $('#io').textContent = 'That file couldn\'t be read, so nothing was changed.'; }
  try { d = S.check(d); if (d.scene && !D.nodes[d.scene.node]) throw new Error('That backup doesn\'t match this version of the game, so nothing was changed.'); } catch (err) { return $('#io').textContent = err.message; }
  if (!await ask(`Load the backup from ${d.saved ? new Date(d.saved).toLocaleString('en-GB') : 'an unknown date'}? It replaces the progress on this device.`, 'Load it')) return;
  if (!S.replaceWith(d)) $('#nosave').hidden = false; tidyScene(); $('#menu').close(); mute(S.save.settings.mute); title();
}
async function restart() {
  if (!await ask('Play day one again from the start? Your story choices, clues and opinions reset. Your words, minutes and everything in Soir mode stay.', 'Start again')) return;
  Object.assign(S.save, { flags: {}, opinion: {}, suspicion: { score: 0, reasons: [] }, done: [], clues: {}, questions: [], once: {}, ended: {} }); begin(); $('#menu').close(); openStory();
}
async function again() {
  const { day, state } = S.save.start; if (!await ask(`Play day ${NUMBER[day]} again from the start? Everything from the days before stays, and so do your words, minutes and Soir mode.`, 'Start again')) return;
  Object.assign(S.save, structuredClone(state)); begin(day); $('#menu').close(); openStory();
}
function tidyScene() { // bring an older save up to date
  const s = st(); if (!s) return; s.day ||= 1; s.world.place ||= 'chambre'; s.world.time ||= 'morning'; s.back ||= s.walk ||= D.nodes[s.node].walk ? s.node : null;
  if (D.nodes[s.node].end || D.nodes[s.node].last) S.save.ended[s.day] ??= Object.keys(S.save.days).filter(k => S.save.days[k].encounters).sort().at(-1) || S.today();
}
async function boot() {
  S.load(); const [days, clues, places, soir, med, vocab, people, lexicon] = await Promise.all(['days', 'clues', 'places', 'soir', 'medecin', 'vocab', 'characters', 'lexicon'].map(f => get(`data/${f}.json`)));
  const scenes = await Promise.all(days.flatMap(d => d.scenes).map(f => get(`data/${f}.json`)));
  Object.assign(D, { days, nodes: Object.assign({}, ...scenes.map(x => x.nodes)), clues, places, soir, medecin: med, vocab, people }); initFrench(lexicon); room = new Room($('#room'));
  if (st() && !D.nodes[st().node]) { S.keepCopy(); S.save.scene = null; }
  tidyScene();
  for (const p of Object.values(people)) for (const f of p.faces) new Image().src = p.portraits + f + '.' + p.ext;
  title(); $('#play').disabled = $('#soir-btn').disabled = $('#med-btn').disabled = false;
  $('#play').onclick = openStory; $('#soir-btn').onclick = openSoir; $('#med-btn').onclick = medecin; $('#home').onclick = title; $('#carnet-btn').onclick = Carnet.open; $('#restart').onclick = restart; $('#again').onclick = again; $('#early').onclick = nextDay;
  $('#mute').onclick = () => mute(!S.save.settings.mute); $('#menu-btn').onclick = $('#menu-title').onclick = menu;
  $('#export').onclick = () => { S.persist(); S.exportFile(); $('#io').textContent = 'Backup saved to your downloads.'; }; $('#import').onchange = importFile;
  $('#rate').onchange = e => { S.save.settings.rate = +e.target.value; S.persist(); V.speak('Bonjour, Mademoiselle.', { rate: +e.target.value }); };
  $('#novoice-close').onclick = () => { $('#novoice').hidden = true; $('#novoice').dataset.closed = 1; };
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); })); $('#mute').textContent = S.save.settings.mute ? '🔇' : '🔊';
  if (S.problem === 'unreadable') $('#title-msg').textContent = 'Your saved progress couldn\'t be read. A copy has been kept. If you have a backup file, load it from the menu.';
  if (S.problem === 'storage') $('#nosave').hidden = false;
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => lastTouch = Date.now(), true);
  setInterval(() => { if (mode === 'title' || document.hidden || Date.now() - lastTouch > 60000) return; const d = S.day(); d.seconds++; if (d.seconds % 5 === 0) S.persist(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { V.hush(); V.crackle(false); if (mode !== 'title') S.persist(); } });
}
boot().catch(e => { console.error(e); $('#title-msg').textContent = 'The game couldn\'t load. Check your connection and refresh. Your progress is safe.'; });
