// Foto do jogo numa posição de câmera: node tools/remake/shot.mjs URL saida.jpg [largura altura quadros]
// O laço do jogo é pausado e avançado na mão (o navegador sem placa de vídeo é lento demais pra tempo real).
import fs from 'fs';
import { launch } from './browser.mjs';
const [url, out, w = 1280, h = 720, frames = 12] = process.argv.slice(2);
const b = await launch();
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', (e) => console.log('ERRO:', e.message));
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 300)); });
await p.goto(url);
await p.waitForFunction(() => window.HH && window.HH.ready, null, { timeout: 60000 });
await p.evaluate(() => { window.HH.paused = true; });
await p.waitForTimeout(2500); // texturas carregarem
const t0 = Date.now();
const data = await p.evaluate((n) => { window.HH.advance(n); return window.HH.snap(); }, +frames);
const info = await p.evaluate(() => ({ calls: window.HH.renderer.info.render.calls, tris: window.HH.renderer.info.render.triangles, prog: window.HH.renderer.info.programs.length }));
console.log(JSON.stringify(info), 'ms/quadro', Math.round((Date.now() - t0) / +frames));
fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
await b.close();
