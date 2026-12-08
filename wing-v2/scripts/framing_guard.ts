// Framing guard CLI (proposal 0002). Read-only: it reads the Lawyer shot list and prints the report.
// Run:  npx esbuild scripts/framing_guard.ts --bundle --platform=node --outfile=/tmp/fg.js --log-level=warning && node /tmp/fg.js
// Exit code 0 = no failures (warnings allowed), 1 = failures.
import { DURATION, SHOT_STARTS } from '../src/films/lawyer/film';
import { checkShots, inferMoveFromLabel, ShotRow } from '../src/pacing/framing_guard';

// the move is inferred from the label only (the text before the first colon, without the shot number)
const rows: ShotRow[] = SHOT_STARTS().map(([id, a, b]) => {
  const label = id.replace(/^\d+\s+/, '').split(':')[0];
  return { id, a, b, move: inferMoveFromLabel(label) };
});

const res = checkShots(rows, DURATION);
const s = res.stats;
console.log(`framing guard: Lawyer v1, D=${DURATION}, N=${s.N}`);
console.log(`SH-01 info range (Ricks33, retired v4.1) ${s.lo}..${s.hi}; SH-08 event interval ${s.eventInterval.toFixed(2)} s; SH-02 under 2 s ${s.under2} (need ${s.need2})`);
console.log(`mean ${s.mean.toFixed(2)} s, median ${s.median.toFixed(2)} s, >2 s ${(s.shareOver2 * 100).toFixed(1)}%, >3 s ${(s.shareOver3 * 100).toFixed(1)}%, >6 s ${(s.shareOver6 * 100).toFixed(1)}%, longest ${s.longest.toFixed(2)} s`);
console.log(`moves: ${JSON.stringify(s.moveCounts)}`);
for (const f of res.failures) console.log('FAIL - ' + f);
for (const w of res.warnings) console.log('WARN - ' + w);
console.log(res.ok ? 'RESULT: pass (warnings allowed)' : `RESULT: ${res.failures.length} failure(s)`);
process.exit(res.ok ? 0 : 1);
