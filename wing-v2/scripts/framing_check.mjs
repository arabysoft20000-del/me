#!/usr/bin/env node
// Framing guard for any film (proposal 0002). Run from wing-v2/:  node scripts/framing_check.mjs --film <slug>
// The film's film.ts must export DURATION and SHOT_STARTS() -> [id, a, b, move?][] (older films that only export
// SHOT_LIST, an array or function of {id, a, b, move?}, are read the same way; the film is never changed).
// Thresholds: src/pacing/ricks33_stats.json (Bible v3.2, Ricks Clips 33 shorts).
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
const raw: any[] = FM['SHOT_STARTS'] ? listOf(FM['SHOT_STARTS']) : listOf(FM['SHOT_LIST']).map((s: any) => [s.id, s.a, s.b, s.move]);
const rows: ShotRow[] = raw.map((r) => {
  const [id, a, b, mv] = r as [string, number, number, any];
  const label = String(id).replace(/^\\d+\\s+/, '').split(':')[0];
  return { id, a, b, move: mv ?? inferMoveFromLabel(label) };
});
const res = checkShots(rows, DURATION);
const s = res.stats;
const p = (x: number) => (x * 100).toFixed(1) + '%';
console.log('framing guard (Bible v3.2, Ricks33): ${film}, D=' + DURATION + ', N=' + s.N + ' (allowed ' + s.lo + '..' + s.hi + ', target ' + s.target + '), ' + s.cutsPerMin.toFixed(1) + ' cuts/min');
console.log('mean ' + s.mean.toFixed(2) + ' s, median ' + s.median.toFixed(2) + ' s, under 2 s ' + s.under2 + ' = ' + p(s.shareUnder2) + ' (need ' + s.need2 + '), >3 s ' + p(s.shareOver3) + ', >4 s ' + p(s.shareOver4) + ', longest ' + s.longest.toFixed(2) + ' s, shortest ' + s.shortest.toFixed(2) + ' s');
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
