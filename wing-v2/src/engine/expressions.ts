import { BeanEyeMode, BeanMouth, BeanPose, FaceRig } from './beanCast';
import { blendFace, Expr, EXPRESSIONS, FaceFX, PRESETS, presetFace } from './expressionPresets';
import { addDelta, Reaction, REACTIONS, REACT_DUR, reactionAt, loopAt, ReactDelta, ZERO_DELTA } from './reactions';
import { clamp01, easeInOutCubic, easeOutBack, hash1 } from './util';

/* Expression & reaction system (Bible §24). Every bean in every short draws through a Performer.
 *
 *   const hero = stage.performer('boss');              // (Stage.cast made it)
 *   hero.expr(T(12), 'angry', { sec: true, hold: 60 }) // a face for 60 frames, eased in and out (7 frames)
 *       .react(T(12) + 0.2, 'angryShake', { sec: true }) // an additive body/face reaction
 *       .react(T(20), 'surpriseJump', { sec: true });
 *   shot code: stage.draw('boss', frame, { arms: 'point', talk: 1 }); // talk > 0: lip flap to the voice amplitude
 *
 * Stateless by design (Remotion renders frames out of order, in parallel): every pose is a pure function of the frame
 * and the cue list. Presets: neutral happy laughing angry shocked scared sad smug confused disgusted embarrassed
 * determined (+ legacy 'worried'). Reactions: blink doubleTake surpriseJump angryShake tremble sweat anticipate nod
 * headShake laughBounce. Automatic: blinks every 2.6–4.4 s (seeded), eased transitions, preset loops (laugh bounce,
 * scared tremble, angry seething breath). */

export type { Expr } from './expressionPresets';
export type { Reaction } from './reactions';
export { EXPRESSIONS, PRESETS, REACTIONS };

export interface ExprCue { kind: 'expr'; frame: number; expr: Expr; hold: number; ease: number }
export interface ReactCue { kind: 'react'; frame: number; react: Reaction; dur: number; strength: number }
export type Cue = ExprCue | ReactCue;
export interface PerformerOpts { fps?: number; seed?: number; restMouth?: BeanMouth; autoBlink?: boolean }

/** every Performer made in this film (the render guard counts their cues) */
export const PERFORMERS: Performer[] = [];

const BLINK_LEN = 5;
const blinkCurve = (t: number) => (t < 0 || t >= BLINK_LEN ? 0 : [0.5, 1, 1, 1, 0.5][t] ?? 0);
const MAX_HOLD = 90;
/** squash clamp (expr-v2: wider, for phone-readable reactions) */
export const SQUASH_MIN = 0.72;
export const SQUASH_MAX = 1.32;
/** eye size cap (a double take on top of shocked must not run into the brows) */
export const EYE_MAX = 1.55;
const pmod = (x: number, n: number) => ((x % n) + n) % n;

export class Performer {
  readonly fps: number;
  readonly seed: number;
  readonly restMouth?: BeanMouth;
  readonly autoBlink: boolean;
  private list: Cue[] = [];
  private amp: ArrayLike<number> | null = null;
  private blinkFrames: number[] = [];

  constructor(o: PerformerOpts = {}) {
    this.fps = o.fps ?? 30;
    this.seed = o.seed ?? 1;
    this.restMouth = o.restMouth;
    this.autoBlink = o.autoBlink ?? true;
    PERFORMERS.push(this);
  }

  private toFrame(v: number, sec?: boolean) {
    return Math.round(sec ? v * this.fps : v);
  }
  /** cue a face at a frame (or at seconds with sec: true); hold in frames (default: until the next face cue, max 90) */
  expr(at: number, expr: Expr, o: { hold?: number; ease?: number; sec?: boolean } = {}) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, expr)) throw new Error(`expressions: unknown preset '${expr}'`);
    this.list.push({ kind: 'expr', frame: this.toFrame(at, o.sec), expr, hold: o.hold ?? -1, ease: Math.max(1, o.ease ?? 7) });
    this.sort();
    return this;
  }
  /** cue a reaction at a frame (or seconds); dur in frames (each reaction has a default) */
  react(at: number, react: Reaction, o: { dur?: number; strength?: number; sec?: boolean } = {}) {
    if (!Object.prototype.hasOwnProperty.call(REACT_DUR, react)) throw new Error(`expressions: unknown reaction '${react}'`);
    this.list.push({ kind: 'react', frame: this.toFrame(at, o.sec), react, dur: Math.max(1, o.dur ?? REACT_DUR[react]), strength: o.strength ?? 1 });
    this.sort();
    return this;
  }
  /** voice amplitude, one value 0..1 per frame (scripts/amp.py) */
  voice(amp: ArrayLike<number>) {
    this.amp = amp;
    return this;
  }
  get cues(): readonly Cue[] {
    return this.list;
  }
  get cueCount() {
    return this.list.length;
  }

  private sort() {
    this.list.sort((a, b) => a.frame - b.frame);
    // resolve default holds: until the next face cue, capped
    const ex = this.list.filter((c): c is ExprCue => c.kind === 'expr');
    ex.forEach((c, i) => {
      if (c.hold < 0 || (c as ExprCue & { auto?: boolean }).auto) {
        const next = ex[i + 1];
        c.hold = Math.min(MAX_HOLD, next ? Math.max(1, next.frame - c.frame) : MAX_HOLD);
        (c as ExprCue & { auto?: boolean }).auto = true;
      }
    });
  }

  /** deterministic blink starts (frames) up to frame f */
  private blinkAt(f: number) {
    if (!this.autoBlink) return 0;
    while ((this.blinkFrames[this.blinkFrames.length - 1] ?? -1) < f + MAX_HOLD) {
      const i = this.blinkFrames.length;
      const prev = this.blinkFrames[i - 1] ?? Math.round(hash1(this.seed * 131 + 7) * 2.6 * this.fps) - Math.round(2.6 * this.fps);
      this.blinkFrames.push(prev + Math.round((2.6 + 1.8 * hash1(this.seed * 997 + i)) * this.fps));
    }
    let b = 0;
    for (const s of this.blinkFrames) {
      if (s > f) break;
      b = Math.max(b, blinkCurve(f - s));
    }
    return b;
  }

  /** the face (and its blush/cheek/loop weight) at frame f, starting from the shot's base face */
  private faceAt(f: number, base: BeanPose) {
    const baseExpr = (base.expr ?? 'neutral') as Expr;
    let face: FaceRig = base.face ?? presetFace(baseExpr, this.restMouth);
    if (!base.face && base.exprFrom) face = blendFace(presetFace(base.exprFrom as Expr, this.restMouth), face, base.exprK ?? 1);
    let blush = Math.max(base.blush ?? 0, base.face ? 0 : PRESETS[baseExpr].blush);
    let cheek = Math.max(base.cheek ?? 0, base.face ? 0 : PRESETS[baseExpr].cheek);
    let look: [number, number] | undefined = base.look ?? PRESETS[baseExpr].look;
    let loop: ReactDelta = loopAt(base.face ? 'none' : PRESETS[baseExpr].loop, f, 1);
    // expr-v2 FX: numeric ones blend like the blush; the eye mode switches at the half-way point (like the mouth);
    // the '?' pops (easeOutBack over 8 frames) from its cue
    const fx0: FaceFX = base.face ? {} : PRESETS[baseExpr].fx ?? {};
    const fx = { tears: fx0.tears ?? 0, flush: fx0.flush ?? 0, flushHue: fx0.flushHue ?? 0, steam: fx0.steam ?? 0, question: fx0.question ?? 0, sweat: fx0.sweat ?? 0 };
    let eyeMode: BeanEyeMode = fx0.eyeMode ?? 'open';
    for (const c of this.list) {
      if (c.kind !== 'expr') continue;
      if (c.frame > f) break;
      const t = f - c.frame;
      if (t >= c.hold + c.ease) continue;
      const w = easeInOutCubic(clamp01(t / c.ease)) * (1 - easeInOutCubic(clamp01((t - c.hold) / c.ease)));
      if (w <= 0) continue;
      const p = PRESETS[c.expr];
      face = blendFace(face, presetFace(c.expr, this.restMouth), w);
      blush = blush + (p.blush - blush) * w;
      cheek = cheek + (p.cheek - cheek) * w;
      if (p.look) {
        const l0 = look ?? [0, 0];
        look = [l0[0] + (p.look[0] - l0[0]) * w, l0[1] + (p.look[1] - l0[1]) * w];
      }
      const lw = loopAt(p.loop, f, w);
      loop = mixLoop(loop, lw, w);
      const px = p.fx ?? {};
      for (const k of ['tears', 'flush', 'steam', 'sweat'] as const) fx[k] = fx[k] + ((px[k] ?? 0) - fx[k]) * w;
      if ((px.flush ?? 0) > 0) fx.flushHue = fx.flushHue + ((px.flushHue ?? 0) - fx.flushHue) * w;
      const qIn = (px.question ?? 0) * easeOutBack(clamp01(t / 8)) * (1 - easeInOutCubic(clamp01((t - c.hold) / c.ease)));
      fx.question = fx.question + (qIn - fx.question) * Math.min(1, w * 2);
      if (w >= 0.5) eyeMode = px.eyeMode ?? 'open';
    }
    return { face, blush, cheek, look, loop, fx, eyeMode };
  }

  /** the pose to draw at frame f; base is what the shot asked for */
  pose(f: number, base: BeanPose = {}): BeanPose {
    f = Math.round(f);
    const { face, blush, cheek, look, loop, fx, eyeMode } = this.faceAt(f, base);
    let d: ReactDelta = { ...loop };
    for (const c of this.list) {
      if (c.kind !== 'react') continue;
      if (c.frame > f) break;
      const t = f - c.frame;
      if (t < c.dur) d = addDelta(d, reactionAt(c.react, t, c.dur, c.strength));
    }
    const out: BeanPose = { ...base };
    delete out.expr;
    delete out.exprFrom;
    delete out.exprK;
    const fr: FaceRig = { ...face, bRaise: [face.bRaise[0] + d.brow, face.bRaise[1] + d.brow], eyeScale: Math.min(EYE_MAX, face.eyeScale + d.eyeScale) };
    out.face = fr;
    out.blush = clamp01(blush);
    out.cheek = clamp01(Math.max(cheek, d.cheek));
    const lk = look ?? [0, 0];
    out.look = [Math.max(-1, Math.min(1, lk[0] + d.lookX)), Math.max(-1, Math.min(1, lk[1] + d.lookY))];
    out.blink = clamp01(Math.max(base.blink ?? 0, this.blinkAt(f), d.blink));
    out.squash = Math.max(SQUASH_MIN, Math.min(SQUASH_MAX, (base.squash ?? 1) * d.squash));
    out.hop = Math.max(0, (base.hop ?? 0) + d.hop);
    out.bob = (base.bob ?? 0) + d.bob;
    out.lean = (base.lean ?? 0) + d.lean;
    out.tilt = (base.tilt ?? 0) + d.tilt;
    out.turn = (base.turn ?? 0) + d.turn;
    out.sweat = Math.max(base.sweat ?? 0, d.sweat);
    // expr-v2 FX (Bible §24.5); a field is only written when it is on, so a plain face stays exactly the locked one
    const fxT = f / this.fps;
    if (eyeMode !== 'open' && base.eyeMode === undefined) out.eyeMode = eyeMode;
    if (fx.tears > 0.01) out.tears = Math.max(base.tears ?? 0, fx.tears);
    if (fx.flush > 0.01) { out.flush = Math.max(base.flush ?? 0, fx.flush); out.flushHue = base.flushHue ?? fx.flushHue; }
    if (fx.steam > 0.01) out.steam = Math.max(base.steam ?? 0, fx.steam);
    if (fx.question > 0.01) out.question = Math.max(base.question ?? 0, fx.question);
    if (fx.sweat > 0.01) {
      // scared: a drop on each temple, running on a 1.3 s loop (offset), sized by the preset weight
      const ph = pmod(f, 40) / 40, ph2 = pmod(f + 20, 40) / 40;
      out.sweat = Math.max(out.sweat, (0.12 + 0.86 * ph) * Math.min(1, fx.sweat * 1.5));
      out.sweat2 = Math.max(base.sweat2 ?? 0, (0.12 + 0.86 * ph2) * Math.min(1, fx.sweat * 1.5));
    }
    if (out.tears !== undefined || out.steam !== undefined || out.question !== undefined || out.sweat2 !== undefined) out.fxT = base.fxT ?? fxT;
    // lip flap: a shot that sets talk > 0 flaps to the voice amplitude (3 levels, max of 2 frames: no flicker)
    if ((base.talk ?? 0) > 0) {
      if (this.amp && this.amp.length) { // (no voice track: the shot's own talk value stays)
        const a = Math.max(this.amp[Math.min(f, this.amp.length - 1)] ?? 0, this.amp[Math.max(0, Math.min(f - 1, this.amp.length - 1))] ?? 0);
        const v = clamp01(a * 1.6 * Math.min(1, base.talk ?? 1));
        out.talk = v < 0.2 ? 0 : v < 0.6 ? 0.4 : 0.85;
      }
    } else if (d.talk > 0) out.talk = Math.max(base.talk ?? 0, d.talk);
    return out;
  }
}

function mixLoop(a: ReactDelta, b: ReactDelta, w: number): ReactDelta {
  // b (the newer face's loop) is already weighted by w inside loopAt; the older loop fades out by (1 - w)
  const k = clamp01(w);
  const o = { ...ZERO_DELTA } as ReactDelta;
  for (const key of Object.keys(o) as (keyof ReactDelta)[]) o[key] = a[key] * (1 - k) + b[key];
  o.squash = (1 + (a.squash - 1) * (1 - k)) * b.squash;
  return o;
}

export function cueDensity(perfs: Performer[], voiceSeconds: number) {
  const cues = perfs.reduce((n, p) => n + p.cueCount, 0);
  return { cues, perFiveSec: voiceSeconds > 0 ? cues / (voiceSeconds / 5) : 0 };
}

export function guardStats() {
  let exprCues = 0, reactCues = 0;
  for (const p of PERFORMERS) for (const c of p.cues) c.kind === 'expr' ? exprCues++ : reactCues++;
  return { performers: PERFORMERS.length, cues: exprCues + reactCues, exprCues, reactCues };
}
