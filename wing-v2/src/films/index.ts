// Every film in this project.
import { FilmDef } from '../types';
import { wing2 } from './wing2';
import { silence } from './silence';
import { silenceStills } from './silence/stills';
import { lightScale } from './light-scale';
import { lightScaleStills } from './light-scale/stills';
import { lawyer } from './lawyer';
import { lawyerStills } from './lawyer/stills';
import { exprSheet, reactTest } from './expr-lab';
import { beanCastSheet, beanFaces, beanHero, beanScene, beanStills, beanTurntable } from './beans';
import { milk } from './milk';

export const FILMS: FilmDef[] = [
  milk,wing2, silence, silenceStills, lightScale, lightScaleStills, lawyer, lawyerStills, beanStills, beanScene, beanFaces, beanTurntable, beanCastSheet, beanHero, exprSheet, reactTest];
