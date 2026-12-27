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
    if (name === 'knock') { [0, .28, .56].forEach(d => thud(ctx.currentTime + d)); return; }
    if (name === 'purr') { const o = ctx.createOscillator(), m = ctx.createOscillator(), a = ctx.createGain(), mg = ctx.createGain(), s = ctx.currentTime; o.type = 'triangle'; o.frequency.value = 52; m.frequency.value = 23; mg.gain.value = .05; a.gain.setValueAtTime(.001, s); a.gain.linearRampToValueAtTime(.1, s + .3); a.gain.linearRampToValueAtTime(.001, s + 2.2); m.connect(mg).connect(a.gain); o.connect(a).connect(ctx.destination); o.start(s); m.start(s); o.stop(s + 2.3); m.stop(s + 2.3); return; }
    if (name === 'slam') { [0, .22, .4, .75, 1.1].forEach(d => thud(ctx.currentTime + d)); return; }
    if (name === 'bell') { const s = ctx.currentTime; for (let k = 0; k < 3; k++) [220, 441, 527, 663].forEach((hz, i) => { const o = ctx.createOscillator(), a = ctx.createGain(), t = s + k * .9; o.frequency.value = hz; a.gain.setValueAtTime(.16 / (i + 1), t); a.gain.exponentialRampToValueAtTime(.001, t + 1.6); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + 1.7); }); return; }
    if (name === 'fall') { const len = 2.2, b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.min(1, t * 6) * Math.exp(-t * 1.8); } const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = b; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .9; n.connect(f).connect(g).connect(ctx.destination); n.start(); return; }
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

function thud(t) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + .1); a.gain.setValueAtTime(.5, t); a.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(a).connect(ctx.destination); o.start(t); o.stop(t + .2); }
let fire;
export function crackle(on) { // a quiet fire, made in code
  if (fire) { try { fire.stop(); } catch {} fire = null; } if (!on || save.settings.mute) return;
  try {
    ctx ??= new AudioContext(); ctx.resume(); const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let low = 0, pop = 0;
    for (let i = 0; i < n; i++) { low = low * .985 + (Math.random() * 2 - 1) * .015; if (Math.random() < .00012) pop = .5; pop *= .994; d[i] = low * 1.2 + (Math.random() * 2 - 1) * pop * .35; }
    fire = ctx.createBufferSource(); fire.buffer = b; fire.loop = true; const g = ctx.createGain(); g.gain.value = .35; fire.connect(g).connect(ctx.destination); fire.start();
  } catch {}
}
