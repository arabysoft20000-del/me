// Starter 10s test-scene world: 2 reusable sets built with src/engine/sets.ts
//   Set 1 (x = 0, z = 0)  — Warm Brick Kitchen / Studio
//   Set 2 (x = 18, z = 0) — Slate Office / Study
import * as THREE from 'three';
import { crates, dustMotes, framedWindow, makeMaterials, pendantLamp, roomShell, wallShelf, workbench } from '../../engine/sets';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const SET1 = V(0, 0, 0);
export const SET2 = V(18, 0, 0);
export const SUN_DIR = V(0.5, 0.78, 0.42).normalize();
export const MOON_DIR = V(0.35, 0.55, -0.76).normalize();
export const MOON_SKY = V(-0.285, 0.31, -0.905).normalize();

export interface World {
  lamp1: THREE.PointLight;
  lamp2: THREE.PointLight;
  motes1: { update: (t: number) => void };
  motes2: { update: (t: number) => void };
}

export function buildWorld(scene: THREE.Scene): World {
  const root = new THREE.Group();
  scene.add(root);
  const mats = makeMaterials(20);

  // Set 1: Warm Brick Studio/Kitchen
  const s1 = new THREE.Group();
  s1.position.copy(SET1);
  root.add(s1);
  roomShell(s1, mats, { w: 10, d: 10, h: 5.6, floor: mats.woodFloor, back: mats.brickWarm, side: mats.plasterWarm });
  const l1 = pendantLamp(s1, mats, 0, 4.0, -0.3, 12, '#ffbe70');
  wallShelf(s1, mats, -2.4, 2.35, -3.55, 2.2, 21);
  wallShelf(s1, mats, 2.4, 2.35, -3.55, 2.2, 22);
  workbench(s1, mats, 0, -1.6, 3.0, 1.15, 0.95);
  crates(s1, mats, -3.0, -0.6);
  const motes1 = dustMotes(s1, V(0, 0, -1.0), 85, 3.8, 31);

  // Set 2: Slate Office / Study
  const s2 = new THREE.Group();
  s2.position.copy(SET2);
  root.add(s2);
  roomShell(s2, mats, { w: 10, d: 10, h: 5.6, floor: mats.stoneDark, back: mats.brickSlate, side: mats.plasterCool });
  const l2 = pendantLamp(s2, mats, 0, 4.0, -0.2, 11, '#ffd498');
  framedWindow(s2, mats, 0, 2.45, -3.6, '#8fb2ff');
  wallShelf(s2, mats, -2.6, 2.15, -3.55, 2.0, 25);
  wallShelf(s2, mats, 2.6, 2.15, -3.55, 2.0, 26);
  workbench(s2, mats, 0, -1.5, 2.8, 1.1, 0.95);
  const motes2 = dustMotes(s2, V(0, 0, -1.0), 85, 3.8, 32);

  return { lamp1: l1.light, lamp2: l2.light, motes1, motes2 };
}
