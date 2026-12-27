// Small shared pieces: elements, tappable French, one spoken line with replay / slower / English.
import * as S from './save.js';
import * as V from './voice.js';
import { tokens } from './judge.js';
export const $ = s => document.querySelector(s);
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null && k !== false)); return e; };
export const btn = (label, cls, onclick) => el('button', { type: 'button', className: cls, onclick }, label);
export const row = (...k) => el('div', { className: 'row' }, ...k);
export const D = {}; // game data, filled at start-up
let view = 0; export const fresh = () => { V.hush(); return ++view; }; export const current = n => n === view;

export const nb = s => s.replace(/« /g, '«\u00a0').replace(/ ([»!?:;])/g, '\u00a0$1'); // no lonely punctuation at line ends
export function french(text) {
  text = nb(text);
  const p = el('p', { className: 'fr', lang: 'fr' });
  text.split(' ').forEach((part, i) => { // keep each word and its punctuation on one line
    const g = el('span', { className: 'nb' }); for (const [t, key] of tokens(part)) g.append(key && D.vocab[key] ? el('button', { type: 'button', className: 'w', onclick: () => gloss(t, key) }, t) : t); p.append(i ? ' ' : '', g);
  });
  return p;
}
export function gloss(t, key) {
  const v = D.vocab[key]; S.word(v.lemma, 'looked'); S.persist();
  $('#gloss-body').replaceChildren(el('strong', { lang: 'fr' }, t.toLowerCase() === v.lemma.toLowerCase() ? v.lemma : `${t}  (${v.lemma})`), el('p', {}, v.en), v.info ? el('p', { className: 'dim' }, v.info) : '', btn('🔊 Hear it', 'soft', () => V.speak(t, { rate: .7 })));
  $('#gloss').showModal(); V.speak(t, { rate: .7 });
}
export function seen(fr) { // words met today come back in Soir mode
  const d = S.day(); d.seen ??= [];
  for (const l of new Set(tokens(fr).map(t => D.vocab[t[1]]?.lemma).filter(Boolean))) { S.word(l, 'seen'); if (!d.seen.includes(l)) d.seen.push(l); }
}
export function panel(...kids) { const p = $('#panel'); p.replaceChildren(...kids.filter(Boolean)); $('#game section').scrollTop = 0; }
export function toast(text) { const t = el('div', { className: 'toast' }, text); $('#toasts').append(t); setTimeout(() => t.remove(), 3500); }
export function face(who, expr = 'neutral') {
  const img = $('#portrait'), p = D.people[who]; $('#overlay').replaceChildren(); $('#overlay').hidden = true;
  if (!p) { img.hidden = true; $('#stage').classList.remove('talk'); return; }
  img.src = p.portraits + (p.faces.includes(expr) ? expr : 'neutral') + '.' + p.ext; img.alt = `${p.name}, ${expr}`; img.hidden = false; $('#stage').classList.add('talk');
}
export function overlay(node) { face(); $('#overlay').replaceChildren(node); $('#overlay').hidden = false; $('#stage').classList.add('talk'); }
export function voiceWarning() { if (V.state !== 'none' || S.save.settings.mute || $('#novoice').dataset.closed) return; $('#novoice').hidden = false; }

// Voice first, then the French, then English only on request.
export function line(n, who, next, label = 'Next', o = {}) {
  const me = view, p = D.people[who] || { pitch: 1 }, base = S.save.settings.rate * (n.rate || 1) * (o.rate || 1);
  const words = french(n.fr), slot = el('div', { className: 'slot' }, btn('🔊  … tap to see the words', 'hear', () => reveal()));
  const en = el('p', { className: 'en', hidden: true }, n.en); let shown = false;
  const reveal = () => { if (shown) return; shown = true; seen(n.fr); slot.replaceChildren(words, n.fast ? el('p', { className: 'dim' }, 'That was meant to be too fast.') : ''); };
  const play = async rate => { const r = await V.speak(n.fr.replace(/▒+/g, ''), { rate, pitch: p.pitch }); if (!current(me)) return; if (r !== null) reveal(); if (r === false) voiceWarning(); };
  if (S.save.settings.mute) reveal(); else play(base);
  return [p.name ? el('p', { className: 'who' }, p.name) : '', slot, en, row(btn('🔊', 'soft', () => play(base)), btn('🐢 Slower', 'soft', () => play(base * .65)), btn('English', 'soft', () => { reveal(); en.hidden = !en.hidden; }), ...(o.extra || []), next && btn(label, 'main', () => shown ? next() : reveal()))];
}
export function option(o, pick) {
  const en = el('p', { className: 'en', hidden: true }, o.en);
  return el('div', { className: 'opt' }, el('div', { className: 'optrow' }, btn('🔊', 'soft', () => V.speak(o.fr, { rate: S.save.settings.rate })), Object.assign(btn(nb(o.fr), o.act ? 'pick act' : 'pick', pick), { lang: 'fr' }), btn('EN', 'soft', () => en.hidden = !en.hidden)), en);
}
export function ask(text, yes) {
  const d = $('#ask'); $('#ask-text').textContent = text; $('#ask-yes').textContent = yes; d.returnValue = ''; d.showModal();
  return new Promise(r => d.addEventListener('close', () => r(d.returnValue === 'yes'), { once: true }));
}
