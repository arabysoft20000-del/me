import { clamp01, easeOutBack } from './util';

export type Reaction = 'blink' | 'doubleTake' | 'surpriseJump' | 'angryShake' | 'tremble' | 'sweat' | 'anticipate' | 'nod' | 'headShake' | 'laughBounce';

export const REACTIONS: Reaction[] = ['blink', 'doubleTake', 'surpriseJump', 'angryShake', 'tremble', 'sweat', 'anticipate', 'nod', 'headShake', 'laughBounce'];

export const REACT_DUR: Record<Reaction, number> = {
  blink: 5, doubleTake: 22, surpriseJump: 18, angryShake: 20, tremble: 45,
  sweat: 40, anticipate: 10, nod: 14, headShake: 18, laughBounce: 24,
};

/** additive layer on a character's pose. squash is a MULTIPLIER (1 = none), everything else is ADDED. */
export interface ReactDelta {
  squash: number; hop: number; bob: number; lean: number; tilt: number; turn: number;
  lookX: number; lookY: number; blink: number; sweat: number; talk: number; cheek: number;
  eyeScale: number; brow: number;
}

const base = (): ReactDelta => ({
  squash: 1, hop: 0, bob: 0, lean: 0, tilt: 0, turn: 0, lookX: 0, lookY: 0,
  blink: 0, sweat: 0, talk: 0, cheek: 0, eyeScale: 0, brow: 0,
});

export const ZERO_DELTA: Readonly<ReactDelta> = Object.freeze(base());

const smooth = (k: number): number => {
  const c = clamp01(k);
  return c * c * (3 - 2 * c);
};

/** the reaction's layer at local frame t (0 <= t < d), duration d frames, strength s */
export function reactionAt(r: Reaction, t: number, d: number, s: number): ReactDelta {
  if (t < 0 || t >= d) return base();
  const u = t / d;
  const o = base();
  switch (r) {
    case 'blink':
      o.blink = t >= 1 && t <= 3 ? 1 : t === 0 || t === 4 ? 0.5 : 0;
      break;
    case 'doubleTake': {
      if (t < 5) {
        o.lookX = 0.75 * s * (t / 5);
        o.turn = -0.18 * s * (t / 5);
      } else if (t < 9) {
        o.lookX = 0.75 * s;
        o.turn = -0.18 * s;
      } else if (t < 14) {
        const p = (t - 9) / 5;
        o.turn = -0.18 * s * (1 - easeOutBack(p));
        o.lookX = 0.75 * s * (1 - clamp01(p));
      }
      if (t >= 9) {
        const k = 1 - (t - 9) / Math.max(1, d - 9);
        o.eyeScale = 0.34 * s * k;
        o.brow = 0.045 * s * k;
      }
      if (t >= 10 && t <= 12) o.squash = 1 + 0.14 * s * Math.sin((Math.PI * (t - 10)) / 2);
      break;
    }
    case 'surpriseJump': {
      if (t < 3) {
        o.squash = 1 - 0.26 * s * smooth(t / 3);
      } else if (t < 13) {
        const v = (t - 3) / 10;
        o.hop = 0.19 * s * 4 * v * (1 - v);
        o.squash = v < 0.5 ? 1 + 0.28 * s * (1 - 2 * v) : 1 + 0.06 * s * (2 * v - 1);
      } else if (t < 15) {
        o.squash = 1 - 0.22 * s;
      } else {
        o.squash = 1 - 0.22 * s * (1 - (t - 15) / 3);
      }
      if (t >= 3 && t < 15) {
        o.eyeScale = 0.32 * s;
        o.brow = 0.045 * s;
      }
      break;
    }
    case 'angryShake': {
      const decay = 1 - u;
      const env = clamp01(Math.min((t + 1) / 3, (d - t) / 3));
      o.tilt = 0.105 * s * Math.sin(t * 1.9) * decay;
      o.turn = 0.09 * s * Math.sin(t * 2.3) * decay;
      o.squash = 1 - 0.09 * s * env;
      o.brow = -0.012 * s;
      break;
    }
    case 'tremble': {
      const f = clamp01(Math.min((t + 1) / 4, (d - t) / 4));
      o.tilt = 0.03 * s * Math.sin(t * 2.9) * f;
      o.bob = 0.008 * s * Math.sin(t * 3.7) * f;
      o.lookX = 0.1 * s * Math.sin(t * 5.3) * f;
      o.lookY = 0.08 * s * Math.sin(t * 4.1) * f;
      break;
    }
    case 'sweat':
      o.sweat = u;
      o.brow = 0.008 * s * clamp01((t + 1) / 4);
      break;
    case 'anticipate':
      if (u < 0.6) {
        o.lean = -0.16 * s * Math.sin(Math.PI * Math.min(1, u / 0.6));
      } else {
        o.lean = 0.06 * s * ((u - 0.6) / 0.4);
      }
      o.squash = 1 - 0.15 * s * Math.sin(Math.PI * u);
      break;
    case 'nod':
      o.lean = 0.13 * s * Math.sin((2 * Math.PI * t) / 7) * (1 - u * 0.5);
      break;
    case 'headShake':
      o.turn = 0.22 * s * Math.sin((2 * Math.PI * t) / 9) * (1 - u);
      break;
    case 'laughBounce': {
      const fade = clamp01((d - t) / 4);
      o.bob = 0.035 * s * Math.abs(Math.sin((Math.PI * t) / 6)) * fade;
      o.squash = 1 + 0.09 * s * Math.sin((Math.PI * t) / 3) * fade;
      o.talk = 0.7 * s * fade;
      o.cheek = s * fade;
      break;
    }
  }
  return o;
}

/** a preset's looping motion at absolute frame f, weighted by w (0..1) */
export function loopAt(loop: 'laugh' | 'tremble' | 'seethe' | 'none', f: number, w: number): ReactDelta {
  const o = base();
  switch (loop) {
    case 'laugh':
      o.bob = 0.022 * Math.abs(Math.sin((2 * Math.PI * f) / 9)) * w;
      o.squash = 1 + 0.05 * Math.sin((2 * Math.PI * f) / 9) * w;
      o.talk = (0.55 + 0.25 * Math.sin((2 * Math.PI * f) / 9)) * w;
      o.tilt = 0.05 * Math.sin((2 * Math.PI * f) / 18) * w;
      o.cheek = w;
      break;
    case 'tremble':
      o.tilt = 0.024 * Math.sin(f * 2.7) * w;
      o.hop = 0.006 * Math.abs(Math.sin(f * 3.1)) * w;
      o.lookX = 0.06 * Math.sin(f * 4.7) * w;
      break;
    case 'seethe':
      o.squash = 1 - 0.035 * (0.5 + 0.5 * Math.sin((2 * Math.PI * f) / 24)) * w;
      break;
    case 'none':
      break;
  }
  return o;
}

/** combine: squash multiplies, the rest add (blink, sweat, talk, cheek take the max) */
export function addDelta(a: ReactDelta, b: ReactDelta): ReactDelta {
  return {
    squash: a.squash * b.squash,
    hop: a.hop + b.hop,
    bob: a.bob + b.bob,
    lean: a.lean + b.lean,
    tilt: a.tilt + b.tilt,
    turn: a.turn + b.turn,
    lookX: a.lookX + b.lookX,
    lookY: a.lookY + b.lookY,
    eyeScale: a.eyeScale + b.eyeScale,
    brow: a.brow + b.brow,
    blink: Math.max(a.blink, b.blink),
    sweat: Math.max(a.sweat, b.sweat),
    talk: Math.max(a.talk, b.talk),
    cheek: Math.max(a.cheek, b.cheek),
  };
}
