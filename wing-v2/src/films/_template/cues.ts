import { Stage } from '../../engine/stage';
import { Word } from '../../types';
import words from './words.json';

// Expression & reaction cues (Bible §24): at least one per 5 s of voice, and every key beat gets a visible reaction.
// Presets: neutral happy laughing angry shocked scared sad smug confused disgusted embarrassed determined.
// Reactions: blink doubleTake surpriseJump angryShake tremble sweat anticipate nod headShake laughBounce.
const W = words as Word[];
const T = (i: number) => W[Math.min(i, W.length - 1)].s;
const sec = { sec: true } as const;

export function cueFilm(st: Stage) {
  const hero = st.performer('hero');
  hero.react(T(0), 'doubleTake', sec);
  hero.expr(T(1), 'shocked', { ...sec, hold: 40 }).react(T(1), 'surpriseJump', sec);
  hero.expr(T(2), 'angry', { ...sec, hold: 60 }).react(T(2) + 0.2, 'angryShake', sec);
  hero.expr(T(3), 'happy', { ...sec, hold: 45 }).react(T(3), 'nod', sec);
}
