// Plays the scene in a phone-sized browser several ways. Usage: node tests/play.mjs [screenshot folder]
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import assert from 'node:assert';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const root = path.resolve(import.meta.dirname, '..'), shots = process.argv[2];
const type = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : decodeURI(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': type[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
const url = `http://localhost:${server.address().port}/`;
const scene = JSON.parse(fs.readFileSync(path.join(root, 'data/scene-chambre.json')));
const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const read = p => p.evaluate(() => JSON.parse(localStorage.getItem('fievre.save')));
const canvas = async (p, x, y) => { const b = await p.locator('#room').boundingBox(); await p.touchscreen.tap(b.x + x / 176 * b.width, b.y + y / 176 * b.height); };
const visited = new Set();

async function play(name, { choices, t1, t2, typed, refresh, keyboard, explore, record, ctxOptions = devices['Pixel 7'], mobile = true }) {
  const ctx = await browser.newContext({ ...ctxOptions, permissions: ['microphone'], acceptDownloads: true }), p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text())); p.on('response', r => r.status() >= 400 && errors.push(r.url()));
  await p.goto(url); await p.click('#play'); let c = 0, ty = 0, shot = new Set(), explored = false;
  for (let i = 0; i < 400; i++) {
    let s = await read(p); const id = s.scene.node, n = scene.nodes[id]; visited.add(id);
    const kind = n.end ? 'end' : n.choice ? 'choice' : n.tiles ? 'tiles' : n.type ? 'typed' : n.walk ? 'walk' : n.speak ? 'speak' : n.narr ? 'narr' : 'line';
    if (shots && !shot.has(kind)) { shot.add(kind); await p.waitForTimeout(150); await p.screenshot({ path: `${shots}/${name}-${kind}.png` }); }
    if (mobile) assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sideways scroll at ' + id);
    if (refresh) {
      await p.reload(); await p.click('#play'); const again = await read(p);
      assert.equal(again.scene.node, id); assert.deepEqual([again.opinion, again.flags, again.suspicion, again.scene.notes], [s.opinion, s.flags, s.suspicion, s.scene.notes]);
    }
    if (kind === 'end') break;
    if (kind === 'choice') await p.locator('.pick').nth(choices[c++]).click();
    else if (kind === 'tiles') { for (const t of (id === 't1' ? t1 : t2)) await p.locator('.bank .tile').getByText(t, { exact: true }).click(); await p.click('text=Say it'); }
    else if (kind === 'typed') { await p.fill('#panel input', typed[Math.min(ty++, typed.length - 1)]); await p.click('text=Say it'); }
    else if (kind === 'walk') {
      if (explore && !explored) { explored = true; for (const [x, y] of [[20, 80], [60, 25], [140, 30], [150, 130], [97, 168], [74, 104], [88, 80]]) { await canvas(p, x, y); const back = p.getByText('Carry on', { exact: true }); await back.waitFor({ timeout: 6000 }); await p.waitForTimeout(300); if (await p.locator('.hear').count()) await back.click(); if (await back.count()) await back.click(); } }
      if (keyboard) {
        const keys = n.target === 'miroir' ? 'Down Down Right Right Right Right Up Up Right Right' : 'Up Up Left Left Left', at = [...s.scene.world.player];
        for (const k of keys.split(' ')) {
          at[0] += { Left: -1, Right: 1 }[k] || 0; at[1] += { Up: -1, Down: 1 }[k] || 0; await p.keyboard.press('Arrow' + k);
          await p.waitForFunction(at => JSON.parse(localStorage.getItem('fievre.save')).scene.world.player.join() === at, at.join(), { timeout: 5000 });
        }
        await p.keyboard.press('Enter');
      } else await canvas(p, ...(n.target === 'miroir' ? [165, 75] : [97, 22]));
      await p.waitForFunction(id => JSON.parse(localStorage.getItem('fievre.save')).scene.node !== id, id, { timeout: 8000 });
    } else {
      if (kind === 'speak' && record) { await p.click('text=🎙 Record'); await p.click('text=⏹ Stop'); await p.waitForSelector('button:has-text("▶ Me"):enabled'); }
      await p.locator('#panel .main').click(); if (kind === 'line' && (await read(p)).scene.node === id) await p.locator('#panel .main').click();
    }
  }
  const s = await read(p); assert.equal(s.scene.node, 'end', name + ' did not finish'); assert.equal(Object.values(s.days)[0].encounters, 1); assert.deepEqual(errors, [], name);
  console.log('finished:', name, '| opinion', s.opinion.margot?.score ?? 0, '| suspicion', s.suspicion.score, '| notes', s.scene.notes.length);
  return { ctx, p };
}
const [perfect] = await Promise.all([
play('good', { choices: [0, 0, 0], t1: ['Je', 'ne', 'comprends', 'pas'], t2: ['Vous', 'êtes', 'blessée'], typed: ['Je suis prête.'], refresh: true, record: true }),
play('silly', { choices: [2, 2, 1], t1: ['pas', 'vous', 'suis'], t2: ['es', 'Je', 'désolée', 'Tu'], typed: ['asdf', '🍄🍄', '<b>hello</b>'], explore: true }),
play('mistakes', { choices: [1, 1, 2], t1: ['Je', 'comprends'], t2: ['Tu', 'es', 'maladroite'], typed: ['je ne comprends pas', 'je ne suis pas prete'] }),
play('laptop', { choices: [0, 2, 0], t1: ['Je', 'suis', 'pas'], t2: ['Je', 'suis', 'désolée'], typed: ['malade'], keyboard: true, mobile: false, ctxOptions: { viewport: { width: 1366, height: 768 } } }),
play('small', { choices: [0, 2, 0], t1: ['vous', 'ne', 'comprends', 'pas'], t2: ['Vous', 'êtes', 'désolée'], typed: ['champignon'], ctxOptions: { ...devices['Galaxy S9+'], viewport: { width: 320, height: 560 } } })
]);

// export, import on a fresh device, and a bad file
const { p } = perfect, before = await read(p); await p.click('#menu-btn');
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#export')]), file = await dl.path();
if (shots) await p.screenshot({ path: shots + '/menu.png' });
const ctx2 = await browser.newContext(devices['Pixel 7']), q = await ctx2.newPage(); await q.goto(url); await q.click('#play'); await q.click('#menu-btn');
const at = (await read(q)).scene.node;
await q.setInputFiles('#import', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') }); await q.waitForFunction(() => document.querySelector('#io').textContent); assert.equal((await read(q)).scene.node, at);
await q.setInputFiles('#import', { name: 'b.json', mimeType: 'application/json', buffer: fs.readFileSync(file) }); await q.click('#ask-yes'); await q.waitForSelector('h2:has-text("À suivre")');
const after = await read(q); for (const k of ['flags', 'opinion', 'suspicion', 'scene', 'words']) assert.deepEqual(after[k], before[k], k);
console.log('export and import match'); console.log('story steps not visited:', Object.keys(scene.nodes).filter(k => !visited.has(k)).join(' ') || 'none');
await browser.close(); server.close();
