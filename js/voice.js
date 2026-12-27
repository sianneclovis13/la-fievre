import { save } from './save.js';
const synth = window.speechSynthesis;
let voices = [], turn = 0;
export let state = synth ? 'unknown' : 'none'; // unknown | ok | none
const french = v => /^fr([-_]|$)/i.test(v.lang);
function refresh() {
  voices = synth ? synth.getVoices() : [];
  if (voices.length) state = voices.some(french) ? 'ok' : 'none';
}
refresh();
synth?.addEventListener?.('voiceschanged', refresh);

const pick = () => voices.find(v => /^fr[-_]FR/i.test(v.lang)) || voices.find(french);

// Resolves true if the line was heard, false if it couldn't be, null if something newer replaced it.
export function speak(text, { rate = 1, pitch = 1 } = {}) {
  const me = ++turn;
  refresh();
  synth?.cancel();
  if (save.settings.mute || !synth || state === 'none' && voices.length) return Promise.resolve(false);
  return new Promise(done => {
    let started = false, over = false;
    const finish = r => { if (over) return; over = true; clearTimeout(t1); clearTimeout(t2); done(me === turn ? r : null); };
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR'; u.rate = Math.max(.4, rate); u.pitch = pitch;
    const v = pick(); if (v) u.voice = v;
    u.onstart = () => { started = true; state = 'ok'; };
    u.onend = () => finish(started);
    u.onerror = e => { if (!started && !/interrupted|canceled|not-allowed/.test(e.error)) state = 'none'; finish(started); };
    // Some phones never report that speech started or ended, so never wait for ever.
    const t1 = setTimeout(() => { if (!started) { if (state !== 'ok') state = 'none'; finish(false); } }, state === 'none' ? 300 : 2500);
    const t2 = setTimeout(() => finish(true), 4000 + text.length * 160 / u.rate);
    window._utterance = u; // stops Chrome discarding it early
    synth.speak(u);
  });
}
export function hush() { turn++; synth?.cancel(); }

let ctx;
export function sfx(name) {
  if (save.settings.mute) return;
  try {
    ctx ??= new AudioContext(); ctx.resume();
    if (name !== 'crash') return;
    const t = ctx.currentTime, len = .7, buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * 9);
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    n.buffer = buf; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = .25;
    n.connect(f).connect(g).connect(ctx.destination); n.start(t);
    [2100, 3170, 2650, 3900].forEach((hz, i) => {
      const o = ctx.createOscillator(), a = ctx.createGain(), s = t + i * .07;
      o.frequency.value = hz; a.gain.setValueAtTime(.09, s); a.gain.exponentialRampToValueAtTime(.001, s + .35);
      o.connect(a).connect(ctx.destination); o.start(s); o.stop(s + .4);
    });
  } catch {}
}
