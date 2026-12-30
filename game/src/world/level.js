// A Vila Víbora da demo: estrada, praça, igreja, cemitério, casa dos Wiesner, estufa de fumo,
// cripta e o túnel até o poço. Coordenadas em metros; norte é -z.
import * as THREE from 'three';
import { Builder } from './builder.js';
import * as P from './props.js';

export const SPOTS = {
  start: { x: 0.6, y: 0, z: 121.5, yaw: 0 },
  car: { x: 1.9, z: 118.5 },
  trunkZ: 101,
  arch: { z: 62 },
  shrine: { x: -4.6, y: 0, z: 57.2 },
  well: { x: 0, z: 30 },
  churchDoor: { x: 0, z: 13.2 },
  sideDoor: { x: 7.05, z: -3.0 },
  houseDoor: { x: -20, z: 27 },
  barnDoor: { x: 20, z: 40 },
  cemGate: { x: 20, z: 6 },
  ossuary: { x: 26, z: -19 },
  cryptStairTop: { x: 0, z: -18 },
  cryptHall: { x: 0, z: -4 },
  tunnelEnd: { x: 0, z: 29 },
};

// terreno: plano na vila e na estrada, subindo em colinas fora da área de jogo
export function terrain(x, z) {
  const inRoad = Math.abs(x) < 9 && z > 56 && z < 140;
  const inVillage = x > -44 && x < 44 && z > -52 && z < 66;
  const n = Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.35 + Math.sin(x * 0.031 + z * 0.047) * 0.8;
  if (inVillage || inRoad) {
    // campo leve fora da praça (não mexe no chão das construções nem da estrada)
    if (inRoad && Math.abs(x) < 5.4) return 0;
    const field = (z > 66 || Math.abs(x) > 40) ? 1 : 0;
    return field * n * 0.2;
  }
  // distância até a área jogável
  const dxV = Math.max(-44 - x, 0, x - 44), dzV = Math.max(-52 - z, 0, z - 66);
  const dV = Math.hypot(dxV, dzV);
  const dxR = Math.max(Math.abs(x) - 9, 0), dzR = Math.max(56 - z, 0, z - 140);
  const dR = Math.hypot(dxR, dzR);
  const d = Math.min(dV, dR);
  return n * 0.6 + Math.pow(d, 1.25) * 0.09;
}

export function buildLevel(G) {
  const { scene, physics, mats } = G;
  physics.terrain = terrain;
  const B = new Builder(scene, physics, mats);
  const L = {
    lights: [],         // luzes virtuais: {pos, color, intensity, dist, flicker, on}
    roofs: [],          // retângulos cobertos (não chove dentro)
    zones: [],          // {x0,z0,x1,z1,y0,y1, verb, indoor, surface, name}
    dyn: {},            // malhas que o roteiro mexe
    anchors: SPOTS,
  };
  const light = (x, y, z, color, intensity, dist, flicker = 0, on = true, tag = '') => {
    const l = { pos: new THREE.Vector3(x, y, z), color: new THREE.Color(color), intensity, dist, flicker, on, tag, seed: Math.random() * 100 };
    L.lights.push(l);
    return l;
  };
  const zone = (name, x0, z0, x1, z1, verb, indoor, surface, y0 = -20, y1 = 30) => L.zones.push({ name, x0, z0, x1, z1, y0, y1, verb, indoor, surface });

  // ---------- terreno ----------
  const tg = new THREE.PlaneGeometry(360, 360, 180, 180);
  tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, tuv = tg.attributes.uv;
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i);
    tp.setY(i, terrain(x, z));
    tuv.setXY(i, x / 6, z / 6);
  }
  tg.computeVertexNormals();
  // buracos no terreno (boca da escada da cripta e boca do poço): o chão some ali, no desenho e na física
  physics.holes.push({ x0: -1.12, z0: -14.25, x1: 1.12, z1: -10.75 }, { x0: -0.95, z0: 29.05, x1: 0.95, z1: 30.95 });
  const tmat = mats.ground.clone();
  tmat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWorldP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWorldP;\n' + sh.fragmentShader.replace('void main() {', `void main() {
      if (vWorldP.x > -1.12 && vWorldP.x < 1.12 && vWorldP.z > -14.25 && vWorldP.z < -10.75) discard;
      if (length(vWorldP.xz - vec2(0.0, 30.0)) < 0.95) discard;`);
  };
  const terrainMesh = new THREE.Mesh(tg, tmat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // estrada de terra (faixa) e calçamento da praça
  const road = new THREE.PlaneGeometry(7, 82, 4, 41);
  road.rotateX(-Math.PI / 2);
  road.translate(0, 0.02, 99);
  const ruv = road.attributes.uv, rp = road.attributes.position;
  for (let i = 0; i < rp.count; i++) { rp.setY(i, terrain(rp.getX(i), rp.getZ(i)) + 0.02); ruv.setXY(i, rp.getX(i) / 5, rp.getZ(i) / 5); }
  B.add('mud', road);
  // calçamento da praça em quatro pedaços em volta da boca do poço
  const cob = (x0, z0, x1, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); B.add('cobble', g, 0, 0.025, 0); };
  cob(-19, 7, 19, 29.05); cob(-19, 30.95, 19, 53); cob(-19, 29.05, -0.95, 30.95); cob(0.95, 29.05, 19, 30.95);
  // caminho de terra até a casa, a estufa e o cemitério
  for (const [x, z, w, d] of [[-19.5, 27, 3, 4], [19.5, 40, 3, 4], [20, 7.5, 3, 3], [0, 55, 7, 12]]) {
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
    const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + x) / 5, (p.getZ(i) + z) / 5);
    B.add('mud', g, x, 0.03, z);
  }
  zone('road', -9, 56, 9, 140, 'out', false, 'dirt');
  zone('square', -19, 8, 19, 53, 'out', false, 'stone');

  // ---------- estrada ----------
  P.fence(B, -5.2, 64, -5.2, 132);
  P.fence(B, 5.2, 64, 5.2, 132);
  // fim da estrada atrás do carro: barranco + troncos
  B.box('bark', 0, 0, 134, 14, 1.2, 1.2, { rot: 0.05 });
  physics.addBox(0, 0, 131, 9, 4, 0.5);
  P.car(B, SPOTS.car.x, SPOTS.car.z, 0);
  L.dyn.headlights = [
    light(SPOTS.car.x - 0.62, 0.6, SPOTS.car.z - 2.4, '#ffe7b8', 0, 0, 0, true, 'head'),
  ];
  // araucária caída atravessada (tem que passar agachado por baixo)
  const tz = SPOTS.trunkZ;
  B.cylinder('log', 0, 1.68, tz, 0.48, 0.42, 22, 14, { rz: Math.PI / 2 - 0.04, collide: false, centered: true });
  physics.addBox(0, 1.2, tz, 11, 0.85, 0.5, 0, 'world');
  // torrão de raiz arrancado de um lado e toco quebrado do outro
  B.add('mud', new THREE.DodecahedronGeometry(1.8, 1), -10.8, 1.2, tz, 0.4, 0.3, 0, 1);
  physics.addBox(-10.8, 0, tz, 1.6, 2.6, 1.6);
  B.cylinder('bark', 9.2, 0, tz + 0.3, 0.5, 0.42, 1.6, 10, { collide: true });
  // apoios: a tora fica em cima do barranco e de pedras, e embaixo dela passa só agachado
  for (const sx of [-4.6, 4.6]) B.box('stone', sx, 0, tz, 0.9, 0.7, 0.9, { rot: sx });
  // mato fechado dos lados da tora (não dá pra contornar)
  for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) {
    B.add('needles', new THREE.IcosahedronGeometry(0.9, 0), sx * (6.2 + k * 0.9), 0.6, tz + (k % 2) * 0.6 - 0.3, k, 0, 0, 1);
  }

  // ---------- portal da vila ----------
  for (const sx of [-1, 1]) B.box('timber', sx * 3.4, 0, SPOTS.arch.z, 0.32, 4.8, 0.32);
  B.box('timber', 0, 4.4, SPOTS.arch.z, 7.6, 0.28, 0.3, { collide: false });
  B.box('timber', 0, 3.2, SPOTS.arch.z, 7.0, 0.16, 0.2, { collide: false });
  L.dyn.signPos = new THREE.Vector3(0, 3.82, SPOTS.arch.z + 0.17);
  // cerca da vila dos dois lados do portal
  P.fence(B, -3.6, 62, -40, 62.5);
  P.fence(B, 3.6, 62, 40, 61.5);

  // oratório na beira do caminho (vela = ponto de salvar)
  const sh = SPOTS.shrine;
  B.box('timber', sh.x, 0, sh.z, 0.18, 1.2, 0.18);
  B.box('stone', sh.x, 1.2, sh.z, 0.8, 0.85, 0.6, { collide: false });
  B.box('black', sh.x + 0.31, 1.32, sh.z, 0.02, 0.6, 0.45, { collide: false });
  B.gable('roof', sh.x, 2.05, sh.z, 0.9, 0.9, 0.4, 0.12, Math.PI / 2, 0.05);
  P.candleStand(B, sh.x + 0.12, 1.33, sh.z, 4);
  L.dyn.shrineLight = light(sh.x + 0.25, 1.6, sh.z, '#ff9a4a', 0, 6, 0.25, false, 'shrine');
  L.dyn.shrineFlame = new THREE.Vector3(sh.x + 0.12, 1.5, sh.z);

  // ---------- praça ----------
  P.well(B, SPOTS.well.x, SPOTS.well.z);
  L.dyn.wellCover = new THREE.Vector3(SPOTS.well.x, 0.86, SPOTS.well.z);
  // poste de lampião aceso e dois apagados
  for (const [x, z, lit] of [[10, 46, true], [-12, 14, false], [12, 14, false]]) {
    B.cylinder('iron', x, 0, z, 0.08, 0.06, 3.8, 8, { collide: true });
    B.box('iron', x, 3.8, z, 0.34, 0.45, 0.34, { collide: false });
    B.box(lit ? 'glassLit' : 'glass', x, 3.85, z, 0.28, 0.35, 0.28, { collide: false });
    if (lit) light(x, 3.95, z, '#ffb060', 7, 14, 0.06);
  }
  // bancos e árvore seca
  for (const [x, z, r] of [[-8, 26, Math.PI / 2], [8, 34, -Math.PI / 2]]) {
    B.box('wood', x, 0.42, z, 1.8, 0.06, 0.45, { rot: r, tag: 'low' });
    B.box('wood', x, 0, z, 1.7, 0.42, 0.06, { rot: r, collide: false });
  }
  // carroça abandonada
  B.box('wood', -11, 0.55, 44, 1.6, 0.12, 2.8, { rot: 0.3, tag: 'low' });
  B.cylinder('wood', -11.8, 0.55, 43.2, 0.55, 0.55, 0.08, 12, { rz: Math.PI / 2, ry: 0.3, centered: true });
  B.box('wood', -10.2, 0, 46, 0.1, 0.1, 2.2, { rot: 0.3, rx: -0.4, collide: false });

  // ---------- igreja ----------
  church(B, L, light, zone);

  // ---------- cemitério ----------
  cemetery(B, L, light, zone);

  // ---------- casa dos Wiesner (entra) ----------
  P.enxaimel(B, {
    x0: -32, z0: 20, x1: -20, z1: 34, h: 3.3, ridge: 'z', inner: 'wallpaper', ceiling: true, roofRect: L.roofs,
    doors: [{ side: 'e', at: 7, w: 1.15 }],
    windows: [{ side: 'e', at: 3 }, { side: 'e', at: 11 }, { side: 'n', at: 3 }, { side: 's', at: 4 }, { side: 'w', at: 4 }, { side: 'w', at: 10 }],
    chimney: [-30.5, 23],
  });
  houseInterior(B, L, light, zone);

  // ---------- outras casas (fechadas) ----------
  P.enxaimel(B, { x0: -33, z0: 0, x1: -22, z1: 12, h: 3.2, ridge: 'x', roofRect: L.roofs,
    doors: [{ side: 'e', at: 6 }], windows: [{ side: 'e', at: 2.5 }, { side: 'e', at: 9.5 }, { side: 's', at: 3 }, { side: 's', at: 8 }], litWindows: ['e2.5'] });
  light(-21.6, 1.6, 2.5, '#ff8a40', 1.2, 5, 0.3);
  P.enxaimel(B, { x0: -34, z0: 40, x1: -23, z1: 52, h: 3.0, ridge: 'z', roofRect: L.roofs,
    doors: [{ side: 'e', at: 5 }], windows: [{ side: 'e', at: 2 }, { side: 'e', at: 9 }, { side: 'n', at: 5 }] });
  // venda
  P.enxaimel(B, { x0: 22, z0: 14, x1: 31, z1: 26, h: 3.4, ridge: 'x', roofRect: L.roofs,
    doors: [{ side: 'w', at: 6, w: 1.6 }], windows: [{ side: 'w', at: 2.5, w: 1.4 }, { side: 'w', at: 9.5, w: 1.4 }, { side: 's', at: 4.5 }] });
  L.dyn.storeSignPos = new THREE.Vector3(21.82, 2.75, 20);

  // ---------- estufa de fumo ----------
  barn(B, L, light, zone);

  // ---------- cripta e túnel ----------
  crypt(B, L, light, zone);

  // ---------- limites do mapa ----------
  for (const [x, z, hx, hz] of [[0, -47, 46, 1], [-41, 8, 1, 56], [41, 8, 1, 56], [0, 64.5, 46, 0.6]]) {
    if (z === 64.5) {
      // a cerca do portal tem a abertura da estrada
      physics.addBox(-24, 0, 62.4, 20.4, 3, 0.6); physics.addBox(24, 0, 62.4, 20.4, 3, 0.6);
      continue;
    }
    physics.addBox(x, -2, z, hx, 8, hz);
  }
  physics.addBox(-5.6, 0, 98, 0.4, 3, 37); physics.addBox(5.6, 0, 98, 0.4, 3, 37);
  // cerca/muros que fecham a vila
  P.fence(B, -40, 62.5, -40, 54);
  P.fence(B, 40, 61.5, 40, 50);

  L.meshes = B.finish();
  L.terrainMesh = terrainMesh;

  // ---------- árvores (instanciadas) ----------
  forest(G, L);
  grass(G, L);
  return L;
}

// ===== igreja =====
function church(B, L, light, zone) {
  const x0 = -7.5, x1 = 7.5, z0 = -21, z1 = 8;
  const h = 8.5;
  // paredes de pedra grossa; porta lateral (sacristia) no leste; janelas altas
  const high = (at) => ({ at, w: 1.0, y0: 3.4, y1: 6.6 });
  B.wall('stone', x0, z1, x1, z1, 0, h, 0.7, [{ at: 7.5, w: 1.6, y0: 0, y1: 3.2 }]);      // frente (dá na torre)
  B.wall('stone', x1, z0, x0, z0, 0, h, 0.7, [{ at: 7.5, w: 1.4, y0: 3.8, y1: 7.0 }]);   // fundos (rosácea)
  B.wall('stone', x0, z0, x0, z1, 0, h, 0.7, [high(5), high(12), high(19), high(25)]);   // oeste
  B.wall('stone', x1, z1, x1, z0, 0, h, 0.7, [high(4), { at: 11, w: 1.25, y0: 0, y1: 2.3 }, high(18), high(25)]); // leste, porta da sacristia em z=-3
  // vidros dos janelões
  for (const z of [-16, -9, -2, 4]) B.box('glass', x0, 3.4, z, 0.06, 3.2, 1.0, { collide: false });
  for (const z of [4, -10, -17]) B.box('glass', x1, 3.4, z, 0.06, 3.2, 1.0, { collide: false });
  B.box('glass', 0, 3.8, z0, 1.4, 3.2, 0.06, { collide: false });
  // empenas e telhado
  const tri = [[-8.2, 0], [8.2, 0], [0, 5.2]];
  B.add('stone', P.prism(tri, 0.7, 3.2), 0, h, z1 - 0.35, 0);
  B.add('stone', P.prism(tri, 0.7, 3.2), 0, h, z0 + 0.35, 0);
  B.gable('roof', 0, h, (z0 + z1) / 2, z1 - z0, x1 - x0, 5.2, 0.6, Math.PI / 2, 0.15);
  L.roofs.push({ x0, z0, x1, z1, y: h + 5.2 });
  // piso e forro
  // piso em quatro pedaços em volta da boca da cripta (x -1.1..1.1, z -14.2..-10.8)
  const hx0 = -1.1, hx1 = 1.1, hz0 = -14.2, hz1 = -10.8;
  B.slab('stone', 0, 0.05, (z1 + hz1) / 2, x1 - x0, z1 - hz1, 0.1, { uvScale: 2 });
  B.slab('stone', 0, 0.05, (hz0 + z0) / 2, x1 - x0, hz0 - z0, 0.1, { uvScale: 2 });
  B.slab('stone', (x0 + hx0) / 2, 0.05, (hz0 + hz1) / 2, hx0 - x0, hz1 - hz0, 0.1, { uvScale: 2 });
  B.slab('stone', (hx1 + x1) / 2, 0.05, (hz0 + hz1) / 2, x1 - hx1, hz1 - hz0, 0.1, { uvScale: 2 });
  B.box('timber', 0, 0.0, hz0 - 0.06, 2.4, 0.08, 0.12, { collide: false });
  // abertura no piso pra escada da cripta (o piso acima é feito em pedaços)
  // torre na frente
  const tz0 = 8, tz1 = 13.2, tx0 = -2.8, tx1 = 2.8, th = 17;
  B.wall('stone', tx0, tz1, tx1, tz1, 0, th, 0.6, [{ at: 2.8, w: 1.5, y0: 0, y1: 3.0 }, { at: 2.8, w: 0.9, y0: 11, y1: 13.5 }]);
  B.wall('stone', tx0, tz0, tx0, tz1, 0, th, 0.6, [{ at: 2.6, w: 0.7, y0: 11, y1: 13.5 }]);
  B.wall('stone', tx1, tz1, tx1, tz0, 0, th, 0.6, [{ at: 2.6, w: 0.7, y0: 11, y1: 13.5 }]);
  // coruchéu
  const spire = new THREE.ConeGeometry(4.2, 9, 4, 1);
  spire.rotateY(Math.PI / 4);
  const su = spire.attributes.uv; for (let i = 0; i < su.count; i++) su.setXY(i, su.getX(i) * 5, su.getY(i) * 4);
  B.add('roof', spire, 0, th + 4.5, (tz0 + tz1) / 2);
  B.box('iron', 0, th + 9, (tz0 + tz1) / 2, 0.08, 1.6, 0.08, { collide: false });
  B.box('iron', 0, th + 9.9, (tz0 + tz1) / 2, 0.7, 0.07, 0.07, { collide: false });
  L.roofs.push({ x0: tx0, z0: tz0, x1: tx1, z1: tz1, y: th + 9 });
  L.dyn.bellPos = new THREE.Vector3(0, 12, 10.6);
  // degraus da frente e porta principal (acorrentada)
  B.box('stone', 0, 0, tz1 + 0.6, 3.6, 0.18, 1.2, { tag: 'low' });
  L.dyn.mainDoorPos = new THREE.Vector3(0, 1.3, tz1 + 0.15);
  // lanterna na porta lateral
  const sd = SPOTS.sideDoor;
  B.box('iron', sd.x + 0.45, 2.55, sd.z - 1.1, 0.25, 0.35, 0.25, { collide: false });
  B.box('glassLit', sd.x + 0.45, 2.6, sd.z - 1.1, 0.2, 0.25, 0.2, { collide: false });
  light(sd.x + 0.8, 2.7, sd.z - 1.1, '#ff9b52', 5, 10, 0.12);
  // degrau e batente da porta lateral
  B.box('stone', sd.x + 0.55, 0, sd.z, 0.9, 0.14, 1.7, { tag: 'low' });

  // ---------- interior ----------
  zone('church', x0, z0, x1, z1, 'hall', true, 'stone', -0.5, 15);
  for (const z of [-9, 4]) light(-5.2, 3.2, z + 1.2, '#7f97c0', 2.2, 9, 0, true, 'moonwin');
  zone('tower', tx0, tz0, tx1, tz1, 'hall', true, 'stone', -0.5, 15);
  for (let i = 0; i < 6; i++) {
    const z = 4.5 - i * 2.3;
    if (i === 4) { P.pew(B, -3.6, z); continue; } // um banco do lado direito caído (ver abaixo)
    P.pew(B, -3.6, z); P.pew(B, 3.6, z);
  }
  B.box('wood', 3.6, 0.05, 4.5 - 4 * 2.3 + 0.3, 3.4, 0.5, 0.45, { rot: 0.4, rz: 1.2, collide: false });
  // presbitério elevado, altar e a laje da cripta arrastada
  B.box('stone', 0, 0, -18.0, 14.2, 0.4, 5.2, { tag: 'low' });
  B.stairs('stone', 0, -15.0, 5, 0.8, 0.05, 0.4, 2, Math.PI);
  B.box('stone', 0, 0.4, -19.3, 3.2, 1.0, 1.1);
  B.box('cloth', 0, 1.4, -19.3, 3.3, 0.03, 1.2, { collide: false });
  P.candleStand(B, -1.2, 1.43, -19.3, 5);
  P.candleStand(B, 1.2, 1.43, -19.3, 4);
  light(0, 2.0, -18.6, '#ff9a50', 3.0, 9, 0.2, true, 'altar');
  // a laje de pedra que tampava a cripta, empurrada pro lado com marcas de arrasto
  B.box('stone', 2.6, 0.05, -12.0, 2.2, 0.2, 3.0, { rot: 0.35, tag: 'low' });
  // buraco: piso do presbitério tem a abertura x -1..1, z -18.6..-15.4 (ver crypt())
  // escultura: a "Mãe" enrolada atrás do altar (madeira entalhada) — feita em level ao montar a cobra de pedra
  for (const [x, z] of [[-6.5, -20.2], [6.5, -20.2]]) B.box('stone', x, 0, z, 0.8, 7.5, 0.6, { collide: false });
}

// ===== cemitério =====
function cemetery(B, L, light, zone) {
  const x0 = 11, x1 = 33, z0 = -26, z1 = 6;
  P.stoneWall(B, x0, z1, x1, z1, 1.15, [{ at: 9, w: 2.0 }]); // portão (x=20)
  P.stoneWall(B, x1, z1, x1, z0, 1.15);
  P.stoneWall(B, x1, z0, x0, z0, 1.15);
  P.stoneWall(B, x0, z0, x0, z1, 1.15, [{ at: 23, w: 0.01 }]);
  for (const sx of [-1, 1]) B.box('stone', 20 + sx * 1.15, 0, z1, 0.5, 1.8, 0.6);
  zone('cemetery', x0, z0, x1, z1, 'out', false, 'grass');
  // túmulos: duas fileiras; quem são e qual símbolo têm fica em slice.js (L.dyn.graves)
  L.dyn.graves = [];
  const rows = [[-2, [14.5, 18, 21.5, 25, 28.5]], [-10, [14.5, 18, 21.5, 25, 28.5]]];
  let i = 0;
  for (const [z, xs] of rows) {
    for (const x of xs) {
      const kind = i % 3;
      P.grave(B, x, z, 0, kind);
      L.dyn.graves.push({ x, z: z - 0.15, kind, i });
      i++;
    }
  }
  // capela-ossuário no fundo (vela de salvar + munição)
  const o = SPOTS.ossuary;
  const cx0 = o.x - 3, cx1 = o.x + 3, cz0 = o.z - 3.5, cz1 = o.z + 2.5;
  B.wall('stone', cx0, cz1, cx1, cz1, 0, 3.4, 0.45, [{ at: 3, w: 1.3, y0: 0, y1: 2.3 }]);
  B.wall('stone', cx1, cz1, cx1, cz0, 0, 3.4, 0.45);
  B.wall('stone', cx1, cz0, cx0, cz0, 0, 3.4, 0.45);
  B.wall('stone', cx0, cz0, cx0, cz1, 0, 3.4, 0.45);
  B.add('stone', P.prism([[-3.4, 0], [3.4, 0], [0, 2.2]], 0.45, 3.2), o.x, 3.4, cz1 - 0.22, 0);
  B.add('stone', P.prism([[-3.4, 0], [3.4, 0], [0, 2.2]], 0.45, 3.2), o.x, 3.4, cz0 + 0.22, 0);
  B.gable('roof', o.x, 3.4, (cz0 + cz1) / 2, cz1 - cz0, cx1 - cx0, 2.2, 0.35, Math.PI / 2, 0.1);
  B.slab('stone', o.x, 0.05, (cz0 + cz1) / 2, 6, 6, 0.1);
  L.roofs.push({ x0: cx0, z0: cz0, x1: cx1, z1: cz1, y: 5.6 });
  zone('ossuary', cx0, cz0, cx1, cz1, 'room', true, 'stone', -0.5, 6);
  // nichos de ossos nas paredes
  for (let k = 0; k < 4; k++) {
    B.box('black', cx0 + 0.25, 0.6 + (k % 2) * 1.2, cz0 + 1.2 + Math.floor(k / 2) * 2.2, 0.04, 0.8, 1.1, { collide: false });
    B.box('black', cx1 - 0.25, 0.6 + (k % 2) * 1.2, cz0 + 1.2 + Math.floor(k / 2) * 2.2, 0.04, 0.8, 1.1, { collide: false });
  }
  B.box('stone', o.x, 0, cz0 + 0.8, 1.6, 1.0, 0.7);
  P.candleStand(B, o.x - 0.3, 1.0, cz0 + 0.8, 3);
  L.dyn.ossuaryCandle = new THREE.Vector3(o.x - 0.3, 1.2, cz0 + 0.8);
  L.dyn.ossuaryLight = light(o.x, 1.5, cz0 + 1.2, '#ff9a4a', 0, 6, 0.25, false, 'shrine2');
  // a cova aberta da Ilse (perto da capela)
  const gx = 30.2, gz = -16;
  L.dyn.openGrave = { x: gx, z: gz };
  B.box('mud', gx - 1.0, 0, gz, 0.6, 0.45, 2.4, { rot: 0.1, tag: 'low' }); // monte de terra
  B.box('black', gx + 0.25, 0.005, gz, 0.95, 0.01, 1.95, { collide: false });
  B.box('graveStone', gx + 0.25, 0, gz - 1.25, 0.8, 1.0, 0.16, { rx: 0.25, rot: -0.2 });
  // árvore seca grande
  B.cylinder('bark', 13.5, 0, -20, 0.5, 0.25, 7, 9, { collide: true });
}

// ===== casa dos Wiesner por dentro =====
function houseInterior(B, L, light, zone) {
  // paredes internas: x=-26 (portas em z=23.5 e z=31) e z=30 entre x=-26..-20 (porta em x=-23)
  B.wall('plaster', -26, 20.15, -26, 33.85, 0, 3.3, 0.16, [{ at: 3.35, w: 1.0, y0: 0, y1: 2.1 }, { at: 10.85, w: 1.0, y0: 0, y1: 2.1 }]);
  B.wall('wallpaper', -25.9, 20.15, -25.9, 33.85, 0.1, 3.2, 0.02, [{ at: 3.35, w: 1.0, y0: 0, y1: 2.1 }, { at: 10.85, w: 1.0, y0: 0, y1: 2.1 }], { collide: false });
  B.wall('wallpaper', -26.1, 20.15, -26.1, 33.85, 0.1, 3.2, 0.02, [{ at: 3.35, w: 1.0, y0: 0, y1: 2.1 }, { at: 10.85, w: 1.0, y0: 0, y1: 2.1 }], { collide: false });
  B.wall('plaster', -25.92, 30, -20.15, 30, 0, 3.3, 0.16, [{ at: 2.9, w: 1.0, y0: 0, y1: 2.1 }]);
  B.wall('wallpaper', -25.92, 29.9, -20.15, 29.9, 0.1, 3.2, 0.02, [{ at: 2.9, w: 1.0, y0: 0, y1: 2.1 }], { collide: false });
  B.wall('wallpaper', -25.92, 30.1, -20.15, 30.1, 0.1, 3.2, 0.02, [{ at: 2.9, w: 1.0, y0: 0, y1: 2.1 }], { collide: false });
  zone('house', -32, 20, -20, 34, 'room', true, 'wood', -0.5, 5);
  // forro do corredor com o alçapão (a criatura cai dali)
  L.dyn.hatch = new THREE.Vector3(-23, 3.28, 23.2);
  B.box('black', -23, 3.18, 23.2, 0.9, 0.02, 0.9, { collide: false });

  // cozinha: x -32..-26, z 20..27
  P.stove(B, -31.4, 21.2, Math.PI);
  P.table(B, -29, 24.2, 1.5, 0.9, 0.1);
  P.chair(B, -29.6, 25.1, 0.2);
  P.chair(B, -28, 23.1, Math.PI + 0.4, true);
  P.shelf(B, -31.75, 25.5, 1.6, Math.PI / 2);
  P.barrel(B, -27, 20.8);
  L.dyn.keyRack = new THREE.Vector3(-26.2, 1.55, 21.6); // ganchos de chave na parede do corredor... lado da cozinha
  light(-29, 2.2, 24, '#ff9450', 4.0, 7, 0.35, true, 'kitchen');
  // sala: x -32..-26, z 27..34
  B.box('stone', -31.6, 0, 31, 0.8, 1.3, 1.8, { tag: 'low' }); // lareira
  B.box('black', -31.2, 0.15, 31, 0.05, 0.8, 1.0, { collide: false });
  B.box('cloth', -28.6, 0, 32.8, 2.0, 0.5, 0.85, { tag: 'low' }); // sofá
  B.box('cloth', -28.6, 0.5, 33.15, 2.0, 0.45, 0.2, { collide: false });
  P.table(B, -28.8, 30.6, 0.9, 0.6, 0, 0.5);
  P.chair(B, -27.0, 28.4, -2.2);
  L.dyn.portraits = [[-26.2, 1.8, 28.6], [-26.2, 1.75, 32.2], [-31.85, 1.9, 29.2]];
  // corredor x -26..-20, z 20..30: cabideiro, cômoda
  B.box('wood', -20.7, 0, 22.0, 0.5, 0.9, 1.2, { tag: 'low' });
  // quarto da Oma: x -26..-20, z 30..34
  P.bed(B, -23.8, 32.7, Math.PI / 2);
  B.box('wood', -21.0, 0, 33.4, 0.5, 0.6, 0.45, { tag: 'low' });
  P.wardrobe(B, -25.5, 31.0, -Math.PI / 2);
  light(-21.0, 0.95, 33.4, '#ff8c40', 2.2, 5, 0.4, true, 'bedcandle');
  P.candleStand(B, -21.0, 0.6, 33.4, 2);
  L.dyn.bedItem = new THREE.Vector3(-23.6, 0.62, 32.4);
}

// ===== estufa de fumo =====
function barn(B, L, light, zone) {
  const x0 = 20, x1 = 32, z0 = 32, z1 = 48, h = 7.2;
  B.wall('brick', x0, z1, x0, z0, 0, h, 0.4, [{ at: 8, w: 2.2, y0: 0, y1: 3.0 }]);  // oeste com portão (z=40)
  B.wall('brick', x0, z0, x1, z0, 0, h, 0.4, [{ at: 4, w: 0.7, y0: 4.5, y1: 5.4 }, { at: 8, w: 0.7, y0: 4.5, y1: 5.4 }]);
  B.wall('brick', x1, z0, x1, z1, 0, h, 0.4);
  B.wall('brick', x1, z1, x0, z1, 0, h, 0.4, [{ at: 6, w: 0.7, y0: 4.5, y1: 5.4 }]);
  B.add('brick', P.prism([[-8.2, 0], [8.2, 0], [0, 2.6]], 0.4, 3), x0 + 0.2, h, (z0 + z1) / 2, Math.PI / 2);
  B.add('brick', P.prism([[-8.2, 0], [8.2, 0], [0, 2.6]], 0.4, 3), x1 - 0.2, h, (z0 + z1) / 2, Math.PI / 2);
  B.gable('roof', (x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0, z1 - z0, 2.6, 0.5, 0, 0.12);
  L.roofs.push({ x0, z0, x1, z1, y: h + 2.6 });
  B.slab('mud', (x0 + x1) / 2, 0.04, (z0 + z1) / 2, 11.6, 15.6, 0.08);
  zone('barn', x0, z0, x1, z1, 'hall', true, 'dirt', -0.5, 10);
  // varas de secagem em três alturas; folhas de fumo e peles de cobra penduradas (instanciadas em level)
  L.dyn.racks = [];
  for (const yy of [2.6, 4.0, 5.4]) {
    for (let k = 0; k < 6; k++) {
      const z = z0 + 1.6 + k * 2.4;
      B.box('timber', (x0 + x1) / 2, yy, z, 11.4, 0.07, 0.07, { collide: false });
      L.dyn.racks.push({ y: yy, z, x0: x0 + 0.6, x1: x1 - 0.6 });
    }
  }
  // esteios e vigas mestras
  for (const z of [36, 44]) for (const x of [23, 29]) B.box('timber', x, 0, z, 0.25, h, 0.25);
  // fornalha no fundo (leste), com brasa
  B.box('brick', x1 - 1.2, 0, 40, 2.0, 1.6, 3.2);
  B.box('iron', x1 - 2.22, 0.3, 40, 0.06, 0.8, 1.2, { collide: false });
  B.box('glassLit', x1 - 2.24, 0.35, 40, 0.02, 0.6, 1.0, { collide: false });
  L.dyn.furnace = light(x1 - 2.8, 0.9, 40, '#ff5a1a', 4, 9, 0.5, true, 'furnace');
  // bancada com a manivela
  P.table(B, 30.6, 34.2, 1.8, 0.8, Math.PI / 2, 0.9);
  L.dyn.crankPos = new THREE.Vector3(30.6, 0.95, 34.0);
  P.crate(B, 21.2, 0, 46.6, 0.8, 0.2);
  P.crate(B, 22.1, 0, 46.9, 0.6, -0.1);
  P.crate(B, 21.4, 0.8, 46.7, 0.55, 0.5);
  P.barrel(B, 31.2, 46.8);
  P.barrel(B, 30.4, 47.2);
  // escada de mão encostada no jirau
  B.box('wood', 27.5, 0, 47.4, 0.6, 5.0, 0.06, { rx: 0.18, collide: false });
}

// ===== cripta, túnel e poço =====
function crypt(B, L, light, zone) {
  const Y = -5.2;
  // escada: do presbitério (z=-15.6, y=0.4) descendo pro sul até z=-8.4, y=Y
  // abertura no piso da igreja: remove a colisão do chão ali com uma caixa "nofloor"? o chão da igreja
  // é uma laje inteira; a rampa da escada fica abaixo do piso e a laje tem um corte (ver abaixo)
  B.stairs('wetstone', 0, -10.4, 2.2, 7.6, 0.05, Y, 14, 0);
  // paredes da escada (topo logo abaixo do piso da igreja) e o teto da parte de baixo
  B.box('wetstone', -1.35, Y, -10.4, 0.5, -Y - 0.02, 7.6);
  B.box('wetstone', 1.35, Y, -10.4, 0.5, -Y - 0.02, 7.6);
  B.box('wetstone', 0, -0.4, -9.3, 3.2, 0.38, 3.0, { collide: false });
  B.box('wetstone', 0, Y, -14.4, 3.2, -Y - 0.02, 0.3, { collide: false });
  L.zones.push({ name: 'stairs', x0: -1.2, z0: -14.3, x1: 1.2, z1: -8, y0: -6, y1: 0.0, verb: 'crypt', indoor: true, surface: 'stone' });
  // salão da cripta: x -7..7, z -8..4
  const cy0 = -8.0, cy1 = 4.0;
  B.slab('wetstone', 0, Y, (cy0 + cy1) / 2, 14, 12, 0.3);
  B.box('wetstone', 0, Y + 4.4, (cy0 + cy1) / 2, 14.4, 0.4, 12.4, { collide: false });
  B.wall('wetstone', -7, cy0, -7, cy1, Y, 4.4, 0.6);
  B.wall('wetstone', 7, cy1, 7, cy0, Y, 4.4, 0.6);
  B.wall('wetstone', 7, cy0, -7, cy0, Y, 4.4, 0.6, [{ at: 7, w: 2.2, y0: Y, y1: Y + 3.9 }]);
  B.wall('wetstone', -7, cy1, 7, cy1, Y, 4.4, 0.6, [{ at: 7, w: 2.4, y0: Y, y1: Y + 2.6 }]);
  // poço d'água no meio (onde a Mãe dorme), com borda baixa
  L.dyn.pool = { x: 0, z: -1.5, r: 3.2, y: Y - 0.15 };
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    B.box('wetstone', Math.cos(a) * 3.5, Y, -1.5 + Math.sin(a) * 3.5, 1.6, 0.45, 0.4, { rot: -a + Math.PI / 2, collide: false });
  }
  for (const [dx, dz, hx, hz] of [[3.5, 0, 0.3, 3.4], [-3.5, 0, 0.3, 3.4], [0, 3.5, 3.4, 0.3], [0, -3.5, 3.4, 0.3]]) B.physics.addBox(dx, Y, -1.5 + dz, hx, 0.55, hz, 0, 'low');
  // nichos de caixão nas paredes
  for (let k = 0; k < 5; k++) {
    for (const sx of [-1, 1]) {
      const z = cy0 + 1.4 + k * 2.3;
      B.box('black', sx * 6.68, Y + 0.6, z, 0.06, 0.8, 1.7, { collide: false });
      B.box('wood', sx * 6.5, Y + 0.6, z, 0.3, 0.1, 1.6, { collide: false });
    }
  }
  light(-5.5, Y + 1.2, -6.5, '#ff8a3a', 1.5, 6, 0.4, true, 'cryptcandle');
  light(5.5, Y + 1.2, 2.5, '#ff8a3a', 1.2, 6, 0.4, true, 'cryptcandle2');
  P.candleStand(B, -5.6, Y, -6.6, 6);
  P.candleStand(B, 5.6, Y, 2.6, 5);
  zone('crypt', -7, cy0, 7, cy1, 'crypt', true, 'wet', -6, -0.4);
  // túnel até o poço: z 4..28.6, largura 2.6, com uma curva leve
  const T0 = cy1, T1 = 28.6;
  B.slab('wetstone', 0, Y, (T0 + T1) / 2, 2.6, T1 - T0, 0.3);
  B.box('wetstone', 0, Y + 2.7, (T0 + T1) / 2, 3.4, 0.4, T1 - T0, { collide: false });
  B.wall('wetstone', -1.3, T1, -1.3, T0, Y, 2.7, 0.4);
  B.wall('wetstone', 1.3, T0, 1.3, T1, Y, 2.7, 0.4);
  // água rasa no chão do túnel (espelho)
  const water = new THREE.PlaneGeometry(2.6, T1 - T0);
  water.rotateX(-Math.PI / 2);
  B.add('water', water, 0, Y + 0.04, (T0 + T1) / 2);
  // arcos de pedra a cada 4 m
  for (let z = T0 + 2; z < T1; z += 4) {
    B.box('stone', -1.15, Y, z, 0.3, 2.7, 0.4);
    B.box('stone', 1.15, Y, z, 0.3, 2.7, 0.4);
    B.box('stone', 0, Y + 2.35, z, 2.6, 0.35, 0.4, { collide: false });
  }
  zone('tunnel', -1.3, T0, 1.3, T1, 'crypt', true, 'wet', -6, -0.4);
  // fundo do poço: câmara redonda com escada de ferro subindo
  const w = SPOTS.well;
  B.slab('wetstone', w.x, Y, w.z, 3.4, 3.0, 0.3);
  B.wall('wetstone', -1.7, T1, -1.7, 31.8, Y, 5.4, 0.4);
  B.wall('wetstone', 1.7, 31.8, 1.7, T1, Y, 5.4, 0.4);
  B.wall('wetstone', -1.7, 31.8, 1.7, 31.8, Y, 5.4, 0.4);
  B.wall('wetstone', -1.7, T1, -1.3, T1, Y, 5.4, 0.4);
  B.wall('wetstone', 1.3, T1, 1.7, T1, Y, 5.4, 0.4);
  // poço (cilindro aberto) do teto da câmara até a boca
  B.cylinder('wetstone', w.x, Y + 2.7, w.z, 0.95, 0.95, -Y - 1.85, 14, { open: true, inside: true });
  for (let k = 0; k < 14; k++) B.box('iron', w.x, Y + 0.4 + k * 0.42, w.z + 0.86, 0.5, 0.04, 0.04, { collide: false });
  for (const sx of [-0.25, 0.25]) B.box('iron', w.x + sx, Y, w.z + 0.88, 0.04, 6.0, 0.04, { collide: false });
  L.dyn.ladder = new THREE.Vector3(w.x, Y, w.z + 0.6);
  zone('wellbottom', -1.7, T1, 1.7, 31.8, 'crypt', true, 'wet', -6, -0.4);
  light(0, Y + 4.5, 30, '#6d86a8', 0.6, 7, 0, true, 'moonshaft');
  L.cryptY = Y;
}

// ===== árvores e grama (instanciadas) =====
function forest(G, L) {
  const { scene, mats } = G;
  const tpl = P.araucariaGeometries();
  const spots = [];
  const ok = (x, z) => {
    if (Math.abs(x) < 7 && z > 56) return false;                 // estrada
    if (x > -41 && x < 41 && z > -47 && z < 62) return false;   // vila
    return true;
  };
  // anel denso em volta da vila e da estrada, mais algumas dentro (no campo do cemitério e atrás da casa)
  let tries = 0;
  while (spots.length < 230 && tries < 9000) {
    tries++;
    const nearRoad = P.rand() < 0.4;
    const x = nearRoad ? (P.rand() < 0.5 ? -1 : 1) * (7.5 + P.rand() * 22) : (P.rand() - 0.5) * 170;
    const z = nearRoad ? 60 + P.rand() * 80 : -80 + P.rand() * 230;
    if (!ok(x, z)) continue;
    const d = Math.min(Math.abs(Math.abs(x) - 41), Math.abs(z + 47), Math.abs(Math.abs(x) - 7));
    if (d > 40 && P.rand() < 0.6) continue;
    spots.push([x, z, 0.8 + P.rand() * 0.6, P.rand() * 6.28]);
  }
  for (const s of [[-38, -40], [36, -38], [-16, -36], [16, -40], [-38, 30], [37, 30], [-37, 56], [35, 56], [-12, 58], [14, 57]]) spots.push([s[0], s[1], 0.9 + P.rand() * 0.4, P.rand() * 6]);
  const mk = (geo, mat) => {
    const merged = geo.length ? mergeAll(geo) : geo;
    const im = new THREE.InstancedMesh(merged, mat, spots.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    spots.forEach(([x, z, s, r], i) => {
      e.set(0, r, 0); q.setFromEuler(e);
      p.set(x, terrain(x, z) - 0.2, z); sc.set(s, s * (0.9 + (i % 5) * 0.06), s);
      m.compose(p, q, sc); im.setMatrixAt(i, m);
    });
    im.castShadow = true; im.receiveShadow = true;
    scene.add(im);
    return im;
  };
  mk(tpl.trunk, mats.bark);
  mk(tpl.branches, mats.bark);
  mk(tpl.tufts, mats.needles);
  for (const [x, z] of spots) if (Math.hypot(x, z - 40) < 120) G.physics.addBox(x, 0, z, 0.35, 6, 0.35);
}

function mergeAll(list) {
  // junta geometrias não indexadas com position/normal/uv
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return out;
}

function grass(G, L) {
  const { scene } = G;
  const count = G.settings.quality === 'baixa' ? 12000 : G.settings.quality === 'alta' ? 60000 : 36000;
  // uma folha: três triângulos afinando, com cor de baixo pra cima
  const g = new THREE.BufferGeometry();
  const P0 = [-0.018, 0, 0, 0.018, 0, 0, 0.011, 0.17, 0, -0.011, 0.17, 0, 0.0, 0.34, 0.02];
  g.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]);
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.3, 1, 0, 0.3, 1, 0, 0.5, 1, 0, 0.5, 1, 0, 0.8, 1], 3));
  const mat = new THREE.MeshStandardMaterial({ color: '#2f3b1f', roughness: 0.85, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = G.timeUniform;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = vec3(position);
      vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      float sway = sin(uTime*1.7 + wp.x*0.35 + wp.z*0.21) * 0.6 + sin(uTime*3.1 + wp.x*1.3) * 0.25;
      transformed.x += sway * position.y * position.y * 0.6;
      transformed.z += sway * position.y * position.y * 0.25;
    `);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= 0.55 + vViewPosition.y*0.0;`);
  };
  const im = new THREE.InstancedMesh(g, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const color = new THREE.Color();
  let i = 0, tries = 0;
  const bad = (x, z) => {
    if (Math.abs(x) < 4 && z > 56) return true;                 // leito da estrada
    if (x > -19.2 && x < 19.2 && z > 7.5 && z < 53.2) return true; // praça
    for (const r of L.roofs) if (x > r.x0 - 0.4 && x < r.x1 + 0.4 && z > r.z0 - 0.4 && z < r.z1 + 0.4) return true;
    if (x > -8 && x < 8 && z > -21.5 && z < 14) return true;
    return false;
  };
  while (i < count && tries < count * 6) {
    tries++;
    // concentra perto de onde o jogador anda
    const zone = P.rand();
    let x, z;
    if (zone < 0.42) { x = (P.rand() - 0.5) * 11; z = 64 + P.rand() * 70; }
    else if (zone < 0.62) { x = 11 + P.rand() * 22; z = -26 + P.rand() * 32; }
    else { x = (P.rand() - 0.5) * 80; z = -46 + P.rand() * 108; }
    if (bad(x, z)) continue;
    e.set(0, P.rand() * 6.28, (P.rand() - 0.5) * 0.4); q.setFromEuler(e);
    const sc = 0.6 + P.rand() * 0.9;
    p.set(x, terrain(x, z), z); s.set(sc, sc * (0.7 + P.rand() * 0.8), sc);
    m.compose(p, q, s); im.setMatrixAt(i, m);
    color.setHSL(0.18 + P.rand() * 0.06, 0.35, 0.18 + P.rand() * 0.12);
    im.setColorAt(i, color);
    i++;
  }
  im.count = i;
  im.receiveShadow = true;
  im.frustumCulled = false;
  scene.add(im);
}
