// Starter test-scene looks calibrated to Ricks Clips' 5-Short STYLE.md targets:
// Brightness ~0.438, Saturation ~0.388-0.465, plum/slate shadows, warm amber practical lamps.
import * as THREE from 'three';
import { Grade } from '../../engine/core';
import { MOON_DIR, SUN_DIR } from './world';

export type Mode = 'day' | 'night';
export type EnvKind = Mode | 'warm';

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
  lamp: number;
}

const DARK_SKY: SkyLook = {
  top: '#16204a',
  horizon: '#323868',
  bottom: '#262034',
  clouds: 0.25,
  cloudCol: '#303460',
  stars: 0.6,
  moon: 0,
  bands: 0,
};

export const ROOM_WARM: Look = {
  hemiSky: '#7c645a',
  hemiGround: '#241a24',
  hemi: 0.52,
  envKind: 'warm',
  env: 0.42,
  key: 1.35,
  keyColor: '#ffdfb8',
  keyDir: SUN_DIR,
  fog: '#322432',
  fogDensity: 0.014,
  clear: '#322432',
  tint: [1.02, 0.96, 0.9],
  ink: 0.92,
  bloom: 0.35,
  bloomThreshold: 1.0,
  grade: { exposure: 0.95, lift: 0.105, gain: 0.94, sat: 1.06, contrast: 0.98, warm: 0.01, liftTint: [0.98, 0.86, 1.04] },
  shadow: [0, 0, 9],
  sky: DARK_SKY,
  lamp: 1,
};

export const ROOM_SLATE: Look = {
  ...ROOM_WARM,
  hemiSky: '#687698',
  hemiGround: '#1e1c2c',
  hemi: 0.5,
  envKind: 'night',
  env: 0.4,
  key: 1.25,
  keyColor: '#c8d8ff',
  keyDir: MOON_DIR,
  fog: '#262a42',
  clear: '#262a42',
  tint: [0.94, 0.96, 1.05],
  grade: { exposure: 0.96, lift: 0.1, gain: 0.94, sat: 1.1, contrast: 1.0, warm: -0.01, liftTint: [0.9, 0.88, 1.12] },
  shadow: [18, 0, 9],
};

export const LOOKS: Record<Mode, Look> = { day: ROOM_WARM, night: ROOM_SLATE };

export const TRIM: Record<Mode, Partial<Grade>> = {
  day: { exposure: 1.65, gamma: 0.68, lift: 0.95, contrast: 1.04, sat: 0.96 },
  night: { exposure: 1.65, gamma: 0.68, lift: 0.95, contrast: 1.04, sat: 0.96 },
};

export function skyLight(renderer: THREE.WebGLRenderer) {
  const env = (top: string, horizon: string, ground: string, glows: [THREE.Vector3, string, number, number][]) => {
    const s = new THREE.Scene();
    const dome = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTop: { value: new THREE.Color(top) }, uHor: { value: new THREE.Color(horizon) }, uGround: { value: new THREE.Color(ground) } },
      vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `uniform vec3 uTop, uHor, uGround; varying vec3 vDir;
        void main(){ float y = normalize(vDir).y;
          vec3 c = y > 0.0 ? mix(uHor, uTop, pow(y, 0.55)) : mix(uHor, uGround, smoothstep(0.0, 0.12, -y));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), dome));
    for (const [dir, color, size, i] of glows) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(i) }));
      m.position.copy(dir).setLength(40);
      s.add(m);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    return tex;
  };
  return {
    day: env('#4a6e98', '#c8d6e6', '#4a423a', [[SUN_DIR, '#fff2d8', 4, 2.6]]),
    night: env('#16204a', '#3a4880', '#1a1a2a', [[MOON_DIR, '#dfe6ff', 3, 2.8], [new THREE.Vector3(1, 0.1, 0.4), '#ffc27a', 2.0, 1.4]]),
    warm: env('#3a2418', '#7a4a28', '#20140e', [[new THREE.Vector3(0, 0.6, 0), '#ffb066', 6, 2.8], [new THREE.Vector3(1, 0.3, 0.3), '#ffc27a', 4, 1.8]]),
  };
}
