// Works out how a reply landed. Never "right or wrong": the first rule that matches decides what happens next.
export function plain(s) {
  return s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}
export function judge(rules, text, typed) {
  const t = typed ? plain(text) : text.toLowerCase().trim();
  return rules.find(r => new RegExp(r.match, 'u').test(t));
}
export function tokens(fr) { // [text, vocabulary key or null]
  return (fr.match(/[\p{L}]+|[^\p{L}]+/gu) || []).map(t => [t, /\p{L}/u.test(t) ? t.toLowerCase() : null]);
}
