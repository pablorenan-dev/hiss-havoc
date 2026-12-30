// O jogo: estados (título, jogando, pausa, inventário, fechadura, cena, morte, fim), salvar/carregar nas velas,
// rastro do jogador pras criaturas e as cenas de abertura e de final.
import * as THREE from 'three';
import { Player } from './player.js';
import { SPOTS } from '../world/level.js';
import { FX } from './fx.js';
import { Creature } from './creature.js';
import { Weapons } from './weapons.js';
import { Interactions } from './interact.js';
import { Inventory } from './items.js';
import { Slice } from './slice.js';
import { UI } from '../ui/ui.js';

const SAVE_KEY = 'hissMudaSave';
const LOAD_FLAG = 'hissMudaLoad';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Game {
  constructor(G) {
    this.G = G;
    this.state = 'boot';
    this.busy = false;
    this.flags = {};
    this.stats = { time: 0, kills: 0, deaths: 0 };
    this.trail = [];
    this.timers = [];
    this.clock = 0;
    G.game = this;
    G.later = (sec, fn) => this.timers.push({ t: this.clock + sec, fn });
    G.fx = new FX(G);
    G.creatures = [];
    G.interact = new Interactions(G);
    G.inventory = new Inventory(G);
    G.player = this.player = new Player(G);
    G.weapons = this.weapons = new Weapons(G);
    G.ui = this.ui = new UI(G);
    this.roofAt = (x, z, y) => {
      if (G.camera.position.y < -0.6) return true;
      for (const r of G.level.roofs) if (x > r.x0 - 0.3 && x < r.x1 + 0.3 && z > r.z0 - 0.3 && z < r.z1 + 0.3 && y < r.y) return true;
      return false;
    };
    G.applyQuality = () => { G.R.applyQuality(); };
    this.player.onDeath = () => this.onDeath();

    const save = this.readSave();
    const autoload = sessionStorage.getItem(LOAD_FLAG) === '1' && save;
    sessionStorage.removeItem(LOAD_FLAG);
    if (autoload) this.applySave(save, true);
    else this.freshState();
    this.slice = new Slice(G, this);
    this.slice.build();
    this.addLadder();
    if (autoload) this.applySave(save, false);

    // depuração / testes
    const c = G.params.get('cam');
    if (c) {
      const [x, y, z, yaw, pitch] = c.split(',').map(Number);
      this.debugCam = { x, y, z, yaw: yaw * Math.PI / 180, pitch: (pitch || 0) * Math.PI / 180 };
      this.state = 'debug';
      this.ui.hudVisible(false);
      if (G.params.get('studio')) this.studio();
      const mob = G.params.get('mob');
      if (mob) this.debugMob(mob);
      return;
    }
    if (G.params.get('play')) { this.state = 'play'; this.ui.hudVisible(true); return; }

    G.input.onUnlock = () => { if (this.state === 'play' && !this.uiOpen) this.pause(); };
    G.renderer.domElement.addEventListener('click', () => { if (this.state === 'play' && !this.uiOpen) G.input.lock(); });
    if (autoload) {
      this.state = 'paused';
      this.ui.hudVisible(true);
      this.ui.clickToPlay(() => { G.audio.start(); G.input.lock(); this.state = 'play'; this.fadeIn(1.5); });
    } else this.toTitle();
  }

  // ---------- estado inicial ----------
  freshState() {
    const G = this.G;
    this.flags = {};
    this.stats = { time: 0, kills: 0, deaths: 0 };
    G.inventory.items.clear();
    G.inventory.docs = ['carta'];
    G.inventory.add('facao');
    this.player.spawn(SPOTS.start);
    this.player.hp = 100;
  }

  readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } }

  save(checkpoint) {
    const G = this.G;
    const s = {
      v: 1, checkpoint, flags: this.flags, inv: G.inventory.toJSON(),
      gun: { has: G.weapons.hasGun, loaded: G.weapons.loaded }, hp: this.player.hp,
      stats: { ...this.stats, shots: G.weapons.stats.shots, heads: G.weapons.stats.heads, hits: G.weapons.stats.hits },
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* sem espaço */ }
    this.ui.saved();
  }

  // pre = antes de montar o roteiro (bandeiras e inventário); depois = posição e arma
  applySave(s, pre) {
    const G = this.G;
    if (pre) {
      this.flags = s.flags || {};
      this.stats = { time: s.stats?.time || 0, kills: s.stats?.kills || 0, deaths: s.stats?.deaths || 0 };
      G.inventory.load(s.inv);
      return;
    }
    if (s.gun?.has) G.weapons.giveGun(s.gun.loaded);
    G.weapons.stats.shots = s.stats?.shots || 0;
    G.weapons.stats.heads = s.stats?.heads || 0;
    G.weapons.stats.hits = s.stats?.hits || 0;
    this.player.hp = Math.max(40, s.hp || 100);
    const cp = this.slice.candles.find((c) => c.id === s.checkpoint);
    if (cp) this.player.spawn(cp.spawn); else this.player.spawn(SPOTS.start);
  }

  // ---------- título ----------
  toTitle() {
    const G = this.G;
    this.state = 'title';
    this.ui.hudVisible(false);
    G.R.final.uniforms.uFade.value = 1;
    this.fadeIn(3);
    this.ui.title(!!this.readSave(), (what) => {
      if (what === 'continue') { sessionStorage.setItem(LOAD_FLAG, '1'); location.reload(); return; }
      if (what === 'new') {
        const go = () => {
          if (!G.settings.seenControls) { G.settings.seenControls = true; G.settings.save(); this.ui.controls(() => this.startNew()); }
          else this.startNew();
        };
        this.ui.closeTitle();
        if (!G.settings.calibrated) this.ui.calibrate(go); else go();
      }
    });
  }

  startNew() {
    const G = this.G;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* nada */ }
    G.audio.start();
    G.input.lock();
    this.state = 'intro';
    this.ui.hudVisible(true);
    this.player.spawn(SPOTS.start);
    this.player.yaw = 0.35; this.player.pitch = -0.08;
    this.player.locked = true;
    G.R.final.uniforms.uFade.value = 1;
    // o motor do carro morre no escuro, depois a imagem aparece
    G.later(0.4, () => this.engineDies());
    G.later(2.4, () => this.fadeIn(4));
    G.later(4.2, () => { this.player.locked = false; this.state = 'play'; });
    G.later(9.0, () => G.audio.thunder(0.3));
  }

  engineDies() {
    const A = this.G.audio;
    if (!A.ready) { this.G.later(0.3, () => this.engineDies()); return; }
    const ctx = A.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(48, t);
    for (let i = 0; i < 10; i++) o.frequency.setValueAtTime(48 - i * 3 + (i % 2) * 8, t + i * 0.14);
    o.frequency.linearRampToValueAtTime(12, t + 1.8);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.05); g.gain.setTargetAtTime(0, t + 1.4, 0.3);
    o.connect(f).connect(g).connect(A.bus.sfx); o.start(t); o.stop(t + 3);
    for (let i = 0; i < 6; i++) A.play('clink', { vol: 0.12, rate: 0.5, delay: 2.2 + i * 0.7 + Math.random() * 0.2, pos: V(SPOTS.car.x, 0.6, SPOTS.car.z - 1.6) });
  }

  fadeIn(sec) { this.fade = { from: this.G.R.final.uniforms.uFade.value, to: 0, t: 0, sec }; }
  fadeOut(sec) { this.fade = { from: this.G.R.final.uniforms.uFade.value, to: 1, t: 0, sec }; }

  // ---------- painéis ----------
  pause() {
    const G = this.G;
    if (this.state !== 'play') return;
    this.state = 'paused';
    this.uiOpen = true;
    G.input.unlock();
    this.ui.pause((what) => {
      this.uiOpen = false;
      if (what === 'resume') { this.state = 'play'; G.input.lock(); }
      if (what === 'reload') { sessionStorage.setItem(LOAD_FLAG, '1'); location.reload(); }
      if (what === 'title') { location.href = location.pathname; }
    });
  }

  openInventory() {
    const G = this.G;
    this.state = 'inventory';
    this.uiOpen = true;
    G.input.unlock();
    this.ui.inventory(() => { this.uiOpen = false; this.state = 'play'; G.input.lock(); });
  }

  readDoc(id) {
    const prev = this.state;
    this.state = 'doc';
    this.uiOpen = true;
    this.ui.readDoc(id, () => { this.uiOpen = false; this.state = prev === 'doc' ? 'play' : prev; });
  }

  useItem(id) {
    const G = this.G, pl = this.player;
    if (id === 'garrafada') {
      if (pl.hp >= pl.maxHp) return false;
      G.inventory.take('garrafada');
      pl.heal(55);
      G.audio.play('gulp', { vol: 0.7, bus: 'ui', verb: false });
      G.audio.play('clink', { vol: 0.3, bus: 'ui', verb: false });
      return true;
    }
    return false;
  }

  enterLock(lock) {
    this.state = 'lock';
    this.lockObj = lock;
    this.lockT = 0;
    this.player.locked = true;
    this.lockFrom = { p: this.G.camera.position.clone(), q: this.G.camera.quaternion.clone(), flash: this.player.flashOn };
  }

  exitLock() {
    if (this.state !== 'lock') return;
    this.state = 'play';
    this.player.flashOn = this.lockFrom ? this.lockFrom.flash : true;
    this.player.locked = false;
    this.lockObj = null;
  }

  addLadder() {
    const G = this.G, L = G.level;
    G.interact.add({ kind: 'ladder', pos: L.dyn.ladder.clone().add(V(0, 1.2, 0)), range: 1.8, use: () => this.climbOut() });
  }

  // ---------- rastro ----------
  trailFor(c) {
    const now = this.G.t;
    if (c._crumbT !== undefined && now - c._crumbT < 0.3) return c._crumb;
    c._crumbT = now;
    const from = V(c.head.x, c.head.y + 0.2, c.head.z);
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const p = this.trail[i];
      if (p.distanceTo(from) > 30) continue;
      if (this.G.physics.clear(from, V(p.x, p.y + 0.6, p.z))) { c._crumb = p; return p; }
    }
    c._crumb = null;
    return null;
  }

  // ---------- morte ----------
  onDeath() {
    const G = this.G;
    if (this.state === 'dead') return;
    this.state = 'dead';
    this.player.locked = true;
    this.deathT = 0;
    G.audio.play('gush', { vol: 0.8 });
    G.audio.play('static', { vol: 0.15, rate: 0.5 });
    const s = this.readSave();
    if (s) { s.stats = s.stats || {}; s.stats.deaths = (s.stats.deaths || 0) + 1; try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { /* nada */ } }
    G.later(2.6, () => {
      this.uiOpen = true;
      G.input.unlock();
      this.ui.death((what) => {
        if (what === 'retry') {
          if (this.readSave()) { sessionStorage.setItem(LOAD_FLAG, '1'); location.reload(); } else location.reload();
        } else location.href = location.pathname;
      });
    });
  }

  // ---------- final ----------
  climbOut() {
    const G = this.G, pl = this.player;
    if (this.state !== 'play') return;
    this.state = 'cutscene';
    this.busy = true;
    this.slice.climbing = true;
    pl.locked = true;
    G.weapons.aim = 0;
    const L = G.level, w = L.anchors.well;
    this.cut = { t: 0, start: pl.pos.clone(), w };
    G.audio.play('metalhit', { vol: 0.5, rate: 0.6 });
    // a Mãe chega no fundo do poço e dá o bote pra cima, sem alcançar
    const m = this.slice.mae;
    G.later(0.5, () => {
      m.scriptTarget = V(w.x, 0, w.z); m.scriptSpeed = 6;
      G.audio.play('roar', { pos: V(w.x, L.cryptY + 1, w.z), vol: 1.0, rate: 0.4, ref: 8 });
    });
    G.later(1.5, () => { m.scriptRaise = 3.4; G.player.shake += 0.8; G.audio.play('slam', { vol: 1, rate: 0.5 }); G.audio.play('crush', { vol: 0.8, rate: 0.6 }); });
  }

  updateCutscene(dt) {
    const G = this.G, pl = this.player, c = this.cut;
    c.t += dt;
    const L = G.level, w = c.w, Y = L.cryptY;
    if (c.phase === undefined) {
      // subida pela escada: 3,6 s até a boca do poço
      const k = Math.min(1, c.t / 3.6);
      const e = k * k * (3 - 2 * k);
      pl.pos.set(w.x, Y + e * (-Y + 0.4), w.z + 0.35);
      pl.vel.set(0, 0, 0);
      pl.pitch = 0.5 - e * 0.35;
      pl.yaw = Math.PI;
      if (Math.floor(c.t / 0.45) !== c.step) { c.step = Math.floor(c.t / 0.45); G.audio.play('metalhit', { vol: 0.25, rate: 1.4 + Math.random() * 0.2 }); }
      if (c.t > 3.0 && !c.fading) { c.fading = true; this.fadeOut(0.6); }
      if (c.t > 3.8) { c.phase = 1; c.t = 0; this.endingScene(); }
      pl.updateCameraOnly = true;
      this.placeCamera();
      return;
    }
    // olhando a igreja: a porta aberta, a luz, a figura de capuz
    pl.pos.set(0.25, 0, 28.4);
    pl.yaw = 0.02; pl.pitch = 0.04 + Math.sin(c.t * 0.3) * 0.01;
    this.placeCamera();
    const f = this.figure;
    if (c.t > 4.6 && f) {
      f.rotation.y += (Math.PI - f.rotation.y) * Math.min(1, dt * 1.5);
      if (c.t > 5.6) f.position.z -= dt * 0.7;
    }
    if (c.t > 1.5 && !c.b1) { c.b1 = true; G.audio.churchBell(0.6, L.dyn.bellPos); }
    if (c.t > 5.0 && !c.b2) { c.b2 = true; G.audio.churchBell(0.6, L.dyn.bellPos); }
    if (c.t > 8.4 && !c.b3) { c.b3 = true; G.audio.churchBell(0.7, L.dyn.bellPos); this.fadeOut(3); }
    if (c.t > 11.5 && !c.done) {
      c.done = true;
      this.state = 'ending';
      this.uiOpen = true;
      G.input.unlock();
      this.ui.hudVisible(false);
      const st = { time: this.stats.time, shots: G.weapons.stats.shots, heads: G.weapons.stats.heads, kills: this.stats.kills, deaths: this.stats.deaths };
      this.ui.ending(st, () => { location.href = location.pathname; });
    }
  }

  // câmera presa no jogador sem ler controles (cenas)
  placeCamera() {
    const pl = this.player, cam = this.G.camera;
    cam.position.set(pl.pos.x, pl.pos.y + pl.standEye, pl.pos.z).add(pl.camOffset);
    const sh = pl.shake * pl.shake;
    pl.shake *= 0.95;
    cam.rotation.set(pl.pitch + (Math.random() - 0.5) * sh * 0.05, pl.yaw + (Math.random() - 0.5) * sh * 0.05, 0);
    cam.updateMatrixWorld();
    pl.updateFlashlight(1 / 60);
    pl.updateZone();
  }

  endingScene() {
    const G = this.G;
    // tira a Mãe (ficou lá embaixo), para a chuva, abre a igreja
    this.slice.chase = null;
    const m = this.slice.mae;
    m.remove();
    G.creatures.splice(G.creatures.indexOf(m), 1);
    G.atmo.rainAmount = 0;
    G.scene.fog.density = 0.02;
    G.atmo.skyMat.uniforms.uClear.value = 0.6;
    G.atmo.moon.intensity = 0.9;
    const d = this.slice.doors.igreja;
    d.locked = false;
    d.o.fixedSide = 1;
    d.setOpen(true, true);
    this.slice.chain.visible = false;
    G.lights.add([{ pos: V(0, 1.8, 11), color: new THREE.Color('#ffae5a'), intensity: 9, dist: 12, flicker: 0.15, on: true, seed: 9 }, { pos: V(0, 2.2, 14.6), color: new THREE.Color('#ff9a4a'), intensity: 4, dist: 9, flicker: 0.2, on: true, seed: 2 }]);
    // a figura de capuz na porta com a lamparina
    const f = this.figure = new THREE.Group();
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.55, 12, 1, true), G.mats.cloth);
    robe.position.y = 0.78;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), G.mats.cloth);
    hood.scale.set(1, 1.15, 1.1); hood.position.y = 1.6;
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), G.mats.black);
    face.position.set(0, 1.57, -0.09);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), G.mats.glassLit);
    lantern.position.set(0.28, 0.95, -0.12);
    f.add(robe, hood, face, lantern);
    f.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    f.position.set(0, 0, 12.7);
    G.scene.add(f);
    G.lights.add([{ pos: V(0.3, 1.0, 12.4), color: new THREE.Color('#ffa040'), intensity: 3, dist: 6, flicker: 0.3, on: true, seed: 4 }]);
    this.player.flashOn = false;
    G.weapons.gun.visible = false;
    this.fadeIn(2.5);
  }

  // ---------- depuração ----------
  studio() {
    const G = this.G;
    this.player.flashOn = false;
    const k = new THREE.PointLight('#ffffff', 25, 12, 2); k.position.set(-0.5, 2.6, 39); G.scene.add(k);
    const k2 = new THREE.PointLight('#88aaff', 10, 12, 2); k2.position.set(-4, 1.5, 36); G.scene.add(k2);
    G.atmo.rainAmount = 0;
  }

  debugMob(mob) {
    const G = this.G;
    const [x, z, h, st] = mob.split(',');
    const c = new Creature(G);
    if (st === 'coil') c.placeCoiled(+x, +z, null, +h);
    else { c.placeStretched(+x, +z, +h * Math.PI / 180); c.setState('rise'); c.stateT = 0.8; c.raise = 0.9; c.mouth = +(G.params.get('mouth') || 0); c.mouthTarget = c.mouth; }
    G.creatures.push(c);
    c.noWake = true;
    this.debugCreature = c;
  }

  // ---------- quadro ----------
  update(dt) {
    const G = this.G, inp = G.input, pl = this.player;
    // agenda: só anda quando o jogo anda (pausa congela)
    if (!['paused', 'inventory', 'doc'].includes(this.state)) {
      this.clock += dt;
      for (let i = this.timers.length - 1; i >= 0; i--) {
        const tm = this.timers[i];
        if (tm.t <= this.clock) { this.timers.splice(i, 1); tm.fn(); }
      }
    }
    if (this.fade) {
      const f = this.fade;
      f.t += dt;
      const k = Math.min(1, f.t / f.sec);
      G.R.final.uniforms.uFade.value = f.from + (f.to - f.from) * k;
      if (k >= 1) this.fade = null;
    }
    if (this.state === 'debug') {
      const d = this.debugCam;
      G.camera.position.set(d.x, d.y, d.z);
      G.camera.rotation.set(d.pitch, d.yaw, 0);
      G.camera.updateMatrixWorld();
      pl.updateFlashlight(dt);
      for (const c of G.creatures) { if (c === this.debugCreature && c.state === 'rise') c.stateT = 0.5; c.update(dt); }
      G.fx.update(dt);
      this.slice.update(dt);
      G.audio.setListener(G.camera);
      return;
    }
    if (this.state === 'title' || this.state === 'boot') {
      // câmera flutuando sobre a praça na chuva
      const t = G.t * 0.03;
      G.camera.position.set(Math.sin(t) * 16, 5.5 + Math.sin(t * 2.3) * 0.6, 44 + Math.cos(t) * 6);
      G.camera.lookAt(Math.sin(t) * 3, 5.0, 4);
      pl.flashOn = false;
      pl.updateFlashlight(dt);
      this.slice.update(dt);
      G.audio.setListener(G.camera);
      return;
    }
    if (this.state === 'paused' || this.state === 'inventory' || this.state === 'doc' || this.state === 'ending') {
      G.audio.setListener(G.camera);
      return;
    }
    if (this.state === 'cutscene') {
      this.updateCutscene(dt);
      for (const c of G.creatures) c.update(dt);
      this.slice.update(dt);
      G.fx.update(dt);
      for (const d of G.interact.doors || []) d.update(dt);
      G.audio.setListener(G.camera);
      return;
    }
    if (this.state === 'lock') {
      // close-up na fechadura
      this.lockT += dt;
      const pose = this.lockObj.viewPose();
      const k = Math.min(1, this.lockT / 0.6);
      const e = k * k * (3 - 2 * k);
      G.camera.position.lerpVectors(this.lockFrom.p, pose.p, e);
      const m = new THREE.Matrix4().lookAt(pose.p, pose.look, V(0, 1, 0));
      const q = new THREE.Quaternion().setFromRotationMatrix(m);
      G.camera.quaternion.slerpQuaternions(this.lockFrom.q, q, e);
      G.camera.updateMatrixWorld();
      pl.updateFlashlight(dt);
      G.weapons.gun.visible = false;
      pl.flashOn = false;
      inp.look();
      if (k >= 1) this.lockObj.updateView(dt, inp, G.inventory.has('manivela'));
      if (this.lockT > 0.4 && (inp.hit('interact') || inp.hit('pause') || inp.hit('inventory'))) this.exitLock();
      G.fx.update(dt);
      G.audio.setListener(G.camera);
      this.slice.update(dt);
      return;
    }

    // ---------- jogando ----------
    const playing = this.state === 'play';
    if (playing) {
      this.stats.time += dt;
      if (inp.hit('pause')) { this.pause(); return; }
      if (inp.hit('inventory')) { this.openInventory(); return; }
      if (inp.hit('flashlight')) pl.toggleFlash();
    }
    pl.update(dt);
    // parede perto: recolhe a arma
    const f = pl.forward();
    const wall = G.physics.ray(G.camera.position.x, G.camera.position.y, G.camera.position.z, f.x, f.y, f.z, 0.55);
    G.weapons.wallClose = !!wall;
    G.weapons.update(dt, playing && pl.alive && !this.busy);
    if (playing) G.interact.update(dt);
    else for (const d of G.interact.doors || []) d.update(dt);
    for (const c of G.creatures) c.update(dt);
    G.fx.update(dt);
    this.slice.update(dt);
    // rastro
    const last = this.trail[this.trail.length - 1];
    if (!last || last.distanceTo(pl.pos) > 0.7) { this.trail.push(pl.pos.clone()); if (this.trail.length > 50) this.trail.shift(); }
    // HUD
    const w = G.weapons;
    this.ui.setAim(w.aim, w.focus);
    const showAmmo = w.aim > 0.3 || w.reloading;
    this.ammoShowT = showAmmo ? 2.0 : (this.ammoShowT || 0) - dt;
    this.ui.setAmmo(w.loaded, w.reserve, w.hasGun && this.ammoShowT > 0);
    if (G.settings.showFps) { this.fpsAcc = (this.fpsAcc || dt) * 0.95 + dt * 0.05; this.ui.fpsEl.textContent = Math.round(1 / this.fpsAcc) + ' qps · ' + G.renderer.info.render.calls + ' chamadas'; }
    // morte: câmera cai
    if (this.state === 'dead') {
      this.deathT += dt;
      pl.camOffset.y = -Math.min(1.3, this.deathT * this.deathT * 1.6);
      G.camera.rotation.z = Math.min(1.2, this.deathT * 0.9);
      G.camera.updateMatrixWorld();
      if (this.deathT > 0.6 && !this.deathFade) { this.deathFade = true; this.fadeOut(1.8); }
    }
    G.audio.setListener(G.camera);
  }
}
