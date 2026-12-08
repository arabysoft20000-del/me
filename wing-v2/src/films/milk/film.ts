import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { BEAN_SPECS, BeanActor, BeanPose, BeanRole } from '../../engine/beanCast';
import { HQ_VIEW } from '../../engine/envHQ';
import { Stage } from '../../engine/stage';
import { rng } from '../../engine/util';
import { Word } from '../../types';
import { EnvKind, Look, skyLight } from '../wing2/looks';
import { cueFilm } from './cues';
import { dressDock, dressStore } from './dressing';
import { armload, biscuitBox, candyBar, chipsBag, juiceBottle, milkCarton, milkCrate, sticker5 } from './props';
import { buildWorld, World } from './world';
import { DURATION, Shot, shots } from './shots';
import amp from './amp.json';
import words from './words.json';

export { DURATION };

// milk (Milk) — store + dock film. Shots and acting live in shots.ts / cues.ts; this file owns the render loop,
// the cast, and the per-frame prop helpers (carry / hold / sticker / prop / whatIf) the shots call.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WORDS = words as Word[];

/** armload placement: bottom at belly height between the carry mitts, set forward of the bean root */
export const ARMLOAD = { y: 0.34, fwd: 0.42, scale: 0.8 };

export type PropKind = 'chips' | 'biscuits' | 'milk' | 'juice' | 'candy' | 'crate';

const CAST: [string, BeanRole][] = [
  ['hero', 'townB'],
  ['worker', 'grocer'],
  ['driver', 'mechanic'],
  ['shopperA', 'townA'],
  ['kid', 'kidA'],
];

export const SHOT_STARTS = () => shots().map((s) => [s.id, s.a, s.b, s.move] as const);

/** Clean flat finish for every former metal part (Araby 2026-12-07: no striped/brushed metal). Former metals use the
 *  near-clean 'ceramic' micro-surface (not 'none': envHQ's bump with zero detail can normalize a zero vector to NaN on
 *  sub-pixel faces, which blooms into a white haze), and stay matte so no sun hotspot blooms either. */
function matteMetals(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
    if (m.metalness > 0.15) {
      m.metalness = 0.15;
      m.roughness = Math.max(m.roughness, 0.6);
    }
    // no mirror-sharp sun glints either: a rough-0.2 bottle threw a highlight hundreds of times white that bloomed
    if (!m.transparent) m.roughness = Math.max(m.roughness, 0.45);
  });
}

/** Round 18 glint guard (film-local; the shared envHQ is untouched). Thin parts (any side < 2.5 cm: shelf boards and
 *  lips, tags, rails, door slats, crate ribs) seen edge-on from a shelf-height camera feed envHQ's screen-space bump a
 *  near-zero slope and come out as hot / NaN pixels; the depth-of-field gather then copies each one into a row of tiny
 *  white dots (even over a bean in front). Those parts keep plain PBR (no micro-surface: it is sub-pixel on them anyway)
 *  but still cast and take shadows. Planes (floors, decals, sign faces) are left alone. */
function guardThin(roots: THREE.Object3D[]) {
  const size = new THREE.Vector3();
  const ws = new THREE.Vector3();
  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh || me.userData.noHQ) return;
      const g = me.geometry;
      if (g.type === 'PlaneGeometry' || g.type === 'ShapeGeometry') return;
      if (!g.boundingBox) g.computeBoundingBox();
      g.boundingBox!.getSize(size);
      me.getWorldScale(ws);
      const e = [size.x * Math.abs(ws.x), size.y * Math.abs(ws.y), size.z * Math.abs(ws.z)];
      if (Math.min(...e) < 0.025 && Math.max(...e) < 6) {
        me.userData.noHQ = true;
        me.castShadow = true;
        me.receiveShadow = true;
      }
    });
  }
}

export class Film {
  core: Core;
  scene = new THREE.Scene();
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  env: Record<EnvKind, THREE.Texture>;
  readonly stage = new Stage('Milk', WORDS);
  readonly shots: Shot[] = shots();
  w: World;
  private actors = new Map<string, BeanActor>();
  private placed = new Set<string>();
  private pos = new Map<string, THREE.Vector3>();
  private yaws = new Map<string, number>();
  private cache = new Map<string, THREE.Object3D>();
  private curT = 0;
  private fps = 30;

  static create(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    return new Film(canvas, o);
  }

  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) {
    this.core = new Core(canvas, o);
    this.env = skyLight(this.core.renderer);
    const s = this.scene;
    s.add(this.hemi, this.key, this.key.target);
    this.key.castShadow = true;
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    this.w = buildWorld(s);
    const w = this.w;
    this.stage.environment({
      scene: s,
      renderer: this.core.renderer,
      key: this.key,
      finalMat: this.core.finalMat,
      sets: [w.store, w.dock],
      dress: [() => dressStore(w), () => dressDock(w), () => guardThin([w.store, w.dock, w.path, w.whatIf])],
    });
    matteMetals(s); // after the dressing, so shelf products are covered too
    this.key.shadow.radius = 6;
    this.key.shadow.blurSamples = 16;
    for (const [who, role] of CAST) {
      const a = new BeanActor(BEAN_SPECS[role]);
      this.actors.set(who, a);
      this.stage.cast(who, a);
      s.add(a.root, a.blob);
      a.hide();
    }
    this.stage.voice(amp as number[]);
    cueFilm(this.stage);
    this.core.collect(s);
  }

  /** place a cast bean and draw it through its Performer (adds a gentle breathing bob) */
  put(who: string, p: THREE.Vector3, yaw: number, pose: BeanPose) {
    const a = this.actors.get(who);
    if (!a) throw new Error(`unknown cast member: ${who}`);
    a.place(p.x, p.y, p.z, yaw);
    this.pos.set(who, p.clone());
    this.yaws.set(who, yaw);
    this.stage.draw(who, Math.round(this.curT * this.fps), { ...pose, bob: (pose.bob ?? 0) + 0.008 * Math.sin(this.curT * 2.4) });
    this.placed.add(who);
  }

  /** cached prop: created once, reused, shown only for the frame it is requested in */
  private cached(key: string, make: () => THREE.Object3D): THREE.Object3D {
    let o = this.cache.get(key);
    if (!o) {
      o = make();
      matteMetals(o);
      this.scene.add(o);
      this.cache.set(key, o);
    }
    o.visible = true;
    return o;
  }

  private makeProp(kind: PropKind): THREE.Object3D {
    switch (kind) {
      case 'chips': return chipsBag();
      case 'biscuits': return biscuitBox();
      case 'milk': return milkCarton();
      case 'juice': return juiceBottle();
      case 'candy': return candyBar();
      case 'crate': return milkCrate();
    }
  }

  /** a stack of n items in front of a bean's chest (both arms round it) */
  carry(who: string, n: number) {
    const p = this.pos.get(who);
    if (!p) return;
    const yaw = this.yaws.get(who) ?? 0;
    const g = this.cached(`carry-${who}-${n}`, () => armload(n));
    g.position.set(p.x + Math.sin(yaw) * ARMLOAD.fwd, ARMLOAD.y, p.z + Math.cos(yaw) * ARMLOAD.fwd);
    g.scale.setScalar(ARMLOAD.scale);
    g.rotation.y = yaw;
  }

  /** a single item in one mitt (call after the bean's pose is drawn) */
  hold(who: string, kind: PropKind, side: 'L' | 'R') {
    const a = this.actors.get(who);
    if (!a || !this.placed.has(who)) return;
    const out = new THREE.Vector3();
    a.hand(side, out);
    const yaw = this.yaws.get(who) ?? 0;
    const g = this.cached(`hold-${who}-${side}-${kind}`, () => this.makeProp(kind));
    g.position.copy(out).add(V(Math.sin(yaw) * 0.06, 0, Math.cos(yaw) * 0.06));
    g.rotation.y = yaw;
  }

  /** the "5" sticker sign at p, this frame only */
  sticker(p: THREE.Vector3, yaw: number) {
    const g = this.cached('sticker', () => sticker5());
    g.position.copy(p);
    g.rotation.y = yaw;
  }

  /** a free single prop (e.g. a milk carton on a fridge shelf for a macro), this frame only */
  prop(kind: PropKind, p: THREE.Vector3, yaw: number) {
    const g = this.cached(`prop-${kind}`, () => this.makeProp(kind));
    g.position.copy(p);
    g.rotation.y = yaw;
  }

  /** shows the one-milk-carton "what-if" fridge next to the entrance, this frame only */
  whatIf(on: boolean) {
    this.w.whatIf.visible = on;
  }

  /** shows or hides the ceiling beams (e.g. top-down shots), this frame only */
  ceiling(on: boolean) {
    this.w.ceiling.visible = on;
  }

  private look(l: Look) {
    this.hemi.color.set(l.hemiSky);
    this.hemi.groundColor.set(l.hemiGround);
    this.hemi.intensity = l.hemi;
    this.scene.environment = this.env[l.envKind];
    this.scene.environmentIntensity = l.env;
    this.stage.hq?.place(l.shadow[0], l.shadow[1], l.keyDir, true, l.env);
    this.key.color.set(l.keyColor);
    this.key.intensity = l.key;
    const [cx, cz, half] = l.shadow;
    this.key.target.position.set(cx, 0, cz);
    this.key.position.set(cx, 0, cz).addScaledVector(l.keyDir, 60);
    const sc = this.key.shadow.camera;
    sc.left = sc.bottom = -half;
    sc.right = sc.top = half;
    sc.updateProjectionMatrix();
  }

  frame(t: number, fps: number, _quality: number) {
    this.fps = fps || 30;
    this.curT = t;
    const shot = this.shots.find((s) => t >= s.a && t < s.b) ?? this.shots[this.shots.length - 1];

    // per-frame reset: everything optional is hidden until a shot asks for it again
    this.placed.clear();
    this.pos.clear();
    this.yaws.clear();
    for (const o of this.cache.values()) o.visible = false;
    this.w.whatIf.visible = false;
    this.w.ceiling.visible = shot.set === 'store';
    // only the set this shot plays in is drawn: the other one sits 60 m away and its far, sub-pixel faces fed hot
    // pixels into the AO / bloom (a white haze over the dock shots)
    this.w.store.visible = this.w.path.visible = shot.set === 'store';
    this.w.dock.visible = shot.set === 'dock';

    this.core.begin();
    shot.act?.(t, this);
    for (const [who, a] of this.actors) if (!this.placed.has(who)) a.hide();

    const c = shot.cam(t);
    const cam = this.core.camera;
    cam.fov = c.fov ?? 40;
    cam.updateProjectionMatrix();
    cam.position.copy(c.pos);
    cam.lookAt(c.tgt);
    cam.updateMatrixWorld();
    this.look(shot.look);
    this.scene.updateMatrixWorld();
    this.stage.probe(Math.round(t * this.fps), cam, this.scene);
    // Determinism (guard check 7): three's GTAOPass builds its denoise noise with new SimplexNoise(), which seeds
    // from Math.random, so every page load drew a different AO speckle (0.25% of f30 pixels differed run to run,
    // plain vs plain). The AO pass is built lazily inside core.view(): seed Math.random there, film-local.
    const sysRandom = Math.random;
    Math.random = rng(0x6d11c);
    try {
      this.core.view(this.scene, 1, {
        clear: new THREE.Color(shot.look.clear),
        ink: shot.look.ink,
        inkFar: 60,
        bloom: shot.look.bloom,
        bloomThreshold: shot.look.bloomThreshold,
        focus: c.pos.distanceTo(c.tgt),
        aperture: shot.aperture ?? HQ_VIEW.aperture,
        ao: shot.ao ?? HQ_VIEW.ao,
        aoRadius: HQ_VIEW.aoRadius,
      });
    } finally {
      Math.random = sysRandom;
    }
    const grade: Grade = { ...DEFAULT_GRADE, ...shot.look.grade };
    this.core.finish(grade);
  }

  dispose() {
    this.core.dispose();
  }
}
