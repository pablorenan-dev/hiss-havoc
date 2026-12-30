// Efeitos: partículas (sangue, faísca, poeira, respingo), marcas de tiro e poças de sangue, clarão do disparo.
import * as THREE from 'three';

function dotTexture(soft) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(soft ? 0.4 : 0.7, 'rgba(255,255,255,0.8)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function holeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.25, 'rgba(10,8,6,0.95)');
  g.addColorStop(0.5, 'rgba(30,25,20,0.5)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 7; i++) {
    const a = Math.random() * 6.28;
    x.strokeStyle = 'rgba(0,0,0,0.6)';
    x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * (12 + Math.random() * 14), 32 + Math.sin(a) * (12 + Math.random() * 14)); x.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function bloodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 18; i++) {
    const r = 6 + Math.random() * 26;
    const px = 64 + (Math.random() - 0.5) * 70, py = 64 + (Math.random() - 0.5) * 70;
    x.fillStyle = `rgba(${40 + Math.random() * 20},0,0,${0.6 + Math.random() * 0.4})`;
    x.beginPath(); x.ellipse(px, py, r, r * (0.5 + Math.random() * 0.5), Math.random() * 3, 0, 6.28); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class FX {
  constructor(G) {
    this.G = G;
    const N = this.N = 1600;
    this.p = new Float32Array(N * 3);
    this.v = new Float32Array(N * 3);
    this.life = new Float32Array(N);
    this.max = new Float32Array(N);
    this.grav = new Float32Array(N);
    this.drag = new Float32Array(N);
    this.col = new Float32Array(N * 3);
    this.size = new Float32Array(N);
    this.alpha = new Float32Array(N);
    this.next = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTex: { value: dotTexture(true) }, uScale: { value: 600 } },
      vertexShader: `attribute float size; attribute float alpha; varying vec3 vC; varying float vA;
        void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = size * 600.0 / -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uTex; varying vec3 vC; varying float vA;
        void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vC, t.a*vA); if (gl_FragColor.a < 0.01) discard; }`,
      vertexColors: true,
    });
    this.points = new THREE.Points(g, mat);
    this.points.frustumCulled = false;
    G.scene.add(this.points);
    for (let i = 0; i < N; i++) this.p[i * 3 + 1] = -999;

    // marcas (buraco de bala, sangue no chão/parede)
    this.holeMat = new THREE.MeshStandardMaterial({ map: holeTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 1 });
    this.bloodMat = new THREE.MeshStandardMaterial({ map: bloodTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: 0.2, color: '#ffffff' });
    this.decals = [];
    this.planeGeo = new THREE.PlaneGeometry(1, 1);

    // clarão do disparo: luz própria (sempre na cena pra não recompilar) + estrela na boca do cano
    this.muzzle = new THREE.PointLight('#ffb070', 0, 12, 2);
    G.scene.add(this.muzzle);
    this.muzzleT = 0;
  }

  emit(n, pos, opt) {
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % this.N;
      const spread = opt.spread ?? 1;
      const dir = opt.dir || new THREE.Vector3(0, 1, 0);
      this.p[i * 3] = pos.x + (Math.random() - 0.5) * (opt.jitter ?? 0.05);
      this.p[i * 3 + 1] = pos.y + (Math.random() - 0.5) * (opt.jitter ?? 0.05);
      this.p[i * 3 + 2] = pos.z + (Math.random() - 0.5) * (opt.jitter ?? 0.05);
      const sp = (opt.speed ?? 2) * (0.4 + Math.random() * 0.8);
      this.v[i * 3] = (dir.x + (Math.random() - 0.5) * spread) * sp;
      this.v[i * 3 + 1] = (dir.y + (Math.random() - 0.5) * spread) * sp;
      this.v[i * 3 + 2] = (dir.z + (Math.random() - 0.5) * spread) * sp;
      this.life[i] = this.max[i] = (opt.life ?? 0.8) * (0.6 + Math.random() * 0.8);
      this.grav[i] = opt.gravity ?? 9;
      this.drag[i] = opt.drag ?? 1;
      const c = opt.color || [0.2, 0, 0];
      const vr = opt.vary ?? 0.2;
      this.col[i * 3] = c[0] * (1 - vr + Math.random() * vr);
      this.col[i * 3 + 1] = c[1] * (1 - vr + Math.random() * vr);
      this.col[i * 3 + 2] = c[2] * (1 - vr + Math.random() * vr);
      this.size[i] = (opt.size ?? 0.03) * (0.6 + Math.random() * 0.8);
      this.alpha[i] = opt.alpha ?? 1;
    }
  }

  blood(pos, dir, amount = 1) {
    this.emit(Math.round(26 * amount), pos, { dir, spread: 1.4, speed: 3.2, life: 0.9, gravity: 9.8, color: [0.16, 0.005, 0.005], size: 0.035, jitter: 0.08 });
    this.emit(Math.round(8 * amount), pos, { dir, spread: 0.8, speed: 1.2, life: 1.6, gravity: 2, drag: 3, color: [0.09, 0.0, 0.0], size: 0.14, alpha: 0.5 });
  }

  sparks(pos, normal) {
    this.emit(10, pos, { dir: normal, spread: 1.5, speed: 4, life: 0.35, gravity: 9, color: [1.6, 0.9, 0.4], size: 0.018, vary: 0.3 });
    this.emit(8, pos, { dir: normal, spread: 1.0, speed: 0.8, life: 1.4, gravity: -0.2, drag: 2, color: [0.18, 0.17, 0.15], size: 0.16, alpha: 0.35 });
  }

  splash(pos) {
    this.emit(14, pos, { dir: new THREE.Vector3(0, 1, 0), spread: 1.2, speed: 2.4, life: 0.6, gravity: 9.8, color: [0.3, 0.33, 0.36], size: 0.03 });
  }

  decal(pos, normal, kind = 'hole', size = 0.1) {
    const m = new THREE.Mesh(this.planeGeo, kind === 'hole' ? this.holeMat : this.bloodMat);
    m.position.copy(pos).addScaledVector(normal, 0.005);
    m.lookAt(pos.clone().add(normal));
    m.rotateZ(Math.random() * 6.28);
    m.scale.setScalar(size);
    m.receiveShadow = true;
    this.G.scene.add(m);
    this.decals.push(m);
    if (this.decals.length > 140) { const old = this.decals.shift(); this.G.scene.remove(old); }
    return m;
  }

  flashAt(pos) {
    this.muzzle.position.copy(pos);
    this.muzzle.intensity = 60;
    this.muzzleT = 0.06;
  }

  update(dt) {
    this.muzzleT -= dt;
    if (this.muzzleT <= 0) this.muzzle.intensity = 0;
    else this.muzzle.intensity = 60 * (this.muzzleT / 0.06);
    const N = this.N;
    for (let i = 0; i < N; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) { this.p[i * 3 + 1] = -999; this.alpha[i] = 0; continue; }
      const d = Math.exp(-this.drag[i] * dt);
      this.v[i * 3] *= d; this.v[i * 3 + 2] *= d; this.v[i * 3 + 1] = this.v[i * 3 + 1] * d - this.grav[i] * dt;
      this.p[i * 3] += this.v[i * 3] * dt;
      this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt;
      this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      const k = this.life[i] / this.max[i];
      if (k < 0.3) this.alpha[i] *= 0.92;
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.alpha.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.attributes.size.needsUpdate = true;
  }
}
