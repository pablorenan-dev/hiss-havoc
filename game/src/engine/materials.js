// Biblioteca de materiais PBR. As texturas vêm de tools/remake/texgen.py (procedurais, sem asset de terceiros).
// A escala (metros por repetição) é aplicada nas UVs da geometria pelo Builder, então todas repetem 1:1.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const cache = new Map();

function tex(name, srgb, aniso) {
  const key = name + (srgb ? ':s' : ':l');
  if (cache.has(key)) return cache.get(key);
  const t = loader.load('assets/tex/' + name);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  cache.set(key, t);
  return t;
}

export function makeMaterials(renderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const M = {};
  const pbr = (key, file, opts = {}) => {
    const m = new THREE.MeshStandardMaterial({
      map: tex(file + '_albedo.jpg', true, aniso),
      normalMap: tex(file + '_normal.jpg', false, aniso),
      roughnessMap: tex(file + '_orm.jpg', false, aniso),
      aoMap: tex(file + '_orm.jpg', false, aniso),
      aoMapIntensity: 0.8,
      roughness: 1,
      metalness: opts.metalness ?? 0,
      color: opts.color ? new THREE.Color(opts.color) : new THREE.Color(1, 1, 1),
      normalScale: new THREE.Vector2(opts.normal ?? 1, opts.normal ?? 1),
      envMapIntensity: opts.env ?? 1,
    });
    if (opts.metalness) m.metalnessMap = m.roughnessMap;
    m.userData.scale = opts.scale ?? 2;
    m.name = key;
    M[key] = m;
    return m;
  };
  pbr('plaster', 'plaster', { scale: 2.6 });
  pbr('plasterDirty', 'plaster', { scale: 2.6, color: '#9a9488' });
  pbr('timber', 'timber', { scale: 1.6 });
  pbr('wood', 'timber', { scale: 1.2, color: '#c09070' });
  pbr('planks', 'planks', { scale: 3.2 });
  pbr('roof', 'rooftile', { scale: 2.4, normal: 1.4 });
  pbr('cobble', 'cobble', { scale: 4.0, normal: 1.2 });
  pbr('mud', 'mud', { scale: 5.0 });
  pbr('ground', 'ground', { scale: 6.0 });
  pbr('stone', 'stoneblock', { scale: 3.2 });
  pbr('graveStone', 'stoneblock', { scale: 1.6, color: '#b8b2a4' });
  pbr('brick', 'brick', { scale: 3.0 });
  pbr('wallpaper', 'wallpaper', { scale: 2.2 });
  pbr('iron', 'iron', { scale: 1.0, metalness: 1 });
  pbr('bark', 'bark', { scale: 1.6, normal: 1.5 });
  pbr('log', 'timber', { scale: 0.9, normal: 2.0, color: '#7a6450' });
  pbr('wetstone', 'wetstone', { scale: 2.4, normal: 1.3 });
  pbr('cloth', 'cloth', { scale: 0.8 });
  pbr('skin', 'scales', { scale: 1, normal: 1.6 });

  M.needles = new THREE.MeshStandardMaterial({ color: '#16200f', roughness: 0.9, side: THREE.DoubleSide });
  M.needles.userData.scale = 1;
  M.glass = new THREE.MeshStandardMaterial({ color: '#0b0f12', roughness: 0.05, metalness: 0.2, envMapIntensity: 2.2 });
  M.glass.userData.scale = 1;
  M.glassLit = new THREE.MeshStandardMaterial({ color: '#1a120a', emissive: '#ff8a3a', emissiveIntensity: 0.6, roughness: 0.2 });
  M.glassLit.userData.scale = 1;
  M.black = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 1 });
  M.black.userData.scale = 1;
  M.wax = new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 0.6 });
  M.wax.userData.scale = 1;
  M.flame = new THREE.MeshBasicMaterial({ color: '#ffb35a', toneMapped: false });
  M.flame.userData.scale = 1;
  M.brass = new THREE.MeshStandardMaterial({ color: '#8a6a32', roughness: 0.35, metalness: 1 });
  M.brass.userData.scale = 1;
  M.blood = new THREE.MeshStandardMaterial({ color: '#2a0303', roughness: 0.15, metalness: 0 });
  M.blood.userData.scale = 1;
  M.water = new THREE.MeshStandardMaterial({ color: '#050807', roughness: 0.02, metalness: 0.1, envMapIntensity: 2.5, transparent: true, opacity: 0.92 });
  M.water.userData.scale = 1;
  M.paint = new THREE.MeshStandardMaterial({ color: '#4a1a14', roughness: 0.5, metalness: 0.3 });
  M.paint.userData.scale = 1;
  M.chrome = new THREE.MeshStandardMaterial({ color: '#999', roughness: 0.2, metalness: 1 });
  M.chrome.userData.scale = 1;
  M.tire = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.85 });
  M.tire.userData.scale = 1;
  M.headlight = new THREE.MeshBasicMaterial({ color: '#fff4d8', toneMapped: false });
  M.headlight.userData.scale = 1;
  M.leaf = new THREE.MeshStandardMaterial({
    map: tex('leaf_albedo.png', true, aniso), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
  });
  M.leaf.userData.scale = 1;
  M.bone = new THREE.MeshStandardMaterial({ color: '#cbbf9e', roughness: 0.55 });
  M.bone.userData.scale = 1;
  M.flesh = new THREE.MeshStandardMaterial({ color: '#4a0f12', roughness: 0.35 });
  M.flesh.userData.scale = 1;
  M.eye = new THREE.MeshBasicMaterial({ color: '#ffb000', toneMapped: false });
  M.eye.userData.scale = 1;
  M.paper = new THREE.MeshStandardMaterial({ color: '#c9bc98', roughness: 0.9 });
  M.paper.userData.scale = 1;
  return M;
}

export function paperTexture() { return 'assets/tex/paper.jpg'; }
