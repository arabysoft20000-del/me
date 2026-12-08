/**
 * Ricks camera library, adapted from Araby's ricksCameraConfig v2 (docs/ricks10/ricksCameraConfig_v2.md), which was
 * calibrated on the 10-video frame-level analysis (docs/ricks10/ricks10_analysis.md, src/pacing/ricks10_stats.json).
 *
 * Engine fit (Bible v4.0):
 * - Our films render three.js inside Remotion (package.json: remotion 4.0.530). The camera is `core.camera`, a
 *   THREE.PerspectiveCamera that each film.ts drives per frame with position + lookAt + fov (Cam {pos, tgt, fov}).
 *   So Remotion's Easing / interpolate are kept exactly as in v2.
 * - Roll is new to the engine: applyRicksCamera() sets position, calls lookAt, THEN rotateZ(rollRad) (camera-local
 *   axis, so the horizon banks around the view direction).
 * - v2 decided the FOV punch with `params.to === CAMERA_PRESETS.portalFlyThrough` (object identity: a copied or
 *   spread preset silently lost the punch). It is now an explicit option `fovPunchDeg` (portal default:
 *   PORTAL_FOV_PUNCH_DEG = 8, the v2 value).
 * All numbers, presets and easings are v2's. No film uses this module yet.
 */
import * as THREE from 'three';
import { Easing, interpolate } from 'remotion';

export const FPS = 30;
export type Vec3 = [number, number, number];

/** transition lengths in frames at 30 fps (10-video means) */
export const TRANSITION_FRAMES = {
  hardCut: 1, // 0.03 s, rare (~4.7 per video)
  fastDissolve: 7, // 0.23–0.25 s (measured 6–9 frames)
  quickFlyThrough: 22, // 0.73 s (Memory Economy)
  avgFlyThrough: 39, // 1.30 s channel mean
  corridorFly: 57, // 1.90 s (Painkillers)
  droneReveal: 65, // 2.17 s
} as const;

/** pacing modes by story type (10-video measurements) */
export const STORY_PACING_MODES = {
  /** Spike / Freefall / Painkillers (motion 74–96%) */
  fastExplainer: { eventIntervalFrames: 38, avgShotFrames: 68, targetMotionPct: 0.85, maxRollDeg: 15, microPushScale: 0.08 },
  /** Memory Economy / Manchineel / Pachinko (motion 55–65%) */
  dramaticStory: { eventIntervalFrames: 52, avgShotFrames: 110, targetMotionPct: 0.6, maxRollDeg: 10, microPushScale: 0.05 },
  /** channel mean */
  channelBalanced: { eventIntervalFrames: 48, avgShotFrames: 90, targetMotionPct: 0.71, maxRollDeg: 12.3, microPushScale: 0.06 },
} as const;

export const CAMERA_EASINGS = {
  flyThrough: Easing.bezier(0.22, 1, 0.36, 1),
  portalPunch: Easing.bezier(0.7, 0, 0.2, 1),
  dollyReveal: Easing.bezier(0.45, 0, 0.2, 1),
  droneAscent: Easing.bezier(0.33, 0, 0.25, 1),
  corridorLinear: Easing.bezier(0.25, 0.1, 0.25, 1),
  microDrift: Easing.linear,
} as const;

export interface CameraPreset {
  name: string;
  /** vertical field of view, degrees (THREE.PerspectiveCamera.fov) */
  fov: number;
  positionOffset: Vec3;
  lookAtOffset: Vec3;
  /** micro push during the hold, metres along the view direction (negative = towards the subject) */
  microPushZ: number;
  bankRollDeg: number;
}

/** the 9 presets of v2 */
export const CAMERA_PRESETS = {
  dashboardMCU: { name: 'Interior Dashboard 3/4', fov: 46, positionOffset: [0.55, 0.35, 1.35], lookAtOffset: [-0.08, 0.15, 0], microPushZ: -0.1, bankRollDeg: 9 },
  lowAngleHero: { name: 'Low Angle Street/Building', fov: 42, positionOffset: [1.8, 0.45, 3.8], lookAtOffset: [0, 1.5, 0], microPushZ: -0.28, bankRollDeg: -10 },
  highAngleDrone: { name: 'High Angle / Drone', fov: 50, positionOffset: [0, 14.0, 11.5], lookAtOffset: [0, 0, -2.0], microPushZ: -1.2, bankRollDeg: 0 },
  extremeCloseUp: { name: 'ECU Insert / Macro', fov: 35, positionOffset: [0.18, 0.08, 0.65], lookAtOffset: [0, 0, 0], microPushZ: -0.05, bankRollDeg: 4 },
  eyeLevelMedium: { name: 'Eye-Level Medium', fov: 40, positionOffset: [0, 1.45, 3.2], lookAtOffset: [0, 1.35, 0], microPushZ: -0.14, bankRollDeg: 0 },
  lateralTruck: { name: 'Lateral Tracking', fov: 44, positionOffset: [-2.4, 1.2, 4.2], lookAtOffset: [0.5, 1.0, 0], microPushZ: -0.2, bankRollDeg: -12 },
  portalFlyThrough: { name: 'Portal Fly-Through', fov: 54, positionOffset: [0, 0.1, 0.25], lookAtOffset: [0, 0.1, -2.0], microPushZ: -0.45, bankRollDeg: 14 },
  // 0.05 z offset avoids the lookAt singularity when looking straight down (v2)
  topDownFlatLay: { name: 'Top-Down Overhead 90°', fov: 38, positionOffset: [0, 3.6, 0.05], lookAtOffset: [0, 0, 0], microPushZ: -0.22, bankRollDeg: 0 },
  corridorRunZ: { name: 'Corridor / Tunnel Z-Run', fov: 56, positionOffset: [0, 1.15, 0], lookAtOffset: [0, 1.1, -6.0], microPushZ: -0.5, bankRollDeg: 6 },
} satisfies Record<string, CameraPreset>;

export type PresetName = keyof typeof CAMERA_PRESETS;

/** the v2 portal FOV punch, degrees at the middle of the move */
export const PORTAL_FOV_PUNCH_DEG = 8;

/** a preset's micro push as a fraction of its camera-to-target distance (Spike measured 3–9% during holds) */
export function microPushFraction(p: CameraPreset): number {
  const d = Math.hypot(p.positionOffset[0] - p.lookAtOffset[0], p.positionOffset[1] - p.lookAtOffset[1], p.positionOffset[2] - p.lookAtOffset[2]);
  return d > 0 ? Math.abs(p.microPushZ) / d : 0;
}

export interface RicksCameraState {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  rollRad: number;
}

export interface RicksMoveParams {
  from: CameraPreset;
  to: CameraPreset;
  targetCenter: Vec3;
  startFrame: number;
  transitionFrames: number;
  holdFrames: number;
  easing?: (t: number) => number;
  maxRollDeg?: number;
  /** FOV added at the middle of the move, sin(πt)-shaped, 0 at both ends. Default 0; portals use PORTAL_FOV_PUNCH_DEG */
  fovPunchDeg?: number;
}

/** move between two presets with bank roll (back to 0 at rest), micro push in the hold and an optional FOV punch */
export function evaluateRicksCamera(frame: number, params: RicksMoveParams): RicksCameraState {
  const localFrame = Math.max(0, frame - params.startFrame);
  const ease = params.easing ?? CAMERA_EASINGS.flyThrough;
  const tMove = interpolate(localFrame, [0, Math.max(1, params.transitionFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  const tHold = interpolate(localFrame, [params.transitionFrames, params.transitionFrames + Math.max(1, params.holdFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const lerpVec = (a: Vec3, b: Vec3, t: number) =>
    new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

  const center = new THREE.Vector3(...params.targetCenter);
  const position = lerpVec(params.from.positionOffset, params.to.positionOffset, tMove).add(center);
  const lookAt = lerpVec(params.from.lookAtOffset, params.to.lookAtOffset, tMove).add(center);

  // micro push-in during the hold, so no frame is dead
  const forward = lookAt.clone().sub(position).normalize();
  position.addScaledVector(forward, -params.to.microPushZ * tHold);

  // bank roll during the move, 0 at rest (sin(πt))
  const limit = params.maxRollDeg ?? STORY_PACING_MODES.channelBalanced.maxRollDeg;
  const s = Math.sin(tMove * Math.PI);
  const rollDeg = Math.sign(params.to.bankRollDeg) * Math.min(Math.abs(params.to.bankRollDeg), limit) * s;
  const rollRad = tMove <= 0 || tMove >= 1 ? 0 : THREE.MathUtils.degToRad(rollDeg);

  const fovPunch = (params.fovPunchDeg ?? 0) * (tMove <= 0 || tMove >= 1 ? 0 : s);
  const fov = params.from.fov + (params.to.fov - params.from.fov) * tMove + fovPunch;
  return { position, lookAt, fov, rollRad };
}

export interface CorridorParams {
  startFrame: number;
  durationFrames: number;
  startZ: number;
  endZ: number;
  heightY?: number;
  /** side sway, metres (running / flying feel) */
  swayAmpX?: number;
  swayRollDeg?: number;
}

/** continuous Z-axis run through a corridor or vessel (Painkillers, Pachinko). Positions are absolute (x around 0). */
export function evaluateCorridorRun(frame: number, params: CorridorParams): RicksCameraState {
  const local = Math.max(0, frame - params.startFrame);
  const t = interpolate(local, [0, Math.max(1, params.durationFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: CAMERA_EASINGS.corridorLinear,
  });
  const y = params.heightY ?? CAMERA_PRESETS.corridorRunZ.positionOffset[1];
  const swayX = Math.sin(t * Math.PI * 4) * (params.swayAmpX ?? 0.08);
  const z = params.startZ + (params.endZ - params.startZ) * t;
  // v2 as written: cos() sway, so the roll is ±swayRollDeg (default 2.5°) at both ends, not 0
  const rollRad = THREE.MathUtils.degToRad(Math.cos(t * Math.PI * 4) * (params.swayRollDeg ?? 2.5));
  return {
    position: new THREE.Vector3(swayX, y, z),
    lookAt: new THREE.Vector3(swayX * 0.4, y - 0.05, z - 6.0),
    fov: CAMERA_PRESETS.corridorRunZ.fov,
    rollRad,
  };
}

/** drive the engine camera (core.camera): position, lookAt, then roll about the view axis, then FOV */
export function applyRicksCamera(cam: THREE.PerspectiveCamera, s: RicksCameraState): void {
  cam.position.copy(s.position);
  cam.up.set(0, 1, 0);
  cam.lookAt(s.lookAt);
  if (s.rollRad !== 0) cam.rotateZ(s.rollRad);
  if (cam.fov !== s.fov) {
    cam.fov = s.fov;
    cam.updateProjectionMatrix();
  }
  cam.updateMatrixWorld();
}
