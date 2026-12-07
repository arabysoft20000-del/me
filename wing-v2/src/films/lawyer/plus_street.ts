// env-hq-v2 set dressing (street): drafted by Haiku (freemodel.in), reviewed/fixed by Hark.
import * as THREE from 'three';
import { mat } from '../../engine/envHQ';
import { STREET_X, World } from './world';

const X = STREET_X;
let seed = 90210;
function rnd(): number {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function box(dx: number, dy: number, dz: number): THREE.BufferGeometry {
  const k = `b${dx},${dy},${dz}`;
  let g = geoCache.get(k);
  if (!g) {
    g = new THREE.BoxGeometry(dx, dy, dz);
    geoCache.set(k, g);
  }
  return g;
}

function add(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  m: THREE.Material,
  x: number,
  y: number,
  z: number
): THREE.Mesh {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}

// planters from dressing.ts (sign of x side, z)
const PLANTERS: [number, number][] = [];
for (let i = 1; i < 7; i++) {
  const z = 14 - i * 5.2;
  if (!(z > 4 && z < 11)) PLANTERS.push([1, z + 0.4]);
  PLANTERS.push([-1, z - 3.6]);
}

export function dressStreetPlus(w: World): void {
  const P = w.street;

  const cream = '#f4efe4';
  const red = '#c8302a';
  const teal = '#2a7f8f';
  const frameM = mat(cream, 'painted');
  const tubeRed = mat(red, 'fabric');
  const tubeCream = mat(cream, 'fabric');
  const metalM = mat('#3a3a3a', 'metal', 0.5, 0.6);
  const lanternM = mat('#d8d2bc', 'painted');
  const kerbM = mat('#9a9790', 'plaster');
  const leafM = mat('#4f7a3a', 'leaf');
  const iconM = mat(cream, 'painted');

  const tubeGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.2, 16);
  tubeGeo.rotateX(Math.PI / 2);
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 4, 16);

  // Window with frame, sill, shutters. F = facade x, s = outward sign.
  const windowAt = (F: number, s: number, zw: number, bottom: number): void => {
    const cy = bottom + 0.5;
    // the house already has the glass + shutters (5-7 cm proud): frame and sill sit in front of them
    const fx = F + s * 0.088;
    const fd = 0.016;
    add(P, box(fd, 0.06, 0.84), frameM, fx, cy + 0.53, zw);
    add(P, box(fd, 0.06, 0.84), frameM, fx, cy - 0.53, zw);
    add(P, box(fd, 1.0, 0.06), frameM, fx, cy, zw - 0.38);
    add(P, box(fd, 1.0, 0.06), frameM, fx, cy, zw + 0.38);
    add(P, box(0.16, 0.05, 1.2), frameM, F + s * 0.1, bottom - 0.085, zw);
  };

  // Scalloped awning over ground-floor windows.
  const awning = (F: number, s: number, zc: number, i: number): void => {
    const canopyM = mat(i % 4 === 0 ? teal : red, 'fabric');
    add(P, box(0.5, 0.04, 3.2), canopyM, F + s * 0.258, 2.13, zc);
    for (let k = 0; k < 16; k++) {
      const z = zc - 1.6 + 0.1 + k * 0.2;
      add(P, tubeGeo, k % 2 === 0 ? tubeRed : tubeCream, F + s * 0.46, 2.07, z);
    }
  };

  // Lamp post with arm and lantern. dir: direction arm points (+1 / -1 in x).
  const lamp = (x: number, z: number, dir: number): void => {
    add(P, poleGeo, metalM, x, 2.14, z);
    add(P, box(0.6, 0.05, 0.05), metalM, x + dir * 0.3, 3.9, z);
    add(P, box(0.22, 0.32, 0.22), lanternM, x + dir * 0.6, 3.72, z);
  };

  // Houses: windows, awnings.
  for (let i = 0; i < 9; i++) {
    const zc = 14 - i * 5.2;
    const sides = [
      { F: X + 4.2, s: -1, zc, fl: Math.floor((4.2 + (i % 3) * 1.3) / 2.6) },
      { F: X - 4.2, s: 1, zc: zc - 2.4, fl: Math.floor((3.8 + ((i + 1) % 3) * 1.4) / 2.6) },
    ];
    for (const sd of sides) {
      for (let f = 0; f < sd.fl; f++) {
        const bottom = 0.9 + f * 2.6;
        windowAt(sd.F, sd.s, sd.zc - 1.2, bottom);
        windowAt(sd.F, sd.s, sd.zc + 1.2, bottom);
      }
      if (i % 2 === 0) awning(sd.F, sd.s, sd.zc, i);
    }
  }

  // Shrubs at foot of facades.
  for (const s of [1, -1]) {
    for (let z = 12; z > -25; z -= 3.5) {
      if (s > 0 && Math.abs(z - 7.5) < 1.5) continue; // front door
      if (PLANTERS.some(([px, pz]) => Math.sign(px) === s && Math.abs(pz - z) < 1.0)) continue;
      const n = 5 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) {
        const r = 0.16 + rnd() * 0.1;
        const ox = (rnd() - 0.5) * 0.5;
        const oz = (rnd() - 0.5) * 0.6;
        const m = add(
          P,
          new THREE.SphereGeometry(r, 16, 12),
          leafM,
          X + s * 4.0 + ox,
          0.14 + r * 0.6,
          z + oz
        );
        m.scale.y = 0.6;
      }
    }
  }

  // Kerb stones along both kerb edges.
  for (const s of [-1, 1]) {
    const kx = X + s * 3.0;
    for (let z = 11.75; z >= -25.75; z -= 0.508) {
      add(P, box(0.18, 0.16, 0.5), kerbM, kx, 0.08, z);
    }
  }

  // Extra lamp posts.
  lamp(X + 3.15, 4, -1);
  lamp(X - 3.15, -13.5, 1);

  // Hanging blade signs with simple box icons.
  const signs: {
    F: number;
    s: number;
    z: number;
    c: string;
    icon: [number, number, number, number][];
  }[] = [
    {
      F: X + 4.2, s: -1, z: -1.6, c: '#1f4e79',
      icon: [[0, -0.02, 0.12, 0.1], [0.08, 0, 0.04, 0.05]],
    },
    {
      F: X - 4.2, s: 1, z: -9.2, c: '#b5651d',
      icon: [[0, 0, 0.16, 0.03], [0.07, 0.04, 0.05, 0.05], [0.07, -0.02, 0.04, 0.02]],
    },
    {
      F: X + 4.2, s: -1, z: -17.2, c: '#2e7d32',
      icon: [[0, 0.06, 0.12, 0.03], [0, -0.06, 0.12, 0.03]],
    },
  ];
  for (const sg of signs) {
    const boardM = mat(sg.c, 'painted');
    add(P, box(0.6, 0.4, 0.03), boardM, sg.F + sg.s * 0.31, 2.6, sg.z);
    add(P, box(0.3, 0.03, 0.02), metalM, sg.F + sg.s * 0.158, 2.78, sg.z);
    for (const [dx, dy, w, h] of sg.icon) {
      add(P, box(w, h, 0.01), iconM, sg.F + sg.s * (0.31 + dx), 2.6 + dy, sg.z + 0.025);
    }
  }
}
