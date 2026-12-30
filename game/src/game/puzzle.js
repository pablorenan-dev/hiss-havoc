// Fechadura de tambores na porta da sacristia: três tambores de pedra, cinco sinais em cada.
// Os nomes embaixo de cada tambor estão nos túmulos; o sinal entalhado no túmulo é a combinação.
// Sem a manivela os tambores não giram (o encaixe quadrado fica vazio).
import * as THREE from 'three';
import { SYMBOLS, LOCK, drawSymbol } from './docs.js';
import { itemModel } from './items.js';

const symTex = {};
function symbolTexture(sym) {
  if (symTex[sym]) return symTex[sym];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#5b5446'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
  drawSymbol(x, sym, 64, 64, 96, '#191510', 'rgba(230,220,200,0.35)');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  symTex[sym] = t;
  return t;
}

function nameTexture(name) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#3a3226'; x.fillRect(0, 0, 256, 64);
  x.font = '38px FellSC, Georgia, serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = 'rgba(240,225,190,0.3)'; x.fillText(name, 129, 35);
  x.fillStyle = '#0f0c08'; x.fillText(name, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class DrumLock {
  constructor(G, pos, rot) {
    this.G = G;
    this.solved = false;
    this.sel = 0;
    this.idx = [3, 0, 2];        // começa errado
    this.angle = [0, 0, 0];
    const g = this.group = new THREE.Group();
    g.position.copy(pos);
    g.rotation.y = rot;
    G.scene.add(g);
    const stone = G.mats.stone;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.08), stone);
    plate.position.z = -0.02;
    plate.castShadow = true; plate.receiveShadow = true;
    g.add(plate);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.05), G.mats.iron);
    frame.position.z = -0.05;
    g.add(frame);
    this.drums = [];
    const bronze = G.mats.brass;
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Group();
      d.position.set((i - 1) * 0.17, 0.08, 0.04);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.12, 20), G.mats.wetstone);
      cyl.rotation.z = Math.PI / 2;
      d.add(cyl);
      for (const sx of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 20), bronze);
        ring.rotation.z = Math.PI / 2; ring.position.x = sx * 0.055;
        d.add(ring);
      }
      SYMBOLS.forEach((sym, k) => {
        const a = k / SYMBOLS.length * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.072), new THREE.MeshStandardMaterial({ map: symbolTexture(sym), roughness: 0.8 }));
        p.position.set(0, Math.sin(a) * 0.0625, Math.cos(a) * 0.0625);
        p.rotation.x = -a;
        d.add(p);
      });
      g.add(d);
      this.drums.push(d);
      // plaquinha com o nome
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.04), new THREE.MeshStandardMaterial({ map: nameTexture(LOCK.names[i]), roughness: 0.9 }));
      n.position.set((i - 1) * 0.17, -0.04, 0.025);
      g.add(n);
    }
    // encaixe quadrado embaixo
    const sock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), G.mats.black);
    sock.position.set(0, -0.16, 0.022);
    g.add(sock);
    const sockRim = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 4), bronze);
    sockRim.rotation.z = Math.PI / 4; sockRim.position.set(0, -0.16, 0.02);
    g.add(sockRim);
    this.crank = itemModel('manivela', G.mats);
    this.crank.scale.setScalar(1.3);
    this.crank.rotation.set(-Math.PI / 2, 0, 0);
    this.crankPivot = new THREE.Group();
    this.crankPivot.position.set(0, -0.16, 0.03);
    this.crankPivot.add(this.crank);
    this.crank.position.set(0, 0, 0.07);
    this.crankPivot.visible = false;
    g.add(this.crankPivot);
    // um brilho fraquinho de vela por perto pra ler os sinais
    this.light = { pos: g.localToWorld(new THREE.Vector3(0, 0.25, 0.4)), color: new THREE.Color('#ffb066'), intensity: 0, dist: 2, flicker: 0.1, on: true, seed: 3 };
    G.lights.add([this.light]);
    this.sync(true);
  }

  sync(instant) {
    for (let i = 0; i < 3; i++) {
      const target = -this.idx[i] / SYMBOLS.length * Math.PI * 2;
      if (instant) this.angle[i] = target;
      this.target = this.target || [];
      this.target[i] = target;
    }
  }

  // modo de close-up: chamado pelo jogo a cada quadro enquanto o jogador está na fechadura
  updateView(dt, inp, hasCrank) {
    const G = this.G;
    this.crankPivot.visible = hasCrank;
    this.light.intensity = 1.2;
    if (!this.solved) {
      if (inp.hit('left')) { this.sel = (this.sel + 2) % 3; G.audio.play('stone', { vol: 0.25, rate: 1.6, bus: 'ui' }); }
      if (inp.hit('right')) { this.sel = (this.sel + 1) % 3; G.audio.play('stone', { vol: 0.25, rate: 1.6, bus: 'ui' }); }
      let turn = 0;
      if (inp.hit('forward')) turn = -1;
      if (inp.hit('back')) turn = 1;
      if (turn) {
        if (!hasCrank) {
          // sem manivela: o tambor só treme
          this.shake = 0.3;
          G.audio.play('stone', { vol: 0.5, rate: 0.7 });
        } else {
          this.idx[this.sel] = (this.idx[this.sel] + turn + SYMBOLS.length) % SYMBOLS.length;
          this.target[this.sel] += -turn / SYMBOLS.length * Math.PI * 2;
          this.crankSpin = (this.crankSpin || 0) + turn * Math.PI * 2 / SYMBOLS.length * 2;
          G.audio.play('clink', { vol: 0.55, rate: 0.6 + Math.random() * 0.1 });
          G.audio.play('stone', { vol: 0.4, rate: 1.1 });
          if (this.check()) this.solve();
        }
      }
    }
    this.shake = Math.max(0, (this.shake || 0) - dt);
    for (let i = 0; i < 3; i++) {
      this.angle[i] += (this.target[i] - this.angle[i]) * Math.min(1, dt * 10);
      const d = this.drums[i];
      d.rotation.x = this.angle[i] + (i === this.sel && this.shake > 0 ? Math.sin(this.shake * 70) * 0.04 : 0);
      d.position.z = 0.04 + (i === this.sel && !this.solved ? 0.012 : 0);
    }
    this.crankPivot.position.x += ((this.sel - 1) * 0.0 - this.crankPivot.position.x) * 0.2;
    this.crankPivot.rotation.z += ((this.crankSpin || 0) - this.crankPivot.rotation.z) * Math.min(1, dt * 8);
  }

  check() { return this.idx.every((k, i) => SYMBOLS[k] === LOCK.answer[i]); }

  solve() {
    this.solved = true;
    const G = this.G;
    G.later(0.35, () => G.audio.play('lock', { vol: 1, rate: 0.6 }));
    G.later(0.7, () => G.audio.play('rumble', { vol: 0.6, rate: 1.2 }));
    if (this.onSolve) G.later(1.5, () => this.onSolve());
  }

  // onde a câmera fica no close-up
  viewPose() {
    const p = this.group.localToWorld(new THREE.Vector3(0, 0.02, 0.58));
    const look = this.group.localToWorld(new THREE.Vector3(0, -0.01, 0));
    return { p, look };
  }
}
