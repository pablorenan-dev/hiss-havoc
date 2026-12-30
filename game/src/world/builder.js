// Monta o cenário: cada peça vira geometria com UV em metros (a textura não estica) e, se quiser, colisão.
// No fim junta tudo por material em poucas malhas, pra desenhar com poucas chamadas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();

// caixa com UV proporcional ao tamanho de cada face
export function boxGeo(w, h, d, scale = 2, seed = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // ordem das faces no BoxGeometry: +x, -x, +y, -y, +z, -z (4 vértices cada)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  const ox = (Math.sin(seed * 12.9898) * 43758.5453) % 1, oy = (Math.sin(seed * 78.233) * 12345.678) % 1;
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * dims[f][0] / scale + ox, uv.getY(i) * dims[f][1] / scale + oy);
    }
  }
  return g;
}

export class Builder {
  constructor(scene, physics, mats) {
    this.scene = scene;
    this.physics = physics;
    this.mats = mats;
    this.parts = new Map(); // material -> [geometrias]
    this.seed = 1;
  }

  // adiciona uma geometria já pronta (no espaço local) com posição, giro e escala
  add(matKey, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    const mat = typeof matKey === 'string' ? this.mats[matKey] : matKey;
    if (!mat) throw new Error('material desconhecido ' + matKey);
    tmpE.set(rx, ry, rz, 'YXZ');
    tmpQ.setFromEuler(tmpE);
    tmpS.set(s, s, s);
    tmpP.set(x, y, z);
    tmpM.compose(tmpP, tmpQ, tmpS);
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(tmpM);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
    return g;
  }

  // caixa com base em y (não centro), largura em x, altura, profundidade em z. Colisão opcional.
  box(matKey, x, y, z, w, h, d, opt = {}) {
    const mat = typeof matKey === 'string' ? this.mats[matKey] : matKey;
    const g = boxGeo(w, h, d, opt.uvScale ?? mat.userData.scale ?? 2, this.seed++);
    this.add(mat, g, x, y + h / 2, z, opt.rot || 0, opt.rx || 0, opt.rz || 0);
    if (opt.collide !== false) this.physics.addBox(x, y, z, w / 2, h, d / 2, opt.rot || 0, opt.tag || 'world');
    return this;
  }

  // parede de x0,z0 até x1,z1 com espessura; aberturas = [{at (m desde o início), w, y0, y1}]
  wall(matKey, x0, z0, x1, z1, y, h, t = 0.25, holes = [], opt = {}) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const rot = Math.atan2(-(z1 - z0), x1 - x0);
    const ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    const segs = [];
    const sorted = holes.slice().sort((a, b) => a.at - b.at);
    let cur = 0;
    for (const hl of sorted) {
      if (hl.at - hl.w / 2 > cur) segs.push([cur, hl.at - hl.w / 2, y, y + h]);
      // acima e abaixo da abertura
      if (hl.y1 < y + h) segs.push([hl.at - hl.w / 2, hl.at + hl.w / 2, hl.y1, y + h]);
      if (hl.y0 > y) segs.push([hl.at - hl.w / 2, hl.at + hl.w / 2, y, hl.y0]);
      cur = hl.at + hl.w / 2;
    }
    if (cur < len) segs.push([cur, len, y, y + h]);
    for (const [a, b, ya, yb] of segs) {
      const m = (a + b) / 2;
      this.box(matKey, x0 + ux * m, ya, z0 + uz * m, b - a, yb - ya, t, { rot, ...opt });
    }
    return { rot, ux, uz, len };
  }

  // chão/teto plano sem colisão lateral (só serve de piso se collide)
  slab(matKey, x, y, z, w, d, t = 0.2, opt = {}) {
    return this.box(matKey, x, y - t, z, w, t, d, opt);
  }

  // cilindro em pé (poste, coluna, tronco). Colisão como caixa quadrada inscrita.
  cylinder(matKey, x, y, z, r0, r1, h, seg = 10, opt = {}) {
    const mat = typeof matKey === 'string' ? this.mats[matKey] : matKey;
    const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, opt.open);
    if (opt.inside) {
      // vira pra dentro (poço visto de dentro)
      const idx = g.index.array;
      for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; }
      const n = g.attributes.normal;
      for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    }
    const sc = mat.userData.scale ?? 2;
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.PI * 2 * Math.max(r0, r1)) / sc, uv.getY(i) * h / sc);
    this.add(mat, g, x, opt.centered ? y : y + h / 2, z, opt.ry || 0, opt.rx || 0, opt.rz || 0);
    if (opt.collide) this.physics.addBox(x, y, z, Math.max(r0, r1) * 0.8, h, Math.max(r0, r1) * 0.8, 0, opt.tag || 'world');
    return this;
  }

  // telhado de duas águas: base retangular (cx,cz,w ao longo de x,d ao longo de z), cumeeira ao longo de x
  gable(matKey, cx, y, cz, w, d, rise, over = 0.4, rot = 0, thick = 0.12) {
    const half = d / 2 + over;
    const slope = Math.hypot(half, rise);
    const ang = Math.atan2(rise, half);
    const len = w + over * 2;
    const mat = this.mats[matKey];
    for (const s of [-1, 1]) {
      const g = boxGeo(len, thick, slope, mat.userData.scale, this.seed++);
      // centro da água
      const lz = s * half / 2, ly = rise / 2;
      const c = Math.cos(rot), sn = Math.sin(rot);
      const wx = cx + lz * sn, wz = cz + lz * c;
      this.add(mat, g, wx, y + ly + thick / 2, wz, rot, s * ang, 0);
    }
    return this;
  }

  // escada reta: degraus de caixa + rampa invisível pra andar liso
  stairs(matKey, x, z, w, run, y0, y1, steps, rot = 0) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const dr = run / steps;
    const base = Math.min(y0, y1) - 0.05;
    for (let i = 0; i < steps; i++) {
      const lz = -run / 2 + dr * (i + 0.5);
      const top = y0 + (y1 - y0) * (i + (y1 > y0 ? 1 : 0.5)) / steps;
      const wx = x + lz * s, wz = z + lz * c;
      this.box(matKey, wx, base, wz, w, top - base, dr, { rot, collide: false });
    }
    this.physics.addRamp(x, z, w / 2, run / 2, y0, y1, rot);
  }

  finish() {
    const meshes = [];
    for (const [mat, list] of this.parts) {
      // divide em blocos pra não estourar e pra deixar o recorte por câmera trabalhar
      const chunks = new Map();
      for (const g of list) {
        g.computeBoundingSphere();
        const c = g.boundingSphere.center;
        const k = Math.floor(c.x / 24) + ',' + Math.floor(c.z / 24) + ',' + Math.floor(c.y / 6);
        if (!chunks.has(k)) chunks.set(k, []);
        chunks.get(k).push(g);
      }
      for (const arr of chunks.values()) {
        const merged = mergeGeometries(arr, false);
        if (!merged) continue;
        merged.computeBoundingSphere();
        const m = new THREE.Mesh(merged, mat);
        m.castShadow = !mat.transparent && mat !== this.mats.flame && mat !== this.mats.headlight;
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        this.scene.add(m);
        meshes.push(m);
      }
      for (const g of list) g.dispose();
    }
    this.parts.clear();
    return meshes;
  }
}
