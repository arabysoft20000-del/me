import { BeanMouth, FaceRig, FACES } from './beanCast';
import { lerp, clamp01 } from './util';

export type Expr = 'neutral' | 'happy' | 'laughing' | 'angry' | 'shocked' | 'scared' | 'sad' | 'smug' | 'confused' | 'disgusted' | 'embarrassed' | 'determined' | 'worried';

export const EXPRESSIONS: Expr[] = [
  'neutral', 'happy', 'laughing', 'angry', 'shocked', 'scared', 'sad',
  'smug', 'confused', 'disgusted', 'embarrassed', 'determined',
];

export interface FacePreset {
  rig: FaceRig;
  blush: number;
  cheek: number;
  look?: [number, number];
  loop: 'laugh' | 'tremble' | 'seethe' | 'none';
}

export const PRESETS: Record<Expr, FacePreset> = {
  neutral: { rig: { ...FACES.neutral }, blush: 0, cheek: 0, loop: 'none' },
  happy: { rig: { ...FACES.happy }, blush: 0, cheek: 0.6, loop: 'none' },
  laughing: {
    rig: {
      bRaise: [0.018, 0.018], bAngle: [0.12, 0.12], lid: 0.45, lidSlant: 0,
      eyeScale: 1, pupil: 1, mouth: 'grin', mouthX: 0,
    },
    blush: 0.3, cheek: 1, loop: 'laugh',
  },
  angry: { rig: { ...FACES.angry }, blush: 0, cheek: 0, loop: 'seethe' },
  shocked: { rig: { ...FACES.shocked }, blush: 0, cheek: 0, loop: 'none' },
  scared: {
    rig: {
      bRaise: [0.032, 0.032], bAngle: [0.42, 0.42], lid: 0, lidSlant: 0,
      eyeScale: 1.15, pupil: 0.74, mouth: 'o', mouthX: 0,
    },
    blush: 0, cheek: 0, loop: 'tremble',
  },
  sad: {
    rig: {
      bRaise: [0.012, 0.012], bAngle: [0.42, 0.42], lid: 0.32, lidSlant: -0.3,
      eyeScale: 1, pupil: 0.9, mouth: 'frown', mouthX: 0,
    },
    blush: 0, cheek: 0, look: [0, -0.35], loop: 'none',
  },
  smug: { rig: { ...FACES.smug }, blush: 0, cheek: 0.2, loop: 'none' },
  confused: {
    rig: {
      bRaise: [0.03, -0.008], bAngle: [0.1, -0.25], lid: 0.12, lidSlant: 0,
      eyeScale: 1, pupil: 1, mouth: 'flat', mouthX: 0.012,
    },
    blush: 0, cheek: 0, look: [0.4, 0.4], loop: 'none',
  },
  disgusted: {
    rig: {
      bRaise: [-0.01, -0.004], bAngle: [-0.32, -0.12], lid: 0.42, lidSlant: 0.1,
      eyeScale: 1, pupil: 0.9, mouth: 'frown', mouthX: -0.012,
    },
    blush: 0, cheek: 0, look: [-0.3, 0], loop: 'none',
  },
  embarrassed: {
    rig: {
      bRaise: [0.014, 0.014], bAngle: [0.26, 0.26], lid: 0.28, lidSlant: -0.12,
      eyeScale: 1, pupil: 1, mouth: 'smile', mouthX: 0,
    },
    blush: 1, cheek: 0.4, look: [-0.5, -0.45], loop: 'none',
  },
  determined: {
    rig: {
      bRaise: [-0.01, -0.01], bAngle: [-0.3, -0.3], lid: 0.26, lidSlant: 0.16,
      eyeScale: 1, pupil: 1.0, mouth: 'flat', mouthX: 0,
    },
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
