import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from '../../engine/envHQ';

type Surf = Parameters<typeof mat>[1];
type Key =
  | 'chipsRed' | 'chipsYellow' | 'chipsOrange'
  | 'biscPurple' | 'biscBlue' | 'biscBrown'
  | 'canRed' | 'canSilver' | 'bottle' | 'bottleCap' | 'cereal' | 'jug'
  | 'tag' | 'milk' | 'gable' | 'yogurtPink' | 'yogurtWhite';
type Zone = 'chips' | 'biscuit' | 'centre' | 'outer';
interface Kind { geo: THREE.BufferGeometry; m: THREE.Material; xf: THREE.Matrix4[] }
interface Spec { geo: () => THREE.BufferGeometry; color: string; surf: Surf; rough: number; metal: number }
interface Item { k: Key; w: number; h: number; neck?: boolean }

const EPS = 0.008;
const Z0 = -5.8;
const Z1 = 4.8;
const BOARD_Y = (lv: number) => 0.22 + lv * 0.42; // board centre height

const rb = (w: number, h: number, d: number, r: number) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 3, h / 3, d / 3));
const cyl = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 14);

const SPEC: Record<Key, Spec> = {
  chipsRed: { geo: () => rb(0.08, 0.28, 0.2, 0.014), color: '#d8262a', surf: 'painted', rough: 0.45, metal: 0 },
  chipsYellow: { geo: () => rb(0.08, 0.28, 0.2, 0.014), color: '#f2c40f', surf: 'painted', rough: 0.45, metal: 0 },
  chipsOrange: { geo: () => rb(0.08, 0.28, 0.2, 0.014), color: '#ef7a1a', surf: 'painted', rough: 0.45, metal: 0 },
  biscPurple: { geo: () => rb(0.07, 0.16, 0.24, 0.008), color: '#6a3fa0', surf: 'painted', rough: 0.5, metal: 0 },
  biscBlue: { geo: () => rb(0.07, 0.16, 0.24, 0.008), color: '#2a6fd6', surf: 'painted', rough: 0.5, metal: 0 },
  biscBrown: { geo: () => rb(0.07, 0.16, 0.24, 0.008), color: '#7a4a24', surf: 'painted', rough: 0.5, metal: 0 },
  canRed: { geo: () => cyl(0.033, 0.11), color: '#c62828', surf: 'ceramic', rough: 0.35, metal: 0.6 },
  canSilver: { geo: () => cyl(0.033, 0.11), color: '#cfd6de', surf: 'ceramic', rough: 0.3, metal: 0.8 },
  bottle: { geo: () => cyl(0.035, 0.16), color: '#3a8f5c', surf: 'painted', rough: 0.2, metal: 0 },
  bottleCap: { geo: () => cyl(0.012, 0.05), color: '#2a2f36', surf: 'ceramic', rough: 0.4, metal: 0.5 },
  cereal: { geo: () => rb(0.1, 0.3, 0.16, 0.01), color: '#f0b72a', surf: 'painted', rough: 0.5, metal: 0 },
  jug: { geo: () => rb(0.12, 0.24, 0.16, 0.02), color: '#f5f7fa', surf: 'painted', rough: 0.5, metal: 0 },
  tag: { geo: () => new THREE.BoxGeometry(0.004, 0.035, 0.06), color: '#fffdf5', surf: 'painted', rough: 0.5, metal: 0 },
  milk: { geo: () => rb(0.09, 0.2, 0.09, 0.008), color: '#fdfdfd', surf: 'painted', rough: 0.5, metal: 0 },
  gable: { geo: () => rb(0.09, 0.035, 0.09, 0.006), color: '#1f6fd1', surf: 'painted', rough: 0.5, metal: 0 },
  yogurtPink: { geo: () => cyl(0.033, 0.055), color: '#ff9ab8', surf: 'painted', rough: 0.4, metal: 0 },
  yogurtWhite: { geo: () => cyl(0.033, 0.055), color: '#fff3d6', surf: 'painted', rough: 0.4, metal: 0 },
};

const ZONE_ITEMS: Record<Zone, Item[]> = {
  chips: [
    { k: 'chipsRed', w: 0.2, h: 0.28 },
    { k: 'chipsYellow', w: 0.2, h: 0.28 },
    { k: 'chipsOrange', w: 0.2, h: 0.28 },
  ],
  biscuit: [
    { k: 'biscPurple', w: 0.24, h: 0.16 },
    { k: 'biscBlue', w: 0.24, h: 0.16 },
    { k: 'biscBrown', w: 0.24, h: 0.16 },
  ],
  centre: [
    { k: 'bottle', w: 0.07, h: 0.16, neck: true },
    { k: 'cereal', w: 0.16, h: 0.3 },
    { k: 'canRed', w: 0.066, h: 0.11 },
  ],
  outer: [
    { k: 'canRed', w: 0.066, h: 0.11 },
    { k: 'canSilver', w: 0.066, h: 0.11 },
    { k: 'cereal', w: 0.16, h: 0.3 },
    { k: 'bottle', w: 0.07, h: 0.16, neck: true },
  ],
};

// [gondola x, side sign (+1 faces +x), zone of the aisle that side faces]
const FACES: [number, number, Zone][] = [
  [-4.5, 1, 'chips'], [-4.5, -1, 'outer'],
  [-1.5, 1, 'centre'], [-1.5, -1, 'chips'],
  [1.5, 1, 'biscuit'], [1.5, -1, 'centre'],
  [4.5, 1, 'outer'], [4.5, -1, 'biscuit'],
];

let kinds = new Map<Key, Kind>();
const UP = new THREE.Vector3(0, 1, 0);
const S1 = new THREE.Vector3(1, 1, 1);

function K(key: Key): Kind {
  let k = kinds.get(key);
  if (!k) {
    const s = SPEC[key];
    k = { geo: s.geo(), m: mat(s.color, s.surf, s.rough, s.metal), xf: [] };
    kinds.set(key, k);
  }
  return k;
}

function put(key: Key, x: number, y: number, z: number, ry = 0): void {
  const q = new THREE.Quaternion().setFromAxisAngle(UP, ry);
  K(key).xf.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, S1));
}

export function dressShelves(store: THREE.Group): void {
  kinds = new Map();
  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // gondola products, both faces, every level
  for (const [gx, s, zone] of FACES) {
    for (let lv = 0; lv < 4; lv++) {
      const base = BOARD_Y(lv) + 0.015 + EPS;
      const lim = lv < 3 ? 0.36 : 0.2; // headroom: next board or top cap
      const cands = ZONE_ITEMS[zone].filter((it) => it.h + (it.neck ? 0.05 : 0) <= lim);
      let z = Z0 + rnd() * 0.05;
      while (z < Z1 && cands.length > 0) {
        const it = cands[Math.floor(rnd() * cands.length)] as Item;
        if (z + it.w > Z1) break;
        const zc = z + it.w / 2;
        const x = gx + s * 0.15;
        put(it.k, x, base + it.h / 2, zc, rnd() * 0.06 - 0.03);
        if (it.neck) put('bottleCap', x, base + it.h + 0.025, zc);
        z += it.w + 0.004 + rnd() * 0.03;
      }
    }
  }

  // shelf-edge price tags: hang 8 mm below each board lip, every 0.5 m
  for (const [gx, s] of FACES) {
    for (let lv = 0; lv < 4; lv++) {
      for (let z = Z0 + 0.25; z < Z1; z += 0.5) {
        put('tag', gx + s * 0.272, BOARD_Y(lv) - 0.0405, z);
      }
    }
  }

  // dairy fridges: inner shelves at y = 0.3 + i*0.38, fridge at z=-9.5, x -8..-3
  const cartonRows = [-9.72, -9.4];
  const yogurtRows = [-9.74, -9.6, -9.46];
  for (let i = 0; i < 5; i++) {
    const base = 0.3 + i * 0.38 + 0.01 + EPS;
    if (i < 3) {
      for (const z of cartonRows) {
        for (let x = -7.85; x <= -3.4; x += 0.12) {
          if (rnd() < 0.15) continue;
          put('milk', x, base + 0.1, z);
          put('gable', x, base + 0.2 + EPS + 0.0175, z);
        }
      }
    } else {
      for (const z of yogurtRows) {
        for (let x = -7.85; x <= -3.4; x += 0.085) {
          if (rnd() < 0.2) continue;
          put(rnd() < 0.5 ? 'yogurtPink' : 'yogurtWhite', x, base + 0.0275, z);
        }
      }
    }
  }

  // build one merged mesh per product type
  for (const k of kinds.values()) {
    if (k.xf.length === 0) continue;

    const parts: THREE.BufferGeometry[] = k.xf.map((m) => {
      const g = k.geo.clone();
      g.applyMatrix4(m);
      return g.toNonIndexed();
    });

    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    if (!merged) throw new Error('dressShelves: mergeGeometries failed (attribute mismatch)');

    const mesh = new THREE.Mesh(merged, k.m);
    // small cylinders (cans, caps, yogurts, bottles) and the 4 mm tags: seen edge-on (a cap at camera height) envHQ's
    // screen-space bump divides by ~0 and throws a hot pixel that the bloom smears into a white haze. Plain PBR for them.
    if (k.geo.type === 'CylinderGeometry' || (k.geo.type === 'BoxGeometry' && (k.geo as THREE.BoxGeometry).parameters.width < 0.01)) mesh.userData.noHQ = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    store.add(mesh);
  }
}
