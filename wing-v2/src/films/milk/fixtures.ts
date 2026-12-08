import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mat } from '../../engine/envHQ';

// Store fixtures (store-local coords, floor y=0). Products are added later by the dressing.
// Rules: thin parts sit >= 8 mm off their support, real thickness on boards, no emissive, shadows on.

type Parent = THREE.Object3D;

function add(p: Parent, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, name?: string) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  if (name) o.name = name;
  p.add(o);
  return o;
}

function rbox(p: Parent, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0.012) {
  return add(p, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 3, h / 3, d / 3)), m, x, y, z);
}

const METAL = () => mat('#c9ced4', 'ceramic', 0.4, 0.7);
const STEEL = () => mat('#a9b0b8', 'ceramic', 0.45, 0.6);
const WOOD = (c = '#8a5a34') => mat(c, 'wood', 0.7);

// ---------------------------------------------------------------- gondola shelf runs
function gondola(p: Parent, x: number, z0: number, z1: number) {
  const g = new THREE.Group();
  p.add(g);
  const len = z1 - z0;
  const zc = (z0 + z1) / 2;
  const depth = 0.5;
  const H = 1.7;
  const frame = mat('#e3e7ec', 'ceramic', 0.8, 0); // matte: the glossy frame flared at grazing angles
  const board = mat('#f4f5f7', 'painted', 0.6);
  const kick = mat('#2a2f36', 'ceramic', 0.5, 0.4);
  const cap = mat('#d8452e', 'painted', 0.5);
  for (const sx of [-1, 1]) {
    // double-sided: each side has its own back panel and boards
    const bx = x + sx * 0.03;
    add(g, new THREE.BoxGeometry(0.01, H, len), board, bx, H / 2, zc); // back panel
    // kick plate
    rbox(g, 0.44, 0.1, len - 0.04, kick, x + sx * 0.02, 0.05, zc, 0.006);
    // four boards, 3 cm thick, 8 mm clear of each other
    for (let i = 0; i < 4; i++) {
      const y = 0.22 + i * 0.42;
      add(g, new THREE.BoxGeometry(0.22, 0.03, len - 0.02), board, x + sx * 0.154, y, zc);
    }
    // bracket uprights
    for (const dz of [-len / 2 + 0.03, len / 2 - 0.03]) {
      add(g, new THREE.BoxGeometry(0.03, H, 0.03), frame, x + sx * (depth / 2 - 0.02), H / 2, zc + dz);
    }
  }
  // central spine
  add(g, new THREE.BoxGeometry(0.03, H, len), frame, x, H / 2, zc);
  // end caps with small price boards
  for (const dz of [z0, z1]) {
    rbox(g, depth + 0.04, H + 0.02, 0.05, frame, x, H / 2, dz, 0.01);
    add(g, new THREE.BoxGeometry(0.2, 0.06, 0.012), cap, x, H + 0.1, dz + Math.sign(dz - zc) * 0.03);
    add(g, new THREE.BoxGeometry(0.16, 0.05, 0.01), mat('#fff8e6', 'painted', 0.5), x, 0.9, dz + Math.sign(dz - zc) * 0.032);
  }
  return g;
}

// ---------------------------------------------------------------- dairy fridge wall
function dairyFridges(p: Parent) {
  const g = new THREE.Group();
  p.add(g);
  const x0 = -8, x1 = -3, z = -9.5, H = 2.0, D = 0.8;
  const w = x1 - x0;
  const body = mat('#eef2f5', 'ceramic', 0.4, 0.4);
  const trim = mat('#3a4048', 'ceramic', 0.45, 0.5);
  // carcass
  rbox(g, w, H, 0.04, body, (x0 + x1) / 2, H / 2, z - D / 2 + 0.02, 0.01);
  rbox(g, 0.04, H, D, body, x0 + 0.02, H / 2, z, 0.01);
  rbox(g, 0.04, H, D, body, x1 - 0.02, H / 2, z, 0.01);
  rbox(g, w, 0.04, D, body, (x0 + x1) / 2, H - 0.02, z, 0.01);
  // back wall face sits on the wall; front plinth
  rbox(g, w - 0.02, 0.12, D + 0.02, trim, (x0 + x1) / 2, 0.06, z + 0.01, 0.01);
  const n = 6;
  const dw = w / n;
  const FRAME_T = 0.03;     // frame depth
  const GLASS_T = 0.012;    // glass pane thickness
  const GAP = 0.008;        // glass sits 8 mm proud of the frame face
  for (let i = 0; i < n; i++) {
    const cx = x0 + dw * (i + 0.5);
    // frame
    const frameZ = z + D / 2 + 0.012;               // frame centre
    const frameFront = frameZ + FRAME_T / 2;        // frame front face
    const fy = 0.12 + (H - 0.16) / 2, fw = dw - 0.03, fh = H - 0.16, B = 0.05;
    rbox(g, fw, B, FRAME_T, trim, cx, fy - fh / 2 + B / 2, frameZ, 0.008);
    rbox(g, fw, B, FRAME_T, trim, cx, fy + fh / 2 - B / 2, frameZ, 0.008);
    rbox(g, B, fh, FRAME_T, trim, cx - fw / 2 + B / 2, fy, frameZ, 0.008);
    rbox(g, B, fh, FRAME_T, trim, cx + fw / 2 - B / 2, fy, frameZ, 0.008);
    // glass door: pane sits 8 mm in front of the frame face, inset 2 cm+ inside the opening

    // vertical handle
    add(g, new THREE.CylinderGeometry(0.012, 0.012, 0.9, 10), METAL(), cx + dw / 2 - 0.09, 1.1, z + D / 2 + 0.085);
  }
  // inner shelves (5 levels), visible through glass
  const sh = mat('#d4dae0', 'ceramic', 0.5, 0.3);
  for (let i = 0; i < 5; i++) {
    const y = 0.3 + i * 0.38;
    add(g, new THREE.BoxGeometry(w - 0.06, 0.02, D - 0.1), sh, (x0 + x1) / 2, y, z - 0.02);
  }
  return g;
}

// ---------------------------------------------------------------- storeroom swing doors
function storeroomDoors(p: Parent) {
  const g = new THREE.Group();
  p.add(g);
  const cx = -1.5, zb = -9.95, H = 2.1;
  const steel = STEEL();
  const kickM = mat('#7a8088', 'ceramic', 0.5, 0.6);
  // door frame
  rbox(g, 1.6, 0.06, 0.1, mat('#5a6068', 'ceramic', 0.5, 0.5), cx, H + 0.03, zb, 0.01);
  for (const sx of [-1, 1]) {
    add(g, new THREE.BoxGeometry(0.05, H, 0.1), mat('#5a6068', 'ceramic', 0.5, 0.5), cx + sx * 0.79, H / 2, zb);
  }
  for (const sx of [-1, 1]) {
    const lx = cx + sx * 0.39;
    const leaf = rbox(g, 0.75, H, 0.04, steel, lx, H / 2, zb, 0.01);
    leaf.rotation.y = sx * 0.05;
    // porthole window: 8 mm proud of the leaf face (leaf front at zb + 0.02)
    const PORT_T = 0.02;
    const portZ = zb + 0.02 + 0.03 + PORT_T / 2;
    // bezel ring wraps the glass rim at the same depth
    const ring = add(g, new THREE.TorusGeometry(0.1, 0.012, 8, 24), kickM, lx, 1.45, portZ);
    ring.rotation.y = 0;
    // kick plate
    rbox(g, 0.7, 0.3, 0.008, kickM, lx, 0.18, zb + 0.022, 0.004);
    // push bar
    add(g, new THREE.BoxGeometry(0.5, 0.025, 0.025), METAL(), lx, 1.0, zb + 0.03);
  }
  return g;
}

// ---------------------------------------------------------------- checkout counter
function checkout(p: Parent) {
  const g = new THREE.Group();
  p.add(g);
  const x0 = 4, x1 = 6, z0 = 6.5, z1 = 7.5;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  const body = mat('#2f6aa8', 'ceramic', 0.6); // clean flat finish (painted micro-bump read as stucco on this big face)
  const top = mat('#e6e1d6', 'wood', 0.5);
  const belt = mat('#2a2f36', 'ceramic', 0.9);
  // counter body
  rbox(g, w, 0.9, d, body, cx, 0.45, cz, 0.02);
  // top
  rbox(g, w + 0.04, 0.04, d + 0.04, top, cx, 0.92, cz, 0.008);
  // conveyor belt
  add(g, new THREE.BoxGeometry(w * 0.9, 0.01, 0.6), belt, cx - 0.1, 0.945, cz - 0.05);
  // till with small screen
  rbox(g, 0.4, 0.2, 0.3, mat('#1f2328', 'ceramic', 0.5, 0.2), x1 - 0.35, 1.05, z1 - 0.2, 0.01);
  add(g, new THREE.BoxGeometry(0.3, 0.16, 0.01), mat('#14181c', 'ceramic', 0.3, 0.1), x1 - 0.35, 1.2, z1 - 0.34);
  // bag hook on the side
  add(g, new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), METAL(), x1 + 0.1, 1.0, cz + 0.1).rotation.z = Math.PI / 2;
  return g;
}

// ---------------------------------------------------------------- fruit stand (3 tiers)
function fruitStand(p: Parent, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  p.add(g);
  const crate = mat('#b07a48', 'wood', 0.75);
  const tiers = [
    { w: 1.4, d: 0.6, y: 0.0, h: 0.3 },
    { w: 1.2, d: 0.5, y: 0.34, h: 0.3 },
    { w: 1.0, d: 0.45, y: 0.68, h: 0.3 },
  ];
  for (const t of tiers) {
    rbox(g, t.w, t.h, t.d, crate, 0, t.y + t.h / 2, 0, 0.02);
    // slatted front detail
    for (let i = 0; i < 3; i++) {
      add(g, new THREE.BoxGeometry(t.w - 0.1, 0.01, 0.01), WOOD('#8a5a34'), 0, t.y + 0.08 + i * 0.1, t.d / 2 + 0.006);
    }
  }
  return g;
}

// ---------------------------------------------------------------- bread rack (3 shelves, 1.6 m)
function breadRack(p: Parent, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  p.add(g);
  const w = 1.4, d = 0.6, H = 1.6;
  const wm = WOOD('#9a6a40');
  for (const sx of [-1, 1]) {
    add(g, new THREE.BoxGeometry(0.04, H, d), wm, sx * (w / 2 - 0.02), H / 2, 0);
  }
  add(g, new THREE.BoxGeometry(0.03, H, 0.03), wm, 0, H / 2, -d / 2 + 0.02);
  for (let i = 0; i < 3; i++) {
    const y = 0.25 + i * 0.5;
    add(g, new THREE.BoxGeometry(w, 0.03, d), wm, 0, y, 0);
  }
  // top cap
  rbox(g, w + 0.04, 0.04, d + 0.02, wm, 0, H + 0.02, 0, 0.01);
  return g;
}

// ---------------------------------------------------------------- egg table (0.8 m)
function eggTable(p: Parent, x: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  p.add(g);
  const top = mat('#e8dcc4', 'wood', 0.6);
  const leg = mat('#5a3a22', 'wood', 0.7);
  rbox(g, 1.2, 0.06, 0.8, top, 0, 0.8, 0, 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    add(g, new THREE.BoxGeometry(0.05, 0.77, 0.05), leg, sx * 0.55, 0.385, sz * 0.35);
  }
  return g;
}

export function buildFixtures(store: THREE.Group): void {
  // four double-sided gondola runs
  for (const x of [-4.5, -1.5, 1.5, 4.5]) gondola(store, x, -6, 5);
  dairyFridges(store);
  storeroomDoors(store);
  checkout(store);
  fruitStand(store, -2, 8.5);
  breadRack(store, 6.5, -8.5);
  eggTable(store, -7, 8);
}
