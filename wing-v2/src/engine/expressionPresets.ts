import { BeanEyeMode, BeanMouth, FaceRig, FACES } from './beanCast';
import { lerp, clamp01 } from './util';

export type Expr = 'neutral' | 'happy' | 'laughing' | 'angry' | 'shocked' | 'scared' | 'sad' | 'smug' | 'confused' | 'disgusted' | 'embarrassed' | 'determined' | 'worried';

export const EXPRESSIONS: Expr[] = [
  'neutral', 'happy', 'laughing', 'angry', 'shocked', 'scared', 'sad',
  'smug', 'confused', 'disgusted', 'embarrassed', 'determined',
];

export interface FaceFX {
  eyeMode?: BeanEyeMode;
  tears?: number;
  flush?: number;
  flushHue?: number;
  steam?: number;
  question?: number;
  /** a looping sweat drop on each temple (scared) */
  sweat?: number;
}

export interface FacePreset {
  rig: FaceRig;
  blush: number;
  cheek: number;
  look?: [number, number];
  loop: 'laugh' | 'tremble' | 'seethe' | 'none';
  /** expr-v2 (Bible §24.5): phone-readable extras. Absent = none. */
  fx?: FaceFX;
}

/* expr-v2 (Bible §24.5): every preset must read in half a second on a phone and differ from the other eleven by at
 * least two strong cues (mouth shape, eye shape, an FX). Ranges: brow raise -0.022..0.05 m, brow angle -0.78..0.62 rad,
 * eyeScale 1..1.42, pupil 0.42..1.12 (flush > 0.5 adds the /// hatch marks). Body shape and colour are never touched (flush/tears/steam are overlays). */
export const PRESETS: Record<Expr, FacePreset> = {
  neutral: { rig: { ...FACES.neutral }, blush: 0, cheek: 0, loop: 'none' },
  happy: {
    rig: { bRaise: [0.03, 0.03], bAngle: [0.14, 0.14], lid: 0.22, lidSlant: -0.08, eyeScale: 1.06, pupil: 1.1, mouth: 'beam', mouthX: 0 },
    blush: 0.4, cheek: 1, loop: 'none', fx: { flush: 0.22, flushHue: 0 },
  },
  laughing: {
    rig: { bRaise: [0.034, 0.034], bAngle: [0.22, 0.22], lid: 0, lidSlant: 0, eyeScale: 1, pupil: 1, mouth: 'laugh', mouthX: 0 },
    blush: 0.5, cheek: 1, loop: 'laugh', fx: { eyeMode: 'happy', flush: 0.32, flushHue: 0 },
  },
  angry: {
    rig: { bRaise: [-0.022, -0.022], bAngle: [-0.78, -0.78], lid: 0.4, lidSlant: 0.55, eyeScale: 1, pupil: 0.72, mouth: 'grit', mouthX: 0 },
    blush: 0, cheek: 0, loop: 'seethe', fx: { flush: 0.62, flushHue: 1, steam: 1 },
  },
  shocked: {
    rig: { bRaise: [0.05, 0.05], bAngle: [0.08, 0.08], lid: 0, lidSlant: 0, eyeScale: 1.42, pupil: 0.46, mouth: 'gasp', mouthX: 0 },
    blush: 0, cheek: 0, loop: 'none',
  },
  scared: {
    rig: { bRaise: [0.04, 0.04], bAngle: [0.62, 0.62], lid: 0, lidSlant: -0.1, eyeScale: 1.26, pupil: 0.42, mouth: 'wavy', mouthX: 0 },
    blush: 0, cheek: 0, look: [0.25, 0], loop: 'tremble', fx: { sweat: 1 },
  },
  sad: {
    rig: { bRaise: [0.02, 0.02], bAngle: [0.62, 0.62], lid: 0.42, lidSlant: -0.42, eyeScale: 1.04, pupil: 1.08, mouth: 'sob', mouthX: 0 },
    blush: 0, cheek: 0, look: [0, -0.55], loop: 'none', fx: { tears: 1 },
  },
  smug: {
    rig: { bRaise: [-0.01, 0.026], bAngle: [-0.22, 0.08], lid: 0.56, lidSlant: -0.16, eyeScale: 1, pupil: 1, mouth: 'smirk', mouthX: 0.016 },
    blush: 0, cheek: 0.3, look: [0.45, 0], loop: 'none',
  },
  confused: {
    rig: { bRaise: [0.05, -0.016], bAngle: [0.3, -0.38], lid: 0.1, lidSlant: 0, eyeScale: 1.05, pupil: 0.9, mouth: 'skew', mouthX: 0.014 },
    blush: 0, cheek: 0, look: [0.55, 0.55], loop: 'none', fx: { question: 1 },
  },
  disgusted: {
    rig: { bRaise: [-0.02, 0.012], bAngle: [-0.55, -0.1], lid: 0.55, lidSlant: 0.12, eyeScale: 1, pupil: 0.85, mouth: 'bleh', mouthX: -0.01 },
    blush: 0, cheek: 0, look: [-0.75, -0.1], loop: 'none',
  },
  embarrassed: {
    rig: { bRaise: [0.022, 0.022], bAngle: [0.4, 0.4], lid: 0.3, lidSlant: -0.15, eyeScale: 1, pupil: 1, mouth: 'smile', mouthX: -0.01 },
    blush: 1, cheek: 0.4, look: [-0.95, -0.7], loop: 'none', fx: { flush: 1, flushHue: 0 },
  },
  determined: {
    rig: { bRaise: [-0.012, -0.012], bAngle: [-0.32, -0.32], lid: 0.24, lidSlant: 0.16, eyeScale: 1.04, pupil: 1.12, mouth: 'firm', mouthX: 0 },
    blush: 0, cheek: 0, loop: 'none',
  },
  worried: { rig: { ...FACES.worried }, blush: 0, cheek: 0, loop: 'none' },
};

export function blendFace(a: FaceRig, b: FaceRig, k: number): FaceRig {
  const t = clamp01(k);
  return {
    bRaise: [lerp(a.bRaise[0], b.bRaise[0], t), lerp(a.bRaise[1], b.bRaise[1], t)],
    bAngle: [lerp(a.bAngle[0], b.bAngle[0], t), lerp(a.bAngle[1], b.bAngle[1], t)],
    lid: lerp(a.lid, b.lid, t),
    lidSlant: lerp(a.lidSlant, b.lidSlant, t),
    eyeScale: lerp(a.eyeScale, b.eyeScale, t),
    pupil: lerp(a.pupil, b.pupil, t),
    mouth: t >= 0.5 ? b.mouth : a.mouth,
    mouthX: lerp(a.mouthX, b.mouthX, t),
  };
}

export function presetFace(e: Expr, restMouth?: BeanMouth): FaceRig {
  const r = PRESETS[e].rig;
  const mouth: BeanMouth = e === 'neutral' && restMouth !== undefined ? restMouth : r.mouth;
  return {
    bRaise: [r.bRaise[0], r.bRaise[1]],
    bAngle: [r.bAngle[0], r.bAngle[1]],
    lid: r.lid,
    lidSlant: r.lidSlant,
    eyeScale: r.eyeScale,
    pupil: r.pupil,
    mouth,
    mouthX: r.mouthX,
  };
}
