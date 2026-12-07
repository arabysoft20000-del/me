import * as THREE from 'three';
import type { Look } from '../wing2/looks';
import type { Word } from '../../types';
import words from './words.json';
import type { Film } from './film';
import { SUN_DIR } from './world';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const W = words as Word[];
export const S = (i: number) => W[i].s;
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const sm = (k: number) => k * k * (3 - 2 * k);
export const lerpV = (a: THREE.Vector3, b: THREE.Vector3, k: number) => a.clone().lerp(b, k);
export const kOf = (t: number, a: number, b: number) => sm(clamp((t - a) / (b - a)));

export const STORE: Look = {
  hemiSky: '#eef4f8',
  hemiGround: '#c9b89a',
  hemi: 1.5,
  envKind: 'day',
  env: 1.0,
  key: 2.1,
  keyColor: '#fff3e0',
  keyDir: SUN_DIR,
  fog: '#dfe9ef',
  fogDensity: 0.004,
  clear: '#bfe0f4',
  tint: [1, 1, 1],
  ink: 0.45,
  bloom: 0, // off: sun glints on tiny shelf products (cans, caps) bloomed into a white haze (rounds 16-17)
  bloomThreshold: 2.6,
  grade: { exposure: 1.06, lift: 0.04, gain: 1.0, sat: 1.12, contrast: 1.04, warm: 0.012 },
  shadow: [0, 0, 14],
  sky: { top: '#1f78d8', horizon: '#b8e2f6', bottom: '#c4e2f2', clouds: 0.4, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
};

/** kept as an alias (shots 1 and 32); STORE itself has bloom off now */
export const STORE_NB: Look = STORE;

export const DOCK: Look = {
  hemiSky: '#eef4f8',
  hemiGround: '#a89a84',
  hemi: 1.3,
  envKind: 'day',
  env: 1.0,
  key: 2.8,
  keyColor: '#fff3e0',
  keyDir: SUN_DIR,
  fog: '#c4e2f2',
  fogDensity: 0.005,
  clear: '#bfe0f4',
  tint: [1, 1, 1],
  ink: 0.45,
  bloom: 0.06,
  bloomThreshold: 2.0,
  grade: { exposure: 1.03, lift: 0.04, gain: 1.0, sat: 1.15, contrast: 1.04, warm: 0.012 },
  shadow: [60, -3, 12],
  sky: { top: '#1f78d8', horizon: '#b8e2f6', bottom: '#c4e2f2', clouds: 0.4, cloudCol: '#ffffff', stars: 0, moon: 0, bands: 0 },
  lamp: 0,
};

export interface Cam { pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number }

export interface Shot {
  id: string;
  a: number;
  b: number;
  move: string;
  set: 'store' | 'dock';
  look: Look;
  cam: (t: number) => Cam;
  act?: (t: number, f: Film) => void;
  aperture?: number;
  /** ambient-occlusion strength override (default HQ_VIEW.ao) */
  ao?: number;
}
