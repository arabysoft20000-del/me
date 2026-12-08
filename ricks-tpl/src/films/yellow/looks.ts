// Lighting & grading presets for "Yellow" — tuned to match Ricks Clips' measured ~0.43 brightness,
// rich plum/indigo shadows, warm practical lamps, and punchy bloom on RGB subpixels & cone towers.
import * as THREE from 'three';
import { Grade } from '../../engine/core';

export type EnvKind = 'warm' | 'night' | 'lab';

export interface SkyLook {
  top: string;
  horizon: string;
  bottom: string;
  clouds: number;
  cloudCol: string;
  stars: number;
  moon: number;
  bands: number;
}

export interface Look {
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  envKind: EnvKind;
  env: number;
  key: number;
  keyColor: string;
  keyDir: THREE.Vector3;
  fog: string;
  fogDensity: number;
  clear: string;
  tint: [number, number, number];
  ink: number;
  bloom: number;
  bloomThreshold: number;
  grade: Partial<Grade>;
  shadow: [number, number, number];
  sky: SkyLook;
}

const DARK_SKY: SkyLook = {
  top: '#141830',
  horizon: '#282644',
  bottom: '#1c1828',
  clouds: 0.15,
  cloudCol: '#24223a',
  stars: 0.4,
  moon: 0,
  bands: 0,
};

/** Zone A: Warm lamp-lit studio room with giant smartphone */
export const STUDIO: Look = {
  hemiSky: '#7c6258',
  hemiGround: '#241a24',
  hemi: 0.55,
  envKind: 'warm',
  env: 0.45,
  key: 1.4,
  keyColor: '#ffdfb8',
  keyDir: new THREE.Vector3(0.45, 0.72, 0.52).normalize(),
  fog: '#2c2030',
  fogDensity: 0.014,
  clear: '#2c2030',
  tint: [1.02, 0.96, 0.9],
  ink: 0.9,
  bloom: 0.42,
  bloomThreshold: 0.92,
  grade: { exposure: 0.96, lift: 0.105, gain: 0.94, sat: 1.12, contrast: 1.0, warm: 0.01, liftTint: [0.98, 0.86, 1.04] },
  shadow: [0, 0, 10],
  sky: DARK_SKY,
};

/** Zone A Macro: Close-up on the RGB subpixel grid */
export const MACRO_RGB: Look = {
  ...STUDIO,
  hemi: 0.25,
  env: 0.2,
  key: 0.6,
  fog: '#14101c',
  fogDensity: 0.02,
  clear: '#14101c',
  ink: 0.75,
  bloom: 0.22,
  bloomThreshold: 1.15,
  grade: { exposure: 0.92, lift: 0.08, gain: 0.98, sat: 1.25, contrast: 1.04, liftTint: [0.9, 0.88, 1.05] },
};

/** Zone B: Painter's workshop (warmer amber lamp, earthy plaster) */
export const WORKSHOP: Look = {
  hemiSky: '#987c64',
  hemiGround: '#32221c',
  hemi: 0.65,
  envKind: 'warm',
  env: 0.5,
  key: 1.55,
  keyColor: '#ffe4c0',
  keyDir: new THREE.Vector3(-0.35, 0.75, 0.55).normalize(),
  fog: '#342428',
  fogDensity: 0.013,
  clear: '#342428',
  tint: [1.04, 0.96, 0.88],
  ink: 0.92,
  bloom: 0.3,
  bloomThreshold: 1.05,
  grade: { exposure: 0.95, lift: 0.11, gain: 0.94, sat: 1.08, contrast: 0.98, warm: 0.025, liftTint: [1.02, 0.88, 0.98] },
  shadow: [18, 0, 10],
  sky: DARK_SKY,
};

/** Zone C: Inside the Human Eye Chamber (deep indigo-plum vault, glowing RGB cone towers) */
export const EYE_CHAMBER: Look = {
  hemiSky: '#584e88',
  hemiGround: '#1a1428',
  hemi: 0.45,
  envKind: 'night',
  env: 0.4,
  key: 1.15,
  keyColor: '#b8c4ff',
  keyDir: new THREE.Vector3(0.2, 0.65, -0.7).normalize(),
  fog: '#1e1834',
  fogDensity: 0.016,
  clear: '#1e1834',
  tint: [0.9, 0.92, 1.06],
  ink: 0.92,
  bloom: 0.58,
  bloomThreshold: 0.8,
  grade: { exposure: 0.94, lift: 0.095, gain: 0.96, sat: 1.22, contrast: 1.02, warm: -0.02, liftTint: [0.88, 0.84, 1.14] },
  shadow: [-18, 0, 10],
  sky: DARK_SKY,
};

/** Zone D: Engineer's Lab (cool slate + bright red/green practical bulbs) */
export const LAB: Look = {
  hemiSky: '#5e6e8a',
  hemiGround: '#1c1c28',
  hemi: 0.48,
  envKind: 'lab',
  env: 0.42,
  key: 1.25,
  keyColor: '#d2e2ff',
  keyDir: new THREE.Vector3(0.3, 0.78, 0.55).normalize(),
  fog: '#1e2234',
  fogDensity: 0.015,
  clear: '#1e2234',
  tint: [0.94, 0.96, 1.04],
  ink: 0.92,
  bloom: 0.6,
  bloomThreshold: 0.82,
  grade: { exposure: 0.94, lift: 0.1, gain: 0.95, sat: 1.18, contrast: 1.02, warm: -0.01, liftTint: [0.9, 0.9, 1.1] },
  shadow: [0, -22, 10],
  sky: DARK_SKY,
};

/** Global trim — calibrated on full renders to hit Ricks Clips' ~0.43 brightness */
export const TRIM: Partial<Grade> = {
  exposure: 1.38,
  gamma: 0.88,
  lift: 0.92,
  contrast: 1.02,
  sat: 1.04,
};

export function skyLight(renderer: THREE.WebGLRenderer): Record<EnvKind, THREE.Texture> {
  const env = (top: string, horizon: string, ground: string, glows: [THREE.Vector3, string, number, number][]) => {
    const s = new THREE.Scene();
    const dome = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(top) },
        uHor: { value: new THREE.Color(horizon) },
        uGround: { value: new THREE.Color(ground) },
      },
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `uniform vec3 uTop, uHor, uGround; varying vec3 vDir;
        void main(){ float y = normalize(vDir).y;
          vec3 c = y > 0.0 ? mix(uHor, uTop, pow(y, 0.55)) : mix(uHor, uGround, smoothstep(0.0, 0.12, -y));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), dome));
    for (const [dir, color, size, i] of glows) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(size, 16, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) }),
      );
      m.position.copy(dir).setLength(40);
      s.add(m);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    return tex;
  };
  return {
    warm: env('#3a2420', '#7c4c30', '#201614', [
      [new THREE.Vector3(0, 0.7, 0.2), '#ffb46e', 6, 3.0],
      [new THREE.Vector3(1, 0.3, 0.4), '#ffd088', 4, 2.0],
    ]),
    night: env('#16163a', '#342c66', '#141022', [
      [new THREE.Vector3(0, 0.5, -0.8), '#9aa8ff', 4, 2.6],
      [new THREE.Vector3(0.8, 0.2, 0.4), '#ff88aa', 3, 1.4],
    ]),
    lab: env('#1c263e', '#3a4c6e', '#141822', [
      [new THREE.Vector3(0, 0.8, 0.2), '#cfe0ff', 5, 2.5],
      [new THREE.Vector3(-0.8, 0.3, 0.3), '#ff7060', 3, 1.6],
      [new THREE.Vector3(0.8, 0.3, 0.3), '#60ff80', 3, 1.6],
    ]),
  };
}
