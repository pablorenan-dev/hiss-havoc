// Itens: definição, inventário e os modelos 3D (usados no chão e na tela do inventário).
import * as THREE from 'three';

export const ITEMS = {
  revolver: { name: 'Revólver .38', desc: 'Seis tiros, cabo de madeira gasto na mão de outro. Cheira a óleo e a gaveta fechada.', key: true },
  facao: { name: 'Facão', desc: 'Lâmina de roça, cega de um lado. Estava no porta-malas desde sempre.', key: true },
  ammo: { name: 'Balas .38', desc: 'Cartuchos de chumbo, alguns verdes de zinabre.', stack: 36 },
  garrafada: { name: 'Garrafada', desc: 'Ervas curtidas em cachaça, num vidro de remédio. O rótulo está na letra da Oma.', stack: 3, use: 'heal' },
  chaveEstufa: { name: 'Chave da estufa', desc: 'Ferro escuro. Na argola, um pedaço de folha de fumo seca.', key: true },
  manivela: { name: 'Manivela de bronze', desc: 'Ponta quadrada, cabo liso de tanto uso. Pesa mais do que parece.', key: true },
};

export class Inventory {
  constructor(G) {
    this.G = G;
    this.items = new Map();
    this.docs = [];
    this.slots = 8;
  }
  count(id) { return this.items.get(id) || 0; }
  has(id) { return this.count(id) > 0; }
  add(id, n = 1) { this.items.set(id, this.count(id) + n); if (this.onChange) this.onChange(); }
  take(id, n = 1) {
    const c = this.count(id);
    if (c < n) return false;
    if (c - n <= 0) this.items.delete(id); else this.items.set(id, c - n);
    if (this.onChange) this.onChange();
    return true;
  }
  list() { return [...this.items.entries()].filter(([, n]) => n > 0).map(([id, n]) => ({ id, n, def: ITEMS[id] })); }
  addDoc(id) { if (!this.docs.includes(id)) this.docs.push(id); }
  toJSON() { return { items: [...this.items.entries()], docs: this.docs }; }
  load(o) { this.items = new Map(o.items); this.docs = o.docs || []; }
}

const m = (c, r, mt = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt });

// modelos simples, na escala real (metros)
export function itemModel(id, mats) {
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  if (id === 'ammo') {
    add(new THREE.BoxGeometry(0.09, 0.05, 0.06), m('#6a4a2a', 0.8), 0, 0.025, 0);
    add(new THREE.BoxGeometry(0.091, 0.02, 0.061), m('#8a2a1a', 0.7), 0, 0.03, 0);
    for (let i = 0; i < 3; i++) add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.03, 8), mats.brass, 0.05 + i * 0.012, 0.0045, 0.02, 0, 0, Math.PI / 2);
  } else if (id === 'garrafada') {
    const pts = [[0, 0], [0.032, 0], [0.034, 0.005], [0.034, 0.1], [0.028, 0.12], [0.012, 0.135], [0.012, 0.16], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));
    const glass = new THREE.MeshStandardMaterial({ color: '#2e3a1c', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.85, envMapIntensity: 2 });
    add(new THREE.LatheGeometry(pts, 14), glass);
    add(new THREE.CylinderGeometry(0.026, 0.026, 0.07, 14), m('#2a3a12', 0.6), 0, 0.045, 0);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 14, 1, true), m('#cbbd96', 0.9), 0, 0.06, 0);
    add(new THREE.CylinderGeometry(0.013, 0.012, 0.022, 10), m('#5a3a1a', 0.8), 0, 0.168, 0);
  } else if (id === 'chaveEstufa') {
    const iron = mats.iron;
    add(new THREE.TorusGeometry(0.022, 0.005, 6, 14), iron, 0, 0.005, -0.04, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 6), iron, 0, 0.005, 0.0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.004, 0.022, 0.016), iron, 0, 0.0, 0.035);
    add(new THREE.PlaneGeometry(0.05, 0.08), mats.leaf, 0.03, 0.002, -0.055, -Math.PI / 2, 0, 0.6);
  } else if (id === 'manivela') {
    const b = mats.brass;
    add(new THREE.BoxGeometry(0.018, 0.018, 0.12), b, 0, 0.01, 0);
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8), b, 0.065, 0.01, -0.06, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 10), m('#3a2414', 0.6), 0.13, 0.04, -0.06);
  } else if (id === 'revolver') {
    // embrulhado num pano em cima da cama
    add(new THREE.BoxGeometry(0.3, 0.02, 0.24), mats.cloth, 0, 0.01, 0, 0, 0.2);
    const metal = m('#2b2d30', 0.32, 1);
    add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.12, 10), metal, -0.06, 0.035, 0.0, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.075, 0.05, 0.026), metal, 0.03, 0.035, 0);
    add(new THREE.CylinderGeometry(0.019, 0.019, 0.042, 14), metal, 0.0, 0.035, 0, 0, 0, Math.PI / 2);
    add(new THREE.BoxGeometry(0.034, 0.075, 0.024), m('#4a2a17', 0.55), 0.085, 0.03, 0, 0, 0, 1.2);
  } else if (id === 'facao') {
    add(new THREE.BoxGeometry(0.45, 0.004, 0.05), m('#6f6f6a', 0.3, 1), 0, 0.01, 0);
    add(new THREE.BoxGeometry(0.12, 0.022, 0.03), m('#4a2a17', 0.55), 0.28, 0.012, 0);
  } else if (id === 'doc') {
    add(new THREE.BoxGeometry(0.15, 0.002, 0.21), mats.paper, 0, 0.001, 0, 0, 0.3);
  }
  return g;
}
