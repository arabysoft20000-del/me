#!/usr/bin/env node
// yellow: measure the film's real camera (every frame of every shot's Ricks-library chain) against the Ricks10 pacing
// targets the brief and Bible SH-03/SH-08/SH-10 set. Run from wing-v2/:  node scripts/yellow_pacing.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
mkdirSync('out/framing', { recursive: true });
writeFileSync('out/framing/yellow_pacing.entry.ts', `
import { shots, DURATION } from '../../src/films/yellow/shots';
import { evalPath, MODE } from '../../src/films/yellow/cams';
const L = shots();
const FPS = 30;
let moving = 0, total = 0, events = 0;
const rollPeaks: number[] = [];
let maxMove = 0, holdsBad: string[] = [];
for (const s of L) {
  const n = Math.round((s.b - s.a) * FPS);
  events += s.cam.legs.length;
  const peak = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    const c = evalPath(s.cam, s.a, s.b, s.a + i / FPS);
    total++;
    if (c.moving) { moving++; peak.set(c.leg, Math.max(peak.get(c.leg) ?? 0, Math.abs(c.rollRad) * 180 / Math.PI)); }
  }
  rollPeaks.push(...peak.values());
  s.cam.legs.forEach((l, k) => {
    maxMove = Math.max(maxMove, l.frames / FPS);
    const end = (s.cam.legs[k + 1]?.t ?? (s.b - s.a));
    const hold = end - l.t - l.frames / FPS;
    const p = l.to; const d = Math.hypot(...[0, 1, 2].map((j) => p.positionOffset[j] - p.lookAtOffset[j]));
    const frac = Math.abs(p.microPushZ) / d;
    if (hold > 0.6 && (frac < 0.03 || frac > 0.09)) holdsBad.push(s.id.slice(0, 3) + ' hold ' + hold.toFixed(2) + ' s push ' + (frac * 100).toFixed(1) + '%');
  });
}
const sorted = [...rollPeaks].sort((a, b) => a - b);
const med = sorted[Math.floor(sorted.length / 2)];
const tr = L.slice(1);
const fly = tr.filter((s) => s.transition === 'fly');
const dis = tr.filter((s) => s.transition === 'dissolve');
const lens = L.map((s) => s.b - s.a);
const first3 = L.filter((s) => s.a < 3).length;
const last = L[L.length - 1];
const c0 = evalPath(L[0].cam, L[0].a, L[0].b, 0), c1 = evalPath(L[0].cam, L[0].a, L[0].b, 1 / FPS);
const cEnd = evalPath(last.cam, last.a, last.b, DURATION - 1 / FPS);
const out = {
  mode: 'channelBalanced', D: +DURATION.toFixed(3), shots: L.length, events, eventInterval: +(DURATION / events).toFixed(3),
  motionShare: +(moving / total).toFixed(3),
  dissolves: dis.length, dissolveFrames: dis.map((s) => s.tf),
  flys: fly.length, flySeconds: fly.map((s) => +(s.tf / FPS).toFixed(2)),
  hardCuts: tr.filter((s) => s.transition === 'cut').length, matchCuts: tr.filter((s) => s.transition === 'match').length,
  rollMedianDeg: +med.toFixed(1), rollMaxDeg: +sorted[sorted.length - 1].toFixed(1), movingLegs: rollPeaks.length,
  longestMoveS: +maxMove.toFixed(2), longestShotS: +Math.max(...lens).toFixed(2), shortestShotS: +Math.min(...lens).toFixed(2),
  holdsOutside3to9pct: holdsBad,
  first3s: { shots: first3, cameraMovingAtFrame0: c0.position.distanceTo(c1.position) > 1e-4 },
  endHoldS: +(last.b - last.a).toFixed(2), endMontageShotsS: L.filter((s) => s.a >= DURATION - 10 && s !== last).map((s) => +(s.b - s.a).toFixed(2)),
  loopEndToFrame0m: +cEnd.position.distanceTo(c0.position).toFixed(4),
};
console.log(JSON.stringify(out, null, 1));
`);
let r = spawnSync('npx', ['esbuild', 'out/framing/yellow_pacing.entry.ts', '--bundle', '--platform=node', '--outfile=out/framing/yellow_pacing.js', '--log-level=warning'], { stdio: 'inherit' });
if (r.status !== 0) process.exit(2);
r = spawnSync('node', ['out/framing/yellow_pacing.js'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
