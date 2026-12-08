import { FilmDef, Word } from '../../types';
import { DURATION, Film } from './film';
import words from './words.json';

const words_ = words as Word[];

export const starterDay: FilmDef = {
  id: 'StarterDay',
  duration: DURATION,
  words: words_,
  voice: 'starter/voice.wav',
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
  bursts: [{ a: 7.6, b: 8.1, cx: 0.5, cy: 0.42 }],
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};

export const starterNight: FilmDef = {
  ...starterDay,
  id: 'StarterNight',
  create: (canvas, o) => Film.create(canvas, o, 'night'),
};
