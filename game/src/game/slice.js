// O roteiro da demo: o que está onde, quem dorme onde, o que acontece quando.
// Tudo guiado por bandeiras (flags) pra salvar e carregar em qualquer vela.
import * as THREE from 'three';
import { Creature } from './creature.js';
import { DrumLock } from './puzzle.js';
import { GRAVES, OPEN_GRAVE, drawSymbol } from './docs.js';
import { ITEMS } from './items.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function canvasTex(w, hgt, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = hgt;
  draw(c.getContext('2d'), w, hgt);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function grain(x, w, hgt, n = 900, a = 0.12) {
  for (let i = 0; i < n; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * a})`; x.fillRect(Math.random() * w, Math.random() * hgt, 2, 2); }
}

export class Slice {
  constructor(G, game) {
    this.G = G;
    this.game = game;
    this.L = G.level;
    this.flags = game.flags;
    this.creatures = {};
    this.t = 0;
    this.musicT = 0;
    this.tension = 0;
  }

  build() {
    const G = this.G, L = this.L, I = G.interact, F = this.flags;
    const D = L.dyn, A = L.anchors;

    // ---------- placas e quadros ----------
    const signTex = canvasTex(512, 96, (x, w, hh) => {
      x.fillStyle = '#2a1d12'; x.fillRect(0, 0, w, hh); grain(x, w, hh, 1500, 0.2);
      x.font = '64px FellSC, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(220,200,160,0.22)'; x.fillText('VILA VÍBORA', w / 2 + 2, hh / 2 + 4);
      x.fillStyle = '#0d0906'; x.fillText('VILA VÍBORA', w / 2, hh / 2 + 2);
    });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.62, 0.06), [G.mats.timber, G.mats.timber, G.mats.timber, G.mats.timber, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.85 }), G.mats.timber]);
    sign.position.copy(D.signPos); sign.rotation.z = 0.03; sign.castShadow = true;
    G.scene.add(sign);
    const store = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.55), new THREE.MeshStandardMaterial({ roughness: 0.9, map: canvasTex(512, 84, (x, w, hh) => {
      x.fillStyle = '#5a4a32'; x.fillRect(0, 0, w, hh); grain(x, w, hh, 1200, 0.25);
      x.font = '44px FellSC, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1b130b';
      x.fillText('SECOS E MOLHADOS  ·  LENZ', w / 2, hh / 2 + 2);
    }) }));
    store.position.copy(D.storeSignPos); store.rotation.y = -Math.PI / 2;
    G.scene.add(store);
    // retratos com o rosto raspado
    for (const [x, y, z] of D.portraits) {
      const tex = canvasTex(128, 160, (c, w, hh) => {
        c.fillStyle = '#2c241a'; c.fillRect(0, 0, w, hh);
        const g2 = c.createRadialGradient(64, 70, 10, 64, 80, 90); g2.addColorStop(0, '#7a6a52'); g2.addColorStop(1, '#2a2117');
        c.fillStyle = g2; c.fillRect(8, 8, w - 16, hh - 16);
        c.fillStyle = '#1b140d'; c.beginPath(); c.ellipse(64, 66, 26, 32, 0, 0, 6.28); c.fill();
        c.fillRect(30, 96, 68, 60);
        c.strokeStyle = 'rgba(210,200,180,0.7)'; c.lineWidth = 2;
        for (let i = 0; i < 26; i++) { c.beginPath(); c.moveTo(40 + Math.random() * 48, 40 + Math.random() * 20); c.lineTo(40 + Math.random() * 48, 70 + Math.random() * 30); c.stroke(); }
        grain(c, w, hh, 600, 0.3);
      });
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.03), G.mats.timber);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.44), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      const g = new THREE.Group(); g.add(fr, pic); pic.position.z = 0.017;
      g.position.set(x, y, z);
      g.rotation.y = x > -27 ? -Math.PI / 2 : Math.PI / 2;
      if (x > -27) g.position.x = -26.13 + 0.07; else g.position.x = -31.85 + 0.0;
      if (x > -27) g.rotation.y = Math.PI / 2;
      g.rotation.z = (Math.random() - 0.5) * 0.08;
      G.scene.add(g);
    }

    // ---------- túmulos ----------
    D.graves.forEach((gr, i) => this.gravePlaque(GRAVES[i], gr.x, gr.z, gr.kind));
    this.gravePlaque(OPEN_GRAVE, D.openGrave.x + 0.25, D.openGrave.z - 1.1, 0, 0.22);

    // ---------- portas ----------
    this.doors = {};
    const door = (id, o) => {
      const d = I.door({ id, ...o });
      if (F['door_' + id] === 'open') { d.locked = false; d.setOpen(true, true); }
      else if (F['door_' + id] === 'unlocked') d.locked = false;
      const prevOpen = o.onOpen;
      d.o.onOpen = (dd) => { F['door_' + id] = 'open'; prevOpen && prevOpen(dd); };
      const prevUn = o.onUnlock;
      d.o.onUnlock = (dd) => { F['door_' + id] = 'unlocked'; prevUn && prevUn(dd); };
      this.doors[id] = d;
      return d;
    };
    door('casa', { hinge: V(-20, 0.06, 27 - 0.575), rot: -Math.PI / 2, w: 1.15, h: 2.12 });
    door('cozinha', { hinge: V(-26, 0.06, 23.0), rot: -Math.PI / 2, w: 1.0, h: 2.06, open: true });
    door('sala', { hinge: V(-26, 0.06, 30.5), rot: -Math.PI / 2, w: 1.0, h: 2.06 });
    door('quarto', { hinge: V(-23.52, 0.06, 30), rot: 0, w: 1.0, h: 2.06 });
    door('estufa', { hinge: V(20, 0.02, 38.9), rot: -Math.PI / 2, w: 2.2, h: 2.98, locked: true, key: 'chaveEstufa', keyName: 'a chave da estufa', chain: true, consumeKey: true, mat: 'timber' });
    door('portao', { hinge: V(19.0, 0, 6), rot: 0, w: 2.0, h: 1.5, mat: 'iron', open: true, swing: 1.2, fixedSide: -1 });
    door('ossuario', { hinge: V(25.35, 0.06, -16.5), rot: 0, w: 1.3, h: 2.28 });
    door('sacristia', { hinge: V(7.5, 0.06, -2.375), rot: Math.PI / 2, w: 1.25, h: 2.28, locked: true, lockedSound: 'stone' });
    door('igreja', { hinge: V(-0.75, 0.0, 13.2), rot: 0, w: 1.5, h: 3.0, locked: true, chain: true, mat: 'timber' });
    // corrente na porta da igreja
    this.chain = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const l = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 5, 10), G.mats.iron);
      l.position.set(-0.5 + i * 0.12, 1.25 + Math.sin(i / 8 * Math.PI) * -0.12, 13.32);
      l.rotation.y = i % 2 ? Math.PI / 2 : 0;
      this.chain.add(l);
    }
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.04), G.mats.iron);
    pad.position.set(0, 1.08, 13.35); this.chain.add(pad);
    G.scene.add(this.chain);

    // ---------- fechadura de tambores ----------
    this.lock = new DrumLock(G, V(7.88, 1.35, -4.05), Math.PI / 2);
    if (F.lockSolved) { this.lock.solved = true; this.lock.idx = [1, 2, 4]; this.lock.sync(true); this.doors.sacristia.locked = false; }
    I.add({ kind: 'lock', pos: V(7.95, 1.35, -4.05), range: 1.6, use: () => { if (!this.lock.solved) this.game.enterLock(this.lock); } });
    this.lock.onSolve = () => {
      F.lockSolved = true;
      this.doors.sacristia.locked = false;
      this.game.exitLock();
      G.later(0.4, () => this.doors.sacristia.setOpen(true));
    };

    // ---------- itens ----------
    const pick = (key, id, pos, n, extra = {}) => {
      if (F['took_' + key]) return null;
      return I.pickup(id, pos, {
        key, ...extra,
        onTake: (o) => {
          F['took_' + key] = true;
          if (id === 'doc') { G.inventory.addDoc(extra.doc); this.game.readDoc(extra.doc); return; }
          if (id === 'revolver') { G.weapons.giveGun(4); G.inventory.add('revolver'); G.inventory.addDoc('bilhete'); G.ui.pickup(ITEMS.revolver.name); G.audio.play('cloth', { vol: 0.7 }); G.audio.play('metalhit', { vol: 0.3, rate: 1.6 }); G.later(0.9, () => this.game.readDoc('bilhete')); this.onGun(); return; }
          G.inventory.add(id, n);
          G.ui.pickup(ITEMS[id].name + (ITEMS[id].stack ? '  ×' + n : ''));
          G.audio.play(id === 'ammo' ? 'ammo' : id === 'garrafada' ? 'clink' : 'pickup', { vol: 0.7 });
          if (extra.after) extra.after();
        },
      });
    };
    // casa
    pick('revolver', 'revolver', D.bedItem, 1, { rot: 0.4 });
    pick('balas_cozinha', 'ammo', V(-31.6, 0.98, 25.2), 6);
    pick('garrafa_cozinha', 'garrafada', V(-29.2, 0.79, 24.0), 1);
    pick('chave', 'chaveEstufa', V(-25.86, 1.5, 21.6), 1, { rot: Math.PI / 2, model: 'chaveEstufa' });
    pick('recado', 'doc', V(-25.86, 1.35, 22.25), 1, { doc: 'recado', model: 'doc', rot: 0 });
    // estufa
    pick('manivela', 'manivela', D.crankPos, 1, { rot: 0.3, after: () => this.barnAmbush() });
    pick('balas_estufa', 'ammo', V(21.3, 0.81, 46.5), 6);
    pick('caderno', 'doc', V(30.4, 0.93, 34.9), 1, { doc: 'caderno', model: 'doc' });
    pick('garrafa_estufa', 'garrafada', V(31.2, 0.92, 46.8), 1);
    // ossuário
    const oz = A.ossuary.z - 2.7;
    pick('balas_ossuario', 'ammo', V(A.ossuary.x + 0.4, 1.02, oz), 6);
    pick('sermao', 'doc', V(A.ossuary.x - 0.5, 1.02, oz + 0.05), 1, { doc: 'sermao', model: 'doc' });
    // igreja
    pick('balas_igreja', 'ammo', V(-3.9, 0.48, -2.4), 6);
    pick('garrafa_igreja', 'garrafada', V(1.0, 1.44, -19.1), 1);

    // ---------- velas (salvar) ----------
    this.candles = [];
    const candle = (id, pos, light, spawn) => {
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), G.mats.flame);
      flame.scale.set(0.7, 1.6, 0.7);
      flame.position.copy(pos);
      G.scene.add(flame);
      const c = { id, pos, light, flame, spawn, lit: !!F['lit_' + id] };
      flame.visible = c.lit; light.on = c.lit;
      if (c.lit) light.intensity = 2.4;
      I.add({ kind: 'candle', pos: pos.clone(), range: 1.7, use: () => this.lightCandle(c) });
      this.candles.push(c);
    };
    candle('oratorio', D.shrineFlame, D.shrineLight, { x: -3.5, y: 0, z: 57.2, yaw: 0 });
    candle('ossuario', D.ossuaryCandle, D.ossuaryLight, { x: A.ossuary.x, y: 0.05, z: A.ossuary.z - 0.6, yaw: Math.PI });

    // ---------- interação com coisas que só respondem ----------
    I.add({ kind: 'well', pos: V(0, 1.0, 30), range: 1.8, use: () => { G.audio.play('splash', { pos: V(0, -4, 30), vol: 0.5, rate: 0.6, delay: 1.1 }); G.audio.play('stone', { vol: 0.4 }); } });
    I.add({ kind: 'car', pos: V(A.car.x - 0.9, 1.0, A.car.z + 0.4), range: 1.6, use: () => { G.audio.play('clink', { vol: 0.5, rate: 0.6 }); G.audio.play('metalhit', { vol: 0.3, rate: 0.6 }); } });

    // ---------- igreja: feixes de luar pelas janelas, velas em volta da boca da cripta ----------
    this.buildChurchLight();
    this.buildBarnHangings();
    // ---------- faróis do carro ----------
    this.headlights = [];
    for (const sx of [-0.6, 0.6]) {
      const l = new THREE.SpotLight('#ffe7b8', 0, 46, 0.42, 0.5, 1.4);
      l.position.set(A.car.x + sx, 0.6, A.car.z - 2.45);
      l.target.position.set(A.car.x + sx * 2, 0.0, A.car.z - 30);
      l.castShadow = sx < 0;
      if (l.castShadow) { l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0004; l.shadow.camera.near = 0.5; l.shadow.camera.far = 46; }
      G.scene.add(l, l.target);
      this.headlights.push(l);
    }
    // ---------- criaturas ----------
    this.makeCreatures();

    // ---------- gatilhos ----------
    I.trigger('portal', -6, 50, 6, 60.5, () => {
      if (!F.villageTitle) { F.villageTitle = true; G.ui.area('Vila Víbora', 'Vale do Rio Pardo, junho de 1987'); }
    });
    I.trigger('cripta', -7, -8, 7, 4, () => { if (!F.cryptTitle) { F.cryptTitle = true; G.ui.area('Cripta'); } }, { y1: -2 });
    I.trigger('travessia', -6, 103, 6, 108, () => this.fieldCrossing(), { when: () => !F.crossed });
    I.trigger('corredor', -26, 20.2, -20.2, 29.8, () => this.houseAmbush(), { continuous: true, when: () => G.weapons.hasGun && !F.houseAmbush });
    I.trigger('acorda', 11, -26, 33, 6, () => { const c = this.creatures.cem; if (c && c.alive) c.noWake = false; });
    I.trigger('maeAcorda', -2.2, 1.0, 2.2, 3.6, () => this.startChase(), { y1: -2, when: () => !F.chase });
  }

  buildChurchLight() {
    const G = this.G;
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: G.timeUniform },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uT; varying vec2 vUv;
        void main(){ float a = smoothstep(0.0, 0.15, vUv.y) * (1.0 - vUv.y) * smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
          a *= 0.13 * (0.85 + 0.15 * sin(uT * 0.7 + vUv.y * 6.0));
          gl_FragColor = vec4(vec3(0.55, 0.65, 0.85) * a, a); }`,
    });
    const dir = G.atmo.moonDir.clone().negate().normalize();
    for (const z of [-16, -9, -2, 4]) {
      // feixe: plano comprido saindo da janela oeste na direção da luz da lua
      const len = 9;
      const g = new THREE.PlaneGeometry(1.1, len);
      g.translate(0, -len / 2, 0);
      const m = new THREE.Mesh(g, mat);
      const from = V(-7.2, 5.0, z);
      m.position.copy(from);
      m.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
      m.rotateY(0.6);
      m.renderOrder = 5;
      G.scene.add(m);
      const m2 = m.clone(); m2.rotateY(Math.PI / 2); G.scene.add(m2);
    }
    // velas no chão em volta da boca da cripta (o olho vai pra lá sozinho)
    const pts = [[-1.5, -14.6], [1.5, -14.6], [-1.6, -12.4], [1.6, -12.2], [-1.4, -10.4], [1.3, -10.5], [0.2, -15.0]];
    for (const [x, z] of pts) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.12 + Math.random() * 0.12, 7), G.mats.wax);
      c.position.set(x, 0.12, z);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), G.mats.flame);
      f.scale.set(0.7, 1.6, 0.7);
      f.position.set(x, 0.24 + Math.random() * 0.05, z);
      G.scene.add(c, f);
    }
    G.lights.add([
      { pos: V(-1.5, 0.5, -12.5), color: new THREE.Color('#ff9a48'), intensity: 2.2, dist: 6, flicker: 0.35, on: true, seed: 11 },
      { pos: V(1.5, 0.5, -11.5), color: new THREE.Color('#ff9a48'), intensity: 2.0, dist: 6, flicker: 0.35, on: true, seed: 17 },
    ]);
  }

  // estufa: folhas de fumo e peles de cobra penduradas nas varas
  buildBarnHangings() {
    const G = this.G, racks = this.L.dyn.racks;
    const leafG = new THREE.PlaneGeometry(0.22, 0.55);
    leafG.translate(0, -0.27, 0);
    const skinG = new THREE.PlaneGeometry(0.16, 1.6, 1, 8);
    skinG.translate(0, -0.8, 0);
    const sp = skinG.attributes.position;
    for (let i = 0; i < sp.count; i++) { const y = sp.getY(i); sp.setX(i, sp.getX(i) * (0.4 + 0.6 * (1 + y / 1.6)) + Math.sin(y * 5) * 0.03); }
    skinG.computeVertexNormals();
    const skinMat = new THREE.MeshStandardMaterial({ map: G.mats.skin.map, normalMap: G.mats.skin.normalMap, color: '#d8cdb4', roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
    const leaves = [], skins = [];
    for (const r of racks) {
      for (let x = r.x0; x < r.x1; x += 0.16 + Math.random() * 0.1) {
        if (r.y < 3 && Math.random() < 0.45) continue;
        if (Math.random() < 0.06 && r.y > 3) skins.push([x, r.y, r.z]);
        else leaves.push([x, r.y, r.z]);
      }
    }
    const put = (geo, mat, list, sx) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      list.forEach(([x, y, z], i) => {
        e.set((Math.random() - 0.5) * 0.3, Math.random() * 3.14, (Math.random() - 0.5) * 0.25);
        q.setFromEuler(e);
        const s = sx * (0.8 + Math.random() * 0.4);
        m.compose(V(x, y, z + (Math.random() - 0.5) * 0.1), q, V(s, s, s));
        im.setMatrixAt(i, m);
      });
      im.castShadow = true; im.receiveShadow = true;
      G.scene.add(im);
    };
    put(leafG, G.mats.leaf, leaves, 1);
    put(skinG, skinMat, skins, 1);
  }

  gravePlaque(gr, x, z, kind, tilt = 0) {
    const G = this.G;
    const tex = canvasTex(256, 192, (c, w, hh) => {
      c.fillStyle = '#7d776a'; c.fillRect(0, 0, w, hh); grain(c, w, hh, 2200, 0.22);
      c.font = '30px FellSC, Georgia, serif'; c.textAlign = 'center';
      const name = gr.name.toUpperCase();
      c.fillStyle = 'rgba(240,235,220,0.25)'; c.fillText(name, w / 2 + 1, 38);
      c.fillStyle = '#1a1712'; c.fillText(name, w / 2, 37);
      c.font = '22px Fell, Georgia, serif';
      c.fillText(gr.years, w / 2, 66);
      drawSymbol(c, gr.sym, w / 2, 128, 86);
      // limo
      for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(40,60,25,${Math.random() * 0.35})`; c.beginPath(); c.arc(Math.random() * w, hh - Math.random() * 40, 4 + Math.random() * 10, 0, 6.28); c.fill(); }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    const y = kind === 1 ? 0.42 : 0.62;
    const zz = kind === 1 ? z + 0.09 : z + 0.1;
    m.position.set(x, y, zz);
    m.rotation.x = kind === 2 ? -0.08 : 0.02 + tilt;
    if (kind === 1) { m.scale.set(0.42, 0.42, 1); m.position.y = 0.3; }
    m.receiveShadow = true;
    G.scene.add(m);
  }

  makeCreatures() {
    const G = this.G, F = this.flags, L = this.L;
    const add = (id, opt, setup) => {
      if (F['dead_' + id]) return null;
      const c = new Creature(G, { id, ...opt });
      c.onDeath = () => { F['dead_' + id] = true; this.game.stats.kills++; };
      c.onAlert = () => this.alert(c);
      G.creatures.push(c);
      this.creatures[id] = c;
      setup(c);
      return c;
    };
    if (!F.crossed) add('field', { hp: 999 }, (c) => { c.placeStretched(14, 92, Math.PI / 2); c.show(false); c.state = 'off'; });
    add('house', {}, (c) => { c.state = 'off'; c.show(false); if (F.houseAmbush) { c.placeStretched(-23, 24, 0); c.setState('hunt'); } });
    add('cem', { tint: '#7d7668' }, (c) => { c.placeCoiled(28.4, -12.8, 0, 1.2); c.noWake = true; });
    add('barn1', { windupTime: 0.74, biteDamage: 20 }, (c) => { c.state = 'off'; c.show(false); });
    add('barn2', { tint: '#8a8070', windupTime: 0.74, biteDamage: 20 }, (c) => { c.placeCoiled(22.3, 34.2, 0.04, 2); c.noWake = true; });
    add('church', { tint: '#9a8f7a' }, (c) => { c.placeCoiled(-3.4, -17.2, 0.4, 0.6); });
    // a Mãe: enorme, enrolada no poço da cripta
    const P = L.dyn.pool;
    const mae = this.mae = new Creature(G, { id: 'mae', scale: 4.3, joints: 74, hp: 9999, radius: 0.2, tint: '#4a463c', speed: 4 });
    mae.placeCoiled(P.x, P.z, L.cryptY - 0.55, 2.4);
    // aperta a espiral pra caber no poço
    for (const j of mae.joints) { const dx = j.x - P.x, dz = j.z - P.z, d = Math.hypot(dx, dz); const k = Math.min(1, 2.7 / Math.max(d, 0.01)); j.x = P.x + dx * k; j.z = P.z + dz * k; }
    mae.head.set(P.x + 0.4, L.cryptY + 0.25, P.z + 2.4);
    mae.heading = 0.2;
    mae.noWake = true;
    mae.biteDamage = 200;
    mae.slitherAmp = 0.12;
    mae.ignoreLow = true;
    mae.state = F.chase ? 'off' : 'dormant';
    mae.updateMesh(); mae.updateHead(0);
    G.creatures.push(mae);
  }

  alert(c) {
    const G = this.G;
    if (c.id === 'mae') return;
    if ((this.lastStinger || 0) + 8 < this.t) { G.audio.stinger(0.3); this.lastStinger = this.t; }
  }

  // ---------- cenas ----------
  fieldCrossing() {
    const G = this.G, F = this.flags, c = this.creatures.field;
    if (!c) return;
    F.crossed = true;
    c.show(true);
    c.placeStretched(13, 93.5, Math.PI / 2);
    c.setState('script');
    c.noCollide = true;
    c.scriptTarget = V(-20, 0, 92.5);
    c.scriptSpeed = 7.5;
    c.scriptRaise = 0.15;
    c.slitherAmp = 0.5;
    G.audio.play('rattle', { pos: V(10, 0.5, 93), vol: 1.0, rate: 0.9 });
    G.later(0.5, () => G.audio.play('snakehiss', { pos: V(0, 0.5, 93), vol: 0.8, rate: 0.8 }));
    c.onArrive = () => { c.remove(); G.creatures.splice(G.creatures.indexOf(c), 1); };
    G.later(9, () => { if (c.state !== 'off') { c.remove(); const i = G.creatures.indexOf(c); if (i >= 0) G.creatures.splice(i, 1); } });
  }

  onGun() {
    const G = this.G;
    // barulho no forro quando ele pega a arma: alguma coisa se mexe em cima da casa
    G.later(2.5, () => { G.audio.play('wood', { pos: V(-24, 3.4, 26), vol: 0.9, rate: 0.7 }); G.audio.play('creak', { pos: V(-24, 3.4, 26), vol: 0.7, rate: 0.6 }); });
    G.later(4.3, () => G.audio.play('flutter', { pos: V(-23, 3.4, 23), vol: 0.6, rate: 0.6 }));
  }

  houseAmbush() {
    const G = this.G, F = this.flags, c = this.creatures.house;
    if (!c || F.houseAmbush) return;
    // só quando o jogador está longe o bastante do alçapão pra ver a queda
    const hp = this.L.dyn.hatch;
    const d = Math.hypot(G.player.pos.x - hp.x, G.player.pos.z - hp.z);
    if (d < 2.2 || d > 6.5) return;
    F.houseAmbush = true;
    G.audio.play('slam', { pos: hp, vol: 1.0, rate: 0.8 });
    G.audio.play('wood', { pos: hp, vol: 1.0, rate: 0.6 });
    G.fx.emit(40, hp.clone().add(V(0, -0.1, 0)), { dir: V(0, -1, 0), spread: 0.8, speed: 0.8, life: 2.0, gravity: 1.2, drag: 1.5, color: [0.25, 0.22, 0.18], size: 0.05, alpha: 0.5 });
    // a criatura desce de cabeça pelo alçapão: o corpo vem atrás pela corda
    c.show(true);
    c.state = 'drop';
    const J = c.joints;
    for (let i = 0; i < c.N; i++) J[i].set(hp.x + Math.sin(i * 0.5) * 0.08, hp.y + 0.1 + i * c.spacing, hp.z + Math.cos(i * 0.5) * 0.08);
    c.head.set(hp.x, hp.y - 0.2, hp.z);
    c.dropping = true;
    c.hangY = hp.y;
    c.raise = 1.6;
    G.audio.play('screech', { pos: hp, vol: 1.0, rate: 0.75, delay: 0.25 });
    G.audio.stinger(0.4);
    this.lastStinger = this.t;
    G.player.shake += 0.4;
    G.later(0.9, () => { c.dropping = false; c.setState('rise'); c.stateT = 0.6; });
  }

  barnAmbush() {
    const G = this.G, F = this.flags;
    if (F.barnAmbush) return;
    F.barnAmbush = true;
    const furnace = this.L.dyn.furnace;
    // a brasa abaixa, uma pele cai da vara, uma acorda no canto e outra desce do jirau
    for (let k = 1; k <= 8; k++) G.later(k * 0.14, () => { furnace.mul = k === 8 ? 0.45 : k % 2 ? 0.2 : 0.7; });
    G.audio.play('rumble', { pos: V(26, 5, 40), vol: 0.6, rate: 0.7 });
    const b2 = this.creatures.barn2;
    if (b2 && b2.alive) G.later(1.2, () => { b2.noWake = false; b2.wake(); });
    const b1 = this.creatures.barn1;
    if (b1 && b1.alive) {
      G.later(2.6, () => {
        // desce da vara alta perto do portão
        const x = 23.2, z = 40.5;
        b1.show(true);
        b1.state = 'drop';
        for (let i = 0; i < b1.N; i++) b1.joints[i].set(x + i * 0.06, 5.4 + Math.min(i * b1.spacing, 0.3), z - i * b1.spacing * 0.8);
        b1.head.set(x, 4.2, z);
        b1.dropping = true;
        b1.hangY = 5.3;
        b1.raise = 1.4;
        G.audio.play('flutter', { pos: V(x, 5, z), vol: 0.8 });
        G.audio.play('screech', { pos: V(x, 4, z), vol: 1.0, rate: 0.7 });
        G.later(0.9, () => { b1.dropping = false; b1.setState('rise'); b1.stateT = 0.5; });
      });
    }
  }

  lightCandle(c) {
    const G = this.G;
    if (!c.lit) {
      c.lit = true;
      this.flags['lit_' + c.id] = true;
      c.flame.visible = true;
      c.light.on = true;
      c.light.intensity = 2.4;
      G.audio.play('cloth', { vol: 0.4, rate: 1.4 });
      G.audio.play('flutter', { vol: 0.25, rate: 1.8 });
    }
    // acender (ou tocar de novo) a vela salva
    this.game.save(c.id);
    this.playTheme(0.3);
  }

  // tema da vela: caixinha de música em lá menor, devagar
  playTheme(delay = 0) {
    const A = this.G.audio;
    if (!A.ready) return;
    const notes = [[440, 0], [523.25, 0.6], [493.88, 1.2], [392, 1.8], [440, 2.7], [329.63, 3.3], [349.23, 3.9], [329.63, 4.8]];
    for (const [f, t] of notes) A.bellNote(f, delay + t, 0.07, 2.4);
    this.themeT = 9;
  }

  startChase() {
    const G = this.G, F = this.flags, m = this.mae;
    if (F.chase) return;
    F.chase = true;
    this.chase = { t: 0 };
    // o olho abre na água
    G.audio.play('roar', { pos: m.head, vol: 1.0, rate: 0.45, ref: 6 });
    G.audio.play('splash', { pos: m.head, vol: 1.0, rate: 0.5 });
    G.audio.play('rumble', { vol: 0.9, rate: 0.6 });
    G.audio.stinger(0.5);
    G.player.shake += 0.8;
    G.fx.splash(m.head.clone());
    G.fx.splash(m.head.clone().add(V(1, 0, -1)));
    m.state = 'script';
    m.scriptRaise = 0.25;
    m.scriptSpeed = 0;
    m.noWake = false;
    G.later(1.3, () => { m.scriptSpeed = 4.2; });
  }

  update(dt) {
    const G = this.G, F = this.flags, pl = G.player;
    this.t += dt;
    // ambiente: chuva, vento, zumbido e tensão
    const A = G.audio;
    const indoor = pl.zone && pl.zone.indoor;
    const under = pl.pos.y < -1;
    if (A.ready) {
      if (!this.amb) {
        this.amb = { rain: A.rain(), wind: A.wind(), drone: A.drone(43.65, 0.11), low: A.drone(32.7, 0.08) };
        G.atmo.onBolt = (d) => A.thunder(d * 2);
      }
      this.amb.rain.set(under ? 0.0 : G.atmo.rainAmount * (indoor ? 0.7 : 1), indoor || under);
      this.amb.wind.set(under ? 0.05 : indoor ? 0.2 : 0.7);
      let danger = 0;
      for (const c of G.creatures) {
        if (!c.alive || c.id === 'mae') continue;
        if (['hunt', 'windup', 'strike', 'recover', 'stagger', 'rise'].includes(c.state)) {
          const d = c.head.distanceTo(pl.pos);
          danger = Math.max(danger, 1 - Math.min(1, d / 16));
        }
      }
      if (this.chase) danger = 1.2;
      this.tension += (danger - this.tension) * Math.min(1, dt * (danger > this.tension ? 2 : 0.3));
      const nearCandle = this.candles.some((c) => c.lit && c.pos.distanceTo(pl.pos) < 5);
      this.amb.drone.set((nearCandle ? 0.15 : 0.55) + this.tension * 0.9, 1.5);
      this.amb.drone.bright(180 + this.tension * 700, 1);
      this.amb.low.set(under ? 1.2 : 0.4 + this.tension * 0.5, 2);
      if (this.tension > 0.5 && Math.random() < dt * 0.3) this.amb.drone.bend((Math.random() - 0.5) * 60, 1.5);
      // coração quando está mal
      this.beatT = (this.beatT || 0) - dt;
      if ((pl.hp < 35 || this.chase) && this.beatT < 0 && pl.alive) {
        this.beatT = this.chase ? 0.42 : 0.85;
        A.heartbeat(this.chase ? 2 : 1, this.chase ? 0.6 : 0.4);
      }
      // tema da vela se repete enquanto o jogador fica perto dela
      this.themeT = (this.themeT ?? 0) - dt;
      if (nearCandle && this.themeT < 0) this.playTheme();
      // pingos na cripta
      if (under && Math.random() < dt * 0.5) A.play('drip', { pos: V(pl.pos.x + (Math.random() - 0.5) * 8, pl.pos.y + 2, pl.pos.z + (Math.random() - 0.5) * 8), vol: 0.35 });
    }
    // faróis: piscam fracos (bateria morrendo) e apagam longe
    for (const l of this.headlights) {
      const far = pl.pos.z < 50;
      const flick = Math.sin(this.t * 0.7) > 0.97 ? 0.4 : 1;
      l.intensity = far ? 0 : 230 * flick;
    }
    // sangue na tela: vida baixa
    const u = G.R.final.uniforms;
    u.uHurt.value += ((1 - pl.hp / pl.maxHp) * 0.85 - u.uHurt.value) * Math.min(1, dt * 2);
    u.uHit.value *= Math.pow(0.02, dt);

    // a criatura que dorme na igreja dá sinal antes de acordar (cabeça sobe, língua)
    const ch = this.creatures.church;
    if (ch && ch.state === 'dormant' && ch.aware > 0.45) { ch.raise += (0.35 - ch.raise) * dt * 2; if (Math.random() < dt * 0.6) G.audio.play('hiss', { pos: ch.head, vol: 0.4, rate: 0.8 }); }

    // queda pelo alçapão / do jirau: deixa o corpo escorrer
    for (const c of G.creatures) {
      if (c.dropping) {
        c.head.y = Math.max(c.floorY + 0.4, c.head.y - dt * 6);
      }
    }

    // perseguição
    if (this.chase) this.updateChase(dt);
  }

  updateChase(dt) {
    const G = this.G, m = this.mae, pl = G.player;
    this.chase.t += dt;
    if (m.state === 'script' && m.scriptSpeed > 0) {
      const d = Math.hypot(pl.pos.x - m.head.x, pl.pos.z - m.head.z);
      // elástico: longe acelera, perto fica um pouco abaixo da corrida do jogador
      m.scriptSpeed = d > 6 ? 6.0 : d > 3 ? 4.85 : 4.4;
      m.scriptTarget = V(pl.pos.x, 0, pl.pos.z);
      if (d < 1.55 && pl.alive && !this.climbing) {
        pl.damage(200, m.head);
        G.audio.play('crush', { vol: 1 });
        G.audio.play('roar', { pos: m.head, vol: 1, rate: 0.5 });
      }
      // a cada tanto um rugido e o teto treme
      this.roarT = (this.roarT ?? 2) - dt;
      if (this.roarT < 0) { this.roarT = 2.5 + Math.random() * 2; G.audio.play('roar', { pos: m.head, vol: 0.9, rate: 0.42 + Math.random() * 0.08, ref: 6 }); pl.shake += 0.25; G.fx.emit(20, V(pl.pos.x, pl.pos.y + 2.4, pl.pos.z), { dir: V(0, -1, 0), spread: 2, speed: 0.5, life: 1.5, gravity: 3, color: [0.2, 0.18, 0.15], size: 0.04, alpha: 0.5 }); }
    }
  }
}
