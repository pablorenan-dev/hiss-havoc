// Ponto de entrada: monta o motor, o mundo e o jogo e roda o laço principal.
import * as THREE from 'three';
import { Renderer } from './engine/renderer.js';
import { Input } from './engine/input.js';
import { Physics } from './engine/physics.js';
import { AudioSys } from './engine/audio.js';
import { LightPool } from './engine/lights.js';
import { makeMaterials } from './engine/materials.js';
import { Atmosphere } from './world/atmosphere.js';
import { buildLevel } from './world/level.js';
import { loadSettings } from './game/settings.js';
import { Game } from './game/game.js';

const canvas = document.getElementById('view');
const settings = loadSettings();
const params = new URLSearchParams(location.search);

const G = {
  THREE, settings, params,
  timeUniform: { value: 0 },
  t: 0,
};
window.HH = G; // acesso de teste/depuração

const R = G.R = new Renderer(canvas, settings);
G.renderer = R.renderer;
const scene = G.scene = new THREE.Scene();
const camera = G.camera = new THREE.PerspectiveCamera(settings.fov || 72, innerWidth / innerHeight, 0.05, 420);
camera.rotation.order = 'YXZ';
scene.add(camera);
G.input = new Input(canvas, settings);
G.physics = new Physics();
G.audio = new AudioSys(settings);
G.mats = makeMaterials(G.renderer);
G.atmo = new Atmosphere(scene, G.renderer);
G.atmo.setShadowSize(R.quality.shadow);
G.level = buildLevel(G);
G.lights = new LightPool(scene, R.quality.maxLights);
G.lights.add(G.level.lights);
R.setup(scene, camera);
G.renderer.info.autoReset = false;
if (params.get('debug') === 'bright') {
  // depuração: luz de dia sem névoa pra conferir geometria
  scene.fog.density = 0.002; G.atmo.hemi.intensity = 2.5; G.atmo.moon.intensity = 2.5; G.renderer.toneMappingExposure = 1.4;
  G.atmo.rainAmount = 0;
}
if (params.get('q')) settings.quality = params.get('q');
G.game = new Game(G);

addEventListener('resize', () => R.resize());

let last = performance.now();
const camDir = new THREE.Vector3();
function step(dt, render = true) {
  G.renderer.info.reset();
  G.t += dt;
  G.timeUniform.value = G.t;
  G.game.update(dt);
  camera.getWorldDirection(camDir);
  G.lights.update(G.t, camera.position, camDir);
  G.atmo.update(dt, G.t, camera.position, G.game.roofAt);
  R.final.uniforms.uFlash.value = G.atmo.flash;
  if (render) R.render(dt, G.t);
  G.input.endFrame();
  G.frames = (G.frames || 0) + 1;
}
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  if (G.paused) return;
  const t0 = performance.now();
  step(dt);
  G.frameMs = performance.now() - t0;
}
requestAnimationFrame(frame);
// testes: avança o jogo n quadros de dt fixo e devolve a imagem do último
G.advance = (n = 1, dt = 1 / 30, render = true) => { for (let i = 0; i < n; i++) step(dt, render && i === n - 1); };
G.snap = () => G.renderer.domElement.toDataURL('image/jpeg', 0.9);
G.ready = true;
