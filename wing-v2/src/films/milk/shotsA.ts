import * as THREE from 'three';
import { Shot, V, S, kOf, lerpV, STORE } from './shotKit';
import type { Film } from './film';

// Camera interpolation helper: eased move between two fixed poses over [a, b].
const lerpCam =
  (a: number, b: number, pa: THREE.Vector3, pb: THREE.Vector3, ta: THREE.Vector3, tb: THREE.Vector3, fov: number) =>
  (t: number) => {
    const k = kOf(t, a, b);
    return { pos: lerpV(pa, pb, k), tgt: lerpV(ta, tb, k), fov };
  };

export function shotsA(): Shot[] {
  const sh: Shot[] = [];

  // 01 - hero pushes through the entrance (0.00 - 1.15 s)
  sh.push({
    id: '01 dolly_push_in: hero pushes through entrance',
    a: 0,
    b: 0,
    move: 'dolly_push_in',
    set: 'store',
    look: STORE,
    cam: lerpCam(0, 1.15, V(0, 1.5, 15.5), V(0, 1.5, 14.5), V(0, 0.55, 9.5), V(0, 0.55, 9.5), 40),
    act: (t: number, f: Film) => {
      const z = 10.8 + (9.6 - 10.8) * kOf(t, 0, 1.15);
      f.put('hero', V(0, 0, z), Math.PI, { arms: 'down', walk: t * 1.7 });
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
    cam: lerpCam(3.38, 5.01, V(1.6, 1.25, 5.0), V(1.45, 1.22, 5.3), V(-0.55, 0.85, 7.7), V(-0.55, 0.85, 7.7), 50),
    act: (_t: number, f: Film) => {
      f.put('hero', V(0, 0, 7.5), Math.PI, { arms: 'down', expr: 'shocked', look: [-0.6, 0] });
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
    cam: lerpCam(8.57, 9.68, V(-3, 1.3, 0.2), V(-3, 1.3, 0.6), V(-3, 0.4, -4), V(-3, 0.4, -4), 56),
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
