// Starter 10s Proof Test Scene:
// - 3 library characters drawn faithfully from specs/*.json: chef, blind2_ines, tycoon
// - 2 reusable sets from src/engine/sets.ts (Warm Brick Studio + Slate Study)
// - EVERY camera preset from src/engine/camera.ts used at least once (all 12 presets!)
// - 9-frame dissolve between Set 1 and Set 2, plus joinAt() smooth camera joins
// - Arabic 1-word captions timed to words.json + complete sound.json mix
import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { Actor, Pose } from '../../engine/cast';
import { createActor } from '../../engine/characters';
import { Sky } from '../../engine/sky';
import { Cam, CAM_PRESETS, DISSOLVE_SEC, handheld, joinAt, JoinableShot } from '../../engine/camera';
import { lerp, remap, smoothstep } from '../../engine/util';
import { Word } from '../../types';
import { buildWorld, MOON_SKY, SET1, SET2, World } from './world';
import { EnvKind, Look, Mode, ROOM_SLATE, ROOM_WARM, skyLight, TRIM } from './looks';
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
export const DURATION = WORDS[WORDS.length - 1].e + 0.45;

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
  const c1 = SET1.clone().add(V(0, 1.35, -0.35));
  const c2 = SET2.clone().add(V(0, 1.35, -0.35));

  const placeSet1 = (t: number, f: Film) => {
    f.put('chef', SET1.clone().add(V(-0.32, 0, -0.35)), { face: t > 2.5 ? 'determined' : 'smirk', arms: 'point', turn: 0.25, talk: mouth(t) });
    f.put('ines', SET1.clone().add(V(0.55, 0, -0.75)), { face: 'neutral', arms: 'hips', turn: -0.25 });
  };
  const placeSet2 = (t: number, f: Film) => {
    f.put('tycoon', SET2.clone().add(V(-0.28, 0, -0.35)), { face: t > 7.5 ? 'shock' : 'smug', arms: t > 7.5 ? 'flail' : 'up', turn: 0.2, talk: mouth(t) });
    f.put('ines', SET2.clone().add(V(0.58, 0, -0.7)), { face: 'determined', arms: 'point', turn: -0.3 });
  };

  // 12 short beats across 10.2s showcasing EVERY camera preset in CAM_PRESETS + 9-frame dissolve between Set 1 & Set 2
  const S: Shot[] = [
    { id: '01_hookPushIn', a: 0.0, b: 0.9, look: ROOM_WARM, hand: 0.9, cam: CAM_PRESETS.hookPushIn(0.0, 0.9, c1), act: placeSet1 },
    { id: '02_pushIn', a: 0.9, b: 1.7, look: ROOM_WARM, hand: 0.85, cam: CAM_PRESETS.pushIn(0.9, 1.7, c1), act: placeSet1 },
    { id: '03_orbit', a: 1.7, b: 2.6, look: ROOM_WARM, hand: 0.8, cam: CAM_PRESETS.orbit(1.7, 2.6, c1, 2.7, 0.25, -0.35, 0.35), act: placeSet1 },
    { id: '04_craneDown', a: 2.6, b: 3.4, look: ROOM_WARM, hand: 0.75, cam: CAM_PRESETS.craneDown(2.6, 3.4, c1.clone().add(V(0, 0.6, 0)), c1), act: placeSet1 },
    { id: '05_whipPan', a: 3.4, b: 4.2, look: ROOM_WARM, hand: 1.0, cam: CAM_PRESETS.whipPan(3.4, 4.2, SET1.clone().add(V(0.1, 1.5, 2.3)), SET1.clone().add(V(-0.4, 1.3, -0.35)), SET1.clone().add(V(0.55, 1.35, -0.75))), act: placeSet1 },
    { id: '06_pullOut', a: 4.2, b: 5.0, look: ROOM_WARM, hand: 0.85, cam: CAM_PRESETS.pullOut(4.2, 5.0, c1), act: placeSet1 },
    // 9-frame dissolve into Set 2 (Slate Office / Study)
    { id: '07_flyThrough', a: 5.0, b: 5.9, dissolve: true, look: ROOM_SLATE, hand: 0.9, cam: CAM_PRESETS.flyThrough(5.0, 5.9, SET2.clone().add(V(-1.4, 2.0, 3.6)), SET2.clone().add(V(0.4, 1.6, 2.2)), SET2.clone().add(V(0.2, 1.5, 2.1)), c2, c2), act: placeSet2 },
    { id: '08_glideRoom', a: 5.9, b: 6.8, look: ROOM_SLATE, hand: 0.85, cam: CAM_PRESETS.glideRoom(5.9, 6.8, SET2.clone().add(V(-0.9, 1.55, 2.5)), SET2.clone().add(V(0.9, 1.55, 2.5)), c2, c2), act: placeSet2 },
    { id: '09_craneUp', a: 6.8, b: 7.6, look: ROOM_SLATE, hand: 0.8, cam: CAM_PRESETS.craneUp(6.8, 7.6, c2, c2.clone().add(V(0, 0.6, -1.0))), act: placeSet2 },
    { id: '10_snapZoom', a: 7.6, b: 8.4, look: ROOM_SLATE, hand: 1.1, shutterMax: 0.25, cam: CAM_PRESETS.snapZoom(7.6, 8.4, SET2.clone().add(V(-0.1, 1.45, 2.3)), SET2.clone().add(V(-0.28, 1.12, -0.35))), act: placeSet2 },
    { id: '11_handheldDrift', a: 8.4, b: 9.2, look: ROOM_SLATE, hand: 1.1, cam: CAM_PRESETS.handheldDrift(8.4, 9.2, SET2.clone().add(V(0.2, 1.5, 2.4)), c2), act: placeSet2 },
    { id: '12_endPullBack', a: 9.2, b: DURATION, look: ROOM_SLATE, hand: 0.7, cam: CAM_PRESETS.endPullBack(9.2, DURATION, c2), act: placeSet2 },
  ];

  // Demonstrate smooth camera joins (joinAt)
  joinAt(S, '01_hookPushIn', 0.9, 0.5);
  joinAt(S, '07_flyThrough', 5.9, 0.6);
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

type Who = 'chef' | 'ines' | 'tycoon';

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
    this.shots = buildShots();
    this.trim = TRIM[mode];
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
    this.sky.mat.uniforms.uMoonDir.value.copy(MOON_SKY);
    this.world = buildWorld(s);
    // 3 library characters loaded directly from specs/*.json via createActor()
    this.cast = {
      chef: createActor('chef'),
      ines: createActor('blind2_ines'),
      tycoon: createActor('tycoon'),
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
      tilt: (pose.tilt ?? 0) + 0.04 * Math.sin(T * 1.6 + ph),
      lean: (pose.lean ?? 0) + 0.018 * Math.sin(T * 1.05 + 3 * ph),
      bob: (pose.bob ?? 0) + 2.2 * Math.sin(T * 2.3 + ph),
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
    q.fov = c.fov ?? 48;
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
    this.world.motes1.update(t);
    this.world.motes2.update(t);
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
