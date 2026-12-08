import * as THREE from 'three';
import { Shot, V, S, kOf, lerpV, clamp, STORE, DOCK } from './shotKit';
import type { Film } from './film';
import { DOOR, DAIRY, STOREROOM_DOOR, TRUCK_REAR, DOCK_X } from './world';

// helper: eased path between two cam states over [a,b] (literal plan times)
type CamState = { pos: THREE.Vector3; tgt: THREE.Vector3; fov: number };
function camPath(a: number, b: number, c0: CamState, c1: CamState) {
  return (t: number) => {
    const k = kOf(t, a, b);
    return {
      pos: lerpV(c0.pos, c1.pos, k),
      tgt: lerpV(c0.tgt, c1.tgt, k),
      fov: c0.fov + (c1.fov - c0.fov) * k,
    };
  };
}

function heroPath(a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3) {
  return (t: number) => lerpV(p0, p1, kOf(t, a, b));
}

const yawOf = (dx: number, dz: number) => Math.atan2(dx, dz);

export function shotsB(): Shot[] {
  const shots: Shot[] = [];

  // 09 macro_insert: hand adds biscuit box (27 -> 11.98..12.84)
  {
    const a = 11.98, b = 12.84;
    const c0: CamState = { pos: V(3.0, 0.75, -2.4), tgt: V(3.0, 0.55, -3.58), fov: 32 };
    const c1: CamState = { pos: V(3.0, 0.75, -2.5), tgt: V(3.0, 0.55, -3.58), fov: 32 };
    const cam = camPath(a, b, c0, c1);
    shots.push({
      id: '09 macro_insert: hand adds a biscuit box to the carry',
      a: S(27), b: 0, move: 'macro_insert', set: 'store', look: STORE,
      aperture: 0.03,
      cam,
      act: (t: number, f: Film) => {
        f.put('hero', V(3, 0, -4), 0, { arms: 'carry', expr: 'happy', hand: 'R' });
        f.carry('hero', 2);
        f.hold('hero', 'biscuits', 'R');
      },
    });
  }

  // 10 ground_track: walk to dairy wall, arms getting full
  {
    const a = 12.84, b = 14.83;
    const cam = camPath(a, b,
      { pos: V(0, 1.5, -4), tgt: V(-4, 1.0, -8), fov: 42 },
      { pos: V(-0.5, 1.5, -4.5), tgt: V(-4, 1.0, -8), fov: 42 });
    const hp = heroPath(a, b, V(-2, 0, -6.5), V(-5.5, 0, -8.5));
    shots.push({
      id: '10 ground_track: hero walks to the dairy wall, arms getting full',
      a: S(29), b: 0, move: 'ground_track', set: 'store', look: STORE,
      cam,
      act: (t: number, f: Film) => {
        const p = hp(t);
        const yaw = yawOf(-3.5, -2);
        const ph = (t - a) * 1.7;
        f.put('hero', p, yaw, { arms: 'carry', walk: ph, expr: 'happy' });
        f.carry('hero', t < 13.6 ? 3 : 4);
      },
    });
  }

  // 11 macro_insert: five items in both mitts, sticker 5
  {
    const a = 14.83, b = 16.94;
    const cam = camPath(a, b,
      { pos: V(-3.15, 0.5, -5.55), tgt: V(-3.476, 0.46, -6.6), fov: 40 },
      { pos: V(-3.17, 0.5, -5.62), tgt: V(-3.476, 0.46, -6.6), fov: 40 });
    shots.push({
      id: '11 macro_insert: five items in both mitts, big sticker 5',
      a: S(35), b: 0, move: 'macro_insert', set: 'store', look: STORE,
      aperture: 0.03,
      cam,
      act: (t: number, f: Film) => {
        f.put('hero', V(-3.6, 0, -7), 0.3, { arms: 'carry', expr: 'shocked', hand: 'L' });
        f.carry('hero', 5);
        f.sticker(V(-3.33, 0.52, -6.43), 0.3);
      },
    });
  }

  // 12 ecu_face: confused at dairy wall
  {
    const a = 16.94, b = 17.75;
    const cam = camPath(a, b,
      { pos: V(-3.14, 1.03, -5.92), tgt: V(-4, 1.03, -7.5), fov: 28 },
      { pos: V(-3.14, 1.03, -5.92), tgt: V(-4, 1.03, -7.5), fov: 28 });
    shots.push({
      id: '12 ecu_face: hero confused face at the dairy wall',
      a: S(40), b: 0, move: 'ecu_face', set: 'store', look: STORE,
      cam,
      act: (t: number, f: Film) => {
        f.put('hero', V(-4, 0, -7.5), 0.5, { arms: 'carry', expr: 'worried', look: [0, 0.1] });
        f.carry('hero', 5);
      },
    });
  }

  // 13 wide_establish: what-if fridge by the door
  {
    const a = 17.75, b = 19.87;
    const cam = camPath(a, b,
      { pos: V(-0.5, 1.6, 4.5), tgt: V(1.2, 0.45, 9.0), fov: 46 },
      { pos: V(-0.5, 1.6, 4.5), tgt: V(1.2, 0.45, 9.0), fov: 46 });
    shots.push({
      id: '13 wide_establish: what-if milk fridge next to the entrance',
      a: S(43), b: 0, move: 'wide_establish', set: 'store', look: STORE,
      cam,
      act: (t: number, f: Film) => {
        f.whatIf(true);
        f.put('hero', V(-2.6, 0, 6.4), 0.2, { arms: 'carry', expr: 'smug' });
        f.carry('hero', 5);
      },
    });
  }

  // 14 static: hero raises one mitt at dairy wall, explaining
  {
    const a = 19.87, b = 20.99;
    const cam: (t: number) => CamState = () => ({
      pos: V(-2.5, 1.4, -5), tgt: V(-4, 0.89, -7.2), fov: 36,
    });
    shots.push({
      id: '14 static: hero raises one mitt at the dairy wall, explaining',
      a: S(47), b: 0, move: 'static', set: 'store', look: STORE,
      cam,
      act: (t: number, f: Film) => {
        f.put('hero', V(-4, 0, -7), 0, { arms: 'point', hand: 'R', expr: 'neutral', look: [0, 0.05] });
        f.carry('hero', 5);
      },
    });
  }

  // 15 crane_down: from tall fridges to storeroom door
  {
    const a = 20.99, b = 22.98;
    const cam = camPath(a, b,
      { pos: V(-3.2, 4, -3.5), tgt: V(-2, 1.6, -9.5), fov: 46 },
      { pos: V(-3.0, 2.6, -6.0), tgt: V(-1.5, 1.5, -10), fov: 46 });
    shots.push({
      id: '15 crane_down: crane down to the المخزن door beside the fridges',
      a: S(50), b: 0, move: 'crane_down', set: 'store', look: STORE,
      cam,
      act: (t: number, f: Film) => {
        f.put('hero', V(-2.5, 0, -1.5), 0.4, { arms: 'carry', expr: 'smug' });
        f.carry('hero', 5);
      },
    });
  }

  // 16 ground_track: the driver carries a milk crate off the truck ramp toward the open storeroom door (dock).
  // Round 18: seen 3/4 FRONT from just inside the door (camera backs up as he comes), so his face and the effort read;
  // the crate rides at his belly, above the caption box; the truck fills the background.
  {
    const a = 22.98, b = 24.4;
    shots.push({
      id: '16 ground_track: driver carries a milk crate from the truck to the storeroom',
      a: S(57), b: 0, move: 'ground_track', set: 'dock', look: DOCK, aperture: 0.2,
      cam: (t: number) => {
        const k = kOf(t, a, b);
        const zd = -2.6 + 0.9 * k;
        return { pos: V(60.1, 1.25, 0.9 + 0.3 * k), tgt: V(60.9, 0.56, zd), fov: 40 };
      },
      act: (t: number, f: Film) => {
        const k = kOf(t, a, b);
        const zd = -2.6 + 0.9 * k; // x 60.9: beside the ramp (x 59.45..60.55), never on it
        const tr = f.w.dock.getObjectByName('trolley');
        if (tr) tr.position.set(-0.95, 0, -1.5); // parked left of the ramp, out of his way (same spot in shot 17)
        const yaw = -0.12; // a touch toward the camera
        f.put('driver', V(60.9, 0, zd), yaw, {
          arms: 'carry', walk: (t - a) * 1.5, expr: 'angry', exprFrom: 'happy', exprK: 0.55, mouth: 'grit',
          sweat: 0.75, squash: 0.97, lean: -0.05, look: [0.15, 0.1],
        });
        f.prop('crate', V(60.9 + Math.sin(yaw) * 0.4, 0.5, zd + Math.cos(yaw) * 0.4), yaw); // rim at mitt height
      },
    });
  }

  return shots;
}
