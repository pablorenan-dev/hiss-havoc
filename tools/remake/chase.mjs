// Teste só da perseguição da Mãe: distância entre ela e o jogador correndo pelo túnel.
import fs from 'fs';
import { launch } from './browser.mjs';
const [URL = 'http://localhost:8790/', OUT = '/tmp/chase', SHOTS = '0', WALK = '0'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
const page = await b.newPage({ viewport: { width: 960, height: 540 } });
page.on('pageerror', (e) => console.log('ERRO:', e.message));
await page.goto(URL + '?play=1');
await page.waitForFunction(() => window.HH && window.HH.ready, null, { timeout: 90000 });
await page.evaluate(() => { window.HH.paused = true; });
await page.waitForTimeout(3000);
const out = await page.evaluate(([walk]) => {
  const G = window.HH, pl = G.player, m = G.game.slice.mae;
  const tick = (s) => G.advance(Math.round(s * 30), 1 / 30, false);
  pl.pos.set(0, -5.2, 2.9); pl.yaw = Math.PI; tick(0.3);
  const log = [];
  G.input.down.add('KeyW'); if (walk !== '1') G.input.down.add('ShiftLeft');
  for (let i = 0; i < 30; i++) {
    tick(0.25);
    log.push([+(i * 0.25).toFixed(2), +pl.pos.z.toFixed(1), +m.head.x.toFixed(1), +m.head.z.toFixed(1), +Math.hypot(m.head.x - pl.pos.x, m.head.z - pl.pos.z).toFixed(1), Math.round(pl.hp), m.state]);
    if (!pl.alive) break;
  }
  return log;
}, [WALK]);
for (const l of out) console.log(l.join('\t'));
await b.close();
