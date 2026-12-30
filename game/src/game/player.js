// O jogador: andar com peso, correr, agachar, virar rápido (Q), balanço da cabeça, passos por tipo de chão,
// lanterna presa ao peito que acompanha a mira com atraso, vida e reação a dano.
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

export class Player {
  constructor(G) {
    this.G = G;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.radius = 0.32;
    this.standEye = 1.66; this.crouchEye = 1.02;
    this.eye = this.standEye;
    this.crouching = false;
    this.onGround = true;
    this.hp = 100; this.maxHp = 100;
    this.alive = true;
    this.noise = 0;          // quanto barulho o jogador faz agora (0..1), as criaturas escutam
    this.bob = 0; this.bobAmt = 0;
    this.stepDist = 0;
    this.turnLeft = 0;
    this.shake = 0;
    this.hitDir = 0;
    this.speedMul = 1;
    this.locked = false;     // cena: sem controle
    this.aiming = false;
    this.camOffset = new THREE.Vector3();
    this.lookBias = { yaw: 0, pitch: 0 }; // empurrão de câmera (recuo, golpe)
    this.makeFlashlight();
    this.surface = 'dirt';
    this.zone = null;
  }

  makeFlashlight() {
    const G = this.G;
    const s = new THREE.SpotLight('#ffe6c4', 0, 30, 0.6, 1.0, 1.7);
    s.castShadow = true;
    s.shadow.mapSize.set(G.R.quality.flashShadow, G.R.quality.flashShadow);
    s.shadow.bias = -0.0002;
    s.shadow.normalBias = 0.02;
    s.shadow.camera.near = 0.2;
    s.shadow.camera.far = 34;
    G.scene.add(s, s.target);
    this.flash = s;
    this.flashOn = true;
    this.flashDir = new THREE.Vector3(0, 0, -1);
    this.flashPower = 1;
    // feixe visível na névoa: cone aditivo bem fraco
    const cone = new THREE.ConeGeometry(4.6, 11, 24, 1, true);
    cone.translate(0, -5.5, 0);
    cone.rotateX(-Math.PI / 2);
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uPower: { value: 1 } },
      vertexShader: `varying float vZ; varying vec3 vN; varying vec3 vV;
        void main(){ vZ = -position.z/11.0; vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform float uPower; varying float vZ; varying vec3 vN; varying vec3 vV;
        void main(){ float edge = pow(abs(dot(vN, vV)), 2.0); float a = (1.0 - vZ) * edge * 0.035 * uPower; gl_FragColor = vec4(vec3(1.0,0.93,0.8)*a, a); }`,
    });
    this.beam = new THREE.Mesh(cone, mat);
    this.beam.frustumCulled = false;
    G.scene.add(this.beam);
  }

  spawn(p) {
    this.pos.set(p.x, p.y ?? 0, p.z);
    this.yaw = p.yaw ?? 0; this.pitch = p.pitch ?? 0;
    this.vel.set(0, 0, 0);
    this.flashDir.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  get eyePos() { return new THREE.Vector3(this.pos.x, this.pos.y + this.eye, this.pos.z); }

  forward() { return new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }

  damage(n, from) {
    if (!this.alive) return;
    this.damageTaken = (this.damageTaken || 0) + n;
    if (!this.G.god) this.hp = Math.max(0, this.hp - n);
    this.shake = Math.min(1, this.shake + 0.6);
    this.G.R.final.uniforms.uHit.value = 1;
    if (from) {
      const a = Math.atan2(-(from.x - this.pos.x), -(from.z - this.pos.z));
      this.hitDir = a;
      // golpe empurra a cabeça pro lado contrário
      this.lookBias.yaw += Math.sin(a - this.yaw) * 0.12;
      this.lookBias.pitch += 0.05;
      const push = new THREE.Vector3(this.pos.x - from.x, 0, this.pos.z - from.z).normalize().multiplyScalar(3.2);
      this.vel.add(push);
    }
    this.G.audio.play('punch', { vol: 0.8 });
    this.G.audio.play('cloth', { vol: 0.5 });
    if (this.hp <= 0) { this.alive = false; if (this.onDeath) this.onDeath(); }
  }

  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); }

  update(dt) {
    const G = this.G, inp = G.input, ph = G.physics;
    // olhar
    if (!this.locked) {
      const lk = inp.look();
      const sens = this.aiming ? 0.62 : 1;
      this.yaw -= lk.x * sens;
      this.pitch -= lk.y * sens;
    } else inp.look();
    if (this.turnLeft > 0) {
      const step = Math.min(this.turnLeft, dt * Math.PI / 0.32);
      this.yaw += step; this.turnLeft -= step;
    }
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));

    // agachar (fica agachado se tiver algo em cima)
    if (!this.locked && inp.hit('crouch')) this.crouching = !this.crouching;
    if (!this.crouching) {
      const ceil = ph.ceilingAt(this.pos.x, this.pos.z, this.pos.y + 0.5, 0);
      if (ceil < this.pos.y + this.standEye + 0.12) this.crouching = true, this.forcedCrouch = true;
    }
    const targetEye = this.crouching ? this.crouchEye : this.standEye;
    if (this.crouching && this.forcedCrouch) {
      const ceil = ph.ceilingAt(this.pos.x, this.pos.z, this.pos.y + 0.5, this.radius);
      if (ceil > this.pos.y + this.standEye + 0.15 && !inp.is('crouch')) { this.crouching = false; this.forcedCrouch = false; }
    }
    this.eye += (targetEye - this.eye) * Math.min(1, dt * 9);

    // movimento
    let mx = 0, mz = 0;
    if (!this.locked && this.alive) {
      if (inp.is('forward')) mz -= 1;
      if (inp.is('back')) mz += 1;
      if (inp.is('left')) mx -= 1;
      if (inp.is('right')) mx += 1;
      if (!this.turnLeft && inp.hit('turn')) this.turnLeft = Math.PI;
    }
    const len = Math.hypot(mx, mz);
    const running = !this.crouching && !this.aiming && inp.is('run') && mz < 0 && !this.locked;
    let speed = this.crouching ? 1.35 : running ? 4.9 : 2.5;
    if (this.aiming) speed = 1.4;
    if (this.hp < 30) speed *= 0.82; // ferido: arrasta a perna
    speed *= this.speedMul;
    const wish = new THREE.Vector3();
    if (len > 0) {
      mx /= len; mz /= len;
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      wish.set(mx * c + mz * s, 0, -mx * s + mz * c).multiplyScalar(speed);
    }
    const accel = this.onGround ? (len > 0 ? 11 : 9) : 2;
    this.vel.x += (wish.x - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (wish.z - this.vel.z) * Math.min(1, accel * dt);

    const prev = this.pos.clone();
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const headY = this.pos.y + this.eye + 0.12;
    ph.resolve(this.pos, this.radius, this.pos.y + 0.36, headY);
    // chão e gravidade (degrau de até 36 cm)
    const floor = ph.floorAt(this.pos.x, this.pos.z, this.pos.y + 0.36, this.radius);
    if (this.pos.y > floor + 0.02) {
      this.vel.y -= 18 * dt;
      this.pos.y += this.vel.y * dt;
      if (this.pos.y <= floor) { this.pos.y = floor; this.vel.y = 0; this.onGround = true; }
      else this.onGround = false;
    } else {
      // desce degrau/rampa suave
      this.pos.y += (floor - this.pos.y) * Math.min(1, dt * 18);
      this.vel.y = 0; this.onGround = true;
    }
    const moved = Math.hypot(this.pos.x - prev.x, this.pos.z - prev.z);
    const hspeed = moved / Math.max(dt, 1e-4);

    // barulho que as criaturas ouvem
    const target = !this.onGround ? 0.3 : hspeed < 0.2 ? 0.02 : this.crouching ? 0.12 : running ? 1.0 : 0.42;
    this.noise += (target - this.noise) * Math.min(1, dt * 4);

    // balanço da cabeça e passos
    const bobTarget = hspeed > 0.3 && this.onGround ? Math.min(1, hspeed / 4.9) : 0;
    this.bobAmt += (bobTarget - this.bobAmt) * Math.min(1, dt * 6);
    this.bob += hspeed * dt * (this.crouching ? 2.2 : 2.6);
    this.stepDist += moved;
    const stride = running ? 1.55 : this.crouching ? 0.75 : 1.05;
    if (this.stepDist > stride && this.onGround) {
      this.stepDist = 0;
      this.footstep(running);
    }

    // câmera
    const cam = G.camera;
    this.lookBias.yaw *= Math.pow(0.004, dt);
    this.lookBias.pitch *= Math.pow(0.004, dt);
    this.shake *= Math.pow(0.02, dt);
    const sh = this.shake * this.shake;
    const t = G.t;
    const bx = Math.cos(this.bob) * 0.035 * this.bobAmt;
    const by = Math.abs(Math.sin(this.bob)) * 0.05 * this.bobAmt;
    cam.position.set(this.pos.x, this.pos.y + this.eye + by - 0.02 * this.bobAmt, this.pos.z);
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    cam.position.addScaledVector(right, bx);
    cam.position.add(this.camOffset);
    // respiração parada: leve
    const breathe = Math.sin(t * 1.3) * 0.004 * (1 + (this.hp < 40 ? 2 : 0));
    cam.rotation.set(
      this.pitch + this.lookBias.pitch + breathe + (Math.random() - 0.5) * sh * 0.06,
      this.yaw + this.lookBias.yaw + (Math.random() - 0.5) * sh * 0.06,
      Math.sin(this.bob * 0.5) * 0.006 * this.bobAmt + (Math.random() - 0.5) * sh * 0.04,
    );
    cam.updateMatrixWorld();

    this.updateFlashlight(dt);
    this.updateZone();
  }

  updateFlashlight(dt) {
    const cam = this.G.camera;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    // a lanterna presa no peito acompanha com atraso (peso), e mais firme mirando
    const k = 1 - Math.pow(this.aiming ? 0.0005 : 0.004, dt);
    this.flashDir.lerp(f, k).normalize();
    const off = new THREE.Vector3(0.12, -0.2, -0.42).applyQuaternion(cam.quaternion); // na frente da arma, pra não estourar a mão
    const p = cam.position.clone().add(off);
    this.flash.position.copy(p);
    this.flash.target.position.copy(p).addScaledVector(this.flashDir, 10);
    this.flash.target.updateMatrixWorld();
    const on = this.flashOn && this.flashPower > 0;
    const flick = this.flashFlicker ? (Math.random() < 0.5 ? 0.1 : 1) : 1;
    // olho se adapta: perto de uma parede a luz não estoura
    const hit = this.G.physics.ray(p.x, p.y, p.z, this.flashDir.x, this.flashDir.y, this.flashDir.z, 10);
    const d = hit ? hit.t : 10;
    const adapt = Math.pow(Math.min(1, Math.max(0.12, d / 4.5)), 1.1);
    this.adapt = (this.adapt ?? adapt) + (adapt - (this.adapt ?? adapt)) * Math.min(1, dt * 6);
    this.flash.intensity = on ? 80 * this.flashPower * flick * this.adapt : 0;
    this.beam.visible = on;
    this.beam.position.copy(p);
    this.beam.lookAt(p.clone().add(this.flashDir));
    this.beam.material.uniforms.uPower.value = this.flashPower * flick * (this.zone && this.zone.indoor ? 0.6 : 1);
  }

  toggleFlash() {
    this.flashOn = !this.flashOn;
    this.G.audio.play('clink', { vol: 0.35, rate: 1.6 });
  }

  updateZone() {
    const L = this.G.level;
    let z = null;
    const { x, y, z: pz } = this.pos;
    for (const zn of L.zones) {
      if (x >= zn.x0 && x <= zn.x1 && pz >= zn.z0 && pz <= zn.z1 && y >= zn.y0 && y <= zn.y1) {
        // zonas internas (menores) ganham das externas
        if (!z || (zn.x1 - zn.x0) * (zn.z1 - zn.z0) < (z.x1 - z.x0) * (z.z1 - z.z0)) z = zn;
      }
    }
    this.zone = z;
    this.surface = z ? z.surface : 'grass';
    this.G.audio.setZone(z ? z.verb : 'out');
  }

  footstep(running) {
    const map = { dirt: 'footdirt', stone: 'footstone', wood: 'footwood', wet: 'footwet', grass: 'footgrass' };
    const name = map[this.surface] || 'footdirt';
    const raining = this.G.atmo.rainAmount > 0.3 && !(this.zone && this.zone.indoor);
    const vol = (running ? 0.75 : this.crouching ? 0.22 : 0.45);
    this.G.audio.play(raining && name !== 'footwood' ? 'footwet' : name, { vol, rate: running ? 1.08 : 1, jitter: 0.12, verbAmt: 0.35 });
    if (raining && Math.random() < 0.5) this.G.audio.play(name, { vol: vol * 0.6, jitter: 0.15 });
    if (this.surface === 'wood' && Math.random() < 0.18) this.G.audio.play('creak', { vol: 0.18, rate: 1.2 + Math.random() * 0.3 });
  }
}

export { UP };
