// Os Mudados: cobras de cinco metros com uma máscara de pele humana esticada sobre a cabeça.
// Corpo = corda de juntas que segue a cabeça (o rastro faz o S da serpente) e malha reconstruída a cada quadro.
// IA: dormindo, à espreita, caçando, armando o bote (aviso), bote, recuperando, tonta, morrendo.
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tmp = V(), tmp2 = V(), tmp3 = V();

let sharedHead = null;

// cabeça: elipsoide esculpido (focinho largo de jararaca, testa onde fica a máscara, órbitas fundas)
function headGeometries() {
  if (sharedHead) return sharedHead;
  const g = new THREE.SphereGeometry(1, 28, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); // z negativo = frente
    const front = Math.max(0, -z);
    // comprido e achatado, mais largo atrás (cabeça triangular de víbora)
    x *= 0.13 * (1.0 + 0.45 * Math.max(0, z));
    y *= 0.085 * (y > 0 ? 1.0 : 0.55);
    z *= 0.24;
    // focinho afina
    x *= 1 - front * 0.35;
    // órbitas: duas depressões em cima, na frente
    for (const sx of [-1, 1]) {
      const dx = x - sx * 0.055, dz = z + 0.09, dy = y - 0.05;
      const d = Math.hypot(dx * 1.2, dz, dy * 1.5);
      if (d < 0.045) y -= (0.045 - d) * 0.9;
    }
    // sobrancelha/testa humana: crista transversal
    const brow = Math.exp(-Math.pow((z + 0.05) / 0.03, 2)) * Math.exp(-Math.pow(x / 0.12, 2));
    if (y > 0) y += brow * 0.018;
    // ponte do nariz
    const nose = Math.exp(-Math.pow(x / 0.012, 2)) * Math.exp(-Math.pow((z + 0.15) / 0.05, 2));
    if (y > 0) y += nose * 0.012;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  // mandíbula: meia cuia embaixo
  const j = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const jp = j.attributes.position;
  for (let i = 0; i < jp.count; i++) {
    let x = jp.getX(i), y = jp.getY(i), z = jp.getZ(i);
    x *= 0.12 * (1 + 0.35 * Math.max(0, z)); y *= 0.05; z *= 0.23;
    jp.setXYZ(i, x, y, z + 0.0);
  }
  j.computeVertexNormals();
  j.translate(0, -0.005, 0);
  // dentes: cones finos e as duas presas
  const teeth = [];
  for (let k = 0; k < 9; k++) {
    for (const sx of [-1, 1]) {
      const a = k / 8;
      const t = new THREE.ConeGeometry(0.006, 0.03 + (k === 1 ? 0.035 : 0), 5);
      t.rotateX(Math.PI);
      t.translate(sx * (0.025 + a * 0.075), -0.015, -0.2 + a * 0.18);
      teeth.push(t.toNonIndexed());
    }
  }
  const tg = mergeSimple(teeth);
  // máscara de pele humana: placa fina na testa e no focinho, pálida, com dois buracos de olho escuros
  const m = new THREE.PlaneGeometry(0.22, 0.3, 14, 16);
  const mp = m.attributes.position;
  // a máscara assenta sobre o topo da cabeça (segue a superfície do elipsoide)
  const top = (x, z) => {
    const ax = 0.13 * (1.0 + 0.45 * Math.max(0, z / 0.24)) * (1 - Math.max(0, -z / 0.24) * 0.35);
    const q = 1 - (x / ax) ** 2 - (z / 0.24) ** 2;
    return q > 0 ? 0.085 * Math.sqrt(q) : 0;
  };
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), yy = mp.getY(i);
    const z = yy * 0.75 - 0.06;
    const xs = x * (0.7 + Math.max(0, yy) * 0.5);
    let y = top(xs, z) + 0.004;
    for (const sx of [-1, 1]) {
      const d = Math.hypot(x - sx * 0.05, yy - 0.03);
      if (d < 0.028) y -= (0.028 - d) * 0.6;
    }
    mp.setXYZ(i, xs, y, z);
  }
  m.computeVertexNormals();
  sharedHead = { head: g, jaw: j, teeth: tg, mask: m };
  return sharedHead;
}

function mergeSimple(list) {
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

function maskTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 110, 10, 128, 128, 140);
  gr.addColorStop(0, '#c9b49a'); gr.addColorStop(0.6, '#a58f74'); gr.addColorStop(1, '#5d4c3c');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  // olhos da máscara: buracos escuros com borda vermelha e costura
  for (const sx of [-1, 1]) {
    const cx = 128 + sx * 58, cy = 104;
    const g2 = x.createRadialGradient(cx, cy, 2, cx, cy, 34);
    g2.addColorStop(0, '#000'); g2.addColorStop(0.55, '#0a0303'); g2.addColorStop(0.8, '#4a1612'); g2.addColorStop(1, 'rgba(90,40,30,0)');
    x.fillStyle = g2; x.beginPath(); x.ellipse(cx, cy, 34, 24, 0, 0, 6.28); x.fill();
  }
  // boca costurada
  x.strokeStyle = '#2a0b08'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(84, 200); x.quadraticCurveTo(128, 212, 172, 200); x.stroke();
  x.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { const px = 90 + i * 10; x.beginPath(); x.moveTo(px, 194); x.lineTo(px + 3, 210); x.stroke(); }
  // veias e sujeira
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(${60 + Math.random() * 40},${20 + Math.random() * 20},20,${0.15 + Math.random() * 0.25})`;
    x.beginPath(); let px = Math.random() * 256, py = Math.random() * 256; x.moveTo(px, py);
    for (let k = 0; k < 5; k++) { px += (Math.random() - 0.5) * 30; py += (Math.random() - 0.5) * 30; x.lineTo(px, py); }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let maskTex = null;

export class Creature {
  constructor(G, opt = {}) {
    this.G = G;
    this.id = opt.id || 'mudado';
    this.scale = opt.scale || 1;
    this.N = opt.joints || 58;
    this.spacing = 0.088 * this.scale;
    this.radius = (opt.radius || 0.23) * this.scale;
    this.hpMax = this.hp = opt.hp ?? 100;
    this.speed = opt.speed ?? 3.2;
    if (opt.windupTime) this.windupTime = opt.windupTime;
    if (opt.biteDamage) this.biteDamage = opt.biteDamage;
    this.state = 'off';
    this.stateT = 0;
    this.joints = [];
    for (let i = 0; i < this.N; i++) this.joints.push(V());
    this.head = V();
    this.heading = 0;    // direção (yaw) da cabeça
    this.raise = 0;      // altura da parte da frente erguida
    this.raiseTarget = 0.3;
    this.mouth = 0; this.mouthTarget = 0;
    this.wave = Math.random() * 10;
    this.alive = true;
    this.aware = 0;      // 0..1 o quanto percebeu o jogador
    this.lastSeen = null;
    this.flags = {};
    this.slitherAmp = 0.35;
    this.build(opt);
  }

  profile(t) {
    // raio ao longo do corpo: pescoço fino, barriga cheia, cauda afinando
    if (t < 0.06) return 0.55 + t / 0.06 * 0.25;
    if (t < 0.35) return 0.8 + (t - 0.06) / 0.29 * 0.2;
    return Math.max(0.06, 1.0 - Math.pow((t - 0.35) / 0.65, 1.4) * 0.94);
  }

  build(opt) {
    const G = this.G;
    const S = this.S = 14;
    const N = this.N;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * (S + 1) * 3);
    this.nor = new Float32Array(N * (S + 1) * 3);
    const uv = new Float32Array(N * (S + 1) * 2);
    for (let i = 0; i < N; i++) for (let s = 0; s <= S; s++) {
      const k = i * (S + 1) + s;
      uv[k * 2] = s / S * 1.0;
      uv[k * 2 + 1] = i * this.spacing / (0.42 * this.scale);
    }
    const idx = [];
    for (let i = 0; i < N - 1; i++) for (let s = 0; s < S; s++) {
      const a = i * (S + 1) + s, b = a + S + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const skin = this.skinMat = G.mats.skin.clone();
    skin.color = new THREE.Color(opt.tint || '#76705c');
    skin.envMapIntensity = 1.4;
    this.bodyMesh = new THREE.Mesh(g, skin);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;
    this.bodyMesh.frustumCulled = false;
    G.scene.add(this.bodyMesh);

    // cabeça
    const H = headGeometries();
    if (!maskTex) maskTex = maskTexture();
    const hg = this.headGroup = new THREE.Group();
    const headMesh = new THREE.Mesh(H.head, skin);
    headMesh.castShadow = true;
    hg.add(headMesh);
    const maskMat = new THREE.MeshStandardMaterial({ map: maskTex, roughness: 0.55, color: '#e8dccb', side: THREE.DoubleSide });
    const mask = new THREE.Mesh(H.mask, maskMat);
    mask.position.set(0, 0.002, 0);
    hg.add(mask);
    this.jawPivot = new THREE.Group();
    this.jawPivot.position.set(0, -0.01, 0.06);
    hg.add(this.jawPivot);
    const jaw = new THREE.Mesh(H.jaw, skin);
    jaw.position.set(0, 0, -0.06);
    this.jawPivot.add(jaw);
    const mouthIn = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.36), G.mats.flesh);
    mouthIn.rotation.x = -Math.PI / 2; mouthIn.position.set(0, 0.004, -0.1);
    this.jawPivot.add(mouthIn);
    const teethMat = G.mats.bone;
    const lowTeeth = new THREE.Mesh(H.teeth, teethMat);
    lowTeeth.rotation.x = Math.PI; lowTeeth.position.set(0, -0.008, -0.04);
    this.jawPivot.add(lowTeeth);
    const upTeeth = new THREE.Mesh(H.teeth, teethMat);
    upTeeth.position.set(0, -0.02, -0.0);
    hg.add(upTeeth);
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.36), G.mats.flesh);
    roof.rotation.x = Math.PI / 2; roof.position.set(0, -0.016, -0.1);
    hg.add(roof);
    // olhos de verdade: fendas pequenas nas laterais, brilham na luz da lanterna
    this.eyeMat = new THREE.MeshBasicMaterial({ color: '#ffae2a', toneMapped: false });
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), this.eyeMat);
      e.scale.set(0.6, 1, 1);
      e.position.set(sx * 0.082, 0.012, -0.11);
      hg.add(e);
    }
    // língua bífida
    this.tongue = new THREE.Group();
    for (const sx of [-1, 1]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.002, 0.09, 4), G.mats.flesh);
      t.rotation.x = Math.PI / 2; t.rotation.y = sx * 0.25; t.position.set(sx * 0.008, 0, -0.045);
      this.tongue.add(t);
    }
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 4), G.mats.flesh);
    tb.rotation.x = Math.PI / 2; tb.position.z = 0.0;
    this.tongue.add(tb);
    this.tongue.position.set(0, -0.01, -0.22);
    hg.add(this.tongue);
    hg.scale.setScalar(this.scale * 1.35);
    hg.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    G.scene.add(hg);
    this.bodyMesh.visible = hg.visible = false;

    // som de rastejar (ruído filtrado que acompanha a cabeça)
    this.slitherSnd = null;
  }

  // coloca enrolada (dormindo) num ponto
  placeCoiled(x, z, y = null, heading = 0) {
    const G = this.G;
    const fy = y ?? G.physics.floorAt(x, z, 5);
    let a = heading, r = 0.25 * this.scale;
    const n = this.N;
    for (let i = 0; i < n; i++) {
      const j = this.joints[i];
      // espiral: cabeça no meio por cima
      r += this.spacing / (Math.PI * 2 * Math.max(r, 0.15)) * 0.42 * this.scale;
      a += this.spacing / Math.max(r, 0.15);
      j.set(x + Math.cos(a) * r, fy + this.radius * this.profile(i / n), z + Math.sin(a) * r);
    }
    this.head.copy(this.joints[0]);
    this.head.y = fy + this.radius * 1.6;
    this.joints[0].copy(this.head);
    this.heading = heading;
    this.floorY = fy;
    this.state = 'dormant';
    this.raise = 0.05; this.raiseTarget = 0.05;
    this.show(true);
  }

  // coloca esticada (rastejando) a partir da cabeça pra trás
  placeStretched(x, z, heading, y = null) {
    const fy = y ?? this.G.physics.floorAt(x, z, 5);
    const dx = Math.sin(heading), dz = Math.cos(heading);
    for (let i = 0; i < this.N; i++) {
      const s = i * this.spacing;
      this.joints[i].set(x + dx * s + Math.sin(i * 0.3) * 0.2, fy + this.radius * this.profile(i / this.N), z + dz * s);
    }
    this.head.copy(this.joints[0]);
    this.heading = heading;
    this.floorY = fy;
    this.show(true);
  }

  show(v) {
    this.bodyMesh.visible = this.headGroup.visible = v;
    if (v && !this.slitherSnd && this.G.audio.ready) {
      this.slitherSnd = this.G.audio.noiseLoop('pink', 'bandpass', 1400, 0.8, 0, 'sfx', this.head);
    }
  }

  setState(s) {
    if (this.state === s) return;
    this.prevState = this.state;
    this.state = s;
    this.stateT = 0;
    const A = this.G.audio;
    if (s === 'windup') { A.play('rattle', { pos: this.head, vol: 0.9, rate: 1.1 }); A.play('snakehiss', { pos: this.head, vol: 0.7 }); }
    if (s === 'strike') A.play('whoosh', { pos: this.head, vol: 0.5, rate: 0.8 });
    if (s === 'hunt' && this.prevState !== 'recover' && this.prevState !== 'stagger') {
      A.play('snakehiss', { pos: this.head, vol: 1.0, rate: 0.85 });
      if (this.onAlert) this.onAlert(this);
    }
  }

  wake(instant = false) {
    if (!this.alive) return;
    if (this.state === 'dormant' || this.state === 'lurk' || this.state === 'off') {
      this.setState(instant ? 'hunt' : 'rise');
    }
  }

  // ---------- combate ----------
  hitTest(o, d, maxT) {
    if (!this.alive && this.state !== 'dying') return null;
    if (!this.bodyMesh.visible) return null;
    let best = null;
    const test = (c, r, part) => {
      tmp.subVectors(o, c);
      const b = tmp.dot(d), cc = tmp.lengthSq() - r * r;
      const disc = b * b - cc;
      if (disc < 0) return;
      const t = -b - Math.sqrt(disc);
      if (t > 0 && t < maxT && (!best || t < best.t)) best = { t, part, creature: this };
    };
    // cabeça (centro um pouco à frente da junta)
    tmp2.set(-Math.sin(this.heading) * 0.12 * this.scale, 0.02, -Math.cos(this.heading) * 0.12 * this.scale).add(this.head);
    test(tmp2, 0.17 * this.scale, 'head');
    for (let i = 3; i < this.N; i += 3) test(this.joints[i], this.radius * this.profile(i / this.N) + 0.05, 'body');
    return best;
  }

  meleeTest(o, f, range) {
    if (!this.alive && this.state !== 'dying') return null;
    if (!this.bodyMesh.visible) return null;
    let best = null;
    for (let i = 0; i < this.N; i += 2) {
      const j = i === 0 ? this.head : this.joints[i];
      tmp.subVectors(j, o);
      const d = tmp.length();
      if (d > range + this.radius) continue;
      tmp.normalize();
      if (tmp.dot(f) < 0.55) continue;
      if (!best || d < best.d) best = { d, point: j.clone(), i };
    }
    return best;
  }

  hurt(dmg, part, point, dir) {
    if (!this.alive) return;
    const A = this.G.audio;
    this.hp -= dmg;
    this.aware = 1;
    this.lastSeen = this.G.player.pos.clone();
    this.hitFlash = 1;
    // empurrão na junta acertada
    if (point && dir) {
      let bi = 0, bd = 1e9;
      for (let i = 0; i < this.N; i += 2) { const d = this.joints[i].distanceToSquared(point); if (d < bd) { bd = d; bi = i; } }
      for (let i = Math.max(0, bi - 4); i < Math.min(this.N, bi + 5); i++) this.joints[i].addScaledVector(dir, 0.12 * this.scale / (1 + Math.abs(i - bi)));
    }
    if (this.hp <= 0) { this.die(dir); return; }
    A.play(Math.random() < 0.5 ? 'hurtcreature' : 'screech', { pos: this.head, vol: 0.9, rate: 0.7 + Math.random() * 0.2 });
    if (part === 'head' || dmg >= 40) this.setState('stagger');
    else if (this.state === 'dormant' || this.state === 'lurk' || this.state === 'off') this.setState('rise');
    if (this.onHurt) this.onHurt(this, part);
  }

  die(dir) {
    this.alive = false;
    this.hp = 0;
    this.setState('dying');
    const A = this.G.audio;
    A.play('screech', { pos: this.head, vol: 1.0, rate: 0.55 });
    A.play('deathflesh', { pos: this.head, vol: 0.9 });
    this.mouthTarget = 1;
    if (this.onDeath) this.onDeath(this);
  }

  // ---------- atualização ----------
  update(dt) {
    if (this.state === 'off') return;
    const G = this.G, pl = G.player;
    this.stateT += dt;
    this.wave += dt;
    const toP = tmp3.set(pl.pos.x - this.head.x, 0, pl.pos.z - this.head.z);
    const dist = toP.length();
    const eye = V(pl.pos.x, pl.pos.y + pl.eye, pl.pos.z);
    const sees = dist < 18 && G.physics.clear(V(this.head.x, this.head.y + 0.1, this.head.z), eye);
    if (sees && this.alive) { this.lastSeen = pl.pos.clone(); }
    let move = 0; // velocidade da cabeça neste quadro
    const st = this.state;

    if (st === 'dormant') {
      this.raiseTarget = 0.05;
      // escuta: barulho do jogador cai com a distância; lanterna perto na cara também acorda
      const hear = pl.noise * 9 / Math.max(1, dist);
      const lit = this.litAmount();
      this.aware += (hear > 0.9 ? dt * 1.2 : -dt * 0.2) + (lit > 0.6 && dist < 6 ? dt * 0.9 : 0);
      this.aware = Math.max(0, this.aware);
      if (this.aware > 1 && !this.noWake) this.setState('rise');
      this.breathe(dt);
    } else if (st === 'rise') {
      // ergue a cabeça, olha pro jogador, sibila
      this.raiseTarget = 0.95 * this.scale;
      this.turnTo(Math.atan2(-toP.x, -toP.z), dt, 4);
      this.mouthTarget = this.stateT < 0.6 ? 0.6 : 0.1;
      if (this.stateT > 1.1) this.setState('hunt');
    } else if (st === 'lurk') {
      this.raiseTarget = 0.7;
      this.turnTo(this.heading + Math.sin(this.wave * 0.7) * 0.5, dt, 1);
      if (sees && dist < 9) this.setState('hunt');
    } else if (st === 'hunt') {
      this.raiseTarget = (1.0 + Math.sin(this.wave * 1.3) * 0.12) * this.scale;
      this.mouthTarget = 0.05;
      // vai atrás do jogador ou do último lugar em que viu; se perder de vista, segue o rastro
      let tx = pl.pos.x, tz = pl.pos.z;
      if (!sees) {
        const crumb = G.game.trailFor ? G.game.trailFor(this) : null;
        if (crumb) { tx = crumb.x; tz = crumb.z; }
        else if (this.lastSeen) { tx = this.lastSeen.x; tz = this.lastSeen.z; }
      }
      const want = Math.atan2(-(tx - this.head.x), -(tz - this.head.z));
      this.turnTo(want, dt, 3.2);
      move = this.speed * (this.injured ? 0.75 : 1);
      if (sees && dist < 3.1 * this.scale && this.stateT > 0.4) this.setState('windup');
    } else if (st === 'windup') {
      // aviso: recolhe a cabeça, ergue, abre a boca, chocalha
      this.turnTo(Math.atan2(-toP.x, -toP.z), dt, 6);
      this.raiseTarget = 1.35 * this.scale;
      this.mouthTarget = 0.85;
      move = -0.6;
      if (this.stateT > (this.windupTime || 0.62)) {
        this.strikeDir = V(pl.pos.x - this.head.x, 0, pl.pos.z - this.head.z).normalize();
        this.strikeFrom = this.head.clone();
        this.bit = false;
        this.setState('strike');
      }
    } else if (st === 'strike') {
      this.mouthTarget = 1;
      this.raiseTarget = 0.55 * this.scale;
      const k = this.stateT;
      move = 0;
      const sp = 10.5;
      this.head.addScaledVector(this.strikeDir, sp * dt);
      this.heading = Math.atan2(-this.strikeDir.x, -this.strikeDir.z);
      // mordeu?
      const d2 = Math.hypot(pl.pos.x - this.head.x, pl.pos.z - this.head.z);
      if (!this.bit && d2 < 0.62 + pl.radius && Math.abs(pl.pos.y + 1.0 - this.head.y) < 1.4) {
        this.bit = true;
        pl.damage(this.biteDamage ?? 24, this.head);
        G.audio.play('crush', { vol: 0.8 });
        G.audio.play('gush', { vol: 0.6 });
        if (this.onBite) this.onBite(this);
        this.setState('recover');
      }
      if (this.head.distanceTo(this.strikeFrom) > 2.7 * this.scale || k > 0.38) this.setState('recover');
    } else if (st === 'recover') {
      // depois do bote fica baixa e aberta: a janela do jogador
      this.raiseTarget = 0.3 * this.scale;
      this.mouthTarget = 0.3;
      move = this.stateT < 0.4 ? -1.2 : 0;
      if (this.stateT > (this.recoverTime || 0.95)) this.setState('hunt');
    } else if (st === 'stagger') {
      this.raiseTarget = 0.25;
      this.mouthTarget = 0.9;
      this.heading += Math.sin(this.stateT * 22) * dt * 6;
      move = -1.4 * Math.max(0, 1 - this.stateT * 2);
      if (this.stateT > 1.15) { this.injured = this.hp < this.hpMax * 0.5; this.setState('hunt'); }
    } else if (st === 'dying') {
      this.raiseTarget = 0.0;
      this.mouthTarget = 1;
      this.heading += Math.sin(this.stateT * 18) * dt * 4 * Math.max(0, 1 - this.stateT / 2.2);
      if (this.stateT > 2.4 && !this.pooled) {
        this.pooled = true;
        G.fx.decal(V(this.head.x, this.floorY + 0.01, this.head.z), V(0, 1, 0), 'blood', 1.6);
        this.setState('dead');
      }
    } else if (st === 'dead') {
      this.raiseTarget = 0; this.mouthTarget = 0.85;
      if (this.slitherSnd) { this.slitherSnd.stop(1); this.slitherSnd = null; }
    } else if (st === 'script') {
      // a cena manda: this.scriptTarget {x,z}, this.scriptSpeed
      if (this.scriptTarget) {
        const want = Math.atan2(-(this.scriptTarget.x - this.head.x), -(this.scriptTarget.z - this.head.z));
        this.turnTo(want, dt, 5);
        move = this.scriptSpeed ?? this.speed;
        if (Math.hypot(this.scriptTarget.x - this.head.x, this.scriptTarget.z - this.head.z) < 0.4) { move = 0; if (this.onArrive) { const f = this.onArrive; this.onArrive = null; f(this); } }
      }
      if (this.scriptRaise !== undefined) this.raiseTarget = this.scriptRaise;
    }

    // move a cabeça com o S da serpente
    if (move !== 0) {
      const sway = Math.sin(this.wave * (2.4 + Math.abs(move) * 0.5)) * this.slitherAmp * Math.min(1, Math.abs(move) / 2);
      const h = this.heading + sway;
      this.head.x += -Math.sin(h) * move * dt;
      this.head.z += -Math.cos(h) * move * dt;
    }
    // colisão da cabeça com paredes
    const hp = { x: this.head.x, z: this.head.z };
    this.floorY = G.physics.floorAt(this.head.x, this.head.z, (this.floorY ?? 0) + 0.6, 0.2);
    if (!this.noCollide) G.physics.resolve(hp, 0.22 * this.scale, this.floorY + 0.2, this.floorY + 0.2 + this.raise + 0.3, this.ignoreLow ? (b) => b.tag !== 'low' : null);
    this.head.x = hp.x; this.head.z = hp.z;
    this.raise += (this.raiseTarget - this.raise) * Math.min(1, dt * (st === 'strike' ? 10 : 4));
    this.head.y += (this.floorY + this.radius * 0.8 + this.raise - this.head.y) * Math.min(1, dt * 10);
    this.mouth += (this.mouthTarget - this.mouth) * Math.min(1, dt * 12);
    // não atravessa o jogador
    if (this.alive && st !== 'strike') {
      const pd = Math.hypot(pl.pos.x - this.head.x, pl.pos.z - this.head.z);
      const minD = 0.75 * this.scale;
      if (pd < minD && pd > 0.001) {
        this.head.x -= (pl.pos.x - this.head.x) / pd * (minD - pd);
        this.head.z -= (pl.pos.z - this.head.z) / pd * (minD - pd);
      }
    }
    this.solveBody(dt);
    this.updateMesh();
    this.updateHead(dt);
    if (this.slitherSnd) {
      const speedNow = Math.abs(move);
      this.G.audio.place(this.slitherSnd.pan, this.head);
      this.slitherSnd.g.gain.setTargetAtTime(Math.min(0.7, speedNow * 0.18 + (st === 'dying' ? 0.3 : 0)) * (this.scale > 2 ? 2.5 : 1), this.G.audio.ctx.currentTime, 0.1);
      this.slitherSnd.f.frequency.setTargetAtTime((this.scale > 2 ? 380 : 1200) + speedNow * 120, this.G.audio.ctx.currentTime, 0.2);
    }
    // sibilo de vez em quando
    this.hissT = (this.hissT ?? 2 + Math.random() * 3) - dt;
    if (this.hissT < 0 && this.alive && st !== 'dormant') {
      this.hissT = 2.5 + Math.random() * 4;
      G.audio.play('snakehiss', { pos: this.head, vol: 0.55, rate: (this.scale > 2 ? 0.5 : 0.9) + Math.random() * 0.2 });
    }
  }

  breathe(dt) {
    // dormindo: só respira e mexe a língua
    this.updateMesh();
    this.updateHead(dt);
  }

  turnTo(a, dt, rate) {
    let d = a - this.heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    this.heading += d * Math.min(1, dt * rate);
  }

  litAmount() {
    const pl = this.G.player;
    if (!pl.flashOn) return 0;
    tmp.subVectors(this.head, pl.flash.position).normalize();
    return Math.max(0, (tmp.dot(pl.flashDir) - 0.85) / 0.15);
  }

  solveBody(dt) {
    const J = this.joints, N = this.N, sp = this.spacing, G = this.G;
    // ponto de engate do pescoço: atrás da cabeça
    J[0].set(this.head.x + Math.sin(this.heading) * 0.12 * this.scale, this.head.y, this.head.z + Math.cos(this.heading) * 0.12 * this.scale);
    const liftN = Math.floor(N * 0.32);
    for (let i = 1; i < N; i++) {
      const a = J[i - 1], b = J[i];
      tmp.subVectors(b, a);
      let d = tmp.length();
      if (d < 1e-5) { tmp.set(0, 0, 1); d = 1; }
      b.copy(a).addScaledVector(tmp, sp / d);
      // altura: a parte da frente acompanha a cabeça erguida, o resto deita no chão
      const k = i / liftN;
      const r = this.radius * this.profile(i / N);
      if (i % 4 === 1 || i === N - 1) b.fy = G.physics.floorAt(b.x, b.z, b.y + 0.5, 0.1);
      else b.fy = J[i - 1].fy ?? this.floorY;
      const ground = (b.fy ?? this.floorY) + r * 0.85;
      if (this.hangY !== undefined && b.y > this.hangY - 0.35) {
        // ainda pendurada no forro/jirau: a corda puxa, a gravidade não
        continue;
      }
      if (k < 1) {
        const lift = this.raise * Math.pow(1 - k, 1.8);
        b.y = Math.max(ground, ground + lift + (b.y - ground - lift) * 0.4);
      } else b.y = ground;
    }
    if (this.hangY !== undefined && J[N - 1].y < this.hangY - 0.5) this.hangY = undefined;
    if (this.noCollide) return;
    // o corpo não atravessa paredes (testa algumas juntas)
    for (let i = 2; i < N; i += 3) {
      const j = J[i];
      const p = { x: j.x, z: j.z };
      G.physics.resolve(p, this.radius * this.profile(i / N) * 0.9, j.y - 0.1, j.y + 0.1, this.ignoreLow ? (b) => b.tag !== 'low' : null);
      j.x = p.x; j.z = p.z;
    }
  }

  updateMesh() {
    const J = this.J = this.joints, N = this.N, S = this.S;
    const pos = this.pos, nor = this.nor;
    const T = V(), Nn = V(), Bn = V(), up = V(0, 1, 0);
    const breath = this.state === 'dormant' ? 1 + Math.sin(this.wave * 1.6) * 0.03 : 1;
    const hoodT = ['windup', 'rise'].includes(this.state) ? 1 : this.state === 'hunt' ? 0.55 : 0;
    this.hood = (this.hood || 0) + (hoodT - (this.hood || 0)) * 0.12;
    for (let i = 0; i < N; i++) {
      const a = J[Math.max(0, i - 1)], b = J[Math.min(N - 1, i + 1)];
      T.subVectors(a, b).normalize();
      Nn.copy(up).addScaledVector(T, -T.dot(up)).normalize();
      Bn.crossVectors(T, Nn);
      const r = this.radius * this.profile(i / N) * breath * (i < 3 ? 0.85 : 1);
      const hood = i > 1 && i < 11 ? 1 + this.hood * 1.7 * Math.sin((i - 1) / 10 * Math.PI) : 1;
      const c = J[i];
      for (let s = 0; s <= S; s++) {
        const th = s / S * Math.PI * 2;
        const cs = Math.cos(th), sn = Math.sin(th);
        const belly = sn < 0 ? 0.7 : 1.0; // barriga achatada
        const k = (i * (S + 1) + s) * 3;
        const nx = cs * Bn.x + sn * Nn.x, ny = cs * Bn.y + sn * Nn.y, nz = cs * Bn.z + sn * Nn.z;
        const wide = 1.08 * hood, flat = hood > 1 ? belly / Math.sqrt(hood) : belly;
        pos[k] = c.x + (cs * Bn.x * wide + sn * Nn.x * flat) * r;
        pos[k + 1] = c.y + (cs * Bn.y * wide + sn * Nn.y * flat) * r;
        pos[k + 2] = c.z + (cs * Bn.z * wide + sn * Nn.z * flat) * r;
        nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
      }
    }
    const g = this.bodyMesh.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
    g.computeBoundingSphere();
  }

  updateHead(dt) {
    const hg = this.headGroup;
    hg.position.copy(this.head);
    // inclina pra baixo/cima conforme o pescoço
    const n = this.joints[3];
    const pitch = Math.atan2(this.head.y - n.y, Math.hypot(this.head.x - n.x, this.head.z - n.z)) * 0.6;
    hg.rotation.set(0, this.heading, 0, 'YXZ');
    hg.rotateX(Math.max(-0.6, Math.min(0.6, pitch)) - this.mouth * 0.25);
    this.jawPivot.rotation.x = this.mouth * 1.25;
    // língua entra e sai
    const flick = (Math.sin(this.wave * 2.3) > 0.6 && this.mouth < 0.4) ? 1 : 0;
    this.tongue.position.z = -0.22 - flick * 0.05 * (0.5 + 0.5 * Math.sin(this.wave * 40));
    this.tongue.visible = flick > 0 || this.mouth > 0.5;
    // brilho dos olhos na luz da lanterna (e quando ataca)
    const lit = this.litAmount();
    const k = this.alive ? Math.min(1, 0.15 + lit * 0.9 + (this.state === 'windup' ? 0.6 : 0)) : 0.02;
    this.eyeMat.color.setRGB(1.0 * k * 2.2, 0.68 * k * 2.2, 0.16 * k * 2.2);
    // pisca vermelho quando leva tiro
    this.hitFlash = Math.max(0, (this.hitFlash || 0) - dt * 4);
    this.skinMat.emissive.setRGB(this.hitFlash * 0.25, 0, 0);
  }

  remove() {
    this.G.scene.remove(this.bodyMesh, this.headGroup);
    if (this.slitherSnd) this.slitherSnd.stop(0.5);
    this.state = 'off';
  }
}
