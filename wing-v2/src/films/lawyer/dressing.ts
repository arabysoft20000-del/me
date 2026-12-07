import * as THREE from 'three';
import { kit, mat } from '../../engine/envHQ';
import { CAFE_X, OFFICE_X, STREET_X, World } from './world';

// env-hq-v1 set dressing for the lawyer sets: density without blocking characters, hero props or the caption band.
// Every prop stands on the floor / a shelf or hangs >= 5 mm proud of a wall (no flush, co-planar pieces).
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export function dressLawyer(w: World) {
  // ---------------- HOME
  const h = w.home;
  kit.curtain(h, 1.0, -2.88, 0.3, 2.6, '#c9b48a');
  kit.curtain(h, 3.05, -2.88, 0.4, 2.6, '#c9b48a');
  kit.shelf(h, 3.32, -1.0, 1.0, 1.8, 0.34, -Math.PI / 2, '#6a4428');
  kit.plant(h, 3.32, -0.75, 0.35, '#e8e2d4', 1.83);
  kit.cushion(h, -1.5, 0.62, -2.5, '#d9a441', 0.15);
  kit.cushion(h, 0.1, 0.62, -2.5, '#3f7f86', -0.2);
  kit.frame(h, V(-3.5, 1.6, -1.6), V(1, 0, 0), 0.5, 0.65, kit.art(['#f3e7d0', '#d8643a', '#2f6a7a', '#e2b23a'], 'sun'));
  kit.frame(h, V(-3.5, 1.75, -0.9), V(1, 0, 0), 0.32, 0.4, kit.art(['#e9eef0', '#3f6fa8', '#c8572e'], 'lines'));
  kit.plant(h, -3.05, -1.25, 0.9, '#c8572e');
  // ---------------- STREET
  const s = w.street, X = STREET_X;
  for (let i = 1; i < 7; i++) {
    const z = 14 - i * 5.2;
    if (!(z > 4 && z < 11)) kit.planter(s, X + 3.75, z + 0.4);
    kit.planter(s, X - 3.75, z - 3.6);
    kit.flowerBox(s, X + 4.15, 0.82, z - 1.2, -1);
    kit.flowerBox(s, X - 4.15, 0.82, z - 2.4 + 1.2, 1);
  }
  kit.bench(s, X - 3.85, -10.5, Math.PI / 2);
  kit.bench(s, X + 3.85, -18.5, -Math.PI / 2);
  const pole = mat('#2b2e33', 'metal', 0.5, 0.6), lantern = mat('#3a3d42', 'metal', 0.45, 0.5), glass = mat('#e8e0c8', 'ceramic', 0.3);
  for (const [lx, lz] of [[X - 3.15, -4], [X + 3.15, -13], [X - 3.15, -22]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 10), pole);
    p.position.set(lx, 1.8, lz);
    p.castShadow = true;
    s.add(p);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.26), lantern);
    l.position.set(lx, 3.75, lz);
    s.add(l);
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), glass);
    g.position.set(lx, 3.74, lz);
    g.scale.set(1.05, 1, 1.05);
    s.add(g);
  }
  // ---------------- CAFE
  const c = w.cafe, C = CAFE_X;
  kit.chair(c, C - 2.0, -1.6, -Math.PI / 2);
  kit.chair(c, C - 3.2, -1.6, Math.PI / 2);
  kit.chair(c, C + 2.2, 1.2, Math.PI / 2);
  kit.chair(c, C + 3.4, 1.2, -Math.PI / 2);
  const sh = mat('#6a3f24', 'wood', 0.6);
  for (const y of [1.5, 1.95]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 1.5), sh);
    b.position.set(C + 4.2 - 0.14, y, 0.6);
    b.castShadow = b.receiveShadow = true;
    c.add(b);
    for (let i = 0; i < 6; i++) {
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16 + (i % 2) * 0.05, 16), mat(['#c88a3a', '#e8e2d4', '#7a4a2a'][i % 3], 'ceramic', 0.3));
      j.position.set(C + 4.2 - 0.14, y + 0.02 + 0.08 + (i % 2) * 0.025 + 0.003, 0.0 + i * 0.24);
      j.castShadow = true;
      c.add(j);
    }
  }
  kit.frame(c, V(C - 2.8, 1.75, -2.95), V(0, 0, 1), 0.6, 0.8, kit.art(['#f1e4c8', '#2a7f8f', '#c8572e', '#e2b23a']));
  kit.frame(c, V(C + 4.2, 1.7, -1.1), V(-1, 0, 0), 0.5, 0.4, kit.art(['#2a2420', '#e2b23a', '#f1e4c8'], 'sun'));
  kit.plant(c, C + 1.55, -2.35, 0.35, '#2a7f8f', 1.065);
  kit.plant(c, C + 3.85, 2.6, 1.2, '#b8643a');
  kit.plant(c, C - 3.85, 2.4, 1.0, '#e8e2d4');
  // ---------------- OFFICE
  const o = w.office, O = OFFICE_X;
  kit.shelf(o, O - 2.2, -2.77, 1.4, 2.0, 0.34, 0, '#3a2418');
  kit.frame(o, V(O - 0.78, 1.9, -2.95), V(0, 0, 1), 0.34, 0.27, '#efe6cf', '#b08a3a');
  kit.frame(o, V(O - 0.32, 1.9, -2.95), V(0, 0, 1), 0.34, 0.27, '#efe6cf', '#b08a3a');
  kit.curtain(o, O + 0.15, -2.88, 0.3, 2.7, '#7a2a2a');
  kit.curtain(o, O + 2.65, -2.88, 0.3, 2.7, '#7a2a2a');
  kit.plant(o, O + 3.0, -2.5, 1.3, '#2a2420');
  kit.plant(o, O - 3.1, -0.4, 1.0, '#b8643a');
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.3, 0.5), mat('#5a6270', 'metal', 0.5, 0.5));
  cab.position.set(O + 3.18, 0.65, -1.3);
  cab.castShadow = cab.receiveShadow = true;
  o.add(cab);
  const rug = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.012, 2.0), mat('#6a2a2a', 'fabric', 0.95));
  rug.position.set(O, 0.008, -1.0);
  rug.receiveShadow = true;
  o.add(rug);
}
