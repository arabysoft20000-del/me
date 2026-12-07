import { Shot, V, S, kOf, lerpV, STORE, DOCK } from './shotKit';
import type { Film } from './film';

export function shotsC(): Shot[] {
  return [
    {
      id: '17 wide_establish: loading dock, truck backing in, crates filling the fridge back',
      a: S(61), b: 0, move: 'wide_establish', set: 'dock', look: DOCK,
      // round 18: high behind-right of the reversed truck, looking over it at the storeroom door; the brief's (62,2.5,-12)
      // candidate was measured first: the truck box hid the door and the driver, so it was not used
      cam: () => ({ pos: V(64.0, 8.5, -10), tgt: V(60.4, 1.6, -1.3), fov: 46 }), // high over the truck: المخزن sign faces camera (22 deg), whole; truck box ~24% of frame
      act: (t: number, f: Film) => {
        const tr = f.w.dock.getObjectByName('trolley');
        if (tr) tr.position.set(-0.95, 0, -1.5); // parked left of the ramp, as in shot 16
        // continuity with 16: the driver carries the crate on into the storeroom door
        const zd = -1.55 + 0.9 * kOf(t, 24.4, 25.63);
        f.put('driver', V(60.9, 0, zd), 0, { arms: 'carry', walk: (t - 24.4) * 1.5, expr: 'happy', mouth: 'grit' });
        f.prop('crate', V(60.9, 0.5, zd + 0.4), 0);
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
      // 20: at the till a shopper (townA) unloads a pile of things onto the belt; the worker behind the counter
      // looks straight at the shopper and the pile, smug. Low camera from inside the biscuit aisle so both faces
      // and the belt items sit above the caption box; the door sign stays out of frame.
      id: '20 static: store worker at the checkout watches a shopper unload a pile',
      a: S(70), b: 0, move: 'static', set: 'store', look: STORE,
      // round 18: camera over the shopper's right shoulder (from the end of the biscuit aisle, past the shelf run), the
      // worker faces it across the counter on a 25 cm cashier step, so his smug face sits clear above the till and pile.
      cam: () => ({ pos: V(2.9, 1.55, 3.3), tgt: V(4.75, 1.1, 7.6), fov: 40 }),
      act: (t: number, f: Film) => {
        const sp = V(3.65, 0, 6.3); // at the belt end, a shoulder in frame (OTS), not a wall of orange
        const wp = V(5.0, 0.25, 8.0); // behind the counter (z 6.5..7.5), feet hidden by it
        f.put('shopperA', sp, Math.atan2(wp.x - sp.x, wp.z - sp.z), { arms: 'point', hand: 'R', expr: 'happy', look: [0.3, 0.1] });
        const toShopper = Math.atan2(sp.x - wp.x, sp.z - wp.z);
        const toCam = Math.atan2(2.9 - wp.x, 3.3 - wp.z);
        const dYaw = Math.atan2(Math.sin(toCam - toShopper), Math.cos(toCam - toShopper));
        f.put('worker', wp, toShopper + 0.5 * dYaw, { expr: 'smug', arms: 'hips', look: [0.35, -0.45] });
        // the shopper's pile on the belt (belt top y 0.95; each item rests 8 mm above it)
        const k = kOf(t, 28.03, 28.6);
        f.prop('chips', V(4.2, 0.958 + 0.16, 6.78), -0.5);
        f.prop('biscuits', V(4.45, 0.958 + 0.09, 6.72), 0.35);
        f.prop('juice', V(4.18, 0.958 + 0.085 + 0.12 * (1 - k), 7.05), 0);
        f.prop('candy', V(4.62, 0.958 + 0.1, 6.75), -0.3);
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
      // 24: corner #1 — the milk lives in the back-left corner: both walls meet behind the fridge wall, sign on top
      id: '24 wide_establish: the milk corner, back left',
      a: S(90), b: 0, move: 'dolly_push_in', set: 'store', look: STORE,
      cam: (t: number) => {
        const k = kOf(t, 36.15, 37.09);
        return { pos: lerpV(V(-6.3, 1.7, -2.2), V(-6.3, 1.66, -2.6), k), tgt: V(-6.4, 1.15, -9.6), fov: 60 };
      },
    },
  ];
}
