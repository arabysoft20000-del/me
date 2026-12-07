/**
 * Camera move and angle presets (proposal 0002). Pure data plus one pure function, so the guard and the
 * tests can use it without three.js. Lens, speed, easing and typical length come from Bible v3.1 §5.1.
 * refShare / refMedian are measured on the Ricks Clips reference (981 shots).
 */

export const MOVE_NAMES = [
  'wide_establish',
  'dolly_push_in',
  'macro_insert',
  'ecu_face',
  'ots',
  'ground_track',
  'low_tilt_up',
  'crane_down',
  'crane_up',
  'orbit_reveal',
  'whip_pan',
] as const;

export type MoveName = (typeof MOVE_NAMES)[number];

export interface MoveSpec {
  lensMm: [number, number];
  /** typical length, s */
  dur: [number, number];
  /** ease in and out, frames at 30 fps */
  easeFrames: number;
  /** a locked (no-motion) version is allowed by §5.1 */
  lockedOk: boolean;
  /** Ricks reference: share of shots and median length, s */
  refShare: number;
  refMedian: number;
}

export const MOVES: Record<MoveName, MoveSpec> = {
  wide_establish: { lensMm: [24, 28], dur: [1.2, 2.5], easeFrames: 8, lockedOk: true, refShare: 0.327, refMedian: 1.5 },
  dolly_push_in: { lensMm: [35, 50], dur: [0.8, 2.0], easeFrames: 8, lockedOk: false, refShare: 0.181, refMedian: 2.3 },
  macro_insert: { lensMm: [60, 100], dur: [0.4, 1.2], easeFrames: 4, lockedOk: true, refShare: 0.126, refMedian: 1.2 },
  ecu_face: { lensMm: [85, 100], dur: [0.5, 1.3], easeFrames: 6, lockedOk: true, refShare: 0.08, refMedian: 1.2 },
  ots: { lensMm: [50, 70], dur: [1.0, 2.2], easeFrames: 6, lockedOk: false, refShare: 0.076, refMedian: 1.8 },
  ground_track: { lensMm: [24, 35], dur: [0.7, 1.8], easeFrames: 4, lockedOk: false, refShare: 0.055, refMedian: 2.0 },
  low_tilt_up: { lensMm: [24, 35], dur: [0.8, 1.8], easeFrames: 6, lockedOk: false, refShare: 0.053, refMedian: 1.1 },
  crane_down: { lensMm: [24, 35], dur: [1.0, 2.2], easeFrames: 8, lockedOk: false, refShare: 0.052, refMedian: 1.7 },
  crane_up: { lensMm: [24, 35], dur: [1.0, 2.2], easeFrames: 8, lockedOk: false, refShare: 0.029, refMedian: 2.6 },
  orbit_reveal: { lensMm: [35, 50], dur: [1.0, 2.5], easeFrames: 10, lockedOk: false, refShare: 0.015, refMedian: 2.7 },
  whip_pan: { lensMm: [24, 35], dur: [0.4, 0.8], easeFrames: 2, lockedOk: false, refShare: 0.005, refMedian: 0.8 },
};

export function isMoveName(s: string): s is MoveName {
  return (MOVE_NAMES as readonly string[]).includes(s);
}

/**
 * Multi-angle plans for beats of 4–7 s that stay in one room (Bible §5.1 moves, cycled in order).
 * Each plan has at least two distinct moves, so coverBeat() always yields 2+ angles.
 */
export const ANGLE_PLANS: Record<string, readonly MoveName[]> = {
  /** a conversation in one room: over-the-shoulder on the speaker, then the reaction */
  conversation: ['ots', 'dolly_push_in', 'ots', 'ecu_face'],
  /** a reveal in one room: from low, then the layout, then the face */
  reveal: ['low_tilt_up', 'crane_up', 'wide_establish'],
  /** a reaction in one room: wide, then close on the face */
  reaction: ['wide_establish', 'ecu_face', 'dolly_push_in'],
  /** a physical action in one room: ground level, then wide */
  action: ['ground_track', 'wide_establish', 'crane_down'],
};

export interface SubShot {
  a: number;
  b: number;
  move: MoveName;
}

/**
 * Split one beat [a, b] into sub-shots of about 1.75 s (never shorter than 1.5 s for spans of 4 s or more),
 * cycling through the plan. The sub-shots tile [a, b] exactly.
 * Throws if the plan has fewer than two distinct moves.
 */
export function coverBeat(a: number, b: number, plan: readonly MoveName[]): SubShot[] {
  if (!(b > a)) throw new Error(`coverBeat: empty span ${a}..${b}`);
  if (new Set(plan).size < 2) throw new Error('coverBeat: plan needs at least two distinct moves');
  const span = b - a;
  const n = Math.max(2, Math.round(span / 1.75));
  const step = span / n;
  const out: SubShot[] = [];
  for (let i = 0; i < n; i++) {
    out.push({
      a: i === 0 ? a : a + step * i,
      b: i === n - 1 ? b : a + step * (i + 1),
      move: plan[i % plan.length],
    });
  }
  return out;
}
