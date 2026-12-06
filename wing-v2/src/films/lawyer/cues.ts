import { Stage } from '../../engine/stage';
import { Word } from '../../types';
import words from './words.json';

// "المحامي" — expression & reaction cues on the story beats (Bible §24: >= 1 per 5 s of voice, every key beat visible).
// Times are word starts (seconds); hold is in frames (30 fps). Shots keep their own base expression; a cue overrides it
// for its hold, easing in and out.
const WORDS = words as Word[];
const ix = (i: number) => (i > 90 ? i + 1 : i);
const T = (i: number) => WORDS[ix(i)].s;
const sec = { sec: true } as const;

export function cueLawyer(st: Stage) {
  const nader = st.performer('boss'), hala = st.performer('townB'), lawyer = st.performer('salesman'), atef = st.performer('townD');
  // 01 the phone buzzes: double take
  nader.react(T(0) + 0.3, 'doubleTake', sec);
  // 05 "الدم": frozen, colour drains
  nader.react(T(24), 'surpriseJump', sec).expr(T(24), 'shocked', { ...sec, hold: 40 });
  // 06 Hala says bye, he watches, hurt
  hala.react(T(28) + 0.2, 'nod', sec);
  nader.expr(T(28) + 0.3, 'sad', { ...sec, hold: 100 });
  // 09 she comes back tense, hiding something
  hala.expr(T(40), 'embarrassed', { ...sec, hold: 60 }).react(T(40) + 0.4, 'sweat', sec);
  // 11 he decides
  nader.react(T(46) - 0.05, 'anticipate', sec).expr(T(46), 'determined', { ...sec, hold: 28 });
  // 15 heart pounding
  nader.expr(T(59), 'scared', { ...sec, hold: 24 }).react(T(59), 'tremble', sec);
  // 18 Hala laughs over the papers
  hala.expr(T(69), 'laughing', { ...sec, hold: 40 });
  lawyer.react(T(69) + 0.3, 'laughBounce', sec);
  // 19 the world goes dark
  nader.react(T(72), 'doubleTake', sec);
  // 20 he walks over, trembling with anger
  nader.react(T(76) + 0.3, 'angryShake', sec);
  // 21 confrontation: Hala jumps
  hala.react(T(81) + 0.1, 'surpriseJump', sec).expr(T(81), 'shocked', { ...sec, hold: 45 });
  nader.react(T(82), 'angryShake', sec);
  // 22 the stranger stands, unbothered
  lawyer.expr(T(88), 'smug', { ...sec, hold: 60 });
  // 24 two months gathering evidence
  hala.expr(T(95) + 0.2, 'sad', { ...sec, hold: 80 });
  // 26 Atef, smug over the money
  atef.expr(T(103), 'smug', { ...sec, hold: 60 }).react(T(103) + 0.4, 'laughBounce', sec);
  // 28 Hala, kind and worried
  hala.expr(T(108), 'sad', { ...sec, hold: 50 });
  // 30 Nader stunned
  nader.react(T(115), 'doubleTake', sec).expr(T(115), 'shocked', { ...sec, hold: 40 });
  // 31 "how did you find me?"
  hala.expr(T(117) + 0.2, 'confused', { ...sec, hold: 60 });
  nader.react(T(118), 'sweat', sec).expr(T(118), 'embarrassed', { ...sec, hold: 60 });
  // 33 the lawyer laughs
  lawyer.expr(T(126), 'laughing', { ...sec, hold: 45 }).react(T(126) + 0.2, 'laughBounce', sec);
  // 35 Atef panics, then types on line 2
  atef.react(T(133), 'surpriseJump', sec).expr(T(133), 'scared', { ...sec, hold: 40 }).react(T(133) + 0.5, 'sweat', sec);
  atef.expr(T(137), 'determined', { ...sec, hold: 45 });
  // 38 he understands
  nader.expr(T(146), 'confused', { ...sec, hold: 30 }).react(T(147), 'headShake', sec);
  nader.expr(T(150), 'embarrassed', { ...sec, hold: 60 });
  hala.react(T(150) + 0.2, 'nod', sec).expr(T(150), 'happy', { ...sec, hold: 70 });
  // 39 end hold: warm
  nader.expr(T(153), 'happy', { ...sec, hold: 30 });
}
