import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { World, FRUIT, BREAD, EGGS, CHECKOUT } from './world';
import { dressShelves } from './dressShelves';
import { mat, kit } from '../../engine/envHQ';

type V2 = { x: number; z: number };

const rnd = (i: number) => Math.abs(Math.sin(i * 12.9898 + 0.7) * 43758.5453) % 1;

function put(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}

/** merged grid of spheres (6 columns) centred on (cx, cy, cz); single mesh, no instancing */
function sprinkle(p: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, n: number, cx: number, cy: number, cz: number, sx: number, sz: number) {
  const rows = Math.ceil(n / 6);
  const parts: THREE.BufferGeometry[] = [];
  const t = new THREE.Matrix4();
  for (let k = 0; k < n; k++) {
    const c = k % 6, rr = Math.floor(k / 6);
    const x = cx - sx / 2 + ((c + 0.5) * sx) / 6 + (rnd(k) - 0.5) * 0.01;
    const z = cz - sz / 2 + ((rr + 0.5) * sz) / rows;
    t.makeTranslation(x, cy, z);
    parts.push(geo.clone().toNonIndexed().applyMatrix4(t));
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) return;
  const mesh = new THREE.Mesh(merged, m);
  mesh.castShadow = mesh.receiveShadow = true;
  p.add(mesh);
}

function fruitStand(p: THREE.Object3D, c: V2) {
  const tops = [0.55, 0.8, 1.05];
  const zs = [-0.3, 0, 0.3];
  const crate = mat('#b08a5a', 'wood', 0.7);
  const cols = ['#ff8a1c', '#d8262a', '#ff8a1c'];
  const sph = new THREE.SphereGeometry(0.045, 12, 8);
  tops.forEach((top, i) => {
    const x = c.x, z = c.z + zs[i];
    put(p, new RoundedBoxGeometry(1.4, top, 0.28, 2, 0.01), crate, x, top / 2, z);
    sprinkle(p, sph, mat(cols[i], 'painted', 0.5), 12, x, top + 0.053, z, i === 0 ? 1.0 : 1.2, 0.2);
  });
  // banana bunch on the bottom tier, right end
  const bm = mat('#f2c84a', 'painted', 0.5);
  for (let b = 0; b < 3; b++) {
    put(p, new THREE.CylinderGeometry(0.018, 0.018, 0.2, 8), bm, c.x + 0.6, 0.55 + 0.008 + 0.018, c.z - 0.3 + (b - 1) * 0.04, 0, b * 0.3, Math.PI / 2);
  }
}

function breadRack(p: THREE.Object3D, c: V2) {
  const wood = mat('#8a5a34', 'wood', 0.7);
  const tops = [0.45, 0.9, 1.35];
  for (const dx of [-0.6, 0.6]) put(p, new THREE.BoxGeometry(0.03, 1.36, 0.45), wood, c.x + dx, 0.68, c.z);
  tops.forEach((top, s) => {
    put(p, new THREE.BoxGeometry(1.2, 0.03, 0.45), wood, c.x, top - 0.015, c.z);
    if (s < 2) {
      const loaf = mat('#d89a4a', 'painted', 0.8);
      for (const dx of [-0.35, 0, 0.35]) put(p, new RoundedBoxGeometry(0.3, 0.11, 0.15, 2, 0.03), loaf, c.x + dx, top + 0.063, c.z);
    } else {
      const flat = mat('#e0b070', 'painted', 0.85);
      for (const dx of [-0.4, -0.13, 0.13, 0.4]) put(p, new THREE.CylinderGeometry(0.1, 0.1, 0.03, 24), flat, c.x + dx, top + 0.023, c.z);
    }
  });
}

function eggTable(p: THREE.Object3D, c: V2) {
  const top = 0.8;
  const wood = mat('#c9a06a', 'wood', 0.7);
  put(p, new THREE.BoxGeometry(1.2, 0.04, 0.7), wood, c.x, top - 0.02, c.z);
  for (const [dx, dz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) {
    put(p, new THREE.CylinderGeometry(0.025, 0.025, 0.76, 10), mat('#2a2a2a', 'ceramic', 0.5, 0.6), c.x + dx, 0.38, c.z + dz);
  }
  const trayM = mat('#b8643a', 'painted', 0.8);
  const eggG = new THREE.SphereGeometry(0.03, 10, 8);
  const eggM = mat('#f3ead8', 'ceramic', 0.4);
  const trayY = top + 0.008 + 0.025;
  for (const dx of [-0.35, 0, 0.35]) {
    const tx = c.x + dx;
    put(p, new RoundedBoxGeometry(0.34, 0.05, 0.6, 2, 0.01), trayM, tx, trayY, c.z);
    for (let k = 0; k < 6; k++) {
      const ex = tx + (k % 2 ? 0.07 : -0.07);
      const ez = c.z - 0.2 + Math.floor(k / 2) * 0.2;
      const e = put(p, eggG, eggM, ex, trayY + 0.025 + 0.039, ez);
      e.scale.y = 1.3;
    }
  }
}

function checkout(p: THREE.Object3D, c: V2) {
  const y = 0.9 + 0.008;
  const packs = [mat('#2f6aa8', 'painted', 0.5), mat('#d8262a', 'painted', 0.5), mat('#f2c84a', 'painted', 0.5)];
  packs.forEach((m, i) => put(p, new RoundedBoxGeometry(0.12, 0.04, 0.08, 2, 0.01), m, c.x - 0.3 + i * 0.14, y + 0.02, c.z));
  put(p, new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12), mat('#3f8a3c', 'ceramic', 0.3), c.x - 0.1, y + 0.08, c.z + 0.2);
  // gum rack
  put(p, new THREE.BoxGeometry(0.3, 0.02, 0.14), mat('#d8d8d0', 'ceramic', 0.4, 0.5), c.x + 0.6, y + 0.01, c.z);
  for (let i = 0; i < 3; i++) {
    put(p, new THREE.BoxGeometry(0.05, 0.07, 0.1), packs[i], c.x + 0.52 + i * 0.08, y + 0.02 + 0.035 + 0.008, c.z);
  }
}

/**
 * Wire shopping cart. No plates; every wire either passes fully through a
 * crossing wire (>= 1 cm penetration) or is kept clear of everything else.
 * Corner posts run through the rails and the wheel hubs; rails extend 1 cm
 * past the corner posts so each joint is a clear pass-through.
 */
function cart(p: THREE.Object3D, x: number, z: number, yaw: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  p.add(g);
  const wire = mat('#9aa0a8', 'ceramic', 0.4, 0.7);
  const wheelM = mat('#2a2a2a', 'ceramic', 0.6, 0.4);

  // rail along x at depth zz, height y
  const xBar = (len: number, y: number, zz: number) =>
    put(g, new THREE.CylinderGeometry(0.006, 0.006, len, 6), wire, 0, y, zz, 0, 0, Math.PI / 2);
  // rail along z at lateral xx, height y
  const zBar = (len: number, y: number, xx: number) =>
    put(g, new THREE.CylinderGeometry(0.006, 0.006, len, 6), wire, xx, y, 0, Math.PI / 2, 0, 0);
  // vertical post from y0 to y1
  const post = (y0: number, y1: number, xx: number, zz: number) =>
    put(g, new THREE.CylinderGeometry(0.006, 0.006, y1 - y0, 6), wire, xx, (y0 + y1) / 2, zz);

  // corner posts: back posts run up to the handle, front posts stop just above top rim
  for (const xx of [-0.3, 0.3]) {
    post(0.04, 0.99, xx, -0.2);
    post(0.04, 0.96, xx, 0.2);
  }

  // rim and mid rails; each one extends 1 cm past the corner posts it meets
  for (const y of [0.56, 0.74, 0.92]) {
    for (const zz of [-0.2, 0.2]) xBar(0.62, y, zz);
    for (const xx of [-0.3, 0.3]) zBar(0.42, y, xx);
  }

  // handle, crossing the back posts (posts extend 1 cm past its axis)
  xBar(0.62, 0.98, -0.2);

  // wheels hung on the post bottoms; post ends sit inside the hub
  for (const xx of [-0.3, 0.3]) for (const zz of [-0.2, 0.2]) {
    put(g, new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), wheelM, xx, 0.04, zz, 0, 0, Math.PI / 2);
  }
}

function redBaskets(p: THREE.Object3D, x: number, z: number) {
  const m = new THREE.MeshStandardMaterial({ color: '#d8262a', roughness: 0.6, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    put(p, new THREE.CylinderGeometry(0.22, 0.17, 0.12, 20, 1, true), m, x, 0.068 + i * 0.13, z);
  }
}

function wetFloorSign(p: THREE.Object3D, x: number, z: number) {
  const y = mat('#f2c40f', 'painted', 0.6);
  put(p, new THREE.BoxGeometry(0.04, 0.7, 0.5), y, x - 0.12, 0.35, z, 0, 0, 0.3);
  put(p, new THREE.BoxGeometry(0.04, 0.7, 0.5), y, x + 0.12, 0.35, z, 0, 0, -0.3);
}

function bin(p: THREE.Object3D, x: number, z: number) {
  const m = mat('#2f6aa8', 'ceramic', 0.5, 0.2);
  put(p, new THREE.CylinderGeometry(0.25, 0.22, 0.8, 20), m, x, 0.4, z);
  put(p, new RoundedBoxGeometry(0.52, 0.04, 0.52, 2, 0.01), mat('#1f4f80', 'ceramic', 0.5, 0.2), x, 0.828, z);
}

export function dressStore(w: World): void {
  dressShelves(w.store);
  fruitStand(w.store, FRUIT as V2);
  breadRack(w.store, BREAD as V2);
  eggTable(w.store, EGGS as V2);
  checkout(w.store, CHECKOUT as V2);

  cart(w.store, 6.6, 8.6, 0.2);
  cart(w.store, -5.35, -1.6, 0.12); // left aisle, beside the shelf run: depth for the hook / loop camera
  redBaskets(w.store, 3.4, 9.3);
  wetFloorSign(w.store, 7.3, 3.0); // out of the bread-corner camera's path
  bin(w.store, 7.4, 9.4);

  kit.plant(w.store, -3.4, 9.2, 1.2);
  kit.plant(w.store, 3.4, 9.2, 1.0);

  const posterCols = ['#f2c40f', '#1f6fd0', '#d8262a', '#ffffff'];
  kit.frame(w.store, new THREE.Vector3(7.88, 1.8, 2), new THREE.Vector3(-1, 0, 0), 1.0, 1.4, kit.art(posterCols, 'sun'));
  kit.frame(w.store, new THREE.Vector3(-7.88, 1.8, -2), new THREE.Vector3(1, 0, 0), 1.0, 1.4, kit.art(posterCols, 'sun'));
}

export function dressDock(w: World): void {
  kit.plant(w.dock, -5, -2.5, 1.0);
  kit.plant(w.dock, -5, -6, 1.0);
  const crateM = mat('#2f6aa8', 'painted', 0.7);
  for (let i = 0; i < 3; i++) {
    put(w.dock, new RoundedBoxGeometry(0.6, 0.4, 0.4, 2, 0.02), crateM, -3, 0.2 + i * 0.408, -1);
  }
}
