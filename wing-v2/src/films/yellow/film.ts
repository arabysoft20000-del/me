import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { BEAN_SPECS, BeanActor, BeanPose, BeanRole } from '../../engine/beanCast';
import { HQ_VIEW } from '../../engine/envHQ';
import { Stage } from '../../engine/stage';
import { rng } from '../../engine/util';
import { Word } from '../../types';
import { applyRicksCamera, Vec3 } from '../../camera/ricksCameraConfig';
import { EnvKind, Look, skyLight } from '../wing2/looks';
import { evalPath } from './cams';
import { cueFilm } from './cues';
import { dressSets } from './dressing';
import { aimBeam } from './props';
import { DURATION, FilmApi, measure, Shot, shots, Who } from './shots';
import { buildWorld, SetName, World } from './world';
import amp from './amp.json';
import words from './words.json';

export { DURATION };

// yellow (Yellow) — "there is not one yellow dot on your screen". The reference film for the Ricks camera library:
// every view is aimed by applyRicksCamera(evalPath(...)) (cams.ts on src/camera/ricksCameraConfig.ts, mode
// channelBalanced). Transitions: dissolves of 6-9 frames (two views graded apart and mixed on screen, core.finish), fly
// -throughs (a portal leg into glass / a pupil / a lamp, a 4-frame mix at the cut, a portal leg out), cuts, match cuts.
const WORDS = words as Word[];
const CAST: [Who, BeanRole][] = [
  ['hero', 'girl'],
  ['eng1', 'mechanic'],
  ['eng2', 'townD'],
];
/** frames of on-screen mixing at a fly-through's cut (the portal moves either side carry the rest of the fly) */
const FLY_MIX = 4;

const LIST = shots();
/** framing_check / pacing rows: [id, a, b, move, {motion, microPush, transition, transitionFrames, size, camEvents}] */
export const SHOT_STARTS = () =>
  LIST.map((s) => {
    const m = measure(s);
    return [s.id, s.a, s.b, s.move, { motion: +m.motion.toFixed(3), microPush: +m.microPush.toFixed(3), transition: s.transition, transitionFrames: s.tf, size: s.size, camEvents: m.camEvents }] as const;
  });

export class Film implements FilmApi {
  core: Core;
  scene = new THREE.Scene();
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  env: Record<EnvKind, THREE.Texture>;
  readonly stage = new Stage('Yellow', WORDS);
  readonly shots: Shot[] = LIST;
  w: World;
  private actors = new Map<Who, BeanActor>();
  private placed = new Set<Who>();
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
      sets: Object.values(w.sets),
      dress: [() => dressSets(w)],
    });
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

  // ------------------------------------------------------------ FilmApi (what the shots call)
  put(who: Who, p: THREE.Vector3, yaw: number, pose: BeanPose) {
    const a = this.actors.get(who)!;
    a.place(p.x, p.y, p.z, yaw);
    this.stage.draw(who, Math.round(this.curT * this.fps), { ...pose, bob: (pose.bob ?? 0) + 0.008 * Math.sin(this.curT * 2.4), fxT: this.curT });
    this.placed.add(who);
  }

  magnifier(who: Who, side: 'L' | 'R', dir: Vec3, zoom: boolean, face: Vec3 = [0, 0, 1]) {
    const a = this.actors.get(who)!;
    if (!this.placed.has(who)) return;
    const mitt = a.hand(side, new THREE.Vector3());
    const y = new THREE.Vector3(...dir).normalize();
    const g = this.w.mag.g;
    g.visible = true;
    g.position.copy(mitt).addScaledVector(y, 0.5);
    let z = new THREE.Vector3(...face).normalize();
    z.addScaledVector(y, -z.dot(y)).normalize();
    if (z.lengthSq() < 1e-6) z = new THREE.Vector3(0, 0, 1);
    const x = new THREE.Vector3().crossVectors(y, z).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    this.w.mag.lensZoom.visible = zoom;
    // keep the sub-pixel stripes upright in the world whatever the handle's angle
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(g.quaternion.clone().invert());
    this.w.mag.lensZoom.rotation.z = -Math.atan2(-up.x, up.y);
  }

  paint(pour: number, mix: number) {
    const { bowl, pour: p } = this.w;
    const top = bowl.g.position.clone().add(new THREE.Vector3(0, 0.17, 0));
    const show = pour > 0 && pour < 1;
    p.red.visible = p.green.visible = show;
    if (show) {
      aimBeam(p.red, top.clone().add(new THREE.Vector3(-0.5, 1.4, 0.1)), top.clone().add(new THREE.Vector3(-0.08, 0, 0)), Math.min(1, pour * 3));
      aimBeam(p.green, top.clone().add(new THREE.Vector3(0.5, 1.4, 0.1)), top.clone().add(new THREE.Vector3(0.08, 0, 0)), Math.min(1, Math.max(0.001, pour * 3 - 0.6)));
    }
    const mats = bowl.liq.material as unknown as THREE.Material[];
    mats[1] = mix > 0.55 ? bowl.brown : bowl.swirl;
    bowl.liq.visible = pour > 0.05 || mix > 0;
    bowl.liq.rotation.y = mix * 4;
    bowl.liq.scale.set(1, 0.4 + 0.6 * Math.min(1, pour + mix), 1);
  }
  answer(on: boolean) {
    this.w.paintSigns.a.visible = on;
    this.w.paintSigns.q.visible = !on;
  }
  cones(r: number, g: number, b: number) {
    [r, g, b].forEach((k, i) => {
      const c = this.w.cones[i];
      c.bulbM.emissiveIntensity = 0.35 * k;
      c.bulbM.color.set('#4a4650').lerp(new THREE.Color(c.bulbM.userData.on as string), k);
      c.light.intensity = 16 * k;
    });
  }
  pulses(r: number | null, g: number | null, b: number | null) {
    [r, g, b].forEach((k, i) => {
      const m = this.w.pulses[i];
      m.visible = k !== null && k > 0 && k < 1;
      if (m.visible) m.position.copy(this.w.cables[i].getPointAt(Math.min(0.999, k!)));
    });
  }
  bubble(on: number) {
    this.w.bubble.visible = on > 0.02;
    this.w.bubble.scale.setScalar(0.4 + 0.6 * on);
    this.w.brainGlow.intensity = 5 * on;
  }
  ray(name: 'yellow' | 'red' | 'green' | 'sun', a: THREE.Vector3, b: THREE.Vector3, k: number) {
    const o = this.w.rays[name];
    o.visible = k > 0.01;
    if (o.visible) aimBeam(o, a, b, k);
  }
  lamps(r: number, g: number, b: number) {
    [r, g, b].forEach((k, i) => {
      const l = this.w.lamps[i];
      l.lensM.emissiveIntensity = 0.35 * k;
      l.spot.intensity = 60 * k;
    });
  }
  holdBanana(who: Who, side: 'L' | 'R') {
    const a = this.actors.get(who)!;
    if (!this.placed.has(who)) return;
    const o = this.w.bananaHeld;
    o.visible = true;
    a.hand(side, o.position);
    o.position.y += 0.06;
  }

  // ------------------------------------------------------------ rendering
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

  /** reset every per-frame prop, then let the shot act */
  private stageShot(s: Shot, t: number) {
    const w = this.w;
    this.placed.clear();
    for (const k of Object.keys(w.sets) as SetName[]) w.sets[k].visible = k === s.set;
    w.mag.g.visible = false;
    w.bananaHeld.visible = false;
    this.paint(0, 0);
    this.answer(false);
    this.cones(0, 0, 0);
    this.pulses(null, null, null);
    this.bubble(0);
    for (const r of Object.values(w.rays)) r.visible = false;
    this.lamps(0, 0, 0);
    s.act?.(t, this);
    for (const [who, a] of this.actors) if (!this.placed.has(who)) a.hide();
  }

  private renderShot(s: Shot, t: number) {
    this.stageShot(s, t);
    const c = evalPath(s.cam, s.a, s.b, t);
    const cam = this.core.camera;
    applyRicksCamera(cam, c);
    cam.updateProjectionMatrix();
    this.look(s.look);
    this.scene.updateMatrixWorld();
    this.stage.probe(Math.round(t * this.fps), cam, this.scene);
    // Determinism (guard check 7, AUTOMATION.md): GTAO's denoise noise seeds from Math.random; seed it around view().
    const sysRandom = Math.random;
    Math.random = rng(0x7e110);
    try {
      this.core.view(this.scene, 1, {
        clear: new THREE.Color(s.look.clear),
        ink: s.look.ink,
        inkFar: 60,
        bloom: s.look.bloom,
        bloomThreshold: s.look.bloomThreshold,
        focus: c.position.distanceTo(c.lookAt),
        aperture: s.aperture ?? HQ_VIEW.aperture * 0.6,
        ao: HQ_VIEW.ao,
        aoRadius: HQ_VIEW.aoRadius,
      });
    } finally {
      Math.random = sysRandom;
    }
  }

  /** the shots on screen at t with their weights: one, or two across a dissolve / a fly-through's mix */
  private shotsAt(t: number): [Shot, number][] {
    const L = this.shots;
    const i = Math.max(0, L.findIndex((s) => t >= s.a && t < s.b));
    const cur = L[i] ?? L[L.length - 1];
    const span = (s: Shot | undefined) => (!s ? 0 : s.transition === 'dissolve' ? s.tf : s.transition === 'fly' ? FLY_MIX : 0) / 30;
    const next = L[i + 1];
    const dn = span(next);
    if (next && dn > 0 && t >= next.a - dn / 2) {
      const k = (t - (next.a - dn / 2)) / dn;
      return [[cur, 1 - k], [next, k]];
    }
    const dc = span(cur);
    if (i > 0 && dc > 0 && t < cur.a + dc / 2) {
      const k = (t - (cur.a - dc / 2)) / dc;
      return [[L[i - 1], 1 - k], [cur, k]];
    }
    return [[cur, 1]];
  }

  frame(t: number, fps: number, _quality: number) {
    this.fps = fps || 30;
    this.curT = t;
    const list = this.shotsAt(Math.min(t, DURATION - 1e-6));
    const two = list.length === 2;
    this.core.begin();
    list.forEach(([s, w], li) => {
      this.core.setLayer(two ? li : 0);
      // the outgoing shot holds its last frame's camera time inside the mix, the incoming one its first
      const ts = Math.min(Math.max(t, s.a), s.b - 1e-4);
      this.renderShot(s, ts);
      void w;
    });
    this.core.setLayer(0);
    const gradeOf = (s: Shot): Grade => ({ ...DEFAULT_GRADE, ...s.look.grade });
    if (two) this.core.finish(gradeOf(list[0][0]), gradeOf(list[1][0]), list[1][1]);
    else this.core.finish(gradeOf(list[0][0]));
  }

  dispose() {
    this.core.dispose();
  }
}
