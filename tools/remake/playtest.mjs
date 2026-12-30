// Teste automático da demo inteira, sem placa de vídeo: anda, agacha, abre portas, pega itens, luta,
// resolve a fechadura, desce na cripta, foge da Mãe e chega no final. Tira fotos nos momentos-chave.
// Uso: servir a pasta game/ e rodar  node tools/remake/playtest.mjs http://localhost:8790/ pasta_das_fotos
import fs from 'fs';
import { launch } from './browser.mjs';

const [URL = 'http://localhost:8790/', OUT = '/tmp/pt', SHOTS = '1'] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const b = await launch();
const page = await b.newPage({ viewport: { width: 960, height: 540 } });
const errors = [];
page.on('pageerror', (e) => { errors.push(e.message); console.log('ERRO NA PÁGINA:', e.message); });
page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('console:', m.text().slice(0, 200)); } });
await page.goto(URL + '?play=1');
await page.waitForFunction(() => window.HH && window.HH.ready, null, { timeout: 90000 });
await page.evaluate(() => { window.HH.paused = true; window.HH.audio.start(); });
await page.waitForTimeout(4000);

// ferramentas dentro da página
await page.evaluate(() => {
  const G = window.HH;
  const T = window.T = {};
  T.tick = (sec, dt = 1 / 30) => G.advance(Math.round(sec / dt), dt, false);
  T.hold = (codes, sec) => { codes.forEach((c) => G.input.down.add(c)); T.tick(sec); codes.forEach((c) => G.input.down.delete(c)); };
  T.press = (code) => { G.input.pressed.add(code); G.input.down.add(code); G.advance(1, 1 / 30, false); G.input.down.delete(code); };
  T.tp = (x, y, z, yaw = 0, pitch = 0) => { G.player.pos.set(x, y, z); G.player.vel.set(0, 0, 0); G.player.yaw = yaw; G.player.pitch = pitch; T.tick(0.2); };
  T.look = (x, y, z) => { const p = G.player; const e = G.camera.position; p.yaw = Math.atan2(-(x - e.x), -(z - e.z)); p.pitch = Math.atan2(y - e.y, Math.hypot(x - e.x, z - e.z)); T.tick(0.1); };
  // usa a interação mais perto de um ponto (como se o jogador olhasse e apertasse E)
  T.useAt = (x, y, z) => {
    let best = null, bd = 1e9;
    for (const o of G.interact.list) { if (!o.enabled) continue; const d = Math.hypot(o.pos.x - x, o.pos.y - y, o.pos.z - z); if (d < bd) { bd = d; best = o; } }
    if (best && bd < 1.2) { best.use(best); T.tick(0.1); return best.kind; }
    return 'nada perto (' + bd.toFixed(2) + ')';
  };
  T.closeDoc = () => { if (G.ui.closeDoc) G.ui.closeDoc(); T.tick(0.1); };
  T.state = () => ({ st: G.game.state, pos: [G.player.pos.x, G.player.pos.y, G.player.pos.z].map((v) => +v.toFixed(2)), hp: G.player.hp, loaded: G.weapons.loaded, reserve: G.weapons.reserve, inv: G.inventory.list().map((i) => i.id + ':' + i.n), flags: Object.keys(G.game.flags) });
  T.creature = (id) => G.creatures.find((c) => c.id === id);
  // atira mirando na cabeça de uma criatura até ela morrer (ou acabar a munição)
  T.fight = (id, maxSec = 25) => {
    const c = T.creature(id);
    if (!c) return 'sem criatura ' + id;
    let t = 0;
    const log = [];
    while (c.alive && t < maxSec) {
      const hx = c.head.x - Math.sin(c.heading) * 0.15, hz = c.head.z - Math.cos(c.heading) * 0.15;
      T.look(hx, c.head.y, hz);
      G.input.mouse.right = true;
      T.tick(0.6);
      if (G.weapons.loaded === 0) {
        G.input.mouse.right = false;
        T.press('KeyR');
        T.tick(3.6);
        if (G.weapons.loaded === 0) { log.push('sem bala'); break; }
        continue;
      }
      T.look(c.head.x - Math.sin(c.heading) * 0.15, c.head.y, c.head.z - Math.cos(c.heading) * 0.15);
      G.input.mouse.leftPressed = true;
      G.advance(1, 1 / 30, false);
      log.push(c.state + ':' + Math.round(c.hp));
      T.tick(0.5);
      t += 1.2;
    }
    G.input.mouse.right = false;
    T.tick(0.3);
    return { alive: c.alive, hp: c.hp, t, log: log.join(' '), playerHp: G.player.hp };
  };
});

const shot = async (name) => {
  if (SHOTS !== '1') return;
  const data = await page.evaluate(() => { window.HH.advance(1, 1 / 30, true); return window.HH.snap(); });
  fs.writeFileSync(`${OUT}/${name}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
  console.log('  foto', name);
};
const ev = (f, ...a) => page.evaluate(f, ...a);
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log((ok ? 'OK   ' : 'FALHA') + ' ' + name + (info ? ' — ' + JSON.stringify(info) : '')); };

// 1. começo da estrada
let s = await ev(() => window.T.state());
check('começa na estrada', Math.abs(s.pos[2] - 121.5) < 0.5 && s.pos[1] === 0, s.pos);
await shot('01-estrada');
// anda até a tora: em pé não passa
await ev(() => window.T.hold(['KeyW'], 9));
s = await ev(() => window.T.state());
check('tora bloqueia em pé', s.pos[2] > 101.2 && s.pos[2] < 103, s.pos);
check('a travessia no campo aconteceu', s.flags.includes('crossed'));
await ev(() => { window.T.press('KeyC'); window.T.hold(['KeyW'], 3); });
s = await ev(() => window.T.state());
check('agachado passa por baixo da tora', s.pos[2] < 99.5, s.pos);
await ev(() => { window.T.press('KeyC'); window.T.tick(0.5); window.T.hold(['KeyW', 'ShiftLeft'], 8.6); });
s = await ev(() => window.T.state());
check('chega no portal da vila', s.pos[2] < 60, s.pos);
check('título da vila aparece', s.flags.includes('villageTitle'));
await shot('02-portal');

// 2. oratório: acende a vela e salva
await ev(() => { window.T.tp(-3.6, 0, 57.2, Math.PI / 2, -0.3); });
const k1 = await ev(() => window.T.useAt(-4.48, 1.5, 57.2));
s = await ev(() => window.T.state());
check('vela do oratório acende e salva', k1 === 'candle' && s.flags.includes('lit_oratorio') && (await ev(() => !!localStorage.getItem('hissMudaSave'))), k1);
await shot('03-oratorio');

// 3. casa: porta, revolver, emboscada
await ev(() => window.T.tp(-18.6, 0, 27, Math.PI / 2, 0));
const k2 = await ev(() => window.T.useAt(-20, 1.1, 26.9));
await ev(() => window.T.tick(1.5));
check('porta da casa abre', k2 === 'door' && (await ev(() => window.HH.game.flags.door_casa)) === 'open', k2);
await ev(() => { window.T.hold(['KeyW'], 1.6); });
await shot('04-casa-corredor');
await ev(() => { window.T.tp(-23, 0.06, 29.0, Math.PI, 0); });
await ev(() => window.T.useAt(-23, 1.1, 30));
await ev(() => window.T.tick(1.2));
await ev(() => window.T.tp(-23.6, 0.06, 31.3, Math.PI, -0.5));
await shot('05-quarto');
const k3 = await ev(() => window.T.useAt(-23.6, 0.65, 32.4));
await ev(() => window.T.tick(1.2));
await ev(() => window.T.closeDoc());
check('lê o bilhete e volta a jogar', (await ev(() => window.HH.game.state)) === 'play');
s = await ev(() => window.T.state());
check('pega o revólver (4 balas)', k3 === 'pickup' && s.loaded === 4, s);
// cozinha: balas, garrafada, chave e recado
await ev(() => window.T.tp(-28.5, 0.06, 24.6, Math.PI / 2, 0));
await ev(() => { window.T.useAt(-31.6, 0.98, 25.2); window.T.useAt(-29.2, 0.79, 24.0); });
await ev(() => window.T.tp(-24.6, 0.06, 22.0, Math.PI / 2, 0));
await ev(() => { window.T.useAt(-25.86, 1.5, 21.6); window.T.useAt(-25.86, 1.35, 22.25); window.T.closeDoc(); });
s = await ev(() => window.T.state());
check('pega balas, garrafada, chave e recado', s.inv.includes('ammo:6') && s.inv.includes('garrafada:1') && s.inv.includes('chaveEstufa:1'), s.inv);
// emboscada no corredor
await ev(() => window.T.tp(-21.0, 0.06, 27.5, Math.PI - 0.6, 0.1));
await ev(() => window.T.tick(1.6));
s = await ev(() => window.T.state());
const hs = await ev(() => { const c = window.T.creature('house'); return { st: c.state, y: +c.head.y.toFixed(2), vis: c.bodyMesh.visible }; });
check('a criatura cai do alçapão', s.flags.includes('houseAmbush') && hs.vis, hs);
await shot('06-emboscada');
const f1 = await ev(() => window.T.fight('house'));
check('mata a criatura da casa', !f1.alive, f1);
await shot('07-depois-da-luta');

// 4. estufa
await ev(() => window.T.tp(18.4, 0, 40, -Math.PI / 2, 0));
const k4 = await ev(() => window.T.useAt(20.0, 1.1, 40.0));
await ev(() => window.T.tick(2));
check('estufa abre com a chave', (await ev(() => window.HH.game.flags.door_estufa)) === 'open', k4);
await ev(() => { window.T.tp(29.6, 0.04, 35.0, -Math.PI / 2 - 0.4, -0.4); });
await shot('08-estufa');
await ev(() => { window.T.useAt(30.4, 0.93, 34.9); window.T.closeDoc(); window.T.useAt(30.6, 0.95, 34.0); });
await ev(() => window.T.tick(4.5));
s = await ev(() => window.T.state());
check('pega a manivela e dispara a emboscada', s.inv.includes('manivela:1') && s.flags.includes('barnAmbush'), s.inv);
await ev(() => { const G = window.HH; G.inventory.add('ammo', 12); G.god = true; });
const f2 = await ev(() => window.T.fight('barn2'));
const f3 = await ev(() => window.T.fight('barn1'));
check('mata as duas da estufa', !f2.alive && !f3.alive, { f2, f3, dano: await ev(() => window.HH.player.damageTaken) });
await ev(() => { window.HH.god = false; window.HH.player.hp = 100; });

// 5. cemitério e ossuário
await ev(() => window.T.tp(20, 0, 3.5, 0, -0.15));
await shot('09-cemiterio');
await ev(() => window.T.tp(26, 0.06, -20.6, 0, -0.2));
const k5 = await ev(() => window.T.useAt(25.7, 1.2, -21.7));
check('vela do ossuário salva', k5 === 'candle' && (await ev(() => window.HH.game.flags.lit_ossuario)), k5);

// 6. fechadura
await ev(() => window.T.tp(9.0, 0, -4.05, -Math.PI / 2, 0));
await ev(() => window.T.useAt(7.95, 1.35, -4.05));
await ev(() => window.T.tick(0.8));
await shot('10-fechadura');
const solved = await ev(() => {
  const T = window.T, G = window.HH, L = G.game.slice.lock;
  const want = ['lua', 'presa', 'olho'], SYM = ['ovo', 'lua', 'presa', 'pele', 'olho'];
  for (let i = 0; i < 3; i++) {
    while (L.sel !== i) T.press('KeyD');
    let guard = 0;
    while (SYM[L.idx[i]] !== want[i] && guard++ < 10) { T.press('KeyS'); T.tick(0.15); }
  }
  T.tick(2.5);
  return { solved: L.solved, flag: !!G.game.flags.lockSolved, state: G.game.state };
});
check('resolve a fechadura de tambores', solved.solved && solved.flag, solved);
await ev(() => window.T.tick(2));
check('porta da sacristia abre', (await ev(() => window.HH.game.flags.door_sacristia)) === 'open');

// 7. igreja e escada da cripta (anda de verdade pela escada)
await ev(() => window.T.tp(0, 0.05, -6.5, 0, -0.1));
await shot('11-igreja');
await ev(() => window.T.tp(0, 0.05, -14.6, Math.PI, -0.3));
await ev(() => { window.HH.game.slice.creatures.church && (window.HH.game.slice.creatures.church.noWake = true); window.T.hold(['KeyW'], 5); });
s = await ev(() => window.T.state());
check('desce a escada até a cripta', s.pos[1] < -4.5 && s.pos[2] > -8, s.pos);
check('título da cripta', s.flags.includes('cryptTitle'));
await shot('12-cripta');

// 8. perseguição
await ev(() => window.T.tp(0, -5.2, 2.9, Math.PI, 0));
await ev(() => window.T.hold(['KeyW'], 0.8));
s = await ev(() => window.T.state());
check('a Mãe acorda', s.flags.includes('chase'));
await ev(() => window.T.tick(1.6));
await ev(() => { window.HH.player.yaw = 0; window.T.tick(0.05); });
await shot('13-mae');
await ev(() => { window.HH.player.yaw = Math.PI; window.T.hold(['KeyW', 'ShiftLeft'], 6); });
s = await ev(() => window.T.state());
const md = await ev(() => { const m = window.HH.game.slice.mae; return +Math.hypot(m.head.x - window.HH.player.pos.x, m.head.z - window.HH.player.pos.z).toFixed(1); });
check('corre pelo túnel com a Mãe atrás (viva)', s.hp > 0 && s.pos[2] > 24, { pos: s.pos, distMae: md });
const k6 = await ev(() => window.T.useAt(0, -4.0, 30.6));
await ev(() => window.T.tick(5));
await ev(() => window.T.tick(6));
await shot('14-final');
await ev(() => window.T.tick(6));
s = await ev(() => window.T.state());
check('final: tela de fim da demonstração', s.st === 'ending' && (await ev(() => !!document.querySelector('.ending'))), { k6, st: s.st });

const fails = results.filter((r) => !r.ok);
console.log(`\n${results.length - fails.length}/${results.length} checagens ok; erros de página: ${errors.length}`);
fs.writeFileSync(`${OUT}/resultado.json`, JSON.stringify({ results, errors }, null, 1));
await b.close();
process.exit(fails.length || errors.length ? 1 : 0);
