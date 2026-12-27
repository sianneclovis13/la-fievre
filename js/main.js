import * as S from './save.js';
import * as V from './voice.js';
import { judge, tokens } from './judge.js';
import { Room } from './room.js';

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const btn = (label, cls, onclick) => el('button', { type: 'button', className: cls, onclick }, label);
const get = f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });

let scene, vocab, people, room, lastTouch = Date.now(), view = 0;

// ---------- words ----------
function french(text) {
  const p = el('p', { className: 'fr', lang: 'fr' });
  for (const [t, key] of tokens(text)) p.append(key && vocab[key] ? el('button', { type: 'button', className: 'w', onclick: () => gloss(t, key) }, t) : t);
  return p;
}
function gloss(t, key) {
  const v = vocab[key]; S.word(v.lemma, 'looked'); S.persist();
  $('#gloss-body').replaceChildren(
    el('strong', { lang: 'fr' }, t.toLowerCase() === v.lemma.toLowerCase() ? v.lemma : `${t}  (${v.lemma})`),
    el('p', {}, v.en), v.info ? el('p', { className: 'dim' }, v.info) : null,
    btn('🔊 Hear it', 'soft', () => V.speak(t, { rate: .7 })));
  $('#gloss').showModal(); V.speak(t, { rate: .7 });
}

// ---------- screen ----------
function face(who, expr) {
  const img = $('#portrait'), p = people[who];
  if (!p) { img.hidden = true; $('#stage').classList.remove('talk'); return; }
  img.src = p.portraits + (p.faces.includes(expr) ? expr : 'neutral') + '.' + p.ext; img.alt = `${p.name}, ${expr}`;
  img.hidden = false; $('#stage').classList.add('talk');
}
function panel(...kids) { const p = $('#panel'); p.replaceChildren(...kids.filter(Boolean)); p.scrollTop = 0; }
function toast(text) { const t = el('div', { className: 'toast' }, text); $('#toasts').append(t); setTimeout(() => t.remove(), 3500); }
function voiceWarning() {
  if (V.state !== 'none' || S.save.settings.mute || $('#novoice').dataset.closed) return;
  $('#novoice').hidden = false;
}

// ---------- story ----------
const st = () => S.save.scene;
function begin() {
  S.save.scene = { id: scene.id, node: scene.start, world: structuredClone(scene.world), tries: {}, notes: [], last: null };
  S.persist();
}
function go(next, node) {
  if (node) for (const w of node.fr ? new Set(tokens(node.fr).map(t => vocab[t[1]]?.lemma).filter(Boolean)) : []) S.word(w, 'seen');
  st().node = next;
  const n = scene.nodes[next];
  if (n.set) Object.assign(st().world, structuredClone(n.set));
  if (n.end && !S.save.done.includes(scene.id)) { S.save.done.push(scene.id); S.day().encounters++; }
  if (!S.persist()) storageWarning();
  show();
}
function apply(o, said) {
  if (o.flag) S.save.flags[o.flag] = true;
  for (const [who, n] of Object.entries(o.opinion || {})) {
    const p = S.save.opinion[who] ??= { score: 0, reasons: [] };
    p.score += n; p.reasons.push({ n, why: o.why });
    toast(`${people[who].name} ${n > 0 ? '+' : ''}${n}: ${o.why}`);
  }
  if (o.suspicion) { S.save.suspicion.score += o.suspicion; S.save.suspicion.reasons.push({ n: o.suspicion, why: o.why }); toast(`Suspicion +${o.suspicion}: ${o.why}`); }
  (o.prod || []).forEach(w => S.word(w, 'prod')); (o.missed || []).forEach(w => S.word(w, 'missed'));
  if (o.note) st().notes.push({ said, note: o.note });
}
function show() {
  const id = st().node, n = scene.nodes[id], me = ++view;
  V.hush(); room.setWorld(st().world); room.walking = !!n.walk; $('#stage').classList.toggle('walk', !!n.walk);
  if (n.if) return go(S.save.flags[n.if] ? n.then : n.else);
  if (n.narr) return narrate(n);
  if (n.say) { face(n.say, n.face); return panel(...line(n, n.say, me, () => go(n.next, n))); }
  if (n.choice) return choose(n);
  if (n.tiles) return tiles(n);
  if (n.type) return typed(n, id);
  if (n.walk) return walk(n);
  if (n.speak) return speakAloud(n, me);
  if (n.end) return ending();
}
function narrate(n) {
  if (n.sfx) { V.sfx(n.sfx); const s = $('#stage'); s.classList.remove('shake'); void s.offsetWidth; s.classList.add('shake'); }
  if (n.say) face(n.say, n.face); else face();
  panel(el('p', { className: 'narr' }, n.narr), el('div', { className: 'row' }, btn('Next', 'main', () => go(n.next))));
}
// Voice first, then the French, then English only on request.
function line(n, who, me, next, label = 'Next') {
  const p = people[who], base = S.save.settings.rate * (n.rate || 1);
  const words = french(n.fr), wait = btn('🔊  … tap to see the words', 'hear', () => reveal()), slot = el('div', { className: 'slot' }, wait);
  const en = el('p', { className: 'en', hidden: true }, n.en);
  const enBtn = btn('English', 'soft', () => { reveal(); en.hidden = !en.hidden; });
  let shown = false;
  const reveal = () => { if (shown) return; shown = true; slot.replaceChildren(words, n.fast ? el('p', { className: 'dim' }, 'That was meant to be too fast.') : ''); };
  const play = async rate => { const r = await V.speak(n.fr, { rate, pitch: p.pitch }); if (me !== view) return; if (r !== null) reveal(); if (r === false) voiceWarning(); };
  if (S.save.settings.mute) reveal(); else play(base);
  return [el('p', { className: 'who' }, p.name), slot, en, el('div', { className: 'row' },
    btn('🔊', 'soft', () => play(base)), btn('🐢 Slower', 'soft', () => play(base * .65)), enBtn,
    btn(label, 'main', () => shown ? next() : reveal()))];
}
function choose(n) {
  panel(el('p', { className: 'ask' }, 'What do you say?'), ...n.choice.map(o => {
    const en = el('p', { className: 'en', hidden: true }, o.en);
    return el('div', { className: 'opt' }, el('div', { className: 'optrow' },
      btn('🔊', 'soft', () => V.speak(o.fr, { rate: S.save.settings.rate })),
      Object.assign(btn(o.fr, 'pick', () => { apply(o, o.fr); go(o.next, o); }), { lang: 'fr' }),
      btn('EN', 'soft', () => en.hidden = !en.hidden)), en);
  }));
}
function tiles(n) {
  const picked = [], out = el('div', { className: 'built', lang: 'fr' }), bank = el('div', { className: 'bank', lang: 'fr' });
  const help = el('p', { className: 'en', hidden: true }, n.tiles.map((t, i) => `${t}: ${n.en[i]}`).join('  ·  '));
  const say = btn('Say it', 'main', () => {
    const text = picked.map(i => n.tiles[i]).join(' '), r = judge(n.rules, text, false);
    V.speak(text, { rate: S.save.settings.rate }).then(() => {}); apply(r, text); go(r.next);
  });
  const draw = () => {
    out.replaceChildren(...(picked.length ? picked.map((i, k) => btn(n.tiles[i], 'tile', () => { picked.splice(k, 1); draw(); })) : [el('span', { className: 'dim', lang: 'en' }, 'Tap words to build a sentence')]));
    bank.replaceChildren(...n.tiles.map((t, i) => Object.assign(btn(t, 'tile', () => { picked.push(i); draw(); }), { disabled: picked.includes(i) })));
    say.disabled = !picked.length;
  };
  draw();
  panel(el('p', { className: 'ask' }, n.prompt), out, bank, help, el('div', { className: 'row' }, btn('What do these mean?', 'soft', () => help.hidden = !help.hidden), say));
}
function typed(n, id) {
  const box = el('input', { type: 'text', lang: 'fr', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: false, maxLength: 120, placeholder: 'Je suis…' });
  box.setAttribute('aria-label', 'Your reply in French'); box.setAttribute('autocorrect', 'off');
  const hint = el('p', { className: 'en', hidden: true }, n.hint);
  const send = () => {
    const text = box.value.trim(); if (!text) { hint.hidden = false; return; }
    const r = judge(n.rules, text, true), tries = st().tries[id] = (st().tries[id] || 0) + 1;
    apply(r, text); go(r.retry && tries >= 3 ? n.giveup : r.next);
  };
  const form = el('form', { onsubmit: e => { e.preventDefault(); send(); } }, box, el('div', { className: 'row' }, btn('Hint', 'soft', () => hint.hidden = !hint.hidden), el('button', { type: 'submit', className: 'main' }, 'Say it')));
  panel(el('p', { className: 'ask' }, n.prompt), hint, form, el('p', { className: 'dim' }, 'Missing accents are fine.'));
}
function walk(n) {
  face(); let missed = false;
  const goal = () => panel(el('p', { className: 'ask' }, n.goal), el('p', { className: 'dim' }, 'On a laptop: arrow keys to walk, Enter to look.'));
  goal(); room.onMove = () => S.persist();
  room.onInteract = id => {
    if (id === n.target) { if (!missed) (n.recog || []).forEach(w => S.word(w, 'recog')); else (n.recog || []).forEach(w => S.word(w, 'missed')); return go(n.next); }
    if (id === 'porte') missed = true;
    const o = scene.objects[id], s = n.talk?.[id], me = ++view, back = () => { V.hush(); view++; face(); room.walking = true; goal(); };
    room.walking = false;
    if (s) { face('margot', s.face); return panel(...line(s, 'margot', me, back, 'Carry on')); }
    V.speak(o.fr, { rate: S.save.settings.rate });
    panel(french(o.fr), el('p', { className: 'narr' }, o.text), el('div', { className: 'row' }, btn('🔊', 'soft', () => V.speak(o.fr, { rate: .6 })), btn('Carry on', 'main', back)));
  };
}
function speakAloud(n, me) {
  face('severine', 'neutral');
  const status = el('p', { className: 'dim' }, 'The recording stays on this screen and is never saved or sent.');
  let rec, stream, url, chunks;
  const stopMic = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
  const mine = btn('▶ Me', 'soft', () => { V.hush(); new Audio(url).play().catch(() => status.textContent = 'Your phone wouldn\'t play that back. You can still carry on.'); }); mine.disabled = true;
  const record = btn('🎙 Record', 'soft', async () => {
    if (rec?.state === 'recording') return rec.stop();
    V.hush();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return status.textContent = 'This browser can\'t record. Say it to the room instead.';
    record.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (me !== view) return stopMic();
      chunks = []; rec = new MediaRecorder(stream);
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => { stopMic(); record.textContent = '🎙 Again'; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })); mine.disabled = false; status.textContent = 'Now compare: the game, then you.'; };
      rec.start(); record.textContent = '⏹ Stop'; status.textContent = 'Listening…';
      setTimeout(() => rec.state === 'recording' && rec.stop(), 8000);
    } catch { stopMic(); status.textContent = 'No microphone access. That\'s fine: say it to the room, or allow the microphone in Chrome\'s site settings.'; }
    record.disabled = false;
  });
  const play = () => V.speak(n.speak, { rate: S.save.settings.rate, pitch: .95 }).then(r => r === false && voiceWarning());
  panel(el('p', { className: 'ask' }, n.prompt), french(n.speak), el('div', { className: 'row' }, btn('🔊 Game', 'soft', play), record, mine), status,
    el('div', { className: 'row' }, btn('Carry on', 'main', () => { if (rec?.state === 'recording') rec.stop(); stopMic(); go(n.next); })));
  play();
}
function ending() {
  face('margot', 'scared');
  const notes = st().notes;
  panel(el('h2', {}, 'À suivre…'), el('p', { className: 'dim' }, 'To be continued. That\'s the end of the test scene.'),
    notes.length ? el('h3', {}, 'How your French landed') : null,
    ...notes.map(x => el('div', { className: 'note' }, el('p', { className: 'fr', lang: 'fr' }, `« ${x.said} »`), el('p', {}, x.note))),
    el('div', { className: 'row' }, btn('Save a backup file', 'soft', S.exportFile), btn('Play the scene again', 'main', replay)),
    el('p', { className: 'dim' }, 'Replaying is only here for testing. It resets the story but keeps your words and minutes.'));
}
async function replay() {
  if (!await ask('Start this scene again? Your story choices reset. Your words and minutes stay.', 'Start again')) return;
  const s = S.save; s.flags = {}; s.opinion = {}; s.suspicion = { score: 0, reasons: [] }; s.done = [];
  begin(); show();
}

// ---------- menu ----------
function ask(text, yes) {
  const d = $('#ask'); $('#ask-text').textContent = text; $('#ask-yes').textContent = yes; d.returnValue = ''; d.showModal();
  return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'yes'), { once: true }));
}
function storageWarning() { $('#nosave').hidden = false; }
function mute(on) { S.save.settings.mute = on; if (on) V.hush(); $('#mute').textContent = on ? '🔇' : '🔊'; $('#mute').setAttribute('aria-label', on ? 'Turn sound on' : 'Mute'); $('#novoice').hidden = true; S.persist(); }
function menu() {
  const s = S.save, days = Object.values(s.days), ws = Object.values(s.words), sum = days.reduce((a, d) => a + d.seconds, 0);
  const reasons = o => o?.reasons.length ? o.reasons.map(r => `${r.n > 0 ? '+' : ''}${r.n} ${r.why}`).join('; ') : 'No reasons yet';
  $('#stats').replaceChildren(
    el('p', {}, `Margot's opinion: ${s.opinion.margot?.score ?? 0}`), el('p', { className: 'dim' }, reasons(s.opinion.margot)),
    el('p', {}, `Suspicion: ${s.suspicion.score}`), el('p', { className: 'dim' }, reasons(s.suspicion)),
    el('p', {}, `Active minutes: ${Math.round(sum / 60)}`),
    el('p', {}, `Words recognised: ${ws.filter(w => w.recog.length).length}. Words produced: ${ws.filter(w => w.prod.length).length}. Known: ${ws.filter(S.known).length}`),
    el('p', { className: 'dim' }, 'A word is known once you\'ve produced it on 3 different days.'));
  $('#rate').value = s.settings.rate; $('#io').textContent = ''; $('#menu').showModal();
}
async function importFile(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch { return $('#io').textContent = 'That file couldn\'t be read, so nothing was changed.'; }
  try { d = S.check(d); if (d.scene && !scene.nodes[d.scene.node]) throw new Error('That backup doesn\'t match this version of the game, so nothing was changed.'); }
  catch (err) { return $('#io').textContent = err.message; }
  if (!await ask(`Load the backup from ${d.saved ? new Date(d.saved).toLocaleString('en-GB') : 'an unknown date'}? It replaces the progress on this device.`, 'Load it')) return;
  if (!S.replaceWith(d)) storageWarning();
  $('#menu').close(); mute(S.save.settings.mute); if (!st()) begin(); start();
}
function start() { $('#title').hidden = true; $('#game').hidden = false; room.path = []; show(); }

async function boot() {
  S.load();
  [scene, vocab, people] = await Promise.all([get('data/scene-chambre.json'), get('data/vocab.json'), get('data/characters.json')]);
  room = new Room($('#room'));
  if (st() && !scene.nodes[st().node]) S.save.scene = null; // the scene changed between versions; words and minutes stay
  for (const p of Object.values(people)) for (const f of p.faces) new Image().src = p.portraits + f + '.' + p.ext;
  const play = $('#play'); play.disabled = false; play.textContent = st() ? 'Carry on' : 'Begin';
  play.onclick = () => { navigator.storage?.persist?.(); if (!st()) begin(); start(); };
  $('#mute').onclick = () => mute(!S.save.settings.mute); $('#menu-btn').onclick = menu;
  $('#export').onclick = () => { S.persist(); S.exportFile(); $('#io').textContent = 'Backup saved to your downloads.'; };
  $('#import').onchange = importFile;
  $('#rate').onchange = e => { S.save.settings.rate = +e.target.value; S.persist(); V.speak('Bonjour, Mademoiselle.', { rate: +e.target.value }); };
  $('#novoice-close').onclick = () => { $('#novoice').hidden = true; $('#novoice').dataset.closed = 1; };
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
  $('#mute').textContent = S.save.settings.mute ? '🔇' : '🔊';
  if (S.problem === 'unreadable') $('#title-msg').textContent = 'Your saved progress couldn\'t be read. A copy has been kept. If you have a backup file, begin, then load it from the menu.';
  if (S.problem === 'storage') storageWarning();
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => lastTouch = Date.now(), true);
  setInterval(() => { // active minutes only: page visible and used within the last minute
    if ($('#game').hidden || document.hidden || Date.now() - lastTouch > 60000) return;
    S.day().seconds++; if (S.day().seconds % 5 === 0) S.persist();
  }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { V.hush(); if (!$('#game').hidden) S.persist(); } });
}
boot().catch(() => { $('#title-msg').textContent = 'The game couldn\'t load. Check your connection and refresh. Your progress is safe.'; });
