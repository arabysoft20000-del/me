// "Yellow" (مفيش ولا نقطة صفرا على شاشتك) — 62.3s 3D story Short in the Ricks Clips style.
// Every shot boundary and prop cue is locked to words.json via W.
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { Sky } from '../../engine/sky';
import { easeInOutCubic, easeInOutSine, easeOutCubic, lerp, noise1, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, World, ZONE_A, ZONE_B, ZONE_C, ZONE_D } from './world';
import { EnvKind, EYE_CHAMBER, LAB, Look, MACRO_RGB, skyLight, STUDIO, TRIM, WORKSHOP } from './looks';
import words from './words.json';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D = 9 / 30; // 9-frame dissolve between zones

export interface Cam {
  pos: THREE.Vector3;
  tgt: THREE.Vector3;
  fov?: number;
  roll?: number;
}

export interface Shot {
  id: string;
  a: number;
  b: number;
  dissolve?: boolean;
  look: Look;
  cam: (t: number) => Cam;
  act?: (t: number, f: Film) => void;
  blur?: number;
  shutter?: number;
  shutterMax?: number;
  grade?: (t: number) => Partial<Grade>;
  aperture?: number;
  hand?: number;
  focus?: (t: number) => number;
  part?: (t: number) => Shot;
  mix?: (t: number) => { A: Shot; B: Shot; k: number } | null;
}

function join(A: Shot, B: Shot, at: number, blend = 0.85, lift = 0): Shot {
  const cam = (t: number): Cam => {
    if (t <= at - blend / 2) return A.cam(t);
    if (t >= at + blend / 2) return B.cam(t);
    const k = easeInOutCubic(remap(t, at - blend / 2, at + blend / 2));
    const ca = A.cam(t);
    const cb = B.cam(t);
    const pos = ca.pos.clone().lerp(cb.pos, k);
    pos.y += lift * Math.sin(Math.PI * k);
    const tgt = ca.tgt.clone().lerp(cb.tgt, k);
    return { pos, tgt, fov: lerp(ca.fov ?? 50, cb.fov ?? 50, k), roll: lerp(ca.roll ?? 0, cb.roll ?? 0, k) };
  };
  const mix = (t: number): { A: Shot; B: Shot; k: number } | null => {
    if (Math.abs(t - at) < blend / 2) return { A, B, k: easeInOutCubic(remap(t, at - blend / 2, at + blend / 2)) };
    const x = t < at ? A : B;
    return x.mix ? x.mix(t) : null;
  };
  const part = (t: number): Shot => {
    const x = t < at ? A : B;
    return x.part ? x.part(t) : x;
  };
  return { ...A, id: `${A.id} + ${B.id}`, b: B.b, dissolve: A.dissolve, cam, part, mix, blur: Math.max(A.blur ?? 2, B.blur ?? 2, 3) };
}

function joinAt(L: Shot[], id: string, at: number, blend = 0.85, lift = 0) {
  const i = L.findIndex((x) => x.id.startsWith(id));
  if (i < 0 || i + 1 >= L.length) throw new Error(`yellow: no shot "${id}" with a shot after it to join`);
  L.splice(i, 2, join(L[i], L[i + 1], at, blend, lift));
}

function move(t: number, a: number, b: number, p0: THREE.Vector3, p1: THREE.Vector3, ease = easeInOutCubic) {
  return p0.clone().lerp(p1, ease(remap(t, a, b)));
}

function drift(p: THREE.Vector3, t: number, k = 1) {
  return p.clone().add(V(noise1(t * 0.65, 11) * 0.035 * k, noise1(t * 0.52, 12) * 0.022 * k, noise1(t * 0.58, 13) * 0.03 * k));
}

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

const WORDS = words as Word[];
function at(w: string, n = 0) {
  const hit = WORDS.filter((x) => x.w === w)[n];
  if (!hit) throw new Error(`yellow: "${w}" (#${n}) is not in words.json`);
  return hit.s;
}

export const W = {
  open: 0,
  loupe: at('قرب'),              // ~2.06s: magnifying glass moves in on yellow banana
  subpixels: at('ما'),           // ~4.24s: zoom into glowing Red & Green subpixels
  howYellow: at('طب', 0),        // ~6.10s: pull back to host confused next to bright banana
  paintIntro: at('هتقول'),       // ~8.20s: Painter's workshop (mixing like paint)
  brownMix: at('بس', 0),         // ~11.60s: Red + Green paint -> muddy brown!
  howScreen: at('طب', 1),        // ~15.38s: How did the screen make yellow?
  eyeSecret: at('السر', 0),      // ~18.18s: Dissolve into the Human Eye Chamber!
  threeCones: at('عينك', 1),     // ~21.58s: Pan across R, G, B cone towers + empty ? pedestal
  natureBanana: at('طب', 2),     // ~27.24s: Real yellow light beam enters iris lens!
  brainSignal: at('فيشغل'),      // ~32.10s: Both R & G fire orbs up to Brain Core -> YELLOW!
  engineers: at('وهنا'),         // ~36.26s: Dissolve to Engineer's Lab
  lampsOn: at('نوروا'),          // ~39.82s: Flip switch -> Red & Green bulbs ignite -> yellow halo!
  trick16m: at('الخدعة'),         // ~45.12s: Back to Giant Smartphone — 16M colors RGB light show!
  magentaWhite: at('أحمر', 1),   // ~50.50s: Red+Blue -> Magenta, R+G+B -> Pure White!
  brainInvents: at('شاشتك', 1),  // ~53.70s: Host & giant phone: screen never made yellow!
  lookAgain: at('بص'),           // ~57.84s: Circular ending — zoom past banana to red/green pixels!
  end: WORDS[WORDS.length - 1].e + 0.45,
};
export const DURATION = W.end;

function mouth(t: number) {
  for (const x of WORDS) {
    if (t < x.s - 0.03 || t >= x.e) continue;
    const k = Math.floor((t - x.s + 0.03) * 15);
    const h = Math.abs(Math.sin(k * 12.9898 + x.s * 78.233) * 43758.5453) % 1;
    return k === 0 ? 2 : h < 0.4 ? 3 : h < 0.65 ? 2 : h < 0.85 ? 4 : 1;
  }
  return 1;
}

function buildShots(): Shot[] {
  const S: Shot[] = [
    // 1. HOOK (0:00 - 2.06s): Studio room, Host points at giant glowing smartphone with yellow banana
    {
      id: 's01_hook',
      a: W.open,
      b: W.loupe,
      look: STUDIO,
      hand: 0.7,
      cam: (t) => ({
        pos: drift(move(t, W.open, W.loupe, V(0.5, 2.05, 3.85), V(0.15, 1.98, 2.65), easeInOutSine), t),
        tgt: move(t, W.open, W.loupe, V(-0.1, 1.75, -1.2), V(0.0, 1.95, -1.5)),
        fov: lerp(52, 46, remap(t, W.open, W.loupe)),
      }),
      act: (t, f) => {
        f.world.subpixelGroup.visible = false;
        f.world.loupe.position.set(1.85, 1.9, -0.75);
        f.world.phoneGlowLight.color.set('#ffd848');
        f.world.phoneGlowLight.intensity = 4.5;
        f.put('host', V(-0.62, 0, 0.35), {
          face: 'smirk',
          arms: 'point',
          armsFrom: 'hips',
          armsK: smoothstep(0.1, 0.5, t),
          turn: 0.35,
          talk: mouth(t),
        });
      },
    },

    // 2. LOUPE MOVES IN (2.06s - 4.24s): Brass magnifying glass swings right over the yellow banana
    {
      id: 's02_loupe',
      a: W.loupe,
      b: W.subpixels,
      look: STUDIO,
      hand: 0.9,
      cam: (t) => ({
        pos: move(t, W.loupe, W.subpixels, V(0.15, 1.98, 2.55), V(0.0, 1.96, 1.05), easeInOutCubic),
        tgt: V(0.0, 1.96, -1.55),
        fov: lerp(46, 36, remap(t, W.loupe, W.subpixels)),
      }),
      act: (t, f) => {
        const k = easeInOutCubic(remap(t, W.loupe, W.loupe + 1.2));
        f.world.loupe.position.set(lerp(1.85, 0.0, k), lerp(1.9, 1.95, k), lerp(-0.75, -1.12, k));
        f.world.loupe.rotation.z = lerp(-0.25, 0.05, k);
        f.world.subpixelGroup.visible = t > W.subpixels - 0.15;
        f.put('host', V(-0.62, 0, 0.35), { face: 'determined', arms: 'point', turn: 0.4, talk: mouth(t) });
      },
    },

    // 3. MACRO SUBPIXELS (4.24s - 6.10s): Only glowing RED & GREEN bars — zero yellow!
    {
      id: 's03_subpixels',
      a: W.subpixels,
      b: W.howYellow,
      look: MACRO_RGB,
      hand: 1.0,
      cam: (t) => ({
        pos: drift(move(t, W.subpixels, W.howYellow, V(-0.14, 2.02, 0.25), V(0.14, 1.92, 0.05), easeInOutSine), t, 0.7),
        tgt: V(0.0, 1.95, -1.46),
        fov: 38,
      }),
      act: (t, f) => {
        f.world.loupe.position.set(2.4, 2.0, -0.8);
        f.world.subpixelGroup.visible = true;
        const pulse = 0.95 + 0.2 * Math.sin(t * 9);
        f.world.subR.emissiveIntensity = pulse;
        f.world.subG.emissiveIntensity = pulse;
        f.world.subB.emissiveIntensity = 0.04;
        f.world.phoneGlowLight.color.set('#ffaa22');
        f.world.phoneGlowLight.intensity = 6;
      },
    },

    // 4. HOW IS IT BRIGHT YELLOW? (6.10s - 8.20s): Pull back — Host shrugs beside the glowing yellow banana
    {
      id: 's04_howYellow',
      a: W.howYellow,
      b: W.paintIntro,
      look: STUDIO,
      hand: 1.1,
      cam: (t) => ({
        pos: move(t, W.howYellow, W.paintIntro, V(-0.4, 1.85, 2.4), V(-0.85, 1.92, 3.1), easeOutCubic),
        tgt: V(-0.45, 1.75, -1.1),
        fov: 46,
      }),
      act: (t, f) => {
        f.world.subpixelGroup.visible = false;
        f.world.loupe.position.set(2.0, 1.9, -0.8);
        f.world.phoneGlowLight.color.set('#ffe040');
        f.world.phoneGlowLight.intensity = 5.5;
        f.put('host', V(-0.55, 0, 0.35), {
          face: 'shock',
          arms: 'shrug',
          armsFrom: 'point',
          armsK: smoothstep(W.howYellow, W.howYellow + 0.35, t),
          turn: 0.15,
          talk: mouth(t),
          emanata: 1,
        });
      },
    },

    // 5. PAINTER'S WORKSHOP (8.20s - 11.60s): Dissolve to Zone B — Artist happily mixing red & green paint
    {
      id: 's05_paintIntro',
      a: W.paintIntro,
      b: W.brownMix,
      dissolve: true,
      look: WORKSHOP,
      hand: 0.85,
      cam: (t) => ({
        pos: move(t, W.paintIntro, W.brownMix, ZONE_B.clone().add(V(1.6, 2.15, 3.5)), ZONE_B.clone().add(V(0.6, 1.85, 2.55)), easeInOutSine),
        tgt: ZONE_B.clone().add(V(0.0, 1.35, -0.75)),
        fov: 48,
      }),
      act: (t, f) => {
        f.world.vatLiquidMat.color.set('#964b2c');
        f.world.brushArm.rotation.z = Math.sin(t * 7) * 0.28;
        f.put('artist', ZONE_B.clone().add(V(-0.32, 0, 0.55)), {
          face: 'smug',
          arms: 'hips',
          turn: 0.35,
          talk: mouth(t),
        });
      },
    },

    // 6. MUDDY BROWN REVEAL (11.60s - 15.38s): Push in on mixing vat -> turns muddy brown! Artist shocked
    {
      id: 's06_brownMix',
      a: W.brownMix,
      b: W.howScreen,
      look: WORKSHOP,
      hand: 1.25,
      cam: (t) => ({
        pos: move(t, W.brownMix, W.howScreen, ZONE_B.clone().add(V(0.45, 2.15, 2.75)), ZONE_B.clone().add(V(0.05, 1.95, 2.25)), easeInOutCubic),
        tgt: ZONE_B.clone().add(V(0.0, 1.42, -0.7)),
        fov: lerp(46, 38, remap(t, W.brownMix, W.howScreen)),
      }),
      act: (t, f) => {
        const k = smoothstep(W.brownMix, W.brownMix + 2.0, t);
        f.world.vatLiquidMat.color.set('#8f4024').lerp(new THREE.Color('#5a3b1e'), k);
        f.world.brushArm.rotation.z = Math.sin(t * 11) * (1 - k * 0.7) * 0.35;
        f.put('artist', ZONE_B.clone().add(V(-0.28, 0, 0.55)), {
          face: t > W.brownMix + 1.8 ? 'shock' : 'worried',
          arms: t > W.brownMix + 1.8 ? 'flail' : 'shrug',
          armsFrom: 'hips',
          armsK: smoothstep(W.brownMix + 1.4, W.brownMix + 2.0, t),
          turn: 0.25,
          emanata: t > W.brownMix + 1.8 ? 1 : 0,
        });
      },
    },

    // 7. HOW DID THE SCREEN MAKE YELLOW? (15.38s - 18.18s): Host steps in beside the brown vat, questioning
    {
      id: 's07_howScreen',
      a: W.howScreen,
      b: W.eyeSecret,
      look: WORKSHOP,
      hand: 0.95,
      cam: (t) => ({
        pos: move(t, W.howScreen, W.eyeSecret, ZONE_B.clone().add(V(0.9, 1.72, 2.15)), ZONE_B.clone().add(V(0.75, 1.65, 1.75)), easeInOutSine),
        tgt: ZONE_B.clone().add(V(0.95, 1.35, 0.2)),
        fov: 42,
      }),
      act: (t, f) => {
        f.world.vatLiquidMat.color.set('#5a3b1e');
        f.put('host', ZONE_B.clone().add(V(0.65, 0, 0.25)), {
          face: 'determined',
          arms: 'point',
          armsFrom: 'shrug',
          armsK: smoothstep(W.howScreen, W.howScreen + 0.4, t),
          turn: -0.25,
          talk: mouth(t),
        });
      },
    },

    // 8. SECRET INSIDE YOUR EYE (18.18s - 21.58s): Dissolve into the dramatic Eye Chamber!
    {
      id: 's08_eyeSecret',
      a: W.eyeSecret,
      b: W.threeCones,
      dissolve: true,
      look: EYE_CHAMBER,
      hand: 0.85,
      cam: (t) => ({
        pos: move(t, W.eyeSecret, W.threeCones, ZONE_C.clone().add(V(0.2, 2.35, 4.4)), ZONE_C.clone().add(V(-0.3, 1.95, 2.9)), easeInOutCubic),
        tgt: ZONE_C.clone().add(V(0.0, 2.1, -2.0)),
        fov: lerp(54, 48, remap(t, W.eyeSecret, W.threeCones)),
      }),
      act: (t, f) => {
        f.world.yellowBeam.visible = false;
        f.world.signalOrbR.visible = false;
        f.world.signalOrbG.visible = false;
        f.world.coneRedMat.emissiveIntensity = 0.6;
        f.world.coneGreenMat.emissiveIntensity = 0.6;
        f.world.coneBlueMat.emissiveIntensity = 0.6;
        f.world.brainMat.emissiveIntensity = 0.08;
        f.world.brainLight.intensity = 0;
        f.put('host', ZONE_C.clone().add(V(0.0, 0, 1.1)), {
          face: 'smirk',
          arms: 'up',
          armsFrom: 'down',
          armsK: smoothstep(W.eyeSecret + 0.3, W.eyeSecret + 0.9, t),
          turn: 0.0,
          talk: mouth(t),
        });
      },
    },

    // 9. THREE CONE SENSORS + MISSING YELLOW (21.58s - 27.24s): Sweeping glide past R, G, B -> empty "?" pedestal!
    {
      id: 's09_threeCones',
      a: W.threeCones,
      b: W.natureBanana,
      look: EYE_CHAMBER,
      hand: 0.9,
      cam: (t) => {
        const k = easeInOutSine(remap(t, W.threeCones, W.natureBanana));
        return {
          pos: ZONE_C.clone().add(V(lerp(-2.4, 2.4, k), 1.85, lerp(1.35, 1.55, k))),
          tgt: ZONE_C.clone().add(V(lerp(-2.1, 2.15, k), 1.35, -1.7)),
          fov: 44,
        };
      },
      act: (t, f) => {
        f.world.yellowBeam.visible = false;
        f.world.signalOrbR.visible = false;
        f.world.signalOrbG.visible = false;
        // Light up each cone as the narrator names Red, Green, Blue
        const tR = at('أحمر', 0);
        const tG = at('أخضر');
        const tB = at('وأزرق', 0);
        f.world.coneRedMat.emissiveIntensity = t >= tR ? 2.4 : 0.4;
        f.world.coneGreenMat.emissiveIntensity = t >= tG ? 2.4 : 0.4;
        f.world.coneBlueMat.emissiveIntensity = t >= tB ? 2.4 : 0.4;
        f.world.coneRedLight.intensity = t >= tR ? 8 : 1.5;
        f.world.coneGreenLight.intensity = t >= tG ? 8 : 1.5;
        f.world.coneBlueLight.intensity = t >= tB ? 8 : 1.5;
        f.put('host', ZONE_C.clone().add(V(2.9, 0, -0.8)), {
          face: 'worried',
          arms: 'shrug',
          turn: -0.4,
          talk: mouth(t),
        });
      },
    },

    // 10. REAL YELLOW LIGHT IN NATURE (27.24s - 32.10s): Yellow beam shoots from Iris between Red & Green cones!
    {
      id: 's10_natureBeam',
      a: W.natureBanana,
      b: W.brainSignal,
      look: EYE_CHAMBER,
      hand: 0.85,
      cam: (t) => ({
        pos: move(t, W.natureBanana, W.brainSignal, ZONE_C.clone().add(V(-1.35, 2.25, 2.6)), ZONE_C.clone().add(V(-1.45, 2.05, 1.5)), easeInOutSine),
        tgt: ZONE_C.clone().add(V(-1.45, 2.2, -2.0)),
        fov: 48,
      }),
      act: (t, f) => {
        const beamK = smoothstep(W.natureBanana + 1.6, W.natureBanana + 2.4, t);
        f.world.yellowBeam.visible = beamK > 0.02;
        (f.world.yellowBeam.material as THREE.MeshBasicMaterial).opacity = 0.45 * beamK;
        f.world.coneRedMat.emissiveIntensity = lerp(0.5, 2.8, beamK);
        f.world.coneGreenMat.emissiveIntensity = lerp(0.5, 2.8, beamK);
        f.world.coneBlueMat.emissiveIntensity = 0.25;
        f.world.coneRedLight.intensity = lerp(1.5, 10, beamK);
        f.world.coneGreenLight.intensity = lerp(1.5, 10, beamK);
        f.world.coneBlueLight.intensity = 1;
        f.world.signalOrbR.visible = false;
        f.world.signalOrbG.visible = false;
      },
    },

    // 11. DUAL SIGNAL TO BRAIN -> YELLOW! (32.10s - 36.26s): Tilt up as Red & Green orbs race to Brain Core -> flashes YELLOW!
    {
      id: 's11_brainSignal',
      a: W.brainSignal,
      b: W.engineers,
      look: EYE_CHAMBER,
      hand: 1.0,
      cam: (t) => ({
        pos: move(t, W.brainSignal, W.engineers, ZONE_C.clone().add(V(-1.45, 2.05, 1.5)), ZONE_C.clone().add(V(-1.45, 3.1, 2.2)), easeInOutCubic),
        tgt: move(t, W.brainSignal, W.engineers, ZONE_C.clone().add(V(-1.45, 2.3, -1.8)), ZONE_C.clone().add(V(-1.45, 4.2, -1.2)), easeInOutCubic),
        fov: 48,
      }),
      act: (t, f) => {
        f.world.yellowBeam.visible = true;
        const orbK = easeInOutSine(remap(t, W.brainSignal, W.brainSignal + 2.0));
        f.world.signalOrbR.visible = orbK < 0.98;
        f.world.signalOrbG.visible = orbK < 0.98;
        f.world.signalOrbR.position.set(lerp(-2.2, -1.45, orbK), lerp(2.45, 4.35, orbK), lerp(-1.6, -1.2, orbK));
        f.world.signalOrbG.position.set(lerp(-0.75, -1.45, orbK), lerp(2.45, 4.35, orbK), lerp(-2.0, -1.2, orbK));
        const flashK = smoothstep(W.brainSignal + 1.8, W.brainSignal + 2.5, t);
        f.world.brainMat.emissiveIntensity = lerp(0.1, 1.45, flashK);
        f.world.brainLight.intensity = lerp(0, 6.5, flashK);
      },
    },

    // 12. ENGINEER'S LAB (36.26s - 39.82s): Dissolve to Zone D — Engineer grins at the switch beside unlit R & G bulbs
    {
      id: 's12_engineers',
      a: W.engineers,
      b: W.lampsOn,
      dissolve: true,
      look: LAB,
      hand: 0.9,
      cam: (t) => ({
        pos: move(t, W.engineers, W.lampsOn, ZONE_D.clone().add(V(-1.6, 2.05, 3.4)), ZONE_D.clone().add(V(-0.4, 1.9, 2.35)), easeInOutSine),
        tgt: ZONE_D.clone().add(V(0.0, 1.6, -1.0)),
        fov: 48,
      }),
      act: (t, f) => {
        f.world.leverPivot.rotation.x = -0.55;
        f.world.labRedMat.emissiveIntensity = 0.12;
        f.world.labGreenMat.emissiveIntensity = 0.12;
        f.world.labRedLight.intensity = 1;
        f.world.labGreenLight.intensity = 1;
        f.world.labMixGlow.visible = false;
        f.put('engineer', ZONE_D.clone().add(V(0.32, 0, 0.55)), {
          face: 'smug',
          arms: 'point',
          armsFrom: 'hips',
          armsK: smoothstep(W.engineers + 0.3, W.engineers + 0.8, t),
          turn: -0.35,
          talk: mouth(t),
        });
      },
    },

    // 13. RED + GREEN LAMPS IGNITE (39.82s - 45.12s): Engineer flips switch -> R & G blaze -> Yellow halo blooms above!
    {
      id: 's13_lampsOn',
      a: W.lampsOn,
      b: W.trick16m,
      look: LAB,
      hand: 1.05,
      cam: (t) => ({
        pos: move(t, W.lampsOn, W.trick16m, ZONE_D.clone().add(V(-0.35, 1.9, 2.35)), ZONE_D.clone().add(V(0.25, 2.15, 2.85)), easeInOutSine),
        tgt: ZONE_D.clone().add(V(0.0, 2.05, -1.0)),
        fov: lerp(46, 50, remap(t, W.lampsOn, W.trick16m)),
      }),
      act: (t, f) => {
        const sw = smoothstep(W.lampsOn, W.lampsOn + 0.35, t);
        f.world.leverPivot.rotation.x = lerp(-0.55, 0.55, sw);
        f.world.labRedMat.emissiveIntensity = lerp(0.12, 3.2, sw);
        f.world.labGreenMat.emissiveIntensity = lerp(0.12, 3.2, sw);
        f.world.labRedLight.intensity = lerp(1, 13, sw);
        f.world.labGreenLight.intensity = lerp(1, 13, sw);
        const haloK = smoothstep(W.lampsOn + 1.4, W.lampsOn + 2.4, t);
        f.world.labMixGlow.visible = haloK > 0.02;
        (f.world.labMixGlow.material as THREE.MeshBasicMaterial).opacity = 0.48 * haloK;
        f.world.labMixGlow.scale.setScalar(lerp(0.5, 1.15, haloK));
        f.put('engineer', ZONE_D.clone().add(V(0.32, 0, 0.55)), {
          face: 'laugh',
          arms: 'up',
          armsFrom: 'point',
          armsK: smoothstep(W.lampsOn + 0.2, W.lampsOn + 0.7, t),
          turn: -0.3,
        });
      },
    },

    // 14. 16 MILLION COLORS LIGHT SHOW (45.12s - 50.50s): Dissolve back to Giant Smartphone RGB matrix cycling!
    {
      id: 's14_trick16m',
      a: W.trick16m,
      b: W.magentaWhite,
      dissolve: true,
      look: MACRO_RGB,
      hand: 0.95,
      cam: (t) => ({
        pos: drift(move(t, W.trick16m, W.magentaWhite, V(0.0, 1.95, 1.55), V(0.0, 1.98, 0.75), easeInOutSine), t),
        tgt: V(0.0, 1.95, -1.5),
        fov: 44,
      }),
      act: (t, f) => {
        f.world.loupe.position.set(2.8, 1.9, -0.8);
        f.world.subpixelGroup.visible = true;
        const ph = (t - W.trick16m) * 2.2;
        f.world.subR.emissiveIntensity = 0.75 + 0.45 * Math.sin(ph);
        f.world.subG.emissiveIntensity = 0.75 + 0.45 * Math.sin(ph + 2.1);
        f.world.subB.emissiveIntensity = 0.75 + 0.45 * Math.sin(ph + 4.2);
        f.world.phoneGlowLight.color.setHSL(((t - W.trick16m) * 0.22) % 1, 0.85, 0.55);
        f.world.phoneGlowLight.intensity = 7;
      },
    },

    // 15. MAGENTA & PURE WHITE DEMO (50.50s - 53.70s): R+B -> Magenta, then R+G+B -> Pure White flash!
    {
      id: 's15_magentaWhite',
      a: W.magentaWhite,
      b: W.brainInvents,
      look: MACRO_RGB,
      hand: 1.0,
      cam: (t) => ({
        pos: move(t, W.magentaWhite, W.brainInvents, V(0.0, 1.98, 0.8), V(0.0, 1.95, 1.45), easeInOutSine),
        tgt: V(0.0, 1.95, -1.5),
        fov: 42,
      }),
      act: (t, f) => {
        f.world.subpixelGroup.visible = true;
        const isWhite = t >= at('والتلاتة');
        f.world.subR.emissiveIntensity = 1.1;
        f.world.subG.emissiveIntensity = isWhite ? 1.1 : 0.03;
        f.world.subB.emissiveIntensity = 1.1;
        f.world.phoneGlowLight.color.set(isWhite ? '#ffffff' : '#ff33ee');
        f.world.phoneGlowLight.intensity = isWhite ? 10 : 7;
      },
    },

    // 16. YOUR BRAIN INVENTS IT (53.70s - 57.84s): Studio wide — Host points at head next to the smartphone
    {
      id: 's16_brainInvents',
      a: W.brainInvents,
      b: W.lookAgain,
      look: STUDIO,
      hand: 0.85,
      cam: (t) => ({
        pos: move(t, W.brainInvents, W.lookAgain, V(-0.6, 1.85, 2.75), V(-0.2, 1.95, 3.2), easeInOutSine),
        tgt: V(-0.4, 1.75, -1.0),
        fov: 48,
      }),
      act: (t, f) => {
        f.world.subpixelGroup.visible = false;
        f.world.loupe.position.set(1.8, 1.9, -0.75);
        f.world.phoneGlowLight.color.set('#ffd848');
        f.world.phoneGlowLight.intensity = 5;
        f.put('host', V(-0.58, 0, 0.35), {
          face: 'determined',
          arms: 'point',
          armsFrom: 'hips',
          armsK: smoothstep(W.brainInvents, W.brainInvents + 0.35, t),
          turn: 0.2,
          talk: mouth(t),
        });
      },
    },

    // 17. CIRCULAR CLOSER (57.84s - end): Look at the banana again -> push right back into red & green pixels!
    {
      id: 's17_lookAgain',
      a: W.lookAgain,
      b: W.end,
      look: STUDIO,
      hand: 0.75,
      cam: (t) => ({
        pos: move(t, W.lookAgain, W.end, V(0.0, 1.95, 2.8), V(0.0, 1.95, 0.35), easeInOutCubic),
        tgt: V(0.0, 1.95, -1.55),
        fov: lerp(48, 36, remap(t, W.lookAgain, W.end)),
      }),
      act: (t, f) => {
        const showPix = t >= at('نقطة', 1);
        f.world.subpixelGroup.visible = showPix;
        f.world.subR.emissiveIntensity = 1.0;
        f.world.subG.emissiveIntensity = 1.0;
        f.world.subB.emissiveIntensity = 0.05;
        f.world.phoneGlowLight.color.set('#ffcf30');
        f.world.phoneGlowLight.intensity = 6;
        f.put('host', V(-0.62, 0, 0.35), { face: 'smirk', arms: 'hips', turn: 0.35 });
      },
    },
  ];

  // Join smooth consecutive moves inside the same zone to match Ricks Clips' ~12-16 cuts/min rhythm
  joinAt(S, 's01_hook', W.loupe, 0.8);
  joinAt(S, 's05_paintIntro', W.brownMix, 0.85);
  joinAt(S, 's08_eyeSecret', W.threeCones, 0.9);
  joinAt(S, 's10_natureBeam', W.brainSignal, 0.95);
  joinAt(S, 's12_engineers', W.lampsOn, 0.75);
  joinAt(S, 's14_trick16m', W.magentaWhite, 0.8);
  return S;
}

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

type Who = 'host' | 'artist' | 'engineer';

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
    this.cast = {
      host: new Actor({
        body: '#2f7a82',
        shirt: '#f4efe6',
        hat: 'beanie',
        hatColor: '#2b2d42',
        hair: '#3a2a22',
        scarf: '#f4c430',
        scarfDots: '#fff6d6',
        blush: true,
        height: 1.52,
        seed: 41,
      }),
      artist: new Actor({
        body: '#b85c44',
        shirt: '#f2eadc',
        hat: 'flatcap',
        hatColor: '#4a3228',
        hair: '#6a4028',
        apron: '#e8e0d0',
        mustache: true,
        blush: true,
        height: 1.5,
        seed: 52,
      }),
      engineer: new Actor({
        body: '#3b4f8c',
        shirt: '#eef2f8',
        hat: 'cap',
        hatColor: '#24304c',
        hair: '#2a2220',
        waistcoat: true,
        blush: true,
        height: 1.54,
        seed: 63,
      }),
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
    const tc = (globalThis as { __thumbCam?: { pos: number[]; tgt: number[]; fov: number } | null }).__thumbCam;
    const bl = this.blendAt(shot, t);
    const p: Shot = { ...(shot.part ? shot.part(t) : shot), look: bl.look, aperture: bl.aperture };
    const cam = tc
      ? { pos: V(tc.pos[0], tc.pos[1], tc.pos[2]), tgt: V(tc.tgt[0], tc.tgt[1], tc.tgt[2]), fov: tc.fov }
      : handheld(shot.cam(t), t, p.hand ?? 1);
    this.aim(this.core.camera, cam);
    this.placed.clear();
    this.curT = t;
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
      const x = s0.part ? s0.part(t) : s0;
      return { look: x.look, aperture: x.aperture ?? 0 };
    }
    const a = this.blendAt(m.A, t);
    const b = this.blendAt(m.B, t);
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
      if (m) return blendObj(gradeOf(m.A), gradeOf(m.B), m.k) as Grade;
      const s = s0.part ? s0.part(t) : s0;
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
