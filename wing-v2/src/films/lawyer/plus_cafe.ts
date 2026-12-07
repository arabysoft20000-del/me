// env-hq-v2 set dressing (cafe): drafted by Haiku (freemodel.in), reviewed/fixed by Hark.
import * as THREE from 'three';
import { kit, mat } from '../../engine/envHQ';
import { CAFE_X, World } from './world';

function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function dressCafePlus(w: World): void {
  const C = CAFE_X;
  const p = w.cafe;

  const ceramic = mat('#f4efe6', 'ceramic', 0.4);
  const metal = mat('#8a8d90', 'metal', 0.35, 0.8);
  const dark = mat('#1d1f1c', 'painted', 0.7);
  const chalk = mat('#e8e2d0', 'painted', 0.6);
  const cake = mat('#c98a4b', 'plaster', 0.9);
  const glass = mat('#d9dcd6', 'ceramic', 0.2);
  const napkin = mat('#b9c4cc', 'fabric', 0.95);

  // Cup with saucer, sitting on a surface whose top is at y = top
  function cup(x: number, z: number, top: number): void {
    add(p, new THREE.CylinderGeometry(0.07, 0.07, 0.012, 20), ceramic, x, top + 0.009, z); // §22.5: real thickness, centre 9 mm up
    add(p, new THREE.CylinderGeometry(0.03, 0.04, 0.07, 20), ceramic, x, top + 0.043, z);
    const h = add(p, new THREE.TorusGeometry(0.018, 0.0035, 8, 12, Math.PI), ceramic,
      x + 0.04, top + 0.043, z);
    h.rotation.z = -Math.PI / 2;
  }

  // Small sugar pot
  function sugar(x: number, z: number, top: number): void {
    add(p, new THREE.CylinderGeometry(0.035, 0.03, 0.05, 18), ceramic, x, top + 0.025, z);
    add(p, new THREE.SphereGeometry(0.02, 10, 6), ceramic, x, top + 0.058, z);
  }

  // Side tables (top surface y 0.825)
  const sideTables: [number, number][] = [[C - 2.6, -1.6], [C + 2.8, 1.2]];
  for (const [tx, tz] of sideTables) {
    cup(tx - 0.1, tz + 0.05, 0.825); // table top surface is 0.8 + 0.025
    sugar(tx + 0.13, tz - 0.1, 0.825);
  }

  // Counter (top y 1.06): six cup+saucer stacks
  const counterTop = 1.06;
  const stacks: [number, number][] = [
    [C + 1.38, -2.1], [C + 1.58, -2.1], // clear of the counter plant pot (was intersecting it)
    [C + 2.25, -2.5], [C + 2.25, -2.22],
    [C + 3.35, -2.5], [C + 3.35, -2.22],
  ];
  for (const [sx, sz] of stacks) cup(sx, sz, counterTop);

  // Cake stand with low-poly dome cake
  const sx = C + 1.8;
  const sz = -2.4;
  add(p, new THREE.CylinderGeometry(0.1, 0.11, 0.02, 20), metal, sx, counterTop + 0.01, sz);
  add(p, new THREE.CylinderGeometry(0.02, 0.02, 0.1, 12), metal, sx, counterTop + 0.07, sz);
  add(p, new THREE.CylinderGeometry(0.18, 0.18, 0.012, 22), ceramic, sx, counterTop + 0.126, sz);
  add(p, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18), cake, sx, counterTop + 0.157, sz);
  add(p, new THREE.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), cake,
    sx, counterTop + 0.182, sz);

  // Tip jar
  add(p, new THREE.CylinderGeometry(0.05, 0.05, 0.12, 18), glass, C + 3.6, counterTop + 0.06, -2.4);
  add(p, new THREE.CylinderGeometry(0.052, 0.052, 0.02, 18), metal, C + 3.6, counterTop + 0.13, -2.4);

  // Napkin holder
  add(p, new THREE.BoxGeometry(0.1, 0.12, 0.06), metal, C + 3.7, counterTop + 0.06, -2.62);
  add(p, new THREE.BoxGeometry(0.07, 0.07, 0.04), napkin, C + 3.7, counterTop + 0.1, -2.62);

  // Standing chalk A-frame menu board at (C-3.4, 1.8), facing +x/+z
  const easel = new THREE.Group();
  easel.position.set(C - 3.4, 0, 1.8);
  easel.rotation.y = Math.PI / 4;
  p.add(easel);

  const boardPivot = new THREE.Group();
  boardPivot.position.set(0, 0.6, 0);
  boardPivot.rotation.x = -0.2;
  easel.add(boardPivot);
  add(boardPivot, new THREE.BoxGeometry(0.6, 0.9, 0.02), dark, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const lw = i % 2 === 0 ? 0.42 : 0.3;
    add(boardPivot, new THREE.BoxGeometry(lw, 0.018, 0.006), chalk,
      -0.07 + (i % 2) * 0.04, 0.27 - i * 0.14, 0.013);
  }
  for (const lz of [-0.14, 0.14]) {
    const leg = add(easel, new THREE.BoxGeometry(0.02, 0.95, 0.02), metal, 0, 0.42, lz);
    leg.rotation.x = lz > 0 ? 0.3 : -0.3;
  }

  // Wall menu board on brick back wall at x C+2.6, y 2.3, 10 mm proud
  const wallX = C + 2.6;
  add(p, new THREE.BoxGeometry(0.7, 0.5, 0.02), dark, wallX, 2.3, -2.93);
  for (let i = 0; i < 5; i++) {
    add(p, new THREE.BoxGeometry(0.5 - (i % 2) * 0.1, 0.02, 0.006), chalk,
      wallX - 0.05 + (i % 2) * 0.03, 2.3 + (2 - i) * 0.08, -2.917);
  }

  // Two extra chairs
  kit.chair(p, C - 3.6, 3.2, 0);
  kit.chair(p, C + 3.6, 3.4, Math.PI);

  // Coat stand (moved off the palm at C-3.7,-2.5: right wall, beside the counter end)
  const cx = C + 3.85;
  const cz = -1.7;
  add(p, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 20), metal, cx, 0.02, cz);
  add(p, new THREE.CylinderGeometry(0.02, 0.02, 1.9, 12), metal, cx, 0.95, cz);
  add(p, new THREE.SphereGeometry(0.03, 10, 6), metal, cx, 1.9, cz);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const hook = add(p, new THREE.BoxGeometry(0.2, 0.015, 0.015), metal,
      cx + Math.cos(a) * 0.1, 1.7, cz + Math.sin(a) * 0.1);
    hook.rotation.y = -a;
  }
}
