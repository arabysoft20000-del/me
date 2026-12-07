// env-hq-v2 set dressing (home): drafted by Haiku (freemodel.in), reviewed/fixed by Hark.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { kit, mat } from '../../engine/envHQ';
import { World } from './world';

// Deterministic seeded LCG (never Math.random)
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  x: number,
  y: number,
  z: number,
  ry = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function vase(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  r: number,
  col: string,
): void {
  const pts = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(r * 0.7, 0),
    new THREE.Vector2(r, h * 0.35),
    new THREE.Vector2(r * 0.55, h * 0.75),
    new THREE.Vector2(r * 0.7, h),
    new THREE.Vector2(0.0001, h),
  ];
  add(parent, new THREE.LatheGeometry(pts, 18), mat(col, 'ceramic', 0.35), x, y, z);
}

export function dressHomePlus(w: World): void {
  const home = w.home;
  const rnd = rng(7331);

  // ---- Side table + non-emissive table lamp at (-2.6, -2.4) ----
  const sx = -2.6;
  const sz = -2.4;
  add(home, new THREE.CylinderGeometry(0.22, 0.22, 0.03, 20), mat('#7a5230', 'wood', 0.6), sx, 0.535, sz);
  add(home, new THREE.CylinderGeometry(0.03, 0.03, 0.52, 12), mat('#4a3420', 'wood', 0.6), sx, 0.26, sz);
  add(home, new THREE.CylinderGeometry(0.06, 0.08, 0.04, 16), mat('#b8b0a0', 'metal', 0.4, 0.6), sx, 0.57, sz);
  add(home, new THREE.CylinderGeometry(0.012, 0.012, 0.3, 10), mat('#b8b0a0', 'metal', 0.4, 0.6), sx, 0.74, sz);
  add(home, new THREE.CylinderGeometry(0.12, 0.18, 0.24, 20, 1, true), mat('#e9dcc0', 'fabric', 0.95), sx, 0.98, sz);

  // ---- Coffee table props (table top y 0.44, centre (-0.55,-0.55)) ----
  // Magazine stack near left edge
  const magCols = ['#c44e3a', '#2f6f8f'];
  for (let i = 0; i < 2; i++) {
    add(
      home,
      new RoundedBoxGeometry(0.2, 0.012, 0.27, 2, 0.003),
      mat(magCols[i], 'fabric', 0.9),
      -0.82,
      0.44 + 0.006 + i * 0.018,
      -0.72,
      0.1 * i,
    );
  }

  // Fruit bowl with small fruit
  const bowlX = -0.85;
  const bowlZ = -0.42;
  add(home, new THREE.CylinderGeometry(0.1, 0.06, 0.05, 18), mat('#e4e0d6', 'ceramic', 0.4), bowlX, 0.441 + 0.025, bowlZ);
  const fruitCols = ['#d9482b', '#e8b72e', '#7aa33a', '#d9482b'];
  for (let i = 0; i < 4; i++) {
    const fx = bowlX + (rnd() - 0.5) * 0.09;
    const fz = bowlZ + (rnd() - 0.5) * 0.09;
    add(home, new THREE.SphereGeometry(0.028, 14, 10), mat(fruitCols[i], 'leaf', 0.6), fx, 0.505, fz);
  }

  // ---- Right-wall shelf: the boards below are full of books (kit.shelf), so the props go on its empty top board
  // (world: front x 3.15, back 3.49, z -1.5..-0.5, top board surface y 1.7825; a plant already stands at z -0.75)
  const shX = 3.3;
  const top = 1.7825;
  vase(home, shX, top, -1.36, 0.2, 0.06, '#d8cdb4');
  vase(home, shX, top, -1.2, 0.13, 0.045, '#7d9c86');
  add(home, new RoundedBoxGeometry(0.1, 0.08, 0.1, 2, 0.006), mat('#9c7048', 'wood', 0.7), shX, top + 0.04, -0.965);
  // standing framed photo facing the room (-x), leaning a little
  const ph = new THREE.Group();
  ph.position.set(3.25, top + 0.07, -1.08);
  ph.rotation.z = -0.12;
  home.add(ph);
  add(ph, new THREE.BoxGeometry(0.012, 0.14, 0.11), mat('#5a3d24', 'wood', 0.6), 0, 0, 0);
  add(ph, new THREE.BoxGeometry(0.004, 0.11, 0.08), mat('#8fa6b0', 'painted', 0.7), -0.008, 0, 0);

  // ---- Left-wall floating shelf at z -2.45, y 1.5 (moved off the framed art at z -1.6) ----
  const boardX = -3.5 + 0.15; // board 0.3 deep against the wall's inner face (x -3.5)
  const boardY = 1.5;
  add(home, new RoundedBoxGeometry(0.3, 0.03, 0.5, 2, 0.006), mat('#8a5a33', 'wood', 0.6), boardX, boardY, -2.45);
  const bTop = boardY + 0.015;
  // three small items
  add(home, new RoundedBoxGeometry(0.1, 0.09, 0.1, 2, 0.005), mat('#b8a07c', 'fabric', 0.9), boardX, bTop + 0.045, -2.6);
  vase(home, boardX, bTop, -2.45, 0.14, 0.04, '#6f8a9c');
  add(home, new THREE.CylinderGeometry(0.035, 0.03, 0.05, 14), mat('#d9d2c2', 'ceramic', 0.4), boardX, bTop + 0.025, -2.3);

  // ---- Basket with throw blanket at (2.45, -2.55), clear of the pot plant at (3.1, -2.5) ----
  add(home, new THREE.CylinderGeometry(0.2, 0.18, 0.3, 20), mat('#a88250', 'wood', 0.85), 2.45, 0.15, -2.55);
  add(home, new RoundedBoxGeometry(0.46, 0.03, 0.36, 2, 0.012), mat('#9aa8b5', 'fabric', 0.95), 2.45, 0.315, -2.55, 0.3);

  // ---- Tall floor plant at (-3.2, 3.6) ----
  kit.plant(home, -3.2, 3.6, 1.6, '#c9b79c', 0);
}
