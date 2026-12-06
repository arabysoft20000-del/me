import { FilmDef } from '../../types';
import { Lab, REACT_FRAMES, SHEET_BEANS } from './film';

export const exprSheet: FilmDef = { id: 'ExprSheet', duration: SHEET_BEANS.length / 30, words: [], create: Lab.create('sheet') };
export const reactTest: FilmDef = { id: 'ReactTest', duration: REACT_FRAMES / 30, words: [], create: Lab.create('react') };
