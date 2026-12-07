import { Shot, V, S, kOf, lerpV, STORE, DOCK } from './shotKit';
import type { Film } from './film';

export function shotsC(): Shot[] {
  return [
    {
      id: '17 wide_establish: loading dock, truck backing in, crates filling the fridge back',
      a: S(61), b: 0, move: 'wide_establish', set: 'dock', look: DOCK,
      cam: () => ({ pos: V(66.0, 2.2, -7.0), tgt: V(60, 1.3, -2.0), fov: 46 }),
      act: (t: number, f: Film) => {
        f.put('driver', V(59.0, 0, -1.2), 0, { arms: 'down' });
      },
    },
    {
      id: '18 ecu_face: hero nods at the dairy wall, yes that is right',
      a: S(64), b: 0, move: 'ecu_face', set: 'store', look: STORE,
      cam: () => ({ pos: V(-3.6, 1.3, -6.0), tgt: V(-4, 1.02, -7.5), fov: 28 }),
      act: (_t: number, f: Film) => {
        f.put('hero', V(-4, 0, -7.5), 0.5, { expr: 'happy', arms: 'carry' });
        f.carry('hero', 5);
      },
    },
    {
      id: '19 dolly_push_in: push-in on hero face, realisation',
      a: S(66), b: 0, move: 'dolly_push_in', set: 'store', look: STORE,
      cam: (t: number) => {
        const k = kOf(t, 26.76, 28.03);
        return {
          pos: lerpV(V(-3.55, 1.3, -5.8), V(-3.7, 1.3, -6.1), k),
          tgt: V(-3.95, 1.01, -7.5),
          fov: 34,
        };
      },
      act: (_t: number, f: Film) => {
        f.put('hero', V(-4, 0, -7.5), 0.5, { expr: 'smug', arms: 'carry' });
        f.carry('hero', 5);
      },
    },
    {
      id: '20 static: store worker with clipboard at checkout watching a shopper',
      a: S(70), b: 0, move: 'static', set: 'store', look: STORE,
      cam: () => ({ pos: V(3.2, 1.5, 3.6), tgt: V(5, 0.69, 7.6), fov: 36 }),
      act: (_t: number, f: Film) => {
        f.put('worker', V(5, 0, 7.9), Math.PI, { expr: 'neutral', arms: 'hold' });
      },
    },
    {
      id: '21 ground_track: hero walks deeper into the chips aisle',
      a: S(74), b: 0, move: 'ground_track', set: 'store', look: STORE,
      cam: (t: number) => {
        const k = kOf(t, 30.0, 31.61);
        return {
          pos: lerpV(V(-2.5, 1.5, -1), V(-2.5, 1.5, -2), k),
          tgt: lerpV(V(-3, 1.2, -5), V(-3, 1.2, -6), k),
          fov: 42,
        };
      },
      act: (t: number, f: Film) => {
        const k = kOf(t, 30.0, 31.61);
        f.put('hero', lerpV(V(-3, 0, -5), V(-3, 0, -6.6), k), Math.PI, {
          arms: 'carry',
          walk: t * 1.7,
        });
        f.carry('hero', 5);
      },
    },
    {
      id: '22 macro_insert: basket filling with more packs, hands out of frame',
      a: S(79), b: 0, move: 'macro_insert', set: 'store', look: STORE, aperture: 0.03,
      cam: (t: number) => {
        const k = kOf(t, 31.61, 32.84);
        return {
          pos: lerpV(V(-3.2, 0.95, -4.6), V(-3.2, 0.9, -4.8), k),
          tgt: V(-3, 0.55, -7.02),
          fov: 34,
        };
      },
      act: (_t: number, f: Film) => {
        f.put('hero', V(-3, 0, -6.6), Math.PI, { arms: 'carry' });
        f.carry('hero', 5);
      },
    },
    {
      id: '23 crane_up: crane up over the aisles, corner signs far apart',
      a: S(81), b: 0, move: 'crane_up', set: 'store', look: STORE,
      cam: (t: number) => {
        const k = kOf(t, 32.84, 36.15);
        return {
          pos: lerpV(V(0, 4, 6), V(0, 16, 8), k),
          tgt: lerpV(V(0, 1, -4), V(0, 0, 0), k),
          fov: 50 + 20 * k,
        };
      },
    },
    {
      id: '24 macro_insert: milk carton tucked in the far corner',
      a: S(90), b: 0, move: 'macro_insert', set: 'store', look: STORE, aperture: 0.03,
      cam: (t: number) => {
        const k = kOf(t, 36.15, 37.09);
        return {
          pos: lerpV(V(-6, 1.25, -8.25), V(-6, 1.25, -8.35), k),
          tgt: V(-6, 1.16, -9.25),
          fov: 40,
        };
      },
      act: (_t: number, f: Film) => {
        f.prop('milk', V(-6, 1.218, -9.25), 0);
      },
    },
  ];
}
