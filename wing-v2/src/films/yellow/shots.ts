import * as THREE from 'three';
import type { BeanPose } from '../../engine/beanCast';
import type { Look } from '../wing2/looks';
import type { Word } from '../../types';
import type { MoveName } from '../../pacing/angle_presets';
import words from './words.json';
import { at, CamPath, evalPath, FPS, Leg, PORTAL } from './cams';
import type { Vec3 } from '../../camera/ricksCameraConfig';
import {
  BANANA_ON_SCREEN, BOWL, BRAIN, BUNCH, CONE_X, CONE_Z, ENG1, ENG2, EYEBALL, HERO_EYE, HERO_HALL, HERO_NATURE, LAMP_X, LAMP_Z, PHONE,
  PIX_WALL_Z, SetName, SLOT, SPECTRUM, SUN_DIR, WALL_Z, X,
} from './world';

// yellow (Yellow): the shot list. 32 shots over the 62.13 s voice. Every camera is a chain of Ricks-library moves
// (cams.ts on src/camera/ricksCameraConfig.ts); transitions: 10 fly-throughs, 6 dissolves (7–8 f), 11 cuts, 4 match cuts.
const W = words as Word[];
export const S = (i: number) => W[i].s;
/** the voice is 62.15 s; the film is 1864 frames = floor(62.15 x 30) */
export const DURATION = 1864 / 30;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const k01 = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const sm = (x: number) => x * x * (3 - 2 * x);

export type Who = 'hero' | 'eng1' | 'eng2';
export interface FilmApi {
  put(who: Who, p: THREE.Vector3, yaw: number, pose: BeanPose): void;
  /** the magnifier in a bean's mitt: lens 0.5 m out along dir, its glass facing `face`; zoom = the lens shows sub-pixels */
  magnifier(who: Who, side: 'L' | 'R', dir: Vec3, zoom: boolean, face?: Vec3): void;
  /** the bowl: pour 0..1 (streams), mix 0..1 (swirl -> brown) */
  paint(pour: number, mix: number): void;
  answer(on: boolean): void;
  /** cone bulbs, 0..1 each (R, G, B) */
  cones(r: number, g: number, b: number): void;
  /** signal pulses along the R, G, B cables at progress k (0..1); null = hidden */
  pulses(r: number | null, g: number | null, b: number | null): void;
  bubble(on: number): void;
  ray(name: 'yellow' | 'red' | 'green' | 'sun', a: THREE.Vector3, b: THREE.Vector3, k: number): void;
  lamps(r: number, g: number, b: number): void;
  holdBanana(who: Who, side: 'L' | 'R'): void;
}

export interface Shot {
  id: string;
  a: number;
  b: number;
  move: MoveName;
  size: 'wide' | 'medium' | 'mcu' | 'cu' | 'ecu' | 'insert' | 'top';
  /** transition INTO this shot: cut / dissolve (tf frames, centred on a) / fly (tf = the portal moves either side) / match */
  transition: 'cut' | 'dissolve' | 'fly' | 'match';
  tf: number;
  set: SetName;
  look: Look;
  cam: CamPath;
  act?: (t: number, f: FilmApi) => void;
  aperture?: number;
}

// ------------------------------------------------------------------ looks (environment only; beans are never graded)
const sky = { top: '#1f78d8', horizon: '#b8e2f6', bottom: '#c4e2f2', clouds: 0.4, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 };
const base: Look = {
  hemiSky: '#eef4f8', hemiGround: '#c9b89a', hemi: 1.45, envKind: 'day', env: 1.0, key: 2.3, keyColor: '#fff3e0', keyDir: SUN_DIR,
  fog: '#dfe9ef', fogDensity: 0.004, clear: '#bfe0f4', tint: [1, 1, 1], ink: 0.45, bloom: 0, bloomThreshold: 2.6,
  grade: { exposure: 1.06, lift: 0.04, gain: 1.0, sat: 1.12, contrast: 1.04, warm: 0.01 }, shadow: [0, -1, 7], sky, lamp: 0,
};
export const LOOKS: Record<SetName, Look> = {
  room: { ...base, shadow: [1.4, -1.2, 6] },
  pix: { ...base, hemi: 0.55, key: 0.7, env: 0.5, clear: '#050507', ink: 0.2, grade: { ...base.grade, exposure: 1.12, sat: 1.18 }, shadow: [X.pix, -1, 8] },
  eye: { ...base, hemiSky: '#f4eeff', hemi: 1.55, clear: '#d8ccff', shadow: [X.eye, -1.5, 7] },
  hall: { ...base, hemiSky: '#ffe8f4', hemiGround: '#a86a9a', hemi: 1.35, key: 1.7, env: 0.85, clear: '#5a2a6a', grade: { ...base.grade, exposure: 1.1 }, shadow: [X.hall, -1.5, 7] },
  nature: { ...base, hemi: 1.25, key: 2.8, clear: '#9fd2f2', grade: { ...base.grade, sat: 1.16 }, shadow: [X.nature, -1.4, 7] },
  lab: { ...base, hemi: 0.32, key: 0.3, env: 0.2, clear: '#20283a', grade: { ...base.grade, exposure: 1.08 }, shadow: [X.lab, -0.5, 7] },
};

// ------------------------------------------------------------------ helpers
const leg = (t: number, to: Leg['to'], frames: number, o: Omit<Leg, 't' | 'to' | 'frames'> = {}): Leg => ({ t, to, frames, ...o });
const C0: Vec3 = [0, 0, 0];
const HERO_AT = V(-0.62, 0, -0.92);
const HERO_YAW = 0.55;
/** the magnifier held up to the banana on the screen (frame 0 and the loop end) */
const MAG_UP: Vec3 = [0.62, 0.55, -0.42];
/** frame 0 of the film: shot 32 ends exactly here (loop A) */
const HOOK_FROM = at('eyeLevelMedium', [-0.05, 1.2, 2.35], [-0.38, 0.5, -1.0], 46, 0, 0.05);
const heroAtPhone = (t: number, f: FilmApi, pose: BeanPose = {}, zoom = false) => {
  f.put('hero', HERO_AT, HERO_YAW, { arms: 'point', hand: 'L', look: [0.5, 0.25], ...pose });
  f.magnifier('hero', 'L', MAG_UP, zoom, [0.25, 0, 1]);
};

export function shots(): Shot[] {
  const L: Shot[] = [];
  const push = (s: Omit<Shot, 'b'>) => L.push({ ...s, b: 0 });

  // 01 0.00 hook: the bean with a giant magnifier at the phone; the camera pushes in from frame 0 and flies on into the screen
  push({
    id: '01 dolly_push_in: hook, bean + magnifier at the banana on the phone', a: 0, move: 'dolly_push_in', size: 'medium', transition: 'cut', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: HOOK_FROM, legs: [
      leg(0, at('dashboardMCU', [-0.12, 1.08, 1.05], [-0.36, 0.55, -1.0], 42, 9, 0.05), 36, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => heroAtPhone(t, f, { arms: 'point' }),
  });
  // 02 1.20 macro: the banana on the screen (fly: the push carries on into the glass)
  push({
    id: '02 macro_insert: the yellow banana on the screen', a: S(5), move: 'macro_insert', size: 'insert', transition: 'fly', tf: 24, set: 'room', look: LOOKS.room,
    cam: { center: [0, 0, 0], from: at('extremeCloseUp', [-0.2, 1.05, 0.6], [-0.02, 1.0, SCREEN()], 40, 0), legs: [
      leg(0, at('extremeCloseUp', [0.32, 1.2, 0.0], [0.06, 1.12, SCREEN()], 38, 8, 0.06), 24, { ease: 'flyThrough', maxRoll: 16 }),
    ] },
    act: (t, f) => heroAtPhone(t, f),
  });
  // 03 2.51 "قرّب بعدسة مكبرة": the bean brings the lens close; the camera pushes into the glass (portal)
  push({
    id: '03 dolly_push_in: the bean raises the magnifier to the screen', a: S(8), move: 'dolly_push_in', size: 'mcu', transition: 'cut', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('eyeLevelMedium', [0.65, 1.05, 0.9], [-0.4, 0.55, -1.2], 42, 0), legs: [
      leg(0, at('eyeLevelMedium', [0.05, 1.0, 0.55], [-0.62, 0.6, -1.1], 40, -12, 0.05), 30, { ease: 'dollyReveal' }),
      leg(1.66, at('portalFlyThrough', [-0.06, 1.11, -1.12], [-0.06, 1.11, -1.6], 52, 14), 16, { ease: 'portalPunch', punch: PORTAL, maxRoll: 18 }),
    ] },
    act: (t, f) => {
      const k = sm(k01(t, S(8), S(9) + 0.3));
      f.put('hero', HERO_AT, HERO_YAW - 0.15 * k, { arms: 'point', hand: 'L', look: [0.6, 0.2] });
      const d: Vec3 = [0.62, 0.55 - 0.1 * k, -0.42 - 0.25 * k];
      f.magnifier('hero', 'L', d, t > S(10), [0.1, 0.05, 1]);
    },
  });
  // 04 4.72 fly into the lens -> the sub-pixel wall: only red and green dots, blue dark
  push({
    id: '04 macro_insert: inside the screen, only red and green sub-pixels', a: S(14), move: 'macro_insert', size: 'ecu', transition: 'fly', tf: 31, set: 'pix', look: LOOKS.pix,
    cam: { center: [X.pix, 5.6, PIX_WALL_Z], from: at('portalFlyThrough', [0.25, 0.1, 0.35], [0.2, 0.0, 0], 56, 0), legs: [
      leg(0, at('lateralTruck', [-0.75, -0.25, 2.6], [-0.3, 0.0, 0], 46, -14, 0.04), 15, { maxRoll: 22 }),
      leg(0.6, at('lateralTruck', [0.85, 0.2, 2.3], [0.45, 0.05, 0], 44, -12, 0.04), 30, { ease: 'corridorLinear' }),
      leg(1.52, at('portalFlyThrough', [0.15, 0.08, 0.18], [0.15, 0.08, -0.5], 54, 16), 10, { ease: 'portalPunch', punch: PORTAL, maxRoll: 20 }),
    ] },
  });
  // 05 6.57 fly back out of the screen to the bean: "how is it bright yellow then?"
  push({
    id: '05 dolly_push_in: out of the screen to the confused bean', a: S(19), move: 'dolly_push_in', size: 'cu', transition: 'fly', tf: 34, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('portalFlyThrough', [0.02, 1.12, -1.38], [0.02, 1.12, -1.6], 54, 0), legs: [
      leg(0, at('eyeLevelMedium', [0.3, 0.92, 0.35], [-0.55, 0.64, -0.92], 38, 18, 0.05), 24, { maxRoll: 22 }),
    ] },
    act: (t, f) => {
      f.put('hero', HERO_AT, 0.95, { arms: 'down', look: [0.2, 0.1], question: sm(k01(t, S(20), S(21))) });
      f.magnifier('hero', 'L', [0.3, -0.9, 0.2], false);
    },
  });
  // 06 8.37 the paint table: "the screen mixes two colours like paints" (crane down to the pots on "ألوان الرسم")
  push({
    id: '06 wide_establish: the room, the bean walks to the paint table', a: S(24), move: 'wide_establish', size: 'wide', transition: 'dissolve', tf: 8, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('highAngleDrone', [2.0, 2.6, 4.4], [2.55, 0.55, -1.5], 48, 0), legs: [
      leg(0, at('highAngleDrone', [2.45, 2.05, 3.6], [2.75, 0.6, -1.5], 46, 12, 0.05), 46, { ease: 'droneAscent' }),
    ] },
    act: (t, f) => {
      const k = sm(k01(t, S(24), S(28)));
      const p = V(1.0 + 1.25 * k, 0, -0.55 - 0.45 * k);
      f.put('hero', p, k < 1 ? 1.35 : 1.0, { arms: 'down', walk: k < 1 ? t * 1.9 : undefined, look: [0.3, 0] });
    },
  });
  // 07 10.80 "وده نص الحكاية": the bean, smug
  push({
    id: '07 dolly_push_in: the bean at the paints, smug', a: S(31), move: 'dolly_push_in', size: 'mcu', transition: 'cut', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('eyeLevelMedium', [3.05, 0.95, 0.75], [2.3, 0.62, -1.0], 40, 0), legs: [
      leg(0, at('eyeLevelMedium', [2.85, 0.93, 0.25], [2.28, 0.65, -1.0], 38, -8, 0.05), 30),
    ] },
    act: (t, f) => f.put('hero', V(2.25, 0, -1.0), 0.75, { arms: 'hips', look: [0.15, 0.1] }),
  });
  // 08 12.19 "بس اخلط بوية حمرا وخضرا": over the bowl, red then green poured in
  push({
    id: '08 crane_down: red and green paint poured into the bowl', a: S(34), move: 'crane_down', size: 'top', transition: 'cut', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: [BOWL.x, BOWL.y, BOWL.z], from: at('topDownFlatLay', [0.15, 2.6, 1.35], [0, 0.0, 0], 40, 0), legs: [
      leg(0, at('topDownFlatLay', [0.05, 2.05, 1.1], [0, 0.0, 0.05], 38, 12, 0.05), 46, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => {
      f.put('hero', V(2.25, 0, -1.0), 1.0, { arms: 'carry', look: [0.6, -0.6] });
      f.paint(k01(t, S(36), S(38) + 0.4), k01(t, S(38), S(39)));
    },
  });
  // 09 14.12 "يطلع بني، مش أصفر!": brown; tilt up to the sign
  push({
    id: '09 macro_insert: brown, not yellow; up to the sign', a: S(39), move: 'macro_insert', size: 'insert', transition: 'dissolve', tf: 7, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('extremeCloseUp', [BOWL.x + 0.3, 1.05, BOWL.z + 0.55], [BOWL.x, 0.65, BOWL.z], 38, 0), legs: [
      leg(0, at('extremeCloseUp', [BOWL.x + 0.2, 1.0, BOWL.z + 0.45], [BOWL.x, 0.66, BOWL.z], 36, 4, 0.06), 18),
      leg(0.76, at('lowAngleHero', [3.35, 1.05, 0.9], [3.2, 1.95, -3.0], 42, -9, 0.04), 24, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => {
      f.put('hero', V(2.35, 0, -1.05), 0.9, { arms: 'down', look: [0.5, -0.5] });
      f.paint(1, 1);
      f.answer(true);
    },
  });
  // 10 15.80 "طب لو بيعملوا بني، الشاشة عملت أصفر إزاي؟": the bean with the brown bowl, then over her shoulder to the phone
  push({
    id: '10 ots: brown bowl in hand, then over the shoulder to the yellow screen', a: S(43), move: 'ots', size: 'medium', transition: 'cut', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('eyeLevelMedium', [3.15, 0.98, 0.65], [2.3, 0.66, -1.0], 40, 0), legs: [
      leg(0, at('eyeLevelMedium', [2.95, 0.95, 0.35], [2.3, 0.66, -1.0], 38, 6, 0.04), 20),
      leg(1.24, at('dashboardMCU', [4.1, 1.55, -0.15], [0.1, 0.95, -1.6], 40, -12, 0.04), 40, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => {
      const turn = sm(k01(t, S(47) - 0.2, S(47) + 0.5));
      f.put('hero', V(2.3, 0, -1.0), 0.75 - 2.5 * turn, { arms: 'down', look: [0.2, 0.2] });
      f.paint(1, 1);
      f.answer(true);
    },
  });
  // 11 18.76 "السر مش في الشاشة": low tilt up the phone, the bean shakes her head
  push({
    id: '11 low_tilt_up: the phone from below, the bean shakes her head', a: S(51), move: 'low_tilt_up', size: 'wide', transition: 'match', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('lowAngleHero', [-0.95, 0.28, 1.05], [-0.05, 0.55, -1.6], 44, 0), legs: [
      leg(0, at('lowAngleHero', [-0.85, 0.36, 0.85], [0.0, 1.15, -1.6], 42, 10, 0.05), 34, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => f.put('hero', V(-0.5, 0, -1.0), 0.5, { arms: 'hips', look: [0.3, 0.3] }),
  });
  // 12 20.19 "السر في ثغرة جوه عينك": the giant eye; push, then into the pupil (portal)
  push({
    id: '12 dolly_push_in: the giant eye, into the pupil', a: S(55), move: 'dolly_push_in', size: 'cu', transition: 'dissolve', tf: 7, set: 'eye', look: LOOKS.eye,
    cam: { center: [EYEBALL.x, 0, 0], from: at('lowAngleHero', [0.9, 0.9, 5.4], [0, 1.85, EYEBALL.z], 46, 0), legs: [
      leg(0, at('lowAngleHero', [0.45, 1.6, 2.9], [0, 2.2, EYEBALL.z], 44, -9, 0.04), 36, { ease: 'dollyReveal' }),
      leg(1.4, at('portalFlyThrough', [0, EYEBALL.y, -0.62], [0, EYEBALL.y, EYEBALL.z], 50, 16), 18, { ease: 'portalPunch', punch: PORTAL, maxRoll: 20 }),
    ] },
  });
  // 13 22.18 inside the eye: three sensors (fly out of the dark)
  push({
    id: '13 crane_up: inside the eye, three cone sensors', a: S(60), move: 'crane_up', size: 'wide', transition: 'fly', tf: 34, set: 'hall', look: LOOKS.hall,
    cam: { center: [X.hall, 0, 0], from: at('portalFlyThrough', [0.05, 0.75, 0.2], [0.05, 1.0, CONE_Z], 56, 0), legs: [
      leg(0, at('highAngleDrone', [0.2, 2.6, 5.6], [-0.15, 0.55, CONE_Z], 50, 14, 0.05), 16, { maxRoll: 18 }),
    ] },
    act: (t, f) => f.put('hero', HERO_HALL, -0.6, { arms: 'down', look: [-0.5, 0.3] }),
  });
  // 14 24.08 "أحمر، أخضر، وأزرق": track along the cones, each bulb lights as it is named
  push({
    id: '14 ground_track: red, green, blue sensors light in turn', a: S(65), move: 'ground_track', size: 'medium', transition: 'cut', tf: 0, set: 'hall', look: LOOKS.hall,
    cam: { center: [X.hall, 0, 0], from: at('lateralTruck', [-1.1, 1.8, 3.3], [-0.75, 0.8, CONE_Z], 46, 0), legs: [
      leg(0, at('lateralTruck', [1.0, 1.8, 3.3], [0.65, 0.8, CONE_Z], 46, -12, 0.04), 46, { ease: 'corridorLinear' }),
    ] },
    act: (t, f) => {
      f.cones(t > S(65) ? 1 : 0, t > S(66) ? 1 : 0, t > S(67) ? 1 : 0);
      f.put('hero', HERO_HALL, -0.6, { arms: 'down', look: [-0.6, 0.3] });
    },
  });
  // 15 25.91 "ومفيش مستشعر أصفر!": the empty slot
  push({
    id: '15 macro_insert: the empty yellow slot, crossed out', a: S(68), move: 'macro_insert', size: 'insert', transition: 'cut', tf: 0, set: 'hall', look: LOOKS.hall,
    cam: { center: [SLOT.x, 0, SLOT.z], from: at('extremeCloseUp', [-0.35, 1.15, 2.1], [0.05, 0.62, 0], 40, 0), legs: [
      leg(0, at('extremeCloseUp', [-0.2, 1.1, 1.65], [0.05, 0.65, 0], 38, 5, 0.06), 22),
    ] },
    act: (t, f) => {
      f.cones(1, 1, 1);
      f.put('hero', V(SLOT.x + 0.62, 0, SLOT.z + 0.55), -0.6, { arms: 'up', look: [-0.6, -0.3] });
    },
  });
  // 16 27.52 "طب إزاي بتشوف موزة صفرا في الطبيعة؟": a banana plant in the sun; crane down, then push into the bunch
  push({
    id: '16 wide_establish: a banana plant in the sun', a: S(71), move: 'wide_establish', size: 'wide', transition: 'dissolve', tf: 8, set: 'nature', look: LOOKS.nature,
    cam: { center: [X.nature, 0, 0], from: at('highAngleDrone', [-0.5, 3.8, 3.8], [-0.2, 1.4, -1.8], 46, 0), legs: [
      leg(0, at('highAngleDrone', [-0.6, 1.75, 3.1], [-0.35, 1.0, -1.6], 46, 10, 0.05), 38, { ease: 'droneAscent' }),
      leg(1.78, at('portalFlyThrough', [BUNCH.x - X.nature + 0.05, BUNCH.y, BUNCH.z + 0.5], [BUNCH.x - X.nature, BUNCH.y - 0.05, BUNCH.z], 52, 14), 14, { ease: 'portalPunch', punch: PORTAL, maxRoll: 18 }),
    ] },
    act: (t, f) => f.put('hero', HERO_NATURE, 0.35, { arms: 'point', hand: 'L', look: [0.4, 0.9] }),
  });
  // 17 29.77 "الضوء الأصفر الحقيقي بيقع بين الأحمر والأخضر": ride the yellow light to the spectrum, track red -> yellow -> green, into the yellow
  push({
    id: '17 ground_track: real yellow light sits between red and green', a: S(78), move: 'ground_track', size: 'insert', transition: 'fly', tf: 38, set: 'nature', look: LOOKS.nature,
    cam: { center: [SPECTRUM.x, SPECTRUM.y, SPECTRUM.z], from: at('portalFlyThrough', [-2.3, 0.2, -0.2], [-1.5, 0.0, -0.4], 54, 0), legs: [
      leg(0, at('lateralTruck', [0.45, -0.35, 3.1], [0.25, -0.2, 0], 48, -16, 0.04), 24, { maxRoll: 20 }),
      leg(1.2, at('lateralTruck', [-0.55, -0.35, 2.95], [-0.05, -0.2, 0], 48, 12, 0.04), 24, { ease: 'corridorLinear' }),
      leg(2.25, at('portalFlyThrough', [-0.25, 0.15, 0.35], [-0.25, 0.15, -0.2], 52, 14), 13, { ease: 'portalPunch', punch: PORTAL, maxRoll: 18 }),
    ] },
    act: (t, f) => {
      f.ray('sun', BUNCH.clone().add(V(0.3, 0.1, 0.4)), SPECTRUM.clone().add(V(-0.3, 0.3, 0.1)), sm(k01(t, S(78), S(80))));
    },
  });
  // 18 32.47 "فيشغّل المستشعرين سوا": the yellow beam lands between R and G; both bulbs light
  push({
    id: '18 crane_up: the yellow beam lights red and green together', a: S(85), move: 'crane_up', size: 'wide', transition: 'fly', tf: 31, set: 'hall', look: LOOKS.hall,
    cam: { center: [(CONE_X[0] + CONE_X[1]) / 2, 0, CONE_Z], from: at('portalFlyThrough', [0.05, 3.9, 1.6], [0, 1.2, 0], 54, 0), legs: [
      leg(0, at('highAngleDrone', [0.15, 1.85, 5.2], [-0.25, 0.7, 0], 48, 14, 0.05), 18, { maxRoll: 18 }),
    ] },
    act: (t, f) => {
      const k = sm(k01(t, S(85), S(86)));
      f.ray('yellow', V((CONE_X[0] + CONE_X[1]) / 2, 5.4, 1.4), V((CONE_X[0] + CONE_X[1]) / 2, 1.15, CONE_Z), 0.35 + 0.65 * k);
      f.cones(k, k, 0);
      f.put('hero', HERO_HALL, -0.7, { arms: 'up', look: [-0.6, 0.4] });
    },
  });
  // 19 34.27 "ومخك يترجم الإشارتين: أصفر!": two pulses climb to the brain; the brain says yellow
  push({
    id: '19 crane_up: two signals climb to the brain, which says yellow', a: S(88), move: 'crane_up', size: 'medium', transition: 'cut', tf: 0, set: 'hall', look: LOOKS.hall,
    cam: { center: [X.hall, 0, 0], from: at('lowAngleHero', [-0.4, 1.7, 1.6], [-0.4, 1.9, CONE_Z], 44, 0), legs: [
      leg(0, at('lowAngleHero', [0.1, 3.0, 0.4], [0.0, 3.15, BRAIN.z], 46, -12, 0.04), 40, { ease: 'droneAscent' }),
      leg(1.58, at('eyeLevelMedium', [0.05, 3.55, -0.2], [0.0, 3.45, BRAIN.z], 44, 12, 0.06), 12),
    ] },
    act: (t, f) => {
      f.cones(1, 1, 0);
      const k = k01(t, S(88), S(91));
      f.pulses(k, k, null);
      f.bubble(sm(k01(t, S(91) - 0.1, S(91) + 0.2)));
    },
  });
  // 20 36.67 "وهنا المهندسين قفشوا الثغرة": the engineers at the blueprint
  push({
    id: '20 wide_establish: the engineers spot the loophole on the blueprint', a: S(92), move: 'wide_establish', size: 'wide', transition: 'dissolve', tf: 7, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab, 0, 0], from: at('lateralTruck', [-0.9, 2.0, 4.6], [-2.35, 0.5, -0.6], 46, 0), legs: [
      leg(0, at('lateralTruck', [-1.25, 1.85, 4.0], [-2.4, 0.55, -0.6], 46, -12, 0.05), 46),
    ] },
    act: (t, f) => {
      f.put('eng1', V(X.lab - 2.25, 0, 0.35), -0.35, { arms: 'point', hand: 'R', look: [-0.6, 0.1] });
      f.put('eng2', V(X.lab - 1.45, 0, 0.0), -0.6, { arms: 'hips', look: [-0.7, 0.1] });
    },
  });
  // 21 38.65 "عملوا إيه؟ نوّروا لمبة حمرا جنب لمبة خضرا!": ECU smug engineer, pull back to the lamps, red then green on the wall
  push({
    id: '21 ecu_face: what did they do? a red lamp next to a green lamp', a: S(96), move: 'ecu_face', size: 'ecu', transition: 'cut', tf: 0, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab, 0, 0], from: at('extremeCloseUp', [-0.82, 1.25, 3.45], [-1.1, 0.98, 2.0], 38, 0), legs: [
      leg(0, at('extremeCloseUp', [-0.9, 1.23, 3.25], [-1.1, 0.99, 2.0], 36, 6, 0.06), 14),
      leg(1.19, at('highAngleDrone', [0.2, 2.9, 5.6], [0.0, 1.45, WALL_Z], 50, 10, 0.04), 40, { ease: 'dollyReveal' }),
      leg(2.9, at('portalFlyThrough', [0.0, 2.1, WALL_Z + 0.55], [0.0, 2.05, WALL_Z], 52, 14), 12, { ease: 'portalPunch', punch: PORTAL, maxRoll: 18 }),
    ] },
    act: (t, f) => {
      f.put('eng1', V(X.lab - 1.1, 0, 2.0), 0.25, { arms: t < S(98) ? 'hips' : 'point', hand: 'L', look: [0.3, 0.1] });
      f.put('eng2', V(X.lab + 1.1, 0, 2.0), -0.25, { arms: 'point', hand: 'R', look: [-0.3, 0.1] });
      f.lamps(sm(k01(t, S(99), S(99) + 0.2)), sm(k01(t, S(102), S(102) + 0.2)), 0);
    },
  });
  // 22 42.04 "عينك بعتت نفس الإشارتين": red and green beams light the same two sensors
  push({
    id: '22 crane_down: the red and green lamps light the same two sensors', a: S(104), move: 'crane_down', size: 'wide', transition: 'fly', tf: 32, set: 'hall', look: LOOKS.hall,
    cam: { center: [(CONE_X[0] + CONE_X[1]) / 2, 0, CONE_Z], from: at('portalFlyThrough', [0.0, 4.3, 0.9], [0, 1.3, 0], 54, 0), legs: [
      leg(0, at('highAngleDrone', [-0.45, 1.85, 5.2], [-0.1, 0.7, 0], 48, -14, 0.05), 20, { maxRoll: 18 }),
    ] },
    act: (t, f) => {
      const k = sm(k01(t, S(104), S(105) + 0.2));
      f.ray('red', V(CONE_X[0] - 0.4, 5.2, 1.6), V(CONE_X[0], 1.62, CONE_Z), 0.4 + 0.6 * k);
      f.ray('green', V(CONE_X[1] + 0.4, 5.2, 1.6), V(CONE_X[1], 1.62, CONE_Z), 0.4 + 0.6 * k);
      f.cones(k, k, 0);
    },
  });
  // 23 43.81 "ومخك صدّق إنه أصفر": the brain again, convinced
  push({
    id: '23 dolly_push_in: the brain believes it is yellow', a: S(108), move: 'dolly_push_in', size: 'cu', transition: 'match', tf: 0, set: 'hall', look: LOOKS.hall,
    cam: { center: [X.hall, 0, 0], from: at('eyeLevelMedium', [0.7, 3.4, 0.6], [0.0, 3.4, BRAIN.z], 44, 0), legs: [
      leg(0, at('eyeLevelMedium', [0.35, 3.5, -0.3], [0.0, 3.45, BRAIN.z], 44, 12, 0.05), 40, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => {
      f.cones(1, 1, 0);
      const k = k01(t, S(108), S(111));
      f.pulses(k, k, null);
      f.bubble(sm(k01(t, S(111) - 0.1, S(111) + 0.2)));
    },
  });
  // 24 45.54 "بس الخدعة مش للأصفر بس!": the second engineer winks at the blue lamp; push into its lens (portal)
  push({
    id: '24 dolly_push_in: not just yellow, the blue lamp', a: S(112), move: 'dolly_push_in', size: 'mcu', transition: 'cut', tf: 0, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab, 0, 0], from: at('eyeLevelMedium', [1.15, 1.5, -0.9], [1.05, 0.85, 1.8], 42, 0), legs: [
      leg(0, at('eyeLevelMedium', [1.0, 1.45, -0.35], [1.05, 0.85, 1.8], 40, 12, 0.05), 30, { ease: 'dollyReveal' }),
      leg(1.6, at('portalFlyThrough', [0.5, 1.4, LAMP_Z - 0.6], [0.5, 1.42, LAMP_Z], 52, -14), 12, { ease: 'portalPunch', punch: PORTAL, maxRoll: 18 }),
    ] },
    act: (t, f) => {
      f.lamps(1, 1, 0);
      f.put('eng2', V(X.lab + 1.05, 0, 1.8), Math.PI + 0.3, { arms: 'point', hand: 'L', look: [0.4, 0.1] });
    },
  });
  // 25 47.53 "بالتلات لمبات دول": all three lamps: the red / green / blue circles on the wall
  push({
    id: '25 crane_up: three lamps, three circles of light', a: S(117), move: 'crane_up', size: 'wide', transition: 'fly', tf: 30, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab, 0, 0], from: at('portalFlyThrough', [0.0, 1.5, WALL_Z + 0.45], [0.0, 1.5, WALL_Z], 54, 0), legs: [
      leg(0, at('lowAngleHero', [0.25, 1.35, 1.75], [0.0, 1.8, WALL_Z], 50, 12, 0.05), 18, { maxRoll: 18 }),
    ] },
    act: (t, f) => {
      f.lamps(1, 1, sm(k01(t, S(117), S(118))));
    },
  });
  // 26 49.35 "ستاشر مليون لون": the 16,000,000 board
  push({
    id: '26 macro_insert: 16,000,000 colours', a: S(122), move: 'macro_insert', size: 'insert', transition: 'cut', tf: 0, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab + 3.1, 2.45, WALL_Z], from: at('extremeCloseUp', [0.45, -0.35, 4.4], [0, -0.55, 0], 46, 0), legs: [
      leg(0, at('extremeCloseUp', [0.2, -0.35, 3.9], [0, -0.52, 0], 46, 5, 0.06), 26),
    ] },
    act: (t, f) => f.lamps(1, 1, 1),
  });
  // 27 51.00 "أحمر وأزرق يعملوا بنفسجي": only red and blue: purple where they overlap
  push({
    id: '27 ground_track: red + blue = purple on the wall', a: S(125), move: 'ground_track', size: 'cu', transition: 'cut', tf: 0, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab, 0, 0], from: at('lateralTruck', [-0.75, 1.75, 1.0], [-0.3, 1.55, WALL_Z], 44, 0), legs: [
      leg(0, at('lateralTruck', [0.4, 1.75, 0.9], [0.05, 1.5, WALL_Z], 44, -12, 0.04), 36),
    ] },
    act: (t, f) => f.lamps(1, 0, 1),
  });
  // 28 52.60 "والتلاتة سوا يعملوا أبيض!": all three, white at the centre; pull out, then into the white (portal)
  push({
    id: '28 orbit_reveal: all three make white', a: S(129), move: 'orbit_reveal', size: 'wide', transition: 'match', tf: 0, set: 'lab', look: LOOKS.lab,
    cam: { center: [X.lab, 0, 0], from: at('eyeLevelMedium', [-0.6, 1.85, -1.4], [0.0, 1.85, WALL_Z], 44, 0), legs: [
      leg(0, at('highAngleDrone', [0.35, 2.9, 5.6], [0.0, 1.45, WALL_Z], 50, 12, 0.04), 30, { ease: 'dollyReveal' }),
      leg(1.12, at('portalFlyThrough', [0.0, 1.88, WALL_Z + 0.5], [0.0, 1.88, WALL_Z], 52, 16), 12, { ease: 'portalPunch', punch: PORTAL, maxRoll: 20 }),
    ] },
    act: (t, f) => {
      f.lamps(1, sm(k01(t, S(129), S(129) + 0.25)), 1);
      f.put('eng1', V(X.lab - 1.1, 0, 2.0), Math.PI - 0.3, { arms: 'up', look: [0.3, 0.6] });
      f.put('eng2', V(X.lab + 1.1, 0, 2.0), Math.PI + 0.3, { arms: 'up', look: [-0.3, 0.6] });
    },
  });
  // ---------------- the end montage (54 - 59 s), then the held callback
  // 29 54.08 "شاشتك عمرها ما طلّعت أصفر": back among the sub-pixels, banked hard; into a lit pair (portal)
  push({
    id: '29 ground_track: the screen never made yellow', a: S(133), move: 'ground_track', size: 'ecu', transition: 'fly', tf: 27, set: 'pix', look: LOOKS.pix,
    cam: { center: [X.pix, 5.6, PIX_WALL_Z], from: at('portalFlyThrough', [-0.3, 0.6, 0.3], [-0.2, 0.3, 0], 56, 0), legs: [
      leg(0, at('lateralTruck', [0.9, -0.45, 2.7], [0.3, -0.1, 0], 46, 30, 0.04), 16, { maxRoll: 32 }),
      leg(0.62, at('lateralTruck', [-0.8, -0.05, 2.3], [-0.4, 0.0, 0], 44, -12, 0.04), 30, { ease: 'corridorLinear' }),
      leg(1.73, at('portalFlyThrough', [-0.25, 0.02, 0.18], [-0.25, 0.02, -0.5], 54, 14), 12, { ease: 'portalPunch', punch: PORTAL, maxRoll: 18 }),
    ] },
  });
  // 30 56.21 "مخك هو اللي بيخترعه!": the brain invents it
  push({
    id: '30 dolly_push_in: your brain invents it', a: S(138), move: 'dolly_push_in', size: 'cu', transition: 'fly', tf: 30, set: 'hall', look: LOOKS.hall,
    cam: { center: [X.hall, 0, 0], from: at('portalFlyThrough', [0.05, 4.4, -3.25], [0.0, 4.5, BRAIN.z], 54, 0), legs: [
      leg(0, at('eyeLevelMedium', [-0.45, 3.5, -0.3], [0.0, 3.45, BRAIN.z], 44, -14, 0.05), 18, { maxRoll: 18 }),
    ] },
    act: (t, f) => {
      f.cones(1, 1, 0);
      f.bubble(1);
    },
  });
  // 31 57.98 "بص تاني على الموزة الصفرا": the banana on the screen again (callback to shot 2)
  push({
    id: '31 macro_insert: look at the banana again', a: S(142), move: 'macro_insert', size: 'insert', transition: 'dissolve', tf: 7, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('extremeCloseUp', [-0.15, 1.1, 0.25], [-0.02, 1.0, SCREEN()], 40, 0), legs: [
      leg(0, at('extremeCloseUp', [0.32, 1.2, 0.0], [0.06, 1.12, SCREEN()], 38, 8, 0.06), 20),
    ] },
    act: (t, f) => heroAtPhone(t, f),
  });
  // 32 59.01 the held end (3.1 s): the bean at the phone, now smug and in on the trick; eases back to frame 0 (loop A)
  push({
    id: '32 dolly_push_in (reverse, held): the callback, ends on frame 0', a: 59.01, move: 'dolly_push_in', size: 'medium', transition: 'match', tf: 0, set: 'room', look: LOOKS.room,
    cam: { center: C0, from: at('dashboardMCU', [-0.12, 1.08, 1.05], [-0.36, 0.55, -1.0], 42, 0), legs: [
      leg(0, loopEnd(), 48, { ease: 'dollyReveal' }),
    ] },
    act: (t, f) => heroAtPhone(t, f, { arms: 'point' }, t > 60.2),
  });

  for (let i = 0; i < L.length; i++) {
    L[i].b = L[i + 1]?.a ?? DURATION;
    if (!(L[i].b > L[i].a)) throw new Error('shot ' + L[i].id + ': starts must increase');
  }
  // pacing pass (Ricks10, mode channelBalanced): a move fills at least ~70% of its leg (camera moving ~71% of the film,
  // no single move over 3 s) and a real move banks at least 11–12° (roll median ~12°, level again at rest). The held
  // end (shot 32) keeps its 1.5 s hold.
  for (const s of L) {
    if (s === L[L.length - 1]) continue;
    s.cam.legs.forEach((l, k) => {
      const avail = (s.cam.legs[k + 1]?.t ?? s.b - s.a) - l.t;
      if (l.ease !== 'portalPunch') l.frames = Math.min(90, Math.max(l.frames, Math.round(avail * FPS * 0.6)));
      const r = l.to.bankRollDeg;
      if (r !== 0 && Math.abs(r) < 11 && s.size !== 'insert' && s.size !== 'ecu') l.to = { ...l.to, bankRollDeg: Math.sign(r) * 12 };
    });
  }
  return L;
}

function SCREEN() {
  return BANANA_ON_SCREEN.z;
}

/** the last shot's resting preset: HOOK_FROM backed off by its own micro push, so after the hold it sits exactly on frame 0 */
function loopEnd() {
  const p = HOOK_FROM;
  const d = new THREE.Vector3(...p.lookAtOffset).sub(new THREE.Vector3(...p.positionOffset));
  const n = d.clone().normalize();
  const pushM = 0.05 * d.length();
  const pos = new THREE.Vector3(...p.positionOffset).addScaledVector(n, -pushM);
  return { ...p, positionOffset: [pos.x, pos.y, pos.z] as Vec3, microPushZ: -pushM, bankRollDeg: -6 };
}

// ------------------------------------------------------------------ the shot list as framing_check reads it
export interface ShotStats {
  motion: number;
  camEvents: number;
  microPush: number;
  rollPeak: number[];
}
/** measured from the real camera chain, frame by frame: share of frames moving, legs after the first, the largest hold push */
export function measure(s: Shot): ShotStats {
  const n = Math.max(1, Math.round((s.b - s.a) * FPS));
  let mv = 0;
  const peaks = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const t = s.a + i / FPS;
    const c = evalPath(s.cam, s.a, s.b, t);
    if (c.moving) mv++;
    peaks.set(c.leg, Math.max(peaks.get(c.leg) ?? 0, Math.abs(c.rollRad) * 180 / Math.PI));
  }
  const push = Math.max(...s.cam.legs.map((l) => {
    const p = l.to;
    const d = Math.hypot(p.positionOffset[0] - p.lookAtOffset[0], p.positionOffset[1] - p.lookAtOffset[1], p.positionOffset[2] - p.lookAtOffset[2]);
    return Math.abs(p.microPushZ) / d;
  }));
  return { motion: mv / n, camEvents: s.cam.legs.length - 1, microPush: push, rollPeak: [...peaks.values()] };
}
export { ENG1, ENG2, LAMP_X, PHONE, HERO_AT };
