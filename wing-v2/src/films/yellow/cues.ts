import { Stage } from '../../engine/stage';
import { Word } from '../../types';
import words from './words.json';

// Expression & reaction cues (Bible §24): at least one per 5 s of voice, every key beat gets a visible reaction.
// T(i) = start of word i (words.json). hold / dur are frames.
const W = words as Word[];
const T = (i: number) => W[Math.min(i, W.length - 1)].s;
const sec = { sec: true } as const;

export function cueFilm(st: Stage) {
  const hero = st.performer('hero');
  const eng1 = st.performer('eng1');
  const eng2 = st.performer('eng2');

  // hook: curious squint at the screen, then the question
  hero.expr(0, 'determined', { ...sec, hold: 30 });
  hero.expr(T(5), 'confused', { ...sec, hold: 40 });
  hero.expr(T(8), 'determined', { ...sec, hold: 50 });
  hero.expr(T(19), 'confused', { ...sec, hold: 50 }).react(T(19), 'doubleTake', sec);
  hero.expr(T(24), 'happy', { ...sec, hold: 50 });
  hero.expr(T(31), 'smug', { ...sec, hold: 40 }).react(T(32), 'nod', sec);
  hero.expr(T(34), 'determined', { ...sec, hold: 40 });
  hero.expr(T(40), 'disgusted', { ...sec, hold: 45 }).react(T(41), 'headShake', sec);
  hero.expr(T(43), 'confused', { ...sec, hold: 60 });
  hero.expr(T(51), 'smug', { ...sec, hold: 40 }).react(T(52), 'headShake', sec);
  hero.expr(T(55), 'shocked', { ...sec, hold: 40 }).react(T(57), 'surpriseJump', sec);
  hero.expr(T(60), 'happy', { ...sec, hold: 40 });
  hero.expr(T(68), 'shocked', { ...sec, hold: 50 }).react(T(69), 'doubleTake', sec);
  hero.expr(T(71), 'confused', { ...sec, hold: 50 });
  hero.expr(T(85), 'shocked', { ...sec, hold: 40 }).react(T(85), 'surpriseJump', sec);
  hero.expr(T(104), 'confused', { ...sec, hold: 40 });
  hero.expr(T(142), 'happy', { ...sec, hold: 30 });
  hero.expr(T(147), 'smug', { ...sec, hold: 70 }).react(T(148), 'nod', sec);

  eng1.expr(T(92), 'determined', { ...sec, hold: 50 }).react(T(94), 'nod', sec);
  eng1.expr(T(96), 'smug', { ...sec, hold: 40 }).react(T(97), 'anticipate', sec);
  eng1.expr(T(100), 'happy', { ...sec, hold: 40 });
  eng1.expr(T(117), 'laughing', { ...sec, hold: 50 }).react(T(118), 'laughBounce', sec);
  eng1.expr(T(129), 'happy', { ...sec, hold: 40 });

  eng2.expr(T(92), 'confused', { ...sec, hold: 40 });
  eng2.expr(T(98), 'happy', { ...sec, hold: 40 });
  eng2.expr(T(112), 'smug', { ...sec, hold: 50 }).react(T(113), 'anticipate', sec);
  eng2.expr(T(117), 'laughing', { ...sec, hold: 50 }).react(T(119), 'laughBounce', sec);
  eng2.expr(T(129), 'shocked', { ...sec, hold: 40 }).react(T(131), 'surpriseJump', sec);
}
