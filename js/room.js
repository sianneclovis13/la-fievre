// The bedroom: original pixel art drawn in code, 11 x 11 tiles of 16 px.
const T = 16, N = 11;
// Each place: tappable areas [x, y, w, h, tile to stand on, way to face], blocked tiles, and a drawing.
const box = (...rects) => { const b = new Set(); for (const [x0, y0, x1, y1] of rects) for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) b.add(x + ',' + y); return b; };
const PLACES = {
  chambre: {
    hit: {
      lit: [0, 44, 48, 64, [3, 5], 'l'], tableau: [8, 4, 30, 30, [3, 3], 'l'], armoire: [48, 4, 28, 46, [4, 3], 'u'], fenetre: [80, 6, 34, 34, [6, 3], 'u'],
      feu: [124, 8, 36, 42, [8, 3], 'u'], miroir: [154, 60, 22, 40, [9, 5], 'r'], bureau: [128, 118, 48, 26, [9, 9], 'u'], bougie: [126, 102, 16, 15, [7, 7], 'r'],
      livre: [6, 110, 18, 14, [1, 8], 'u'], panier: [4, 138, 24, 20, [2, 8], 'l'], porte: [80, 156, 34, 20, [6, 9], 'd']
    },
    blocked: box([0, 0, 10, 2], [0, 10, 10, 10], [0, 3, 2, 6], [10, 4, 10, 5], [8, 7, 10, 8], [0, 7, 0, 7], [0, 9, 1, 9]), draw: bedroom
  },
  jardin: {
    hit: {
      portail: [130, 6, 34, 42, [9, 3], 'u'], haie: [36, 14, 76, 34, [5, 3], 'u'], statue: [4, 8, 24, 48, [1, 4], 'u'], fontaine: [66, 66, 44, 38, [5, 7], 'u'],
      banc: [2, 116, 34, 22, [1, 9], 'u'], rosier: [146, 104, 28, 32, [9, 9], 'u'], lys: [38, 122, 26, 18, [3, 9], 'u'], porte: [72, 160, 34, 16, [5, 9], 'd']
    },
    blocked: box([0, 0, 10, 2], [0, 10, 10, 10], [0, 3, 1, 3], [4, 4, 6, 6], [0, 7, 1, 8], [9, 7, 10, 8], [2, 8, 3, 8]), draw: garden
  },
  village: {
    hit: {
      boulangerie: [4, 12, 52, 50, [1, 4], 'u'], maison: [62, 20, 40, 42, [5, 4], 'u'], eglise: [108, 6, 64, 56, [8, 4], 'u'], trou: [142, 82, 32, 18, [9, 6], 'u'], table: [78, 86, 36, 26, [5, 7], 'u'],
      puits: [32, 86, 32, 40, [2, 8], 'u'], affiche: [2, 104, 26, 38, [1, 9], 'u'], tonneau: [60, 62, 20, 20, [4, 5], 'u'], banc: [124, 124, 38, 20, [8, 9], 'u'], route: [72, 160, 34, 16, [5, 9], 'd']
    },
    blocked: box([0, 0, 10, 3], [0, 10, 10, 10], [9, 5, 10, 5], [5, 6, 6, 6], [2, 6, 3, 7], [0, 7, 1, 8], [4, 4, 4, 4], [8, 8, 9, 8]), draw: village
  }
};
export class Room {
  constructor(canvas) {
    this.c = canvas; canvas.width = canvas.height = T * N; this.g = canvas.getContext('2d');
    this.pos = [3, 5]; this.px = [48, 80]; this.path = []; this.face = 'd'; this.world = {}; this.place = PLACES.chambre; this.walking = false;
    canvas.addEventListener('click', e => this.tap(e));
    addEventListener('keydown', e => this.key(e));
    let last = 0; const loop = t => { this.step(Math.min(50, t - last)); last = t; this.draw(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  setWorld(w) {
    if (w !== this.world || w.place !== this.placed) this.path = [];
    this.world = w; this.placed = w.place; this.place = PLACES[w.place || 'chambre'];
    if (w.player && !this.path.length) { this.pos = [...w.player]; this.px = this.pos.map(v => v * T); }
  }
  people() { return ['margot', 'adrien', 'isaure', 'bouc', 'chat'].filter(p => this.world[p]).map(p => [p, this.world[p]]); }
  hits() {
    const h = { ...this.place.hit }, near = ([x, y]) => [[x - 1, y], [x + 1, y], [x, y + 1], [x, y - 1]].find(p => this.free(...p)) || this.pos;
    if (this.world.cup) h.tasse = [66, 98, 16, 14, [4, 7], 'u'];
    for (const t of this.world.things || []) h[t.id] = [t.at[0] - 4, t.at[1] - 4, 18, 16, [Math.floor(t.at[0] / T), Math.floor(t.at[1] / T)], null];
    for (const [p, [x, y]] of this.people()) { const low = p === 'chat' || p === 'bouc'; h[p] = [x * T, y * T - (low ? 0 : 10), 16, low ? 16 : 26, near([x, y]), null]; }
    return h;
  }
  free(x, y) {
    return x >= 0 && y >= 0 && x < N && y < N && !this.place.blocked.has(x + ',' + y) && !this.people().some(([, m]) => m[0] === x && m[1] === y) && !(this.world.cup && x === 4 && y === 6);
  }
  route(to) {
    const key = p => p.join(), from = { [key(this.pos)]: null }, q = [this.pos]; let best = this.pos;
    const dist = p => Math.abs(p[0] - to[0]) + Math.abs(p[1] - to[1]);
    while (q.length) {
      const p = q.shift(); if (dist(p) < dist(best)) best = p; if (!dist(p)) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = [p[0] + dx, p[1] + dy]; if (this.free(...n) && !(key(n) in from)) { from[key(n)] = p; q.push(n); }
      }
    }
    const out = []; for (let p = best; from[key(p)]; p = from[key(p)]) out.unshift(p);
    return out;
  }
  tap(e) {
    if (!this.walking) return;
    const r = this.c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * T * N, y = (e.clientY - r.top) / r.height * T * N;
    const hit = Object.entries(this.hits()).reverse().find(([, h]) => x >= h[0] - 2 && x < h[0] + h[2] + 2 && y >= h[1] - 2 && y < h[1] + h[3] + 2);
    if (hit) this.goTo(hit[0]);
    else { this.want = null; this.path = this.route([Math.floor(x / T), Math.floor(y / T)]); }
  }
  goTo(id) { this.want = id; this.path = this.route(this.hits()[id][4]); if (!this.path.length) this.arrive(); }
  key(e) {
    if (!this.walking || e.target.closest?.('input,button,dialog')) return;
    const d = { ArrowUp: [0, -1, 'u'], ArrowDown: [0, 1, 'd'], ArrowLeft: [-1, 0, 'l'], ArrowRight: [1, 0, 'r'] }[e.key];
    if (d) {
      e.preventDefault(); if (this.path.length) return;
      this.face = d[2]; this.want = null; const n = [this.pos[0] + d[0], this.pos[1] + d[1]]; if (this.free(...n)) this.path = [n];
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); const near = this.nearest(); if (near) this.goTo(near);
    }
  }
  nearest() {
    const d = h => Math.abs(h[4][0] - this.pos[0]) + Math.abs(h[4][1] - this.pos[1]);
    const a = Object.entries(this.hits()).sort((p, q) => d(p[1]) - d(q[1]))[0]; return a && d(a[1]) <= 1 ? a[0] : null;
  }
  arrive() {
    const id = this.want; this.want = null; if (!id || !this.walking) return;
    this.face = this.place.hit[id]?.[5] || this.face; this.onInteract?.(id);
  }
  step(dt) {
    if (!this.path.length) return;
    const [tx, ty] = this.path[0].map(v => v * T), dx = tx - this.px[0], dy = ty - this.px[1], s = dt * .075;
    if (dx || dy) this.face = dx > 0 ? 'r' : dx < 0 ? 'l' : dy < 0 ? 'u' : 'd';
    this.px[0] += Math.sign(dx) * Math.min(s, Math.abs(dx)); this.px[1] += Math.sign(dy) * Math.min(s, Math.abs(dy));
    if (Math.abs(this.px[0] - tx) + Math.abs(this.px[1] - ty) < .01) {
      this.pos = this.path.shift(); this.px = [tx, ty]; this.world.player = [...this.pos]; this.onMove?.();
      if (!this.path.length) this.arrive();
    }
  }
  draw(t) {
    const g = this.g, R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, w = this.world;
    this.place.draw(R, g, t, w);
    for (const x of w.things || []) thing(R, x);
    const who = []; if (!w.inBed) who.push([this.px[1], () => this.person(this.px[0], this.px[1], this.face, this.path.length && t, 'sev')]);
    for (const [p, m] of this.people()) who.push([m[1] * T, () => p === 'chat' ? cat(R, m[0] * T, m[1] * T, t) : p === 'bouc' ? goat(R, m[0] * T, m[1] * T, t, w.boucHat) : this.person(m[0] * T, m[1] * T, p === 'adrien' && w.place === 'jardin' ? 'u' : w.inBed ? 'l' : 'd', 0, p === 'margot' ? 'mar' : p === 'isaure' ? 'isa' : 'adr')]);
    who.sort((a, b) => a[0] - b[0]).forEach(x => x[1]());
    const tint = { dusk: ['#3a1a4a', .3], night: ['#0a1238', .5], soir: ['#1a1440', .28] }[w.time];
    if (tint) { g.globalAlpha = tint[1]; R(tint[0], 0, 0, 176, 176); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; const f = Math.floor(t / 180) % 2; g.globalAlpha = .1 + f * .02; R('#ff9a3a', 100, 30, 76, 60); R('#ff9a3a', 116, 20, 52, 50); if (w.time !== 'dusk') R('#ffb860', 118, 96, 32, 28); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (this.walking) { // markers on things you can look at
      const b = Math.floor(t / 300) % 2;
      for (const h of Object.values(this.hits())) { const x = Math.floor(h[0] + h[2] / 2), y = Math.max(1, h[1] - 6 + b); R('#2b1a16', x - 3, y - 1, 7, 4); R('#2b1a16', x - 1, y + 2, 3, 3); R('#ffe08a', x - 2, y, 5, 2); R('#ffe08a', x, y + 2, 1, 2); }
    }
  }
  person(x, y, face, moving, who) {
    const g = this.g, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x) + a, Math.round(y) - 9 + b, w, h); };
    const bob = moving ? Math.floor(moving / 130) % 2 : 0, mar = who === 'mar', isa = who === 'isa';
    const adr = who === 'adr', soft = this.world.time === 'morning' && this.world.place !== 'chambre' ? '#4a3f63' : '#efe6f0', hair = isa ? '#e3b565' : mar ? '#b5562f' : adr ? '#4a3328' : '#26202f', skin = '#fbe0d2', dress = isa ? '#4a78b8' : mar ? '#3a3550' : adr ? '#23314a' : soft, eye = isa ? '#8a5a2a' : mar ? '#3f6b48' : adr ? '#3f5f82' : '#a3303f';
    g.globalAlpha = .25; R('#000', 2, 22, 12, 3); g.globalAlpha = 1;
    R(dress, 4, 13 - bob, 8, 5); R(dress, 3, 17 - bob, 10, 6); R(skin, 5 + bob, 23 - bob, 2, 1); R(skin, 9 - bob, 23, 2, 1);
    if (mar) { R('#fbf7ef', 6, 14 - bob, 4, 9); } else R('#d8cbdc', 3, 22 - bob, 10, 1);
    R(skin, 3, 14 - bob, 1, 4); R(skin, 12, 14 - bob, 1, 4);
    R(hair, 3, 2 - bob, 10, adr ? 7 : mar ? 11 : 15); if (adr) { y -= 0; R('#1a2538', 7, 14, 2, 8); } 
    if (face !== 'u') {
      R(skin, 4, 5 - bob, 8, 7); R(hair, 4, 4 - bob, 8, 2);
      if (face === 'd') { R(eye, 5, 8 - bob, 2, 2); R(eye, 9, 8 - bob, 2, 2); }
      if (face === 'l') { R(eye, 4, 8 - bob, 2, 2); R(hair, 10, 5 - bob, 3, 8); }
      if (face === 'r') { R(eye, 10, 8 - bob, 2, 2); R(hair, 3, 5 - bob, 3, 8); }
      R(dress, 5, 13 - bob, 6, 2);
    }
    if (mar) { R('#fff', 3, 1 - bob, 10, 3); R('#d8d0c4', 3, 3 - bob, 10, 1); }
    const hat = who === 'sev' && this.world.place === 'village' && this.world.hat; if (hat) wear((c, a, b, w, h) => R(c, a, b - bob, w, h), 0, 0, hat);
  }
}

function bedroom(R, g, t, w) {
    // wall
    R('#463a63', 0, 0, 176, 48); for (let x = 4; x < 176; x += 12) for (let y = 4 + (x / 4 % 2) * 6; y < 40; y += 12) { R('#57487a', x, y, 2, 4); R('#57487a', x - 1, y + 1, 4, 2); }
    R('#2f2745', 0, 40, 176, 8); R('#6b5a8e', 0, 40, 176, 1);
    // floor
    for (let y = 48; y < 176; y += 8) { R(y / 8 % 2 ? '#8a5f45' : '#825940', 0, y, 176, 8); R('#6d4833', 0, y + 7, 176, 1); for (let x = (y * 5) % 44; x < 176; x += 44) R('#6d4833', x, y, 1, 8); }
    // rug
    R('#6e2440', 52, 74, 84, 58); R('#c79a4b', 54, 76, 80, 54); R('#8e3350', 56, 78, 76, 50); R('#a84563', 64, 86, 60, 34); R('#c79a4b', 90, 98, 8, 10); R('#c79a4b', 86, 101, 16, 4);
    // wardrobe
    R('#2b1a16', 48, 5, 28, 46); R('#5e3626', 50, 7, 24, 41); R('#74452f', 52, 10, 9, 34); R('#74452f', 63, 10, 9, 34); R('#d6ad5c', 59, 27, 1, 4); R('#d6ad5c', 64, 27, 1, 4); R('#84523a', 46, 4, 32, 4);
    R('#d6ad5c', 9, 5, 26, 28); R('#31412f', 12, 8, 20, 22); R('#cbb79a', 18, 12, 8, 9); R('#e8e2da', 17, 10, 10, 4); R('#1d2230', 15, 21, 14, 9); R('#221a1e', 19, 16, 2, 1); R('#221a1e', 23, 16, 2, 1);
    // window
    R('#30241f', 82, 6, 30, 32); if (w.time && w.time !== 'morning') { R('#1a2348', 84, 8, 26, 28); R('#f4efd8', 101, 10, 5, 5); R('#141a30', 84, 28, 26, 8); } else { R('#9fb6cd', 84, 8, 26, 28); R('#c9d6e2', 84, 8, 26, 9); R('#71855f', 84, 28, 26, 8); R('#5d7150', 84, 26, 12, 4); }
    for (let i = 0; i < 9; i++) R('#fff', 84 + (i * 7 + Math.floor(t / 130)) % 26, 8 + (i * 11 + Math.floor(t / 90)) % 28, 1, 1);
    R('#30241f', 96, 8, 2, 28); R('#30241f', 84, 20, 26, 2); R('#a3324f', 78, 4, 6, 38); R('#a3324f', 110, 4, 6, 38); R('#7f2440', 80, 4, 1, 38); R('#7f2440', 113, 4, 1, 38); R('#d6ad5c', 76, 3, 42, 2);
    // fire
    R('#7b7480', 124, 10, 36, 40); R('#948c99', 122, 8, 40, 5); R('#1d1518', 130, 22, 24, 28); const f = Math.floor(t / 140) % 3;
    R('#d9501e', 134, 36 - f, 16, 12 + f); R('#f39a2b', 137, 38 - (f + 1) % 3 * 2, 10, 10 + (f + 1) % 3 * 2); R('#ffe08a', 140, 42 - f, 4, 6 + f); R('#4c2d1e', 132, 47, 20, 3);
    g.globalAlpha = .1; R('#ffae4a', 116, 50, 48, 22); g.globalAlpha = 1;
    // bed
    R('#2b1a16', 0, 44, 48, 66); R('#5e3626', 2, 46, 44, 62); R('#efe6dc', 4, 50, 40, 54); R('#fff', 8, 52, 32, 13); R('#d9cfd6', 8, 63, 32, 2);
    if (w.inBed) { R('#26202f', 16, 52, 16, 14); R('#fbe3da', 19, 55, 10, 9); R('#a3303f', 21, 59, 2, 2); R('#a3303f', 25, 59, 2, 2); }
    R('#8e3350', 4, 68, 40, 36); R('#a84563', 4, 68, 40, 4); R('#c79a4b', 4, 98, 40, 2); R('#6e2440', 0, 40, 5, 70); R('#6e2440', 43, 40, 5, 70); R('#8e3350', 0, 38, 48, 7); R('#c79a4b', 0, 45, 48, 1);
    (w.blanket || []).slice(-15).forEach((c, i, a) => R(c, 4, 102 - (i + 1) * 2, 40, 2));
    R('#4c2d1e', 2, 116, 22, 10); R('#7b4b33', 2, 114, 22, 4); R('#2f5d62', 7, 110, 13, 5); R('#efe6dc', 8, 111, 11, 2);
    R('#7a5530', 4, 144, 24, 14); R('#a87a48', 4, 144, 24, 3); for (let x = 5; x < 28; x += 4) R('#5d3f22', x, 148, 2, 9); R('#b3384b', 7, 139, 7, 7); R('#4a78b8', 14, 138, 7, 7); R('#e6bf4f', 20, 140, 6, 6);
    // mirror
    R('#d6ad5c', 156, 58, 18, 36); R('#a9c6d6', 159, 61, 12, 30); R('#d8e8f0', 161, 63, 3, 12); R('#8f6d2f', 156, 94, 4, 4); R('#8f6d2f', 170, 94, 4, 4);
    // desk
    R('#4c2d1e', 128, 118, 48, 24); R('#7b4b33', 128, 114, 48, 10); R('#efe6dc', 136, 115, 10, 7); R('#26202f', 152, 114, 4, 5); R('#fff', 154, 109, 1, 6); R('#5e3626', 132, 127, 18, 8); R('#5e3626', 154, 127, 18, 8); R('#d6ad5c', 140, 130, 2, 2); R('#d6ad5c', 162, 130, 2, 2);
    R('#efe6dc', 132, 107, 4, 9); R('#d6ad5c', 130, 115, 8, 2); if (w.time && w.time !== 'morning') { R('#ffe08a', 133, 103, 2, 4); }
    // lower wall and door
    R('#2f2745', 0, 162, 176, 14); R('#463a63', 0, 162, 176, 3); R('#30241f', 82, 158, 30, 18); R('#74452f', 85, 161, 24, 15); R('#5e3626', 96, 161, 2, 15); R('#d6ad5c', 93, 168, 2, 2);
    if (w.cup) { R('#fff', 68, 104, 4, 3); R('#e8e0ea', 74, 102, 3, 4); R('#fff', 73, 108, 5, 2); R('#6b8fc0', 69, 105, 2, 1); R('#8b8f99', 64, 100, 5, 2); R('#6b4a5e', 71, 106, 3, 2); }
}
function garden(R, g, t, w) {
  // sky, moor
  R('#aebccb', 0, 0, 176, 26); R('#c3cdd7', 0, 0, 176, 10); R('#7d7a86', 0, 16, 176, 14); R('#8b7f8e', 20, 12, 60, 8); R('#8b7f8e', 110, 14, 50, 6); R('#6c6a63', 0, 24, 176, 24);
  R('#6f7d58', 0, 44, 176, 132); for (let i = 0; i < 90; i++) R(i % 3 ? '#65734f' : '#7b8963', (i * 37) % 176, 48 + (i * 53) % 112, 3, 1); for (let i = 0; i < 24; i++) R('#dfe6ea', (i * 61) % 172, 50 + (i * 29) % 108, 5, 2);
  // path
  R('#a79a86', 78, 104, 22, 58); R('#a79a86', 60, 104, 58, 12); R('#a79a86', 118, 60, 12, 56); R('#a79a86', 118, 48, 44, 14); for (let i = 0; i < 16; i++) R('#94876f', 80 + (i * 7) % 18, 106 + i * 3.4 | 0, 4, 1);
  // hedge
  R('#2f4a31', 32, 16, 84, 32); R('#3b5b3c', 32, 14, 84, 8); for (let i = 0; i < 40; i++) R(i % 2 ? '#466b45' : '#284029', 33 + (i * 23) % 80, 16 + (i * 11) % 30, 3, 2); if (!w.noPaper) { R('#efe6dc', 88, 34, 6, 4); R('#8a8478', 89, 35, 4, 1); }
  // statue
  R('#8d8b92', 6, 42, 20, 12); R('#a5a3aa', 4, 40, 24, 4); R('#b9b7bf', 11, 16, 10, 24); R('#b9b7bf', 12, 8, 8, 9); R('#a5a3aa', 8, 20, 4, 14); R('#77757c', 13, 11, 2, 1); R('#77757c', 17, 11, 2, 1);
  // gate
  R('#5a5a66', 128, 8, 6, 42); R('#5a5a66', 160, 8, 6, 42); R('#777784', 126, 5, 10, 5); R('#777784', 158, 5, 10, 5); const sw = Math.floor(t / 700) % 2; for (let x = 136; x < 160; x += 5) R('#26262e', x, 14 + sw, 2, 34); R('#26262e', 134, 20 + sw, 26, 2); R('#26262e', 134, 40 + sw, 26, 2);
  // fountain
  R('#77757c', 64, 78, 48, 24); R('#a5a3aa', 66, 74, 44, 24); R('#6f9ab0', 70, 78, 36, 15); R('#8fb6c8', 74 + Math.floor(t / 400) % 3, 82, 12, 2); R('#b9b7bf', 84, 62, 8, 22); R('#c9c7ce', 78, 60, 20, 5); R('#5c8f58', 98, 74, 6, 4); R('#1d2a1c', 99, 73, 1, 1); R('#1d2a1c', 102, 73, 1, 1);
  // bench
  R('#5e3626', 2, 118, 32, 5); R('#74452f', 2, 126, 32, 6); R('#4c2d1e', 4, 132, 3, 8); R('#4c2d1e', 29, 132, 3, 8);
  // rose bush
  R('#4a3a2c', 158, 120, 3, 16); for (let i = 0; i < 16; i++) R('#5d4a37', 148 + (i * 7) % 24, 106 + (i * 5) % 22, 5, 1); R('#dfe6ea', 150, 107, 6, 1); R('#dfe6ea', 162, 112, 7, 1); R('#8e3350', 160, 109, 3, 3);
  // lilies in the mud
  R('#5b4632', 36, 126, 30, 13); R('#6b5540', 40, 124, 20, 4); for (const [x, y] of [[40, 126], [47, 129], [54, 125], [59, 131], [44, 133]]) { R('#fff', x, y, 5, 3); R('#e8dfb0', x + 2, y + 1, 1, 1); R('#4f7a4c', x + 5, y + 2, 5, 1); } if (!w.noRibbon) { R('#17131d', 50, 131, 7, 2); R('#17131d', 55, 133, 5, 1); }
  // house
  R('#4a4552', 0, 162, 176, 14); R('#5d5768', 0, 162, 176, 3); for (let x = 6; x < 176; x += 24) R('#3d3945', x, 168, 14, 1); R('#30241f', 72, 158, 34, 18); R('#74452f', 75, 161, 28, 15); R('#d6ad5c', 97, 168, 2, 2); R('#e9bd62', 20, 167, 10, 9); R('#e9bd62', 142, 167, 10, 9);
  for (let i = 0; i < 26; i++) R('#fff', (i * 41 + Math.floor(t / 40)) % 176, (i * 29 + Math.floor(t / 70)) % 160, 1, 1);
}
function cat(R, x, y, t) {
  const tail = Math.floor(t / 500) % 2, blink = Math.floor(t / 200) % 17 === 0; x += 2; y += 2; g0(R, x, y);
  function g0() { R('#77747f', x + 1, y + 5, 9, 7); R('#8b8893', x, y + 1, 7, 6); R('#8b8893', x, y - 1, 2, 2); R('#8b8893', x + 5, y - 1, 2, 2); R('#77747f', x + 10, y + 4 - tail * 2, 2, 7); R('#e8e4ea', x + 2, y + 11, 2, 1); R('#e8e4ea', x + 7, y + 11, 2, 1); if (!blink) { R('#c9d66a', x + 1, y + 3, 1, 2); R('#c9d66a', x + 5, y + 3, 1, 2); } R('#e59bb0', x + 3, y + 5, 1, 1); }
}
function thing(R, { id, at: [x, y] }) {
  if (id === 'chausson') { R('#b3384b', x, y + 3, 10, 4); R('#8e2438', x + 6, y, 4, 4); }
  if (id === 'laine') { R('#e59bb0', x, y, 8, 8); R('#c4748c', x + 1, y + 2, 6, 1); R('#c4748c', x + 1, y + 5, 6, 1); R('#e59bb0', x + 8, y + 7, 6, 1); }
  if (id === 'livre2') { R('#2f5d62', x, y + 2, 11, 6); R('#efe6dc', x + 1, y + 1, 9, 2); }
  if (id === 'robe') { R('#2d2836', x, y, 14, 9); R('#403a4c', x + 3, y + 1, 3, 7); R('#403a4c', x + 9, y + 2, 2, 6); }
}

function wear(R, x, y, hat) { // hats, for people and others
  const c = { noir: '#17131d', oiseau: '#4c6b45', fruits: '#8a5f35', bleu: '#3f6aa8' }[hat]; R(c, x - 1, y + 3, 18, 2); R(c, x + 3, y - 2, 10, 5); R('#ffffff30', x + 3, y + 1, 10, 1);
  if (hat === 'oiseau') { R('#b5562f', x + 5, y - 6, 6, 4); R('#e6bf4f', x + 11, y - 5, 2, 1); } if (hat === 'fruits') { R('#7d5a9e', x + 3, y - 4, 3, 3); R('#a8b84a', x + 6, y - 5, 3, 4); R('#e6bf4f', x + 10, y - 6, 3, 5); R('#4f7a4c', x + 10, y - 8, 3, 2); } if (hat === 'noir') R('#17131d', x - 3, y + 3, 22, 2);
}
function goat(R, x, y, t, hat) {
  const chew = Math.floor(t / 260) % 2, tail = Math.floor(t / 700) % 2; R('#00000030', x + 1, y + 14, 14, 2);
  R('#e9e2d4', x + 5, y + 4, 10, 7); R('#cfc6b4', x + 5, y + 9, 10, 2); R('#cfc6b4', x + 6, y + 11, 2, 4); R('#cfc6b4', x + 12, y + 11, 2, 4); R('#4a4038', x + 6, y + 14, 2, 1); R('#4a4038', x + 12, y + 14, 2, 1); R('#e9e2d4', x + 14, y + 3 - tail, 2, 3);
  R('#f4eee2', x, y + 1, 7, 6); R('#d9c9b4', x, y + 5 + chew, 4, 2); R('#8f8473', x + 1, y - 3, 2, 4); R('#8f8473', x + 5, y - 3, 2, 4); R('#e6bf4f', x + 2, y + 2, 2, 2); R('#1d1824', x + 2, y + 3, 2, 1); R('#cfc6b4', x + 1, y + 7 + chew, 2, 3);
  if (hat) { const c = { noir: '#17131d', oiseau: '#4c6b45', fruits: '#8a5f35' }[hat]; R(c, x - 3, y + 6 + chew, 5, 2); }
}
function village(R, g, t, w) {
  R('#b9c6d3', 0, 0, 176, 64); R('#cbd5de', 0, 0, 176, 14); R('#8b7f8e', 0, 26, 176, 14); R('#7d7a86', 30, 22, 70, 8);
  // snow on the square, with trodden paths
  R('#e4eaee', 0, 58, 176, 118); for (let i = 0; i < 70; i++) R(i % 3 ? '#d3dce3' : '#f4f7f9', (i * 37) % 172, 62 + (i * 53) % 98, 5, 1); R('#c9c3ba', 4, 64, 168, 14); R('#c9c3ba', 72, 64, 30, 100); R('#c9c3ba', 14, 144, 150, 12); for (let i = 0; i < 46; i++) R('#b8b1a6', 6 + (i * 29) % 160, i % 2 ? 66 + (i * 7) % 11 : 145 + (i * 5) % 10, 5, 1); for (let i = 0; i < 18; i++) R('#b8b1a6', 74 + (i * 11) % 24, 82 + i * 4, 5, 1);
  // bakery
  R('#c79a6b', 4, 22, 52, 42); R('#b0855a', 4, 60, 52, 4); R('#6e3b2c', 0, 14, 60, 10); R('#f4f7f9', 0, 10, 60, 6); R('#8d6a4a', 40, 0, 9, 12); R('#f4f7f9', 39, 0, 11, 2); const puff = Math.floor(t / 300) % 4; R('#ffffff70', 43 + puff, 0, 5, 3);
  R('#4c2d1e', 8, 32, 30, 22); if (w.bakery) { R('#ffd98a', 10, 34, 26, 18); R('#fbe0d2', 18, 37, 9, 8); R('#fff', 16, 33, 13, 5); R('#efe6dc', 14, 45, 17, 7); R('#2b1a16', 20, 40, 1, 2); R('#2b1a16', 24, 40, 1, 2); R('#a5603a', 10, 50, 26, 3); R('#d99a4e', 11, 48, 4, 3); R('#d99a4e', 31, 48, 4, 3); R('#8e3350', 4, 32, 5, 22); R('#8e3350', 37, 32, 5, 22); } else { R('#8e3350', 10, 34, 13, 18); R('#a84563', 24, 34, 12, 18); for (let y = 36; y < 52; y += 3) R('#6e2440', 10, y, 26, 1); R('#1d1518', 17, 41, 12, 3); if (Math.floor(t / 200) % 15) { R('#fff', 19, 42, 2, 1); R('#fff', 25, 42, 2, 1); } }
  R('#5e3626', 44, 38, 10, 26); R('#d6ad5c', 51, 51, 1, 2); R('#e6bf4f', 45, 26, 10, 7); R('#a5603a', 47, 28, 6, 3);
  // the little house
  R('#dcd3c4', 62, 30, 40, 34); R('#7a4a3a', 58, 22, 48, 9); R('#f4f7f9', 58, 18, 48, 6); R('#4c2d1e', 66, 38, 16, 15); if (w.blue) { R('#ffd98a', 67, 39, 14, 13); R('#fbe0d2', 70, 42, 7, 7); R('#6b4a2e', 69, 40, 9, 3); R('#2b1a16', 72, 45, 1, 2); R('#2b1a16', 75, 45, 1, 2); R('#a87a48', 79, 40, 1, 10); R('#4a78b8', 62, 38, 5, 15); R('#4a78b8', 82, 38, 5, 15); } else { R('#4a78b8', 67, 39, 7, 13); R('#5d8bc9', 75, 39, 6, 13); R('#1d1518', 74, 46, 1, 5); if (Math.floor(t / 250) % 11) R('#fff', 74, 48, 1, 1); } R('#5e3626', 88, 40, 10, 24); R('#d6ad5c', 95, 52, 1, 2);
  // church
  R('#a5a3aa', 112, 26, 56, 38); R('#8d8b92', 112, 60, 56, 4); R('#5d5768', 108, 16, 64, 12); if (!w.fallen) { R('#f4f7f9', 106, 8, 68, 13); R('#dfe6ec', 106, 19, 68, 3); for (let x = 108; x < 172; x += 9) R('#eaf2f6', x, 22, 2, 4 + x % 3); } else for (let x = 110; x < 170; x += 8) R('#4a4552', x, 18, 5, 2);
  R('#b9b7bf', 130, 0, 20, 34); R('#5d5768', 128, 0, 24, 2); R('#f3ece0', 134, 6, 12, 12); R('#2b2233', 139, 8, 1, 5); R('#2b2233', w.adrien ? 139 : 136, w.adrien ? 9 : 12, w.adrien ? 1 : 4, w.adrien ? 4 : 1); R('#4c2d1e', 133, 42, 14, 22); R('#74452f', 135, 44, 10, 20); R('#d6ad5c', 143, 54, 1, 2); R('#6f9ab0', 118, 36, 8, 14); R('#a83a5c', 120, 38, 4, 5); R('#6f9ab0', 155, 36, 8, 14); R('#e6bf4f', 157, 38, 4, 5);
  // paper flags
  const line = (x0, y0, x1, y1) => { for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12, y = y0 + (y1 - y0) * i / 12 + Math.sin(i / 12 * Math.PI) * 9; R('#4a4552', x, y, 8, 1); R(['#b3384b', '#e6bf4f', '#4a78b8', '#5c8f58'][i % 4], x, y + 1, 5, 3 + (Math.floor(t / 400) + i) % 2); } }; line(56, 26, 112, 28);
  // well
  R('#8d8b92', 34, 104, 28, 20); R('#a5a3aa', 32, 100, 32, 7); R('#1d2230', 38, 101, 20, 4); R('#5e3626', 34, 86, 3, 16); R('#5e3626', 59, 86, 3, 16); R('#7a4a3a', 30, 82, 36, 6); R('#f4f7f9', 30, 79, 36, 5); R('#d6ad5c', 47, 88, 1, 12);
  // table and cake
  R('#fff', 78, 96, 36, 8); R('#d9cfd6', 78, 104, 36, 7); R('#4c2d1e', 80, 111, 3, 4); R('#4c2d1e', 109, 111, 3, 4); R('#f6d5dd', 85, 88, 16, 10); R('#fff', 85, 86, 16, 4); R('#b3384b', 91, 90, 4, 3); R('#f6d5dd', 88, 81, 10, 6); R('#fff', 88, 80, 10, 2); R('#e6bf4f', 92, 76, 1, 4); if (Math.floor(t / 200) % 7) R('#ffe08a', 92, 75, 1, 1); R('#8b8f99', 105, 98, 6, 2);
  // hole
  R('#6b5540', 140, 84, 34, 14); R('#1d1518', 143, 87, 28, 9); R('#5d4a37', 148, 79, 20, 6); R('#8f8794', 168, 70, 2, 16); R('#5e3626', 166, 68, 6, 3);
  // notice board
  R('#5e3626', 4, 126, 3, 16); R('#5e3626', 22, 126, 3, 16); R('#74452f', 2, 108, 25, 20); R('#f4f7f9', 1, 105, 27, 4); if (!w.noPage2) { R('#efe6dc', 6, 112, 9, 12); R('#2a2330', 7, 114, 7, 2); R('#8a8478', 7, 118, 6, 1); R('#8a8478', 7, 120, 6, 1); } R('#e6dfd0', 17, 113, 7, 6);
  // barrel
  R('#00000030', 62, 79, 17, 2); R('#7b4b33', 62, 64, 16, 14); R('#935c40', 64, 62, 12, 18); R('#8b8f99', 62, 67, 16, 1); R('#8b8f99', 62, 75, 16, 1); R('#f4f7f9', 64, 61, 12, 2);
  // bench
  R('#5e3626', 126, 126, 34, 5); R('#74452f', 126, 133, 34, 5); R('#4c2d1e', 128, 138, 3, 6); R('#4c2d1e', 155, 138, 3, 6); R('#f4f7f9', 143, 124, 17, 3);
  // road out
  R('#c9c3ba', 72, 156, 34, 20); R('#8d8b92', 66, 160, 6, 16); R('#8d8b92', 106, 160, 6, 16); R('#f4f7f9', 0, 162, 66, 14); R('#f4f7f9', 112, 162, 64, 14); R('#d3dce3', 0, 162, 66, 2); R('#d3dce3', 112, 162, 64, 2);
  if (w.fallen) { R('#a9b8c6', 104, 80, 71, 5); R('#c4d0da', 105, 62, 69, 20); R('#dfe6ec', 108, 56, 63, 22); R('#f4f7f9', 113, 50, 51, 20); R('#fff', 122, 45, 32, 12); for (const [x, y] of [[111, 66], [118, 74], [127, 60], [134, 78], [142, 68], [149, 55], [156, 74], [163, 63], [168, 77], [122, 52]]) { R('#4a4552', x, y, 6, 3); R('#6f6878', x, y, 6, 1); } }
  for (let i = 0; i < 14; i++) R('#fff', (i * 41 + Math.floor(t / 60)) % 176, (i * 29 + Math.floor(t / 80)) % 176, 1, 1);
}
