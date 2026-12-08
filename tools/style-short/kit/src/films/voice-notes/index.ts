import { FilmDef, Word } from '../../types';
import { DURATION, Film } from './film';
import words from './words.json';

const words_ = words as Word[];

export const voiceNotes: FilmDef = {
  id: 'VoiceNotes',
  duration: DURATION,
  words: words_,
  create: (canvas, o) => Film.create(canvas, o, 'day'),
};
