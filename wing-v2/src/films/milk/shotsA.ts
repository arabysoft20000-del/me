import * as THREE from 'three';
import { Shot, V, S, kOf, lerpV, STORE, STORE_NB } from './shotKit';
import type { Film } from './film';

/** the opening (and loop) camera: low in the left aisle, looking 16 m down to the milk fridge wall */
// round 18: raised to 1.8 m and tilted down so the zigzag floor path reads as one long winding road to the milk
export const HOOK_CAM = { pos: V(-6.2, 1.8, 7.6), tgt: V(-6.2, 0.3, -5), fov: 48 };

// Camera interpolation helper: eased move between two fixed poses over [a, b].
const lerpCam =
  (a: number, b: number, pa: THREE.Vector3, pb: THREE.Vector3, ta: THREE.Vector3, tb: THREE.Vector3, fov: number) =>
  (t: number) => {
    const k = kOf(t, a, b);
    return { pos: lerpV(pa, pb, k), tgt: lerpV(ta, tb, k), fov };
  };

export function shotsA(): Shot[] {
  const sh: Shot[] = [];

  // 01 - hook: the milk sits far away at the very back of the store; low push down the long left aisle (0.00 - 1.15 s)
  // Frame 0 is the loop target: shot 32 ends on exactly this camera (HOOK_CAM).
  sh.push({
    id: '01 dolly_push_in: the milk far away at the back of the store',
    a: 0,
    b: 0,
    move: 'dolly_push_in',
    set: 'store',
    look: STORE_NB,
    aperture: 0.25,
    cam: (t: number) => {
      const k = kOf(t, 0, 1.15);
      return { pos: lerpV(HOOK_CAM.pos, V(-6.2, 1.55, 5.4), k), tgt: HOOK_CAM.tgt.clone(), fov: HOOK_CAM.fov - 6 * k };
    },
  });

  // 02 - hero walks in alone, one milk carton in mind
  sh.push({
    id: '02 ground_track: hero walks in alone',
    a: S(3),
    b: 0,
    move: 'ground_track',
    set: 'store',
    look: STORE,
    cam: lerpCam(1.15, 3.38, V(0.6, 1.4, 2.8), V(0.6, 1.4, 1.0), V(0, 0.5, 7.8), V(0, 0.5, 6.0), 42),
    act: (t: number, f: Film) => {
      const z = 7.8 - 1.8 * kOf(t, 1.15, 3.38);
      f.put('hero', V(0, 0, z), Math.PI, { arms: 'down', walk: t * 1.7, expr: 'determined' as never });
    },
  });

  // 03 - hero surprised, looks at fruit stand where milk is not
  sh.push({
    id: '03 dolly_push_in: hero looks at fruit stand',
    a: S(8),
    b: 0,
    move: 'dolly_push_in',
    set: 'store',
    look: STORE,
    cam: lerpCam(3.38, 5.01, V(1.8, 1.4, 5.0), V(1.7, 1.38, 5.25), V(-0.6, 0.7, 7.7), V(-0.6, 0.7, 7.7), 42), // round 18: whole hero in frame (was cut at the left edge)
    act: (_t: number, f: Film) => {
      f.put('hero', V(-0.3, 0, 7.5), Math.PI, { arms: 'down', expr: 'shocked', look: [-0.6, 0] });
    },
  });

  // 04 - wide establish of the dairy wall at the back
  sh.push({
    id: '04 wide_establish: dairy fridge wall at the back',
    a: S(13),
    b: 0,
    move: 'wide_establish',
    set: 'store',
    look: STORE,
    cam: lerpCam(5.01, 6.16, V(0, 2.4, 3), V(0, 2.4, 3), V(-5.5, 2.6, -9.35), V(-5.5, 2.6, -9.35), 50),
  });

  // 05 - hero walks toward the chips aisle
  sh.push({
    id: '05 ground_track: hero walks toward chips aisle',
    a: S(16),
    b: 0,
    move: 'ground_track',
    set: 'store',
    look: STORE,
    cam: lerpCam(6.16, 8.57, V(-2.8, 1.2, -8), V(-2.8, 1.2, -7.5), V(-3, 0.78, -4.5), V(-3, 0.78, -4.5), 36),
    act: (t: number, f: Film) => {
      const z = -3 - 1.6 * kOf(t, 6.16, 8.57);
      f.put('hero', V(-3, 0, z), 0, { arms: 'down', walk: t * 1.7 });
    },
  });

  // 06 - chips aisle wide, bright packets
  sh.push({
    id: '06 wide_establish: chips aisle packets on shelves',
    a: S(19),
    b: 0,
    move: 'wide_establish',
    set: 'store',
    look: STORE,
    aperture: 0.03,
    cam: lerpCam(8.57, 9.68, V(-3.2, 1.3, 0.45), V(-3.2, 1.3, 0.75), V(-2.55, 0.45, -4), V(-2.55, 0.45, -4), 48), // milk sign fully out of frame (was cut top-left)
    act: (_t: number, f: Film) => {
      f.put('hero', V(-3, 0, -4), 0, { arms: 'down', expr: 'happy' });
    },
  });

  // 07 - macro: hand grabs a chips bag
  sh.push({
    id: '07 macro_insert: hand grabs a chips bag',
    a: S(22),
    b: 0,
    move: 'macro_insert',
    set: 'store',
    look: STORE,
    aperture: 0.03,
    cam: lerpCam(9.68, 10.79, V(-2.6, 1.0, -3.4), V(-2.6, 1.0, -3.7), V(-4.25, 1.0, -4), V(-4.25, 1.0, -4), 34),
    act: (_t: number, f: Film) => {
      f.put('hero', V(-3.4, 0, -4), 0, { arms: 'hold', hand: 'R', expr: 'happy' });
      f.hold('hero', 'chips', 'R');
    },
  });

  // 08 - hero with chips bag walks the biscuit aisle
  sh.push({
    id: '08 wide_establish: hero with chips walks biscuit aisle',
    a: S(24),
    b: 0,
    move: 'wide_establish',
    set: 'store',
    look: STORE,
    cam: lerpCam(10.79, 11.98, V(2.5, 1.3, 0.5), V(2.5, 1.3, 0.2), V(3, 0.48, -4), V(3, 0.48, -4), 50),
    act: (_t: number, f: Film) => {
      f.put('hero', V(3, 0, -4), 0, { arms: 'carry', walk: 0 });
      f.carry('hero', 1);
    },
  });

  return sh;
}
