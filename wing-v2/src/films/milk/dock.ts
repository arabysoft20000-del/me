import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat } from '../../engine/envHQ';
import { paint } from '../../engine/paint';

// Dock set (dock-local coords; group placed at world x = 60).
// Outdoor apron, back wall of the store with a roll-up door, storeroom interior, delivery truck, trolley, cones, pallet, sign.

export const DOCK_LOCAL = {
  door: new THREE.Vector3(0, 0, 0),
  truckRear: new THREE.Vector3(0, 0, -3.5),
  trolley: new THREE.Vector3(0.6, 0, -1.6),
};

const GAP = 0.008;

function signTex(w: number, h: number, text: string, bg: string, fg: string) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  c.direction = 'rtl';
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  c.fillStyle = fg;
  c.font = `900 ${Math.round(h * 0.6)}px Cairo`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function add(p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}

function rbox(p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0.03) {
  return add(p, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 3, h / 3, d / 3)), m, x, y, z);
}

function wheel(p: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.z = Math.PI / 2;
  p.add(g);
  add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.24, 20), mat('#1e1e1e', 'ceramic', 0.9), 0, 0, 0);
  add(g, new THREE.CylinderGeometry(0.16, 0.16, 0.26, 14), mat('#b8b8b8', 'ceramic', 0.4, 0.7), 0, 0, 0);
}

function crate(p: THREE.Object3D, x: number, y: number, z: number, col = '#3a7fd0') {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  p.add(g);
  const m = mat(col, 'ceramic', 0.6); // clean flat plastic crate
  const inner = mat('#e9f4ff', 'ceramic', 0.5);
  rbox(g, 0.6, 0.3, 0.4, m, 0, 0.15, 0, 0.02);
  add(g, new THREE.BoxGeometry(0.5, 0.02, 0.32), inner, 0, 0.29, 0);
  // milk cartons inside
  for (let i = 0; i < 4; i++) {
    const cx = -0.15 + (i % 2) * 0.3;
    const cz = -0.1 + Math.floor(i / 2) * 0.2;
    rbox(g, 0.13, 0.2, 0.09, mat('#ffffff', 'painted', 0.5), cx, 0.4, cz, 0.012);
  }
  return g;
}

export function buildDock(dock: THREE.Group): void {
  // outdoor concrete apron
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), paint('slabs', { base: '#c9c4b8' }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(0, 0, -5);
  apron.receiveShadow = true;
  dock.add(apron);

  // store back wall (brick), 20 m wide, 6 m high, along z = 0, body spans z -0.2..0.2 (outside face toward -z)
  const brick = paint('brick', { base: '#a8553a' });
  const wallMat = new THREE.MeshStandardMaterial({ map: (brick as THREE.MeshStandardMaterial).map ?? null, color: '#b06a4a', roughness: 0.9 });
  const WALL_Z = 0;
  // left piece, right piece, above door, below door (opening 3 x 3 at x -1.5..1.5, y 0..3)
  add(dock, new THREE.BoxGeometry(8.5, 6, 0.4), wallMat, -5.75, 3, WALL_Z);
  add(dock, new THREE.BoxGeometry(8.5, 6, 0.4), wallMat, 5.75, 3, WALL_Z);
  add(dock, new THREE.BoxGeometry(3, 3, 0.4), wallMat, 0, 4.5, WALL_Z);
  // coloured band
  add(dock, new THREE.BoxGeometry(20, 0.35, 0.44), mat('#2a7f8f', 'painted', 0.6), 0, 5.2, WALL_Z);

  // roll-up door: shutter slats slightly proud of the storeroom back, drum on top
  const shutter = mat('#d8d4c8', 'ceramic', 0.5, 0.4);
  for (const y of [2.6, 2.81]) add(dock, new THREE.BoxGeometry(2.96, 0.2, 0.02), shutter, 0, y, -0.22);
  add(dock, new THREE.CylinderGeometry(0.22, 0.22, 3.1, 16), mat('#8a8a8a', 'ceramic', 0.4, 0.6), 0, 3.25, -0.2).rotation.z = Math.PI / 2;
  // door frame posts
  add(dock, new THREE.BoxGeometry(0.12, 3.2, 0.12), mat('#4a4a4a', 'ceramic', 0.5, 0.6), -1.56, 1.6, -0.22);
  add(dock, new THREE.BoxGeometry(0.12, 3.2, 0.12), mat('#4a4a4a', 'ceramic', 0.5, 0.6), 1.56, 1.6, -0.22);

  // storeroom interior (z 0..5), visible through the opening (floor, back wall, crates, fridge backs)
  const roomMat = mat('#e6e2d6', 'plaster', 0.9);
  add(dock, new THREE.BoxGeometry(3, 0.02, 5), mat('#d0cbbd', 'tile', 0.7), 0, 0.01, 2.5);
  add(dock, new THREE.BoxGeometry(3, 3, 0.1), roomMat, 0, 1.5, 5.05);
  add(dock, new THREE.BoxGeometry(0.1, 3, 5), roomMat, -1.5, 1.5, 2.5);
  add(dock, new THREE.BoxGeometry(0.1, 3, 5), roomMat, 1.5, 1.5, 2.5);
  // fridge backs along the storeroom side walls, open rear access
  for (const sx of [-1.35, 1.35]) {
    const fm = mat('#f2f4f6', 'ceramic', 0.4, 0.3);
    rbox(dock, 0.5, 2.0, 2.4, fm, sx, 1.0, 2.6, 0.03);
    add(dock, new THREE.BoxGeometry(0.02, 1.8, 2.2), mat('#3a3a3a', 'ceramic', 0.5), sx + (sx < 0 ? 0.26 : -0.26), 1.0, 2.6);
  }
  // stacked crates in the storeroom
  const crateCols = ['#3a7fd0', '#2a9a6a', '#3a7fd0'];
  for (let i = 0; i < 6; i++) {
    const cx = -0.8 + (i % 3) * 0.8;
    const cz = 1.0 + Math.floor(i / 3) * 0.7;
    crate(dock, cx, 0.02, cz, crateCols[i % 3]);
    if (i < 3) crate(dock, cx, 0.34, cz, crateCols[(i + 1) % 3]);
  }

  // delivery truck: cargo box z -3.5..-8.5 (rear open toward +z), cab z -8.5..-10.3
  const TRUCK_Y = 1.1;
  const bodyMat = mat('#f4f4f2', 'ceramic', 0.5, 0.1); // clean flat truck box
  const chassis = mat('#2a2a2a', 'ceramic', 0.6, 0.5);
  // chassis
  rbox(dock, 2.2, 0.3, 7.6, chassis, 0, TRUCK_Y - 0.25, -6.6, 0.03);
  // cargo box (floor at TRUCK_Y, roof at TRUCK_Y+2.6 -> 3.7)
  const cargoY = TRUCK_Y + 1.3;
  rbox(dock, 2.4, 2.6, 5.0, bodyMat, 0, cargoY, -6.0, 0.05);
  // cargo interior floor and crates
  add(dock, new THREE.BoxGeometry(2.2, 0.04, 4.8), mat('#8a6a48', 'wood', 0.8), 0, TRUCK_Y + 0.02, -6.0);
  for (let i = 0; i < 6; i++) {
    const cz = -8.0 + (i % 3) * 1.2;
    const cx = i < 3 ? -0.5 : 0.5;
    crate(dock, cx, TRUCK_Y + 0.04 + 0.0, cz, crateCols[i % 3]);
  }
  // rear doors swung open 100 degrees, hinged at the rear edge (z -3.5)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(1.2, TRUCK_Y, -3.5);
  doorPivot.rotation.y = -Math.PI / 2 - 0.1;
  dock.add(doorPivot);
  rbox(doorPivot, 0.08, 2.4, 1.2, bodyMat, 0, 1.3, 0.6, 0.02);
  add(doorPivot, new THREE.BoxGeometry(0.02, 0.5, 0.3), mat('#3a3a3a', 'ceramic', 0.5), 0.05, 1.2, 0.05);
  // cab
  rbox(dock, 2.2, 1.6, 1.8, mat('#d84a2a', 'painted', 0.5, 0.1), 0, TRUCK_Y + 0.9, -9.4, 0.12);
  // windshield (non-emissive glass)
  add(dock, new THREE.BoxGeometry(1.9, 0.7, 0.03), mat('#4a6a7a', 'ceramic', 0.1, 0.4), 0, TRUCK_Y + 1.35, -10.32);
  // bumper and mirrors
  rbox(dock, 2.3, 0.22, 0.18, chassis, 0, TRUCK_Y - 0.1, -10.45, 0.04);
  for (const sx of [-1.3, 1.3]) add(dock, new THREE.BoxGeometry(0.06, 0.3, 0.12), chassis, sx, TRUCK_Y + 1.4, -9.9);
  // wheels: 2 front, 4 rear (dual)
  wheel(dock, -1.14, 0.32, -9.4);
  wheel(dock, 1.14, 0.32, -9.4);
  for (const z of [-5.2, -6.6]) {
    for (const sx of [-1.14, 1.14]) {
      wheel(dock, sx, 0.32, z);
      wheel(dock, sx * 1.04, 0.32, z - 0.001);
    }
  }
  // ramp from truck floor (y=1.1 at z=-3.5... ramp runs z -2 (ground) to -3.5 (truck edge))
  const rampLen = Math.hypot(1.5, 0.3);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, rampLen), mat('#7a7a7a', 'ceramic', 0.6, 0.4));
  ramp.position.set(0, TRUCK_Y / 2 + 0.03, -2.75);
  ramp.rotation.x = Math.atan2(TRUCK_Y, 1.5);
  ramp.castShadow = ramp.receiveShadow = true;
  dock.add(ramp);

  // hand trolley with 3 crates at DOCK_LOCAL.trolley
  const tr = new THREE.Group();
  tr.name = 'trolley';
  tr.position.copy(DOCK_LOCAL.trolley);
  dock.add(tr);
  add(tr, new THREE.BoxGeometry(0.8, 0.04, 0.6), mat('#9a9a9a', 'ceramic', 0.5, 0.6), 0, 0.42, 0);
  for (const [x, z] of [[-0.36, -0.26], [0.36, -0.26], [-0.36, 0.26], [0.36, 0.26]]) {
    add(tr, new THREE.CylinderGeometry(0.035, 0.035, 0.29, 8), mat('#7a7a7a', 'ceramic', 0.5, 0.6), x, 0.275, z);
  }
  for (const [x, z] of [[-0.36, -0.26], [0.36, -0.26], [-0.36, 0.26], [0.36, 0.26]]) add(tr, new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), mat('#2a2a2a', 'ceramic', 0.5, 0.6), x, 0.06, z).rotation.z = Math.PI / 2;
  crate(tr, 0, 0.44 + 0.008, 0, crateCols[0]);
  add(tr, new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8), mat('#5a5a5a', 'ceramic', 0.5, 0.6), 0.4, 0.9, -0.3).rotation.z = 0.15;

  // cones
  // round 18: placed so each is either fully in or fully out of the dock shots 16 / 17 (no cut cones)
  for (const [x, z] of [[-2.5, -2.2], [-2.4, 1.2], [1.9, -4.2]]) {
    add(dock, new THREE.ConeGeometry(0.18, 0.7, 16), mat('#f2612a', 'painted', 0.6), x, 0.35, z);
    add(dock, new THREE.BoxGeometry(0.4, 0.04, 0.4), mat('#222222', 'painted', 0.6), x, 0.02, z);
  }

  // pallet with stacked crates
  const pal = new THREE.Group();
  pal.position.set(-2.6, 0, 3.2);
  dock.add(pal);
  add(pal, new THREE.BoxGeometry(1.2, 0.12, 0.8), mat('#b08a5a', 'wood', 0.8), 0, 0.08, 0);
  for (let i = 0; i < 3; i++) crate(pal, -0.3 + (i % 2) * 0.6, 0.14 + Math.floor(i / 2) * 0.3, 0, crateCols[i]);

  // sign "المخزن" above the roll-up door, facing -z
  const sg = new THREE.Group();
  sg.position.set(0, 4.25, -0.22);
  dock.add(sg);
  add(sg, new THREE.BoxGeometry(2.4, 0.5, 0.04), mat('#1f3f6a', 'painted', 0.6), 0, 0, 0);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.42),
    new THREE.MeshStandardMaterial({ map: signTex(1024, 180, 'المخزن', '#1f3f6a', '#ffffff'), roughness: 0.6 }),
  );
  face.position.set(0, 0, -0.028); // on the board's outer face (8 mm proud)
  face.rotation.y = Math.PI;
  sg.add(face); // round 18: was added to the dock root, which left the board blank and the word lying at the door foot
  sg.updateMatrixWorld();
}
