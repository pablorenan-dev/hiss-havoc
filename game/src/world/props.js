// Peças do cenário montadas por código: casa enxaimel, igreja de pedra, estufa de fumo, araucária,
// cercas, túmulos, móveis, carro, poço e oratório. Tudo entra no Builder (malhas juntas + colisão).
import * as THREE from 'three';

// prisma a partir de um polígono 2D (x,y) extrudado em z; UV em metros
export function prism(points, depth, scale = 2) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / scale, uv.getY(i) / scale);
  return g;
}

const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
export const rand = rnd;

// ---------- casa enxaimel ----------
// caixa x0..x1, z0..z1. Portas e janelas por lado: 'n' (z0), 's' (z1), 'w' (x0), 'e' (x1); at = distância do canto
export function enxaimel(B, o) {
  const { x0, z0, x1, z1 } = o;
  const h = o.h ?? 3.4, t = 0.3, y = o.y ?? 0;
  const sides = {
    n: [x0, z0, x1, z0], s: [x1, z1, x0, z1], w: [x0, z1, x0, z0], e: [x1, z0, x1, z1],
  };
  const holes = { n: [], s: [], w: [], e: [] };
  for (const d of o.doors || []) holes[d.side].push({ at: d.at, w: d.w ?? 1.1, y0: y, y1: y + (d.h ?? 2.15), door: true });
  for (const w of o.windows || []) holes[w.side].push({ at: w.at, w: w.w ?? 0.9, y0: y + (w.y0 ?? 0.95), y1: y + (w.y1 ?? 2.15) });
  // base de pedra (embasamento) + parede de cal
  for (const [k, [ax, az, bx, bz]] of Object.entries(sides)) {
    const base = holes[k].filter((hh) => hh.door).map((hh) => ({ ...hh, y1: y + 0.5 }));
    B.wall('stone', ax, az, bx, bz, y, 0.5, t + 0.06, base);
    const up = holes[k].map((hh) => ({ ...hh, y0: Math.max(hh.y0, y + 0.5) }));
    const info = B.wall(o.wallMat || 'plaster', ax, az, bx, bz, y + 0.5, h - 0.5, t, up);
    timbers(B, ax, az, bx, bz, y, h, holes[k], info);
    if (o.inner) innerSkin(B, ax, az, bx, bz, y, h, holes[k], o.inner, info, o);
    for (const hh of holes[k]) if (!hh.door) windowFrame(B, ax, az, info, hh, o.litWindows?.includes(k + hh.at));
  }
  // empenas (triângulos) e telhado
  const ridgeX = o.ridge !== 'z';
  const span = ridgeX ? z1 - z0 : x1 - x0;
  const rise = o.rise ?? span * 0.62;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const tri = [[-span / 2 - 0.02, 0], [span / 2 + 0.02, 0], [0, rise]];
  if (ridgeX) {
    B.add('plaster', prism(tri, t, 2.6), x0 + t / 2 - 0.0, y + h, cz, Math.PI / 2);
    B.add('plaster', prism(tri, t, 2.6), x1 - t / 2, y + h, cz, Math.PI / 2);
    B.gable('roof', cx, y + h, cz, x1 - x0, z1 - z0, rise, 0.55, 0);
    gableTimbers(B, x0 - 0.02, cz, span, rise, y + h, Math.PI / 2);
    gableTimbers(B, x1 + 0.02, cz, span, rise, y + h, Math.PI / 2);
  } else {
    B.add('plaster', prism(tri, t, 2.6), cx, y + h, z0 + t / 2, 0);
    B.add('plaster', prism(tri, t, 2.6), cx, y + h, z1 - t / 2, 0);
    B.gable('roof', cx, y + h, cz, z1 - z0, x1 - x0, rise, 0.55, Math.PI / 2);
    gableTimbers(B, cx, z0 - 0.02, span, rise, y + h, 0);
    gableTimbers(B, cx, z1 + 0.02, span, rise, y + h, 0);
  }
  // cumeeira e beiral
  if (o.floor !== false) B.slab('planks', cx, y + 0.06, cz, x1 - x0 - 0.1, z1 - z0 - 0.1, 0.12, { tag: 'world' });
  if (o.ceiling) B.box('planks', cx, y + h, cz, x1 - x0, 0.1, z1 - z0, { collide: false });
  // chaminé
  if (o.chimney) {
    const [chx, chz] = o.chimney;
    B.box('brick', chx, y + h - 0.5, chz, 0.7, rise + 1.6, 0.7, { collide: false });
  }
  if (o.roofRect) o.roofRect.push({ x0, z0, x1, z1, y: y + h + rise });
  return { cx, cz, h, rise };
}

// vigas aparentes por fora: montantes, travessas e mãos-francesas
function timbers(B, ax, az, bx, bz, y, h, holes, info) {
  const { rot, ux, uz, len } = info;
  // normal pra fora (à direita do sentido da parede)
  const nx = uz, nz = -ux;
  const out = 0.16;
  const put = (along, yy, w, hh, ang = 0) => {
    const px = ax + ux * along + nx * out, pz = az + uz * along + nz * out;
    B.box('timber', px, yy, pz, w, hh, 0.06, { rot, rz: ang, collide: false });
  };
  const inHole = (a, yy) => holes.some((hl) => a > hl.at - hl.w / 2 - 0.12 && a < hl.at + hl.w / 2 + 0.12 && yy > hl.y0 - 0.1 && yy < hl.y1 + 0.1);
  const n = Math.max(2, Math.round(len / 1.25));
  for (let i = 0; i <= n; i++) {
    const a = 0.08 + (len - 0.16) * i / n;
    if (inHole(a, y + 1.5)) continue;
    put(a, y + 0.5, 0.17, h - 0.5);
  }
  // travessas: base, meio, topo (interrompidas nas aberturas)
  for (const yy of [y + 0.5, y + 1.35, y + h - 0.12]) {
    let cur = 0;
    const cuts = holes.filter((hl) => yy > hl.y0 - 0.05 && yy < hl.y1 + 0.05).sort((p, q) => p.at - q.at);
    for (const hl of cuts) {
      const e = hl.at - hl.w / 2 - 0.05;
      if (e > cur + 0.1) put((cur + e) / 2, yy, e - cur, 0.15);
      cur = hl.at + hl.w / 2 + 0.05;
    }
    if (len > cur + 0.1) put((cur + len) / 2, yy, len - cur, 0.15);
  }
  // mãos-francesas nos cantos
  const braceLen = Math.hypot(1.0, h - 1.5);
  const ang = Math.atan2(h - 1.6, 1.0);
  if (!inHole(0.7, y + 2)) put(0.6, y + 1.42 + 0.0, 0.14, braceLen * 0.98, -(Math.PI / 2 - ang));
  if (!inHole(len - 0.7, y + 2)) put(len - 0.6, y + 1.42, 0.14, braceLen * 0.98, Math.PI / 2 - ang);
}

function gableTimbers(B, cx, cz, span, rise, y, ry) {
  // duas pernas inclinadas e um montante central na empena
  const leg = Math.hypot(span / 2, rise);
  const a = Math.atan2(rise, span / 2);
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const sg of [-1, 1]) {
    const lx = sg * span / 4;
    B.box('timber', cx + lx * c, y + rise / 2 - leg / 2 * 0 - 0.05 + 0, cz - lx * s, leg, 0.16, 0.08,
      { rot: ry, rz: sg * -a, collide: false, uvScale: 1.6 });
  }
  B.box('timber', cx, y, cz, 0.16, rise - 0.1, 0.08, { rot: ry, collide: false });
}

// forro interno (papel de parede) e rodapé
function innerSkin(B, ax, az, bx, bz, y, h, holes, mat, info, o) {
  const { ux, uz } = info;
  const nx = -uz, nz = ux; // pra dentro
  const off = 0.16;
  const hs = holes.map((hl) => ({ ...hl }));
  B.wall(mat, ax + nx * off, az + nz * off, bx + nx * off, bz + nz * off, y + 0.12, h - 0.12, 0.02, hs, { collide: false });
  B.wall('timber', ax + nx * (off + 0.02), az + nz * (off + 0.02), bx + nx * (off + 0.02), bz + nz * (off + 0.02), y + 0.12, 0.14, 0.03,
    hs.filter((hl) => hl.door), { collide: false });
}

function windowFrame(B, ax, az, info, hl, lit) {
  const { rot, ux, uz } = info;
  const nx = uz, nz = -ux;
  const px = ax + ux * hl.at, pz = az + uz * hl.at;
  const w = hl.w, hh = hl.y1 - hl.y0;
  // vidro escuro (ou aceso), caixilho e peitoril
  B.box(lit ? 'glassLit' : 'glass', px, hl.y0, pz, w, hh, 0.04, { rot, collide: true });
  B.box('timber', px + nx * 0.15, hl.y0 - 0.08, pz + nz * 0.15, w + 0.25, 0.08, 0.14, { rot, collide: false });
  B.box('timber', px + nx * 0.02, hl.y0, pz + nz * 0.02, 0.06, hh, 0.06, { rot, collide: false });
  B.box('timber', px + nx * 0.02, hl.y0 + hh * 0.5, pz + nz * 0.02, w, 0.05, 0.06, { rot, collide: false });
  // venezianas: uma aberta torta, outra fechada encostada
  for (const sg of [-1, 1]) {
    const open = (Math.sin(px * 3.1 + sg) > -0.2);
    const sx = px + ux * sg * (w / 2 + (open ? 0.42 : 0.0)) + nx * (open ? 0.2 : 0.17);
    const sz = pz + uz * sg * (w / 2 + (open ? 0.42 : 0.0)) + nz * (open ? 0.2 : 0.17);
    if (open) B.box('wood', sx, hl.y0, sz, w / 2, hh, 0.04, { rot: rot + sg * 0.15, collide: false });
  }
}

// ---------- natureza ----------

// araucária: tronco reto e copa em candelabro (galhos curvos pra cima com tufos na ponta)
let arauTemplate = null;
export function araucariaGeometries() {
  if (arauTemplate) return arauTemplate;
  const trunk = new THREE.CylinderGeometry(0.16, 0.34, 14, 9, 6);
  trunk.translate(0, 7, 0);
  const tuv = trunk.attributes.uv;
  for (let i = 0; i < tuv.count; i++) tuv.setXY(i, tuv.getX(i) * 1.4, tuv.getY(i) * 9);
  const branches = [];
  const tufts = [];
  const whorls = [[11.2, 7, 2.6], [12.2, 6, 2.2], [13.0, 6, 1.7], [13.7, 5, 1.1]];
  for (const [yy, n, len] of whorls) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + yy;
      const pts = [];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        const r = len * t;
        pts.push(new THREE.Vector3(Math.cos(a) * r, yy + Math.pow(t, 2.2) * len * 0.75 - t * 0.2, Math.sin(a) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      branches.push(new THREE.TubeGeometry(curve, 4, 0.06, 3, false));
      // tufo: disco de agulhas na ponta, virado pra cima
      const tip = pts[6];
      const tuft = new THREE.ConeGeometry(0.75 + len * 0.12, 0.5, 6, 1, true);
      tuft.rotateX(Math.PI);
      tuft.translate(tip.x, tip.y + 0.15, tip.z);
      tufts.push(tuft);
      const tuft2 = new THREE.SphereGeometry(0.55, 6, 3);
      tuft2.scale(1.3, 0.45, 1.3);
      tuft2.translate(tip.x * 0.85, tip.y, tip.z * 0.85);
      tufts.push(tuft2);
    }
  }
  const top = new THREE.SphereGeometry(0.7, 7, 4);
  top.scale(1, 0.5, 1);
  top.translate(0, 14.2, 0);
  tufts.push(top);
  const merge = (list) => {
    const out = list.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; });
    return out;
  };
  arauTemplate = { trunk, branches: merge(branches), tufts: merge(tufts) };
  return arauTemplate;
}

// ---------- muros, cercas, túmulos ----------

export function fence(B, x0, z0, x1, z1, opt = {}) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const rot = Math.atan2(-(z1 - z0), x1 - x0);
  const n = Math.max(1, Math.round(len / 2.2));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    const lean = Math.sin(x * 7.3 + z * 3.1) * 0.08;
    B.box('wood', x, 0, z, 0.12, 1.25 + Math.sin(i * 2.7) * 0.08, 0.12, { rot: rot + lean, rz: lean, collide: false });
  }
  for (const yy of [0.45, 0.95]) {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    B.box('wood', mx, yy, mz, len, 0.09, 0.05, { rot, rz: Math.sin(yy * 9) * 0.01, collide: false });
  }
  if (opt.collide !== false) B.physics.addBox((x0 + x1) / 2, 0, (z0 + z1) / 2, len / 2, 1.6, 0.15, rot, 'low');
}

export function stoneWall(B, x0, z0, x1, z1, h = 1.1, holes = []) {
  B.wall('stone', x0, z0, x1, z1, 0, h, 0.5, holes, { uvScale: 2.2 });
  const len = Math.hypot(x1 - x0, z1 - z0);
  const rot = Math.atan2(-(z1 - z0), x1 - x0);
  const ux = (x1 - x0) / len, uz = (z1 - z0) / len;
  // capa do muro
  let cur = 0;
  for (const hl of [...holes, { at: len + 10, w: 0 }].sort((a, b) => a.at - b.at)) {
    const e = Math.min(len, hl.at - hl.w / 2);
    if (e > cur) {
      const m = (cur + e) / 2;
      B.box('stone', x0 + ux * m, h, z0 + uz * m, e - cur, 0.12, 0.62, { rot, collide: false, uvScale: 1.6 });
    }
    cur = hl.at + hl.w / 2;
  }
}

// túmulo com lápide; o símbolo entalhado é um plano à parte (ver level.js)
export function grave(B, x, z, rot = 0, kind = 0) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  // laje
  const [sx, sz] = at(0, 0.9);
  B.box('graveStone', sx, 0, sz, 0.95, 0.28, 1.9, { rot, tag: 'low' });
  // lápide
  const [hx, hz] = at(0, -0.15);
  if (kind === 1) {
    // cruz de pedra
    B.box('graveStone', hx, 0, hz, 0.18, 1.45, 0.16, { rot });
    B.box('graveStone', hx, 0.95, hz, 0.75, 0.16, 0.16, { rot, collide: false });
  } else {
    B.box('graveStone', hx, 0, hz, 0.8, 1.05, 0.18, { rot, rx: kind === 2 ? -0.08 : 0.02 });
    B.add('graveStone', prism([[-0.4, 0], [0.4, 0], [0.4, 0.05], [0, 0.22], [-0.4, 0.05]], 0.18, 1.6), hx, 1.05, hz, rot);
  }
}

// ---------- móveis ----------

export function table(B, x, z, w = 1.4, d = 0.8, rot = 0, h = 0.78) {
  B.box('wood', x, h - 0.05, z, w, 0.05, d, { rot, collide: false });
  const c = Math.cos(rot), s = Math.sin(rot);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const px = lx * (w / 2 - 0.06), pz = lz * (d / 2 - 0.06);
    B.box('wood', x + px * c + pz * s, 0, z - px * s + pz * c, 0.06, h - 0.05, 0.06, { rot, collide: false });
  }
  B.physics.addBox(x, 0, z, w / 2, h, d / 2, rot, 'low');
}

export function chair(B, x, z, rot = 0, fallen = false) {
  if (fallen) {
    B.box('wood', x, 0.05, z, 0.42, 0.04, 0.42, { rot, rx: 1.4, collide: false });
    B.box('wood', x, 0.02, z + 0.3, 0.42, 0.04, 0.5, { rot, collide: false });
    return;
  }
  const c = Math.cos(rot), s = Math.sin(rot);
  B.box('wood', x, 0.42, z, 0.42, 0.04, 0.42, { rot, collide: false });
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const px = lx * 0.18, pz = lz * 0.18;
    B.box('wood', x + px * c + pz * s, 0, z - px * s + pz * c, 0.04, 0.42, 0.04, { rot, collide: false });
  }
  const bx = 0, bz = 0.19;
  B.box('wood', x + bx * c + bz * s, 0.46, z - bx * s + bz * c, 0.42, 0.5, 0.04, { rot, collide: false });
}

export function shelf(B, x, z, w, rot, h = 1.9) {
  const c = Math.cos(rot), s = Math.sin(rot);
  B.box('wood', x, 0, z, w, h, 0.36, { rot, collide: true, tag: 'low' });
  for (let i = 1; i < 4; i++) {
    const pz = -0.2;
    B.box('timber', x + pz * s, i * h / 4, z + pz * c, w - 0.06, 0.03, 0.04, { rot, collide: false });
  }
}

export function bed(B, x, z, rot) {
  B.box('wood', x, 0, z, 1.3, 0.45, 2.0, { rot, tag: 'low' });
  B.box('cloth', x, 0.45, z, 1.25, 0.14, 1.95, { rot, collide: false });
  const c = Math.cos(rot), s = Math.sin(rot);
  B.box('wood', x - 0.95 * s, 0, z - 0.95 * c, 1.36, 1.15, 0.08, { rot, collide: false });
  B.box('cloth', x - 0.75 * s, 0.6, z - 0.75 * c, 0.9, 0.12, 0.35, { rot, collide: false });
}

export function wardrobe(B, x, z, rot) {
  B.box('wood', x, 0, z, 1.2, 2.1, 0.6, { rot });
  B.box('timber', x, 2.1, z, 1.3, 0.1, 0.66, { rot, collide: false });
}

export function stove(B, x, z, rot) {
  B.box('iron', x, 0, z, 1.0, 0.85, 0.65, { rot });
  B.box('iron', x, 0.85, z, 1.05, 0.04, 0.7, { rot, collide: false });
  const c = Math.cos(rot), s = Math.sin(rot);
  B.cylinder('iron', x + 0.3 * s * 0 + 0.3 * c, 0.89, z - 0.3 * s, 0.07, 0.07, 2.4, 8);
}

export function crate(B, x, y, z, sz = 0.7, rot = 0) {
  B.box('wood', x, y, z, sz, sz, sz, { rot, tag: 'low', uvScale: 0.8 });
  B.box('timber', x, y + sz * 0.45, z, sz + 0.02, 0.08, sz + 0.02, { rot, collide: false });
}

export function barrel(B, x, z, y = 0) {
  B.cylinder('wood', x, y, z, 0.3, 0.3, 0.9, 12, { collide: true });
  B.cylinder('iron', x, y + 0.15, z, 0.31, 0.31, 0.05, 12, { open: true });
  B.cylinder('iron', x, y + 0.7, z, 0.31, 0.31, 0.05, 12, { open: true });
}

export function pew(B, x, z, w = 3.4) {
  B.box('wood', x, 0.42, z, w, 0.05, 0.42, { collide: false });
  B.box('wood', x, 0.42, z + 0.22, w, 0.55, 0.05, { collide: false });
  for (const lx of [-w / 2 + 0.08, w / 2 - 0.08]) B.box('wood', x + lx, 0, z, 0.06, 0.95, 0.5, { collide: false });
  B.physics.addBox(x, 0, z + 0.05, w / 2, 0.95, 0.3, 0, 'low');
}

export function candleStand(B, x, y, z, n = 3) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = i === 0 ? 0 : 0.08;
    const hgt = 0.12 + (i * 0.37 % 0.2);
    B.cylinder('wax', x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.02, 0.02, hgt, 6);
  }
}

// ---------- veículo ----------
// sedã dos anos 80 genérico (sem marca): perfil lateral extrudado com bisel, vidros, rodas e faróis
export function car(B, x, z, rot) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  // perfil no plano (comprimento ao longo de z local = frente negativa, altura y)
  const body = [[-2.3, 0.28], [-2.32, 0.62], [-2.2, 0.78], [-0.85, 0.86], [-0.2, 1.36], [1.0, 1.38], [1.62, 0.92], [2.3, 0.86], [2.34, 0.6], [2.3, 0.28]];
  const toShape = (pts) => { const sh = new THREE.Shape(); pts.forEach(([zz, yy], i) => (i ? sh.lineTo(zz, yy) : sh.moveTo(zz, yy))); sh.closePath(); return sh; };
  const ext = (pts, w, bevel) => {
    const g = new THREE.ExtrudeGeometry(toShape(pts), { depth: w, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 });
    g.translate(0, 0, -w / 2);
    g.rotateY(-Math.PI / 2); // perfil vira o lado do carro: x da forma -> z do mundo
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5, uv.getY(i) * 0.5);
    return g;
  };
  // caixa de rodas: tira um pouco da lataria embaixo (só visual, as rodas cobrem)
  B.add('paint', ext(body, 1.62, 0.06), x, 0.0, z, rot);
  const glass = [[-0.78, 0.9], [-0.17, 1.31], [0.96, 1.33], [1.52, 0.94]];
  B.add('glass', ext(glass, 1.6, 0.02), x, 0.0, z, rot);
  const part = (mat, lx, y, lz, w, h, d, extra = {}) => {
    const [px, pz] = at(lx, lz);
    B.box(mat, px, y, pz, w, h, d, { rot, collide: false, ...extra });
  };
  part('chrome', 0, 0.3, -2.38, 1.78, 0.13, 0.08);
  part('chrome', 0, 0.3, 2.38, 1.78, 0.13, 0.08);
  part('black', 0, 0.5, -2.37, 0.8, 0.14, 0.03);
  part('headlight', -0.6, 0.55, -2.36, 0.36, 0.17, 0.04);
  part('headlight', 0.6, 0.55, -2.36, 0.36, 0.17, 0.04);
  part('flesh', -0.66, 0.62, 2.37, 0.34, 0.12, 0.04);
  part('flesh', 0.66, 0.62, 2.37, 0.34, 0.12, 0.04);
  part('black', 0, 0.22, 0, 1.6, 0.12, 4.2);
  for (const [lx, lz] of [[-0.8, -1.45], [0.8, -1.45], [-0.8, 1.45], [0.8, 1.45]]) {
    const [px, pz] = at(lx, lz);
    B.cylinder('tire', px, 0.31, pz, 0.31, 0.31, 0.2, 16, { rz: Math.PI / 2, ry: rot, centered: true });
    const [hx, hz] = at(lx * 1.13, lz);
    B.cylinder('chrome', hx, 0.31, hz, 0.15, 0.15, 0.02, 12, { rz: Math.PI / 2, ry: rot, centered: true });
  }
  B.physics.addBox(x, 0, z, 0.9, 1.4, 2.35, rot, 'low');
}

// poço de pedra com telhadinho e sarilho
export function well(B, x, z) {
  const seg = 12;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const r = 1.05;
    B.box('stone', x + Math.cos(a) * r, 0, z + Math.sin(a) * r, 0.58, 0.85, 0.32, { rot: -a + Math.PI / 2, collide: false, uvScale: 1.4 });
  }
  B.cylinder('stone', x, 0.85, z, 1.22, 1.22, 0.1, 16, { open: false });
  // colisão do anel em 4 caixas (deixa o buraco no meio)
  for (const [dx, dz, hx, hz] of [[1.05, 0, 0.2, 1.2], [-1.05, 0, 0.2, 1.2], [0, 1.05, 1.2, 0.2], [0, -1.05, 1.2, 0.2]]) B.physics.addBox(x + dx, 0, z + dz, hx, 0.95, hz, 0, 'low');
  for (const sx of [-1, 1]) B.box('timber', x + sx * 1.15, 0.9, z, 0.14, 2.0, 0.14, { collide: false });
  B.box('timber', x, 2.85, z, 2.6, 0.12, 0.12, { collide: false });
  B.gable('roof', x, 2.95, z, 2.8, 1.6, 0.6, 0.15, 0, 0.06);
  B.cylinder('wood', x, 1.65, z, 0.09, 0.09, 2.1, 8, { rz: Math.PI / 2, centered: true });
}
