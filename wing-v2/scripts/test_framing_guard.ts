// Unit tests for the framing guard (proposal 0002). Run like test_expressions.ts:
// npx esbuild scripts/test_framing_guard.ts --bundle --platform=node --outfile=/tmp/tfg.js --log-level=warning && node /tmp/tfg.js
import { checkShots, inferMoveFromLabel, LIMITS, ShotRow } from '../src/pacing/framing_guard';
import RICKS33 from '../src/pacing/ricks33_stats.json';
import { ANGLE_PLANS, coverBeat, MOVE_NAMES, MoveName } from '../src/pacing/angle_presets';

let fails = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) console.log('ok - ' + name);
  else { fails++; console.log('FAIL - ' + name + ': ' + detail); }
}
function throws(fn: () => unknown): boolean {
  try { fn(); return false; } catch { return true; }
}
function rows(durs: number[], f: (i: number) => Partial<ShotRow> = () => ({})): ShotRow[] {
  let t = 0;
  return durs.map((d, i) => {
    const r: ShotRow = { id: `s${i}`, a: t, b: t + d, ...f(i) };
    t += d;
    return r;
  });
}
const has = (msgs: string[], re: RegExp) => msgs.some((m) => re.test(m));
const D = 54.37; // Ricks33 band at this D: N 22..32 (23.47–36.20 cuts/min), target 29
const MIX = ['wide_establish', 'dolly_push_in', 'macro_insert', 'ecu_face', 'static'];
const mix = (i: number) => ({ move: MIX[i % MIX.length] });
/** prefix durations, then equal ~1.8 s shots to reach D */
function pad(prefix: number[]): number[] {
  const rest = D - prefix.reduce((x, y) => x + y, 0);
  const k = Math.max(1, Math.round(rest / 1.8));
  return [...prefix, ...Array(k).fill(rest / k)];
}

// the limits are the data block, not hand-typed numbers
check('LIMITS come from ricks33_stats.json', LIMITS.cpmLo === RICKS33.rules['SH-01_cuts_per_min'].lo && LIMITS.under2Min === RICKS33.rules['SH-02_share_under2_min'] && LIMITS.over4Max === RICKS33.rules.share_over4_max);
check('data block is the 33 shorts / 981 shots', RICKS33.n_shorts === 33 && RICKS33.n_shots === 981);
check('bands match the measured p10/p90', Math.abs(LIMITS.cpmLo - 23.47) < 0.01 && Math.abs(LIMITS.cpmHi - 36.2) < 0.01 && Math.abs(LIMITS.meanLo - 1.66) < 0.01 && Math.abs(LIMITS.meanHi - 2.56) < 0.01 && LIMITS.medianMax === 2.17 && Math.abs(LIMITS.under2Min - 0.45) < 0.01 && Math.abs(LIMITS.over3Max - 0.309) < 0.001 && Math.abs(LIMITS.over4Max - 0.169) < 0.001 && LIMITS.shortestMin === 0.4 && LIMITS.shortestFloor === 0.3);
check('one camera max 5.0 s, move over 4.0 s (Araby 2026-12-08 correction)', LIMITS.oneCameraMax === 5 && LIMITS.moveOver === 4);

// a valid 30-shot list (33.1 cuts/min, mean 1.81 s), all declared moves
const valid = () => rows(Array(30).fill(D / 30), mix);
check('valid list passes', checkShots(valid(), D).ok, JSON.stringify(checkShots(valid(), D).failures));
check('range at D=54.37 is 22..32, target 29', (() => { const s = checkShots(valid(), D).stats; return s.lo === 22 && s.hi === 32 && s.target === 29; })());

// SH-01 cuts per minute and mean
{
  const r = checkShots(rows(Array(39).fill(D / 39), mix), D);
  check('SH-01: 39 shots at D=54.37 fails (range 22..32)', has(r.failures, /SH-01: N=39 .* outside 22\.\.32/), r.failures.join(' | '));
  check('SH-01: 39 shots also fails the mean band (1.39 s < 1.66 s)', has(r.failures, /mean shot 1\.39 s outside/), r.failures.join(' | '));
  const few = checkShots(rows(Array(20).fill(D / 20), mix), D);
  check('SH-01: 20 shots fails (too slow)', has(few.failures, /SH-01: N=20/), few.failures.join(' | '));
  const top = checkShots(rows(Array(32).fill(D / 32), mix), D);
  check('SH-01: 32 shots (35.3 cuts/min) passes', top.ok, top.failures.join(' | '));
}
// median <= p90 (2.17 s): 14 x 1.0 s + 16 x 2.52 s -> mean 1.81, median 2.52
{
  const durs = Array.from({ length: 30 }, (_, i) => (i < 14 ? 1.0 : (D - 14) / 16));
  const r = checkShots(rows(durs, mix), D);
  check('median 2.52 s fails (max 2.17 s)', has(r.failures, /median shot 2\.52 s over 2\.17/), r.failures.join(' | '));
  check('that fixture fails only the median', r.failures.length === 1, r.failures.join(' | '));
}
// SH-02: 13 of 30 under 2 s (need ceil(0.4497*30)=14)
{
  const durs = Array.from({ length: 30 }, (_, i) => (i < 13 ? 1.0 : (D - 13) / 17));
  const r = checkShots(rows(durs, mix), D);
  check('SH-02: 13 of 30 under 2 s fails (need 14)', has(r.failures, /SH-02: 13 shots under 2 s .* need at least 14 of 30/), r.failures.join(' | '));
  check('SH-02: no structural errors in that fixture', !has(r.failures, /non-positive|gap or overlap|expected D=/), r.failures.join(' | '));
}
// share over 3 s: 10 of 30 = 33.3% > 30.9%
{
  const durs = Array.from({ length: 30 }, (_, i) => (i < 10 ? 3.2 : (D - 32) / 20));
  const r = checkShots(rows(durs, (i) => (i < 10 ? { move: 'dolly_push_in' } : mix(i))), D);
  check('share over 3 s 33.3% fails (max 30.9%)', has(r.failures, /33\.3% of shots over 3 s/), r.failures.join(' | '));
  check('that fixture fails only the over-3 share', r.failures.length === 1, r.failures.join(' | '));
}
// share over 4 s: 6 of 30 = 20% > 16.9%
{
  const durs = Array.from({ length: 30 }, (_, i) => (i < 6 ? 4.2 : (D - 25.2) / 24));
  const r = checkShots(rows(durs, (i) => (i < 6 ? { move: 'crane_up' } : mix(i))), D);
  check('share over 4 s 20% fails (max 16.9%)', has(r.failures, /20\.0% of shots over 4 s/), r.failures.join(' | '));
  check('that fixture fails only the over-4 share', r.failures.length === 1, r.failures.join(' | '));
}
// one camera <= 5.0 s, no exceptions
{
  const r = checkShots(rows(pad([5.5]), (i) => (i === 0 ? { move: 'crane_up', mechanism: 'ceiling slides' } : mix(i))), D);
  check('5.5 s moving shot with a named mechanism still fails (one camera max 5.0 s)', has(r.failures, /s0 is 5\.50 s; one camera holds at most 5\.0 s/), r.failures.join(' | '));
  const ok = checkShots(rows(pad([5.0]), (i) => (i === 0 ? { move: 'crane_up' } : mix(i))), D);
  check('5.0 s moving shot passes', ok.ok, ok.failures.join(' | '));
  const old = checkShots(rows(pad([8.37]), (i) => (i === 0 ? { move: 'crane_up', mechanism: 'm' } : mix(i))), D);
  check('the old 8.37 s mechanism allowance is gone', has(old.failures, /one camera holds at most 5\.0 s/), old.failures.join(' | '));
}
// over 4 s needs a camera move
{
  const r = checkShots(rows(pad([4.5]), (i) => (i === 0 ? { move: 'static' } : mix(i))), D);
  check('4.5 s static shot fails (over 4.0 s needs a move)', has(r.failures, /s0 is 4\.50 s; over 4\.0 s needs a camera move/), r.failures.join(' | '));
}
// over 3 s needs a move
{
  const r = checkShots(rows(pad([3.5]), (i) => (i === 0 ? {} : mix(i))), D);
  check('3+ s shot with undeclared move fails', has(r.failures, /is over 3 s and has no camera move/), r.failures.join(' | '));
}
// shortest shot
{
  const r = checkShots(rows(pad([0.25]), mix), D);
  check('0.25 s shot fails (floor 0.3 s)', has(r.failures, /s0 is 0\.25 s; under the 0\.3 s floor/), r.failures.join(' | '));
  const w = checkShots(rows(pad([0.35]), mix), D);
  check('0.35 s shot warns, does not fail (p10 0.4 s)', w.ok && has(w.warnings, /shortest shot 0\.35 s is under 0\.4 s/), w.failures.join(' | ') + ' / ' + w.warnings.join(' | '));
}

// beats
{
  const d = pad([2.5, 2.5]);
  const same = checkShots(rows(d, (i) => (i < 2 ? { move: 'ecu_face', beat: 'B1' } : mix(i))), D);
  check('beat 5 s, one angle twice fails', has(same.failures, /beat B1: .* needs at least 2 camera angles, has 1/), same.failures.join(' | '));
  const diff = checkShots(rows(d, (i) => (i < 2 ? { move: i ? 'ots' : 'ecu_face', beat: 'B1' } : mix(i))), D);
  check('beat 5 s, two angles passes', diff.ok, diff.failures.join(' | '));
}
{
  const d = pad([4.5]);
  const still = checkShots(rows(d, (i) => (i === 0 ? { move: 'static', beat: 'B2' } : mix(i))), D);
  check('beat 4.5 s single static shot fails', has(still.failures, /beat B2: .* must be one moving shot/), still.failures.join(' | '));
  const moving = checkShots(rows(d, (i) => (i === 0 ? { move: 'crane_up', beat: 'B2' } : mix(i))), D);
  check('beat 4.5 s single moving shot passes', moving.ok, moving.failures.join(' | '));
}
{
  // a multi-shot beat of 7.5 s (3.5 + 4.0) with two angles: over the 7 s beat cap
  const d = pad([3.5, 4.0]);
  const r = checkShots(rows(d, (i) => (i < 2 ? { move: i ? 'dolly_push_in' : 'ots', beat: 'B3' } : mix(i))), D);
  check('multi-shot beat over 7 s fails', has(r.failures, /beat B3: 7\.50 s is over 7 s/), r.failures.join(' | '));
}

// structure
{
  const bad = valid();
  bad[5] = { ...bad[5], a: bad[5].a + 0.5 };
  const r = checkShots(bad, D);
  check('gap between shots fails', has(r.failures, /gap or overlap/), r.failures.join(' | '));
}
{
  const short = valid().slice(0, 29);
  const r = checkShots(short, D);
  check('list not reaching D fails', has(r.failures, /expected D=/), r.failures.join(' | '));
}

// warnings
{
  const run = rows(Array(30).fill(D / 30), (i) => ({ move: i < 4 ? 'dolly_push_in' : MIX[i % MIX.length] }));
  const r = checkShots(run, D);
  check('3+ moving run warns (not fails)', r.ok && has(r.warnings, /consecutive moving/), r.warnings.join(' | '));
}
{
  const und = checkShots(rows(Array(30).fill(D / 30), () => ({})), D);
  check('undeclared moves warn', und.warnings.some((w) => w.includes('no declared camera move')), und.warnings.join(' | '));
}
{
  const st = checkShots(rows(Array(30).fill(D / 30), (i) => ({ move: i % 2 ? 'static' : 'dolly_push_in' })), D);
  check('static share 50% warns (Ricks p90 39.6%), does not fail', st.ok && has(st.warnings, /static share 50\.0% outside/), st.warnings.join(' | '));
}

// angle presets
{
  const parts = coverBeat(10, 16.5, ANGLE_PLANS.conversation);
  const sum = parts.reduce((x, p) => x + (p.b - p.a), 0);
  check('coverBeat tiles the span', Math.abs(sum - 6.5) < 1e-9 && parts[0].a === 10 && Math.abs(parts[parts.length - 1].b - 16.5) < 1e-9, JSON.stringify(parts));
  check('coverBeat sub-shots 1.5–2 s', parts.every((p) => p.b - p.a >= 1.5 - 1e-9 && p.b - p.a <= 2 + 1e-9), JSON.stringify(parts));
  check('coverBeat yields 2+ distinct moves', new Set(parts.map((p) => p.move)).size >= 2);
  check('coverBeat rejects a one-move plan', throws(() => coverBeat(0, 5, ['ots'] as MoveName[])));
  const r = checkShots(
    rows(pad(parts.map((p) => p.b - p.a)), (i) => (i < parts.length ? { move: parts[i].move, beat: 'C', angle: parts[i].move } : mix(i))),
    D,
  );
  check('coverBeat output passes the beat rule', !has(r.failures, /beat C/), r.failures.join(' | '));
}
check('MOVE_NAMES has 11 moves', MOVE_NAMES.length === 11);

// label inference
check('infer: push-in', inferMoveFromLabel('push-in: phone buzzes') === 'dolly_push_in');
check('infer: POV macro is macro', inferMoveFromLabel('POV macro: message') === 'macro_insert');
check('infer: crane over the street is crane_up', inferMoveFromLabel('crane over the street to the cafe sign') === 'crane_up');
check('infer: end hold is static', inferMoveFromLabel('end hold: the message dims') === 'static');
check('infer: medium is undeclared', inferMoveFromLabel('medium: Hala walks out') === undefined);

console.log(fails === 0 ? 'ALL PASS' : `${fails} FAILED`);
process.exit(fails === 0 ? 0 : 1);
