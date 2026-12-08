// "Yellow" (مفيش ولا نقطة صفرا على شاشتك) — 62.3 s Arabic Short rebuilt on the Gemini kit.
// - Cast from the 52-character library via createActor(): proof_june (host), proof_ray (painter),
//   engineer + s4_wire (the two engineers).
// - Every shot boundary, prop cue and light cue is locked to words.json through at('الكلمة').
// - Shots follow the words: a new picture wherever the narration names a new thing.
// - Framing goes through F(): the subject's bottom..top always fills the frame from 15% to 62% of its height,
//   so the caption band (y 0.705) falls under the subject, never on a face or a key prop.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { createActor } from '../../engine/characters';
import { Sky } from '../../engine/sky';
import { Cam, DISSOLVE_SEC, drift, handheld, joinAt, JoinableShot } from '../../engine/camera';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, World, ZONE_B, ZONE_C, ZONE_D } from './world';
import { EnvKind, EYE_CHAMBER, LAB, Look, MACRO_RGB, skyLight, STUDIO, TRIM, WORKSHOP } from './looks';
import words from './words.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Shot extends JoinableShot {
  look: Look;
  act?: (t: number, f: Film) => void;
  shutter?: number;
  shutterMax?: number;
  grade?: (t: number) => Partial<Grade>;
  aperture?: number;
  hand?: number;
  focus?: (t: number) => number;
}

const WORDS = words as Word[];
/** start of the n-th saying of a word */
export function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`yellow: "${w}" (#${n}) is not in words.json`);
  return hit.s;
}

export const DURATION = WORDS[WORDS.length - 1].e + 0.45;

export const W = {
  pointDot: at('نقطة', 0),
  screen0: at('شاشتك', 0),
  loupe: at('قرب'),
  banana: at('موزة', 0),
  macro: at('ما', 0),
  dots: at('نقط'),
  red0: at('حمرا', 0),
  green0: at('وخضرا', 0),
  how0: at('طب', 0),
  bright: at('فاقعة'),
  paint: at('هتقول'),
  art: at('الرسم'),
  but0: at('بس', 0),
  mix: at('اخلط'),
  red1: at('حمرا', 1),
  green1: at('وخضرا', 1),
  brown: at('يطلع'),
  notYellow: at('مش', 0),
  how1: at('طب', 1),
  screen1: at('الشاشة', 1),
  secret0: at('السر', 0),
  secret1: at('السر', 1),
  inside: at('جوه'),
  has: at('فيها'),
  only: at('بس', 1),
  coneR: at('أحمر', 0),
  coneG: at('أخضر'),
  coneB: at('وأزرق', 0),
  noSensor: at('ومفيش'),
  nature: at('طب', 2),
  light: at('الضوء'),
  falls: at('بيقع'),
  fires: at('فيشغل'),
  brain0: at('ومخك', 0),
  yellow0: at('أصفر', 3),
  engineers: at('وهنا'),
  caught: at('قفشوا'),
  what: at('إيه'),
  lit: at('نوروا'),
  lampR: at('حمرا', 2),
  lampG: at('خضرا'),
  eyeSent: at('عينك', 2),
  brain1: at('ومخك', 1),
  yellow1: at('أصفر', 4),
  trick: at('بس', 2),
  three: at('بالتلات'),
  phone: at('موبايلك'),
  magenta: at('أحمر', 1),
  purple: at('بنفسجي'),
  all3: at('والتلاتة'),
  white: at('أبيض'),
  never: at('شاشتك', 1),
  never5: at('أصفر', 5),
  invents: at('مخك'),
  look: at('بص'),
  now: at('دلوقتي'),
  lastDot: at('نقطة', 1),
  end: DURATION,
};

function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

// ---------------------------------------------------------------------------------------------
// Framing: fit [bottom, top] of a subject at (x, z) between 15% and 62% of the frame height.
// k > 1 backs the camera off (subject smaller, still above the caption band); az swings the camera
// round the subject (0 = from +z); elev raises it as a share of the distance.
// ---------------------------------------------------------------------------------------------
interface Fr {
  pos: THREE.Vector3;
  tgt: THREE.Vector3;
  fov: number;
}
function F(x: number, z: number, bottom: number, top: number, o: { fov?: number; az?: number; elev?: number; k?: number; dy?: number } = {}): Fr {
  const fov = o.fov ?? 44;
  const tn = Math.tan(((fov / 2) * Math.PI) / 180);
  const half = (top - bottom) / 0.94;
  const dist = (half / tn) * (o.k ?? 1);
  const ty = top - 0.7 * half + (o.dy ?? 0);
  const az = o.az ?? 0;
  const el = o.elev ?? 0.06;
  const tgt = V(x, ty, z);
  const pos = V(x + Math.sin(az) * dist, ty + el * dist, z + Math.cos(az) * dist);
  return { pos, tgt, fov };
}
const off = (o: THREE.Vector3, f: Fr): Fr => ({ pos: f.pos.clone().add(o), tgt: f.tgt.clone().add(o), fov: f.fov });

/** eased move between two framings, always drifting (100% moving camera) */
function mv(a: number, b: number, A: Fr, B: Fr, ease: (x: number) => number = easeInOutSine, dk = 0.8) {
  return (t: number): Cam => {
    const u = ease(remap(t, a, b));
    return { pos: drift(A.pos.clone().lerp(B.pos, u), t, dk), tgt: A.tgt.clone().lerp(B.tgt, u), fov: lerp(A.fov, B.fov, u) };
  };
}
/** snap zoom: camera stays, fov punches from the wide framing's to the tight one's */
function snap(a: number, b: number, wide: Fr, tight: Fr, dur = 0.3) {
  return (t: number): Cam => {
    const u = 1 - Math.pow(1 - Math.min(1, remap(t, a, a + dur)), 4);
    return { pos: drift(wide.pos, t, 0.8), tgt: wide.tgt.clone().lerp(tight.tgt, u), fov: lerp(wide.fov, tight.fov, u), roll: Math.sin(Math.PI * u) * 0.015 };
  };
}
/** snap-zoom target framing: same camera, narrower fov, subject [bottom, top] fills 15–62% */
function tightFrom(wide: Fr, bottom: number, top: number): Fr {
  const d = wide.pos.distanceTo(wide.tgt);
  const half = (top - bottom) / 0.94;
  const fov = (2 * Math.atan(half / d) * 180) / Math.PI;
  const tgt = wide.tgt.clone();
  tgt.y = top - 0.7 * half;
  return { pos: wide.pos.clone(), tgt, fov };
}

// ---------------------------------------------------------------------------------------------
// Places (world coordinates)
// ---------------------------------------------------------------------------------------------
const B = ZONE_B;
const C = ZONE_C;
const D = ZONE_D;
const JUNE_A = V(-0.85, 0, 0.6); // studio, front-left of the phone
const JUNE_B = V(1.0, 0, 0.35); // workshop, in front of the bench by the vat
const RAY = B.clone().add(V(-2.45, 0, -0.2)); // painter at the bench's left end, easel behind him
const ENG = D.clone().add(V(-1.2, 0, 0.3)); // engineers in front of the bench, either side of the lever
const WIRE = D.clone().add(V(1.2, 0, 0.3));

// Studio framings
const PHONE = F(0, -1.6, 0.25, 2.6, { fov: 46 }); // whole phone on its stand
const BANANA = F(0, -1.6, 0.92, 1.85, { fov: 40 }); // the banana on the screen
const MACRO = F(0, -1.45, 1.05, 1.75, { fov: 36 }); // sub-pixel grid
const TWO_A = F(-0.45, -0.5, -0.05, 2.75, { fov: 50 }); // June + phone
const JUNE_FULL = (az: number, k = 1, fov = 44) => F(JUNE_A.x, JUNE_A.z, -0.05, 1.72, { fov, az, k });
const WINDOW = F(3.3, -2.4, 0.85, 3.15, { fov: 44 });
const REALBAN = F(3.3, -2.4, 0.9, 1.75, { fov: 40, elev: 0.2 });
// Workshop framings
const WS_WIDE = F(B.x - 1.2, -1.0, 0.0, 2.95, { fov: 54, az: -0.3 });
const WS_EASEL = F(B.x - 2.8, -1.0, -0.05, 2.85, { fov: 52, az: 0.1 });
const RAY_MCU = F(RAY.x, RAY.z, -0.05, 1.85, { fov: 44, az: 0.12 });
const BENCH_HI = F(B.x, -0.8, 0.95, 2.2, { fov: 46, az: 1.0, elev: 0.55, k: 1.3 });
const VAT_TOP = F(B.x, -0.7, 1.3, 1.78, { fov: 40, az: 0.25, elev: 0.95, k: 1.5 });
const JUNE_VAT = F(B.x + 0.42, -0.2, -0.05, 1.9, { fov: 46, az: 0.1 });
// Eye chamber framings
const IRIS = F(C.x, -4.1, 2.2, 5.6, { fov: 50, elev: 0 }); // the whole iris ring
const CH_WIDE = F(C.x - 0.1, -1.8, 0.0, 2.75, { fov: 60, az: 1.2, elev: 0.18 });
const CONE = (x: number, z: number) => F(C.x + x, z, 0.7, 2.62, { fov: 44 });
const QMARK = F(C.x + 2.2, -1.6, 0.7, 2.4, { fov: 44, az: -0.2 });
const BEAM_HI = F(C.x - 0.6, -3.0, 1.3, 5.6, { fov: 64, elev: 0 }); // whole iris + whole beam
const TOWER = (az: number, k = 1) => F(C.x - 1.45, -1.5, 0.7, 5.15, { fov: 64, az, elev: 0, k }); // cones up to the brain
const RG = F(C.x - 1.45, -1.8, 0.7, 2.75, { fov: 46 });
const BRAIN = F(C.x - 1.45, -1.2, 3.55, 5.15, { fov: 46, elev: -0.12 });
// Lab framings
const LAB_WIDE = F(D.x, D.z - 0.3, -0.05, 2.6, { fov: 56, k: 1.16 });
const LAB_HALO = F(D.x, D.z - 0.3, -0.05, 3.55, { fov: 56, k: 1.08 });
const BULBS = (az: number, k = 1) => F(D.x, D.z - 1.0, 0.45, 2.75, { fov: 44, az, elev: 0.08, k }); // the three bulbs

// ---------------------------------------------------------------------------------------------
// World state: every shot starts from rest and sets only what it shows
// ---------------------------------------------------------------------------------------------
const REST_LOUPE = V(2.6, 1.4, -0.9);
function rest(f: Film) {
  const w = f.world;
  w.subpixelGroup.visible = false;
  w.colorPlane.visible = false;
  w.colorPlaneMat.opacity = 0;
  w.subR.emissiveIntensity = 2.2;
  w.subG.emissiveIntensity = 2.2;
  w.subB.emissiveIntensity = 0.06;
  w.loupe.position.copy(REST_LOUPE);
  w.loupe.visible = false;
  w.loupe.rotation.z = 0;
  w.phoneGlowLight.color.set('#ffd848');
  w.phoneGlowLight.intensity = 2.5;
  w.pourR.visible = false;
  w.pourG.visible = false;
  w.vatLiquidMat.color.set('#5a3b1e');
  w.brushArm.rotation.z = 0;
  w.yellowBeam.visible = false;
  w.signalOrbR.visible = false;
  w.signalOrbG.visible = false;
  for (const m of [w.coneRedMat, w.coneGreenMat, w.coneBlueMat]) m.emissiveIntensity = 0.55;
  for (const l of [w.coneRedLight, w.coneGreenLight, w.coneBlueLight]) l.intensity = 1.6;
  w.brainMat.emissiveIntensity = 0.06;
  w.brainLight.intensity = 0;
  w.iris.visible = false; // shown only in its own two shots, never cropped by a frame edge
  w.labBlueMat.emissiveIntensity = 0.12;
  w.labBlueLight.intensity = 0;
  w.brain.visible = false; // shown only in the brain shots (it hangs at the chamber's top-left corner)
  w.leverPivot.rotation.x = -0.55;
  w.labRedMat.emissiveIntensity = 0.12;
  w.labGreenMat.emissiveIntensity = 0.12;
  w.labRedLight.intensity = 1;
  w.labGreenLight.intensity = 1;
  w.labMixGlow.visible = false;
}
function macroState(f: Film, r: number, g: number, b: number) {
  const w = f.world;
  w.subpixelGroup.visible = true;
  w.subR.emissiveIntensity = 0.45 * r;
  w.subG.emissiveIntensity = 0.45 * g;
  w.subB.emissiveIntensity = 0.45 * b;
}
function beam(f: Film, k: number) {
  const w = f.world;
  w.yellowBeam.visible = k > 0.02;
  (w.yellowBeam.material as THREE.MeshBasicMaterial).opacity = 0.45 * k;
}
function conesRG(f: Film, k: number) {
  const w = f.world;
  w.coneRedMat.emissiveIntensity = lerp(0.55, 1.6, k);
  w.coneGreenMat.emissiveIntensity = lerp(0.55, 1.6, k);
  w.coneRedLight.intensity = lerp(1.6, 6, k);
  w.coneGreenLight.intensity = lerp(1.6, 6, k);
  w.coneBlueMat.emissiveIntensity = 0.3;
}
function orbs(f: Film, k: number) {
  const w = f.world;
  const vis = k > 0.001 && k < 0.98;
  w.signalOrbR.visible = vis;
  w.signalOrbG.visible = vis;
  w.signalOrbR.position.set(lerp(-2.2, -1.6, k), lerp(2.55, 4.0, k), lerp(-1.6, -1.0, k));
  w.signalOrbG.position.set(lerp(-0.75, -1.3, k), lerp(2.55, 4.0, k), lerp(-2.0, -1.0, k));
}
function brainFlash(f: Film, k: number) {
  f.world.brainMat.emissiveIntensity = lerp(0.06, 0.85, k);
  f.world.brainLight.intensity = lerp(0, 4, k);
}
function lamps(f: Film, r: number, g: number) {
  const w = f.world;
  w.labRedMat.emissiveIntensity = lerp(0.12, 2.0, r);
  w.labGreenMat.emissiveIntensity = lerp(0.12, 2.0, g);
  w.labRedLight.intensity = lerp(1, 8, r);
  w.labGreenLight.intensity = lerp(1, 8, g);
}
function halo(f: Film, k: number) {
  const w = f.world;
  w.labMixGlow.visible = k > 0.02;
  (w.labMixGlow.material as THREE.MeshBasicMaterial).opacity = 0.5 * k;
  w.labMixGlow.scale.setScalar(lerp(0.5, 1.15, k));
}
function engineers(f: Film, t: number, face: Pose['face'], arms: Pose['arms']) {
  f.put('eng', ENG, { face, arms, turn: 0.3, talk: face === 'laugh' ? undefined : mouth(t) });
  f.put('wire', WIRE, { face, arms, turn: -0.3 }, true);
}

function buildShots(): Shot[] {
  const S: Shot[] = [
    // ---------- HOOK: studio, giant phone with a yellow banana ----------
    {
      id: 's01_hook', a: 0, b: W.pointDot, look: STUDIO, hand: 0.9,
      cam: mv(0, W.pointDot, F(0, -1.6, 0.25, 2.6, { fov: 50, k: 1.3 }), PHONE, easeOutCubic),
      act: (t, f) => rest(f),
    },
    {
      id: 's02_june', a: W.pointDot, b: W.screen0, look: STUDIO, hand: 1.0,
      cam: mv(W.pointDot, W.screen0, F(-0.45, -0.5, -0.05, 2.75, { fov: 50, k: 1.05 }), TWO_A),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'smirk', arms: 'point', armsFrom: 'hips', armsK: smoothstep(W.pointDot, W.pointDot + 0.3, t), turn: 0.35, talk: mouth(t) });
      },
    },
    {
      id: 's03_room', a: W.screen0, b: W.loupe, look: STUDIO, hand: 0.9,
      cam: mv(W.screen0, W.loupe, F(-0.4, -0.5, -0.05, 2.75, { fov: 54, az: 0.55, elev: 0.45, k: 1.05 }), F(-0.4, -0.5, -0.05, 2.75, { fov: 54, az: 0.45, elev: 0.38, k: 0.98 })),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'smirk', arms: 'point', turn: 0.35, talk: mouth(t) });
      },
    },
    {
      id: 's04_loupe', a: W.loupe, b: W.banana, look: STUDIO, hand: 0.9,
      cam: mv(W.loupe, W.banana, F(0, -1.6, 0.3, 2.55, { fov: 46, az: 0.12 }), F(0, -1.6, 0.6, 2.2, { fov: 44, az: 0.06 })),
      act: (t, f) => {
        rest(f);
        f.world.loupe.visible = true;
        const k = easeInOutCubic(remap(t, W.loupe, W.loupe + 1.1));
        f.world.loupe.position.set(lerp(1.9, 0.05, k), lerp(1.55, 1.42, k), lerp(-0.9, -1.15, k));
        f.world.loupe.rotation.z = lerp(-0.3, 0.05, k);
      },
    },
    {
      id: 's05_banana', a: W.banana, b: W.macro, look: STUDIO, hand: 0.8,
      cam: mv(W.banana, W.macro, BANANA, F(0, -1.6, 0.92, 1.85, { fov: 40, k: 0.85 })),
      act: (t, f) => {
        rest(f);
        f.world.loupe.visible = true;
        f.world.loupe.position.set(0.05, 1.42, -1.15);
        f.world.loupe.rotation.z = 0.05;
        f.world.phoneGlowLight.intensity = 2;
      },
    },
    // ---------- macro: only red and green ----------
    {
      id: 's06_macro', a: W.macro, b: W.dots, look: MACRO_RGB, hand: 1.0,
      cam: mv(W.macro, W.dots, off(V(-0.12, 0.05, 0), MACRO), off(V(0.1, 0, -0.15), MACRO)),
      act: (t, f) => {
        rest(f);
        const p = 0.95 + 0.2 * Math.sin(t * 9);
        macroState(f, 2.0 * p, 2.0 * p, 0.04);
        f.world.phoneGlowLight.color.set('#ffaa22');
      },
    },
    {
      id: 's07_dots', a: W.dots, b: W.how0, look: STUDIO, hand: 0.9,
      cam: mv(W.dots, W.how0, F(0, -1.6, 0.3, 2.55, { fov: 42, az: 0.7, elev: 0.08 }), F(0, -1.6, 0.3, 2.55, { fov: 42, az: 0.55, elev: 0.08, k: 0.95 })),
      act: (t, f) => {
        rest(f);
        f.world.loupe.visible = true;
        f.world.loupe.position.set(0.05, 1.42, -1.15);
        macroState(f, t >= W.red0 ? 3.0 : 1.2, t >= W.green0 ? 3.0 : 1.2, 0.04);
      },
    },
    {
      id: 's08_how', a: W.how0, b: W.bright, look: STUDIO, hand: 1.1,
      cam: mv(W.how0, W.bright, F(-0.45, -0.5, -0.05, 2.75, { fov: 50, k: 0.9, az: -0.1 }), F(-0.45, -0.5, -0.05, 2.75, { fov: 50, k: 1.05, az: -0.16 }), easeOutCubic),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'shock', arms: 'shrug', armsFrom: 'point', armsK: smoothstep(W.how0, W.how0 + 0.35, t), turn: 0.2, talk: mouth(t), emanata: 1 });
      },
    },
    {
      id: 's09_bright', a: W.bright, b: W.paint, look: STUDIO, hand: 1.1, shutterMax: 0.25,
      cam: snap(W.bright, W.paint, JUNE_FULL(-0.35, 1.3, 50), tightFrom(JUNE_FULL(-0.35, 1.3, 50), -0.05, 1.72)),
      act: (t, f) => {
        rest(f);
        f.world.phoneGlowLight.intensity = 2.5 + 2 * smoothstep(W.bright, W.bright + 0.25, t);
        f.put('june', JUNE_A, { face: 'shock', arms: 'flail', armsFrom: 'shrug', armsK: smoothstep(W.bright, W.bright + 0.2, t), turn: 0.3, emanata: 1, talk: mouth(t) });
      },
    },
    {
      id: 's10_workshop', a: W.paint, b: W.art, dissolve: true, look: WORKSHOP, hand: 0.85,
      cam: mv(W.paint, W.art, off(V(0, 1.4, 0.4), WS_WIDE), WS_WIDE, easeInOutCubic),
      act: (t, f) => {
        rest(f);
        f.world.vatLiquidMat.color.set('#b04a2a');
        f.world.brushArm.rotation.z = Math.sin(t * 7) * 0.25;
        f.put('ray', RAY, { face: 'smug', arms: 'hips', turn: 0.3 });
      },
    },
    {
      id: 's11_easel', a: W.art, b: W.but0, look: WORKSHOP, hand: 0.85,
      cam: mv(W.art, W.but0, F(B.x - 2.8, -1.0, -0.05, 2.85, { fov: 52, az: 0.1, k: 1.08 }), WS_EASEL),
      act: (t, f) => {
        rest(f);
        f.world.vatLiquidMat.color.set('#b04a2a');
        f.put('ray', RAY, { face: 'smirk', arms: 'point', armsFrom: 'hips', armsK: smoothstep(W.art, W.art + 0.4, t), turn: -0.3 });
      },
    },
    {
      id: 's12_but', a: W.but0, b: W.mix, look: WORKSHOP, hand: 1.1, shutterMax: 0.25,
      cam: snap(W.but0, W.mix, F(RAY.x, RAY.z, -0.05, 1.85, { fov: 50, az: 0.12, k: 1.3 }), tightFrom(F(RAY.x, RAY.z, -0.05, 1.85, { fov: 50, az: 0.12, k: 1.3 }), -0.05, 1.85)),
      act: (t, f) => {
        rest(f);
        f.world.vatLiquidMat.color.set('#b04a2a');
        f.put('ray', RAY, { face: 'determined', arms: 'raise', turn: 0.2 });
      },
    },
    {
      id: 's13_pour', a: W.mix, b: W.brown, look: WORKSHOP, hand: 0.9,
      cam: mv(W.mix, W.brown, BENCH_HI, F(B.x, -0.8, 0.95, 2.2, { fov: 46, az: 0.9, elev: 0.6, k: 1.2 })),
      act: (t, f) => {
        rest(f);
        f.world.pourR.visible = t >= W.red1 - 0.1;
        f.world.pourG.visible = t >= W.green1 - 0.1;
        f.world.vatLiquidMat.color.set(t >= W.green1 ? '#8a4a28' : t >= W.red1 ? '#c03028' : '#7a6a5a');
        f.world.brushArm.rotation.z = Math.sin(t * 9) * 0.3;
      },
    },
    {
      id: 's14_brown', a: W.brown, b: W.notYellow, look: WORKSHOP, hand: 1.0,
      cam: mv(W.brown, W.notYellow, VAT_TOP, F(B.x, -0.7, 1.3, 1.78, { fov: 40, az: 0.25, elev: 0.95, k: 1.25 })),
      act: (t, f) => {
        rest(f);
        const k = smoothstep(W.brown, W.brown + 0.8, t);
        f.world.pourR.visible = k < 0.6;
        f.world.pourG.visible = k < 0.6;
        f.world.vatLiquidMat.color.set('#8a4a28').lerp(new THREE.Color('#5a3b1e'), k);
        f.world.brushArm.rotation.z = Math.sin(t * 11) * (1 - 0.7 * k) * 0.35;
      },
    },
    {
      id: 's15_notYellow', a: W.notYellow, b: W.how1, look: WORKSHOP, hand: 1.2, shutterMax: 0.25,
      cam: snap(W.notYellow, W.how1, F(RAY.x, RAY.z, -0.05, 1.95, { fov: 50, az: -0.1, k: 1.3 }), tightFrom(F(RAY.x, RAY.z, -0.05, 1.95, { fov: 50, az: -0.1, k: 1.3 }), -0.05, 1.95)),
      act: (t, f) => {
        rest(f);
        f.put('ray', RAY, { face: 'shock', arms: 'flail', armsFrom: 'raise', armsK: smoothstep(W.notYellow, W.notYellow + 0.25, t), turn: 0.1, emanata: 1 });
      },
    },
    {
      id: 's16_juneVat', a: W.how1, b: W.screen1, look: WORKSHOP, hand: 0.95,
      cam: mv(W.how1, W.screen1, F(B.x + 0.42, -0.2, -0.05, 1.9, { fov: 46, az: 0.1, k: 1.08 }), JUNE_VAT),
      act: (t, f) => {
        rest(f);
        f.put('june', B.clone().add(JUNE_B), { face: 'determined', arms: 'point', armsFrom: 'shrug', armsK: smoothstep(W.how1, W.how1 + 0.4, t), turn: -0.35, talk: mouth(t) }, true);
      },
    },
    // ---------- back to the screen: the secret is not in the screen ----------
    {
      id: 's17_rayShrug', a: W.screen1, b: W.secret0, look: WORKSHOP, hand: 0.9,
      cam: mv(W.screen1, W.secret0, F(RAY.x + 0.3, RAY.z, -0.05, 1.95, { fov: 46, az: 0.35, k: 1.12 }), F(RAY.x + 0.3, RAY.z, -0.05, 1.95, { fov: 46, az: 0.25 })),
      act: (t, f) => {
        rest(f);
        f.put('ray', RAY, { face: 'worried', arms: 'shrug', armsFrom: 'hips', armsK: smoothstep(W.screen1, W.screen1 + 0.35, t), turn: 0.25 });
      },
    },
    {
      id: 's18_notScreen', a: W.secret0, b: W.secret1, dissolve: true, look: STUDIO, hand: 1.0,
      cam: mv(W.secret0, W.secret1, F(-0.45, -0.5, -0.05, 2.75, { fov: 50, az: 0.12 }), F(-0.45, -0.5, -0.05, 2.75, { fov: 50, az: 0.08, k: 1.06 })),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'determined', arms: 'cross', turn: 0.3, talk: mouth(t) });
      },
    },
    {
      id: 's19_juneEye', a: W.secret1, b: W.inside, look: STUDIO, hand: 0.9,
      cam: mv(W.secret1, W.inside, JUNE_FULL(0.35, 1.12), JUNE_FULL(0.3)),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'smirk', arms: 'up', armsFrom: 'cross', armsK: smoothstep(W.secret1, W.secret1 + 0.4, t), turn: 0.2, talk: mouth(t) });
      },
    },
    // ---------- inside your eye ----------
    {
      id: 's20_iris', a: W.inside, b: W.has, dissolve: true, look: EYE_CHAMBER, hand: 0.8,
      cam: mv(W.inside, W.has, IRIS, F(C.x, -3.0, 1.2, 5.6, { fov: 56, elev: 0.02 }), easeInOutCubic),
      act: (t, f) => {
        rest(f);
        f.world.iris.visible = true;
      },
    },
    {
      id: 's21_three', a: W.has, b: W.only, look: EYE_CHAMBER, hand: 0.9,
      cam: mv(W.has, W.only, off(V(0, 0.6, 0), CH_WIDE), CH_WIDE),
      act: (t, f) => rest(f),
    },
    {
      id: 's22_cones', a: W.only, b: W.noSensor, look: EYE_CHAMBER, hand: 0.85,
      cam: (t) => {
        // glide red -> green -> blue, arriving on each as it is named
        const k1 = easeInOutSine(remap(t, W.coneR - 0.25, W.coneG));
        const k2 = easeInOutSine(remap(t, W.coneG + 0.1, W.coneB));
        const A = CONE(-2.2, -1.6), Bc = CONE(-0.75, -2.0), Cc = CONE(0.75, -2.0);
        const p = A.pos.clone().lerp(Bc.pos, k1).lerp(Cc.pos, k2);
        const g = A.tgt.clone().lerp(Bc.tgt, k1).lerp(Cc.tgt, k2);
        return { pos: drift(p, t, 0.8), tgt: g, fov: 44 };
      },
      act: (t, f) => {
        rest(f);
        const w = f.world;
        w.coneRedMat.emissiveIntensity = t >= W.coneR ? 1.6 : 0.4;
        w.coneGreenMat.emissiveIntensity = t >= W.coneG ? 1.6 : 0.4;
        w.coneBlueMat.emissiveIntensity = t >= W.coneB ? 1.6 : 0.4;
        w.coneRedLight.intensity = t >= W.coneR ? 5 : 1.5;
        w.coneGreenLight.intensity = t >= W.coneG ? 5 : 1.5;
        w.coneBlueLight.intensity = t >= W.coneB ? 5 : 1.5;
      },
    },
    {
      id: 's23_noYellow', a: W.noSensor, b: W.nature, look: EYE_CHAMBER, hand: 0.9,
      cam: mv(W.noSensor, W.nature, F(C.x + 2.2, -1.6, 0.7, 2.4, { fov: 44, az: -0.2, k: 1.35 }), QMARK),
      act: (t, f) => {
        rest(f);
        for (const m of [f.world.coneRedMat, f.world.coneGreenMat, f.world.coneBlueMat]) m.emissiveIntensity = 1.3;
      },
    },
    // ---------- a real banana in daylight ----------
    {
      id: 's24_realBanana', a: W.nature, b: W.light, dissolve: true, look: STUDIO, hand: 0.85,
      cam: mv(W.nature, W.light, WINDOW, REALBAN, easeInOutCubic),
      act: (t, f) => rest(f),
    },
    // ---------- yellow light falls between red and green ----------
    {
      id: 's25_beam', a: W.light, b: W.falls, dissolve: true, look: EYE_CHAMBER, hand: 0.85,
      cam: mv(W.light, W.falls, off(V(0, 0, 0.4), BEAM_HI), BEAM_HI),
      act: (t, f) => {
        rest(f);
        f.world.iris.visible = true;
        beam(f, smoothstep(W.light, W.light + 0.6, t));
      },
    },
    {
      id: 's26_between', a: W.falls, b: W.fires, look: EYE_CHAMBER, hand: 0.85,
      cam: mv(W.falls, W.fires, F(C.x - 1.45, -1.8, 0.7, 2.75, { fov: 46, k: 1.12 }), RG),
      act: (t, f) => {
        rest(f);
        beam(f, 1);
        conesRG(f, 0.15);
      },
    },
    {
      id: 's27_fire', a: W.fires, b: W.brain0, look: EYE_CHAMBER, hand: 1.0,
      cam: mv(W.fires, W.brain0, RG, F(C.x - 1.45, -1.8, 0.7, 2.75, { fov: 46, az: 0.12, k: 1.02 })),
      act: (t, f) => {
        rest(f);
        beam(f, 1);
        conesRG(f, smoothstep(W.fires, W.fires + 0.4, t));
      },
    },
    {
      id: 's28_toBrain', a: W.brain0, b: W.yellow0, look: EYE_CHAMBER, hand: 0.9,
      cam: mv(W.brain0, W.yellow0, TOWER(0.1), TOWER(0.05, 0.95)),
      act: (t, f) => {
        rest(f);
        f.world.brain.visible = true;
        beam(f, 1);
        conesRG(f, 1);
        orbs(f, easeInOutSine(remap(t, W.brain0, W.yellow0 - 0.05)));
        brainFlash(f, 0.15 * smoothstep(W.yellow0 - 0.4, W.yellow0, t));
      },
    },
    {
      id: 's29_yellow', a: W.yellow0, b: W.engineers, look: EYE_CHAMBER, hand: 1.1, shutterMax: 0.25,
      cam: snap(W.yellow0, W.engineers, BRAIN, tightFrom(BRAIN, 3.62, 5.08)),
      act: (t, f) => {
        rest(f);
        f.world.brain.visible = true;
        conesRG(f, 1);
        brainFlash(f, smoothstep(W.yellow0, W.yellow0 + 0.2, t));
      },
    },
    // ---------- the engineers' lab ----------
    {
      id: 's30_lab', a: W.engineers, b: W.caught, dissolve: true, look: LAB, hand: 0.85,
      cam: mv(W.engineers, W.caught, off(V(0, 1.2, 0.3), LAB_WIDE), LAB_WIDE, easeInOutCubic),
      act: (t, f) => {
        rest(f);
        engineers(f, t, 'smug', 'hips');
      },
    },
    {
      id: 's31_caught', a: W.caught, b: W.what, look: LAB, hand: 1.0,
      cam: mv(W.caught, W.what, F(D.x, D.z - 0.3, -0.05, 2.6, { fov: 56, az: 0.12, k: 1.2 }), F(D.x, D.z - 0.3, -0.05, 2.6, { fov: 56, az: 0.08, k: 1.12 })),
      act: (t, f) => {
        rest(f);
        f.put('eng', ENG, { face: 'smirk', arms: 'point', armsFrom: 'hips', armsK: smoothstep(W.caught, W.caught + 0.35, t), turn: 0.3, talk: mouth(t) });
        f.put('wire', WIRE, { face: 'laugh', arms: 'belly', turn: -0.3 }, true);
      },
    },
    {
      id: 's32_lever', a: W.what, b: W.lit, look: LAB, hand: 1.0,
      cam: (t) => {
        const u = 1 - Math.pow(1 - Math.min(1, remap(t, W.what, W.what + 0.4)), 4);
        const pos = D.clone().add(V(-0.35, 1.75, 1.75));
        const t0 = ENG.clone().add(V(0, 1.2, 0));
        const t1 = D.clone().add(V(0, 1.3, -0.45));
        return { pos: drift(pos, t, 0.9), tgt: t0.lerp(t1, u), fov: 44, roll: Math.sin(Math.PI * u) * 0.04 };
      },
      act: (t, f) => {
        rest(f);
        f.put('eng', ENG, { face: 'smug', arms: 'point', turn: 0.3 });
      },
    },
    {
      id: 's33_lamps', a: W.lit, b: W.eyeSent, look: LAB, hand: 0.9,
      cam: mv(W.lit, W.eyeSent, BULBS(-0.12, 1.16), BULBS(0.12, 1.1)),
      act: (t, f) => {
        rest(f);
        f.world.leverPivot.rotation.x = lerp(-0.55, 0.55, smoothstep(W.lit, W.lit + 0.3, t));
        lamps(f, smoothstep(W.lampR, W.lampR + 0.2, t), smoothstep(W.lampG, W.lampG + 0.2, t));
      },
    },
    {
      id: 's34_eyeAgain', a: W.eyeSent, b: W.brain1, look: EYE_CHAMBER, hand: 0.9,
      cam: mv(W.eyeSent, W.brain1, TOWER(-0.35, 1.02), TOWER(-0.25, 0.97)),
      act: (t, f) => {
        rest(f);
        f.world.brain.visible = true;
        conesRG(f, 1);
        orbs(f, 0.95 * easeInOutSine(remap(t, W.eyeSent + 0.2, W.brain1)));
        brainFlash(f, 0.4 * smoothstep(W.brain1 - 0.4, W.brain1, t));
      },
    },
    {
      id: 's35_believes', a: W.brain1, b: W.trick, look: LAB, hand: 0.85,
      cam: mv(W.brain1, W.trick, LAB_WIDE, LAB_HALO, easeOutCubic),
      act: (t, f) => {
        rest(f);
        f.world.leverPivot.rotation.x = 0.55;
        lamps(f, 1, 1);
        halo(f, smoothstep(W.yellow1 - 0.3, W.yellow1 + 0.3, t));
        engineers(f, t, t >= W.yellow1 ? 'laugh' : 'smug', t >= W.yellow1 ? 'up' : 'hips');
      },
    },
    // ---------- not only yellow: 16 million colours ----------
    {
      id: 's36_trick', a: W.trick, b: W.three, dissolve: true, look: STUDIO, hand: 0.9,
      cam: mv(W.trick, W.three, JUNE_FULL(-0.3, 1.1), JUNE_FULL(-0.35)),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'determined', arms: 'point', turn: -0.2, talk: mouth(t) }, true);
      },
    },
    {
      id: 's37_three', a: W.three, b: W.phone, dissolve: true, look: LAB, hand: 0.85,
      cam: mv(W.three, W.phone, BULBS(0.22, 1.18), BULBS(0.16, 1.1)),
      act: (t, f) => {
        rest(f);
        f.world.leverPivot.rotation.x = 0.55;
        lamps(f, 1, 1);
        f.world.labBlueMat.emissiveIntensity = 2.0;
        f.world.labBlueLight.intensity = 8;
      },
    },
    {
      id: 's38_16m', a: W.phone, b: W.magenta, dissolve: true, look: STUDIO, hand: 0.85,
      cam: mv(W.phone, W.magenta, F(0, -1.6, 0.92, 1.85, { fov: 40, k: 0.9 }), F(0, -1.6, 0.25, 2.6, { fov: 46, k: 1.05 }), easeOutCubic),
      act: (t, f) => {
        rest(f);
        const w = f.world;
        w.colorPlane.visible = true;
        w.colorPlaneMat.opacity = 0.8;
        w.colorPlaneMat.color.setHSL(((t - W.phone) * 1.3) % 1, 0.9, 0.55);
        w.phoneGlowLight.color.copy(w.colorPlaneMat.color);
        w.phoneGlowLight.intensity = 3.5;
      },
    },
    {
      id: 's39_redBlue', a: W.magenta, b: W.purple, look: MACRO_RGB, hand: 0.9,
      cam: mv(W.magenta, W.purple, off(V(0.1, 0, 0), MACRO), off(V(-0.08, 0, -0.12), MACRO)),
      act: (t, f) => {
        rest(f);
        macroState(f, 2.4, 0.03, t >= at('وأزرق', 1) ? 2.4 : 0.03);
        f.world.phoneGlowLight.color.set('#ff33ee');
      },
    },
    {
      id: 's40_purple', a: W.purple, b: W.all3, look: STUDIO, hand: 1.1, shutterMax: 0.25,
      cam: snap(W.purple, W.all3, PHONE, tightFrom(PHONE, 0.5, 2.3)),
      act: (t, f) => {
        rest(f);
        const w = f.world;
        w.colorPlane.visible = true;
        w.colorPlaneMat.opacity = 0.95;
        w.colorPlaneMat.color.set('#c030f0');
        w.phoneGlowLight.color.set('#d040ff');
        w.phoneGlowLight.intensity = 4;
      },
    },
    {
      id: 's41_white', a: W.all3, b: W.never, look: MACRO_RGB, hand: 0.85,
      cam: mv(W.all3, W.never, off(V(0, 0, -0.1), MACRO), F(0, -1.6, 0.35, 2.5, { fov: 44, k: 1.0 }), easeInOutCubic),
      act: (t, f) => {
        rest(f);
        macroState(f, 2.4, 2.4, 2.4);
        const k = smoothstep(W.white - 0.1, W.white + 0.2, t);
        const w = f.world;
        w.colorPlane.visible = k > 0.01;
        w.colorPlaneMat.color.set('#ffffff');
        w.colorPlaneMat.opacity = 0.85 * k;
        w.phoneGlowLight.color.set('#ffffff');
        w.phoneGlowLight.intensity = 3 + 2 * k;
      },
    },
    // ---------- your screen never made yellow ----------
    {
      id: 's42_never', a: W.never, b: W.invents, look: STUDIO, hand: 0.85,
      cam: mv(W.never, W.invents, F(-0.45, -0.5, -0.05, 2.75, { fov: 50, az: 0.5, k: 1.05 }), F(-0.45, -0.5, -0.05, 2.75, { fov: 50, az: 0.42 })),
      act: (t, f) => {
        rest(f);
        if (t >= W.never5) macroState(f, 2.0, 2.0, 0.04);
        f.put('june', JUNE_A, { face: 'determined', arms: 'cross', turn: 0.3, talk: mouth(t) });
      },
    },
    {
      id: 's43_invents', a: W.invents, b: W.look, dissolve: true, look: EYE_CHAMBER, hand: 0.8,
      cam: (t) => {
        const ang = lerp(-0.35, 0.35, easeInOutSine(remap(t, W.invents, W.look)));
        const Fb = F(C.x - 1.45, -1.2, 3.55, 5.15, { fov: 46, elev: -0.12, az: ang, k: 1.1 });
        return { pos: drift(Fb.pos, t, 0.6), tgt: Fb.tgt, fov: Fb.fov };
      },
      act: (t, f) => {
        rest(f);
        f.world.brain.visible = true;
        conesRG(f, 1);
        brainFlash(f, 0.85 + 0.15 * Math.sin(t * 6));
      },
    },
    // ---------- look again ----------
    {
      id: 's44_lookAgain', a: W.look, b: W.now, dissolve: true, look: STUDIO, hand: 0.85,
      cam: mv(W.look, W.now, F(-0.45, -0.5, -0.05, 2.75, { fov: 50, k: 1.08, az: 0.1 }), TWO_A),
      act: (t, f) => {
        rest(f);
        f.put('june', JUNE_A, { face: 'smirk', arms: 'point', armsFrom: 'hips', armsK: smoothstep(W.look, W.look + 0.4, t), turn: 0.35, talk: mouth(t) });
      },
    },
    {
      id: 's45_end', a: W.now, b: W.end, look: STUDIO, hand: 0.75,
      cam: mv(W.now, W.end, F(0, -1.6, 0.6, 2.2, { fov: 44, k: 1.05 }), BANANA, easeInOutCubic),
      act: (t, f) => {
        rest(f);
        if (t >= W.lastDot) {
          const p = smoothstep(W.lastDot, W.lastDot + 0.3, t);
          macroState(f, 1.6 * p, 1.6 * p, 0.02);
        }
      },
    },
  ];

  // smooth camera joins (about a third of transitions are joins or dissolves; the rest are hard cuts on the word)
  joinAt(S, 's04_loupe', W.banana, 0.6);
  joinAt(S, 's13_pour', W.brown, 0.5);
  joinAt(S, 's26_between', W.fires, 0.6);
  joinAt(S, 's07_dots', W.how0, 0.5);
  joinAt(S, 's41_white', W.never, 0.6);
  return S;
}

export const SHOT_COUNT_BEFORE_JOINS = 45;

function blendObj(a: object, b: object, k: number): object {
  const A = a as Record<string, unknown>;
  const B = b as Record<string, unknown>;
  const o: Record<string, unknown> = { ...(k < 0.5 ? A : B) };
  for (const key of Object.keys(B)) {
    const x = A[key];
    const y = B[key];
    if (typeof x === 'number' && typeof y === 'number') o[key] = lerp(x, y, k);
    else if (Array.isArray(x) && Array.isArray(y) && key !== 'shadow') o[key] = y.map((v: number, i: number) => lerp(x[i] as number, v, k));
    else if (typeof x === 'string' && typeof y === 'string' && /^#[0-9a-f]{6}$/i.test(x) && /^#[0-9a-f]{6}$/i.test(y))
      o[key] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
    else if (x instanceof THREE.Vector3 && y instanceof THREE.Vector3) o[key] = x.clone().lerp(y, k).normalize();
    else if (x && y && typeof x === 'object' && typeof y === 'object' && !Array.isArray(x) && !(x instanceof THREE.Vector3)) o[key] = blendObj(x, y, k);
  }
  return o;
}

type Who = 'june' | 'ray' | 'eng' | 'wire';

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
  private placed = new Set<Who>();
  private redraw = true;
  private curT = 0;
  private probeCams = [new THREE.PerspectiveCamera(), new THREE.PerspectiveCamera()];

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    return new Film(canvas, o);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    this.core = new Core(canvas, o);
    this.shots = buildShots();
    this.env = skyLight(this.core.renderer);
    const s = this.scene;
    s.fog = this.fog;
    s.add(this.hemi, this.key, this.key.target, this.sky.mesh);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.world = buildWorld(s);
    // Original cast in the 2D-rigged cartoon ink style
    // Library cast (src/engine/characters/specs/*.json), drawn faithfully by createActor()
    this.cast = {
      june: createActor('proof_june'),
      ray: createActor('proof_ray'),
      eng: createActor('engineer'),
      wire: createActor('s4_wire'),
    };
    for (const a of Object.values(this.cast)) {
      s.add(a.mesh, a.blob);
      a.hide();
    }
    this.core.collect(s);
  }

  put(who: Who, p: THREE.Vector3, pose: Pose, flip = false) {
    const a = this.cast[who];
    a.place(p.x, p.y, p.z, this.core.camera, flip);
    if (this.redraw) a.draw(this.alive(who, pose));
    this.placed.add(who);
  }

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

  private shotsAt(t: number): [Shot, number][] {
    const out: [Shot, number][] = [];
    const S = this.shots;
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      const inD = s.dissolve ? DISSOLVE_SEC / 2 : 0;
      const outD = S[i + 1]?.dissolve ? DISSOLVE_SEC / 2 : 0;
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
    this.key.position.set(cx, 0, cz).addScaledVector(look.keyDir, 50);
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
    for (const a of Object.values(this.cast)) {
      (a.colorMat.uniforms.uTint.value as THREE.Color).setRGB(...look.tint);
      (a.colorMat.uniforms.uRim.value as THREE.Color).setRGB(0, 0, 0);
    }
  }

  private aim(q: THREE.PerspectiveCamera, c: Cam) {
    q.fov = c.fov ?? 50;
    q.updateProjectionMatrix();
    q.position.copy(c.pos);
    q.up.set(0, 1, 0);
    q.lookAt(c.tgt);
    if (c.roll) q.rotateZ(c.roll);
    q.updateMatrixWorld();
  }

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
    const bl = this.blendAt(shot, t);
    const p: Shot = { ...(shot.part ? (shot.part(t) as Shot) : shot), look: bl.look, aperture: bl.aperture };
    const cam = handheld(shot.cam(t), t, p.hand ?? 1);
    this.aim(this.core.camera, cam);
    this.placed.clear();
    this.curT = t;
    for (const m of this.world.motes) m.update(t);
    p.act?.(t, this);
    for (const k of Object.keys(this.cast) as Who[]) if (!this.placed.has(k)) this.cast[k].hide();
    this.sky.mat.uniforms.uTime.value = t;
    this.setLook(p.look, cam);
    this.scene.updateMatrixWorld();
    this.core.view(this.scene, weight, {
      clear: new THREE.Color(p.look.clear),
      ink: p.look.ink,
      inkFar: 60,
      bloom: p.look.bloom,
      bloomThreshold: p.look.bloomThreshold,
      focus: p.focus ? p.focus(t) : cam.pos.distanceTo(cam.tgt),
      aperture: p.aperture ?? 0,
    });
  }

  private blendAt(s0: Shot, t: number): { look: Look; aperture: number } {
    const m = s0.mix ? s0.mix(t) : null;
    if (!m) {
      const x = s0.part ? (s0.part(t) as Shot) : s0;
      return { look: x.look, aperture: x.aperture ?? 0 };
    }
    const a = this.blendAt(m.A as Shot, t);
    const b = this.blendAt(m.B as Shot, t);
    return { look: blendObj(a.look, b.look, m.k) as Look, aperture: lerp(a.aperture, b.aperture, m.k) };
  }

  frame(t: number, fps: number, quality: number) {
    const shots = this.shotsAt(t);
    const two = shots.length === 2;
    this.core.begin();
    shots.forEach(([shot, w], li) => {
      this.core.setLayer(two ? li : 0);
      let n = quality > 0 ? shot.blur ?? 2 : 1;
      const fast = shot.shutter === undefined && quality > 0 ? smoothstep(25, 70, this.shutterPx(shot, t - 0.5 / fps, t + 0.5 / fps)) : 0;
      const shutter = Math.min(shot.shutterMax ?? 1, shot.shutter ?? lerp(0.15, 0.3, fast)) / fps;
      if (n > 1) n = Math.max(n, Math.min(12, Math.ceil(this.shutterPx(shot, t - shutter / 2, t + shutter / 2) / 6)));
      for (let s = 0; s < n; s++) {
        this.redraw = s === 0;
        this.renderShot(shot, n > 1 ? t + ((s + 0.5) / n - 0.5) * shutter : t, (two ? 1 : w) / n);
      }
    });
    this.core.setLayer(0);
    const gradeOf = (s0: Shot): Grade => {
      const m = s0.mix ? s0.mix(t) : null;
      if (m) return blendObj(gradeOf(m.A as Shot), gradeOf(m.B as Shot), m.k) as Grade;
      const s = s0.part ? (s0.part(t) as Shot) : s0;
      const g: Grade = { ...DEFAULT_GRADE, ...s.look.grade, ...(s.grade ? s.grade(t) : {}) };
      for (const k of ['exposure', 'gamma', 'lift', 'contrast', 'sat'] as const) g[k] = (g[k] ?? 1) * (TRIM[k] ?? 1);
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
