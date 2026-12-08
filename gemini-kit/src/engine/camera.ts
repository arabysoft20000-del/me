// Ricks Clips camera system — calibrated directly from the 5-Short camera logs in STYLE.md:
// - 100% moving camera (never locked off)
// - Dual-frequency handheld wobble (2.2-2.4 Hz primary + 4.7-5.5 Hz harmonic, ~0.6% frame jitter, +/-0.4 deg roll)
// - Default push/pull rate ~6%/s, 9-frame dissolves (DISSOLVE_SEC = 9/30), 0.85s smooth camera joins (joinAt)
// - Ready-made 1-line presets (CAM_PRESETS) covering every move type observed across all 5 reference Shorts.
import * as THREE from 'three';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap } from './util';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Default dissolve duration for place changes: 9 frames at 30 fps (within Ricks Clips' measured 3-9f transitions). */
export const DISSOLVE_SEC = 9 / 30;

export interface Cam {
  pos: THREE.Vector3;
  tgt: THREE.Vector3;
  fov?: number;
  roll?: number;
}

/** Fast eased snap-zoom curve (quick acceleration, clean settle). */
export function easeSnap(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 4);
}

/** Straight camera move from p0 to p1 over [a, b]. */
export function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic): THREE.Vector3 {
  return p0.clone().lerp(p1, ease(remap(t, a, b)));
}

/** Quadratic Bezier curved camera move through a control point (room flights / crane arcs). */
export function bez(t: number, a: number, b: number, p0: THREE.Vector3, ctrl: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic): THREE.Vector3 {
  const u = ease(remap(t, a, b));
  const m = 1 - u;
  return p0.clone().multiplyScalar(m * m).addScaledVector(ctrl, 2 * m * u).addScaledVector(p1, u * u);
}

/** Slow gimbal drift so even steady shots stay 100% alive. */
export function drift(p: THREE.Vector3, t: number, k = 1): THREE.Vector3 {
  return p.clone().add(V(noise1(t * 0.62, 11) * 0.032 * k, noise1(t * 0.5, 12) * 0.022 * k, noise1(t * 0.56, 13) * 0.03 * k));
}

/** Calibrated Ricks Clips handheld micro-wobble (2.2-2.4 Hz + 4.7-5.5 Hz, ~0.6% frame jitter, +/-0.3-0.6 deg roll). */
export function handheld(c: Cam, t: number, k = 1): Cam {
  const d = Math.max(0.2, c.pos.distanceTo(c.tgt));
  const a = 0.0062 * k;
  const yaw = (noise1(t * 2.4, 21) + 0.6 * noise1(t * 5.5, 22)) * a;
  const pitch = (noise1(t * 2.2, 23) + 0.6 * noise1(t * 4.7, 24)) * a * 0.8;
  const fw = c.tgt.clone().sub(c.pos).normalize();
  const r = fw.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(fw).normalize();
  c.tgt = c.tgt.clone().addScaledVector(r, yaw * d).addScaledVector(u, pitch * d);
  c.roll = (c.roll ?? 0) + noise1(t * 1.25, 25) * 0.0065 * k;
  return c;
}

/** Decaying impact shake (for crashes, slams, explosions, or comic shocks). */
export function shake(c: Cam, t: number, t0: number, amp = 0.04, decay = 6): Cam {
  if (t < t0) return c;
  const dt = t - t0;
  const env = amp * Math.exp(-dt * decay);
  if (env < 0.0005) return c;
  c.pos = c.pos.clone().add(V(noise1(dt * 32, 31) * env, noise1(dt * 29, 32) * env, 0));
  c.roll = (c.roll ?? 0) + noise1(dt * 26, 33) * env * 0.45;
  return c;
}

/** Catmull-Rom continuous camera path through multiple timed keyframes. */
export function keyPath(keys: { t: number; pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number; roll?: number }[]): (t: number) => Cam {
  return (t: number): Cam => {
    if (t <= keys[0].t) return { pos: keys[0].pos.clone(), tgt: keys[0].tgt.clone(), fov: keys[0].fov ?? 48, roll: keys[0].roll ?? 0 };
    const last = keys[keys.length - 1];
    if (t >= last.t) return { pos: last.pos.clone(), tgt: last.tgt.clone(), fov: last.fov ?? 48, roll: last.roll ?? 0 };
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const k0 = keys[i];
    const k1 = keys[i + 1];
    const u = easeInOutSine(remap(t, k0.t, k1.t));
    return {
      pos: k0.pos.clone().lerp(k1.pos, u),
      tgt: k0.tgt.clone().lerp(k1.tgt, u),
      fov: lerp(k0.fov ?? 48, k1.fov ?? 48, u),
      roll: lerp(k0.roll ?? 0, k1.roll ?? 0, u),
    };
  };
}

export interface JoinableShot {
  id: string;
  a: number;
  b: number;
  dissolve?: boolean;
  cam: (t: number) => Cam;
  blur?: number;
  part?: (t: number) => JoinableShot;
  mix?: (t: number) => { A: JoinableShot; B: JoinableShot; k: number } | null;
}

/** Join two consecutive shots into one continuous camera flight centred on `at` (default blend = 0.85s). */
export function join<S extends JoinableShot>(A: S, B: S, at: number, blend = 0.85, lift = 0, turn = false): S {
  const cam = (t: number): Cam => {
    if (t <= at - blend / 2) return A.cam(t);
    if (t >= at + blend / 2) return B.cam(t);
    const k = easeInOutCubic(remap(t, at - blend / 2, at + blend / 2));
    const ca = A.cam(t);
    const cb = B.cam(t);
    const pos = ca.pos.clone().lerp(cb.pos, k);
    pos.y += lift * Math.sin(Math.PI * k);
    const da = ca.tgt.clone().sub(ca.pos);
    const db = cb.tgt.clone().sub(cb.pos);
    let tgt = ca.tgt.clone().lerp(cb.tgt, k);
    if (turn && da.angleTo(db) > 1.75) {
      const la = da.length();
      const lb = db.length();
      const ya = Math.atan2(da.x, da.z);
      let dy = Math.atan2(db.x, db.z) - ya;
      while (dy > Math.PI) dy -= 2 * Math.PI;
      while (dy < -Math.PI) dy += 2 * Math.PI;
      const yaw = ya + dy * k;
      const pitch = lerp(Math.asin(da.y / la), Math.asin(db.y / lb), k);
      tgt = pos.clone().add(V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(lerp(la, lb, k)));
    }
    return { pos, tgt, fov: lerp(ca.fov ?? 48, cb.fov ?? 48, k), roll: lerp(ca.roll ?? 0, cb.roll ?? 0, k) };
  };
  const mix = (t: number): { A: S; B: S; k: number } | null => {
    if (Math.abs(t - at) < blend / 2) return { A, B, k: easeInOutCubic(remap(t, at - blend / 2, at + blend / 2)) };
    const x = t < at ? A : B;
    return x.mix ? (x.mix(t) as { A: S; B: S; k: number } | null) : null;
  };
  const part = (t: number): S => {
    const x = t < at ? A : B;
    return x.part ? (x.part(t) as S) : x;
  };
  return { ...A, id: `${A.id} + ${B.id}`, b: B.b, dissolve: A.dissolve, cam, part, mix, blur: Math.max(A.blur ?? 2, B.blur ?? 2, 3) };
}

/** Join the shot whose id starts with `id` to the following shot in place. */
export function joinAt<S extends JoinableShot>(L: S[], id: string, at: number, blend = 0.85, lift = 0, turn = false): void {
  const i = L.findIndex((x) => x.id.startsWith(id));
  if (i < 0 || i + 1 >= L.length) throw new Error(`camera.joinAt: no shot "${id}" with a following shot`);
  L.splice(i, 2, join(L[i], L[i + 1], at, blend, lift, turn));
}

// ============================================================================
// READY-MADE RICKS CLIPS CAMERA PRESETS (every move type from the 5 logs)
// ============================================================================
export const CAM_PRESETS = {
  /** 0-3s opening hook: immediate energetic push-in toward the hero prop/character. */
  hookPushIn: (a: number, b: number, tgt: THREE.Vector3, fromOffset = V(0.45, 0.35, 3.8), toOffset = V(0.1, 0.12, 2.35), fov0 = 52, fov1 = 44) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, tgt.clone().add(fromOffset), tgt.clone().add(toOffset), easeOutCubic), t, 0.8),
      tgt: tgt.clone(),
      fov: lerp(fov0, fov1, easeInOutSine(remap(t, a, b))),
    }),

  /** Steady push-in at Ricks Clips' ~6%/s median zoom/dolly rate. */
  pushIn: (a: number, b: number, tgt: THREE.Vector3, startDist = 3.2, endDist = 2.25, elev = 0.25, side = 0.2, fov = 46) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, tgt.clone().add(V(side, elev, startDist)), tgt.clone().add(V(side * 0.7, elev * 0.8, endDist)), easeInOutSine), t, 0.7),
      tgt: tgt.clone(),
      fov,
    }),

  /** Steady pull-out revealing the surrounding room or crowd. */
  pullOut: (a: number, b: number, tgt: THREE.Vector3, startDist = 2.0, endDist = 3.6, elev = 0.2, side = -0.25, fov = 48) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, tgt.clone().add(V(side * 0.6, elev, startDist)), tgt.clone().add(V(side, elev + 0.35, endDist)), easeOutCubic), t, 0.75),
      tgt: tgt.clone(),
      fov,
    }),

  /** Smooth horizontal/depth room glide between two points of interest. */
  glideRoom: (a: number, b: number, pos0: THREE.Vector3, pos1: THREE.Vector3, tgt0: THREE.Vector3, tgt1: THREE.Vector3, fov = 48) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, pos0, pos1, easeInOutSine), t, 0.8),
      tgt: move(t, a, b, tgt0, tgt1, easeInOutSine),
      fov,
    }),

  /** Arc orbit around a subject or prop. */
  orbit: (a: number, b: number, tgt: THREE.Vector3, radius = 2.8, elev = 0.35, ang0 = -0.45, ang1 = 0.45, fov = 46) =>
    (t: number): Cam => {
      const ang = lerp(ang0, ang1, easeInOutSine(remap(t, a, b)));
      return {
        pos: drift(tgt.clone().add(V(Math.sin(ang) * radius, elev, Math.cos(ang) * radius)), t, 0.6),
        tgt: tgt.clone(),
        fov,
      };
    },

  /** Crane up (rising reveal from character/prop to high architecture or sky). */
  craneUp: (a: number, b: number, tgt0: THREE.Vector3, tgt1: THREE.Vector3, dist = 3.2, y0 = 0.9, y1 = 2.8, fov = 50) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, V(tgt0.x + 0.3, y0, tgt0.z + dist), V(tgt1.x - 0.15, y1, tgt1.z + dist * 1.15), easeInOutCubic), t, 0.6),
      tgt: move(t, a, b, tgt0, tgt1, easeInOutCubic),
      fov,
    }),

  /** Crane down (descending into an establishing scene). */
  craneDown: (a: number, b: number, tgt0: THREE.Vector3, tgt1: THREE.Vector3, dist = 3.8, y0 = 3.2, y1 = 1.4, fov = 52) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, V(tgt0.x + 0.5, y0, tgt0.z + dist), V(tgt1.x + 0.1, y1, tgt1.z + dist * 0.75), easeInOutCubic), t, 0.6),
      tgt: move(t, a, b, tgt0, tgt1, easeInOutCubic),
      fov: lerp(fov, fov - 6, easeInOutSine(remap(t, a, b))),
    }),

  /** Fast whip pan between two targets in the same space. */
  whipPan: (a: number, b: number, pos: THREE.Vector3, tgt0: THREE.Vector3, tgt1: THREE.Vector3, fov = 46) =>
    (t: number): Cam => {
      const u = easeSnap(remap(t, a, Math.min(b, a + 0.45)));
      return {
        pos: drift(pos, t, 0.9),
        tgt: tgt0.clone().lerp(tgt1, u),
        fov,
        roll: Math.sin(Math.PI * u) * 0.045,
      };
    },

  /** Curved Bezier fly-through between rooms or past foreground framing. */
  flyThrough: (a: number, b: number, p0: THREE.Vector3, ctrl: THREE.Vector3, p1: THREE.Vector3, tgt0: THREE.Vector3, tgt1: THREE.Vector3, fov = 50) =>
    (t: number): Cam => ({
      pos: bez(t, a, b, p0, ctrl, p1, easeInOutCubic),
      tgt: move(t, a, b, tgt0, tgt1, easeInOutSine),
      fov,
    }),

  /** Alive handheld holding shot (slight push/pull breath + continuous drift). */
  handheldDrift: (a: number, b: number, pos: THREE.Vector3, tgt: THREE.Vector3, fov = 44) =>
    (t: number): Cam => {
      const breathe = Math.sin((t - a) * 1.4) * 0.08;
      const dir = tgt.clone().sub(pos).normalize();
      return { pos: drift(pos.clone().addScaledVector(dir, breathe), t, 1.15), tgt: tgt.clone(), fov };
    },

  /** Punchy snap zoom on a comic shock or reveal beat. */
  snapZoom: (a: number, b: number, pos: THREE.Vector3, tgt: THREE.Vector3, fov0 = 48, fov1 = 30, dur = 0.28) =>
    (t: number): Cam => {
      const u = easeSnap(remap(t, a, Math.min(b, a + dur)));
      return {
        pos: drift(pos, t, 0.8),
        tgt: tgt.clone(),
        fov: lerp(fov0, fov1, u),
        roll: Math.sin(Math.PI * u) * 0.015,
      };
    },

  /** Closing pull-back and gentle rise to the end of the Short. */
  endPullBack: (a: number, b: number, tgt: THREE.Vector3, startOffset = V(0.3, 0.2, 2.4), endOffset = V(0.6, 1.1, 4.6), fov = 48) =>
    (t: number): Cam => ({
      pos: drift(move(t, a, b, tgt.clone().add(startOffset), tgt.clone().add(endOffset), easeOutCubic), t, 0.65),
      tgt: tgt.clone().add(V(0, lerp(0, 0.35, remap(t, a, b)), 0)),
      fov,
    }),
};
