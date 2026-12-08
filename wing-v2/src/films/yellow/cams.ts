import * as THREE from 'three';
import {
  CAMERA_EASINGS,
  CAMERA_PRESETS,
  CameraPreset,
  evaluateRicksCamera,
  microPushFraction,
  PORTAL_FOV_PUNCH_DEG,
  PresetName,
  RicksCameraState,
  STORY_PACING_MODES,
  Vec3,
} from '../../camera/ricksCameraConfig';

// yellow: the camera system of this film, built only on src/camera/ricksCameraConfig.ts (the Ricks10 library).
// Pure (three.js + remotion's Easing/interpolate, no DOM), so scripts/yellow_pacing.mjs can sample every frame.
//
// A shot's camera is a chain of LEGS. Each leg is one evaluateRicksCamera() move between two presets around a
// target centre: the move (transitionFrames, eased, banked) then a hold with the preset's micro push until the next
// leg. Leg k starts from wherever leg k-1 really is at that moment (position, look-at and fov, micro push included),
// so a chain never jumps. Every leg after the first is one in-shot camera event (camEvents in the shot list).

/** this film's pacing mode (Bible SH-08): the channel mean (motion 71%, event every 1.6 s, roll 12.3°) */
export const MODE = STORY_PACING_MODES.channelBalanced;
export const FPS = 30;

/** a library preset, scaled about the target (k: size of the set relative to the preset's 1.5 m bean) with any
 *  field overridden. The micro push scales with it, so its fraction of the distance (3–9%) is kept. */
export function P(name: PresetName, k = 1, o: Partial<CameraPreset> = {}): CameraPreset {
  const b = CAMERA_PRESETS[name];
  const sc = (v: Vec3): Vec3 => [v[0] * k, v[1] * k, v[2] * k];
  return {
    name: b.name,
    fov: b.fov,
    positionOffset: sc(b.positionOffset),
    lookAtOffset: sc(b.lookAtOffset),
    microPushZ: b.microPushZ * k,
    bankRollDeg: b.bankRollDeg,
    ...o,
  };
}

/** a preset written directly: camera and target offsets from the shot centre */
export function at(name: PresetName, pos: Vec3, look: Vec3, fov: number, roll: number, push = 0.05): CameraPreset {
  const d = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
  return { name: CAMERA_PRESETS[name].name, fov, positionOffset: pos, lookAtOffset: look, microPushZ: -push * d, bankRollDeg: roll };
}

export type EaseName = keyof typeof CAMERA_EASINGS;

export interface Leg {
  /** start, seconds from the shot's start */
  t: number;
  to: CameraPreset;
  /** the move's length in frames (the rest until the next leg is the micro-push hold) */
  frames: number;
  ease?: EaseName;
  /** override the mode's roll limit for this leg (fly-throughs bank harder) */
  maxRoll?: number;
  /** FOV punch at mid-move (portal fly-throughs: PORTAL_FOV_PUNCH_DEG) */
  punch?: number;
  /** a new target centre from this leg on (a track) */
  center?: Vec3;
}

export interface CamPath {
  center: Vec3;
  from: CameraPreset;
  legs: Leg[];
}

export const PORTAL = PORTAL_FOV_PUNCH_DEG;

function presetFromState(s: RicksCameraState, c: Vec3, push: number, roll = 0): CameraPreset {
  return {
    name: 'chain',
    fov: s.fov,
    positionOffset: [s.position.x - c[0], s.position.y - c[1], s.position.z - c[2]],
    lookAtOffset: [s.lookAt.x - c[0], s.lookAt.y - c[1], s.lookAt.z - c[2]],
    microPushZ: push,
    bankRollDeg: roll,
  };
}

export interface CamSample extends RicksCameraState {
  /** index of the active leg and whether its move (not its hold) is running */
  leg: number;
  moving: boolean;
}

/** the camera of a shot at time t (seconds, absolute), the shot running [a, b) */
export function evalPath(p: CamPath, a: number, b: number, t: number): CamSample {
  const fr = (t - a) * FPS;
  let from = p.from;
  let center = p.center;
  let state: RicksCameraState | null = null;
  let leg = 0;
  let moving = false;
  for (let i = 0; i < p.legs.length; i++) {
    const L = p.legs[i];
    const next = p.legs[i + 1];
    const start = L.t * FPS;
    const end = (next ? next.t : b - a) * FPS;
    const c = L.center ?? center;
    const params = {
      from,
      to: L.to,
      targetCenter: c,
      startFrame: start,
      transitionFrames: L.frames,
      holdFrames: Math.max(1, end - start - L.frames),
      easing: CAMERA_EASINGS[L.ease ?? 'flyThrough'],
      maxRollDeg: L.maxRoll ?? MODE.maxRollDeg,
      fovPunchDeg: L.punch ?? 0,
    };
    if (fr < end || !next) {
      state = evaluateRicksCamera(Math.min(fr, end), params);
      leg = i;
      moving = fr >= start && fr < start + L.frames;
      break;
    }
    const endState = evaluateRicksCamera(end, params);
    center = c;
    from = presetFromState(endState, c, 0);
  }
  return { ...(state as RicksCameraState), leg, moving };
}

/** world-space helpers */
export const add = (c: Vec3, d: Vec3): Vec3 => [c[0] + d[0], c[1] + d[1], c[2] + d[2]];
export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export { microPushFraction };
