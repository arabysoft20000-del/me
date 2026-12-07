import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { BEAN_SPECS, BeanActor, BeanPose, BeanRole } from '../../engine/beanCast';
import { HQ_VIEW } from '../../engine/envHQ';
import { addLightShaft } from '../../engine/lightShafts';
import { Stage } from '../../engine/stage';
import { remap } from '../../engine/util';
import { Word } from '../../types';
import { EnvKind, Look, skyLight } from '../wing2/looks';
import { cueFilm } from './cues';
import { dressRoom } from './dressing';
import { buildWorld, ROOM_X, SUN_DIR, WINDOW, World } from './world';
import amp from './amp.json';
import words from './words.json';

// __SLUG__ (__COMP__) — the new-short template. Everything a short needs is wired: the Stage builds the envHQ
// environment (always on), every bean draws through a Performer (expressions, reactions, blinks, lip flap from amp.json),
// and every view reports to the render guard. Write the story in SHOTS and the acting in cues.ts.
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const WORDS = words as Word[];
export const DURATION = Math.max(3, (WORDS[WORDS.length - 1]?.e ?? 8) + 0.5);

interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number }
interface Shot { id: string; a: number; b: number; look: Look; cam: (t: number) => Cam; act?: (t: number, f: Film) => void }

const DAY: Look = {
  hemiSky: '#e6f2fb', hemiGround: '#b89a70', hemi: 1.25, envKind: 'day', env: 0.95,
  key: 2.8, keyColor: '#fff1d6', keyDir: SUN_DIR,
  fog: '#c4e2f2', fogDensity: 0.004, clear: '#c4e2f2', tint: [1, 1, 1],
  ink: 0.5, bloom: 0.06, bloomThreshold: 2.0,
  grade: { exposure: 1.04, lift: 0.04, gain: 1.0, sat: 1.18, contrast: 1.05, warm: 0.015 },
  shadow: [ROOM_X, -0.8, 6],
  sky: { top: '#1f78d8', horizon: '#b8e2f6', bottom: '#c4e2f2', clouds: 0.4, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
};
const HERO: BeanRole = 'boss';
const HERO_AT = V(ROOM_X, 0, -1.0);

function shots(): Shot[] {
  const L: Shot[] = [
    { id: '01 wide: the hero in the room', a: 0, b: 0, look: DAY, cam: (t) => ({ pos: V(ROOM_X + 1.2, 1.5, 3.2 - 0.1 * t), tgt: V(ROOM_X, 0.95, -1.0), fov: 40 }), act: (t, f) => f.put('hero', HERO_AT, 0.1, { arms: 'down', talk: 1 }) },
    { id: '02 medium: reaction', a: WORDS[1]?.s ?? 3, b: 0, look: DAY, cam: () => ({ pos: V(ROOM_X + 0.3, 1.35, 1.0), tgt: V(ROOM_X, 1.15, -1.0), fov: 34 }), act: (t, f) => f.put('hero', HERO_AT, 0.05, { arms: 'up', talk: 1 }) },
    { id: '03 medium: the turn', a: WORDS[3]?.s ?? 6, b: 0, look: DAY, cam: (t) => ({ pos: V(ROOM_X - 0.6, 1.4, 1.3), tgt: V(ROOM_X, 1.1, -1.0), fov: 36 + remap(t, 6, 9) * -3 }), act: (t, f) => f.put('hero', HERO_AT, -0.2, { arms: 'hips', talk: 1 }) },
  ];
  for (let i = 0; i < L.length; i++) {
    L[i].b = L[i + 1]?.a ?? DURATION;
    if (!(L[i].b > L[i].a)) throw new Error(`shot ${L[i].id}: starts must increase (check words.json)`);
  }
  return L;
}

// Framing guard (proposal 0002) reads this. Add a 4th element `move` to each row once shots declare it.
export const SHOT_STARTS = () => shots().map((s) => [s.id, s.a, s.b] as const);

export class Film {
  core: Core;
  scene = new THREE.Scene();
  hemi = new THREE.HemisphereLight();
  key = new THREE.DirectionalLight('#ffffff', 1);
  env: Record<EnvKind, THREE.Texture>;
  readonly stage = new Stage('__COMP__', WORDS);
  readonly shots = shots();
  w: World;
  private actors = new Map<string, BeanActor>();
  private placed = new Set<string>();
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
      scene: s, renderer: this.core.renderer, key: this.key, finalMat: this.core.finalMat, sets: [w.room],
      dress: [() => dressRoom(w), () => addLightShaft(w.room, { center: WINDOW.center, inward: V(0, 0, 1), width: WINDOW.width, height: WINDOW.height, dir: V(-0.3, -0.6, 1), intensity: 0.045 })],
    });
    for (const [who, role] of [['hero', HERO]] as [string, BeanRole][]) {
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

  /** place a cast bean and draw it through its Performer; talk: 1 = lip flap to the voice while this shot plays */
  put(who: string, p: THREE.Vector3, yaw: number, pose: BeanPose) {
    const a = this.actors.get(who)!;
    a.place(p.x, p.y, p.z, yaw);
    this.stage.draw(who, Math.round(this.curT * this.fps), { ...pose, bob: (pose.bob ?? 0) + 0.008 * Math.sin(this.curT * 2.4) });
    this.placed.add(who);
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
    const shot = this.shots.find((s) => t >= s.a && t < s.b) ?? this.shots[this.shots.length - 1];
    this.curT = t;
    this.placed.clear();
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
    this.core.view(this.scene, 1, {
      clear: new THREE.Color(shot.look.clear), ink: shot.look.ink, inkFar: 60, bloom: shot.look.bloom, bloomThreshold: shot.look.bloomThreshold,
      focus: c.pos.distanceTo(c.tgt), aperture: HQ_VIEW.aperture, ao: HQ_VIEW.ao, aoRadius: HQ_VIEW.aoRadius,
    });
    const grade: Grade = { ...DEFAULT_GRADE, ...shot.look.grade };
    this.core.finish(grade);
  }
  dispose() {
    this.core.dispose();
  }
}
