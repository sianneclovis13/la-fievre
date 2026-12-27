// The clue notebook: pictures, French labels, and joining two clues to find a question. It never says what anything means.
import * as S from './save.js';
import * as V from './voice.js';
import { $, el, btn, D, french, toast } from './ui.js';
const svg = body => `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
const ART = {
  morceau: svg('<path d="M12 40Q10 20 26 14l8 9 9-5q8 14 2 27l-10-2-8 7z" fill="#f7f3ee" stroke="#8f8794" stroke-width="2"/><path d="M27 30q4-7 7 0q7 1 1 5q0 7-5 3q-7 2-5-4q-4-4 2-4z" fill="#4a78b8"/><path d="M13 41l12 9 8-7 10 2" stroke="#6b3f4e" stroke-width="3" fill="none"/>'),
  ruban: svg('<path d="M32 28Q14 12 9 24t23 8q18 4 23-8T32 28z" fill="#1d1824" stroke="#6b6278" stroke-width="2"/><path d="M29 31l-9 23 8-4 5-18zM35 31l10 22-8-3-5-18z" fill="#1d1824" stroke="#6b6278" stroke-width="2"/><rect x="27" y="25" width="10" height="9" rx="3" fill="#3a3344"/>'),
  journal: svg('<path d="M12 10h38l4 42-40 3z" fill="#efe6d2" stroke="#8a7f68" stroke-width="2"/><path d="M18 17h27M18 21h27" stroke="#2a2330" stroke-width="4"/><path d="M18 29h12M18 34h12M18 39h12M18 44h12M35 44h12" stroke="#8a7f68" stroke-width="2"/><path d="M36 38q0-9 7-9l5 3-4 1q0 6-4 7z" fill="#2a2330"/>'),
  plume: svg('<path d="M52 8Q26 10 18 38l-6 17 9-13Q46 40 52 8z" fill="#f3ece0" stroke="#8f8794" stroke-width="2"/><path d="M46 16Q30 26 14 53" stroke="#8f8794" stroke-width="2" fill="none"/><path d="M10 57q4-7 6-4t-6 4z" fill="#1d1b3a"/>'),
  cle: svg('<circle cx="20" cy="20" r="10" fill="none" stroke="#d6ad5c" stroke-width="5"/><path d="M27 27l24 24M42 42l6-6M48 48l6-6" stroke="#d6ad5c" stroke-width="5" stroke-linecap="round"/>'),
  page: svg('<path d="M14 8l34 3 2 40-7-3-6 5-7-4-6 5-8-4z" fill="#e6d6ae" stroke="#8a7448" stroke-width="2"/><path d="M20 18h16M20 25h22M20 32h10" stroke="#3a2d44" stroke-width="2"/><path d="M20 38h22M20 42h20" stroke="#3a2d44" stroke-width="5"/>'),
  lettre: svg('<path d="M8 16h48v34H8z" fill="#f1e7cf" stroke="#8a7448" stroke-width="2"/><path d="M8 16l24 19 24-19M32 16v34" stroke="#8a7448" stroke-width="2" fill="none"/><circle cx="32" cy="36" r="5" fill="#a83a5c"/>')
};
export const picture = id => { const d = el('span', { className: 'art' }); d.innerHTML = ART[id]; return d; };
export const paper = n => el('div', { className: 'paper ' + n.paper + (n.thumb ? ' thumb' : ''), lang: 'fr' }, ...n.letter.map((l, i) => el(i ? 'p' : 'h3', {}, l)));
export function find(id) {
  if (S.save.clues[id]) return; S.save.clues[id] = { found: S.today() }; $('#carnet-btn').classList.add('new'); toast(`📓 ${D.clues.clues[id].fr}`);
}
let picked = [];
export function open() { picked = []; $('#carnet-btn').classList.remove('new'); draw(); $('#carnet').showModal(); }
function draw(message) {
  const mine = Object.keys(S.save.clues), box = $('#carnet-body');
  const card = id => { const c = D.clues.clues[id], on = picked.includes(id), en = el('p', { className: 'en', hidden: true }, c.en);
    const b = el('button', { type: 'button', className: 'clue' + (on ? ' on' : ''), onclick: () => { picked = on ? picked.filter(x => x !== id) : [...picked, id].slice(-2); V.speak(c.fr, { rate: .75 }); draw(); } }, picture(id), el('span', { lang: 'fr' }, c.fr)); b.setAttribute('aria-pressed', on);
    return el('div', { className: 'cluebox' }, b, el('div', { className: 'mini' }, btn('EN', 'soft', () => en.hidden = !en.hidden), c.doc ? btn('Read', 'soft', () => read(id)) : null), en); };
  box.replaceChildren(
    mine.length ? el('div', { className: 'clues' }, ...mine.map(card)) : el('p', {}, 'Nothing yet. Things you notice will appear here.'),
    mine.length > 1 ? el('p', { className: 'dim' }, 'Choose two things and put them together. Sometimes a question comes to mind.') : '',
    mine.length > 1 ? Object.assign(btn('Put these two together', 'main', join), { disabled: picked.length < 2 }) : '',
    message || '',
    S.save.questions.length ? el('h3', {}, 'Questions you can ask') : '',
    ...S.save.questions.map(q => { const x = D.clues.questions[q], en = el('p', { className: 'en', hidden: true }, x.en); return el('div', {}, french(x.fr), el('div', { className: 'mini' }, btn('🔊', 'soft', () => V.speak(x.fr, { rate: .75 })), btn('EN', 'soft', () => en.hidden = !en.hidden)), en); }));
}
function join() {
  const q = D.clues.links[[...picked].sort().join('+')], old = q && S.save.questions.includes(q);
  if (q && !old) { S.save.questions.push(q); S.persist(); V.speak(D.clues.questions[q].fr, { rate: .75 }); }
  picked = []; draw(el('p', { className: 'ask', role: 'status' }, q ? old ? 'You\'ve already had that thought. The question is below.' : 'A question comes to mind. You\'ll find it below, and you can ask people it.' : 'You look from one to the other for a while. No question comes.'));
}
function read(id) { const n = D.nodes[D.clues.clues[id].doc], en = el('p', { className: 'en', hidden: true }, n.en); $('#carnet-body').replaceChildren(paper(n), en, el('div', { className: 'row' }, btn('🔊', 'soft', () => V.speak(n.fr, { rate: .7 })), btn('English', 'soft', () => en.hidden = !en.hidden), btn('Back', 'main', () => draw()))); }
