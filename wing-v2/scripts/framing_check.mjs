#!/usr/bin/env node
// Framing guard for any film (proposal 0002). Run from wing-v2/:  node scripts/framing_check.mjs --film <slug>
// The film's film.ts must export DURATION and SHOT_STARTS() -> [id, a, b, move?][].
// Exit 1 on any failure, so a render workflow stops before rendering.
import { writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const i = process.argv.indexOf('--film');
const film = i > 0 ? process.argv[i + 1] : '';
if (!/^[a-z0-9][a-z0-9-]*$/.test(film || '')) { console.error('usage: node scripts/framing_check.mjs --film <slug>'); process.exit(2); }

mkdirSync('out/framing', { recursive: true });
const entry = `out/framing/${film}.entry.ts`;
writeFileSync(entry, `
import { DURATION, SHOT_STARTS } from '../../src/films/${film}/film';
import { checkShots, inferMoveFromLabel, ShotRow } from '../../src/pacing/framing_guard';
const rows: ShotRow[] = (SHOT_STARTS() as any[]).map((r) => {
  const [id, a, b, mv] = r as [string, number, number, any];
  const label = String(id).replace(/^\\d+\\s+/, '').split(':')[0];
  return { id, a, b, move: mv ?? inferMoveFromLabel(label) };
});
const res = checkShots(rows, DURATION);
const s = res.stats;
console.log('framing guard: ${film}, D=' + DURATION + ', N=' + s.N + ' (allowed ' + s.lo + '..' + s.hi + ')');
console.log('under 2 s ' + s.under2 + ' (need ' + s.need2 + '), mean ' + s.mean.toFixed(2) + ' s, longest ' + s.longest.toFixed(2) + ' s');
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
