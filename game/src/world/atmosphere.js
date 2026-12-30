// Céu de tempestade, lua atrás das nuvens, relâmpagos, névoa, chuva e o mapa de ambiente (reflexo molhado).
import * as THREE from 'three';

const skyVert = /* glsl */`
  varying vec3 vDir;
  void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }
`;
const skyFrag = /* glsl */`
  uniform float uTime, uFlash, uClear;
  uniform vec3 uMoonDir, uTop, uHorizon;
  varying vec3 vDir;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<6;i++){ s+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }
  void main(){
    vec3 d = normalize(vDir);
    float h = max(d.y, 0.0);
    vec3 col = mix(uHorizon, uTop, pow(h, 0.6));
    // nuvens: plano projetado
    vec2 cp = d.xz / (d.y + 0.15) * 1.6 + vec2(uTime*0.012, uTime*0.004);
    float c = fbm(cp);
    float c2 = fbm(cp*2.3 - uTime*0.01);
    float cloud = smoothstep(0.35 - uClear*0.25, 0.85, c*0.75 + c2*0.35);
    // lua
    float md = max(dot(d, normalize(uMoonDir)), 0.0);
    float disk = smoothstep(0.9993, 0.9996, md);
    float halo = pow(md, 180.0)*0.6 + pow(md, 18.0)*0.12;
    vec3 moonCol = vec3(0.75, 0.82, 0.9);
    // nuvem iluminada por trás pela lua
    float rim = pow(md, 10.0) * (1.0 - cloud) * cloud * 3.0;
    col += moonCol * (halo * (1.0 - cloud*0.85) + disk * (1.0 - cloud*0.97) * 2.5);
    vec3 cloudCol = mix(vec3(0.018,0.022,0.028), vec3(0.06,0.07,0.08), c2);
    col = mix(col, cloudCol + moonCol*rim*0.4, cloud*0.92);
    // relâmpago acende as nuvens por dentro
    col += vec3(0.5,0.55,0.7) * uFlash * (0.3 + cloud*1.6) * (0.4 + fbm(cp*0.7 + 3.0));
    // horizonte some na névoa
    col = mix(col, uHorizon, smoothstep(0.12, -0.05, d.y));
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Atmosphere {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.flash = 0;
    this.nextBolt = 8 + Math.random() * 10;
    this.rainAmount = 1;
    this.fogColor = new THREE.Color('#0a0e12');
    scene.fog = new THREE.FogExp2(this.fogColor.clone(), 0.032);
    scene.background = new THREE.Color('#05070a');

    this.moonDir = new THREE.Vector3(-0.45, 0.42, -0.78).normalize();
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: skyVert, fragmentShader: skyFrag, depthWrite: false, side: THREE.BackSide, fog: false,
      uniforms: {
        uTime: { value: 0 }, uFlash: { value: 0 }, uClear: { value: 0 },
        uMoonDir: { value: this.moonDir }, uTop: { value: new THREE.Color('#0b1018') }, uHorizon: { value: new THREE.Color('#0d1216') },
      },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    scene.add(this.sky);

    // luar: luz direcional fria com sombra que segue o jogador
    this.moon = new THREE.DirectionalLight('#9fb4d0', 0.6);
    this.moon.castShadow = true;
    this.moon.shadow.bias = -0.0004;
    this.moon.shadow.normalBias = 0.04;
    const sc = this.moon.shadow.camera;
    sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 200;
    this.moon.shadow.autoUpdate = false;
    this.shadowFrame = 0;
    scene.add(this.moon, this.moon.target);

    this.hemi = new THREE.HemisphereLight('#34445a', '#18120c', 1.0);
    scene.add(this.hemi);

    // relâmpago: luz direcional forte que pisca
    this.bolt = new THREE.DirectionalLight('#c8d6ff', 0);
    this.bolt.position.set(40, 80, -60);
    scene.add(this.bolt);

    this.makeRain();
    this.makeEnv();
  }

  setShadowSize(n) {
    this.moon.shadow.mapSize.set(n, n);
    if (this.moon.shadow.map) { this.moon.shadow.map.dispose(); this.moon.shadow.map = null; }
  }

  // mapa de ambiente: céu escuro com um brilho de lua, pra dar reflexo nas superfícies molhadas
  makeEnv() {
    const pm = new THREE.PMREMGenerator(this.renderer);
    const s = new THREE.Scene();
    const m = this.skyMat.clone();
    m.uniforms.uClear = { value: 0.2 };
    m.uniforms.uFlash = { value: 0 };
    m.uniforms.uTime = { value: 0 };
    m.uniforms.uMoonDir = { value: this.moonDir };
    m.uniforms.uTop = { value: new THREE.Color('#1a2230') };
    m.uniforms.uHorizon = { value: new THREE.Color('#161c22') };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), m);
    s.add(sky);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(10, 16), new THREE.MeshBasicMaterial({ color: '#050403' }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5;
    s.add(ground);
    this.envMap = pm.fromScene(s, 0.04).texture;
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 0.35;
    pm.dispose();
  }

  makeRain() {
    const N = 4500;
    this.rainN = N;
    const pos = new Float32Array(N * 6);
    this.drops = new Float32Array(N * 4); // x, y, z, velocidade
    for (let i = 0; i < N; i++) this.resetDrop(i, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color: '#8fa3b5', transparent: true, opacity: 0.32, depthWrite: false, fog: true });
    this.rain = new THREE.LineSegments(g, m);
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
    this.rainCenter = new THREE.Vector3();
  }

  resetDrop(i, any) {
    const d = this.drops;
    d[i * 4] = (Math.random() - 0.5) * 36;
    d[i * 4 + 1] = any ? Math.random() * 18 - 4 : 14 + Math.random() * 4;
    d[i * 4 + 2] = (Math.random() - 0.5) * 36;
    d[i * 4 + 3] = 16 + Math.random() * 6;
  }

  // roof(x,z,y) diz se tem teto em cima (pra não chover dentro de casa)
  update(dt, t, camPos, roof) {
    this.skyMat.uniforms.uTime.value = t;
    this.sky.position.copy(camPos);
    // relâmpagos
    this.nextBolt -= dt;
    if (this.nextBolt <= 0 && this.rainAmount > 0.3) {
      this.nextBolt = 14 + Math.random() * 22;
      this.boltT = 0;
      this.boltPattern = [0, 0.08, 0.16, 0.32].map((x) => x + Math.random() * 0.05);
      this.boltDist = Math.random();
      if (this.onBolt) this.onBolt(this.boltDist);
    }
    if (this.boltT !== undefined) {
      this.boltT += dt;
      let f = 0;
      for (const p of this.boltPattern) { const k = this.boltT - p; if (k > 0 && k < 0.09) f = Math.max(f, 1 - k / 0.09); }
      if (this.boltT > 0.6) this.boltT = undefined;
      this.flash = f * (1 - this.boltDist * 0.6);
    } else this.flash = 0;
    this.skyMat.uniforms.uFlash.value = this.flash;
    this.bolt.intensity = this.flash * 2.2;

    // sombra do luar centrada no jogador, presa na grade de texels (não treme)
    const snap = 90 / this.moon.shadow.mapSize.x;
    const cx = Math.round(camPos.x / snap) * snap, cz = Math.round(camPos.z / snap) * snap;
    this.moon.target.position.set(cx, 0, cz);
    this.moon.position.set(cx + this.moonDir.x * 80, this.moonDir.y * 80, cz + this.moonDir.z * 80);
    if ((this.shadowFrame++ % 2) === 0) this.moon.shadow.needsUpdate = true;

    // chuva
    const pos = this.rain.geometry.attributes.position.array;
    const d = this.drops;
    const wind = 2.2;
    const visible = this.rainAmount > 0.01;
    this.rain.visible = visible;
    if (visible) {
      this.rainCenter.copy(camPos);
      const n = Math.floor(this.rainN * this.rainAmount);
      for (let i = 0; i < this.rainN; i++) {
        let x = d[i * 4], y = d[i * 4 + 1], z = d[i * 4 + 2];
        const v = d[i * 4 + 3];
        y -= v * dt; x += wind * dt * 0.4;
        if (y < -3) { this.resetDrop(i, false); x = d[i * 4]; y = d[i * 4 + 1]; z = d[i * 4 + 2]; }
        d[i * 4] = x; d[i * 4 + 1] = y; d[i * 4 + 2] = z;
        // gota fica em torno da câmera (as coordenadas dão a volta)
        const wx = camPos.x + (((x - camPos.x) % 36) + 54) % 36 - 18;
        const wz = camPos.z + (((z - camPos.z) % 36) + 54) % 36 - 18;
        const wy = camPos.y + y;
        const o = i * 6;
        const hide = i >= n || (roof && roof(wx, wz, wy));
        if (hide) { pos[o] = pos[o + 3] = 0; pos[o + 1] = pos[o + 4] = -999; pos[o + 2] = pos[o + 5] = 0; continue; }
        pos[o] = wx; pos[o + 1] = wy; pos[o + 2] = wz;
        pos[o + 3] = wx - wind * 0.025; pos[o + 4] = wy + 0.45; pos[o + 5] = wz;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
  }
}
