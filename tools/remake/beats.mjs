// Fotos de cenas específicas (pra revisar o visual): node tools/remake/beats.mjs URL pasta [lista,de,cenas]
import fs from 'fs';
import { launch } from './browser.mjs';
const [URL = 'http://localhost:8790/', OUT = '/tmp/beats', ONLY = ''] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
const page = await b.newPage({ viewport: { width: 960, height: 540 } });
page.on('pageerror', (e) => console.log('ERRO:', e.message));
await page.goto(URL + '?play=1');
await page.waitForFunction(() => window.HH && window.HH.ready, null, { timeout: 90000 });
await page.evaluate(() => { window.HH.paused = true; });
await page.waitForTimeout(3500);
await page.evaluate(() => {
  const G = window.HH;
  window.T = {
    tick: (s) => G.advance(Math.round(s * 30), 1 / 30, false),
    tp: (x, y, z, yaw, pitch = 0) => { G.player.pos.set(x, y, z); G.player.yaw = yaw; G.player.pitch = pitch; G.player.flashDir.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); window.T.tick(0.4); },
  };
});
const scenes = {
  estrada: () => { T.tp(0.6, 0, 121.5, 0.15, -0.05); },
  tora: () => { T.tp(0.3, 0, 104.5, 0.0, -0.05); },
  portal: () => { T.tp(0.6, 0, 66, -0.1, 0.05); },
  praca: () => { T.tp(-6, 0, 46, -0.35, 0.05); },
  casa: () => { T.tp(-16, 0, 27.5, Math.PI / 2 - 0.2, 0.05); },
  corredor: () => { T.tp(-21.0, 0.06, 28.8, Math.PI - 0.7, 0.0); },
  cozinha: () => { T.tp(-26.8, 0.06, 26.2, Math.PI / 2 + 0.5, -0.15); },
  estufa: () => { T.tp(21.0, 0.04, 39.0, -Math.PI / 2 - 0.25, 0.12); },
  cemiterio: () => { T.tp(17, 0, 4, -0.3, -0.08); },
  tumulo: () => { T.tp(14.5, 0, 0.6, 0, -0.35); },
  fechadura: () => { T.tp(9.0, 0, -4.05, -Math.PI / 2, 0); window.HH.game.slice.lock; window.HH.game.enterLock(window.HH.game.slice.lock); T.tick(1.0); },
  igreja: () => { window.HH.game.exitLock && window.HH.game.exitLock(); T.tp(0, 0.05, 6.0, 0, 0.05); },
  altar: () => { T.tp(-1.8, 0.05, -8.0, 0.15, -0.12); },
  cripta: () => { T.tp(-5.5, -5.2, -6.5, -2.3, -0.1); },
  tunel: () => { T.tp(0, -5.2, 8, Math.PI, 0); },
  monstro: () => { const G = window.HH; G.god = true; G.weapons.giveGun(6); T.tp(-21.0, 0.06, 27.8, Math.PI - 0.55, 0.12); T.tick(1.0); const c = G.creatures.find((x) => x.id === 'house'); T.tick(0.8); const e = G.camera.position; G.player.yaw = Math.atan2(-(c.head.x - e.x), -(c.head.z - e.z)); G.player.pitch = Math.atan2(c.head.y - 0.2 - e.y, Math.hypot(c.head.x - e.x, c.head.z - e.z)); G.player.flashDir.set(c.head.x - e.x, c.head.y - e.y, c.head.z - e.z).normalize(); G.advance(3, 1 / 30, false); },
  bote: () => { const G = window.HH; const c = G.creatures.find((x) => x.id === 'house'); c.setState('windup'); c.stateT = 0.4; G.advance(8, 1 / 30, false); const e = G.camera.position; G.player.yaw = Math.atan2(-(c.head.x - e.x), -(c.head.z - e.z)); G.player.pitch = Math.atan2(c.head.y - 0.1 - e.y, Math.hypot(c.head.x - e.x, c.head.z - e.z)); G.player.flashDir.set(c.head.x - e.x, c.head.y - e.y, c.head.z - e.z).normalize(); G.input.mouse.right = true; G.advance(10, 1 / 30, false); },
  mae: () => { const G = window.HH; G.input.mouse.right = false; T.tp(3.2, -5.2, 3.0, -0.6, -0.15); G.game.slice.startChase(); T.tick(1.2); const m = G.game.slice.mae; const e = G.camera.position; G.player.yaw = Math.atan2(-(m.head.x - e.x), -(m.head.z - e.z)); G.player.flashDir.set(m.head.x - e.x, m.head.y - e.y, m.head.z - e.z).normalize(); G.advance(2, 1 / 30, false); },
  criatura: () => { const G = window.HH; const c = G.creatures.find((x) => x.id === 'cem'); c.noWake = true; T.tp(25.2, 0, -10.5, 2.4, -0.25); },
};
for (const [name, f] of Object.entries(scenes)) {
  if (ONLY && !ONLY.split(',').includes(name)) continue;
  await page.evaluate(`(${f.toString()})()`);
  const t0 = Date.now();
  const data = await page.evaluate(() => { window.HH.advance(1, 1 / 30, true); return window.HH.snap(); });
  fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
  const info = await page.evaluate(() => [window.HH.renderer.info.render.calls, window.HH.renderer.info.render.triangles]);
  console.log(name, 'chamadas', info[0], 'triângulos', info[1], (Date.now() - t0) + ' ms');
}
await b.close();
