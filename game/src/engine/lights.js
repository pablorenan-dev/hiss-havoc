// Pool fixo de luzes pontuais: o mapa tem dezenas de "luzes virtuais" (velas, lampiões, fornalha) e a cada
// quadro as mais próximas e visíveis ocupam as luzes reais. Número fixo = o shader não recompila no meio do jogo.
import * as THREE from 'three';

export class LightPool {
  constructor(scene, n) {
    this.real = [];
    for (let i = 0; i < n; i++) {
      const l = new THREE.PointLight('#ffffff', 0, 8, 2);
      l.castShadow = false;
      scene.add(l);
      this.real.push(l);
    }
    this.virtual = [];
    this.tmp = new THREE.Vector3();
  }

  add(list) { this.virtual.push(...list); }

  update(t, camPos, camDir) {
    const v = this.virtual;
    for (const l of v) {
      if (!l.on || l.intensity <= 0) { l.score = Infinity; continue; }
      const d = l.pos.distanceTo(camPos);
      this.tmp.subVectors(l.pos, camPos).normalize();
      const front = this.tmp.dot(camDir);
      // perto e na frente ganham; luz forte conta mais
      l.score = (d - l.dist * 0.6) * (front < -0.3 ? 1.6 : 1) / Math.sqrt(l.intensity + 0.5);
      if (d > l.dist * 4 + 20) l.score = Infinity;
    }
    const sorted = v.filter((l) => l.score < Infinity).sort((a, b) => a.score - b.score);
    for (let i = 0; i < this.real.length; i++) {
      const r = this.real[i];
      const l = sorted[i];
      if (!l) { r.intensity = 0; continue; }
      r.position.copy(l.pos);
      r.color.copy(l.color);
      r.distance = l.dist;
      let k = 1;
      if (l.flicker) {
        const s = l.seed;
        k = 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 13.1 + s) * Math.sin(t * 7.7 + s * 2.1)) * (0.6 + 0.4 * Math.sin(t * 31 + s));
      }
      r.intensity = l.intensity * k * (l.mul ?? 1) * 4; // escala única pra luz de vela e lampião combinar com a lanterna
    }
  }
}
