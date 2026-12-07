import * as THREE from 'three';
import { Core, DEFAULT_GRADE, Grade } from '../../engine/core';
import { BEAN_SPECS, BeanActor, BeanRole } from '../../engine/beanCast';
import { HQ_VIEW } from '../../engine/envHQ';
import { EXPRESSIONS } from '../../engine/expressions';
import { Stage } from '../../engine/stage';
import { EnvKind, skyLight } from '../wing2/looks';
import { dressRoom } from '../_template/dressing';
import { buildWorld, SUN_DIR } from '../_template/world';

// Expression lab (Bible §24): ExprSheet renders one bean per preset (frame i = preset i, a face close-up);
// ReactTest is a 5 s clip of the exaggerated faces + reactions (laugh, surprise jump, angry shake + steam, scared, tears).
export const SHEET_BEANS: BeanRole[] = ['boss', 'townB', 'salesman', 'townD', 'girl', 'grocer', 'pilot', 'mechanic', 'baker', 'kidA', 'townA', 'townC'];
export const REACT_FRAMES = 150;
/** what the ReactTest clip shows, by frame (for the label strip) */
export const REACT_BEATS: [number, number, string][] = [[0, 30, 'laughing + laughBounce'], [30, 62, 'anticipate + surpriseJump + shocked'], [62, 94, 'angry + angryShake (steam)'], [94, 122, 'scared + tremble (sweat)'], [122, 150, 'sad (tears)']];
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Lab {
  core: Core;
  scene = new THREE.Scene();
  hemi = new THREE.HemisphereLight('#e6f2fb', '#b89a70', 1.25);
  key = new THREE.DirectionalLight('#fff1d6', 2.8);
  env: Record<EnvKind, THREE.Texture>;
  stage: Stage;
  actors: BeanActor[] = [];

  static create(mode: 'sheet' | 'react') {
    return (canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }) => new Lab(canvas, o, mode);
  }
  private constructor(canvas: HTMLCanvasElement, o: { width: number; height: number; scale: number }, readonly mode: 'sheet' | 'react') {
    this.core = new Core(canvas, o);
    this.env = skyLight(this.core.renderer);
    this.stage = new Stage(mode === 'sheet' ? 'ExprSheet' : 'ReactTest');
    const s = this.scene;
    s.add(this.hemi, this.key, this.key.target);
    this.key.castShadow = true;
    this.key.shadow.bias = -0.0003;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.camera.near = 1;
    this.key.shadow.camera.far = 140;
    const w = buildWorld(s);
    this.stage.environment({ scene: s, renderer: this.core.renderer, key: this.key, finalMat: this.core.finalMat, sets: [w.room], dress: [() => dressRoom(w)] });
    const roles = mode === 'sheet' ? SHEET_BEANS : (['boss'] as BeanRole[]);
    roles.forEach((r, i) => {
      const a = new BeanActor(BEAN_SPECS[r]);
      const p = this.stage.cast(`b${i}`, a, { autoBlink: mode !== 'sheet', seed: 3 + i });
      if (mode === 'sheet') p.expr(i - 10, EXPRESSIONS[i], { hold: 200, ease: 1 }); // fully on at its frame
      this.actors.push(a);
      s.add(a.root, a.blob);
      a.hide();
    });
    if (mode === 'react') {
      const p = this.stage.performer('b0');
      // expr-v2 (Bible §24.5): one exaggerated beat per second
      p.expr(0, 'laughing', { hold: 26, ease: 4 })
        .react(2, 'laughBounce', { dur: 26 })
        .react(26, 'anticipate', { dur: 6 })
        .react(32, 'surpriseJump')
        .expr(32, 'shocked', { hold: 26, ease: 3 })
        .expr(62, 'angry', { hold: 28, ease: 4 })
        .react(64, 'angryShake', { dur: 26 })
        .expr(94, 'scared', { hold: 24, ease: 4 })
        .react(95, 'tremble', { dur: 27 })
        .expr(122, 'sad', { hold: 40, ease: 5 });
    }
    this.core.collect(s);
  }

  frame(t: number, fps: number) {
    const f = Math.round(t * fps);
    const s = this.scene;
    this.scene.environment = this.env.day;
    this.scene.environmentIntensity = 0.95;
    this.stage.hq?.place(0, -0.8, SUN_DIR, true, 0.95);
    this.key.target.position.set(0, 0, -0.8);
    this.key.position.set(0, 0, -0.8).addScaledVector(SUN_DIR, 60);
    const sc = this.key.shadow.camera;
    sc.left = sc.bottom = -6;
    sc.right = sc.top = 6;
    sc.updateProjectionMatrix();
    const cam = this.core.camera;
    this.actors.forEach((a) => a.hide());
    if (this.mode === 'sheet') {
      const i = Math.min(f, this.actors.length - 1);
      const a = this.actors[i];
      const sc2 = a.scale;
      a.place(0, 0, -0.8, 0);
      this.stage.draw(`b${i}`, i, {}); // expr-v2: the preset's own look (averted eyes etc.)
      // the auto blink must not catch a tile mid-blink
      cam.fov = 26;
      cam.position.set(0.1, 1.18 * sc2, -0.8 + 2.25 * sc2);
      cam.updateProjectionMatrix();
      cam.lookAt(0, 1.1 * sc2, -0.8);
    } else {
      const a = this.actors[0];
      a.place(0, 0, -0.9, 0.12);
      this.stage.draw('b0', f, { arms: f >= 62 && f < 94 ? 'hips' : 'down' });
      cam.fov = 38; // expr-v2: room above the head for the bigger surprise jump + steam
      cam.position.set(0.35, 1.3, 1.55);
      cam.updateProjectionMatrix();
      cam.lookAt(0, 1.05, -0.9);
    }
    cam.updateMatrixWorld();
    s.updateMatrixWorld();
    this.stage.probe(f, cam, s);
    this.core.begin();
    this.core.view(s, 1, { clear: new THREE.Color('#c4e2f2'), ink: 0.5, inkFar: 60, bloom: 0.05, bloomThreshold: 2, focus: cam.position.distanceTo(V(0, 1, -0.85)), aperture: HQ_VIEW.aperture * 0.5, ao: HQ_VIEW.ao, aoRadius: HQ_VIEW.aoRadius });
    const g: Grade = { ...DEFAULT_GRADE, exposure: 1.04, lift: 0.04, sat: 1.18, contrast: 1.05, warm: 0.015 };
    this.core.finish(g);
  }
  dispose() {
    this.core.dispose();
  }
}
