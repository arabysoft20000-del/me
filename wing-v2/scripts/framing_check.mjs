#!/usr/bin/env node
// Framing guard for any film (proposal 0002). Run from wing-v2/:  node scripts/framing_check.mjs --film <slug>
// The film's film.ts must export DURATION and SHOT_STARTS() -> [id, a, b, move?][] (older films that only export
// SHOT_LIST, an array or function of {id, a, b, move?}, are read the same way; the film is never changed).
// Thresholds: src/pacing/ricks33_stats.json (shot lengths) + src/pacing/ricks10_stats.json (motion, events, transitions,
// holds), Bible v4.0. Optional v4.0 fields (motion, microPush, transition, transitionFrames, size, camEvents) are read from
// SHOT_LIST objects or a 5th SHOT_STARTS element ({...}); when missing, those checks print 'data missing' warnings.
// Exit 1 on any failure, so a render workflow stops before rendering.
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const i = process.argv.indexOf('--film');
const film = i > 0 ? process.argv[i + 1] : '';
if (!/^[a-z0-9][a-z0-9-]*$/.test(film || '')) { console.error('usage: node scripts/framing_check.mjs --film <slug>'); process.exit(2); }

mkdirSync('out/framing', { recursive: true });
const entry = `out/framing/${film}.entry.ts`;
writeFileSync(entry, `
import * as F from '../../src/films/${film}/film';
import { checkShots, inferMoveFromLabel, ShotRow } from '../../src/pacing/framing_guard';
const FM: any = F;
const DURATION: number = FM['DURATION'];
const listOf = (x: any): any[] => (typeof x === 'function' ? x() : x);
const raw: any[] = FM['SHOT_STARTS'] ? listOf(FM['SHOT_STARTS']) : listOf(FM['SHOT_LIST']).map((s: any) => [s.id, s.a, s.b, s.move, s]);
const EXTRA = ['motion', 'microPush', 'transition', 'transitionFrames', 'size', 'camEvents', 'beat', 'angle'];
const rows: ShotRow[] = raw.map((r) => {
  const [id, a, b, mv, x] = r as [string, number, number, any, any];
  const label = String(id).replace(/^\\d+\\s+/, '').split(':')[0];
  const row: any = { id, a, b, move: mv ?? inferMoveFromLabel(label) };
  if (x && typeof x === 'object') for (const k of EXTRA) if (x[k] !== undefined) row[k] = x[k];
  return row as ShotRow;
});
const res = checkShots(rows, DURATION);
const s = res.stats;
const p = (x: number) => (x * 100).toFixed(1) + '%';
console.log('framing guard (Bible v4.0, Ricks33 lengths + Ricks10 camera): ${film}, D=' + DURATION + ', N=' + s.N + ' (allowed ' + s.lo + '..' + s.hi + ', target ' + s.target + '), ' + s.cutsPerMin.toFixed(1) + ' cuts/min');
console.log('mean ' + s.mean.toFixed(2) + ' s, median ' + s.median.toFixed(2) + ' s, under 2 s ' + s.under2 + ' = ' + p(s.shareUnder2) + ' (need ' + s.need2 + '), >3 s ' + p(s.shareOver3) + ', >4 s ' + p(s.shareOver4) + ', longest ' + s.longest.toFixed(2) + ' s, shortest ' + s.shortest.toFixed(2) + ' s');
console.log('camera events ' + s.events + (s.eventsComplete ? '' : ' (shot starts + declared only)') + ', every ' + s.eventInterval.toFixed(2) + ' s; motion ' + p(s.motionShare) + (s.motionComplete ? '' : ' (estimate)') + '; transitions declared ' + s.transitionsDeclared + ' (cuts ' + s.hardCuts + ', dissolves ' + s.dissolves + ', flys ' + s.flys + ')');
for (const f of res.failures) console.log('FAIL - ' + f);
for (const w of res.warnings) console.log('WARN - ' + w);
console.log(res.ok ? 'RESULT: pass' : 'RESULT: ' + res.failures.length + ' failure(s)');
process.exit(res.ok ? 0 : 1);
`);
const out = `out/framing/${film}.js`;
let r = spawnSync('npx', ['esbuild', entry, '--bundle', '--platform=node', `--outfile=${out}`, '--log-level=warning'], { stdio: 'inherit' });
if (r.status !== 0) process.exit(2);
r = spawnSync('node', [out], { stdio: 'inherit' });
process.exit(r.status ?? 1);
