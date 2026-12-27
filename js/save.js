const KEY = 'fievre.save', PREV = 'fievre.previous', VERSION = 2;
export const today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const blank = () => ({
  app: 'la-fievre', version: VERSION, created: new Date().toISOString(), saved: null,
  scene: null, done: [], flags: {}, suspicion: { score: 0, reasons: [] }, opinion: {},
  words: {}, days: {}, clues: {}, questions: [], once: {}, ended: {}, start: null, tests: {},
  soir: { cat: null, catName: '', diary: [], rows: [], tidied: '', stories: 0, card: 0 }, settings: { mute: false, rate: 0.75 }
});
export function check(d) {
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!obj(d) || d.app !== 'la-fievre') throw new Error('That file isn\'t a backup from this game.');
  if (!(d.version <= VERSION)) throw new Error('That backup is from a newer version of the game. Refresh the page and try again.');
  for (const k of ['flags', 'suspicion', 'opinion', 'words', 'days', 'settings'])
    if (!obj(d[k])) throw new Error('That backup is damaged, so nothing was changed.');
  if (!Array.isArray(d.done) || !Array.isArray(d.suspicion.reasons)) throw new Error('That backup is damaged, so nothing was changed.');
  const b = blank();
  const out = { ...b, ...d, version: VERSION, settings: { ...b.settings, ...d.settings }, soir: { ...b.soir, ...d.soir } };
  if (d.version < 2 && out.scene?.notes) out.scene.notes = out.scene.notes.map(n => /champignon/.test(n.said) && n.note ? n : { said: n.said, typed: true }); // re-read old notes with the new checker
  return out;
}
export let save = blank();
export let problem = null;

export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { problem = 'storage'; return; }
  if (!raw) return;
  try { save = check(JSON.parse(raw)); }
  catch {
    // Keep the unreadable copy rather than writing over it.
    try { localStorage.setItem('fievre.unreadable.' + Date.now(), raw); } catch {}
    problem = 'unreadable';
  }
}
export function keepCopy() { try { localStorage.setItem('fievre.unreadable.' + Date.now(), JSON.stringify(save)); } catch {} }
export function persist() {
  save.saved = new Date().toISOString();
  try { localStorage.setItem(KEY, JSON.stringify(save)); if (problem === 'storage') problem = null; return true; }
  catch { problem = 'storage'; return false; }
}
export function replaceWith(d) {
  try { localStorage.setItem(PREV, JSON.stringify(save)); } catch {}
  save = d;
  return persist();
}
export function day() {
  return save.days[today()] ??= { seconds: 0, encounters: 0, words: [] };
}
export function word(lemma, how) { // how: seen | looked | recog | prod | missed
  const w = save.words[lemma] ??= { seen: 0, looked: 0, missed: 0, recog: [], prod: [] };
  if (how === 'recog' || how === 'prod') {
    if (!w[how].includes(today())) w[how].push(today());
    const d = day(); if (!d.words.includes(lemma)) d.words.push(lemma);
  } else w[how]++;
}
// A day counts after one encounter, one Soir activity or 5 words practised.
export const counts = d => !!(d.encounters || d.soir || d.words.length >= 5);
export const known = w => w.prod.length >= 3; // recalled on 3 different real days
export function exportFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(save, null, 1)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `la-fievre-${today()}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
