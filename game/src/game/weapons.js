// Armas em primeira pessoa: revólver .38 de seis tiros (mira, foco, recuo, recarga bala por bala)
// e o facão (golpe rápido sem mirar). Modelos montados por código, presos à câmera.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function mat(color, rough, metal = 0) { return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); }

export class Weapons {
  constructor(G) {
    this.G = G;
    this.hasGun = false;
    this.hasMachete = true;
    this.loaded = 0;
    this.chamber = 6;
    this.aim = 0;          // 0 = baixa, 1 = mirando
    this.focus = 0;        // mira firmando (tiro mais preciso)
    this.kick = 0;         // recuo atual
    this.fireCd = 0;
    this.reloading = false;
    this.reloadT = 0;
    this.swing = -1;       // tempo do golpe de facão (−1 = parado)
    this.swingHit = false;
    this.cylAngle = 0;
    this.stats = { shots: 0, hits: 0, heads: 0 };
    this.build();
  }

  build() {
    const G = this.G;
    const root = this.root = new THREE.Group();
    G.camera.add(root);
    const metal = mat('#2b2d30', 0.32, 1);
    const metal2 = mat('#1a1b1d', 0.45, 1);
    const woodM = mat('#4a2a17', 0.55);
    const sleeve = new THREE.MeshStandardMaterial({ map: G.mats.cloth.map, normalMap: G.mats.cloth.normalMap, color: '#4a4434', roughness: 0.95 });
    const glove = mat('#2a1e16', 0.75);
    const skin = mat('#8a6a55', 0.6);

    // ----- revólver -----
    const gun = this.gun = new THREE.Group();
    const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0, parent = gun) => {
      const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
      mesh.castShadow = false; mesh.receiveShadow = false; parent.add(mesh); return mesh;
    };
    add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.12, 12), metal, 0, 0.034, -0.11, Math.PI / 2);          // cano
    add(new THREE.BoxGeometry(0.012, 0.012, 0.118), metal, 0, 0.044, -0.11);                                // rib
    add(new THREE.BoxGeometry(0.006, 0.01, 0.006), metal, 0, 0.054, -0.165);                                // massa de mira
    add(new THREE.BoxGeometry(0.026, 0.05, 0.075), metal, 0, 0.022, -0.025);                                // armação
    add(new THREE.BoxGeometry(0.016, 0.012, 0.06), metal2, 0, 0.03, -0.075);                                // ejetor
    const cylPivot = this.cylPivot = new THREE.Group();
    cylPivot.position.set(0, 0.0, -0.02);
    gun.add(cylPivot);
    const cyl = this.cyl = new THREE.Group();
    cyl.position.set(0, 0.025, 0);
    cylPivot.add(cyl);
    add(new THREE.CylinderGeometry(0.019, 0.019, 0.042, 18), metal, 0, 0, 0, Math.PI / 2, 0, 0, cyl);
    this.rounds = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      add(new THREE.CylinderGeometry(0.0048, 0.0048, 0.044, 8), metal2, Math.cos(a) * 0.0115, Math.sin(a) * 0.0115, 0, Math.PI / 2, 0, 0, cyl);
      const r = add(new THREE.CylinderGeometry(0.0044, 0.0044, 0.006, 8), G.mats.brass, Math.cos(a) * 0.0115, Math.sin(a) * 0.0115, 0.021, Math.PI / 2, 0, 0, cyl);
      this.rounds.push(r);
    }
    add(new THREE.BoxGeometry(0.006, 0.014, 0.012), metal2, 0, 0.05, 0.018, -0.3);                           // cão
    const tg = new THREE.TorusGeometry(0.014, 0.0025, 6, 12, Math.PI);
    add(tg, metal, 0, -0.005, -0.012, 0, Math.PI / 2, Math.PI);                                              // guarda-mato
    add(new THREE.BoxGeometry(0.004, 0.016, 0.004), metal2, 0, -0.006, -0.012, 0.3);                         // gatilho
    const grip = add(new THREE.BoxGeometry(0.024, 0.075, 0.034), woodM, 0, -0.03, 0.022, -0.32);             // cabo
    grip.geometry.translate(0, -0.005, 0);
    this.muzzleLocal = V(0, 0.034, -0.175);
    // estrela do clarão
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,170,60,0.8)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 6; i++) { x.save(); x.translate(32, 32); x.rotate(i * 1.05); x.fillStyle = 'rgba(255,220,150,0.7)'; x.fillRect(-1.5, -30, 3, 30); x.restore(); }
    const flashTex = new THREE.CanvasTexture(c);
    this.flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: flashTex, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.flashSprite.scale.setScalar(0.14);
    this.flashSprite.position.copy(this.muzzleLocal).add(V(0, 0, -0.03));
    this.flashSprite.visible = false;
    gun.add(this.flashSprite);

    // mão direita no cabo + manga
    const hand = this.handR = new THREE.Group();
    add(new THREE.BoxGeometry(0.05, 0.075, 0.07), glove, 0.004, -0.035, 0.04, -0.32, 0, 0, hand);            // palma
    for (let i = 0; i < 3; i++) add(new THREE.CapsuleGeometry(0.009, 0.03, 3, 6), glove, -0.004, -0.02 - i * 0.02, 0.0, 0, 0, Math.PI / 2 + 0.2, hand);
    add(new THREE.CapsuleGeometry(0.009, 0.034, 3, 6), glove, -0.016, 0.0, -0.005, 0.6, 0.4, 0, hand);       // indicador no gatilho
    add(new THREE.CapsuleGeometry(0.009, 0.03, 3, 6), glove, 0.022, 0.005, 0.0, 0.9, 0, 0.3, hand);          // polegar
    add(new THREE.CylinderGeometry(0.038, 0.045, 0.32, 10), sleeve, 0.012, -0.07, 0.2, Math.PI / 2 - 0.45, 0, 0, hand); // antebraço
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), skin, 0.008, -0.045, 0.07, Math.PI / 2 - 0.45, 0, 0, hand);  // pulso
    gun.add(hand);

    // mão esquerda (apoio na mira e na recarga)
    const handL = this.handL = new THREE.Group();
    add(new THREE.BoxGeometry(0.05, 0.06, 0.08), glove, 0, 0, 0, 0, 0, 0, handL);
    add(new THREE.CylinderGeometry(0.038, 0.045, 0.32, 10), sleeve, -0.02, -0.06, 0.17, Math.PI / 2 - 0.5, 0, 0.3, handL);
    this.bulletInHand = add(new THREE.CylinderGeometry(0.0044, 0.0044, 0.03, 8), G.mats.brass, 0.0, 0.035, -0.02, Math.PI / 2, 0, 0, handL);
    root.add(handL);
    root.add(gun);
    gun.visible = false;
    handL.visible = false;

    // ----- facão -----
    const mach = this.machete = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0); shape.lineTo(0.045, 0.0); shape.quadraticCurveTo(0.05, 0.28, 0.035, 0.42);
    shape.quadraticCurveTo(0.02, 0.47, -0.012, 0.445); shape.lineTo(-0.004, 0.0); shape.lineTo(0, 0);
    const bladeG = new THREE.ExtrudeGeometry(shape, { depth: 0.0025, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.002, bevelSegments: 1 });
    bladeG.translate(-0.02, 0, -0.00125);
    const blade = new THREE.Mesh(bladeG, mat('#6f6f6a', 0.3, 1));
    mach.add(blade);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.022), woodM);
    handle.position.set(0.0, -0.06, 0);
    mach.add(handle);
    const mhand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.06), glove);
    mhand.position.set(0.0, -0.07, 0.01);
    mach.add(mhand);
    const msleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.34, 10), sleeve);
    msleeve.position.set(0.0, -0.22, 0.06); msleeve.rotation.x = 0.35;
    mach.add(msleeve);
    root.add(mach);
    mach.visible = false;

    root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.renderOrder = 10; } });
  }

  giveGun(loaded = 6) { this.hasGun = true; this.loaded = loaded; this.updateRounds(); }

  updateRounds() { this.rounds.forEach((r, i) => { r.visible = i < this.loaded; }); }

  get reserve() { return this.G.inventory ? this.G.inventory.count('ammo') : 0; }

  update(dt, canAct) {
    const G = this.G, inp = G.input, pl = G.player;
    const wantAim = canAct && this.hasGun && inp.mouse.right && !this.reloading && this.swing < 0;
    this.aim += ((wantAim ? 1 : 0) - this.aim) * Math.min(1, dt * (wantAim ? 9 : 7));
    pl.aiming = this.aim > 0.5;
    this.focus = wantAim ? Math.min(1, this.focus + dt / 0.75) : 0;
    this.fireCd -= dt;
    this.kick *= Math.pow(0.0008, dt);

    if (canAct) {
      if (this.hasGun && inp.hit('reload') && !this.reloading && this.loaded < 6 && this.reserve > 0) this.startReload();
      if (inp.mouse.leftPressed) {
        if (this.aim > 0.7 && this.hasGun) this.fire();
        else if (this.reloading) this.reloading = false;
        else if (this.swing < 0 && this.hasMachete) this.startSwing();
      }
      if (this.reloading && wantAim) this.reloading = false;
    }
    if (this.reloading) this.updateReload(dt);
    if (this.swing >= 0) this.updateSwing(dt);

    // FOV estreita mirando
    const cam = G.camera;
    const fov = (G.settings.fov || 72) - this.aim * 12 * (1 + this.focus * 0.2);
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.pose(dt);
  }

  pose(dt) {
    const G = this.G, pl = G.player, t = G.t;
    const gun = this.gun;
    const show = this.hasGun && this.swing < 0;
    gun.visible = show;
    if (show) {
      // baixa (descansando) -> mira no meio da tela
      const bob = pl.bobAmt;
      const sx = Math.cos(pl.bob) * 0.012 * bob, sy = Math.abs(Math.sin(pl.bob)) * 0.014 * bob;
      const idle = V(0.17 + sx, -0.215 - sy + Math.sin(t * 1.1) * 0.003, -0.37);
      const aimP = V(0.0, -0.057 + Math.sin(t * 1.6) * 0.0012 * (1 - this.focus), -0.33);
      const p = idle.lerp(aimP, this.aim);
      // encosta na parede: recolhe
      if (this.wallClose) p.z += 0.08, p.y -= 0.06;
      p.z += this.kick * 0.06;
      gun.position.copy(p);
      const rIdle = new THREE.Euler(0.1, 0.25, 0.05), rAim = new THREE.Euler(0, 0, 0);
      gun.rotation.set(
        rIdle.x * (1 - this.aim) + this.kick * 0.5 + (this.reloading ? 0.55 : 0),
        rIdle.y * (1 - this.aim) + (this.reloading ? 0.35 : 0),
        rIdle.z * (1 - this.aim) + (this.reloading ? 0.9 : 0),
      );
      // tambor gira um sexto por tiro e abre na recarga
      this.cyl.rotation.z += (this.cylAngle - this.cyl.rotation.z) * Math.min(1, dt * 22);
      this.cylPivot.rotation.z += ((this.reloading ? 1.25 : 0) - this.cylPivot.rotation.z) * Math.min(1, dt * 12);
      this.cylPivot.position.x += ((this.reloading ? 0.03 : 0) - this.cylPivot.position.x) * Math.min(1, dt * 12);
      // mão esquerda: apoia na mira, coloca bala na recarga
      const hl = this.handL;
      hl.visible = this.aim > 0.3 || this.reloading;
      if (this.reloading) {
        const k = (this.reloadT % 0.55) / 0.55;
        const push = k < 0.5 ? k * 2 : 1 - (k - 0.5) * 2;
        hl.position.set(p.x + 0.05 - push * 0.02, p.y - 0.03 + push * 0.02, p.z + 0.04 - push * 0.03);
        hl.rotation.set(0.8, -0.5, 0.4);
        this.bulletInHand.visible = k < 0.5;
      } else {
        hl.position.set(p.x - 0.02, p.y - 0.06, p.z + 0.05);
        hl.rotation.set(-0.2, 0.25, 0.2);
        this.bulletInHand.visible = false;
      }
      this.flashSprite.visible = this.flashT > 0;
      this.flashT = (this.flashT || 0) - dt;
      if (this.flashSprite.visible) this.flashSprite.material.rotation = Math.random() * 6;
    } else this.handL.visible = false;
    this.machete.visible = this.swing >= 0;
  }

  muzzleWorld() { return this.gun.localToWorld(this.muzzleLocal.clone()); }

  fire() {
    const G = this.G;
    if (this.fireCd > 0) return;
    if (this.loaded <= 0) {
      G.audio.play('clink', { vol: 0.5, rate: 2.2 });
      this.fireCd = 0.3;
      this.cylAngle -= Math.PI / 3;
      return;
    }
    this.fireCd = 0.42;
    this.loaded--;
    this.updateRounds();
    this.cylAngle -= Math.PI / 3;
    this.kick = 1;
    this.flashT = 0.05;
    this.stats.shots++;
    const pl = G.player;
    pl.lookBias.pitch += 0.055 + Math.random() * 0.01;
    pl.lookBias.yaw += (Math.random() - 0.5) * 0.02;
    pl.shake = Math.min(1, pl.shake + 0.18);
    pl.noise = 1.5;
    G.audio.gunshot();
    G.fx.flashAt(this.muzzleWorld());
    if (this.onShot) this.onShot();
    // raio: espalha menos com a mira firmada
    const cam = G.camera;
    const spread = 0.035 * (1 - this.focus) + 0.004;
    const dir = V((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, -1).normalize().applyQuaternion(cam.quaternion);
    const o = cam.position.clone();
    this.shoot(o, dir, 34, 85);
  }

  shoot(o, dir, bodyDmg, headDmg) {
    const G = this.G;
    const wall = G.physics.ray(o.x, o.y, o.z, dir.x, dir.y, dir.z, 80);
    const wallT = wall ? wall.t : 80;
    let best = null;
    for (const c of G.creatures || []) {
      const h = c.hitTest(o, dir, wallT);
      if (h && (!best || h.t < best.t)) best = h;
    }
    if (best) {
      const p = o.clone().addScaledVector(dir, best.t);
      const head = best.part === 'head';
      this.stats.hits++;
      if (head) this.stats.heads++;
      best.creature.hurt(head ? headDmg : bodyDmg, best.part, p, dir);
      G.fx.blood(p, dir.clone().negate().add(V(0, 0.4, 0)), head ? 1.6 : 1);
      // sangue respinga na parede/chão atrás
      const back = G.physics.ray(p.x, p.y, p.z, dir.x, dir.y - 0.3, dir.z, 3);
      if (back) G.fx.decal(p.clone().addScaledVector(V(dir.x, dir.y - 0.3, dir.z).normalize(), back.t), V(back.nx, back.ny, back.nz), 'blood', 0.5 + Math.random() * 0.5);
      return;
    }
    if (wall) {
      const p = o.clone().addScaledVector(dir, wall.t);
      const n = V(wall.nx, wall.ny, wall.nz);
      G.fx.sparks(p, n);
      G.fx.decal(p, n, 'hole', 0.07);
      const mat = wall.box ? wall.box.tag : 'world';
      G.audio.play(mat === 'low' ? 'wood' : 'stone', { pos: p, vol: 0.5, ref: 1 });
      if (this.onImpact) this.onImpact(p);
    }
  }

  startReload() {
    this.reloading = true;
    this.reloadT = 0;
    this.reloadStep = 0;
    this.G.audio.play('clink', { vol: 0.5, rate: 0.9 });
  }

  updateReload(dt) {
    this.reloadT += dt;
    // abre o tambor (0.35 s) e põe uma bala a cada 0.55 s; dá pra interromper mirando ou atirando
    const n = Math.floor((this.reloadT - 0.35) / 0.55);
    if (n >= this.reloadStep && this.reloadT > 0.35 + 0.28) {
      if (this.loaded < 6 && this.G.inventory.take('ammo', 1)) {
        this.loaded++;
        this.updateRounds();
        this.G.audio.play('ammo', { vol: 0.5, rate: 1.3 });
      }
      this.reloadStep++;
      if (this.loaded >= 6 || this.reserve <= 0) {
        this.reloading = false;
        this.G.audio.play('clink', { vol: 0.6, rate: 0.7 });
      }
    }
  }

  startSwing() {
    this.swing = 0;
    this.swingHit = false;
    this.G.audio.play('whoosh', { vol: 0.6, rate: 1.1 });
  }

  updateSwing(dt) {
    const G = this.G;
    this.swing += dt;
    const T = 0.52;
    const k = Math.min(1, this.swing / T);
    // arco da direita em cima pra esquerda embaixo
    const m = this.machete;
    const e = k < 0.25 ? k / 0.25 : 1;
    const s = k < 0.25 ? 0 : Math.min(1, (k - 0.25) / 0.3);
    m.position.set(0.25 - s * 0.42 + (1 - e) * 0.1, -0.05 + (1 - e) * -0.2 - s * 0.12, -0.36);
    m.rotation.set(-0.4 - s * 0.6, 0.2, -0.6 + s * 2.3 - (1 - e) * 0.3);
    if (!this.swingHit && k > 0.3 && k < 0.6) {
      const cam = G.camera, o = cam.position.clone();
      const f = V(0, 0, -1).applyQuaternion(cam.quaternion);
      for (const c of G.creatures || []) {
        const h = c.meleeTest(o, f, 1.7);
        if (h) {
          this.swingHit = true;
          c.hurt(c.state === 'stagger' || c.state === 'down' ? 45 : 18, 'melee', h.point, f);
          G.fx.blood(h.point, f.clone().negate(), 0.7);
          G.audio.play('knife', { pos: h.point, vol: 0.8 });
          G.audio.play('crush', { pos: h.point, vol: 0.4 });
          G.player.shake += 0.15;
          break;
        }
      }
      if (!this.swingHit && k > 0.45) {
        const hit = G.physics.ray(o.x, o.y, o.z, f.x, f.y, f.z, 1.2);
        if (hit) {
          this.swingHit = true;
          const p = o.clone().addScaledVector(f, hit.t);
          G.fx.sparks(p, V(hit.nx, hit.ny, hit.nz));
          G.audio.play(hit.box && hit.box.tag === 'low' ? 'wood' : 'metalhit', { pos: p, vol: 0.6 });
          if (this.onMeleeWorld) this.onMeleeWorld(p, hit);
        }
      }
    }
    if (k >= 1) { this.swing = -1; m.visible = false; }
  }
}
