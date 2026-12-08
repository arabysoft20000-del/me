// The starter film: one place, one actor, four shots (the first two joined into one camera move), 8.5 s, in a day
// look and a night look (StarterDay and StarterNight run this same file). A TEMPLATE to start a new film from: the machinery is the worked example's
// (films/mill/film.ts) cut to the minimum; the place, the actor and the shots are placeholders.
// Change for your story (marked YOURS): W (your words), the cast in the constructor, the shot list, and the light
// in looks.ts and the sets in world.ts.
// Keep: the Shot fields, the camera helpers, join(), frame()'s motion blur and dissolves, the ink pass and the grade.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, rng, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, LAMP, MARK, MOON_SKY, World } from './world';
import { EnvKind, Look, LOOKS, Mode, skyLight, TRIM } from './looks';
import words from './words.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = 9 / 30; // a dissolve's length: 9 frames (mill round 94: the reference's are 5 to 9)
/** fov is vertical, in degrees. A 9x16 frame is 0.56 as wide as it is tall: line things up in depth, not side by side. */
export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number; roll?: number }

// ---------------------------------------------------------------- shots
export interface Shot {
  id: string; // a name you'll recognise in the logs
  a: number; // start and end, seconds: always from W
  b: number;
  dissolve?: boolean; // comes in on a dissolve of D (else a cut): keep them for changes of place
  look: Look;
  cam: (t: number) => Cam;
  act?: (t: number, f: Film) => void; // place the cast (f.put) and move anything that moves
  blur?: number; // motion-blur subframes at quality 1 (default 2, raised on fast moves)
  shutter?: number; // in frames; unset = adaptive (blur only on fast moves)
  shutterMax?: number; // a ceiling on the adaptive shutter: a face stays readable through a fast move
  grade?: (t: number) => Partial<Grade>; // on top of the look's grade
  aperture?: number; // depth of field (0, the default, is off); the focus is where the camera aims
  hand?: number; // the handheld wobble's strength (1 = default, 0 = locked off)
  focus?: (t: number) => number; // a focus distance override, metres
  part?: (t: number) => Shot; // set by join(): the part on screen at t, for its look, action, lens and handheld
  mix?: (t: number) => { A: Shot; B: Shot; k: number } | null; // set by join(): inside the move, both parts and how far along
}

// ---------------------------------------------------------------- joins: two shots as one camera move
// The reference's cut rate is usually far under one cut per line (the worked example's reference 5.5 to 21 a minute;
// a starter film that cuts on every line measured 36). A join turns a cut into a camera move: shot A until `at`, then
// a move of `blend` seconds into shot B, the cast switching to B's places at `at`, inside the move's motion blur.
// What reverse-video's cut detector still counts as a cut (all found by measuring, none visible on stills):
// - a move under about 0.7 s (a 0.3 s whip measured as a hard cut): keep `blend` at 0.7 to 1.4 s;
// - the light switching in one frame inside a smooth move: here the whole look blends inside the move (every light,
//   the cast's tint, the fog, bloom, depth of field and the grade), so give each shot its own look freely;
// - someone vanishing in front of the lens when the cast switch: put the same people in both shots, or keep the
//   path clear of them (`lift` cranes the camera over heads on the way);
// - a camera that turns 100 degrees or more: a slid aim point passes under the lens and the move looks at the floor;
//   `turn` turns the camera on the short arc instead. Only where the aims are far apart: turning every join made
//   more hard cuts, not fewer.
// Check a join on the measured render (scripts/cutspots.py on its work folder, or the detector's cut list), never on
// stills: three rounds of a test film "passed" on stills a few frames apart and the detector still counted the cut.
/** Two shots as one camera move into B, centred on `at` (seconds, from W). */
function join(A: Shot, B: Shot, at: number, blend = 0.9, lift = 0, turn = false): Shot {
  const cam = (t: number): Cam => {
    if (t <= at - blend / 2) return A.cam(t);
    if (t >= at + blend / 2) return B.cam(t);
    const k = easeInOutCubic(remap(t, at - blend / 2, at + blend / 2));
    const ca = A.cam(t);
    const cb = B.cam(t);
    const pos = ca.pos.clone().lerp(cb.pos, k);
    pos.y += lift * Math.sin(Math.PI * k); // a crane over heads on the way
    const da = ca.tgt.clone().sub(ca.pos);
    const db = cb.tgt.clone().sub(cb.pos);
    let tgt = ca.tgt.clone().lerp(cb.tgt, k);
    if (turn && da.angleTo(db) > 1.75) {
      // yaw on the short arc, pitch and aim distance, from the moving camera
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
    return { pos, tgt, fov: lerp(ca.fov ?? 50, cb.fov ?? 50, k), roll: lerp(ca.roll ?? 0, cb.roll ?? 0, k) };
  };
  const mix = (t: number): { A: Shot; B: Shot; k: number } | null => {
    if (Math.abs(t - at) < blend / 2) return { A, B, k: easeInOutCubic(remap(t, at - blend / 2, at + blend / 2)) };
    const x = t < at ? A : B;
    return x.mix ? x.mix(t) : null;
  };
  // a joined shot can join again: part and mix look inside
  const part = (t: number): Shot => {
    const x = t < at ? A : B;
    return x.part ? x.part(t) : x;
  };
  return { ...A, id: `${A.id} + ${B.id}`, b: B.b, dissolve: A.dissolve, cam, part, mix, blur: Math.max(A.blur ?? 2, B.blur ?? 2, 3) };
}
/** Join the shot whose id starts with `id` to the one after it, in place. */
function joinAt(L: Shot[], id: string, at: number, blend = 0.9, lift = 0, turn = false) {
  const i = L.findIndex((x) => x.id.startsWith(id));
  if (i < 0 || i + 1 >= L.length) throw new Error(`starter: no shot "${id}" with a shot after it to join`);
  L.splice(i, 2, join(L[i], L[i + 1], at, blend, lift, turn));
}

// ---------------------------------------------------------------- camera helpers. mill also has bez (a curved move),
// keyPath (one camera through many keyframes) and shake (impacts): copy them from films/mill/film.ts as you need them
/** A straight move from p0 to p1 between times a and b. */
function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic) {
  return p0.clone().lerp(p1, ease(remap(t, a, b)));
}
/** A slow gimbal drift: a little life in a camera that would otherwise sit still. */
function drift(p: THREE.Vector3, t: number, k = 1) {
  return p.clone().add(V(noise1(t * 0.6, 11) * 0.03 * k, noise1(t * 0.5, 12) * 0.02 * k, noise1(t * 0.55, 13) * 0.03 * k));
}
/** Handheld: a small aim and roll wobble at 2 to 6 Hz, the same angle near or far. renderShot applies it to every
 *  shot at the shot's `hand` (mill: the reference's frame-to-frame jitter is 0.5 to 2.5% of the frame's width). */
function handheld(c: Cam, t: number, k = 1) {
  const d = c.pos.distanceTo(c.tgt);
  const a = 0.006 * k;
  const yaw = (noise1(t * 2.4, 21) + 0.6 * noise1(t * 5.5, 22)) * a;
  const pitch = (noise1(t * 2.2, 23) + 0.6 * noise1(t * 4.7, 24)) * a * 0.8;
  const fw = c.tgt.clone().sub(c.pos).normalize();
  const r = fw.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(fw).normalize();
  c.tgt = c.tgt.clone().addScaledVector(r, yaw * d).addScaledVector(u, pitch * d);
  c.roll = (c.roll ?? 0) + noise1(t * 1.2, 25) * 0.005 * k;
  return c;
}

// ---------------------------------------------------------------- the word times we cut on (YOURS: your words)
const WORDS = words as Word[];
/** When the nth saying of a word starts, in words.json. It throws if the word isn't there: after a new script or take,
 *  fix W and every shot follows (each shot's a, b and action times come from W, never from raw seconds). */
function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`starter: "${w}" (#${n}) is not in words.json: update W in film.ts`);
  return hit.s;
}
/** When the nth saying of a word ends, in words.json (for a shot's b). */
function atEnd(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`film: "${w}" (#${n}) is not in words.json`);
  return hit.e;
}
const W = {
  open: 0,
  end: WORDS[WORDS.length - 1].e + 0.45, // the film ends 0.45 s after the last word
};
export const DURATION = W.end;

/** Lip sync on the words (mill's viseme): a new mouth shape every 2 frames inside a word (1 closed smile, 2 small open,
 *  3 teeth, 4 "O"), a closed smile between. Only for a character saying the words; a narrator off screen needs none. */
function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

const HEAD = MARK.clone().add(V(0, 1.24, 0)); // the host's face: a 1.5 m actor's head centre is at 0.82 of his height
const WALK_TO = V(1.75, 0, 2.05); // where he walks to in shot 3, towards the lamp post

/** The shot list (YOURS), written once for both looks. A film with one look drops L and names its looks directly. */
function shots(L: Look): Shot[] {
  const S: Shot[] = [
    {
      // wide: Man walks in through the supermarket entrance, glass doors sliding, bright aisles ahead
      id: 's1: wide',
      a: W.open, b: atEnd('بس:', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, W.open, atEnd('بس:', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, W.open, atEnd('بس:', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, W.open, atEnd('بس:', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, W.open, atEnd('بس:', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // macro: Close-up of a hand lifting a milk carton from the chilled shelf
      id: 's2: macro',
      a: at('بس:', 0), b: atEnd('لبن.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('بس:', 0), atEnd('لبن.', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('بس:', 0), atEnd('لبن.', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('بس:', 0), atEnd('لبن.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: He walks the aisle scanning shelves, the carton missing from where it belongs
      id: 's3: track',
      a: at('لبن.', 0), b: atEnd('الباب.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('لبن.', 0), atEnd('الباب.', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('لبن.', 0), atEnd('الباب.', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('لبن.', 0), atEnd('الباب.', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('لبن.', 0), atEnd('الباب.', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // push_in: Camera pushes down the long aisle to the far back corner where the milk sits alone
      id: 's4: push_in',
      a: at('الباب.', 0), b: atEnd('خالص.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('الباب.', 0), atEnd('خالص.', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('الباب.', 0), atEnd('خالص.', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('الباب.', 0), atEnd('خالص.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // track: He turns and walks the length of the store, feet moving past shelves
      id: 's5: track',
      a: at('خالص.', 0), b: atEnd('عدّيت', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('خالص.', 0), atEnd('عدّيت', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('خالص.', 0), atEnd('عدّيت', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('خالص.', 0), atEnd('عدّيت', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('خالص.', 0), atEnd('عدّيت', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // low_tilt_up: He passes the chip shelves and reaches up, hand closing on a bag
      id: 's6: low_tilt_up',
      a: at('عدّيت', 0), b: atEnd('وخدت', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('عدّيت', 0), atEnd('وخدت', 0), V(-1.9, 0.45, 5.0), V(-1.4, 0.5, 4.7), easeInOutSine), tgt: move(t, at('عدّيت', 0), atEnd('وخدت', 0), MARK.clone().add(V(0, 1.7, 0)), LAMP.clone().setY(2.2), easeInOutSine), fov: lerp(54, 54, easeInOutSine(remap(t, at('عدّيت', 0), atEnd('وخدت', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'smirk', arms: 'point', turn: 0.3 }),
    },
    {
      // macro: Hand yanks a plastic bag off the roll and snaps it open
      id: 's7: macro',
      a: at('وخدت', 0), b: atEnd('البسكوت...', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وخدت', 0), atEnd('البسكوت...', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('وخدت', 0), atEnd('البسكوت...', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('وخدت', 0), atEnd('البسكوت...', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: She walks past the biscuit shelf and swings a box into the bag
      id: 's8: track',
      a: at('البسكوت...', 0), b: atEnd('ولما', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('البسكوت...', 0), atEnd('ولما', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('البسكوت...', 0), atEnd('ولما', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('البسكوت...', 0), atEnd('ولما', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('البسكوت...', 0), atEnd('ولما', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // wide: Wide of the dairy aisle as she walks up to the milk fridge
      id: 's9: wide',
      a: at('ولما', 0), b: atEnd('كان', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('ولما', 0), atEnd('كان', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('ولما', 0), atEnd('كان', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('ولما', 0), atEnd('كان', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('ولما', 0), atEnd('كان', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // macro: Close on five items bunched in her hand as her thumb counts them off
      id: 's10: macro',
      a: at('كان', 0), b: atEnd('طب', 0), look: L,
      dissolve: false,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('كان', 0), atEnd('طب', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('كان', 0), atEnd('طب', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('كان', 0), atEnd('طب', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // push_in: Push in on the milk fridge sitting far from the entrance door
      id: 's11: push_in',
      a: at('طب', 0), b: atEnd('ويريحونا؟', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('طب', 0), atEnd('ويريحونا؟', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('طب', 0), atEnd('ويريحونا؟', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('طب', 0), atEnd('ويريحونا؟', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // close_face: She turns to camera, eyebrows up, and shrugs the question at us
      id: 's12: close_face',
      a: at('ويريحونا؟', 0), b: atEnd('أول', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('ويريحونا؟', 0), atEnd('أول', 0), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('ويريحونا؟', 0), atEnd('أول', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('ويريحونا؟', 0), atEnd('أول', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // wide: Back alley of a market, a row of tall refrigerators, a worker in a blue apron walks past t
      id: 's13: wide',
      a: at('أول', 0), b: atEnd('التلاجات', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('أول', 0), atEnd('التلاجات', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('أول', 0), atEnd('التلاجات', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('أول', 0), atEnd('التلاجات', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('أول', 0), atEnd('التلاجات', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // track: Camera tracks right along the big refrigerator units toward a warehouse door, a porter pus
      id: 's14: track',
      a: at('التلاجات', 0), b: atEnd('اللي', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('التلاجات', 0), atEnd('اللي', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('التلاجات', 0), atEnd('اللي', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('التلاجات', 0), atEnd('اللي', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('التلاجات', 0), atEnd('اللي', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // low_tilt_up: Tilt up the warehouse wall behind the fridges, a delivery truck rolls into frame and stops
      id: 's15: low_tilt_up',
      a: at('اللي', 0), b: atEnd('تفضّي', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('اللي', 0), atEnd('تفضّي', 0), V(-1.9, 0.45, 5.0), V(-1.4, 0.5, 4.7), easeInOutSine), tgt: move(t, at('اللي', 0), atEnd('تفضّي', 0), MARK.clone().add(V(0, 1.7, 0)), LAMP.clone().setY(2.2), easeInOutSine), fov: lerp(54, 54, easeInOutSine(remap(t, at('اللي', 0), atEnd('تفضّي', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'smirk', arms: 'point', turn: 0.3 }),
    },
    {
      // wide: Loading bay, workers walk crates off the truck and load new ones back on in a steady loop
      id: 's16: wide',
      a: at('تفضّي', 0), b: atEnd('وده', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('تفضّي', 0), atEnd('وده', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('تفضّي', 0), atEnd('وده', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('تفضّي', 0), atEnd('وده', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('تفضّي', 0), atEnd('وده', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // close_face: Close on the narrator's face, he nods once and tilts his head as he speaks, eyes narrowing
      id: 's17: close_face',
      a: at('وده', 0), b: atEnd('الحكاية.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وده', 0), atEnd('الحكاية.', 0), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('وده', 0), atEnd('الحكاية.', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('وده', 0), atEnd('الحكاية.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // push_in: Shop fronts across the street, a shopkeeper steps out and peers toward the bay as the came
      id: 's18: push_in',
      a: at('الحكاية.', 0), b: atEnd('كل', 0), look: L,
      dissolve: false,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('الحكاية.', 0), atEnd('كل', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('الحكاية.', 0), atEnd('كل', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('الحكاية.', 0), atEnd('كل', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // wide: Woman pushes a cart deeper down the aisle, shelves towering on both sides as she keeps wal
      id: 's19: wide',
      a: at('كل', 0), b: atEnd('جوه،', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('كل', 0), atEnd('جوه،', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('كل', 0), atEnd('جوه،', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('كل', 0), atEnd('جوه،', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('كل', 0), atEnd('جوه،', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // push_in: Camera pushes in on the cart as groceries pile higher with every step she takes
      id: 's20: push_in',
      a: at('جوه،', 0), b: atEnd('أكتر.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('جوه،', 0), atEnd('أكتر.', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('جوه،', 0), atEnd('أكتر.', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('جوه،', 0), atEnd('أكتر.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // track: Two workers wheel crates of daily essentials toward the back of the store, tracking alongs
      id: 's21: track',
      a: at('أكتر.', 0), b: atEnd('الكل', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('أكتر.', 0), atEnd('الكل', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('أكتر.', 0), atEnd('الكل', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('أكتر.', 0), atEnd('الكل', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('أكتر.', 0), atEnd('الكل', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // crane_down: Crane down over a long empty aisle ending at one distant corner shelf
      id: 's22: crane_down',
      a: at('الكل', 0), b: atEnd('نقطة.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('الكل', 0), atEnd('نقطة.', 0), V(3.5, 4.2, 9.0), V(2.0, 1.0, 6.0), easeInOutSine), tgt: move(t, at('الكل', 0), atEnd('نقطة.', 0), MARK.clone().add(V(0, 1.8, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(46, 50, easeInOutSine(remap(t, at('الكل', 0), atEnd('نقطة.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'hips', turn: 0.3 }),
    },
    {
      // wide: Wide of the dairy corner: milk cartons stacked alone in a far aisle, shopper walking towar
      id: 's23: wide',
      a: at('نقطة.', 0), b: atEnd('العيش', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('نقطة.', 0), atEnd('العيش', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('نقطة.', 0), atEnd('العيش', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('نقطة.', 0), atEnd('العيش', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('نقطة.', 0), atEnd('العيش', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // wide: Wide of a second corner: bread loaves on a shelf at the opposite end, shopper crossing the
      id: 's24: wide',
      a: at('العيش', 0), b: atEnd('البيض', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('العيش', 0), atEnd('البيض', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('العيش', 0), atEnd('البيض', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('العيش', 0), atEnd('البيض', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // wide: Wide of a third corner: eggs on a shelf across the store, cart rolling into frame
      id: 's25: wide',
      a: at('البيض', 0), b: atEnd('تالت.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('البيض', 0), atEnd('تالت.', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('البيض', 0), atEnd('تالت.', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('البيض', 0), atEnd('تالت.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // close_face: Close on her face, eyes scanning the three far corners, jaw tightening
      id: 's26: close_face',
      a: at('تالت.', 0), b: atEnd('في', 6), look: L,
      dissolve: false,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('تالت.', 0), atEnd('في', 6), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('تالت.', 0), atEnd('في', 6), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('تالت.', 0), atEnd('في', 6)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // wide: Camera tracks a young man down the middle of the supermarket aisle, shelves sliding past o
      id: 's27: wide',
      a: at('في', 6), b: atEnd('رف.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('في', 6), atEnd('رف.', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('في', 6), atEnd('رف.', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('في', 6), atEnd('رف.', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('في', 6), atEnd('رف.', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // close_face: He glances sideways and breaks into a small, easy smile, shoulders loose, nobody watching 
      id: 's28: close_face',
      a: at('رف.', 0), b: atEnd('عليك.', 0), look: L,
      dissolve: false,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('رف.', 0), atEnd('عليك.', 0), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('رف.', 0), atEnd('عليك.', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('رف.', 0), atEnd('عليك.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // crane_up: Crane up over the shop floor as a painted line on the tiles snakes from the door toward th
      id: 's29: crane_up',
      a: at('عليك.', 0), b: atEnd('الطريق...', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('عليك.', 0), atEnd('الطريق...', 0), V(2.0, 1.0, 6.0), V(3.5, 4.2, 9.0), easeInOutSine), tgt: move(t, at('عليك.', 0), atEnd('الطريق...', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.8, 0)), easeInOutSine), fov: lerp(50, 46, easeInOutSine(remap(t, at('عليك.', 0), atEnd('الطريق...', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'laugh', arms: 'up', turn: 0.3 }),
    },
    {
      // track: Track low behind his feet as he follows the painted line, one step after another.
      id: 's30: track',
      a: at('الطريق...', 0), b: atEnd('مشيته.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('الطريق...', 0), atEnd('مشيته.', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('الطريق...', 0), atEnd('مشيته.', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('الطريق...', 0), atEnd('مشيته.', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('الطريق...', 0), atEnd('مشيته.', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // push_in: Push in on the glass door as he steps back through it, hand closing on the handle.
      id: 's31: push_in',
      a: at('مشيته.', 0), b: atEnd('عشان', 2), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('مشيته.', 0), atEnd('عشان', 2), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('مشيته.', 0), atEnd('عشان', 2), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('مشيته.', 0), atEnd('عشان', 2)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // macro: Macro on one carton of milk in his hand, condensation beading on the plastic as he lifts i
      id: 's32: macro',
      a: at('عشان', 2), b: atEnd('بصّ', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('عشان', 2), atEnd('بصّ', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('عشان', 2), atEnd('بصّ', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('عشان', 2), atEnd('بصّ', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // macro: Close-up of an open palm turning slowly toward the light, fingers spreading
      id: 's33: macro',
      a: at('بصّ', 0), b: atEnd('وإنت', 2), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('بصّ', 0), atEnd('وإنت', 2), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('بصّ', 0), atEnd('وإنت', 2), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('بصّ', 0), atEnd('وإنت', 2)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // wide: The character walks away through a bright doorway, hand raised, matching the opening frame
      id: 's34: wide',
      a: at('وإنت', 2), b: W.end, look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وإنت', 2), W.end, V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('وإنت', 2), W.end, V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('وإنت', 2), W.end))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('وإنت', 2), W.end));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
  ];
  // the wide flies into the close-up instead of cutting: one camera move of 0.9 s centred on "Replace"
  return S;
}

/** Blend two looks (or grades) k of the way from a to b: numbers, number arrays, '#rrggbb' colours and Vector3s blend,
 *  plain objects (the sky) blend field by field, everything else (envKind, the shadow box) switches at halfway. */
function blendObj(a: object, b: object, k: number): object {
  const A = a as Record<string, unknown>;
  const B = b as Record<string, unknown>;
  const o: Record<string, unknown> = { ...(k < 0.5 ? A : B) };
  for (const key of Object.keys(B)) {
    const x = A[key];
    const y = B[key];
    if (typeof x === 'number' && typeof y === 'number') o[key] = lerp(x, y, k);
    else if (Array.isArray(x) && Array.isArray(y) && key !== 'shadow') o[key] = y.map((v: number, i: number) => lerp(x[i] as number, v, k));
    else if (typeof x === 'string' && typeof y === 'string' && /^#[0-9a-f]{6}$/i.test(x) && /^#[0-9a-f]{6}$/i.test(y)) o[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    else if (x instanceof THREE.Vector3 && y instanceof THREE.Vector3) o[key] = x.clone().lerp(y, k).normalize();
    else if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x) && !(x instanceof THREE.Vector3)) o[key] = blendObj(x, y, k);
  }
  return o;
}

// ---------------------------------------------------------------- the film
type Who = 'host'; // YOURS: one name per character

export class Film {
  core: Core;
  scene = new THREE.Scene();
  world: World;
  sky = new Sky();
  cast: Record<Who, Actor>;
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  fog = new THREE.FogExp2('#000000', 0.01);
  env: Record<EnvKind, THREE.Texture>;
  readonly shots: Shot[];
  private trim: Partial<Grade>;
  private placed = new Set<Who>();
  private redraw = true;
  private curT = 0;
  private probeCams = [new THREE.PerspectiveCamera(), new THREE.PerspectiveCamera()];

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, mode: Mode) {
    return new Film(canvas, o, mode);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, mode: Mode) {
    this.core = new Core(canvas, o);
    this.shots = shots(LOOKS[mode]);
    this.trim = TRIM[mode];
    this.env = skyLight(this.core.renderer);
    const s = this.scene;
    s.fog = this.fog;
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(4096, 4096);
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.sky.mat.uniforms.uMoonDir.value.copy(MOON_SKY);
    this.world = buildWorld(s);
    // YOURS: the cast. Design your own (engine.md, "The cast"): colours, hat, hair, height, extras and a seed
    this.cast = {
      host: new Actor({ body: '#3f8a6a', shirt: '#f3efe6', hat: 'flatcap', hatColor: '#6a3e5e', hair: '#c9844a', scarf: '#f2b33c', scarfDots: '#fff4d8', blush: true, height: 1.5, seed: 31 }),
    };
    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s); // last: every mesh built so far gets its normal material for the ink pass
  }

  /** Place a character with its feet at p, facing the camera, in a Pose (engine/cast.ts: face, arms, turn, walk, talk). */
  put(who: Who, p: THREE.Vector3, pose: Pose, flip = false) {
    const a = this.cast[who];
    a.place(p.x, p.y, p.z, this.core.camera, flip);
    if (this.redraw) a.draw(this.alive(who, pose)); // drawn once a frame, not per motion-blur subframe
    this.placed.add(who);
  }

  /** Nobody is ever still: a slow sway, breathing and a blink every 3.2 s, each actor on his own phase. */
  private alive(who: Who, pose: Pose): Pose {
    const T = this.curT;
    const ph = 1.7 * (Object.keys(this.cast).indexOf(who) + 1);
    const closed = pose.face === 'laugh' || pose.face === 'sleepy' || pose.face === 'blow';
    return {
      ...pose,
      tilt: (pose.tilt ?? 0) + 0.05 * Math.sin(T * 1.6 + ph) + 0.02 * Math.sin(T * 3.3 + 2 * ph),
      lean: (pose.lean ?? 0) + 0.02 * Math.sin(T * 1.05 + 3 * ph),
      bob: (pose.bob ?? 0) + 2.5 * Math.sin(T * 2.3 + ph),
      blink: pose.blink || (!closed && (T + ph * 0.61) % 3.2 < 0.09),
    };
  }

  /** The shots on screen at t and their weights (two during a dissolve). */
  private shotsAt(t: number): [Shot, number][] {
    const out: [Shot, number][] = [];
    const S = this.shots;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      const inD = s.dissolve ? D / 2 : 0;
      const outD = S[i + 1]?.dissolve ? D / 2 : 0;
      if (t < s.a - inD || t >= s.b + outD) continue;
      let w = 1;
      if (inD > 0 && t < s.a + inD) w = remap(t, s.a - inD, s.a + inD);
      if (outD > 0 && t > s.b - outD) w = Math.min(w, 1 - remap(t, s.b - outD, s.b + outD));
      if (w > 0.001) out.push([s, w]);
    }
    if (!out.length) out.push([S[S.length - 1], 1]);
    return out;
  }

  private setLook(look: Look, cam: Cam) {
    const s = this.scene;
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemi;
    s.environment = this.env[look.envKind];
    s.environmentIntensity = look.env;
    this.key.color.set(look.keyColor);
    this.key.intensity = look.key;
    const [cx, cz, half] = look.shadow;
    this.key.target.position.set(cx, 0, cz);
    this.key.position.set(cx, 0, cz).addScaledVector(look.keyDir, 60);
    const sc = this.key.shadow.camera;
    if (sc.right !== half) {
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.updateProjectionMatrix();
    }
    this.fog.color.set(look.fog);
    this.fog.density = look.fogDensity;
    const u = this.sky.mat.uniforms;
    const k = look.sky;
    u.uTop.value.set(k.top);
    u.uHorizon.value.set(k.horizon);
    u.uBottom.value.set(k.bottom);
    u.uCloudCol.value.set(k.cloudCol);
    [u.uClouds.value, u.uStars.value, u.uMoon.value, u.uBands.value, u.uRanges.value] = [k.clouds, k.stars, k.moon, k.bands, 0];
    this.sky.mesh.position.copy(cam.pos); // the dome follows the camera: it's at infinity
    // the set's practicals (YOURS: whatever your set lights up)
    const w = this.world;
    w.lampLight.intensity = 10 * look.lamp; // decay 2 (world.ts): it pools on the wall and the cobbles, the rest stays blue
    w.lampGlass.emissiveIntensity = 3.2 * look.lamp;
    w.windowGlass.emissiveIntensity = 1.3 * look.lamp;
    w.windowGlass.color.set(look.lamp > 0 ? '#2a2420' : '#6a7480'); // at night the room glows; by day it's dim glass
    for (const a of Object.values(this.cast)) {
      (a.colorMat.uniforms.uTint.value as THREE.Color).setRGB(...look.tint);
      (a.colorMat.uniforms.uRim.value as THREE.Color).setRGB(0, 0, 0); // a warm rim from a fire (mill's blast): off
    }
  }

  /** Point a camera along a Cam (the film's camera, or a probe for the shutter). */
  private aim(q: THREE.PerspectiveCamera, c: Cam) {
    q.fov = c.fov ?? 50;
    q.updateProjectionMatrix();
    q.position.copy(c.pos);
    q.up.set(0, 1, 0);
    q.lookAt(c.tgt);
    if (c.roll) q.rotateZ(c.roll);
    q.updateMatrixWorld();
  }

  /** How far the picture moves over the shutter, in output pixels: the most-moving of 27 probe points 2.5, 5 and 15 m
   *  out along the frame's rays (mill round 64). Drives the adaptive shutter and the number of subframes. */
  private shutterPx(shot: Shot, t0: number, t1: number) {
    const { W: w, H } = this.core;
    const [a, b] = this.probeCams;
    for (const [q, tt] of [[a, t0], [b, t1]] as [THREE.PerspectiveCamera, number][]) {
      q.aspect = w / H;
      this.aim(q, handheld(shot.cam(tt), tt, shot.hand ?? 1));
    }
    let px = 0;
    for (const nx of [-0.8, 0, 0.8])
      for (const ny of [-0.8, 0, 0.8])
        for (const d of [2.5, 5, 15]) {
          const v = V(nx, ny, 0.5).unproject(a).sub(a.position).normalize().multiplyScalar(d).add(a.position);
          const p0 = v.clone().project(a);
          const p1 = v.clone().project(b);
          if (Math.abs(p1.z) <= 1) px = Math.max(px, Math.hypot(((p1.x - p0.x) * w) / 2, ((p1.y - p0.y) * H) / 2));
        }
    return px;
  }

  private renderShot(shot: Shot, t: number, weight: number) {
    // a thumbnail can set its own fixed camera (Film.tsx's `thumbCam` prop); unset for the film
    const tc = (globalThis as { __thumbCam?: { pos: number[]; tgt: number[]; fov: number } | null }).__thumbCam;
    // a joined shot: the part on screen for the action, lens and handheld; inside the move, the two looks blended
    const bl = this.blendAt(shot, t);
    const p: Shot = { ...(shot.part ? shot.part(t) : shot), look: bl.look, aperture: bl.aperture };
    const cam = tc ? { pos: V(tc.pos[0], tc.pos[1], tc.pos[2]), tgt: V(tc.tgt[0], tc.tgt[1], tc.tgt[2]), fov: tc.fov } : handheld(shot.cam(t), t, p.hand ?? 1);
    this.aim(this.core.camera, cam); // before act: put() turns the cast to face this camera
    this.placed.clear();
    this.curT = t;
    p.act?.(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = t; // the clouds drift
    this.setLook(p.look, cam);
    this.scene.updateMatrixWorld();
    // Shadow-dots workaround (film-local, until it lands in core.ts): the
    // three.js AO denoise uses Math.random, so seed it for a stable render.
    const sysRandom = Math.random;
    Math.random = rng(0x6d11c);
    this.core.view(this.scene, weight, {
      clear: new THREE.Color(p.look.clear),
      ink: p.look.ink,
      inkFar: 60,
      bloom: p.look.bloom,
      bloomThreshold: p.look.bloomThreshold,
      focus: p.focus ? p.focus(t) : cam.pos.distanceTo(cam.tgt),
      aperture: p.aperture ?? 0,
    });
    Math.random = sysRandom;
  }

  /** The look at t: a plain shot's own; inside a join's move, the two parts' looks blended (numbers, colours,
   *  directions and the sky), so the light never switches in one frame (the detector counts that as a cut). */
  private blendAt(s0: Shot, t: number): { look: Look; aperture: number } {
    const m = s0.mix ? s0.mix(t) : null;
    if (!m) {
      const x = s0.part ? s0.part(t) : s0;
      return { look: x.look, aperture: x.aperture ?? 0 };
    }
    const a = this.blendAt(m.A, t);
    const b = this.blendAt(m.B, t);
    return { look: blendObj(a.look, b.look, m.k) as Look, aperture: lerp(a.aperture, b.aperture, m.k) };
  }

  /** Draw the frame at t seconds. quality 0: one subframe (stills, previews); 1: each shot's motion blur. */
  frame(t: number, fps: number, quality: number) {
    const shots = this.shotsAt(t);
    // a dissolve's two shots go into two accumulators, are graded on their own and mixed on screen (mill round 79)
    const two = shots.length === 2;
    this.core.begin();
    shots.forEach(([shot, w], li) => {
      this.core.setLayer(two ? li : 0);
      let n = quality > 0 ? shot.blur ?? 2 : 1;
      // the adaptive shutter (mill rounds 91 and 109): 0.15 of a frame on slow moves rising to 0.3 on fast ones (25 to
      // 70 px a frame), so drifts stay crisp and whips streak; enough subframes to sit at most 5 px apart (up to 24)
      const fast = shot.shutter === undefined && quality > 0 ? smoothstep(25, 70, this.shutterPx(shot, t - 0.5 / fps, t + 0.5 / fps)) : 0;
      const shutter = Math.min(shot.shutterMax ?? 1, shot.shutter ?? lerp(0.15, 0.3, fast)) / fps;
      if (n > 1) n = Math.max(n, Math.min(24, Math.ceil(this.shutterPx(shot, t - shutter / 2, t + shutter / 2) / 5)));
      for (let s = 0; s < n; s++) {
        this.redraw = s === 0;
        this.renderShot(shot, n > 1 ? t + ((s + 0.5) / n - 0.5) * shutter : t, (two ? 1 : w) / n);
      }
    });
    this.core.setLayer(0);
    const gradeOf = (s0: Shot): Grade => {
      const m = s0.mix ? s0.mix(t) : null;
      if (m) return blendObj(gradeOf(m.A), gradeOf(m.B), m.k) as Grade; // inside a join's move the grade travels too
      const s = s0.part ? s0.part(t) : s0;
      const g: Grade = { ...DEFAULT_GRADE, ...s.look.grade, ...(s.grade ? s.grade(t) : {}) };
      for (const k of ['exposure', 'gamma', 'lift', 'contrast', 'sat'] as const) g[k] = (g[k] ?? 1) * (this.trim[k] ?? 1);
      return g;
    };
    if (two) {
      const [[s0, w0], [s1, w1]] = shots;
      this.core.finish(gradeOf(s0), gradeOf(s1), w1 / Math.max(1e-6, w0 + w1));
    } else this.core.finish(gradeOf(shots[0][0]));
  }

  dispose() {
    this.core.dispose();
  }
}
