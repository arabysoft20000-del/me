import { FilmDef, Word } from '../../types';
import { DURATION, Film, W } from './film';
import words from './words.json';

const words_ = words as Word[];

export const yellow: FilmDef = {
  id: 'Yellow',
  duration: DURATION,
  words: words_,
  voice: 'yellow/voice.wav',
  captions: {
    words: 1,
    y: 0.705,
    lead: 0.03,
    font: 'Cairo',
    weight: 900,
    size: 76,
    color: '#FAF9F9',
    stroke: 6,
    strokeColor: '#090507',
    shadow: '0px 4px 10px rgba(0,0,0,0.65)',
  },
  bursts: [
    { a: W.brownMix + 2.0, b: W.brownMix + 2.9, cx: 0.5, cy: 0.42 },
    { a: W.lampsOn, b: W.lampsOn + 0.75, cx: 0.5, cy: 0.45 },
    { a: W.trick16m + 3.6, b: W.trick16m + 4.4, cx: 0.5, cy: 0.48 },
  ],
  create: (canvas, o) => Film.create(canvas, o),
};
