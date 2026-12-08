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
      // wide: bean sits alone at a night desk in a rich bedroom, leans into the phone and presses record
      id: 's1: wide',
      a: W.open, b: atEnd('دوست', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, W.open, atEnd('دوست', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, W.open, atEnd('دوست', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, W.open, atEnd('دوست', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // push_in: his thumb lands on play and the waveform starts crawling across the screen
      id: 's2: push_in',
      a: at('دوست', 0), b: atEnd('ده', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('دوست', 0), atEnd('ده', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('دوست', 0), atEnd('ده', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('دوست', 0), atEnd('ده', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // close_face: his own voice pours out and he recoils, eyes wide, golden sole planted on the floor
      id: 's3: close_face',
      a: at('ده', 0), b: atEnd('تمسحه', 0), look: L,
      dissolve: false,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('ده', 0), atEnd('تمسحه', 0), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('ده', 0), atEnd('تمسحه', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('ده', 0), atEnd('تمسحه', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // macro: his finger hovers over the delete button, thumb trembling above the screen
      id: 's4: macro',
      a: at('تمسحه', 0), b: atEnd('بس', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('تمسحه', 0), atEnd('بس', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('تمسحه', 0), atEnd('بس', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('تمسحه', 0), atEnd('بس', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // over_shoulder: friend leans in over his shoulder and laughs, phone held between them
      id: 's5: over_shoulder',
      a: at('بس', 0), b: atEnd('ده', 1), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('بس', 0), atEnd('ده', 1), MARK.clone().add(V(0, 1.6, 1.9)), MARK.clone().add(V(0, 1.55, 1.7)), easeInOutSine), tgt: move(t, at('بس', 0), atEnd('ده', 1), MARK.clone().add(V(0, 1.2, -3.0)), MARK.clone().add(V(0, 1.2, -3.0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('بس', 0), atEnd('ده', 1)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // push_in: friend taps the phone and points at him: that is your normal voice
      id: 's6: push_in',
      a: at('ده', 1), b: atEnd('إزاي', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('ده', 1), atEnd('إزاي', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('ده', 1), atEnd('إزاي', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('ده', 1), atEnd('إزاي', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // low_tilt_up: he stands up off the chair, baffled, bean body rising past the lamp
      id: 's7: low_tilt_up',
      a: at('إزاي', 0), b: atEnd('وغريب', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('إزاي', 0), atEnd('وغريب', 0), V(-1.9, 0.45, 5.0), V(-1.4, 0.5, 4.7), easeInOutSine), tgt: move(t, at('إزاي', 0), atEnd('وغريب', 0), MARK.clone().add(V(0, 1.7, 0)), LAMP.clone().setY(2.2), easeInOutSine), fov: lerp(54, 54, easeInOutSine(remap(t, at('إزاي', 0), atEnd('وغريب', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'smirk', arms: 'point', turn: 0.3 }),
    },
    {
      // close_face: his face drops: normal to everyone, strange only to him
      id: 's8: close_face',
      a: at('وغريب', 0), b: atEnd('هتقول', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وغريب', 0), atEnd('هتقول', 0), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('وغريب', 0), atEnd('هتقول', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('وغريب', 0), atEnd('هتقول', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // macro: cheap phone microphone grille close up, dust in the holes, the bean hand passing behind
      id: 's9: macro',
      a: at('هتقول', 0), b: atEnd('الصوت.', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('هتقول', 0), atEnd('الصوت.', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('هتقول', 0), atEnd('الصوت.', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('هتقول', 0), atEnd('الصوت.', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: camera tracks low along a table crowded with microphones of every size
      id: 's10: track',
      a: at('الصوت.', 0), b: atEnd('بس', 1), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('الصوت.', 0), atEnd('بس', 1), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('الصوت.', 0), atEnd('بس', 1), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('الصوت.', 0), atEnd('بس', 1)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('الصوت.', 0), atEnd('بس', 1)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // crane_up: crane reveals the whole studio, bean small among the stands and the leaning clock tower ou
      id: 's11: crane_up',
      a: at('بس', 1), b: atEnd('جرب', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('بس', 1), atEnd('جرب', 0), V(2.0, 1.0, 6.0), V(3.5, 4.2, 9.0), easeInOutSine), tgt: move(t, at('بس', 1), atEnd('جرب', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.8, 0)), easeInOutSine), fov: lerp(50, 46, easeInOutSine(remap(t, at('بس', 1), atEnd('جرب', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'laugh', arms: 'up', turn: 0.3 }),
    },
    {
      // macro: studio mic diaphragm, gold and humming, bean reflected small and curved in it
      id: 's12: macro',
      a: at('جرب', 0), b: atEnd('برضه', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('جرب', 0), atEnd('برضه', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('جرب', 0), atEnd('برضه', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('جرب', 0), atEnd('برضه', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // over_shoulder: friend stands behind him, jaw dropped: that is you
      id: 's13: over_shoulder',
      a: at('برضه', 0), b: atEnd('هيقول', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('برضه', 0), atEnd('هيقول', 0), MARK.clone().add(V(0, 1.6, 1.9)), MARK.clone().add(V(0, 1.55, 1.7)), easeInOutSine), tgt: move(t, at('برضه', 0), atEnd('هيقول', 0), MARK.clone().add(V(0, 1.2, -3.0)), MARK.clone().add(V(0, 1.2, -3.0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('برضه', 0), atEnd('هيقول', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // push_in: the mic sits innocent on the desk, no trick in sight
      id: 's14: push_in',
      a: at('هيقول', 0), b: atEnd('طب', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('هيقول', 0), atEnd('طب', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('هيقول', 0), atEnd('طب', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('هيقول', 0), atEnd('طب', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // wide: the room settles, he looks from the mic to his friend and back
      id: 's15: wide',
      a: at('طب', 0), b: atEnd('مين', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('طب', 0), atEnd('مين', 0), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('طب', 0), atEnd('مين', 0), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('طب', 0), atEnd('مين', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // crane_down: camera drops through the top of his head into the dark inside
      id: 's16: crane_down',
      a: at('مين', 0), b: atEnd('السر', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('مين', 0), atEnd('السر', 0), V(3.5, 4.2, 9.0), V(2.0, 1.0, 6.0), easeInOutSine), tgt: move(t, at('مين', 0), atEnd('السر', 0), MARK.clone().add(V(0, 1.8, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(46, 50, easeInOutSine(remap(t, at('مين', 0), atEnd('السر', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'hips', turn: 0.3 }),
    },
    {
      // macro: two glowing pathways light up inside the skull, one out through the mouth, one curled inwa
      id: 's17: macro',
      a: at('السر', 0), b: atEnd('طريقين...', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('السر', 0), atEnd('طريقين...', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('السر', 0), atEnd('طريقين...', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('السر', 0), atEnd('طريقين...', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: air leaves the mouth and the camera tracks beside it down the outer path
      id: 's18: track',
      a: at('طريقين...', 0), b: atEnd('الأول', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('طريقين...', 0), atEnd('الأول', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('طريقين...', 0), atEnd('الأول', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('طريقين...', 0), atEnd('الأول', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('طريقين...', 0), atEnd('الأول', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // macro: the air path reaches the mic grille and the listening bean faces beyond it
      id: 's19: macro',
      a: at('الأول', 0), b: atEnd('يخرج', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('الأول', 0), atEnd('يخرج', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('الأول', 0), atEnd('يخرج', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('الأول', 0), atEnd('يخرج', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // push_in: push in as the second path opens inside the skull, hidden behind the bone
      id: 's20: push_in',
      a: at('يخرج', 0), b: atEnd('وده', 1), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('يخرج', 0), atEnd('وده', 1), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('يخرج', 0), atEnd('وده', 1), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('يخرج', 0), atEnd('وده', 1)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // wide: wide inside the head: the outward air route and the secret bone route running side by side
      id: 's21: wide',
      a: at('وده', 1), b: atEnd('بس', 3), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وده', 1), atEnd('بس', 3), V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('وده', 1), atEnd('بس', 3), V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('وده', 1), atEnd('بس', 3)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // macro: vocal cords stretched taut, shivering with each syllable
      id: 's22: macro',
      a: at('بس', 3), b: atEnd('طريق', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('بس', 3), atEnd('طريق', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('بس', 3), atEnd('طريق', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('بس', 3), atEnd('طريق', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: vibration walks from the cords into the jawbone and along the skull
      id: 's23: track',
      a: at('طريق', 0), b: atEnd('أحبالك', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('طريق', 0), atEnd('أحبالك', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('طريق', 0), atEnd('أحبالك', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('طريق', 0), atEnd('أحبالك', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('طريق', 0), atEnd('أحبالك', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // macro: the cords shake the skull plate and the bone flexes under the glow
      id: 's24: macro',
      a: at('أحبالك', 0), b: atEnd('وعظم', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('أحبالك', 0), atEnd('وعظم', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('أحبالك', 0), atEnd('وعظم', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('أحبالك', 0), atEnd('وعظم', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // crane_up: the sound climbs the bone and drops into the ear from the inside
      id: 's25: crane_up',
      a: at('وعظم', 0), b: atEnd('وتوصل', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وعظم', 0), atEnd('وتوصل', 0), V(2.0, 1.0, 6.0), V(3.5, 4.2, 9.0), easeInOutSine), tgt: move(t, at('وعظم', 0), atEnd('وتوصل', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.8, 0)), easeInOutSine), fov: lerp(50, 46, easeInOutSine(remap(t, at('وعظم', 0), atEnd('وتوصل', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'laugh', arms: 'up', turn: 0.3 }),
    },
    {
      // push_in: the skull rings like a heavy cabinet, bean head tilting with the low hum
      id: 's26: push_in',
      a: at('وتوصل', 0), b: atEnd('طب', 1), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وتوصل', 0), atEnd('طب', 1), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('وتوصل', 0), atEnd('طب', 1), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('وتوصل', 0), atEnd('طب', 1)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // close_face: he asks the question with his whole face: what does the bone change
      id: 's27: close_face',
      a: at('طب', 1), b: atEnd('العظم', 1), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('طب', 1), atEnd('العظم', 1), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('طب', 1), atEnd('العظم', 1), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('طب', 1), atEnd('العظم', 1)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // macro: thick heavy skull bone, dense and warm, filling the frame
      id: 's28: macro',
      a: at('العظم', 1), b: atEnd('فيشتغل', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('العظم', 1), atEnd('فيشتغل', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('العظم', 1), atEnd('فيشتغل', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('العظم', 1), atEnd('فيشتغل', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: the bone works like a bass speaker, low waves rolling out across the floor
      id: 's29: track',
      a: at('فيشتغل', 0), b: atEnd('يضخّم', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('فيشتغل', 0), atEnd('يضخّم', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('فيشتغل', 0), atEnd('يضخّم', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('فيشتغل', 0), atEnd('يضخّم', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('فيشتغل', 0), atEnd('يضخّم', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // crane_up: the deep warm tone swells and his chest lifts with it, room brightening
      id: 's30: crane_up',
      a: at('يضخّم', 0), b: atEnd('بس', 4), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('يضخّم', 0), atEnd('بس', 4), V(2.0, 1.0, 6.0), V(3.5, 4.2, 9.0), easeInOutSine), tgt: move(t, at('يضخّم', 0), atEnd('بس', 4), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.8, 0)), easeInOutSine), fov: lerp(50, 46, easeInOutSine(remap(t, at('يضخّم', 0), atEnd('بس', 4)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'laugh', arms: 'up', turn: 0.3 }),
    },
    {
      // close_face: his face snaps urgent: wait, do not press play
      id: 's31: close_face',
      a: at('بس', 4), b: atEnd('العظم', 2), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('بس', 4), atEnd('العظم', 2), HEAD.clone().add(V(1.55, 0.05, 1.55)), HEAD.clone().add(V(1.32, 0.02, 1.32)), easeInOutSine), tgt: move(t, at('بس', 4), atEnd('العظم', 2), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(40, 40, easeInOutSine(remap(t, at('بس', 4), atEnd('العظم', 2)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // macro: the bone contact breaks and the sound thins to a thread
      id: 's32: macro',
      a: at('العظم', 2), b: atEnd('وتسمع', 0), look: L,
      dissolve: false,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('العظم', 2), atEnd('وتسمع', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('العظم', 2), atEnd('وتسمع', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('العظم', 2), atEnd('وتسمع', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // low_tilt_up: he hears only air now, voice thin and high, head tilted up
      id: 's33: low_tilt_up',
      a: at('وتسمع', 0), b: atEnd('فيبان', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وتسمع', 0), atEnd('فيبان', 0), V(-1.9, 0.45, 5.0), V(-1.4, 0.5, 4.7), easeInOutSine), tgt: move(t, at('وتسمع', 0), atEnd('فيبان', 0), MARK.clone().add(V(0, 1.7, 0)), LAMP.clone().setY(2.2), easeInOutSine), fov: lerp(54, 54, easeInOutSine(remap(t, at('وتسمع', 0), atEnd('فيبان', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'smirk', arms: 'point', turn: 0.3 }),
    },
    {
      // track: a chips bag crunches under his hand, camera tracking the crumbs across the table
      id: 's34: track',
      a: at('فيبان', 0), b: atEnd('والغريب', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('فيبان', 0), atEnd('والغريب', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('فيبان', 0), atEnd('والغريب', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('فيبان', 0), atEnd('والغريب', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('فيبان', 0), atEnd('والغريب', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // macro: three carved notches in the bone light up one by one, a live sign in frame
      id: 's35: macro',
      a: at('والغريب', 0), b: atEnd('تقرمش', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('والغريب', 0), atEnd('تقرمش', 0), MARK.clone().add(V(0.9, 0.6, 1.2)), MARK.clone().add(V(0.55, 0.45, 0.75)), easeInOutSine), tgt: move(t, at('والغريب', 0), atEnd('تقرمش', 0), MARK.clone().add(V(0, 0.95, 0)), MARK.clone().add(V(0, 0.95, 0)), easeInOutSine), fov: lerp(36, 32, easeInOutSine(remap(t, at('والغريب', 0), atEnd('تقرمش', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'point', turn: 0.3 }),
    },
    {
      // track: the crunch shakes the bone like a quake and the table trembles
      id: 's36: track',
      a: at('تقرمش', 0), b: atEnd('واللي', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('تقرمش', 0), atEnd('واللي', 0), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('تقرمش', 0), atEnd('واللي', 0), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('تقرمش', 0), atEnd('واللي', 0)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('تقرمش', 0), atEnd('واللي', 0)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // over_shoulder: over his shoulder, the neighbour beside him hears nothing and keeps sipping
      id: 's37: over_shoulder',
      a: at('واللي', 0), b: atEnd('وتتكلم', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('واللي', 0), atEnd('وتتكلم', 0), MARK.clone().add(V(0, 1.6, 1.9)), MARK.clone().add(V(0, 1.55, 1.7)), easeInOutSine), tgt: move(t, at('واللي', 0), atEnd('وتتكلم', 0), MARK.clone().add(V(0, 1.2, -3.0)), MARK.clone().add(V(0, 1.2, -3.0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('واللي', 0), atEnd('وتتكلم', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
    },
    {
      // push_in: he plugs one ear and speaks, his voice thickening as the camera closes
      id: 's38: push_in',
      a: at('وتتكلم', 0), b: atEnd('وسماعات', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وتتكلم', 0), atEnd('وسماعات', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('وتتكلم', 0), atEnd('وسماعات', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('وتتكلم', 0), atEnd('وسماعات', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // low_tilt_up: bone headphones settle on his skull, ear canal open to the room, snail crossing the sill b
      id: 's39: low_tilt_up',
      a: at('وسماعات', 0), b: atEnd('المايك', 2), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('وسماعات', 0), atEnd('المايك', 2), V(-1.9, 0.45, 5.0), V(-1.4, 0.5, 4.7), easeInOutSine), tgt: move(t, at('وسماعات', 0), atEnd('المايك', 2), MARK.clone().add(V(0, 1.7, 0)), LAMP.clone().setY(2.2), easeInOutSine), fov: lerp(54, 54, easeInOutSine(remap(t, at('وسماعات', 0), atEnd('المايك', 2)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'smirk', arms: 'point', turn: 0.3 }),
    },
    {
      // push_in: the phone mic sits there plain while the skull behind it glows warm and steady
      id: 's40: push_in',
      a: at('المايك', 2), b: atEnd('المرة', 0), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('المايك', 2), atEnd('المرة', 0), HEAD.clone().add(V(1.9, 0.1, 1.9)), HEAD.clone().add(V(1.05, 0.02, 1.05)), easeInOutSine), tgt: move(t, at('المايك', 2), atEnd('المرة', 0), HEAD.clone().add(V(0, -0.14, 0)), HEAD.clone().add(V(0, -0.14, 0)), easeInOutSine), fov: lerp(42, 38, easeInOutSine(remap(t, at('المايك', 2), atEnd('المرة', 0)))) }),
      act: (t, f) => f.put('host', MARK, { face: 'determined', arms: 'shrug', turn: 0.3, talk: mouth(t) }),
    },
    {
      // track: his thumb comes down on the record button again, low and close
      id: 's41: track',
      a: at('المرة', 0), b: atEnd('فويس', 1), look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('المرة', 0), atEnd('فويس', 1), V(-2.5, 1.2, 4.2), V(2.5, 1.2, 4.2), easeInOutSine), tgt: move(t, at('المرة', 0), atEnd('فويس', 1), MARK.clone().add(V(0, 1.2, 0)), MARK.clone().add(V(0, 1.2, 0)), easeInOutSine), fov: lerp(50, 50, easeInOutSine(remap(t, at('المرة', 0), atEnd('فويس', 1)))) }),
      act: (t, f) => {
        const k = easeInOutSine(remap(t, at('المرة', 0), atEnd('فويس', 1)));
        f.put('host', MARK.clone().lerp(WALK_TO, k), { face: 'determined', arms: 'down', walk: k > 0 && k < 1 ? t * 1.7 : undefined, turn: 0.5 });
      },
    },
    {
      // wide: wide waists-up finale: bean and friend at the same night desk, phone between them, lamp wa
      id: 's42: wide',
      a: at('فويس', 1), b: W.end, look: L,
      dissolve: true,
      hand: 1,
      cam: (t) => ({ pos: move(t, at('فويس', 1), W.end, V(5.6, 3.1, 8.6), V(2.6, 1.55, 6.3), easeInOutSine), tgt: move(t, at('فويس', 1), W.end, V(1.0, 2.6, 0), V(0.3, 1.25, 1.3), easeInOutSine), fov: lerp(54, 44, easeInOutSine(remap(t, at('فويس', 1), W.end))) }),
      act: (t, f) => f.put('host', MARK, { face: 'neutral', arms: 'hips', turn: 0.3 }),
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
