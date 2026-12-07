/**
 * Framing / pacing guard (proposal 0002). Pure: it takes a shot list and the voice duration D and returns
 * failures and warnings. It does not render, and it does not read films or the engine.
 *
 * Failures: SH-01 (shot count), SH-02 (short shots), SH-03 (length and mechanism), camera-move rules for shots
 * over 3 s, beat coverage for beats over 4 s, and shot-list structure (contiguous, covers D).
 * Warnings only: runs of 3+ moving shots, and camera mix (static share, wide share, same move in a row, shots
 * with no declared move).
 */
import { isMoveName } from './angle_presets';

export interface ShotRow {
  id: string;
  a: number; // start, s
  b: number; // end, s
  /** a move name from angle_presets (MOVE_NAMES), 'static' for a locked shot, or undefined = not declared */
  move?: string;
  /** coverage angle key; defaults to the move name */
  angle?: string;
  /** beat id. Consecutive rows with the same beat id form one beat. Undefined = the shot is its own beat */
  beat?: string;
  /** a named one-move mechanism (SH-03). Allows one shot up to 10 s; at most 2 per short */
  mechanism?: string;
}

export const LIMITS = {
  maxShot: 6,
  mechMax: 10,
  mechCount: 2,
  over3Share: 0.2,
  beatAngles: 4,
  beatHard: 7,
  staticLo: 0.1,
  staticHi: 0.5,
  wideMax: 0.4,
  sameAdjMax: 0.25,
  movingRun: 3,
} as const;

export interface GuardStats {
  N: number;
  lo: number;
  hi: number;
  under2: number;
  need2: number;
  mean: number;
  median: number;
  shareOver2: number;
  shareOver3: number;
  shareOver4: number;
  shareOver6: number;
  longest: number;
  mechanisms: number;
  undeclared: number;
  staticShare: number;
  movingRunMax: number;
  sameAdjShare: number;
  moveCounts: Record<string, number>;
}

export interface GuardResult {
  ok: boolean;
  failures: string[];
  warnings: string[];
  stats: GuardStats;
}

/** a shot has a real camera move (not undeclared, not static) */
export function isMoving(r: ShotRow): boolean {
  return r.move !== undefined && r.move !== 'static';
}

/**
 * Derive a move from a shot label (the text before the first colon in the Lawyer shot list).
 * Heuristic and only for labels that already name a shot type. Undefined = not inferable.
 */
export function inferMoveFromLabel(label: string): string | undefined {
  const rules: [RegExp, string][] = [
    [/\bhold\b/i, 'static'],
    [/crane over/i, 'crane_up'],
    [/POV macro/i, 'macro_insert'],
    [/dissolve macro/i, 'macro_insert'],
    [/push-in/i, 'dolly_push_in'],
    [/\bECU\b/, 'ecu_face'],
    [/\bOTS\b/, 'ots'],
    [/\bwide\b/i, 'wide_establish'],
    [/\btrack\b/i, 'ground_track'],
    [/low tilt/i, 'low_tilt_up'],
    [/crane down/i, 'crane_down'],
    [/crane up/i, 'crane_up'],
    [/\bmacro\b/i, 'macro_insert'],
  ];
  for (const [re, move] of rules) if (re.test(label)) return move;
  return undefined;
}

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function checkShots(rows: ShotRow[], D: number): GuardResult {
  const failures: string[] = [];
  const warnings: string[] = [];
  const N = rows.length;
  const durs = rows.map((r) => r.b - r.a);

  // ---- structure
  if (N === 0) failures.push('shot list is empty');
  rows.forEach((r, i) => {
    if (!(r.b > r.a)) failures.push(`${r.id}: non-positive duration`);
    if (r.move !== undefined && r.move !== 'static' && !isMoveName(r.move))
      failures.push(`${r.id}: unknown move "${r.move}"`);
    if (i > 0 && Math.abs(rows[i - 1].b - r.a) > 1e-3)
      failures.push(`${r.id}: starts at ${r.a.toFixed(3)} but previous ends at ${rows[i - 1].b.toFixed(3)} (gap or overlap)`);
  });
  if (N > 0 && Math.abs(rows[N - 1].b - D) > 0.05)
    failures.push(`shot list ends at ${rows[N - 1].b.toFixed(2)} s, expected D=${D}`);

  // ---- SH-01 count
  const lo = Math.round((D * 33) / 60);
  const hi = Math.round((D * 38) / 60);
  if (N < lo || N > hi) failures.push(`SH-01: N=${N} outside ${lo}..${hi} for D=${D}`);

  // ---- SH-02 short shots: ceil(0.6 N) = ceil(3N/5)
  const need2 = Math.floor((3 * N + 4) / 5);
  const under2 = durs.filter((d) => d < 2).length;
  if (under2 < need2) failures.push(`SH-02: ${under2} shots under 2 s, need at least ${need2} of ${N}`);

  // ---- SH-03 length, moves, mechanisms
  rows.forEach((r, i) => {
    const d = durs[i];
    if (d > LIMITS.maxShot) {
      if (!r.mechanism) failures.push(`SH-03: ${r.id} is ${d.toFixed(2)} s; over ${LIMITS.maxShot} s needs a named mechanism`);
      if (d > LIMITS.mechMax) failures.push(`SH-03: ${r.id} is ${d.toFixed(2)} s; mechanism shots max ${LIMITS.mechMax} s`);
      if (!isMoving(r)) failures.push(`SH-03: ${r.id} is over ${LIMITS.maxShot} s and needs one camera move`);
    }
    if (d > 3 && !isMoving(r)) failures.push(`${r.id}: ${d.toFixed(2)} s is over 3 s and has no camera move`);
  });
  const mechs = rows.filter((r) => r.mechanism !== undefined).length;
  if (mechs > LIMITS.mechCount) failures.push(`SH-03: ${mechs} mechanism shots, max ${LIMITS.mechCount}`);

  // ---- beats (proposal 0002): a beat is a run of rows with the same beat id, or one row with no beat id.
  // A single-shot beat is judged by SH-03 for its length (a named mechanism may run to 10 s); over 4 s it must be
  // one moving shot. A multi-shot beat over 4 s needs 2+ camera angles, and over 7 s it fails.
  const beats: ShotRow[][] = [];
  rows.forEach((r) => {
    const last = beats[beats.length - 1];
    if (r.beat !== undefined && last && last[0].beat === r.beat) last.push(r);
    else beats.push([r]);
  });
  for (const g of beats) {
    const span = g[g.length - 1].b - g[0].a;
    const label = g[0].beat ?? g[0].id;
    if (g.length === 1) {
      if (span > LIMITS.beatAngles && !isMoving(g[0]))
        failures.push(`beat ${label}: ${span.toFixed(2)} s single shot must be one moving shot`);
    } else {
      if (span > LIMITS.beatHard) failures.push(`beat ${label}: ${span.toFixed(2)} s is over ${LIMITS.beatHard} s`);
      if (span > LIMITS.beatAngles) {
        const angles = new Set(g.map((r) => r.angle ?? r.move ?? 'undeclared'));
        if (angles.size < 2) failures.push(`beat ${label}: ${span.toFixed(2)} s needs at least 2 camera angles, has ${angles.size}`);
      }
    }
  }

  // ---- warnings
  let run = 0, runMax = 0, runStarts = 0;
  rows.forEach((r) => {
    if (isMoving(r)) {
      run++;
      if (run === LIMITS.movingRun) runStarts++;
      runMax = Math.max(runMax, run);
    } else run = 0;
  });
  if (runStarts > 0) warnings.push(`${runStarts} run(s) of ${LIMITS.movingRun}+ consecutive moving shots (longest ${runMax})`);

  const moveCounts: Record<string, number> = {};
  for (const r of rows) {
    const k = r.move ?? 'undeclared';
    moveCounts[k] = (moveCounts[k] ?? 0) + 1;
  }
  const undeclared = moveCounts['undeclared'] ?? 0;
  const staticShare = N ? (moveCounts['static'] ?? 0) / N : 0;
  const wideShare = N ? (moveCounts['wide_establish'] ?? 0) / N : 0;
  let sameAdj = 0;
  for (let i = 1; i < N; i++) if (rows[i].move !== undefined && rows[i].move === rows[i - 1].move) sameAdj++;
  const sameAdjShare = N > 1 ? sameAdj / (N - 1) : 0;
  const over3Share = N ? durs.filter((d) => d > 3).length / N : 0;

  if (undeclared > 0) warnings.push(`${undeclared} shot(s) have no declared camera move`);
  if (over3Share > LIMITS.over3Share) warnings.push(`${(over3Share * 100).toFixed(1)}% of shots are over 3 s (target about ${LIMITS.over3Share * 100}%)`);
  if (N && (staticShare < LIMITS.staticLo || staticShare > LIMITS.staticHi))
    warnings.push(`static share ${(staticShare * 100).toFixed(1)}% outside ${LIMITS.staticLo * 100}–${LIMITS.staticHi * 100}% (reference about 27%)`);
  if (wideShare > LIMITS.wideMax) warnings.push(`wide_establish share ${(wideShare * 100).toFixed(1)}% is over ${LIMITS.wideMax * 100}%`);
  if (sameAdjShare > LIMITS.sameAdjMax) warnings.push(`same move in ${(sameAdjShare * 100).toFixed(1)}% of adjacent pairs (reference about 15%)`);

  const stats: GuardStats = {
    N,
    lo,
    hi,
    under2,
    need2,
    mean: N ? durs.reduce((x, y) => x + y, 0) / N : 0,
    median: median(durs),
    shareOver2: N ? durs.filter((d) => d > 2).length / N : 0,
    shareOver3: over3Share,
    shareOver4: N ? durs.filter((d) => d > 4).length / N : 0,
    shareOver6: N ? durs.filter((d) => d > 6).length / N : 0,
    longest: durs.length ? Math.max(...durs) : 0,
    mechanisms: mechs,
    undeclared,
    staticShare,
    movingRunMax: runMax,
    sameAdjShare,
    moveCounts,
  };
  return { ok: failures.length === 0, failures, warnings, stats };
}
