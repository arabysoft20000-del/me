import * as THREE from 'three';
import { getInputProps } from 'remotion';
import { BEAN_DRAWS, BeanActor, BeanPose } from './beanCast';
import { fixCoplanar, hqLights, upgradeEnvironment, UpgradeOpts } from './envHQ';
import { Performer, PerformerOpts, PERFORMERS, guardStats } from './expressions';
import { Word } from '../types';

/* Stage (Bible §22 + §24): the one way a short sets up its world and its cast. Every film MUST use it.
 *
 *   const st = new Stage('MyShort', words);                    // words = the film's words.json (voice length for the guard)
 *   st.environment({ scene, renderer, key, finalMat, sets, dress: [() => dressMySets(w)] });   // envHQ, always on
 *   const nader = st.cast('boss', actor, { seed: 1 });          // a Performer for this bean (auto blink, cues, lip flap)
 *   nader.expr(T(12), 'angry', { sec: true }).react(T(12), 'angryShake', { sec: true });
 *   st.draw('boss', frame, { arms: 'point', talk: 1 });         // in the shot code: draws through the Performer
 *   st.probe(frame, camera, scene);                             // once per rendered view, after the camera is aimed
 *
 * There is deliberately NO switch to turn envHQ or the expression system off. The only exception is the guard's
 * reference render (input prop guardRef: true), which renders the bare sets so scripts/guard.mjs can measure the bean
 * colour (ΔE2000) and see whether a set-dressing prop blocks a character. Films must never read that prop themselves. */

export interface QualityState {
  film: string;
  envhq: boolean;
  ref: boolean;
  lifts: string[];
  voiceSec: number;
  directDraws: number;
  performerDraws: number;
}
export const QUALITY: QualityState = { film: '', envhq: false, ref: false, lifts: [], voiceSec: 0, directDraws: 0, performerDraws: 0 };

function props(): Record<string, unknown> {
  try {
    return (getInputProps() ?? {}) as Record<string, unknown>;
  } catch {
    return {};
  }
}
/** the guard's reference render (bare sets, BEFORE look). Read only here. */
export const isGuardRef = () => props().guardRef === true;
/** the guard's measuring render: logs one GUARD line per view */
export const isGuard = () => props().guard === true || isGuardRef();

export interface EnvSetup {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  key: THREE.DirectionalLight;
  /** Core.finalMat: its uAgx uniform is forced to 0 (ACES; AgX is banned, Bible §22) */
  finalMat?: THREE.ShaderMaterial;
  /** environment groups only. NEVER pass characters. */
  sets: THREE.Object3D[];
  /** set-dressing passes (prop kit), run before the upgrade */
  dress?: (() => void)[];
  upgrade?: UpgradeOpts;
}

interface CastEntry { who: string; actor: BeanActor; perf: Performer }

export class Stage {
  private castMap = new Map<string, CastEntry>();
  hq: ReturnType<typeof hqLights> | null = null;
  /** the main scene (from environment()) and the probe waiting for the next real render of it */
  private mainScene: THREE.Scene | null = null;
  private pendingProbe: { frame: number; size?: [number, number] } | null = null;

  constructor(film: string, words?: Word[]) {
    QUALITY.film = film;
    QUALITY.ref = isGuardRef();
    if (words && words.length) QUALITY.voiceSec = Math.max(0, words[words.length - 1].e - words[0].s);
  }

  /** dress + envHQ upgrade + co-planar lint + HQ lights + ACES. Returns the lift log (must be empty, Bible §22.5). */
  environment(o: EnvSetup) {
    if (props().envhq !== undefined) throw new Error('envhq is not an input prop any more: envHQ cannot be switched off (Bible §25)');
    this.bindRenderer(o.renderer, o.scene);
    if (isGuardRef()) {
      QUALITY.envhq = false;
      return [];
    }
    for (const d of o.dress ?? []) d();
    const up = upgradeEnvironment(o.sets, o.upgrade);
    const lifts = fixCoplanar(o.sets);
    QUALITY.envhq = true;
    QUALITY.lifts = lifts;
    console.log(`envHQ: ${up.beveled} beveled, ${up.patched} PBR-detailed, ${lifts.length} co-planar fixes`, lifts.join('; '));
    this.hq = hqLights(o.scene, o.renderer, o.key);
    if (o.finalMat?.uniforms.uAgx) o.finalMat.uniforms.uAgx.value = 0;
    return lifts;
  }

  /** register a bean: every draw of it goes through its Performer (expressions, reactions, blinks, lip flap) */
  cast(who: string, actor: BeanActor, o: PerformerOpts = {}) {
    if (this.castMap.has(who)) throw new Error(`Stage: ${who} already cast`);
    const perf = new Performer({ ...o, seed: o.seed ?? this.castMap.size + 1, restMouth: o.restMouth ?? actor.spec.restMouth });
    this.castMap.set(who, { who, actor, perf });
    return perf;
  }
  performer(who: string) {
    const c = this.castMap.get(who);
    if (!c) throw new Error(`Stage: ${who} was never cast`);
    return c.perf;
  }
  /** the pose a bean shows at this frame (base = what the shot asked for) */
  pose(who: string, frame: number, base: BeanPose = {}) {
    return this.performer(who).pose(frame, base);
  }
  /** draw a cast bean at this frame through its Performer */
  draw(who: string, frame: number, base: BeanPose = {}) {
    const c = this.castMap.get(who);
    if (!c) throw new Error(`Stage: ${who} was never cast`);
    QUALITY.performerDraws++;
    c.actor.draw(c.perf.pose(frame, base));
  }
  /** a voice amplitude track (scripts/amp.py) for every cast bean's lip flap */
  voice(amp: ArrayLike<number>) {
    for (const c of this.castMap.values()) c.perf.voice(amp);
  }

  /** guard telemetry: one `GUARD {...}` console line per rendered view (only in guard renders). For each visible bean:
   *  a body sample point in pixels, and what (if anything) stands between it and the camera. */
  probe(frame: number, _camera?: THREE.Camera, _scene?: THREE.Scene, size?: [number, number]) {
    // The camera and scene arguments are IGNORED (kept for old call sites): the measurement runs on the next
    // renderer.render() of the main scene, with the camera that call really renders (Haiku red-team #4).
    if (!isGuard()) return;
    if (!this.mainScene) throw new Error('Stage.probe() before stage.environment()');
    this.pendingProbe = { frame, size };
  }

  /** wrap renderer.render once: the first perspective render of the main scene after a probe() is measured */
  private bindRenderer(r: THREE.WebGLRenderer, scene: THREE.Scene) {
    this.mainScene = scene;
    if (!isGuard()) return;
    const tagged = r as THREE.WebGLRenderer & { __stageBound?: boolean };
    if (tagged.__stageBound) return;
    tagged.__stageBound = true;
    const orig = r.render.bind(r);
    r.render = (s: THREE.Object3D, c: THREE.Camera) => {
      const p = this.pendingProbe;
      if (p && s === this.mainScene && (c as THREE.PerspectiveCamera).isPerspectiveCamera) {
        this.pendingProbe = null;
        const cam = c as THREE.PerspectiveCamera;
        this.measure(p.frame, cam, s as THREE.Scene, p.size ?? [Math.round(1920 * cam.aspect), 1920]);
      }
      return orig(s, c);
    };
  }

  private measure(frame: number, camera: THREE.PerspectiveCamera, scene: THREE.Scene, size: [number, number]) {
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    const camPos = camera.getWorldPosition(new THREE.Vector3());
    const beans: { who: string; x: number; y: number; h: number; blockedBy: string | null; faceBlockedBy: string | null }[] = [];
    const ray = new THREE.Raycaster();
    const occluders: THREE.Object3D[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.visible && m.layers.isEnabled(0) && !m.userData.noLint && isVisibleChain(m)) occluders.push(m);
    });
    for (const c of this.castMap.values()) {
      const a = c.actor;
      if (!a.root.visible) continue;
      const s = a.scale;
      const base = a.root.getWorldPosition(new THREE.Vector3());
      const toCam = camPos.clone().sub(base).setY(0);
      if (toCam.lengthSq() < 1e-6) continue;
      toCam.normalize();
      const top = base.clone().add(new THREE.Vector3(0, 1.5 * s, 0)).project(camera);
      const bot = base.clone().project(camera);
      const hPix = Math.abs(top.y - bot.y) * 0.5 * size[1];
      const own = new Set<THREE.Object3D>();
      a.root.traverse((o) => own.add(o));
      const test = (p: THREE.Vector3) => {
        const ndc = p.clone().project(camera);
        if (ndc.z > 1 || Math.abs(ndc.x) > 0.97 || Math.abs(ndc.y) > 0.97) return null;
        const dir = p.clone().sub(camPos);
        const dist = dir.length();
        ray.set(camPos, dir.normalize());
        ray.far = dist - 0.02;
        ray.layers.set(0);
        const hit = ray.intersectObjects(occluders, false).find((h) => !own.has(h.object));
        return { x: Math.round((ndc.x * 0.5 + 0.5) * size[0]), y: Math.round((1 - (ndc.y * 0.5 + 0.5)) * size[1]), by: hit ? nameOf(hit.object) : null };
      };
      // body sample (for ΔE): the first unblocked of chest / belly / hip; face sample (for blocking): the cheek
      let body: { x: number; y: number; by: string | null } | null = null;
      for (const yy of [0.95, 0.72, 0.55]) {
        const r = test(base.clone().add(new THREE.Vector3(0, yy * s, 0)).addScaledVector(toCam, 0.285 * s));
        if (!r) continue;
        if (!body || (body.by && !r.by)) body = r;
        if (!r.by) break;
      }
      const side = new THREE.Vector3(toCam.z, 0, -toCam.x);
      const face = test(base.clone().add(new THREE.Vector3(0, 1.1 * s, 0)).addScaledVector(toCam, 0.27 * s).addScaledVector(side, 0.09 * s));
      if (!body && !face) continue;
      const pt = body ?? face!;
      beans.push({ who: c.who, x: pt.x, y: pt.y, h: Math.round(hPix), blockedBy: body ? body.by : null, faceBlockedBy: face ? face.by : null });
    }
    const g = guardStats();
    QUALITY.directDraws = Math.max(0, BEAN_DRAWS.total - BEAN_DRAWS.ctor - QUALITY.performerDraws);
    console.log(
      'GUARD ' +
        JSON.stringify({
          film: QUALITY.film, frame, ref: QUALITY.ref, envhq: QUALITY.envhq, lifts: QUALITY.lifts.length, liftLog: QUALITY.lifts.slice(0, 20),
          expressions: PERFORMERS.length > 0 && QUALITY.directDraws === 0, performers: g.performers, cues: g.cues, exprCues: g.exprCues, reactCues: g.reactCues,
          voiceSec: QUALITY.voiceSec, directDraws: QUALITY.directDraws, beans,
        }),
    );
  }
}

function isVisibleChain(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}
function nameOf(o: THREE.Object3D) {
  const parts: string[] = [];
  for (let p: THREE.Object3D | null = o; p && parts.length < 3; p = p.parent) parts.push(p.name || (p as THREE.Mesh).geometry?.type || p.type);
  return parts.join('<');
}
