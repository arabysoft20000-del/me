/**
 * Framing / pacing guard (proposal 0002, Bible v4.0 / proposal 0003). Pure: it takes a shot list and the voice
 * duration D and returns failures and warnings. It does not render, and it does not read films or the engine.
 *
 * Two data blocks:
 * - ./ricks33_stats.json (Ricks Clips 33 shorts, 981 shots, 1 fps storyboards): shot-length bands only
 *   (cuts/min, mean, median, shares under 2 / over 3 / over 4 s, shortest) and the camera-mix warnings. p10..p90 per
 *   Short = hard band, p50 = target.
 * - ./ricks10_stats.json (10 Ricks Shorts, frame-level optical flow + cut detection, Araby 2026-12-08 03:18 EET):
 *   camera motion, camera-event interval, transitions and long single-camera holds. It overrides the 33 for these,
 *   because 1 fps storyboards cannot see 6–9 frame dissolves and merged long shots.
 *
 * Bible v4.1 (2026-12-08): the SH-01 failures from the 33 (cuts/min, mean-shot band 1.66–2.56 s, median max) are
 * retired; SH-08 (Ricks10 camera-event interval 1.18–2.06 s) governs pacing. The 33-based SH-01 numbers remain as one
 * informational warning line. SH-02 and the SH-03 over-3/over-4 shares stay (they only push shorter).
 *
 * Failures: SH-02 (share under 2 s), SH-03 (shares over 3 / 4 s,
 * a moving camera holds at most 6.5 s, over 3 s needs a camera move, a static camera over 0.6 s needs a 3–9% micro
 * push, shortest floor), SH-08 camera-event interval 1.18–2.06 s (a failure when every shot declares camEvents, or when
 * the declared events alone already give an interval under 1.18 s), beats, and structure (contiguous, covers D).
 * Warnings: motion share under 54%, hard cuts over 11, dissolves outside 6–9 frames, the same framing size twice in a
 * row, shortest under p10, camera mix (static / wide / same move) vs the 33, undeclared moves. A check whose field is
 * missing from the shot list (motion, transition, size, camEvents, microPush) reports "data missing" as a WARNING,
 * never a failure. Retired in v4.0: the 5.0 s one-camera cap (0c4f6ba) and the "3+ moving shots in a run" warning
 * (Ricks10 moves in 71% of frames; Slot Machine and Painkillers are near-continuous camera).
 */
import { isMoveName } from './angle_presets';
import RICKS33 from './ricks33_stats.json';
import RICKS10 from './ricks10_stats.json';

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
  /** a named mechanism, kept as a label only; it grants no length allowance */
  mechanism?: string;
  /** share of this shot (0..1) in which the camera really moves (not static, not micro drift). Undefined = not declared */
  motion?: number;
  /** for a static shot: the micro push over the hold as a fraction of the camera-subject distance (0.06 = 6%) */
  microPush?: number;
  /** the transition INTO this shot (ignored on the first shot) */
  transition?: 'cut' | 'dissolve' | 'fly' | 'match';
  /** length of that transition in frames at 30 fps (dissolves: 6–9) */
  transitionFrames?: number;
  /** framing size, e.g. 'wide' | 'medium' | 'mcu' | 'cu' | 'ecu' | 'insert' | 'top' */
  size?: string;
  /** camera events inside the shot besides its start (a new move, a punch-in, a fly). 0 = only the start */
  camEvents?: number;
}

const R = RICKS33.rules;
const R10 = RICKS10.rules;
/** every threshold, traceable to src/pacing/ricks33_stats.json (shot lengths) or src/pacing/ricks10_stats.json (motion,
 *  events, transitions, holds) */
export const LIMITS = {
  cpmLo: R['SH-01_cuts_per_min'].lo,
  cpmHi: R['SH-01_cuts_per_min'].hi,
  cpmTarget: R['SH-01_cuts_per_min'].target,
  meanLo: R.mean_shot.lo,
  meanHi: R.mean_shot.hi,
  meanTarget: R.mean_shot.target,
  medianMax: R.median_shot_max,
  under2Min: R['SH-02_share_under2_min'],
  over3Max: R.share_over3_max,
  over4Max: R.share_over4_max,
  movingOneCameraMax: R10.moving_one_camera_max_s,
  staticNoPushMax: R10.static_no_push_max_s,
  microPushLo: R10.micro_push.lo,
  microPushHi: R10.micro_push.hi,
  eventLo: R10.event_interval_s.lo,
  eventHi: R10.event_interval_s.hi,
  eventTarget: R10.event_interval_s.target,
  motionMin: R10.motion_share_warn_min,
  motionTarget: R10.motion_share_target,
  dissolveLo: R10.dissolve_frames.lo,
  dissolveHi: R10.dissolve_frames.hi,
  dissolveDefault: R10.dissolve_frames.default,
  hardCutsMax: R10.hard_cuts_warn_max,
  moveOver: 3,
  shortestMin: R.shortest_min,
  shortestFloor: R.shortest_hard_floor,
  beatAngles: 4,
  beatHard: 7,
  staticLo: R.warn_static_share.lo,
  staticHi: R.warn_static_share.hi,
  wideMax: R.warn_wide_share_max,
  sameAdjMax: R.warn_same_move_adj_max,
} as const;

const EPS = 1e-6;
const pct = (x: number) => (x * 100).toFixed(1) + '%';

export interface GuardStats {
  N: number;
  lo: number;
  hi: number;
  target: number;
  cutsPerMin: number;
  under2: number;
  shareUnder2: number;
  need2: number;
  mean: number;
  median: number;
  shareOver2: number;
  shareOver3: number;
  shareOver4: number;
  shareOver6: number;
  longest: number;
  shortest: number;
  mechanisms: number;
  undeclared: number;
  staticShare: number;
  movingRunMax: number;
  sameAdjShare: number;
  moveCounts: Record<string, number>;
  /** camera events counted (shot starts + declared camEvents) and D / events */
  events: number;
  eventInterval: number;
  eventsComplete: boolean;
  /** motion share: from declared motion when complete, else an estimate (moving = 1, static = 0) */
  motionShare: number;
  motionComplete: boolean;
  hardCuts: number;
  dissolves: number;
  flys: number;
  transitionsDeclared: number;
  sameSizeAdj: number;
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

  // ---- SH-01 (Ricks 33 cuts/min, mean 1.66–2.56 s, median max): RETIRED as failures in Bible v4.1 (2026-12-08).
  // The 33-short 1 fps storyboard dataset merged dissolves and long shots, so its shot-length bands are unreliable.
  // Pacing is governed by SH-08 (Ricks10 camera-event interval). These numbers are reported as info warnings only.
  const cutsPerMin = D > 0 ? (N * 60) / D : 0;
  const lo = Math.ceil((D * LIMITS.cpmLo) / 60 - EPS);
  const hi = Math.floor((D * LIMITS.cpmHi) / 60 + EPS);
  const target = Math.round((D * LIMITS.cpmTarget) / 60);
  const mean = N ? durs.reduce((x, y) => x + y, 0) / N : 0;
  const med = median(durs);
  const info33: string[] = [];
  if (N && (N < lo || N > hi)) info33.push(`N=${N} (${cutsPerMin.toFixed(1)} cuts/min) outside ${lo}..${hi}`);
  if (N && (mean < LIMITS.meanLo - EPS || mean > LIMITS.meanHi + EPS)) info33.push(`mean shot ${mean.toFixed(2)} s outside ${LIMITS.meanLo.toFixed(2)}–${LIMITS.meanHi.toFixed(2)} s`);
  if (N && med > LIMITS.medianMax + EPS) info33.push(`median shot ${med.toFixed(2)} s over ${LIMITS.medianMax.toFixed(2)} s`);
  if (info33.length)
    warnings.push(`info (Ricks33, retired v4.1, not a failure; SH-08 governs pacing): ${info33.join('; ')}`);

  // ---- SH-02 share under 2 s >= Ricks p10
  const need2 = Math.ceil(LIMITS.under2Min * N - EPS);
  const under2 = durs.filter((d) => d < 2).length;
  const shareUnder2 = N ? under2 / N : 0;
  if (under2 < need2) failures.push(`SH-02: ${under2} shots under 2 s (${pct(shareUnder2)}), need at least ${need2} of ${N} (Ricks p10 ${pct(LIMITS.under2Min)})`);

  // ---- SH-03 long shots: shares, one-camera max, moves; shortest
  const over3Share = N ? durs.filter((d) => d > 3).length / N : 0;
  const over4Share = N ? durs.filter((d) => d > 4).length / N : 0;
  if (over3Share > LIMITS.over3Max + EPS) failures.push(`SH-03: ${pct(over3Share)} of shots over 3 s, max ${pct(LIMITS.over3Max)} (Ricks p90)`);
  if (over4Share > LIMITS.over4Max + EPS) failures.push(`SH-03: ${pct(over4Share)} of shots over 4 s, max ${pct(LIMITS.over4Max)} (Ricks p90)`);
  rows.forEach((r, i) => {
    const d = durs[i];
    // Bible v4.0: a continuously moving camera may hold up to 6.5 s (Spike counter push-in 32.30–38.77 s = 6.47 s)
    if (isMoving(r) && d > LIMITS.movingOneCameraMax + EPS)
      failures.push(`SH-03: ${r.id} is ${d.toFixed(2)} s; a moving camera holds at most ${LIMITS.movingOneCameraMax.toFixed(1)} s (Ricks10: Spike push-in 6.47 s)`);
    if (d > LIMITS.moveOver && !isMoving(r)) failures.push(`SH-03: ${r.id} is ${d.toFixed(2)} s; over ${LIMITS.moveOver.toFixed(1)} s needs a camera move`);
    // a camera with no motion may not sit longer than 0.6 s without a 3–9% micro push
    if (r.move === 'static' && d > LIMITS.staticNoPushMax + EPS) {
      if (r.microPush === undefined)
        warnings.push(`data missing: ${r.id} is a ${d.toFixed(2)} s static shot with no microPush declared (over ${LIMITS.staticNoPushMax.toFixed(1)} s needs a ${pct(LIMITS.microPushLo)}–${pct(LIMITS.microPushHi)} micro push)`);
      else if (r.microPush < LIMITS.microPushLo - EPS || r.microPush > LIMITS.microPushHi + EPS)
        failures.push(`SH-03: ${r.id} is a ${d.toFixed(2)} s static shot; micro push ${pct(r.microPush)} outside ${pct(LIMITS.microPushLo)}–${pct(LIMITS.microPushHi)} (no camera sits still over ${LIMITS.staticNoPushMax.toFixed(1)} s)`);
    }
    if (r.motion !== undefined && (r.motion < 0 || r.motion > 1)) failures.push(`${r.id}: motion ${r.motion} outside 0..1`);
    if (d < LIMITS.shortestFloor - EPS) failures.push(`SH-03: ${r.id} is ${d.toFixed(2)} s; under the ${LIMITS.shortestFloor.toFixed(1)} s floor (Ricks min)`);
  });
  const shortest = durs.length ? Math.min(...durs) : 0;
  if (N && shortest >= LIMITS.shortestFloor - EPS && shortest < LIMITS.shortestMin - EPS)
    warnings.push(`shortest shot ${shortest.toFixed(2)} s is under ${LIMITS.shortestMin.toFixed(1)} s (Ricks p10; hard floor ${LIMITS.shortestFloor.toFixed(1)} s)`);
  const mechs = rows.filter((r) => r.mechanism !== undefined).length;

  // ---- beats (proposal 0002): a beat is a run of rows with the same beat id, or one row with no beat id.
  // A single-shot beat over 4 s must be one moving shot (capped at 6.5 s by SH-03). A multi-shot beat over 4 s needs
  // 2+ camera angles, and over 7 s it fails.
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

  // ---- SH-08 camera-event interval (Ricks10: one event every 1.18–2.06 s, mean 1.59 s). Events = every shot start
  // + each shot's declared camEvents. Missing camEvents only lowers the count, so the interval is then an upper bound.
  const evDeclared = rows.filter((r) => r.camEvents !== undefined).length;
  const eventsComplete = N > 0 && evDeclared === N;
  const events = N + rows.reduce((x, r) => x + Math.max(0, r.camEvents ?? 0), 0);
  const eventInterval = events ? D / events : 0;
  const evBand = `${LIMITS.eventLo.toFixed(2)}–${LIMITS.eventHi.toFixed(2)} s (Ricks10, mean ${LIMITS.eventTarget.toFixed(2)} s)`;
  if (N && eventsComplete) {
    if (eventInterval < LIMITS.eventLo - EPS || eventInterval > LIMITS.eventHi + EPS)
      failures.push(`SH-08: camera event every ${eventInterval.toFixed(2)} s (${events} events) outside ${evBand}`);
  } else if (N) {
    if (eventInterval < LIMITS.eventLo - EPS)
      failures.push(`SH-08: camera event every ${eventInterval.toFixed(2)} s from shot starts${evDeclared ? ' + declared camEvents' : ''} alone, already under ${evBand}`);
    else
      warnings.push(`data missing: camEvents on ${evDeclared} of ${N} shots; camera event interval ≤ ${eventInterval.toFixed(2)} s (${events} events counted; upper bound), need ${evBand}`);
  }

  // ---- motion share (Ricks10: 71.3% of frames move, min 54.4%): warn under 54%
  const motionDeclared = rows.filter((r) => r.motion !== undefined).length;
  const motionComplete = N > 0 && motionDeclared === N;
  const motionTime = rows.reduce((x, r, i) => x + durs[i] * (r.motion ?? (isMoving(r) ? 1 : 0)), 0);
  const totalTime = durs.reduce((x, y) => x + y, 0);
  const motionShare = totalTime > 0 ? motionTime / totalTime : 0;
  if (N && motionComplete) {
    if (motionShare < LIMITS.motionMin - EPS)
      warnings.push(`motion share ${pct(motionShare)} under ${pct(LIMITS.motionMin)} (Ricks10 min 54.4%, mean ${pct(LIMITS.motionTarget)})`);
  } else if (N) {
    warnings.push(`data missing: motion on ${motionDeclared} of ${N} shots; estimate from moves (moving = 100%, static/undeclared = 0%) ${pct(motionShare)}, target ≥ ${pct(LIMITS.motionMin)} (Ricks10 mean ${pct(LIMITS.motionTarget)})`);
  }

  // ---- transitions (Ricks10: dissolve 6–9 frames is the default, ~6 per video; fly-throughs ~10; hard cuts ~4.7, max 11)
  const into = rows.slice(1);
  const transitionsDeclared = into.filter((r) => r.transition !== undefined).length;
  const hardCuts = into.filter((r) => r.transition === 'cut').length;
  const dissolves = into.filter((r) => r.transition === 'dissolve').length;
  const flys = into.filter((r) => r.transition === 'fly').length;
  if (into.length && transitionsDeclared < into.length)
    warnings.push(`data missing: transition on ${transitionsDeclared} of ${into.length} cuts (default is a ${LIMITS.dissolveLo}–${LIMITS.dissolveHi} frame dissolve; hard cuts ≤ ${LIMITS.hardCutsMax})`);
  if (hardCuts > LIMITS.hardCutsMax)
    warnings.push(`${hardCuts} hard cuts, over ${LIMITS.hardCutsMax} (Ricks10 mean 4.7 per Short; default transition is a ${LIMITS.dissolveDefault}-frame dissolve)`);
  for (const r of into)
    if (r.transition === 'dissolve' && r.transitionFrames !== undefined && (r.transitionFrames < LIMITS.dissolveLo || r.transitionFrames > LIMITS.dissolveHi))
      warnings.push(`${r.id}: dissolve of ${r.transitionFrames} frames outside ${LIMITS.dissolveLo}–${LIMITS.dissolveHi} (Ricks10 0.19–0.30 s)`);

  // ---- framing size: never the same size twice in a row (Ricks10 secret 3)
  const sizeDeclared = rows.filter((r) => r.size !== undefined).length;
  const sameSize: string[] = [];
  for (let i = 1; i < N; i++) if (rows[i].size !== undefined && rows[i].size === rows[i - 1].size) sameSize.push(`${rows[i - 1].id}→${rows[i].id} (${rows[i].size})`);
  if (sameSize.length) warnings.push(`same framing size twice in a row: ${sameSize.join(', ')}`);
  if (N && sizeDeclared < N) warnings.push(`data missing: framing size on ${sizeDeclared} of ${N} shots (same-size-in-a-row check incomplete)`);

  // ---- warnings: camera mix vs the 33
  let run = 0, runMax = 0;
  rows.forEach((r) => {
    if (isMoving(r)) {
      run++;
      runMax = Math.max(runMax, run);
    } else run = 0;
  });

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

  if (undeclared > 0) warnings.push(`${undeclared} shot(s) have no declared camera move`);
  if (N && (staticShare < LIMITS.staticLo || staticShare > LIMITS.staticHi))
    warnings.push(`static share ${pct(staticShare)} outside ${pct(LIMITS.staticLo)}–${pct(LIMITS.staticHi)} (Ricks p10..p90, inferred from camera notes)`);
  if (wideShare > LIMITS.wideMax) warnings.push(`wide_establish share ${pct(wideShare)} is over ${pct(LIMITS.wideMax)} (Ricks p90)`);
  if (sameAdjShare > LIMITS.sameAdjMax) warnings.push(`same move in ${pct(sameAdjShare)} of adjacent pairs, over ${pct(LIMITS.sameAdjMax)} (Ricks p90)`);

  const stats: GuardStats = {
    N,
    lo,
    hi,
    target,
    cutsPerMin,
    under2,
    shareUnder2,
    need2,
    mean,
    median: med,
    shareOver2: N ? durs.filter((d) => d > 2).length / N : 0,
    shareOver3: over3Share,
    shareOver4: over4Share,
    shareOver6: N ? durs.filter((d) => d > 6).length / N : 0,
    longest: durs.length ? Math.max(...durs) : 0,
    shortest,
    mechanisms: mechs,
    undeclared,
    staticShare,
    movingRunMax: runMax,
    sameAdjShare,
    moveCounts,
    events,
    eventInterval,
    eventsComplete,
    motionShare,
    motionComplete,
    hardCuts,
    dissolves,
    flys,
    transitionsDeclared,
    sameSizeAdj: sameSize.length,
  };
  return { ok: failures.length === 0, failures, warnings, stats };
}
