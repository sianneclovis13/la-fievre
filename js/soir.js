// Soir mode: cosy, optional, never touches the story. Everything it saves lives in save.soir and the shared day log.
import * as S from './save.js';
import * as V from './voice.js';
import { $, el, btn, row, D, french, gloss, fresh, current, panel, face, overlay, line, option } from './ui.js';
let room, api, w;
const me = () => S.save.soir, evening = () => S.today(new Date(Date.now() - 4 * 3600e3)); // after midnight is still the same evening
const pick = a => a[Math.floor(Math.random() * a.length)], catName = () => me().catName || 'Le chat';
export const world = () => w || {};
const did = () => { S.day().soir = true; S.persist(); };
const recent = () => { const d = S.save.days, k = Object.keys(d).sort().reverse().find(k => d[k].seen?.length); return k ? d[k].seen : []; };
const echo = () => { const e = recent().map(l => D.soir.echo[l]).filter(Boolean); return e.length ? pick(e) : null; };

export function open(r, a) {
  room = r; api = a; const done = me().tidied === evening();
  w = { place: 'chambre', time: 'soir', player: [6, 7], chat: me().cat ? [5, 5] : null, blanket: me().rows.map(x => D.soir.colours.find(c => c[0] === x.colour)[2]), things: done ? [] : D.soir.tidy.map(t => ({ ...t })) };
  room.pos = [6, 7]; room.setWorld(w); room.onMove = null; home();
}
function home() {
  fresh(); V.crackle(false); face(); room.walking = true; $('#stage').classList.add('walk');
  room.onInteract = id => {
    const t = w.things.find(t => t.id === id); if (t) return tidy(t);
    const f = { bureau: diary, livre: stories, lit: stories, panier: crochet, feu: fire, fenetre: windowSeat, chat: cat }[id]; room.walking = false; f ? f() : api.look(id, 'chambre', home, true);
  };
  const b = (fr, en, f) => el('button', { type: 'button', className: 'cosy', onclick: () => { room.walking = false; f(); } }, el('b', { lang: 'fr' }, fr), el('span', {}, en));
  panel(el('p', { className: 'ask' }, 'The day is over. What do you fancy?'), el('div', { className: 'cosies' },
    b('Le journal', 'Write one line', diary), b('Une histoire', 'A bedtime story', stories), me().cat && b(catName(), 'The cat', cat), b('La laine', 'The blanket', crochet), b('Le feu', 'Sit by the fire', fire), b('La fenêtre', 'Look outside', windowSeat), S.save.flags.heard_pas_encore && b('Le bouc', 'See what he\'s up to', goat)),
    w.things.length ? el('p', { className: 'dim' }, 'There are a few things on the floor, if you feel like tidying. Tap them.') : null, row(btn('Goodnight', 'main', api.exit)));
}
const back = () => btn('Back to the room', 'soft', home);
const words = () => { const l = recent().filter(l => Object.values(D.vocab).some(v => v.lemma === l && v.info)).sort(() => Math.random() - .5).slice(0, 6);
  return l.length ? el('div', { className: 'bank' }, ...l.map(x => { const k = Object.keys(D.vocab).find(k => D.vocab[k].lemma === x); return Object.assign(btn(x, 'tile', () => gloss(k, k)), { lang: 'fr' }); })) : null; };

function diary() {
  fresh(); face(); const old = me().diary, now = old.find(d => d.date === evening());
  const box = el('textarea', { lang: 'fr', maxLength: 200, rows: 2, placeholder: pick(D.soir.diary), value: now?.text || '' }); box.setAttribute('aria-label', 'Your diary line, in French');
  const starters = el('div', { className: 'bank', lang: 'fr' }, ...D.soir.diary.map(s => btn(s, 'tile', () => { box.value = (box.value ? box.value.trim() + ' ' : '') + s.replace('…', ' '); box.focus(); })));
  const w = words();
  panel(el('p', { className: 'ask' }, 'One line about today, in French. Nobody corrects a diary.'), box, starters, w ? el('p', { className: 'dim' }, 'Words from today:') : null, w,
    row(back(), btn('Write it down', 'main', () => { const text = box.value.trim(); if (!text) return box.focus(); if (now) now.text = text; else old.push({ date: evening(), text }); S.day().diary = text; did(); diaryDone(); })),
    old.length ? el('div', { className: 'pages' }, el('h3', {}, 'Earlier pages'), ...[...old].reverse().slice(0, 30).map(d => el('p', { lang: 'fr' }, d.text))) : null);
}
function diaryDone() { fresh(); const t = me().diary.at(-1).text; overlay(el('div', { className: 'paper old', lang: 'fr' }, el('h3', {}, 'Ce soir'), el('p', {}, t))); panel(el('p', {}, 'The ink dries. You close the book.'), row(btn('🔊 Hear it', 'soft', () => V.speak(t, { rate: .75 })), btn('Back to the room', 'main', home))); }

function stories() {
  const all = D.soir.stories.filter(s => !s.when || S.save.flags[s.when]); if (all.length === 1) return story(all[0]);
  fresh(); face(); panel(el('p', { className: 'ask' }, 'Which one tonight?'), el('div', { className: 'cosies' }, ...all.map(s => cosy(s.title, s.titleEn, () => story(s)))), row(back()));
}
function story(s, i = 0) {
  const p = s.pages[i], last = i === s.pages.length - 1;
  fresh(); overlay(picture(p)); const lines = line(p, null, last ? () => { me().stories++; did(); home(); } : () => story(s, i + 1), last ? 'Close the book' : 'Turn the page', { rate: .9 });
  const turn = lines.pop();
  panel(i ? null : el('h2', { lang: 'fr' }, s.title), ...lines, row(i ? btn('Page before', 'soft', () => story(s, i - 1)) : null, i ? btn('From the start', 'soft', () => story(s, 0)) : null, back()), turn);
}
function crochet(added) {
  fresh(); const rows = me().rows, done = rows.some(r => r.date === evening()), cols = D.soir.colours;
  const art = el('div', { className: 'blanket' }); art.innerHTML = `<svg viewBox="0 0 200 150" role="img" aria-label="Your blanket: ${rows.length} rows">${rows.length ? '' : '<path d="M60 90q40-50 80 0t-80 10" fill="none" stroke="#e59bb0" stroke-width="5"/>'}${rows.slice(-22).map((r, k) => { const y = 138 - k * 6, c = cols.find(c => c[0] === r.colour)[2]; return `<rect x="20" y="${y}" width="160" height="6" fill="${c}"/>` + Array.from({ length: 16 }, (_, x) => `<path d="M${20 + x * 10} ${y + 1}q5 5 10 0" fill="none" stroke="#0003" stroke-width="1.5"/>`).join(''); }).join('')}</svg>`; overlay(art);
  if (done) return panel(...line(added === true ? D.soir.row : D.soir.rowDone, null, home, 'Back to the room'));
  panel(el('p', { className: 'ask' }, 'One row this evening. Which colour?'), el('div', { className: 'yarns', lang: 'fr' }, ...cols.map(c => { const b = btn(c[0], 'yarn', () => { V.speak(c[0], { rate: .7 }); const en = el('p', { className: 'en', hidden: true }, c[1]);
    $('#yarn-pick')?.remove(); $('#panel').insertBefore(el('div', { id: 'yarn-pick', className: 'row' }, french(c[0]), btn('🔊', 'soft', () => V.speak(c[0], { rate: .6 })), btn('EN', 'soft', () => en.hidden = !en.hidden), en, btn('Crochet', 'main', () => { rows.push({ date: evening(), colour: c[0] }); w.blanket.push(c[2]); did(); crochet(true); })), $('#panel').lastChild); $('#yarn-pick').scrollIntoView({ block: 'end' }); $('#game section').scrollTop = 1e4; }); b.style.setProperty('--yarn', c[2]); return b; })), row(back()));
}
function quiet(list, more, pic) { fresh(); if (pic) overlay(pic); else face(); const e = Math.random() < .4 && echo(), x = e || pick(list.filter(l => l !== quiet.last)); quiet.last = x; did(); const l = line(x, null, more, 'Stay a little'), end = l.pop(); panel(...l, row(back()), end); }
function fire() { V.crackle(true); quiet(D.soir.fire, fire); }
function goat() { quiet(D.soir.goat, goat, picture({ scene: 'moon', who: 'g' })); }
function windowSeat() { quiet(D.soir.window, windowSeat, picture({ scene: 'night' })); }
function tidy(t) { fresh(); room.walking = false; w.things = w.things.filter(x => x !== t); if (!w.things.length) me().tidied = evening(); did(); panel(...line(t, null, w.things.length ? home : () => { fresh(); panel(...line(D.soir.tidied, null, home, 'Carry on')); }, 'Put it away')); }

function cat() {
  fresh(); overlay(picture({ scene: 'cat' }));
  if (!me().catName) {
    const box = el('input', { type: 'text', maxLength: 20, placeholder: 'Monsieur…' }); box.setAttribute('aria-label', 'The cat\'s name');
    return panel(french('Bonjour, le chat. Comment tu t\'appelles ?'), el('p', { className: 'dim' }, 'Hello, cat. What\'s your name?'), el('form', { onsubmit: e => { e.preventDefault(); if (!box.value.trim()) return box.focus(); me().catName = box.value.trim(); V.speak(`Bonjour, ${me().catName}.`, { rate: .75 }); did(); cat(); } }, box, row(back(), el('button', { type: 'submit', className: 'main' }, 'That\'s his name'))));
  }
  const react = x => { fresh(); overlay(picture({ scene: 'cat', mood: 'happy' })); did(); panel(...line(x, null, cat, 'Carry on')); };
  panel(el('p', { className: 'who' }, catName()), el('div', { className: 'cosies' },
    cosy('Caresser', 'Stroke him', () => { V.sfx('purr'); react(Math.random() < .3 && echo() || pick(D.soir.stroke)); }), cosy('Parler', 'Talk to him out loud', talk),
    cosy('Manger', 'Feed him', () => { fresh(); panel(el('p', { className: 'ask' }, 'What will he have?'), ...D.soir.food.map(f => option(f, () => react(f.r))), row(btn('Back', 'soft', cat))); })), row(back()));
}
const cosy = (fr, en, f) => el('button', { type: 'button', className: 'cosy', onclick: f }, el('b', { lang: 'fr' }, fr), el('span', {}, en));
function talk() {
  fresh(); overlay(picture({ scene: 'cat' })); const c = D.soir.talk[me().card++ % D.soir.talk.length], said = () => { fresh(); overlay(picture({ scene: 'cat', mood: 'happy' })); did(); const l = line(c.after, null, talk, 'Something else'), end = l.pop(); panel(...l, row(btn('Back to him', 'soft', cat)), end); }; S.persist();
  if (c.who === 'cat') { const mine = view => [el('p', { className: 'dim' }, 'Answer him out loud. You could start with:'), ...c.start.map(s => el('div', { className: 'optrow' }, btn('🔊', 'soft', () => V.speak(s, { rate: .75 })), french(s)))];
    const l = line(c, null, null); return panel(el('p', { className: 'who' }, catName()), ...l, ...mine(), row(btn('In my head', 'soft', said), btn('I\'ve answered', 'main', said))); }
  panel(el('p', { className: 'ask' }, `Say something to ${catName()}, out loud.`), ...c.start.map(s => el('div', { className: 'optrow' }, btn('🔊', 'soft', () => V.speak(s, { rate: .75 })), french(s))), el('p', { className: 'dim' }, c.en), row(btn('In my head', 'soft', said), btn('I\'ve said it', 'main', said)));
}

// ---------- pictures, drawn for this game ----------
function picture({ scene, who = '', mood = '' }) {
  const shut = mood === 'sleep', eyes = (x, y, r = 3) => shut || mood === 'happy' ? `<path d="M${x - 9} ${y}q3 ${shut ? 3 : -4} 6 0M${x + 3} ${y}q3 ${shut ? 3 : -4} 6 0" stroke="#2a2030" stroke-width="2" fill="none" stroke-linecap="round"/>` : `<circle cx="${x - 6}" cy="${y}" r="${r}" fill="#2a2030"/><circle cx="${x + 6}" cy="${y}" r="${r}" fill="#2a2030"/>`;
  const mouth = (x, y) => mood === 'sad' || mood === 'cold' ? `<path d="M${x - 4} ${y + 3}q4 -5 8 0" stroke="#2a2030" stroke-width="2" fill="none"/>` : mood === 'scared' ? `<circle cx="${x}" cy="${y + 1}" r="3" fill="#2a2030"/>` : `<path d="M${x - 4} ${y}q4 5 8 0" stroke="#2a2030" stroke-width="2" fill="none"/>`;
  const mushroom = (x, y) => `<g><path d="M${x - 13} ${y}q-3 32 0 36h26q3 -4 0 -36z" fill="#f7ead6"/><path d="M${x - 32} ${y + 4}Q${x - 28} ${y - 32} ${x} ${y - 33}T${x + 32} ${y + 4}Q${x} ${y + 12} ${x - 32} ${y + 4}z" fill="#c2424f"/><circle cx="${x - 14}" cy="${y - 12}" r="5" fill="#fff3e6"/><circle cx="${x + 6}" cy="${y - 22}" r="4" fill="#fff3e6"/><circle cx="${x + 18}" cy="${y - 7}" r="5" fill="#fff3e6"/>${eyes(x, y + 16)}${mouth(x, y + 24)}${mood === 'cold' ? `<path d="M${x - 24} ${y + 14}l-5 4 5 4-5 4M${x + 24} ${y + 14}l5 4-5 4 5 4" stroke="#7fb4d6" stroke-width="2.5" fill="none"/>` : ''}</g>`;
  const kitty = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M34 26q26 4 20 -26" stroke="#7d7a86" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="8" cy="20" rx="34" ry="24" fill="#8b8893"/><path d="M-36 -30l4 -20 14 12h12l14 -12 4 20q6 26 -24 28t-24 -28z" fill="#9a97a3"/>${mood === 'happy' || shut ? '<path d="M-24 -22q5 5 10 0M-4 -22q5 5 10 0" stroke="#2a2030" stroke-width="2.5" fill="none"/>' : '<ellipse cx="-19" cy="-22" rx="5" ry="6" fill="#d3df76"/><ellipse cx="1" cy="-22" rx="5" ry="6" fill="#d3df76"/><ellipse cx="-19" cy="-22" rx="2" ry="5" fill="#1d1824"/><ellipse cx="1" cy="-22" rx="2" ry="5" fill="#1d1824"/>'}<path d="M-12 -14h6l-3 3z" fill="#e59bb0"/><path d="M-30 -12l-14 -3M-30 -8l-14 2M12 -12l14 -3M12 -8l14 2" stroke="#e8e4ea" stroke-width="1.5"/><ellipse cx="-14" cy="40" rx="9" ry="5" fill="#e8e4ea"/><ellipse cx="14" cy="41" rx="9" ry="5" fill="#e8e4ea"/></g>`;
  const snow = Array.from({ length: 26 }, (_, i) => `<circle cx="${(i * 113 + i * i * 17) % 300}" cy="${(i * 47 + i * i * 5) % 180}" r="${1.5 + i % 3 * .6}" fill="#fff"/>`).join('');
  const goatly = (x, y, hat) => `<g><path d="M${x + 12} ${y + 18}v28M${x + 26} ${y + 18}v28M${x + 44} ${y + 18}v28M${x + 56} ${y + 18}v28" stroke="#cfc6b4" stroke-width="8"/><ellipse cx="${x + 34}" cy="${y + 8}" rx="36" ry="22" fill="#e9e2d4"/><path d="M${x + 66} ${y - 4}l12 -10" stroke="#e9e2d4" stroke-width="8" stroke-linecap="round"/><path d="M${x - 12} ${y - 36}q-4 -22 10 -30M${x + 8} ${y - 36}q2 -22 16 -26" stroke="#8f8473" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M${x - 22} ${y - 34}q20 -12 38 0q4 26 -8 42q-10 8 -20 0q-14 -18 -10 -42z" fill="#f4eee2"/><path d="M${x + 16} ${y - 30}l16 4 -14 8z" fill="#d9c9b4"/>${shut ? `<path d="M${x - 14} ${y - 18}q4 4 8 0M${x + 2} ${y - 18}q4 4 8 0" stroke="#2a2030" stroke-width="2.5" fill="none"/>` : `<ellipse cx="${x - 10}" cy="${y - 18}" rx="5" ry="5" fill="#e6bf4f"/><ellipse cx="${x + 6}" cy="${y - 18}" rx="5" ry="5" fill="#e6bf4f"/><path d="M${x - 14} ${y - 18}h8M${x + 2} ${y - 18}h8" stroke="#1d1824" stroke-width="3"/>`}<path d="M${x - 8} ${y + 2}q5 ${mood === 'sad' ? -4 : 4} 10 0" stroke="#2a2030" stroke-width="2" fill="none"/><path d="M${x - 6} ${y + 9}l3 14 5 -13z" fill="#cfc6b4"/>${hat ? `<path d="M${x - 34} ${y + 2}q14 -8 28 2l-4 8q-14 6 -24 -2z" fill="#3a3344"/>` : ''}</g>`;
  const bg = { moon: '<rect width="300" height="220" fill="#1b2450"/><circle cx="238" cy="50" r="30" fill="#f4efd8"/><circle cx="50" cy="36" r="2" fill="#fff"/><circle cx="110" cy="60" r="1.6" fill="#fff"/><circle cx="170" cy="26" r="2" fill="#fff"/><path d="M0 160q80 -26 160 -6t140 -8v74H0z" fill="#b9c6dd"/>', moonwater: '<rect width="300" height="220" fill="#1b2450"/><circle cx="238" cy="40" r="24" fill="#f4efd8"/><path d="M0 130q80 -20 160 -6t140 -8v104H0z" fill="#b9c6dd"/><ellipse cx="80" cy="190" rx="78" ry="24" fill="#2f4a7a"/><ellipse cx="74" cy="190" rx="24" ry="9" fill="#f4efd8"/>', garden: '<rect width="300" height="220" fill="#bfd3dc"/><path d="M0 150q80 -30 160 -6t140 -8v90H0z" fill="#7f9a63"/><path d="M20 156v-14m-5 4l5 5 5 -5M262 160v-16m-5 4l5 5 5 -5" stroke="#4f7a4c" stroke-width="3" fill="none"/>', snow: '<rect width="300" height="220" fill="#8fa5bd"/><path d="M0 150q80 -30 160 -6t140 -8v90H0z" fill="#eef3f6"/>' + snow, water: '<rect width="300" height="220" fill="#8fa5bd"/><path d="M0 120q80 -14 160 -4t140 -4v110H0z" fill="#eef3f6"/><ellipse cx="190" cy="180" rx="100" ry="30" fill="#6f9ab0"/><path d="M130 176q14 -7 28 0M200 192q14 -7 28 0" stroke="#d6e8ef" stroke-width="3" fill="none"/>' + snow, tree: '<rect width="300" height="220" fill="#8fa5bd"/><path d="M0 170h300v50H0z" fill="#eef3f6"/><path d="M196 180V20m0 60l50 -34m-50 70l-44 -30m44 -14l36 -40" stroke="#5d4a37" stroke-width="16" stroke-linecap="round" fill="none"/>' + snow, bed: '<rect width="300" height="220" fill="#4a3f63"/><path d="M30 80q0 -26 26 -26h188q26 0 26 26v130H30z" fill="#74452f"/><rect x="42" y="96" width="216" height="110" rx="12" fill="#f7f0e6"/><path d="M42 150h216v56H42z" fill="#a84563"/><circle cx="268" cy="30" r="14" fill="#f4efd8"/>', cat: '<rect width="300" height="220" fill="#3a2f55"/><ellipse cx="150" cy="180" rx="130" ry="26" fill="#8e3350"/><ellipse cx="150" cy="180" rx="106" ry="19" fill="#a84563"/>', night: '<rect width="300" height="220" fill="#1b2450"/><circle cx="226" cy="48" r="24" fill="#f4efd8"/><circle cx="60" cy="40" r="2" fill="#fff"/><circle cx="120" cy="24" r="1.6" fill="#fff"/><circle cx="160" cy="66" r="2" fill="#fff"/><path d="M0 150q80 -34 160 -8t140 -10v90H0z" fill="#cfd9ea"/><path d="M52 176v-46h18v46zM54 130q-2 -20 7 -20t7 20z" fill="#8d97b0"/><path d="M50 112q11 -12 22 0z" fill="#fff"/><path d="M212 180v-34m-14 10l14 12 14 -14m-22 -8l8 10" stroke="#3a3f5c" stroke-width="4" fill="none"/>' + snow + '<path d="M0 0h300v220H0zM12 12v90h132V12zM156 12v90h132V12zM12 114v94h132v-94zM156 114v94h132v-94z" fill="#30241f" fill-rule="evenodd"/>' }[scene];
  let on = ''; const m = who.startsWith('m'), g = who.startsWith('g');
  if (scene === 'cat') on = kitty(156, 138, 1.5); else if (scene === 'bed') on = kitty(196, 128, .8) + mushroom(108, 124); else {
    if (m) on += mushroom(who === 'm' ? 150 : 88, 142);
    if (g) on += goatly(who === 'g' || who === 'ghat' ? 150 : 88, 150, who === 'ghat');
    if (who === 'gmush') on += mushroom(214, 150);
    if (/frog$/.test(who)) on += scene === 'water' ? '<g><ellipse cx="206" cy="166" rx="26" ry="16" fill="#5c8f58"/><circle cx="194" cy="148" r="8" fill="#5c8f58"/><circle cx="218" cy="148" r="8" fill="#5c8f58"/><circle cx="194" cy="147" r="3" fill="#1d1824"/><circle cx="218" cy="147" r="3" fill="#1d1824"/></g>' : '<g><ellipse cx="206" cy="166" rx="28" ry="20" fill="#5c8f58"/><circle cx="194" cy="144" r="9" fill="#5c8f58"/><circle cx="218" cy="144" r="9" fill="#5c8f58"/><circle cx="194" cy="143" r="3.5" fill="#1d1824"/><circle cx="218" cy="143" r="3.5" fill="#1d1824"/><path d="M194 166q12 9 24 0" stroke="#1d1824" stroke-width="2" fill="none"/></g>';
    if (/bird$/.test(who)) { const y = scene === 'tree' ? 42 : 156; on += `<g><ellipse cx="236" cy="${y}" rx="20" ry="15" fill="#b5562f"/><circle cx="220" cy="${y - 12}" r="10" fill="#b5562f"/><path d="M211 ${y - 12}l-10 3 10 4z" fill="#e6bf4f"/><circle cx="218" cy="${y - 14}" r="2.4" fill="#1d1824"/><path d="M252 ${y - 4}l16 -6 -4 12z" fill="#85381d"/></g>`; }
    if (who === 'mcat') on += kitty(214, 150, .9);
  }
  const d = el('div', { className: 'pic' }); d.innerHTML = `<svg viewBox="0 0 300 220" aria-hidden="true">${bg}${on}</svg>`; return d;
}
