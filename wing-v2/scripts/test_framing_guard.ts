// Unit tests for the framing guard (proposal 0002). Run like test_expressions.ts:
// npx esbuild scripts/test_framing_guard.ts --bundle --platform=node --outfile=/tmp/tfg.js --log-level=warning && node /tmp/tfg.js
import { checkShots, inferMoveFromLabel, ShotRow } from '../src/pacing/framing_guard';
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
const D = 54.37;
const MIX = ['wide_establish', 'dolly_push_in', 'macro_insert', 'ecu_face', 'static'];

// a valid 32-shot list: all under 2 s, all declared moves
const valid = () => rows(Array(32).fill(D / 32), (i) => ({ move: MIX[i % MIX.length] }));

check('valid list passes', checkShots(valid(), D).ok, JSON.stringify(checkShots(valid(), D).failures));

// SH-01
{
  const r = checkShots(rows(Array(39).fill(D / 39), (i) => ({ move: MIX[i % MIX.length] })), D);
  check('SH-01: 39 shots at D=54.37 fails (range 30..34)', has(r.failures, /SH-01: N=39 outside 30\.\.34/), r.failures.join(' | '));
}

// SH-02: 32 shots, only 19 under 2 s (need 20). 19 shots of 1.0 s, 13 shots of 35.37/13 s (between 2 and 3 s).
{
  const durs = Array.from({ length: 32 }, (_, i) => (i < 19 ? 1.0 : 35.37 / 13));
  const r = checkShots(rows(durs, (i) => ({ move: MIX[i % MIX.length] })), D);
  check('SH-02: 19 of 32 under 2 s fails (need 20)', has(r.failures, /SH-02: 19 shots under 2 s/), r.failures.join(' | '));
  check('SH-02: no structural errors in that fixture', !has(r.failures, /non-positive|gap or overlap|expected D=/), r.failures.join(' | '));
}

// SH-03 length
{
  const r1 = checkShots(rows([D - 7, 2, 2, 2], () => ({ move: 'wide_establish' })), D);
  check('SH-03: 7 s shot without mechanism fails', r1.failures.some((m) => m.includes('needs a named mechanism')), r1.failures.join(' | '));
}
{
  // a legal named mechanism of 8.37 s: no SH-03 or beat failure (the probe that exposed the beat-cap bug)
  const d = [8.37, ...Array(10).fill(D - 8.37 > 0 ? (D - 8.37) / 10 : 1)];
  const r = checkShots(rows(d, (i) => (i === 0 ? { move: 'crane_up', mechanism: 'ceiling slides' } : { move: 'dolly_push_in' })), D);
  check('SH-03: 8.37 s named mechanism passes the length and beat rules', !has(r.failures, /mechanism|camera move|beat s0|beat s1|is over 7 s/), r.failures.join(' | '));
}
{
  const d = [11, ...Array(5).fill(43.37 / 5)];
  const r = checkShots(rows(d, (i) => (i === 0 ? { move: 'crane_up', mechanism: 'x' } : { move: 'dolly_push_in' })), D);
  check('SH-03: 11 s mechanism fails (max 10 s)', has(r.failures, /max 10 s/), r.failures.join(' | '));
}
{
  const d = [9, 9, 9, D - 27];
  const r = checkShots(rows(d, (i) => (i < 3 ? { move: 'crane_up', mechanism: 'm' } : { move: 'dolly_push_in' })), D);
  check('SH-03: 3 mechanism shots fails (max 2)', has(r.failures, /3 mechanism shots, max 2/), r.failures.join(' | '));
}

// over 3 s needs a move
{
  const r = checkShots(rows([3.5, D - 3.5], (i) => (i === 0 ? {} : { move: 'wide_establish' })), D);
  check('3+ s shot with undeclared move fails', has(r.failures, /is over 3 s and has no camera move/), r.failures.join(' | '));
}

// beats
{
  const d = [2.5, 2.5, D - 5];
  const same = checkShots(rows(d, (i) => (i < 2 ? { move: 'ecu_face', beat: 'B1' } : { move: 'wide_establish' })), D);
  check('beat 5 s, one angle twice fails', has(same.failures, /beat B1: .* needs at least 2 camera angles, has 1/), same.failures.join(' | '));
  const diff = checkShots(rows(d, (i) => (i < 2 ? { move: i ? 'ots' : 'ecu_face', beat: 'B1' } : { move: 'wide_establish' })), D);
  check('beat 5 s, two angles passes', !has(diff.failures, /beat B1/), diff.failures.join(' | '));
}
{
  const d = [5, D - 5];
  const still = checkShots(rows(d, (i) => (i === 0 ? { move: 'static', beat: 'B2' } : { move: 'wide_establish' })), D);
  check('beat 5 s single static shot fails', has(still.failures, /beat B2: .* must be one moving shot/), still.failures.join(' | '));
  const moving = checkShots(rows(d, (i) => (i === 0 ? { move: 'crane_up', beat: 'B2' } : { move: 'wide_establish' })), D);
  check('beat 5 s single moving shot passes', !has(moving.failures, /beat B2/), moving.failures.join(' | '));
}
{
  // a multi-shot beat of 7.5 s (3.5 + 4.0) with two angles: over the 7 s beat cap
  const d = [3.5, 4.0, D - 7.5];
  const r = checkShots(rows(d, (i) => (i < 2 ? { move: i ? 'ecu_face' : 'ots', beat: 'B3' } : { move: 'wide_establish' })), D);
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
  const short = valid().slice(0, 31);
  const r = checkShots(short, D);
  check('list not reaching D fails', has(r.failures, /expected D=/), r.failures.join(' | '));
}

// warnings
{
  const run = rows(Array(32).fill(D / 32), (i) => ({ move: i < 4 ? 'dolly_push_in' : MIX[i % MIX.length] }));
  const r = checkShots(run, D);
  check('3+ moving run warns (not fails)', r.ok && has(r.warnings, /consecutive moving/), r.warnings.join(' | '));
}
{
  const und = checkShots(rows(Array(32).fill(D / 32), () => ({})), D);
  check('undeclared moves warn', und.warnings.some((w) => w.includes('no declared camera move')), und.warnings.join(' | '));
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
    rows([...parts.map((p) => p.b - p.a), D - 6.5], (i) => (i < parts.length ? { move: parts[i].move, beat: 'C', angle: parts[i].move } : { move: 'wide_establish' })),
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
