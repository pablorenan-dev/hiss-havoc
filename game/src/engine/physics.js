// Colisão simples e previsível: caixas (com giro no eixo Y), rampas e um terreno por função.
// O jogador e as criaturas são cilindros verticais. Os tiros usam raio contra as mesmas caixas.

export class Physics {
  constructor() {
    this.boxes = [];
    this.ramps = [];
    this.terrain = () => 0;
    this.holes = []; // retângulos onde o terreno não existe (boca da cripta)
    this.cell = 8;
    this.grid = new Map();
  }

  // caixa: centro (x,y da base,z), meias medidas (hx, h total, hz), giro rot (radianos em Y)
  addBox(x, y, z, hx, h, hz, rot = 0, tag = 'world') {
    const b = { x, y, z, hx, hz, y0: y, y1: y + h, rot, c: Math.cos(rot), s: Math.sin(rot), tag, on: true };
    const r = Math.hypot(hx, hz);
    b.r = r;
    this.boxes.push(b);
    this._index(b);
    return b;
  }

  // rampa: retângulo em XZ (giro rot) cuja altura vai de h0 (lado -z local) até h1 (lado +z local)
  addRamp(x, z, hx, hz, h0, h1, rot = 0) {
    const r = { x, z, hx, hz, h0, h1, rot, c: Math.cos(rot), s: Math.sin(rot) };
    this.ramps.push(r);
    return r;
  }

  _index(b) {
    const c = this.cell;
    const x0 = Math.floor((b.x - b.r) / c), x1 = Math.floor((b.x + b.r) / c);
    const z0 = Math.floor((b.z - b.r) / c), z1 = Math.floor((b.z + b.r) / c);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = i + ',' + j;
      if (!this.grid.has(k)) this.grid.set(k, []);
      this.grid.get(k).push(b);
    }
  }

  near(x, z, rad) {
    const c = this.cell, out = new Set();
    const x0 = Math.floor((x - rad) / c), x1 = Math.floor((x + rad) / c);
    const z0 = Math.floor((z - rad) / c), z1 = Math.floor((z + rad) / c);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const l = this.grid.get(i + ',' + j);
      if (l) for (const b of l) out.add(b);
    }
    return out;
  }

  // ponto (x,z) no espaço da caixa
  local(b, x, z) {
    const dx = x - b.x, dz = z - b.z;
    return [dx * b.c - dz * b.s, dx * b.s + dz * b.c];
  }

  world(b, lx, lz) {
    return [b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c];
  }

  inHole(x, z) {
    for (const r of this.holes) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true;
    return false;
  }

  rampHeight(x, z) {
    let best = -Infinity;
    for (const r of this.ramps) {
      const dx = x - r.x, dz = z - r.z;
      const lx = dx * r.c - dz * r.s, lz = dx * r.s + dz * r.c;
      if (Math.abs(lx) <= r.hx && Math.abs(lz) <= r.hz) {
        const t = (lz + r.hz) / (2 * r.hz);
        best = Math.max(best, r.h0 + (r.h1 - r.h0) * t);
      }
    }
    return best;
  }

  // altura do chão embaixo do ponto, considerando só o que está até `maxY` (degrau que dá pra subir)
  floorAt(x, z, maxY, rad = 0.25) {
    let h = this.terrain(x, z);
    if (h > maxY + 0.05 || this.inHole(x, z)) h = -Infinity; // embaixo da terra (cripta) ou na boca dela: o terreno não conta
    const rh = this.rampHeight(x, z);
    if (rh > -Infinity && rh <= maxY + 0.05) h = Math.max(h, rh);
    for (const b of this.near(x, z, rad + 1)) {
      if (!b.on || b.tag === 'nofloor') continue;
      if (b.y1 > maxY) continue;
      const [lx, lz] = this.local(b, x, z);
      if (Math.abs(lx) <= b.hx + rad * 0.5 && Math.abs(lz) <= b.hz + rad * 0.5) h = Math.max(h, b.y1);
    }
    return h;
  }

  // teto acima do ponto (pra não levantar de agachado embaixo de algo)
  ceilingAt(x, z, fromY, rad = 0.25) {
    let h = Infinity;
    for (const b of this.near(x, z, rad + 1)) {
      if (!b.on || b.y0 < fromY) continue;
      const [lx, lz] = this.local(b, x, z);
      if (Math.abs(lx) <= b.hx + rad && Math.abs(lz) <= b.hz + rad) h = Math.min(h, b.y0);
    }
    return h;
  }

  // empurra um cilindro (pos.x, pos.z, raio, de y0 até y1) pra fora das caixas. Devolve true se bateu.
  resolve(pos, rad, y0, y1, filter) {
    let hit = false;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (const b of this.near(pos.x, pos.z, rad + 1)) {
        if (!b.on || (filter && !filter(b))) continue;
        if (b.y1 <= y0 || b.y0 >= y1) continue;
        const [lx, lz] = this.local(b, pos.x, pos.z);
        const cx = Math.max(-b.hx, Math.min(b.hx, lx));
        const cz = Math.max(-b.hz, Math.min(b.hz, lz));
        let dx = lx - cx, dz = lz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= rad * rad) continue;
        let nx, nz, push;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          nx = dx / d; nz = dz / d; push = rad - d;
        } else {
          // centro dentro da caixa: sai pelo lado mais perto
          const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
          if (px < pz) { nx = Math.sign(lx) || 1; nz = 0; push = px + rad; }
          else { nx = 0; nz = Math.sign(lz) || 1; push = pz + rad; }
        }
        const nlx = lx + nx * push, nlz = lz + nz * push;
        const [wx, wz] = this.world(b, nlx, nlz);
        pos.x = wx; pos.z = wz;
        moved = true; hit = true;
      }
      if (!moved) break;
    }
    return hit;
  }

  // raio contra as caixas. Devolve {t, nx, ny, nz, box} do acerto mais perto até maxT.
  ray(ox, oy, oz, dx, dy, dz, maxT, filter) {
    let best = null;
    const steps = Math.ceil(maxT / this.cell) + 1;
    const seen = new Set();
    for (let i = 0; i <= steps; i++) {
      const t = Math.min(maxT, i * this.cell);
      for (const b of this.near(ox + dx * t, oz + dz * t, this.cell)) {
        if (seen.has(b)) continue;
        seen.add(b);
        if (!b.on || (filter && !filter(b))) continue;
        const h = this.rayBox(b, ox, oy, oz, dx, dy, dz);
        if (h && h.t < maxT && (!best || h.t < best.t)) best = h;
      }
      if (best && best.t < t - this.cell) break;
    }
    const tg = this.rayTerrain(ox, oy, oz, dx, dy, dz, best ? best.t : maxT);
    if (tg && (!best || tg.t < best.t)) best = tg;
    return best;
  }

  rayBox(b, ox, oy, oz, dx, dy, dz) {
    const [lx, lz] = this.local(b, ox, oz);
    const ldx = dx * b.c - dz * b.s, ldz = dx * b.s + dz * b.c;
    const mn = [-b.hx, b.y0, -b.hz], mx = [b.hx, b.y1, b.hz];
    const o = [lx, oy, lz], d = [ldx, dy, ldz];
    let t0 = -Infinity, t1 = Infinity, axis = -1, sign = 0;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-9) {
        if (o[k] < mn[k] || o[k] > mx[k]) return null;
        continue;
      }
      let a = (mn[k] - o[k]) / d[k], c = (mx[k] - o[k]) / d[k];
      let s = -1;
      if (a > c) { const tmp = a; a = c; c = tmp; s = 1; }
      if (a > t0) { t0 = a; axis = k; sign = s; }
      if (c < t1) t1 = c;
      if (t0 > t1) return null;
    }
    if (t1 < 0 || t0 < 0) return null;
    const n = [0, 0, 0];
    n[axis] = sign;
    // normal de volta pro mundo
    const wx = n[0] * b.c + n[2] * b.s, wz = -n[0] * b.s + n[2] * b.c;
    return { t: t0, nx: wx, ny: n[1], nz: wz, box: b };
  }

  rayTerrain(ox, oy, oz, dx, dy, dz, maxT) {
    if (dy > -0.02) return null;
    if (oy < this.terrain(ox, oz) - 0.1) return null;
    if (this.holes.length && this.inHole(ox + dx * 2, oz + dz * 2)) return null;
    let prev = 0;
    for (let t = 0.5; t <= maxT; t += 0.5) {
      const y = oy + dy * t;
      const h = this.terrain(ox + dx * t, oz + dz * t);
      if (y <= h) {
        // refina
        let a = prev, c = t;
        for (let k = 0; k < 8; k++) {
          const m = (a + c) / 2;
          if (oy + dy * m <= this.terrain(ox + dx * m, oz + dz * m)) c = m; else a = m;
        }
        return { t: c, nx: 0, ny: 1, nz: 0, box: null };
      }
      prev = t;
    }
    return null;
  }

  // tem linha de visão livre entre dois pontos?
  clear(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 1e-4) return true;
    const h = this.ray(a.x, a.y, a.z, dx / d, dy / d, dz / d, d, (bx) => bx.tag !== 'glass' && bx.tag !== 'low');
    return !h;
  }
}
