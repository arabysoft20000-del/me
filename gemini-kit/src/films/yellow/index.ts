import { FilmDef, Word } from '../../types';
import { DURATION, Film, W } from './film';
import words from './words.json';

const words_ = words as Word[];

export const yellow: FilmDef = {
  id: 'Yellow',
  duration: DURATION,
  words: words_,
  voice: 'yellow/voice.wav',
  // kit default caption style (as the starter): 1 word, y 0.705, Cairo Black, white + heavy dark outline
  captions: {
    words: 1,
    minHold: 0.25,
    y: 0.705,
    lead: 0.03,
    font: 'Cairo',
    weight: 900,
    size: 80,
    color: '#FAF9F9',
    stroke: 7,
    strokeColor: '#090507',
    shadow: '0px 4px 10px rgba(0,0,0,0.65)',
  },
  bursts: [
    { a: W.bright, b: W.bright + 0.5, cx: 0.5, cy: 0.38 },
    { a: W.notYellow, b: W.notYellow + 0.6, cx: 0.5, cy: 0.38 },
    { a: W.yellow0, b: W.yellow0 + 0.6, cx: 0.5, cy: 0.4 },
  ],
  create: (canvas, o) => Film.create(canvas, o),
};
