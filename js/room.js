// The bedroom: original pixel art drawn in code, 11 x 11 tiles of 16 px.
const T = 16, N = 11;
const HIT = { // tappable area in pixels, tile to stand on, way to face
  lit: [0, 44, 48, 64, [3, 5], 'l'], armoire: [48, 4, 28, 46, [3, 3], 'u'], fenetre: [80, 6, 34, 34, [6, 3], 'u'],
  feu: [124, 8, 36, 42, [8, 3], 'u'], miroir: [154, 60, 22, 40, [9, 5], 'r'], bureau: [128, 112, 48, 32, [9, 9], 'u'],
  porte: [80, 156, 34, 20, [6, 9], 'd']
};
const blocked = new Set();
const block = (x0, y0, x1, y1) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) blocked.add(x + ',' + y); };
block(0, 0, 10, 2); block(0, 10, 10, 10); block(0, 3, 2, 6); block(10, 4, 10, 5); block(8, 7, 10, 8);

export class Room {
  constructor(canvas) {
    this.c = canvas; canvas.width = canvas.height = T * N; this.g = canvas.getContext('2d');
    this.pos = [3, 5]; this.px = [48, 80]; this.path = []; this.face = 'd'; this.world = {}; this.walking = false;
    canvas.addEventListener('click', e => this.tap(e));
    addEventListener('keydown', e => this.key(e));
    let last = 0; const loop = t => { this.step(Math.min(50, t - last)); last = t; this.draw(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  setWorld(w) {
    this.world = w;
    if (w.player && !this.path.length) { this.pos = [...w.player]; this.px = this.pos.map(v => v * T); }
  }
  hits() {
    const h = { ...HIT }, near = ([x, y]) => [[x - 1, y], [x + 1, y], [x, y + 1], [x, y - 1]].find(p => this.free(...p)) || this.pos;
    if (this.world.cup) h.tasse = [66, 98, 16, 14, [4, 7], 'u'];
    if (this.world.margot) { const [x, y] = this.world.margot; h.margot = [x * T, y * T - 10, 16, 26, near([x, y]), null]; }
    return h;
  }
  free(x, y) {
    const m = this.world.margot;
    return x >= 0 && y >= 0 && x < N && y < N && !blocked.has(x + ',' + y) && !(m && m[0] === x && m[1] === y) && !(this.world.cup && x === 4 && y === 6);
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
    this.face = HIT[id]?.[5] || this.face; this.onInteract?.(id);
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
    const g = this.g, R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // wall
    R('#463a63', 0, 0, 176, 48); for (let x = 4; x < 176; x += 12) for (let y = 4 + (x / 4 % 2) * 6; y < 40; y += 12) { R('#57487a', x, y, 2, 4); R('#57487a', x - 1, y + 1, 4, 2); }
    R('#2f2745', 0, 40, 176, 8); R('#6b5a8e', 0, 40, 176, 1);
    // floor
    for (let y = 48; y < 176; y += 8) { R(y / 8 % 2 ? '#8a5f45' : '#825940', 0, y, 176, 8); R('#6d4833', 0, y + 7, 176, 1); for (let x = (y * 5) % 44; x < 176; x += 44) R('#6d4833', x, y, 1, 8); }
    // rug
    R('#6e2440', 52, 74, 84, 58); R('#c79a4b', 54, 76, 80, 54); R('#8e3350', 56, 78, 76, 50); R('#a84563', 64, 86, 60, 34); R('#c79a4b', 90, 98, 8, 10); R('#c79a4b', 86, 101, 16, 4);
    // wardrobe
    R('#2b1a16', 48, 5, 28, 46); R('#5e3626', 50, 7, 24, 41); R('#74452f', 52, 10, 9, 34); R('#74452f', 63, 10, 9, 34); R('#d6ad5c', 59, 27, 1, 4); R('#d6ad5c', 64, 27, 1, 4); R('#84523a', 46, 4, 32, 4);
    // window
    R('#30241f', 82, 6, 30, 32); R('#9fb6cd', 84, 8, 26, 28); R('#c9d6e2', 84, 8, 26, 9); R('#71855f', 84, 28, 26, 8); R('#5d7150', 84, 26, 12, 4);
    for (let i = 0; i < 9; i++) R('#fff', 84 + (i * 7 + Math.floor(t / 130)) % 26, 8 + (i * 11 + Math.floor(t / 90)) % 28, 1, 1);
    R('#30241f', 96, 8, 2, 28); R('#30241f', 84, 20, 26, 2); R('#a3324f', 78, 4, 6, 38); R('#a3324f', 110, 4, 6, 38); R('#7f2440', 80, 4, 1, 38); R('#7f2440', 113, 4, 1, 38); R('#d6ad5c', 76, 3, 42, 2);
    // fire
    R('#7b7480', 124, 10, 36, 40); R('#948c99', 122, 8, 40, 5); R('#1d1518', 130, 22, 24, 28); const f = Math.floor(t / 140) % 3;
    R('#d9501e', 134, 36 - f, 16, 12 + f); R('#f39a2b', 137, 38 - (f + 1) % 3 * 2, 10, 10 + (f + 1) % 3 * 2); R('#ffe08a', 140, 42 - f, 4, 6 + f); R('#4c2d1e', 132, 47, 20, 3);
    g.globalAlpha = .1; R('#ffae4a', 116, 50, 48, 22); g.globalAlpha = 1;
    // bed
    R('#2b1a16', 0, 44, 48, 66); R('#5e3626', 2, 46, 44, 62); R('#efe6dc', 4, 50, 40, 54); R('#fff', 8, 52, 32, 13); R('#d9cfd6', 8, 63, 32, 2);
    if (this.world.inBed) { R('#26202f', 16, 52, 16, 14); R('#fbe3da', 19, 55, 10, 9); R('#a3303f', 21, 59, 2, 2); R('#a3303f', 25, 59, 2, 2); }
    R('#8e3350', 4, 68, 40, 36); R('#a84563', 4, 68, 40, 4); R('#c79a4b', 4, 98, 40, 2); R('#6e2440', 0, 40, 5, 70); R('#6e2440', 43, 40, 5, 70); R('#8e3350', 0, 38, 48, 7); R('#c79a4b', 0, 45, 48, 1);
    // mirror
    R('#d6ad5c', 156, 58, 18, 36); R('#a9c6d6', 159, 61, 12, 30); R('#d8e8f0', 161, 63, 3, 12); R('#8f6d2f', 156, 94, 4, 4); R('#8f6d2f', 170, 94, 4, 4);
    // desk
    R('#4c2d1e', 128, 118, 48, 24); R('#7b4b33', 128, 114, 48, 10); R('#efe6dc', 136, 115, 10, 7); R('#26202f', 152, 114, 4, 5); R('#fff', 154, 109, 1, 6); R('#5e3626', 132, 127, 18, 8); R('#5e3626', 154, 127, 18, 8); R('#d6ad5c', 140, 130, 2, 2); R('#d6ad5c', 162, 130, 2, 2);
    // lower wall and door
    R('#2f2745', 0, 162, 176, 14); R('#463a63', 0, 162, 176, 3); R('#30241f', 82, 158, 30, 18); R('#74452f', 85, 161, 24, 15); R('#5e3626', 96, 161, 2, 15); R('#d6ad5c', 93, 168, 2, 2);
    if (this.world.cup) { R('#fff', 68, 104, 4, 3); R('#e8e0ea', 74, 102, 3, 4); R('#fff', 73, 108, 5, 2); R('#6b8fc0', 69, 105, 2, 1); R('#8b8f99', 64, 100, 5, 2); R('#6b4a5e', 71, 106, 3, 2); }
    // people, furthest back first
    const who = []; if (!this.world.inBed) who.push([this.px[1], () => this.person(this.px[0], this.px[1], this.face, this.path.length && t, 'sev')]);
    const m = this.world.margot; if (m) who.push([m[1] * T, () => this.person(m[0] * T, m[1] * T, this.world.inBed ? 'l' : 'd', 0, 'mar')]);
    who.sort((a, b) => a[0] - b[0]).forEach(w => w[1]());
    if (this.walking) { // markers on things you can look at
      const b = Math.floor(t / 300) % 2;
      for (const h of Object.values(this.hits())) { const x = Math.floor(h[0] + h[2] / 2), y = Math.max(1, h[1] - 6 + b); R('#2b1a16', x - 3, y - 1, 7, 4); R('#2b1a16', x - 1, y + 2, 3, 3); R('#ffe08a', x - 2, y, 5, 2); R('#ffe08a', x, y + 2, 1, 2); }
    }
  }
  person(x, y, face, moving, who) {
    const g = this.g, R = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x) + a, Math.round(y) - 9 + b, w, h); };
    const bob = moving ? Math.floor(moving / 130) % 2 : 0, mar = who === 'mar';
    const hair = mar ? '#b5562f' : '#26202f', skin = '#fbe0d2', dress = mar ? '#3a3550' : '#efe6f0', eye = mar ? '#3f6b48' : '#a3303f';
    g.globalAlpha = .25; R('#000', 2, 22, 12, 3); g.globalAlpha = 1;
    R(dress, 4, 13 - bob, 8, 5); R(dress, 3, 17 - bob, 10, 6); R(skin, 5 + bob, 23 - bob, 2, 1); R(skin, 9 - bob, 23, 2, 1);
    if (mar) { R('#fbf7ef', 6, 14 - bob, 4, 9); } else R('#d8cbdc', 3, 22 - bob, 10, 1);
    R(skin, 3, 14 - bob, 1, 4); R(skin, 12, 14 - bob, 1, 4);
    R(hair, 3, 2 - bob, 10, mar ? 11 : 15); 
    if (face !== 'u') {
      R(skin, 4, 5 - bob, 8, 7); R(hair, 4, 4 - bob, 8, 2);
      if (face === 'd') { R(eye, 5, 8 - bob, 2, 2); R(eye, 9, 8 - bob, 2, 2); }
      if (face === 'l') { R(eye, 4, 8 - bob, 2, 2); R(hair, 10, 5 - bob, 3, 8); }
      if (face === 'r') { R(eye, 10, 8 - bob, 2, 2); R(hair, 3, 5 - bob, 3, 8); }
      R(dress, 5, 13 - bob, 6, 2);
    }
    if (mar) { R('#fff', 3, 1 - bob, 10, 3); R('#d8d0c4', 3, 3 - bob, 10, 1); }
  }
}
