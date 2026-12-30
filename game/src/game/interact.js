// Coisas com que o jogador mexe: portas (abrem girando, podem estar trancadas), itens no chão,
// documentos, velas (salvar) e gatilhos de cena. O alvo é o mais perto no centro da tela, com linha de visão.
import * as THREE from 'three';
import { itemModel } from './items.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Interactions {
  constructor(G) {
    this.G = G;
    this.list = [];
    this.current = null;
    this.triggers = [];
  }

  add(o) {
    o.enabled = o.enabled ?? true;
    o.range = o.range ?? 1.7;
    this.list.push(o);
    return o;
  }

  remove(o) { const i = this.list.indexOf(o); if (i >= 0) this.list.splice(i, 1); if (o.mesh) o.mesh.parent && o.mesh.parent.remove(o.mesh); }

  // gatilho por área (caixa xz), dispara uma vez (ou sempre se repeat)
  trigger(id, x0, z0, x1, z1, fn, opt = {}) {
    const t = { id, x0, z0, x1, z1, fn, done: false, y0: opt.y0 ?? -10, y1: opt.y1 ?? 10, repeat: opt.repeat, when: opt.when, continuous: opt.continuous };
    this.triggers.push(t);
    return t;
  }

  update(dt) {
    const G = this.G, pl = G.player, cam = G.camera;
    const eye = cam.position;
    const f = V(0, 0, -1).applyQuaternion(cam.quaternion);
    let best = null, bestScore = 0;
    for (const o of this.list) {
      if (!o.enabled) continue;
      const p = o.pos;
      const d = p.distanceTo(eye);
      if (d > o.range) continue;
      const dir = V().subVectors(p, eye).normalize();
      const dot = dir.dot(f);
      const need = d < 0.9 ? 0.55 : 0.86;
      if (dot < need) continue;
      const score = dot - d * 0.05;
      if (score <= bestScore) continue;
      // linha de visão (ignora a própria porta)
      const hit = G.physics.ray(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, d - 0.15, (b) => b !== o.box && b.tag !== 'glass');
      if (hit) continue;
      best = o; bestScore = score;
    }
    this.current = best;
    G.ui.setPrompt(!!best && !G.game.busy);
    if (best && G.input.hit('interact') && !G.game.busy) best.use(best);
    // gatilhos de área
    for (const t of this.triggers) {
      if (t.done && !t.repeat) continue;
      if (t.when && !t.when()) continue;
      const { x, y, z } = pl.pos;
      if (x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1 && y >= t.y0 && y <= t.y1) {
        if (t.continuous) t.fn(t);
        else if (!t.inside) { t.inside = true; t.done = true; t.fn(t); }
      } else t.inside = false;
    }
    for (const d of this.doors || []) d.update(dt);
  }

  // item no chão: modelo 3D com brilho leve pra se achar no escuro sem ser seta
  pickup(id, pos, opt = {}) {
    const G = this.G;
    const mesh = itemModel(opt.model || id, G.mats);
    mesh.position.copy(pos);
    mesh.rotation.y = opt.rot ?? Math.random() * 6.28;
    G.scene.add(mesh);
    const glint = new THREE.PointLight('#fff1d0', 0, 1.2, 2);
    const o = this.add({
      kind: 'pickup', id, pos: pos.clone().add(V(0, 0.05, 0)), mesh, range: opt.range ?? 1.8,
      use: () => {
        if (opt.onTake && opt.onTake(o) === false) return;
        this.remove(o);
        if (G.game.flags) G.game.flags['took_' + (opt.key || id + '@' + pos.x.toFixed(1) + ',' + pos.z.toFixed(1))] = true;
      },
    });
    o.key = opt.key || id + '@' + pos.x.toFixed(1) + ',' + pos.z.toFixed(1);
    return o;
  }

  door(opt) { const d = new Door(this.G, opt); (this.doors = this.doors || []).push(d); return d; }
}

export class Door {
  // hinge: ponto da dobradiça; width; dir: ângulo da porta fechada (para onde a folha se estende)
  constructor(G, o) {
    this.G = G;
    this.o = o;
    this.id = o.id;
    this.locked = !!o.locked;
    this.key = o.key || null;
    this.angle = 0;
    this.target = 0;
    this.open = false;
    this.w = o.w ?? 1.0; this.hgt = o.h ?? 2.1;
    const pivot = this.pivot = new THREE.Group();
    pivot.position.set(o.hinge.x, o.hinge.y ?? 0, o.hinge.z);
    pivot.rotation.y = o.rot;
    const mat = G.mats[o.mat || 'wood'];
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(this.w, this.hgt, 0.06), mat);
    leaf.position.set(this.w / 2, this.hgt / 2, 0);
    leaf.castShadow = true; leaf.receiveShadow = true;
    pivot.add(leaf);
    // almofadas e maçaneta
    for (const yy of [0.55, 1.45]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(this.w * 0.7, 0.6, 0.075), G.mats.timber);
      p.position.set(this.w / 2, yy, 0);
      pivot.add(p);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), G.mats.brass);
    knob.position.set(this.w - 0.1, 1.0, 0.05);
    pivot.add(knob);
    const knob2 = knob.clone(); knob2.position.z = -0.05; pivot.add(knob2);
    G.scene.add(pivot);
    // colisão da folha fechada
    const c = Math.cos(o.rot), s = Math.sin(o.rot);
    const cx = o.hinge.x + c * this.w / 2, cz = o.hinge.z - s * this.w / 2;
    this.box = G.physics.addBox(cx, o.hinge.y ?? 0, cz, this.w / 2, this.hgt, 0.08, o.rot, 'door');
    this.center = V(cx, (o.hinge.y ?? 0) + 1.1, cz);
    this.inter = G.interact.add({ kind: 'door', pos: this.center, box: this.box, range: 1.9, use: () => this.tryOpen() });
    if (o.open) this.setOpen(true, true);
  }

  tryOpen() {
    const G = this.G;
    if (this.open) { if (this.o.closable) this.setOpen(false); return; }
    if (this.locked) {
      if (this.key && G.inventory.has(this.key)) {
        this.locked = false;
        G.audio.play('lock', { pos: this.center, vol: 0.9 });
        G.ui.pickup(this.o.usedText || 'Usou ' + (this.o.keyName || 'a chave'));
        if (this.o.consumeKey) G.inventory.take(this.key);
        if (this.o.onUnlock) this.o.onUnlock(this);
        G.later(0.7, () => this.setOpen(true));
        return;
      }
      // trancada: chacoalha, sem texto
      G.audio.play(this.o.lockedSound || 'lock', { pos: this.center, vol: 0.7, rate: 0.75 });
      if (this.o.chain) G.audio.play('chain', { pos: this.center, vol: 0.9 });
      this.rattle = 0.35;
      if (this.o.onLocked) this.o.onLocked(this);
      return;
    }
    this.setOpen(true);
  }

  setOpen(v, instant = false) {
    this.open = v;
    // abre pro lado de longe do jogador
    if (v) {
      const pl = this.G.player.pos;
      const c = Math.cos(this.o.rot), s = Math.sin(this.o.rot);
      const nx = -s, nz = -c; // normal da folha (lado +z local)
      const side = (pl.x - this.center.x) * nx + (pl.z - this.center.z) * nz;
      this.target = (this.o.swing ?? 1.75) * (side > 0 ? -1 : 1) * (this.o.flip ? -1 : 1);
      if (this.o.fixedSide) this.target = this.o.fixedSide * (this.o.swing ?? 1.75);
    } else this.target = 0;
    this.box.on = !v;
    this.inter.enabled = !v || !!this.o.closable;
    if (instant) { this.angle = this.target; this.pivot.rotation.y = this.o.rot + this.angle; return; }
    const G = this.G;
    G.audio.play(v ? 'dooropen' : 'doorclose', { pos: this.center, vol: 0.85 });
    if (v && Math.random() < 0.8) G.audio.play('creak', { pos: this.center, vol: 0.55, rate: 0.8 + Math.random() * 0.3 });
    if (v && this.o.onOpen) this.o.onOpen(this);
  }

  update(dt) {
    this.angle += (this.target - this.angle) * Math.min(1, dt * 2.6);
    let r = 0;
    if (this.rattle > 0) { this.rattle -= dt; r = Math.sin(this.rattle * 90) * 0.012; }
    this.pivot.rotation.y = this.o.rot + this.angle + r;
  }
}
