// env-hq-v2 set dressing (office): drafted by Haiku (freemodel.in), reviewed/fixed by Hark.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat } from '../../engine/envHQ';
import { OFFICE_X, World } from './world';

function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function dressOfficePlus(w: World): void {
  const g = w.office;
  const O = OFFICE_X;
  let seed = 90210;
  const rnd = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // ---- Venetian blinds over top 40% of window (window centre x O+1.4, back wall z -2.95)
  const WX = O + 1.4;
  const slatMat = mat('#e8e2d4', 'painted', 0.6);
  const slatGeo = new THREE.BoxGeometry(2.3, 0.02, 0.05);
  for (let i = 0; i < 20; i++) {
    const s = add(g, slatGeo, slatMat, WX, 1.91 + i * 0.025, -2.885);
    s.rotation.x = 0.15 + (rnd() - 0.5) * 0.01;
  }
  // top rail
  add(g, new THREE.BoxGeometry(2.32, 0.04, 0.06), mat('#d9d2c2', 'painted', 0.6),
    WX, 2.42, -2.88);
  // two cords
  const cordGeo = new THREE.CylinderGeometry(0.004, 0.004, 0.5, 8);
  const cordMat = mat('#3a3a3a', 'none', 0.9);
  add(g, cordGeo, cordMat, WX - 1.05, 2.15, -2.84);
  add(g, cordGeo, cordMat, WX + 1.05, 2.15, -2.84);

  // ---- Desk items (desk top surface y = 0.815)
  const DT = 0.815;
  const folderColors = ['#c0392b', '#2e86c1', '#27ae60', '#f1c40f'];
  const folderGeo = new THREE.BoxGeometry(0.2, 0.01, 0.28);
  for (let i = 0; i < 3; i++) {
    const c = folderColors[Math.floor(rnd() * folderColors.length)];
    add(g, folderGeo, mat(c, 'painted', 0.7), O - 0.825, DT + 0.005 + i * 0.011, -1.0);
  }
  add(g, new RoundedBoxGeometry(0.2, 0.12, 0.1, 2, 0.01),
    mat('#8e6b3e', 'painted', 0.8), O - 0.825, DT + 0.06, -1.25);

  // pen cup (moved left: the desk middle stays clear for the hero props)
  add(g, new THREE.CylinderGeometry(0.04, 0.035, 0.12, 20),
    mat('#2c3e50', 'ceramic', 0.4), O - 0.92, DT + 0.06, -1.55);

  // (no chair behind the desk: the partner stands there)
  // ---- Waste bin
  add(g, new THREE.CylinderGeometry(0.15, 0.12, 0.36, 20),
    mat('#5d6d7e', 'metal', 0.6, 0.3), O + 1.2, 0.18, -1.9);

  // ---- Archive boxes stacked on floor
  const boxMat = mat('#b08d57', 'painted', 0.85);
  const archGeo = new THREE.BoxGeometry(0.4, 0.28, 0.3);
  for (let i = 0; i < 3; i++) {
    add(g, archGeo, boxMat, O - 3.0 + i * 0.01, 0.14 + i * 0.28, -2.4);
  }

  // ---- Notice board on left wall (wall plane x = O-3.5)
  const WALL_X = O - 3.5;
  add(g, new THREE.BoxGeometry(0.02, 0.6, 0.9),
    mat('#b98a5e', 'wood', 0.9), WALL_X + 0.02, 1.6, -0.5);
  const paperGeo = new THREE.BoxGeometry(0.004, 0.16, 0.12);
  const paperMat = mat('#f4f1e8', 'none', 0.95);
  for (const py of [1.45, 1.75]) {
    for (const pz of [-0.8, -0.5, -0.2]) {
      add(g, paperGeo, paperMat, WALL_X + 0.04, py, pz);
    }
  }
}
