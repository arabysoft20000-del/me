// Unit tests for src/camera/ricksCameraConfig.ts. Run like the other tests:
// npx esbuild scripts/test_ricks_camera.ts --bundle --platform=node --outfile=/tmp/trc.js --log-level=warning && node /tmp/trc.js
import * as THREE from 'three';
import {
  applyRicksCamera,
  CAMERA_EASINGS,
  CAMERA_PRESETS,
  evaluateCorridorRun,
  evaluateRicksCamera,
  microPushFraction,
  PORTAL_FOV_PUNCH_DEG,
  RicksMoveParams,
  STORY_PACING_MODES,
  TRANSITION_FRAMES,
} from '../src/camera/ricksCameraConfig';
import RICKS10 from '../src/pacing/ricks10_stats.json';

let fails = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) console.log('ok - ' + name);
  else { fails++; console.log('FAIL - ' + name + ': ' + detail); }
}
const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) <= e;

const P = CAMERA_PRESETS;
const base: RicksMoveParams = {
  from: P.eyeLevelMedium,
  to: P.lowAngleHero,
  targetCenter: [1, 0, -2],
  startFrame: 100,
  transitionFrames: TRANSITION_FRAMES.avgFlyThrough,
  holdFrames: 30,
};

// v2 numbers kept
check('9 presets', Object.keys(P).length === 9);
check('transition frames as v2', TRANSITION_FRAMES.hardCut === 1 && TRANSITION_FRAMES.fastDissolve === 7 && TRANSITION_FRAMES.avgFlyThrough === 39 && TRANSITION_FRAMES.droneReveal === 65);
check('channelBalanced = 48 f (1.6 s) events, roll cap 12.3° (10-video median)', STORY_PACING_MODES.channelBalanced.eventIntervalFrames === 48 && STORY_PACING_MODES.channelBalanced.maxRollDeg === RICKS10.channel.roll_deg.median);
check('fast dissolve inside the measured 6–9 frames', TRANSITION_FRAMES.fastDissolve >= RICKS10.rules.dissolve_frames.lo && TRANSITION_FRAMES.fastDissolve <= RICKS10.rules.dissolve_frames.hi);

// bezier easings: endpoints and monotone
for (const [k, e] of Object.entries(CAMERA_EASINGS)) {
  check(`easing ${k}: e(0)=0, e(1)=1`, near(e(0), 0, 1e-6) && near(e(1), 1, 1e-6), `${e(0)} ${e(1)}`);
  let mono = true;
  for (let i = 1; i <= 100; i++) if (e(i / 100) < e((i - 1) / 100) - 1e-9) mono = false;
  check(`easing ${k}: monotone on [0,1]`, mono);
}
check('flyThrough is front-loaded (fast start, soft landing)', CAMERA_EASINGS.flyThrough(0.25) > 0.6);

// determinism
{
  const a = evaluateRicksCamera(137, base);
  const b = evaluateRicksCamera(137, { ...base });
  check('deterministic: same frame, same state', a.position.equals(b.position) && a.lookAt.equals(b.lookAt) && a.fov === b.fov && a.rollRad === b.rollRad);
}

// endpoints: from at the start, to at the end of the move
{
  const s0 = evaluateRicksCamera(base.startFrame, base);
  const c = new THREE.Vector3(...base.targetCenter);
  check('t=0: at the from preset', s0.position.distanceTo(new THREE.Vector3(...P.eyeLevelMedium.positionOffset).add(c)) < 1e-9 && s0.fov === P.eyeLevelMedium.fov);
  check('before startFrame clamps to t=0', evaluateRicksCamera(0, base).position.equals(s0.position));
  const s1 = evaluateRicksCamera(base.startFrame + base.transitionFrames, base);
  check('t=1: at the to preset (hold not started)', s1.position.distanceTo(new THREE.Vector3(...P.lowAngleHero.positionOffset).add(c)) < 1e-9 && near(s1.fov, P.lowAngleHero.fov));
}

// roll: 0 at rest, non-zero mid-move, capped
{
  const r0 = evaluateRicksCamera(base.startFrame, base).rollRad;
  const r1 = evaluateRicksCamera(base.startFrame + base.transitionFrames, base).rollRad;
  const rEnd = evaluateRicksCamera(base.startFrame + base.transitionFrames + base.holdFrames + 50, base).rollRad;
  check('roll is 0 at t=0 and t=1 and in the hold', r0 === 0 && r1 === 0 && rEnd === 0, `${r0} ${r1} ${rEnd}`);
  let maxDeg = 0;
  for (let f = base.startFrame; f <= base.startFrame + base.transitionFrames; f++)
    maxDeg = Math.max(maxDeg, Math.abs(THREE.MathUtils.radToDeg(evaluateRicksCamera(f, base).rollRad)));
  check('roll mid-move non-zero, ≤ |bankRollDeg| (10°)', maxDeg > 5 && maxDeg <= 10 + 1e-9, String(maxDeg));
  const capped = { ...base, to: P.portalFlyThrough };
  let m2 = 0;
  for (let f = base.startFrame; f <= base.startFrame + base.transitionFrames; f++)
    m2 = Math.max(m2, Math.abs(THREE.MathUtils.radToDeg(evaluateRicksCamera(f, capped).rollRad)));
  check('roll capped by maxRollDeg (14° preset → 12.3° channel cap)', m2 <= 12.3 + 1e-9 && m2 > 11, String(m2));
}

// micro push during the hold
{
  const endMove = evaluateRicksCamera(base.startFrame + base.transitionFrames, base);
  const midHold = evaluateRicksCamera(base.startFrame + base.transitionFrames + 15, base);
  const endHold = evaluateRicksCamera(base.startFrame + base.transitionFrames + base.holdFrames, base);
  const d1 = midHold.position.distanceTo(endMove.position);
  const d2 = endHold.position.distanceTo(endMove.position);
  check('micro push non-zero during the hold', d1 > 1e-4, String(d1));
  check('micro push reaches |microPushZ| at the end of the hold', near(d2, Math.abs(P.lowAngleHero.microPushZ), 1e-9), String(d2));
  check('micro push moves towards the subject', endHold.position.distanceTo(endHold.lookAt) < endMove.position.distanceTo(endMove.lookAt));
  check('lookAt fixed during the hold', endHold.lookAt.equals(endMove.lookAt));
}
for (const [k, p] of Object.entries(P)) {
  if (k === 'portalFlyThrough') continue; // a fly-through, not a hold: 20%
  const f = microPushFraction(p);
  check(`preset ${k}: micro push ${(f * 100).toFixed(1)}% inside the measured 3–9%`, f >= RICKS10.rules.micro_push.lo && f <= RICKS10.rules.micro_push.hi);
}

// FOV punch: explicit option, not object identity
{
  const portal: RicksMoveParams = { ...base, to: { ...P.portalFlyThrough } }; // a copy: v2's === check would miss it
  const mid = base.startFrame + 6;
  const noPunch = evaluateRicksCamera(mid, portal).fov;
  const punch = evaluateRicksCamera(mid, { ...portal, fovPunchDeg: PORTAL_FOV_PUNCH_DEG }).fov;
  check('fov punch only with fovPunchDeg', punch > noPunch + 1, `${noPunch} ${punch}`);
  check('fov punch is 0 at both ends', evaluateRicksCamera(base.startFrame, { ...portal, fovPunchDeg: 8 }).fov === P.eyeLevelMedium.fov && near(evaluateRicksCamera(base.startFrame + base.transitionFrames, { ...portal, fovPunchDeg: 8 }).fov, P.portalFlyThrough.fov));
}

// corridor run
{
  const cp = { startFrame: 0, durationFrames: TRANSITION_FRAMES.corridorFly, startZ: 0, endZ: -20 };
  const a = evaluateCorridorRun(10, cp), b = evaluateCorridorRun(10, cp);
  check('corridor deterministic', a.position.equals(b.position) && a.rollRad === b.rollRad);
  check('corridor runs startZ → endZ', near(evaluateCorridorRun(0, cp).position.z, 0) && near(evaluateCorridorRun(57, cp).position.z, -20, 1e-6));
  check('corridor looks 6 m ahead down -Z', near(a.lookAt.z, a.position.z - 6));
}

// applyRicksCamera: roll applied after lookAt
{
  const cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.05, 600);
  const s = evaluateRicksCamera(base.startFrame + 10, base);
  applyRicksCamera(cam, s);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  const want = s.lookAt.clone().sub(s.position).normalize();
  check('apply: camera still looks at the target after roll', fwd.distanceTo(want) < 1e-6, String(fwd.distanceTo(want)));
  const ref = new THREE.PerspectiveCamera(40, 9 / 16, 0.05, 600);
  ref.position.copy(s.position);
  ref.lookAt(s.lookAt);
  const upA = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
  const upB = new THREE.Vector3(0, 1, 0).applyQuaternion(ref.quaternion);
  check('apply: horizon banked by rollRad', near(upA.angleTo(upB), Math.abs(s.rollRad), 1e-6), `${upA.angleTo(upB)} vs ${s.rollRad}`);
  check('apply: fov set', near(cam.fov, s.fov));
}

console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
process.exit(fails === 0 ? 0 : 1);
