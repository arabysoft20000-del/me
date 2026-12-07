import { texturizeHome } from './dressingTex';
import { dressHomePlus } from './plus_home';
import { dressStreetPlus } from './plus_street';
import { dressCafePlus } from './plus_cafe';
import { dressOfficePlus } from './plus_office';
import { HQ_VIEW, hqLights } from '../../engine/envHQ';
import { Stage } from '../../engine/stage';
import { addLightShaft } from '../../engine/lightShafts';
import { cueLawyer } from './cues';
import amp from './amp.json';
import { dressLawyer } from './dressing';
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { BEAN_SPECS, BeanActor, BeanPose, BeanRole, clay } from '../../engine/beanCast';
import { Sky } from '../../engine/sky';
import { easeInOutSine, easeOutCubic, lerp, noise1, remap } from '../../engine/util';
import { Word } from '../../types';
import { EnvKind, Look, skyLight } from '../wing2/looks';
import {
  buildWorld, CAFE_FRONT, CAFE_X, CAL_H, CLOCK_C, CLOCK_H, CTABLE, DESK_O, DOOR_H, HOME_DOOR_S, OFFICE_X, PHONE_H,
  setClock, setScreen, STREET_X, SUN_DIR, TABLE_H, WIN_H, World,
} from './world';
import words from './words.json';

// "المحامي" v1 — cast (locked bean shapes/colours, new names):
//   نادر Nader = boss (mustard, tie) · هالة Hala = townB (teal) · الأستاذ فكري the lawyer = salesman (aubergine, top hat)
//   عاطف Atef the partner = townD (blue-grey) · waiter = grocer (olive, apron) · a kid at the side table = girl (fuchsia, bow)
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = 9 / 30;
export const DURATION = 54.37; // floor(54.37 * 30) = 1631 frames

export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number }
type Place = 'home' | 'street' | 'cafe' | 'office';
interface Shot { id: string; a: number; b: number; dissolve?: boolean; look: Look; set: Place; cam: (t: number) => Cam; act?: (t: number, f: Film) => void; hand?: number; aperture?: number }

const WORDS = words as Word[];
// shot indices below are written against the 157-word draft; the authoritative transcript splits ومدلي into ومد + لي (draft #90)
const ix = (i: number) => (i > 90 ? i + 1 : i);
const T = (i: number) => WORDS[ix(i)].s;

type Who = BeanRole;
const NADER: Who = 'boss', HALA: Who = 'townB', LAWYER: Who = 'salesman', ATEF: Who = 'townD', WAITER: Who = 'grocer', KID: Who = 'girl';
const WHO: Who[] = [NADER, HALA, LAWYER, ATEF, WAITER, KID];
const S = (w: Who) => BEAN_SPECS[w].scale ?? 1;
const eyeOf = (w: Who, feet: THREE.Vector3) => feet.clone().add(V(0, 1.165 * S(w), 0));
const yawTo = (a: THREE.Vector3, b: THREE.Vector3) => Math.atan2(b.x - a.x, b.z - a.z);

function talk(t: number, i0: number, i1: number) {
  for (let i = ix(i0); i <= ix(i1); i++) {
    const x = WORDS[i];
    if (!x || t < x.s - 0.02 || t >= x.e) continue;
    const k = Math.floor((t - x.s) * 14);
    return 0.35 + 0.65 * (Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1);
  }
  return 0;
}

const DAY: Look = {
  hemiSky: '#e6f2fb', hemiGround: '#b89a70', hemi: 1.25, envKind: 'day', env: 0.95,
  key: 2.8, keyColor: '#fff1d6', keyDir: SUN_DIR,
  fog: '#c4e2f2', fogDensity: 0.004, clear: '#c4e2f2', tint: [1, 1, 1],
  ink: 0.5, bloom: 0.08, bloomThreshold: 2.0,
  grade: { exposure: 1.04, lift: 0.04, gain: 1.0, sat: 1.18, contrast: 1.05, warm: 0.015 },
  shadow: [0, 0, 8],
  sky: { top: '#1f78d8', horizon: '#b8e2f6', bottom: '#c4e2f2', clouds: 0.4, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
};
const at = (l: Look, cx: number, cz: number, half = 8): Look => ({ ...l, shadow: [cx, cz, half] });
const HOME = at(DAY, 0, -0.8, 6);
const STREETL = at(DAY, STREET_X, -12, 26);
const CAFE = at({ ...DAY, keyColor: '#ffe9c8', bloom: 0.04, bloomThreshold: 3.0, grade: { ...DAY.grade, warm: 0.04 } }, CAFE_X, -0.6, 6);
const OFFICE: Look = at({
  ...DAY, hemiSky: '#c8b8d8', hemiGround: '#5a4030', hemi: 1.0, key: 2.0, keyColor: '#ffbf80', keyDir: V(0.5, 0.55, 0.65).normalize(),
  grade: { exposure: 0.98, lift: 0.04, gain: 0.98, sat: 1.15, contrast: 1.08, warm: 0.05 },
}, OFFICE_X, -1.2, 6);
const MACRO: Look = { ...CAFE, bloom: 0.03, grade: { ...CAFE.grade, exposure: 0.86, contrast: 1.1 } };
const COLD = (l: Look): Look => ({ ...l, grade: { ...l.grade, sat: 0.8, warm: -0.06 } });
const DARK = (l: Look): Look => ({ ...l, grade: { ...l.grade, exposure: 0.66, sat: 0.7, warm: -0.05 } });

function handheld(c: Cam, t: number, k = 1) {
  const d = c.pos.distanceTo(c.tgt);
  const a = 0.004 * k;
  const fw = c.tgt.clone().sub(c.pos).normalize();
  const r = fw.clone().cross(V(0, 1, 0)).normalize();
  const u = r.clone().cross(fw).normalize();
  c.tgt = c.tgt.clone().addScaledVector(r, (noise1(t * 2.4, 21) + 0.6 * noise1(t * 5.5, 22)) * a * d).addScaledVector(u, (noise1(t * 2.2, 23) + 0.6 * noise1(t * 4.7, 24)) * a * 0.8 * d);
  return c;
}
/** camera at distance d from point p, direction angle a (0 = from +z), height offset up; p sits at frac from top (0.33 keeps the 70% caption band below it) */
function frame(p: THREE.Vector3, d: number, a: number, fov = 32, frac = 0.39, up = 0.03): Cam {
  const half = d * Math.tan((fov * Math.PI) / 360);
  return { pos: p.clone().add(V(Math.sin(a) * d, up, Math.cos(a) * d)), tgt: p.clone().add(V(0, -(0.5 - frac) * 2 * half, 0)), fov };
}
const push = (t: number, a: number, b: number, d0: number, d1: number) => lerp(d0, d1, easeOutCubic(remap(t, a, b)));

// key spots
const NADER_H = V(0.3, 0, -1.35);
const HALA_DOOR = V(DOOR_H.x + 0.7, 0, DOOR_H.z);
const HALA_C = V(CAFE_X - 0.48, 0, -1.5);
const LAWYER_C = V(CAFE_X + 0.5, 0, -1.5);
const NADER_C = V(CAFE_X + 0.05, 0, 0.45);
const ATEF_O = V(OFFICE_X + 0.15, 0, -2.05);
const KID_C = V(CAFE_X - 2.6, 0, -2.25);
const WAITER_C = V(CAFE_X + 2.5, 0, -3.0 + 0.4);

function shots(): Shot[] {
  const L: Shot[] = [];
  const add = (i0: number, s: Omit<Shot, 'a' | 'b'>) => L.push({ ...s, a: T(i0), b: 0 } as Shot);
  // 1 hook: the phone buzzes on the coffee table, Nader turns to it
  add(0, {
    id: '01 push-in: phone buzzes on the coffee table', look: HOME, set: 'home', hand: 0.5,
    cam: (t) => ({ pos: V(lerp(1.5, 1.3, t / 0.8), lerp(1.65, 1.55, t / 0.8), lerp(2.6, 2.2, t / 0.8)), tgt: V(0.0, 0.85, -1.0), fov: 44 }),
    act: (t, f) => {
      f.phoneOnTable(t, true);
      f.put(NADER, NADER_H, -0.9, { expr: 'neutral', look: [0.6, -0.5], arms: 'down' });
    },
  });
  // 2 POV: header "رقم غريب" -> whole message (push-out to read it)
  add(3, {
    id: '02 POV macro: message from a strange number', look: HOME, set: 'home', hand: 0.4, aperture: 0.03,
    cam: (t) => f0.povCam(push(t, T(3), T(9), 0.44, 0.52)),
    act: (t, f) => f.povPhone('msg', remap(t, T(3), T(3) + 0.25)),
  });
  // 3 clock at 4 next to the Tuesday calendar
  add(15, {
    id: '03 macro: wall clock at 4 beside the Tuesday calendar', look: HOME, set: 'home', aperture: 0.02,
    cam: (t) => frame(CLOCK_H, push(t, T(15), T(18), 2.0, 1.85), 0, 36, 0.32, 0),
    act: () => f0.clock('home', 4),
  });
  // 4 street: the cafe at the end of the street
  add(18, {
    id: '04 crane over the street to the cafe sign', look: STREETL, set: 'street', hand: 0.3,
    cam: (t) => {
      const k = easeInOutSine(remap(t, T(18), T(24)));
      return { pos: V(STREET_X + 0.6, lerp(1.7, 3.6, k), lerp(8, -12, k)), tgt: V(STREET_X, lerp(2.4, 3.2, k), -30), fov: 38 };
    },
  });
  // 5 ECU: blood freezes
  add(24, {
    id: '05 ECU: Nader frozen, colour drains', look: COLD(HOME), set: 'home',
    cam: (t) => frame(eyeOf(NADER, NADER_H), push(t, T(24), T(28), 1.78, 1.40), -0.15, 30),
    act: (t, f) => {
      const k = remap(t, T(24), T(24) + 0.25);
      f.put(NADER, NADER_H, -0.15, { expr: 'shocked', exprFrom: 'neutral', exprK: k, squash: 1 + 0.08 * k, look: [0, -0.2], arms: 'down' });
      f.phoneInHand(NADER, 'L', 'msg');
    },
  });
  // 6 Hala at the door with her bag, waves goodbye; Nader watches
  add(28, {
    id: '06 wide: Hala at the door says bye (two months)', look: HOME, set: 'home',
    cam: (t) => ({ pos: V(lerp(1.6, 1.45, remap(t, T(28), T(32))), 1.6, -1.6), tgt: V(-2.6, 0.95, 0.35), fov: 42 }),
    act: (t, f) => {
      f.door(0.9);
      f.put(HALA, HALA_DOOR, yawTo(HALA_DOOR, NADER_H), { expr: 'happy', arms: 'wave', hand: 'L', phase: t * 1.6, talk: talk(t, 28, 31) * 0.3 });
      f.put(NADER, NADER_H, yawTo(NADER_H, HALA_DOOR), { expr: 'worried', arms: 'down', look: [0.3, 0] });
    },
  });
  // 7 she walks out ("going to visit her friend")
  add(32, {
    id: '07 medium: Hala walks out the front door', look: HOME, set: 'home',
    cam: (t) => ({ pos: V(-0.9, 1.5, 2.7), tgt: V(-3.0, 0.95, 0.3), fov: 44 }),
    act: (t, f) => {
      f.door(1);
      const k = remap(t, T(32), T(39));
      const p = HALA_DOOR.clone().lerp(V(DOOR_H.x - 0.6, 0, DOOR_H.z), easeInOutSine(k));
      f.put(HALA, p, -Math.PI / 2 + 0.25 * (1 - k), { expr: 'happy', arms: 'wave', hand: 'R', phase: t * 1.4, walk: t * 1.7, look: [0.5, 0] });
    },
  });
  // 8 clock spins: she's late
  add(39, {
    id: '08 macro: clock hands race (she comes back late)', look: HOME, set: 'home', aperture: 0.02,
    cam: (t) => frame(CLOCK_H, push(t, T(39), T(40), 2.0, 1.85), 0, 36, 0.32, 0),
    act: (t) => f0.clock('home', 4 + remap(t, T(39), T(40)) * 4.5),
  });
  // 9 she comes back tense
  add(40, {
    id: '09 medium: Hala comes back, tense', look: HOME, set: 'home',
    cam: (t) => frame(eyeOf(HALA, HALA_DOOR), push(t, T(40), T(44), 2.38, 2.12), 1.0, 34),
    act: (t, f) => {
      f.door(0.9);
      f.put(HALA, HALA_DOOR, 1.1, { expr: 'worried', arms: 'down', look: [-0.4, -0.1], bob: 0.01 * Math.sin(t * 9) });
    },
  });
  // 10 hides her phone behind her back
  add(44, {
    id: '10 behind: Hala hides her phone behind her back', look: HOME, set: 'home', aperture: 0.03,
    cam: (t) => ({ pos: HALA_DOOR.clone().add(V(0.3, 0.8, push(t, T(44), T(46), 1.9, 1.75))), tgt: HALA_DOOR.clone().add(V(0.08, 0.52, 0.3)), fov: 38 }),
    act: (t, f) => {
      f.door(0.9);
      f.put(HALA, HALA_DOOR, Math.PI, { expr: 'worried', arms: 'down', look: [0, 0] });
      f.phoneAt(HALA_DOOR.clone().add(V(0.13, 0.74, 0.33)), V(-0.15, 0.25, 0));
    },
  });
  // 11 decision
  add(46, {
    id: '11 ECU: Nader decides (no confrontation)', look: HOME, set: 'home',
    cam: (t) => frame(eyeOf(NADER, NADER_H), push(t, T(46), T(49), 1.86, 1.55), 0.25, 30),
    act: (t, f) => f.put(NADER, NADER_H, 0.25, { expr: 'angry', exprFrom: 'worried', exprK: remap(t, T(46), T(46) + 0.3), arms: 'hips', look: [0, 0] }),
  });
  // 12 OTS at the window toward the cafe
  add(49, {
    id: '12 OTS: Nader at the window, the cafe down the street', look: HOME, set: 'home',
    cam: (t) => ({ pos: V(2.65, 2.05, push(t, T(49), T(52), 0.0, -0.3)), tgt: V(2.0, 1.45, -3.2), fov: 42 }),
    act: (t, f) => f.put(NADER, V(2.25, 0, -2.4), Math.PI - 0.1, { expr: 'angry', arms: 'hips' }),
  });
  // 13 dissolve: Tuesday comes
  add(52, {
    id: '13 dissolve macro: calendar, Tuesday circled', look: HOME, set: 'home', dissolve: true, aperture: 0.02,
    cam: (t) => frame(CAL_H, push(t, T(52), T(55), 2.2, 2.05), 0, 36, 0.32, 0),
  });
  // 14 street: he walks to the cafe door
  add(55, {
    id: '14 street: Nader walks into the cafe, sign over him', look: STREETL, set: 'street',
    cam: (t) => ({ pos: V(STREET_X + 0.3, 1.6, push(t, T(55), T(59), -13.5, -14.3)), tgt: V(STREET_X, 2.3, -30), fov: 44 }),
    act: (t, f) => {
      const k = remap(t, T(55), T(59));
      f.put(NADER, V(STREET_X + 0.4, 0, lerp(-25.2, -28.6, k)), Math.PI + 0.1, { expr: 'worried', walk: t * 1.8, arms: 'down' });
    },
  });
  // 15 heartbeat
  add(59, {
    id: '15 ECU: heart pounding', look: CAFE, set: 'cafe',
    cam: (t) => frame(eyeOf(NADER, NADER_C), 1.6, Math.PI, 30),
    act: (t, f) => {
      const beat = Math.max(0, Math.sin(t * 15)) ** 6;
      f.put(NADER, NADER_C, Math.PI, { expr: 'worried', squash: 1 + 0.05 * beat, arms: 'down', look: [0, 0] });
      f.cafeExtras(t);
    },
  });
  // 16 cafe wide: Hala with a stranger
  add(61, {
    id: '16 push-in: Hala at a table with a stranger (top hat)', look: CAFE, set: 'cafe',
    cam: (t) => ({ pos: V(CAFE_X + 0.15, 1.5, push(t, T(61), T(66), 3.4, 2.5)), tgt: V(CAFE_X, 1.05, -1.3), fov: 42 }),
    act: (t, f) => f.couple(t, 'neutral', 'neutral'),
  });
  // 17 papers
  add(66, {
    id: '17 macro: piles of papers on the table', look: MACRO, set: 'cafe', aperture: 0,
    cam: (t) => ({ pos: V(CAFE_X + 0.05, 1.65, push(t, T(66), T(69), 0.35, 0.2)), tgt: V(CAFE_X, 0.8, -0.75), fov: 40 }),
    act: (t, f) => f.couple(t, 'neutral', 'neutral'),
  });
  // 18 she laughs, focused
  add(69, {
    id: '18 medium: Hala laughs, focused on the papers', look: CAFE, set: 'cafe',
    cam: (t) => frame(eyeOf(HALA, HALA_C), push(t, T(69), T(72), 2.12, 1.88), 0.55, 32),
    act: (t, f) => f.couple(t, 'happy', 'happy', talk(t, 69, 71)),
  });
  // 19 world goes dark
  add(72, {
    id: '19 ECU: the world goes dark', look: DARK(CAFE), set: 'cafe',
    cam: (t) => frame(eyeOf(NADER, NADER_C), push(t, T(72), T(76), 1.71, 1.32), Math.PI, 30),
    act: (t, f) => f.put(NADER, NADER_C, Math.PI, { expr: 'shocked', squash: 1.06, arms: 'down' }),
  });
  // 20 he walks over trembling
  add(76, {
    id: '20 track: Nader walks to the table, trembling', look: CAFE, set: 'cafe',
    cam: (t) => ({ pos: V(CAFE_X + 1.6, 1.45, lerp(2.4, 1.6, remap(t, T(76), T(81)))), tgt: V(CAFE_X, 1.0, -0.6), fov: 44 }),
    act: (t, f) => {
      const k = remap(t, T(76), T(81));
      f.couple(t, 'neutral', 'neutral');
      f.put(NADER, V(CAFE_X + 0.3, 0, lerp(1.8, 0.45, easeOutCubic(k))), Math.PI, { expr: 'angry', walk: t * 1.6, tilt: 0.03 * Math.sin(t * 40), arms: 'down', talk: talk(t, 80, 80) });
    },
  });
  // 21 confrontation
  add(81, {
    id: '21 OTS: Nader demands an answer, Hala shocked', look: CAFE, set: 'cafe',
    cam: (t) => ({ pos: V(CAFE_X + 0.75, 1.75, push(t, T(81), T(87), 2.0, 1.75)), tgt: V(CAFE_X - 0.35, 1.0, -1.4), fov: 40 }),
    act: (t, f) => {
      f.couple(t, 'shocked', 'neutral');
      f.put(NADER, NADER_C, Math.PI, { expr: 'angry', arms: 'point', hand: 'L', talk: talk(t, 81, 86), tilt: 0.02 * Math.sin(t * 40) });
    },
  });
  // 22 lawyer rises calmly
  add(87, {
    id: '22 low tilt up: the stranger stands calmly', look: CAFE, set: 'cafe',
    cam: (t) => {
      const k = easeOutCubic(remap(t, T(87), T(91)));
      return { pos: V(CAFE_X + 1.25, lerp(0.7, 0.9, k), 0.95), tgt: V(LAWYER_C.x, lerp(1.0, 1.25, k), LAWYER_C.z), fov: 44 };
    },
    act: (t, f) => {
      const k = easeOutCubic(remap(t, T(88), T(90)));
      f.put(LAWYER, LAWYER_C, -0.25, { expr: 'neutral', squash: lerp(0.86, 1, k), arms: 'down', look: [0, 0.1] });
      f.put(HALA, HALA_C, 0.45, { expr: 'worried', arms: 'down' });
      f.tableProps();
    },
  });
  // 23 folder "القضية" held out — "I'm a lawyer"
  add(91, {
    id: '23 macro: the lawyer hands him the case folder', look: CAFE, set: 'cafe', aperture: 0.03,
    cam: (t) => frame(LAWYER_C.clone().add(V(-0.22, 1.15, 0.55)), push(t, T(91), T(95), 1.0, 0.9), Math.PI - 3.0, 36, 0.36, 0.0),
    act: (t, f) => {
      f.put(LAWYER, LAWYER_C, -0.25, { expr: 'neutral', arms: 'hold', hand: 'R', talk: talk(t, 92, 94) });
      f.folderAt(LAWYER_C.clone().add(V(-0.22, 1.15, 0.55)), -0.15);
      f.tableProps();
    },
  });
  // 24 Hala gathering evidence
  add(95, {
    id: '24 medium: Hala, two months gathering evidence', look: CAFE, set: 'cafe',
    cam: (t) => frame(eyeOf(HALA, HALA_C), push(t, T(95), T(100), 2.25, 1.94), 0.35, 32),
    act: (t, f) => f.couple(t, 'worried', 'neutral'),
  });
  // 25 evidence: fraud (the evidence sheet held up from the folder)
  add(100, {
    id: '25 macro: evidence sheet stamped fraud', look: MACRO, set: 'cafe', aperture: 0,
    cam: (t) => frame(V(CAFE_X - 0.1, 1.0, -0.42), push(t, T(100), T(103), 0.9, 0.82), -0.1, 36, 0.36, 0),
    act: (t, f) => {
      f.couple(t, 'worried', 'neutral');
      f.sheetAt('evid', V(CAFE_X - 0.1, 1.0, -0.42), 0.03);
    },
  });
  // 26 the partner
  add(103, {
    id: '26 office: Atef the partner, smug over money', look: OFFICE, set: 'office',
    cam: (t) => frame(eyeOf(ATEF, ATEF_O), push(t, T(103), T(106), 2.62, 2.31), 0.2, 34, 0.3),
    act: (t, f) => f.put(ATEF, ATEF_O, 0, { expr: 'smug', arms: 'hold', hand: 'L', look: [0.4, -0.5] }),
  });
  // 27 debts
  add(106, {
    id: '27 macro: debt papers 1,000,000', look: MACRO, set: 'cafe', aperture: 0,
    cam: (t) => frame(V(CAFE_X + 0.15, 1.0, -0.42), push(t, T(106), T(108), 0.9, 0.82), 0, 36, 0.36, 0),
    act: (t, f) => {
      f.couple(t, 'worried', 'neutral');
      f.sheetAt('debt', V(CAFE_X + 0.15, 1.0, -0.42), 0.04);
    },
  });
  // 28 she didn't want to tell him until they win
  add(108, {
    id: '28 ECU: Hala, kind and worried', look: CAFE, set: 'cafe',
    cam: (t) => frame(eyeOf(HALA, HALA_C), push(t, T(108), T(113), 1.71, 1.47), 0.4, 30),
    act: (t, f) => f.couple(t, 'worried', 'neutral'),
  });
  // 29 "the case"
  add(113, {
    id: '29 macro: the case folder on the table', look: MACRO, set: 'cafe', aperture: 0,
    cam: (t) => frame(V(CAFE_X - 0.05, 1.0, -0.4), push(t, T(113), T(115), 0.85, 0.78), 0.15, 36, 0.36, 0),
    act: (t, f) => {
      f.couple(t, 'worried', 'neutral');
      f.folderAt(V(CAFE_X - 0.05, 1.0, -0.4), 0.15);
    },
  });
  // 30 stunned
  add(115, {
    id: '30 ECU: Nader stunned', look: CAFE, set: 'cafe',
    cam: (t) => frame(eyeOf(NADER, NADER_C), push(t, T(115), T(117), 1.55, 1.32), Math.PI, 30),
    act: (t, f) => f.put(NADER, NADER_C, Math.PI, { expr: 'shocked', squash: 1.08, hop: 0.03 * Math.max(0, Math.sin(remap(t, T(115), T(115) + 0.3) * Math.PI)), arms: 'down' }),
  });
  // 31 Hala asks how he knew
  add(117, {
    id: '31 OTS: Hala asks how he found her', look: CAFE, set: 'cafe',
    cam: (t) => ({ pos: V(CAFE_X + 0.95, 1.6, push(t, T(117), T(124), 1.55, 1.3)), tgt: eyeOf(HALA, HALA_C).add(V(0, -0.3, 0)), fov: 36 }),
    act: (t, f) => {
      f.couple(t, 'worried', 'neutral', talk(t, 119, 123));
      f.put(NADER, NADER_C, Math.PI, { expr: 'worried', arms: 'down' });
    },
  });
  // 32 he shows the message
  add(124, {
    id: '32 macro: Nader shows them the message', look: CAFE, set: 'cafe', aperture: 0.03,
    cam: (t) => f0.showCam(push(t, T(124), T(126), 0.54, 0.48)),
    act: (t, f) => {
      f.couple(t, 'worried', 'neutral');
      f.showPhone();
    },
  });
  // 33 lawyer laughs
  add(126, {
    id: '33 medium: the lawyer laughs', look: CAFE, set: 'cafe',
    cam: (t) => frame(eyeOf(LAWYER, LAWYER_C), push(t, T(126), T(129), 2.00, 1.75), -0.4, 32),
    act: (t, f) => {
      f.put(LAWYER, LAWYER_C, -0.25, { expr: 'happy', mouth: 'grin', talk: talk(t, 127, 128) * 0.5, bob: 0.03 * Math.abs(Math.sin(t * 12)), arms: 'hips' });
      f.put(HALA, HALA_C, 0.45, { expr: 'worried', arms: 'down' });
      f.tableProps();
      f.rings(f.mouthOf(LAWYER), t, 0.5, 0.3, 1);
    },
  });
  // 34 the partner's second line
  add(129, {
    id: '34 macro: red phone labelled line 2 on the partner desk', look: OFFICE, set: 'office', aperture: 0.02,
    cam: (t) => frame(V(DESK_O.x - 0.25, 0.83, DESK_O.z + 0.15), push(t, T(129), T(133), 0.36, 0.31), 0.25, 36, 0.36, 0.2),
    act: (t, f) => {
      f.put(ATEF, ATEF_O, 0, { expr: 'smug', arms: 'down' });
      f.phone2Down();
    },
  });
  // 35 partner realises he's exposed, then sends the message
  add(133, {
    id: '35 office: Atef panics then types on line 2', look: OFFICE, set: 'office',
    cam: (t) => frame(eyeOf(ATEF, ATEF_O), push(t, T(133), T(141), 2.25, 1.81), -0.25, 34, 0.3),
    act: (t, f) => {
      const typing = t > T(137);
      f.put(ATEF, ATEF_O, 0, { expr: typing ? 'smug' : 'worried', arms: typing ? 'hold' : 'down', hand: 'L', look: typing ? [0.3, -0.5] : [-0.5, 0.1], bob: typing ? 0.006 * Math.sin(t * 30) : 0 });
      if (typing) f.phone2At(ATEF_O.clone().add(V(0.12, 0.98, 0.42)), -0.45);
      else f.phone2Down();
    },
  });
  // 36 to wreck your home: the framed picture of their house jolts crooked on the wall
  add(141, {
    id: '36 macro: the picture of their home jolts crooked', look: COLD(HOME), set: 'home', aperture: 0,
    cam: (t) => {
      const sh = 0.012 * Math.sin(t * 55) * (1 - remap(t, T(141), T(141) + 0.4));
      const c = frame(V(-0.75, 1.65, -2.93), push(t, T(141), T(143), 2.0, 1.85), 0, 36, 0.36, 0);
      c.pos.x += sh;
      return c;
    },
    act: (t, f) => {
      const k = easeOutCubic(remap(t, T(141), T(141) + 0.25));
      (f.w.props.picture as THREE.Object3D).rotation.z = -0.32 * k;
    },
  });
  // 37 hearing tomorrow
  add(143, {
    id: '37 macro: hearing notice "tomorrow"', look: MACRO, set: 'cafe', aperture: 0,
    cam: (t) => frame(V(CAFE_X + 0.2, 1.0, -0.42), push(t, T(143), T(146), 0.9, 0.82), 0, 36, 0.36, 0),
    act: (t, f) => {
      f.couple(t, 'neutral', 'neutral');
      f.sheetAt('court', V(CAFE_X + 0.2, 1.0, -0.42), -0.03);
    },
  });
  // 38 understanding: he turns to her
  add(146, {
    id: '38 crane up: Nader and Hala, he understands', look: CAFE, set: 'cafe',
    cam: (t) => {
      const k = easeInOutSine(remap(t, T(146), T(153)));
      return { pos: V(CAFE_X - 0.8, lerp(1.6, 2.1, k), lerp(2.7, 3.0, k)), tgt: V(CAFE_X + 0.05, 0.95, -0.5), fov: 42 };
    },
    act: (t, f) => {
      const k = remap(t, T(149), T(153));
      const p = V(CAFE_X + 0.35, 0, 0.4).lerp(V(CAFE_X + 0.3, 0, 0.1), k);
      f.put(NADER, p, yawTo(p, HALA_C), { expr: 'worried', exprFrom: 'shocked', exprK: remap(t, T(146), T(150)), arms: 'down' });
      f.put(HALA, HALA_C, yawTo(HALA_C, p), { expr: 'happy', exprFrom: 'worried', exprK: remap(t, T(150), T(153)), arms: 'down' });
      f.put(LAWYER, LAWYER_C, -0.4, { expr: 'happy', arms: 'hips' });
      f.tableProps();
    },
  });
  // 39 end hold: the phone on the table goes dark (loops to the buzzing phone)
  add(153, {
    id: '39 end hold: the message dims on the table, the couple behind', look: CAFE, set: 'cafe', aperture: 0.04,
    cam: () => ({ pos: V(CAFE_X + 0.45, 1.3, 0.2), tgt: V(CAFE_X + 0.14, 0.86, -0.55), fov: 40 }),
    act: (t, f) => {
      f.put(NADER, V(CAFE_X - 0.15, 0, -0.1), yawTo(V(CAFE_X - 0.15, 0, -0.1), HALA_C), { expr: 'happy', arms: 'down' });
      f.put(HALA, HALA_C, yawTo(HALA_C, V(CAFE_X - 0.15, 0, -0.1)), { expr: 'happy', arms: 'down' });
      f.tableProps(true);
      f.phoneFlatAt(V(CAFE_X + 0.18, 0.832, -0.5), 'msg', lerp(1, 0.15, remap(t, T(153), DURATION - 0.3)));
    },
  });
  for (let i = 0; i < L.length; i++) L[i].b = i + 1 < L.length ? L[i + 1].a : DURATION;
  return L;
}

// the film instance used by camera helpers that need world state (set in the constructor)
let f0: Film;

function ringTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.lineCap = 'round';
  for (const [w, col] of [[20, 'rgba(30,20,40,0.85)'], [10, 'rgba(255,255,255,1)']] as [number, string][]) {
    c.lineWidth = w;
    c.strokeStyle = col;
    for (const [cx, a0, a1] of [[176, -0.42, 0.42], [80, Math.PI - 0.42, Math.PI + 0.42]] as [number, number, number][]) {
      c.beginPath();
      c.arc(cx, 128, 66, a0, a1);
      c.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Film {
  core: Core;
  scene = new THREE.Scene();
  sky = new Sky();
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  fog = new THREE.FogExp2('#000000', 0.01);
  env: Record<EnvKind, THREE.Texture>;
  hq: ReturnType<typeof hqLights> | null = null;
  readonly shots: Shot[];
  cast = {} as Record<Who, BeanActor>;
  w: World;
  private mitts: THREE.Mesh[] = [];
  private ringPool: THREE.Mesh[] = [];
  private ringUsed = 0;
  private placed = new Set<Who>();
  private curT = 0;
  readonly stage = new Stage('Lawyer', WORDS);

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    return new Film(canvas, o);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    f0 = this;
    this.core = new Core(canvas, o);
    this.shots = shots();
    this.env = skyLight(this.core.renderer);
    const s = this.scene;
    s.fog = this.fog;
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.w = buildWorld(s);
    // Stage (Bible §22/§24): envHQ environment + every bean through a Performer. No off switch.
    const w = this.w;
    this.stage.environment({
      scene: s, renderer: this.core.renderer, key: this.key, finalMat: this.core.finalMat,
      sets: [w.home, w.street, w.cafe, w.office],
      dress: [
        () => dressLawyer(w), () => texturizeHome(w.home), () => dressHomePlus(w), () => dressStreetPlus(w), () => dressCafePlus(w), () => dressOfficePlus(w),
        () => this.shafts(),
      ],
    });
    this.hq = this.stage.hq;
    for (const k of WHO) {
      const a = new BeanActor(BEAN_SPECS[k]);
      this.cast[k] = a;
      this.stage.cast(k, a, { seed: WHO.indexOf(k) + 1 });
      s.add(a.root, a.blob);
      a.hide();
    }
    this.stage.voice(amp as number[]);
    cueLawyer(this.stage);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 14), clay(BEAN_SPECS[NADER].body));
      m.castShadow = true;
      s.add(m);
      this.mitts.push(m);
    }
    const rt = ringTexture();
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false, fog: false }));
      m.layers.set(1);
      m.renderOrder = 10;
      s.add(m);
      this.ringPool.push(m);
    }
    this.core.collect(s);
  }

  /** env-hq-v2 window light shafts (soft additive volumes, colour pass only; beans keep their BEFORE colour) */
  private shafts() {
    const w = this.w;
    addLightShaft(w.home, { center: V(2.0, 1.48, -2.93), inward: V(0, 0, 1), width: 1.55, height: 1.3, dir: V(-0.3, -0.62, 1), length: 3.0, color: '#fff0d2', intensity: 0.045, seed: 1 });
    addLightShaft(w.cafe, { center: V(CAFE_X - 4.15, 1.7, -0.2), inward: V(1, 0, 0), width: 2.3, height: 1.5, dir: V(1, -0.55, 0.22), length: 3.4, color: '#fff1d6', intensity: 0.04, seed: 2 });
    addLightShaft(w.office, { center: V(OFFICE_X + 1.4, 1.5, -2.9), inward: V(0, 0, 1), width: 2.1, height: 0.8, dir: V(-0.35, -0.45, 1), length: 3.0, color: '#ffb36e', intensity: 0.05, seed: 3 });
  }

  // ------------------------------------------------ actors
  put(k: Who, p: THREE.Vector3, yaw: number, pose: BeanPose) {
    const a = this.cast[k];
    a.place(p.x, p.y, p.z, yaw);
    const t = this.curT;
    const ph = 1.37 * (WHO.indexOf(k) + 1);
    void a;
    // idle breathing sway on top of the shot's pose; blinks, cues, reactions and lip flap come from the Performer
    this.stage.draw(k, Math.round(t * 30), {
      ...pose,
      bob: (pose.bob ?? 0) + (pose.walk === undefined ? 0.008 * Math.sin(t * 2.4 + ph) : 0),
      tilt: (pose.tilt ?? 0) + 0.02 * Math.sin(t * 1.5 + ph),
    });
    this.placed.add(k);
  }
  mouthOf(k: Who) {
    const a = this.cast[k];
    const fwd = V(Math.sin(a.root.rotation.y), 0, Math.cos(a.root.rotation.y));
    return a.root.position.clone().add(V(0, 1.08 * S(k), 0)).addScaledVector(fwd, 0.3 * S(k));
  }
  rings(p: THREE.Vector3, t: number, period: number, size: number, seed: number) {
    for (let k = 0; k < 3; k++) {
      if (this.ringUsed >= this.ringPool.length) return;
      const m = this.ringPool[this.ringUsed++];
      const age = (((t + seed * 0.37) / period + k / 3) % 1 + 1) % 1;
      m.visible = true;
      m.position.copy(p).add(V(0, -0.06, 0));
      m.lookAt(this.core.camera.position);
      m.scale.setScalar(size * (0.35 + 1.1 * age));
      (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 1.6 * (1 - age)) * 0.95;
    }
  }
  couple(t: number, hala: BeanPose['expr'], lawyer: BeanPose['expr'], halaTalk = 0) {
    this.put(HALA, HALA_C, 0.45, { expr: hala, arms: hala === 'happy' ? 'hold' : 'down', hand: 'L', talk: halaTalk, look: [0.2, -0.4] });
    this.put(LAWYER, LAWYER_C, -0.45, { expr: lawyer, arms: 'hold', hand: 'R', look: [-0.2, -0.4] });
    this.tableProps();
    this.cafeExtras(t);
  }
  cafeExtras(t: number) {
    this.put(WAITER, WAITER_C, 0.3, { expr: 'neutral', arms: 'down', look: [0.3, -0.3] });
    this.put(KID, KID_C, 0.6, { expr: 'happy', arms: 'down', look: [0.4, 0], bob: 0.01 * Math.sin(t * 3) });
  }
  // ------------------------------------------------ props
  tableProps(open = false) {
    const w = this.w;
    w.props.papers.visible = true;
    w.props.papers.position.set(CTABLE.x - 0.12, 0.826, CTABLE.z - 0.05);
    w.props.folderOpen.visible = true;
    w.props.folderOpen.position.set(CTABLE.x, 0.828, CTABLE.z - 0.06);
    w.props.folderOpen.rotation.y = open ? 0.2 : 0;
  }
  clock(which: 'home' | 'cafe', h: number) {
    setClock(which === 'home' ? this.w.homeClock : this.w.cafeClock, h);
  }
  door(k: number) {
    this.w.door.rotation.y = -k * 1.3;
  }
  phoneOnTable(t: number, buzz: boolean) {
    const p = this.w.phone;
    p.group.visible = true;
    const j = buzz ? 0.004 * Math.sin(t * 90) * (Math.sin(t * 6) > 0 ? 1 : 0) : 0;
    p.group.position.copy(PHONE_H).add(V(j, 0, 0));
    p.group.rotation.set(-Math.PI / 2, 0, 0.3 + j * 4);
    setScreen(p, 'msg', 1);
  }
  phoneFlatAt(pos: THREE.Vector3, k: 'msg' | 'off', bright: number) {
    const p = this.w.phone;
    p.group.visible = true;
    p.group.position.copy(pos);
    p.group.rotation.set(-Math.PI / 2, 0, 0.5);
    setScreen(p, k, bright);
  }
  /** POV: phone held upright at Nader's chest, camera at his eyes */
  povCam(d: number): Cam {
    const ph = this.povPos();
    return frame(ph, d, 0, 34, 0.36, 0);
  }
  private povPos() {
    return V(0.2, 1.0, -0.95);
  }
  povPhone(k: 'msg', on: number) {
    const p = this.w.phone;
    const pos = this.povPos();
    p.group.visible = true;
    p.group.position.copy(pos);
    p.group.rotation.set(-0.05, 0, 0);
    setScreen(p, k, lerp(0.6, 1, on));
  }
  private mitt(i: number, p: THREE.Vector3) {
    this.mitts[i].visible = true;
    this.mitts[i].position.copy(p);
  }
  phoneInHand(k: Who, side: 'L' | 'R', scr: 'msg' | 'typing', second = false) {
    const p = second ? this.w.phone2 : this.w.phone;
    const a = this.cast[k];
    const h = a.hand(side);
    p.group.visible = true;
    p.group.position.copy(h).add(V(0, 0.08, 0));
    p.group.rotation.set(-0.5, a.root.rotation.y + Math.PI, 0);
    setScreen(p, scr, 1);
  }
  phoneAt(pos: THREE.Vector3, rot: THREE.Vector3) {
    const p = this.w.phone;
    p.group.visible = true;
    p.group.position.copy(pos);
    p.group.rotation.set(rot.x, rot.y, rot.z);
    setScreen(p, 'msg', 1);
  }
  phoneBehind(k: Who) {
    const p = this.w.phone;
    const h = this.cast[k].hand('R');
    p.group.visible = true;
    p.group.position.copy(h).add(V(0, 0.07, 0));
    p.group.rotation.set(0, this.cast[k].root.rotation.y + Math.PI, 0);
    setScreen(p, 'msg', 1);
  }
  phone2At(pos: THREE.Vector3, tilt: number) {
    const p = this.w.phone2;
    p.group.visible = true;
    p.group.position.copy(pos);
    p.group.rotation.set(-tilt, Math.PI, Math.PI);
    setScreen(p, 'typing', 1);
  }
  phone2Down() {
    const p = this.w.phone2;
    p.group.visible = true;
    p.group.position.set(DESK_O.x - 0.25, 0.822, DESK_O.z + 0.15);
    p.group.rotation.set(Math.PI / 2, 0, 0.25);
  }
  /** shown toward Hala and the lawyer: camera behind them looking at the screen held by Nader */
  showPos() {
    return V(CAFE_X + 0.02, 1.15, -0.1);
  }
  showCam(d: number): Cam {
    const p = this.showPos();
    return frame(p, d, Math.PI, 34, 0.36, 0);
  }
  showPhone() {
    const p = this.w.phone;
    const pos = this.showPos();
    p.group.visible = true;
    p.group.position.copy(pos);
    p.group.rotation.set(0.1, Math.PI, 0);
    setScreen(p, 'msg', 1);
    this.put(NADER, V(CAFE_X + 0.02, 0, 0.42), Math.PI, { expr: 'worried', arms: 'down' });
    this.mitt(0, pos.clone().add(V(0.05, -0.075, 0.03)));
    this.mitt(1, pos.clone().add(V(-0.05, -0.07, 0.03)));
  }
  folderAt(p: THREE.Vector3, yaw: number) {
    const f = this.w.props.folder;
    f.visible = true;
    f.position.copy(p);
    f.rotation.set(0, yaw, 0);
  }
  sheetAt(k: 'debt' | 'court' | 'evid', p: THREE.Vector3, roll: number) {
    const s = this.w.props[k];
    s.visible = true;
    s.position.copy(p);
    s.rotation.set(-0.05, 0, roll);
  }

  private resetProps() {
    for (const r of this.ringPool) r.visible = false;
    this.ringUsed = 0;
    for (const m of this.mitts) m.visible = false;
    const w = this.w;
    w.phone.group.visible = false;
    w.phone2.group.visible = false;
    for (const k of ['papers', 'folder', 'folderOpen', 'debt', 'court', 'evid'] as const) w.props[k].visible = false;
    this.door(0);
    w.props.picture.rotation.z = 0;
    setClock(w.homeClock, 4);
    setClock(w.cafeClock, 4.25);
  }

  private setLook(look: Look, cam: Cam, set: Place) {
    this.hemi.color.set(look.hemiSky);
    this.hemi.groundColor.set(look.hemiGround);
    this.hemi.intensity = look.hemi;
    this.scene.environment = this.env[look.envKind];
    this.scene.environmentIntensity = look.env;
    if (this.hq) {
      const interior = set !== 'street';
      this.hq.place(look.shadow[0], look.shadow[1], look.keyDir, interior, look.env);
    }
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
    this.sky.mesh.position.copy(cam.pos);
    const w = this.w;
    w.home.visible = set === 'home';
    w.street.visible = set === 'street';
    w.cafe.visible = set === 'cafe';
    w.office.visible = set === 'office';
  }

  private aim(q: THREE.PerspectiveCamera, c: Cam) {
    q.fov = c.fov ?? 50;
    q.updateProjectionMatrix();
    q.position.copy(c.pos);
    q.up.set(0, 1, 0);
    q.lookAt(c.tgt);
    q.updateMatrixWorld();
  }

  private renderShot(shot: Shot, t: number, weight: number) {
    this.curT = t;
    this.placed.clear();
    this.resetProps();
    shot.act?.(t, this);
    const cam = handheld(shot.cam(t), t, shot.hand ?? 1);
    this.aim(this.core.camera, cam);
    for (const k of WHO) if (!this.placed.has(k)) this.cast[k].hide();
    this.setLook(shot.look, cam, shot.set);
    this.scene.updateMatrixWorld();
    this.stage.probe(Math.round(t * 30), this.core.camera, this.scene);
    this.core.view(this.scene, weight, {
      clear: new THREE.Color(shot.look.clear), ink: shot.look.ink, inkFar: 60, bloom: shot.look.bloom, bloomThreshold: shot.look.bloomThreshold,
      focus: cam.pos.distanceTo(cam.tgt), aperture: shot.aperture ?? (this.hq ? HQ_VIEW.aperture : 0),
      ...(this.hq ? { ao: HQ_VIEW.ao, aoRadius: HQ_VIEW.aoRadius } : {}),
    });
  }

  private shotsAt(t: number): [Shot, number][] {
    const out: [Shot, number][] = [];
    const L = this.shots;
    for (let i = 0; i < L.length; i++) {
      const s = L[i];
      const inD = s.dissolve ? D / 2 : 0;
      const outD = L[i + 1]?.dissolve ? D / 2 : 0;
      if (t < s.a - inD || t >= s.b + outD) continue;
      let w = 1;
      if (inD > 0 && t < s.a + inD) w = remap(t, s.a - inD, s.a + inD);
      if (outD > 0 && t > s.b - outD) w = Math.min(w, 1 - remap(t, s.b - outD, s.b + outD));
      if (w > 0.001) out.push([s, w]);
    }
    if (!out.length) out.push([L[L.length - 1], 1]);
    return out;
  }

  frame(t: number, _fps: number, _quality: number) {
    const list = this.shotsAt(t);
    const two = list.length === 2;
    this.core.begin();
    list.forEach(([shot, w], li) => {
      this.core.setLayer(two ? li : 0);
      this.renderShot(shot, t, two ? 1 : w);
    });
    this.core.setLayer(0);
    const gradeOf = (s: Shot): Grade => ({ ...DEFAULT_GRADE, ...s.look.grade });
    if (two) {
      const [[s0, w0], [s1, w1]] = list;
      this.core.finish(gradeOf(s0), gradeOf(s1), w1 / Math.max(1e-6, w0 + w1));
    } else this.core.finish(gradeOf(list[0][0]));
  }

  dispose() {
    this.core.dispose();
  }
}
export const SHOT_LIST = shots;
export const SHOT_STARTS = () => shots().map((s) => [s.id, s.a, s.b] as const);
// keep imports used
void CAFE_FRONT; void CLOCK_C; void TABLE_H;
