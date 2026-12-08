import * as THREE from 'three';
import { Shot, V, S, kOf, lerpV, STORE, STORE_NB, DOCK } from './shotKit';
import type { Film } from './film';
import { HOOK_CAM } from './shotsA';
import { STORE_X, DOOR, TRUCK_REAR, AISLE_X, SHELF_X } from './world';

type P3 = [number, number, number];

const v3 = (p: P3): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);

function lerpCam(
  t: number, a: number, b: number,
  p0: P3, g0: P3, p1: P3, g1: P3,
  f0: number, f1: number,
) {
  const k = kOf(t, a, b);
  return {
    pos: lerpV(v3(p0), v3(p1), k),
    tgt: lerpV(v3(g0), v3(g1), k),
    fov: f0 + (f1 - f0) * k,
  };
}

function heroAt(t: number, a: number, b: number, p0: P3, p1: P3): THREE.Vector3 {
  return lerpV(v3(p0), v3(p1), kOf(t, a, b));
}

// Keep references used so strict lint/tsc stays quiet about unused imports.
void STORE_X; void DOOR; void TRUCK_REAR; void AISLE_X; void SHELF_X; void DOCK;

export function shotsD(): Shot[] {
  // 25 — wide establish, hero points at the bread corner (back right)
  const s25: Shot = {
    id: '25 wide_establish: hero points at the bread corner back right',
    a: S(93), b: 0, move: 'wide_establish', set: 'store', look: STORE,
    cam: () => ({ pos: V(5.5, 1.5, -2.0), tgt: V(6.05, 0.5, -6.8), fov: 48 }), // sign, rack, corner and hero above the caption box
    act: (_t, f: Film) => {
      f.put('hero', V(6, 0, -6.5), -0.3, { expr: 'happy', arms: 'carry', hand: 'R' });
      f.carry('hero', 5);
    },
  };

  // 26 — corner #3: the eggs in the front-left corner; hero has walked all the way here, 3/4 to camera, eyes on the eggs
  const s26: Shot = {
    id: '26 wide_establish: the eggs corner, front left, hero arrives',
    a: S(97), b: 0, move: 'wide_establish', set: 'store', look: STORE,
    cam: (t) => lerpCam(t, 38.2, 39.62,
      [-5.0, 1.4, 2.6], [-6.8, 0.5, 8.8],
      [-5.0, 1.4, 2.75], [-6.8, 0.5, 8.8], 56, 55),
    act: (_t, f: Film) => {
      f.put('hero', V(-5.6, 0, 7.2), -2.16, { expr: 'shocked', arms: 'carry', hand: 'R', look: [0.5, -0.1] });
      f.carry('hero', 5);
    },
  };

  // 27 — static plan view, hero walks the middle past every shelf
  const s27: Shot = {
    id: '27 static: hero walks the middle of the store past every shelf',
    a: S(101), b: 0, move: 'static', set: 'store', look: STORE,
    cam: (t) => lerpCam(t, 39.62, 42.48,
      [0.3, 1.5, 2.5], [0, 0.71, -1.45],
      [0.3, 1.5, 2.5], [0, 0.71, -1.45], 42, 42),
    act: (t, f: Film) => {
      const p = heroAt(t, 39.62, 42.48, [0, 0, 0], [0, 0, -2.9]);
      f.put('hero', p, Math.PI, { expr: 'neutral', arms: 'carry', walk: t * 1.7, hand: 'R' });
      f.carry('hero', 5);
    },
  };

  // 28 — ECU face, head shake, nobody laughs at you
  const s28: Shot = {
    id: '28 ecu_face: hero ECU head shake, nobody laughs at you',
    a: S(108), b: 0, move: 'ecu_face', set: 'store', look: STORE,
    cam: () => ({ pos: V(0, 1.3, -2.5), tgt: V(0, 1.04, -4), fov: 28 }),
    act: (_t, f: Film) => {
      f.put('hero', V(0, 0, -4), 0, { expr: 'worried', arms: 'carry', hand: 'R' });
      f.carry('hero', 5);
    },
  };

  // 29 — crane up, top-down view of the painted path
  const s29: Shot = {
    id: '29 crane_up: top-down dashed path from door zigzags through aisles',
    a: S(112), b: 0, move: 'crane_up', set: 'store', look: STORE,
    cam: (t) => lerpCam(t, 43.89, 45.78,
      [0, 11, 0.5], [0, 0, 0.49],
      [0, 19, 0.5], [0, 0, 0.49], 62, 62),
    act: (_t, f: Film) => { f.ceiling(false); },
  };

  // 30 — OTS, hero looks down at the painted path arrows
  const s30: Shot = {
    id: '30 ots: hero looks down at the painted path arrows',
    a: S(117), b: 0, move: 'ots', set: 'store', look: STORE,
    cam: (t) => lerpCam(t, 45.78, 47.27,
      [-0.5, 2.3, 2.2], [-0.5, 0.74, -0.5],
      [-0.5, 2.3, 2.2], [-0.5, 0.74, -0.5], 46, 46),
    act: (_t, f: Film) => {
      f.put('hero', V(-0.6, 0, -0.5), Math.PI, {
        expr: 'worried', arms: 'carry', look: [0, -0.6], hand: 'R',
      });
      f.carry('hero', 5);
    },
  };

  // 31 — ground track, hero walks back toward the entrance
  const s31: Shot = {
    id: '31 ground_track: hero walks back toward the entrance',
    a: S(120), b: 0, move: 'ground_track', set: 'store', look: STORE,
    cam: (t) => lerpCam(t, 47.27, 48.5,
      [0, 1.5, -0.2], [0, 0.67, 4],
      [0, 1.5, 3.8], [0, 0.67, 8], 42, 42),
    act: (t, f: Film) => {
      const p = heroAt(t, 47.27, 48.5, [0, 0, 4], [0, 0, 8]);
      f.put('hero', p, 0, { expr: 'neutral', arms: 'carry', walk: t * 1.7, hand: 'R' });
      f.carry('hero', 5);
    },
  };

  // 32 — final loop: hero walks out of the back toward camera, arms full, and stops in the left third looking down at
  // the armload; the camera is HOOK_CAM (frame 0), so the far milk sign sits on the same spot / size as frame 0.
  const s32: Shot = {
    id: '32 static: hero walks out of the aisle, arms full, far milk behind (loop to frame 0)',
    a: S(124), b: 0, move: 'static', set: 'store', look: STORE_NB, aperture: 0.25,
    cam: () => ({ pos: HOOK_CAM.pos.clone(), tgt: HOOK_CAM.tgt.clone(), fov: HOOK_CAM.fov }),
    act: (t, f: Film) => {
      const k = kOf(t, 48.5, 49.75);
      const p = heroAt(t, 48.5, 49.75, [-6.6, 0, -2.6], [-6.6, 0, 1.0]); // round 18: stops 6.6 m out so the armload stays above the caption box under the raised HOOK_CAM
      const walking = t < 49.75;
      f.put('hero', p, 0, {
        expr: t < 49.85 ? 'neutral' : 'worried', arms: 'carry', hand: 'R',
        walk: walking ? t * 1.7 : undefined, look: t < 49.85 ? [0.15, 0] : [0, -0.6],
      });
      void k;
      f.carry('hero', 5);
    },
  };

  return [s25, s26, s27, s28, s29, s30, s31, s32];
}
