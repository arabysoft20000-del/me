// Unit tests for the framing guard (proposal 0002). Run like test_expressions.ts:
// npx esbuild scripts/test_framing_guard.ts --bundle --platform=node --outfile=/tmp/tfg.js --log-level=warning && node /tmp/tfg.js
import { checkShots, inferMoveFromLabel, LIMITS, ShotRow } from '../src/pacing/framing_guard';
import RICKS33 from '../src/pacing/ricks33_stats.json';
import RICKS10 from '../src/pacing/ricks10_stats.json';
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
const D = 54.37; // Ricks33 info band at this D: N 22..32 (23.47–36.20 cuts/min), target 29 (info only since v4.1)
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
check('v4.0 limits come from ricks10_stats.json', LIMITS.movingOneCameraMax === RICKS10.rules.moving_one_camera_max_s && LIMITS.eventLo === RICKS10.rules.event_interval_s.lo && LIMITS.hardCutsMax === RICKS10.rules.hard_cuts_warn_max);
check('v4.0 numbers: moving hold 6.5 s, static 0.6 s, push 3–9%, events 1.18–2.06 s, motion ≥ 54%, dissolve 6–9 f, cuts ≤ 11', LIMITS.movingOneCameraMax === 6.5 && LIMITS.staticNoPushMax === 0.6 && LIMITS.microPushLo === 0.03 && LIMITS.microPushHi === 0.09 && LIMITS.eventLo === 1.18 && LIMITS.eventHi === 2.06 && LIMITS.motionMin === 0.54 && LIMITS.dissolveLo === 6 && LIMITS.dissolveHi === 9 && LIMITS.hardCutsMax === 11);
check('the 5.0 s one-camera cap is gone from both data blocks', !('one_camera_max' in RICKS33.rules) && !('oneCameraMax' in LIMITS));
check('ricks10 keeps both Spike hard-cut counts', RICKS10.videos[0].hard_cuts === 11 && RICKS10.spike_effect_detail.hard_cuts === '4-5');
check('ricks10 table reproduces the channel means', Math.abs(RICKS10.recomputed_from_table.event_interval_s - 1.59) < 0.01 && Math.abs(RICKS10.recomputed_from_table.motion_pct - 71.3) < 0.1 && RICKS10.recomputed_from_table.hard_cuts === 4.7 && RICKS10.recomputed_from_table.dissolves === 6 && RICKS10.recomputed_from_table.fly_throughs === 10.1);

// a valid 30-shot list (33.1 cuts/min, mean 1.81 s), all declared moves
const valid = () => rows(Array(30).fill(D / 30), mix);
check('valid list passes', checkShots(valid(), D).ok, JSON.stringify(checkShots(valid(), D).failures));
check('range at D=54.37 is 22..32, target 29', (() => { const s = checkShots(valid(), D).stats; return s.lo === 22 && s.hi === 32 && s.target === 29; })());

// v4.1: SH-01 (Ricks33 cuts/min, mean band, median max) is retired as a failure; SH-08 governs pacing
{
  const D55 = 65.45;
  const r = checkShots(rows(Array(55).fill(D55 / 55), mix), D55); // mean 1.19 s, no camEvents -> 55 events, 1.19 s
  check('v4.1: 55 shots @1.19 s over 65.45 s passes (no SH-01 / SH-08 failure)', r.ok && !has(r.failures, /SH-01|SH-08/) && Math.abs(r.stats.mean - 1.19) < 1e-9, r.failures.join(' | '));
  check('v4.1: that list keeps the 33 numbers as one info warning', has(r.warnings, /^info \(Ricks33, retired v4\.1, not a failure; SH-08 governs pacing\): N=55 .* outside .*; mean shot 1\.19 s outside 1\.66–2\.56 s/), r.warnings.join(' | '));
  const full = checkShots(rows(Array(55).fill(D55 / 55), (i) => ({ ...mix(i), camEvents: 0 })), D55);
  check('v4.1: 55 shots @1.19 s with camEvents 0 declared passes SH-08 (1.19 ≥ 1.18)', full.ok && full.stats.eventsComplete && !has(full.failures, /SH-08/), full.failures.join(' | '));
  const r39 = checkShots(rows(Array(39).fill(D / 39), mix), D);
  check('v4.1: 39 shots at D=54.37 no longer fails on SH-01', !has(r39.failures, /SH-01/) && r39.ok && has(r39.warnings, /^info \(Ricks33.*N=39 .* outside 22\.\.32.*mean shot 1\.39 s outside/), r39.failures.join(' | ') + ' / ' + r39.warnings.join(' | '));
  const few = checkShots(rows(Array(20).fill(D / 20), mix), D);
  check('v4.1: 20 shots no longer fails SH-01 (only an info warning)', !has(few.failures, /SH-01/) && has(few.warnings, /^info \(Ricks33.*N=20/), few.failures.join(' | '));
}
// v4.1: median over the 33's p90 (2.17 s) is info only: 14 x 1.0 s + 16 x 2.52 s -> median 2.52
{
  const durs = Array.from({ length: 30 }, (_, i) => (i < 14 ? 1.0 : (D - 14) / 16));
  const r = checkShots(rows(durs, mix), D);
  check('v4.1: median 2.52 s is an info warning, not a failure', r.ok && has(r.warnings, /^info \(Ricks33.*median shot 2\.52 s over 2\.17/), r.failures.join(' | ') + ' / ' + r.warnings.join(' | '));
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
// v4.0: a moving camera holds up to 6.5 s (the 5.0 s cap is retired)
{
  const ok = checkShots(rows(pad([6.47]), (i) => (i === 0 ? { move: 'dolly_push_in' } : mix(i))), D);
  check('6.47 s moving shot passes (Spike counter push-in)', !has(ok.failures, /s0 is/), ok.failures.join(' | '));
  const r = checkShots(rows(pad([6.8]), (i) => (i === 0 ? { move: 'crane_up', mechanism: 'ceiling slides' } : mix(i))), D);
  check('6.8 s moving shot fails (moving camera max 6.5 s), mechanism grants nothing', has(r.failures, /s0 is 6\.80 s; a moving camera holds at most 6\.5 s/), r.failures.join(' | '));
  const five = checkShots(rows(pad([5.5]), (i) => (i === 0 ? { move: 'crane_up' } : mix(i))), D);
  check('5.5 s moving shot no longer fails a one-camera cap', !has(five.failures, /s0 is 5\.50/), five.failures.join(' | '));
}
// over 3 s needs a camera move
{
  const r = checkShots(rows(pad([4.5]), (i) => (i === 0 ? { move: 'static', microPush: 0.06 } : mix(i))), D);
  check('4.5 s static shot fails even with a micro push (over 3 s needs a move)', has(r.failures, /s0 is 4\.50 s; over 3\.0 s needs a camera move/), r.failures.join(' | '));
  const u = checkShots(rows(pad([3.5]), (i) => (i === 0 ? {} : mix(i))), D);
  check('3.5 s shot with undeclared move fails', has(u.failures, /s0 is 3\.50 s; over 3\.0 s needs a camera move/), u.failures.join(' | '));
}
// static camera over 0.6 s needs a 3–9% micro push
{
  const d = pad([1.2]);
  const none = checkShots(rows(d, (i) => (i === 0 ? { move: 'static', microPush: 0 } : mix(i))), D);
  check('1.2 s static shot with 0% push fails', has(none.failures, /s0 is a 1\.20 s static shot; micro push 0\.0% outside 3\.0%–9\.0%/), none.failures.join(' | '));
  const big = checkShots(rows(d, (i) => (i === 0 ? { move: 'static', microPush: 0.12 } : mix(i))), D);
  check('static shot with 12% push fails', has(big.failures, /micro push 12\.0% outside/), big.failures.join(' | '));
  const good = checkShots(rows(d, (i) => (i === 0 ? { move: 'static', microPush: 0.06 } : mix(i))), D);
  check('static shot with 6% push passes', !has(good.failures, /s0/), good.failures.join(' | '));
  const miss = checkShots(rows(d, (i) => (i === 0 ? { move: 'static' } : mix(i))), D);
  check('static shot with no microPush: data-missing warning, not a failure', !has(miss.failures, /s0/) && has(miss.warnings, /data missing: s0 is a 1\.20 s static shot with no microPush/), miss.failures.join(' | ') + ' / ' + miss.warnings.join(' | '));
  const short = checkShots(rows(pad([0.5]), (i) => (i === 0 ? { move: 'static' } : mix(i))), D);
  check('0.5 s static shot needs no push', !has(short.warnings, /s0 is a/) && !has(short.failures, /s0/));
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
  check('v4.0: a run of moving shots no longer warns', r.ok && !has(r.warnings, /consecutive moving/) && r.stats.movingRunMax >= 4, r.warnings.join(' | '));
}
{
  const und = checkShots(rows(Array(30).fill(D / 30), () => ({})), D);
  check('undeclared moves warn', und.warnings.some((w) => w.includes('no declared camera move')), und.warnings.join(' | '));
}
{
  const st = checkShots(rows(Array(30).fill(D / 30), (i) => ({ move: i % 2 ? 'static' : 'dolly_push_in' })), D);
  check('static share 50% warns (Ricks p90 39.6%), does not fail', st.ok && has(st.warnings, /static share 50\.0% outside/), st.warnings.join(' | '));
}

// v4.0 SH-08 camera-event interval
{
  // 30 shots over 54.37 s: shot starts alone = 1.81 s per event
  const full = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), camEvents: i % 2 })), D); // 45 events -> 1.21 s
  check('events 1.21 s with all camEvents declared passes', !has(full.failures, /SH-08/) && full.stats.eventsComplete && full.stats.events === 45, full.failures.join(' | '));
  const slow = checkShots(rows(Array(24).fill(D / 24), (i) => ({ ...mix(i), camEvents: 0 })), D); // 2.27 s
  check('events 2.27 s (complete data) fails over 2.06 s', has(slow.failures, /SH-08: camera event every 2\.27 s .* outside 1\.18–2\.06/), slow.failures.join(' | '));
  const fast = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), camEvents: 2 })), D); // 90 events -> 0.60 s
  check('events 0.60 s (complete data) fails under 1.18 s', has(fast.failures, /SH-08: camera event every 0\.60 s/), fast.failures.join(' | '));
  const miss = checkShots(valid(), D);
  check('no camEvents: data-missing warning with the upper bound, not a failure', miss.ok && has(miss.warnings, /data missing: camEvents on 0 of 30 shots; camera event interval ≤ 1\.81 s/), miss.warnings.join(' | '));
  const part = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), camEvents: i < 10 ? 4 : undefined })), D); // 70 events -> 0.78 s
  check('partial camEvents already under 1.18 s fails', has(part.failures, /SH-08: camera event every 0\.78 s from shot starts \+ declared camEvents alone/), part.failures.join(' | '));
}
// motion share
{
  const low = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), motion: 0.5 })), D);
  check('declared motion 50% warns (under 54%), does not fail', low.ok && has(low.warnings, /^motion share 50\.0% under 54\.0%/), low.warnings.join(' | '));
  const hi = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), motion: 0.72 })), D);
  check('declared motion 72% does not warn', !has(hi.warnings, /motion share/) && Math.abs(hi.stats.motionShare - 0.72) < 1e-9, hi.warnings.join(' | '));
  const est = checkShots(valid(), D);
  check('no motion field: data-missing warning with an estimate (80% = 4 of 5 moves)', has(est.warnings, /data missing: motion on 0 of 30 shots; estimate .* 80\.0%/), est.warnings.join(' | '));
}
// transitions
{
  const tr = (t: ShotRow['transition'], f?: number) => (i: number) => ({ ...mix(i), transition: t, transitionFrames: f });
  const cuts = checkShots(rows(Array(30).fill(D / 30), tr('cut')), D);
  check('29 hard cuts warns (over 11), does not fail', cuts.ok && has(cuts.warnings, /29 hard cuts, over 11/) && cuts.stats.hardCuts === 29, cuts.warnings.join(' | '));
  const mixT = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), transition: i % 3 === 0 ? 'cut' : i % 3 === 1 ? 'dissolve' : 'fly', transitionFrames: i % 3 === 1 ? 7 : undefined })), D);
  check('9 cuts + 7-frame dissolves + flys: no transition warning', !has(mixT.warnings, /hard cuts|dissolve of|data missing: transition/) && mixT.stats.hardCuts === 9 && mixT.stats.dissolves === 10 && mixT.stats.flys === 10, mixT.warnings.join(' | '));
  const longD = checkShots(rows(Array(30).fill(D / 30), tr('dissolve', 15)), D);
  check('15-frame dissolve warns (6–9)', has(longD.warnings, /dissolve of 15 frames outside 6–9/), longD.warnings.join(' | '));
  const miss = checkShots(valid(), D);
  check('no transitions: data-missing warning', has(miss.warnings, /data missing: transition on 0 of 29 cuts/), miss.warnings.join(' | '));
}
// framing size
{
  const SZ = ['wide', 'mcu', 'ecu', 'medium', 'insert'];
  const ok = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), size: SZ[i % SZ.length] })), D);
  check('alternating sizes: no size warning', !has(ok.warnings, /framing size/), ok.warnings.join(' | '));
  const twice = checkShots(rows(Array(30).fill(D / 30), (i) => ({ ...mix(i), size: i === 4 ? 'wide' : SZ[i % SZ.length] })), D);
  check('same size twice in a row warns (s4→s5 wide)', twice.ok && has(twice.warnings, /same framing size twice in a row: s4→s5 \(wide\)/), twice.warnings.join(' | '));
  const miss = checkShots(valid(), D);
  check('no sizes: data-missing warning', has(miss.warnings, /data missing: framing size on 0 of 30/), miss.warnings.join(' | '));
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
