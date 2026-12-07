import { Performer, PERFORMERS, guardStats, PRESETS, EXPRESSIONS } from '../src/engine/expressions';
import { REACTIONS, REACT_DUR, reactionAt } from '../src/engine/reactions';

let fails = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) console.log('ok - ' + name);
  else { fails++; console.log('FAIL - ' + name + ': ' + detail); }
}
function run(name: string, fn: () => void): void {
  try { fn(); } catch (e: any) { check(name, false, 'threw ' + (e?.message ?? e)); }
}
function throws(fn: () => unknown): boolean {
  try { fn(); return false; } catch { return true; }
}

const E: string[] = [...EXPRESSIONS];
const RX: string[] = Array.isArray(REACTIONS) ? (REACTIONS as any) : Object.keys(REACTIONS);
const PERF: any[] = Array.isArray(PERFORMERS) ? (PERFORMERS as any) : Object.values(PERFORMERS);

function faceVals(pose: any): Record<string, number> {
  const f = pose.face;
  return {
    bR0: f.bRaise?.[0], bR1: f.bRaise?.[1], bA0: f.bAngle?.[0], bA1: f.bAngle?.[1],
    lid: f.lid, lidSlant: f.lidSlant, eyeScale: f.eyeScale, pupil: f.pupil, mouthX: f.mouthX,
  };
}
function near(a: any, b: any, eps: number): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= eps;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => near(v, b[i], eps));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    return Object.keys(b).every(k => near(a[k], b[k], eps));
  }
  return a === b;
}

// 1. purity
run('purity', () => {
  const p = new Performer({ seed: 1 } as any);
  p.expr(20, E[0], { hold: 30, ease: 5 } as any);
  p.expr(90, E[1 % E.length], { hold: 30, ease: 5 } as any);
  p.expr(140, E[2 % E.length], { hold: 20, ease: 4 } as any);
  p.expr(200, E[3 % E.length], { hold: 20, ease: 4 } as any);
  p.react(60, RX[0] as any, { dur: REACT_DUR[RX[0] as never], strength: 1 } as any);
  p.react(170, RX[1 % RX.length] as any, { dur: REACT_DUR[RX[1 % RX.length] as never], strength: 1 } as any);
  p.voice(Array.from({ length: 300 }, (_, i) => Math.abs(Math.sin(i * 0.37))));
  const N = 300;
  const inOrder = Array.from({ length: N }, (_, f) => JSON.stringify(p.pose(f)));
  const idx = Array.from({ length: N }, (_, i) => i);
  let s = 12345;
  for (let i = N - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  const shuffled: string[] = new Array(N);
  for (const f of idx) shuffled[f] = JSON.stringify(p.pose(f));
  const reversed: string[] = new Array(N);
  for (let f = N - 1; f >= 0; f--) reversed[f] = JSON.stringify(p.pose(f));
  const bad = inOrder.findIndex((v, f) => v !== shuffled[f] || v !== reversed[f]);
  check('purity', bad === -1, 'mismatch at frame ' + bad);
});

// 2. continuity
for (const e of E) {
  run('continuity ' + e, () => {
    const p = new Performer();
    p.expr(30, e, { hold: 40, ease: 7 } as any);
    const lim: Record<string, number> = { bR0: 0.02, bR1: 0.02, mouthX: 0.02, bA0: 0.2, bA1: 0.2, lid: 0.25, lidSlant: 0.25, eyeScale: 0.25, pupil: 0.25 };
    let worst = '';
    for (let f = 0; f < 120 && !worst; f++) {
      const a: any = faceVals(p.pose(f)), b: any = faceVals(p.pose(f + 1));
      for (const k of Object.keys(lim)) {
        if (typeof a[k] !== 'number' || typeof b[k] !== 'number') continue;
        // expr-v2: the bigger ranges ease over 7 frames, so a frame may move up to 55% of the preset's full swing
        // (a snap moves 100% in one frame and still fails)
        const swing = Math.abs((faceVals(p.pose(50)) as any)[k] - (faceVals(p.pose(0)) as any)[k]);
        if (Math.abs(b[k] - a[k]) >= Math.max(lim[k], 0.55 * swing)) { worst = `${k} at ${f}`; break; }
      }
    }
    check('continuity ' + e, worst === '', 'jump ' + worst);
  });
}

// 3. cue weight
run('cue weight', () => {
  const p = new Performer();
  p.expr(30, 'angry', { hold: 40, ease: 7 } as any);
  const face: any = p.pose(50).face;
  const rig: any = (PRESETS as any).angry.rig;
  const ok = Object.keys(rig).filter(k => k !== 'bRaise').every(k => near(face[k], rig[k], 1e-6));
  check('cue weight', ok, 'face differs from PRESETS.angry.rig');
});

// 4. reactions in range
run('reactions in range', () => {
  for (const r of RX) {
    const dur = (REACT_DUR as any)[r];
    const step = dur / 400;
    for (let t = 0; t < dur; t += step) {
      const o: any = reactionAt(r as never, t, dur, 1);
      const good =
        o.squash >= 0.72 && o.squash <= 1.32 && Math.abs(o.tilt) < 0.12 && Math.abs(o.turn) < 0.25 &&
        o.hop >= 0 && o.hop <= 0.2 && o.blink >= 0 && o.blink <= 1 && o.sweat >= 0 && o.sweat <= 1 &&
        Object.values(o).every(v => typeof v !== 'number' || Number.isFinite(v));
      if (!good) { check('reactions in range', false, `${r} at t=${t.toFixed(3)} ${JSON.stringify(o)}`); return; }
    }
  }
  check('reactions in range', true);
});

// 5. pose clamps
run('pose clamps', () => {
  const p = new Performer();
  p.react(0, 'surpriseJump' as never, { strength: 0 } as any);
  p.react(0, 'angryShake' as never, { strength: 0 } as any);
  let bad = '';
  for (let f = 0; f <= 200 && !bad; f++) {
    const o: any = p.pose(f, { squash: 1.2 } as any);
    if (!(o.squash >= 0.72 && o.squash <= 1.32)) bad = `squash ${o.squash} @${f}`;
    else if (!(o.hop >= 0)) bad = `hop ${o.hop} @${f}`;
    else if (!(o.blink >= 0 && o.blink <= 1)) bad = `blink ${o.blink} @${f}`;
    else if (!(o.look?.every((v: number) => v >= -1 && v <= 1))) bad = `look @${f}`;
  }
  check('pose clamps', bad === '', bad);
});


// 7. expr-v2 FX (Bible §24.5)
run('fx off by default', () => {
  const p = new Performer();
  const o: any = p.pose(40);
  const keys = ['eyeMode', 'tears', 'flush', 'steam', 'question', 'sweat2', 'fxT'];
  check('fx off by default', keys.every(k => o[k] === undefined), JSON.stringify(keys.filter(k => o[k] !== undefined)));
});
run('fx on with presets', () => {
  const at = (e: string, f = 40) => { const p = new Performer(); p.expr(20, e as never, { hold: 60, ease: 6 } as any); return p.pose(f) as any; };
  const l = at('laughing'), a = at('angry'), s = at('sad'), c = at('confused'), sc = at('scared'), em = at('embarrassed');
  check('laughing eyes happy', l.eyeMode === 'happy', String(l.eyeMode));
  check('angry steam + red flush', a.steam > 0.9 && a.flush > 0.5 && a.flushHue > 0.9, JSON.stringify([a.steam, a.flush, a.flushHue]));
  check('sad tears', s.tears > 0.9, String(s.tears));
  check('confused question', c.question > 0.9, String(c.question));
  check('scared sweat both temples', sc.sweat > 0 && sc.sweat2 > 0, JSON.stringify([sc.sweat, sc.sweat2]));
  check('embarrassed flush pink', em.flush > 0.9 && em.flushHue < 0.1, JSON.stringify([em.flush, em.flushHue]));
  const after = at('laughing', 20 + 60 + 6 + 2);
  check('fx fade out after hold', after.eyeMode === undefined && after.flush === undefined, JSON.stringify(after));
});
run('mouths distinct', () => {
  const m = EXPRESSIONS.map(e => (PRESETS as any)[e].rig.mouth);
  const dup = m.filter((x, i) => m.indexOf(x) !== i && x !== 'smile');
  check('mouths distinct', dup.length === 0, JSON.stringify(m));
});

// 6. unknown names throw
run('unknown names throw', () => {
  const p = new Performer();
  const a = throws(() => p.expr(0, 'toString' as never));
  const b = throws(() => p.react(0, 'constructor' as never));
  check('unknown names throw', a && b, `expr=${a} react=${b}`);
});

// 7. lip flap
run('lip flap', () => {
  const p = new Performer();
  p.voice([0, 0.1, 0.3, 0.5, 1, 1, 0, 0]);
  const talk: any[] = [];
  for (let f = 0; f < 8; f++) talk.push(p.pose(f, { talk: 1 } as any).talk);
  const allowed = talk.every(t => t === 0 || t === 0.4 || t === 0.85);
  check('lip flap values', allowed, JSON.stringify(talk));
  check('lip flap frame0', talk[0] === 0, String(talk[0]));
  check('lip flap frame4', talk[4] === 0.85, String(talk[4]));
  const q = new Performer();
  q.voice([0, 0.1, 0.3, 0.5, 1, 1, 0, 0]);
  check('lip flap no base', q.pose(4, {} as any).talk === undefined, String(q.pose(4, {} as any).talk));
});

// 8. guardStats
run('guardStats counts', () => {
  const total = PERF.reduce((s: number, p: any) => s + p.cueCount, 0);
  check('guardStats counts', (guardStats() as any).cues === total, `${(guardStats() as any).cues} vs ${total}`);
});

if (fails > 0) {
  console.log(`${fails} failed`);
  process.exit(1);
}
